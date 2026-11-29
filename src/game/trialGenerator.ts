import { ANIMALS } from './animals';
import { distance2D } from './scoring';
import {
  ARENA_EDGE_LENGTH,
  ARENA_HALF_EDGE,
  CIRCLE_FAR_RADIUS,
  type GameSettings,
  type Rng,
  type SessionConfig,
  type TrialPeriod,
  type Vec2,
} from './types';

const NUM_SESSION_OBJECTS = 6;
const NUM_STABLE_OBJECTS = 3;
const NUM_TREES = 3;
const OBJ_COORD_LIMIT = 8.5;
const PLAYER_START_LIMIT = 9;
const MIN_OBJ_TO_TREE = 1.5;
const MIN_STABLE_TO_STABLE = 10;
const MIN_STABLE_TO_CENTER = 5;
const STABLE_JITTER = 1;
const MIN_UNSTABLE_TO_TRIAL_OBJ = 10;
const MIN_UNSTABLE_TO_ALL_OBJ = 1;
const MIN_PLAYER_TO_OBJ = 5;
const MAX_PLAYER_TO_OBJ = ARENA_EDGE_LENGTH;
const MIN_PLAYER_TO_TREE = 1;

function uniform(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function sampleWithoutReplacement<T>(items: readonly T[], count: number, rng: Rng): T[] {
  return shuffle(items, rng).slice(0, count);
}

function randomPointInCircle(maxRadius: number, rng: Rng): Vec2 {
  const r = Math.sqrt(rng()) * maxRadius;
  const angle = rng() * Math.PI * 2;
  return {
    x: round1(Math.cos(angle) * r),
    z: round1(Math.sin(angle) * r),
  };
}

function generateTrees(rng: Rng): Vec2[] {
  const ranges: Array<[number, number]> = [
    [-5.1, -4.9],
    [4.9, 5.1],
  ];
  const candidates: Vec2[] = [];
  for (const [xMin, xMax] of ranges) {
    for (const [zMin, zMax] of ranges) {
      candidates.push({
        x: round1(uniform(rng, xMin, xMax)),
        z: round1(uniform(rng, zMin, zMax)),
      });
    }
  }
  const indices = sampleWithoutReplacement([0, 1, 2, 3], NUM_TREES, rng).sort((a, b) => a - b);
  return indices.map((idx) => candidates[idx]);
}

function generateStableAnchorPositions(trees: readonly Vec2[], rng: Rng): Vec2[] {
  const sectorStep = (Math.PI * 2) / NUM_SESSION_OBJECTS;
  const angleEdges: number[] = [];
  for (let i = 0; i <= NUM_SESSION_OBJECTS; i += 1) {
    angleEdges.push(-Math.PI + i * sectorStep);
  }

  for (let outerAttempt = 0; outerAttempt < 50; outerAttempt += 1) {
    const offset = rng() < 0.5 ? 0 : 1;
    const sectorIndices = [offset, offset + 2, offset + 4];
    const placed: Vec2[] = [];
    let failed = false;

    for (let i = 0; i < NUM_STABLE_OBJECTS; i += 1) {
      const sector = sectorIndices[i];
      const minAngle = angleEdges[sector];
      const maxAngle = angleEdges[sector + 1];
      let found: Vec2 | null = null;

      for (let attempt = 0; attempt < 2000; attempt += 1) {
        const candidate: Vec2 = {
          x: uniform(rng, -OBJ_COORD_LIMIT, OBJ_COORD_LIMIT),
          z: uniform(rng, -OBJ_COORD_LIMIT, OBJ_COORD_LIMIT),
        };
        const angle = Math.atan2(candidate.z, candidate.x);
        if (angle < minAngle || angle > maxAngle) {
          continue;
        }
        if (Math.hypot(candidate.x, candidate.z) <= MIN_STABLE_TO_CENTER) {
          continue;
        }
        if (trees.some((t) => distance2D(candidate, t) <= MIN_OBJ_TO_TREE)) {
          continue;
        }
        if (placed.some((p) => distance2D(candidate, p) <= MIN_STABLE_TO_STABLE)) {
          continue;
        }
        found = candidate;
        break;
      }

      if (!found) {
        failed = true;
        break;
      }
      placed.push(found);
    }

    if (!failed) {
      return placed;
    }
  }

  throw new Error('Failed to generate stable object anchor positions');
}

function buildTrialAnimalPairs(
  stableIds: readonly string[],
  unstableIds: readonly string[],
  numTrials: number,
  rng: Rng,
): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  const chunkSize = NUM_STABLE_OBJECTS;
  const numChunks = Math.ceil(numTrials / chunkSize);

  for (let c = 0; c < numChunks; c += 1) {
    const sOrder = shuffle(stableIds, rng);
    const uOrder = shuffle(unstableIds, rng);
    for (let i = 0; i < chunkSize && pairs.length < numTrials; i += 1) {
      pairs.push([sOrder[i], uOrder[i]]);
    }
  }

  const startWithStableFirst = rng() < 0.5;
  return pairs.map((pair, idx) => {
    const stableFirst = idx % 2 === 0 ? startWithStableFirst : !startWithStableFirst;
    return stableFirst ? pair : [pair[1], pair[0]];
  });
}

