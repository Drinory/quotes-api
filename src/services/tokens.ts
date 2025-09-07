/**
 * Text tokenization and normalization utilities
 */

// Minimal stopword list from cursor rules
const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'while',
  'to', 'of', 'in', 'on', 'for', 'with', 'as', 'by', 'at', 'from', 'into',
  'about', 'over', 'after', 'before', 'between', 'out', 'up', 'down', 'off',
  'above', 'below', 'under', 'again', 'further', 'more', 'most', 'some',
  'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very'
]);

/**
 * Tokenize text content for similarity matching
 * - Convert to lowercase
 * - Strip punctuation and special characters
 * - Remove stopwords
 * - Filter out short tokens
 */
export function tokenize(content: string): string[] {
  if (!content || typeof content !== 'string') {
    return [];
  }

  return content
    .toLowerCase()
    // Replace punctuation and special chars with spaces
    .replace(/[^\w\s]/g, ' ')
    // Split on whitespace and filter
    .split(/\s+/)
    .filter(token => 
      token.length >= 2 && // Remove very short tokens
      !STOPWORDS.has(token) && // Remove stopwords
      !/^\d+$/.test(token) // Remove pure numbers
    );
}

/**
 * Convert tokenized array back to space-delimited string for storage
 */
export function toTokenString(tokens: string[]): string {
  return tokens.join(' ');
}

/**
 * Parse space-delimited token string back to array
 */
export function fromTokenString(tokenString: string): string[] {
  if (!tokenString || typeof tokenString !== 'string') {
    return [];
  }
  return tokenString.split(' ').filter(token => token.length > 0);
}

/**
 * Full tokenization pipeline: content -> tokens -> string
 */
export function normalizeTokens(content: string): string {
  return toTokenString(tokenize(content));
}
