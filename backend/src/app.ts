import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';

import { checkDatabase } from './config/database';
import { swaggerSpec } from './config/swagger';

const app = express();

app.use(cors());
app.use(express.json());

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/api-docs.json', (_req, res) => {
  res.status(200).json(swaggerSpec);
});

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
app.get('/api/v1/health', (_req, res) => {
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
app.get('/api/v1/health/database', async (_req, res) => {
  try {
    await checkDatabase();

    res.status(200).json({
      success: true,
      message: 'Database connection is healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Database health check failed:', error);

    res.status(503).json({
      success: false,
      message: 'Database connection is unavailable',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

export default app;
