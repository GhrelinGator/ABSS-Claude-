// Need speeds up learning (docs/DESIGN.md §4.19, the owner's answer to Q23, D-106): after an act, its outcome
// counts as 1 + needGain × s times as reliable, s the highest start level among the drives whose relief was worth
// more than 0.01; the outcome noise R is divided by that. Every channel alike. No gain passes 1 and the keys never
// move past the outcome; at weight 1 the update is the one before; with the dial at 0 on every body the real
// pipeline runs the same as with the ablation, and with founders' dials it runs differently.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { DialIndex, GENETICS_COLUMNS, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { Act } from '../../src/sim/mind/acts.ts';
import { CueKind, cue } from '../../src/sim/mind/cues.ts';
import { MIND_DIAL_DEFAULTS, NEED_GAIN } from '../../src/sim/mind/dials.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ENTRY_LENGTH, MEMORY, createMemory, keyOf, needWeight } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { spawnWithBody } from '../fixtures/bodies.ts';

const drives = (set: Partial<Record<number, number>>) => {
  const d = new Float64Array(CHANNELS);
  for (const [ch, v] of Object.entries(set)) d[Number(ch)] = v!;
  return d;
};

test('needWeight: 1 + dial × the highest level among the drives eased by a relief worth remembering', () => {
  const d0 = drives({ [Channel.HUNGER]: 0.5, [Channel.THIRST]: 0.2, [Channel.PAIN]: 0.9 });
  // Eating: hunger falls by 0.075 (worth 0.25 − 0.425² = 0.069), pain unchanged.
  const eat = drives({ [Channel.HUNGER]: -0.075 });
  assert.equal(needWeight(d0, 0, eat, 0, 0), 1, 'dial 0: weight 1');
  assert.equal(needWeight(d0, 0, eat, 0, 2), 1 + 2 * 0.5);
  // The strongest drive present (pain 0.9) was not eased, so it does not count.
  assert.equal(needWeight(d0, 0, drives({ [Channel.THIRST]: -0.1 }), 0, 2), 1 + 2 * 0.2, 'thirst eased: its level');
  // Two eased: the higher level.
  assert.equal(needWeight(d0, 0, drives({ [Channel.THIRST]: -0.1, [Channel.PAIN]: -0.05 }), 0, 2), 1 + 2 * 0.9);
  // A relief worth no more than the least remembered does not count (0.2² − 0.19² = 0.0039).
  assert.equal(needWeight(d0, 0, drives({ [Channel.THIRST]: -0.01 }), 0, 2), 1, 'a trivial relief');
  assert.ok(0.2 * 0.2 - 0.19 * 0.19 < MEMORY.rememberAbove);
  // Harm alone eases nothing.
  assert.equal(needWeight(d0, 0, drives({ [Channel.PAIN]: 0.05, [Channel.FATIGUE]: 0.1 }), 0, 4), 1, 'harm: weight 1');
  // Every channel alike: mating, separation, cold.
  for (const ch of [Channel.COLD, Channel.MATING, Channel.SEPARATION, Channel.FATIGUE]) {
    const d = drives({ [ch]: 0.6 });
    assert.equal(needWeight(d, 0, drives({ [ch]: -0.6 }), 0, 3), 1 + 3 * 0.6, `channel ${ch}`);
  }
  // Offsets are read.
  const big = new Float64Array(3 * CHANNELS);
  big.set(d0, CHANNELS);
  const o = new Float64Array(2 * CHANNELS);
  o.set(eat, CHANNELS);
  assert.equal(needWeight(big, CHANNELS, o, CHANNELS, 2), 2);
});

function oneMind(): { sim: Sim; mem: Memory; slot: number } {
  const raw = JSON.parse(JSON.stringify(defaultConfig(3)));
  raw.world.widthCells = 24;
  raw.world.heightCells = 24;
  raw.world.circumscription = 0.2;
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  const slot = spawnWithBody(sim, 1000, 1000);
  for (const [name, v] of Object.entries(MIND_DIAL_DEFAULTS)) sim.state.agents.column<Float64Array>(name).data[slot] = v;
  const mem = createMemory(sim);
  mem.refresh();
  return { sim, mem, slot };
}

