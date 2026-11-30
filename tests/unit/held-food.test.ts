// Food that can be held (docs/DESIGN.md §5.9): a portion of a plant's food or of a carcass's meat is an
// object of a food material, appended so no material id or class number changes; pick up on a plant or a
// carcass gathers one into a free hand at eating's rate and skill, not into the stomach, until the hand's
// portion is full or two hours of work; consume on a portion, held or lying, is chewing alone and does to
// the body what eating that food where it grew does; portions spoil (plant food by its storage half-life ×
// the rot factor, meat as carcass meat, its microbes rising); and they are given and taken like any thing.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { GUT, GUT_COLUMNS } from '../../src/sim/body/gut.ts';
import { HEAT_COLUMNS } from '../../src/sim/body/heat.ts';
import { INJURY_COLUMNS } from '../../src/sim/body/injury.ts';
import { BODY_COLUMNS, Effort } from '../../src/sim/body/metabolism.ts';
import { ACT_COLUMNS, ACTS, Act, ActEnd, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import type { Acts } from '../../src/sim/mind/acts.ts';
import { CHOICE, Candidates, gatherCandidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CLASS, ClassKind, CueKind, PERCEIVED_CLASSES, PlantLook, SightGroup, classKind, classWhat, cue, materialClass, plantClass } from '../../src/sim/mind/cues.ts';
import { PerceptSource, Percepts, createPerception, declarePerception, touchClass } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_CONSTANTS, ANIMAL_STORE, CARCASS_LAYER, CARCASS_LOAD_LAYER } from '../../src/sim/world/animals.ts';
import { CLIMATE_CONSTANTS, CLIMATE_PARTS, MOISTURE_LAYER, dailyMeanTemperatureC } from '../../src/sim/world/climate.ts';
import {
  FoodMaterial,
  MATERIALS,
  MATERIAL_CONSTANTS,
  Material,
  OBJECT_COLUMNS,
  OBJECT_STORE,
  isFoodMaterial,
  materialById,
  plantFoodMaterial,
  rotFactor,
  spawnObject,
  spawnPortion,
} from '../../src/sim/world/materials.ts';
import { PATHOGEN_CONSTANTS } from '../../src/sim/world/pathogens.ts';
import { PLANT_SPECIES, foodLayer } from '../../src/sim/world/plants.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const NO_DRIVES = new Float64Array(CHANNELS);
const species = (name: string) => PLANT_SPECIES.findIndex((sp) => sp.name === name);
const foodCue = (material: number) => cue(CueKind.CLASS, materialClass(material, false, false));

/** Declares what minds keep, without any mind choosing: bodies stay where a test puts them. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.heldFoodDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
  },
  create: () => () => {},
});

/** A small world at noon on the first day, the animals gone, with a dry cell in a dry square: its index and centre. */
function patch(seed: number): { sim: Sim; k: number; x: number; y: number } {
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
  const r = 4;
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
  return { sim, k, x: ((k % W) + 0.5) * cs, y: (Math.floor(k / W) + 0.5) * cs };
}

const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const u32 = (sim: Sim, name: string) => sim.state.agents.column<Uint32Array>(name).data;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const objF32 = (sim: Sim, name: string) => sim.state.store(OBJECT_STORE).column<Float32Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];

function handOn(sim: Sim): { acts: Acts; tally: Float64Array } {
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  acts.refresh();
  return { acts, tally };
}

/** Put object slot `o` into agent `slot`'s hand `hand`; returns its id. */
function putIn(sim: Sim, slot: number, hand: number, o: number): number {
  const objects = sim.state.store(OBJECT_STORE);
  objects.column<Uint32Array>('holder').data[o] = idOf(sim, slot);
  objects.column<Float64Array>('x').data[o] = f64(sim, 'x')[slot];
  objects.column<Float64Array>('y').data[o] = f64(sim, 'y')[slot];
  u32(sim, ACT_COLUMNS.held.name)[slot * 2 + hand] = objects.id.data[o];
  return objects.id.data[o];
}

