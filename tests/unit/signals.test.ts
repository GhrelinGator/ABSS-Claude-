// Signals, Floor 1 as built in 5.2 (docs/DESIGN.md §6.8.1–§6.8.5): a speaker refers to its record of most worth in
// its episodic buffer (the act mimed, then its target, place and node); present referents are pointed at, named too
// once a token is held; absent ones are said by token, made up at the coining dial's chance, or left out; a token is
// said only for what it means to the speaker; the act walks to within voice range, is seen at its addressee, and is
// done when the addressee, attending the speaker, takes the message in, as does anyone else attending within range;
// attend then ends done; a bout fails when the addressee is seen asleep, and runs out of time unattended; signal is
// offered only on named persons not seen asleep and only with something to say; and in a running world signals are
// begun, while with `signals: false` none is.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { GENETICS_COLUMNS, GENE_DIALS, DialIndex } from '../../src/sim/body/genetics.ts';
import { Effort, METABOLISM } from '../../src/sim/body/metabolism.ts';
import { ACT_COLUMNS, ACTS, ACT_TALLY_PART, Act, ActEnd, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import type { Acts } from '../../src/sim/mind/acts.ts';
import { CHOICE, Candidates, gatherCandidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CLASS, CueKind, SELF_CUE, cue, cuePayload, plantClass } from '../../src/sim/mind/cues.ts';
import { COINING_PROPENSITY, MIND_DIAL_DEFAULTS } from '../../src/sim/mind/dials.ts';
import { MEMORY, createMemory, keyOf } from '../../src/sim/mind/memory.ts';
import { HEARD_COLUMNS, MESSAGE_COLUMNS, MESSAGE_SLOTS, POINT_PLACE } from '../../src/sim/mind/message.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { Motion, PerceptSource, Percepts, SEEN_COLUMNS, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { LEXICON_COLUMNS, SIGNALS, coiningChance, createSignals, declareSignals } from '../../src/sim/mind/signals.ts';
import type { Signals } from '../../src/sim/mind/signals.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const NO_DRIVES = new Float64Array(CHANNELS);
const BERRY = cue(CueKind.CLASS, plantClass(2, 0));

/** Declares what minds keep, without any mind choosing: bodies stay where a test puts them. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.signalsDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareSignals(state);
  },
  create: () => () => {},
});

/** A small world at noon on the first day, the animals gone, and the centre of a dry square of radius 8 cells. */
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
const f32 = (sim: Sim, name: string) => sim.state.agents.column<Float32Array>(name).data;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];
const personCue = (sim: Sim, slot: number) => cue(CueKind.INDIVIDUAL, idOf(sim, slot));
const setDial = (sim: Sim, slot: number, v: number) => (f64(sim, GENETICS_COLUMNS.coiningPropensity.name)[slot] = v);

/** A stand-in for memory's door: always recalls `rec` (act, target cue, place cue, node cue). */
function recallOf(rec: [number, number, number, number]): (slot: number, out: Uint32Array) => boolean {
  return (_slot, out) => {
    for (let i = 0; i < 4; i++) out[i] = rec[i];
    return true;
  };
}

/** The message on speaker `s`: per slot [pointing source, pointing ref, pointing cue, token, mime]. */
function message(sim: Sim, s: number): number[][] {
  const n = u8(sim, MESSAGE_COLUMNS.msgN.name)[s];
  const out: number[][] = [];
  for (let q = 0; q < n; q++) {
    const j = s * MESSAGE_SLOTS + q;
    out.push([
      u8(sim, MESSAGE_COLUMNS.msgPtSrc.name)[j],
      f64(sim, MESSAGE_COLUMNS.msgPtRef.name)[j],
      u32(sim, MESSAGE_COLUMNS.msgPtCue.name)[j],
      u32(sim, MESSAGE_COLUMNS.msgTok.name)[j],
      u8(sim, MESSAGE_COLUMNS.msgMime.name)[j],
    ]);
  }
  return out;
}

function signalsOn(sim: Sim, coining = true): { sig: Signals; tally: Float64Array } {
  const tally = new Float64Array(ActTally.LENGTH);
  const sig = createSignals(sim, tally, { coining });
  sig.refresh();
  return { sig, tally };
}

/** A look with nothing in it but its place. */
function emptyLook(place: number): Percepts {
  const look = new Percepts();
  look.place = place;
  return look;
}

