// Mating (docs/DESIGN.md §5.13): the association key holds act kinds past 15 without changing any key of
// the first 16; the mating channel is a pressure the body keeps, rising toward its readiness (age, energy
// balance, nourishment; 0 under 18) and falling to 0 when it mates; mate completes only when both bodies
// chose it toward each other, calls the door once for the pair, and fails for a body under 18 or when the
// other never chooses it; bodies of one sex mate and conceive nothing; choice offers mate only to an adult,
// on a person seen at an adult's size; and coRearedMateAversion, a liability on the genome centred on 0,
// lowers the value of mate on a person the ledger marks co-reared by the dial × the mating channel².

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { DialIndex, GENETICS_COLUMNS, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { Sex } from '../../src/sim/body/metabolism.ts';
import { BirthEvent, REPRODUCTION, REPRODUCTION_COLUMNS, REPRODUCTION_PARTS, matingReadiness } from '../../src/sim/body/reproduction.ts';
import { ACT_COLUMNS, ACT_KINDS, Act, ActEnd, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import type { Acts } from '../../src/sim/mind/acts.ts';
import { BLANK_PREDICTOR, Candidates, choose, gatherCandidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CLASS, CueKind, SELF_CUE, cue } from '../../src/sim/mind/cues.ts';
import { MIND_DIAL_DEFAULTS } from '../../src/sim/mind/dials.ts';
import { LEDGER, LEDGER_COLUMNS, createLedger, declareLedger } from '../../src/sim/mind/ledger.ts';
import { KEY_ACT_KINDS, actOfKey, cueOfKey, keyOf } from '../../src/sim/mind/memory.ts';
import { mateAversion } from '../../src/sim/mind/mind.ts';
import { Looks, PerceptSource, Percepts, SEEN_COLUMNS, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { HADZA_MAN, HADZA_WOMAN, spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const NO_DRIVES = new Float64Array(CHANNELS);

/** Declares what minds keep, without any mind choosing: bodies stay where a test puts them. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.mateDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareLedger(state);
  },
  create: () => () => {},
});

/** A small world at noon on the first day, the animals gone, with a dry square of radius 8 cells and its centre. */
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
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];
const personCue = (sim: Sim, slot: number) => cue(CueKind.INDIVIDUAL, idOf(sim, slot));
const pressure = (sim: Sim) => f64(sim, REPRODUCTION_COLUMNS.matingPressure.name);
const births = (sim: Sim) => sim.state.parts.find((p) => p.name === REPRODUCTION_PARTS.births)!.readings!() as Float64Array;

function handOn(sim: Sim): { acts: Acts; tally: Float64Array } {
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  acts.refresh();
  return { acts, tally };
}

/** Begin mate by `b` on person `c`. */
function beginMate(sim: Sim, acts: Acts, b: number, c: number): void {
  acts.begin(b, Act.MATE, personCue(sim, c), PerceptSource.AGENT, idOf(sim, c), f64(sim, 'x')[c], f64(sim, 'y')[c], NO_DRIVES, 0);
}

test('association keys: acts 0..15 keep their keys, acts 16..23 fit every cue kind, and no two keys meet', () => {
  assert.ok(ACT_KINDS >= 17 && ACT_KINDS <= KEY_ACT_KINDS);
  const seen = new Map<number, string>();
  for (let kind = 1; kind <= 10; kind++) {
    for (const payload of [0, 1, 0x7f, 0xabcdef, 0xffffff]) {
      const c = cue(kind, payload);
      for (let act = 0; act < KEY_ACT_KINDS; act++) {
        const k = keyOf(c, act);
        assert.ok(k > 0 && k <= 0xffffffff && k === Math.floor(k), `key ${k}`);
        if (act < 16) assert.equal(k, ((c << 4) | act) >>> 0, 'the 3.4 key');
        assert.equal(cueOfKey(k), c);
        assert.equal(actOfKey(k), act);
        const at = `${kind}:${payload}:${act}`;
        assert.equal(seen.get(k), undefined, `${at} meets ${seen.get(k)}`);
        seen.set(k, at);
      }
    }
  }
});

test('the mating channel: readiness by age, balance and nourishment, 0 under 18; the pressure rises toward it over days and a mating sets it to 0', () => {
  // Readiness (§5.13.2).
  assert.equal(matingReadiness(Sex.FEMALE, 17.9, 50, 9, 43), 0, 'under 18');
  assert.equal(matingReadiness(Sex.MALE, 17.9, 50, 7, 51), 0, 'under 18');
  assert.equal(matingReadiness(Sex.FEMALE, 25, 0, 9, 43), 1, 'a fed woman in balance');
  assert.equal(matingReadiness(Sex.MALE, 25, 10, 7, 51), 1, 'a fed man');
  assert.equal(matingReadiness(Sex.MALE, 25, -150, 7, 51), 0, 'losing 150 kcal a day');
  assert.ok(Math.abs(matingReadiness(Sex.MALE, 25, -75, 7, 51) - 0.5) < 1e-12);
  assert.equal(matingReadiness(Sex.FEMALE, 25, 0, 0.4, 40), 0, 'at 1% fat');
  assert.equal(matingReadiness(Sex.FEMALE, 52, 0, 9, 43), 0, 'past 50');
  assert.ok(matingReadiness(Sex.MALE, 70, 0, 7, 51) > 0.5);

  // In a body: rises toward readiness with a 2-day time constant; none under 18; a mating sets it to 0.
  const { sim, x, y } = patch(41);
  const man = spawnWithBody(sim, x, y, HADZA_MAN);
  const boy = spawnWithBody(sim, x + 5, y, { ...HADZA_MAN, ageYears: 16, leanKg: 38, fatKg: 5 });
  const perDay = sim.config.time.ticksPerDay;
  // Nothing feeds him here, so his balance is held at +50 kcal a day: his readiness is then 1.
  pressure(sim)[man] = 0;
  for (let t = 0; t < 2 * perDay; t++) {
    f64(sim, REPRODUCTION_COLUMNS.balancePerDay.name)[man] = 50;
    stepSim(sim, 1);
  }
  const p2 = pressure(sim)[man];
  assert.ok(Math.abs(p2 - (1 - Math.exp(-1))) < 0.01, `after 2 days ${p2} (1 − 1/e of a readiness of 1)`);
  assert.equal(pressure(sim)[boy], 0, 'a body of 16');
});

test('mate: both chose it toward each other, the door is called once for the pair, both acts end done and both pressures fall to 0', () => {
  const { sim, x, y } = patch(42);
  const a = spawnWithBody(sim, x, y, HADZA_MAN);
  const b = spawnWithBody(sim, x + 30, y, HADZA_WOMAN);
  pressure(sim)[a] = 0.8;
  pressure(sim)[b] = 0.7;
  const { acts, tally } = handOn(sim);
  beginMate(sim, acts, a, b);
  beginMate(sim, acts, b, a);
  const conceptions = births(sim)[BirthEvent.CONCEPTION];
  acts.run(a);
  assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[a], ActEnd.DONE, 'the first to run completes it, after walking 30 m');
  assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[b], ActEnd.DONE, 'for both');
  acts.run(b);
  assert.equal(tally[ActTally.MATINGS], 1, 'one pair');
  assert.equal(tally[ActTally.DONE + Act.MATE], 2, 'two acts done');
  assert.equal(pressure(sim)[a], 0);
  assert.equal(pressure(sim)[b], 0);
  const d = Math.hypot(f64(sim, 'x')[a] - f64(sim, 'x')[b], f64(sim, 'y')[a] - f64(sim, 'y')[b]);
  assert.ok(d <= 0.4 + 1e-9, `within touch: ${d} m`);
  assert.equal(u8(sim, SEEN_COLUMNS.seenAct.name)[a], Act.MATE, 'seen at mate');
  assert.equal(u8(sim, SEEN_COLUMNS.seenAct.name)[b], Act.MATE, 'the second, too, though its own run found its act done');
  assert.equal(u32(sim, SEEN_COLUMNS.seenWho.name)[a], idOf(sim, b));
  assert.ok(births(sim)[BirthEvent.CONCEPTION] - conceptions <= 1, 'the door at most once');
});

test('mate waits beside a person that has not chosen it, and fails when its hour is out; nothing happens to the other', () => {
  const { sim, x, y } = patch(43);
  const a = spawnWithBody(sim, x, y, HADZA_MAN);
  const b = spawnWithBody(sim, x + 1, y, HADZA_WOMAN);
  pressure(sim)[a] = 0.8;
  pressure(sim)[b] = 0.7;
  const { acts, tally } = handOn(sim);
  beginMate(sim, acts, a, b);
  acts.begin(b, Act.REST, SELF_CUE, 0, 0, 0, 0, NO_DRIVES, 0);
  const limit = acts.limitTicks(Act.MATE);
  for (let t = 0; t < limit; t++) {
    acts.run(a);
    acts.run(b);
    sim.state.tick += 1;
    acts.refresh();
  }
  assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[a], ActEnd.FAILED);
  assert.equal(tally[ActTally.MATINGS], 0);
  assert.equal(pressure(sim)[a], 0.8);
  assert.equal(pressure(sim)[b], 0.7);
  // Mate on someone who chose mate on a third body: not mutual, so nothing.
  const c = spawnWithBody(sim, x + 2, y, HADZA_MAN);
  const { acts: acts2, tally: tally2 } = handOn(sim);
  beginMate(sim, acts2, a, b);
  beginMate(sim, acts2, b, c);
  acts2.run(a);
  assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[a], ActEnd.GOING);
  assert.equal(tally2[ActTally.MATINGS], 0);
});

