import { getEnv } from '../validation/env.js';
import { closePool, getPool } from './pool.js';
import { ensureDatabaseSchema } from './schema.js';

async function runMigrations(): Promise<void> {
  getEnv();
  const pool = getPool();
  try {
    await ensureDatabaseSchema(pool);
    console.info('[db:migrate] PostgreSQL schema verified and ready (workspaces table).');
  } finally {
    await closePool();
  }
}

runMigrations().catch((error: unknown) => {
  console.error('[db:migrate] Failed to initialize database schema:', error);
  process.exitCode = 1;
});
