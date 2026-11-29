import './styles.css';
import { createGameController, type GameController } from './game/session';
import { generateSession } from './game/trialGenerator';
import { DEFAULT_SETTINGS, type GameSettings } from './game/types';
import { createAudioManager } from './io/audio';
import { createInputManager } from './io/input';
import { loadSettings, saveSettings } from './io/settingsStorage';
import { createGardenRenderer, renderMenuPreview } from './scene/gardenRenderer';
import { createUI, type ScreenMode } from './ui/overlays';

const viewportEl = document.getElementById('viewport');
const uiRootEl = document.getElementById('ui-root');

if (!viewportEl || !uiRootEl) {
  throw new Error('Missing #viewport or #ui-root container');
}

let settings: GameSettings = loadSettings();
let screen: ScreenMode = 'menu';
let controller: GameController | null = null;

const renderer = createGardenRenderer(viewportEl);
const audio = createAudioManager();
audio.setConfig(settings.audioEnabled, settings.ambientEnabled, settings.volume);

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

function startNewSession(): void {
  audio.unlock();
  audio.stopAll();
  audio.playClick();
  input.clear();
  const session = generateSession(settings);
  controller = createGameController(session, settings);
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
    settings = next;
    saveSettings(settings);
    audio.setConfig(settings.audioEnabled, settings.ambientEnabled, settings.volume);
  },
  onResetSettings() {
    settings = { ...DEFAULT_SETTINGS };
    saveSettings(settings);
    audio.setConfig(settings.audioEnabled, settings.ambientEnabled, settings.volume);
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
    settings = { ...settings, audioEnabled: !settings.audioEnabled };
    saveSettings(settings);
    audio.setConfig(settings.audioEnabled, settings.ambientEnabled, settings.volume);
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

  if (screen === 'menu' || !controller) {
    input.setActiveKind('Menu');
    renderMenuPreview(renderer, elapsedSec);
    ui.sync('menu', settings, null, input.isTouchDevice(), null, null);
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
          audio.playExplanation(settings.language, ev.index);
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
    ui.sync(screen, settings, liveSnap, input.isTouchDevice(), alloAnchors, egoAnchors);
  }

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
