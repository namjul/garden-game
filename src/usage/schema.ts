import {
  Boolean as EvoluBoolean,
  DateIso,
  type InferType,
  NonEmptyString,
  NonNegativeInt,
  literal,
  object,
  union,
} from '@evolu/common';

export const UsageLanguage = union(literal('ENG'), literal('GER'));
export type UsageLanguage = InferType<typeof UsageLanguage>;

export const UsageRetrievalMode = union(
  literal('both'),
  literal('allocentric'),
  literal('egocentric'),
);
export type UsageRetrievalMode = InferType<typeof UsageRetrievalMode>;

export const UsageCountsV1 = object({
  trialsCompleted: NonNegativeInt,
  alloRecalls: NonNegativeInt,
  egoRecalls: NonNegativeInt,
  alloPointsSum: NonNegativeInt,
  egoPointsSum: NonNegativeInt,
  guideOpens: NonNegativeInt,
  shareCopies: NonNegativeInt,
});
export type UsageCountsV1 = InferType<typeof UsageCountsV1>;

export const UsageStatsV1 = object({
  v: literal(1),
  language: UsageLanguage,
  retrievalMode: UsageRetrievalMode,
  configuredTrials: NonNegativeInt,
  skippedTraining: EvoluBoolean,
  adaptiveScoring: EvoluBoolean,
  enforceStartLock: EvoluBoolean,
  fromSharedSeed: EvoluBoolean,
  completed: EvoluBoolean,
  seed: NonEmptyString,
  counts: UsageCountsV1,
});
export type UsageStatsV1 = InferType<typeof UsageStatsV1>;

export type UsageStats = UsageStatsV1;

export interface UsageCountsInput {
  readonly trialsCompleted: number;
  readonly alloRecalls: number;
  readonly egoRecalls: number;
  readonly alloPointsSum: number;
  readonly egoPointsSum: number;
  readonly guideOpens: number;
  readonly shareCopies: number;
}

export interface UsageStatsInput {
  readonly v: 1;
  readonly language: UsageLanguage;
  readonly retrievalMode: UsageRetrievalMode;
  readonly configuredTrials: number;
  readonly skippedTraining: boolean;
  readonly adaptiveScoring: boolean;
  readonly enforceStartLock: boolean;
  readonly fromSharedSeed: boolean;
  readonly completed: boolean;
  readonly seed: string;
  readonly counts: UsageCountsInput;
}

export const UsageSignal = object({
  visitorId: NonEmptyString,
  runId: NonEmptyString,
  stats: UsageStatsV1,
  appVersion: NonEmptyString,
  timestamp: DateIso,
});
export type UsageSignal = InferType<typeof UsageSignal>;
