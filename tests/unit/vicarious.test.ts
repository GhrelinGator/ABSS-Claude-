// Watching teaches injuries seen and choices seen (docs/DESIGN.md §5.14, D-083): imitationPull is on the
// genome as a liability centred on 0; a look reports whether a named person stood near enough for wounds to
// show, and the look that chooses attend keeps what it saw of that body; at the look that ends the attend, an
// injury that appeared while the person did something moves only the pain the watcher predicts for that act
// on that thing, by g = v ÷ (v + R ÷ w), only up, toward the least such injury's pain; a wound already there,
// one that could not have been seen at the start, a start that named no one, a blank predictor, vicarious
// off and a spawn tick teach nothing; the same look sets a pull toward the act on things of that kind,
// 1 − e^(−w h ÷ 0.5 h), halving over 2 days, at most four kept, none for a mind whose dial is at or below 0;
// at a choice each candidate of a pulled act on a thing of the kind gains imitationPull × s × T; the weight's
// conformity counts others doing the same act to the same kind; and founders run with it on and off.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { DialIndex, GENETICS_COLUMNS, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { ACT_COLUMNS, Act, ActEnd, ActTally } from '../../src/sim/mind/acts.ts';
import { BLANK_PREDICTOR, Candidates } from '../../src/sim/mind/choice.ts';
import { COPYING, SEEN_PAIN, WatchSeen, createCopying, kindOf } from '../../src/sim/mind/copying.ts';
import { CLASS, CueKind, PlantLook, animalClass, cue, plantClass } from '../../src/sim/mind/cues.ts';
import { IMITATION_PULL, MIND_DIAL_DEFAULTS } from '../../src/sim/mind/dials.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { createLedger } from '../../src/sim/mind/ledger.ts';
import { MEMORY, createMemory, keyOf } from '../../src/sim/mind/memory.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { Looks, PerceptSource, Percepts, createPerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE, AnimalKind } from '../../src/sim/world/animals.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';
import { spawnWithBody } from '../fixtures/bodies.ts';

