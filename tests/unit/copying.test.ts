// Copying others, the part plainly designed (docs/DESIGN.md §5.11): the three copying biases are on the
// genome, neutral at 0, founders centred on it; at the look that ends an attend act, a watcher practises what
// the person it attended is seen working at, 0.25 s a second watched for the time since the attend began (a
// tick to an hour), × the copying weight; nothing for another act, a person the look does not name, a thing
// not made out, drinking or eating a portion, a body spawned this tick, or with copying off; the pairs are
// the ones the model's own act practises; the weight is 1 at neutral dials and follows seen eating,
// watcher-hours and how many others are seen at the same work, at most 4; and a look credits watcher-hours.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { GENETICS_COLUMNS, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { SkillAct, SkillKind, animalKind, materialKind, plantKind, practice, practiceHours } from '../../src/sim/body/skills.ts';
import { ACT_COLUMNS, Act, ActEnd, ActTally } from '../../src/sim/mind/acts.ts';
import { COPYING, createCopying } from '../../src/sim/mind/copying.ts';
import { CLASS, CueKind, PlantLook, animalClass, cue, materialClass, plantClass } from '../../src/sim/mind/cues.ts';
import { ATTENDED_MODEL_BIAS, CONFORMITY_BIAS, MIND_DIAL_DEFAULTS, SUCCESS_BIAS } from '../../src/sim/mind/dials.ts';
import { LEDGER, LEDGER_COLUMNS, createLedger } from '../../src/sim/mind/ledger.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { PerceptSource, Percepts, SEEN_COLUMNS, createPerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE, AnimalKind } from '../../src/sim/world/animals.ts';
import { FoodMaterial, Material } from '../../src/sim/world/materials.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';
import { spawnWithBody } from '../fixtures/bodies.ts';

const L = LEDGER.entries;
const TUBER = PLANT_SPECIES.findIndex((s) => s.name === 'tuber');
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const u32 = (sim: Sim, name: string) => sim.state.agents.column<Uint32Array>(name).data;
const f32 = (sim: Sim, name: string) => sim.state.agents.column<Float32Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];

/** A small world on its first day with minds in the pipeline, the animals gone. */
function world(seed = 5, founders?: { count: number; radiusM: number }): Sim {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = founders ? 64 : 24;
  raw.world.heightCells = founders ? 64 : 24;
  raw.world.circumscription = 0.2;
  if (founders) raw.founders = founders;
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  stepSim(sim, 1);
  if (!founders) {
    const animals = sim.state.store(ANIMAL_STORE);
    for (let s = 0; s < animals.highWater; s++) if (animals.alive.data[s] === 1) animals.remove(s);
  }
  return sim;
}

/** Bodies with the three copying dials set (neutral unless given). */
function bodies(sim: Sim, n: number, dials: { successBias?: number; attendedModelBias?: number; conformityBias?: number } = {}): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = spawnWithBody(sim, 1000 + 10 * i, 1000);
    f64(sim, GENETICS_COLUMNS.successBias.name)[s] = dials.successBias ?? 0;
    f64(sim, GENETICS_COLUMNS.attendedModelBias.name)[s] = dials.attendedModelBias ?? 0;
    f64(sim, GENETICS_COLUMNS.conformityBias.name)[s] = dials.conformityBias ?? 0;
    out.push(s);
  }
  stepSim(sim, 1);
  return out;
}

/** Make agent `w`'s act an attend on agent `m`, begun `ago` ticks back. */
function attending(sim: Sim, w: number, m: number, ago: number, kind: number = Act.ATTEND): void {
  u8(sim, ACT_COLUMNS.actKind.name)[w] = kind;
  u8(sim, ACT_COLUMNS.actEnd.name)[w] = ActEnd.DONE;
  u8(sim, ACT_COLUMNS.actSource.name)[w] = PerceptSource.AGENT;
  f64(sim, ACT_COLUMNS.actRef.name)[w] = idOf(sim, m);
  f64(sim, ACT_COLUMNS.actStart.name)[w] = sim.state.tick - ago;
}

/** Add person `slot` to `look`, named, seen with its hands at `doing` on `on`, holding `h0` and `h1`. */
function seen(sim: Sim, look: Percepts, slot: number, doing: number, on: number, h0 = 0, h1 = 0): number {
  const n = look.n;
  look.push(cue(CueKind.INDIVIDUAL, idOf(sim, slot)), 10, f64(sim, 'x')[slot], f64(sim, 'y')[slot], idOf(sim, slot), PerceptSource.AGENT);
  look.doing[n] = doing;
  look.doingOn[n] = on;
  look.holding[2 * n] = h0;
  look.holding[2 * n + 1] = h1;
  return n;
}

