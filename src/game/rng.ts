import type { Rng } from './types';

const SEED_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';

export function hashSeedToUint32(seed: string): number {
  const normalized = seed.trim();
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function createSeededRng(seed: string): Rng {
  let state = hashSeedToUint32(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRandomSeed(length = 6, rng: Rng = Math.random): string {
  let result = '';
  for (let i = 0; i < length; i += 1) {
    const idx = Math.floor(rng() * SEED_ALPHABET.length);
    result += SEED_ALPHABET[idx];
  }
  return result;
}