function generateTrialObjectPositions(
  pairs: ReadonlyArray<[string, string]>,
  stableIds: readonly string[],
  stableAnchors: readonly Vec2[],
  trees: readonly Vec2[],
  rng: Rng,
): Array<[Vec2, Vec2]> {
  const stableIndex = new Map<string, number>(stableIds.map((id, idx) => [id, idx]));

  for (let layoutAttempt = 0; layoutAttempt < 30; layoutAttempt += 1) {
    const trialPositions: Array<[Vec2 | null, Vec2 | null]> = pairs.map(([a, b]) => {
      const posA = stableIndex.has(a)
        ? jitterStable(stableAnchors[stableIndex.get(a)!], trees, rng)
        : null;
      const posB = stableIndex.has(b)
        ? jitterStable(stableAnchors[stableIndex.get(b)!], trees, rng)
        : null;
      return [posA, posB];
    });

    const allPlaced: Vec2[] = [];
    for (const [p0, p1] of trialPositions) {
      if (p0) allPlaced.push(p0);
      if (p1) allPlaced.push(p1);
    }

    let layoutFailed = false;
    for (let t = 0; t < pairs.length; t += 1) {
      for (let slot = 0; slot < 2; slot += 1) {
        if (trialPositions[t][slot] !== null) {
          continue;
        }
        const partner = trialPositions[t][slot === 0 ? 1 : 0]!;
        let placed: Vec2 | null = null;
        const minAllThreshold = layoutAttempt < 20 ? MIN_UNSTABLE_TO_ALL_OBJ : 0.5;

        for (let attempt = 0; attempt < 2000; attempt += 1) {
          const candidate: Vec2 = {
            x: round1(uniform(rng, -OBJ_COORD_LIMIT, OBJ_COORD_LIMIT)),
            z: round1(uniform(rng, -OBJ_COORD_LIMIT, OBJ_COORD_LIMIT)),
          };
          if (distance2D(candidate, partner) <= MIN_UNSTABLE_TO_TRIAL_OBJ) {
            continue;
          }
          if (trees.some((tree) => distance2D(candidate, tree) <= MIN_OBJ_TO_TREE)) {
            continue;
          }
          if (allPlaced.some((other) => distance2D(candidate, other) <= minAllThreshold)) {
            continue;
          }
          placed = candidate;
          break;
        }

        if (!placed) {
          layoutFailed = true;
          break;
        }
        trialPositions[t][slot] = placed;
        allPlaced.push(placed);
      }
      if (layoutFailed) {
        break;
      }
    }

    if (!layoutFailed) {
      return trialPositions as Array<[Vec2, Vec2]>;
    }
  }

  throw new Error('Failed to generate unstable object positions');
}

function jitterStable(anchor: Vec2, trees: readonly Vec2[], rng: Rng): Vec2 {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const x = Math.max(
      -OBJ_COORD_LIMIT,
      Math.min(OBJ_COORD_LIMIT, anchor.x + uniform(rng, -STABLE_JITTER, STABLE_JITTER)),
    );
    const z = Math.max(
      -OBJ_COORD_LIMIT,
      Math.min(OBJ_COORD_LIMIT, anchor.z + uniform(rng, -STABLE_JITTER, STABLE_JITTER)),
    );
    const candidate = { x: round1(x), z: round1(z) };
    if (trees.every((tree) => distance2D(candidate, tree) > 1.0)) {
      return candidate;
    }
  }
  return { x: round1(anchor.x), z: round1(anchor.z) };
}

