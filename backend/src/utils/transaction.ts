import type { Pool, PoolClient } from 'pg';
import { getPool } from '../config/database';

/**
 * Execute a callback inside a single PostgreSQL transaction using one
 * checked-out PoolClient. Always releases the client in finally.
 * If the callback fails, attempts ROLLBACK safely without masking the
 * original error.
 */
export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>,
  pool: Pick<Pool, 'connect'> = getPool(),
): Promise<T> {
  const client = await pool.connect();
  let hasOriginalError = false;
  let rollbackError: unknown;

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    hasOriginalError = true;

    try {
      await client.query('ROLLBACK');
    } catch (rbError) {
      rollbackError = rbError;
    }

    throw error;
  } finally {
    try {
      if (rollbackError instanceof Error) {
        client.release(rollbackError);
      } else if (rollbackError !== undefined) {
        client.release(new Error('Transaction rollback failed.'));
      } else {
        client.release();
      }
    } catch (releaseError) {
      if (!hasOriginalError) {
        throw releaseError;
      }
    }
  }
}
