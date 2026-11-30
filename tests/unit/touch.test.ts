// A mind feels what it holds (docs/DESIGN.md §4.16): touch reports the class sight gives a held thing; an
// act is learned with what was held as it began; the compound of what is in hand and the thing acted on
// learns what neither alone predicts, so the stick's extra is the root's and not every act's; with touch
// left out (the ablation) nothing of it is learned or valued; and a mind that has learned nothing values an
// act the same with anything in hand (nothing about what a held thing is for is given, T6).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { learnedContentProblems } from '../../src/sim/core/audit.ts';
import { ACT_COLUMNS, Act, ActEnd, ActTally, createActs } from '../../src/sim/mind/acts.ts';
import type { Acts } from '../../src/sim/mind/acts.ts';
import { PREDICTION_LENGTH } from '../../src/sim/mind/choice.ts';
import { CLASS, CueKind, SELF_CUE, cue, cueKind, materialClass, plantClass, PlantLook, touchCue, touchOnCue } from '../../src/sim/mind/cues.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ENTRY_LENGTH, MEMORY, MEMORY_COLUMNS, createMemory, cueOfKey, keyOf } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { MIND_DIAL_DEFAULTS } from '../../src/sim/mind/dials.ts';
import { Percepts, createPerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { Material, OBJECT_STORE, spawnObject } from '../../src/sim/world/materials.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';
import { spawnWithBody } from '../fixtures/bodies.ts';

const species = (name: string) => PLANT_SPECIES.findIndex((sp) => sp.name === name);
const TUBER = cue(CueKind.CLASS, plantClass(species('tuber'), PlantLook.LEAF));
const BERRY = cue(CueKind.CLASS, plantClass(species('berry'), PlantLook.BEARING));
const WATER = cue(CueKind.CLASS, CLASS.flowing);
const SMALL_WOOD = materialClass(Material.WOOD, false, false);
const LONG_WOOD = materialClass(Material.WOOD, false, true);
const STICK = touchCue(SMALL_WOOD);

function world(seed = 3, cells = 24, founders?: { count: number; radiusM: number }): Sim {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = cells;
  raw.world.heightCells = cells;
  raw.world.circumscription = 0.2;
  if (founders) raw.founders = founders;
  return createSim(validateConfig(raw), SIM_PIPELINE);
}

/** One agent with known dials (no hidden causes, a 2-hour trace), its acts and a memory (nothing is stepped). */
function one(touch = true): { sim: Sim; acts: Acts; mem: Memory; slot: number } {
  const sim = world();
  const slot = spawnWithBody(sim, 1000, 1000);
  const set = { ...MIND_DIAL_DEFAULTS, traceHalfLife: 2, hiddenCauseBias: 0 };
  for (const [name, v] of Object.entries(set)) sim.state.agents.column<Float64Array>(name).data[slot] = v;
  const acts = createActs(sim, createPerception(sim), new Float64Array(ActTally.LENGTH));
  const mem = createMemory(sim, { touch });
  mem.refresh();
  return { sim, acts, mem, slot };
}

/** Put a new object of `material` into a free hand of agent `slot`. */
function give(sim: Sim, slot: number, material: number, lengthM: number, edge = 0): number {
  const objects = sim.state.store(OBJECT_STORE);
  const o = spawnObject(sim, material, 1000, 1000, 1, lengthM, edge);
  const id = objects.id.data[o];
  objects.column<Uint32Array>('holder').data[o] = sim.state.agents.id.data[slot];
  const held = sim.state.agents.column<Uint32Array>(ACT_COLUMNS.held.name).data;
  const h = held[slot * 2] === 0 ? 0 : 1;
  held[slot * 2 + h] = id;
  return id;
}

function emptyHands(sim: Sim, slot: number): void {
  const objects = sim.state.store(OBJECT_STORE);
  const held = sim.state.agents.column<Uint32Array>(ACT_COLUMNS.held.name).data;
  for (let h = 0; h < 2; h++) {
    const o = objects.slotOf(held[slot * 2 + h]);
    if (o >= 0) objects.column<Uint32Array>('holder').data[o] = 0;
    held[slot * 2 + h] = 0;
  }
}

function lookWith(touch: number[] = []): Percepts {
  const look = new Percepts();
  look.place = cue(CueKind.PLACE, 7);
  look.light = cue(CueKind.LIGHT, 2);
  look.dayLength = cue(CueKind.DAY_LENGTH, 1);
  look.warmth = cue(CueKind.WARMTH, 1);
  look.touchN = touch.length;
  for (let h = 0; h < touch.length; h++) look.touch[h] = touch[h];
  return look;
}

const NO_DRIVES = new Float64Array(CHANNELS);

/**
 * One act on `target` ends: begun by acts with whatever the hands hold, done, with hunger and thirst at the
 * start as given and the change `dHunger`, `dThirst`; learned through learn().
 */
function trial(sim: Sim, acts: Acts, mem: Memory, slot: number, target: number, dHunger: number, dThirst = 0): void {
  const agents = sim.state.agents;
  const start = new Float64Array(CHANNELS);
  start[Channel.HUNGER] = 0.6;
  start[Channel.THIRST] = 0.6;
  acts.begin(slot, Act.CONSUME, target, 0, 0, 1000, 1000, start, 0);
  agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data[slot] = ActEnd.DONE;
  const now = new Float64Array(CHANNELS);
  now[Channel.HUNGER] = 0.6 + dHunger;
  now[Channel.THIRST] = 0.6 + dThirst;
  mem.learn(slot, lookWith(), now, 0);
  sim.state.tick += 6;
}

/** Predicted change in `channel` for consuming `target`, with `touch` in hand. */
function predicted(mem: Memory, slot: number, target: number, touch: number[], channel: number): number {
  const p = new Float64Array(PREDICTION_LENGTH);
  mem.begin(slot, lookWith(touch));
  mem.predict(target, Act.CONSUME, 0, p);
  return p[channel];
}

const e = new Float64Array(ENTRY_LENGTH);
function hungerOf(mem: Memory, slot: number, k: number): number {
  return mem.entry(slot, k, e) ? e[Channel.HUNGER] : 0;
}

/** Keys of agent `slot` whose cue is of kind `kind`. */
function keysOfKind(sim: Sim, slot: number, kind: number): number {
  const key = sim.state.agents.column<Uint32Array>(MEMORY_COLUMNS.memKey.name).data;
  let n = 0;
  for (let i = 0; i < MEMORY.slots; i++) {
    const k = key[slot * MEMORY.slots + i];
    if (k !== 0 && cueKind(cueOfKey(k)) === kind) n++;
  }
  return n;
}

test('touch reports the class sight gives a held thing, one cue a class, and nothing for an empty hand', () => {
  const { sim, acts, slot } = one();
  const out = new Uint32Array(2);
  assert.equal(acts.touchOf(slot, out), 0, 'empty hands feel nothing');
  give(sim, slot, Material.WOOD, 1.0);
  assert.equal(acts.touchOf(slot, out), 1);
  assert.equal(out[0], touchCue(SMALL_WOOD), 'a metre of wood feels as small wood looks');
  give(sim, slot, Material.WOOD, 2.5);
  assert.equal(acts.touchOf(slot, out), 2);
  assert.equal(out[1], touchCue(LONG_WOOD), 'from 1.5 m it feels long, as it looks');
  emptyHands(sim, slot);
  give(sim, slot, Material.FLINT, 0.1, 0.8);
  give(sim, slot, Material.FLINT, 0.1, 0.2);
  assert.equal(acts.touchOf(slot, out), 2);
  assert.equal(out[0], touchCue(materialClass(Material.FLINT, true, false)), 'a keen edge is felt');
  assert.equal(out[1], touchCue(materialClass(Material.FLINT, false, false)));
  emptyHands(sim, slot);
  give(sim, slot, Material.WOOD, 0.6);
  give(sim, slot, Material.WOOD, 0.9);
  assert.equal(acts.touchOf(slot, out), 1, 'two of one class are one cue');
  // A touch-on cue is made only for an act on a class of thing.
  assert.notEqual(touchOnCue(STICK, TUBER), 0);
  assert.equal(touchOnCue(STICK, SELF_CUE), 0);
  assert.equal(touchOnCue(STICK, cue(CueKind.INDIVIDUAL, 12)), 0);
  assert.notEqual(touchOnCue(STICK, TUBER), touchOnCue(STICK, BERRY));
});

test('an act is learned with what was held as it began', () => {
  const { sim, acts, slot } = one();
  const touchAt = sim.state.agents.column<Uint32Array>(ACT_COLUMNS.actTouch.name).data;
  give(sim, slot, Material.WOOD, 1.0);
  acts.begin(slot, Act.REST, SELF_CUE, 0, 0, 1000, 1000, NO_DRIVES, 0);
  assert.equal(touchAt[slot * 2], STICK);
  assert.equal(touchAt[slot * 2 + 1], 0);
  emptyHands(sim, slot);
  assert.equal(touchAt[slot * 2], STICK, 'what was held as it began, not what is held now');
  acts.begin(slot, Act.REST, SELF_CUE, 0, 0, 1000, 1000, NO_DRIVES, 0);
  assert.equal(touchAt[slot * 2], 0);
});

test('digging with a stick and by hand: the compound learns the stick\'s extra, the root keeps the rate by hand, and it is the root\'s, not every act\'s', () => {
  const { sim, acts, mem, slot } = one();
  for (let n = 0; n < 40; n++) {
    emptyHands(sim, slot);
    if (n % 2 === 0) give(sim, slot, Material.WOOD, 1.0);
    // A stick digs 3.6 times as fast as hands (§4.15.5).
    trial(sim, acts, mem, slot, TUBER, n % 2 === 0 ? -0.36 : -0.1);
    // Drinking relieves thirst alike with a stick in hand or without.
    trial(sim, acts, mem, slot, WATER, 0, -0.3);
  }
  const withStick = predicted(mem, slot, TUBER, [STICK], Channel.HUNGER);
  const byHand = predicted(mem, slot, TUBER, [], Channel.HUNGER);
  assert.ok(withStick < -0.3, `digging with a stick in hand predicts ${withStick.toFixed(3)} of -0.36`);
  assert.ok(byHand > -0.16 && byHand < -0.05, `digging by hand predicts ${byHand.toFixed(3)} of -0.10`);
  const compound = hungerOf(mem, slot, keyOf(touchOnCue(STICK, TUBER), Act.CONSUME));
  assert.ok(compound < -0.5 * 0.26, `the compound holds ${compound.toFixed(3)} of the stick's -0.26`);
  // Drinking: the same with a stick in hand as without.
  const drinkWith = predicted(mem, slot, WATER, [STICK], Channel.THIRST);
  const drinkWithout = predicted(mem, slot, WATER, [], Channel.THIRST);
  assert.ok(Math.abs(drinkWith - drinkWithout) < 0.03, `drinking: ${drinkWith.toFixed(3)} with a stick, ${drinkWithout.toFixed(3)} without`);
  // A food never eaten with a stick in hand: the hand's own keys add little of the root's difference.
  const berryDiff = predicted(mem, slot, BERRY, [STICK], Channel.HUNGER) - predicted(mem, slot, BERRY, [], Channel.HUNGER);
  assert.ok(Math.abs(berryDiff) < Math.abs(withStick - byHand) / 4, `berries: ${berryDiff.toFixed(3)} against the root's ${(withStick - byHand).toFixed(3)}`);
  // An untargeted act with a stick in hand learns the hand as context, and no compound.
  const before = keysOfKind(sim, slot, CueKind.TOUCH_ON);
  give(sim, slot, Material.WOOD, 1.0);
  acts.begin(slot, Act.REST, SELF_CUE, 0, 0, 1000, 1000, NO_DRIVES, 0);
  sim.state.agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data[slot] = ActEnd.DONE;
  const tired = new Float64Array(CHANNELS);
  tired[Channel.FATIGUE] = -0.2;
  mem.learn(slot, lookWith(), tired, 0);
  assert.equal(keysOfKind(sim, slot, CueKind.TOUCH_ON), before);
  assert.ok(mem.entry(slot, keyOf(STICK, Act.REST), e), 'resting with a stick in hand is learned with the stick as context');
});

test('with touch left out (the ablation), nothing of what is held is learned or valued', () => {
  const { sim, acts, mem, slot } = one(false);
  for (let n = 0; n < 20; n++) {
    emptyHands(sim, slot);
    if (n % 2 === 0) give(sim, slot, Material.WOOD, 1.0);
    trial(sim, acts, mem, slot, TUBER, n % 2 === 0 ? -0.36 : -0.1);
  }
  assert.equal(keysOfKind(sim, slot, CueKind.TOUCH), 0);
  assert.equal(keysOfKind(sim, slot, CueKind.TOUCH_ON), 0);
  assert.equal(predicted(mem, slot, TUBER, [STICK], Channel.HUNGER), predicted(mem, slot, TUBER, [], Channel.HUNGER));
  // What acts record is unchanged: the ablation is in the mind alone.
  assert.equal(sim.state.agents.column<Uint32Array>(ACT_COLUMNS.actTouch.name).data[slot * 2], 0);
});

test('a mind that has learned nothing values an act the same with a stick in hand as without (nothing given, T6)', () => {
  const { mem, slot } = one();
  const a = new Float64Array(PREDICTION_LENGTH);
  const b = new Float64Array(PREDICTION_LENGTH);
  mem.begin(slot, lookWith([STICK, touchCue(materialClass(Material.FLINT, true, false))]));
  mem.predict(TUBER, Act.CONSUME, 10, a);
  mem.begin(slot, lookWith());
  mem.predict(TUBER, Act.CONSUME, 10, b);
  assert.deepEqual(Array.from(a), Array.from(b));
});

test('founders in the real pipeline learn with what they hold, and a newborn mind holds none of it', () => {
  const sim = world(13, 64, { count: 20, radiusM: 2000 });
  stepSim(sim, 3 * sim.config.time.ticksPerDay);
  const agents = sim.state.agents;
  let touchKeys = 0;
  let compounds = 0;
  for (let s = 0; s < agents.highWater; s++) {
    if (!agents.isAlive(s)) continue;
    touchKeys += keysOfKind(sim, s, CueKind.TOUCH);
    compounds += keysOfKind(sim, s, CueKind.TOUCH_ON);
  }
  assert.ok(touchKeys > 0 && compounds > 0, `founders hold ${touchKeys} touch keys and ${compounds} compounds after 3 days`);
  const born = spawnWithBody(sim, 2000, 2000);
  assert.deepEqual(learnedContentProblems(sim.state, born), []);
  assert.equal(keysOfKind(sim, born, CueKind.TOUCH) + keysOfKind(sim, born, CueKind.TOUCH_ON), 0);
});
