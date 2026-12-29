import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import type { PoolClient } from 'pg';

import {
  buildMigrationPlan,
  calculateChecksum,
  DEFAULT_MIGRATIONS_DIR,
  discoverMigrations,
  MIGRATION_LOCK_KEY,
  MigrationError,
  runMigrations,
} from '../src/database/migration-runner';
import type {
  AppliedMigration,
  MigrationRunnerOptions,
} from '../src/database/migration-types';

interface RecordedQuery {
  text: string;
  values?: unknown[];
}

interface MockExecutionOptions {
  appliedRows?: AppliedMigration[];
  failOnSqlMatch?: RegExp;
  failUnlock?: Error;
}

const tempDirs: string[] = [];

async function createTempDir(files: Record<string, string>): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'echomap-schema-test-'));
  tempDirs.push(dir);

  for (const [name, content] of Object.entries(files)) {
    await fs.writeFile(path.join(dir, name), content, 'utf8');
  }

  return dir;
}

function createMockPool(options: MockExecutionOptions = {}): {
  pool: NonNullable<MigrationRunnerOptions['pool']>;
  queries: RecordedQuery[];
  appliedRows: AppliedMigration[];
  releaseCalls: Array<{ err?: Error | boolean }>;
} {
  const queries: RecordedQuery[] = [];
  const appliedRows: AppliedMigration[] = [...(options.appliedRows ?? [])];
  const releaseCalls: Array<{ err?: Error | boolean }> = [];

  const client = {
    async query(text: string, values?: unknown[]) {
      queries.push({ text, values });
      const trimmed = text.trim();

      if (trimmed.includes('pg_advisory_lock')) {
        return { rows: [], rowCount: 1 };
      }

      if (trimmed.includes('pg_advisory_unlock')) {
        if (options.failUnlock) {
          throw options.failUnlock;
        }
        return { rows: [{ pg_advisory_unlock: true }], rowCount: 1 };
      }

      if (trimmed.startsWith('CREATE TABLE IF NOT EXISTS schema_migrations')) {
        return { rows: [], rowCount: 0 };
      }

      if (trimmed.startsWith('SELECT name, checksum, applied_at')) {
        return { rows: appliedRows, rowCount: appliedRows.length };
      }

      if (trimmed === 'BEGIN' || trimmed === 'COMMIT' || trimmed === 'ROLLBACK') {
        return { rows: [], rowCount: 0 };
      }

      if (trimmed.startsWith('INSERT INTO schema_migrations')) {
        const [name, checksum] = values as [string, string];
        appliedRows.push({ name, checksum, appliedAt: new Date() });
        return { rows: [], rowCount: 1 };
      }

      if (options.failOnSqlMatch && options.failOnSqlMatch.test(text)) {
        throw new Error('simulated PostgreSQL syntax error in migration');
      }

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
    appliedRows,
    releaseCalls,
  };
}

/**
 * Strip single-line comments, block comments, single-quoted strings, and
 * dollar-quoted PL/pgSQL bodies so static checks inspect top-level DDL only.
 */
function stripCommentsAndBodies(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\$\$[\s\S]*?\$\$/g, '$$$$')
    .replace(/'(?:''|[^'])*'/g, "''");
}

function stripCommentsOnly(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
}

function normalizeSql(sql: string): string {
  return stripCommentsOnly(sql).replace(/\s+/g, ' ').trim();
}

function extractCheckBody(normalizedSql: string, constraintName: string): string {
  const headerPattern = new RegExp(
    `CONSTRAINT\\s+${constraintName}\\s+CHECK\\s*\\(`,
    'i',
  );
  const match = headerPattern.exec(normalizedSql);
  assert.ok(match, `Expected CHECK constraint "${constraintName}" to be defined`);

  const start = match.index + match[0].length;
  let depth = 1;
  let index = start;

  while (index < normalizedSql.length && depth > 0) {
    const ch = normalizedSql[index];
    if (ch === '(') {
      depth += 1;
    } else if (ch === ')') {
      depth -= 1;
    }
    index += 1;
  }

  assert.equal(depth, 0, `Unbalanced parentheses in CHECK "${constraintName}"`);
  return normalizedSql.slice(start, index - 1).trim();
}

