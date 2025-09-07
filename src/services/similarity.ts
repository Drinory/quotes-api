import type { Quote, SimilarityResult } from '../types/quote.js';
import { fromTokenString } from './tokens.js';

/**
 * Calculate Jaccard similarity between two token sets
 * Formula: |A ∩ B| / |A ∪ B|
 */
export function jaccard(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length === 0 && tokensB.length === 0) {
    return 1.0; // Both empty = identical
  }
  
  if (tokensA.length === 0 || tokensB.length === 0) {
    return 0.0; // One empty = no similarity
  }
  
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  
  // Calculate intersection
  const intersection = new Set([...setA].filter(token => setB.has(token)));
  
  // Calculate union  
  const union = new Set([...setA, ...setB]);
  
  return intersection.size / union.size;
}

/**
 * Calculate similarity between two quotes using their token strings
 */
export function calculateQuoteSimilarity(quoteA: Quote, quoteB: Quote): number {
  const tokensA = fromTokenString(quoteA.tokens);
  const tokensB = fromTokenString(quoteB.tokens);
  
  return jaccard(tokensA, tokensB);
}

/**
 * Find similar quotes to a base quote from a collection
 * Returns results sorted by: score desc, likes desc, id asc (deterministic)
 */
export function findSimilarQuotes(
  baseQuote: Quote,
  candidates: Quote[],
  limit = 3
): SimilarityResult[] {
  // Filter out the base quote itself
  const filteredCandidates = candidates.filter(q => q.id !== baseQuote.id);
  
  // Calculate similarity scores
  const results: SimilarityResult[] = filteredCandidates.map(quote => ({
    quote,
    score: calculateQuoteSimilarity(baseQuote, quote),
  }));
  
  // Sort by score desc, then likes desc, then id asc (deterministic)
  results.sort((a, b) => {
    if (a.score !== b.score) {
      return b.score - a.score; // Higher score first
    }
    if (a.quote.likes !== b.quote.likes) {
      return b.quote.likes - a.quote.likes; // More likes first
    }
    return a.quote.id.localeCompare(b.quote.id); // Lexicographic order for determinism
  });
  
  // Return top results up to limit
  return results.slice(0, Math.max(1, Math.min(limit, 10))); // Clamp to [1,10] per cursor rules
}
