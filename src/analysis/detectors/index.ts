// Phase 4's detectors (docs/DESIGN.md §8.4): a recorder that keeps what the state holds for a tick, and the
// detectors that read its records. Each has a positive-control fixture in tests/unit/detectors.test.ts.

export { aliveAt, createRecorder, injuryShows, PERSON_TARGET, techniqueAct, techniqueOf, techniqueTarget } from './records.ts';
export type { Candidate, First, Life, Newcomer, Positions, Recorder, RecorderOptions, Records, Transfer, Watch } from './records.ts';
export { choicePermutation, gini, mean, median, rankTest, seededUniform } from './permutation.ts';
export type { ChoiceEvent, ChoiceTest, RankTest } from './permutation.ts';
export { giveFlow, givesOf } from './gives.ts';
export type { GiveFlow, GiveFlowOptions } from './gives.ts';
export { sustainedDyads } from './dyads.ts';
export type { Dyad, DyadOptions, DyadResult } from './dyads.ts';
export { FORAGING_ACTS, techniqueDiffusion } from './diffusion.ts';
export type { Diffusion, DiffusionOptions } from './diffusion.ts';
export { compareSlopes, dialSeries, generations } from './dial-trend.ts';
export type { DialSeries, SlopeComparison } from './dial-trend.ts';
