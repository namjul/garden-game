import { describe, expect, it } from 'vitest';
import { createSeededRng, generateRandomSeed } from './rng';
import {
  allocentricToEgocentricMap,
  computeMemoryPoints,
  computeNextMemoryAdjustment,
  distance2D,
  egocentricMapToAllocentric,
  rankedDropErrorAllo,
  rankedDropErrorEgo,
} from './scoring';
import { createGameController, type FrameInput } from './session';
import { buildShareUrl, parseShareParams } from './shareUrl';
import { generateSession } from './trialGenerator';
import {
  ARENA_HALF_EDGE,
  CIRCLE_FAR_RADIUS,
  DEFAULT_SETTINGS,
  type GameSettings,
  type RecallRecord,
  type Rng,
} from './types';

function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const IDLE_INPUT: FrameInput = {
  moveForward: 0,
  turn: 0,
  sprint: false,
  mapHorizontal: 0,
  mapVertical: 0,
  mapPointerPos: null,
  confirmPressed: false,
  explanationPlaying: false,
};

function advance(
  controller: ReturnType<typeof createGameController>,
  seconds: number,
  input: Partial<FrameInput> = {},
  step = 0.05,
) {
  const events = [];
  const steps = Math.ceil(seconds / step);
  for (let i = 0; i < steps; i += 1) {
    const dt = i === steps - 1 ? seconds - i * step : step;
    if (dt <= 0) break;
    events.push(
      ...controller.tick(dt, {
        ...IDLE_INPUT,
        ...input,
        confirmPressed: i === 0 ? Boolean(input.confirmPressed) : false,
      }),
    );
  }
  return events;
}

describe('coordinate conversions', () => {
  it('maps Practice Trial 0 animals into exact egocentric positions', () => {
    const start = { x: 0, z: 0 };
    const ahead = allocentricToEgocentricMap({ x: 0, z: 5 }, start, 0);
    expect(ahead.x).toBeCloseTo(0, 5);
    expect(ahead.z).toBeCloseTo(2.5, 5);

    const left = allocentricToEgocentricMap({ x: -5, z: 0 }, start, 0);
    expect(left.x).toBeCloseTo(-2.5, 5);
    expect(left.z).toBeCloseTo(0, 5);
  });

  it('handles arbitrary player start position and heading', () => {
    const start = { x: 2, z: -3 };
    const rightWhenFacingEast = allocentricToEgocentricMap({ x: 2, z: -13 }, start, 90);
    expect(rightWhenFacingEast.x).toBeCloseTo(5, 5);
    expect(rightWhenFacingEast.z).toBeCloseTo(0, 5);

    const behindWhenFacingSouth = allocentricToEgocentricMap({ x: 2, z: 7 }, start, 180);
    expect(behindWhenFacingSouth.x).toBeCloseTo(0, 5);
    expect(behindWhenFacingSouth.z).toBeCloseTo(-5, 5);
  });

  it('round-trips allocentric -> egocentric -> allocentric', () => {
    const start = { x: -4.2, z: 3.1 };
    const target = { x: 6.5, z: -2.8 };
    for (const yaw of [0, 45, 90, 135, 180, 247, 315]) {
      const ego = allocentricToEgocentricMap(target, start, yaw);
      const back = egocentricMapToAllocentric(ego, start, yaw);
      expect(back.x).toBeCloseTo(target.x, 4);
      expect(back.z).toBeCloseTo(target.z, 4);
    }
  });
});