const tuberOn = cue(CueKind.CLASS, plantClass(TUBER, PlantLook.BEARING));

function harness(sim: Sim, options = {}) {
  const ledger = createLedger(sim);
  const tally = new Float64Array(ActTally.LENGTH);
  const copying = createCopying(sim, ledger, tally, options);
  ledger.refresh();
  copying.refresh();
  return { ledger, copying, tally };
}

test('the three copying biases are on the genome, neutral at 0 and founders centred on it', () => {
  for (const d of [SUCCESS_BIAS, ATTENDED_MODEL_BIAS, CONFORMITY_BIAS]) {
    const g = GENE_DIALS.find((x) => x.dial === d);
    if (!g) throw new Error(`${d.name} is not on the genome`);
    assert.equal(d.neutral, 0);
    assert.ok(d.min < 0 && d.max > 0, `${d.name} can evolve either way`);
    assert.equal(g.foundersFrom, -g.foundersTo, `${d.name}'s founders centred on its neutral value`);
    assert.equal(MIND_DIAL_DEFAULTS[d.name as keyof typeof MIND_DIAL_DEFAULTS], 0);
  }
  const sim = world(5, { count: 300, radiusM: 2000 });
  const agents = sim.state.agents;
  for (const name of ['successBias', 'attendedModelBias', 'conformityBias']) {
    const xs: number[] = [];
    for (let s = 0; s < agents.highWater; s++) if (agents.isAlive(s)) xs.push(f64(sim, name)[s]);
    const mean = xs.reduce((a, x) => a + x, 0) / xs.length;
    // The mean of two uniform alleles on −1..1 has sd 0.41; 300 founders' mean is within 0.1 of 0 in 999 draws of 1,000.
    assert.ok(Math.abs(mean) < 0.1, `${name} mean ${mean}`);
    assert.ok(Math.min(...xs) < -0.5 && Math.max(...xs) > 0.5 && Math.min(...xs) >= -1.2 && Math.max(...xs) <= 1.2, `${name} spread`);
  }
});

test('watching a person dig a root for an hour adds a quarter of an hour of practice at digging it, and the credit runs from a tick to an hour', () => {
  const sim = world();
  const [w, m, ref, w2, w3] = bodies(sim, 5);
  const { copying, tally } = harness(sim);
  const pair = [SkillAct.CONSUME, plantKind(TUBER)] as const;
  const perHour = sim.config.time.ticksPerDay / 24;
  const tickS = 86400 / sim.config.time.ticksPerDay;

  const look = new Percepts();
  seen(sim, look, m, Act.CONSUME, tuberOn);
  attending(sim, w, m, perHour);
  copying.watched(w, look);
  practice(sim, ref, pair[0], pair[1], 3600 * COPYING.practiceShare);
  const got = practiceHours(sim, w, pair[0], pair[1]);
  assert.ok(got > 0, 'practice gained by watching');
  assert.ok(Math.abs(got - practiceHours(sim, ref, pair[0], pair[1])) < 1e-4, 'a quarter of the hour watched');
  assert.equal(tally[ActTally.WATCHES], 1);
  assert.ok(Math.abs(tally[ActTally.WATCH_PRACTICE_S] - 900) < 1e-9);

  // Two ticks watched: two ticks' worth. Five hours: one hour's.
  attending(sim, w2, m, 2);
  copying.watched(w2, look);
  attending(sim, w3, m, 5 * perHour);
  copying.watched(w3, look);
  const hourly = practiceHours(sim, ref, pair[0], pair[1]);
  assert.ok(Math.abs(practiceHours(sim, w2, pair[0], pair[1]) - (hourly * 2 * tickS) / 3600) < 1e-4);
  assert.ok(Math.abs(practiceHours(sim, w3, pair[0], pair[1]) - hourly) < 1e-4);
});

