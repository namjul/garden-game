import './styles.css';
import { createSeededRng, generateRandomSeed } from './game/rng';
import { createGameController, type GameController } from './game/session';
import { buildShareUrl, parseShareParams, type SharedSessionParams } from './game/shareUrl';
import { generateSession } from './game/trialGenerator';
import { DEFAULT_SETTINGS, type GameSettings } from './game/types';
import { createAudioManager } from './io/audio';
import { createInputManager } from './io/input';
import { loadSettings, saveSettings } from './io/settingsStorage';
import { createGardenRenderer, renderMenuPreview } from './scene/gardenRenderer';
import { createUI, type ScreenMode, type ShareUIState } from './ui/overlays';

const viewportEl = document.getElementById('viewport');
const uiRootEl = document.getElementById('ui-root');

if (!viewportEl || !uiRootEl) {
  throw new Error('Missing #viewport or #ui-root container');
}

let savedSettings: GameSettings = loadSettings();
let sharedSession: SharedSessionParams | null = parseShareParams(window.location.search);
let customSeed: string = sharedSession?.seed ?? '';
let activeSessionSeed = '';
let screen: ScreenMode = 'menu';
let controller: GameController | null = null;

function effectiveSettings(): GameSettings {
  if (!sharedSession) {
    return savedSettings;
  }
  return {
    ...savedSettings,
    ...sharedSession.overrides,
  };
}

function shareUIState(): ShareUIState {
  return {
    customSeed,
    activeSessionSeed,
    isFromSharedUrl: sharedSession !== null,
  };
}