/** The portion (food object) in agent `slot`'s hands: its slot, or -1. */
function portionIn(sim: Sim, slot: number): number {
  const objects = sim.state.store(OBJECT_STORE);
  const material = objects.column<Uint8Array>('material').data;
  for (let h = 0; h < 2; h++) {
    const o = objects.slotOf(u32(sim, ACT_COLUMNS.held.name)[slot * 2 + h]);
    if (o >= 0 && isFoodMaterial(material[o])) return o;
  }
  return -1;
}

const endOf = (sim: Sim, slot: number) => u8(sim, ACT_COLUMNS.actEnd.name)[slot];

test('food materials and classes are appended, so no material id or class number changes; a portion is seen, felt and offered as food', () => {
  // Materials: the eight of §2.15 keep their ids; meat is 9 and each plant's food 10 + its index.
  assert.equal(FoodMaterial.MEAT, 9);
  assert.equal(MATERIALS.length, 8 + 1 + PLANT_SPECIES.length);
  for (let s = 0; s < PLANT_SPECIES.length; s++) {
    assert.equal(plantFoodMaterial(s), 10 + s);
    assert.ok(materialById(plantFoodMaterial(s)).name.startsWith(PLANT_SPECIES[s].name));
  }
  for (const m of MATERIALS) assert.equal(isFoodMaterial(m.id), m.id >= 9, m.name);
  // Classes: the 53 of 3.2–4.3 first (the last of them the smouldering fire), then nine portions.
  assert.equal(CLASS.smouldering, 52);
  assert.equal(PERCEIVED_CLASSES.length, 53 + 1 + PLANT_SPECIES.length);
  const foods = [FoodMaterial.MEAT, ...PLANT_SPECIES.map((_, s) => plantFoodMaterial(s))];
  const seen = new Set<number>();
  for (const m of foods) {
    const c = materialClass(m, false, false);
    assert.ok(c > CLASS.smouldering, `${m}: class ${c}`);
    assert.ok(!seen.has(c));
    seen.add(c);
    assert.equal(classKind(c), ClassKind.FOOD);
    assert.equal(classWhat(c), m);
    assert.equal(PERCEIVED_CLASSES[c].group, SightGroup.GROUND);
    assert.equal(PERCEIVED_CLASSES[c].still, false);
    assert.equal(touchClass(m, 0, 0.1), c, 'touch reports what sight would');
  }

  // Candidates: a plant and a carcass offer gathering beside eating while a hand is free; a portion lying
  // offers eating and picking up; a portion held, eating (and dropping).
  const look = new Percepts();
  const berry = species('berry');
  look.push(cue(CueKind.CLASS, plantClass(berry, PlantLook.BEARING)), 30, 10, 10, 5, PerceptSource.CELL);
  look.push(cue(CueKind.CLASS, CLASS.carcass), 40, 20, 20, 6, PerceptSource.CELL);
  look.push(foodCue(plantFoodMaterial(species('tuber'))), 5, 1, 1, 77, PerceptSource.OBJECT);
  look.push(cue(CueKind.CLASS, CLASS.flowing), 80, 30, 30, 7, PerceptSource.CELL);
  const order = new Int32Array(Percepts.CAPACITY);
  const cands = new Candidates();
  const count = (a: number, c?: number) => {
    let n = 0;
    for (let i = 0; i < cands.n; i++) if (cands.act[i] === a && (c === undefined || cands.cue[i] === c)) n++;
    return n;
  };
  const meatCue = foodCue(FoodMaterial.MEAT);
  gatherCandidates(look, new Float64Array([9]), new Uint32Array([meatCue]), 1, order, cands);
  assert.equal(count(Act.CONSUME), 4 + 1, 'berries, carcass, the tubers lying, water; the meat held');
  assert.equal(count(Act.CONSUME, meatCue), 1);
  assert.equal(count(Act.PICK_UP), 3, 'gather from the bush and the carcass, pick up the tubers');
  assert.equal(count(Act.DROP), 1);
  // Both hands full: nothing more can be gathered or picked up, and each portion held can be eaten.
  gatherCandidates(look, new Float64Array([9, 10]), new Uint32Array([meatCue, foodCue(plantFoodMaterial(berry))]), 2, order, cands);
  assert.equal(count(Act.PICK_UP), 0);
  assert.equal(count(Act.CONSUME), 4 + 2);
  assert.ok(CHOICE.most >= 136);
});

