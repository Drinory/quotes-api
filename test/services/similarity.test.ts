import { describe, it, expect } from 'vitest';
import { jaccard, calculateQuoteSimilarity, findSimilarQuotes } from '../../src/services/similarity.js';
import type { Quote } from '../../src/types/quote.js';

describe('Similarity Service', () => {
  describe('jaccard()', () => {
    it('should calculate Jaccard similarity correctly', () => {
      const setA = ['apple', 'banana', 'cherry'];
      const setB = ['banana', 'cherry', 'date'];
      
      // Intersection: ['banana', 'cherry'] = 2
      // Union: ['apple', 'banana', 'cherry', 'date'] = 4
      // Jaccard = 2/4 = 0.5
      expect(jaccard(setA, setB)).toBe(0.5);
    });

    it('should handle identical sets', () => {
      const set = ['apple', 'banana'];
      expect(jaccard(set, set)).toBe(1.0);
    });

    it('should handle disjoint sets', () => {
      const setA = ['apple', 'banana'];
      const setB = ['cherry', 'date'];
      expect(jaccard(setA, setB)).toBe(0.0);
    });

    it('should handle empty sets', () => {
      expect(jaccard([], [])).toBe(1.0);
      expect(jaccard(['apple'], [])).toBe(0.0);
      expect(jaccard([], ['apple'])).toBe(0.0);
    });

    it('should handle duplicate tokens', () => {
      const setA = ['apple', 'apple', 'banana'];
      const setB = ['apple', 'banana', 'banana'];
      // Should treat as sets: {apple, banana} ∩ {apple, banana} = {apple, banana}
      expect(jaccard(setA, setB)).toBe(1.0);
    });
  });

  describe('findSimilarQuotes()', () => {
    const createQuote = (id: string, content: string, likes: number = 0): Quote => ({
      id,
      author: 'Test Author',
      content,
      source: 'test',
      likes,
      tokens: content.toLowerCase().replace(/[^\w\s]/g, ' ').split(/\s+/).join(' '),
      created_at: '2023-01-01T00:00:00Z',
    });

    it('should find and rank similar quotes deterministically', () => {
      const baseQuote = createQuote('base', 'the quick brown fox', 0);
      const candidates = [
        createQuote('similar1', 'quick brown fox jumps', 5), // High similarity, high likes
        createQuote('similar2', 'quick brown fox runs', 3),  // High similarity, lower likes  
        createQuote('different', 'completely different text', 10), // Low similarity, high likes
        createQuote('exact', 'the quick brown fox', 1), // Exact match but different ID
      ];

      const results = findSimilarQuotes(baseQuote, candidates, 3);
      
      // Should be sorted by: score desc, then likes desc, then id asc
      expect(results).toHaveLength(3);
      expect(results[0].quote.id).toBe('exact'); // Highest similarity
      expect(results[1].quote.id).toBe('similar1'); // Same similarity as similar2, but more likes
      expect(results[2].quote.id).toBe('similar2');
    });

    it('should exclude the base quote from results', () => {
      const baseQuote = createQuote('base', 'test content', 0);
      const candidates = [
        baseQuote, // Should be excluded
        createQuote('other', 'other content', 0),
      ];

      const results = findSimilarQuotes(baseQuote, candidates, 5);
      expect(results).toHaveLength(1);
      expect(results[0].quote.id).toBe('other');
    });

    it('should respect limit bounds [1,10]', () => {
      const baseQuote = createQuote('base', 'test', 0);
      const candidates = Array.from({ length: 15 }, (_, i) => 
        createQuote(`quote${i}`, `content ${i}`, i)
      );

      expect(findSimilarQuotes(baseQuote, candidates, 0)).toHaveLength(1); // Clamped to min 1
      expect(findSimilarQuotes(baseQuote, candidates, 20)).toHaveLength(10); // Clamped to max 10
      expect(findSimilarQuotes(baseQuote, candidates, 5)).toHaveLength(5); // Normal case
    });
  });
});
