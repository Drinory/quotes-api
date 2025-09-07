import { describe, it, expect } from 'vitest';
import { 
  sha1Id, 
  normalizeQuotableQuote, 
  normalizeDummyJsonQuote, 
  remoteQuoteToQuote 
} from '../../src/services/normalize.js';
import type { QuotableQuote, DummyJsonQuote } from '../../src/types/quote.js';

describe('Normalization Service', () => {
  describe('sha1Id()', () => {
    it('should generate consistent SHA1 IDs', () => {
      const id1 = sha1Id('Hello world', 'Author', 'source');
      const id2 = sha1Id('Hello world', 'Author', 'source');
      expect(id1).toBe(id2);
      expect(id1).toHaveLength(8); // First 8 chars of SHA1
    });

    it('should generate different IDs for different content', () => {
      const id1 = sha1Id('Hello world', 'Author', 'source');
      const id2 = sha1Id('Hello world!', 'Author', 'source');
      expect(id1).not.toBe(id2);
    });

    it('should be deterministic', () => {
      const content = 'Test content';
      const author = 'Test Author';
      const source = 'test';
      
      const id1 = sha1Id(content, author, source);
      const id2 = sha1Id(content, author, source);
      
      expect(id1).toBe(id2);
      expect(typeof id1).toBe('string');
      expect(id1.length).toBe(8);
    });
  });

  describe('normalizeQuotableQuote()', () => {
    it('should normalize Quotable.io quotes correctly', () => {
      const quotableQuote: QuotableQuote = {
        _id: 'abc123',
        content: '  Life is what happens when you are busy making other plans.  ',
        author: '  John Lennon  ',
        tags: ['life', 'planning'],
        authorSlug: 'john-lennon',
        length: 54,
        dateAdded: '2019-01-01',
        dateModified: '2020-01-01',
      };

      const normalized = normalizeQuotableQuote(quotableQuote);
      
      expect(normalized).toEqual({
        content: 'Life is what happens when you are busy making other plans.',
        author: 'John Lennon',
        source: 'quotable',
        originalId: 'abc123',
      });
    });
  });

  describe('normalizeDummyJsonQuote()', () => {
    it('should normalize DummyJSON quotes correctly', () => {
      const dummyQuote: DummyJsonQuote = {
        id: 42,
        quote: '  The only way to do great work is to love what you do.  ',
        author: '  Steve Jobs  ',
      };

      const normalized = normalizeDummyJsonQuote(dummyQuote);
      
      expect(normalized).toEqual({
        content: 'The only way to do great work is to love what you do.',
        author: 'Steve Jobs',
        source: 'dummyjson',
        originalId: '42',
      });
    });
  });

  describe('remoteQuoteToQuote()', () => {
    it('should convert RemoteQuote to full Quote with computed fields', () => {
      const remoteQuote = {
        content: 'The quick brown fox jumps over the lazy dog',
        author: 'Test Author',
        source: 'test',
        originalId: 'test123',
      };

      const quote = remoteQuoteToQuote(remoteQuote);
      
      expect(quote).toMatchObject({
        author: 'Test Author',
        content: 'The quick brown fox jumps over the lazy dog',
        source: 'test',
        likes: 0,
      });
      
      expect(quote.id).toHaveLength(8);
      expect(quote.tokens).toContain('quick');
      expect(quote.tokens).toContain('brown');
      expect(quote.tokens).not.toContain('the'); // Stopword removed
      expect(quote.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });
  });
});
