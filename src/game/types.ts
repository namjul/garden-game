export type Language = 'ENG' | 'GER';

export type RetrievalMode = 'both' | 'allocentric' | 'egocentric';

export type PeriodKind =
  | 'Encoding'
  | 'AllocentricRetrieval'
  | 'EgocentricRetrieval'
  | 'Score'
  | 'End';

export interface GameSettings {
  language: Language;
  skipTraining: boolean;
  numTrials: number;
  scoreFrequency: number;
  enforceStartLock: boolean;
  adaptiveScoring: boolean;
  retrievalMode: RetrievalMode;
  audioEnabled: boolean;
  ambientEnabled: boolean;
  volume: number;
}

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'ENG',
  skipTraining: false,
  numTrials: 60,
  scoreFrequency: 4,
  enforceStartLock: true,
  adaptiveScoring: false,
  retrievalMode: 'both',
  audioEnabled: true,
  ambientEnabled: true,
  volume: 0.85,
};

export interface Vec2 {
  x: number;
  z: number;
}

export interface AnimalSpec {
  id: string;
  nameENG: string;
  nameENG4Ret: string;
  nameGER: string;
  nameGER4Ret: string;
  soundUrl: string;
}

export interface TrialPeriod {
  trialIdx: number;
  kind: PeriodKind;
  startPos: Vec2;
  startYawDeg: number;
  animalId: string | null;
  objectPos: Vec2;
}

export interface SessionConfig {
  trees: Vec2[];
  periods: TrialPeriod[];
  stableAnimalIds: string[];
  unstableAnimalIds: string[];
}

export interface RecallRecord {
  trialIdx: number;
  type: 'Allo' | 'Ego';
  animalId: string;
  responsePos: Vec2;
  correctPos: Vec2;
  dropError: number;
  rankedDropError: number;
  memoryAdjustment: number;
  points: number;
}

export type Rng = () => number;

export const ARENA_EDGE_LENGTH = 20;
export const ARENA_HALF_EDGE = ARENA_EDGE_LENGTH / 2;
export const REQ_DIST_TO_BOUNDARY = 0.2;
export const PLAYER_CLAMP_LIMIT = (ARENA_EDGE_LENGTH - REQ_DIST_TO_BOUNDARY) / 2;
export const PLAYER_EYE_HEIGHT = 1.7;
export const PLAYER_TRANSLATION_SPEED = 3;
export const PLAYER_RUN_FACTOR = 2;
export const PLAYER_ROTATION_SPEED_DEG = 70;
export const REQ_INITIAL_VIEW_DUR = 3;
export const REQ_DIST_CAM_TO_OBJ = 1;
export const REQ_OBJECT_DUR = 2;
export const EGO_MAX_DIST = 20;
export const CIRCLE_FAR_RADIUS = 10;
export const ALLO_MOVE_SPEED = 10;
export const EGO_MOVE_SPEED = 10;
export const FEEDBACK_WAIT_TIME = 2;
export const MAX_FADING_TIME = 1;
export const MAX_MEMORY_POINTS = 10;
export const MEM_ADJ_STEP = 1;
export const MEM_ADJ_MIN = -10;
export const MEM_ADJ_MAX = 10;
export const MEM_ADJ_LOWER_THRESH = 7;
export const MEM_ADJ_UPPER_THRESH = 8;
