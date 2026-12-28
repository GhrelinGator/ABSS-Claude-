// Phase 4's and Phase 5's detectors (docs/DESIGN.md §8.4, §8.5): a recorder that keeps what the state holds for a tick, and the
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
// Phase 5's checks (docs/DESIGN.md §6.8.13; 5.5, D-123), each with a positive control in tests/unit/signal-checks.test.ts.
export { lexiconConvergence, lexiconReadings } from './lexicon-convergence.ts';
export type { Convergence, Reading } from './lexicon-convergence.ts';
export { contentByLight, nightEffect } from './night-content.ts';
export type { ContentByLight, Count, Said } from './night-content.ts';
export { followedWithin, shareTest } from './recruiting.ts';
export type { Moment, ShareTest } from './recruiting.ts';
// E0's measures (docs/DESIGN.md §8.6), each with a positive control and a null in tests/unit/together.test.ts and pecking.test.ts.
export { PersonBit, arrivedTogether, companyBeyondChance } from './together.ts';
export type { Arrival, Company, CompanyOptions, PeopleSample, Together } from './together.ts';
export { peckingOrder } from './pecking.ts';
export type { Blow, Pecking, Sign } from './pecking.ts';
