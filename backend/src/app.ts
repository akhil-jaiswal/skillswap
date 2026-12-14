import express, { type Express } from 'express';
import { buildCorsMiddleware } from './middleware/corsConfig.js';
import { centralErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createHealthRouter, type DatabaseHealthChecker } from './routes/healthRouter.js';
import { createWorkspaceRouter } from './routes/workspaceRouter.js';
import type { WorkspaceService } from './services/workspaceService.js';

export interface AppDependencies {
  corsOrigin: string;
  checkHealth: DatabaseHealthChecker;
  workspaceService: WorkspaceService;
}

export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(buildCorsMiddleware(deps.corsOrigin));
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.status(200).json({
      name: 'SkillSwap API',
      rollNo: '2601010023',
      philosophy: 'Teach what you know. Learn what you need. Knowledge is the new currency.',
      health: '/api/health'
    });
  });

  app.use('/api/health', createHealthRouter(deps.checkHealth));
  app.use('/api/workspace', createWorkspaceRouter(deps.workspaceService));

  app.use(notFoundHandler);
  app.use(centralErrorHandler);

  return app;
}
