import { DEFAULT_SETTINGS, type GameSettings, type Language, type RetrievalMode } from '../game/types';

const STORAGE_KEY = 'garden-game-settings-v2';
const LEGACY_STORAGE_KEY = 'garden-game-settings-v1';

function isLanguage(val: unknown): val is Language {
  return val === 'ENG' || val === 'GER';
}

function isRetrievalMode(val: unknown): val is RetrievalMode {
  return val === 'both' || val === 'allocentric' || val === 'egocentric';
}

export function loadSettings(): GameSettings {
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY);
    const raw = rawV2 ?? window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const migrated: GameSettings = {
      language: isLanguage(parsed.language) ? parsed.language : DEFAULT_SETTINGS.language,
      skipTraining:
        typeof parsed.skipTraining === 'boolean'
          ? parsed.skipTraining
          : DEFAULT_SETTINGS.skipTraining,
      numTrials:
        typeof parsed.numTrials === 'number' && Number.isFinite(parsed.numTrials)
          ? Math.max(1, Math.min(120, Math.round(parsed.numTrials)))
          : DEFAULT_SETTINGS.numTrials,
      scoreFrequency:
        typeof parsed.scoreFrequency === 'number' && Number.isFinite(parsed.scoreFrequency)
          ? Math.max(0, Math.min(60, Math.round(parsed.scoreFrequency)))
          : DEFAULT_SETTINGS.scoreFrequency,
      enforceStartLock:
        typeof parsed.enforceStartLock === 'boolean'
          ? parsed.enforceStartLock
          : DEFAULT_SETTINGS.enforceStartLock,
      adaptiveScoring:
        rawV2 !== null && typeof parsed.adaptiveScoring === 'boolean'
          ? parsed.adaptiveScoring
          : DEFAULT_SETTINGS.adaptiveScoring,
      retrievalMode: isRetrievalMode(parsed.retrievalMode)
        ? parsed.retrievalMode
        : DEFAULT_SETTINGS.retrievalMode,
      audioEnabled:
        typeof parsed.audioEnabled === 'boolean'
          ? parsed.audioEnabled
          : DEFAULT_SETTINGS.audioEnabled,
      ambientEnabled:
        typeof parsed.ambientEnabled === 'boolean'
          ? parsed.ambientEnabled
          : DEFAULT_SETTINGS.ambientEnabled,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_SETTINGS.volume,
    };
    if (rawV2 === null) {
      saveSettings(migrated);
    }
    return migrated;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
