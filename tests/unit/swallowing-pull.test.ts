// What is at the mouth is swallowed in need (docs/DESIGN.md §4.21, the owner's answer to Q31, D-143): `swallowingPull`
// is on the genome, floored at its neutral 0 and drawn for founders from 0 up. Within reach, 2 m, drinking gains the dial ×
// thirst squared and eating food in sight the dial × hunger squared, whatever the food is; a plant that shows none, what
// is farther off, remembered or heard of, a person, and every other act, gains nothing. A young body against someone has
// that body at its mouth.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { DialIndex, GENETICS_COLUMNS, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { ACTS, ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { BLANK_PREDICTOR, Candidates, choose } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, PERCEIVED_CLASSES, PlantLook, SELF_CUE, classKind, classWhat, cue, cueKind, cuePayload, plantClass, showsFood } from '../../src/sim/mind/cues.ts';
import { MIND_DIAL_DEFAULTS, NEED_CONTEXT, SUCKLING_PULL, SWALLOWING_PULL } from '../../src/sim/mind/dials.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { againstSomeone, mindSystem, sucklingTerm, swallowingTerm } from '../../src/sim/mind/mind.ts';
import type { MindOptions } from '../../src/sim/mind/mind.ts';
import { PerceptSource, Percepts } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';

const close = (a: number, b: number, eps = 1e-12) => Math.abs(a - b) <= eps;
/** The first class of the catalogue of kind `kind`, as a cue. */
function aCue(kind: number): number {
  for (let c = 0; c < PERCEIVED_CLASSES.length; c++) if (classKind(c) === kind) return cue(CueKind.CLASS, c);
  throw new Error(`no class of kind ${kind}`);
}
const WATER = aCue(ClassKind.WATER);
const BERRY = PLANT_SPECIES.findIndex((s) => s.name === 'berry');
const PLANT = cue(CueKind.CLASS, plantClass(BERRY, PlantLook.BEARING));
const IN_LEAF = cue(CueKind.CLASS, plantClass(BERRY, PlantLook.LEAF));
const BARE = cue(CueKind.CLASS, plantClass(BERRY, PlantLook.BARE));
const TUBER = cue(CueKind.CLASS, plantClass(PLANT_SPECIES.findIndex((s) => s.name === 'tuber'), PlantLook.LEAF));
const CARCASS = aCue(ClassKind.CARCASS);
const FOOD = aCue(ClassKind.FOOD);

test('the dial is the 27th on the genome, floored at its neutral 0, every number sucklingPull\'s', () => {
  const g = GENE_DIALS[DialIndex.SWALLOWING_PULL];
  assert.equal(DialIndex.SWALLOWING_PULL, 26);
  assert.equal(g.dial, SWALLOWING_PULL);
  assert.equal(GENE_DIALS[DialIndex.NEED_CONTEXT].dial, NEED_CONTEXT, 'the dials before it keep their places');
  const like = GENE_DIALS[DialIndex.SUCKLING_PULL];
  assert.equal(like.dial, SUCKLING_PULL);
  const numbers = (x: typeof g) => [x.dial.min, x.dial.max, x.dial.neutral, x.foundersFrom, x.foundersTo, x.noiseSd, x.mutationSd];
  assert.deepEqual(numbers(g), numbers(like));
  assert.equal(g.dial.min, g.dial.neutral, 'floored at neutral: it can only be a pull, and can be none');
  assert.equal(GENETICS_COLUMNS.swallowingPull.name, 'swallowingPull');
  assert.equal(MIND_DIAL_DEFAULTS.swallowingPull, 0, 'a mind without a genome feels no pull');
});

