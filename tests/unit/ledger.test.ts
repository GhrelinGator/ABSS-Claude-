// The per-individual ledger (docs/DESIGN.md §5.10): a look credits each person it names with the time since
// the last look (at least a tick, at most an hour), and with the same time as seen eating when its hands
// were at consume on anything but water; a shape too far to tell who, and the looker itself, get nothing;
// a give counts −1 for the giver and +1 for the receiver, halving over 7 days; a blow adds its bruise pain
// (at most 1) as harm received, on a sleeper only once the bruise would wake it; a new person replaces the
// one perceived least recently when all 64 places hold someone; nothing is written for a body spawned this
// tick; and in a running world every entry is someone else, seen eating no longer than seen.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { INJURY_COLUMNS, strikeBody } from '../../src/sim/body/injury.ts';
import { ACT_COLUMNS, Act, ActEnd, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CLASS, CueKind, PlantLook, cue, plantClass } from '../../src/sim/mind/cues.ts';
import { LEDGER, LEDGER_COLUMNS, createLedger, declareLedger, netGivesNow } from '../../src/sim/mind/ledger.ts';
import { MIND_PARTS } from '../../src/sim/mind/mind.ts';
import { PerceptSource, Percepts, SEEN_COLUMNS, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { Material, OBJECT_STORE, spawnObject } from '../../src/sim/world/materials.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { getObserver } from '../../src/analysis/index.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const NO_DRIVES = new Float64Array(CHANNELS);
const L = LEDGER.entries;

/** Declares what minds keep, the ledger with it, without any mind choosing. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.ledgerDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareLedger(state);
  },
  create: () => () => {},
});

/** A small world at noon on the first day, the animals gone, and the centre of a dry square of radius 8 cells. */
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
  const r = 8;
  let k = -1;
  for (let ring = 0; ring < W / 2 - r && k < 0; ring++) {
    for (let j = W / 2 - ring; j <= W / 2 + ring && k < 0; j++) {
      for (let i = W / 2 - ring; i <= W / 2 + ring && k < 0; i++) {
        let dry = true;
        for (let dj = -r; dj <= r && dry; dj++) for (let di = -r; di <= r && dry; di++) dry = water[(j + dj) * W + i + di] === Water.DRY;
        if (dry) k = j * W + i;
      }
    }
  }
  assert.ok(k >= 0, 'a dry square');
  stepSim(sim, 72);
  const animals = sim.state.store(ANIMAL_STORE);
  for (let s = 0; s < animals.highWater; s++) if (animals.alive.data[s] === 1) animals.remove(s);
  return { sim, x: ((k % W) + 0.5) * cs, y: (Math.floor(k / W) + 0.5) * cs };
}

const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const u32 = (sim: Sim, name: string) => sim.state.agents.column<Uint32Array>(name).data;
const f32 = (sim: Sim, name: string) => sim.state.agents.column<Float32Array>(name).data;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];

/** Entry `e` of agent `slot` as plain numbers. */
function entry(sim: Sim, slot: number, e: number) {
  const i = slot * L + e;
  return {
    id: u32(sim, LEDGER_COLUMNS.ledId.name)[i],
    seenAt: u32(sim, LEDGER_COLUMNS.ledSeenAt.name)[i],
    seenH: f32(sim, LEDGER_COLUMNS.ledSeenH.name)[i],
    eatH: f32(sim, LEDGER_COLUMNS.ledEatH.name)[i],
    net: f32(sim, LEDGER_COLUMNS.ledNet.name)[i],
    netAt: u32(sim, LEDGER_COLUMNS.ledNetAt.name)[i],
    harm: f32(sim, LEDGER_COLUMNS.ledHarm.name)[i],
  };
}
const held = (sim: Sim, slot: number) => {
  let n = 0;
  for (let e = 0; e < L; e++) if (u32(sim, LEDGER_COLUMNS.ledId.name)[slot * L + e] !== 0) n++;
  return n;
};

/** Put a new piece of wood of `kg` into agent `slot`'s hand `hand`; returns its id. */
function holdIn(sim: Sim, slot: number, hand: number, kg: number): number {
  const objects = sim.state.store(OBJECT_STORE);
  const o = spawnObject(sim, Material.WOOD, f64(sim, 'x')[slot], f64(sim, 'y')[slot], kg, 0.5, 0);
  objects.column<Uint32Array>('holder').data[o] = idOf(sim, slot);
  u32(sim, ACT_COLUMNS.held.name)[slot * 2 + hand] = objects.id.data[o];
  return objects.id.data[o];
}

