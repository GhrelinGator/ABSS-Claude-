// Transmission and credibility as built in 5.4 (docs/DESIGN.md §6.8.7–§6.8.9, §6.8.15): the two dials appended
// 24th and 25th; reliability by Laplace's rule and credence q = w ÷ (1 + w), ½ at the neutral dials and 0.8 at the
// bound; a decoding gives a thing heard of only with an absent place, a class and an act; a thing heard of enters
// place memory at its credence, is told again by another, never takes the place of a thing found and gives way to one
// found where it was heard; "go there" offers it only when the listener predicts relief from it, valued at its
// credence; chosen, it is a walk to the place, done within 100 m; the next look checks it, a hit or a miss counted for
// its teller, and removes it; a failed walk removes it uncounted; disclosure adds dial × bond × T to a signal at a
// person seen attending; in a running world a message naming an absent place, a class and an act enters place memory
// unless transmission is left out.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { DialIndex, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { ACTS, ACT_COLUMNS, ACT_TALLY_PART, Act, ActEnd, ActTally, PLACE_TARGET, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import { Candidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { CueKind, cue, plantClass } from '../../src/sim/mind/cues.ts';
import { DISCLOSURE_TENDENCY, MIND_DIAL_DEFAULTS, RELIABILITY_BIAS } from '../../src/sim/mind/dials.ts';
import { createLedger, reliabilityOf } from '../../src/sim/mind/ledger.ts';
import type { Ledger } from '../../src/sim/mind/ledger.ts';
import { createMemory, keyOf } from '../../src/sim/mind/memory.ts';
import { HEARD_COLUMNS, MESSAGE_SLOTS, POINT_PLACE } from '../../src/sim/mind/message.ts';
import { disclosureTerm, mindSystem } from '../../src/sim/mind/mind.ts';
import { PerceptSource, Percepts, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { CREDENCE, Decoded, LEXICON_COLUMNS, SIGNALS, credence, heardOfIn } from '../../src/sim/mind/signals.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const BERRY = cue(CueKind.CLASS, plantClass(2, 0));
const ROOT = cue(CueKind.CLASS, plantClass(3, 0));
const BERRY_EAT = keyOf(BERRY, Act.CONSUME);
const ROOT_EAT = keyOf(ROOT, Act.CONSUME);

const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const u32 = (sim: Sim, name: string) => sim.state.agents.column<Uint32Array>(name).data;
const f32 = (sim: Sim, name: string) => sim.state.agents.column<Float32Array>(name).data;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];
const tallyOf = (sim: Sim) => sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;

/** The real pipeline in a 48-cell world (4.8 km, 12 places a row), two bodies at the toy's dials, a few ticks on. */
function minds(seed: number): { sim: Sim; a: number; b: number } {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  raw.founders = { count: 0, radiusM: 100 };
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  const a = spawnWithBody(sim, 2000, 2000);
  const b = spawnWithBody(sim, 2005, 2000);
  for (const [name, v] of Object.entries(MIND_DIAL_DEFAULTS)) {
    f64(sim, name)[a] = v;
    f64(sim, name)[b] = v;
  }
  sim.state.tick += 5;
  return { sim, a, b };
}

