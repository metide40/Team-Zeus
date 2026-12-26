import { Pool } from 'pg';
import { getEnv } from './env';

const POOL_SETTINGS = {
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
} as const;

export function createPool(connectionString: string): Pool {
  const pool = new Pool({
    connectionString,
    ...POOL_SETTINGS,
  });

  pool.on('error', (error) => {
    console.error('Unexpected PostgreSQL pool error:', error);
  });

  return pool;
}

let poolInstance: Pool | undefined;
let closePromise: Promise<void> | undefined;

export function getPool(): Pool {
  if (closePromise) {
    throw new Error('Database connection pool is shutting down.');
  }

  if (!poolInstance) {
    const { DATABASE_URL } = getEnv();
    poolInstance = createPool(DATABASE_URL);
  }

  return poolInstance;
}

export async function checkDatabase(): Promise<void> {
  await getPool().query('SELECT 1');
}

export function closeDatabase(): Promise<void> {
  if (closePromise) {
    return closePromise;
  }

  const activePool = poolInstance;

  if (!activePool) {
    return Promise.resolve();
  }

  poolInstance = undefined;

  closePromise = activePool.end().finally(() => {
    closePromise = undefined;
  });

  return closePromise;
}