test('the dial and the act: coining a liability centred on 0, appended 23rd; signal act 17; speaking a little above standing', () => {
  assert.equal(GENE_DIALS[DialIndex.COINING_PROPENSITY].dial, COINING_PROPENSITY, 'appended 23rd (5.4 appended two after it)');
  assert.equal(DialIndex.COINING_PROPENSITY, 22);
  const g = GENE_DIALS[DialIndex.COINING_PROPENSITY];
  assert.equal(COINING_PROPENSITY.neutral, 0);
  assert.ok(COINING_PROPENSITY.min < 0 && g.foundersFrom === -2 && g.foundersTo === 2, 'centred on its neutral 0');
  assert.equal(MIND_DIAL_DEFAULTS.coiningPropensity, 0, 'a mind without a genome makes up nothing');
  assert.deepEqual([coiningChance(-1), coiningChance(0), coiningChance(0.3), coiningChance(1), coiningChance(3)], [0, 0, 0.3, 1, 1]);
  assert.equal(Act.SIGNAL, 17);
  assert.equal(ACTS.voiceM, 23);
  assert.equal(ACTS.limitHours[Act.SIGNAL], 1);
  assert.ok(METABOLISM.effortRatio[Effort.SPEAK] > METABOLISM.effortRatio[Effort.STILL] && METABOLISM.effortRatio[Effort.SPEAK] < METABOLISM.effortRatio[Effort.LIGHT]);
  // 153 since 5.2 (signal at each of four persons); 156 since 4.4l (three persons' spots, §5.18.2).
  assert.equal(CHOICE.most, 156);
});

test('a speaker mimes the act; absent referents are said by token, made up at the coining dial, or left out', () => {
  const { sim, x, y } = patch(41);
  const a = spawnWithBody(sim, x, y);
  const here = cue(CueKind.PLACE, 3);
  const there = cue(CueKind.PLACE, 7);
  const node = cue(CueKind.NODE, 5);
  const rec: [number, number, number, number] = [Act.CONSUME, BERRY, there, node];

  // At a dial of 0 nothing is made up: the act alone is shown.
  const off = signalsOn(sim);
  setDial(sim, a, -0.5);
  assert.ok(off.sig.draft(a, recallOf(rec)));
  off.sig.commit(a, emptyLook(here), 100);
  assert.deepEqual(message(sim, a), [[0, 0, 0, 0, Act.CONSUME]]);
  assert.equal(off.sig.lexiconSize(a), 0);
  assert.equal(off.tally[ActTally.TOKENS_COINED], 0);

  // At a dial of 1 or more each absent referent gets a token, bound to it at weight 1, without a draw.
  setDial(sim, a, 1.5);
  const rng = u32(sim, 'rng');
  const before = Array.from(rng.slice(a * 4, a * 4 + 4));
  off.sig.draft(a, recallOf(rec));
  off.sig.commit(a, emptyLook(here), 101);
  const m = message(sim, a);
  assert.equal(m.length, 4, 'the act, the berry, the place, the node');
  assert.deepEqual(m[0], [0, 0, 0, 0, Act.CONSUME]);
  for (const s of m.slice(1)) assert.ok(s[0] === 0 && s[3] !== 0 && s[4] === 0, 'a token and no pointing');
  assert.equal(off.sig.lexiconSize(a), 3);
  assert.equal(off.sig.meaningOf(a, m[1][3]), BERRY);
  assert.equal(off.sig.meaningOf(a, m[2][3]), there);
  assert.equal(off.sig.meaningOf(a, m[3][3]), node);
  assert.equal(off.sig.tokenFor(a, BERRY), m[1][3]);
  assert.equal(off.tally[ActTally.TOKENS_COINED], 3);
  assert.notDeepEqual(Array.from(rng.slice(a * 4, a * 4 + 4)), before, 'ids come from its own stream');

  // Said again, the same tokens: nothing new is made up.
  off.sig.draft(a, recallOf(rec));
  off.sig.commit(a, emptyLook(here), 102);
  assert.deepEqual(message(sim, a), m);
  assert.equal(off.sig.lexiconSize(a), 3);

  // With coining left out, a speaker at the top of the dial makes nothing up.
  const { sim: sim2, x: x2, y: y2 } = patch(41);
  const b = spawnWithBody(sim2, x2, y2);
  setDial(sim2, b, 4);
  const none = signalsOn(sim2, false);
  none.sig.draft(b, recallOf(rec));
  none.sig.commit(b, emptyLook(here), 100);
  assert.deepEqual(message(sim2, b), [[0, 0, 0, 0, Act.CONSUME]]);
  assert.equal(none.sig.lexiconSize(b), 0);

  // At a dial between 0 and 1, about that share of referents gets a token.
  const { sim: sim3, x: x3, y: y3 } = patch(42);
  const c = spawnWithBody(sim3, x3, y3);
  setDial(sim3, c, 0.25);
  const some = signalsOn(sim3);
  let made = 0;
  for (let i = 0; i < 200; i++) {
    some.sig.draft(c, recallOf([Act.CONSUME, cue(CueKind.CLASS, 1 + (i % 40)), cue(CueKind.PLACE, 1000 + i), 0]));
    some.sig.commit(c, emptyLook(here), 200 + i);
    made = some.tally[ActTally.TOKENS_COINED];
  }
  assert.ok(made > 60 && made < 140, `about a quarter of 400 absent referents (${made})`);
});

