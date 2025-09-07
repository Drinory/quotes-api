/**
 * Application constants and environment configuration
 */

// Environment variables with defaults
export const PORT = Number(process.env.PORT) || 3000;
export const HOST = process.env.HOST || '0.0.0.0';
export const NODE_ENV = process.env.NODE_ENV || 'development';

// Cookie configuration  
export const COOKIE_SECRET = process.env.COOKIE_SECRET || 'change-me-in-production-minimum-32-chars';

// CORS configuration
export const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

// Remote quote sources
export const REMOTE_QUOTE_SOURCES = process.env.REMOTE_QUOTE_SOURCES?.split(',') || [
  'https://api.quotable.io/random',
  'https://dummyjson.com/quotes/random'
];

// Database configuration
export const DB_PATH = process.env.DB_PATH || './data/quotes.db';

// Rate limiting
export const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX) || 60; // requests per minute
export const RATE_LIMIT_WINDOW = '1 minute';

// Service constants (from cursor rules)
export const REMOTE_TIMEOUT_MS = 1500;
export const REMOTE_MAX_RETRIES = 1;
export const NEW_USER_TOP_RATIO = 0.6;
export const RETURNING_USER_TOP_RATIO = 0.3;
export const SIMILAR_LIMIT_MAX = 10;
