// Decoding and lexicons as built in 5.3 (docs/DESIGN.md §6.8.5–§6.8.6, §6.8.15; T-045): at a listener's next look a
// message waiting is decoded and forgotten; a pointing gives the listener's own cue for what its look perceives, a
// mime the act when the look names the speaker; a token named while pointed at is bound to that cue, and one heard
// with nothing pointed at is shared among what is active for the listener, so a referent present at every hearing
// comes to mean it over situations; one grounded hearing gives a meaning at a learningRate of 1; a speaker comes to
// say the token it has heard most for a thing; memory's door gives nodes, salient percepts and the newest records;
// in a running world a message taken in is decoded, and with signals left out none is; the lexicons observer reads
// meanings by the rule minds use.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { ACT_TALLY_PART, Act, ActTally, declareActs } from '../../src/sim/mind/acts.ts';
import { CLASS, CueKind, SELF_CUE, cue, cuePayload, plantClass, touchCue } from '../../src/sim/mind/cues.ts';
import { MIND_DIAL_DEFAULTS } from '../../src/sim/mind/dials.ts';
import { createMemory, keyOf } from '../../src/sim/mind/memory.ts';
import { HEARD_COLUMNS, MESSAGE_COLUMNS, MESSAGE_SLOTS, POINT_PLACE } from '../../src/sim/mind/message.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { PerceptSource, Percepts, declarePerception } from '../../src/sim/mind/perception.ts';
import { LEXICON_COLUMNS, SIGNALS, createSignals, declareSignals, lexiconMeaning } from '../../src/sim/mind/signals.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { getObserver } from '../../src/analysis/index.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const BERRY = cue(CueKind.CLASS, plantClass(2, 0));
const STONE = cue(CueKind.CLASS, CLASS.standing);
const HERE = cue(CueKind.PLACE, 3);

const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.decodingDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareSignals(state);
  },
  create: () => () => {},
});

/** A small world with bodies a test places, nobody choosing, a few ticks after they were placed. */
function world(seed: number, n: number): { sim: Sim; slots: number[] } {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = 24;
  raw.world.heightCells = 24;
  raw.world.circumscription = 0.2;
  const pipeline = withoutMinds(SIM_PIPELINE);
  pipeline.splice(pipeline.findIndex((d) => d.name === 'body.exposure'), 0, fxDeclare);
  const sim = createSim(validateConfig(raw), pipeline);
  const slots: number[] = [];
  for (let i = 0; i < n; i++) slots.push(spawnWithBody(sim, 1000 + 10 * i, 1000));
  sim.state.tick += 5;
  return { sim, slots };
}

const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const u32 = (sim: Sim, name: string) => sim.state.agents.column<Uint32Array>(name).data;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];
const personCue = (sim: Sim, slot: number) => cue(CueKind.INDIVIDUAL, idOf(sim, slot));

interface Slot {
  src?: number;
  ref?: number;
  cue?: number;
  tok?: number;
  mime?: number;
}

/** Listener `b` has taken in a message from speaker `s`: its slots as written here. */
function hear(sim: Sim, b: number, s: number, slots: Slot[]): void {
  const H = HEARD_COLUMNS;
  for (let q = 0; q < MESSAGE_SLOTS; q++) {
    const sl = slots[q] ?? {};
    const j = b * MESSAGE_SLOTS + q;
    u8(sim, H.heardPtSrc.name)[j] = sl.src ?? 0;
    f64(sim, H.heardPtRef.name)[j] = sl.ref ?? 0;
    u32(sim, H.heardPtCue.name)[j] = sl.cue ?? 0;
    u32(sim, H.heardTok.name)[j] = sl.tok ?? 0;
    u8(sim, H.heardMime.name)[j] = sl.mime ?? 0;
  }
  u8(sim, H.heardN.name)[b] = slots.length;
  u32(sim, H.heardFrom.name)[b] = idOf(sim, s);
  f64(sim, H.heardTick.name)[b] = sim.state.tick - 1;
}

