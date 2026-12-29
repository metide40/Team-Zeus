import assert from 'node:assert/strict';
import http from 'node:http';
import { describe, it } from 'node:test';
import type { AddressInfo } from 'node:net';
import express from 'express';
import type { PoolClient, QueryResult } from 'pg';

import { createApp, createCorsOptions } from '../src/app';
import { EnvValidationError, parseEnv } from '../src/config/env';
import { errorMiddleware } from '../src/middleware/error.middleware';
import { notFoundMiddleware } from '../src/middleware/not-found.middleware';
import {
  isValidRequestId,
  requestIdMiddleware,
} from '../src/middleware/request-id.middleware';
import { validateRequest } from '../src/middleware/validation.middleware';
import { startServer } from '../src/server';
import { AppError } from '../src/utils/errors';
import { withTransaction } from '../src/utils/transaction';

function createMockPoolClient(options: {
  failOn?: string;
  failRollback?: Error;
  failRelease?: Error;
} = {}) {
  const queries: string[] = [];
  const releaseCalls: Array<Error | boolean | undefined> = [];

  const client = {
    async query(sql: string): Promise<QueryResult> {
      queries.push(sql);

      if (options.failOn && sql === options.failOn) {
        throw new Error(`Simulated failure on ${sql}`);
      }

      if (options.failRollback && sql === 'ROLLBACK') {
        throw options.failRollback;
      }

      return {
        command: sql,
        rowCount: 0,
        oid: 0,
        rows: [],
        fields: [],
      };
    },
    release(err?: Error | boolean): void {
      releaseCalls.push(err);
      if (options.failRelease) {
        throw options.failRelease;
      }
    },
  } as unknown as PoolClient;

  return { client, queries, releaseCalls };
}

async function withServer<T>(
  app: ReturnType<typeof express>,
  fn: (baseUrl: string) => Promise<T>,
): Promise<T> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const { port } = server.address() as AddressInfo;
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