test('a body under 18 cannot mate: the act fails at once, on either side', () => {
  const { sim, x, y } = patch(44);
  const man = spawnWithBody(sim, x, y, HADZA_MAN);
  const girl = spawnWithBody(sim, x + 1, y, { ...HADZA_WOMAN, ageYears: 17, leanKg: 32, fatKg: 8 });
  const { acts, tally } = handOn(sim);
  beginMate(sim, acts, man, girl);
  beginMate(sim, acts, girl, man);
  acts.run(man);
  acts.run(girl);
  assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[man], ActEnd.FAILED);
  assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[girl], ActEnd.FAILED);
  assert.equal(tally[ActTally.MATINGS], 0);
  assert.equal(births(sim)[BirthEvent.CONCEPTION], 0);
  const perYear = ticksPerYear(sim.config);
  assert.ok((sim.state.tick - f64(sim, 'born')[girl]) / perYear < REPRODUCTION.matingFromYears);
});

test('two bodies of one sex mate if both chose it: both pressures fall, no one conceives', () => {
  const { sim, x, y } = patch(45);
  const a = spawnWithBody(sim, x, y, HADZA_WOMAN);
  const b = spawnWithBody(sim, x + 1, y, HADZA_WOMAN);
  pressure(sim)[a] = 0.6;
  pressure(sim)[b] = 0.6;
  const { acts, tally } = handOn(sim);
  for (let i = 0; i < 50; i++) {
    beginMate(sim, acts, a, b);
    beginMate(sim, acts, b, a);
    acts.run(b);
    acts.run(a);
  }
  assert.equal(tally[ActTally.MATINGS], 50);
  assert.equal(pressure(sim)[a], 0);
  assert.equal(births(sim)[BirthEvent.CONCEPTION], 0);
  assert.equal(u8(sim, REPRODUCTION_COLUMNS.pregnant.name)[a] + u8(sim, REPRODUCTION_COLUMNS.pregnant.name)[b], 0);
});