test('the term: within reach, water gains by thirst and every food by hunger, the dial × need²; nothing else gains anything', () => {
  const cands = new Candidates();
  const place = cue(CueKind.PLACE, 12);
  const fill = () => {
    cands.n = 0;
    cands.add(Act.CONSUME, WATER, PerceptSource.CELL, 5, 0, 0, 0); // the water it stands in
    cands.add(Act.CONSUME, PLANT, PerceptSource.CELL, 5, 0, 0, 0); // a bush bearing in the cell it stands in
    cands.add(Act.CONSUME, CARCASS, PerceptSource.OBJECT, 6, 0, 0, ACTS.reachM); // a carcass a step away
    cands.add(Act.CONSUME, FOOD, PerceptSource.OBJECT, 7, 0, 0, 0); // a portion held
    cands.add(Act.CONSUME, WATER, PerceptSource.CELL, 8, 0, 0, ACTS.reachM + 0.1); // just out of reach
    cands.add(Act.CONSUME, cue(CueKind.INDIVIDUAL, 9), PerceptSource.AGENT, 9, 0, 0, 0); // a person
    cands.add(Act.PICK_UP, PLANT, PerceptSource.CELL, 5, 0, 0, 0);
    cands.add(Act.APPROACH, WATER, PerceptSource.CELL, 5, 0, 0, 0);
    cands.add(Act.CONSUME, WATER, PerceptSource.CELL, 5, 0, 0, 0, place); // remembered, and it stands there
    cands.add(Act.REST, SELF_CUE, 0, 0, 0, 0, 0);
    for (const c of [IN_LEAF, BARE, TUBER]) cands.add(Act.CONSUME, c, PerceptSource.CELL, 5, 0, 0, 0); // plants with nothing in sight to eat
  };
  // [dial, hunger, thirst] → what water at hand gains, what each food at hand gains.
  const cases: [number, number, number, number, number][] = [
    [1.5, 0.6, 0.4, 1.5 * 0.16, 1.5 * 0.36],
    [1, 0, 0.7, 0.49, 0],
    [1, 0.7, 0, 0, 0.49],
    [0, 0.6, 0.6, 0, 0],
    [1.5, 0, 0, 0, 0],
    [-1, 0.6, 0.6, 0, 0],
  ];
  for (const [dial, hunger, thirst, wet, solid] of cases) {
    fill();
    swallowingTerm(cands, dial, hunger, thirst);
    const said = `dial ${dial}, hunger ${hunger}, thirst ${thirst}`;
    assert.ok(close(cands.innate[0], wet), `${said}: water ${cands.innate[0]}`);
    for (const i of [1, 2, 3]) assert.ok(close(cands.innate[i], solid), `${said}: food, candidate ${i}: ${cands.innate[i]}`);
    for (let i = 4; i < cands.n; i++) assert.equal(cands.innate[i], 0, `${said}: candidate ${i}`);
  }
  // The two pulls never fall on the same candidate, and each adds to whatever else set the term.
  fill();
  cands.innate[0] = 0.1;
  swallowingTerm(cands, 1, 0.5, 0.5);
  sucklingTerm(cands, 1, 0.5);
  assert.ok(close(cands.innate[0], 0.35));
  assert.ok(close(cands.innate[5], 0.25), 'the person by sucklingPull alone');
});

test('in choice: a thirsty blank mind drinks and a hungry one eats; a sated one is hardly moved', () => {
  const cands = new Candidates();
  const scratch = new Float64Array(CHANNELS + 2);
  const rng = new Uint32Array([5, 6, 7, 8]);
  const draw = (hunger: number, thirst: number) => {
    const drives = new Float64Array(CHANNELS);
    drives[Channel.HUNGER] = hunger;
    drives[Channel.THIRST] = thirst;
    const took = [0, 0, 0, 0];
    for (let n = 0; n < 2000; n++) {
      cands.n = 0;
      cands.add(Act.CONSUME, WATER, PerceptSource.CELL, 5, 0, 0, 0);
      cands.add(Act.CONSUME, PLANT, PerceptSource.CELL, 5, 0, 0, 0);
      cands.add(Act.REST, SELF_CUE, 0, 0, 0, 0, 0);
      cands.add(Act.EXPLORE, SELF_CUE, 0, 0, 0, 0, 0);
      swallowingTerm(cands, 1, hunger, thirst);
      took[choose(cands, BLANK_PREDICTOR, drives, 0, scratch, rng, 0)]++;
    }
    return took;
  };
  assert.deepEqual(draw(0, 0.7), [2000, 0, 0, 0], 'thirsty: it drinks');
  assert.deepEqual(draw(0.7, 0), [0, 2000, 0, 0], 'hungry: it eats');
  assert.ok(draw(0.4, 0.6)[0] > 1990, 'the greater need pulls harder');
  const sated = draw(0.02, 0.01);
  assert.ok(sated[2] + sated[3] > 800, `a sated body rests or walks as often as before (${sated})`);
});

test('of every class there is, the ones that show food are plants bearing, carcasses and portions', () => {
  for (let c = 0; c < PERCEIVED_CLASSES.length; c++) {
    const name = PERCEIVED_CLASSES[c].name;
    const expected = /, bearing$|^carcass$|, a portion$|^meat, a piece$/.test(name);
    assert.equal(showsFood(c), expected, name);
    if (classKind(c) === ClassKind.PLANT && showsFood(c)) assert.equal(c, plantClass(classWhat(c), PlantLook.BEARING), name);
  }
});