/** A look at place `place` holding `items`: [cue, distance, ref, source]. */
function lookAt(place: number, items: Array<[number, number, number, number]>): Percepts {
  const look = new Percepts();
  look.place = place;
  for (const [c, d, ref, src] of items) look.push(c, d, d, 0, ref, src);
  return look;
}

function signalsOn(sim: Sim) {
  const tally = new Float64Array(ActTally.LENGTH);
  const sig = createSignals(sim, tally, {});
  sig.refresh();
  return { sig, tally };
}

const decodedCues = (d: { n: number; cue: Uint32Array }) => Array.from(d.cue.slice(0, d.n));

test('one grounded hearing gives a meaning at a learningRate of 1, two at 0.6; the message is decoded once and forgotten', () => {
  const { sim, slots } = world(51, 3);
  const [s, b, c] = slots;
  const { sig, tally } = signalsOn(sim);
  const tick = sim.state.tick;
  const msg: Slot[] = [{ mime: Act.CONSUME }, { src: PerceptSource.CELL, ref: 78, cue: BERRY, tok: 777 }];
  const look = lookAt(HERE, [
    [personCue(sim, s), 10, idOf(sim, s), PerceptSource.AGENT],
    [BERRY, 12, 78, PerceptSource.CELL],
  ]);

  hear(sim, b, s, msg);
  assert.equal(sig.decode(b, look, tick, undefined, 1), true);
  assert.equal(sig.meaningOf(b, 777), BERRY, 'named while pointed at');
  assert.equal(sig.decoded.from, idOf(sim, s));
  assert.deepEqual(decodedCues(sig.decoded), [BERRY]);
  assert.deepEqual(Array.from(sig.decoded.act.slice(0, sig.decoded.acts)), [Act.CONSUME]);
  assert.equal(u8(sim, HEARD_COLUMNS.heardN.name)[b], 0, 'forgotten');
  assert.equal(sig.decode(b, look, tick + 1, undefined, 1), false, 'nothing waits');
  assert.equal(sig.lexiconSize(b), 1, 'grounded: the pointing’s cue alone');
  assert.deepEqual(
    [ActTally.MESSAGES_DECODED, ActTally.POINTINGS_HEARD, ActTally.POINTINGS_DECODED, ActTally.MIMES_HEARD, ActTally.MIMES_DECODED, ActTally.TOKENS_HEARD, ActTally.TOKENS_GROUNDED, ActTally.TOKENS_READ].map((i) => tally[i]),
    [1, 1, 1, 1, 1, 1, 1, 1],
  );

  // At a learningRate of 0.6 one hearing is not enough, two are.
  hear(sim, c, s, msg);
  sig.decode(c, look, tick, undefined, 0.6);
  assert.equal(sig.meaningOf(c, 777), 0);
  assert.deepEqual(decodedCues(sig.decoded), [BERRY], 'the pointing still gives its cue');
  hear(sim, c, s, msg);
  sig.decode(c, look, tick + 1, undefined, 0.6);
  assert.equal(sig.meaningOf(c, 777), BERRY);

  // At a learningRate of 0 nothing enters the lexicon; in the tick a body was spawned nothing is learned.
  const { sim: sim2, slots: s2 } = world(52, 2);
  const two = signalsOn(sim2);
  hear(sim2, s2[1], s2[0], msg);
  two.sig.decode(s2[1], look, sim2.state.tick, undefined, 0);
  assert.equal(two.sig.lexiconSize(s2[1]), 0);
  f64(sim2, 'spawnTick')[s2[1]] = sim2.state.tick;
  hear(sim2, s2[1], s2[0], msg);
  assert.equal(two.sig.decode(s2[1], look, sim2.state.tick, undefined, 1), false);
  assert.equal(two.sig.lexiconSize(s2[1]), 0);
  assert.equal(u8(sim2, HEARD_COLUMNS.heardN.name)[s2[1]], 0, 'forgotten all the same');
});

