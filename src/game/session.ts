import {
  allocentricToEgocentricMap,
  clamp,
  computeMemoryPoints,
  computeNextMemoryAdjustment,
  distance2D,
  rankedDropErrorAllo,
  rankedDropErrorEgo,
} from './scoring';
import {
  ALLO_MOVE_SPEED,
  ARENA_HALF_EDGE,
  CIRCLE_FAR_RADIUS,
  EGO_MOVE_SPEED,
  FEEDBACK_WAIT_TIME,
  MAX_FADING_TIME,
  PLAYER_CLAMP_LIMIT,
  PLAYER_ROTATION_SPEED_DEG,
  PLAYER_RUN_FACTOR,
  PLAYER_TRANSLATION_SPEED,
  REQ_DIST_CAM_TO_OBJ,
  REQ_INITIAL_VIEW_DUR,
  REQ_OBJECT_DUR,
  type GameSettings,
  type PeriodKind,
  type RecallRecord,
  type SessionConfig,
  type TrialPeriod,
  type Vec2,
} from './types';

export interface FrameInput {
  moveForward: number;
  turn: number;
  sprint: boolean;
  mapHorizontal: number;
  mapVertical: number;
  mapPointerPos: Vec2 | null;
  confirmPressed: boolean;
  explanationPlaying: boolean;
}

export type GameEvent =
  | { type: 'playAnimalSound'; animalId: string }
  | { type: 'playExplanation'; index: number }
  | { type: 'playScoreSound' }
  | { type: 'sceneChanged'; kind: PeriodKind };

export type EncodingSubPhase = 'initialView' | 'navigating' | 'collecting';
export type RetrievalSubPhase = 'responding' | 'feedback';

export interface GameSnapshot {
  periodIdx: number;
  trialIdx: number;
  maxTrialIdx: number;
  kind: PeriodKind;
  fadeAlpha: number;
  fading: 'none' | 'in' | 'out';
  inputEnabled: boolean;
  explanationPlaying: boolean;
  playerScore: number;
  records: readonly RecallRecord[];
  trees: readonly Vec2[];
  encoding: {
    subPhase: EncodingSubPhase;
    playerPos: Vec2;
    playerYawDeg: number;
    trialStartPos: Vec2;
    trialStartYawDeg: number;
    handlebarSteer: number;
    initialViewRemaining: number;
    playerReady: boolean;
    activeAnimalId: string | null;
    activeAnimalPos: Vec2 | null;
    collectedAnimalId: string | null;
  };
  retrieval: {
    subPhase: RetrievalSubPhase;
    animalId: string | null;
    responsePos: Vec2;
    correctPos: Vec2 | null;
    lastPoints: number | null;
    lastDropError: number | null;
  };
  score: {
    completed: boolean;
    lastRoundPoints: number | null;
  };
}

export interface GameController {
  tick(dt: number, input: FrameInput): GameEvent[];
  getSnapshot(): GameSnapshot;
}

const DEG_TO_RAD = Math.PI / 180;

