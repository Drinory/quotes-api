import Database from 'better-sqlite3';
import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { mkdir } from 'fs/promises';
import { dirname } from 'path';
import { DB_PATH } from '../constants.js';

/**
 * Database plugin using better-sqlite3
 * Enables WAL mode and creates tables on startup
 */
async function dbPlugin(fastify: FastifyInstance) {
  // Ensure data directory exists
  const dbDir = dirname(DB_PATH);
  try {
    await mkdir(dbDir, { recursive: true });
  } catch (err) {
    // Directory already exists, continue
  }

  // Open database with optimal settings
  const db = new Database(DB_PATH, {
    verbose: fastify.log.debug.bind(fastify.log),
  });

  // Enable WAL mode for better concurrency
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('cache_size = 1000');
  db.pragma('foreign_keys = ON');

  // Create tables
  const createTables = db.transaction(() => {
    // Quotes table
    db.exec(`
      CREATE TABLE IF NOT EXISTS quotes (
        id TEXT PRIMARY KEY,
        author TEXT NOT NULL,
        content TEXT NOT NULL,
        source TEXT NOT NULL,
        likes INTEGER NOT NULL DEFAULT 0,
        tokens TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    // User likes table
    db.exec(`
      CREATE TABLE IF NOT EXISTS user_likes (
        user_id TEXT NOT NULL,
        quote_id TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, quote_id),
        FOREIGN KEY (quote_id) REFERENCES quotes(id)
      )
    `);

    // Indexes for performance
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_quotes_likes 
      ON quotes(likes DESC)
    `);

    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_quotes_created_at 
      ON quotes(created_at DESC)
    `);
  });

  createTables();

  // Add database instance to Fastify context
  fastify.decorate('db', db);

  // Close database on app close
  fastify.addHook('onClose', async () => {
    db.close();
  });

  fastify.log.info(`📦 Database connected: ${DB_PATH}`);
}

export default fp(dbPlugin, {
  name: 'db',
});

// Type augmentation for TypeScript
declare module 'fastify' {
  interface FastifyInstance {
    db: Database.Database;
  }
}
