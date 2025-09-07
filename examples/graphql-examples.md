# GraphQL API Examples

Visit the GraphiQL playground at [http://localhost:3000/graphiql](http://localhost:3000/graphiql) to run these examples interactively.

## Queries

### Get Random Quote

```graphql
query GetRandomQuote {
  randomQuote {
    id
    author
    content
    source
    likes
  }
}
```

**Example Response:**
```json
{
  "data": {
    "randomQuote": {
      "id": "q_7f0a",
      "author": "Maya Angelou",
      "content": "You will face many defeats in life, but never let yourself be defeated.",
      "source": "quotable",
      "likes": 12
    }
  }
}
```

### Get Similar Quotes

```graphql
query GetSimilarQuotes($quoteId: ID!, $limit: Int) {
  similarQuotes(quoteId: $quoteId, limit: $limit) {
    id
    author
    content
    source
    likes
  }
}
```

**Variables:**
```json
{
  "quoteId": "q_7f0a",
  "limit": 3
}
```

**Example Response:**
```json
{
  "data": {
    "similarQuotes": [
      {
        "id": "q_742a",
        "author": "Nelson Mandela",
        "content": "Do not judge me by my successes, judge me by how many times I fell down and got back up again.",
        "source": "quotable",
        "likes": 8
      },
      {
        "id": "q_99ef",
        "author": "Winston Churchill",
        "content": "Success is not final, failure is not fatal: it is the courage to continue that counts.",
        "source": "dummyjson",
        "likes": 5
      }
    ]
  }
}
```

### Multiple Queries in One Request

```graphql
query GetQuoteAndSimilar($quoteId: ID!) {
  randomQuote {
    id
    author
    content
  }
  similarQuotes(quoteId: $quoteId, limit: 2) {
    id
    author
    content
    likes
  }
}
```

## Mutations

### Like a Quote

```graphql
mutation LikeQuote($quoteId: ID!) {
  likeQuote(quoteId: $quoteId)
}
```

**Variables:**
```json
{
  "quoteId": "q_7f0a"
}
```

**Example Response:**
```json
{
  "data": {
    "likeQuote": true
  }
}
```

### Combined Query and Mutation

```graphql
mutation LikeAndGetSimilar($quoteId: ID!) {
  likeQuote(quoteId: $quoteId)
  similarQuotes(quoteId: $quoteId, limit: 3) {
    id
    author
    content
    likes
  }
}
```

## Error Handling

### Invalid Quote ID

```graphql
mutation LikeInvalidQuote {
  likeQuote(quoteId: "invalid@id!")
}
```

**Response:**
```json
{
  "data": null,
  "errors": [
    {
      "message": "Invalid quote ID format",
      "locations": [
        {
          "line": 2,
          "column": 3
        }
      ],
      "path": [
        "likeQuote"
      ]
    }
  ]
}
```

### Non-existent Quote

```graphql
query GetSimilarToNonExistent {
  similarQuotes(quoteId: "non-existent") {
    id
  }
}
```

**Response:**
```json
{
  "data": null,
  "errors": [
    {
      "message": "Quote not found",
      "locations": [
        {
          "line": 2,
          "column": 3
        }
      ],
      "path": [
        "similarQuotes"
      ]
    }
  ]
}
```

## Schema Introspection

### Get Schema Information

```graphql
query GetSchema {
  __schema {
    types {
      name
      description
    }
  }
}
```

### Get Type Details

```graphql
query GetQuoteType {
  __type(name: "Quote") {
    name
    fields {
      name
      type {
        name
      }
      description
    }
  }
}
```

## Using with curl

You can also query GraphQL using curl:

```bash
# Random quote
curl -X POST http://localhost:3000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "query { randomQuote { id author content } }"}'

# Like quote with variables
curl -X POST http://localhost:3000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation LikeQuote($quoteId: ID!) { likeQuote(quoteId: $quoteId) }",
    "variables": { "quoteId": "q_7f0a" }
  }'

# Similar quotes
curl -X POST http://localhost:3000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query GetSimilar($id: ID!, $limit: Int) { similarQuotes(quoteId: $id, limit: $limit) { id author content likes } }",
    "variables": { "id": "q_7f0a", "limit": 2 }
  }'
```

## Best Practices

### 1. Request Only Required Fields

```graphql
# Good - only request needed fields
query GetQuoteTitle {
  randomQuote {
    id
    content
  }
}

# Avoid - requesting all fields unnecessarily
query GetQuoteAll {
  randomQuote {
    id
    author
    content
    source
    likes
  }
}
```

### 2. Use Variables for Dynamic Values

```graphql
# Good - parameterized query
query GetSimilar($id: ID!, $count: Int) {
  similarQuotes(quoteId: $id, limit: $count) {
    id
    content
  }
}

# Avoid - hardcoded values
query GetSimilarHardcoded {
  similarQuotes(quoteId: "q_7f0a", limit: 3) {
    id
    content
  }
}
```

### 3. Handle Errors Gracefully

Always check for the `errors` field in responses:

```javascript
const response = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: '...' })
});

const result = await response.json();

if (result.errors) {
  console.error('GraphQL errors:', result.errors);
  // Handle errors appropriately
} else {
  console.log('Data:', result.data);
}
```

## Development Tools

- **GraphiQL**: http://localhost:3000/graphiql - Interactive query editor
- **Schema Documentation**: Available in GraphiQL sidebar
- **Query Validation**: Real-time validation in GraphiQL
- **Autocomplete**: Field and type suggestions in GraphiQL
