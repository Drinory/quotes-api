import type Database from 'better-sqlite3';
import type { Quote, QuoteDto, QuoteUpsertResult, RemoteQuote } from '../types/quote.js';
import { fetchRemoteQuote, remoteQuoteToQuote } from './normalize.js';
import { findSimilarQuotes } from './similarity.js';
import { 
  REMOTE_TIMEOUT_MS, 
  REMOTE_MAX_RETRIES, 
  NEW_USER_TOP_RATIO, 
  RETURNING_USER_TOP_RATIO 
} from '../constants.js';

/**
 * Check if user has any likes (to determine new vs returning user)
 */
export function hasUserLikes(db: Database.Database, userId: string): boolean {
  const stmt = db.prepare('SELECT 1 FROM user_likes WHERE user_id = ? LIMIT 1');
  return stmt.get(userId) !== undefined;
}

/**
 * Weighted random selection from quotes based on likes
 * Weight = likes + 1 to avoid zero weights
 */
export function weightedRandomPick(quotes: Quote[]): Quote | null {
  if (quotes.length === 0) return null;
  
  // Calculate total weight
  const totalWeight = quotes.reduce((sum, quote) => sum + (quote.likes + 1), 0);
  
  // Pick random value in [0, totalWeight)
  const random = Math.random() * totalWeight;
  
  // Find the quote corresponding to this weight
  let currentWeight = 0;
  for (const quote of quotes) {
    currentWeight += quote.likes + 1;
    if (random < currentWeight) {
      return quote;
    }
  }
  
  // Fallback to last quote (shouldn't happen with proper math)
  return quotes[quotes.length - 1] || null;
}

/**
 * Get top-liked quotes for weighted selection
 */
export function getTopLikedQuotes(db: Database.Database, limit = 100): Quote[] {
  const stmt = db.prepare(`
    SELECT * FROM quotes 
    ORDER BY likes DESC, created_at DESC 
    LIMIT ?
  `);
  return stmt.all(limit) as Quote[];
}

/**
 * Get random quote using uniform selection
 */
export function getUniformRandomQuote(db: Database.Database): Quote | null {
  const stmt = db.prepare(`
    SELECT * FROM quotes 
    ORDER BY RANDOM() 
    LIMIT 1
  `);
  return stmt.get() as Quote | null;
}

/**
 * Upsert quote into database (INSERT OR IGNORE)
 */