test('nothing is copied after another act, from a person not named, from work on a thing not made out, from drinking or a portion, in a spawn tick, or with copying off', () => {
  const sim = world();
  const [w, m, other] = bodies(sim, 3);
  const perHour = sim.config.time.ticksPerDay / 24;
  const pair = [SkillAct.CONSUME, plantKind(TUBER)] as const;
  const none = () => practiceHours(sim, w, pair[0], pair[1]) === 0;

  const { copying, tally } = harness(sim);
  const look = new Percepts();
  seen(sim, look, m, Act.CONSUME, tuberOn);
  attending(sim, w, m, perHour, Act.FOLLOW);
  copying.watched(w, look);
  assert.ok(none(), 'following is not attending');
  attending(sim, w, other, perHour);
  copying.watched(w, look);
  assert.ok(none(), 'the look does not name the person attended');

  // The person attended seen only as a shape.
  const shape = new Percepts();
  shape.push(cue(CueKind.CLASS, CLASS.figure), 300, 0, 0, idOf(sim, m), PerceptSource.AGENT);
  shape.doing[0] = Act.CONSUME;
  shape.doingOn[0] = tuberOn;
  attending(sim, w, m, perHour);
  copying.watched(w, shape);
  assert.ok(none(), 'a shape too far to tell who');

  for (const on of [0, cue(CueKind.CLASS, CLASS.flowing), cue(CueKind.CLASS, materialClass(Material.WOOD, false, false))]) {
    const l = new Percepts();
    seen(sim, l, m, Act.CONSUME, on);
    copying.watched(w, l);
  }
  assert.equal(tally[ActTally.WATCHES], 0, 'nothing made out, water, or a thing that is no food gives nothing');

  // Copying off: the ablation.
  const off = harness(sim, { copying: false });
  off.copying.watched(w, look);
  assert.ok(none(), 'copying off');

  // A body spawned this tick learns nothing.
  const fresh = spawnWithBody(sim, 1100, 1000);
  const h = harness(sim);
  attending(sim, fresh, m, perHour);
  h.copying.watched(fresh, look);
  assert.equal(practiceHours(sim, fresh, pair[0], pair[1]), 0, 'nothing in the spawn tick');
});

test('the pair watched is the one the model practises: gathering a plant, striking a person or a deer, and knapping by the second thing held', () => {
  const sim = world();
  const [m, p] = bodies(sim, 2);
  const { copying } = harness(sim);
  const look = new Percepts();
  const flint = cue(CueKind.CLASS, materialClass(Material.FLINT, false, false));
  const portion = cue(CueKind.CLASS, materialClass(FoodMaterial.PLANT_FIRST + TUBER, false, false));
  const cases: Array<[number, number, number, number, number]> = [
    [Act.PICK_UP, tuberOn, 0, 0, SkillAct.CONSUME * 64 + plantKind(TUBER)],
    [Act.STRIKE, cue(CueKind.INDIVIDUAL, idOf(sim, p)), 0, 0, SkillAct.STRIKE * 64 + SkillKind.AGENT],
    [Act.STRIKE, cue(CueKind.CLASS, CLASS.figure), 0, 0, SkillAct.STRIKE * 64 + SkillKind.AGENT],
    [Act.STRIKE, cue(CueKind.CLASS, animalClass(AnimalKind.DEER)), 0, 0, SkillAct.STRIKE * 64 + animalKind(AnimalKind.DEER)],
    [Act.MANIPULATE, flint, flint, cue(CueKind.CLASS, materialClass(Material.QUARTZITE, false, false)), SkillAct.MANIPULATE * 64 + materialKind(Material.QUARTZITE)],
    [Act.MANIPULATE, flint, flint, 0, -1],
    [Act.CONSUME, portion, 0, 0, -1],
    [Act.ATTEND, cue(CueKind.INDIVIDUAL, idOf(sim, p)), 0, 0, -1],
  ];
  for (const [doing, on, h0, h1, want] of cases) {
    look.n = 0;
    const n = seen(sim, look, m, doing, on, h0, h1);
    assert.equal(copying.pairOf(look, n), want, `act ${doing} on ${on.toString(16)}`);
  }
});

