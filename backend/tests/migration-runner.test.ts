import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import type { PoolClient } from 'pg';

import {
  calculateChecksum,
  getMigrationStatus,
  MIGRATION_LOCK_KEY,
  MigrationError,
  runMigrations,
  SCHEMA_MIGRATIONS_TABLE,
} from '../src/database/migration-runner';
import type {
  AppliedMigration,
  MigrationRunnerOptions,
} from '../src/database/migration-types';

interface RecordedQuery {
  text: string;
  values?: unknown[];
}

interface MockPoolOptions {
  tableExists: boolean;
  appliedRows?: AppliedMigration[];
  existsError?: Error;
  selectError?: Error;
}

const tempDirs: string[] = [];

async function createTempMigrationsDir(
  files: Record<string, string>,
): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'echomap-migrations-'));
  tempDirs.push(dir);

  for (const [name, content] of Object.entries(files)) {
    await fs.writeFile(path.join(dir, name), content, 'utf8');
  }

  return dir;
}

function createMockPool(options: MockPoolOptions): {
  pool: NonNullable<MigrationRunnerOptions['pool']>;
  queries: RecordedQuery[];
  releaseCalls: Array<{ err?: Error | boolean }>;
} {
  const queries: RecordedQuery[] = [];
  const releaseCalls: Array<{ err?: Error | boolean }> = [];
  let tableExists = options.tableExists;
  const appliedRows = [...(options.appliedRows ?? [])];

  const client = {
    async query(text: string, values?: unknown[]) {
      queries.push({ text, values });
      const normalized = text.trim();

      if (normalized.includes('pg_advisory_lock')) {
        return { rows: [], rowCount: 1 };
      }

      if (normalized.includes('pg_advisory_unlock')) {
        return { rows: [{ pg_advisory_unlock: true }], rowCount: 1 };
      }

      if (normalized.startsWith('CREATE TABLE IF NOT EXISTS schema_migrations')) {
        tableExists = true;
        return { rows: [], rowCount: 0 };
      }

      if (normalized.includes('to_regclass($1)')) {
        if (options.existsError) {
          throw options.existsError;
        }

        return { rows: [{ exists: tableExists }], rowCount: 1 };
      }

      if (normalized.startsWith('SELECT name, checksum, applied_at AS "appliedAt"')) {
        if (options.selectError) {
          throw options.selectError;
        }

        if (!tableExists) {
          const err = new Error(
            `relation "${SCHEMA_MIGRATIONS_TABLE}" does not exist`,
          ) as Error & { code: string };
          err.code = '42P01';
          throw err;
        }

        return { rows: appliedRows, rowCount: appliedRows.length };
      }

      if (normalized === 'BEGIN' || normalized === 'COMMIT' || normalized === 'ROLLBACK') {
        return { rows: [], rowCount: 0 };
      }

      if (normalized.startsWith('INSERT INTO schema_migrations')) {
        const [name, checksum] = values as [string, string];
        appliedRows.push({ name, checksum, appliedAt: new Date() });
        return { rows: [], rowCount: 1 };
      }

      // Mock execution of migration SQL itself.
      return { rows: [], rowCount: 0 };
    },
    release(err?: Error | boolean) {
      releaseCalls.push({ err });
    },
  } as unknown as PoolClient;

  return {
    pool: {
      async connect() {
        return client;
      },
    },
    queries,
    releaseCalls,
  };
}

function assertReadOnlyQueries(queries: RecordedQuery[]): void {
  const mutatingPattern = /\b(CREATE|INSERT|UPDATE|DELETE|ALTER|DROP|TRUNCATE)\b/i;

  for (const query of queries) {
    assert.doesNotMatch(
      query.text,
      mutatingPattern,
      `Expected read-only query, but saw: ${query.text}`,
    );
  }
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }
});

