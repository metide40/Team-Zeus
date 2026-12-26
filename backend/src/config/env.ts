import path from 'node:path';
import dotenv from 'dotenv';

// Load the backend's .env file regardless of the process working directory.
// Existing process environment variables take precedence over file values.
dotenv.config({
  path: path.resolve(__dirname, '../../.env'),
  quiet: true,
});

export type NodeEnv = 'development' | 'test' | 'production';

export interface EnvConfig {
  NODE_ENV: NodeEnv;
  PORT: number;
  DATABASE_URL: string;
}

export class EnvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvValidationError';
  }
}

const DEFAULT_NODE_ENV: NodeEnv = 'development';
const DEFAULT_PORT = 5000;
const VALID_NODE_ENVS: readonly NodeEnv[] = [
  'development',
  'test',
  'production',
];

function parseNodeEnv(
  value: string | undefined,
  errors: string[],
): NodeEnv {
  const normalized = value?.trim();

  if (!normalized) {
    return DEFAULT_NODE_ENV;
  }

  if (!VALID_NODE_ENVS.includes(normalized as NodeEnv)) {
    errors.push(
      `NODE_ENV must be one of: ${VALID_NODE_ENVS.join(', ')}.`,
    );
    return DEFAULT_NODE_ENV;
  }

  return normalized as NodeEnv;
}

function parsePort(value: string | undefined, errors: string[]): number {
  const normalized = value?.trim();

  if (!normalized) {
    return DEFAULT_PORT;
  }

  if (!/^\d+$/.test(normalized)) {
    errors.push('PORT must be an integer between 1 and 65535.');
    return DEFAULT_PORT;
  }

  const port = Number(normalized);

  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
    errors.push('PORT must be an integer between 1 and 65535.');
    return DEFAULT_PORT;
  }

  return port;
}

function parseDatabaseUrl(
  value: string | undefined,
  errors: string[],
): string {
  const normalized = value?.trim();

  if (!normalized) {
    errors.push(
      'DATABASE_URL is required and must be a valid PostgreSQL connection URL.',
    );
    return '';
  }

  try {
    const parsedUrl = new URL(normalized);

    if (
      parsedUrl.protocol !== 'postgres:' &&
      parsedUrl.protocol !== 'postgresql:'
    ) {
      errors.push(
        'DATABASE_URL must use the postgres:// or postgresql:// protocol.',
      );
      return normalized;
    }

    const databasePath = parsedUrl.pathname.replace(/^\//, '');
    const hasConnectionTarget =
      parsedUrl.hostname.length > 0 ||
      parsedUrl.searchParams.has('host') ||
      databasePath.length > 0;

    if (!hasConnectionTarget) {
      errors.push('DATABASE_URL must include a database host or name.');
    }
  } catch {
    errors.push('DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  return normalized;
}

/**
 * Validate environment values from the given source. The raw DATABASE_URL is
 * never included in error messages so credentials cannot be leaked.
 */
export function parseEnv(
  source: NodeJS.ProcessEnv = process.env,
): EnvConfig {
  const errors: string[] = [];

  const NODE_ENV = parseNodeEnv(source.NODE_ENV, errors);
  const PORT = parsePort(source.PORT, errors);
  const DATABASE_URL = parseDatabaseUrl(source.DATABASE_URL, errors);

  if (errors.length > 0) {
    throw new EnvValidationError(
      `Invalid environment configuration:\n${errors
        .map((error) => `- ${error}`)
        .join('\n')}`,
    );
  }

  return {
    NODE_ENV,
    PORT,
    DATABASE_URL,
  };
}

export function getEnv(): EnvConfig {
  return parseEnv(process.env);
}
