// Two dispositions from the birth (docs/DESIGN.md §5.17, the owner's answer to Q22, D-098): `sucklingPull` and
// `birthBondGain` are on the genome, floored at their neutral 0 and drawn for founders from 0 up. (i) For a body
// under weaning age, consume on a person within 0.4 m gains the dial × the more pressing of hunger and thirst,
// squared, and nothing else gains anything. (ii) For 4 hours after a body delivers, bonds to persons seen as
// infants grow at attachmentStrength + birthBondGain; every other bond, and every bond after the window, as
// before. Each has its own ablation; with every body's two dials at 0 both on is the same run as both off.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { DialIndex, GENETICS_COLUMNS, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { BODY_COLUMNS, Sex } from '../../src/sim/body/metabolism.ts';
import type { BodySpec } from '../../src/sim/body/metabolism.ts';
import { BirthEvent, REPRODUCTION, REPRODUCTION_COLUMNS, REPRODUCTION_PARTS, mate } from '../../src/sim/body/reproduction.ts';
import { ACT_COLUMNS, ACTS, Act, declareActs } from '../../src/sim/mind/acts.ts';
import { BLANK_PREDICTOR, Candidates, choose } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { CLASS, CueKind, cue } from '../../src/sim/mind/cues.ts';
import { BIRTH_BOND_GAIN, MIND_DIAL_DEFAULTS, OTHER_SEX_BIAS, SUCKLING_PULL } from '../../src/sim/mind/dials.ts';
import { LEDGER, LEDGER_COLUMNS, createLedger, declareLedger } from '../../src/sim/mind/ledger.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { mindSystem, sucklingTerm } from '../../src/sim/mind/mind.ts';
import type { MindOptions } from '../../src/sim/mind/mind.ts';
import { PerceptSource, Percepts, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { HADZA_WOMAN, spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const L = LEDGER.entries;
const NEWBORN: BodySpec = { sex: Sex.MALE, ageYears: 0, leanKg: 2.85, fatKg: 0.45 };
const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const f32 = (sim: Sim, name: string) => sim.state.agents.column<Float32Array>(name).data;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];
const close = (a: number, b: number, eps = 1e-5) => Math.abs(a - b) <= eps;

test('both dials are on the genome after otherSexBias, floored at their neutral 0, drawn for founders from 0 up', () => {
  assert.equal(DialIndex.SUCKLING_PULL, DialIndex.OTHER_SEX_BIAS + 1);
  assert.equal(DialIndex.BIRTH_BOND_GAIN, DialIndex.OTHER_SEX_BIAS + 2);
  assert.equal(DialIndex.NEED_GAIN, DialIndex.BIRTH_BOND_GAIN + 1, 'appended last in 4.4d; only 4.4f\'s needGain comes after them');
  assert.equal(GENE_DIALS[DialIndex.OTHER_SEX_BIAS].dial, OTHER_SEX_BIAS, 'the dials before them keep their places');
  const pull = GENE_DIALS[DialIndex.SUCKLING_PULL];
  assert.equal(pull.dial, SUCKLING_PULL);
  assert.deepEqual([pull.dial.min, pull.dial.max, pull.dial.neutral, pull.foundersFrom, pull.foundersTo], [0, 4, 0, 0, 2]);
  const gain = GENE_DIALS[DialIndex.BIRTH_BOND_GAIN];
  assert.equal(gain.dial, BIRTH_BOND_GAIN);
  assert.deepEqual([gain.dial.min, gain.dial.max, gain.dial.neutral, gain.foundersFrom, gain.foundersTo], [0, 24, 0, 0, 12]);
  assert.equal(GENETICS_COLUMNS.sucklingPull.name, 'sucklingPull');
  assert.equal(GENETICS_COLUMNS.birthBondGain.name, 'birthBondGain');
  assert.equal(MIND_DIAL_DEFAULTS.sucklingPull, 0, 'a mind without a genome feels no pull');
  assert.equal(MIND_DIAL_DEFAULTS.birthBondGain, 0, 'and opens no window');
  assert.equal(LEDGER.birthWindowHours, 4);
});

test('the pull: consume on a person within 0.4 m gains the dial × u², and nothing else gains anything', () => {
  const cands = new Candidates();
  const fill = () => {
    cands.n = 0;
    cands.add(Act.CONSUME, cue(CueKind.INDIVIDUAL, 7), PerceptSource.AGENT, 7, 0, 0, 0); // the one carrying it
    cands.add(Act.CONSUME, cue(CueKind.CLASS, CLASS.figure), PerceptSource.AGENT, 8, 0, 0, ACTS.touchM); // a shape it lies against
    cands.add(Act.CONSUME, cue(CueKind.INDIVIDUAL, 9), PerceptSource.AGENT, 9, 0, 0, 0.5); // just out of reach
    cands.add(Act.TOUCH, cue(CueKind.INDIVIDUAL, 7), PerceptSource.AGENT, 7, 0, 0, 0);
    cands.add(Act.CONSUME, cue(CueKind.CLASS, CLASS.flowing), PerceptSource.CELL, 0, 0, 0, 0);
  };
  fill();
  sucklingTerm(cands, 1.5, 0.6);
  assert.ok(close(cands.innate[0], 1.5 * 0.36, 1e-12), 'the body carrying it');
  assert.ok(close(cands.innate[1], 1.5 * 0.36, 1e-12), 'a body at 0.4 m, named or not');
  for (const i of [2, 3, 4]) assert.equal(cands.innate[i], 0, `candidate ${i}`);
  for (const [dial, u] of [[0, 0.6], [1.5, 0], [-1, 0.6]]) {
    fill();
    sucklingTerm(cands, dial, u);
    for (let i = 0; i < cands.n; i++) assert.equal(cands.innate[i], 0, `dial ${dial}, u ${u}, candidate ${i}`);
  }
  // It adds to whatever else set the term.
  fill();
  cands.innate[0] = 0.1;
  sucklingTerm(cands, 1, 0.5);
  assert.ok(close(cands.innate[0], 0.35, 1e-12));

  // In choice, at the default temperature, a pull of 1 × 0.49 draws suckling over touch every time.
  const drives = new Float64Array(CHANNELS);
  drives[Channel.HUNGER] = 0.7;
  const scratch = new Float64Array(CHANNELS + 2);
  const rng = new Uint32Array([5, 6, 7, 8]);
  let suckled = 0;
  for (let n = 0; n < 500; n++) {
    cands.n = 0;
    cands.add(Act.CONSUME, cue(CueKind.INDIVIDUAL, 7), PerceptSource.AGENT, 7, 0, 0, 0.2);
    cands.add(Act.TOUCH, cue(CueKind.INDIVIDUAL, 7), PerceptSource.AGENT, 7, 0, 0, 0.2);
    sucklingTerm(cands, 1, drives[Channel.HUNGER]);
    if (choose(cands, BLANK_PREDICTOR, drives, 0, scratch, rng, 0) === 0) suckled++;
  }
  assert.equal(suckled, 500);
});

/** Declares what minds keep, the ledger with it, without any mind choosing. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.birthDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareLedger(state);
  },
  create: () => () => {},
});

/** A small world at noon on the first day with the animals gone: a woman at the centre of a dry square, a newborn and a man 20 m off. */
function scene(seed: number, birthBond = true) {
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
  for (let j = 8; j < W - 8 && k < 0; j++) {
    for (let i = 8; i < W - 8 && k < 0; i++) {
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
  const woman = spawnWithBody(sim, x, y, HADZA_WOMAN);
  const infant = spawnWithBody(sim, x + 20, y, NEWBORN);
  const man = spawnWithBody(sim, x - 20, y);
  stepSim(sim, 1);
  const ledger = createLedger(sim, { birthBond });
  const perception = createPerception(sim);
  const look = new Percepts();
  ledger.refresh();
  const perHour = sim.config.time.ticksPerDay / 24;
  /** Agent `slot` looks, its last look an hour ago; returns its bonds to the infant and the man. */
  const lookNow = (slot: number) => {
    f64(sim, ACT_COLUMNS.actStart.name)[slot] = sim.state.tick - perHour;
    perception.perceive(slot, look);
    ledger.look(slot, look);
    const bond = f32(sim, LEDGER_COLUMNS.ledBond.name);
    // −1 for a person it does not know (itself).
    const of = (id: number) => {
      const e = ledger.find(slot, id);
      return e < 0 ? -1 : bond[slot * L + e];
    };
    return { infant: of(idOf(sim, infant)), man: of(idOf(sim, man)) };
  };
  /** Clear agent `slot`'s ledger, so the next look starts from no bond. */
  const forget = (slot: number) => {
    for (const spec of Object.values(LEDGER_COLUMNS)) {
      const col = sim.state.agents.column<Float32Array | Uint32Array>(spec.name).data;
      col.fill(0, slot * L, slot * L + L);
    }
  };
  /** Set agent `slot`'s attachment, sensitivity and window gain. */
  const dials = (slot: number, a: number, w: number) => {
    assert.equal(u8(sim, GENETICS_COLUMNS.genomeFormed.name)[slot], 1);
    f64(sim, GENETICS_COLUMNS.attachmentStrength.name)[slot] = a;
    f64(sim, GENETICS_COLUMNS.birthBondGain.name)[slot] = w;
  };
  const delivered = (slot: number, hoursAgo: number) => {
    f64(sim, REPRODUCTION_COLUMNS.deliveredAt.name)[slot] = sim.state.tick - hoursAgo * perHour;
  };
  return { sim, woman, infant, man, perHour, lookNow, forget, dials, delivered };
}

test('the window: for 4 hours after a delivery, bonds to persons seen as infants grow at A + W; nothing else changes', () => {
  const sc = scene(41);
  const { woman, man, lookNow, forget, dials, delivered } = sc;
  // An hour seen: the infant 1 × 2 (rearing) bond-hours, the man 1.
  const infantAt = (gain: number) => 1 - Math.exp((-gain * 2) / 100);
  const manAt = (gain: number) => 1 - Math.exp(-gain / 100);

  // No delivery yet: both at A.
  dials(woman, 1, 6);
  let b = lookNow(woman);
  assert.ok(close(b.infant, infantAt(1)) && close(b.man, manAt(1)), `never delivered ${b.infant}, ${b.man}`);

  // Delivered an hour ago: the infant at A + W, the man at A.
  forget(woman);
  delivered(woman, 1);
  b = lookNow(woman);
  assert.ok(close(b.infant, infantAt(7)), `in the window ${b.infant}`);
  assert.ok(close(b.man, manAt(1)), 'an adult seen: unchanged');

  // Still inside at 3.9 hours; past it at 4.
  forget(woman);
  delivered(woman, 3.9);
  assert.ok(close(lookNow(woman).infant, infantAt(7)), 'at 3.9 hours');
  forget(woman);
  delivered(woman, 4);
  assert.ok(close(lookNow(woman).infant, infantAt(1)), 'at 4 hours the window is shut');

  // The window acts apart from attachment: at A ≤ 0 the infant still bonds at W, the man not at all.
  forget(woman);
  dials(woman, -1, 6);
  delivered(woman, 0.5);
  b = lookNow(woman);
  assert.ok(close(b.infant, infantAt(6)), `A ≤ 0, W = 6: ${b.infant}`);
  assert.equal(b.man, 0);
  // At W = 0 (or below its floor) it adds nothing.
  forget(woman);
  dials(woman, 1, 0);
  assert.ok(close(lookNow(woman).infant, infantAt(1)), 'W = 0');

  // A man never delivers: his dial does nothing.
  dials(man, 1, 6);
  assert.equal(f64(sc.sim, REPRODUCTION_COLUMNS.deliveredAt.name)[man], 0);
  assert.ok(close(lookNow(man).infant, infantAt(1)), 'a man seeing the infant');

  // Left out: the same delivery, the same dials, bonds at A alone.
  const off = scene(41, false);
  off.dials(off.woman, 1, 6);
  off.delivered(off.woman, 1);
  assert.ok(close(off.lookNow(off.woman).infant, infantAt(1)), 'birthBond: false');
});

test('a delivery at term marks the body: a birth sets deliveredAt to its tick', () => {
  const raw = JSON.parse(JSON.stringify(defaultConfig(48)));
  raw.world.widthCells = 64;
  raw.world.heightCells = 64;
  raw.founders = { count: 30, radiusM: 400 };
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  stepSim(sim, 1);
  const delivered = f64(sim, REPRODUCTION_COLUMNS.deliveredAt.name);
  const mothers = pregnantAt98(sim);
  assert.ok(mothers.length > 0);
  for (const m of mothers) assert.equal(delivered[m], 0, 'none before');
  const births = sim.state.parts.find((p) => p.name === REPRODUCTION_PARTS.births)!.readings!() as Float64Array;
  const perDay = sim.config.time.ticksPerDay;
  let first = -1;
  for (let t = 0; t < 2 * perDay && first < 0; t++) {
    const before = births[BirthEvent.BIRTH] + births[BirthEvent.STILLBIRTH];
    stepSim(sim, 1);
    if (births[BirthEvent.BIRTH] + births[BirthEvent.STILLBIRTH] > before) first = sim.state.tick - 1;
  }
  assert.ok(first > 0, 'a delivery within two days');
  const marked = mothers.filter((m) => sim.state.agents.alive.data[m] === 1 && delivered[m] > 0);
  assert.ok(marked.length > 0);
  assert.ok(marked.some((m) => delivered[m] === first), 'marked at the tick of its delivery');
  for (let s = 0; s < sim.state.agents.highWater; s++) {
    if (sim.state.agents.alive.data[s] === 1 && u8(sim, BODY_COLUMNS.sex.name)[s] === Sex.MALE) assert.equal(delivered[s], 0);
  }
});

/** Make every founder woman of 19–35 pregnant at 0.98 of gestation, as `experiments/P4-suckle-carry` does. */
function pregnantAt98(sim: Sim): number[] {
  const agents = sim.state.agents;
  const perYear = ticksPerYear(sim.config);
  const sex = u8(sim, BODY_COLUMNS.sex.name);
  const born = f64(sim, BODY_COLUMNS.born.name);
  const age = (s: number) => (sim.state.tick - born[s]) / perYear;
  const women: number[] = [];
  const men: number[] = [];
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    if (sex[s] === Sex.FEMALE && age(s) >= 19 && age(s) <= 35) women.push(s);
    if (sex[s] === Sex.MALE && age(s) >= 18) men.push(s);
  }
  const pregnant = u8(sim, REPRODUCTION_COLUMNS.pregnant.name);
  const out: number[] = [];
  for (let i = 0; i < women.length; i++) {
    const w = women[i];
    for (let t = 0; t < 2000 && pregnant[w] !== 1; t++) mate(sim, w, men[i % men.length]);
    if (pregnant[w] !== 1) continue;
    f64(sim, REPRODUCTION_COLUMNS.conceivedAt.name)[w] = sim.state.tick - 0.98 * REPRODUCTION.gestationYears * perYear;
    f64(sim, REPRODUCTION_COLUMNS.lossAt.name)[w] = 0;
    out.push(w);
  }
  return out;
}

test('in the real pipeline: founders alike until a birth; both on differs from both off; at every dial 0 the same run', () => {
  // Sets every body's two dials to 0 each tick before minds choose, newborns' included (a test fixture only).
  const zeroDials = defineSystem({
    name: 'fixture.birthDialsZero',
    create: (sim) => () => {
      const agents = sim.state.agents;
      const p = agents.column<Float64Array>(GENETICS_COLUMNS.sucklingPull.name).data;
      const g = agents.column<Float64Array>(GENETICS_COLUMNS.birthBondGain.name).data;
      for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) p[s] = g[s] = 0;
    },
  });
  const run = (options: MindOptions, zero: boolean, scripted: boolean, days: number) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(48)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    raw.founders = { count: 30, radiusM: 400 };
    const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, options) : s));
    if (zero) pipeline.splice(pipeline.findIndex((s) => s.name === 'mind'), 0, zeroDials);
    const sim = createSim(validateConfig(raw), pipeline);
    stepSim(sim, 1);
    if (scripted) pregnantAt98(sim);
    stepSim(sim, days * sim.config.time.ticksPerDay);
    return sim;
  };
  const OFF: MindOptions = { sucklingPull: false, birthBond: false };
  // Founders are adults and deliver nothing in a day: nothing here acts.
  assert.equal(hashSim(run({}, false, false, 1)), hashSim(run(OFF, false, false, 1)), 'founders alike before any birth');
  // With births, the pull and the window act; each ablation alone differs too.
  const on = run({}, false, true, 2);
  const births = on.state.parts.find((p) => p.name === REPRODUCTION_PARTS.births)!.readings!() as Float64Array;
  assert.ok(births[BirthEvent.BIRTH] > 0, 'births');
  assert.equal(hashSim(run({}, false, true, 2)), hashSim(on), 'deterministic');
  assert.notEqual(hashSim(run(OFF, false, true, 2)), hashSim(on), 'both off differs');
  assert.notEqual(hashSim(run({ sucklingPull: false }, false, true, 2)), hashSim(on), 'the pull left out differs');
  assert.notEqual(hashSim(run({ birthBond: false }, false, true, 2)), hashSim(on), 'the window left out differs');
  assert.equal(hashSim(run({}, true, true, 2)), hashSim(run(OFF, true, true, 2)), 'at every dial 0 both on is both off');
});
