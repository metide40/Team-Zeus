import type { Pool } from 'pg';

export interface MigrationFile {
  name: string;
  filePath: string;
  sql: string;
  checksum: string;
}

export interface AppliedMigration {
  name: string;
  checksum: string;
  appliedAt: Date;
}

export type MigrationState =
  | 'applied'
  | 'pending'
  | 'modified'
  | 'missing';

export interface MigrationStatusEntry {
  name: string;
  status: MigrationState;
  checksum: string | null;
  appliedChecksum: string | null;
  appliedAt: Date | null;
}

export interface MigrationPlan {
  entries: MigrationStatusEntry[];
  pending: MigrationFile[];
  applied: string[];
  modified: MigrationStatusEntry[];
  missing: MigrationStatusEntry[];
}

export interface MigrationRunResult {
  applied: string[];
  skipped: string[];
}

export interface MigrationStatusResult {
  entries: MigrationStatusEntry[];
  applied: string[];
  pending: string[];
  modified: string[];
  missing: string[];
}

export interface MigrationRunnerOptions {
  migrationsDir?: string;
  /**
   * Optional test/custom pool provider. Production code defaults to the
   * centralized getPool() instance.
   */
  pool?: Pick<Pool, 'connect'>;
}
