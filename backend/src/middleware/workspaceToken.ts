import type { NextFunction, Request, Response } from 'express';
import { WorkspaceTokenSchema } from '../validation/schemas.js';
import { HttpError } from './errorHandler.js';

export function requireWorkspaceToken(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const rawToken = req.header('x-workspace-token');
  const parsed = WorkspaceTokenSchema.safeParse(rawToken);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? 'Missing or invalid x-workspace-token header.';
    next(new HttpError(400, 'INVALID_WORKSPACE_TOKEN', message));
    return;
  }

  res.locals.workspaceToken = parsed.data;
  next();
}

export function getWorkspaceToken(res: Response): string {
  const token = res.locals.workspaceToken;
  if (typeof token !== 'string' || token.length === 0) {
    throw new HttpError(
      400,
      'INVALID_WORKSPACE_TOKEN',
      'Workspace token was not resolved on the request.'
    );
  }
  return token;
}
