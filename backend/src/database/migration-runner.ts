import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { PoolClient } from 'pg';

import { getPool } from '../config/database';
import type {
  AppliedMigration,
  MigrationFile,
  MigrationPlan,
  MigrationRunnerOptions,
  MigrationRunResult,
  MigrationStatusEntry,
  MigrationStatusResult,
} from './migration-types';

export const DEFAULT_MIGRATIONS_DIR = path.resolve(
  __dirname,
  '../../migrations',
);

export const SCHEMA_MIGRATIONS_TABLE = 'schema_migrations';

// Stable PostgreSQL advisory lock key used to serialize migration runs across
// backend processes.
export const MIGRATION_LOCK_KEY = 1162103887;

export class MigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MigrationError';
  }
}

export function sanitizeErrorMessage(error: unknown): string {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unknown error';

  return rawMessage
    .replace(/(postgres(?:ql)?:\/\/)[^\s'"]+/gi, '$1[redacted]')
    .replace(/\b(password|pass|pwd)\s*=\s*[^\s;]+/gi, '$1=[redacted]');
}

export function compareMigrationNames(a: string, b: string): number {
  if (a < b) {
    return -1;
  }

  if (a > b) {
    return 1;
  }

  return 0;
}

export function calculateChecksum(sql: string): string {
  return createHash('sha256').update(sql, 'utf8').digest('hex');
}

export async function discoverMigrations(
  migrationsDir: string = DEFAULT_MIGRATIONS_DIR,
): Promise<MigrationFile[]> {
  let directoryEntries;

  try {
    directoryEntries = await fs.readdir(migrationsDir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new MigrationError(`Migrations directory not found: ${migrationsDir}`);
    }

    throw new MigrationError(
      `Failed to read migrations directory: ${sanitizeErrorMessage(error)}`,
    );
  }

  const migrationNames = directoryEntries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort(compareMigrationNames);

  const migrations: MigrationFile[] = [];

  for (const name of migrationNames) {
    const filePath = path.join(migrationsDir, name);

    try {
      const sql = await fs.readFile(filePath, 'utf8');

      migrations.push({
        name,
        filePath,
        sql,
        checksum: calculateChecksum(sql),
      });
    } catch (error) {
      throw new MigrationError(
        `Failed to read migration "${name}": ${sanitizeErrorMessage(error)}`,
      );
    }
  }

  return migrations;
}

export async function ensureSchemaMigrationsTable(
  client: PoolClient,
): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

export async function schemaMigrationsTableExists(
  client: PoolClient,
): Promise<boolean> {
  const result = await client.query<{ exists: boolean }>(
    'SELECT to_regclass($1) IS NOT NULL AS "exists"',
    [SCHEMA_MIGRATIONS_TABLE],
  );

  return result.rows[0]?.exists === true;
}

export async function getAppliedMigrations(
  client: PoolClient,
): Promise<AppliedMigration[]> {
  const result = await client.query<{
    name: string;
    checksum: string;
    appliedAt: Date;
  }>(`
    SELECT name, checksum, applied_at AS "appliedAt"
    FROM schema_migrations
    ORDER BY name ASC
  `);

  return result.rows.map((row) => ({
    name: row.name,
    checksum: row.checksum,
    appliedAt: row.appliedAt,
  }));
}

export function buildMigrationPlan(
  migrations: MigrationFile[],
  appliedMigrations: AppliedMigration[],
): MigrationPlan {
  const sortedMigrations = [...migrations].sort((a, b) =>
    compareMigrationNames(a.name, b.name),
  );
  const appliedByName = new Map(
    appliedMigrations.map((migration) => [migration.name, migration]),
  );
  const seenMigrationNames = new Set<string>();

  const entries: MigrationStatusEntry[] = [];
  const pending: MigrationFile[] = [];
  const applied: string[] = [];
  const modified: MigrationStatusEntry[] = [];

  for (const migration of sortedMigrations) {
    seenMigrationNames.add(migration.name);

    const appliedMigration = appliedByName.get(migration.name);

    if (!appliedMigration) {
      const entry: MigrationStatusEntry = {
        name: migration.name,
        status: 'pending',
        checksum: migration.checksum,
        appliedChecksum: null,
        appliedAt: null,
      };

      entries.push(entry);
      pending.push(migration);
      continue;
    }

    const isModified = appliedMigration.checksum !== migration.checksum;
    const entry: MigrationStatusEntry = {
      name: migration.name,
      status: isModified ? 'modified' : 'applied',
      checksum: migration.checksum,
      appliedChecksum: appliedMigration.checksum,
      appliedAt: appliedMigration.appliedAt,
    };

    entries.push(entry);

    if (isModified) {
      modified.push(entry);
    } else {
      applied.push(migration.name);
    }
  }

  const missing: MigrationStatusEntry[] = [];

  for (const appliedMigration of appliedMigrations) {
    if (seenMigrationNames.has(appliedMigration.name)) {
      continue;
    }

    const entry: MigrationStatusEntry = {
      name: appliedMigration.name,
      status: 'missing',
      checksum: null,
      appliedChecksum: appliedMigration.checksum,
      appliedAt: appliedMigration.appliedAt,
    };

    entries.push(entry);
    missing.push(entry);
  }

  entries.sort((a, b) => compareMigrationNames(a.name, b.name));

  return {
    entries,
    pending,
    applied,
    modified,
    missing,
  };
}

async function applyMigration(
  client: PoolClient,
  migration: MigrationFile,
): Promise<void> {
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    await client.query(migration.sql);

    await client.query(
      `INSERT INTO ${SCHEMA_MIGRATIONS_TABLE} (name, checksum)
       VALUES ($1, $2)`,
      [migration.name, migration.checksum],
    );

    await client.query('COMMIT');
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        throw new MigrationError(
          `Failed to apply migration "${migration.name}": ${sanitizeErrorMessage(
            error,
          )}; rollback also failed: ${sanitizeErrorMessage(rollbackError)}`,
        );
      }
    }

    throw new MigrationError(
      `Failed to apply migration "${migration.name}": ${sanitizeErrorMessage(
        error,
      )}`,
    );
  }
}

