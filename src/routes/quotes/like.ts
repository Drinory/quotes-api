import type { FastifyInstance } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import { LikeResponseSchema } from '../../schemas/quote.zod.js';
import { likeQuote } from '../../services/quotes.js';
import { ApiError } from '../../middleware/error-handler.js';

/**
 * POST /api/quotes/:id/like - Like a quote (idempotent)
 */
export default async function likeQuoteRoutes(fastify: FastifyInstance) {
  fastify.post('/api/quotes/:id/like', {
    schema: {
      tags: ['quotes'],
      summary: 'Like a quote',
      description: 'Like a quote. Operation is idempotent - subsequent likes from same user do not increment counter.',
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', minLength: 1, maxLength: 50 },
        },
      },
      response: {
        200: {
          type: 'object',
          required: ['liked'],
          properties: {
            liked: { type: 'boolean' },
          },
        },
        400: {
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
        404: {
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
    const { id: quoteId } = request.params as { id: string };
    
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
      // Validate quote ID format (basic validation beyond Zod)
      if (!/^[a-zA-Z0-9_-]+$/.test(quoteId)) {
        throw new ApiError('BAD_REQUEST', 'Invalid quote ID format', 400);
      }
      
      // Perform like operation
      const result = likeQuote(fastify.db, userId, quoteId);
      
      if (!result.quoteExists) {
        throw new ApiError('NOT_FOUND', 'Quote not found', 404);
      }
      
      // Validate response
      const response = LikeResponseSchema.parse({ liked: result.liked });
      
      // Log for observability  
      fastify.log.info({
        userId,
        quoteId,
        wasFirstLike: result.liked && result.quoteExists,
      }, 'Quote like processed');
      
      return reply.code(200).send(response);
      
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      
      fastify.log.error({
        userId,
        quoteId,
        error: error instanceof Error ? error.message : 'Unknown error',
      }, 'Failed to like quote');
      
      throw new ApiError('INTERNAL', 'Failed to process like', 500);
    }
  });
}