function generatePlayerStartPos(
  objA: Vec2,
  objB: Vec2,
  trees: readonly Vec2[],
  rng: Rng,
): Vec2 {
  for (let attempt = 0; attempt < 5000; attempt += 1) {
    const candidate: Vec2 = {
      x: round1(uniform(rng, -PLAYER_START_LIMIT, PLAYER_START_LIMIT)),
      z: round1(uniform(rng, -PLAYER_START_LIMIT, PLAYER_START_LIMIT)),
    };
    const dA = distance2D(candidate, objA);
    const dB = distance2D(candidate, objB);
    if (dA <= MIN_PLAYER_TO_OBJ || dB <= MIN_PLAYER_TO_OBJ) {
      continue;
    }
    if (dA > MAX_PLAYER_TO_OBJ || dB > MAX_PLAYER_TO_OBJ) {
      continue;
    }
    if (trees.some((tree) => distance2D(candidate, tree) <= MIN_PLAYER_TO_TREE)) {
      continue;
    }
    return candidate;
  }
  return { x: 0, z: 0 };
}

function buildBalancedRetrievalFlags(numTrials: number, rng: Rng): {
  egoFirst: boolean[];
  egoObj1First: boolean[];
  alloObj1First: boolean[];
} {
  const half = Math.floor(numTrials / 2);
  const makeHalfFlags = (): boolean[] => {
    const arr: boolean[] = [];
    for (let i = 0; i < numTrials; i += 1) {
      arr.push(i < half);
    }
    return arr;
  };

  const minBucketTarget = numTrials >= 48 ? 6 : 0;

  for (let attempt = 0; attempt < 200; attempt += 1) {
    const startEgo = rng() < 0.5;
    const egoFirst = Array.from({ length: numTrials }, (_, i) => (i % 2 === 0 ? startEgo : !startEgo));
    const egoObj1First = shuffle(makeHalfFlags(), rng);
    const alloObj1First = shuffle(makeHalfFlags(), rng);

    if (minBucketTarget === 0) {
      return { egoFirst, egoObj1First, alloObj1First };
    }

    const buckets = new Array<number>(8).fill(0);
    for (let i = 0; i < numTrials; i += 1) {
      const code =
        (egoFirst[i] ? 4 : 0) + (egoObj1First[i] ? 2 : 0) + (alloObj1First[i] ? 1 : 0);
      buckets[code] += 1;
    }
    if (buckets.every((count) => count >= minBucketTarget)) {
      return { egoFirst, egoObj1First, alloObj1First };
    }
  }

  const egoFirst = Array.from({ length: numTrials }, (_, i) => i % 2 === 0);
  return {
    egoFirst,
    egoObj1First: shuffle(makeHalfFlags(), rng),
    alloObj1First: shuffle(makeHalfFlags(), rng),
  };
}

