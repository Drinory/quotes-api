import rateLimit from '@fastify/rate-limit';
import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW } from '../constants.js';

/**
 * Rate limiting plugin - 60 requests per minute per IP
 */
async function rateLimitPlugin(fastify: FastifyInstance) {
  await fastify.register(rateLimit, {
    max: RATE_LIMIT_MAX,
    timeWindow: RATE_LIMIT_WINDOW,
    errorResponseBuilder: (request, context) => {
      return {
        error: {
          code: 'RATE_LIMITED',
          message: `Too many requests. Limit: ${context.max} per ${RATE_LIMIT_WINDOW}. Try again later.`,
        },
      };
    },
  });

  fastify.log.info(`🚦 Rate limiting enabled: ${RATE_LIMIT_MAX} requests per ${RATE_LIMIT_WINDOW}`);
}

export default fp(rateLimitPlugin, {
  name: 'rate-limit',
});
