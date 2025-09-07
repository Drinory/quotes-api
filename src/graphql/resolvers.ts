import type { FastifyInstance } from 'fastify';
import type { MercuriusContext } from 'mercurius';
import { v4 as uuidv4 } from 'uuid';
import { getRandomQuoteFor, likeQuote, getSimilarQuotes, toQuoteDto } from '../services/quotes.js';
import { QuoteDtoSchema } from '../schemas/quote.zod.js';
import type { QuoteDto } from '../schemas/quote.zod.js';

/**
 * GraphQL resolver context with Fastify app
 */
interface ResolverContext extends MercuriusContext {
  app: FastifyInstance;
}

/**
 * Query resolver arguments
 */
interface SimilarQuotesArgs {
  quoteId: string;
  limit?: number;
}

interface LikeQuoteArgs {
  quoteId: string;
}

/**
 * GraphQL resolvers with feature parity to REST API
 */
export const resolvers = {
  Query: {
    /**
     * Get random quote - mirrors GET /api/quotes/random
     */
    randomQuote: async (
      _parent: unknown, 
      _args: unknown, 
      context: ResolverContext
    ): Promise<QuoteDto> => {
      const { app } = context;
      const request = context.reply.request;

      // Get or create anonymous user ID from signed cookie
      let userId = request.cookies.uid;
      
      if (!userId) {
        userId = uuidv4();
        context.reply.setCookie('uid', userId, {
          signed: true,
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 180 * 24 * 60 * 60 * 1000, // 180 days
        });
      }

      try {
        // Get random quote using business logic
        const quote = await getRandomQuoteFor(app.db, userId, app.log);
        
        if (!quote) {
          throw new Error('No quotes available');
        }

        // Convert to DTO and validate
        const quoteDto = toQuoteDto(quote);
        const validatedResponse = QuoteDtoSchema.parse(quoteDto);

        // Log for observability
        app.log.info({
          userId,
          quoteId: quote.id,
          source: 'graphql_random',
          isNewUser: !request.cookies.uid,
        }, 'Random quote served via GraphQL');

        return validatedResponse;

      } catch (error) {
        app.log.error({
          userId,
          error: error instanceof Error ? error.message : 'Unknown error',
        }, 'Failed to get random quote via GraphQL');
        
        throw new Error('Failed to retrieve quote');
      }
    },

    /**
     * Get similar quotes - mirrors GET /api/quotes/:id/similar
     */
    similarQuotes: async (
      _parent: unknown,
      args: SimilarQuotesArgs,
      context: ResolverContext
    ): Promise<QuoteDto[]> => {
      const { app } = context;
      const { quoteId, limit = 3 } = args;

      try {
        // Validate quote ID format
        if (!quoteId || !/^[a-zA-Z0-9_-]+$/.test(quoteId)) {
          throw new Error('Invalid quote ID format');
        }

        // Validate limit range
        const clampedLimit = Math.max(1, Math.min(limit, 10));

        // Get similar quotes using business logic
        const similarQuotes = getSimilarQuotes(app.db, quoteId, clampedLimit);

        // If no results and we want to check if base quote exists
        if (similarQuotes.length === 0) {
          const checkExists = app.db.prepare('SELECT 1 FROM quotes WHERE id = ?').get(quoteId);
          if (!checkExists) {
            throw new Error('Quote not found');
          }
        }

        // Convert to DTOs and validate
        const quoteDtos = similarQuotes.map(quote => toQuoteDto(quote));
        const validatedQuotes = quoteDtos.map(dto => QuoteDtoSchema.parse(dto));

        // Log for observability
        app.log.info({
          quoteId,
          limit: clampedLimit,
          resultsCount: validatedQuotes.length,
        }, 'Similar quotes served via GraphQL');

        return validatedQuotes;

      } catch (error) {
        app.log.error({
          quoteId,
          limit,
          error: error instanceof Error ? error.message : 'Unknown error',
        }, 'Failed to get similar quotes via GraphQL');
        
        throw new Error(error instanceof Error ? error.message : 'Failed to retrieve similar quotes');
      }
    },
  },

  Mutation: {
    /**
     * Like a quote - mirrors POST /api/quotes/:id/like
     */
    likeQuote: async (
      _parent: unknown,
      args: LikeQuoteArgs,
      context: ResolverContext
    ): Promise<boolean> => {
      const { app } = context;
      const request = context.reply.request;
      const { quoteId } = args;

      // Get or create anonymous user ID from signed cookie
      let userId = request.cookies.uid;
      
      if (!userId) {
        userId = uuidv4();
        context.reply.setCookie('uid', userId, {
          signed: true,
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 180 * 24 * 60 * 60 * 1000, // 180 days
        });
      }

      try {
        // Validate quote ID format
        if (!quoteId || !/^[a-zA-Z0-9_-]+$/.test(quoteId)) {
          throw new Error('Invalid quote ID format');
        }

        // Perform like operation
        const result = likeQuote(app.db, userId, quoteId);

        if (!result.quoteExists) {
          throw new Error('Quote not found');
        }

        // Log for observability
        app.log.info({
          userId,
          quoteId,
          wasFirstLike: result.liked && result.quoteExists,
        }, 'Quote like processed via GraphQL');

        return true; // Always return true for successful operation (idempotent)

      } catch (error) {
        app.log.error({
          userId,
          quoteId,
          error: error instanceof Error ? error.message : 'Unknown error',
        }, 'Failed to like quote via GraphQL');
        
        throw new Error(error instanceof Error ? error.message : 'Failed to process like');
      }
    },
  },
};