test('the dials appended 24th and 25th; reliability by Laplace’s rule; credence ½ at the neutral dials and 0.8 at the bound', () => {
  assert.equal(GENE_DIALS[DialIndex.RELIABILITY_BIAS].dial, RELIABILITY_BIAS);
  assert.equal(GENE_DIALS[DialIndex.DISCLOSURE_TENDENCY].dial, DISCLOSURE_TENDENCY, 'appended last then (4.4m appended needContext after it)');
  assert.deepEqual([DialIndex.RELIABILITY_BIAS, DialIndex.DISCLOSURE_TENDENCY], [23, 24]);
  const r = GENE_DIALS[DialIndex.RELIABILITY_BIAS];
  assert.deepEqual([RELIABILITY_BIAS.min, RELIABILITY_BIAS.max, RELIABILITY_BIAS.neutral, r.foundersFrom, r.foundersTo, r.noiseSd, r.mutationSd], [-2, 2, 0, -1, 1, 0.05, 0.1]);
  const d = GENE_DIALS[DialIndex.DISCLOSURE_TENDENCY];
  assert.deepEqual([DISCLOSURE_TENDENCY.min, DISCLOSURE_TENDENCY.max, DISCLOSURE_TENDENCY.neutral, d.foundersFrom, d.foundersTo, d.noiseSd, d.mutationSd], [-4, 4, 0, -2, 2, 0.1, 0.2]);
  assert.equal(MIND_DIAL_DEFAULTS.reliabilityBias, 0);
  assert.equal(MIND_DIAL_DEFAULTS.disclosureTendency, 0);

  assert.equal(reliabilityOf(0, 0), 1, 'never checked');
  assert.ok(Math.abs(reliabilityOf(3, 0) - 1.6) < 1e-12 && Math.abs(reliabilityOf(0, 3) - 0.4) < 1e-12);
  assert.ok(reliabilityOf(1000, 0) < 2 && reliabilityOf(0, 1000) > 0);

  assert.equal(credence(1, 0, 1), 0.5, 'every dial neutral');
  assert.equal(credence(0.4, 0, 1), 0.5, 'reliability unweighed at a bias of 0');
  assert.ok(Math.abs(credence(0.4, 1, 1) - 0.4 / 1.4) < 1e-9, 'a teller proved wrong, weighed');
  assert.ok(credence(0.4, -1, 1) > 0.5, 'below 0, one proved wrong counts more');
  assert.equal(credence(2, 2, 4), CREDENCE.weightMost / (1 + CREDENCE.weightMost));
  assert.equal(credence(1, 0, 10), 0.8, 'at most 4');
});

test('a decoding gives a thing heard of only with a place other than the listener’s, a class and an act', () => {
  const here = cue(CueKind.PLACE, 7);
  const there = cue(CueKind.PLACE, 8);
  const d = new Decoded();
  const set = (cues: number[], acts: number[]) => {
    d.n = 0;
    for (const c of cues) d.cue[d.n++] = c;
    d.acts = 0;
    for (const a of acts) d.act[d.acts++] = a;
  };
  const out = new Uint32Array(3);
  set([here, BERRY, there, ROOT], [Act.CONSUME, Act.PICK_UP]);
  assert.equal(heardOfIn(d, here, out), true);
  assert.deepEqual(Array.from(out), [there, BERRY, Act.CONSUME], 'the first of each');
  set([there, BERRY], []);
  assert.equal(heardOfIn(d, here, out), false, 'no act seen');
  set([there, cue(CueKind.INDIVIDUAL, 5)], [Act.CONSUME]);
  assert.equal(heardOfIn(d, here, out), false, 'a person is no thing');
  set([here, BERRY], [Act.CONSUME]);
  assert.equal(heardOfIn(d, here, out), false, 'only the place it is in');
});

