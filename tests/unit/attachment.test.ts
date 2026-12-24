// Co-rearing, attachment and the separation drive (docs/DESIGN.md §5.12): a look grows the bond to each person
// it names by attachmentStrength (an hour seen 1 bond-hour, an hour in contact 4, rearing hours double), a give
// received by 2 bond-hours; a bond decays only over absence, halving in 14 days; rearing hours are credited
// when the looker is in its own early childhood or sees an infant, and mark a person co-reared at 240; the
// separation felt at a look is 1 − Π(1 − min(1, S × b × max(absence, distress))), absence reaching 1 after an
// hour unperceived and distress being an open wound (1) or a limp (0.5) seen; interoception reads it; both
// dials are liabilities on the genome centred on 0; and in a running world bonds and separation stay in
// range, with nothing felt with the drive off.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { GENE_DIALS, GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { INJURY_COLUMNS } from '../../src/sim/body/injury.ts';
import { Sex } from '../../src/sim/body/metabolism.ts';
import { ACT_COLUMNS, Act, declareActs } from '../../src/sim/mind/acts.ts';
import { CueKind, cue } from '../../src/sim/mind/cues.ts';
import { ATTACHMENT_STRENGTH, MIND_DIAL_DEFAULTS, SEPARATION_SENSITIVITY } from '../../src/sim/mind/dials.ts';
import { CHANNELS, Channel, SEPARATION_COLUMN, createInteroception } from '../../src/sim/mind/interoception.ts';
import { LEDGER, LEDGER_COLUMNS, bondAfter, createLedger, declareLedger } from '../../src/sim/mind/ledger.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { Percepts, SEEN_COLUMNS, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { getObserver } from '../../src/analysis/index.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const L = LEDGER.entries;

/** Declares what minds keep, the ledger with it, without any mind choosing. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.attachmentDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareLedger(state);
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
const close = (a: number, b: number, eps = 1e-5) => Math.abs(a - b) <= eps;

/** Set agent `slot`'s two dials (a genome is formed by spawnWithBody when the pipeline has genetics). */
function dials(sim: Sim, slot: number, attachment: number, sensitivity: number): void {
  assert.equal(u8(sim, GENETICS_COLUMNS.genomeFormed.name)[slot], 1);
  f64(sim, GENETICS_COLUMNS.attachmentStrength.name)[slot] = attachment;
  f64(sim, GENETICS_COLUMNS.separationSensitivity.name)[slot] = sensitivity;
}

/** Entry for person `id` in agent `slot`'s ledger, as plain numbers (`find` must know it). */
function entryOf(sim: Sim, slot: number, e: number) {
  const i = slot * L + e;
  return {
    seenAt: u32(sim, LEDGER_COLUMNS.ledSeenAt.name)[i],
    seenH: f32(sim, LEDGER_COLUMNS.ledSeenH.name)[i],
    touchH: f32(sim, LEDGER_COLUMNS.ledTouchH.name)[i],
    rearH: f32(sim, LEDGER_COLUMNS.ledRearH.name)[i],
    bond: f32(sim, LEDGER_COLUMNS.ledBond.name)[i],
  };
}

/** A scene: agents placed, one tick run so bodies are seen, a ledger, perception and a look. */
function scene(seed: number, place: (sim: Sim, x: number, y: number) => number[]) {
  const { sim, x, y } = patch(seed);
  const slots = place(sim, x, y);
  stepSim(sim, 1);
  const ledger = createLedger(sim);
  const perception = createPerception(sim);
  const look = new Percepts();
  ledger.refresh();
  const perHour = sim.config.time.ticksPerDay / 24;
  const started = f64(sim, ACT_COLUMNS.actStart.name);
  /** Agent `slot` looks, its last look `ticksAgo` ticks before now. */
  const lookFrom = (slot: number, ticksAgo: number) => {
    started[slot] = sim.state.tick - ticksAgo;
    perception.perceive(slot, look);
    ledger.look(slot, look);
    return look;
  };
  return { sim, slots, ledger, perception, look, perHour, lookFrom };
}

