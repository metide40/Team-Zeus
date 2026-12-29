import swaggerJsdoc from 'swagger-jsdoc';
import path from 'node:path';

const backendRoot = process.cwd();

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',

    info: {
      title: 'EchoMap Jimma API',
      version: '1.0.0',
      description:
        'REST API documentation for the EchoMap Jimma community mapping platform. Authentication uses server-side sessions delivered via HttpOnly cookies (with Secure/SameSite configured per environment) and CSRF protection on state-changing requests. Cookie name, session lifetime, and CSRF header/mechanism are configurable implementation details (see ducs/API_CONTRACT.md and ducs/DECISIONS_AND_OPEN_QUESTIONS.md).',
    },

    servers: [
      {
        url: '/api/v1',
        description: 'EchoMap API v1',
      },
    ],

    tags: [
      {
        name: 'Auth',
        description: 'Authentication and session management',
      },
      {
        name: 'Users',
        description: 'User profiles, roles, and account management',
      },
      {
        name: 'Pins',
        description: 'Community pins, locations, and related information',
      },
      {
        name: 'Moderation',
        description: 'Content moderation, flags, and verification',
      },
      {
        name: 'Notifications',
        description: 'User notification management',
      },
      {
        name: 'Dashboard',
        description: 'Administrative dashboard and analytics',
      },
      {
        name: 'Audit',
        description: 'Administrative activity and audit records',
      },
      {
        name: 'System',
        description: 'System health and operational endpoints',
      },
    ],

    components: {
      securitySchemes: {
        SessionCookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'session',
          description:
            'Opaque server-side session token stored in an HttpOnly cookie (actual cookie name is configurable per environment; only token hashes are persisted in the database). Approved under Q-03; supersedes the previous Bearer JWT/refresh-token assumption. State-changing requests also require CSRF protection.',
        },
      },

      schemas: {
        ApiError: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                code: {
                  type: 'string',
                },
                message: {
                  type: 'string',
                },
                details: {
                  type: 'array',
                  items: {},
                },
              },
              required: ['code', 'message'],
            },
          },
        },
      },
    },
  },

  apis: [
    path.join(backendRoot, 'src/**/*.ts'),
    path.join(backendRoot, 'dist/**/*.js'),
  ],
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);
