import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { SimilarQuerySchema, QuoteDtoSchema } from '../../schemas/quote.zod.js';
import { getSimilarQuotes, toQuoteDto } from '../../services/quotes.js';
import { ApiError } from '../../middleware/error-handler.js';

/**
 * GET /api/quotes/:id/similar - Get similar quotes
 */
export default async function similarQuotesRoutes(fastify: FastifyInstance) {
  fastify.get('/api/quotes/:id/similar', {
    schema: {
      tags: ['quotes'],
      summary: 'Get similar quotes',
      description: 'Returns quotes similar to the specified quote using Jaccard similarity over token sets. Results are deterministically sorted by similarity score desc, likes desc, then ID.',
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', minLength: 1, maxLength: 50 },
        },
      },
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'array',
          items: {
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
    const query = request.query as { limit?: string };
    
    try {
      // Validate and parse query parameters
      const parseResult = SimilarQuerySchema.safeParse(query);
      if (!parseResult.success) {
        throw new ApiError('BAD_REQUEST', parseResult.error.issues[0]?.message || 'Invalid query parameters', 400);
      }
      const { limit } = parseResult.data;
      
      // Validate quote ID format
      if (!/^[a-zA-Z0-9_-]+$/.test(quoteId)) {
        throw new ApiError('BAD_REQUEST', 'Invalid quote ID format', 400);
      }
      
      // Get similar quotes using business logic
      const similarQuotes = getSimilarQuotes(fastify.db, quoteId, limit);
      
      // If no results and we want to check if base quote exists
      if (similarQuotes.length === 0) {
        // Check if the base quote exists by trying to get similar with a larger pool
        const checkExists = fastify.db.prepare('SELECT 1 FROM quotes WHERE id = ?').get(quoteId);
        if (!checkExists) {
          throw new ApiError('NOT_FOUND', 'Quote not found', 404);
        }
      }
      
      // Convert to DTOs and validate
      const quoteDtos = similarQuotes.map(quote => toQuoteDto(quote));
      const validatedResponse = z.array(QuoteDtoSchema).parse(quoteDtos);
      
      // Log for observability
      fastify.log.info({
        quoteId,
        limit,
        resultsCount: validatedResponse.length,
      }, 'Similar quotes served');
      
      return reply.code(200).send(validatedResponse);
      
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      
      fastify.log.error({
        quoteId,
        query,
        error: error instanceof Error ? error.message : 'Unknown error',
      }, 'Failed to get similar quotes');
      
      throw new ApiError('INTERNAL', 'Failed to retrieve similar quotes', 500);
    }
  });
}