const TUBER = PLANT_SPECIES.findIndex((s) => s.name === 'tuber');
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const u16 = (sim: Sim, name: string) => sim.state.agents.column<Uint16Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];
const tuberOn = cue(CueKind.CLASS, plantClass(TUBER, PlantLook.BEARING));
const deerOn = cue(CueKind.CLASS, animalClass(AnimalKind.DEER));
const FIGURE = cue(CueKind.CLASS, CLASS.figure);
const close = (a: number, b: number, what: string, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${what}: ${a} against ${b}`);

/** A small world on its first day with minds in the pipeline, the animals gone. */
function world(seed = 5): Sim {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = 24;
  raw.world.heightCells = 24;
  raw.world.circumscription = 0.2;
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  stepSim(sim, 1);
  const animals = sim.state.store(ANIMAL_STORE);
  for (let s = 0; s < animals.highWater; s++) if (animals.alive.data[s] === 1) animals.remove(s);
  return sim;
}

/** Bodies with neutral copying dials, a learning rate of 1 and imitationPull `pull`. */
function bodies(sim: Sim, n: number, pull = 1): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = spawnWithBody(sim, 1000 + 10 * i, 1000);
    for (const name of ['successBias', 'attendedModelBias', 'conformityBias']) f64(sim, name)[s] = 0;
    f64(sim, GENETICS_COLUMNS.learningRate.name)[s] = 1;
    f64(sim, GENETICS_COLUMNS.imitationPull.name)[s] = pull;
    out.push(s);
  }
  stepSim(sim, 1);
  return out;
}

/** Make agent `w`'s act an attend on agent `m`, begun `ago` ticks back, having seen `was` of its body then. */
function attending(sim: Sim, w: number, m: number, ago: number, was: number): void {
  u8(sim, ACT_COLUMNS.actKind.name)[w] = Act.ATTEND;
  u8(sim, ACT_COLUMNS.actEnd.name)[w] = ActEnd.DONE;
  u8(sim, ACT_COLUMNS.actSource.name)[w] = PerceptSource.AGENT;
  f64(sim, ACT_COLUMNS.actRef.name)[w] = idOf(sim, m);
  f64(sim, ACT_COLUMNS.actStart.name)[w] = sim.state.tick - ago;
  u16(sim, 'watchLooks')[w] = was;
}

/** A look naming person `slot`, seen at `doing` on `on` with body bits `looks`, near enough for wounds. */
function lookAt(sim: Sim, slot: number, doing: number, on: number, looks = 0, look = new Percepts()): Percepts {
  const n = look.n;
  look.push(cue(CueKind.INDIVIDUAL, idOf(sim, slot)), 10, f64(sim, 'x')[slot], f64(sim, 'y')[slot], idOf(sim, slot), PerceptSource.AGENT);
  look.doing[n] = doing;
  look.doingOn[n] = on;
  look.looks[n] = looks;
  look.near[n] = 1;
  return look;
}

function harness(sim: Sim, options = {}) {
  const ledger = createLedger(sim);
  const tally = new Float64Array(ActTally.LENGTH);
  const copying = createCopying(sim, ledger, tally, options);
  const memory = createMemory(sim);
  ledger.refresh();
  copying.refresh();
  memory.refresh();
  return { copying, memory, tally };
}

const entry = new Float64Array(2 * CHANNELS + 4);
function pain(memory: ReturnType<typeof createMemory>, slot: number, c: number, act: number): number {
  return memory.entry(slot, keyOf(c, act), entry) ? entry[Channel.PAIN] : 0;
}

test('imitationPull is on the genome as a liability centred on its neutral 0', () => {
  const g = GENE_DIALS.find((x) => x.dial === IMITATION_PULL);
  if (!g) throw new Error('imitationPull is not on the genome');
  assert.equal(IMITATION_PULL.neutral, 0);
  assert.ok(IMITATION_PULL.min < 0 && IMITATION_PULL.max > 0, 'mutation moves it up and down alike');
  assert.equal(g.foundersFrom, -g.foundersTo, 'founders centred on the neutral value');
  assert.equal(MIND_DIAL_DEFAULTS.imitationPull, 0);
  assert.equal(GENE_DIALS[DialIndex.IMITATION_PULL].dial, IMITATION_PULL, 'appended after the aversion; otherSexBias came after it (4.4c)');
  assert.equal(DialIndex.IMITATION_PULL, 17);
});

test('the pain of the least injury of each kind that shows', () => {
  close(SEEN_PAIN.wound, 0.05, 'an open wound of 5 cm²');
  close(SEEN_PAIN.burn, 0.1, 'burns on 2% of the skin');
  close(SEEN_PAIN.lame, 0.25 / 0.9, 'a limp');
  close(SEEN_PAIN.arm, 0.25 / 0.9, 'an arm that hangs');
});

test('a look tells a person near enough for wounds to show, and choosing to attend keeps what was seen of it', () => {
  const sim = world();
  // Noon, so the ground range is 60 m and a person is named from 150 m (§4.8).
  stepSim(sim, sim.config.time.ticksPerDay / 2 - sim.state.tick);
  const [a, b, c] = bodies(sim, 3);
  f64(sim, 'x')[a] = 1000;
  f64(sim, 'y')[a] = 1000;
  f64(sim, 'x')[b] = 1020;
  f64(sim, 'y')[b] = 1000;
  f64(sim, 'x')[c] = 1070;
  f64(sim, 'y')[c] = 1000;
  const perception = createPerception(sim);
  const look = new Percepts();
  perception.perceive(a, look);
  const at = (slot: number) => {
    for (let i = 0; i < look.n; i++) if (look.cue[i] === cue(CueKind.INDIVIDUAL, idOf(sim, slot))) return i;
    return -1;
  };
  assert.ok(at(b) >= 0 && at(c) >= 0, 'both named');
  assert.equal(look.near[at(b)], 1, 'at 20 m wounds would show');
  assert.equal(look.near[at(c)], 0, 'at 70 m, named but past the ground range, they would not');
  const { copying } = harness(sim);
  copying.began(a, look, idOf(sim, b));
  assert.equal(u16(sim, 'watchLooks')[a], look.looks[at(b)] | WatchSeen.KNOWN | WatchSeen.NEAR);
  copying.began(a, look, idOf(sim, c));
  assert.equal(u16(sim, 'watchLooks')[a], look.looks[at(c)] | WatchSeen.KNOWN);
  copying.began(a, look, 99999);
  assert.equal(u16(sim, 'watchLooks')[a], 0, 'no one named: nothing known');
});

test('an injury seen to appear moves only the pain predicted for the act watched on that thing, only up', () => {
  const sim = world();
  const [w, m] = bodies(sim, 2);
  const { copying, memory, tally } = harness(sim);
  const R = MEMORY.outcomeNoise;
  const v = MEMORY.priorVariance;
  const KNOWN_NEAR = WatchSeen.KNOWN | WatchSeen.NEAR;

  // A wound appears while the person strikes a deer: (deer, strike) learns 0.05 at g = v ÷ (v + R).
  attending(sim, w, m, 6, KNOWN_NEAR);
  copying.watched(w, lookAt(sim, m, Act.STRIKE, deerOn, Looks.WOUND), memory);
  const g = v / (v + R);
  close(pain(memory, w, deerOn, Act.STRIKE), g * SEEN_PAIN.wound, 'one sight');
  assert.equal(tally[ActTally.WATCH_PAINS], 1);
  memory.entry(w, keyOf(deerOn, Act.STRIKE), entry);
  for (let ch = 0; ch < CHANNELS; ch++) if (ch !== Channel.PAIN) assert.equal(entry[ch], 0, `channel ${ch} untouched`);
  close(entry[2 * CHANNELS], v, 'its variance untouched (a sight is not a trial)', 1e-9);
  assert.equal(entry[2 * CHANNELS + 2], 0, 'σ²_pain untouched');
  for (let ch = 0; ch < CHANNELS; ch++) assert.equal(entry[CHANNELS + ch], 0, 'delayed predictions untouched');

  // Seen again: toward 0.05 by the same gain.
  attending(sim, w, m, 6, KNOWN_NEAR);
  copying.watched(w, lookAt(sim, m, Act.STRIKE, deerOn, Looks.WOUND), memory);
  close(pain(memory, w, deerOn, Act.STRIKE), g * SEEN_PAIN.wound + g * (SEEN_PAIN.wound - g * SEEN_PAIN.wound), 'two sights');

  // A limp and an arm that hangs appear together, combined as independent pain.
  const aurochs = cue(CueKind.CLASS, animalClass(AnimalKind.AUROCHS));
  attending(sim, w, m, 6, KNOWN_NEAR);
  copying.watched(w, lookAt(sim, m, Act.STRIKE, aurochs, Looks.LAME | Looks.ARM), memory);
  close(pain(memory, w, aurochs, Act.STRIKE), g * (1 - (1 - SEEN_PAIN.lame) * (1 - SEEN_PAIN.arm)), 'both');

  // A prediction already above what is seen is left: nothing moves down.
  const before = pain(memory, w, aurochs, Act.STRIKE);
  attending(sim, w, m, 6, KNOWN_NEAR);
  copying.watched(w, lookAt(sim, m, Act.STRIKE, aurochs, Looks.WOUND), memory);
  assert.equal(pain(memory, w, aurochs, Act.STRIKE), before, 'not down');
  assert.equal(tally[ActTally.WATCH_PAINS], 3);
});

test('a sight weighs as many trials as the copying weight, through the conformity of others doing the same', () => {
  const sim = world();
  const [w, m, o1, o2] = bodies(sim, 4);
  f64(sim, GENETICS_COLUMNS.conformityBias.name)[w] = 1;
  const { copying, memory } = harness(sim);
  const look = lookAt(sim, m, Act.STRIKE, cue(CueKind.INDIVIDUAL, idOf(sim, o1)), Looks.LAME);
  // Two others strike persons too (one a named person, one a shape): the same act on the same kind.
  lookAt(sim, o1, Act.STRIKE, cue(CueKind.INDIVIDUAL, idOf(sim, m)), 0, look);
  lookAt(sim, o2, Act.STRIKE, FIGURE, 0, look);
  close(copying.actWeight(w, look, 0), 3, 'conformityBias 1 and two others at the same act on persons');
  attending(sim, w, m, 6, WatchSeen.KNOWN | WatchSeen.NEAR);
  copying.watched(w, look, memory);
  const v = MEMORY.priorVariance;
  const g = v / (v + MEMORY.outcomeNoise / 3);
  close(pain(memory, w, cue(CueKind.INDIVIDUAL, idOf(sim, o1)), Act.STRIKE), g * SEEN_PAIN.lame, 'the person struck, at weight 3');
  assert.equal(kindOf(cue(CueKind.INDIVIDUAL, idOf(sim, o1))), FIGURE, 'a named person is of the kind "a person"');
  assert.equal(kindOf(tuberOn), tuberOn);
});

test('nothing is learned from an injury already there, one too far to have been seen, a start that named no one, a blank predictor, vicarious off or a spawn tick', () => {
  const sim = world();
  const [w, m] = bodies(sim, 2);
  const { copying, memory, tally } = harness(sim);
  const none = () => pain(memory, w, deerOn, Act.STRIKE) === 0;
  attending(sim, w, m, 6, Looks.WOUND | WatchSeen.KNOWN | WatchSeen.NEAR);
  copying.watched(w, lookAt(sim, m, Act.STRIKE, deerOn, Looks.WOUND), memory);
  assert.ok(none(), 'the wound was there when the attend began');
  attending(sim, w, m, 6, WatchSeen.KNOWN);
  copying.watched(w, lookAt(sim, m, Act.STRIKE, deerOn, Looks.WOUND | Looks.BURN), memory);
  assert.ok(none(), 'too far at the start for a wound or burns to show');
  attending(sim, w, m, 6, 0);
  copying.watched(w, lookAt(sim, m, Act.STRIKE, deerOn, Looks.LAME), memory);
  assert.ok(none(), 'the start named no one');
  attending(sim, w, m, 6, WatchSeen.KNOWN);
  copying.watched(w, lookAt(sim, m, 0, 0, Looks.LAME), memory);
  copying.watched(w, lookAt(sim, m, Act.STRIKE, 0, Looks.LAME), memory);
  assert.equal(tally[ActTally.WATCH_PAINS], 0, 'hands seen at nothing, or at a thing not made out');
  copying.watched(w, lookAt(sim, m, Act.STRIKE, deerOn, Looks.LAME), BLANK_PREDICTOR);
  copying.watched(w, lookAt(sim, m, Act.STRIKE, deerOn, Looks.LAME));
  assert.ok(none(), 'a predictor without the door');
  const off = harness(sim, { vicarious: false });
  off.copying.watched(w, lookAt(sim, m, Act.STRIKE, deerOn, Looks.LAME), off.memory);
  assert.ok(off.memory.entry(w, keyOf(deerOn, Act.STRIKE), entry) === false, 'vicarious off');
  assert.equal(off.tally[ActTally.WATCH_PULLS] + off.tally[ActTally.WATCH_PAINS], 0, 'and no pull');
  // A limp that appeared while far is seen whenever the person is named: it counts.
  copying.watched(w, lookAt(sim, m, Act.STRIKE, deerOn, Looks.LAME), memory);
  assert.ok(pain(memory, w, deerOn, Act.STRIKE) > 0, 'a limp needs no nearness');
  // A body spawned this tick learns nothing.
  const fresh = spawnWithBody(sim, 1100, 1000);
  const h = harness(sim);
  attending(sim, fresh, m, 6, WatchSeen.KNOWN | WatchSeen.NEAR);
  h.copying.watched(fresh, lookAt(sim, m, Act.STRIKE, deerOn, Looks.LAME), h.memory);
  assert.equal(h.memory.entry(fresh, keyOf(deerOn, Act.STRIKE), entry), false, 'nothing in the spawn tick');
  assert.equal(h.copying.pullOf(fresh, Act.STRIKE, deerOn), 0);
});

test('watching sets a pull toward the act on things of the kind seen: rising with the hours watched, halving over two days, four kept', () => {
  const sim = world();
  const [w, m, w0] = bodies(sim, 3);
  f64(sim, GENETICS_COLUMNS.imitationPull.name)[w0] = -1;
  const { copying, memory, tally } = harness(sim);
  const perHour = sim.config.time.ticksPerDay / 24;
  const keys = memory.count(w);
  attending(sim, w, m, perHour, WatchSeen.KNOWN);
  copying.watched(w, lookAt(sim, m, Act.CONSUME, tuberOn), memory);
  close(copying.pullOf(w, Act.CONSUME, tuberOn), 1 - Math.exp(-1 / COPYING.pullRiseHours), 'an hour watched', 1e-6);
  assert.equal(copying.pullOf(w, Act.PICK_UP, tuberOn), 0, 'another act');
  assert.equal(copying.pullOf(w, Act.CONSUME, deerOn), 0, 'another kind');
  assert.equal(memory.count(w), keys, 'a pull predicts nothing: no key is touched');
  // Two ticks more, on top of what is left.
  const s1 = copying.pullOf(w, Act.CONSUME, tuberOn);
  attending(sim, w, m, 2, WatchSeen.KNOWN);
  copying.watched(w, lookAt(sim, m, Act.CONSUME, tuberOn), memory);
  close(copying.pullOf(w, Act.CONSUME, tuberOn), 1 - (1 - s1) * Math.exp(-(2 / perHour) / COPYING.pullRiseHours), 'added', 1e-6);
  // A mind whose dial is at or below 0 keeps none.
  attending(sim, w0, m, perHour, WatchSeen.KNOWN);
  copying.watched(w0, lookAt(sim, m, Act.CONSUME, tuberOn), memory);
  assert.equal(copying.pullOf(w0, Act.CONSUME, tuberOn), 0, 'no pull at imitationPull ≤ 0');
  assert.equal(tally[ActTally.WATCH_PULLS], 2);
  // Two days later, half.
  const s2 = copying.pullOf(w, Act.CONSUME, tuberOn);
  // The clock moved on by hand, so no mind acts in between.
  sim.state.tick += 2 * sim.config.time.ticksPerDay;
  close(copying.pullOf(w, Act.CONSUME, tuberOn), s2 / 2, 'halved', 1e-5);
  // Four kinds kept; a fifth takes the weakest's place.
  const kinds = [deerOn, cue(CueKind.CLASS, animalClass(AnimalKind.AUROCHS)), cue(CueKind.CLASS, CLASS.flowing), FIGURE];
  for (const k of kinds) {
    attending(sim, w, m, perHour, WatchSeen.KNOWN);
    copying.watched(w, lookAt(sim, m, Act.APPROACH, k), memory);
  }
  assert.equal(copying.pullOf(w, Act.CONSUME, tuberOn), 0, 'the faded tuber pull gave way');
  for (const k of kinds) assert.ok(copying.pullOf(w, Act.APPROACH, k) > 0.8, 'the four newest kept');
});

test('at a choice a pulled act on a thing of the kind gains imitationPull × strength × temperature, and nothing else moves', () => {
  const sim = world();
  const [w, m, p, w0] = bodies(sim, 4, 2);
  f64(sim, GENETICS_COLUMNS.imitationPull.name)[w0] = 0;
  const { copying, memory } = harness(sim);
  const perHour = sim.config.time.ticksPerDay / 24;
  for (const slot of [w, w0]) {
    attending(sim, slot, m, perHour, WatchSeen.KNOWN);
    copying.watched(slot, lookAt(sim, m, Act.STRIKE, cue(CueKind.INDIVIDUAL, idOf(sim, p))), memory);
  }
  const s = copying.pullOf(w, Act.STRIKE, FIGURE);
  assert.ok(s > 0.8, 'a pull toward striking persons');
  const cands = new Candidates();
  cands.add(Act.STRIKE, cue(CueKind.INDIVIDUAL, idOf(sim, m)), PerceptSource.AGENT, idOf(sim, m), 0, 0, 5);
  cands.add(Act.STRIKE, FIGURE, PerceptSource.AGENT, 1, 0, 0, 300);
  cands.add(Act.TOUCH, cue(CueKind.INDIVIDUAL, idOf(sim, m)), PerceptSource.AGENT, idOf(sim, m), 0, 0, 5);
  cands.add(Act.STRIKE, deerOn, PerceptSource.ANIMAL, 1, 0, 0, 50);
  cands.add(Act.REST, 0, 0, 0, 0, 0, 0);
  const T = 0.02;
  copying.pull(w, cands, T);
  close(cands.innate[0], 2 * s * T, 'striking a person named', 1e-12);
  close(cands.innate[1], 2 * s * T, 'striking a shape', 1e-12);
  assert.deepEqual([cands.innate[2], cands.innate[3], cands.innate[4]], [0, 0, 0], 'other acts and kinds');
  const zero = new Candidates();
  zero.add(Act.STRIKE, FIGURE, PerceptSource.AGENT, 1, 0, 0, 300);
  copying.pull(w0, zero, T);
  assert.equal(zero.innate[0], 0, 'imitationPull 0: no pull');
  const off = harness(sim, { vicarious: false });
  const offC = new Candidates();
  offC.add(Act.STRIKE, FIGURE, PerceptSource.AGENT, 1, 0, 0, 300);
  off.copying.pull(w, offC, T);
  assert.equal(offC.innate[0], 0, 'vicarious off: no pull read');
});

test('founders in the real pipeline learn by watching only after attending, and with it off nothing else changes', () => {
  const run = (vicarious: boolean) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(11)));
    raw.world.widthCells = 48;
    raw.world.heightCells = 48;
    raw.world.circumscription = 0.2;
    raw.founders = { count: 20, radiusM: 300 };
    const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { vicarious }) : s));
    const sim = createSim(validateConfig(raw), pipeline);
    stepSim(sim, 2 * sim.config.time.ticksPerDay);
    const tally = sim.state.parts.find((p) => p.name === 'mind.acts')!.readings!() as Float64Array;
    return { sim, tally };
  };
  const on = run(true);
  const attends = on.tally[ActTally.BEGUN + Act.ATTEND];
  assert.ok(on.tally[ActTally.WATCH_PULLS] <= attends && on.tally[ActTally.WATCH_PAINS] <= attends, 'at most one of each for every attend begun');
  const off = run(false);
  assert.equal(off.tally[ActTally.WATCH_PULLS] + off.tally[ActTally.WATCH_PAINS], 0);
  if (on.tally[ActTally.WATCH_PULLS] + on.tally[ActTally.WATCH_PAINS] === 0) {
    assert.deepEqual(Array.from(on.tally), Array.from(off.tally), 'nothing learned by watching: the same run');
  }
});