test('present referents are pointed at and never made up; named too once a token is held; the speaker itself; the place stood in', () => {
  const { sim, x, y } = patch(43);
  const a = spawnWithBody(sim, x, y);
  const o = spawnWithBody(sim, x + 5, y);
  setDial(sim, a, 2);
  const here = cue(CueKind.PLACE, 3);
  const { sig } = signalsOn(sim);

  // The berry seen at two cells, the place it stands in: pointed at the nearer cell and at the ground.
  const look = emptyLook(here);
  look.push(BERRY, 30, x + 30, y, 77, PerceptSource.CELL);
  look.push(BERRY, 12, x + 12, y, 78, PerceptSource.CELL);
  look.push(personCue(sim, o), 5, x + 5, y, idOf(sim, o), PerceptSource.AGENT);
  sig.draft(a, recallOf([Act.CONSUME, BERRY, here, 0]));
  sig.commit(a, look, 10);
  assert.deepEqual(message(sim, a), [
    [0, 0, 0, 0, Act.CONSUME],
    [PerceptSource.CELL, 78, BERRY, 0, 0],
    [POINT_PLACE, cuePayload(here), here, 0, 0],
  ]);
  assert.equal(sig.lexiconSize(a), 0, 'nothing present is made up');

  // Absent, the berry gets a token; present again, it is named while pointed at.
  sig.draft(a, recallOf([Act.CONSUME, BERRY, here, 0]));
  sig.commit(a, emptyLook(here), 11);
  const tok = message(sim, a)[1][3];
  assert.ok(tok !== 0);
  sig.draft(a, recallOf([Act.CONSUME, BERRY, here, 0]));
  sig.commit(a, look, 12);
  assert.deepEqual(message(sim, a)[1], [PerceptSource.CELL, 78, BERRY, tok, 0]);

  // A person in view is pointed at; the speaker itself always is.
  sig.draft(a, recallOf([Act.TOUCH, personCue(sim, o), here, 0]));
  sig.commit(a, look, 13);
  assert.deepEqual(message(sim, a)[1], [PerceptSource.AGENT, idOf(sim, o), personCue(sim, o), 0, 0]);
  sig.draft(a, recallOf([Act.REST, SELF_CUE, here, 0]));
  sig.commit(a, emptyLook(here), 14);
  assert.deepEqual(message(sim, a)[1], [PerceptSource.AGENT, idOf(sim, a), personCue(sim, a), 0, 0]);
});

