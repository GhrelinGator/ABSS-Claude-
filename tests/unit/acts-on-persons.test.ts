// Acts on persons (docs/DESIGN.md §5.8): give puts a held thing into a free hand of a person who is awake
// and can hold it; take pulls what a person holds, freely from a sleeper and against an awake holder's grip
// (the stronger grip usually wins, by the square of the grips); strike with a held thing wounds, bleeds and
// can kill, and a death by shock soon after counts as killed by blows; touch keeps the bodies in contact, so
// exposure counts each against the other's skin; follow keeps within 10 m as the person moves and loses it
// past 600 m; attend stands and watches; choice offers each of them only where physics allows; and the six
// new act kinds fit an association key.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { SURROUNDINGS } from '../../src/sim/body/heat.ts';
import { INJURY_COLUMNS, strikeBody } from '../../src/sim/body/injury.ts';
import { BODY_PARTS, DeathCause } from '../../src/sim/body/metabolism.ts';
import { ACT_COLUMNS, ACTS, ACT_KINDS, Act, ActEnd, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import type { Acts } from '../../src/sim/mind/acts.ts';
import { Candidates, gatherCandidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel, createInteroception } from '../../src/sim/mind/interoception.ts';
import { CLASS, CueKind, cue } from '../../src/sim/mind/cues.ts';
import { actOfKey, cueOfKey, keyOf } from '../../src/sim/mind/memory.ts';
import { Motion, PerceptSource, Percepts, SEEN_COLUMNS, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { Material, OBJECT_STORE, spawnObject } from '../../src/sim/world/materials.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const NO_DRIVES = new Float64Array(CHANNELS);
const POLE = cue(CueKind.CLASS, CLASS.longWood);
const FIGURE = cue(CueKind.CLASS, CLASS.figure);

/** Declares what minds keep, without any mind choosing: bodies stay where a test puts them. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.personsDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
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

function handOn(sim: Sim): { acts: Acts; tally: Float64Array } {
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  acts.refresh();
  return { acts, tally };
}

/** Put a new object of `kg` and `edge` into agent `slot`'s hand `hand`; returns its id. */
function holdIn(sim: Sim, slot: number, hand: number, kg: number, lengthM: number, edge: number): number {
  const objects = sim.state.store(OBJECT_STORE);
  const o = spawnObject(sim, Material.WOOD, f64(sim, 'x')[slot], f64(sim, 'y')[slot], kg, lengthM, edge);
  objects.column<Uint32Array>('holder').data[o] = idOf(sim, slot);
  u32(sim, ACT_COLUMNS.held.name)[slot * 2 + hand] = objects.id.data[o];
  return objects.id.data[o];
}

const holderOf = (sim: Sim, oid: number) => {
  const objects = sim.state.store(OBJECT_STORE);
  return objects.column<Uint32Array>('holder').data[objects.slotOf(oid)];
};
const hands = (sim: Sim, slot: number): [number, number] => [u32(sim, ACT_COLUMNS.held.name)[slot * 2], u32(sim, ACT_COLUMNS.held.name)[slot * 2 + 1]];

function sleepNow(sim: Sim, slot: number, on: boolean): void {
  u8(sim, ACT_COLUMNS.actKind.name)[slot] = on ? Act.SLEEP : Act.NONE;
  u8(sim, ACT_COLUMNS.actEnd.name)[slot] = on ? ActEnd.GOING : ActEnd.DONE;
}

/** Begin act `k` by `b` on person `c` (with `hand`) and run it for one tick; returns how it stands. */
function act(sim: Sim, acts: Acts, b: number, k: number, c: number, hand = 0): number {
  acts.begin(b, k, personCue(sim, c), PerceptSource.AGENT, idOf(sim, c), f64(sim, 'x')[c], f64(sim, 'y')[c], NO_DRIVES, 0, hand);
  acts.run(b);
  return u8(sim, ACT_COLUMNS.actEnd.name)[b];
}

const seen = (sim: Sim, slot: number) => [u8(sim, SEEN_COLUMNS.seenMotion.name)[slot], u8(sim, SEEN_COLUMNS.seenAct.name)[slot], u32(sim, SEEN_COLUMNS.seenCue.name)[slot], u32(sim, SEEN_COLUMNS.seenWho.name)[slot]];

test('give puts a held thing into a free hand of a person awake and able to hold it, and fails otherwise', () => {
  const { sim, x, y } = patch(31);
  const b = spawnWithBody(sim, x, y);
  const c = spawnWithBody(sim, x + 20, y);
  stepSim(sim, 1);
  const { acts, tally } = handOn(sim);
  const pole = holdIn(sim, b, 1, 2, 1.5, 0);
  // The giver's first thing held (in hand order), walked 20 m to the person.
  assert.equal(act(sim, acts, b, Act.GIVE, c, 0), ActEnd.DONE);
  assert.equal(holderOf(sim, pole), idOf(sim, c));
  assert.deepEqual(hands(sim, b), [0, 0]);
  assert.ok(hands(sim, c).includes(pole));
  assert.equal(tally[ActTally.GIVEN], 1);
  assert.deepEqual(seen(sim, b), [Motion.STILL, Act.GIVE, personCue(sim, c), idOf(sim, c)], 'seen giving to whom (20 m is under half a tick of walking)');

  // To a sleeper: a sleeping hand does not close on it.
  const stone = holdIn(sim, b, 0, 1, 0.1, 0);
  sleepNow(sim, c, true);
  assert.equal(act(sim, acts, b, Act.GIVE, c, 0), ActEnd.FAILED);
  assert.equal(holderOf(sim, stone), idOf(sim, b));
  sleepNow(sim, c, false);
  // To one whose hands are full.
  holdIn(sim, c, 1, 1, 0.1, 0);
  assert.equal(act(sim, acts, b, Act.GIVE, c, 0), ActEnd.FAILED);
  assert.equal(holderOf(sim, stone), idOf(sim, b));
  // Nothing to give.
  assert.equal(act(sim, acts, b, Act.GIVE, c, 1), ActEnd.FAILED, 'there is no second thing held');
});

test('take: freely from a sleeper; against an awake grip, won with chance Ft² ÷ (Ft² + Fh²)', () => {
  const { sim, x, y } = patch(32);
  const b = spawnWithBody(sim, x, y);
  const c = spawnWithBody(sim, x + 1, y);
  stepSim(sim, 1);
  const { acts, tally } = handOn(sim);
  const pole = holdIn(sim, c, 1, 2, 1.5, 0);
  const objects = sim.state.store(OBJECT_STORE);
  const putBack = () => {
    objects.column<Uint32Array>('holder').data[objects.slotOf(pole)] = idOf(sim, c);
    const held = u32(sim, ACT_COLUMNS.held.name);
    held[b * 2] = held[b * 2 + 1] = 0;
    held[c * 2] = 0;
    held[c * 2 + 1] = pole;
  };
  sleepNow(sim, c, true);
  assert.equal(act(sim, acts, b, Act.TAKE, c, 0), ActEnd.FAILED, 'its first hand holds nothing');
  assert.equal(act(sim, acts, b, Act.TAKE, c, 1), ActEnd.DONE, 'a sleeping hand gives it up');
  assert.equal(holderOf(sim, pole), idOf(sim, b));
  assert.deepEqual(hands(sim, c), [0, 0]);
  assert.deepEqual(seen(sim, b).slice(1), [Act.TAKE, personCue(sim, c), idOf(sim, c)]);
  sleepNow(sim, c, false);

  const share = (trials: number) => {
    let won = 0;
    for (let i = 0; i < trials; i++) {
      putBack();
      if (act(sim, acts, b, Act.TAKE, c, 1) === ActEnd.DONE) {
        won++;
        assert.equal(holderOf(sim, pole), idOf(sim, b));
      } else assert.equal(holderOf(sim, pole), idOf(sim, c), 'a lost pull leaves it where it was');
    }
    return won / trials;
  };
  // Two bodies of the same build: about half.
  const even = share(400);
  assert.ok(Math.abs(even - 0.5) < 0.08, `even grips: ${even}`);
  // The holder's arm at half use: Fh = Ft / 2, so 1 ÷ (1 + 1/4) = 0.8.
  f64(sim, INJURY_COLUMNS.armUse.name)[c] = 0.5;
  const weak = share(400);
  assert.ok(Math.abs(weak - 0.8) < 0.07, `the holder's arm at half: ${weak}`);
  // The taker's arm at half: 0.2.
  f64(sim, INJURY_COLUMNS.armUse.name)[c] = 1;
  f64(sim, INJURY_COLUMNS.armUse.name)[b] = 0.5;
  const weaker = share(400);
  assert.ok(Math.abs(weaker - 0.2) < 0.07, `the taker's arm at half: ${weaker}`);
  assert.equal(tally[ActTally.TAKES_WON] + tally[ActTally.TAKES_LOST], 1201);
  // Both hands full: nothing to pull for.
  f64(sim, INJURY_COLUMNS.armUse.name)[b] = 1;
  putBack();
  holdIn(sim, b, 0, 1, 0.1, 0);
  holdIn(sim, b, 1, 1, 0.1, 0);
  const lost = tally[ActTally.TAKES_LOST];
  assert.equal(act(sim, acts, b, Act.TAKE, c, 1), ActEnd.FAILED);
  assert.equal(tally[ActTally.TAKES_LOST], lost, 'no contest without a free hand');
});

test('strike a person: blows with a held thing wound and bleed, land more on a sleeper, and a death by shock soon after is by blows', () => {
  const { sim, x, y } = patch(33);
  const b = spawnWithBody(sim, x, y);
  const c = spawnWithBody(sim, x + 1, y);
  const d = spawnWithBody(sim, x + 1, y + 1);
  stepSim(sim, 1);
  const { acts, tally } = handOn(sim);
  assert.equal(act(sim, acts, b, Act.STRIKE, c), ActEnd.FAILED, 'nothing held: no blow');
  holdIn(sim, b, 0, 0.4, 0.2, 0);
  // Light blunt blows on an awake body (a stick of 0.4 kg and 0.2 m, about 16 J since T-030's lever, under
  // 21 J): a bruise, no split skin and no bleeding (T-029), marked as struck.
  const landed = (target: number, tries: number) => {
    const before = tally[ActTally.BLOWS_ON_PERSONS];
    for (let i = 0; i < tries; i++) assert.equal(act(sim, acts, b, Act.STRIKE, target), ActEnd.DONE);
    return (tally[ActTally.BLOWS_ON_PERSONS] - before) / (tries * ACTS.blows);
  };
  const awake = landed(c, 20);
  assert.ok(f64(sim, INJURY_COLUMNS.bruiseJ.name)[c] > 0);
  assert.equal(f64(sim, INJURY_COLUMNS.woundCm2.name)[c], 0);
  assert.equal(f64(sim, INJURY_COLUMNS.bloodLostL.name)[c] + f64(sim, INJURY_COLUMNS.bleedMlMin.name)[c], 0);
  assert.equal(f64(sim, INJURY_COLUMNS.struckAt.name)[c], sim.state.tick + 1);
  assert.deepEqual(seen(sim, b).slice(1), [Act.STRIKE, personCue(sim, c), idOf(sim, c)]);
  sleepNow(sim, d, true);
  const asleep = landed(d, 20);
  // A novice's precision 0.5: about a quarter of blows land on a body standing, half on a sleeper.
  assert.ok(Math.abs(awake - 0.25) < 0.1 && Math.abs(asleep - 0.5) < 0.12, `landed ${awake} awake, ${asleep} asleep`);

  // A heavy edged thing on a sleeper: it dies of shock within the hour, counted as killed by blows.
  const e = spawnWithBody(sim, x, y + 1);
  stepSim(sim, 1);
  const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)?.readings?.() as Float64Array;
  const shock = deaths[DeathCause.SHOCK];
  const h = handOn(sim);
  const held = u32(sim, ACT_COLUMNS.held.name);
  held[b * 2] = held[b * 2 + 1] = 0;
  holdIn(sim, b, 0, 3, 0.4, 1);
  sleepNow(sim, e, true);
  const eId = idOf(sim, e);
  // Two acts of five blows each: at a novice's precision about five land, each of some 350 J.
  act(sim, h.acts, b, Act.STRIKE, e);
  act(sim, h.acts, b, Act.STRIKE, e);
  assert.ok(h.tally[ActTally.BLOWS_ON_PERSONS] >= 2, `${h.tally[ActTally.BLOWS_ON_PERSONS]} blows landed`);
  for (let t = 0; t < 6 && sim.state.agents.slotOf(eId) >= 0; t++) stepSim(sim, 1);
  assert.equal(sim.state.agents.slotOf(eId), -1, 'dead within the hour');
  // The 20 beatings of the first two (about 25 and 50 landed blows of under 20 J each, below the 21 J at
  // which a blow's harm begins, T-029) bruised them and did not kill them (before T-029 they did).
  assert.equal(deaths[DeathCause.BLOWS], 1);
  for (const s of [c, d]) assert.equal(sim.state.agents.isAlive(s), true);
  assert.equal(sim.state.agents.isAlive(b), true);
  assert.equal(deaths[DeathCause.SHOCK], shock, 'not counted as plain shock');
});

test('a blow hurts: a 30 J blunt blow raises pain past the 0.1 that interrupts an act, and its bruise halves in two days', () => {
  const { sim, x, y } = patch(35);
  const c = spawnWithBody(sim, x, y);
  stepSim(sim, 1);
  const feel = createInteroception(sim);
  const drives = new Float64Array(CHANNELS);
  feel.refresh();
  feel.read(c, drives, 0);
  const before = drives[Channel.PAIN];
  strikeBody(sim, c, 30, 0);
  feel.read(c, drives, 0);
  assert.ok(drives[Channel.PAIN] - before > 0.1, `pain rose by ${drives[Channel.PAIN] - before}`);
  assert.equal(f64(sim, INJURY_COLUMNS.bruiseJ.name)[c], 30);
  assert.ok(f64(sim, INJURY_COLUMNS.woundCm2.name)[c] < 2, 'a blunt blow splits little skin');
  stepSim(sim, 2 * sim.config.time.ticksPerDay);
  const left = f64(sim, INJURY_COLUMNS.bruiseJ.name)[c];
  assert.ok(Math.abs(left - 15) < 0.2, `bruise after two days ${left} J`);
});

test('a blow harms only past 21 J (T-029): 200 blunt blows of 15 J bruise and hurt a sleeper but open no skin, bleed nothing and do not kill; a swing of a spade (167 J) bleeds; an edge cuts at any energy', () => {
  const { sim, x, y } = patch(36);
  const c = spawnWithBody(sim, x, y);
  const d = spawnWithBody(sim, x + 5, y);
  const e = spawnWithBody(sim, x + 10, y);
  stepSim(sim, 1);
  sleepNow(sim, c, true);
  const feel = createInteroception(sim);
  const drives = new Float64Array(CHANNELS);
  feel.refresh();
  feel.read(c, drives, 0);
  const calm = drives[Channel.PAIN];
  const cId = idOf(sim, c);
  // A man's full swing of a light thing: 15 J a blow, ten an hour for twenty hours.
  for (let hour = 0; hour < 20; hour++) {
    for (let i = 0; i < 10; i++) strikeBody(sim, c, 15, 0);
    if (hour === 0) {
      feel.read(c, drives, 0);
      assert.ok(drives[Channel.PAIN] - calm > 0.1, `ten blows of 15 J hurt: pain rose ${drives[Channel.PAIN] - calm}`);
      assert.equal(f64(sim, INJURY_COLUMNS.woundCm2.name)[c], 0, 'no skin split under 21 J');
      assert.equal(f64(sim, INJURY_COLUMNS.bleedMlMin.name)[c], 0, 'no bleeding under 21 J');
    }
    stepSim(sim, sim.config.time.ticksPerDay / 24);
  }
  assert.equal(sim.state.agents.slotOf(cId), c, '200 blows of 15 J do not kill');
  assert.equal(f64(sim, INJURY_COLUMNS.bloodLostL.name)[c], 0);
  // A man's mean energy with a spade (Siegenthaler et al. 2018): it splits skin and bleeds.
  strikeBody(sim, d, 167, 0);
  assert.ok(f64(sim, INJURY_COLUMNS.bleedMlMin.name)[d] > 0 && f64(sim, INJURY_COLUMNS.woundCm2.name)[d] > 0);
  // A keen edge (E = 4 × 5 J = 20 J, under the threshold) cuts skin but starts no bleeding.
  strikeBody(sim, e, 5, 1);
  assert.ok(f64(sim, INJURY_COLUMNS.woundCm2.name)[e] > 0, 'an edge cuts at any energy');
  assert.equal(f64(sim, INJURY_COLUMNS.bleedMlMin.name)[e], 0);
});

test('touch keeps the bodies in contact, so exposure counts each against the other; follow keeps within 10 m; attend stands and watches; both lose a person past 600 m', () => {
  const { sim, x, y } = patch(34);
  const b = spawnWithBody(sim, x, y);
  const c = spawnWithBody(sim, x + 30, y);
  stepSim(sim, 1);
  let { acts } = handOn(sim);
  const contact = f64(sim, SURROUNDINGS.contact.name);
  assert.equal(contact[c], 0);
  assert.equal(act(sim, acts, b, Act.TOUCH, c), ActEnd.GOING);
  const gap = () => Math.hypot(f64(sim, 'x')[b] - f64(sim, 'x')[c], f64(sim, 'y')[b] - f64(sim, 'y')[c]);
  assert.ok(gap() <= ACTS.touchM, `touching at ${gap()} m`);
  assert.deepEqual(seen(sim, b).slice(1), [Act.TOUCH, personCue(sim, c), idOf(sim, c)]);
  stepSim(sim, 1);
  assert.ok(f64(sim, SURROUNDINGS.contact.name)[c] > 0 && f64(sim, SURROUNDINGS.contact.name)[b] > 0, 'each against the other');

  // Follow: the person walks 100 m a tick; the follower keeps within 10 m.
  ({ acts } = handOn(sim));
  f64(sim, 'x')[c] = x + 50;
  acts.begin(b, Act.FOLLOW, personCue(sim, c), PerceptSource.AGENT, idOf(sim, c), x + 50, y, NO_DRIVES, 0);
  for (let i = 0; i < 3; i++) {
    f64(sim, 'y')[c] += 100;
    acts.run(b);
    assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[b], ActEnd.GOING);
    assert.ok(gap() <= ACTS.followM, `following at ${gap()} m`);
    assert.deepEqual(seen(sim, b).slice(1), [Act.FOLLOW, personCue(sim, c), idOf(sim, c)]);
  }
  f64(sim, 'x')[c] += 700;
  acts.run(b);
  assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[b], ActEnd.FAILED, 'lost past 600 m');

  // Attend: stands where it is.
  f64(sim, 'x')[c] = f64(sim, 'x')[b] + 50;
  f64(sim, 'y')[c] = f64(sim, 'y')[b];
  const [bx, by] = [f64(sim, 'x')[b], f64(sim, 'y')[b]];
  assert.equal(act(sim, acts, b, Act.ATTEND, c), ActEnd.GOING);
  assert.deepEqual([f64(sim, 'x')[b], f64(sim, 'y')[b]], [bx, by]);
  assert.deepEqual(seen(sim, b), [Motion.STILL, Act.ATTEND, personCue(sim, c), idOf(sim, c)]);
  f64(sim, 'x')[c] = bx + 700;
  acts.run(b);
  assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[b], ActEnd.FAILED);
});