function clearBrowserQuery(): void {
  if (!window.location.search) {
    return;
  }
  const clean = new URL(window.location.href);
  clean.search = '';
  window.history.replaceState(null, '', clean.toString());
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

const renderer = createGardenRenderer(viewportEl);
const audio = createAudioManager();
audio.setConfig(savedSettings.audioEnabled, savedSettings.ambientEnabled, savedSettings.volume);

const input = createInputManager(viewportEl, {
  onEscape() {
    if (screen === 'playing') {
      screen = 'paused';
      input.clear();
      audio.setAmbientActive(false);
      audio.setExplanationPaused(true);
    } else if (screen === 'paused') {
      screen = 'playing';
      audio.setExplanationPaused(false);
      if (controller && controller.getSnapshot().kind === 'Encoding') {
        audio.setAmbientActive(true);
      }
    }
  },
  screenToMapCoord(clientX, clientY, kind) {
    return renderer.screenToMapCoord(clientX, clientY, kind);
  },
});

function startNewSession(seedOverride?: string): void {
  audio.unlock();
  audio.stopAll();
  audio.playClick();
  input.clear();

  const chosenSeed =
    seedOverride !== undefined
      ? seedOverride.trim() || generateRandomSeed()
      : customSeed.trim() || generateRandomSeed();

  activeSessionSeed = chosenSeed;
  const runSettings = effectiveSettings();
  const session = generateSession(runSettings, createSeededRng(chosenSeed));
  controller = createGameController(session, runSettings);
  screen = 'playing';
}

function quitToMenu(): void {
  audio.stopAll();
  audio.playClick();
  input.clear();
  controller = null;
  screen = 'menu';
}

const ui = createUI(uiRootEl, {
  onStartGame: startNewSession,
  onUpdateSettings(next) {
    if (sharedSession) {
      const current = effectiveSettings();
      const localOnlyChange =
        next.numTrials === current.numTrials &&
        next.retrievalMode === current.retrievalMode &&
        next.adaptiveScoring === current.adaptiveScoring &&
        next.enforceStartLock === current.enforceStartLock;
      if (localOnlyChange) {
        savedSettings = {
          ...savedSettings,
          language: next.language,
          skipTraining: next.skipTraining,
          scoreFrequency: next.scoreFrequency,
          audioEnabled: next.audioEnabled,
          ambientEnabled: next.ambientEnabled,
          volume: next.volume,
        };
        saveSettings(savedSettings);
        audio.setConfig(savedSettings.audioEnabled, savedSettings.ambientEnabled, savedSettings.volume);
        return;
      }
      sharedSession = null;
      clearBrowserQuery();
    }
    savedSettings = { ...next };
    saveSettings(savedSettings);
    audio.setConfig(savedSettings.audioEnabled, savedSettings.ambientEnabled, savedSettings.volume);
  },
  onUpdateCustomSeed(seed) {
    customSeed = seed.trim().slice(0, 32);
    if (sharedSession && customSeed !== sharedSession.seed) {
      sharedSession = null;
      clearBrowserQuery();
    }
  },
  onClearSharedSession() {
    sharedSession = null;
    customSeed = '';
    clearBrowserQuery();
  },
  async onCopyShareLink(seed) {
    const usedSeed = (seed ?? customSeed).trim() || generateRandomSeed();
    if (!seed && !customSeed.trim()) {
      customSeed = usedSeed;
    }
    const url = buildShareUrl(window.location.href, usedSeed, effectiveSettings());
    await copyText(url);
    return usedSeed;
  },
  onResetSettings() {
    sharedSession = null;
    customSeed = '';
    clearBrowserQuery();
    savedSettings = { ...DEFAULT_SETTINGS };
    saveSettings(savedSettings);
    audio.setConfig(savedSettings.audioEnabled, savedSettings.ambientEnabled, savedSettings.volume);
  },
  onConfirmAction() {
    audio.playClick();
    input.triggerConfirm();
  },
  onSkipAudio() {
    audio.stopExplanation();
  },
  onTogglePause() {
    if (screen === 'playing') {
      screen = 'paused';
      input.clear();
      audio.setAmbientActive(false);
      audio.setExplanationPaused(true);
    } else if (screen === 'paused') {
      screen = 'playing';
      audio.setExplanationPaused(false);
      if (controller && controller.getSnapshot().kind === 'Encoding') {
        audio.setAmbientActive(true);
      }
    }
  },
  onResumeGame() {
    audio.playClick();
    screen = 'playing';
    audio.setExplanationPaused(false);
    if (controller && controller.getSnapshot().kind === 'Encoding') {
      audio.setAmbientActive(true);
    }
  },
  onQuitToMenu: quitToMenu,
  onToggleMute() {
    savedSettings = { ...savedSettings, audioEnabled: !savedSettings.audioEnabled };
    saveSettings(savedSettings);
    audio.setConfig(savedSettings.audioEnabled, savedSettings.ambientEnabled, savedSettings.volume);
  },
  onTouchSteering(forward, turn) {
    input.setTouchSteering(forward, turn);
  },
  onTouchSprint(active) {
    input.setTouchSprint(active);
  },
});

window.addEventListener('resize', () => {
  renderer.resize();
});

let lastFrameMs = performance.now();
const startMs = lastFrameMs;

function frame(nowMs: number): void {
  const dt = Math.min(0.1, Math.max(0, (nowMs - lastFrameMs) / 1000));
  lastFrameMs = nowMs;
  const elapsedSec = (nowMs - startMs) / 1000;
  const currentSettings = effectiveSettings();

  if (screen === 'menu' || !controller) {
    input.setActiveKind('Menu');
    renderMenuPreview(renderer, elapsedSec);
    ui.sync('menu', currentSettings, shareUIState(), null, input.isTouchDevice(), null, null);
  } else {
    if (screen === 'playing') {
      const currentSnap = controller.getSnapshot();
      input.setActiveKind(currentSnap.kind);
      const frameInput = input.sample(audio.isExplanationPlaying());
      const events = controller.tick(dt, frameInput);
      for (const ev of events) {
        if (ev.type === 'playAnimalSound') {
          audio.playAnimal(ev.animalId);
        } else if (ev.type === 'playExplanation') {
          audio.playExplanation(currentSettings.language, ev.index);
        } else if (ev.type === 'playScoreSound') {
          audio.playScore();
        } else if (ev.type === 'sceneChanged') {
          audio.setAmbientActive(ev.kind === 'Encoding');
        }
      }
    }

    const snap = controller.getSnapshot();
    const liveSnap = {
      ...snap,
      explanationPlaying: audio.isExplanationPlaying(),
    };
    renderer.render(liveSnap, elapsedSec);

    const alloAnchors =
      liveSnap.kind === 'AllocentricRetrieval' ? renderer.getAllocentricAnchors() : null;
    const egoAnchors =
      liveSnap.kind === 'EgocentricRetrieval' ? renderer.getEgocentricAnchors() : null;
    ui.sync(
      screen,
      currentSettings,
      shareUIState(),
      liveSnap,
      input.isTouchDevice(),
      alloAnchors,
      egoAnchors,
    );
  }

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