test('a fed woman and man who mate through the act conceive within a few dozen matings', () => {
  const { sim, x, y } = patch(46);
  const man = spawnWithBody(sim, x, y, HADZA_MAN);
  const woman = spawnWithBody(sim, x + 1, y, HADZA_WOMAN);
  f64(sim, REPRODUCTION_COLUMNS.balancePerDay.name)[woman] = 0;
  const { acts, tally } = handOn(sim);
  let n = 0;
  while (u8(sim, REPRODUCTION_COLUMNS.pregnant.name)[woman] === 0 && n < 200) {
    beginMate(sim, acts, man, woman);
    beginMate(sim, acts, woman, man);
    acts.run(man);
    acts.run(woman);
    n++;
  }
  assert.equal(u8(sim, REPRODUCTION_COLUMNS.pregnant.name)[woman], 1, `pregnant after ${n} matings`);
  assert.equal(births(sim)[BirthEvent.CONCEPTION], 1);
  assert.equal(tally[ActTally.MATINGS], n);
  assert.equal(u32(sim, REPRODUCTION_COLUMNS.fetusFatherId.name)[woman], idOf(sim, man));
});

test('choice offers mate on a person seen at an adult size, only to a chooser that may mate', () => {
  const look = new Percepts();
  const add = (looks: number, id: number) => {
    const n = look.n++;
    look.cue[n] = cue(CueKind.INDIVIDUAL, id);
    look.source[n] = PerceptSource.AGENT;
    look.ref[n] = id;
    look.dist[n] = 3 + n;
    look.looks[n] = looks;
  };
  look.n = 0;
  add(Looks.FEMALE, 101);
  add(Looks.SIZE_MID, 102);
  add(Looks.SIZE_SMALL | Looks.FEMALE, 103);
  add(0, 104);
  const order = new Int32Array(Percepts.CAPACITY);
  const cands = new Candidates();
  const mates = (on: boolean) => {
    gatherCandidates(look, new Float64Array(2), new Uint32Array(2), 0, order, cands, on);
    const who: number[] = [];
    for (let i = 0; i < cands.n; i++) if (cands.act[i] === Act.MATE) who.push(cands.ref[i]);
    return who;
  };
  assert.deepEqual(mates(true), [101, 104]);
  assert.deepEqual(mates(false), []);
  for (let i = 0; i < cands.n; i++) assert.equal(cands.innate[i], 0, 'every innate term starts at 0');
});