test('both dials are liabilities on the genome, centred on the neutral 0, and 0 without a genome', () => {
  for (const d of [ATTACHMENT_STRENGTH, SEPARATION_SENSITIVITY]) {
    const g = GENE_DIALS.find((x) => x.dial === d);
    assert.ok(g, `${d.name} on the genome`);
    assert.equal(d.neutral, 0);
    assert.ok(d.min < 0 && d.max > 0, 'room either side of 0, so mutation moves a liability both ways');
    assert.equal(g.foundersFrom, -g.foundersTo, 'founders centred on 0');
  }
  assert.equal(MIND_DIAL_DEFAULTS.attachmentStrength, 0);
  assert.equal(MIND_DIAL_DEFAULTS.separationSensitivity, 0);

  const { sim, x, y } = patch(3);
  const values: number[][] = [[], []];
  for (let i = 0; i < 400; i++) {
    const s = spawnWithBody(sim, x, y);
    values[0].push(f64(sim, GENETICS_COLUMNS.attachmentStrength.name)[s]);
    values[1].push(f64(sim, GENETICS_COLUMNS.separationSensitivity.name)[s]);
  }
  for (const v of values) {
    const mean = v.reduce((a, b) => a + b, 0) / v.length;
    const above = v.filter((u) => u > 0).length / v.length;
    assert.ok(Math.abs(mean) < 0.12, `founders' mean ${mean} near 0`);
    assert.ok(above > 0.4 && above < 0.6, `about half above 0 (${above})`);
    assert.ok(Math.min(...v) < -1 && Math.max(...v) > 1, 'spread past ±1');
  }
});

test('a look grows the bond by attachmentStrength, an hour seen 1 bond-hour; nothing at or below 0; a long act is absence past its hour', () => {
  const { sim, slots, ledger, perHour, lookFrom } = scene(41, (s, x, y) => [spawnWithBody(s, x, y), spawnWithBody(s, x + 20, y), spawnWithBody(s, x - 20, y)]);
  const [a, b, c] = slots;
  dials(sim, a, 1, 0);
  dials(sim, c, -0.5, 1);
  lookFrom(a, perHour);
  const e = ledger.find(a, idOf(sim, b));
  assert.ok(close(entryOf(sim, a, e).bond, 1 - Math.exp(-1 / 100)), 'an hour seen at A = 1');
  dials(sim, a, 2, 0);
  const before = entryOf(sim, a, e).bond;
  lookFrom(a, 1);
  assert.ok(close(entryOf(sim, a, e).bond, 1 - (1 - before) * Math.exp((-2 * (1 / perHour)) / 100)), 'a tick seen at A = 2');

  lookFrom(c, perHour);
  const ec = ledger.find(c, idOf(sim, a));
  assert.ok(ec >= 0 && entryOf(sim, c, ec).seenH > 0, 'seen and known');
  assert.equal(entryOf(sim, c, ec).bond, 0, 'no bond at A ≤ 0');
  assert.equal(entryOf(sim, a, e).touchH, 0);
  assert.equal(entryOf(sim, a, e).rearH, 0, 'adults seeing an adult: no rearing hours');

  // Four hours since the last look, which named b (still daylight): an hour credited, three absent.
  dials(sim, a, 1, 0);
  stepSim(sim, 4 * perHour);
  ledger.refresh();
  const b0 = entryOf(sim, a, e).bond;
  const seen0 = entryOf(sim, a, e).seenAt;
  assert.equal(sim.state.tick - seen0, 4 * perHour);
  lookFrom(a, 4 * perHour);
  const decayed = bondAfter(b0, 3 * perHour, sim.config.time.ticksPerDay);
  assert.ok(decayed < b0);
  assert.ok(close(entryOf(sim, a, e).bond, 1 - (1 - decayed) * Math.exp(-1 / 100)), 'decayed over 3 hours, grown by 1');
});

test('a bond decays only over absence, halving in 14 days, as readers see it', () => {
  const perDay = 144;
  assert.ok(close(bondAfter(0.6, 14 * perDay, perDay), 0.3));
  assert.ok(close(bondAfter(0.6, 28 * perDay, perDay), 0.15));
  assert.equal(bondAfter(0.6, 0, perDay), 0.6);
  assert.equal(bondAfter(0, 99, perDay), 0);

  const { sim, slots, ledger, perHour, lookFrom } = scene(42, (s, x, y) => [spawnWithBody(s, x, y), spawnWithBody(s, x + 20, y)]);
  const [a, b] = slots;
  dials(sim, a, 1, 0);
  lookFrom(a, perHour);
  const e = ledger.find(a, idOf(sim, b));
  const b0 = ledger.bond(a, e);
  assert.equal(b0, entryOf(sim, a, e).bond, 'read now: as stored');
  // Two looks a tick apart that both name b: no absence between them.
  lookFrom(a, 1);
  assert.ok(close(entryOf(sim, a, e).bond, 1 - (1 - b0) * Math.exp(-(1 / perHour) / 100)), 'grown, not decayed');
  // A reader 3 days on, with no look since, sees the decay.
  const stored = entryOf(sim, a, e).bond;
  stepSim(sim, 3 * 144);
  ledger.refresh();
  assert.ok(close(ledger.bond(a, e), bondAfter(stored, 3 * 144, 144)), 'decayed by 3 days for a reader');
});

