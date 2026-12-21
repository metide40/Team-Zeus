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
        'REST API documentation for the EchoMap Jimma community mapping platform.',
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
        name: 'Reports',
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
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description:
            'Enter the access token issued by EchoMap authentication.',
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