test('gathering works as eating there works, at its rate and effort, into a portion in a free hand, not the stomach, until the hand holds a portion', () => {
  const { sim, k, x, y } = patch(41);
  const { acts, tally } = handOn(sim);
  const berry = species('berry');
  const layer = sim.state.world.layer<Float32Array>(foodLayer(PLANT_SPECIES[berry]));
  layer[k] = 30;
  const a = spawnWithBody(sim, x, y);
  acts.refresh();
  // A full stomach does not stop gathering.
  f64(sim, GUT_COLUMNS.stomachKg.name)[a] = GUT.stomachMostKg;
  const gut0 = f64(sim, BODY_COLUMNS.gut.name)[a];
  acts.begin(a, Act.PICK_UP, cue(CueKind.CLASS, plantClass(berry, PlantLook.BEARING)), PerceptSource.CELL, k, x, y, NO_DRIVES, 0);
  acts.run(a);
  const o = portionIn(sim, a);
  assert.ok(o >= 0, 'a portion in hand');
  const objects = sim.state.store(OBJECT_STORE);
  assert.equal(objects.column<Uint8Array>('material').data[o], plantFoodMaterial(berry));
  assert.equal(objects.column<Uint32Array>('holder').data[o], idOf(sim, a));
  // A novice picks berries at 0.7 of 1.5 kg an hour: 0.175 kg in a tick, more than a handful.
  const kg = objF32(sim, 'mass')[o];
  assert.ok(Math.abs(kg - ACTS.portionKg.berry) < 1e-6, `${kg} kg`);
  assert.ok(Math.abs(30 - layer[k] - kg) < 1e-5, 'taken from the bush');
  assert.equal(endOf(sim, a), ActEnd.DONE, 'the hand holds a handful');
  assert.equal(f64(sim, BODY_COLUMNS.gut.name)[a], gut0, 'nothing eaten');
  assert.equal(f64(sim, GUT_COLUMNS.stomachKg.name)[a], GUT.stomachMostKg);
  assert.equal(u8(sim, BODY_COLUMNS.effort.name)[a], Effort.LIGHT, 'picking is light work');
  assert.equal(tally[ActTally.PORTIONS], 1);
  assert.ok(Math.abs(tally[ActTally.PORTION_KG] - kg) < 1e-6);
  assert.equal(tally[ActTally.PLANT_KG + berry], 0, 'nothing counted as eaten');

  // Tubers by hand: a portion that grows tick by tick, the same object, until two hours of work.
  const tuber = species('tuber');
  const roots = sim.state.world.layer<Float32Array>(foodLayer(PLANT_SPECIES[tuber]));
  roots[k] = 500;
  const b = spawnWithBody(sim, x, y);
  acts.refresh();
  acts.begin(b, Act.PICK_UP, cue(CueKind.CLASS, plantClass(tuber, PlantLook.LEAF)), PerceptSource.CELL, k, x, y, NO_DRIVES, 0);
  const perHour = ((ACTS.plantKgPerHour.tuber * ACTS.plantNoviceShare.tuber * 500) / (500 + ACTS.halfRateKgHa));
  let first = -1;
  let ticks = 0;
  while (endOf(sim, b) === ActEnd.GOING && ticks < 20) {
    acts.run(b);
    ticks++;
    const p = portionIn(sim, b);
    assert.ok(p >= 0);
    if (first < 0) first = objects.id.data[p];
    else assert.equal(objects.id.data[p], first, 'one portion');
    // Practice makes the novice a little faster as it digs (§4.12), so at least the novice's rate.
    assert.ok(objF32(sim, 'mass')[p] >= (perHour * 600 * ticks) / 3600 - 1e-5);
    assert.equal(u8(sim, BODY_COLUMNS.effort.name)[b], Effort.MODERATE, 'digging');
  }
  assert.equal(ticks, ACTS.eatMostS / 600, 'two hours of work');
  assert.equal(endOf(sim, b), ActEnd.DONE);
  assert.ok(objF32(sim, 'mass')[portionIn(sim, b)] < ACTS.portionKg.tuber);

  // With a stick held, faster (§4.15.5), and the stick stays in the other hand.
  const c = spawnWithBody(sim, x, y);
  acts.refresh();
  const stick = putIn(sim, c, 0, spawnObject(sim, Material.WOOD, x, y, 0.4, 0.8, 0));
  const dug0 = tally[ActTally.STICK_KG];
  acts.begin(c, Act.PICK_UP, cue(CueKind.CLASS, plantClass(tuber, PlantLook.LEAF)), PerceptSource.CELL, k, x, y, NO_DRIVES, 0);
  acts.run(c);
  const byStick = objF32(sim, 'mass')[portionIn(sim, c)];
  assert.ok(Math.abs(byStick - (ACTS.stickKgPerHour * ACTS.stickNoviceShare * 500 / (500 + ACTS.halfRateKgHa)) * (600 / 3600)) < 1e-5, `${byStick}`);
  assert.ok(Math.abs(tally[ActTally.STICK_KG] - dug0 - byStick) < 1e-6);
  assert.equal(u32(sim, ACT_COLUMNS.held.name)[c * 2], stick);

  // Two hands full: nothing is gathered.
  const before = roots[k];
  acts.begin(c, Act.PICK_UP, cue(CueKind.CLASS, plantClass(tuber, PlantLook.LEAF)), PerceptSource.CELL, k, x, y, NO_DRIVES, 0);
  acts.run(c);
  assert.equal(endOf(sim, c), ActEnd.FAILED);
  assert.equal(roots[k], before);
});