test('choice offers the acts on persons only where physics allows, and the new act kinds fit an association key', () => {
  const look = new Percepts();
  look.n = 0;
  // A named person holding a pole in its second hand, 20 m off; a shape 300 m off.
  look.push(cue(CueKind.INDIVIDUAL, 7), 20, 20, 0, 7, PerceptSource.AGENT);
  look.holding[1] = POLE;
  look.push(FIGURE, 300, 300, 0, 9, PerceptSource.AGENT);
  const cands = new Candidates();
  const order = new Int32Array(Percepts.CAPACITY);
  const list = (heldN: number) => {
    gatherCandidates(look, new Float64Array([41, 0]), new Uint32Array([POLE, 0]), heldN, order, cands);
    const out: string[] = [];
    for (let i = 0; i < cands.n; i++) if (cands.source[i] === PerceptSource.AGENT) out.push(`${cands.ref[i]}:${cands.act[i]}:${cands.hand[i]}`);
    return out.sort();
  };
  const named = (acts: string[], ref: number) => acts.filter((s) => s.startsWith(`${ref}:`));
  const empty = list(0);
  assert.deepEqual(named(empty, 7), [`7:${Act.APPROACH}:0`, `7:${Act.AVOID}:0`, `7:${Act.TAKE}:1`, `7:${Act.TOUCH}:0`, `7:${Act.FOLLOW}:0`, `7:${Act.ATTEND}:0`].sort());
  assert.deepEqual(named(empty, 9), [`9:${Act.APPROACH}:0`, `9:${Act.AVOID}:0`, `9:${Act.TOUCH}:0`, `9:${Act.FOLLOW}:0`, `9:${Act.ATTEND}:0`].sort(), 'nothing seen in a shape’s hands to take');
  const holding = list(1);
  for (const ref of [7, 9]) {
    assert.ok(holding.includes(`${ref}:${Act.STRIKE}:0`), 'strike with what is held');
    assert.ok(holding.includes(`${ref}:${Act.GIVE}:0`), 'give what is held');
  }
  for (let k = 1; k < ACT_KINDS; k++) {
    const key = keyOf(cue(CueKind.INDIVIDUAL, 0xabcdef), k);
    assert.equal(actOfKey(key), k);
    assert.equal(cueOfKey(key), cue(CueKind.INDIVIDUAL, 0xabcdef));
  }
});

