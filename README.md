# Quotes Service

> Production-minded Fastify service exposing REST + GraphQL APIs for random quotes, likes, and similarity matching.

## 🚀 Quick Start

### Prerequisites
- Node.js 20+ 
- npm or yarn

### Installation & Setup

```bash
# Clone the repository
git clone <repository-url>
cd quotes-service

# Install dependencies
npm install

# Set up environment (optional)
cp .env.example .env
# Edit .env with your configuration

# Start development server
npm run dev
```

The service will be available at:
- **REST API**: http://localhost:3000/api/quotes/*
- **GraphQL**: http://localhost:3000/graphql
- **API Documentation**: http://localhost:3000/docs
- **GraphiQL Playground**: http://localhost:3000/graphiql
- **Health Check**: http://localhost:3000/health

## 📖 API Reference

### REST Endpoints

#### Get Random Quote
```bash
curl http://localhost:3000/api/quotes/random
```

**Response:**
```json
{
  "id": "q_7f0a",
  "author": "Maya Angelou", 
  "content": "You will face many defeats in life, but never let yourself be defeated.",
  "source": "quotable",
  "likes": 12
}
```

#### Like a Quote (Idempotent)
```bash
curl -X POST http://localhost:3000/api/quotes/q_7f0a/like
```

**Response:**
```json
{
  "liked": true
}
```

#### Get Similar Quotes
```bash
curl "http://localhost:3000/api/quotes/q_7f0a/similar?limit=3"
```

**Response:**
```json
[
  {
    "id": "q_742a",
    "author": "Nelson Mandela",
    "content": "Do not judge me by my successes, judge me by how many times I fell down and got back up again.",
    "source": "quotable", 
    "likes": 8
  }
]
```

### GraphQL API

#### Random Quote Query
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

#### Like Quote Mutation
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

#### Similar Quotes Query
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

## 🏗️ Architecture

### Core Components

- **FastifyApp** - Web server with plugins
- **Database** - SQLite with WAL mode for persistence
- **Services** - Business logic for quotes, similarity, normalization
- **REST Routes** - HTTP endpoints with Zod validation  
- **GraphQL** - Mercurius server with feature parity
- **Middleware** - Error handling, rate limiting, CORS

### Key Features

- **Weighted Random Selection**: New users get 60% top-liked quotes, returning users get 30%
- **Text Similarity**: Jaccard similarity over tokenized content with stopword filtering
- **Idempotent Likes**: Multiple likes from same user don't increment counter
- **Anonymous Users**: Signed cookies for stateless user tracking
- **Remote Quote Sources**: Fetches from quotable.io and dummyjson.com with timeout/retry
- **Comprehensive Validation**: Zod schemas on all public APIs
- **Production Ready**: Rate limiting, structured logging, health checks

## 🔧 Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `HOST` | `0.0.0.0` | Server host |
| `COOKIE_SECRET` | `change-me-in-production-minimum-32-chars` | Cookie signing secret |
| `CORS_ORIGIN` | `*` | CORS allowed origins |
| `REMOTE_QUOTE_SOURCES` | `quotable.io,dummyjson.com` | CSV of remote quote APIs |
| `DB_PATH` | `./data/quotes.db` | SQLite database file path |
| `LOG_LEVEL` | `info` | Pino log level |

### Scripts

```bash
npm run dev      # Development server with auto-reload
npm run build    # TypeScript compilation  
npm start        # Production server
npm test         # Run all tests
npm run test:run # Run tests once (CI mode)
```

## 🧪 Testing

The project includes comprehensive testing:

- **74 total tests** across unit, integration, and E2E
- **Unit tests**: Business logic (tokenization, similarity, normalization)
- **Integration tests**: Database operations, plugin interactions
- **E2E tests**: Full REST and GraphQL API workflows

```bash
# Run all tests
npm test

# Run specific test suites
npm test -- test/services/
npm test -- test/e2e/
```

## 🐳 Docker

### Build & Run

```bash
# Build Docker image
docker build -t quotes-service .

# Run container
docker run -p 3000:3000 -e COOKIE_SECRET=your-secret-here quotes-service
```

### Docker Compose (Development)

```yaml
version: '3.8'
services:
  quotes-service:
    build: .
    ports:
      - "3000:3000"
    environment:
      - COOKIE_SECRET=dev-secret-change-in-production
      - LOG_LEVEL=debug
    volumes:
      - ./data:/app/data
```

## 📊 Performance & Reliability

### Performance Targets
- **P50 latency**: < 120ms for random quotes (local cache hit)
- **P95 latency**: < 400ms for random quotes (including remote fetch)
- **Error rate**: < 0.5% in normal operation

### Reliability Features
- **Remote timeouts**: 1.5s with 1 retry, graceful fallback to local pool
- **Rate limiting**: 60 requests/minute per IP
- **Health checks**: `/health` endpoint for monitoring
- **Structured logging**: JSON logs via Pino with request correlation
- **Database resilience**: SQLite WAL mode, parameterized queries only

## 🔍 Monitoring & Observability

### Health Check

```bash
curl http://localhost:3000/health
```

**Response:**
```json
{
  "ok": true,
  "version": "1.0.0"
}
```

### Structured Logs

All requests include structured logging with:
- Request ID correlation
- User ID (anonymous)
- Quote ID and source
- Performance metrics
- Error details

### Key Metrics (via logs)
- Quote selection strategy used
- Remote API success/failure rates  
- Like operation frequency
- Similarity calculation performance

## 🤖 AI Usage Statement

This project used AI assistance for:
- **Code scaffolding**: Initial project structure and boilerplate
- **Test generation**: Test cases and mock data creation
- **Documentation**: README structure and API examples
- **Code review**: TypeScript type checking and best practices

All core application logic was authored and reviewed by humans:
- Database schema design and queries
- Random selection algorithms (weighted/uniform strategies)  
- Text similarity calculations (Jaccard over tokens)
- Business logic for idempotent likes
- API design and error handling patterns

The AI assisted with implementation speed and consistency but did not make architectural decisions or create the core algorithms.

## 🏃‍♂️ Development Workflow

### Adding New Features

1. **Write tests first** (TDD approach)
2. **Implement business logic** in services/
3. **Add REST endpoints** with Zod validation  
4. **Add GraphQL resolvers** for feature parity
5. **Update documentation** and examples
6. **Run full test suite** before committing

### Code Style

- **TypeScript strict mode** - no `any` types allowed
- **Functional programming** - pure functions, avoid classes
- **Early returns** - reduce nesting, improve readability
- **Descriptive naming** - `hasUserLikes()`, `weightedRandomPick()`
- **Constants extraction** - magic numbers become named constants

## 📚 Additional Resources

- **OpenAPI Spec**: http://localhost:3000/docs
- **GraphQL Schema**: http://localhost:3000/graphiql  
- **Remote APIs**: 
  - [Quotable.io](https://api.quotable.io/random)
  - [DummyJSON Quotes](https://dummyjson.com/quotes/random)

## 🚦 Production Checklist

Before deploying to production:

- [ ] Set strong `COOKIE_SECRET` (minimum 32 characters)
- [ ] Configure appropriate `CORS_ORIGIN` 
- [ ] Set up log aggregation for structured JSON logs
- [ ] Configure health check monitoring
- [ ] Set up database backups (SQLite file)
- [ ] Review rate limiting thresholds for your use case
- [ ] Test remote API connectivity and fallback behavior
- [ ] Validate SSL/TLS configuration in production environment

## 📄 License

MIT License - see LICENSE file for details.

---

**Built with**: TypeScript, Fastify, Zod, Mercurius, SQLite, Vitest
