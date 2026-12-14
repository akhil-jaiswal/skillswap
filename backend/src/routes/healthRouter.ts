import { Router } from 'express';

export type DatabaseHealthChecker = () => Promise<{ connected: boolean; schemaReady: boolean }>;

export function createHealthRouter(checkHealth: DatabaseHealthChecker): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    try {
      const dbStatus = await checkHealth();
      res.status(200).json({
        status: dbStatus.schemaReady ? 'ok' : 'degraded',
        service: 'skillswap-backend',
        rollNo: '2601010023',
        database: dbStatus.connected ? 'connected' : 'disconnected',
        schemaReady: dbStatus.schemaReady,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(503).json({
        status: 'error',
        service: 'skillswap-backend',
        rollNo: '2601010023',
        database: 'disconnected',
        schemaReady: false,
        message: error instanceof Error ? error.message : 'Database connectivity check failed.',
        timestamp: new Date().toISOString()
      });
    }
  });

  return router;
}