test('meat is cut into a portion that carries the carcass meat\'s microbes, mixed by weight, faster with a keen edge', () => {
  const { sim, k, x, y } = patch(42);
  const { acts } = handOn(sim);
  const meat = sim.state.world.layer<Float32Array>(CARCASS_LAYER);
  const load = sim.state.world.layer<Float32Array>(CARCASS_LOAD_LAYER);
  meat[k] = 50;
  load[k] = 0.4;
  const byHand = spawnWithBody(sim, x, y);
  const withEdge = spawnWithBody(sim, x, y);
  acts.refresh();
  putIn(sim, withEdge, 0, spawnObject(sim, Material.FLINT, x, y, 0.05, 0.06, 0.9));
  for (const who of [byHand, withEdge]) {
    acts.begin(who, Act.PICK_UP, cue(CueKind.CLASS, CLASS.carcass), PerceptSource.CELL, k, x, y, NO_DRIVES, 0);
    acts.run(who);
  }
  const h = portionIn(sim, byHand);
  const e = portionIn(sim, withEdge);
  const objects = sim.state.store(OBJECT_STORE);
  assert.equal(objects.column<Uint8Array>('material').data[e], FoodMaterial.MEAT);
  const ratio = objF32(sim, 'mass')[e] / objF32(sim, 'mass')[h];
  const expected = (ACTS.meatKgPerHourEdge * ACTS.meatNoviceShareEdge) / (ACTS.meatKgPerHourHand * ACTS.meatNoviceShareHand);
  assert.ok(Math.abs(ratio - expected) < 1e-4, `${ratio}`);
  const loads = objF32(sim, OBJECT_COLUMNS.pathogenLoad);
  assert.ok(Math.abs(loads[e] - 0.4) < 1e-6);
  // The carcass fouls further; the next cut is mixed in by weight.
  load[k] = 0.8;
  const m1 = objF32(sim, 'mass')[e];
  acts.run(withEdge);
  const m2 = objF32(sim, 'mass')[e] - m1;
  assert.ok(m2 > 0);
  assert.ok(Math.abs(loads[e] - (0.4 * m1 + 0.8 * m2) / (m1 + m2)) < 1e-6);
});