test('in a running world, every object held is in exactly one hand of a living holder, and acts on persons are chosen', () => {
  const raw = JSON.parse(JSON.stringify(defaultConfig(25)));
  raw.world.widthCells = 64;
  raw.world.heightCells = 64;
  raw.world.circumscription = 0.2;
  raw.founders = { count: 20, radiusM: 400 };
  const check: SystemDef = defineSystem({
    name: 'fixture.heldCheck',
    create: (sim) => () => {
      const agents = sim.state.agents;
      const objects = sim.state.store(OBJECT_STORE);
      const holder = objects.column<Uint32Array>('holder').data;
      const held = agents.column<Uint32Array>(ACT_COLUMNS.held.name).data;
      const inHands = new Map<number, number>();
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        for (let h = 0; h < 2; h++) {
          const oid = held[2 * s + h];
          if (oid === 0) continue;
          const o = objects.slotOf(oid);
          if (o < 0 || holder[o] !== agents.id.data[s]) continue; // stale until heldBy next clears it
          assert.ok(!inHands.has(oid), `object ${oid} in two hands`);
          inHands.set(oid, agents.id.data[s]);
        }
      }
      for (let o = 0; o < objects.highWater; o++) {
        if (objects.alive.data[o] !== 1 || holder[o] === 0) continue;
        if (agents.slotOf(holder[o]) < 0) continue; // dropped where a dead body lay, next tick
        assert.equal(inHands.get(objects.id.data[o]), holder[o], `object ${objects.id.data[o]} held by ${holder[o]} but not in its hands`);
      }
    },
  });
  const pipeline = [...SIM_PIPELINE];
  pipeline.splice(pipeline.findIndex((d) => d.name === 'mind') + 1, 0, check);
  const sim = createSim(validateConfig(raw), pipeline);
  stepSim(sim, 2 * sim.config.time.ticksPerDay);
  const tally = sim.state.parts.find((p) => p.name === 'mind.acts')?.readings?.() as Float64Array;
  const begun = (k: number) => tally[ActTally.BEGUN + k];
  assert.ok(begun(Act.TOUCH) + begun(Act.FOLLOW) + begun(Act.ATTEND) > 0, 'acts on persons chosen');
});

