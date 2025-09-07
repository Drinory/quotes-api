import Fastify from 'fastify';
import cors from '@fastify/cors';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { CORS_ORIGIN } from './constants.js';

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

  // Register CORS early
  await app.register(cors, {
    origin: CORS_ORIGIN,
    credentials: true,
  });

  // Register core plugins
  await app.register(import('./plugins/db.js'));
  await app.register(import('./plugins/cookies.js'));
  await app.register(import('./plugins/rate-limit.js'));
  await app.register(import('./plugins/swagger.js'));
  await app.register(import('./plugins/graphql.js'));

  // Register error handling middleware
  await app.register(import('./middleware/error-handler.js'));

  // Register routes
  await app.register(import('./routes/health.js'));
  await app.register(import('./routes/quotes/random.js'));
  await app.register(import('./routes/quotes/like.js'));
  await app.register(import('./routes/quotes/similar.js'));

  return app;
}
