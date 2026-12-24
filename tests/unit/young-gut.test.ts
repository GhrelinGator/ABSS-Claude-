// A young body's gut on its own scale (docs/DESIGN.md §3.13.2, T-034): under 18 the stomach holds 2 kg ×
// mass ÷ 50 kg (at most 2 kg), and a full gut is 1,080 kcal × that share raised to 0.75 (until 4.4j the
// stomach also passed 0.3 kg an hour × that rate share; since T-042 its bulk leaves with its energy); hunger reads its fill against these, suckling stops at them, and milk
// suckled is swallowed. Adults are exactly as they were (founders' runs are checked against `main` in the
// description, `experiments/P4-young-gut/`).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { GUT, GUT_COLUMNS, gutRateShare, gutVolumeShare, stomachMostKgOf, stomachRoomKg } from '../../src/sim/body/gut.ts';
import { BODY_COLUMNS, Sex, fatKgOf } from '../../src/sim/body/metabolism.ts';
import type { BodySpec } from '../../src/sim/body/metabolism.ts';
import { REPRODUCTION, REPRODUCTION_COLUMNS } from '../../src/sim/body/reproduction.ts';
import { ACTS, ACT_COLUMNS, Act, ActEnd, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import { CHANNELS, Channel, createInteroception } from '../../src/sim/mind/interoception.ts';
import { CueKind, SELF_CUE, cue } from '../../src/sim/mind/cues.ts';
import { declareLedger } from '../../src/sim/mind/ledger.ts';
import { PerceptSource, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { HADZA_WOMAN, spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const NEWBORN: BodySpec = { sex: Sex.MALE, ageYears: 0, leanKg: 2.85, fatKg: 0.45 };
const NO_DRIVES = new Float64Array(CHANNELS);
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;

/** Declares what minds keep, without any mind choosing: bodies stay where a test puts them. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.youngGutDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareLedger(state);
  },
  create: () => () => {},
});

/** A small world at noon on the first day without minds or animals, and a dry place in it. */
function patch(seed: number): { sim: Sim; x: number; y: number } {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  const pipeline = withoutMinds(SIM_PIPELINE);
  pipeline.splice(pipeline.findIndex((d) => d.name === 'body.exposure'), 0, fxDeclare);
  const sim = createSim(validateConfig(raw), pipeline);
  const W = sim.config.world.widthCells;
  const cs = sim.config.world.cellSizeM;
  const water = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  let k = -1;
  for (let ring = 0; ring < W / 2 - 2 && k < 0; ring++) {
    for (let j = W / 2 - ring; j <= W / 2 + ring && k < 0; j++) {
      for (let i = W / 2 - ring; i <= W / 2 + ring && k < 0; i++) {
        let dry = true;
        for (let dj = -2; dj <= 2 && dry; dj++) for (let di = -2; di <= 2 && dry; di++) dry = water[(j + dj) * W + i + di] === Water.DRY;
        if (dry) k = j * W + i;
      }
    }
  }
  assert.ok(k >= 0, 'a dry place');
  stepSim(sim, 72);
  const animals = sim.state.store(ANIMAL_STORE);
  for (let s = 0; s < animals.highWater; s++) if (animals.alive.data[s] === 1) animals.remove(s);
  return { sim, x: ((k % W) + 0.5) * cs, y: (Math.floor(k / W) + 0.5) * cs };
}

function massOf(sim: Sim, slot: number): number {
  const lean = f64(sim, BODY_COLUMNS.leanKg.name)[slot];
  const fat = fatKgOf(f64(sim, BODY_COLUMNS.energy.name)[slot], f64(sim, BODY_COLUMNS.gut.name)[slot], lean);
  return lean + fat;
}

/** Put kcal into a body's gut, counted as eaten so the audit balances. */
function feedGut(sim: Sim, slot: number, kcal: number): void {
  f64(sim, BODY_COLUMNS.gut.name)[slot] += kcal;
  f64(sim, BODY_COLUMNS.energy.name)[slot] += kcal;
  f64(sim, BODY_COLUMNS.energyIn.name)[slot] += kcal;
}

test('the shares: 1 from 18 whatever the mass; under 18, mass ÷ 50 kg (at most 1), and that raised to 0.75 for rates', () => {
  assert.equal(GUT.adultFromYears, 18);
  assert.equal(GUT.scaleAtKg, GUT.strengthAtKg, 'the same adult a poison is reckoned against');
  assert.equal(gutVolumeShare(18, 3), 1, 'an adult of any size');
  assert.equal(gutVolumeShare(40, 30), 1);
  assert.equal(gutVolumeShare(17.9, 60), 1, 'a young body past 50 kg');
  assert.ok(close(gutVolumeShare(0, 3.1), 0.062, 1e-15), 'a newborn of 3.1 kg');
  assert.ok(close(gutVolumeShare(10, 25), 0.5, 1e-15));
  assert.equal(gutVolumeShare(1, 0), 0);
  assert.equal(gutRateShare(1), 1);
  assert.equal(gutRateShare(0), 0);
  for (const v of [0.05, 0.062, 0.2, 0.5, 0.9]) assert.ok(close(gutRateShare(v), v ** 0.75, 1e-15), `rate at ${v}`);
});

test('hunger reads a young body\'s fill against its own stomach and full gut, an adult\'s as before', () => {
  const { sim, x, y } = patch(61);
  const baby = spawnWithBody(sim, x, y, NEWBORN);
  const woman = spawnWithBody(sim, x + 1, y, HADZA_WOMAN);
  stepSim(sim, 1);
  const intero = createInteroception(sim);
  const d = new Float64Array(CHANNELS);
  const hunger = (slot: number) => {
    intero.refresh();
    intero.read(slot, d, 0);
    return d[Channel.HUNGER];
  };
  const stomach = f64(sim, GUT_COLUMNS.stomachKg.name);
  const v = gutVolumeShare(0, massOf(sim, baby));
  assert.ok(v > 0.05 && v < 0.08, `a newborn's share ${v}`);
  assert.ok(close(stomachMostKgOf(sim, baby), GUT.stomachMostKg * v, 1e-12));
  assert.equal(stomachMostKgOf(sim, woman), GUT.stomachMostKg, 'an adult\'s is 2 kg');

  // Empty, then a stomach at the newborn's most: the gut's half of hunger goes from 0.5 to 0.
  f64(sim, BODY_COLUMNS.gut.name)[baby] = 0;
  stomach[baby] = 0;
  const empty = hunger(baby);
  stomach[baby] = GUT.stomachMostKg * v;
  assert.ok(close(empty - hunger(baby), 0.5, 1e-12), `a full newborn's stomach sates the short signal: ${empty} → ${d[Channel.HUNGER]}`);
  assert.equal(stomachRoomKg(sim, baby), 0, 'no room left');
  stomach[baby] = 0;
  // The same mass of milk in an adult is a sixteenth of its stomach.
  f64(sim, BODY_COLUMNS.gut.name)[woman] = 0;
  stomach[woman] = 0;
  const adultEmpty = hunger(woman);
  stomach[woman] = GUT.stomachMostKg * v;
  assert.ok(close(adultEmpty - hunger(woman), 0.5 * v, 1e-12), 'an adult reads it against 2 kg');
  stomach[woman] = 0;
  // A full gut by energy: 1,080 kcal × the rate share for the newborn.
  feedGut(sim, baby, 1080 * gutRateShare(v));
  assert.ok(empty - hunger(baby) > 0.5 - 1e-3, `a newborn's full gut by energy: ${d[Channel.HUNGER]}`);
});

test('suckling stops when the young stomach is full, and the milk fills it; an adult\'s stomach is not involved', () => {
  const { sim, x, y } = patch(62);
  const mother = spawnWithBody(sim, x, y, HADZA_WOMAN);
  const baby = spawnWithBody(sim, x + 0.2, y, NEWBORN);
  const milk = f64(sim, REPRODUCTION_COLUMNS.milkKg.name);
  milk[mother] += 0.3;
  f64(sim, REPRODUCTION_COLUMNS.milkMadeKg.name)[mother] += 0.3;
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  acts.refresh();
  const idOf = (slot: number) => sim.state.agents.id.data[slot];
  const most = stomachMostKgOf(sim, baby);
  assert.ok(most < 0.3, `the newborn holds ${most} kg, less than the breast`);
  acts.begin(baby, Act.CONSUME, cue(CueKind.INDIVIDUAL, idOf(mother)), PerceptSource.AGENT, idOf(mother), x, y, NO_DRIVES, 0);
  acts.begin(mother, Act.REST, SELF_CUE, 0, 0, 0, 0, NO_DRIVES, 0);
  const end = () => u8(sim, ACT_COLUMNS.actEnd.name)[baby];
  for (let t = 0; t < 12 && end() === ActEnd.GOING; t++) {
    acts.refresh();
    acts.run(baby);
    acts.run(mother);
    sim.state.tick += 1;
  }
  assert.equal(end(), ActEnd.DONE, 'done: full');
  assert.ok(close(tally[ActTally.MILK_KG], most, 1e-12), `took its stomach's most, ${tally[ActTally.MILK_KG]} kg`);
  assert.ok(close(f64(sim, GUT_COLUMNS.stomachKg.name)[baby], most, 1e-12), 'the milk is in its stomach');
  assert.ok(close(milk[mother], 0.3 - most, 1e-12), 'the rest stays in the breast');
  assert.ok(tally[ActTally.MILK_KG] / ACTS.suckleKgPerMinute < 60, 'well within the act\'s 2 hours');
  assert.equal(f64(sim, GUT_COLUMNS.stomachKg.name)[mother], 0);
  // Energy: what came in is the milk's.
  assert.ok(f64(sim, BODY_COLUMNS.gut.name)[baby] >= most * REPRODUCTION.milkKcalPerKg - 1e-9);
});

test('since 4.4j a stomach\'s bulk passes with its energy at an adult\'s times, young or not; bulk alone at the second stage\'s share', () => {
  const { sim, x, y } = patch(63);
  const baby = spawnWithBody(sim, x, y, NEWBORN);
  const woman = spawnWithBody(sim, x + 1, y, HADZA_WOMAN);
  const other = spawnWithBody(sim, x + 2, y, HADZA_WOMAN);
  const stomach = f64(sim, GUT_COLUMNS.stomachKg.name);
  const gutKcal = f64(sim, BODY_COLUMNS.gut.name);
  const most = stomachMostKgOf(sim, baby);
  // A feed of milk that fills the newborn's stomach, a kilogram of food in the woman's, bulk with no energy in the third's.
  stomach[baby] = most;
  feedGut(sim, baby, most * REPRODUCTION.milkKcalPerKg);
  stomach[woman] = 1;
  feedGut(sim, woman, 1000);
  stomach[other] = 1;
  const babyKcal = gutKcal[baby];
  stepSim(sim, sim.config.time.ticksPerDay / 24);
  // Two equal stages of 40 minutes: after an hour e^(−1.5) × 2.5 of an uncapped meal is left (§3.8, T-042).
  const left = Math.exp(-1.5) * 2.5;
  assert.ok(close(gutKcal[baby] / babyKcal, left, 1e-9), `a newborn's feed: ${gutKcal[baby] / babyKcal} of its energy left, against ${left}`);
  assert.ok(close(stomach[baby] / most, gutKcal[baby] / babyKcal, 1e-9), 'and its bulk in the same share');
  assert.ok(close(stomach[woman], gutKcal[woman] / 1000, 1e-9), `an adult's meal leaves as one (${stomach[woman]} kg, ${gutKcal[woman]} kcal)`);
  assert.ok(gutKcal[woman] / 1000 > left, 'a larger meal is held back by the most the gut passes');
  assert.ok(close(stomach[other], Math.exp(-1.5), 1e-9), `bulk alone: ${stomach[other]} kg left of 1`);
});
