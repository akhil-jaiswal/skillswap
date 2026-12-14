import { IncomingMessage, ServerResponse } from 'node:http';
import { Duplex } from 'node:stream';
import type { Express } from 'express';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import type { PersistedWorkspace, WorkspaceStore } from '../db/workspaceRepository.js';
import { createSeedWorkspaceState } from '../domain/seed.js';
import type { WorkspaceState } from '../domain/types.js';
import { WorkspaceService } from '../services/workspaceService.js';
import { parseEnv } from '../validation/env.js';

class InMemoryWorkspaceStore implements WorkspaceStore {
  private readonly workspaces = new Map<string, PersistedWorkspace>();

  async getOrCreateWorkspace(workspaceToken: string): Promise<PersistedWorkspace> {
    let existing = this.workspaces.get(workspaceToken);
    if (!existing) {
      existing = {
        version: 1,
        state: createSeedWorkspaceState(workspaceToken)
      };
      this.workspaces.set(workspaceToken, existing);
    }
    return structuredClone(existing);
  }

  async mutateWorkspace<TResult>(
    workspaceToken: string,
    mutator: (state: WorkspaceState) => { state: WorkspaceState; result: TResult }
  ): Promise<{ version: number; state: WorkspaceState; result: TResult }> {
    const current = await this.getOrCreateWorkspace(workspaceToken);
    const { state: nextState, result } = mutator(current.state);
    const nextRecord: PersistedWorkspace = {
      version: current.version + 1,
      state: structuredClone(nextState)
    };
    this.workspaces.set(workspaceToken, nextRecord);
    return {
      version: nextRecord.version,
      state: structuredClone(nextRecord.state),
      result
    };
  }

  async resetWorkspace(workspaceToken: string): Promise<PersistedWorkspace> {
    const current = await this.getOrCreateWorkspace(workspaceToken);
    const nextRecord: PersistedWorkspace = {
      version: current.version + 1,
      state: createSeedWorkspaceState(workspaceToken)
    };
    this.workspaces.set(workspaceToken, nextRecord);
    return structuredClone(nextRecord);
  }
}

class MockSocket extends Duplex {
  public readonly chunks: Buffer[] = [];
  public remoteAddress = '127.0.0.1';

  constructor() {
    super({ allowHalfOpen: true, autoDestroy: false });
  }

  _read(): void {}

  _write(
    chunk: Buffer | string,
    _encoding: BufferEncoding,
    callback: (error?: Error | null) => void
  ): void {
    this.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    callback();
  }

  override destroy(): this {
    return this;
  }
}

async function dispatchApp(
  app: Express,
  opts: {
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    path: string;
    headers?: Record<string, string>;
    body?: unknown;
  }
): Promise<{ status: number; body: Record<string, any> }> {
  const socket = new MockSocket();
  const req = new IncomingMessage(socket as any);
  req.method = opts.method;
  req.url = opts.path;

  const rawBody = opts.body !== undefined ? JSON.stringify(opts.body) : undefined;
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(opts.headers ?? {})) {
    headers[k.toLowerCase()] = v;
  }
  if (rawBody !== undefined) {
    headers['content-type'] = 'application/json';
    headers['content-length'] = String(Buffer.byteLength(rawBody));
  }
  req.headers = headers;

  const res = new ServerResponse(req);
  res.assignSocket(socket as any);

  await new Promise<void>((resolve, reject) => {
    res.on('finish', () => resolve());
    res.on('error', reject);
    app(req, res);
    setImmediate(() => {
      if (rawBody !== undefined) {
        req.push(rawBody);
      }
      req.push(null);
    });
  });

  const rawResponse = Buffer.concat(socket.chunks).toString('utf8');
  const separatorIndex = rawResponse.indexOf('\r\n\r\n');
  const jsonText = separatorIndex >= 0 ? rawResponse.slice(separatorIndex + 4) : rawResponse;
  return {
    status: res.statusCode,
    body: JSON.parse(jsonText) as Record<string, any>
  };
}

function buildTestApp(healthy = true) {
  const store = new InMemoryWorkspaceStore();
  const service = new WorkspaceService(store);
  return createApp({
    corsOrigin: 'http://localhost:5173',
    checkHealth: async () => {
      if (!healthy) {
        throw new Error('Connection refused');
      }
      return { connected: true, schemaReady: true };
    },
    workspaceService: service
  });
}

