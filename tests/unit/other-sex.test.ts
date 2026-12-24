// The other-sex dial (docs/DESIGN.md §5.16, the owner's answer to Q20, D-092): otherSexBias is on the genome,
// floored at its neutral 0 and drawn for founders from 0 up; at a choice, mate on a person the look names and
// shows as the other sex gains the dial × the mating channel² on its innate term, added to the aversion's, and
// nothing else gains anything; with every body's dial at 0 the term changes nothing, and `otherSex: false`
// leaves it out.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { DialIndex, GENETICS_COLUMNS, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { BODY_COLUMNS, Sex } from '../../src/sim/body/metabolism.ts';
import { Act, ActTally } from '../../src/sim/mind/acts.ts';
import { BLANK_PREDICTOR, Candidates, choose } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { CLASS, CueKind, cue } from '../../src/sim/mind/cues.ts';
import { MIND_DIAL_DEFAULTS, OTHER_SEX_BIAS } from '../../src/sim/mind/dials.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { mindSystem, otherSexTerm } from '../../src/sim/mind/mind.ts';
import { Looks, PerceptSource, Percepts } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';

const WOMAN = 201;
const MAN = 202;
const SHAPE = 203;
const ABSENT = 999;

/** A look naming a woman and a man and seeing a third person only as a shape. */
function aLook(): Percepts {
  const look = new Percepts();
  look.push(cue(CueKind.INDIVIDUAL, WOMAN), 3, 0, 0, WOMAN, PerceptSource.AGENT);
  look.looks[0] = Looks.FEMALE;
  look.push(cue(CueKind.INDIVIDUAL, MAN), 4, 0, 0, MAN, PerceptSource.AGENT);
  look.looks[1] = 0;
  look.push(cue(CueKind.CLASS, CLASS.figure), 400, 0, 0, SHAPE, PerceptSource.AGENT);
  return look;
}

/** Mate on the woman, the man, the shape and someone not in the look; touch on the woman. */
function fill(cands: Candidates): void {
  cands.n = 0;
  cands.add(Act.MATE, cue(CueKind.INDIVIDUAL, WOMAN), PerceptSource.AGENT, WOMAN, 0, 0, 3);
  cands.add(Act.MATE, cue(CueKind.INDIVIDUAL, MAN), PerceptSource.AGENT, MAN, 0, 0, 4);
  cands.add(Act.MATE, cue(CueKind.CLASS, CLASS.figure), PerceptSource.AGENT, SHAPE, 0, 0, 400);
  cands.add(Act.MATE, cue(CueKind.INDIVIDUAL, ABSENT), PerceptSource.AGENT, ABSENT, 0, 0, 5);
  cands.add(Act.TOUCH, cue(CueKind.INDIVIDUAL, WOMAN), PerceptSource.AGENT, WOMAN, 0, 0, 3);
}

test('otherSexBias is on the genome, floored at its neutral 0, drawn for founders from 0 up, appended after imitationPull', () => {
  const gd = GENE_DIALS[DialIndex.OTHER_SEX_BIAS];
  assert.equal(gd.dial, OTHER_SEX_BIAS);
  assert.equal(gd.dial.name, 'otherSexBias');
  assert.equal(gd.dial.min, 0, 'mutation is clamped at 0: a lineage can reach it');
  assert.equal(gd.dial.max, 4);
  assert.equal(gd.dial.neutral, 0);
  assert.equal(gd.foundersFrom, 0);
  assert.equal(gd.foundersTo, 2);
  assert.equal(DialIndex.OTHER_SEX_BIAS, DialIndex.IMITATION_PULL + 1, 'appended after the 18th (4.4d appends two after it)');
  assert.equal(GENETICS_COLUMNS.otherSexBias.name, 'otherSexBias');
  assert.equal(MIND_DIAL_DEFAULTS.otherSexBias, 0);
});

