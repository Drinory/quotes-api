import { FastifyInstance } from 'fastify';

/**
 * Health check route
 */
export default async function healthRoutes(fastify: FastifyInstance) {
  fastify.get('/health', {
    schema: {
      tags: ['health'],
      summary: 'Health check',
      description: 'Returns the health status of the service',
      response: {
        200: {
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
  }, async (request, reply) => {
    const health = {
      ok: true,
      version: process.env.npm_package_version || '1.0.0',
      commit: process.env.GIT_COMMIT || undefined,
    };

    // Remove undefined values
    const cleanHealth = Object.fromEntries(
      Object.entries(health).filter(([_, v]) => v !== undefined)
    );

    return reply.code(200).send(cleanHealth);
  });
}