function extractSingleQuotedValues(expression: string): string[] {
  return [...expression.matchAll(/'([^']+)'/g)].map((m) => m[1]!);
}

function assertBalancedParentheses(sql: string, name: string): void {
  let depth = 0;

  for (const ch of sql) {
    if (ch === '(') {
      depth += 1;
    } else if (ch === ')') {
      depth -= 1;
      assert.ok(depth >= 0, `Unmatched ")" in ${name}`);
    }
  }

  assert.equal(depth, 0, `Unbalanced parentheses (depth=${depth}) in ${name}`);
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }
});

describe('migration runner discovery, integrity, and transactions', () => {
  it('discovers only .sql files in deterministic ascending order and ignores non-SQL files', async () => {
    const dir = await createTempDir({
      'README.md': '# ignore me\n',
      'notes.txt': 'ignore\n',
      '20260101000003_third.sql': 'SELECT 3;\n',
      '20260101000001_first.sql': 'SELECT 1;\n',
      '20260101000002_second.sql': 'SELECT 2;\n',
    });

    const discovered = await discoverMigrations(dir);

    assert.deepEqual(
      discovered.map((m) => m.name),
      [
        '20260101000001_first.sql',
        '20260101000002_second.sql',
        '20260101000003_third.sql',
      ],
    );
    assert.equal(
      discovered[0]?.checksum,
      calculateChecksum('SELECT 1;\n'),
    );
  });

  it('throws MigrationError when migrations directory does not exist', async () => {
    const missingDir = path.join(os.tmpdir(), 'echomap-nonexistent-dir-xyz');

    await assert.rejects(
      () => discoverMigrations(missingDir),
      (error: unknown) => {
        assert.ok(error instanceof MigrationError);
        assert.match(error.message, /not found/i);
        return true;
      },
    );
  });

  it('computes deterministic SHA-256 checksums that detect content changes', () => {
    const a = calculateChecksum('CREATE TABLE t (id UUID);\n');
    const b = calculateChecksum('CREATE TABLE t (id UUID);\n');
    const c = calculateChecksum('CREATE TABLE t (id TEXT);\n');

    assert.equal(a, b);
    assert.match(a, /^[0-9a-f]{64}$/);
    assert.notEqual(a, c);
  });

  it('skips already applied migrations and refuses modified or missing applied files', async () => {
    const sql1 = 'SELECT 1;\n';
    const sql2 = 'SELECT 2;\n';
    const appliedAt = new Date('2026-01-01T00:00:00.000Z');

    const skipDir = await createTempDir({
      '20260101000001_one.sql': sql1,
      '20260101000002_two.sql': sql2,
    });
    const skipMock = createMockPool({
      appliedRows: [
        {
          name: '20260101000001_one.sql',
          checksum: calculateChecksum(sql1),
          appliedAt,
        },
      ],
    });
    const skipResult = await runMigrations({
      migrationsDir: skipDir,
      pool: skipMock.pool,
    });
    assert.deepEqual(skipResult.skipped, ['20260101000001_one.sql']);
    assert.deepEqual(skipResult.applied, ['20260101000002_two.sql']);

    // Modified checksum must fail before running any SQL.
    const modifiedMock = createMockPool({
      appliedRows: [
        {
          name: '20260101000001_one.sql',
          checksum: calculateChecksum('SELECT 999;\n'),
          appliedAt,
        },
      ],
    });
    await assert.rejects(
      () =>
        runMigrations({
          migrationsDir: skipDir,
          pool: modifiedMock.pool,
        }),
      (error: unknown) => {
        assert.ok(error instanceof MigrationError);
        assert.match(error.message, /Checksum mismatch/);
        return true;
      },
    );
    assert.equal(
      modifiedMock.queries.some((q) => q.text === 'BEGIN'),
      false,
    );
    assert.equal(modifiedMock.releaseCalls.length, 1);

    // Missing applied migration must fail before running any SQL.
    const missingMock = createMockPool({
      appliedRows: [
        {
          name: '20260101000000_deleted.sql',
          checksum: calculateChecksum('SELECT 0;\n'),
          appliedAt,
        },
      ],
    });
    await assert.rejects(
      () =>
        runMigrations({
          migrationsDir: skipDir,
          pool: missingMock.pool,
        }),
      (error: unknown) => {
        assert.ok(error instanceof MigrationError);
        assert.match(error.message, /missing/i);
        return true;
      },
    );
    assert.equal(missingMock.releaseCalls.length, 1);
  });

  it('rolls back failed migration, skips tracking record, stops later files, and releases lock/client', async () => {
    const dir = await createTempDir({
      '20260101000001_ok.sql': 'CREATE TABLE ok_table (id INT);\n',
      '20260101000002_bad.sql': 'CREATE TABLE bad_table (BROKEN SYNTAX);\n',
      '20260101000003_later.sql': 'CREATE TABLE later_table (id INT);\n',
    });

    const mock = createMockPool({ failOnSqlMatch: /BROKEN SYNTAX/ });

    await assert.rejects(
      () => runMigrations({ migrationsDir: dir, pool: mock.pool }),
      (error: unknown) => {
        assert.ok(error instanceof MigrationError);
        assert.match(error.message, /20260101000002_bad\.sql/);
        return true;
      },
    );

    assert.deepEqual(
      mock.appliedRows.map((r) => r.name),
      ['20260101000001_ok.sql'],
    );
    assert.ok(mock.queries.some((q) => q.text === 'ROLLBACK'));
    assert.equal(
      mock.queries.some((q) => q.text.includes('later_table')),
      false,
    );
    assert.deepEqual(mock.queries[mock.queries.length - 1], {
      text: 'SELECT pg_advisory_unlock($1::bigint)',
      values: [MIGRATION_LOCK_KEY],
    });
    assert.equal(mock.releaseCalls.length, 1);
    assert.equal(mock.releaseCalls[0]?.err, undefined);
  });

  it('passes unlock error to client.release when advisory unlock fails', async () => {
    const dir = await createTempDir({
      '20260101000001_ok.sql': 'SELECT 1;\n',
    });
    const unlockError = new Error('connection lost during unlock');
    const mock = createMockPool({ failUnlock: unlockError });

    await assert.rejects(
      () => runMigrations({ migrationsDir: dir, pool: mock.pool }),
      (error: unknown) => {
        assert.ok(error instanceof MigrationError);
        assert.match(error.message, /release migration advisory lock/i);
        return true;
      },
    );

    assert.equal(mock.releaseCalls.length, 1);
    assert.equal(mock.releaseCalls[0]?.err, unlockError);
  });

  it('handles plan building with unique migration names cleanly', () => {
    const plan = buildMigrationPlan(
      [
        {
          name: '20260101000002_b.sql',
          filePath: '/tmp/b.sql',
          sql: 'SELECT 2;',
          checksum: calculateChecksum('SELECT 2;'),
        },
        {
          name: '20260101000001_a.sql',
          filePath: '/tmp/a.sql',
          sql: 'SELECT 1;',
          checksum: calculateChecksum('SELECT 1;'),
        },
      ],
      [],
    );

    assert.deepEqual(
      plan.pending.map((m) => m.name),
      ['20260101000001_a.sql', '20260101000002_b.sql'],
    );
  });
});

