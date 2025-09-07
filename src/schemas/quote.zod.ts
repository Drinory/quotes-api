import { z } from 'zod';

/**
 * Zod schemas for quote API validation
 */

// Core Quote DTO schema for API responses
export const QuoteDtoSchema = z.object({
  id: z.string().min(1, 'Quote ID is required'),
  author: z.string().min(1, 'Author is required'),
  content: z.string().min(1, 'Content is required'),
  source: z.string().min(1, 'Source is required'),
  likes: z.number().int().min(0, 'Likes must be non-negative'),
});

// Like response schema
export const LikeResponseSchema = z.object({
  liked: z.boolean(),
});

// Path parameter schemas
export const QuoteIdParamSchema = z.object({
  id: z.string().min(1, 'Quote ID is required').max(50, 'Quote ID too long'),
});

// Query parameter schemas  
export const SimilarQuerySchema = z.object({
  limit: z.string()
    .optional()
    .transform(val => val ? parseInt(val, 10) : 3)
    .refine(val => !isNaN(val) && val >= 1 && val <= 10, {
      message: 'Limit must be between 1 and 10',
    }),
});

// Error envelope schema
export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.enum(['BAD_REQUEST', 'NOT_FOUND', 'RATE_LIMITED', 'INTERNAL']),
    message: z.string(),
  }),
});

// Health response schema (for completeness)
export const HealthResponseSchema = z.object({
  ok: z.boolean(),
  version: z.string().optional(),
  commit: z.string().optional(),
});

// Type exports for TypeScript
export type QuoteDto = z.infer<typeof QuoteDtoSchema>;
export type LikeResponse = z.infer<typeof LikeResponseSchema>;
export type QuoteIdParam = z.infer<typeof QuoteIdParamSchema>;
export type SimilarQuery = z.infer<typeof SimilarQuerySchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