test('the lexicon: a token means its strongest referent once that reaches 1 (T-045); said only for what it means; the least used replaced', () => {
  const { sim, x, y } = patch(44);
  const a = spawnWithBody(sim, x, y);
  const { sig } = signalsOn(sim);
  const L = SIGNALS.lexicon;
  const tok = u32(sim, LEXICON_COLUMNS.lexTok.name);
  const ref = u32(sim, LEXICON_COLUMNS.lexRef.name);
  const w = f32(sim, LEXICON_COLUMNS.lexW.name);
  const used = u32(sim, LEXICON_COLUMNS.lexUsed.name);
  const put = (e: number, t: number, r: number, wt: number, u = 0) => {
    tok[a * L + e] = t;
    ref[a * L + e] = r;
    w[a * L + e] = wt;
    used[a * L + e] = u;
  };
  const P = cue(CueKind.PLACE, 9);
  put(0, 501, BERRY, 1);
  put(1, 501, P, 1);
  assert.equal(sig.meaningOf(a, 501), BERRY, 'a tie goes to the lower cue');
  put(1, 501, P, 1.2);
  assert.equal(sig.meaningOf(a, 501), P);
  assert.equal(sig.tokenFor(a, BERRY), 0, 'not said for what it does not mean');
  assert.equal(sig.tokenFor(a, P), 501);
  put(2, 502, P, 0.5);
  assert.equal(sig.meaningOf(a, 502), 0, 'a weight under 1 means nothing');
  put(2, 502, P, 2);
  assert.equal(sig.tokenFor(a, P), 502, 'the token with the largest weight to it');
  put(3, 503, BERRY, 0.4);
  put(4, 503, P, 0.6);
  put(5, 503, cue(CueKind.PLACE, 10), 0.4);
  assert.equal(sig.meaningOf(a, 503), 0, 'weight spread over referents means nothing until one reaches 1');
  // Full: a made-up token takes the place of the entry used least recently.
  for (let e = 0; e < L; e++) put(e, 1000 + e, cue(CueKind.CLASS, 1 + (e % 50)), 1, 500 + e);
  used[a * L + 37] = 3;
  setDial(sim, a, 3);
  sig.draft(a, recallOf([Act.CONSUME, cue(CueKind.CLASS, 60), cue(CueKind.PLACE, 3), 0]));
  sig.commit(a, emptyLook(cue(CueKind.PLACE, 3)), 900);
  assert.equal(ref[a * L + 37], cue(CueKind.CLASS, 60));
  assert.equal(used[a * L + 37], 900);
  assert.equal(sig.lexiconSize(a), L);
});

test('recall: the record of largest |worth|, harms included, the newest on a tie, nothing under the least worth remembered', () => {
  const raw = JSON.parse(JSON.stringify(defaultConfig(3)));
  raw.world.widthCells = 24;
  raw.world.heightCells = 24;
  raw.world.circumscription = 0.2;
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  const slot = spawnWithBody(sim, 1000, 1000);
  for (const [name, v] of Object.entries(MIND_DIAL_DEFAULTS)) sim.state.agents.column<Float64Array>(name).data[slot] = v;
  const mem = createMemory(sim);
  mem.refresh();
  const out = new Uint32Array(4);
  const P1 = cue(CueKind.PLACE, 1);
  const P2 = cue(CueKind.PLACE, 2);
  assert.equal(mem.recallEpisode(slot, out), false, 'an empty buffer: nothing to say');
  mem.push(slot, keyOf(BERRY, Act.CONSUME), keyOf(P1, 0), 10, 0, 0, MEMORY.rememberAbove / 2);
  assert.equal(mem.recallEpisode(slot, out), false, 'worth under the least remembered');
  mem.push(slot, keyOf(BERRY, Act.CONSUME), keyOf(P1, 0), 11, 0, 0, 0.2);
  mem.push(slot, keyOf(cue(CueKind.CLASS, CLASS.standing), Act.CONSUME), keyOf(P2, 0), 12, 0, 0, -0.3);
  assert.equal(mem.recallEpisode(slot, out), true);
  assert.deepEqual(Array.from(out), [Act.CONSUME, cue(CueKind.CLASS, CLASS.standing), P2, 0], 'a harm counts by its size');
  mem.push(slot, keyOf(SELF_CUE, Act.REST), keyOf(P1, 0), 13, 0, 0, 0.3);
  mem.recallEpisode(slot, out);
  assert.deepEqual(Array.from(out), [Act.REST, SELF_CUE, P1, 0], 'the newest on a tie');
  // A node key is said only while the node is held.
  mem.push(slot, keyOf(BERRY, Act.CONSUME), keyOf(P1, 0), 14, keyOf(cue(CueKind.NODE, 4), Act.CONSUME), 0, 0.9);
  mem.recallEpisode(slot, out);
  assert.deepEqual(Array.from(out), [Act.CONSUME, BERRY, P1, 0], 'node 4 is not held');
});

/** Begin a signal by `s` at `t`, its message drafted from `rec`. */
function beginSignal(sim: Sim, acts: Acts, sig: Signals, s: number, t: number): void {
  sig.draft(s, recallOf([Act.REST, SELF_CUE, cue(CueKind.PLACE, 1), 0]));
  sig.commit(s, emptyLook(cue(CueKind.PLACE, 1)), sim.state.tick);
  acts.begin(s, Act.SIGNAL, personCue(sim, t), PerceptSource.AGENT, idOf(sim, t), f64(sim, 'x')[t], f64(sim, 'y')[t], NO_DRIVES, 0);
}

function attendTo(sim: Sim, acts: Acts, b: number, s: number): void {
  acts.begin(b, Act.ATTEND, personCue(sim, s), PerceptSource.AGENT, idOf(sim, s), f64(sim, 'x')[s], f64(sim, 'y')[s], NO_DRIVES, 0);
}