test('contact counts 4 bond-hours an hour, from either body seen at touch on the other', () => {
  const { sim, slots, ledger, perHour, lookFrom } = scene(43, (s, x, y) => [spawnWithBody(s, x, y), spawnWithBody(s, x + 0.3, y), spawnWithBody(s, x + 30, y)]);
  const [a, b, c] = slots;
  dials(sim, a, 1, 0);
  const seenAct = u8(sim, SEEN_COLUMNS.seenAct.name);
  const seenWho = u32(sim, SEEN_COLUMNS.seenWho.name);
  const seenCue = u32(sim, SEEN_COLUMNS.seenCue.name);
  // b was seen with its hand on a.
  seenAct[b] = Act.TOUCH;
  seenWho[b] = idOf(sim, a);
  seenCue[b] = cue(CueKind.INDIVIDUAL, idOf(sim, a));
  lookFrom(a, perHour);
  const eb = ledger.find(a, idOf(sim, b));
  const ec = ledger.find(a, idOf(sim, c));
  assert.ok(close(entryOf(sim, a, eb).touchH, 1) && close(entryOf(sim, a, eb).seenH, 1));
  assert.ok(close(entryOf(sim, a, eb).bond, 1 - Math.exp(-4 / 100)), 'an hour in contact');
  assert.equal(entryOf(sim, a, ec).touchH, 0, 'c was not touched');
  // b touching c is not contact with a.
  seenWho[b] = idOf(sim, c);
  seenCue[b] = cue(CueKind.INDIVIDUAL, idOf(sim, c));
  const t0 = entryOf(sim, a, eb).touchH;
  lookFrom(a, perHour);
  assert.equal(entryOf(sim, a, eb).touchH, t0, 'b touching another is not touching a');
  // a's own hand on c in its last tick.
  seenAct[a] = Act.TOUCH;
  seenWho[a] = idOf(sim, c);
  lookFrom(a, perHour);
  assert.ok(close(entryOf(sim, a, ec).touchH, 1), 'its own touch on c');
});

test('rearing hours: a looker in its own early childhood, or an infant seen; double in the bond; the mark at 240 hours', () => {
  const { sim, slots, ledger, perHour, lookFrom } = scene(44, (s, x, y) => [
    spawnWithBody(s, x, y),
    spawnWithBody(s, x + 20, y, { sex: Sex.FEMALE, ageYears: 2, leanKg: 9, fatKg: 2 }),
    spawnWithBody(s, x - 20, y, { sex: Sex.FEMALE, ageYears: 0.5, leanKg: 5.5, fatKg: 1.5 }),
    spawnWithBody(s, x, y + 20, { sex: Sex.MALE, ageYears: 16, leanKg: 30, fatKg: 4 }),
    spawnWithBody(s, x, y - 20, { sex: Sex.MALE, ageYears: 10, leanKg: 20, fatKg: 3 }),
  ]);
  const [adult, small, infant, teen, ten] = slots;
  for (const s of slots) dials(sim, s, 1, 0);
  // The child of 2 (body age under 6) credits rearing hours to everyone it names, an adult included.
  lookFrom(small, perHour);
  const ea = ledger.find(small, idOf(sim, adult));
  assert.ok(close(entryOf(sim, small, ea).rearH, 1));
  assert.ok(close(entryOf(sim, small, ea).bond, 1 - Math.exp(-2 / 100)), 'rearing hours count double');
  // The adult credits rearing hours to the infant it sees, not to the child of 2 (10–35 kg seen) or of 10.
  lookFrom(adult, perHour);
  assert.ok(close(entryOf(sim, adult, ledger.find(adult, idOf(sim, infant))).rearH, 1), 'an infant seen');
  assert.equal(entryOf(sim, adult, ledger.find(adult, idOf(sim, ten))).rearH, 0, 'a child of 10 is not seen as in early childhood');
  // The teenager of 16 is past early childhood itself.
  lookFrom(teen, perHour);
  assert.equal(entryOf(sim, teen, ledger.find(teen, idOf(sim, adult))).rearH, 0);
  // The mark.
  const rear = f32(sim, LEDGER_COLUMNS.ledRearH.name);
  rear[small * L + ea] = LEDGER.coRearedHours - 0.01;
  assert.equal(ledger.coReared(small, ea), false);
  rear[small * L + ea] = LEDGER.coRearedHours;
  assert.equal(ledger.coReared(small, ea), true);
});

