import { describe, it, expect } from 'vitest';
import { tokenize, toTokenString, fromTokenString, normalizeTokens } from '../../src/services/tokens.js';

describe('Tokenization Service', () => {
  describe('tokenize()', () => {
    it('should tokenize basic text content', () => {
      const result = tokenize('The quick brown fox jumps over the lazy dog');
      // Note: 'over' is a stopword and gets filtered out
      expect(result).toEqual(['quick', 'brown', 'fox', 'jumps', 'lazy', 'dog']);
    });

    it('should remove stopwords', () => {
      const result = tokenize('A man and his dog are very happy');
      expect(result).toEqual(['man', 'his', 'dog', 'are', 'happy']);
    });

    it('should handle punctuation', () => {
      const result = tokenize('Hello, world! How are you?');
      expect(result).toEqual(['hello', 'world', 'how', 'are', 'you']);
    });

    it('should filter short tokens and numbers', () => {
      const result = tokenize('I have 5 cats and 2 dogs in my home');
      expect(result).toEqual(['have', 'cats', 'dogs', 'my', 'home']);
    });

    it('should handle empty or invalid input', () => {
      expect(tokenize('')).toEqual([]);
      expect(tokenize('   ')).toEqual([]);
      expect(tokenize(null as any)).toEqual([]);
      expect(tokenize(undefined as any)).toEqual([]);
    });

    it('should be case insensitive', () => {
      const result = tokenize('SUCCESS Success success');
      expect(result).toEqual(['success', 'success', 'success']);
    });
  });

  describe('toTokenString() and fromTokenString()', () => {
    it('should convert arrays to strings and back', () => {
      const tokens = ['hello', 'world', 'test'];
      const tokenString = toTokenString(tokens);
      expect(tokenString).toBe('hello world test');
      
      const parsed = fromTokenString(tokenString);
      expect(parsed).toEqual(tokens);
    });

    it('should handle empty arrays', () => {
      expect(toTokenString([])).toBe('');
      expect(fromTokenString('')).toEqual([]);
    });

    it('should handle malformed input', () => {
      expect(fromTokenString(null as any)).toEqual([]);
      expect(fromTokenString(undefined as any)).toEqual([]);
    });
  });

  describe('normalizeTokens()', () => {
    it('should provide complete tokenization pipeline', () => {
      const content = 'The quick brown fox jumps over the lazy dog!';
      const result = normalizeTokens(content);
      // Note: 'over' is a stopword and gets filtered out
      expect(result).toBe('quick brown fox jumps lazy dog');
    });
  });
});