test('a thing heard of enters place memory at its credence, is told again by another, never takes a found thing’s place, and gives way to one found', () => {
  const { sim, a } = minds(5);
  const mem = createMemory(sim);
  mem.refresh();
  const tally = tallyOf(sim);
  const tick = sim.state.tick;
  const p = 30;
  const centre = mem.centreCell(p);
  assert.equal(mem.placeOfCell(centre), p, 'its cell is in its place');

  assert.equal(mem.tellCount(a, p, BERRY_EAT, 77), 1);
  assert.equal(mem.hear(a, p, BERRY_EAT, 77, 1, 0.5, tick), 1);
  assert.deepEqual(mem.heardOf(a, p, BERRY_EAT), [1, 77, 0.5]);
  assert.equal(mem.tellCount(a, p, BERRY_EAT, 77), 1, 'the same teller again counts nothing more');
  assert.equal(mem.tellCount(a, p, BERRY_EAT, 78), 2, 'another does');
  assert.equal(mem.hear(a, p, BERRY_EAT, 78, 2, 0.6, tick), 2);
  const [n, who, q] = mem.heardOf(a, p, BERRY_EAT)!;
  assert.deepEqual([n, who], [2, 78]);
  assert.ok(Math.abs(q - 0.6) < 1e-6);
  assert.deepEqual([tally[ActTally.HEARD_ENTERED], tally[ActTally.HEARD_RETOLD]], [1, 1]);

  // Three things found in the same place fill its record; a new thing heard of takes the place of the heard one.
  const W = sim.config.world.widthCells;
  const inside = [centre - 1, centre - W, centre - W - 1, centre + 1];
  for (const c of inside) assert.equal(mem.placeOfCell(c), p);
  for (let i = 0; i < 3; i++) mem.remember(a, keyOf(cue(CueKind.CLASS, 41 + i), Act.CONSUME), inside[i], Channel.HUNGER, 0.2, tick);
  assert.equal(mem.hear(a, p, ROOT_EAT, 79, 1, 0.3, tick), 1);
  assert.equal(mem.heardOf(a, p, BERRY_EAT), null, 'the heard thing gave way');
  assert.deepEqual(mem.heardOf(a, p, ROOT_EAT)!.slice(0, 2), [1, 79]);
  // A fourth thing found pushes out the oldest, here the heard root; now all four are found, and nothing heard fits.
  mem.remember(a, keyOf(cue(CueKind.CLASS, 44), Act.CONSUME), inside[3], Channel.HUNGER, 0.2, tick);
  assert.equal(mem.hear(a, p, BERRY_EAT, 80, 1, 0.9, tick), 0, 'never in place of a thing found');
  assert.equal(tally[ActTally.HEARD_NO_ROOM], 1);

  // Found where it was heard: its own now.
  const q2 = 31;
  mem.hear(a, q2, BERRY_EAT, 81, 1, 0.5, tick);
  mem.remember(a, BERRY_EAT, mem.centreCell(q2), Channel.HUNGER, 0.3, tick);
  assert.equal(mem.heardOf(a, q2, BERRY_EAT), null);
  assert.equal(mem.tellCount(a, q2, BERRY_EAT, 82), 1);
});

test('"go there" offers a thing heard of only when the listener predicts relief from it, valued at its credence', () => {
  const { sim, a } = minds(6);
  const mem = createMemory(sim);
  mem.refresh();
  const tick = sim.state.tick;
  const p = 30;
  const here = cue(CueKind.PLACE, 12);
  const look = new Percepts();
  look.place = here;
  const drives = new Float64Array(CHANNELS);
  drives[Channel.HUNGER] = 0.8;
  const cands = new Candidates();

  mem.hear(a, p, BERRY_EAT, 77, 1, 0.5, tick);
  mem.recall(a, look, cands, drives, 0);
  assert.equal(cands.n, 0, 'nothing predicted of eating berries: not offered');

  // Eating berries has eased hunger: now it is offered, as a walk to the place at its credence.
  const keys = new Uint32Array([BERRY_EAT]);
  const o = new Float64Array(CHANNELS);
  o[Channel.HUNGER] = -0.3;
  for (let i = 0; i < 6; i++) mem.update(a, keys, 1, o, tick + i);
  cands.n = 0;
  mem.recall(a, look, cands, drives, 0);
  assert.equal(cands.n, 1);
  assert.deepEqual(
    [cands.heard[0], cands.act[0], cands.cue[0], cands.source[0], cands.ref[0], cands.place[0]],
    [1, Act.CONSUME, BERRY, PLACE_TARGET, BERRY_EAT, cue(CueKind.PLACE, p)],
  );
  assert.equal(cands.cred[0], Math.fround(0.5));
  assert.equal(tallyOf(sim)[ActTally.HEARD_OFFERED], 1);

  // Valued at its credence: only the key's own now and later are scaled.
  mem.begin(a, look);
  const full = new Float64Array(CHANNELS + 2);
  const half = new Float64Array(CHANNELS + 2);
  mem.predict(BERRY, Act.CONSUME, 900, full, cands.place[0], 1);
  mem.predict(BERRY, Act.CONSUME, 900, half, cands.place[0], 0.5);
  const entry = new Float64Array(2 * CHANNELS + 4);
  mem.entry(a, BERRY_EAT, entry);
  const own = entry[Channel.HUNGER] + entry[CHANNELS + Channel.HUNGER];
  assert.ok(own < 0);
  assert.ok(Math.abs(full[Channel.HUNGER] - half[Channel.HUNGER] - 0.5 * own) < 1e-9);
  assert.equal(full[CHANNELS], half[CHANNELS], 'the spread is the key’s, unscaled');

  // A thing heard of whose act brings harm, by the listener's own prediction, is never offered.
  o[Channel.HUNGER] = 0.2;
  for (let i = 0; i < 12; i++) mem.update(a, new Uint32Array([ROOT_EAT]), 1, o, tick + 10 + i);
  mem.hear(a, 31, ROOT_EAT, 77, 1, 0.8, tick);
  cands.n = 0;
  mem.recall(a, look, cands, drives, 0);
  assert.deepEqual(Array.from(cands.cue.slice(0, cands.n)), [BERRY]);
});

