// What an act did to a pressing drive is learned apart (docs/DESIGN.md §4.20, the owner's answer to Q29, D-133): for hunger
// and for thirst, at a third of its range or more as an act began, a compound key of (drive, level, target; act) learns and
// predicts that drive alone, made only when what the act did to it was a salient surprise. One deep drink after many sips teaches a
// parched mind what a drink does, and leaves what it expects of a sip. The higher level holds the lower, so what was learned
// when thirsty is known when thirstier. With the dial at 0 on every body, or the ablation, the real pipeline runs as before.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { DialIndex, GENETICS_COLUMNS, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { Act } from '../../src/sim/mind/acts.ts';
import { Candidates, PREDICTION_LENGTH } from '../../src/sim/mind/choice.ts';
import { CueKind, NEED_LEVEL, SELF_CUE, cue, isNeedOn, needLevel, needOnCue, touchCue, touchOnCue } from '../../src/sim/mind/cues.ts';
import { MIND_DIAL_DEFAULTS, NEED_CONTEXT } from '../../src/sim/mind/dials.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ENTRY_LENGTH, MEMORY, MEMORY_COLUMNS, actOfKey, createMemory, cueOfKey, keyOf } from '../../src/sim/mind/memory.ts';
import type { Memory, MemoryOptions } from '../../src/sim/mind/memory.ts';
import { Percepts } from '../../src/sim/mind/perception.ts';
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
const WATER = cue(CueKind.CLASS, 5);
const FOOD = cue(CueKind.CLASS, 6);
const LIGHT = cue(CueKind.LIGHT, 2);
const drink = keyOf(WATER, Act.CONSUME);
const deep = (ch: number, level: number, target = WATER, act: number = Act.CONSUME) => keyOf(needOnCue(ch, level, target), act);

function oneMind(needContext = 1, options: MemoryOptions = {}): { sim: Sim; mem: Memory; slot: number } {
  const raw = JSON.parse(JSON.stringify(defaultConfig(3)));
  raw.world.widthCells = 24;
  raw.world.heightCells = 24;
  raw.world.circumscription = 0.2;
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  const slot = spawnWithBody(sim, 1000, 1000);
  for (const [name, v] of Object.entries({ ...MIND_DIAL_DEFAULTS, needContext })) sim.state.agents.column<Float64Array>(name).data[slot] = v;
  sim.state.agents.column<Uint8Array>(GENETICS_COLUMNS.genomeFormed.name).data[slot] = 1;
  const mem = createMemory(sim, options);
  mem.refresh();
  mem.readDials(slot);
  return { sim, mem, slot };
}

/** An act on water by a body at thirst `d` that takes all of it away. */
function sip(mem: Memory, slot: number, d: number, tick: number): void {
  mem.update(slot, Uint32Array.from([drink, keyOf(LIGHT, Act.CONSUME)]), 2, drives({ [Channel.THIRST]: -d }), tick, 0, drives({ [Channel.THIRST]: d }), 0);
}

/** What the mind predicts an act on `target` does to every drive, felt as `d`. */
function predictAt(sim: Sim, mem: Memory, slot: number, d: Float64Array, target = WATER, act: number = Act.CONSUME): Float64Array {
  const look = new Percepts();
  look.light = LIGHT;
  look.dayLength = cue(CueKind.DAY_LENGTH, 1);
  look.warmth = cue(CueKind.WARMTH, 1);
  look.place = cue(CueKind.PLACE, 3);
  mem.recall(slot, look, new Candidates(), d, 0);
  mem.begin(slot, look);
  const out = new Float64Array(PREDICTION_LENGTH);
  mem.predict(target, act, 0, out);
  assert.equal(sim.state.agents.alive.data[slot], 1);
  return out;
}

const e = new Float64Array(ENTRY_LENGTH);

test('levels and packing: from a third of a drive and from two; every drive, level and kind of target distinct; none meets a touch compound', () => {
  assert.deepEqual([0, 0.3333, 1 / 3, 0.5, 0.6666, 2 / 3, 1].map(needLevel), [-1, -1, 0, 0, 0, 1, 1]);
  const seen = new Set<number>();
  let n = 0;
  for (let ch = 0; ch < CHANNELS; ch++) {
    for (const level of [NEED_LEVEL.PRESSING, NEED_LEVEL.HARD]) {
      for (const target of [WATER, FOOD, cue(CueKind.INDIVIDUAL, 5), cue(CueKind.INDIVIDUAL, 131071), cue(CueKind.PLACE, 5), SELF_CUE]) {
        const c = needOnCue(ch, level, target);
        assert.ok(isNeedOn(c), 'told from every other cue');
        for (const act of [Act.CONSUME, Act.MATE, Act.SIGNAL]) {
          const k = keyOf(c, act);
          assert.equal(cueOfKey(k), c, 'a key gives its cue back');
          assert.equal(actOfKey(k), act);
          seen.add(k);
          n++;
        }
      }
    }
  }
  assert.equal(seen.size, n, 'no two alike');
  assert.equal(needOnCue(1, 0, cue(CueKind.INDIVIDUAL, 131072)), 0, 'a number that does not fit is left out');
  assert.equal(needOnCue(1, 0, LIGHT), 0, 'context is never acted on');
  for (const c of [touchOnCue(touchCue(255), cue(CueKind.CLASS, 255)), WATER, LIGHT, SELF_CUE]) assert.ok(!isNeedOn(c));
});