describe('SkillSwap Express API & Validation (Phase 2)', () => {
  it('API-01: validates environment variables cleanly via parseEnv', () => {
    const parsed = parseEnv({
      NODE_ENV: 'production',
      PORT: '4000',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/skillswap',
      DATABASE_SSL: 'true',
      CORS_ORIGIN: 'https://skillswap.vercel.app'
    });
    expect(parsed.DATABASE_SSL).toBe(true);
    expect(parsed.PORT).toBe(4000);

    expect(() =>
      parseEnv({
        PORT: '4000',
        DATABASE_URL: 'mysql://bad-url'
      })
    ).toThrow(/DATABASE_URL/);
  });

  it('API-02: GET /api/health returns 200 when database is connected and 503 when disconnected', async () => {
    const healthyApp = buildTestApp(true);
    const okRes = await dispatchApp(healthyApp, { method: 'GET', path: '/api/health' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.status).toBe('ok');
    expect(okRes.body.rollNo).toBe('2601010023');
    expect(okRes.body.database).toBe('connected');

    const unhealthyApp = buildTestApp(false);
    const failRes = await dispatchApp(unhealthyApp, { method: 'GET', path: '/api/health' });
    expect(failRes.status).toBe(503);
    expect(failRes.body.database).toBe('disconnected');
  });

  it('API-03: enforces workspace token isolation and full booking/completion/rating HTTP lifecycle', async () => {
    const app = buildTestApp(true);

    const missing = await dispatchApp(app, { method: 'GET', path: '/api/workspace' });
    expect(missing.status).toBe(400);
    expect(missing.body.error.code).toBe('INVALID_WORKSPACE_TOKEN');

    const tokenA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const tokenB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

    const bookRes = await dispatchApp(app, {
      method: 'POST',
      path: '/api/workspace/bookings',
      headers: { 'x-workspace-token': tokenA },
      body: {
        learnerId: 'member-sana',
        offerId: 'offer-frontend-web',
        slotId: 'slot-frontend-open-1',
        note: 'API test booking'
      }
    });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.item.status).toBe('BOOKED');
    expect(bookRes.body.state.members.find((m: { id: string }) => m.id === 'member-sana').availableCredits).toBe(7);

    const completeRes = await dispatchApp(app, {
      method: 'POST',
      path: '/api/workspace/bookings/booking-started-recently/complete',
      headers: { 'x-workspace-token': tokenA },
      body: { actorMemberId: 'member-devon' }
    });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.item.status).toBe('COMPLETED');

    const wsA = await dispatchApp(app, {
      method: 'GET',
      path: '/api/workspace',
      headers: { 'x-workspace-token': tokenA }
    });
    const wsB = await dispatchApp(app, {
      method: 'GET',
      path: '/api/workspace',
      headers: { 'x-workspace-token': tokenB }
    });

    expect(wsA.body.version).toBe(3);
    expect(wsB.body.version).toBe(1);
    expect(wsA.body.state.slots.find((s: { id: string }) => s.id === 'slot-frontend-open-1').status).toBe(
      'BOOKED'
    );
    expect(wsB.body.state.slots.find((s: { id: string }) => s.id === 'slot-frontend-open-1').status).toBe(
      'OPEN'
    );
  });

  it('API-04: rejects offer creation without initialSlots and invalid payloads with 400 VALIDATION_ERROR', async () => {
    const app = buildTestApp(true);
    const token = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

    const noSlotRes = await dispatchApp(app, {
      method: 'POST',
      path: '/api/workspace/offers',
      headers: { 'x-workspace-token': token },
      body: {
        mentorId: 'member-sana',
        title: 'Clean TypeScript APIs',
        category: 'Programming',
        level: 'Intermediate',
        description: 'Hands-on TypeScript validation workshop.',
        durationMinutes: 60,
        creditCost: 2,
        initialSlots: []
      }
    });

    expect(noSlotRes.status).toBe(400);
    expect(noSlotRes.body.error.code).toBe('VALIDATION_ERROR');

    const invalidDurationRes = await dispatchApp(app, {
      method: 'POST',
      path: '/api/workspace/offers',
      headers: { 'x-workspace-token': token },
      body: {
        mentorId: 'member-sana',
        title: 'Invalid Duration',
        category: 'Programming',
        level: 'Beginner',
        description: 'Testing 45m duration rejection.',
        durationMinutes: 45,
        creditCost: 2,
        initialSlots: [{ startTime: new Date(Date.now() + 3600_000).toISOString() }]
      }
    });

    expect(invalidDurationRes.status).toBe(400);
    expect(invalidDurationRes.body.error.code).toBe('VALIDATION_ERROR');
  });
});