test('the next look checks a walk to a thing heard of: a hit or a miss counted for its teller, then removed; a failed walk removes it uncounted', () => {
  const { sim, a, b } = minds(7);
  const mem = createMemory(sim);
  const ledger = createLedger(sim);
  mem.refresh();
  ledger.refresh();
  const perception = createPerception(sim);
  const teller = idOf(sim, b);
  const p = 30;
  const look = new Percepts();
  look.push(cue(CueKind.INDIVIDUAL, teller), 5, 0, 0, teller, PerceptSource.AGENT);
  ledger.look(a, look);
  const e = ledger.find(a, teller);
  assert.ok(e >= 0, 'the teller is known');
  const drives = new Float64Array(CHANNELS);
  const walked = (how: number) => {
    u8(sim, ACT_COLUMNS.actKind.name)[a] = Act.APPROACH;
    u8(sim, ACT_COLUMNS.actSource.name)[a] = PLACE_TARGET;
    u32(sim, ACT_COLUMNS.actCue.name)[a] = cue(CueKind.PLACE, p);
    f64(sim, ACT_COLUMNS.actRef.name)[a] = BERRY_EAT;
    u8(sim, ACT_COLUMNS.actEnd.name)[a] = how;
    f64(sim, ACT_COLUMNS.actStart.name)[a] = sim.state.tick - 1;
  };
  const tally = tallyOf(sim);

  // Done, and berries in view: a hit.
  mem.hear(a, p, BERRY_EAT, teller, 1, 0.5, sim.state.tick);
  walked(ActEnd.DONE);
  // Looks as perceived here (place, light, season, warmth), their percepts replaced by what each test needs.
  const seen = new Percepts();
  perception.perceive(a, seen);
  seen.n = 0;
  seen.push(BERRY, 20, 0, 0, 0, PerceptSource.CELL);
  mem.learn(a, seen, drives, 0);
  assert.deepEqual(Array.from(mem.heardCheck), [1, teller]);
  assert.equal(mem.heardOf(a, p, BERRY_EAT), null, 'removed');
  ledger.checked(a, mem.heardCheck[1], mem.heardCheck[0] === 1);
  assert.ok(Math.abs(ledger.reliability(a, e) - reliabilityOf(1, 0)) < 1e-12);

  // Done, and no berries in view: a miss.
  mem.hear(a, p, BERRY_EAT, teller, 1, 0.5, sim.state.tick);
  walked(ActEnd.DONE);
  const bare = new Percepts();
  perception.perceive(a, bare);
  bare.n = 0;
  bare.push(ROOT, 20, 0, 0, 0, PerceptSource.CELL);
  mem.learn(a, bare, drives, 0);
  assert.deepEqual(Array.from(mem.heardCheck), [0, teller]);
  ledger.checked(a, teller, false);
  assert.ok(Math.abs(ledger.reliability(a, e) - reliabilityOf(1, 1)) < 1e-12);

  // Failed: removed, nothing counted. An hour out without arriving: kept.
  mem.hear(a, p, BERRY_EAT, teller, 1, 0.5, sim.state.tick);
  walked(ActEnd.FAILED);
  mem.learn(a, bare, drives, 0);
  assert.equal(mem.heardCheck[0], -1);
  assert.equal(mem.heardOf(a, p, BERRY_EAT), null);
  mem.hear(a, p, BERRY_EAT, teller, 1, 0.5, sim.state.tick);
  walked(ActEnd.GOING);
  mem.learn(a, bare, drives, 0);
  assert.equal(mem.heardCheck[0], -1);
  assert.notEqual(mem.heardOf(a, p, BERRY_EAT), null, 'kept');
  assert.deepEqual([tally[ActTally.HEARD_HITS], tally[ActTally.HEARD_MISSES], tally[ActTally.HEARD_FAILED]], [1, 1, 1]);

  // A teller the ledger does not hold is not counted.
  ledger.checked(a, 999999, true);
  assert.equal(ledger.find(a, 999999), -1);
});