test('pointings give only what the look perceives: a person named, the listener itself, a cell’s thing, the place when the speaker is named; mimes need the speaker named', () => {
  const { sim, slots } = world(53, 3);
  const [s, b, o] = slots;
  const { sig } = signalsOn(sim);
  const tick = sim.state.tick;
  const P7 = cue(CueKind.PLACE, 7);
  const msg: Slot[] = [
    { src: POINT_PLACE, ref: cuePayload(P7), cue: P7 },
    { src: PerceptSource.AGENT, ref: idOf(sim, b) },
    { src: PerceptSource.CELL, ref: 78, cue: BERRY },
    { src: PerceptSource.AGENT, ref: idOf(sim, o), cue: personCue(sim, o) },
  ];
  const figure = cue(CueKind.CLASS, CLASS.figure);
  // The speaker only a shape; the cell seen with a stone nearer than the berry; the other person named.
  hear(sim, b, s, msg);
  sig.decode(
    b,
    lookAt(HERE, [
      [figure, 30, idOf(sim, s), PerceptSource.AGENT],
      [STONE, 5, 78, PerceptSource.CELL],
      [BERRY, 6, 78, PerceptSource.CELL],
      [personCue(sim, o), 8, idOf(sim, o), PerceptSource.AGENT],
    ]),
    tick,
    undefined,
    1,
  );
  assert.equal(sig.decoded.from, 0, 'a shape names no one');
  assert.deepEqual(decodedCues(sig.decoded), [personCue(sim, b), BERRY, personCue(sim, o)], 'the place is lost: the speaker is not named');

  // The speaker named: its place is decoded; a cell without the speaker’s thing gives the nearest; a person not named is lost.
  hear(sim, b, s, [...msg.slice(0, 3), { mime: Act.STRIKE }]);
  sig.decode(
    b,
    lookAt(HERE, [
      [personCue(sim, s), 10, idOf(sim, s), PerceptSource.AGENT],
      [STONE, 9, 78, PerceptSource.CELL],
      [cue(CueKind.CLASS, 9), 4, 78, PerceptSource.CELL],
    ]),
    tick + 1,
    undefined,
    1,
  );
  assert.deepEqual(decodedCues(sig.decoded), [P7, personCue(sim, b), cue(CueKind.CLASS, 9)]);
  assert.deepEqual(Array.from(sig.decoded.act.slice(0, sig.decoded.acts)), [Act.STRIKE]);
  hear(sim, b, s, [{ mime: Act.STRIKE }, msg[3]]);
  sig.decode(b, lookAt(HERE, [[figure, 30, idOf(sim, s), PerceptSource.AGENT]]), tick + 2, undefined, 1);
  assert.equal(sig.decoded.acts, 0, 'a mime is seen only from a speaker the look names');
  assert.equal(sig.decoded.n, 0, 'the other person not in view');
});

