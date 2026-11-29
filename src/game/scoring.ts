import {
  ARENA_EDGE_LENGTH,
  ARENA_HALF_EDGE,
  CIRCLE_FAR_RADIUS,
  EGO_MAX_DIST,
  MAX_MEMORY_POINTS,
  MEM_ADJ_LOWER_THRESH,
  MEM_ADJ_MAX,
  MEM_ADJ_MIN,
  MEM_ADJ_STEP,
  MEM_ADJ_UPPER_THRESH,
  type RecallRecord,
  type Vec2,
} from './types';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function distance2D(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function deltaAngleDeg(currentDeg: number, targetDeg: number): number {
  let diff = ((targetDeg - currentDeg) % 360 + 540) % 360 - 180;
  if (diff <= -180) {
    diff += 360;
  }
  return diff;
}

export function allocentricToEgocentricMap(
  correctAllo: Vec2,
  playerStartPos: Vec2,
  playerStartYawDeg: number,
): Vec2 {
  const relX = correctAllo.x - playerStartPos.x;
  const relZ = correctAllo.z - playerStartPos.z;
  const distNorm = Math.hypot(relX, relZ) / EGO_MAX_DIST;
  const playerCartesianDeg = -(playerStartYawDeg - 90);
  const objCartesianDeg = Math.atan2(relZ, relX) * RAD_TO_DEG;
  const egoDirRad = deltaAngleDeg(playerCartesianDeg, objCartesianDeg) * DEG_TO_RAD;
  const mapAngleRad = egoDirRad + Math.PI / 2;
  const radius = distNorm * CIRCLE_FAR_RADIUS;
  return {
    x: Math.cos(mapAngleRad) * radius,
    z: Math.sin(mapAngleRad) * radius,
  };
}

export function egocentricMapToAllocentric(
  responseEgoMap: Vec2,
  playerStartPos: Vec2,
  playerStartYawDeg: number,
): Vec2 {
  const egoDistNorm = Math.hypot(responseEgoMap.x, responseEgoMap.z) / CIRCLE_FAR_RADIUS;
  const egoDirRad = Math.atan2(responseEgoMap.z, responseEgoMap.x) - Math.PI / 2;
  const alloDist = egoDistNorm * EGO_MAX_DIST;
  const alloDirRad = -(playerStartYawDeg - 90) * DEG_TO_RAD + egoDirRad;
  return {
    x: playerStartPos.x + Math.cos(alloDirRad) * alloDist,
    z: playerStartPos.z + Math.sin(alloDirRad) * alloDist,
  };
}

function circleIntegral(x: number, r: number): number {
  const clamped = clamp(x / r, -1, 1);
  return 0.5 * (x * Math.sqrt(Math.max(0, r * r - x * x)) + r * r * Math.asin(clamped));
}

function firstQuadrantDiskRectArea(
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  r: number,
): number {
  if (r <= 0 || u1 <= u0 || v1 <= v0 || v0 >= r) {
    return 0;
  }
  const xMax = Math.min(u1, Math.sqrt(Math.max(0, r * r - v0 * v0)));
  if (xMax <= u0) {
    return 0;
  }
  const xCap = v1 >= r ? u0 : clamp(Math.sqrt(Math.max(0, r * r - v1 * v1)), u0, xMax);
  const flatArea = (xCap - u0) * (v1 - v0);
  const curvedArea =
    xMax > xCap ? circleIntegral(xMax, r) - circleIntegral(xCap, r) - v0 * (xMax - xCap) : 0;
  return flatArea + curvedArea;
}

function splitIntervalAtZero(min: number, max: number): Array<[number, number]> {
  if (min < 0 && max > 0) {
    return [
      [0, -min],
      [0, max],
    ];
  }
  if (max <= 0) {
    return [[-max, -min]];
  }
  return [[min, max]];
}

export function areaDiskRectIntersection(
  cx: number,
  cz: number,
  r: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): number {
  if (r <= 0) {
    return 0;
  }
  const xIntervals = splitIntervalAtZero(minX - cx, maxX - cx);
  const zIntervals = splitIntervalAtZero(minZ - cz, maxZ - cz);
  let total = 0;
  for (const [u0, u1] of xIntervals) {
    for (const [v0, v1] of zIntervals) {
      total += firstQuadrantDiskRectArea(u0, u1, v0, v1, r);
    }
  }
  return total;
}

export function areaDiskDiskIntersection(cx: number, cz: number, r: number, R: number): number {
  if (r <= 0 || R <= 0) {
    return 0;
  }
  const d = Math.hypot(cx, cz);
  if (d >= r + R) {
    return 0;
  }
  if (d <= Math.abs(R - r)) {
    const smaller = Math.min(r, R);
    return Math.PI * smaller * smaller;
  }
  const cosAlpha = clamp((d * d + r * r - R * R) / (2 * d * r), -1, 1);
  const cosBeta = clamp((d * d + R * R - r * r) / (2 * d * R), -1, 1);
  const radicand = Math.max(0, (-d + r + R) * (d + r - R) * (d - r + R) * (d + r + R));
  return r * r * Math.acos(cosAlpha) + R * R * Math.acos(cosBeta) - 0.5 * Math.sqrt(radicand);
}

export function rankedDropErrorAllo(response: Vec2, correct: Vec2): {
  dropError: number;
  rankedDropError: number;
} {
  const dropError = distance2D(response, correct);
  const area = areaDiskRectIntersection(
    correct.x,
    correct.z,
    dropError,
    -ARENA_HALF_EDGE,
    ARENA_HALF_EDGE,
    -ARENA_HALF_EDGE,
    ARENA_HALF_EDGE,
  );
  const totalArea = ARENA_EDGE_LENGTH * ARENA_EDGE_LENGTH;
  return {
    dropError,
    rankedDropError: clamp(area / totalArea, 0, 1),
  };
}

export function rankedDropErrorEgo(responseEgoMap: Vec2, correctEgoMap: Vec2): {
  dropError: number;
  rankedDropError: number;
} {
  const dropError = distance2D(responseEgoMap, correctEgoMap);
  const area = areaDiskDiskIntersection(
    correctEgoMap.x,
    correctEgoMap.z,
    dropError,
    CIRCLE_FAR_RADIUS,
  );
  const totalArea = Math.PI * CIRCLE_FAR_RADIUS * CIRCLE_FAR_RADIUS;
  return {
    dropError,
    rankedDropError: clamp(area / totalArea, 0, 1),
  };
}

export function computeMemoryPoints(rankedDropError: number, memoryAdjustment: number): number {
  const raw = (-MAX_MEMORY_POINTS + memoryAdjustment) * rankedDropError + MAX_MEMORY_POINTS;
  return Math.round(clamp(raw, 0, MAX_MEMORY_POINTS));
}

export function computeNextMemoryAdjustment(
  records: readonly RecallRecord[],
  type: 'Allo' | 'Ego',
  currentAdjustment: number,
  adaptiveEnabled: boolean,
): number {
  if (!adaptiveEnabled) {
    return 0;
  }
  let sum = 0;
  let count = 0;
  for (const record of records) {
    if (record.type === type) {
      sum += record.points;
      count += 1;
    }
  }
  if (count === 0) {
    return currentAdjustment;
  }
  const mean = sum / count;
  let next = currentAdjustment;
  if (mean < MEM_ADJ_LOWER_THRESH) {
    next += MEM_ADJ_STEP;
  } else if (mean > MEM_ADJ_UPPER_THRESH) {
    next -= MEM_ADJ_STEP;
  }
  return clamp(next, MEM_ADJ_MIN, MEM_ADJ_MAX);
}
