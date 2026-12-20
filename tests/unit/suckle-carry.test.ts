// Suckling and carrying (docs/DESIGN.md §5.15): a body under weaning age suckles at a person through the
// door `nurse`, its own act, the other not asked, at 4 g a minute up to the gut's room; it fails where no
// milk comes or where it cannot get; a body of any size under 14 kg can be lifted into the arms, moves with
// its carrier, walks nowhere itself, weighs on the carrier as load, takes one of its hands, and is set down
// by drop or when the carrier dies; choice offers each only where physics allows; and suckling and carrying
// count as contact in the ledger. Founders' runs are untouched (checked against `main` in the description).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { auditConserved } from '../../src/sim/core/audit.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { BODY_COLUMNS, DeathCause, Sex, deathDoor, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { HEAT_COLUMNS } from '../../src/sim/body/heat.ts';
import { REPRODUCTION, REPRODUCTION_COLUMNS } from '../../src/sim/body/reproduction.ts';
import { ACTS, ACT_COLUMNS, Act, ActEnd, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import type { Acts } from '../../src/sim/mind/acts.ts';
import { CHOICE, Candidates, gatherCandidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CueKind, SELF_CUE, cue } from '../../src/sim/mind/cues.ts';
import { LEDGER, LEDGER_COLUMNS, createLedger, declareLedger } from '../../src/sim/mind/ledger.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import type { MindOptions } from '../../src/sim/mind/mind.ts';
import { Looks, PerceptSource, Percepts, SEEN_COLUMNS, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { Material, OBJECT_STORE } from '../../src/sim/world/materials.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { HADZA_MAN, HADZA_WOMAN, spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';
import type { BodySpec } from '../../src/sim/body/metabolism.ts';

const NO_DRIVES = new Float64Array(CHANNELS);
const NEWBORN: BodySpec = { sex: Sex.MALE, ageYears: 0, leanKg: 2.85, fatKg: 0.45 };

/** Declares what minds keep, without any mind choosing: bodies stay where a test puts them. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.suckleCarryDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareLedger(state);
  },
  create: () => () => {},
});

/** A small world at noon on the first day, the animals gone, and the centre of a dry square of radius 8 cells. */
function patch(seed: number, minds?: MindOptions): { sim: Sim; x: number; y: number } {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  let pipeline: SystemDef[];
  if (minds === undefined) {
    pipeline = withoutMinds(SIM_PIPELINE);
    pipeline.splice(pipeline.findIndex((d) => d.name === 'body.exposure'), 0, fxDeclare);
  } else {
    pipeline = SIM_PIPELINE.map((d) => (d.name === 'mind' ? mindSystem(createMemory, minds) : d));
  }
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
const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;
const milk = (sim: Sim) => f64(sim, REPRODUCTION_COLUMNS.milkKg.name);
const endOf = (sim: Sim, slot: number) => u8(sim, ACT_COLUMNS.actEnd.name)[slot];
const xOf = (sim: Sim, slot: number) => f64(sim, 'x')[slot];
const yOf = (sim: Sim, slot: number) => f64(sim, 'y')[slot];

/** Put `kg` of milk in a body's breast, counted as made so the audit balances. */
function giveMilk(sim: Sim, slot: number, kg: number): void {
  milk(sim)[slot] += kg;
  f64(sim, REPRODUCTION_COLUMNS.milkMadeKg.name)[slot] += kg;
}

function handOn(sim: Sim): { acts: Acts; tally: Float64Array } {
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  acts.refresh();
  return { acts, tally };
}

/** Begin act `kind` by `a` on person `b`. */
function beginOn(sim: Sim, acts: Acts, a: number, kind: number, b: number): void {
  acts.begin(a, kind, personCue(sim, b), PerceptSource.AGENT, idOf(sim, b), xOf(sim, b), yOf(sim, b), NO_DRIVES, 0);
}

/** Run each of `slots`' acts for one tick, then move the clock on. */
function tick(sim: Sim, acts: Acts, ...slots: number[]): void {
  acts.refresh();
  for (const s of slots) acts.run(s);
  sim.state.tick += 1;
}

const massOf = (sim: Sim, slot: number) => {
  const lean = f64(sim, BODY_COLUMNS.leanKg.name)[slot];
  return lean + fatKgOf(f64(sim, BODY_COLUMNS.energy.name)[slot], f64(sim, BODY_COLUMNS.gut.name)[slot], lean);
};

test('suckling: a newborn beside a body with milk takes 4 g a minute through nurse, into its gut and water, until the breast gives out', () => {
  const { sim, x, y } = patch(51);
  const mother = spawnWithBody(sim, x, y, HADZA_WOMAN);
  const baby = spawnWithBody(sim, x + 0.2, y, NEWBORN);
  giveMilk(sim, mother, 0.1);
  const { acts, tally } = handOn(sim);
  const dt = 86_400 / sim.config.time.ticksPerDay;
  const perTick = (ACTS.suckleKgPerMinute * dt) / 60;
  const gut0 = f64(sim, BODY_COLUMNS.gut.name)[baby];
  const water0 = f64(sim, HEAT_COLUMNS.water.name)[baby];
  beginOn(sim, acts, baby, Act.CONSUME, mother);
  acts.begin(mother, Act.REST, SELF_CUE, 0, 0, 0, 0, NO_DRIVES, 0);
  tick(sim, acts, baby, mother);
  assert.equal(endOf(sim, baby), ActEnd.GOING, 'still at it');
  assert.ok(close(milk(sim)[mother], 0.1 - perTick), `the breast gave ${perTick} kg in a tick`);
  assert.ok(close(f64(sim, BODY_COLUMNS.gut.name)[baby] - gut0, perTick * REPRODUCTION.milkKcalPerKg, 1e-6), 'into the gut as energy');
  assert.ok(close(f64(sim, HEAT_COLUMNS.water.name)[baby] - water0, perTick * REPRODUCTION.milkWaterShare, 1e-9), 'and its water');
  assert.ok(close(tally[ActTally.MILK_KG], perTick));
  assert.equal(u8(sim, SEEN_COLUMNS.seenAct.name)[baby], Act.CONSUME, 'seen at consume');
  assert.equal(u32(sim, SEEN_COLUMNS.seenWho.name)[baby], idOf(sim, mother), 'on the person');
  assert.equal(endOf(sim, mother), ActEnd.GOING, 'the mother was not asked: her own act goes on');
  // The breast runs out: the act is done with what came.
  for (let t = 0; t < 4 && endOf(sim, baby) === ActEnd.GOING; t++) tick(sim, acts, baby, mother);
  assert.equal(endOf(sim, baby), ActEnd.DONE);
  assert.ok(milk(sim)[mother] < 1e-12, 'emptied');
  assert.ok(close(tally[ActTally.MILK_KG], 0.1, 1e-12), 'all of it, no more');
  assert.equal(tally[ActTally.DONE + Act.CONSUME], 1);
});

test('suckling fails where no milk comes, where the body cannot get to the person, and for a body past weaning; a full gut takes nothing', () => {
  const { sim, x, y } = patch(52);
  const man = spawnWithBody(sim, x, y, HADZA_MAN);
  const woman = spawnWithBody(sim, x + 30, y, HADZA_WOMAN);
  giveMilk(sim, woman, 0.2);
  const baby = spawnWithBody(sim, x + 0.1, y, NEWBORN);
  const { acts, tally } = handOn(sim);
  // A man: nothing comes at the first try.
  beginOn(sim, acts, baby, Act.CONSUME, man);
  tick(sim, acts, baby);
  assert.equal(endOf(sim, baby), ActEnd.FAILED, 'no milk');
  // A woman with milk 30 m off: a newborn cannot walk there.
  beginOn(sim, acts, baby, Act.CONSUME, woman);
  tick(sim, acts, baby);
  assert.equal(endOf(sim, baby), ActEnd.FAILED, 'cannot get there');
  assert.ok(close(xOf(sim, baby), x + 0.1), 'it did not move');
  assert.equal(tally[ActTally.MILK_KG], 0);
  // A child of 5 (body age 3.7): past weaning, it fails though it stands beside her.
  const child = spawnWithBody(sim, x + 30.2, y, { sex: Sex.FEMALE, ageYears: 5, leanKg: 10, fatKg: 1.6 });
  beginOn(sim, acts, child, Act.CONSUME, woman);
  tick(sim, acts, child);
  assert.equal(endOf(sim, child), ActEnd.FAILED, 'past weaning');
  // A newborn beside her with a full gut takes nothing.
  const fed = spawnWithBody(sim, x + 30.1, y, NEWBORN);
  const gut = f64(sim, BODY_COLUMNS.gut.name);
  const energy = f64(sim, BODY_COLUMNS.energy.name);
  const add = 1080 - gut[fed];
  gut[fed] += add;
  energy[fed] += add;
  f64(sim, BODY_COLUMNS.energyIn.name)[fed] += add;
  beginOn(sim, acts, fed, Act.CONSUME, woman);
  tick(sim, acts, fed);
  assert.equal(endOf(sim, fed), ActEnd.FAILED, 'a full gut');
  assert.ok(close(milk(sim)[woman], 0.2), 'the breast untouched');
});

test('carrying: a small body is lifted, moves with its carrier, walks nowhere itself, weighs on the carrier as load and is set down by drop', () => {
  const { sim, x, y } = patch(53);
  const woman = spawnWithBody(sim, x, y, HADZA_WOMAN);
  const baby = spawnWithBody(sim, x + 1.5, y, NEWBORN);
  const { acts, tally } = handOn(sim);
  beginOn(sim, acts, woman, Act.PICK_UP, baby);
  tick(sim, acts, woman);
  assert.equal(endOf(sim, woman), ActEnd.DONE, 'lifted');
  assert.equal(acts.carryingOf(woman), idOf(sim, baby));
  assert.equal(acts.carriedByOf(baby), idOf(sim, woman));
  assert.equal(xOf(sim, baby), xOf(sim, woman), 'in her arms');
  assert.equal(tally[ActTally.PERSONS_LIFTED], 1);
  assert.equal(u8(sim, SEEN_COLUMNS.seenAct.name)[woman], Act.PICK_UP, 'seen at pick up');
  assert.equal(u32(sim, SEEN_COLUMNS.seenWho.name)[woman], idOf(sim, baby));
  // She walks 200 m; the baby goes with her, and its own walk goes nowhere.
  const load = f64(sim, BODY_COLUMNS.loadKg.name);
  const moved = f64(sim, BODY_COLUMNS.movedM.name);
  load[woman] = 0;
  const babyMoved = moved[baby];
  // An approach to a cell: aim her at the cell 200 m east.
  const cs = sim.config.world.cellSizeM;
  const W = sim.config.world.widthCells;
  const cell = Math.floor(y / cs) * W + Math.floor((x + 200) / cs);
  acts.begin(woman, Act.APPROACH, SELF_CUE, PerceptSource.CELL, cell, x + 200, y, NO_DRIVES, 0);
  acts.begin(baby, Act.EXPLORE, SELF_CUE, 0, 0, 0, 0, NO_DRIVES, 0);
  tick(sim, acts, baby, woman);
  assert.ok(xOf(sim, woman) > x + 100, `she walked: ${xOf(sim, woman) - x} m`);
  assert.equal(xOf(sim, baby), xOf(sim, woman), 'it moved with her');
  assert.equal(yOf(sim, baby), yOf(sim, woman));
  assert.equal(moved[baby], babyMoved, 'it walked no metres of its own');
  assert.ok(close(load[woman], massOf(sim, baby), 1e-9), `her load is its mass: ${load[woman]} kg`);
  // Set down: it stays where she put it when she walks on.
  const here = xOf(sim, woman);
  acts.begin(woman, Act.DROP, personCue(sim, baby), PerceptSource.AGENT, idOf(sim, baby), 0, 0, NO_DRIVES, 0);
  tick(sim, acts, woman);
  assert.equal(endOf(sim, woman), ActEnd.DONE, 'set down');
  assert.equal(acts.carryingOf(woman), 0);
  assert.equal(acts.carriedByOf(baby), 0);
  assert.equal(tally[ActTally.PERSONS_SET_DOWN], 1);
  acts.begin(woman, Act.EXPLORE, SELF_CUE, 0, 0, 0, 0, NO_DRIVES, 0);
  tick(sim, acts, woman);
  assert.equal(xOf(sim, baby), here, 'left where it was set down');
  // Drop on a person not carried fails.
  acts.begin(woman, Act.DROP, personCue(sim, baby), PerceptSource.AGENT, idOf(sim, baby), 0, 0, NO_DRIVES, 0);
  tick(sim, acts, woman);
  assert.equal(endOf(sim, woman), ActEnd.FAILED);
});

test('lifting fails over 14 kg, without a free hand, beyond strength, for a body carried or carrying, and a person carried takes a hand', () => {
  const { sim, x, y } = patch(54);
  const woman = spawnWithBody(sim, x, y, HADZA_WOMAN);
  const man = spawnWithBody(sim, x + 1, y, HADZA_MAN);
  const boy = spawnWithBody(sim, x + 1, y + 1, { sex: Sex.MALE, ageYears: 6, leanKg: 13, fatKg: 2 });
  const baby = spawnWithBody(sim, x + 1, y - 1, NEWBORN);
  const baby2 = spawnWithBody(sim, x - 1, y, NEWBORN);
  const { acts, tally } = handOn(sim);
  assert.ok(massOf(sim, boy) > ACTS.carryMostKg);
  beginOn(sim, acts, woman, Act.PICK_UP, boy);
  tick(sim, acts, woman);
  assert.equal(endOf(sim, woman), ActEnd.FAILED, 'over 14 kg');
  // Two things in hand: no hand free.
  const objects = sim.state.store(OBJECT_STORE);
  const stone = (kg: number) => {
    const o = objects.spawn();
    objects.column<Uint8Array>('material').data[o] = Material.FLINT;
    objects.column<Float32Array>('mass').data[o] = kg;
    objects.column<Float32Array>('length').data[o] = 0.1;
    objects.column<Float64Array>('x').data[o] = x;
    objects.column<Float64Array>('y').data[o] = y;
    return o;
  };
  const s1 = stone(0.5);
  const s2 = stone(0.5);
  acts.begin(woman, Act.PICK_UP, 0, PerceptSource.OBJECT, objects.id.data[s1], x, y, NO_DRIVES, 0);
  tick(sim, acts, woman);
  acts.begin(woman, Act.PICK_UP, 0, PerceptSource.OBJECT, objects.id.data[s2], x, y, NO_DRIVES, 0);
  tick(sim, acts, woman);
  assert.equal(endOf(sim, woman), ActEnd.DONE, 'two stones held');
  beginOn(sim, acts, woman, Act.PICK_UP, baby);
  tick(sim, acts, woman);
  assert.equal(endOf(sim, woman), ActEnd.FAILED, 'no hand free');
  // One stone set down, the baby lifted: the carried takes the other hand, so the stone cannot come back.
  acts.begin(woman, Act.DROP, 0, PerceptSource.OBJECT, objects.id.data[s2], 0, 0, NO_DRIVES, 0);
  tick(sim, acts, woman);
  beginOn(sim, acts, woman, Act.PICK_UP, baby);
  tick(sim, acts, woman);
  assert.equal(endOf(sim, woman), ActEnd.DONE, 'lifted with one hand free');
  acts.begin(woman, Act.PICK_UP, 0, PerceptSource.OBJECT, objects.id.data[s2], xOf(sim, woman), yOf(sim, woman), NO_DRIVES, 0);
  tick(sim, acts, woman);
  assert.equal(endOf(sim, woman), ActEnd.FAILED, 'the carried takes a hand');
  // She cannot lift a second, nor can the man lift the one she carries, nor the carried lift anyone.
  beginOn(sim, acts, woman, Act.PICK_UP, baby2);
  tick(sim, acts, woman);
  assert.equal(endOf(sim, woman), ActEnd.FAILED, 'one at a time');
  beginOn(sim, acts, man, Act.PICK_UP, baby);
  tick(sim, acts, man);
  assert.equal(endOf(sim, man), ActEnd.FAILED, 'carried by another');
  beginOn(sim, acts, man, Act.PICK_UP, woman);
  tick(sim, acts, man);
  assert.equal(endOf(sim, man), ActEnd.FAILED, 'a carrier, and over 14 kg');
  beginOn(sim, acts, baby, Act.PICK_UP, baby2);
  tick(sim, acts, baby);
  assert.equal(endOf(sim, baby), ActEnd.FAILED, 'a carried body lifts no one');
  // Beyond strength: a body whose strength holds less than the baby (a child of 3, 9 kg).
  const toddler = spawnWithBody(sim, x - 1.5, y, { sex: Sex.FEMALE, ageYears: 3, leanKg: 7.6, fatKg: 1.2 });
  const kid = spawnWithBody(sim, x - 2, y, { sex: Sex.FEMALE, ageYears: 4, leanKg: 9.4, fatKg: 1.5 });
  beginOn(sim, acts, toddler, Act.PICK_UP, kid);
  tick(sim, acts, toddler);
  assert.equal(endOf(sim, toddler), ActEnd.FAILED, 'a body of 9 kg cannot hold one of 11');
  assert.equal(tally[ActTally.PERSONS_LIFTED], 1);
});

test('a dead carrier\'s burden is set down, and no one carries the dead', () => {
  const { sim, x, y } = patch(55);
  const woman = spawnWithBody(sim, x, y, HADZA_WOMAN);
  const baby = spawnWithBody(sim, x + 1, y, NEWBORN);
  const man = spawnWithBody(sim, x + 2, y, HADZA_MAN);
  const baby2 = spawnWithBody(sim, x + 3, y, NEWBORN);
  const { acts } = handOn(sim);
  beginOn(sim, acts, woman, Act.PICK_UP, baby);
  beginOn(sim, acts, man, Act.PICK_UP, baby2);
  tick(sim, acts, woman, man);
  assert.equal(acts.carriedByOf(baby), idOf(sim, woman));
  assert.equal(acts.carriedByOf(baby2), idOf(sim, man));
  const die = deathDoor(sim, 'test');
  die(woman, DeathCause.ANIMAL);
  die(baby2, DeathCause.STARVATION);
  acts.refresh();
  acts.settleCarrying();
  assert.equal(acts.carriedByOf(baby), 0, 'set down where the dead carrier lay');
  assert.equal(acts.carryingOf(man), 0, 'holds no dead body');
});

test('choice: consume on a person for a young chooser, pick up on persons under 35 kg into a free hand, drop for the one carried', () => {
  const look = new Percepts();
  // An adult woman, a small one and a mid-sized one, all named.
  look.push(cue(CueKind.INDIVIDUAL, 7), 1, 0, 0, 7, PerceptSource.AGENT);
  look.looks[0] = Looks.FEMALE;
  look.push(cue(CueKind.INDIVIDUAL, 8), 2, 0, 0, 8, PerceptSource.AGENT);
  look.looks[1] = Looks.SIZE_SMALL;
  look.push(cue(CueKind.INDIVIDUAL, 9), 3, 0, 0, 9, PerceptSource.AGENT);
  look.looks[2] = Looks.SIZE_MID;
  const ids = new Float64Array(2);
  const cues = new Uint32Array(2);
  const order = new Int32Array(Percepts.CAPACITY);
  const of = (c: Candidates, act: number) => {
    const refs: number[] = [];
    for (let i = 0; i < c.n; i++) if (c.act[i] === act && c.source[i] === PerceptSource.AGENT) refs.push(c.ref[i]);
    return refs;
  };
  const before = new Candidates();
  gatherCandidates(look, ids, cues, 0, order, before);
  assert.deepEqual(of(before, Act.CONSUME), [], 'nothing new without the flags');
  assert.deepEqual(of(before, Act.PICK_UP), []);
  const young = new Candidates();
  gatherCandidates(look, ids, cues, 0, order, young, false, true, false, 0);
  assert.deepEqual(of(young, Act.CONSUME), [7, 8, 9], 'a young body may suckle at anyone seen');
  assert.equal(young.n, before.n + 3);
  const lifter = new Candidates();
  gatherCandidates(look, ids, cues, 0, order, lifter, false, false, true, 0);
  assert.deepEqual(of(lifter, Act.PICK_UP), [8, 9], 'persons seen under 35 kg');
  // Carrying 8 and holding a thing: no hand free for things or persons; 8 can be set down.
  ids[0] = 101;
  cues[0] = cue(CueKind.CLASS, 1);
  const carrier = new Candidates();
  gatherCandidates(look, ids, cues, 1, order, carrier, false, false, false, 8);
  assert.deepEqual(of(carrier, Act.PICK_UP), []);
  assert.deepEqual(of(carrier, Act.DROP), [8], 'drop on the person carried');
  const i = carrier.act.findIndex((a, j) => j < carrier.n && a === Act.DROP && carrier.source[j] === PerceptSource.AGENT);
  assert.equal(carrier.cue[i], cue(CueKind.INDIVIDUAL, 8), 'by its own cue');
  assert.ok(CHOICE.most >= 149);
});

test('the ledger counts suckling and carrying as contact', () => {
  const { sim, x, y } = patch(56);
  const a = spawnWithBody(sim, x, y, HADZA_WOMAN);
  const b = spawnWithBody(sim, x + 0.2, y, NEWBORN);
  const c = spawnWithBody(sim, x + 20, y, HADZA_MAN);
  stepSim(sim, 1);
  const ledger = createLedger(sim);
  const perception = createPerception(sim);
  const look = new Percepts();
  ledger.refresh();
  const perHour = sim.config.time.ticksPerDay / 24;
  const started = f64(sim, ACT_COLUMNS.actStart.name);
  const touchH = f32(sim, LEDGER_COLUMNS.ledTouchH.name);
  const L = LEDGER.entries;
  const lookFrom = (slot: number) => {
    started[slot] = sim.state.tick - perHour;
    perception.perceive(slot, look);
    ledger.look(slot, look);
  };
  const contactOf = (slot: number, other: number) => touchH[slot * L + ledger.find(slot, idOf(sim, other))];
  // b was seen suckling at a: contact for a's look, and for b's own.
  u8(sim, SEEN_COLUMNS.seenAct.name)[b] = Act.CONSUME;
  u32(sim, SEEN_COLUMNS.seenWho.name)[b] = idOf(sim, a);
  u32(sim, SEEN_COLUMNS.seenCue.name)[b] = personCue(sim, a);
  lookFrom(a);
  lookFrom(b);
  assert.ok(close(contactOf(a, b), 1, 1e-5), 'a: an hour in contact');
  assert.ok(close(contactOf(b, a), 1, 1e-5), 'b: an hour in contact');
  assert.equal(contactOf(a, c), 0);
  // c carries nothing; then c carries b: contact for both while it lasts, whatever they are seen doing.
  u8(sim, SEEN_COLUMNS.seenAct.name)[b] = 0;
  u32(sim, SEEN_COLUMNS.seenWho.name)[b] = 0;
  u32(sim, ACT_COLUMNS.carrying.name)[c] = idOf(sim, b);
  u32(sim, ACT_COLUMNS.carriedBy.name)[b] = idOf(sim, c);
  f64(sim, 'x')[b] = xOf(sim, c);
  lookFrom(c);
  lookFrom(b);
  assert.ok(close(contactOf(c, b), 1, 1e-5), 'the carrier');
  assert.ok(close(contactOf(b, c), 1, 1e-5), 'the carried');
  const before = contactOf(a, b);
  lookFrom(a);
  assert.ok(close(contactOf(a, b), before), 'a no longer in contact with b');
});

test('in the real pipeline: a newborn and a woman with milk run deterministically with audits balanced; with both off nothing is suckled or lifted', () => {
  const run = (minds: MindOptions) => {
    const { sim, x, y } = patch(57, minds);
    const woman = spawnWithBody(sim, x, y, HADZA_WOMAN);
    const baby = spawnWithBody(sim, x, y, NEWBORN);
    giveMilk(sim, woman, 0.3);
    const carrying = u32(sim, ACT_COLUMNS.carrying.name);
    for (let t = 0; t < 2 * sim.config.time.ticksPerDay; t++) {
      stepSim(sim, 1);
      // Whoever is carried is where its carrier is, and the two columns agree.
      const agents = sim.state.agents;
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        const by = u32(sim, ACT_COLUMNS.carriedBy.name)[s];
        if (by === 0) continue;
        const c = agents.slotOf(by);
        if (c < 0) continue;
        assert.equal(carrying[c], idOf(sim, s));
        assert.equal(xOf(sim, s), xOf(sim, c));
      }
    }
    assert.deepEqual(auditConserved(sim.state.agents), []);
    const tally = sim.state.parts.find((p) => p.name === 'mind.acts')!.readings!() as Float64Array;
    void woman;
    void baby;
    return { hash: hashSim(sim), tally };
  };
  const a = run({});
  const b = run({});
  assert.equal(a.hash, b.hash, 'deterministic');
  const off = run({ suckling: false, carrying: false });
  assert.equal(off.tally[ActTally.MILK_KG], 0);
  assert.equal(off.tally[ActTally.PERSONS_LIFTED], 0);
});
