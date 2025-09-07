/**
 * GraphQL SDL schema definition matching cursor rules
 */

export const typeDefs = `
  type Quote {
    id: ID!
    author: String!
    content: String!
    source: String!
    likes: Int!
  }

  type Query {
    randomQuote: Quote!
    similarQuotes(quoteId: ID!, limit: Int = 3): [Quote!]!
  }

  type Mutation {
    likeQuote(quoteId: ID!): Boolean!
  }
`;
