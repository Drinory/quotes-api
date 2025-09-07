import { buildApp } from './app.js';
import { PORT, HOST } from './constants.js';

/**
 * Start the Fastify server
 */
async function start() {
  const app = await buildApp();

  try {
    await app.listen({ port: PORT, host: HOST });
    app.log.info(`🚀 Server listening on http://${HOST}:${PORT}`);
    app.log.info(`📚 API docs available at http://${HOST}:${PORT}/docs`);
    app.log.info(`🚀 GraphQL endpoint at http://${HOST}:${PORT}/graphql`);
    app.log.info(`🎮 GraphiQL playground at http://${HOST}:${PORT}/graphiql`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  process.exit(0);
});

process.on('SIGINT', async () => {
  process.exit(0);
});

if (import.meta.url === `file://${process.argv[1]}`) {
  start();
}
