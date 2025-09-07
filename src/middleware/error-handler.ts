import type { FastifyInstance, FastifyRequest, FastifyReply, FastifyError } from 'fastify';
import fp from 'fastify-plugin';

/**
 * Error codes for consistent API responses
 */
export type ErrorCode = 'BAD_REQUEST' | 'NOT_FOUND' | 'RATE_LIMITED' | 'INTERNAL';

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Create standardized error response
 */
export function createErrorResponse(code: ErrorCode, message: string) {
  return {
    error: {
      code,
      message,
    },
  };
}

/**
 * Error handler middleware for consistent error envelope responses
 */
async function errorHandlerPlugin(fastify: FastifyInstance) {
  // Set error handler
  fastify.setErrorHandler(async (error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    const requestId = request.id;
    
    // Handle custom API errors
    if (error instanceof ApiError) {
      const response = createErrorResponse(error.code, error.message);
      
      fastify.log.warn({
        requestId,
        error: error.code,
        message: error.message,
        statusCode: error.statusCode,
      }, 'API error occurred');
      
      return reply.code(error.statusCode).send(response);
    }
    
    // Handle validation errors (Zod/Fastify schema)
    if (error.code === 'FST_ERR_VALIDATION') {
      const response = createErrorResponse('BAD_REQUEST', error.message);
      
      fastify.log.warn({
        requestId,
        error: 'VALIDATION_ERROR',
        message: error.message,
        validation: error.validation,
      }, 'Validation error occurred');
      
      return reply.code(400).send(response);
    }
    
    // Handle rate limiting errors
    if (error.code === 'FST_ERR_RATE_LIMITED') {
      const response = createErrorResponse('RATE_LIMITED', error.message);
      
      fastify.log.warn({
        requestId,
        error: 'RATE_LIMITED',
        message: error.message,
      }, 'Rate limit exceeded');
      
      return reply.code(429).send(response);
    }
    
    // Handle 404 Not Found
    if (error.code === 'FST_ERR_NOT_FOUND') {
      const response = createErrorResponse('NOT_FOUND', 'Resource not found');
      
      fastify.log.warn({
        requestId,
        url: request.url,
        method: request.method,
      }, 'Resource not found');
      
      return reply.code(404).send(response);
    }
    
    // Handle all other errors as internal server errors
    const response = createErrorResponse('INTERNAL', 'Internal server error');
    
    fastify.log.error({
      requestId,
      error: error.message,
      stack: error.stack,
      code: error.code,
    }, 'Internal server error occurred');
    
    return reply.code(500).send(response);
  });
  
  fastify.log.info('🛡️  Error handler middleware registered');
}

export default fp(errorHandlerPlugin, {
  name: 'error-handler',
});