describe('analytical surrogate scoring', () => {
  it('matches 200k-sample Monte Carlo rank for allocentric retrieval', () => {
    const rng = mulberry32(42);
    const samples = 200_000;
    const randPts = Array.from({ length: samples }, () => ({
      x: (rng() * 2 - 1) * ARENA_HALF_EDGE,
      z: (rng() * 2 - 1) * ARENA_HALF_EDGE,
    }));

    const cases = [
      { response: { x: 0, z: 0 }, correct: { x: 0, z: 0 } },
      { response: { x: 3, z: 4 }, correct: { x: 0, z: 0 } },
      { response: { x: -2, z: 8 }, correct: { x: 8.5, z: 8.5 } },
      { response: { x: -8, z: -8 }, correct: { x: 7, z: -6 } },
    ];

    for (const { response, correct } of cases) {
      const { dropError, rankedDropError } = rankedDropErrorAllo(response, correct);
      let count = 0;
      for (const p of randPts) {
        if (dropError >= distance2D(p, correct)) {
          count += 1;
        }
      }
      const mcRank = count / samples;
      expect(Math.abs(rankedDropError - mcRank)).toBeLessThan(0.005);
    }
  });

  it('matches 200k-sample Monte Carlo rank for egocentric retrieval', () => {
    const rng = mulberry32(99);
    const samples = 200_000;
    const randPts = Array.from({ length: samples }, () => {
      const r = Math.sqrt(rng()) * CIRCLE_FAR_RADIUS;
      const a = rng() * Math.PI * 2;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r };
    });

    const cases = [
      { response: { x: 0, z: 0 }, correct: { x: 0, z: 0 } },
      { response: { x: 0, z: 5 }, correct: { x: 0, z: 0 } },
      { response: { x: -4, z: 6 }, correct: { x: 6, z: 5 } },
      { response: { x: 8, z: 0 }, correct: { x: -7, z: -2 } },
    ];

    for (const { response, correct } of cases) {
      const { dropError, rankedDropError } = rankedDropErrorEgo(response, correct);
      let count = 0;
      for (const p of randPts) {
        if (dropError >= distance2D(p, correct)) {
          count += 1;
        }
      }
      const mcRank = count / samples;
      expect(Math.abs(rankedDropError - mcRank)).toBeLessThan(0.005);
    }
  });

  it('adjusts memory difficulty adaptively and respects disabled setting', () => {
    const lowRecords: RecallRecord[] = [
      {
        trialIdx: 1,
        type: 'Allo',
        animalId: 'cat',
        responsePos: { x: 0, z: 0 },
        correctPos: { x: 5, z: 5 },
        dropError: 7,
        rankedDropError: 0.5,
        memoryAdjustment: 0,
        points: 5,
      },
    ];
    expect(computeNextMemoryAdjustment(lowRecords, 'Allo', 0, true)).toBe(1);
    expect(computeNextMemoryAdjustment(lowRecords, 'Allo', 10, true)).toBe(10);
    expect(computeNextMemoryAdjustment(lowRecords, 'Allo', 0, false)).toBe(0);
    expect(computeNextMemoryAdjustment(lowRecords, 'Ego', 0, true)).toBe(0);

    const highRecords: RecallRecord[] = [{ ...lowRecords[0], points: 9 }];
    expect(computeNextMemoryAdjustment(highRecords, 'Allo', 0, true)).toBe(-1);
    expect(computeNextMemoryAdjustment(highRecords, 'Allo', -10, true)).toBe(-10);

    const midRecords: RecallRecord[] = [{ ...lowRecords[0], points: 7.5 }];
    expect(computeNextMemoryAdjustment(midRecords, 'Allo', 2, true)).toBe(2);

    expect(computeMemoryPoints(0, 0)).toBe(10);
    expect(computeMemoryPoints(1, 0)).toBe(0);
    expect(computeMemoryPoints(0.5, 4)).toBe(7);
  });
});

describe('trial generator', () => {
  it('generates a full 60-trial session satisfying all spatial constraints', () => {
    const session = generateSession(DEFAULT_SETTINGS, mulberry32(12345));

    expect(session.trees).toHaveLength(3);
    const quadrants = new Set(
      session.trees.map((t) => `${t.x > 0 ? '+' : '-'}${t.z > 0 ? '+' : '-'}`),
    );
    expect(quadrants.size).toBe(3);

    expect(session.stableAnimalIds).toHaveLength(3);
    expect(session.unstableAnimalIds).toHaveLength(3);
    const sessionSet = new Set([...session.stableAnimalIds, ...session.unstableAnimalIds]);
    expect(sessionSet.size).toBe(6);

    const practicePeriods = session.periods.filter((p) => p.trialIdx === 0);
    expect(practicePeriods.map((p) => p.kind)).toEqual([
      'Encoding',
      'Encoding',
      'EgocentricRetrieval',
      'EgocentricRetrieval',
      'AllocentricRetrieval',
      'AllocentricRetrieval',
      'Score',
    ]);
    expect(practicePeriods[0].objectPos).toEqual({ x: 0, z: 5 });
    expect(practicePeriods[1].objectPos).toEqual({ x: -5, z: 0 });
    expect(sessionSet.has(practicePeriods[0].animalId!)).toBe(false);
    expect(sessionSet.has(practicePeriods[1].animalId!)).toBe(false);

    for (let trial = 1; trial <= 60; trial += 1) {
      const enc = session.periods.filter((p) => p.trialIdx === trial && p.kind === 'Encoding');
      expect(enc).toHaveLength(2);
      const start = enc[0].startPos;
      for (const e of enc) {
        const dPlayer = distance2D(start, e.objectPos);
        expect(dPlayer).toBeGreaterThan(5);
        expect(dPlayer).toBeLessThanOrEqual(20);
        for (const tree of session.trees) {
          expect(distance2D(start, tree)).toBeGreaterThan(1);
          expect(distance2D(e.objectPos, tree)).toBeGreaterThan(1);
        }
      }
      expect(distance2D(enc[0].objectPos, enc[1].objectPos)).toBeGreaterThan(10);
    }

    const scorePeriods = session.periods.filter((p) => p.kind === 'Score');
    expect(scorePeriods).toHaveLength(16);
    expect(session.periods[session.periods.length - 1].kind).toBe('End');
  });

  it('respects skipTraining and retrievalMode settings', () => {
    const alloOnly = generateSession(
      { numTrials: 4, scoreFrequency: 2, skipTraining: true, retrievalMode: 'allocentric' },
      mulberry32(7),
    );
    expect(alloOnly.periods.some((p) => p.trialIdx === 0)).toBe(false);
    expect(alloOnly.periods.some((p) => p.kind === 'EgocentricRetrieval')).toBe(false);
    expect(alloOnly.periods.filter((p) => p.kind === 'AllocentricRetrieval')).toHaveLength(8);
    expect(alloOnly.periods.filter((p) => p.kind === 'Score')).toHaveLength(2);
  });
});