test('the weight is 1 at neutral dials and follows seen eating, watcher-hours and others at the same work, at most 4', () => {
  const sim = world();
  const [w, m, c, d, e, ws, wa, wc, wmax] = bodies(sim, 9);
  for (const s of [ws, wmax]) f64(sim, GENETICS_COLUMNS.successBias.name)[s] = 1;
  f64(sim, GENETICS_COLUMNS.attendedModelBias.name)[wa] = 1;
  f64(sim, GENETICS_COLUMNS.conformityBias.name)[wc] = 1;
  f64(sim, GENETICS_COLUMNS.conformityBias.name)[wmax] = 2;
  const { copying } = harness(sim);
  const look = new Percepts();
  const n = seen(sim, look, m, Act.CONSUME, tuberOn);
  seen(sim, look, c, Act.CONSUME, cue(CueKind.CLASS, plantClass(TUBER, PlantLook.LEAF)));
  seen(sim, look, d, Act.PICK_UP, tuberOn);
  seen(sim, look, e, Act.STRIKE, cue(CueKind.CLASS, CLASS.figure));
  // Every watcher knows m (seen 10 h, eating 5, watched 6 watcher-hours) and c (seen 10 h, eating 0, watched 0).
  const ids = u32(sim, LEDGER_COLUMNS.ledId.name);
  const seenH = f32(sim, LEDGER_COLUMNS.ledSeenH.name);
  const eatH = f32(sim, LEDGER_COLUMNS.ledEatH.name);
  const watchH = f32(sim, LEDGER_COLUMNS.ledWatchH.name);
  for (const s of [w, ws, wa, wc, wmax]) {
    ids[s * L] = idOf(sim, m);
    seenH[s * L] = 10;
    eatH[s * L] = 5;
    watchH[s * L] = 6;
    ids[s * L + 1] = idOf(sim, c);
    seenH[s * L + 1] = 10;
  }
  const close = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} against ${b}`);
  close(copying.weight(w, look, n), 1, 'neutral');
  close(copying.weight(ws, look, n), (0.5 + 0.05) / (0.25 + 0.05), 'successBias 1: its share against everyone known');
  close(copying.weight(wa, look, n), (0.6 + 0.05) / (0.3 + 0.05), 'attendedModelBias 1');
  close(copying.weight(wc, look, n), 3, 'conformityBias 1: two others at the same pair (eating and gathering tubers), the striker not');
  close(copying.weight(wmax, look, n), COPYING.weightMost, 'bounded');
});

test('a look credits a person it names with watcher-hours for every other person it sees attending it', () => {
  const sim = world();
  // Noon, so a person is told from 150 m in full light (§4.8).
  stepSim(sim, sim.config.time.ticksPerDay / 2 - sim.state.tick);
  const [a, b, c, d] = bodies(sim, 4);
  // Their minds walked them off in the tick since they were spawned: put them back, 10 m apart.
  [a, b, c, d].forEach((s, i) => {
    f64(sim, 'x')[s] = 1000 + 10 * i;
    f64(sim, 'y')[s] = 1000;
  });
  const ledger = createLedger(sim);
  const perception = createPerception(sim);
  ledger.refresh();
  const tick = sim.state.tick;
  f64(sim, ACT_COLUMNS.actStart.name)[a] = tick - 3;
  // c and d were seen in their last tick attending b.
  for (const s of [c, d]) {
    u8(sim, SEEN_COLUMNS.seenAct.name)[s] = Act.ATTEND;
    u32(sim, SEEN_COLUMNS.seenCue.name)[s] = cue(CueKind.INDIVIDUAL, idOf(sim, b));
    u32(sim, SEEN_COLUMNS.seenWho.name)[s] = idOf(sim, b);
  }
  const look = new Percepts();
  perception.perceive(a, look);
  ledger.look(a, look);
  const hours = 3 / (sim.config.time.ticksPerDay / 24);
  const watchH = f32(sim, LEDGER_COLUMNS.ledWatchH.name);
  const eb = ledger.find(a, idOf(sim, b));
  const ec = ledger.find(a, idOf(sim, c));
  assert.ok(eb >= 0 && ec >= 0, 'both named');
  assert.ok(Math.abs(watchH[a * L + eb] - 2 * hours) < 1e-6, 'two watchers × the hours credited');
  assert.equal(watchH[a * L + ec], 0, 'no one watches the watchers');
  const r = new Float64Array(4);
  ledger.rates(a, eb, r);
  assert.ok(Math.abs(r[2] - 2) < 1e-6 && r[3] > 0 && r[3] < 2, 'watcher-hours ÷ hours seen, and the same over everyone known');
});

test('founders in the real pipeline copy only after attending, and copying off changes nothing but practice', () => {
  const run = (copying: boolean) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(11)));
    raw.world.widthCells = 48;
    raw.world.heightCells = 48;
    raw.world.circumscription = 0.2;
    raw.founders = { count: 20, radiusM: 300 };
    const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { copying }) : s));
    const sim = createSim(validateConfig(raw), pipeline);
    stepSim(sim, 2 * sim.config.time.ticksPerDay);
    const tally = sim.state.parts.find((p) => p.name === 'mind.acts')!.readings!() as Float64Array;
    return { sim, tally };
  };
  const on = run(true);
  assert.ok(on.tally[ActTally.WATCHES] <= on.tally[ActTally.BEGUN + Act.ATTEND], 'a watch for at most every attend begun');
  assert.ok(on.tally[ActTally.WATCH_PRACTICE_S] >= 0 && Number.isFinite(on.tally[ActTally.WATCH_PRACTICE_S]));
  const off = run(false);
  assert.equal(off.tally[ActTally.WATCHES], 0);
  if (on.tally[ActTally.WATCHES] === 0) {
    // Nothing was watched: the two runs must be the same run.
    assert.deepEqual(Array.from(on.tally), Array.from(off.tally));
  }
});