describe('EchoMap Jimma SQL migrations (static validation + mocked dry-run)', () => {
  const EXPECTED_MIGRATIONS = [
    '20261225200001_create_trigger_functions.sql',
    '20261225200002_create_users.sql',
    '20261225200003_create_pin_categories.sql',
    '20261225200004_create_service_area_boundaries.sql',
    '20261225200005_create_pins.sql',
    '20261225200006_create_pin_media_and_participation.sql',
    '20261225200007_create_moderation_and_audit.sql',
    '20261225200008_create_heritage_contributions.sql',
  ];

  const EXPECTED_TABLES = [
    'users',
    'pin_categories',
    'service_area_boundaries',
    'pins',
    'pin_photos',
    'pin_confirmations',
    'pin_progress_feedback',
    'pin_status_history',
    'flags',
    'audit_logs',
    'heritage_contributions',
  ];

  it('contains exactly the 8 approved unblocked migrations with valid timestamp naming', async () => {
    const migrations = await discoverMigrations(DEFAULT_MIGRATIONS_DIR);

    assert.deepEqual(
      migrations.map((m) => m.name),
      EXPECTED_MIGRATIONS,
    );

    for (const migration of migrations) {
      assert.match(migration.name, /^\d{14}_[a-z0-9_]+\.sql$/);
      assert.ok(migration.sql.trim().length > 0);
    }

    // Confirm deferred migrations are not present.
    const names = migrations.map((m) => m.name);
    assert.equal(
      names.some((n) => n.includes('auth_sessions')),
      false,
    );
    assert.equal(
      names.some((n) => n.includes('notifications')),
      false,
    );
  });

  it('obeys Task 2 runner and safety rules (no tx control, CONCURRENTLY, extensions, or roles)', async () => {
    const migrations = await discoverMigrations(DEFAULT_MIGRATIONS_DIR);

    for (const migration of migrations) {
      const topLevel = stripCommentsAndBodies(migration.sql);
      const noComments = stripCommentsOnly(migration.sql);

      assert.doesNotMatch(
        topLevel,
        /\b(BEGIN|COMMIT|ROLLBACK|SAVEPOINT)\b/i,
        `Forbidden transaction control keyword in ${migration.name}`,
      );
      assert.doesNotMatch(
        noComments,
        /\bCREATE\s+(?:UNIQUE\s+)?INDEX\s+CONCURRENTLY\b/i,
        `Forbidden CONCURRENTLY index in ${migration.name}`,
      );
      assert.doesNotMatch(
        noComments,
        /\b(CREATE\s+EXTENSION|CREATE\s+ROLE|ALTER\s+ROLE|GRANT\s+|REVOKE\s+|DROP\s+DATABASE|DROP\s+TABLE)\b/i,
        `Forbidden extension/role/destructive DDL in ${migration.name}`,
      );
      assert.doesNotMatch(
        noComments,
        /\b(uuid_generate_v4|citext|pg_trgm)\b/i,
        `Forbidden extension dependency in ${migration.name}`,
      );
      assert.doesNotMatch(
        noComments,
        /\bON\s+DELETE\s+CASCADE\b/i,
        `Unexpected ON DELETE CASCADE in ${migration.name}`,
      );

      assertBalancedParentheses(noComments, migration.name);
    }
  });

  it('satisfies table, foreign-key, and trigger-function dependency ordering', async () => {
    const migrations = await discoverMigrations(DEFAULT_MIGRATIONS_DIR);
    const createdFunctions = new Set<string>();
    const createdTables = new Set<string>();

    for (const migration of migrations) {
      const sql = stripCommentsOnly(migration.sql);

      for (const match of sql.matchAll(
        /CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+([a-z_][a-z0-9_]*)\s*\(/gi,
      )) {
        createdFunctions.add(match[1]!.toLowerCase());
      }

      for (const match of sql.matchAll(
        /CREATE\s+TABLE\s+([a-z_][a-z0-9_]*)\s*\(/gi,
      )) {
        const tableName = match[1]!.toLowerCase();
        assert.equal(
          createdTables.has(tableName),
          false,
          `Duplicate CREATE TABLE ${tableName} in ${migration.name}`,
        );
        createdTables.add(tableName);
      }

      for (const match of sql.matchAll(
        /REFERENCES\s+([a-z_][a-z0-9_]*)\s*\(/gi,
      )) {
        const refTable = match[1]!.toLowerCase();
        assert.ok(
          createdTables.has(refTable),
          `Migration ${migration.name} references table "${refTable}" before it is created`,
        );
      }

      for (const match of sql.matchAll(
        /EXECUTE\s+FUNCTION\s+([a-z_][a-z0-9_]*)\s*\(/gi,
      )) {
        const fnName = match[1]!.toLowerCase();
        assert.ok(
          createdFunctions.has(fnName),
          `Migration ${migration.name} executes function "${fnName}" before it is created`,
        );
      }
    }

    assert.deepEqual([...createdTables], EXPECTED_TABLES);
    assert.deepEqual(
      [...createdFunctions],
      ['set_updated_at', 'prevent_append_only_mutation'],
    );
  });

  it('includes all approved key constraints, composite FKs, and triggers', async () => {
    const migrations = await discoverMigrations(DEFAULT_MIGRATIONS_DIR);
    const byName = new Map(migrations.map((m) => [m.name, m.sql]));

    const usersSql = byName.get('20261225200002_create_users.sql')!;
    assert.match(usersSql, /CONSTRAINT\s+uq_users_email\s+UNIQUE\s*\(email\)/);
    assert.match(usersSql, /email\s*=\s*LOWER\(email\)/);
    assert.match(usersSql, /email\s*!~\s*'\[\[:space:\]\]'/);
    assert.match(usersSql, /trg_users_set_updated_at/);

    const categoriesSql = byName.get('20261225200003_create_pin_categories.sql')!;
    assert.match(categoriesSql, /uq_pin_categories_id_pin_type/);
    assert.match(categoriesSql, /trg_pin_categories_set_updated_at/);
    assert.doesNotMatch(stripCommentsOnly(categoriesSql), /\bINSERT\s+INTO\b/i);

    const boundariesSql = byName.get(
      '20261225200004_create_service_area_boundaries.sql',
    )!;
    assert.match(boundariesSql, /geometry\(MultiPolygon,\s*4326\)/);
    assert.match(boundariesSql, /uq_active_service_area_boundary/);
    assert.doesNotMatch(stripCommentsOnly(boundariesSql), /\bINSERT\s+INTO\b/i);

    const pinsSql = byName.get('20261225200005_create_pins.sql')!;
    assert.match(pinsSql, /uq_pins_id_type/);
    assert.match(pinsSql, /fk_pins_category_type/);
    assert.match(pinsSql, /geometry\(Point,\s*4326\)/);
    assert.match(pinsSql, /idx_pins_location_public_gist/);
    assert.match(pinsSql, /idx_pins_public_recent/);
    assert.match(pinsSql, /idx_pins_public_type_created/);
    assert.match(pinsSql, /trg_pins_set_updated_at/);

    const participationSql = byName.get(
      '20261225200006_create_pin_media_and_participation.sql',
    )!;
    assert.match(participationSql, /exif_stripped\s+BOOLEAN\s+NOT\s+NULL\s+DEFAULT\s+FALSE/);
    assert.match(participationSql, /chk_pin_status_history_transition/);
    assert.match(participationSql, /uq_pin_status_history_initial/);
    assert.match(participationSql, /trg_pin_progress_feedback_set_updated_at/);
    assert.match(participationSql, /trg_pin_status_history_no_update_delete/);
    assert.match(participationSql, /trg_pin_status_history_no_truncate/);

    const modAuditSql = byName.get(
      '20261225200007_create_moderation_and_audit.sql',
    )!;
    assert.match(modAuditSql, /uq_flags_active_pin_reporter/);
    assert.match(modAuditSql, /trg_flags_set_updated_at/);
    assert.match(modAuditSql, /chk_audit_logs_actor_role_pairing/);
    assert.match(modAuditSql, /trg_audit_logs_no_update_delete/);
    assert.match(modAuditSql, /trg_audit_logs_no_truncate/);

    const heritageSql = byName.get(
      '20261225200008_create_heritage_contributions.sql',
    )!;
    assert.match(heritageSql, /heritage_pin_type\s+TEXT\s+NOT\s+NULL\s+DEFAULT\s+'CULTURAL_PLACE'/);
    assert.match(heritageSql, /fk_heritage_contrib_proposed_category/);
    assert.match(heritageSql, /fk_heritage_contrib_target_pin/);
    assert.match(heritageSql, /fk_heritage_contrib_resulting_pin/);
    assert.match(heritageSql, /ON\s+DELETE\s+SET\s+NULL\s+\(resulting_pin_id\)/);
    assert.match(heritageSql, /chk_heritage_contrib_resulting_pin/);
    assert.match(heritageSql, /trg_heritage_contributions_set_updated_at/);
  });

  it('runs all 8 real migrations end-to-end against a mocked pool and skips them on re-run', async () => {
    const firstMock = createMockPool();
    const firstRun = await runMigrations({
      migrationsDir: DEFAULT_MIGRATIONS_DIR,
      pool: firstMock.pool,
    });

    assert.deepEqual(firstRun.applied, EXPECTED_MIGRATIONS);
    assert.deepEqual(firstRun.skipped, []);
    assert.equal(
      firstMock.queries.filter((q) => q.text === 'BEGIN').length,
      EXPECTED_MIGRATIONS.length,
    );
    assert.equal(
      firstMock.queries.filter((q) => q.text === 'COMMIT').length,
      EXPECTED_MIGRATIONS.length,
    );
    assert.equal(firstMock.releaseCalls.length, 1);

    const secondMock = createMockPool({ appliedRows: firstMock.appliedRows });
    const secondRun = await runMigrations({
      migrationsDir: DEFAULT_MIGRATIONS_DIR,
      pool: secondMock.pool,
    });

    assert.deepEqual(secondRun.applied, []);
    assert.deepEqual(secondRun.skipped, EXPECTED_MIGRATIONS);
    assert.equal(
      secondMock.queries.some((q) => q.text === 'BEGIN'),
      false,
    );
  });

  it('enforces regression invariants for users migration (D-LEN and Q-12 deferred)', async () => {
    const migrations = await discoverMigrations(DEFAULT_MIGRATIONS_DIR);
    const usersSql = normalizeSql(
      migrations.find((m) => m.name === '20261225200002_create_users.sql')!.sql,
    );

    assert.match(usersSql, /\bdisplay_name\s+TEXT\s+NOT\s+NULL\b/i);
    assert.match(
      usersSql,
      /\bpreferred_language\s+TEXT\s+NOT\s+NULL\s+DEFAULT\s+'en'/i,
    );

    assert.doesNotMatch(usersSql, /\bchk_users_display_name_length\b/i);
    assert.doesNotMatch(usersSql, /\bchk_users_preferred_language\b/i);
    assert.doesNotMatch(
      usersSql,
      /\bCHECK\s*\([^;]*\bdisplay_name\b[^;]*\bBETWEEN\b/i,
    );
    assert.doesNotMatch(
      usersSql,
      /\bCHECK\s*\([^;]*\bpreferred_language\b/i,
    );
  });

  it('enforces regression invariants for pins migration (D-LEN and D-DUP deferred)', async () => {
    const migrations = await discoverMigrations(DEFAULT_MIGRATIONS_DIR);
    const pinsSql = normalizeSql(
      migrations.find((m) => m.name === '20261225200005_create_pins.sql')!.sql,
    );

    assert.match(pinsSql, /\btitle\s+TEXT\s+NOT\s+NULL\b/i);
    assert.match(pinsSql, /\bdescription\s+TEXT\s+NOT\s+NULL\b/i);

    assert.doesNotMatch(pinsSql, /\bduplicate_of_pin_id\b/i);
    assert.doesNotMatch(pinsSql, /\bfk_pins_duplicate_of\b/i);
    assert.doesNotMatch(pinsSql, /\bchk_pins_no_self_duplicate\b/i);
    assert.doesNotMatch(pinsSql, /\bidx_pins_duplicate_of\b/i);

    assert.doesNotMatch(pinsSql, /\bchk_pins_title_length\b/i);
    assert.doesNotMatch(pinsSql, /\bchk_pins_description_length\b/i);
    assert.doesNotMatch(
      pinsSql,
      /\bCHECK\s*\([^;]*\b(?:title|description)\b[^;]*\bBETWEEN\b/i,
    );
  });

  it('enforces regression invariants for moderation flags and append-only audit logs', async () => {
    const migrations = await discoverMigrations(DEFAULT_MIGRATIONS_DIR);
    const modAuditSql = normalizeSql(
      migrations.find(
        (m) => m.name === '20261225200007_create_moderation_and_audit.sql',
      )!.sql,
    );

    // Eight provisionally approved Q-15 flag reasons.
    const flagReasonCheck = extractCheckBody(modAuditSql, 'chk_flags_reason');
    assert.match(flagReasonCheck, /^reason\s+IN\s*\(.+\)$/i);
    assert.deepEqual(
      extractSingleQuotedValues(flagReasonCheck).sort(),
      [
        'DUPLICATE',
        'HARASSMENT',
        'MISINFORMATION',
        'OFF_TOPIC',
        'OTHER',
        'PRIVACY_CONCERN',
        'SPAM',
        'UNSAFE_CONTENT',
      ],
    );

    // Flag lifecycle statuses, reviewer completeness, timing, and active uniqueness.
    const flagStatusCheck = extractCheckBody(modAuditSql, 'chk_flags_status');
    assert.deepEqual(
      extractSingleQuotedValues(flagStatusCheck).sort(),
      ['ACTIONED', 'DISMISSED', 'OPEN', 'UNDER_REVIEW'],
    );

    const flagLifecycleCheck = extractCheckBody(
      modAuditSql,
      'chk_flags_review_lifecycle',
    );
    assert.match(
      flagLifecycleCheck,
      /\bstatus\s*=\s*'OPEN'\s+AND\s+reviewed_by\s+IS\s+NULL\s+AND\s+reviewed_at\s+IS\s+NULL\b/i,
    );
    assert.match(flagLifecycleCheck, /\bstatus\s*=\s*'UNDER_REVIEW'/i);
    assert.match(
      flagLifecycleCheck,
      /\bstatus\s+IN\s*\(\s*'DISMISSED'\s*,\s*'ACTIONED'\s*\)\s+AND\s+reviewed_by\s+IS\s+NOT\s+NULL\s+AND\s+reviewed_at\s+IS\s+NOT\s+NULL\b/i,
    );

    const flagReviewedAtCheck = extractCheckBody(
      modAuditSql,
      'chk_flags_reviewed_at_order',
    );
    assert.match(
      flagReviewedAtCheck,
      /\breviewed_at\s+IS\s+NULL\s+OR\s+reviewed_at\s*>=\s*created_at\b/i,
    );

    assert.match(
      modAuditSql,
      /CREATE\s+UNIQUE\s+INDEX\s+uq_flags_active_pin_reporter\s+ON\s+flags\s*\(\s*pin_id\s*,\s*reporter_id\s*\)\s+WHERE\s+status\s+IN\s*\(\s*'OPEN'\s*,\s*'UNDER_REVIEW'\s*\)/i,
    );

    // Audit actor-role pairing, JSONB object checks, and append-only triggers.
    const actorRoleCheck = extractCheckBody(
      modAuditSql,
      'chk_audit_logs_actor_role',
    );
    assert.deepEqual(
      extractSingleQuotedValues(actorRoleCheck).sort(),
      ['ADMIN', 'MODERATOR', 'RESIDENT', 'SYSTEM'],
    );

    const pairingCheck = extractCheckBody(
      modAuditSql,
      'chk_audit_logs_actor_role_pairing',
    );
    assert.match(
      pairingCheck,
      /\bactor_id\s+IS\s+NULL\s+AND\s+actor_role\s*=\s*'SYSTEM'/i,
    );
    assert.match(
      pairingCheck,
      /\bactor_id\s+IS\s+NOT\s+NULL\s+AND\s+actor_role\s+IN\s*\(\s*'RESIDENT'\s*,\s*'MODERATOR'\s*,\s*'ADMIN'\s*\)/i,
    );

    assert.match(
      extractCheckBody(modAuditSql, 'chk_audit_logs_before_data_object'),
      /\bbefore_data\s+IS\s+NULL\s+OR\s+jsonb_typeof\s*\(\s*before_data\s*\)\s*=\s*'object'/i,
    );
    assert.match(
      extractCheckBody(modAuditSql, 'chk_audit_logs_after_data_object'),
      /\bafter_data\s+IS\s+NULL\s+OR\s+jsonb_typeof\s*\(\s*after_data\s*\)\s*=\s*'object'/i,
    );

    assert.match(
      modAuditSql,
      /CREATE\s+TRIGGER\s+trg_audit_logs_no_update_delete\s+BEFORE\s+UPDATE\s+OR\s+DELETE\s+ON\s+audit_logs\s+FOR\s+EACH\s+ROW\s+EXECUTE\s+FUNCTION\s+prevent_append_only_mutation\s*\(\s*\)/i,
    );
    assert.match(
      modAuditSql,
      /CREATE\s+TRIGGER\s+trg_audit_logs_no_truncate\s+BEFORE\s+TRUNCATE\s+ON\s+audit_logs\s+FOR\s+EACH\s+STATEMENT\s+EXECUTE\s+FUNCTION\s+prevent_append_only_mutation\s*\(\s*\)/i,
    );
  });

  it('enforces regression invariants for heritage contributions (bidirectional resulting_pin_id, CULTURAL_PLACE FKs, review, location)', async () => {
    const migrations = await discoverMigrations(DEFAULT_MIGRATIONS_DIR);
    const heritageSql = normalizeSql(
      migrations.find(
        (m) => m.name === '20261225200008_create_heritage_contributions.sql',
      )!.sql,
    );

    // Bidirectional resulting_pin_id CHECK.
    const resultingPinCheck = extractCheckBody(
      heritageSql,
      'chk_heritage_contrib_resulting_pin',
    );
    assert.match(
      resultingPinCheck,
      /\bcontribution_type\s*=\s*'NEW_PLACE'\s+AND\s+status\s*=\s*'APPROVED'\s+AND\s+resulting_pin_id\s+IS\s+NOT\s+NULL\b/i,
    );
    assert.match(
      resultingPinCheck,
      /\bcontribution_type\s*<>\s*'NEW_PLACE'\s+OR\s+status\s*<>\s*'APPROVED'\s*\)\s+AND\s+resulting_pin_id\s+IS\s+NULL\b/i,
    );

    // Constant discriminator + composite FKs enforcing CULTURAL_PLACE compatibility.
    assert.match(
      extractCheckBody(heritageSql, 'chk_heritage_contrib_pin_type'),
      /^heritage_pin_type\s*=\s*'CULTURAL_PLACE'$/i,
    );
    assert.match(
      heritageSql,
      /CONSTRAINT\s+fk_heritage_contrib_proposed_category\s+FOREIGN\s+KEY\s*\(\s*proposed_category_id\s*,\s*heritage_pin_type\s*\)\s+REFERENCES\s+pin_categories\s*\(\s*id\s*,\s*pin_type\s*\)\s+ON\s+DELETE\s+RESTRICT/i,
    );
    assert.match(
      heritageSql,
      /CONSTRAINT\s+fk_heritage_contrib_target_pin\s+FOREIGN\s+KEY\s*\(\s*pin_id\s*,\s*heritage_pin_type\s*\)\s+REFERENCES\s+pins\s*\(\s*id\s*,\s*type\s*\)\s+ON\s+DELETE\s+RESTRICT/i,
    );
    assert.match(
      heritageSql,
      /CONSTRAINT\s+fk_heritage_contrib_resulting_pin\s+FOREIGN\s+KEY\s*\(\s*resulting_pin_id\s*,\s*heritage_pin_type\s*\)\s+REFERENCES\s+pins\s*\(\s*id\s*,\s*type\s*\)\s+ON\s+DELETE\s+SET\s+NULL\s*\(\s*resulting_pin_id\s*\)/i,
    );

    // Review completeness and timestamp ordering.
    const reviewCheck = extractCheckBody(
      heritageSql,
      'chk_heritage_contrib_review_completeness',
    );
    assert.match(
      reviewCheck,
      /\bstatus\s*=\s*'PENDING'\s+AND\s+reviewed_by\s+IS\s+NULL\s+AND\s+reviewed_at\s+IS\s+NULL\b/i,
    );
    assert.match(
      reviewCheck,
      /\bstatus\s+IN\s*\(\s*'APPROVED'\s*,\s*'REJECTED'\s*\)\s+AND\s+reviewed_by\s+IS\s+NOT\s+NULL\s+AND\s+reviewed_at\s+IS\s+NOT\s+NULL\b/i,
    );
    assert.match(
      extractCheckBody(heritageSql, 'chk_heritage_contrib_reviewed_at_order'),
      /\breviewed_at\s+IS\s+NULL\s+OR\s+reviewed_at\s*>=\s*created_at\b/i,
    );

    // Proposed location validation when non-null.
    const locationCheck = extractCheckBody(
      heritageSql,
      'chk_heritage_contrib_proposed_location_valid',
    );
    assert.match(locationCheck, /\bproposed_location\s+IS\s+NULL\s+OR\b/i);
    assert.match(locationCheck, /\bST_SRID\s*\(\s*proposed_location\s*\)\s*=\s*4326\b/i);
    assert.match(locationCheck, /\bNOT\s+ST_IsEmpty\s*\(\s*proposed_location\s*\)/i);
    assert.match(
      locationCheck,
      /\bST_X\s*\(\s*proposed_location\s*\)\s+BETWEEN\s+-180\s+AND\s+180\b/i,
    );
    assert.match(
      locationCheck,
      /\bST_Y\s*\(\s*proposed_location\s*\)\s+BETWEEN\s+-90\s+AND\s+90\b/i,
    );
  });
});