test('ten sips, then one deep drink: parched it expects a deep drink, hardly thirsty a sip; without the dial it learns neither apart', () => {
  const learned = (needContext: number, options: MemoryOptions = {}) => {
    const m = oneMind(needContext, options);
    let tick = 1;
    for (let i = 0; i < 10; i++) sip(m.mem, m.slot, 0.05, (tick += 6));
    const before = predictAt(m.sim, m.mem, m.slot, drives({ [Channel.THIRST]: 0.7 }))[Channel.THIRST];
    sip(m.mem, m.slot, 0.7, (tick += 6));
    m.sim.state.tick = tick;
    return {
      before,
      parched: predictAt(m.sim, m.mem, m.slot, drives({ [Channel.THIRST]: 0.7 }))[Channel.THIRST],
      middling: predictAt(m.sim, m.mem, m.slot, drives({ [Channel.THIRST]: 0.5 }))[Channel.THIRST],
      slight: predictAt(m.sim, m.mem, m.slot, drives({ [Channel.THIRST]: 0.05 }))[Channel.THIRST],
      held: m.mem.entry(m.slot, deep(Channel.THIRST, NEED_LEVEL.PRESSING), e),
      hard: m.mem.entry(m.slot, deep(Channel.THIRST, NEED_LEVEL.HARD), e),
    };
  };
  const on = learned(1);
  const off = learned(0);
  const ablated = learned(1, { needContext: false });
  assert.ok(Math.abs(on.before + 0.05) < 0.02, `before the deep drink it expects a sip: ${on.before.toFixed(3)}`);
  assert.ok(on.parched < -0.55, `after it, parched: ${on.parched.toFixed(3)}`);
  assert.ok(on.slight > -0.2, `hardly thirsty: ${on.slight.toFixed(3)}`);
  assert.equal(on.middling, on.parched, 'what a drink did at 0.7 is known at 0.5: the lowest level pressed is the one made');
  assert.ok(on.held && !on.hard && !off.held && !ablated.held);
  assert.ok(off.parched === off.slight, 'without the dial the level makes no difference');
  assert.ok(on.parched < off.parched - 0.15, `the dial off predicts ${off.parched.toFixed(3)}`);
  assert.deepEqual(off, ablated, 'the dial at 0 is the ablation, to the bit');
});

test('the higher level holds the lower: learned when thirsty, known when thirstier, and a further surprise there is kept apart again', () => {
  const m = oneMind(1);
  let tick = 1;
  for (let i = 0; i < 10; i++) sip(m.mem, m.slot, 0.05, (tick += 6));
  // Two drinks at 0.4 that took all of it, and nothing yet at two thirds or over.
  for (let i = 0; i < 2; i++) sip(m.mem, m.slot, 0.4, (tick += 6));
  m.sim.state.tick = tick;
  const at = (d: number) => predictAt(m.sim, m.mem, m.slot, drives({ [Channel.THIRST]: d }))[Channel.THIRST];
  assert.ok(at(0.4) < -0.3, `thirsty: ${at(0.4).toFixed(3)}`);
  assert.equal(at(0.9), at(0.4), 'never met at 0.9, it expects there what it learned at 0.4');
  assert.equal(m.mem.entry(m.slot, deep(Channel.THIRST, NEED_LEVEL.HARD), e), false);
  // One drink at 0.9: still a surprise, so the higher level is made, and both share it.
  const before = at(0.4);
  sip(m.mem, m.slot, 0.9, (tick += 6));
  m.sim.state.tick = tick;
  assert.ok(m.mem.entry(m.slot, deep(Channel.THIRST, NEED_LEVEL.HARD), e));
  assert.ok(at(0.9) < before - 0.25, `parched: ${at(0.9).toFixed(3)} against ${before.toFixed(3)}`);
  assert.ok(at(0.4) > at(0.9) + 0.15, `and thirsty it expects less: ${at(0.4).toFixed(3)}`);
  assert.ok(at(0.9) > -1, 'the keys together never pass the outcome');
});