test('the act: walks to within voice range, is seen at its addressee, done when the addressee attending takes it in; others attending in range overhear; attend then ends done', () => {
  const { sim, x, y } = patch(45);
  const s = spawnWithBody(sim, x, y);
  const t = spawnWithBody(sim, x + 100, y);
  const d = spawnWithBody(sim, x + 110, y + 5);
  const far = spawnWithBody(sim, x + 160, y);
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  const sig = createSignals(sim, tally, {});
  acts.refresh();
  sig.refresh();
  const kind = u8(sim, ACT_COLUMNS.actKind.name);
  const end = u8(sim, ACT_COLUMNS.actEnd.name);

  beginSignal(sim, acts, sig, s, t);
  acts.run(s);
  assert.equal(end[s], ActEnd.GOING);
  const dist = () => Math.hypot(f64(sim, 'x')[t] - f64(sim, 'x')[s], f64(sim, 'y')[t] - f64(sim, 'y')[s]);
  assert.ok(dist() <= ACTS.voiceM && dist() > ACTS.voiceM / 4, `within voice range, not beside it (${dist().toFixed(1)} m)`);
  assert.deepEqual([u8(sim, SEEN_COLUMNS.seenAct.name)[s], u32(sim, SEEN_COLUMNS.seenWho.name)[s]], [Act.SIGNAL, idOf(sim, t)]);
  assert.equal(u8(sim, 'effort')[s], Effort.SPEAK);
  assert.equal(tally[ActTally.SIGNAL_TICKS], 1);

  // No one attends: nothing taken in, the bout goes on.
  sig.takeIn(acts, sim.state.tick);
  assert.equal(end[s], ActEnd.GOING);
  assert.equal(u8(sim, HEARD_COLUMNS.heardN.name)[t], 0);

  // The addressee and another attend within range, a third attends from beyond it.
  attendTo(sim, acts, t, s);
  attendTo(sim, acts, d, s);
  attendTo(sim, acts, far, s);
  sim.state.tick += 1;
  acts.refresh();
  for (const b of [s, t, d, far]) acts.run(b);
  assert.ok(Math.hypot(f64(sim, 'x')[d] - f64(sim, 'x')[s], f64(sim, 'y')[d] - f64(sim, 'y')[s]) <= ACTS.voiceM);
  sig.takeIn(acts, sim.state.tick);
  assert.equal(end[s], ActEnd.DONE, 'the addressee took it in');
  for (const b of [t, d]) {
    assert.equal(u8(sim, HEARD_COLUMNS.heardN.name)[b], 3, 'the act, the speaker itself, the place it stands in');
    assert.equal(u32(sim, HEARD_COLUMNS.heardFrom.name)[b], idOf(sim, s));
    assert.equal(f64(sim, HEARD_COLUMNS.heardTick.name)[b], sim.state.tick);
    assert.equal(u8(sim, HEARD_COLUMNS.heardMime.name)[b * MESSAGE_SLOTS], Act.REST);
  }
  assert.equal(u8(sim, HEARD_COLUMNS.heardN.name)[far], 0, 'beyond voice range');
  assert.deepEqual([tally[ActTally.MESSAGES_TAKEN_IN], tally[ActTally.MESSAGES_DELIVERED]], [2, 1]);

  // The next act step ends the listeners' attend, done; the one that heard nothing goes on.
  sim.state.tick += 1;
  acts.refresh();
  for (const b of [t, d, far]) acts.run(b);
  assert.deepEqual([end[t], end[d], end[far]], [ActEnd.DONE, ActEnd.DONE, ActEnd.GOING]);
  assert.equal(kind[t], Act.ATTEND);
});

test('a bout fails when its addressee is seen asleep, and runs out of time when no one takes it in', () => {
  const { sim, x, y } = patch(46);
  const s = spawnWithBody(sim, x, y);
  const t = spawnWithBody(sim, x + 50, y);
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  const sig = createSignals(sim, tally, {});
  acts.refresh();
  sig.refresh();
  const end = u8(sim, ACT_COLUMNS.actEnd.name);
  u8(sim, SEEN_COLUMNS.seenMotion.name)[t] = Motion.ASLEEP;
  beginSignal(sim, acts, sig, s, t);
  acts.run(s);
  assert.equal(end[s], ActEnd.FAILED, 'seen asleep');

  u8(sim, SEEN_COLUMNS.seenMotion.name)[t] = Motion.STILL;
  beginSignal(sim, acts, sig, s, t);
  const limit = acts.limitTicks(Act.SIGNAL);
  const going = (slot: number) => end[slot] === ActEnd.GOING;
  for (let i = 0; i < limit && going(s); i++) {
    acts.run(s);
    sig.takeIn(acts, sim.state.tick);
    sim.state.tick += 1;
    acts.refresh();
  }
  assert.equal(end[s], ActEnd.FAILED, 'out of time');
  assert.equal(tally[ActTally.FAILED + Act.SIGNAL], 2);
  assert.equal(tally[ActTally.SIGNAL_TICKS], limit);
});