test('the term: mate on a named person of the other sex gains the dial × the channel², and nothing else gains anything', () => {
  const look = aLook();
  const cands = new Candidates();
  // A man: the woman is the other sex.
  fill(cands);
  otherSexTerm(look, false, cands, 1.5, 0.6);
  assert.ok(Math.abs(cands.innate[0] - 1.5 * 0.36) < 1e-12, 'mate on the woman');
  assert.equal(cands.innate[1], 0, 'mate on a man: his own sex');
  assert.equal(cands.innate[2], 0, 'a shape shows no sex');
  assert.equal(cands.innate[3], 0, 'someone the look does not name');
  assert.equal(cands.innate[4], 0, 'touch');
  // A woman: the man is the other sex.
  fill(cands);
  otherSexTerm(look, true, cands, 1.5, 0.6);
  assert.equal(cands.innate[0], 0, 'mate on a woman: her own sex');
  assert.ok(Math.abs(cands.innate[1] - 1.5 * 0.36) < 1e-12, 'mate on the man');
  for (const i of [2, 3, 4]) assert.equal(cands.innate[i], 0);
  // Nothing at a dial of 0 or a channel of 0.
  for (const [dial, m] of [[0, 0.6], [1.5, 0], [0, 0]]) {
    fill(cands);
    otherSexTerm(look, false, cands, dial, m);
    for (let i = 0; i < cands.n; i++) assert.equal(cands.innate[i], 0, `dial ${dial}, channel ${m}, candidate ${i}`);
  }
  // It adds to what the aversion set (a co-reared person of the other sex).
  fill(cands);
  cands.innate[0] = -0.2;
  otherSexTerm(look, false, cands, 1, 0.5);
  assert.ok(Math.abs(cands.innate[0] - (-0.2 + 0.25)) < 1e-12);
});

test('in choice the term draws mate toward the other sex, and at 0 both are drawn alike', () => {
  const look = aLook();
  const drives = new Float64Array(CHANNELS);
  drives[Channel.MATING] = 0.5;
  const scratch = new Float64Array(CHANNELS + 2);
  const rng = new Uint32Array([5, 6, 7, 8]);
  const cands = new Candidates();
  const draw = (dial: number) => {
    let woman = 0;
    for (let n = 0; n < 2000; n++) {
      cands.n = 0;
      cands.add(Act.MATE, cue(CueKind.INDIVIDUAL, WOMAN), PerceptSource.AGENT, WOMAN, 0, 0, 3);
      cands.add(Act.MATE, cue(CueKind.INDIVIDUAL, MAN), PerceptSource.AGENT, MAN, 0, 0, 3);
      otherSexTerm(look, false, cands, dial, drives[Channel.MATING]);
      if (choose(cands, BLANK_PREDICTOR, drives, 0, scratch, rng, 0) === 0) woman++;
    }
    return woman;
  };
  // At the default temperature 0.01, a term of 1 × 0.25 is 25 in log-odds: the man is never drawn.
  assert.equal(draw(1), 2000);
  // A term of 0.002 × 0.25 is 0.05 in log-odds: about 51 in 100.
  const slight = draw(0.002);
  assert.ok(slight > 900 && slight < 1200, `${slight} of 2000`);
  const none = draw(0);
  assert.ok(none > 850 && none < 1150, `${none} of 2000`);
});

test('founders in the real pipeline: dials from 0 up; the term deterministic; at every dial 0 the same run as the term left out', () => {
  // Sets every body's dial to 0 after the founders are placed and before minds choose (a test fixture only).
  const zeroDials = defineSystem({
    name: 'fixture.otherSexZero',
    create: (sim) => () => {
      const agents = sim.state.agents;
      const d = agents.column<Float64Array>(GENETICS_COLUMNS.otherSexBias.name).data;
      for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) d[s] = 0;
    },
  });
  const run = (otherSex: boolean, zero: boolean) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(48)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    raw.founders = { count: 30, radiusM: 400 };
    const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { otherSex }) : s));
    if (zero) pipeline.splice(pipeline.findIndex((s) => s.name === 'founders') + 1, 0, zeroDials);
    const sim = createSim(validateConfig(raw), pipeline);
    stepSim(sim, 3 * sim.config.time.ticksPerDay);
    return sim;
  };
  const on = run(true, false);
  const tally = on.state.parts.find((p) => p.name === 'mind.acts')!.readings!() as Float64Array;
  assert.ok(tally[ActTally.BEGUN + Act.MATE] > 0, 'mate begun');

  // Founders' dials: within the range, spread from near 0 to near 2.
  const agents = on.state.agents;
  const dial = agents.column<Float64Array>(GENETICS_COLUMNS.otherSexBias.name).data;
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  let n = 0;
  let sum = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (let s = 0; s < agents.highWater; s++) {
    if (sex[s] === Sex.NONE) continue;
    n++;
    sum += dial[s];
    lo = Math.min(lo, dial[s]);
    hi = Math.max(hi, dial[s]);
  }
  assert.ok(n > 0);
  assert.ok(lo >= 0 && hi <= 2.4, `dials ${lo}..${hi}`);
  assert.ok(sum / n > 0.6 && sum / n < 1.4, `mean ${sum / n}`);

  assert.equal(hashSim(run(true, false)), hashSim(on), 'deterministic');
  assert.notEqual(hashSim(run(false, false)), hashSim(on), 'the term changed the run');
  assert.equal(hashSim(run(true, true)), hashSim(run(false, true)), 'at every dial 0 the term changes nothing');
});