test('absent use gives a meaning over situations: the referent present at every hearing, after about k hearings; candidates of the kinds a token can mean, twelve at most', () => {
  const { sim, slots } = world(54, 2);
  const [s, b] = slots;
  const { sig, tally } = signalsOn(sim);
  const R = cue(CueKind.CLASS, 30);
  const TOK = 900;
  let i = 0;
  // What is active for the listener: R every time, and something new each time.
  const context = (_slot: number, _look: Percepts, records: number, out: Uint32Array) => {
    assert.equal(records, SIGNALS.heardRecords);
    out[0] = R;
    out[1] = cue(CueKind.CLASS, 40 + i);
    return 2;
  };
  const meaningAfter: number[] = [];
  for (i = 0; i < 4; i++) {
    hear(sim, b, s, [{ mime: Act.CONSUME }, { tok: TOK }]);
    sig.decode(b, lookAt(cue(CueKind.PLACE, 100 + i), []), sim.state.tick + i, context, 1);
    meaningAfter.push(sig.meaningOf(b, TOK));
  }
  assert.deepEqual(meaningAfter, [0, 0, R, R], 'three candidates a hearing: the recurring one reaches 1 at the third');
  assert.equal(tally[ActTally.TOKENS_GROUNDED], 0);
  assert.equal(tally[ActTally.TOKENS_READ], 2);
  const L = SIGNALS.lexicon;
  const w = sim.state.agents.column<Float32Array>(LEXICON_COLUMNS.lexW.name).data;
  const ref = u32(sim, LEXICON_COLUMNS.lexRef.name);
  let rW = 0;
  let others = 0;
  for (let e = b * L; e < (b + 1) * L; e++) {
    if (ref[e] === R) rW = w[e];
    else if (w[e] > 0) others = Math.max(others, w[e]);
  }
  assert.ok(Math.abs(rW - 4 / 3) < 1e-6 && Math.abs(others - 1 / 3) < 1e-6, 'the rest spread thin');

  // A record's self target stands for the listener's own person; touch cues are left out; twelve candidates at most.
  const c = spawnWithBody(sim, 1100, 1000);
  const many = (_slot: number, _look: Percepts, _records: number, out: Uint32Array) => {
    out[0] = SELF_CUE;
    out[1] = touchCue(5);
    for (let k = 0; k < 8; k++) out[2 + k] = cue(CueKind.CLASS, 60 + k);
    return 10;
  };
  sim.state.tick += 1;
  const NINE = cue(CueKind.CLASS, 9);
  hear(sim, c, s, [
    { tok: 901 },
    { src: PerceptSource.CELL, ref: 5, cue: STONE },
    { src: PerceptSource.CELL, ref: 6, cue: BERRY },
    { src: PerceptSource.CELL, ref: 7, cue: NINE },
  ]);
  sig.decode(
    c,
    lookAt(HERE, [
      [STONE, 5, 5, PerceptSource.CELL],
      [BERRY, 6, 6, PerceptSource.CELL],
      [NINE, 7, 7, PerceptSource.CELL],
    ]),
    sim.state.tick,
    many,
    1,
  );
  const held: number[] = [];
  for (let e = c * L; e < (c + 1) * L; e++) if (u32(sim, LEXICON_COLUMNS.lexTok.name)[e] === 901) held.push(ref[e]);
  assert.equal(held.length, SIGNALS.heardCandidates, 'twelve at most');
  assert.equal(held[0], HERE, 'the place first');
  assert.equal(held[1], personCue(sim, c), 'its self target as its own person');
  assert.ok(!held.includes(touchCue(5)), 'no touch cue');
  assert.ok(held.includes(cue(CueKind.CLASS, 67)) && held.includes(STONE) && held.includes(BERRY), 'the context, then the pointings');
  assert.ok(!held.includes(NINE), 'the thirteenth finds no room');
});

test('a speaker comes to say a token heard more often than its own', () => {
  const { sim, slots } = world(55, 2);
  const [a, s] = slots;
  f64(sim, GENETICS_COLUMNS.coiningPropensity.name)[a] = 2;
  const { sig, tally } = signalsOn(sim);
  const rec = [Act.CONSUME, BERRY, HERE, 0];
  const recall = (_slot: number, out: Uint32Array) => {
    for (let i = 0; i < 4; i++) out[i] = rec[i];
    return true;
  };
  const say = () => {
    sig.draft(a, recall);
    sig.commit(a, lookAt(HERE, []), sim.state.tick);
    return u32(sim, MESSAGE_COLUMNS.msgTok.name)[a * MESSAGE_SLOTS + 1];
  };
  const own = say();
  assert.ok(own !== 0 && tally[ActTally.TOKENS_COINED] === 1, 'its own token, made up for the absent berry');
  const theirs = own === 4242 ? 4243 : 4242;
  const look = lookAt(HERE, [
    [personCue(sim, s), 10, idOf(sim, s), PerceptSource.AGENT],
    [BERRY, 12, 78, PerceptSource.CELL],
  ]);
  for (let k = 0; k < 2; k++) {
    sim.state.tick += 1;
    hear(sim, a, s, [{ mime: Act.CONSUME }, { src: PerceptSource.CELL, ref: 78, cue: BERRY, tok: theirs }]);
    sig.decode(a, look, sim.state.tick, undefined, 1);
  }
  assert.equal(sig.meaningOf(a, own), BERRY, 'its own still means the berry: synonyms are kept');
  assert.equal(say(), theirs, 'it says the token it heard twice over its own, said once and never strengthened');
  assert.equal(tally[ActTally.TOKENS_COINED], 1, 'nothing new made up');
});