test('signal is offered on each named person not seen asleep, and only with something to say', () => {
  const look = new Percepts();
  const figure = cue(CueKind.CLASS, CLASS.figure);
  look.push(cue(CueKind.INDIVIDUAL, 7), 10, 10, 0, 7, PerceptSource.AGENT);
  look.push(cue(CueKind.INDIVIDUAL, 8), 12, 12, 0, 8, PerceptSource.AGENT);
  look.motion[1] = Motion.ASLEEP;
  look.push(figure, 300, 300, 0, 9, PerceptSource.AGENT);
  const order = new Int32Array(Percepts.CAPACITY);
  const cands = new Candidates();
  const signals = (says: boolean) => {
    gatherCandidates(look, new Float64Array(2), new Uint32Array(2), 0, order, cands, false, false, false, 0, says);
    const out: number[] = [];
    for (let i = 0; i < cands.n; i++) if (cands.act[i] === Act.SIGNAL) out.push(cands.ref[i]);
    return out;
  };
  assert.deepEqual(signals(true), [7], 'the named person awake, not the sleeper nor the shape');
  assert.deepEqual(signals(false), [], 'nothing to say, nothing offered');
});

test('in a running world founders signal, every token said is the speaker’s own, and with signals left out none is begun or taken in', () => {
  const run = (signals: boolean) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(11)));
    raw.world.widthCells = 64;
    raw.world.heightCells = 64;
    raw.world.circumscription = 0.2;
    raw.founders = { count: 30, radiusM: 300 };
    let lexOk = true;
    const check: SystemDef = defineSystem({
      name: 'fixture.signalCheck',
      create: (sim) => () => {
        const agents = sim.state.agents;
        const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
        const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
        const lexTok = agents.column<Uint32Array>(LEXICON_COLUMNS.lexTok.name).data;
        const msgTok = agents.column<Uint32Array>(MESSAGE_COLUMNS.msgTok.name).data;
        for (let s = 0; s < agents.highWater; s++) {
          if (agents.alive.data[s] !== 1 || kind[s] !== Act.SIGNAL || start[s] !== sim.state.tick) continue;
          for (let q = 0; q < MESSAGE_SLOTS; q++) {
            const t = msgTok[s * MESSAGE_SLOTS + q];
            if (t === 0) continue;
            let held = false;
            for (let e = 0; e < SIGNALS.lexicon; e++) if (lexTok[s * SIGNALS.lexicon + e] === t) held = true;
            if (!held) lexOk = false;
          }
        }
      },
    });
    let pipeline = SIM_PIPELINE.slice();
    if (!signals) pipeline = pipeline.map((d) => (d.name === 'mind' ? mindSystem(createMemory, { signals: false }) : d));
    pipeline.splice(pipeline.findIndex((d) => d.name === 'mind') + 1, 0, check);
    const sim = createSim(validateConfig(raw), pipeline);
    const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
    for (let day = 0; day < 6 && (!signals || tally[ActTally.BEGUN + Act.SIGNAL] < 5); day++) stepSim(sim, sim.config.time.ticksPerDay);
    return { tally, lexOk };
  };
  const on = run(true);
  assert.ok(on.tally[ActTally.BEGUN + Act.SIGNAL] >= 5, `signals begun (${on.tally[ActTally.BEGUN + Act.SIGNAL]})`);
  assert.ok(on.tally[ActTally.SLOTS_SAID] >= on.tally[ActTally.BEGUN + Act.SIGNAL], 'every message shows its act');
  assert.ok(on.lexOk, 'tokens said are in the speaker’s lexicon');
  const off = run(false);
  assert.equal(off.tally[ActTally.BEGUN + Act.SIGNAL], 0);
  assert.equal(off.tally[ActTally.MESSAGES_TAKEN_IN], 0);
  assert.equal(off.tally[ActTally.TOKENS_COINED], 0);
});