test('a compound speaks for its own drive; the others, and the common keys’ variances, are as in the ablation', () => {
  const o = drives({ [Channel.THIRST]: -0.6, [Channel.HUNGER]: -0.1, [Channel.FATIGUE]: 0.04 });
  const start = drives({ [Channel.THIRST]: 0.7, [Channel.HUNGER]: 0.2, [Channel.FATIGUE]: 0.1 });
  const keys = Uint32Array.from([drink, keyOf(LIGHT, Act.CONSUME)]);
  const a = oneMind(1);
  const b = oneMind(1, { needContext: false });
  for (const m of [a, b]) m.mem.update(m.slot, keys, 2, o, 10, 0, start, 0);
  const ea = new Float64Array(ENTRY_LENGTH);
  const eb = new Float64Array(ENTRY_LENGTH);
  let together = 0;
  for (const k of keys) {
    a.mem.entry(a.slot, k, ea);
    b.mem.entry(b.slot, k, eb);
    for (let i = 0; i < ENTRY_LENGTH; i++) if (i !== Channel.THIRST) assert.equal(ea[i], eb[i], `field ${i}`);
    assert.ok(Math.abs(ea[Channel.THIRST]) < Math.abs(eb[Channel.THIRST]), 'the common key takes less of a pressing drive');
    together += ea[Channel.THIRST];
  }
  assert.ok(a.mem.entry(a.slot, deep(Channel.THIRST, NEED_LEVEL.PRESSING), ea));
  for (let ch = 0; ch < CHANNELS; ch++) if (ch !== Channel.THIRST) assert.equal(ea[ch], 0);
  together += ea[Channel.THIRST];
  // Σv ÷ (Σv + R): a thing, a context key a tenth as open, and the compound at the dial's 1.
  const v = MEMORY.priorVariance;
  const sum = 2 * v + v * MEMORY.contextShare;
  assert.ok(Math.abs(together + (0.6 * sum) / (sum + MEMORY.outcomeNoise)) < 1e-6, `together ${together}`);
  assert.ok(Math.abs(a.mem.residual[Channel.THIRST] + (0.6 * MEMORY.outcomeNoise) / (sum + MEMORY.outcomeNoise)) < 1e-6, 'what no key took');
  assert.equal(a.mem.count(a.slot), b.mem.count(b.slot) + 1, 'thirst alone pressed: one compound');
});

test('hunger and thirst alike, on a thing, a person, a place or oneself, and no other drive; nothing is kept without a surprise', () => {
  for (let ch = 0; ch < CHANNELS; ch++) {
    for (const target of [WATER, cue(CueKind.INDIVIDUAL, 9), cue(CueKind.PLACE, 4), SELF_CUE]) {
      const { sim, mem, slot } = oneMind(1);
      mem.update(slot, Uint32Array.from([keyOf(target, Act.REST)]), 1, drives({ [ch]: -0.5 }), 10, 0, drives({ [ch]: 0.5 }), 0);
      const apart = ch === Channel.HUNGER || ch === Channel.THIRST;
      assert.equal(mem.entry(slot, deep(ch, NEED_LEVEL.PRESSING, target, Act.REST), e), apart, `drive ${ch}`);
      assert.equal(mem.count(slot), apart ? 2 : 1);
      if (!apart) continue;
      sim.state.tick = 10;
      const p = predictAt(sim, mem, slot, drives({ [ch]: 0.5 }), target, Act.REST)[ch];
      assert.ok(p < -0.4, `drive ${ch}: ${p.toFixed(3)}`);
    }
  }
  const { mem, slot } = oneMind(1);
  // It moves a pressing drive by no more than the salience threshold: no compound.
  mem.update(slot, Uint32Array.from([drink]), 1, drives({ [Channel.THIRST]: -0.079 }), 10, 0, drives({ [Channel.THIRST]: 0.9 }), 0);
  assert.equal(mem.count(slot), 1);
  // The same at every level, once the common key expects it: none either.
  for (let i = 0; i < 40; i++) mem.update(slot, Uint32Array.from([drink]), 1, drives({ [Channel.THIRST]: -0.2 }), 20 + i, 0, drives({ [Channel.THIRST]: 0.25 }), 0);
  mem.update(slot, Uint32Array.from([drink]), 1, drives({ [Channel.THIRST]: -0.2 }), 70, 0, drives({ [Channel.THIRST]: 0.9 }), 0);
  assert.equal(mem.count(slot), 1);
});