test('a look credits each person it names with the time since the last look, an hour at most, and nothing to a shape or to itself', () => {
  const { sim, x, y } = patch(41);
  const a = spawnWithBody(sim, x, y);
  const b = spawnWithBody(sim, x + 20, y);
  const c = spawnWithBody(sim, x - 300, y);
  stepSim(sim, 1);
  const ledger = createLedger(sim);
  const perception = createPerception(sim);
  const look = new Percepts();
  ledger.refresh();
  const tick = sim.state.tick;
  const perHour = sim.config.time.ticksPerDay / 24;
  const started = f64(sim, ACT_COLUMNS.actStart.name);

  started[a] = tick - 2;
  perception.perceive(a, look);
  ledger.look(a, look);
  const eb = ledger.find(a, idOf(sim, b));
  assert.ok(eb >= 0, 'the person 20 m off is named and known');
  assert.equal(ledger.find(a, idOf(sim, c)), -1, 'a shape 300 m off is not anyone');
  assert.equal(ledger.find(a, idOf(sim, a)), -1, 'no entry for itself');
  assert.equal(held(sim, a), 1);
  assert.ok(Math.abs(entry(sim, a, eb).seenH - 2 / perHour) < 1e-6, 'two ticks since the last look');
  assert.equal(entry(sim, a, eb).seenAt, tick);
  assert.equal(entry(sim, a, eb).eatH, 0);

  started[a] = tick - 30;
  perception.perceive(a, look);
  ledger.look(a, look);
  assert.ok(Math.abs(entry(sim, a, eb).seenH - (2 / perHour + 1)) < 1e-5, 'a long act credits an hour at most');

  started[a] = tick;
  perception.perceive(a, look);
  ledger.look(a, look);
  assert.ok(Math.abs(entry(sim, a, eb).seenH - (3 / perHour + 1)) < 1e-5, 'a look in the same tick credits one tick');
  assert.equal(held(sim, b), 0, 'a look writes only the looker');
});

test('seen eating counts the same time when its hands were at consume on anything but water', () => {
  const { sim, x, y } = patch(42);
  const a = spawnWithBody(sim, x, y);
  const b = spawnWithBody(sim, x + 20, y);
  stepSim(sim, 1);
  const ledger = createLedger(sim);
  const perception = createPerception(sim);
  const look = new Percepts();
  ledger.refresh();
  const perHour = sim.config.time.ticksPerDay / 24;
  f64(sim, ACT_COLUMNS.actStart.name)[a] = sim.state.tick - 3;
  const berry = PLANT_SPECIES.findIndex((sp) => sp.name === 'berry');
  const lookAt = (act: number, on: number) => {
    u8(sim, SEEN_COLUMNS.seenAct.name)[b] = act;
    u32(sim, SEEN_COLUMNS.seenCue.name)[b] = on;
    perception.perceive(a, look);
    ledger.look(a, look);
    return entry(sim, a, ledger.find(a, idOf(sim, b)));
  };
  let e = lookAt(Act.CONSUME, cue(CueKind.CLASS, plantClass(berry, PlantLook.BEARING)));
  assert.ok(Math.abs(e.eatH - 3 / perHour) < 1e-6, 'eating at a bush');
  e = lookAt(Act.CONSUME, cue(CueKind.CLASS, CLASS.flowing));
  assert.ok(Math.abs(e.eatH - 3 / perHour) < 1e-6, 'drinking is not eating');
  assert.ok(Math.abs(e.seenH - 6 / perHour) < 1e-6);
  e = lookAt(Act.CONSUME, 0);
  assert.ok(Math.abs(e.eatH - 6 / perHour) < 1e-6, 'eating something too far to make out');
  e = lookAt(Act.PICK_UP, cue(CueKind.CLASS, plantClass(berry, PlantLook.BEARING)));
  assert.ok(Math.abs(e.eatH - 6 / perHour) < 1e-6, 'gathering is not eating');
  assert.ok(Math.abs(e.seenH - 12 / perHour) < 1e-6);
});

