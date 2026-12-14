import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { checkDatabaseHealth, ensureDatabaseSchema } from '../db/schema.js';
import { PostgresWorkspaceRepository } from '../db/workspaceRepository.js';
import { assertWorkspaceInvariants, bookSession, cancelBooking, completeBooking, rateBooking } from '../domain/engine.js';
import { DomainError } from '../domain/errors.js';
import { WorkspaceService } from '../services/workspaceService.js';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://akhiljaiswal@localhost:5432/skillswap_test';

describe('SkillSwap Real PostgreSQL Integration & Concurrency', () => {
  let pool: Pool;
  const createdTokens: string[] = [];

  const makeToken = () => {
    const token = `pgtest-${randomUUID()}`;
    createdTokens.push(token);
    return token;
  };

  beforeAll(async () => {
    pool = new Pool({ connectionString: TEST_DB_URL, max: 10 });
    await ensureDatabaseSchema(pool);
  });

  afterAll(async () => {
    if (createdTokens.length > 0) {
      await pool.query('DELETE FROM workspaces WHERE token = ANY($1::text[])', [createdTokens]);
    }
    await pool.end();
  });

  it('PG-01: verifies live Express /api/health connectivity against PostgreSQL', async () => {
    const repo = new PostgresWorkspaceRepository(pool);
    const service = new WorkspaceService(repo);
    const app = createApp({
      corsOrigin: 'http://localhost:5173',
      checkHealth: () => checkDatabaseHealth(pool),
      workspaceService: service
    });

    const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
      const { port } = server.address() as AddressInfo;
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as Record<string, unknown>;
      expect(body.status).toBe('ok');
      expect(body.database).toBe('connected');
      expect(body.schemaReady).toBe(true);
      expect(body.rollNo).toBe('2601010023');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('PG-02: persists workspace state across simulated server/pool restart (ST-14)', async () => {
    const token = makeToken();

    // Server instance 1 creates & mutates workspace
    const repo1 = new PostgresWorkspaceRepository(pool);
    const service1 = new WorkspaceService(repo1);
    const initial = await service1.getWorkspace(token);
    expect(initial.version).toBe(1);

    const booked = await service1.bookSession(token, {
      learnerId: 'member-sana',
      offerId: 'offer-frontend-web',
      slotId: 'slot-frontend-open-1',
      note: 'Persisted across restart'
    });
    expect(booked.version).toBe(2);

    // Server instance 2 using a brand new Pool reads persisted row from PostgreSQL
    const freshPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
    try {
      const repo2 = new PostgresWorkspaceRepository(freshPool);
      const service2 = new WorkspaceService(repo2);
      const reloaded = await service2.getWorkspace(token);

      expect(reloaded.version).toBe(2);
      const sana = reloaded.state.members.find((m) => m.id === 'member-sana')!;
      expect(sana.availableCredits).toBe(7);
      expect(sana.escrowCredits).toBe(3);
      expect(reloaded.state.bookings.some((b) => b.note === 'Persisted across restart')).toBe(true);
      expect(() => assertWorkspaceInvariants(reloaded.state)).not.toThrow();
    } finally {
      await freshPool.end();
    }
  });

  it('PG-03: rolls back PostgreSQL transaction cleanly when domain validation throws', async () => {
    const token = makeToken();
    const repo = new PostgresWorkspaceRepository(pool);
    await repo.getOrCreateWorkspace(token);

    await expect(
      repo.mutateWorkspace(token, (state) => {
        // Attempt self-booking after mutating local clone; must roll back!
        const next = bookSession(state, {
          learnerId: 'member-maya',
          offerId: 'offer-frontend-web',
          slotId: 'slot-frontend-open-1',
          note: ''
        });
        return { state: next.state, result: next.booking };
      })
    ).rejects.toBeInstanceOf(DomainError);

    const after = await repo.getOrCreateWorkspace(token);
    expect(after.version).toBe(1);
    expect(after.state.slots.find((s) => s.id === 'slot-frontend-open-1')?.status).toBe('OPEN');
  });

  it('PG-04: row-level locking serializes concurrent booking attempts on the same slot', async () => {
    const token = makeToken();
    const repo = new PostgresWorkspaceRepository(pool);
    const service = new WorkspaceService(repo);
    await service.getWorkspace(token);

    const [attemptA, attemptB] = await Promise.allSettled([
      service.bookSession(token, {
        learnerId: 'member-sana',
        offerId: 'offer-sql-databases',
        slotId: 'slot-sql-open-1',
        note: 'Concurrent learner A'
      }),
      service.bookSession(token, {
        learnerId: 'member-elena',
        offerId: 'offer-sql-databases',
        slotId: 'slot-sql-open-1',
        note: 'Concurrent learner B'
      })
    ]);

    const fulfilled = [attemptA, attemptB].filter((r) => r.status === 'fulfilled');
    const rejected = [attemptA, attemptB].filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(DomainError);
    expect(((rejected[0] as PromiseRejectedResult).reason as DomainError).code).toBe('SLOT_NOT_OPEN');

    const finalState = await service.getWorkspace(token);
    expect(finalState.version).toBe(2);
    expect(() => assertWorkspaceInvariants(finalState.state)).not.toThrow();
  });

  it('PG-05: row-level locking prevents concurrent credit overspending by the same learner', async () => {
    const token = makeToken();
    const repo = new PostgresWorkspaceRepository(pool);
    const service = new WorkspaceService(repo);
    await service.getWorkspace(token);

    // Sana has 10 credits; try concurrently booking two 4-credit offers and one 5-credit offer (total 13 > 10!)
    // Use non-overlapping slots: math (+56h, cost 4), sql (+60h, cost 4), dsa (+76h, cost 5)
    const results = await Promise.allSettled([
      service.bookSession(token, {
        learnerId: 'member-sana',
        offerId: 'offer-math-for-devs',
        slotId: 'slot-math-open-1',
        note: 'Concurrent spend 1'
      }),
      service.bookSession(token, {
        learnerId: 'member-sana',
        offerId: 'offer-sql-databases',
        slotId: 'slot-sql-open-1',
        note: 'Concurrent spend 2'
      }),
      service.bookSession(token, {
        learnerId: 'member-sana',
        offerId: 'offer-dsa',
        slotId: 'slot-dsa-open-1',
        note: 'Concurrent spend 3'
      })
    ]);

    const succeeded = results.filter((r) => r.status === 'fulfilled');
    const failed = results.filter((r) => r.status === 'rejected');

    expect(succeeded.length).toBe(2);
    expect(failed.length).toBe(1);
    expect(((failed[0] as PromiseRejectedResult).reason as DomainError).code).toBe(
      'INSUFFICIENT_CREDITS'
    );

    const after = await service.getWorkspace(token);
    const sana = after.state.members.find((m) => m.id === 'member-sana')!;
    expect(sana.availableCredits).toBeGreaterThanOrEqual(0);
    expect(() => assertWorkspaceInvariants(after.state)).not.toThrow();
  });

  it('PG-06: isolates workspaces and persists full cancel, complete, and rate cycle in PostgreSQL', async () => {
    const token1 = makeToken();
    const token2 = makeToken();
    const repo = new PostgresWorkspaceRepository(pool);
    const service = new WorkspaceService(repo);

    await service.getWorkspace(token1);
    await service.getWorkspace(token2);

    // Complete recently started session in token1, then rate it
    await repo.mutateWorkspace(token1, (s) => {
      const c = completeBooking(s, {
        actorMemberId: 'member-devon',
        bookingId: 'booking-started-recently'
      });
      return { state: c.state, result: c.booking };
    });

    await repo.mutateWorkspace(token1, (s) => {
      const r = rateBooking(s, {
        learnerId: 'member-elena',
        bookingId: 'booking-started-recently',
        score: 5,
        comment: 'Persisted PostgreSQL rating!'
      });
      return { state: r.state, result: r.rating };
    });

    // Late cancel in token1 increases cancellation reserve and records 1-credit refund
    await repo.mutateWorkspace(token1, (s) => {
      const c = cancelBooking(s, {
        actorMemberId: 'member-arjun',
        bookingId: 'booking-partial-refund-demo'
      });
      return { state: c.state, result: c.booking };
    });

    const w1 = await service.getWorkspace(token1);
    const w2 = await service.getWorkspace(token2);

    expect(w1.state.cancellationReserve).toBe(2);
    expect(w1.state.ratings.some((r) => r.comment === 'Persisted PostgreSQL rating!')).toBe(true);
    expect(w2.version).toBe(1);
    expect(w2.state.cancellationReserve).toBe(0);
    expect(w2.state.ratings).toHaveLength(1);
    expect(() => assertWorkspaceInvariants(w1.state)).not.toThrow();
    expect(() => assertWorkspaceInvariants(w2.state)).not.toThrow();
  });
});
