import type { Pool, PoolClient } from 'pg';
import { createSeedWorkspaceState } from '../domain/seed.js';
import type { WorkspaceState } from '../domain/types.js';
import { WorkspaceStateSchema } from '../validation/schemas.js';

export interface PersistedWorkspace {
  version: number;
  state: WorkspaceState;
}

export interface WorkspaceStore {
  getOrCreateWorkspace(workspaceToken: string): Promise<PersistedWorkspace>;
  mutateWorkspace<TResult>(
    workspaceToken: string,
    mutator: (state: WorkspaceState) => { state: WorkspaceState; result: TResult }
  ): Promise<{ version: number; state: WorkspaceState; result: TResult }>;
  resetWorkspace(workspaceToken: string): Promise<PersistedWorkspace>;
}

async function ensureAndLockRow(
  client: PoolClient,
  workspaceToken: string
): Promise<{ version: number; state: WorkspaceState }> {
  const seed = WorkspaceStateSchema.parse(createSeedWorkspaceState(workspaceToken));

  await client.query(
    `INSERT INTO workspaces (token, version, state)
     VALUES ($1, 1, $2::jsonb)
     ON CONFLICT (token) DO NOTHING`,
    [workspaceToken, JSON.stringify(seed)]
  );

  const rowResult = await client.query<{ version: number; state: unknown }>(
    `SELECT version, state
     FROM workspaces
     WHERE token = $1
     FOR UPDATE`,
    [workspaceToken]
  );

  const row = rowResult.rows[0];
  if (!row) {
    throw new Error(`Workspace row "${workspaceToken}" could not be loaded after upsert.`);
  }

  const parsedState = WorkspaceStateSchema.parse(row.state);
  return {
    version: row.version,
    state: parsedState
  };
}

export class PostgresWorkspaceRepository implements WorkspaceStore {
  constructor(private readonly pool: Pool) {}

  async getOrCreateWorkspace(workspaceToken: string): Promise<PersistedWorkspace> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const loaded = await ensureAndLockRow(client, workspaceToken);
      await client.query('COMMIT');
      return loaded;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async mutateWorkspace<TResult>(
    workspaceToken: string,
    mutator: (state: WorkspaceState) => { state: WorkspaceState; result: TResult }
  ): Promise<{ version: number; state: WorkspaceState; result: TResult }> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const current = await ensureAndLockRow(client, workspaceToken);
      const { state: rawNextState, result } = mutator(current.state);
      const validatedNextState = WorkspaceStateSchema.parse(rawNextState);
      const nextVersion = current.version + 1;

      await client.query(
        `UPDATE workspaces
         SET version = $2,
             state = $3::jsonb,
             updated_at = NOW()
         WHERE token = $1`,
        [workspaceToken, nextVersion, JSON.stringify(validatedNextState)]
      );

      await client.query('COMMIT');
      return {
        version: nextVersion,
        state: validatedNextState,
        result
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async resetWorkspace(workspaceToken: string): Promise<PersistedWorkspace> {
    const freshSeed = createSeedWorkspaceState(workspaceToken);
    const updated = await this.mutateWorkspace(workspaceToken, () => ({
      state: freshSeed,
      result: null
    }));
    return {
      version: updated.version,
      state: updated.state
    };
  }
}