test('a give counts −1 for the giver and +1 for the receiver, halving over 7 days', () => {
  const { sim, x, y } = patch(43);
  const a = spawnWithBody(sim, x, y);
  const b = spawnWithBody(sim, x + 1, y);
  stepSim(sim, 1);
  const ledger = createLedger(sim);
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally, ledger);
  acts.refresh();
  ledger.refresh();
  holdIn(sim, a, 0, 0.5);
  holdIn(sim, a, 1, 0.5);
  for (let i = 0; i < 2; i++) {
    acts.begin(a, Act.GIVE, cue(CueKind.INDIVIDUAL, idOf(sim, b)), PerceptSource.AGENT, idOf(sim, b), f64(sim, 'x')[b], f64(sim, 'y')[b], NO_DRIVES, 0, 0);
    acts.run(a);
    assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[a], ActEnd.DONE);
  }
  assert.equal(tally[ActTally.GIVEN], 2);
  const ga = entry(sim, a, ledger.find(a, idOf(sim, b)));
  const gb = entry(sim, b, ledger.find(b, idOf(sim, a)));
  assert.deepEqual([ga.net, gb.net], [-2, 2]);
  assert.deepEqual([ga.netAt, gb.netAt, gb.seenAt], [sim.state.tick, sim.state.tick, sim.state.tick]);
  assert.equal(gb.seenH, 0, 'a give is not a look');
  const day = sim.config.time.ticksPerDay;
  assert.ok(Math.abs(netGivesNow(gb.net, gb.netAt, gb.netAt + 7 * day, day) - 1) < 1e-9, 'half after 7 days');
  assert.ok(Math.abs(netGivesNow(ga.net, ga.netAt, ga.netAt + 14 * day, day) + 0.5) < 1e-9, 'a quarter after 14');
  assert.equal(netGivesNow(gb.net, gb.netAt, gb.netAt - 5, day), 2, 'never grown by a reader asking early');
});

test('a blow adds its bruise pain to harm received, at most 1 a blow; on a sleeper only once the bruise would wake it', () => {
  const { sim, x, y } = patch(44);
  const a = spawnWithBody(sim, x, y);
  const b = spawnWithBody(sim, x + 1, y);
  const c = spawnWithBody(sim, x + 2, y);
  stepSim(sim, 1);
  const ledger = createLedger(sim);
  ledger.refresh();
  ledger.struck(a, b, 30, false);
  ledger.struck(a, b, 500, false);
  let e = entry(sim, b, ledger.find(b, idOf(sim, a)));
  assert.ok(Math.abs(e.harm - (30 / 200 + 1)) < 1e-6);
  assert.equal(ledger.find(a, idOf(sim, b)), -1, 'harm is written for the struck only');

  // A sleeper with no bruise: a blow it does not wake from is no one's.
  const bruise = f64(sim, INJURY_COLUMNS.bruiseJ.name);
  bruise[c] = 0;
  ledger.struck(a, c, 10, true);
  assert.equal(ledger.find(c, idOf(sim, a)), -1);
  strikeBody(sim, c, 25, 0);
  ledger.struck(a, c, 25, true);
  e = entry(sim, c, ledger.find(c, idOf(sim, a)));
  assert.ok(Math.abs(e.harm - 25 / 200) < 1e-6, 'a bruise that wakes it');

  // Through the act: harm is the bruise the blows left, ÷ 200 J.
  const d = spawnWithBody(sim, x + 3, y);
  const s = spawnWithBody(sim, x + 3.5, y);
  stepSim(sim, 1);
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally, ledger);
  acts.refresh();
  ledger.refresh();
  u8(sim, ACT_COLUMNS.actKind.name)[d] = Act.SLEEP;
  u8(sim, ACT_COLUMNS.actEnd.name)[d] = ActEnd.GOING;
  holdIn(sim, s, 0, 2);
  const before = f64(sim, INJURY_COLUMNS.bruiseJ.name)[d];
  for (let i = 0; i < 10 && tally[ActTally.BLOWS_ON_PERSONS] === 0; i++) {
    acts.begin(s, Act.STRIKE, cue(CueKind.INDIVIDUAL, idOf(sim, d)), PerceptSource.AGENT, idOf(sim, d), f64(sim, 'x')[d], f64(sim, 'y')[d], NO_DRIVES, 0, 0);
    acts.run(s);
  }
  assert.ok(tally[ActTally.BLOWS_ON_PERSONS] > 0, 'blows landed');
  const added = f64(sim, INJURY_COLUMNS.bruiseJ.name)[d] - before;
  e = entry(sim, d, ledger.find(d, idOf(sim, s)));
  assert.ok(added / 200 > 0.1 / tally[ActTally.BLOWS_ON_PERSONS], 'each blow of a 2 kg thing would wake a sleeper');
  assert.ok(Math.abs(e.harm - added / 200) < 1e-5, `harm ${e.harm} against bruise ${added / 200}`);
});