export function generateSession(
  settings: Pick<GameSettings, 'numTrials' | 'scoreFrequency' | 'skipTraining' | 'retrievalMode'>,
  rng: Rng = Math.random,
): SessionConfig {
  const numTrials = Math.max(1, Math.min(120, Math.round(settings.numTrials)));
  const scoreFreq = Math.max(0, Math.round(settings.scoreFrequency));
  const trees = generateTrees(rng);

  const allIds = ANIMALS.map((a) => a.id);
  const selectedIds = sampleWithoutReplacement(allIds, NUM_SESSION_OBJECTS, rng);
  const stableAnimalIds = selectedIds.slice(0, NUM_STABLE_OBJECTS);
  const unstableAnimalIds = selectedIds.slice(NUM_STABLE_OBJECTS);
  const unusedIds = allIds.filter((id) => !selectedIds.includes(id));
  const practiceIds = sampleWithoutReplacement(unusedIds, 2, rng);

  const periods: TrialPeriod[] = [];

  if (!settings.skipTraining) {
    const p1Pos: Vec2 = { x: 0, z: 5 };
    const p2Pos: Vec2 = { x: -5, z: 0 };
    periods.push({
      trialIdx: 0,
      kind: 'Encoding',
      startPos: { x: 0, z: 0 },
      startYawDeg: 0,
      animalId: practiceIds[0],
      objectPos: p1Pos,
    });
    periods.push({
      trialIdx: 0,
      kind: 'Encoding',
      startPos: { x: 0, z: 0 },
      startYawDeg: 0,
      animalId: practiceIds[1],
      objectPos: p2Pos,
    });

    if (settings.retrievalMode !== 'allocentric') {
      periods.push({
        trialIdx: 0,
        kind: 'EgocentricRetrieval',
        startPos: { x: 0, z: -5 },
        startYawDeg: 0,
        animalId: practiceIds[0],
        objectPos: p1Pos,
      });
      periods.push({
        trialIdx: 0,
        kind: 'EgocentricRetrieval',
        startPos: { x: 5, z: 0 },
        startYawDeg: 0,
        animalId: practiceIds[1],
        objectPos: p2Pos,
      });
    }

    if (settings.retrievalMode !== 'egocentric') {
      periods.push({
        trialIdx: 0,
        kind: 'AllocentricRetrieval',
        startPos: { x: 0, z: -5 },
        startYawDeg: 0,
        animalId: practiceIds[0],
        objectPos: p1Pos,
      });
      periods.push({
        trialIdx: 0,
        kind: 'AllocentricRetrieval',
        startPos: { x: 5, z: 0 },
        startYawDeg: 0,
        animalId: practiceIds[1],
        objectPos: p2Pos,
      });
    }

    periods.push({
      trialIdx: 0,
      kind: 'Score',
      startPos: { x: 0, z: 0 },
      startYawDeg: 0,
      animalId: null,
      objectPos: { x: 0, z: 0 },
    });
  }

  const stableAnchors = generateStableAnchorPositions(trees, rng);
  const trialPairs = buildTrialAnimalPairs(stableAnimalIds, unstableAnimalIds, numTrials, rng);
  const trialObjPositions = generateTrialObjectPositions(
    trialPairs,
    stableAnimalIds,
    stableAnchors,
    trees,
    rng,
  );
  const yaws = shuffle(
    Array.from({ length: numTrials }, (_, i) => round1((i * 360) / numTrials)),
    rng,
  );
  const retrievalFlags = buildBalancedRetrievalFlags(numTrials, rng);

  for (let i = 0; i < numTrials; i += 1) {
    const trialIdx = i + 1;
    const [id0, id1] = trialPairs[i];
    const [pos0, pos1] = trialObjPositions[i];
    const playerStart = generatePlayerStartPos(pos0, pos1, trees, rng);
    const startYawDeg = yaws[i];

    periods.push({
      trialIdx,
      kind: 'Encoding',
      startPos: playerStart,
      startYawDeg,
      animalId: id0,
      objectPos: pos0,
    });
    periods.push({
      trialIdx,
      kind: 'Encoding',
      startPos: playerStart,
      startYawDeg,
      animalId: id1,
      objectPos: pos1,
    });

    const egoPair: TrialPeriod[] = [
      {
        trialIdx,
        kind: 'EgocentricRetrieval',
        startPos: randomPointInCircle(CIRCLE_FAR_RADIUS, rng),
        startYawDeg: 0,
        animalId: id0,
        objectPos: pos0,
      },
      {
        trialIdx,
        kind: 'EgocentricRetrieval',
        startPos: randomPointInCircle(CIRCLE_FAR_RADIUS, rng),
        startYawDeg: 0,
        animalId: id1,
        objectPos: pos1,
      },
    ];
    if (!retrievalFlags.egoObj1First[i]) {
      egoPair.reverse();
    }

    const alloPair: TrialPeriod[] = [
      {
        trialIdx,
        kind: 'AllocentricRetrieval',
        startPos: {
          x: round1(uniform(rng, -ARENA_HALF_EDGE, ARENA_HALF_EDGE)),
          z: round1(uniform(rng, -ARENA_HALF_EDGE, ARENA_HALF_EDGE)),
        },
        startYawDeg: 0,
        animalId: id0,
        objectPos: pos0,
      },
      {
        trialIdx,
        kind: 'AllocentricRetrieval',
        startPos: {
          x: round1(uniform(rng, -ARENA_HALF_EDGE, ARENA_HALF_EDGE)),
          z: round1(uniform(rng, -ARENA_HALF_EDGE, ARENA_HALF_EDGE)),
        },
        startYawDeg: 0,
        animalId: id1,
        objectPos: pos1,
      },
    ];
    if (!retrievalFlags.alloObj1First[i]) {
      alloPair.reverse();
    }

    if (settings.retrievalMode === 'allocentric') {
      periods.push(...alloPair);
    } else if (settings.retrievalMode === 'egocentric') {
      periods.push(...egoPair);
    } else if (retrievalFlags.egoFirst[i]) {
      periods.push(...egoPair, ...alloPair);
    } else {
      periods.push(...alloPair, ...egoPair);
    }

    const isLastTrial = trialIdx === numTrials;
    if ((scoreFreq > 0 && trialIdx % scoreFreq === 0) || isLastTrial) {
      periods.push({
        trialIdx,
        kind: 'Score',
        startPos: { x: 0, z: 0 },
        startYawDeg: 0,
        animalId: null,
        objectPos: { x: 0, z: 0 },
      });
    }
  }

  periods.push({
    trialIdx: numTrials,
    kind: 'End',
    startPos: { x: 0, z: 0 },
    startYawDeg: 0,
    animalId: null,
    objectPos: { x: 0, z: 0 },
  });

  return {
    trees,
    periods,
    stableAnimalIds,
    unstableAnimalIds,
  };
}