export function createGameController(
  session: SessionConfig,
  settings: GameSettings,
): GameController {
  let periodIdx = 0;
  let renderedKind: PeriodKind = session.periods[0]?.kind ?? 'End';
  let renderedTrialIdx = session.periods[0]?.trialIdx ?? 0;
  let playerScore = 0;
  let alloMemAdj = 0;
  let egoMemAdj = 0;
  const records: RecallRecord[] = [];
  const playedExplanations = new Set<number>();

  let fading: 'none' | 'in' | 'out' = 'in';
  let fadingTime = 0;
  let fadeAlpha = 1;
  let pendingNextScene = false;

  let encodingSubPhase: EncodingSubPhase = 'initialView';
  let playerPos: Vec2 = { x: 0, z: 0 };
  let playerYawDeg = 0;
  let trialStartPos: Vec2 = { x: 0, z: 0 };
  let trialStartYawDeg = 0;
  let handlebarSteer = 0;
  let runTime = 0;
  let initialViewDur = 0;
  let playerReady = false;
  let objectDur = 0;
  let activeAnimalId: string | null = null;
  let activeAnimalPos: Vec2 | null = null;
  let collectedAnimalId: string | null = null;

  let retrievalSubPhase: RetrievalSubPhase = 'responding';
  let responsePos: Vec2 = { x: 0, z: 0 };
  let correctPos: Vec2 | null = null;
  let feedbackDur = 0;
  let lastPoints: number | null = null;
  let lastDropError: number | null = null;
  let scoreCompleted = false;
  let lastExplanationPlaying = false;

  const maxTrialIdx = session.periods.reduce(
    (max, period) => (period.trialIdx > max ? period.trialIdx : max),
    0,
  );

  function currentPeriod(): TrialPeriod {
    return session.periods[Math.min(periodIdx, session.periods.length - 1)];
  }

  function maybeQueueExplanation(
    index: number,
    period: TrialPeriod,
    events: GameEvent[],
  ): boolean {
    if (period.trialIdx !== 0 || playedExplanations.has(index)) {
      return false;
    }
    playedExplanations.add(index);
    events.push({ type: 'playExplanation', index });
    return true;
  }

  function enterScene(events: GameEvent[]): void {
    const period = currentPeriod();
    renderedKind = period.kind;
    renderedTrialIdx = period.trialIdx;
    pendingNextScene = false;
    events.push({ type: 'sceneChanged', kind: period.kind });

    if (period.kind === 'Encoding') {
      fading = 'in';
      fadingTime = 0;
      fadeAlpha = 1;
      encodingSubPhase = 'initialView';
      playerPos = { ...period.startPos };
      playerYawDeg = period.startYawDeg;
      trialStartPos = { ...period.startPos };
      trialStartYawDeg = period.startYawDeg;
      handlebarSteer = 0;
      runTime = 0;
      initialViewDur = 0;
      playerReady = false;
      objectDur = 0;
      activeAnimalId = null;
      activeAnimalPos = null;
      collectedAnimalId = null;
      maybeQueueExplanation(1, period, events);
    } else if (
      period.kind === 'AllocentricRetrieval' ||
      period.kind === 'EgocentricRetrieval'
    ) {
      fading = 'in';
      fadingTime = 0;
      fadeAlpha = 1;
      retrievalSubPhase = 'responding';
      responsePos = { ...period.startPos };
      correctPos = null;
      feedbackDur = 0;
      lastPoints = null;
      lastDropError = null;
      if (period.kind === 'AllocentricRetrieval') {
        alloMemAdj = computeNextMemoryAdjustment(
          records,
          'Allo',
          alloMemAdj,
          settings.adaptiveScoring,
        );
        maybeQueueExplanation(4, period, events);
      } else {
        egoMemAdj = computeNextMemoryAdjustment(
          records,
          'Ego',
          egoMemAdj,
          settings.adaptiveScoring,
        );
        maybeQueueExplanation(3, period, events);
      }
    } else if (period.kind === 'Score') {
      fading = 'none';
      fadingTime = 0;
      fadeAlpha = 0;
      scoreCompleted = false;
      events.push({ type: 'playScoreSound' });
      maybeQueueExplanation(5, period, events);
    } else if (period.kind === 'End') {
      fading = 'none';
      fadingTime = 0;
      fadeAlpha = 0;
      scoreCompleted = true;
    }
  }

  const initEvents: GameEvent[] = [];
  enterScene(initEvents);
  let queuedInitialEvents: GameEvent[] = initEvents;

  function stepFade(dt: number, events: GameEvent[]): boolean {
    if (fading === 'in') {
      fadingTime += dt;
      fadeAlpha = clamp(2 - fadingTime / (MAX_FADING_TIME / 2), 0, 1);
      if (fadingTime >= MAX_FADING_TIME) {
        fading = 'none';
        fadingTime = 0;
        fadeAlpha = 0;
      }
      return false;
    }
    if (fading === 'out') {
      fadingTime += dt;
      fadeAlpha = clamp(fadingTime / (MAX_FADING_TIME / 2), 0, 1);
      if (fadingTime >= MAX_FADING_TIME) {
        fading = 'none';
        fadingTime = 0;
        fadeAlpha = 1;
        if (pendingNextScene) {
          enterScene(events);
          return true;
        }
      }
    }
    return false;
  }

  function isInputEnabled(explanationPlaying: boolean): boolean {
    if (fading !== 'none' || explanationPlaying) {
      return false;
    }
    const period = currentPeriod();
    if (period.kind === 'Encoding') {
      return encodingSubPhase === 'navigating';
    }
    if (period.kind === 'AllocentricRetrieval' || period.kind === 'EgocentricRetrieval') {
      return retrievalSubPhase === 'responding';
    }
    if (period.kind === 'Score') {
      return !scoreCompleted;
    }
    return false;
  }

  function tickEncoding(dt: number, input: FrameInput, events: GameEvent[]): void {
    const period = currentPeriod();

    if (encodingSubPhase === 'initialView') {
      if (fading !== 'none') {
        return;
      }
      initialViewDur += dt;
      if (input.confirmPressed && !playerReady && !input.explanationPlaying) {
        playerReady = true;
      }
      const lockSatisfied = !settings.enforceStartLock || initialViewDur >= REQ_INITIAL_VIEW_DUR;
      if (lockSatisfied && playerReady && !input.explanationPlaying) {
        encodingSubPhase = 'navigating';
        activeAnimalId = period.animalId;
        activeAnimalPos = { ...period.objectPos };
        collectedAnimalId = null;
        maybeQueueExplanation(2, period, events);
      }
      return;
    }

    if (encodingSubPhase === 'navigating') {
      if (!input.explanationPlaying && fading === 'none') {
        const turnInput = clamp(input.turn, -1, 1);
        if (turnInput !== 0) {
          playerYawDeg = (playerYawDeg + turnInput * PLAYER_ROTATION_SPEED_DEG * dt + 360) % 360;
          handlebarSteer = turnInput;
        } else {
          handlebarSteer = 0;
        }

        const forwardInput = clamp(input.moveForward, 0, 1);
        if (forwardInput > 0) {
          if (input.sprint) {
            runTime = clamp(runTime + dt, 0, 1);
          } else {
            runTime = clamp(runTime - dt, 0, 1);
          }
          const moveMod = 1 + PLAYER_RUN_FACTOR * runTime;
          const speed = PLAYER_TRANSLATION_SPEED * moveMod * forwardInput;
          const yawRad = playerYawDeg * DEG_TO_RAD;
          const dx = Math.sin(yawRad) * speed * dt;
          const dz = Math.cos(yawRad) * speed * dt;
          playerPos = {
            x: clamp(playerPos.x + dx, -PLAYER_CLAMP_LIMIT, PLAYER_CLAMP_LIMIT),
            z: clamp(playerPos.z + dz, -PLAYER_CLAMP_LIMIT, PLAYER_CLAMP_LIMIT),
          };
        } else {
          runTime = 0;
        }
      }

      if (activeAnimalPos && activeAnimalId) {
        const dist = distance2D(playerPos, activeAnimalPos);
        if (dist < REQ_DIST_CAM_TO_OBJ) {
          encodingSubPhase = 'collecting';
          objectDur = 0;
          runTime = 0;
          handlebarSteer = 0;
          collectedAnimalId = activeAnimalId;
          events.push({ type: 'playAnimalSound', animalId: activeAnimalId });
        }
      }
      return;
    }

    if (encodingSubPhase === 'collecting') {
      objectDur += dt;
      if (objectDur >= REQ_OBJECT_DUR) {
        objectDur = 0;
        collectedAnimalId = null;
        activeAnimalId = null;
        activeAnimalPos = null;
        periodIdx += 1;

        const next = currentPeriod();
        if (next.kind === 'Encoding') {
          encodingSubPhase = 'navigating';
          activeAnimalId = next.animalId;
          activeAnimalPos = { ...next.objectPos };
        } else {
          fading = 'out';
          fadingTime = 0;
          pendingNextScene = true;
        }
      }
    }
  }

  function clampRetrievalPosition(kind: 'AllocentricRetrieval' | 'EgocentricRetrieval', pos: Vec2): Vec2 {
    if (kind === 'AllocentricRetrieval') {
      return {
        x: clamp(pos.x, -ARENA_HALF_EDGE, ARENA_HALF_EDGE),
        z: clamp(pos.z, -ARENA_HALF_EDGE, ARENA_HALF_EDGE),
      };
    }
    const r = Math.hypot(pos.x, pos.z);
    if (r <= CIRCLE_FAR_RADIUS || r === 0) {
      return pos;
    }
    const scale = CIRCLE_FAR_RADIUS / r;
    return { x: pos.x * scale, z: pos.z * scale };
  }

  function tickRetrieval(
    kind: 'AllocentricRetrieval' | 'EgocentricRetrieval',
    dt: number,
    input: FrameInput,
    events: GameEvent[],
  ): void {
    const period = currentPeriod();
    if (fading !== 'none') {
      return;
    }

    if (retrievalSubPhase === 'responding') {
      if (!input.explanationPlaying) {
        if (input.mapPointerPos) {
          responsePos = clampRetrievalPosition(kind, input.mapPointerPos);
        } else {
          const speed = kind === 'AllocentricRetrieval' ? ALLO_MOVE_SPEED : EGO_MOVE_SPEED;
          const nextX = responsePos.x + clamp(input.mapHorizontal, -1, 1) * speed * dt;
          const nextZ = responsePos.z + clamp(input.mapVertical, -1, 1) * speed * dt;
          responsePos = clampRetrievalPosition(kind, { x: nextX, z: nextZ });
        }

        if (input.confirmPressed && period.animalId) {
          events.push({ type: 'playAnimalSound', animalId: period.animalId });
          retrievalSubPhase = 'feedback';
          feedbackDur = 0;

          if (kind === 'AllocentricRetrieval') {
            correctPos = { ...period.objectPos };
            const { dropError, rankedDropError } = rankedDropErrorAllo(responsePos, correctPos);
            const points = computeMemoryPoints(rankedDropError, alloMemAdj);
            playerScore += points;
            lastPoints = points;
            lastDropError = dropError;
            records.push({
              trialIdx: period.trialIdx,
              type: 'Allo',
              animalId: period.animalId,
              responsePos: { ...responsePos },
              correctPos: { ...correctPos },
              dropError,
              rankedDropError,
              memoryAdjustment: alloMemAdj,
              points,
            });
          } else {
            correctPos = allocentricToEgocentricMap(
              period.objectPos,
              trialStartPos,
              trialStartYawDeg,
            );
            const { dropError, rankedDropError } = rankedDropErrorEgo(responsePos, correctPos);
            const points = computeMemoryPoints(rankedDropError, egoMemAdj);
            playerScore += points;
            lastPoints = points;
            lastDropError = dropError;
            records.push({
              trialIdx: period.trialIdx,
              type: 'Ego',
              animalId: period.animalId,
              responsePos: { ...responsePos },
              correctPos: { ...correctPos },
              dropError,
              rankedDropError,
              memoryAdjustment: egoMemAdj,
              points,
            });
          }
        }
      }
      return;
    }

    if (retrievalSubPhase === 'feedback') {
      feedbackDur += dt;
      if (feedbackDur >= FEEDBACK_WAIT_TIME) {
        feedbackDur = 0;
        correctPos = null;
        lastPoints = null;
        lastDropError = null;
        periodIdx += 1;

        const next = currentPeriod();
        if (next.kind === kind) {
          retrievalSubPhase = 'responding';
          responsePos = { ...next.startPos };
        } else {
          fading = 'out';
          fadingTime = 0;
          pendingNextScene = true;
        }
      }
    }
  }

  function tickScore(input: FrameInput, events: GameEvent[]): void {
    if (scoreCompleted || input.explanationPlaying) {
      return;
    }
    if (input.confirmPressed) {
      periodIdx += 1;
      const next = currentPeriod();
      if (next.kind === 'End') {
        scoreCompleted = true;
        events.push({ type: 'sceneChanged', kind: 'End' });
      } else {
        enterScene(events);
      }
    }
  }

  function computeLastRoundPoints(): number | null {
    if (records.length === 0) {
      return null;
    }
    const latestTrial = records[records.length - 1].trialIdx;
    let sum = 0;
    for (const r of records) {
      if (r.trialIdx === latestTrial) {
        sum += r.points;
      }
    }
    return sum;
  }

  return {
    tick(dt: number, input: FrameInput): GameEvent[] {
      const clampedDt = Math.max(0, Math.min(dt, 0.1));
      lastExplanationPlaying = input.explanationPlaying;
      const events: GameEvent[] = queuedInitialEvents;
      queuedInitialEvents = [];

      if (fading !== 'none') {
        const transitioned = stepFade(clampedDt, events);
        if (transitioned) {
          return events;
        }
      }

      if (fading === 'out') {
        return events;
      }

      const period = currentPeriod();
      if (period.kind === 'Encoding') {
        tickEncoding(clampedDt, input, events);
      } else if (
        period.kind === 'AllocentricRetrieval' ||
        period.kind === 'EgocentricRetrieval'
      ) {
        tickRetrieval(period.kind, clampedDt, input, events);
      } else if (period.kind === 'Score') {
        tickScore(input, events);
      }

      return events;
    },

    getSnapshot(): GameSnapshot {
      const period = currentPeriod();
      const remaining = settings.enforceStartLock
        ? Math.max(0, REQ_INITIAL_VIEW_DUR - initialViewDur)
        : 0;

      return {
        periodIdx,
        trialIdx: fading === 'out' ? renderedTrialIdx : period.trialIdx,
        maxTrialIdx,
        kind: scoreCompleted ? 'End' : fading === 'out' ? renderedKind : period.kind,
        fadeAlpha,
        fading,
        inputEnabled: isInputEnabled(lastExplanationPlaying),
        explanationPlaying: lastExplanationPlaying,
        playerScore,
        records,
        trees: session.trees,
        encoding: {
          subPhase: encodingSubPhase,
          playerPos: { ...playerPos },
          playerYawDeg,
          trialStartPos: { ...trialStartPos },
          trialStartYawDeg,
          handlebarSteer,
          initialViewRemaining: remaining,
          playerReady,
          activeAnimalId,
          activeAnimalPos: activeAnimalPos ? { ...activeAnimalPos } : null,
          collectedAnimalId,
        },
        retrieval: {
          subPhase: retrievalSubPhase,
          animalId: period.animalId,
          responsePos: { ...responsePos },
          correctPos: correctPos ? { ...correctPos } : null,
          lastPoints,
          lastDropError,
        },
        score: {
          completed: scoreCompleted,
          lastRoundPoints: computeLastRoundPoints(),
        },
      };
    },
  };
}