export function upsertQuote(db: Database.Database, quote: Quote): QuoteUpsertResult {
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO quotes (id, author, content, source, likes, tokens, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  const result = insertStmt.run(
    quote.id,
    quote.author,
    quote.content,
    quote.source,
    quote.likes,
    quote.tokens,
    quote.created_at
  );
  
  const wasInserted = result.changes > 0;
  
  // If not inserted, get existing quote
  if (!wasInserted) {
    const selectStmt = db.prepare('SELECT * FROM quotes WHERE id = ?');
    const existingQuote = selectStmt.get(quote.id) as Quote;
    return { quote: existingQuote, wasInserted: false };
  }
  
  return { quote, wasInserted: true };
}

/**
 * Get random quote for user based on strategy from cursor rules
 */
export async function getRandomQuoteFor(
  db: Database.Database,
  userId?: string,
  logger?: any
): Promise<Quote | null> {
  const isNewUser = !userId || !hasUserLikes(db, userId);
  
  // Strategy selection based on user type
  const shouldUseTopLiked = isNewUser 
    ? Math.random() < NEW_USER_TOP_RATIO    // 60% for new users
    : Math.random() < RETURNING_USER_TOP_RATIO;  // 30% for returning users
  
  // Try weighted top-liked selection
  if (shouldUseTopLiked) {
    const topQuotes = getTopLikedQuotes(db);
    const selected = weightedRandomPick(topQuotes);
    if (selected) {
      logger?.info({ quoteId: selected.id, source: 'weighted_top' }, 'Quote selected');
      return selected;
    }
  }
  
  // For new users: 40% chance to fetch remote
  // For returning users: 70% chance for local, but occasionally fetch remote
  const shouldFetchRemote = isNewUser 
    ? Math.random() < 0.4  // 40% for new users
    : Math.random() < 0.1; // 10% for returning users (keep pool fresh)
  
  if (shouldFetchRemote) {
    try {
      const remoteQuote = await fetchRemoteQuote(REMOTE_MAX_RETRIES, REMOTE_TIMEOUT_MS);
      if (remoteQuote) {
        const quote = remoteQuoteToQuote(remoteQuote);
        const result = upsertQuote(db, quote);
        logger?.info({ 
          quoteId: result.quote.id, 
          source: 'remote_fresh',
          wasInserted: result.wasInserted 
        }, 'Quote selected from remote');
        return result.quote;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger?.warn({ error: errorMessage }, 'Remote fetch failed, falling back to local');
    }
  }
  
  // Fallback to uniform local selection
  const localQuote = getUniformRandomQuote(db);
  if (localQuote) {
    logger?.info({ quoteId: localQuote.id, source: 'uniform_local' }, 'Quote selected');
    return localQuote;
  }
  
  // Last resort: try any top-liked quote if database has content
  const topQuotes = getTopLikedQuotes(db, 10);
  const fallback = weightedRandomPick(topQuotes);
  if (fallback) {
    logger?.warn({ quoteId: fallback.id }, 'Using fallback quote selection');
    return fallback;
  }
  
  logger?.error('No quotes available in database and remote fetch failed');
  return null;
}

/**
 * Like a quote (idempotent operation)
 */
export function likeQuote(
  db: Database.Database, 
  userId: string, 
  quoteId: string
): { liked: boolean; quoteExists: boolean } {
  // Check if quote exists
  const quoteStmt = db.prepare('SELECT 1 FROM quotes WHERE id = ?');
  const quoteExists = quoteStmt.get(quoteId) !== undefined;
  
  if (!quoteExists) {
    return { liked: false, quoteExists: false };
  }
  
  // Use transaction for atomicity
  const transaction = db.transaction(() => {
    // Try to insert like (will fail silently if already exists)
    const insertLikeStmt = db.prepare(`
      INSERT OR IGNORE INTO user_likes (user_id, quote_id)
      VALUES (?, ?)
    `);
    
    const result = insertLikeStmt.run(userId, quoteId);
    
    // If like was inserted (first time), increment the likes counter
    if (result.changes > 0) {
      const updateQuoteStmt = db.prepare(`
        UPDATE quotes 
        SET likes = likes + 1 
        WHERE id = ?
      `);
      updateQuoteStmt.run(quoteId);
    }
    
    return result.changes > 0;
  });
  
  const wasFirstLike = transaction();
  
  return { liked: true, quoteExists: true };
}

/**
 * Get similar quotes to a given quote
 */
export function getSimilarQuotes(
  db: Database.Database,
  quoteId: string,
  limit = 3
): Quote[] {
  // Get the base quote
  const baseStmt = db.prepare('SELECT * FROM quotes WHERE id = ?');
  const baseQuote = baseStmt.get(quoteId) as Quote | null;
  
  if (!baseQuote) {
    return [];
  }
  
  // Get all other quotes for similarity comparison
  const candidatesStmt = db.prepare('SELECT * FROM quotes WHERE id != ?');
  const candidates = candidatesStmt.all(quoteId) as Quote[];
  
  // Find and return similar quotes
  const similarResults = findSimilarQuotes(baseQuote, candidates, limit);
  return similarResults.map(result => result.quote);
}

/**
 * Convert Quote to QuoteDto (remove internal fields)
 */
export function toQuoteDto(quote: Quote): QuoteDto {
  return {
    id: quote.id,
    author: quote.author,
    content: quote.content,
    source: quote.source,
    likes: quote.likes,
  };
}
