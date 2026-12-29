import express, { type Express } from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';

import {
  parseCorsAllowedOrigins,
  validateCorsOrigin,
} from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorMiddleware } from './middleware/error.middleware';
import { notFoundMiddleware } from './middleware/not-found.middleware';
import { requestIdMiddleware } from './middleware/request-id.middleware';
import { createApiRouter, type ApiRouterOptions } from './routes';

export interface CreateAppOptions extends ApiRouterOptions {
  allowedOrigins?: string[];
}

export function createCorsOptions(
  allowedOrigins: string[],
): cors.CorsOptions {
  for (const origin of allowedOrigins) {
    const trimmed = origin.trim();
    const error =
      trimmed !== origin
        ? `CORS_ALLOWED_ORIGINS entry "${origin}" must not contain leading or trailing whitespace.`
        : validateCorsOrigin(origin);

    if (error) {
      throw new Error(error);
    }
  }

  const allowedSet = new Set(allowedOrigins);

  return {
    credentials: true,
    origin: (origin, callback) => {
      // Allow non-browser requests with no Origin header (e.g., curl, health checks).
      if (!origin) {
        callback(null, true);
        return;
      }

      if (allowedSet.has(origin)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
  };
}

function getDefaultAllowedOrigins(): string[] {
  return parseCorsAllowedOrigins(process.env.CORS_ALLOWED_ORIGINS);
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const allowedOrigins =
    options.allowedOrigins ?? getDefaultAllowedOrigins();

  app.use(requestIdMiddleware);
  app.use(cors(createCorsOptions(allowedOrigins)));
  app.use(express.json());

  // Swagger documentation
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.get('/api-docs.json', (_req, res) => {
    res.status(200).json(swaggerSpec);
  });

  // Central API v1 router
  app.use('/api/v1', createApiRouter({ checkDatabase: options.checkDatabase }));

  // 404 and centralized error handling
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}

const app = createApp();

export default app;