test("a thing put into the hand grows the receiver's bond by 2 bond-hours, not the giver's", () => {
  const { sim, slots, ledger } = scene(45, (s, x, y) => [spawnWithBody(s, x, y), spawnWithBody(s, x + 1, y)]);
  const [a, b] = slots;
  dials(sim, a, 1, 0);
  dials(sim, b, 1, 0);
  ledger.gave(b, a);
  assert.ok(close(entryOf(sim, a, ledger.find(a, idOf(sim, b))).bond, 1 - Math.exp(-2 / 100)), 'the receiver');
  assert.equal(entryOf(sim, b, ledger.find(b, idOf(sim, a))).bond, 0, 'not the giver');
});

test('separation: absence felt in full after an hour, distress seen on a named bonded person, combined as independent, × sensitivity', () => {
  const { sim, slots, ledger, perHour, lookFrom } = scene(46, (s, x, y) => [spawnWithBody(s, x, y), spawnWithBody(s, x + 20, y), spawnWithBody(s, x - 20, y), spawnWithBody(s, x + 900, y)]);
  const [a, b, c, far] = slots;
  dials(sim, a, 0, 1);
  const tick = sim.state.tick;
  const perDay = sim.config.time.ticksPerDay;
  const ledId = u32(sim, LEDGER_COLUMNS.ledId.name);
  const seenAt = u32(sim, LEDGER_COLUMNS.ledSeenAt.name);
  const bond = f32(sim, LEDGER_COLUMNS.ledBond.name);
  const felt = f32(sim, SEPARATION_COLUMN.name);
  // a holds a bond of 0.5 to b (named, 20 m off) and 0.4 to `far` (900 m off, not named).
  const set = (e: number, who: number, at: number, bd: number) => {
    ledId[a * L + e] = idOf(sim, who);
    seenAt[a * L + e] = at;
    bond[a * L + e] = bd;
  };
  set(0, b, tick - 1, 0.5);
  set(1, far, tick - perHour / 2, 0.4);
  let look = lookFrom(a, 1);
  const halfAbsent = 0.5 * bondAfter(0.4, perHour / 2, perDay);
  assert.ok(close(ledger.felt(a, look), halfAbsent), 'b present: 0; far half an hour unperceived: half its bond');
  assert.ok(close(felt[a], halfAbsent), 'written as the channel');
  const intero = createInteroception(sim);
  const drives = new Float64Array(CHANNELS);
  intero.read(a, drives, 0);
  assert.ok(close(drives[Channel.SEPARATION], halfAbsent), 'interoception reads it');

  set(1, far, tick - 3 * perHour, 0.4);
  look = lookFrom(a, 1);
  const allAbsent = bondAfter(0.4, 3 * perHour, perDay);
  assert.ok(close(ledger.felt(a, look), allAbsent), 'three hours: the whole bond');
  // b wounded where a can see it: distress 1, combined with far's absence as independent.
  const wound = f64(sim, INJURY_COLUMNS.woundCm2.name);
  wound[b] = 10;
  look = lookFrom(a, 1);
  const bNow = entryOf(sim, a, 0).bond;
  assert.ok(close(ledger.felt(a, look), 1 - (1 - bNow) * (1 - allAbsent)), 'a bonded person wounded and one absent');
  wound[b] = 0;
  f64(sim, INJURY_COLUMNS.mobility.name)[b] = 0.5;
  look = lookFrom(a, 1);
  assert.ok(close(ledger.felt(a, look), 1 - (1 - 0.5 * bNow) * (1 - allAbsent)), 'a limp: half');
  // c, wounded but unbonded, adds nothing.
  f64(sim, INJURY_COLUMNS.mobility.name)[b] = 1;
  wound[c] = 10;
  look = lookFrom(a, 1);
  assert.ok(close(ledger.felt(a, look), allAbsent), 'no bond, nothing felt');
  // Sensitivity scales it, at most 1 a person; at or below 0, nothing.
  dials(sim, a, 0, 2);
  look = lookFrom(a, 1);
  assert.ok(close(ledger.felt(a, look), Math.min(1, 2 * allAbsent)));
  dials(sim, a, 0, 4);
  look = lookFrom(a, 1);
  assert.equal(ledger.felt(a, look), 1, 'one person at most 1');
  dials(sim, a, 0, -1);
  look = lookFrom(a, 1);
  assert.equal(ledger.felt(a, look), 0);
  assert.equal(felt[a], 0);
});

