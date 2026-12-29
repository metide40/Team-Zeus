import app from './app';
import {
  checkDatabase as defaultCheckDatabase,
  closeDatabase as defaultCloseDatabase,
} from './config/database';
import { getEnv as defaultGetEnv, type EnvConfig } from './config/env';

function getErrorName(error: unknown): string {
  return error instanceof Error && error.name ? error.name : 'UnknownError';
}

function logSanitizedEvent(
  level: 'info' | 'error',
  event: string,
  details: Record<string, string | number | null> = {},
): void {
  const line = JSON.stringify({ level, event, ...details });
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
}

export interface ServerDeps {
  getEnv: () => EnvConfig;
  checkDatabase: () => Promise<void>;
  closeDatabase: () => Promise<void>;
  listen: (port: number) => {
    close: (cb: (error?: Error) => void) => void;
  };
  onSignal: (signal: 'SIGINT' | 'SIGTERM', handler: () => void) => void;
  setExitCode: (code: number) => void;
}

const defaultDeps: ServerDeps = {
  getEnv: defaultGetEnv,
  checkDatabase: defaultCheckDatabase,
  closeDatabase: defaultCloseDatabase,
  listen: (port: number) =>
    app.listen(port, () => {
      logSanitizedEvent('info', 'SERVER_STARTED', { port });
    }),
  onSignal: (signal, handler) => {
    process.once(signal, handler);
  },
  setExitCode: (code: number) => {
    process.exitCode = code;
  },
};

export async function startServer(
  deps: ServerDeps = defaultDeps,
): Promise<void> {
  try {
    const env = deps.getEnv();

    await deps.checkDatabase();
    logSanitizedEvent('info', 'DATABASE_CONNECTED');

    const server = deps.listen(env.PORT);

    const shutdown = (signal: 'SIGINT' | 'SIGTERM'): void => {
      logSanitizedEvent('info', 'SHUTDOWN_STARTED', { signal });

      server.close(async (error) => {
        let failed = false;

        if (error) {
          failed = true;
          logSanitizedEvent('error', 'SERVER_SHUTDOWN_FAILED', {
            errorName: getErrorName(error),
          });
        }

        try {
          await deps.closeDatabase();
          logSanitizedEvent('info', 'DATABASE_CLOSED');
        } catch (shutdownError) {
          failed = true;
          logSanitizedEvent('error', 'DATABASE_CLOSE_FAILED', {
            errorName: getErrorName(shutdownError),
          });
        }

        deps.setExitCode(failed ? 1 : 0);
      });
    };

    deps.onSignal('SIGINT', () => shutdown('SIGINT'));
    deps.onSignal('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    logSanitizedEvent('error', 'SERVER_STARTUP_FAILED', {
      errorName: getErrorName(error),
    });

    try {
      await deps.closeDatabase();
    } catch (closeError) {
      logSanitizedEvent('error', 'DATABASE_CLOSE_FAILED', {
        errorName: getErrorName(closeError),
      });
    }

    deps.setExitCode(1);
  }
}

if (require.main === module) {
  void startServer();
}
