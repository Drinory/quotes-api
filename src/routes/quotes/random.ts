import type { FastifyInstance } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import { QuoteDtoSchema } from '../../schemas/quote.zod.js';
import { getRandomQuoteFor, toQuoteDto } from '../../services/quotes.js';
import { ApiError } from '../../middleware/error-handler.js';

/**
 * GET /api/quotes/random - Get a random quote
 */
export default async function randomQuoteRoutes(fastify: FastifyInstance) {
  fastify.get('/api/quotes/random', {
    schema: {
      tags: ['quotes'],
      summary: 'Get random quote',
      description: 'Returns a random quote using weighted selection for new users and local/remote mix for returning users',
      response: {
        200: {
          type: 'object',
          required: ['id', 'author', 'content', 'source', 'likes'],
          properties: {
            id: { type: 'string' },
            author: { type: 'string' },
            content: { type: 'string' },
            source: { type: 'string' },
            likes: { type: 'integer', minimum: 0 },
          },
        },
        429: {
          type: 'object',
          required: ['error'],
          properties: {
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
              },
            },
          },
        },
        500: {
          type: 'object',
          required: ['error'],
          properties: {
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request, reply) => {
    // Get or create anonymous user ID from signed cookie
    let userId = request.cookies.uid;
    
    if (!userId) {
      userId = uuidv4();
      reply.setCookie('uid', userId, {
        signed: true,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 180 * 24 * 60 * 60 * 1000, // 180 days
      });
    }
    
    try {
      // Get random quote using business logic
      const quote = await getRandomQuoteFor(fastify.db, userId, fastify.log);
      
      if (!quote) {
        throw new ApiError('INTERNAL', 'No quotes available', 500);
      }
      
      // Convert to DTO and validate
      const quoteDto = toQuoteDto(quote);
      const validatedResponse = QuoteDtoSchema.parse(quoteDto);
      
      // Log for observability
      fastify.log.info({
        userId,
        quoteId: quote.id,
        source: 'random_endpoint',
        isNewUser: !request.cookies.uid,
      }, 'Random quote served');
      
      return reply.code(200).send(validatedResponse);
      
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      
      fastify.log.error({
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      }, 'Failed to get random quote');
      
      throw new ApiError('INTERNAL', 'Failed to retrieve quote', 500);
    }
  });
}
