import { createApp } from './app.js';
import { closePool, getPool } from './db/pool.js';
import { checkDatabaseHealth, ensureDatabaseSchema } from './db/schema.js';
import { PostgresWorkspaceRepository } from './db/workspaceRepository.js';
import { WorkspaceService } from './services/workspaceService.js';
import { getEnv } from './validation/env.js';

async function startServer(): Promise<void> {
  const env = getEnv();
  const pool = getPool();

  // Ensure the schema is ready on boot so first workspace visits never fail on empty databases.
  await ensureDatabaseSchema(pool);

  const repository = new PostgresWorkspaceRepository(pool);
  const workspaceService = new WorkspaceService(repository);

  const app = createApp({
    corsOrigin: env.CORS_ORIGIN,
    checkHealth: () => checkDatabaseHealth(pool),
    workspaceService
  });

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.info(
      `[skillswap-backend] Listening on 0.0.0.0:${env.PORT} (${env.NODE_ENV}) | Roll No: 2601010023`
    );
  });

  const shutdown = async (signal: string) => {
    console.info(`[skillswap-backend] Received ${signal}, shutting down cleanly...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startServer().catch(async (error: unknown) => {
  console.error('[skillswap-backend] Failed to start server:', error);
  await closePool().catch(() => undefined);
  process.exit(1);
});