test('a young body against someone: that body is at its mouth, not the ground', () => {
  const look = new Percepts();
  const add = (source: number, dist: number) => {
    const n = look.n++;
    look.source[n] = source;
    look.dist[n] = dist;
  };
  add(PerceptSource.CELL, 0);
  assert.equal(againstSomeone(look), false, 'the ground is no one');
  add(PerceptSource.AGENT, 0.5);
  assert.equal(againstSomeone(look), false, 'someone near, but not against it');
  add(PerceptSource.AGENT, ACTS.touchM);
  assert.equal(againstSomeone(look), true);
});

/** Thirty founders for `days` in a small world, the mind built with `options`; `set` puts every body's dial at a value each tick. */
function founders(options: MindOptions, days: number, set?: number, watch?: (m: Memory) => Memory) {
  const setDial = defineSystem({
    name: 'fixture.swallowingDial',
    create: (sim) => () => {
      const agents = sim.state.agents;
      const d = agents.column<Float64Array>(GENETICS_COLUMNS.swallowingPull.name).data;
      for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) d[s] = set!;
    },
  });
  const raw = JSON.parse(JSON.stringify(defaultConfig(48)));
  raw.world.widthCells = 64;
  raw.world.heightCells = 64;
  raw.founders = { count: 30, radiusM: 400 };
  const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((sim) => (watch ? watch(createMemory(sim)) : createMemory(sim)), options) : s));
  if (set !== undefined) pipeline.splice(pipeline.findIndex((s) => s.name === 'mind'), 0, setDial);
  const sim = createSim(validateConfig(raw), pipeline);
  stepSim(sim, days * sim.config.time.ticksPerDay);
  return sim;
}

test('founders in the real pipeline: deterministic; it changes the run; at every dial 0 the same run as the ablation', () => {
  const on = hashSim(founders({}, 2));
  assert.equal(hashSim(founders({}, 2)), on, 'deterministic');
  assert.notEqual(hashSim(founders({ swallowingPull: false }, 2)), on, 'the pull left out differs');
  assert.equal(hashSim(founders({}, 2, 0)), hashSim(founders({ swallowingPull: false }, 2, 0)), 'at 0 on every body, the ablation');
});

test('a hungry founder with food in sight at hand eats it; without the pull it mostly does not', () => {
  // Choices made at a hunger of 0.5 or more with food in sight within 2 m, in the first two days, and how many ate it.
  const share = (pull: boolean) => {
    let sim: ReturnType<typeof founders>;
    const open = new Set<number>();
    let [n, took] = [0, 0];
    const watch = (m: Memory): Memory => {
      const own = Object.create(m) as Memory;
      own.recall = (slot, look, cands, drives, offset) => {
        m.recall!(slot, look, cands, drives, offset);
        if (drives[offset + Channel.HUNGER] < 0.5) return;
        for (let i = 0; i < cands.n; i++) if (cands.act[i] === Act.CONSUME && cands.source[i] !== PerceptSource.AGENT && showsFood(cuePayload(cands.cue[i])) && cands.place[i] === 0 && cands.dist[i] <= ACTS.reachM) open.add(slot);
      };
      return own;
    };
    const raw = JSON.parse(JSON.stringify(defaultConfig(48)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    raw.founders = { count: 30, radiusM: 400 };
    sim = createSim(validateConfig(raw), SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((x) => watch(createMemory(x)), { swallowingPull: pull }) : s)));
    const agents = sim.state.agents;
    for (let t = 0; t < 2 * sim.config.time.ticksPerDay; t++) {
      open.clear();
      stepSim(sim, 1);
      const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      const on = agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
      for (const s of open) {
        if (agents.alive.data[s] !== 1) continue;
        n++;
        if (kind[s] === Act.CONSUME && cueKind(on[s]) === CueKind.CLASS && showsFood(cuePayload(on[s]))) took++;
      }
    }
    return { n, share: took / n };
  };
  const [with_, without] = [share(true), share(false)];
  assert.ok(with_.n > 50 && without.n > 50, `choices: ${with_.n}, ${without.n}`);
  assert.ok(with_.share > 0.5, `taken with the pull: ${with_.share.toFixed(3)}`);
  assert.ok(without.share < 0.5 * with_.share, `without it: ${without.share.toFixed(3)}`);
});
