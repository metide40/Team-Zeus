import { Router } from 'express';
import { checkDatabase as defaultCheckDatabase } from '../../config/database';

export interface SystemRouterOptions {
  checkDatabase?: () => Promise<void>;
}

export function createSystemRouter(options: SystemRouterOptions = {}): Router {
  const systemRouter = Router();
  const checkDatabase = options.checkDatabase ?? defaultCheckDatabase;

  /**
   * @swagger
   * /health:
   *   get:
   *     summary: Check API health
   *     description: Checks whether the EchoMap Jimma API is running.
   *     tags: [System]
   *     responses:
   *       200:
   *         description: API is running successfully.
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 message:
   *                   type: string
   *                   example: EchoMap Jimma API is running
   *                 timestamp:
   *                   type: string
   *                   format: date-time
   */
  systemRouter.get('/health', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'EchoMap Jimma API is running',
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * @swagger
   * /health/database:
   *   get:
   *     summary: Check database health
   *     description: Checks connectivity to the PostgreSQL database.
   *     tags: [System]
   *     responses:
   *       200:
   *         description: Database connection is healthy.
   *       503:
   *         description: Database connection is unavailable.
   */
  systemRouter.get('/health/database', async (req, res) => {
    try {
      await checkDatabase();

      res.status(200).json({
        success: true,
        message: 'Database connection is healthy',
        database: 'connected',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      const errorName =
        error instanceof Error && error.name ? error.name : 'UnknownError';
      console.error(
        JSON.stringify({
          level: 'error',
          event: 'DATABASE_HEALTH_CHECK_FAILED',
          requestId: req.requestId ?? null,
          errorName,
        }),
      );

      res.status(503).json({
        success: false,
        message: 'Database connection is unavailable',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      });
    }
  });

  return systemRouter;
}

const systemRouter = createSystemRouter();

export default systemRouter;
