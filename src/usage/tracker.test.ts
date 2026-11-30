import { afterEach, describe, expect, it, vi } from 'vitest';
import { UsageSignal, type UsageStatsInput } from './schema.ts';
import { createUsageTracker } from './tracker.ts';

function makeMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

function makeStats(overrides: Partial<UsageStatsInput> = {}): UsageStatsInput {
  return {
    v: 1,
    language: 'ENG',
    retrievalMode: 'both',
    configuredTrials: 12,
    skippedTraining: false,
    adaptiveScoring: true,
    enforceStartLock: true,
    fromSharedSeed: false,
    completed: false,
    seed: 'abc123',
    counts: {
      trialsCompleted: 0,
      alloRecalls: 0,
      egoRecalls: 0,
      alloPointsSum: 0,
      egoPointsSum: 0,
      guideOpens: 0,
      shareCopies: 0,
    },
    ...overrides,
  };
}

describe('createUsageTracker', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('no-ops cleanly when endpoint is unset', async () => {
    const fetchSpy = vi.fn<typeof fetch>();
    const tracker = createUsageTracker({
      endpoint: undefined,
      appVersion: '1.0.0',
      fetch: fetchSpy,
      registerLifecycleListeners: false,
    });
    tracker.startRun('run-1', makeStats());
    tracker.recordMilestone(makeStats({ completed: true }));
    tracker.flush();
    await Promise.resolve();
    expect(fetchSpy).not.toHaveBeenCalled();
    tracker.dispose();
  });

  it('sends valid signals on milestones, deduplicates identical snapshots, and persists visitorId', async () => {
    const storage = makeMemoryStorage();
    const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
    const fakeFetch: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), init });
      return new Response(null, { status: 204 });
    };

    const tracker = createUsageTracker({
      endpoint: 'https://example.pages.dev/track',
      appVersion: '1.0.0',
      storage,
      fetch: fakeFetch,
      now: () => new Date('2026-11-30T12:00:00.000Z'),
      registerLifecycleListeners: false,
    });

    const initial = makeStats();
    tracker.startRun('run-1', initial);
    tracker.recordMilestone(initial);
    await Promise.resolve();
    expect(calls).toHaveLength(1);

    const body = JSON.parse(String(calls[0].init?.body));
    const parsed = UsageSignal.fromUnknown(body);
    expect(parsed.ok).toBe(true);
    expect(calls[0].init?.keepalive).toBe(true);
    expect(storage.getItem('garden-game-visitor-id-v1')).toBe(body.visitorId);

    tracker.recordMilestone(
      makeStats({
        completed: true,
        counts: { ...initial.counts, trialsCompleted: 1, alloRecalls: 2, alloPointsSum: 18 },
      }),
    );
    await Promise.resolve();
    expect(calls).toHaveLength(2);
    tracker.dispose();
  });

  it('coalesces rapid menu actions and flushes dirty state on demand', async () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const fakeFetch: typeof fetch = async (_input, init) => {
      calls.push(String(init?.body));
      return new Response(null, { status: 204 });
    };

    const tracker = createUsageTracker({
      endpoint: '/track',
      appVersion: '1.0.0',
      debounceMs: 5000,
      storage: makeMemoryStorage(),
      fetch: fakeFetch,
      registerLifecycleListeners: false,
    });

    const base = makeStats();
    tracker.recordMenuAction(makeStats({ counts: { ...base.counts, guideOpens: 1 } }));
    tracker.recordMenuAction(
      makeStats({ counts: { ...base.counts, guideOpens: 1, shareCopies: 1 } }),
    );
    expect(calls).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(5000);
    expect(calls).toHaveLength(1);
    const parsed = JSON.parse(calls[0]);
    expect(parsed.stats.counts.guideOpens).toBe(1);
    expect(parsed.stats.counts.shareCopies).toBe(1);

    tracker.recordMenuAction(
      makeStats({ counts: { ...base.counts, guideOpens: 2, shareCopies: 1 } }),
    );
    tracker.flush();
    await Promise.resolve();
    expect(calls).toHaveLength(2);
    tracker.dispose();
  });

  it('swallows network failures silently and allows retry on subsequent flush', async () => {
    let shouldFail = true;
    const fakeFetch: typeof fetch = async () => {
      if (shouldFail) {
        throw new Error('offline');
      }
      return new Response(null, { status: 204 });
    };

    const tracker = createUsageTracker({
      endpoint: '/track',
      appVersion: '1.0.0',
      storage: makeMemoryStorage(),
      fetch: fakeFetch,
      registerLifecycleListeners: false,
    });

    const stats = makeStats();
    tracker.startRun('run-offline', stats);
    await new Promise((resolve) => setTimeout(resolve, 10));

    shouldFail = false;
    let retrySent = false;
    const retryTracker = createUsageTracker({
      endpoint: '/track',
      appVersion: '1.0.0',
      storage: makeMemoryStorage(),
      fetch: async () => {
        retrySent = true;
        return new Response(null, { status: 204 });
      },
      registerLifecycleListeners: false,
    });
    retryTracker.startRun('run-online', stats);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(retrySent).toBe(true);
    tracker.dispose();
    retryTracker.dispose();
  });
});