describe('migration-runner read-only status', () => {
  it('reports applied, pending, modified, and missing migrations when tracking table exists', async () => {
    const appliedSql = 'SELECT 1;\n';
    const modifiedSql = 'SELECT 2; -- edited\n';
    const pendingSql = 'SELECT 3;\n';

    const migrationsDir = await createTempMigrationsDir({
      '20260101000001_applied.sql': appliedSql,
      '20260101000002_modified.sql': modifiedSql,
      '20260101000004_pending.sql': pendingSql,
    });

    const appliedAt = new Date('2026-01-01T00:00:00.000Z');
    const mock = createMockPool({
      tableExists: true,
      appliedRows: [
        {
          name: '20260101000001_applied.sql',
          checksum: calculateChecksum(appliedSql),
          appliedAt,
        },
        {
          name: '20260101000002_modified.sql',
          checksum: calculateChecksum('SELECT 2;\n'),
          appliedAt,
        },
        {
          name: '20260101000003_missing.sql',
          checksum: calculateChecksum('SELECT 99;\n'),
          appliedAt,
        },
      ],
    });

    const status = await getMigrationStatus({ migrationsDir, pool: mock.pool });

    assert.deepEqual(status.applied, ['20260101000001_applied.sql']);
    assert.deepEqual(status.pending, ['20260101000004_pending.sql']);
    assert.deepEqual(status.modified, ['20260101000002_modified.sql']);
    assert.deepEqual(status.missing, ['20260101000003_missing.sql']);
    assert.equal(status.entries.length, 4);

    assertReadOnlyQueries(mock.queries);
    assert.equal(mock.releaseCalls.length, 1);
    assert.equal(mock.releaseCalls[0]?.err, undefined);
  });

  it('reports all discovered migrations as pending when tracking table does not exist', async () => {
    const migrationsDir = await createTempMigrationsDir({
      '20260101000001_first.sql': 'SELECT 1;\n',
      '20260101000002_second.sql': 'SELECT 2;\n',
    });

    const mock = createMockPool({ tableExists: false });

    const status = await getMigrationStatus({ migrationsDir, pool: mock.pool });

    assert.deepEqual(status.pending, [
      '20260101000001_first.sql',
      '20260101000002_second.sql',
    ]);
    assert.deepEqual(status.applied, []);
    assert.deepEqual(status.modified, []);
    assert.deepEqual(status.missing, []);
    assert.equal(status.entries.length, 2);
    assert.ok(status.entries.every((entry) => entry.status === 'pending'));

    // Should check existence without querying the absent table.
    assert.equal(
      mock.queries.some((query) => query.text.includes('FROM schema_migrations')),
      false,
    );
    assertReadOnlyQueries(mock.queries);

    // Advisory lock must still be acquired and released around the read.
    assert.equal(mock.queries[0]?.text, 'SELECT pg_advisory_lock($1::bigint)');
    assert.deepEqual(mock.queries[0]?.values, [MIGRATION_LOCK_KEY]);
    assert.equal(
      mock.queries[mock.queries.length - 1]?.text,
      'SELECT pg_advisory_unlock($1::bigint)',
    );
    assert.deepEqual(mock.queries[mock.queries.length - 1]?.values, [
      MIGRATION_LOCK_KEY,
    ]);
    assert.equal(mock.releaseCalls.length, 1);
  });

  it('does not issue CREATE, INSERT, UPDATE, or DELETE statements during status check', async () => {
    const migrationsDir = await createTempMigrationsDir({
      '20260101000001_init.sql': 'CREATE TABLE example (id INT);\n',
    });

    const absentMock = createMockPool({ tableExists: false });
    await getMigrationStatus({ migrationsDir, pool: absentMock.pool });
    assertReadOnlyQueries(absentMock.queries);

    const presentMock = createMockPool({ tableExists: true, appliedRows: [] });
    await getMigrationStatus({ migrationsDir, pool: presentMock.pool });
    assertReadOnlyQueries(presentMock.queries);
  });

  it('still initializes schema_migrations during runMigrations()', async () => {
    const migrationSql = 'SELECT 1;\n';
    const migrationsDir = await createTempMigrationsDir({
      '20260101000001_first.sql': migrationSql,
    });

    const mock = createMockPool({ tableExists: false });

    const result = await runMigrations({ migrationsDir, pool: mock.pool });

    assert.deepEqual(result.applied, ['20260101000001_first.sql']);
    assert.deepEqual(result.skipped, []);

    assert.ok(
      mock.queries.some((query) =>
        query.text.includes('CREATE TABLE IF NOT EXISTS schema_migrations'),
      ),
      'Expected runMigrations() to create schema_migrations table',
    );
    assert.ok(
      mock.queries.some((query) =>
        query.text.includes('INSERT INTO schema_migrations'),
      ),
      'Expected runMigrations() to record applied migration',
    );
    assert.equal(mock.releaseCalls.length, 1);
    assert.equal(mock.releaseCalls[0]?.err, undefined);
  });

  it('propagates genuine database errors from tracking table existence check', async () => {
    const migrationsDir = await createTempMigrationsDir({
      '20260101000001_first.sql': 'SELECT 1;\n',
    });

    const mock = createMockPool({
      tableExists: false,
      existsError: new Error('permission denied for schema public'),
    });

    await assert.rejects(
      () => getMigrationStatus({ migrationsDir, pool: mock.pool }),
      (error: unknown) => {
        assert.ok(error instanceof MigrationError);
        assert.match(error.message, /permission denied for schema public/);
        return true;
      },
    );

    assert.equal(mock.releaseCalls.length, 1);
    assert.equal(
      mock.queries[mock.queries.length - 1]?.text,
      'SELECT pg_advisory_unlock($1::bigint)',
    );
  });

  it('propagates genuine database errors when reading applied migrations', async () => {
    const migrationsDir = await createTempMigrationsDir({
      '20260101000001_first.sql': 'SELECT 1;\n',
    });

    const mock = createMockPool({
      tableExists: true,
      selectError: new Error('permission denied for table schema_migrations'),
    });

    await assert.rejects(
      () => getMigrationStatus({ migrationsDir, pool: mock.pool }),
      (error: unknown) => {
        assert.ok(error instanceof MigrationError);
        assert.match(
          error.message,
          /permission denied for table schema_migrations/,
        );
        return true;
      },
    );

    assert.equal(mock.releaseCalls.length, 1);
    assert.equal(
      mock.queries[mock.queries.length - 1]?.text,
      'SELECT pg_advisory_unlock($1::bigint)',
    );
  });
});
