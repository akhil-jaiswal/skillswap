import type { Pool } from 'pg';

export const WORKSPACES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS workspaces (
  token VARCHAR(64) PRIMARY KEY,
  version INTEGER NOT NULL DEFAULT 1,
  state JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspaces_updated_at ON workspaces (updated_at DESC);
`;

export async function ensureDatabaseSchema(pool: Pool): Promise<void> {
  await pool.query(WORKSPACES_TABLE_SQL);
}

export async function checkDatabaseHealth(
  pool: Pool
): Promise<{ connected: boolean; schemaReady: boolean }> {
  await pool.query('SELECT 1 AS ok');
  const tableCheck = await pool.query<{ table_name: string | null }>(
    `SELECT to_regclass('public.workspaces') AS table_name`
  );
  const schemaReady = Boolean(tableCheck.rows[0]?.table_name);
  return { connected: true, schemaReady };
}
