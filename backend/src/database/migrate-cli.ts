import { closeDatabase } from '../config/database';
import {
  getMigrationStatus,
  runMigrations,
  sanitizeErrorMessage,
} from './migration-runner';
import type { MigrationStatusResult } from './migration-types';

function printStatus(status: MigrationStatusResult): void {
  if (status.entries.length === 0) {
    console.log('No migration files found.');
    return;
  }

  for (const entry of status.entries) {
    let line = `[${entry.status.toUpperCase()}] ${entry.name}`;

    if (entry.appliedAt) {
      line += ` (applied ${entry.appliedAt.toISOString()})`;
    }

    if (entry.status === 'modified') {
      line += ` (applied checksum ${entry.appliedChecksum}, current checksum ${entry.checksum})`;
    }

    console.log(line);
  }

  console.log(
    `Summary: ${status.applied.length} applied, ${status.pending.length} pending, ${status.modified.length} modified, ${status.missing.length} missing.`,
  );
}

async function main(): Promise<void> {
  const command = process.argv[2] ?? 'up';

  if (command === 'up' || command === 'migrate') {
    const result = await runMigrations();

    console.log(
      `Applied ${result.applied.length} migration(s); skipped ${result.skipped.length} already applied migration(s).`,
    );

    for (const name of result.applied) {
      console.log(`  applied: ${name}`);
    }

    for (const name of result.skipped) {
      console.log(`  skipped: ${name}`);
    }

    return;
  }

  if (command === 'status') {
    const status = await getMigrationStatus();
    printStatus(status);
    return;
  }

  throw new Error(
    `Unknown migration command "${command}". Use "up" or "status".`,
  );
}

async function runCli(): Promise<void> {
  try {
    await main();
  } catch (error) {
    console.error(`Migration command failed: ${sanitizeErrorMessage(error)}`);
    process.exitCode = 1;
  }

  try {
    await closeDatabase();
  } catch (error) {
    console.error(
      `Failed to close database pool: ${sanitizeErrorMessage(error)}`,
    );
    process.exitCode = 1;
  }
}

void runCli();
