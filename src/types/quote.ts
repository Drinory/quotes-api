/**
 * Quote data types and interfaces
 */

// Core Quote interface matching database schema
export interface Quote {
  id: string;
  author: string;
  content: string;
  source: string;
  likes: number;
  tokens: string;
  created_at: string;
}

// Quote without internal fields (for API responses)
export interface QuoteDto {
  id: string;
  author: string;
  content: string;
  source: string;
  likes: number;
}

// Remote quote sources interfaces
export interface QuotableQuote {
  _id: string;
  content: string;
  author: string;
  tags: string[];
  authorSlug: string;
  length: number;
  dateAdded: string;
  dateModified: string;
}

export interface DummyJsonQuote {
  id: number;
  quote: string;
  author: string;
}

// Generic remote quote after initial parsing
export interface RemoteQuote {
  content: string;
  author: string;
  source: string;
  originalId?: string;
}

// User interaction types
export interface UserLike {
  user_id: string;
  quote_id: string;
  created_at: string;
}

// Similarity calculation result
export interface SimilarityResult {
  quote: Quote;
  score: number;
}

// Quote selection strategy options
export type QuoteSelectionStrategy = 'weighted_top' | 'uniform_local' | 'remote_fresh';

// Quote insertion/upsert result
export interface QuoteUpsertResult {
  quote: Quote;
  wasInserted: boolean;
}