test('eating a portion is chewing alone, and does to the body what eating the food where it grew does', () => {
  const { sim, x, y } = patch(43);
  const { acts, tally } = handOn(sim);
  const bitter = species('bitterRoot');
  const sp = PLANT_SPECIES[bitter];
  const a = spawnWithBody(sim, x, y);
  acts.refresh();
  const oid = putIn(sim, a, 1, spawnPortion(sim, plantFoodMaterial(bitter), x, y, 1, 0));
  const gut0 = f64(sim, BODY_COLUMNS.gut.name)[a];
  const water0 = f64(sim, HEAT_COLUMNS.water.name)[a];
  acts.begin(a, Act.CONSUME, foodCue(plantFoodMaterial(bitter)), PerceptSource.OBJECT, oid, 0, 0, NO_DRIVES, 0);
  acts.run(a);
  const kg = (ACTS.chewKgPerHour * 600) / 3600;
  assert.ok(Math.abs(f64(sim, GUT_COLUMNS.stomachKg.name)[a] - kg) < 1e-9);
  assert.ok(Math.abs(f64(sim, BODY_COLUMNS.gut.name)[a] - gut0 - kg * sp.kcalPerKg * sp.rawDigestible) < 1e-6);
  assert.ok(Math.abs(f64(sim, HEAT_COLUMNS.water.name)[a] - water0 - kg * sp.waterShare) < 1e-9);
  const due = sim.state.agents.column<Float32Array>(GUT_COLUMNS.poisonDue.name).data;
  let waiting = 0;
  for (let h = 0; h < GUT.ringHours; h++) waiting += due[a * GUT.ringHours + h];
  assert.ok(Math.abs(waiting - kg * sp.toxin!.dosePerKg) < 1e-5, 'its poison waits for its delay');
  const objects = sim.state.store(OBJECT_STORE);
  assert.ok(Math.abs(objF32(sim, 'mass')[objects.slotOf(oid)] - (1 - kg)) < 1e-6);
  assert.equal(u8(sim, BODY_COLUMNS.effort.name)[a], Effort.STILL, 'chewing, sitting');
  assert.ok(Math.abs(tally[ActTally.PLANT_KG + bitter] - kg) < 1e-9, 'counted as eaten');
  assert.ok(Math.abs(tally[ActTally.PORTION_EATEN_KG] - kg) < 1e-9);
  assert.equal(endOf(sim, a), ActEnd.GOING);

  // Meat: its microbes go to the gut; a small piece is eaten up, and the hand is empty.
  const b = spawnWithBody(sim, x, y);
  acts.refresh();
  const piece = putIn(sim, b, 0, spawnPortion(sim, FoodMaterial.MEAT, x, y, 0.1, 0.5));
  acts.begin(b, Act.CONSUME, foodCue(FoodMaterial.MEAT), PerceptSource.OBJECT, piece, 0, 0, NO_DRIVES, 0);
  acts.run(b);
  assert.ok(f64(sim, INJURY_COLUMNS.gutDose.name)[b] > 0, 'foul meat swallowed');
  assert.ok(Math.abs(f64(sim, GUT_COLUMNS.stomachKg.name)[b] - 0.1) < 1e-6);
  assert.equal(objects.slotOf(piece), -1, 'eaten up');
  assert.equal(u32(sim, ACT_COLUMNS.held.name)[b * 2], 0);
  assert.equal(endOf(sim, b), ActEnd.DONE);

  // A portion lying 20 m off is walked to and eaten where it lies; one in someone else's hand is not.
  const greens = plantFoodMaterial(species('greens'));
  const lying = objects.id.data[spawnPortion(sim, greens, x + 20, y, 0.4, 0)];
  const c = spawnWithBody(sim, x, y);
  acts.refresh();
  acts.begin(c, Act.CONSUME, foodCue(greens), PerceptSource.OBJECT, lying, x + 20, y, NO_DRIVES, 0);
  acts.run(c);
  assert.ok(Math.abs(f64(sim, 'x')[c] - (x + 20)) <= ACTS.reachM, 'walked to it');
  assert.ok(f64(sim, GUT_COLUMNS.stomachKg.name)[c] > 0, 'and ate');
  const held = putIn(sim, a, 0, spawnPortion(sim, greens, x, y, 0.4, 0));
  acts.begin(c, Act.CONSUME, foodCue(greens), PerceptSource.OBJECT, held, x, y, NO_DRIVES, 0);
  acts.run(c);
  assert.equal(endOf(sim, c), ActEnd.FAILED, 'in another hand');
  assert.ok(Math.abs(objF32(sim, 'mass')[objects.slotOf(held)] - 0.4) < 1e-6);
});

