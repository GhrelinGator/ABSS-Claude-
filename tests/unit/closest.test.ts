// Whom one misses (docs/DESIGN.md §5.19, the owner's answer to Q30, D-143): the separation drive counts the absence of
// the three persons with the strongest bonds as they stand now, and of no one else; distress seen counts for everyone
// bonded, as before. With three bonds or fewer, and with `closest: false`, it is §5.12.4 to the bit.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { INJURY_COLUMNS } from '../../src/sim/body/injury.ts';
import { ACT_COLUMNS, declareActs } from '../../src/sim/mind/acts.ts';
import { SEPARATION_COLUMN } from '../../src/sim/mind/interoception.ts';
import { LEDGER, LEDGER_COLUMNS, bondAfter, createLedger, declareLedger } from '../../src/sim/mind/ledger.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import type { MindOptions } from '../../src/sim/mind/mind.ts';
import { Percepts, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const L = LEDGER.entries;
const u32 = (sim: Sim, name: string) => sim.state.agents.column<Uint32Array>(name).data;
const f32 = (sim: Sim, name: string) => sim.state.agents.column<Float32Array>(name).data;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const close = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;

/** Declares what minds keep, the ledger with it, without any mind choosing. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.closestDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareLedger(state);
  },
  create: () => () => {},
});

/** Noon on the first day in a small world without animals: someone who feels (sensitivity 1) at the centre of a dry square, another 20 m off, a third 900 m off. */
function scene() {
  const raw = JSON.parse(JSON.stringify(defaultConfig(46)));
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
  for (let j = 10; j < W - 10 && k < 0; j++) {
    for (let i = 10; i < W - 10 && k < 0; i++) {
      let dry = true;
      for (let dj = -8; dj <= 8 && dry; dj++) for (let di = -8; di <= 8 && dry; di++) dry = water[(j + dj) * W + i + di] === Water.DRY;
      if (dry) k = j * W + i;
    }
  }
  assert.ok(k >= 0, 'a dry square');
  stepSim(sim, 72);
  const animals = sim.state.store(ANIMAL_STORE);
  for (let s = 0; s < animals.highWater; s++) if (animals.alive.data[s] === 1) animals.remove(s);
  const x = ((k % W) + 0.5) * cs;
  const y = (Math.floor(k / W) + 0.5) * cs;
  const me = spawnWithBody(sim, x, y);
  const near = spawnWithBody(sim, x + 20, y);
  stepSim(sim, 1);
  f64(sim, GENETICS_COLUMNS.attachmentStrength.name)[me] = 0;
  f64(sim, GENETICS_COLUMNS.separationSensitivity.name)[me] = 1;
  const perDay = sim.config.time.ticksPerDay;
  // Forty days on, at the same hour, with nothing else moved, so that someone can have been gone a month.
  (sim.state as { tick: number }).tick += 40 * perDay;
  const tick = sim.state.tick;
  const perception = createPerception(sim);
  const look = new Percepts();
  /** Entry `e`: person `id`, last perceived `hours` ago, with bond `b` as it stood then. */
  const put = (e: number, id: number, hours: number, b: number) => {
    u32(sim, LEDGER_COLUMNS.ledId.name)[me * L + e] = id;
    u32(sim, LEDGER_COLUMNS.ledSeenAt.name)[me * L + e] = tick - Math.round((hours * perDay) / 24);
    f32(sim, LEDGER_COLUMNS.ledBond.name)[me * L + e] = b;
  };
  /** What a ledger built with `closest` feels at a look now. */
  const felt = (closest: boolean) => {
    const ledger = createLedger(sim, { closest });
    ledger.refresh();
    f64(sim, ACT_COLUMNS.actStart.name)[me] = tick - 1;
    perception.perceive(me, look);
    ledger.look(me, look);
    const v = ledger.felt(me, look);
    assert.equal(f32(sim, SEPARATION_COLUMN.name)[me], Math.fround(v), 'written as the channel');
    return v;
  };
  const faded = (b: number, hours: number) => bondAfter(Math.fround(b), Math.round((hours * perDay) / 24), perDay);
  return { sim, me, near, nearId: sim.state.agents.id.data[near], put, felt, faded, tick };
}
/** 1 − Π(1 − x) over `xs`. */
const all = (...xs: number[]) => 1 - xs.reduce((f, x) => f * (1 - x), 1);

test('absence counts for the three strongest bonds as they stand now, and for everyone with `closest: false`', () => {
  const { put, felt, faded } = scene();
  assert.equal(LEDGER.closest, 3);
  put(0, 901, 5, 0.3);
  put(1, 902, 5, 0.6);
  put(2, 903, 5, 0.5);
  assert.ok(close(felt(true), all(faded(0.3, 5), faded(0.6, 5), faded(0.5, 5))));
  assert.equal(felt(true), felt(false), 'three bonds: the same to the bit');
  put(3, 904, 5, 0.4);
  assert.ok(close(felt(true), all(faded(0.4, 5), faded(0.6, 5), faded(0.5, 5))), 'the weakest of four is not missed');
  assert.ok(close(felt(false), all(faded(0.3, 5), faded(0.4, 5), faded(0.6, 5), faded(0.5, 5))), 'the ablation misses all four');
  // Bonds are compared as they stand now: 0.6 left 30 days ago has faded below the others.
  put(1, 902, 24 * 30, 0.6);
  assert.ok(faded(0.6, 24 * 30) < 0.2);
  assert.ok(close(felt(true), all(faded(0.4, 5), faded(0.3, 5), faded(0.5, 5))), 'whoever is long gone gives up their place');
});

test('someone near takes a place and is not missed; with the closest near, no one is', () => {
  const { nearId, put, felt, faded } = scene();
  put(0, nearId, 0, 0.9);
  put(1, 902, 5, 0.6);
  put(2, 903, 5, 0.5);
  put(3, 904, 5, 0.4);
  assert.ok(close(felt(true), all(faded(0.6, 5), faded(0.5, 5))), 'the one 20 m off is the closest: two others are missed, the fourth is not');
  // Forty slight acquaintances away change nothing.
  for (let e = 4; e < 44; e++) put(e, 1000 + e, 5, 0.35);
  assert.ok(close(felt(true), all(faded(0.6, 5), faded(0.5, 5))));
  assert.ok(felt(false) > 0.999, 'the ablation: an ache at its most, whoever is near');
});

test('distress is felt for anyone bonded in sight, among the three closest or not', () => {
  const { sim, near, nearId, put, felt, faded } = scene();
  put(0, nearId, 0, 0.2);
  put(1, 902, 5, 0.6);
  put(2, 903, 5, 0.5);
  put(3, 904, 5, 0.4);
  const missed = [faded(0.6, 5), faded(0.5, 5), faded(0.4, 5)];
  assert.ok(close(felt(true), all(...missed)), 'the one in sight is the least close: the three away are missed');
  f64(sim, INJURY_COLUMNS.woundCm2.name)[near] = 10;
  assert.ok(close(felt(true), all(...missed, Math.fround(0.2))), 'and its wound is felt all the same');
});

test('ties go to the earlier entry; no bond, nothing missed', () => {
  const { put, felt, faded } = scene();
  for (let e = 0; e < 5; e++) put(e, 900 + e, 5 + e, 0.5);
  assert.ok(close(felt(true), all(faded(0.5, 5), faded(0.5, 6), faded(0.5, 7))), 'the least faded');
  for (let e = 0; e < 5; e++) put(e, 900 + e, 5, 0.5);
  const v = felt(true);
  assert.ok(close(v, all(faded(0.5, 5), faded(0.5, 5), faded(0.5, 5))));
  for (let e = 0; e < 5; e++) put(e, 900 + e, 5, 0);
  assert.equal(felt(true), 0);
});

test('founders in the real pipeline: deterministic, and different from the ablation once someone feels more than three bonds', () => {
  const run = (options: MindOptions) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(11)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    raw.founders = { count: 40, radiusM: 100 };
    const sim = createSim(validateConfig(raw), SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, options) : s)));
    stepSim(sim, 2 * sim.config.time.ticksPerDay);
    return sim;
  };
  const on = run({});
  const { agents } = on.state;
  let most = 0;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1 || !(f64(on, GENETICS_COLUMNS.separationSensitivity.name)[s] > 0)) continue;
    let n = 0;
    for (let e = s * L; e < (s + 1) * L; e++) if (f32(on, LEDGER_COLUMNS.ledBond.name)[e] > 0) n++;
    if (n > most) most = n;
  }
  assert.ok(most > 3, `someone who can feel it holds ${most} bonds`);
  assert.equal(hashSim(run({})), hashSim(on), 'deterministic');
  assert.notEqual(hashSim(run({ closest: false })), hashSim(on), 'it changed the run');
});