async function withMigrationClient<T>(
  options: MigrationRunnerOptions,
  operation: (client: PoolClient) => Promise<T>,
  ensureTrackingTable = true,
): Promise<T> {
  const pool = options.pool ?? getPool();
  let client: PoolClient;

  try {
    client = await pool.connect();
  } catch (error) {
    throw new MigrationError(
      `Unable to connect to PostgreSQL for migration operation: ${sanitizeErrorMessage(
        error,
      )}`,
    );
  }

  let lockAcquired = false;
  let operationFailed = false;

  try {
    try {
      await client.query('SELECT pg_advisory_lock($1::bigint)', [
        MIGRATION_LOCK_KEY,
      ]);
      lockAcquired = true;
    } catch (error) {
      throw new MigrationError(
        `Failed to acquire migration advisory lock: ${sanitizeErrorMessage(
          error,
        )}`,
      );
    }

    if (ensureTrackingTable) {
      try {
        await ensureSchemaMigrationsTable(client);
      } catch (error) {
        throw new MigrationError(
          `Failed to initialize ${SCHEMA_MIGRATIONS_TABLE} table: ${sanitizeErrorMessage(
            error,
          )}`,
        );
      }
    }

    return await operation(client);
  } catch (error) {
    operationFailed = true;
    throw error;
  } finally {
    let unlockError: unknown;

    try {
      if (lockAcquired) {
        await client.query('SELECT pg_advisory_unlock($1::bigint)', [
          MIGRATION_LOCK_KEY,
        ]);
      }
    } catch (error) {
      unlockError = error;
    }

    if (unlockError !== undefined) {
      const releaseError =
        unlockError instanceof Error ? unlockError : undefined;
      const unlockFailure = new MigrationError(
        `Failed to release migration advisory lock: ${sanitizeErrorMessage(
          unlockError,
        )}`,
      );

      client.release(releaseError);

      if (operationFailed) {
        console.error(unlockFailure.message);
      } else {
        throw unlockFailure;
      }
    } else {
      client.release();
    }
  }
}

export async function runMigrations(
  options: MigrationRunnerOptions = {},
): Promise<MigrationRunResult> {
  const migrations = await discoverMigrations(options.migrationsDir);
  const migrationsDir = options.migrationsDir ?? DEFAULT_MIGRATIONS_DIR;

  return withMigrationClient(options, async (client) => {
    let appliedMigrations: AppliedMigration[];

    try {
      appliedMigrations = await getAppliedMigrations(client);
    } catch (error) {
      throw new MigrationError(
        `Failed to read applied migrations: ${sanitizeErrorMessage(error)}`,
      );
    }

    const plan = buildMigrationPlan(migrations, appliedMigrations);

    if (plan.modified.length > 0) {
      throw new MigrationError(
        `Checksum mismatch detected for applied migration(s): ${plan.modified
          .map((entry) => entry.name)
          .join(', ')}. Applied migrations must not be edited.`,
      );
    }

    if (plan.missing.length > 0) {
      throw new MigrationError(
        `Applied migration file(s) are missing from ${migrationsDir}: ${plan.missing
          .map((entry) => entry.name)
          .join(', ')}. Applied migrations must not be deleted.`,
      );
    }

    const appliedNow: string[] = [];

    for (const migration of plan.pending) {
      await applyMigration(client, migration);
      appliedNow.push(migration.name);
    }

    return {
      applied: appliedNow,
      skipped: plan.applied,
    };
  });
}

export async function getMigrationStatus(
  options: MigrationRunnerOptions = {},
): Promise<MigrationStatusResult> {
  const migrations = await discoverMigrations(options.migrationsDir);

  return withMigrationClient(
    options,
    async (client) => {
      let appliedMigrations: AppliedMigration[];

      try {
        const tableExists = await schemaMigrationsTableExists(client);
        appliedMigrations = tableExists
          ? await getAppliedMigrations(client)
          : [];
      } catch (error) {
        throw new MigrationError(
          `Failed to read applied migrations: ${sanitizeErrorMessage(error)}`,
        );
      }

      const plan = buildMigrationPlan(migrations, appliedMigrations);

      return {
        entries: plan.entries,
        applied: plan.applied,
        pending: plan.pending.map((migration) => migration.name),
        modified: plan.modified.map((entry) => entry.name),
        missing: plan.missing.map((entry) => entry.name),
      };
    },
    false,
  );
}
