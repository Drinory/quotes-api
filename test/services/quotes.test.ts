import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { 
  weightedRandomPick, 
  hasUserLikes, 
  upsertQuote, 
  likeQuote,
  getSimilarQuotes,
  toQuoteDto
} from '../../src/services/quotes.js';
import type { Quote } from '../../src/types/quote.js';

describe('Quotes Service', () => {
  let db: Database.Database;

  beforeEach(() => {
    // Create in-memory database for testing
    db = new Database(':memory:');
    
    // Create tables
    db.exec(`
      CREATE TABLE quotes (
        id TEXT PRIMARY KEY,
        author TEXT NOT NULL,
        content TEXT NOT NULL,
        source TEXT NOT NULL,
        likes INTEGER NOT NULL DEFAULT 0,
        tokens TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.exec(`
      CREATE TABLE user_likes (
        user_id TEXT NOT NULL,
        quote_id TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, quote_id)
      )
    `);
  });

  describe('weightedPick()', () => {
    it('should select quotes based on weighted probability', () => {
      const quotes: Quote[] = [
        {
          id: 'low',
          author: 'Author',
          content: 'Content',
          source: 'test',
          likes: 0, // Weight: 1
          tokens: 'content',
          created_at: '2023-01-01T00:00:00Z',
        },
        {
          id: 'high',
          author: 'Author',
          content: 'Content',
          source: 'test',
          likes: 9, // Weight: 10  
          tokens: 'content',
          created_at: '2023-01-01T00:00:00Z',
        },
      ];

      // Run multiple times to check distribution
      const results = Array.from({ length: 100 }, () => weightedRandomPick(quotes));
      const highCount = results.filter(q => q?.id === 'high').length;
      
      // High-liked quote should be selected much more often (roughly 90% of the time)
      expect(highCount).toBeGreaterThan(70); // Should be around 90, allowing some variance
    });

    it('should handle empty array', () => {
      expect(weightedRandomPick([])).toBeNull();
    });

    it('should handle single quote', () => {
      const quote: Quote = {
        id: 'single',
        author: 'Author',
        content: 'Content',
        source: 'test',
        likes: 5,
        tokens: 'content',
        created_at: '2023-01-01T00:00:00Z',
      };

      expect(weightedRandomPick([quote])).toBe(quote);
    });
  });

  describe('hasUserLikes()', () => {
    it('should return false for new user', () => {
      expect(hasUserLikes(db, 'new-user')).toBe(false);
    });

    it('should return true for user with likes', () => {
      // Insert test data
      db.prepare('INSERT INTO quotes (id, author, content, source, tokens) VALUES (?, ?, ?, ?, ?)')
        .run('test-quote', 'Author', 'Content', 'test', 'content');
      
      db.prepare('INSERT INTO user_likes (user_id, quote_id) VALUES (?, ?)')
        .run('existing-user', 'test-quote');

      expect(hasUserLikes(db, 'existing-user')).toBe(true);
    });
  });

  describe('upsertQuote()', () => {
    it('should insert new quote', () => {
      const quote: Quote = {
        id: 'new-quote',
        author: 'Test Author',
        content: 'Test content',
        source: 'test',
        likes: 0,
        tokens: 'test content',
        created_at: '2023-01-01T00:00:00Z',
      };

      const result = upsertQuote(db, quote);
      
      expect(result.wasInserted).toBe(true);
      expect(result.quote).toEqual(quote);
    });

    it('should not insert duplicate quote', () => {
      const quote: Quote = {
        id: 'duplicate',
        author: 'Test Author',
        content: 'Test content',
        source: 'test',
        likes: 0,
        tokens: 'test content',
        created_at: '2023-01-01T00:00:00Z',
      };

      // Insert first time
      const result1 = upsertQuote(db, quote);
      expect(result1.wasInserted).toBe(true);

      // Try to insert again
      const result2 = upsertQuote(db, { ...quote, likes: 10 }); // Different likes
      expect(result2.wasInserted).toBe(false);
      expect(result2.quote.likes).toBe(0); // Should return original quote
    });
  });

  describe('likeQuote()', () => {
    beforeEach(() => {
      // Insert test quote
      db.prepare('INSERT INTO quotes (id, author, content, source, tokens) VALUES (?, ?, ?, ?, ?)')
        .run('test-quote', 'Author', 'Content', 'test', 'content');
    });

    it('should like quote for first time', () => {
      const result = likeQuote(db, 'user1', 'test-quote');
      
      expect(result.liked).toBe(true);
      expect(result.quoteExists).toBe(true);

      // Check that likes counter was incremented
      const quote = db.prepare('SELECT likes FROM quotes WHERE id = ?').get('test-quote') as any;
      expect(quote.likes).toBe(1);
    });

    it('should be idempotent (second like does not increment)', () => {
      // First like
      likeQuote(db, 'user1', 'test-quote');
      
      // Second like from same user
      const result = likeQuote(db, 'user1', 'test-quote');
      
      expect(result.liked).toBe(true);
      expect(result.quoteExists).toBe(true);

      // Likes counter should still be 1
      const quote = db.prepare('SELECT likes FROM quotes WHERE id = ?').get('test-quote') as any;
      expect(quote.likes).toBe(1);
    });

    it('should handle non-existent quote', () => {
      const result = likeQuote(db, 'user1', 'non-existent');
      
      expect(result.liked).toBe(false);
      expect(result.quoteExists).toBe(false);
    });
  });

  describe('getSimilarQuotes()', () => {
    beforeEach(() => {
      // Insert test quotes
      const quotes = [
        { id: 'base', content: 'the quick brown fox', tokens: 'quick brown fox' },
        { id: 'similar1', content: 'quick brown fox jumps', tokens: 'quick brown fox jumps' },
        { id: 'similar2', content: 'the lazy dog sleeps', tokens: 'lazy dog sleeps' },
        { id: 'different', content: 'completely different content', tokens: 'completely different content' },
      ];

      quotes.forEach(q => {
        db.prepare('INSERT INTO quotes (id, author, content, source, tokens) VALUES (?, ?, ?, ?, ?)')
          .run(q.id, 'Author', q.content, 'test', q.tokens);
      });
    });

    it('should return similar quotes ordered by similarity', () => {
      const similar = getSimilarQuotes(db, 'base', 3);
      
      expect(similar).toHaveLength(3);
      expect(similar[0].id).toBe('similar1'); // Most similar
      // Order of similar2 and different depends on Jaccard scores
    });

    it('should handle non-existent base quote', () => {
      const similar = getSimilarQuotes(db, 'non-existent', 3);
      expect(similar).toEqual([]);
    });
  });

  describe('toQuoteDto()', () => {
    it('should convert Quote to QuoteDto', () => {
      const quote: Quote = {
        id: 'test',
        author: 'Test Author',
        content: 'Test content',
        source: 'test',
        likes: 5,
        tokens: 'test content', // Internal field
        created_at: '2023-01-01T00:00:00Z', // Internal field
      };

      const dto = toQuoteDto(quote);
      
      expect(dto).toEqual({
        id: 'test',
        author: 'Test Author',
        content: 'Test content',
        source: 'test',
        likes: 5,
      });
      
      expect(dto).not.toHaveProperty('tokens');
      expect(dto).not.toHaveProperty('created_at');
    });
  });
});
