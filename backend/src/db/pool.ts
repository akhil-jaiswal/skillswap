import { Pool } from 'pg';
import { getEnv } from '../validation/env.js';

let poolInstance: Pool | null = null;

export function getPool(): Pool {
  if (!poolInstance) {
    const env = getEnv();
    const requiresSsl = env.DATABASE_SSL || env.DATABASE_URL.includes('sslmode=require');
    poolInstance = new Pool({
      connectionString: env.DATABASE_URL,
      ssl: requiresSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000
    });
  }
  return poolInstance;
}

export async function closePool(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}
