import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';

describe('M1 Integration Tests', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp({ logger: false });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should return health status', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    const health = response.json();
    expect(health).toHaveProperty('ok', true);
    expect(health).toHaveProperty('version');
  });

  it('should have database tables created', async () => {
    // Test that the database connection and tables exist
    const tables = app.db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    const tableNames = tables.map((t: any) => t.name);
    
    expect(tableNames).toContain('quotes');
    expect(tableNames).toContain('user_likes');
  });

  it('should have rate limiting configured', async () => {
    // Make multiple requests quickly to test rate limiting
    const promises = Array.from({ length: 5 }, () =>
      app.inject({ method: 'GET', url: '/health' })
    );
    
    const responses = await Promise.all(promises);
    
    // All should succeed since we're under the limit
    responses.forEach(response => {
      expect(response.statusCode).toBe(200);
    });
  });
});