test('with the drive off, every bond is kept and nothing is felt', () => {
  const { sim, x, y } = patch(47);
  const a = spawnWithBody(sim, x, y);
  const b = spawnWithBody(sim, x + 20, y);
  stepSim(sim, 1);
  dials(sim, a, 1, 1);
  const ledger = createLedger(sim, { separation: false });
  const perception = createPerception(sim);
  const look = new Percepts();
  ledger.refresh();
  f64(sim, ACT_COLUMNS.actStart.name)[a] = sim.state.tick - 6;
  perception.perceive(a, look);
  ledger.look(a, look);
  assert.ok(entryOf(sim, a, ledger.find(a, idOf(sim, b))).bond > 0, 'the bond grows');
  f64(sim, 'x')[b] = x + 2000;
  stepSim(sim, 24);
  ledger.refresh();
  perception.perceive(a, look);
  assert.equal(ledger.felt(a, look), 0);
  assert.equal(f32(sim, SEPARATION_COLUMN.name)[a], 0);
});

test('founders in the real pipeline: bonds in range and only where attachment is above 0, separation in range and only where both are, none with the drive off', () => {
  for (const separation of [true, false]) {
    const raw = JSON.parse(JSON.stringify(defaultConfig(11)));
    // 30 founders: bonds need founders who meet, and once 4.4c appended a dial to the genome the 20 of this seed
    // met almost never in two days (no ledger entry), so nothing here could be checked.
    raw.founders = { count: 30, radiusM: 150 };
    const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { separation }) : s));
    const sim = createSim(validateConfig(raw), pipeline);
    stepSim(sim, 2 * 144);
    // Separation is felt at looks and comes and goes; after D-103 changed the run's path, no founder of this
    // seed happened to feel it at the end of day 2 exactly. So, with the drive on, go on to the first tick at
    // which someone does (at most two more days), and check everything there.
    if (separation) {
      for (let n = 0; n < 2 * 144; n++) {
        const now = f32(sim, SEPARATION_COLUMN.name);
        let any = false;
        for (let s = 0; s < sim.state.agents.highWater; s++) if (sim.state.agents.alive.data[s] === 1 && now[s] > 0) any = true;
        if (any) break;
        stepSim(sim, 1);
      }
    }
    const agents = sim.state.agents;
    const att = f64(sim, GENETICS_COLUMNS.attachmentStrength.name);
    const sens = f64(sim, GENETICS_COLUMNS.separationSensitivity.name);
    const ledId = u32(sim, LEDGER_COLUMNS.ledId.name);
    const bond = f32(sim, LEDGER_COLUMNS.ledBond.name);
    const rear = f32(sim, LEDGER_COLUMNS.ledRearH.name);
    const touch = f32(sim, LEDGER_COLUMNS.ledTouchH.name);
    const seenH = f32(sim, LEDGER_COLUMNS.ledSeenH.name);
    const felt = f32(sim, SEPARATION_COLUMN.name);
    let bonds = 0;
    let feeling = 0;
    for (let s = 0; s < agents.highWater; s++) {
      if (agents.alive.data[s] !== 1) continue;
      assert.ok(felt[s] >= 0 && felt[s] <= 1);
      if (!separation || att[s] <= 0 || sens[s] <= 0) assert.equal(felt[s], 0);
      if (felt[s] > 0) feeling++;
      for (let e = s * L; e < s * L + L; e++) {
        if (ledId[e] === 0) continue;
        assert.ok(bond[e] >= 0 && bond[e] < 1);
        if (att[s] <= 0) assert.equal(bond[e], 0);
        if (bond[e] > 0) bonds++;
        assert.equal(rear[e], 0, 'adults among adults rear no one');
        assert.ok(touch[e] <= seenH[e] + 1e-6, 'contact is never more than seen');
      }
    }
    assert.ok(bonds > 0, 'some bonds form');
    if (separation) assert.ok(feeling > 0, 'some founders feel separation');
    // The ledgers observer reads the same (§5.12, through readonly.ts).
    const seen = getObserver('ledgers').observe(viewOf(sim));
    assert.ok((seen.meanStrongestBond ?? 0) > 0 && (seen.meanStrongestBond ?? 1) < 1);
    assert.equal(seen.coRearedMarks, 0);
    if (separation) assert.ok((seen.meanSeparation ?? 0) > 0);
    else assert.equal(seen.meanSeparation, 0);
  }
});