test('memory’s door: active nodes, then salient percepts, then the newest records’ targets and places; the learning rate read without moving the dials', () => {
  const raw = JSON.parse(JSON.stringify(defaultConfig(3)));
  raw.world.widthCells = 24;
  raw.world.heightCells = 24;
  raw.world.circumscription = 0.2;
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  const a = spawnWithBody(sim, 1000, 1000);
  const b = spawnWithBody(sim, 1010, 1000);
  for (const [name, v] of Object.entries(MIND_DIAL_DEFAULTS)) {
    sim.state.agents.column<Float64Array>(name).data[a] = v;
    sim.state.agents.column<Float64Array>(name).data[b] = v;
  }
  sim.state.agents.column<Uint8Array>(GENETICS_COLUMNS.genomeFormed.name).data[a] = 1;
  sim.state.agents.column<Uint8Array>(GENETICS_COLUMNS.genomeFormed.name).data[b] = 1;
  f64(sim, GENETICS_COLUMNS.learningRate.name)[a] = 0.7;
  f64(sim, GENETICS_COLUMNS.learningRate.name)[b] = 1.3;
  const mem = createMemory(sim);
  mem.refresh();
  const P1 = cue(CueKind.PLACE, 1);
  const P2 = cue(CueKind.PLACE, 2);
  mem.push(a, keyOf(STONE, Act.CONSUME), keyOf(P1, 0), 10, 0, 0, 0.1);
  mem.push(a, keyOf(BERRY, Act.CONSUME), keyOf(P2, 0), 11, 0, 0, 0.1);
  mem.push(a, keyOf(SELF_CUE, Act.REST), keyOf(P1, 0), 12, 0, 0, 0.1);
  mem.push(a, keyOf(cue(CueKind.INDIVIDUAL, 99), Act.ATTEND), keyOf(P2, 0), 13, 0, 0, 0.1);
  const deer = cue(CueKind.CLASS, 50);
  const look = lookAt(P1, [
    [BERRY, 3, 7, PerceptSource.CELL],
    [deer, 40, 1, PerceptSource.ANIMAL],
    [cue(CueKind.INDIVIDUAL, 99), 12, 99, PerceptSource.AGENT],
    [cue(CueKind.INDIVIDUAL, 98), 90, 98, PerceptSource.AGENT],
  ]);
  const out = new Uint32Array(16);
  const n = mem.hearingContext(a, look, 3, out);
  assert.deepEqual(Array.from(out.slice(0, n)), [cue(CueKind.INDIVIDUAL, 99), deer, cue(CueKind.INDIVIDUAL, 99), P2, SELF_CUE, P1, BERRY, P2], 'no node held');
  mem.readDials(b);
  assert.equal(mem.learningRateOf(a), 0.7);
  assert.equal(mem.dials.learningRate, 1.3, 'the dials of the agent last read are left alone');
});

