import mercurius from 'mercurius';
import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { typeDefs } from '../graphql/schema.js';
import { resolvers } from '../graphql/resolvers.js';

/**
 * GraphQL plugin using Mercurius
 */
async function graphqlPlugin(fastify: FastifyInstance) {
  await fastify.register(mercurius, {
    schema: typeDefs,
    resolvers,
    context: (request, reply) => {
      return { app: fastify };
    },
    graphiql: true, // Enable GraphiQL playground at /graphiql
    ide: 'graphiql',
    path: '/graphql',
    routes: true,
    subscription: false, // Disable subscriptions for this implementation
    errorHandler: (error, request, reply) => {
      // Log GraphQL errors
      fastify.log.error({
        error: error.message,
        requestId: request.id,
      }, 'GraphQL error occurred');
      
      // Error is automatically returned to client
    },
  });

  fastify.log.info('🚀 GraphQL server available at /graphql');
  fastify.log.info('🎮 GraphiQL playground available at /graphiql');
}

export default fp(graphqlPlugin, {
  name: 'graphql',
});
