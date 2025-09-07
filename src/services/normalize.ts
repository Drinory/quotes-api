import { createHash } from 'crypto';
import type { QuotableQuote, DummyJsonQuote, RemoteQuote, Quote } from '../types/quote.js';
import { normalizeTokens } from './tokens.js';

/**
 * Generate deterministic SHA1 ID from quote content
 */
export function sha1Id(content: string, author: string, source: string): string {
  const input = `${content}|${author}|${source}`;
  return createHash('sha1').update(input, 'utf8').digest('hex').substring(0, 8);
}

/**
 * Normalize Quotable.io API response
 */
export function normalizeQuotableQuote(quote: QuotableQuote): RemoteQuote {
  return {
    content: quote.content.trim(),
    author: quote.author.trim(),
    source: 'quotable',
    originalId: quote._id,
  };
}

/**
 * Normalize DummyJSON quotes API response
 */
export function normalizeDummyJsonQuote(quote: DummyJsonQuote): RemoteQuote {
  return {
    content: quote.quote.trim(),
    author: quote.author.trim(),
    source: 'dummyjson',
    originalId: quote.id.toString(),
  };
}

/**
 * Convert RemoteQuote to full Quote with computed fields
 */
export function remoteQuoteToQuote(remote: RemoteQuote): Quote {
  const id = sha1Id(remote.content, remote.author, remote.source);
  const tokens = normalizeTokens(remote.content);
  
  return {
    id,
    author: remote.author,
    content: remote.content,
    source: remote.source,
    likes: 0,
    tokens,
    created_at: new Date().toISOString(),
  };
}

/**
 * Fetch and normalize quote from Quotable.io
 */
export async function fetchQuotableQuote(timeoutMs = 1500): Promise<RemoteQuote | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    
    const response = await fetch('https://api.quotable.io/random', {
      signal: controller.signal,
      headers: {
        'User-Agent': 'quotes-service/1.0.0',
      },
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json() as QuotableQuote;
    return normalizeQuotableQuote(data);
    
  } catch (error) {
    // Log error but don't throw - fallback handling in quotes service
    return null;
  }
}

/**
 * Fetch and normalize quote from DummyJSON
 */
export async function fetchDummyJsonQuote(timeoutMs = 1500): Promise<RemoteQuote | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    
    const response = await fetch('https://dummyjson.com/quotes/random', {
      signal: controller.signal,
      headers: {
        'User-Agent': 'quotes-service/1.0.0',
      },
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json() as DummyJsonQuote;
    return normalizeDummyJsonQuote(data);
    
  } catch (error) {
    return null;
  }
}

/**
 * Fetch random quote from any available remote source with retry
 */
export async function fetchRemoteQuote(
  maxRetries = 1,
  timeoutMs = 1500
): Promise<RemoteQuote | null> {
  const sources = [fetchQuotableQuote, fetchDummyJsonQuote];
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    // Try sources in random order
    const shuffledSources = sources.sort(() => Math.random() - 0.5);
    
    for (const fetchFn of shuffledSources) {
      const quote = await fetchFn(timeoutMs);
      if (quote) {
        return quote;
      }
    }
  }
  
  return null;
}