test('the update at weight m: every gain v ÷ (Σv + R ÷ m), never past the outcome; weight 1 is the update before', () => {
  const T = cue(CueKind.CLASS, 5);
  const L = cue(CueKind.LIGHT, 2);
  const ks = () => Uint32Array.from([keyOf(T, Act.CONSUME), keyOf(L, Act.CONSUME)]);
  const o = drives({ [Channel.HUNGER]: -0.4 });
  const e = new Float64Array(ENTRY_LENGTH);
  const v = MEMORY.priorVariance; // learningRate 1
  const vc = v * MEMORY.contextShare;
  const R = MEMORY.outcomeNoise;
  const results = new Map<number, { t: number; c: number; vt: number }>();
  for (const m of [1, 3, 1e9]) {
    const { mem, slot } = oneMind();
    mem.update(slot, ks(), 2, o, 10, 0, undefined, 0, m);
    mem.entry(slot, keyOf(T, Act.CONSUME), e);
    const t = e[Channel.HUNGER];
    const vt = e[2 * CHANNELS];
    mem.entry(slot, keyOf(L, Act.CONSUME), e);
    const c = e[Channel.HUNGER];
    results.set(m, { t, c, vt });
    const denom = v + vc + R / m;
    assert.ok(Math.abs(t - (-0.4 * v) / denom) < 1e-6, `m ${m}: thing ${t}`);
    assert.ok(Math.abs(c - (-0.4 * vc) / denom) < 1e-6, `m ${m}: context ${c}`);
    // Stored as 32-bit floats, so to within their rounding.
    assert.ok(t + c >= -0.4 - 1e-6, `m ${m}: the keys never pass the outcome (${t + c})`);
    assert.ok(Math.abs(vt - v * (1 - v / denom)) < 1e-6, `m ${m}: variance v(1 − g)`);
  }
  assert.ok(results.get(3)!.t < results.get(1)!.t, 'need moves the thing further');
  assert.ok(results.get(3)!.vt < results.get(1)!.vt, 'and leaves it more settled');
  // Weight 1, given or not, is the same update to the bit.
  const a = oneMind();
  const b = oneMind();
  a.mem.update(a.slot, ks(), 2, o, 10);
  b.mem.update(b.slot, ks(), 2, o, 10, 0, undefined, 0, 1);
  const ea = new Float64Array(ENTRY_LENGTH);
  const eb = new Float64Array(ENTRY_LENGTH);
  for (const k of ks()) {
    a.mem.entry(a.slot, k, ea);
    b.mem.entry(b.slot, k, eb);
    assert.deepEqual(Array.from(ea), Array.from(eb));
  }
  assert.deepEqual(Array.from(a.mem.residual), Array.from(b.mem.residual));
});

test('the dial on the genome: floored at 0, founders drawn from 0 up', () => {
  const g = GENE_DIALS.find((x) => x.dial === NEED_GAIN)!;
  assert.ok(g, 'on the genome');
  assert.equal(GENE_DIALS[DialIndex.NEED_GAIN].dial, NEED_GAIN, 'appended after the birth dispositions (5.2 appended coining after it)');
  assert.equal(DialIndex.NEED_GAIN, DialIndex.BIRTH_BOND_GAIN + 1);
  assert.equal(NEED_GAIN.min, 0);
  assert.equal(NEED_GAIN.neutral, 0, 'evolvable to the value at which it does nothing');
  assert.equal(g.foundersFrom, 0);
  assert.equal(MIND_DIAL_DEFAULTS.needGain, 0, 'a mind without a genome is as before');
});

test('founders in the real pipeline: dials from 0 up; deterministic; changes the run; at every dial 0 the same run as the ablation', () => {
  // Sets every body's dial to 0 after the founders are placed and before any act ends (a test fixture only).
  const zero = defineSystem({
    name: 'fixture.needGainZero',
    create: (sim) => () => {
      const agents = sim.state.agents;
      const d = agents.column<Float64Array>(GENETICS_COLUMNS.needGain.name).data;
      for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) d[s] = 0;
    },
  });
  const run = (needGain: boolean, zeroed: boolean) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(48)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    // 30 founders since 5.4 (D-122): its two dials shifted the draws, and 20 left 10 alive at day 2, under the bar below.
    raw.founders = { count: 30, radiusM: 400 };
    const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((sim) => createMemory(sim, { needGain })) : s));
    if (zeroed) pipeline.splice(pipeline.findIndex((s) => s.name === 'founders') + 1, 0, zero);
    const sim = createSim(validateConfig(raw), pipeline);
    stepSim(sim, 2 * sim.config.time.ticksPerDay);
    return sim;
  };
  const on = run(true, false);
  const agents = on.state.agents;
  const d = agents.column<Float64Array>(GENETICS_COLUMNS.needGain.name).data;
  const vals: number[] = [];
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) vals.push(d[s]);
  assert.ok(vals.length > 10, 'founders alive');
  assert.ok(vals.every((x) => x >= 0 && x <= NEED_GAIN.max), 'within the range');
  assert.ok(Math.min(...vals) < 1.5 && Math.max(...vals) > 2.5, `spread from near 0 up: ${Math.min(...vals).toFixed(2)}–${Math.max(...vals).toFixed(2)}`);
  assert.equal(hashSim(run(true, false)), hashSim(on), 'deterministic');
  assert.notEqual(hashSim(run(false, false)), hashSim(on), 'the weight changed the run');
  assert.equal(hashSim(run(true, true)), hashSim(run(false, true)), 'at every dial 0 the weight changes nothing');
});
