import { DEFAULT_SETTINGS, type GameSettings, type RetrievalMode } from './types';

export interface SharedSessionParams {
  seed: string;
  overrides: Partial<
    Pick<GameSettings, 'numTrials' | 'retrievalMode' | 'adaptiveScoring' | 'enforceStartLock'>
  >;
}

const MAX_SEED_LENGTH = 32;

function sanitizeSeed(raw: string | null): string | null {
  if (!raw) {
    return null;
  }
  const cleaned = raw.trim().slice(0, MAX_SEED_LENGTH);
  return cleaned.length > 0 ? cleaned : null;
}

function parseBoolFlag(raw: string | null): boolean | undefined {
  if (raw === '1' || raw === 'true') return true;
  if (raw === '0' || raw === 'false') return false;
  return undefined;
}

function parseRetrievalMode(raw: string | null): RetrievalMode | undefined {
  if (raw === 'both' || raw === 'allocentric' || raw === 'egocentric') {
    return raw;
  }
  return undefined;
}

export function parseShareParams(search: string): SharedSessionParams | null {
  const params = new URLSearchParams(search);
  const seed = sanitizeSeed(params.get('seed'));
  if (!seed) {
    return null;
  }

  const overrides: SharedSessionParams['overrides'] = {};

  const trialsRaw = params.get('trials');
  if (trialsRaw !== null) {
    const parsed = Number(trialsRaw);
    if (Number.isFinite(parsed) && parsed >= 1) {
      overrides.numTrials = Math.max(1, Math.min(120, Math.round(parsed)));
    }
  }

  const mode = parseRetrievalMode(params.get('mode'));
  if (mode) {
    overrides.retrievalMode = mode;
  }

  const adaptive = parseBoolFlag(params.get('adaptive'));
  if (adaptive !== undefined) {
    overrides.adaptiveScoring = adaptive;
  }

  const lock = parseBoolFlag(params.get('lock'));
  if (lock !== undefined) {
    overrides.enforceStartLock = lock;
  }

  return { seed, overrides };
}

export function buildShareUrl(
  baseHref: string,
  seed: string,
  settings: Pick<
    GameSettings,
    'numTrials' | 'retrievalMode' | 'adaptiveScoring' | 'enforceStartLock'
  >,
): string {
  const url = new URL(baseHref);
  url.search = '';
  url.hash = '';
  url.searchParams.set('seed', seed.trim().slice(0, MAX_SEED_LENGTH));

  if (settings.numTrials !== DEFAULT_SETTINGS.numTrials) {
    url.searchParams.set('trials', String(settings.numTrials));
  }
  if (settings.retrievalMode !== DEFAULT_SETTINGS.retrievalMode) {
    url.searchParams.set('mode', settings.retrievalMode);
  }
  if (settings.adaptiveScoring !== DEFAULT_SETTINGS.adaptiveScoring) {
    url.searchParams.set('adaptive', settings.adaptiveScoring ? '1' : '0');
  }
  if (settings.enforceStartLock !== DEFAULT_SETTINGS.enforceStartLock) {
    url.searchParams.set('lock', settings.enforceStartLock ? '1' : '0');
  }

  return url.toString();
}