describe('game state machine', () => {
  it('runs Practice Trial 0 through all 5 explanations, encoding, retrievals, score, and completion', () => {
    const settings: GameSettings = {
      ...DEFAULT_SETTINGS,
      numTrials: 1,
      scoreFrequency: 1,
      skipTraining: false,
      enforceStartLock: true,
      adaptiveScoring: false,
    };
    const session = generateSession(settings, mulberry32(2025));
    const ctrl = createGameController(session, settings);

    const firstEvents = ctrl.tick(0.05, IDLE_INPUT);
    expect(firstEvents.some((e) => e.type === 'playExplanation' && e.index === 1)).toBe(true);

    advance(ctrl, 1.1);
    expect(ctrl.getSnapshot().fading).toBe('none');
    expect(ctrl.getSnapshot().encoding.subPhase).toBe('initialView');

    advance(ctrl, 0.5, { confirmPressed: true });
    expect(ctrl.getSnapshot().encoding.subPhase).toBe('initialView');
    expect(ctrl.getSnapshot().encoding.playerReady).toBe(true);

    const startEvents = advance(ctrl, 2.7);
    expect(startEvents.some((e) => e.type === 'playExplanation' && e.index === 2)).toBe(true);
    expect(ctrl.getSnapshot().encoding.subPhase).toBe('navigating');
    expect(ctrl.getSnapshot().encoding.activeAnimalPos).toEqual({ x: 0, z: 5 });

    const collect1 = advance(ctrl, 2.0, { moveForward: 1 });
    expect(collect1.some((e) => e.type === 'playAnimalSound')).toBe(true);
    expect(ctrl.getSnapshot().encoding.subPhase).toBe('collecting');

    advance(ctrl, 2.1);
    expect(ctrl.getSnapshot().encoding.subPhase).toBe('navigating');
    expect(ctrl.getSnapshot().encoding.activeAnimalPos).toEqual({ x: -5, z: 0 });

    advance(ctrl, 1.85, { turn: -1 });
    while (ctrl.getSnapshot().encoding.subPhase !== 'collecting') {
      ctrl.tick(0.05, { ...IDLE_INPUT, moveForward: 1, sprint: true });
    }
    expect(ctrl.getSnapshot().encoding.subPhase).toBe('collecting');

    advance(ctrl, 2.2);
    expect(ctrl.getSnapshot().fading).toBe('out');
    expect(ctrl.getSnapshot().kind).toBe('Encoding');

    const toEgoEvents = advance(ctrl, 1.0);
    expect(toEgoEvents.some((e) => e.type === 'playExplanation' && e.index === 3)).toBe(true);
    expect(ctrl.getSnapshot().kind).toBe('EgocentricRetrieval');

    advance(ctrl, 1.1);
    advance(ctrl, 0.05, { mapPointerPos: { x: 0, z: 2.5 }, confirmPressed: true });
    expect(ctrl.getSnapshot().retrieval.lastPoints).toBe(10);
    advance(ctrl, 2.1);

    advance(ctrl, 0.05, { mapPointerPos: { x: -2.5, z: 0 }, confirmPressed: true });
    expect(ctrl.getSnapshot().retrieval.lastPoints).toBe(10);

    const toAlloEvents = advance(ctrl, 3.2);
    expect(toAlloEvents.some((e) => e.type === 'playExplanation' && e.index === 4)).toBe(true);
    expect(ctrl.getSnapshot().kind).toBe('AllocentricRetrieval');

    advance(ctrl, 1.1);
    advance(ctrl, 0.05, { mapPointerPos: { x: 0, z: 5 }, confirmPressed: true });
    expect(ctrl.getSnapshot().retrieval.lastPoints).toBe(10);
    advance(ctrl, 2.1);

    advance(ctrl, 0.05, { mapPointerPos: { x: -5, z: 0 }, confirmPressed: true });
    expect(ctrl.getSnapshot().retrieval.lastPoints).toBe(10);

    const toScoreEvents = advance(ctrl, 3.2);
    expect(toScoreEvents.some((e) => e.type === 'playExplanation' && e.index === 5)).toBe(true);
    expect(toScoreEvents.some((e) => e.type === 'playScoreSound')).toBe(true);
    expect(ctrl.getSnapshot().kind).toBe('Score');
    expect(ctrl.getSnapshot().playerScore).toBe(40);
  });

  it('allows immediate start when enforceStartLock is disabled', () => {
    const settings: GameSettings = {
      ...DEFAULT_SETTINGS,
      numTrials: 1,
      skipTraining: true,
      enforceStartLock: false,
    };
    const session = generateSession(settings, mulberry32(55));
    const ctrl = createGameController(session, settings);

    advance(ctrl, 1.1);
    expect(ctrl.getSnapshot().encoding.subPhase).toBe('initialView');

    ctrl.tick(0.05, { ...IDLE_INPUT, confirmPressed: true });
    expect(ctrl.getSnapshot().encoding.subPhase).toBe('navigating');
  });
});

