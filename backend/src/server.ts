import app from './app';
import { checkDatabase, closeDatabase } from './config/database';
import { getEnv } from './config/env';

async function startServer(): Promise<void> {
  try {
    const env = getEnv();

    await checkDatabase();

    console.log('PostgreSQL connection established successfully.');

    const server = app.listen(env.PORT, () => {
      console.log(`EchoMap API running on port ${env.PORT}`);
    });

    const shutdown = (signal: string): void => {
      console.log(`${signal} received. Shutting down gracefully...`);

      server.close(async (error) => {
        try {
          await closeDatabase();

          if (error) {
            console.error('Server shutdown error:', error);
            process.exitCode = 1;
            return;
          }

          console.log('Database connection pool closed.');
          process.exitCode = 0;
        } catch (shutdownError) {
          console.error('Database shutdown error:', shutdownError);
          process.exitCode = 1;
        }
      });
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start EchoMap API:', error);
    await closeDatabase();
    process.exitCode = 1;
  }
}

void startServer();
