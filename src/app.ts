import Fastify from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';

/**
 * Build the Fastify application with all plugins registered
 */
export async function buildApp(opts = {}) {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
    },
    ...opts,
  }).withTypeProvider<TypeBoxTypeProvider>();

  // TODO: Register plugins in M1
  // await app.register(import('./plugins/db.js'));
  // await app.register(import('./plugins/cookies.js'));
  // await app.register(import('./plugins/rate-limit.js'));
  // await app.register(import('./plugins/swagger.js'));

  // TODO: Register routes in M3
  // await app.register(import('./routes/health.js'));

  return app;
}