describe('seeded sessions and share URLs', () => {
  it('produces identical sessions across calls for the same string seed', () => {
    const a = generateSession(DEFAULT_SETTINGS, createSeededRng('bonn-42'));
    const b = generateSession(DEFAULT_SETTINGS, createSeededRng('bonn-42'));
    const c = generateSession(DEFAULT_SETTINGS, createSeededRng('bonn-43'));

    expect(a).toEqual(b);
    expect(a.trees).not.toEqual(c.trees);
  });

  it('keeps trials 1..N identical regardless of skipTraining', () => {
    const withPractice = generateSession(
      { ...DEFAULT_SETTINGS, numTrials: 6, skipTraining: false },
      createSeededRng('shared-1'),
    );
    const withoutPractice = generateSession(
      { ...DEFAULT_SETTINGS, numTrials: 6, skipTraining: true },
      createSeededRng('shared-1'),
    );

    expect(withPractice.trees).toEqual(withoutPractice.trees);
    expect(withPractice.periods.filter((p) => p.trialIdx >= 1)).toEqual(
      withoutPractice.periods.filter((p) => p.trialIdx >= 1),
    );
  });

  it('encodes only non-default session params and round-trips cleanly', () => {
    const defaultUrl = buildShareUrl(
      'https://namjul.github.io/garden-game/?old=1#hash',
      'k7m2p9',
      DEFAULT_SETTINGS,
    );
    expect(defaultUrl).toBe('https://namjul.github.io/garden-game/?seed=k7m2p9');

    const parsedDefault = parseShareParams(new URL(defaultUrl).search);
    expect(parsedDefault).toEqual({ seed: 'k7m2p9', overrides: {} });

    const customUrl = buildShareUrl('https://namjul.github.io/garden-game/', '42', {
      numTrials: 12,
      retrievalMode: 'egocentric',
      adaptiveScoring: false,
      enforceStartLock: false,
    });
    const parsedCustom = parseShareParams(new URL(customUrl).search);
    expect(parsedCustom).toEqual({
      seed: '42',
      overrides: {
        numTrials: 12,
        retrievalMode: 'egocentric',
        adaptiveScoring: false,
        enforceStartLock: false,
      },
    });

    expect(parseShareParams('')).toBeNull();
    expect(parseShareParams('?trials=12')).toBeNull();
    expect(generateRandomSeed(6, createSeededRng('seed-gen'))).toHaveLength(6);
  });
});