describe('Task 2.1 — Shared backend infrastructure', () => {
  it('parseEnv accepts explicit bare CORS origins and rejects invalid origin forms', async () => {
    const valid = parseEnv({
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/echomap',
      CORS_ALLOWED_ORIGINS:
        'http://localhost:5173, https://app.example.com, http://localhost:5173',
    });

    assert.deepEqual(valid.CORS_ALLOWED_ORIGINS, [
      'http://localhost:5173',
      'https://app.example.com',
    ]);

    const invalidOrigins = [
      '*',
      'http://localhost:5173/',
      'http://localhost:5173/api',
      'http://localhost:5173?foo=bar',
      'http://localhost:5173#section',
      'https://user:pass@app.example.com',
      'ftp://app.example.com',
      'not-a-url',
    ];

    for (const invalidOrigin of invalidOrigins) {
      assert.throws(
        () =>
          parseEnv({
            DATABASE_URL: 'postgresql://user:pass@localhost:5432/echomap',
            CORS_ALLOWED_ORIGINS: invalidOrigin,
          }),
        EnvValidationError,
        `Expected parseEnv to reject origin: ${invalidOrigin}`,
      );

      assert.throws(
        () => createCorsOptions([invalidOrigin]),
        `Expected createCorsOptions to reject origin: ${invalidOrigin}`,
      );
    }

    assert.throws(() => createCorsOptions([' http://localhost:5173 ']));

    // Valid explicit origins through direct createCorsOptions()
    const corsOptions = createCorsOptions([
      'http://localhost:5173',
      'https://app.example.com',
    ]);
    assert.equal(corsOptions.credentials, true);
    assert.equal(typeof corsOptions.origin, 'function');

    const originFn = corsOptions.origin as (
      origin: string | undefined,
      cb: (err: Error | null, allow?: boolean) => void,
    ) => void;

    const checkOrigin = (origin: string | undefined) =>
      new Promise<boolean | undefined>((resolve, reject) => {
        originFn(origin, (err, allow) => (err ? reject(err) : resolve(allow)));
      });

    assert.equal(await checkOrigin(undefined), true);
    assert.equal(await checkOrigin('http://localhost:5173'), true);
    assert.equal(await checkOrigin('https://app.example.com'), true);
    assert.equal(await checkOrigin('https://evil.example'), false);
  });

  it('createApp fails clearly when process.env.CORS_ALLOWED_ORIGINS is invalid', () => {
    const previous = process.env.CORS_ALLOWED_ORIGINS;
    process.env.CORS_ALLOWED_ORIGINS = 'https://example.com/path';

    try {
      assert.throws(() => createApp(), EnvValidationError);
    } finally {
      if (previous === undefined) {
        delete process.env.CORS_ALLOWED_ORIGINS;
      } else {
        process.env.CORS_ALLOWED_ORIGINS = previous;
      }
    }
  });

  it('withTransaction uses one client, commits, and always releases on success', async () => {
    const mock = createMockPoolClient();
    let connectCount = 0;

    const result = await withTransaction(
      async (client) => {
        assert.equal(client, mock.client);
        await client.query('SELECT 42');
        return 'ok';
      },
      {
        async connect() {
          connectCount += 1;
          return mock.client;
        },
      },
    );

    assert.equal(result, 'ok');
    assert.equal(connectCount, 1);
    assert.deepEqual(mock.queries, ['BEGIN', 'SELECT 42', 'COMMIT']);
    assert.deepEqual(mock.releaseCalls, [undefined]);
  });

  it('withTransaction rolls back, rethrows original error, and releases client on failure', async () => {
    const mock = createMockPoolClient();
    const originalError = new Error('boom');

    await assert.rejects(
      () =>
        withTransaction(
          async (client) => {
            await client.query('INSERT INTO test VALUES (1)');
            throw originalError;
          },
          {
            async connect() {
              return mock.client;
            },
          },
        ),
      (err) => err === originalError,
    );

    assert.deepEqual(mock.queries, [
      'BEGIN',
      'INSERT INTO test VALUES (1)',
      'ROLLBACK',
    ]);
    assert.deepEqual(mock.releaseCalls, [undefined]);
  });

  it('withTransaction preserves original error when rollback and release both fail', async () => {
    const rollbackError = new Error('rollback failed');
    const releaseError = new Error('release failed');
    const originalError = new Error('original failure');
    const mock = createMockPoolClient({
      failRollback: rollbackError,
      failRelease: releaseError,
    });

    await assert.rejects(
      () =>
        withTransaction(
          async () => {
            throw originalError;
          },
          {
            async connect() {
              return mock.client;
            },
          },
        ),
      (err) => err === originalError,
    );

    assert.deepEqual(mock.queries, ['BEGIN', 'ROLLBACK']);
    assert.deepEqual(mock.releaseCalls, [rollbackError]);
  });

  it('withTransaction surfaces release error when transaction itself succeeded', async () => {
    const releaseError = new Error('release failed after commit');
    const mock = createMockPoolClient({ failRelease: releaseError });

    await assert.rejects(
      () =>
        withTransaction(async () => 'committed', {
          async connect() {
            return mock.client;
          },
        }),
      (err) => err === releaseError,
    );

    assert.deepEqual(mock.queries, ['BEGIN', 'COMMIT']);
    assert.deepEqual(mock.releaseCalls, [undefined]);
  });

  it('validateRequest forwards VALIDATION_ERROR with structured details', () => {
    const middleware = validateRequest({
      body: () => ({
        success: false,
        details: [{ field: 'title', message: 'Title is required.' }],
      }),
    });

    let captured: unknown;
    middleware(
      { body: {}, query: {}, params: {} } as never,
      {} as never,
      (err?: unknown) => {
        captured = err;
      },
    );

    assert.ok(captured instanceof AppError);
    assert.equal(captured.statusCode, 400);
    assert.equal(captured.code, 'VALIDATION_ERROR');
    assert.deepEqual(captured.details, [
      { field: 'title', message: 'Title is required.' },
    ]);
  });

  it('validateRequest stores validated params/query/body on req.validated under Express 5', async () => {
    const testApp = express();
    testApp.use(requestIdMiddleware);
    testApp.use(express.json());
    testApp.post(
      '/items/:id',
      validateRequest({
        params: (value) => ({
          success: true,
          data: { id: String((value as Record<string, unknown>).id).toUpperCase() },
        }),
        query: (value) => ({
          success: true,
          data: { limit: Number((value as Record<string, unknown>).limit ?? 10) },
        }),
        body: (value) => ({
          success: true,
          data: { name: String((value as Record<string, unknown>).name).trim() },
        }),
      }),
      (req, res) => {
        res.status(200).json({ data: req.validated });
      },
    );
    testApp.use(notFoundMiddleware);
    testApp.use(errorMiddleware);

    await withServer(testApp, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/items/abc?limit=25`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: '  Road  ' }),
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as {
        data: {
          params: { id: string };
          query: { limit: number };
          body: { name: string };
        };
      };
      assert.deepEqual(body.data, {
        params: { id: 'ABC' },
        query: { limit: 25 },
        body: { name: 'Road' },
      });
    });
  });

  it('errorMiddleware maps PostgreSQL codes safely and sanitizes unexpected error logs', () => {
    const cases = [
      { code: '23505', status: 409, expectedCode: 'CONFLICT' },
      { code: '23503', status: 409, expectedCode: 'CONFLICT' },
      { code: '23514', status: 400, expectedCode: 'VALIDATION_ERROR' },
      { code: '22P02', status: 400, expectedCode: 'VALIDATION_ERROR' },
    ];

    for (const testCase of cases) {
      let status = 0;
      let body: unknown;
      const res = {
        headersSent: false,
        status(code: number) {
          status = code;
          return this;
        },
        json(payload: unknown) {
          body = payload;
          return this;
        },
      };

      errorMiddleware(
        { code: testCase.code, detail: 'secret db detail' },
        { requestId: 'req-1', method: 'GET', path: '/test' } as never,
        res as never,
        () => {},
      );

      assert.equal(status, testCase.status);
      assert.equal(
        (body as { error: { code: string } }).error.code,
        testCase.expectedCode,
      );
      assert.ok(!JSON.stringify(body).includes('secret db detail'));
    }

    // Unexpected error logging must be sanitized and include requestId
    const logged: unknown[] = [];
    const originalConsoleError = console.error;
    console.error = (...args: unknown[]) => {
      logged.push(args);
    };

    try {
      let status = 0;
      let body: unknown;
      const res = {
        headersSent: false,
        status(code: number) {
          status = code;
          return this;
        },
        json(payload: unknown) {
          body = payload;
          return this;
        },
      };

      const secretError = new Error(
        'SELECT * FROM users WHERE password = "super-secret-value"',
      );

      errorMiddleware(
        secretError,
        {
          requestId: 'req-sanitized-42',
          method: 'POST',
          path: '/api/v1/test',
        } as never,
        res as never,
        () => {},
      );

      assert.equal(status, 500);
      assert.deepEqual(body, {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected internal error occurred.',
          details: [],
        },
      });
      assert.equal(logged.length, 1);
      const logLine = JSON.stringify(logged[0]);
      assert.ok(logLine.includes('req-sanitized-42'));
      assert.ok(logLine.includes('UNHANDLED_API_ERROR'));
      assert.ok(!logLine.includes('super-secret-value'));
      assert.ok(!logLine.includes('SELECT * FROM users'));
      assert.ok(!logLine.includes('stack'));
    } finally {
      console.error = originalConsoleError;
    }
  });

  it('HTTP: preserves exact health payload, returns generic 404 without query params, handles malformed JSON, and enforces explicit CORS', async () => {
    const app = createApp({
      allowedOrigins: ['http://localhost:5173'],
    });

    await withServer(app, async (baseUrl) => {
      // 1. Exact health response shape & generated request ID
      const healthRes = await fetch(`${baseUrl}/api/v1/health`, {
        headers: { Origin: 'http://localhost:5173' },
      });
      const healthBody = (await healthRes.json()) as Record<string, unknown>;

      assert.equal(healthRes.status, 200);
      assert.equal(healthBody.success, true);
      assert.equal(healthBody.message, 'EchoMap Jimma API is running');
      assert.equal(typeof healthBody.timestamp, 'string');
      assert.deepEqual(
        Object.keys(healthBody).sort(),
        ['message', 'success', 'timestamp'],
      );
      assert.ok(healthRes.headers.get('x-request-id'));
      assert.equal(
        healthRes.headers.get('access-control-allow-origin'),
        'http://localhost:5173',
      );
      assert.equal(
        healthRes.headers.get('access-control-allow-credentials'),
        'true',
      );

      // 2. Disallowed origin does not receive ACAO header
      const blockedCorsRes = await fetch(`${baseUrl}/api/v1/health`, {
        headers: {
          Origin: 'https://evil.example',
          'x-request-id': 'custom-req-id-123',
        },
      });
      assert.equal(blockedCorsRes.headers.get('access-control-allow-origin'), null);
      assert.equal(
        blockedCorsRes.headers.get('x-request-id'),
        'custom-req-id-123',
      );

      // 3. Unknown route returns generic 404 without exposing query parameters
      const notFoundRes = await fetch(
        `${baseUrl}/api/v1/does-not-exist?token=secret-token`,
      );
      const notFoundBody = (await notFoundRes.json()) as {
        error: { code: string; message: string; details: unknown[] };
      };
      assert.equal(notFoundRes.status, 404);
      assert.deepEqual(notFoundBody, {
        error: {
          code: 'NOT_FOUND',
          message: 'The requested resource was not found.',
          details: [],
        },
      });
      assert.ok(!JSON.stringify(notFoundBody).includes('secret-token'));

      // 4. Malformed JSON returns safe 400 VALIDATION_ERROR envelope
      const badJsonRes = await fetch(`${baseUrl}/api/v1/health`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid json',
      });
      const badJsonBody = (await badJsonRes.json()) as {
        error: { code: string; message: string; details: unknown[] };
      };
      assert.equal(badJsonRes.status, 400);
      assert.equal(badJsonBody.error.code, 'VALIDATION_ERROR');
      assert.equal(badJsonBody.error.message, 'Malformed JSON request body.');
      assert.deepEqual(badJsonBody.error.details, []);
    });
  });

  it('HTTP: /api/v1/health/database returns exact 200 and 503 shapes via controlled dependency', async () => {
    const healthyApp = createApp({
      checkDatabase: async () => {},
    });

    await withServer(healthyApp, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/health/database`);
      const body = (await res.json()) as Record<string, unknown>;

      assert.equal(res.status, 200);
      assert.equal(body.success, true);
      assert.equal(body.message, 'Database connection is healthy');
      assert.equal(body.database, 'connected');
      assert.equal(typeof body.timestamp, 'string');
      assert.deepEqual(
        Object.keys(body).sort(),
        ['database', 'message', 'success', 'timestamp'],
      );
    });

    const failingApp = createApp({
      checkDatabase: async () => {
        throw new Error('connection refused: secret-host');
      },
    });

    const originalConsoleError = console.error;
    const logged: unknown[] = [];
    console.error = (...args: unknown[]) => {
      logged.push(args);
    };

    try {
      await withServer(failingApp, async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/v1/health/database`, {
          headers: { 'x-request-id': 'db-health-req-1' },
        });
        const body = (await res.json()) as Record<string, unknown>;

        assert.equal(res.status, 503);
        assert.equal(body.success, false);
        assert.equal(body.message, 'Database connection is unavailable');
        assert.equal(body.database, 'disconnected');
        assert.equal(typeof body.timestamp, 'string');
        assert.deepEqual(
          Object.keys(body).sort(),
          ['database', 'message', 'success', 'timestamp'],
        );
        assert.ok(!JSON.stringify(body).includes('secret-host'));
        assert.ok(!JSON.stringify(logged).includes('secret-host'));
        assert.ok(JSON.stringify(logged).includes('db-health-req-1'));
      });
    } finally {
      console.error = originalConsoleError;
    }
  });

  it('requestIdMiddleware accepts safe IDs and replaces invalid/empty/overlong IDs with UUIDs', async () => {
    assert.equal(isValidRequestId('abc-123_456.789'), true);
    assert.equal(isValidRequestId('a'.repeat(128)), true);
    assert.equal(isValidRequestId('a'.repeat(129)), false);
    assert.equal(isValidRequestId(''), false);
    assert.equal(isValidRequestId('bad id with spaces'), false);
    assert.equal(isValidRequestId('bad/id?token=1'), false);
    assert.equal(isValidRequestId('bad\x00id'), false);

    const app = createApp();
    await withServer(app, async (baseUrl) => {
      const invalidIds = [
        '   ',
        'has space',
        'bad/path?secret=1',
        'a'.repeat(129),
      ];

      for (const invalidId of invalidIds) {
        const res = await fetch(`${baseUrl}/api/v1/health`, {
          headers: { 'x-request-id': invalidId },
        });
        const returned = res.headers.get('x-request-id');
        assert.ok(returned);
        assert.notEqual(returned, invalidId);
        assert.equal(isValidRequestId(returned), true);
      }

      const validRes = await fetch(`${baseUrl}/api/v1/health`, {
        headers: { 'x-request-id': 'safe.req_id-01' },
      });
      assert.equal(validRes.headers.get('x-request-id'), 'safe.req_id-01');
    });
  });

  it('startServer logs sanitized errors and preserves startup/shutdown exit status', async () => {
    const errors: unknown[] = [];
    const logs: unknown[] = [];
    const originalConsoleError = console.error;
    const originalConsoleLog = console.log;
    console.error = (...args: unknown[]) => errors.push(args);
    console.log = (...args: unknown[]) => logs.push(args);

    try {
      // 1. Startup failure where closeDatabase() also fails must log both cleanly & exit 1
      let startupExitCode: number | undefined;
      await startServer({
        getEnv: () => ({
          NODE_ENV: 'test',
          PORT: 5000,
          DATABASE_URL: 'postgresql://user:supersecret@db/app',
          CORS_ALLOWED_ORIGINS: [],
        }),
        checkDatabase: async () => {
          throw new Error('connect failed: supersecret');
        },
        closeDatabase: async () => {
          throw new Error('close failed: anothersecret');
        },
        listen: () => {
          throw new Error('listen should not be called');
        },
        onSignal: () => {},
        setExitCode: (code) => {
          startupExitCode = code;
        },
      });

      assert.equal(startupExitCode, 1);
      const startupLogText = JSON.stringify(errors);
      assert.ok(startupLogText.includes('SERVER_STARTUP_FAILED'));
      assert.ok(startupLogText.includes('DATABASE_CLOSE_FAILED'));
      assert.ok(!startupLogText.includes('supersecret'));
      assert.ok(!startupLogText.includes('anothersecret'));

      // 2. Shutdown failure sets nonzero exit code without leaking raw error details
      errors.length = 0;
      const handlers = new Map<string, () => void>();
      let shutdownExitCode: number | undefined;
      let closeDone!: () => void;
      const waitForClose = new Promise<void>((resolve) => {
        closeDone = resolve;
      });

      await startServer({
        getEnv: () => ({
          NODE_ENV: 'test',
          PORT: 5000,
          DATABASE_URL: 'postgresql://user:pass@db/app',
          CORS_ALLOWED_ORIGINS: [],
        }),
        checkDatabase: async () => {},
        closeDatabase: async () => {
          throw new Error('shutdown db secret');
        },
        listen: () => ({
          close: (cb) => {
            cb();
            setImmediate(closeDone);
          },
        }),
        onSignal: (signal, handler) => {
          handlers.set(signal, handler);
        },
        setExitCode: (code) => {
          shutdownExitCode = code;
        },
      });

      handlers.get('SIGTERM')?.();
      await waitForClose;

      assert.equal(shutdownExitCode, 1);
      const shutdownLogText = JSON.stringify(errors);
      assert.ok(shutdownLogText.includes('DATABASE_CLOSE_FAILED'));
      assert.ok(!shutdownLogText.includes('shutdown db secret'));
    } finally {
      console.error = originalConsoleError;
      console.log = originalConsoleLog;
    }
  });
});