test('"go there": a parched mind that has learned what a drink does is offered remembered water before remembered food', () => {
  const offered = (options: MemoryOptions) => {
    const m = oneMind(1, options);
    const { mem, slot } = m;
    const cs = m.sim.config.world.cellSizeM;
    const cell = (x: number, y: number) => Math.floor(y / cs) * m.sim.config.world.widthCells + Math.floor(x / cs);
    // Four foods that eased hunger by 0.3, and water that eased a sip's worth, each in a place of its own.
    const spots = [cell(450, 450), cell(1450, 450), cell(450, 1450), cell(1850, 1850)];
    for (const c of spots) mem.remember(slot, keyOf(FOOD, Act.CONSUME), c, Channel.HUNGER, 0.3, 5);
    const well = cell(1850, 850);
    mem.remember(slot, drink, well, Channel.THIRST, 0.03, 5);
    sip(mem, slot, 0.7, 6);
    m.sim.state.tick = 7;
    const look = new Percepts();
    look.light = LIGHT;
    look.place = cue(CueKind.PLACE, 0xffff);
    const c = new Candidates();
    mem.recall(slot, look, c, drives({ [Channel.THIRST]: 0.7, [Channel.HUNGER]: 0.3 }), 0);
    return Array.from({ length: c.n }, (_, i) => c.ref[i]).includes(well);
  };
  assert.equal(offered({}), true);
  assert.equal(offered({ needContext: false }), false, 'without it, water is remembered as worth a sip');
});

test('the table never holds more than its most, and a compound is there after an update made room for it', () => {
  const { sim, mem, slot } = oneMind(1);
  for (let i = 0; i < 700; i++) {
    const thing = cue(CueKind.CLASS, 1 + (i % 200));
    const act = [Act.CONSUME, Act.TOUCH, Act.PICK_UP][i % 3];
    const d = drives({ [Channel.THIRST]: 0.4 + (i % 5) / 10, [Channel.FATIGUE]: 0.5 });
    mem.update(slot, Uint32Array.from([keyOf(thing, act)]), 1, drives({ [Channel.THIRST]: -0.3, [Channel.FATIGUE]: i % 2 ? 0.3 : -0.3 }), 10 + i, 0, d, 0);
    assert.ok(mem.count(slot) <= MEMORY.most, `at ${i}: ${mem.count(slot)}`);
    if (i > 500) assert.ok(mem.entry(slot, keyOf(thing, act), e));
  }
  assert.equal(mem.count(slot), MEMORY.most, 'full');
  // What the count says is what the table holds.
  const S = MEMORY.slots;
  const key = sim.state.agents.column<Uint32Array>(MEMORY_COLUMNS.memKey.name).data;
  let used = 0;
  for (let i = 0; i < S; i++) if (key[slot * S + i] !== 0) used++;
  assert.equal(used, MEMORY.most);
});

test('the dial on the genome: the 26th, floored at 0, founders drawn from 0 up', () => {
  const g = GENE_DIALS[DialIndex.NEED_CONTEXT];
  assert.equal(g.dial, NEED_CONTEXT);
  assert.equal(DialIndex.NEED_CONTEXT, 25);
  assert.deepEqual([NEED_CONTEXT.min, NEED_CONTEXT.max, NEED_CONTEXT.neutral, g.foundersFrom, g.foundersTo, g.noiseSd, g.mutationSd], [0, 4, 0, 0, 2, 0.05, 0.1]);
  assert.equal(MIND_DIAL_DEFAULTS.needContext, 0, 'a mind without a genome is as before');
});

test('founders in the real pipeline: deterministic; changes the run; at every dial 0 the same run as the ablation', () => {
  const zero = defineSystem({
    name: 'fixture.needContextZero',
    create: (sim) => () => {
      const agents = sim.state.agents;
      const d = agents.column<Float64Array>(GENETICS_COLUMNS.needContext.name).data;
      for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) d[s] = 0;
    },
  });
  const run = (needContext: boolean, zeroed: boolean) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(48)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    raw.founders = { count: 30, radiusM: 400 };
    const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((sim) => createMemory(sim, { needContext })) : s));
    if (zeroed) pipeline.splice(pipeline.findIndex((s) => s.name === 'founders') + 1, 0, zero);
    const sim = createSim(validateConfig(raw), pipeline);
    stepSim(sim, 2 * sim.config.time.ticksPerDay);
    return sim;
  };
  const on = run(true, false);
  const agents = on.state.agents;
  const key = agents.column<Uint32Array>(MEMORY_COLUMNS.memKey.name).data;
  let held = 0;
  let living = 0;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    living++;
    for (let i = 0; i < MEMORY.slots; i++) if (key[s * MEMORY.slots + i] !== 0 && isNeedOn(cueOfKey(key[s * MEMORY.slots + i]))) held++;
  }
  assert.ok(living > 10, 'founders alive');
  assert.ok(held > 0, `compounds are made in life: ${held} in ${living} minds`);
  assert.equal(hashSim(run(true, false)), hashSim(on), 'deterministic');
  assert.notEqual(hashSim(run(false, false)), hashSim(on), 'it changed the run');
  assert.equal(hashSim(run(true, true)), hashSim(run(false, true)), 'at 0 on every body, the ablation');
});
