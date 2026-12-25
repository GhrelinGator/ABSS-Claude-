// Public surface of the simulation.

import type { SimConfig } from './config.ts';
import { SIM_PIPELINE } from './pipeline.ts';
import { createSim, loadSim } from './sim.ts';
import type { Sim } from './sim.ts';

export { canonicalJson, defaultConfig, validateConfig, worldHeightM, worldWidthM } from './config.ts';
export type { SimConfig } from './config.ts';
export { auditConserved, freshSpawnProblems, learnedContentProblems, nonFiniteProblems } from './core/audit.ts';
export * as clock from './core/clock.ts';
export * as dmath from './core/dmath.ts';
export * as light from './world/light.ts';
export * as climate from './world/climate.ts';
export * as plants from './world/plants.ts';
export * as animals from './world/animals.ts';
export * as pathogens from './world/pathogens.ts';
export * as materials from './world/materials.ts';
export * as fire from './world/fire.ts';
export * as metabolism from './body/metabolism.ts';
export { formBody, ingest } from './body/metabolism.ts';
export type { BodySpec } from './body/metabolism.ts';
export { Soil, TERRAIN_LAYERS, Water } from './world/terrain.ts';
// Lookups and pure readers the viewer uses to describe each person (D-070); nothing here writes state.
export * as heat from './body/heat.ts';
export * as injury from './body/injury.ts';
export { GUT_COLUMNS } from './body/gut.ts';
export * as acts from './mind/acts.ts';
export * as cues from './mind/cues.ts';
export * as perception from './mind/perception.ts';
export * as interoception from './mind/interoception.ts';
export { MEMORY_COLUMNS } from './mind/memory.ts';
export { LEDGER, LEDGER_COLUMNS, bondAfter, netGivesNow } from './mind/ledger.ts';
export { COPYING, COPYING_COLUMNS } from './mind/copying.ts';
export { LEXICON_COLUMNS, SIGNALS, lexiconMeaning } from './mind/signals.ts';
export { defineDial, defineDrive, definePrimitive, defineSystem } from './core/registry.ts';
export type { DialDef, DriveDef, PrimitiveDef, SystemDef, SystemSpec } from './core/registry.ts';
export { RECORDED_MATH_DIGESTS, arithmeticProblems, portableMathDigests } from './core/selfcheck.ts';
export { SIM_PIPELINE } from './pipeline.ts';
export { viewOf } from './readonly.ts';
export type { RoArray, SimView, StoreView } from './readonly.ts';
export { createSim, hashSim, loadSim, saveSim, spawnAgent, stepSim, SNAPSHOT_FORMAT } from './sim.ts';
export type { Sim, SimState, StatePart, StepProbe } from './sim.ts';

/** A new simulation at tick 0 running the real pipeline. */
export function createStandardSim(config: SimConfig): Sim {
  return createSim(config, SIM_PIPELINE);
}

/** Restore a snapshot that was taken from a simulation running the real pipeline. */
export function loadStandardSim(bytes: Uint8Array): Sim {
  return loadSim(bytes, SIM_PIPELINE);
}