test('in a running world a message taken in is decoded at the next look; with signals left out it waits undecoded; the observer reads lexicons as minds do', () => {
  const run = (signals: boolean) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(11)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    raw.world.circumscription = 0.2;
    raw.founders = { count: 10, radiusM: 200 };
    let pipeline = SIM_PIPELINE.slice();
    if (!signals) pipeline = pipeline.map((d) => (d.name === 'mind' ? mindSystem(createMemory, { signals: false }) : d));
    const sim = createSim(validateConfig(raw), pipeline);
    stepSim(sim, 30);
    const agents = sim.state.agents;
    const living: number[] = [];
    for (let k = 0; k < agents.highWater; k++) if (agents.alive.data[k] === 1) living.push(k);
    const [b, s] = living;
    // A message as if taken in: a token named while pointing at the listener itself.
    hear(sim, b, s, [{ mime: Act.REST }, { src: PerceptSource.AGENT, ref: idOf(sim, b), tok: 31337 }]);
    for (let t = 0; t < sim.config.time.ticksPerDay && u8(sim, HEARD_COLUMNS.heardN.name)[b] !== 0; t++) stepSim(sim, 1);
    const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
    return { sim, b, tally };
  };
  const on = run(true);
  assert.equal(u8(on.sim, HEARD_COLUMNS.heardN.name)[on.b], 0, 'decoded within a day');
  assert.ok(on.tally[ActTally.MESSAGES_DECODED] >= 1 && on.tally[ActTally.TOKENS_GROUNDED] >= 1);
  const L = SIGNALS.lexicon;
  const tok = u32(on.sim, LEXICON_COLUMNS.lexTok.name);
  const ref = u32(on.sim, LEXICON_COLUMNS.lexRef.name);
  const w = on.sim.state.agents.column<Float32Array>(LEXICON_COLUMNS.lexW.name).data;
  let found = false;
  for (let e = on.b * L; e < (on.b + 1) * L; e++) if (tok[e] === 31337 && ref[e] === personCue(on.sim, on.b)) found = true;
  assert.ok(found, 'bound to its own person');
  const rate = f64(on.sim, GENETICS_COLUMNS.learningRate.name)[on.b];
  const means = lexiconMeaning(tok, ref, w, on.b * L, 31337);
  assert.equal(means, rate >= 1 ? personCue(on.sim, on.b) : 0, `by its learningRate (${rate.toFixed(2)})`);
  const seen = getObserver('lexicons').observe(viewOf(on.sim));
  assert.ok(seen.holders >= 1 && seen.entries >= 1);
  assert.equal(seen.understood >= 1, means !== 0);

  const off = run(false);
  assert.ok(u8(off.sim, HEARD_COLUMNS.heardN.name)[off.b] !== 0, 'nothing decodes with signals left out');
  assert.equal(off.tally[ActTally.MESSAGES_DECODED], 0);
});

test('the lexicons observer: tokens understood by two or more of the living, and the pairs that read them alike', () => {
  const { sim, slots } = world(56, 3);
  const L = SIGNALS.lexicon;
  const tok = u32(sim, LEXICON_COLUMNS.lexTok.name);
  const ref = u32(sim, LEXICON_COLUMNS.lexRef.name);
  const w = sim.state.agents.column<Float32Array>(LEXICON_COLUMNS.lexW.name).data;
  const put = (slot: number, e: number, t: number, r: number, wt: number) => {
    tok[slot * L + e] = t;
    ref[slot * L + e] = r;
    w[slot * L + e] = wt;
  };
  put(slots[0], 0, 10, BERRY, 1);
  put(slots[1], 0, 10, BERRY, 2);
  put(slots[2], 0, 10, STONE, 1);
  put(slots[2], 1, 11, HERE, 0.5);
  const seen = getObserver('lexicons').observe(viewOf(sim));
  assert.deepEqual(
    [seen.minds, seen.holders, seen.entries, seen.tokens, seen.understood, seen.sharedTokens, seen.understoodPairs, seen.pairsAlike],
    [3, 3, 4, 4, 3, 1, 3, 1],
  );
});