const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.transmissionDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
  },
  create: () => () => {},
});

test('a walk to a place heard of is done within 100 m of its centre', () => {
  const raw = JSON.parse(JSON.stringify(defaultConfig(8)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  const pipeline = withoutMinds(SIM_PIPELINE);
  pipeline.splice(pipeline.findIndex((d) => d.name === 'body.exposure'), 0, fxDeclare);
  const sim = createSim(validateConfig(raw), pipeline);
  const W = sim.config.world.widthCells;
  const cs = sim.config.world.cellSizeM;
  const water = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  // A dry row of eight cells from (i, j) eastward.
  let start = -1;
  for (let k = W * 4; k < W * (W - 4) && start < 0; k++) {
    const i = k % W;
    if (i < 4 || i > W - 12) continue;
    let dry = true;
    for (let d = 0; d < 8 && dry; d++) dry = water[k + d] === Water.DRY;
    if (dry) start = k;
  }
  assert.ok(start >= 0);
  const x = ((start % W) + 0.5) * cs;
  const y = (Math.floor(start / W) + 0.5) * cs;
  const a = spawnWithBody(sim, x, y);
  sim.state.tick += 72;
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  acts.refresh();
  const drives = new Float64Array(CHANNELS);
  const gx = x + 500;
  acts.begin(a, Act.APPROACH, cue(CueKind.PLACE, 1), PLACE_TARGET, BERRY_EAT, gx, y, drives, 0);
  const end = u8(sim, ACT_COLUMNS.actEnd.name);
  for (let t = 0; t < 6 && end[a] === ActEnd.GOING; t++) {
    acts.refresh();
    acts.run(a);
    sim.state.tick += 1;
  }
  assert.equal(end[a], ActEnd.DONE);
  const ax = f64(sim, 'x')[a];
  assert.ok(Math.abs(gx - ax) <= ACTS.placeReachM, `within 100 m (${(gx - ax).toFixed(1)} m)`);
  assert.equal(tally[ActTally.DONE + Act.APPROACH], 1);
});

test('disclosure: a signal at a person seen attending the chooser gains dial × bond × T; nothing otherwise', () => {
  const me = 10;
  const bonds = new Map<number, number>([
    [20, 0.5],
    [30, 0.8],
  ]);
  const ledger = {
    find: (_slot: number, id: number) => (bonds.has(id) ? id : -1),
    bond: (_slot: number, e: number) => bonds.get(e) ?? 0,
  } as unknown as Ledger;
  const look = new Percepts();
  const person = (id: number, doing: number, on: number) => {
    look.push(cue(CueKind.INDIVIDUAL, id), 10, 0, 0, id, PerceptSource.AGENT);
    look.doing[look.n - 1] = doing;
    look.doingOn[look.n - 1] = on;
  };
  person(20, Act.ATTEND, cue(CueKind.INDIVIDUAL, me));
  person(30, Act.ATTEND, cue(CueKind.INDIVIDUAL, 99));
  person(40, Act.ATTEND, cue(CueKind.INDIVIDUAL, me));
  const cands = new Candidates();
  for (const id of [20, 30, 40]) cands.add(Act.SIGNAL, cue(CueKind.INDIVIDUAL, id), PerceptSource.AGENT, id, 0, 0, 10);
  cands.add(Act.ATTEND, cue(CueKind.INDIVIDUAL, 20), PerceptSource.AGENT, 20, 0, 0, 10);
  assert.equal(disclosureTerm(ledger, 0, me, look, cands, 1.5, 0.01), 1);
  assert.deepEqual(Array.from(cands.innate.slice(0, 4)), [1.5 * 0.5 * 0.01, 0, 0, 0], 'only the one watching it, whose bond it holds');
  cands.innate.fill(0);
  assert.equal(disclosureTerm(ledger, 0, me, look, cands, -1, 0.01), 0, 'at or below 0, nothing');
  assert.equal(cands.innate[0], 0);
});

test('in a running world a message naming an absent place, a class and an act enters place memory, unless transmission is left out', () => {
  const run = (transmission: boolean) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(11)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    raw.world.circumscription = 0.2;
    raw.founders = { count: 10, radiusM: 200 };
    const pipeline = SIM_PIPELINE.map((d) => (d.name === 'mind' ? mindSystem(createMemory, { transmission }) : d));
    const sim = createSim(validateConfig(raw), pipeline);
    stepSim(sim, 30);
    const agents = sim.state.agents;
    const living: number[] = [];
    for (let k = 0; k < agents.highWater; k++) if (agents.alive.data[k] === 1) living.push(k);
    const [b, s] = living;
    // The speaker beside the listener, so its look names it day or night, and the listener about to choose.
    f64(sim, 'x')[s] = f64(sim, 'x')[b] + 1;
    f64(sim, 'y')[s] = f64(sim, 'y')[b];
    u8(sim, ACT_COLUMNS.actEnd.name)[b] = ActEnd.DONE;
    // The listener already reads token 555 as berries.
    const L = SIGNALS.lexicon;
    u32(sim, LEXICON_COLUMNS.lexTok.name)[b * L] = 555;
    u32(sim, LEXICON_COLUMNS.lexRef.name)[b * L] = BERRY;
    f32(sim, LEXICON_COLUMNS.lexW.name)[b * L] = 3;
    // A message as if taken in: eating mimed, berries by token, a place pointed at that is not the listener's.
    const mem = createMemory(sim);
    mem.refresh();
    const herePlace = mem.placeOfCell(Math.floor(f64(sim, 'y')[b] / sim.config.world.cellSizeM) * sim.config.world.widthCells + Math.floor(f64(sim, 'x')[b] / sim.config.world.cellSizeM));
    const there = herePlace + 2;
    const H = HEARD_COLUMNS;
    const slots: Array<[number, number, number, number, number]> = [
      [0, 0, 0, 0, Act.CONSUME],
      [0, 0, 0, 555, 0],
      [POINT_PLACE, there, cue(CueKind.PLACE, there), 0, 0],
    ];
    for (let q = 0; q < MESSAGE_SLOTS; q++) {
      const [src, ref, c, tok, mime] = slots[q] ?? [0, 0, 0, 0, 0];
      const j = b * MESSAGE_SLOTS + q;
      u8(sim, H.heardPtSrc.name)[j] = src;
      f64(sim, H.heardPtRef.name)[j] = ref;
      u32(sim, H.heardPtCue.name)[j] = c;
      u32(sim, H.heardTok.name)[j] = tok;
      u8(sim, H.heardMime.name)[j] = mime;
    }
    u8(sim, H.heardN.name)[b] = slots.length;
    u32(sim, H.heardFrom.name)[b] = idOf(sim, s);
    f64(sim, H.heardTick.name)[b] = sim.state.tick - 1;
    for (let t = 0; t < sim.config.time.ticksPerDay && u8(sim, H.heardN.name)[b] !== 0; t++) stepSim(sim, 1);
    mem.refresh();
    return { held: mem.heardOf(b, there, BERRY_EAT), tally: tallyOf(sim), teller: idOf(sim, s), decoded: u8(sim, H.heardN.name)[b] === 0 };
  };
  const on = run(true);
  assert.ok(on.decoded);
  assert.ok(on.held !== null, 'a thing heard of');
  const [n, who, q] = on.held!;
  assert.deepEqual([n, who], [1, on.teller]);
  assert.ok(q > 0 && q <= 0.8 + 1e-6, `credence ${q}`);
  assert.equal(on.tally[ActTally.HEARD_ENTERED], 1);

  const off = run(false);
  assert.ok(off.decoded, 'still decoded');
  assert.equal(off.held, null, 'nothing enters with transmission left out');
  assert.equal(off.tally[ActTally.HEARD_ENTERED], 0);
});
