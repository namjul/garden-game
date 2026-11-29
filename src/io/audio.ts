import { getAnimalSpec } from '../game/animals';
import type { Language } from '../game/types';

export interface AudioManager {
  unlock(): void;
  setConfig(enabled: boolean, ambientEnabled: boolean, volume: number): void;
  playAnimal(animalId: string): void;
  playExplanation(language: Language, index: number): void;
  isExplanationPlaying(): boolean;
  stopExplanation(): void;
  setExplanationPaused(paused: boolean): void;
  playScore(): void;
  playClick(): void;
  setAmbientActive(active: boolean): void;
  stopAll(): void;
}

export function createAudioManager(): AudioManager {
  let enabled = true;
  let ambientEnabled = true;
  let volume = 0.85;
  let ambientWanted = false;

  const animalCache = new Map<string, HTMLAudioElement>();
  let explanationAudio: HTMLAudioElement | null = null;
  let explanationActive = false;

  const clickAudio = new Audio('./audio/sfx/button-click.mp3');
  clickAudio.preload = 'auto';

  const scoreAudio = new Audio('./audio/sfx/score-screen.mp3');
  scoreAudio.preload = 'none';

  const ambientAudio = new Audio('./audio/sfx/bird-ambience.mp3');
  ambientAudio.loop = true;
  ambientAudio.preload = 'none';

  function syncAmbient(): void {
    ambientAudio.volume = Math.max(0, Math.min(1, volume * 0.28));
    if (enabled && ambientEnabled && ambientWanted) {
      if (ambientAudio.paused) {
        ambientAudio.play().catch(() => {});
      }
    } else if (!ambientAudio.paused) {
      ambientAudio.pause();
    }
  }

  function stopExplanation(): void {
    if (explanationAudio) {
      explanationAudio.pause();
      explanationAudio.currentTime = 0;
      explanationAudio = null;
    }
    explanationActive = false;
  }

  return {
    unlock(): void {
      if (!enabled) {
        return;
      }
      clickAudio.volume = 0;
      clickAudio
        .play()
        .then(() => {
          clickAudio.pause();
          clickAudio.currentTime = 0;
          clickAudio.volume = volume * 0.6;
        })
        .catch(() => {});
    },

    setConfig(nextEnabled: boolean, nextAmbient: boolean, nextVolume: number): void {
      enabled = nextEnabled;
      ambientEnabled = nextAmbient;
      volume = Math.max(0, Math.min(1, nextVolume));
      if (explanationAudio) {
        explanationAudio.volume = volume;
        if (!enabled) {
          stopExplanation();
        }
      }
      scoreAudio.volume = volume * 0.7;
      clickAudio.volume = volume * 0.6;
      syncAmbient();
    },

    playAnimal(animalId: string): void {
      if (!enabled) {
        return;
      }
      let audio = animalCache.get(animalId);
      if (!audio) {
        const spec = getAnimalSpec(animalId);
        audio = new Audio(spec.soundUrl);
        animalCache.set(animalId, audio);
      }
      audio.volume = volume;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    },

    playExplanation(language: Language, index: number): void {
      stopExplanation();
      if (!enabled) {
        return;
      }
      const audio = new Audio(`./audio/explanations/${language}_${index}.mp3`);
      audio.volume = volume;
      explanationAudio = audio;
      explanationActive = true;

      const onDone = () => {
        if (explanationAudio === audio) {
          explanationActive = false;
        }
      };
      audio.addEventListener('ended', onDone, { once: true });
      audio.addEventListener('error', onDone, { once: true });
      audio.play().catch(() => {
        onDone();
      });
    },

    isExplanationPlaying(): boolean {
      if (!explanationActive || !explanationAudio) {
        return false;
      }
      if (explanationAudio.ended) {
        explanationActive = false;
        return false;
      }
      return true;
    },

    stopExplanation,

    setExplanationPaused(paused: boolean): void {
      if (!explanationActive || !explanationAudio) {
        return;
      }
      if (paused) {
        explanationAudio.pause();
      } else if (enabled) {
        explanationAudio.play().catch(() => {});
      }
    },

    playScore(): void {
      if (!enabled) {
        return;
      }
      scoreAudio.volume = volume * 0.65;
      scoreAudio.currentTime = 0;
      scoreAudio.play().catch(() => {});
    },

    playClick(): void {
      if (!enabled) {
        return;
      }
      clickAudio.volume = volume * 0.55;
      clickAudio.currentTime = 0;
      clickAudio.play().catch(() => {});
    },

    setAmbientActive(active: boolean): void {
      ambientWanted = active;
      syncAmbient();
    },

    stopAll(): void {
      stopExplanation();
      ambientWanted = false;
      syncAmbient();
      scoreAudio.pause();
      scoreAudio.currentTime = 0;
    },
  };
}