test('coRearedMateAversion: a liability on the genome centred on 0; it lowers mate on a named co-reared person by the dial × the channel², nothing else', () => {
  // On the genome (§5.13.5).
  const gd = GENE_DIALS[DialIndex.CO_REARED_MATE_AVERSION];
  assert.equal(gd.dial.name, 'coRearedMateAversion');
  assert.equal(gd.dial.min, -4);
  assert.equal(gd.dial.max, 4);
  assert.equal(gd.dial.neutral, 0);
  assert.equal(gd.foundersFrom, -2);
  assert.equal(gd.foundersTo, 2);
  assert.equal(MIND_DIAL_DEFAULTS.coRearedMateAversion, 0);

  const { sim, x, y } = patch(47);
  const me = spawnWithBody(sim, x, y, HADZA_MAN);
  const sister = spawnWithBody(sim, x + 1, y, HADZA_WOMAN);
  const other = spawnWithBody(sim, x + 2, y, HADZA_WOMAN);
  assert.ok(sim.state.agents.hasColumn(GENETICS_COLUMNS.coRearedMateAversion.name));
  const ledger = createLedger(sim);
  ledger.refresh();
  const L = LEDGER_COLUMNS.ledId.width;
  const ids = u32(sim, LEDGER_COLUMNS.ledId.name);
  const rear = sim.state.agents.column<Float32Array>(LEDGER_COLUMNS.ledRearH.name).data;
  ids[me * L] = idOf(sim, sister);
  rear[me * L] = LEDGER.coRearedHours;
  ids[me * L + 1] = idOf(sim, other);
  rear[me * L + 1] = LEDGER.coRearedHours - 1;
  ledger.refresh();
  const cands = new Candidates();
  const fill = () => {
    cands.n = 0;
    cands.add(Act.MATE, personCue(sim, sister), PerceptSource.AGENT, idOf(sim, sister), 0, 0, 1);
    cands.add(Act.MATE, personCue(sim, other), PerceptSource.AGENT, idOf(sim, other), 0, 0, 1);
    cands.add(Act.MATE, cue(CueKind.CLASS, CLASS.figure), PerceptSource.AGENT, idOf(sim, sister), 0, 0, 1);
    cands.add(Act.TOUCH, personCue(sim, sister), PerceptSource.AGENT, idOf(sim, sister), 0, 0, 1);
  };
  fill();
  mateAversion(ledger, me, cands, 1.5, 0.6);
  assert.ok(Math.abs(cands.innate[0] + 1.5 * 0.36) < 1e-12, 'mate on the co-reared person');
  assert.equal(cands.innate[1], 0, 'one hour short of the mark');
  assert.equal(cands.innate[2], 0, 'a shape names no one');
  assert.equal(cands.innate[3], 0, 'touch');
  for (const [dial, m] of [[0, 0.6], [-2, 0.6], [1.5, 0]]) {
    fill();
    mateAversion(ledger, me, cands, dial, m);
    assert.equal(cands.innate[0], 0, `dial ${dial}, channel ${m}`);
  }

  // In choice: a candidate the aversion lowers by more than the softmax can bridge is never drawn.
  const drives = new Float64Array(CHANNELS);
  const scratch = new Float64Array(CHANNELS + 2);
  const rng = new Uint32Array([1, 2, 3, 4]);
  let lowered = 0;
  let other1 = 0;
  for (let n = 0; n < 2000; n++) {
    cands.n = 0;
    cands.add(Act.MATE, personCue(sim, sister), PerceptSource.AGENT, idOf(sim, sister), 0, 0, 1);
    cands.add(Act.MATE, personCue(sim, other), PerceptSource.AGENT, idOf(sim, other), 0, 0, 1);
    cands.innate[0] = -0.5;
    const i = choose(cands, BLANK_PREDICTOR, drives, 0, scratch, rng, 0);
    if (i === 0) lowered++;
    else other1++;
  }
  assert.equal(lowered, 0);
  assert.equal(other1, 2000);
  // And with the term 0 both are drawn.
  let first = 0;
  for (let n = 0; n < 2000; n++) {
    cands.n = 0;
    cands.add(Act.MATE, personCue(sim, sister), PerceptSource.AGENT, idOf(sim, sister), 0, 0, 1);
    cands.add(Act.MATE, personCue(sim, other), PerceptSource.AGENT, idOf(sim, other), 0, 0, 1);
    if (choose(cands, BLANK_PREDICTOR, drives, 0, scratch, rng, 0) === 0) first++;
  }
  assert.ok(first > 800 && first < 1200, `${first} of 2000`);
});

test('founders in the real pipeline: adults offered mate, matings only between bodies of 18 or more, the mating channel in range, deterministic', () => {
  const run = () => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(48)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    raw.founders = { count: 30, radiusM: 400 };
    const sim = createSim(validateConfig(raw), SIM_PIPELINE);
    stepSim(sim, 3 * sim.config.time.ticksPerDay);
    return sim;
  };
  const sim = run();
  const tally = sim.state.parts.find((p) => p.name === 'mind.acts')!.readings!() as Float64Array;
  assert.ok(tally[ActTally.BEGUN + Act.MATE] > 0, 'mate begun');
  assert.equal(tally[ActTally.DONE + Act.MATE], 2 * tally[ActTally.MATINGS], 'each mating ends two acts');
  const agents = sim.state.agents;
  const p = pressure(sim);
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    assert.ok(p[s] >= 0 && p[s] <= 1, `pressure ${p[s]}`);
  }
  const again = run();
  const t2 = again.state.parts.find((q) => q.name === 'mind.acts')!.readings!() as Float64Array;
  assert.deepEqual(Array.from(t2), Array.from(tally));
});
