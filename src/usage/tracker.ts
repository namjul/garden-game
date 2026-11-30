import { UsageSignal, type UsageStatsInput } from './schema.ts';

const VISITOR_ID_KEY = 'garden-game-visitor-id-v1';
const DEFAULT_DEBOUNCE_MS = 10_000;

export interface UsageTrackerConfig {
  readonly endpoint: string | undefined;
  readonly appVersion: string;
  readonly debounceMs?: number;
  readonly storage?: Storage;
  readonly fetch?: typeof fetch;
  readonly now?: () => Date;
  readonly registerLifecycleListeners?: boolean;
}

export interface UsageTracker {
  startRun(runId: string, stats: UsageStatsInput): void;
  recordMilestone(stats: UsageStatsInput): void;
  recordMenuAction(stats: UsageStatsInput): void;
  flush(): void;
  dispose(): void;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function resolveVisitorId(storage: Storage | undefined): string {
  if (!storage) {
    return generateId();
  }
  try {
    const existing = storage.getItem(VISITOR_ID_KEY);
    if (existing && existing.trim().length > 0) {
      return existing.trim();
    }
    const created = generateId();
    storage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    return generateId();
  }
}

export function createUsageTracker(config: UsageTrackerConfig): UsageTracker {
  const endpoint = config.endpoint?.trim();
  if (!endpoint) {
    return {
      startRun() {},
      recordMilestone() {},
      recordMenuAction() {},
      flush() {},
      dispose() {},
    };
  }

  const activeEndpoint: string = endpoint;
  const storage =
    config.storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  const fetchImpl = config.fetch ?? fetch.bind(globalThis);
  const now = config.now ?? (() => new Date());
  const debounceMs = config.debounceMs ?? DEFAULT_DEBOUNCE_MS;
  const visitorId = resolveVisitorId(storage);

  let currentRunId = 'menu';
  let latestStats: UsageStatsInput | null = null;
  let lastSentKey = '';
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  function clearDebounce(): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  }

  function snapshotKey(runId: string, stats: UsageStatsInput): string {
    return `${runId}:${JSON.stringify(stats)}`;
  }

  function sendNow(): void {
    if (disposed || !latestStats) {
      return;
    }
    const key = snapshotKey(currentRunId, latestStats);
    if (key === lastSentKey) {
      return;
    }

    const candidate = {
      visitorId,
      runId: currentRunId,
      stats: latestStats,
      appVersion: config.appVersion,
      timestamp: now().toISOString(),
    };

    const validated = UsageSignal.fromUnknown(candidate);
    if (!validated.ok) {
      return;
    }

    lastSentKey = key;
    void Promise.resolve()
      .then(() =>
        fetchImpl(activeEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validated.value),
          keepalive: true,
        }),
      )
      .then((res) => {
        if (!res.ok && lastSentKey === key) {
          lastSentKey = '';
        }
      })
      .catch(() => {
        if (lastSentKey === key) {
          lastSentKey = '';
        }
      });
  }

  function onVisibilityChange(): void {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      clearDebounce();
      sendNow();
    }
  }

  function onPageHide(): void {
    clearDebounce();
    sendNow();
  }

  const shouldListen = config.registerLifecycleListeners ?? typeof window !== 'undefined';
  if (shouldListen && typeof window !== 'undefined' && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
  }

  return {
    startRun(runId: string, stats: UsageStatsInput): void {
      if (disposed) return;
      clearDebounce();
      currentRunId = runId;
      latestStats = stats;
      sendNow();
    },

    recordMilestone(stats: UsageStatsInput): void {
      if (disposed) return;
      clearDebounce();
      latestStats = stats;
      sendNow();
    },

    recordMenuAction(stats: UsageStatsInput): void {
      if (disposed) return;
      latestStats = stats;
      clearDebounce();
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        sendNow();
      }, debounceMs);
    },

    flush(): void {
      if (disposed) return;
      clearDebounce();
      sendNow();
    },

    dispose(): void {
      disposed = true;
      clearDebounce();
      if (shouldListen && typeof window !== 'undefined' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('pagehide', onPageHide);
      }
    },
  };
}