test('a new person replaces the one perceived least recently once all 64 places hold someone', () => {
  const { sim, x, y } = patch(45);
  const a = spawnWithBody(sim, x, y);
  const others: number[] = [];
  for (let i = 0; i < L + 1; i++) others.push(spawnWithBody(sim, x + 1 + (i % 10), y + Math.floor(i / 10)));
  stepSim(sim, 1);
  const ledger = createLedger(sim);
  ledger.refresh();
  for (let i = 0; i < L; i++) ledger.gave(others[i], a);
  assert.equal(held(sim, a), L);
  const tenth = ledger.find(a, idOf(sim, others[10]));
  u32(sim, LEDGER_COLUMNS.ledSeenAt.name)[a * L + tenth] = sim.state.tick - 5;
  ledger.gave(others[L], a);
  assert.equal(held(sim, a), L);
  assert.equal(ledger.find(a, idOf(sim, others[10])), -1, 'the least recently perceived is forgotten');
  const e = ledger.find(a, idOf(sim, others[L]));
  assert.equal(e, tenth, 'in its place');
  assert.equal(entry(sim, a, e).net, 1, 'with nothing of the one before');
  for (let i = 0; i < L; i++) if (i !== 10) assert.ok(ledger.find(a, idOf(sim, others[i])) >= 0);
});

test('nothing is written for a body in the tick it was spawned', () => {
  const { sim, x, y } = patch(46);
  const a = spawnWithBody(sim, x, y);
  stepSim(sim, 1);
  const b = spawnWithBody(sim, x + 20, y);
  const ledger = createLedger(sim);
  const perception = createPerception(sim);
  const look = new Percepts();
  ledger.refresh();
  perception.perceive(b, look);
  ledger.look(b, look);
  ledger.gave(a, b);
  ledger.struck(a, b, 100, false);
  assert.equal(held(sim, b), 0);
  assert.ok(ledger.find(a, idOf(sim, b)) >= 0, 'the giver, spawned earlier, records it');
});

test('in a running world every entry is someone else, perceived no later than now, seen eating no longer than seen', () => {
  const raw = JSON.parse(JSON.stringify(defaultConfig(24)));
  raw.world.widthCells = 64;
  raw.world.heightCells = 64;
  raw.world.circumscription = 0.2;
  raw.founders = { count: 20, radiusM: 800 };
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  stepSim(sim, 2 * sim.config.time.ticksPerDay);
  const agents = sim.state.agents;
  const ids = agents.id.data;
  let knowing = 0;
  let withGives = 0;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    const n = held(sim, s);
    if (n > 0) knowing++;
    for (let q = 0; q < L; q++) {
      const e = entry(sim, s, q);
      if (e.id === 0) continue;
      assert.notEqual(e.id, ids[s]);
      assert.ok(e.id >= 1 && e.id <= 20, 'a founder');
      assert.ok(e.seenAt <= sim.state.tick && e.seenAt > 0);
      assert.ok(e.seenH >= 0 && e.eatH >= 0 && e.eatH <= e.seenH + 1e-6);
      assert.ok(e.harm >= 0);
      if (e.netAt > 0) withGives++;
    }
  }
  assert.ok(knowing >= 10, `${knowing} minds know someone`);
  const tally = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)?.readings?.() as Float64Array;
  if (tally[ActTally.GIVEN] > 0) assert.ok(withGives > 0, 'gives were recorded');
  const seen = getObserver('ledgers').observe(viewOf(sim));
  assert.ok((seen.meanKnown ?? 0) > 0 && (seen.meanHoursSeen ?? 0) > 0);
});
