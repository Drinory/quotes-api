import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

/**
 * Swagger/OpenAPI documentation plugin
 */
async function swaggerPlugin(fastify: FastifyInstance) {
  // Register Swagger
  await fastify.register(swagger, {
    openapi: {
      info: {
        title: 'Quotes Service API',
        description: 'Production-minded Fastify service exposing REST + GraphQL for random quotes',
        version: '1.0.0',
      },
      servers: [
        {
          url: 'http://localhost:3000',
          description: 'Development server',
        },
      ],
      tags: [
        { name: 'health', description: 'Health check operations' },
        { name: 'quotes', description: 'Quote operations' },
      ],
      components: {
        schemas: {
          Quote: {
            type: 'object',
            required: ['id', 'author', 'content', 'source', 'likes'],
            properties: {
              id: { type: 'string', description: 'Unique quote identifier' },
              author: { type: 'string', description: 'Quote author' },
              content: { type: 'string', description: 'Quote content/text' },
              source: { type: 'string', description: 'Source of the quote' },
              likes: { type: 'integer', description: 'Number of likes', minimum: 0 },
            },
          },
          Error: {
            type: 'object',
            required: ['error'],
            properties: {
              error: {
                type: 'object',
                required: ['code', 'message'],
                properties: {
                  code: { 
                    type: 'string', 
                    enum: ['BAD_REQUEST', 'NOT_FOUND', 'RATE_LIMITED', 'INTERNAL'],
                    description: 'Error code' 
                  },
                  message: { type: 'string', description: 'Error message' },
                },
              },
            },
          },
          Health: {
            type: 'object',
            required: ['ok'],
            properties: {
              ok: { type: 'boolean', description: 'Health status' },
              version: { type: 'string', description: 'Application version' },
              commit: { type: 'string', description: 'Git commit hash' },
            },
          },
        },
      },
    },
    hideUntagged: true,
  });

  // Register Swagger UI
  await fastify.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
    staticCSP: true,
    transformStaticCSP: (header) => header,
  });

  fastify.log.info('📚 Swagger documentation available at /docs');
}

export default fp(swaggerPlugin, {
  name: 'swagger',
});