test('the strike curve in the act (T-030): a stick lands each blow harder than a stone of its mass; a pole too heavy to hold up by its end is not swung', () => {
  const { sim, x, y } = patch(35);
  const b = spawnWithBody(sim, x, y);
  const c = spawnWithBody(sim, x + 1, y);
  stepSim(sim, 1);
  const { acts, tally } = handOn(sim);
  sleepNow(sim, c, true);
  const held = u32(sim, ACT_COLUMNS.held.name);
  const bruise = () => f64(sim, INJURY_COLUMNS.bruiseJ.name)[c];
  /** Bruise a landed blow leaves (all of E goes into the bruise, §5.8.4), from up to 20 acts. */
  const perBlow = (): number => {
    for (let i = 0; i < 20; i++) {
      const b0 = bruise();
      const n0 = tally[ActTally.BLOWS_ON_PERSONS];
      act(sim, acts, b, Act.STRIKE, c);
      sleepNow(sim, c, true);
      const n = tally[ActTally.BLOWS_ON_PERSONS] - n0;
      if (n > 0) return (bruise() - b0) / n;
    }
    return NaN;
  };
  const objects = sim.state.store(OBJECT_STORE);
  held[b * 2] = held[b * 2 + 1] = 0;
  const stone = spawnObject(sim, Material.GRANITE, x, y, 0.35, 0.08, 0);
  objects.column<Uint32Array>('holder').data[stone] = idOf(sim, b);
  held[b * 2] = objects.id.data[stone];
  const byStone = perBlow();
  held[b * 2] = 0;
  objects.column<Uint32Array>('holder').data[stone] = 0;
  holdIn(sim, b, 0, 0.35, 1, 0);
  const byStick = perBlow();
  assert.ok(byStone > 0 && byStick >= 3 * byStone, `a landed blow: stone ${byStone} J, stick ${byStick} J`);
  held[b * 2] = 0;
  holdIn(sim, b, 0, 10, 3, 0);
  const before = [tally[ActTally.BLOWS_ON_PERSONS], bruise()];
  for (let i = 0; i < 5; i++) assert.equal(act(sim, acts, b, Act.STRIKE, c), ActEnd.FAILED, 'a 3 m pole of 10 kg is not swung');
  assert.deepEqual([tally[ActTally.BLOWS_ON_PERSONS], bruise()], before);
});