test('portions spoil, lying or held: plant food by its storage half-life × the rot factor, meat as carcass meat, its microbes rising', () => {
  const { sim, k, x, y } = patch(44);
  const perDay = sim.config.time.ticksPerDay;
  const greens = plantFoodMaterial(species('greens'));
  const nuts = plantFoodMaterial(species('nut'));
  const objects = sim.state.store(OBJECT_STORE);
  const holder = spawnWithBody(sim, x, y);
  const g = objects.id.data[spawnPortion(sim, greens, x, y, 1, 0)];
  const n = objects.id.data[spawnPortion(sim, nuts, x, y, 1, 0)];
  const m = objects.id.data[spawnPortion(sim, FoodMaterial.MEAT, x, y, 1, 0)];
  const gHeld = putIn(sim, holder, 0, spawnPortion(sim, greens, x, y, 1, 0));
  const crumb = objects.id.data[spawnPortion(sim, greens, x, y, 1.05 * MATERIAL_CONSTANTS.leastPieceKg, 0)];
  // To the next day's start, when the pathogens system runs (§2.14).
  const day = Math.floor(sim.state.tick / perDay) + 1;
  stepSim(sim, day * perDay - sim.state.tick + 1);
  const weather = sim.state.parts.find((p) => p.name === CLIMATE_PARTS.weather)!.readings!();
  const atRef = dailyMeanTemperatureC(sim.config, day * perDay, weather, CLIMATE_CONSTANTS.referenceElevationM);
  const elevation = sim.state.world.layer<Float32Array>(TERRAIN_LAYERS.elevation);
  const t = atRef - CLIMATE_CONSTANTS.lapseRatePerM * (elevation[k] - CLIMATE_CONSTANTS.referenceElevationM);
  const wet = sim.state.world.layer<Float32Array>(MOISTURE_LAYER)[k];
  const mass = (id: number) => objF32(sim, 'mass')[objects.slotOf(id)];
  const plantLeft = (name: string) => Math.pow(2, -rotFactor(t, wet) / PLANT_SPECIES[species(name)].storageHalfLifeDays);
  assert.ok(Math.abs(mass(g) / plantLeft('greens') - 1) < 1e-5, `greens ${mass(g)} against ${plantLeft('greens')}`);
  assert.ok(Math.abs(mass(gHeld) - mass(g)) < 1e-7, 'held alike');
  assert.ok(Math.abs(mass(n) / plantLeft('nut') - 1) < 1e-5, 'nuts keep');
  assert.ok(mass(n) > mass(g));
  const A = ANIMAL_CONSTANTS;
  assert.ok(Math.abs(mass(m) - (1 - (A.rotPerDay + A.rotPerDayPerC * Math.max(t, 0)))) < 1e-5, `meat ${mass(m)}`);
  const P = PATHOGEN_CONSTANTS;
  const expectedLoad = t > P.meatGrowthFromC ? Math.min(1, P.meatPerDegreeDay * (t - P.meatGrowthFromC)) : 0;
  assert.ok(expectedLoad > 0, `microbes grow at ${t} °C`);
  assert.ok(Math.abs(objF32(sim, OBJECT_COLUMNS.pathogenLoad)[objects.slotOf(m)] - expectedLoad) < 1e-6);
  assert.equal(objF32(sim, OBJECT_COLUMNS.pathogenLoad)[objects.slotOf(g)], 0, 'plant food carries none');
  assert.equal(objects.slotOf(crumb), -1, 'spoiled below a gram: gone');
});

test('a portion is given and taken like any held thing', () => {
  const { sim, x, y } = patch(45);
  const { acts } = handOn(sim);
  const a = spawnWithBody(sim, x, y);
  const b = spawnWithBody(sim, x + 1, y);
  acts.refresh();
  const oid = putIn(sim, a, 0, spawnPortion(sim, FoodMaterial.MEAT, x, y, 2, 0));
  acts.begin(a, Act.GIVE, cue(CueKind.INDIVIDUAL, idOf(sim, b)), PerceptSource.AGENT, idOf(sim, b), x + 1, y, NO_DRIVES, 0, 0);
  acts.run(a);
  assert.equal(endOf(sim, a), ActEnd.DONE);
  const objects = sim.state.store(OBJECT_STORE);
  assert.equal(objects.column<Uint32Array>('holder').data[objects.slotOf(oid)], idOf(sim, b));
  assert.equal(portionIn(sim, a), -1);
  assert.equal(objects.id.data[portionIn(sim, b)], oid);
});
