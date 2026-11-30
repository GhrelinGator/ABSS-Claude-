// Perceiving others (docs/DESIGN.md §5.7): a body is seen doing what it did in its last tick (its motion,
// what its hands worked at, what it stood by), and choosing a new act does not change that; a look names
// what a person works at only as far as that class is seen, a person acted on only when the look names
// it (or it is the looker); what it holds by the same rule; its sex, size, wounds and burns up close, a
// limp and a hanging arm whenever it is named; and in a running world what is seen is always what ran.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { HEAT_COLUMNS } from '../../src/sim/body/heat.ts';
import { INJURY_COLUMNS } from '../../src/sim/body/injury.ts';
import { Sex } from '../../src/sim/body/metabolism.ts';
import { SLEEP_COLUMNS } from '../../src/sim/body/sleep.ts';
import { ACT_COLUMNS, Act, ActEnd, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import type { Acts } from '../../src/sim/mind/acts.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CLASS, CueKind, PlantLook, SELF_CUE, animalClass, cue, cueKind, materialClass, plantClass } from '../../src/sim/mind/cues.ts';
import { Looks, Motion, PerceptSource, Percepts, SEEN_COLUMNS, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE, AnimalKind, CARCASS_LAYER, HARE_LAYER } from '../../src/sim/world/animals.ts';
import { MATERIAL_LAYERS, Material, OBJECT_STORE, STONE_MATERIALS, spawnObject, stoneLayer } from '../../src/sim/world/materials.ts';
import { PLANT_SPECIES, coverLayer, foodLayer } from '../../src/sim/world/plants.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { HADZA_WOMAN, spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const NO_DRIVES = new Float64Array(CHANNELS);
const species = (name: string) => PLANT_SPECIES.findIndex((sp) => sp.name === name);
const TUBER = cue(CueKind.CLASS, plantClass(species('tuber'), PlantLook.LEAF));
const DEER = cue(CueKind.CLASS, animalClass(AnimalKind.DEER));
const FIGURE = cue(CueKind.CLASS, CLASS.figure);
const COBBLE = cue(CueKind.CLASS, materialClass(Material.FLINT, false, false));
const POLE = cue(CueKind.CLASS, CLASS.longWood);

/** Declares what minds keep, as the mind system does, without any mind choosing: bodies stay where a test puts them. */
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.othersDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
  },
  create: () => () => {},
});

function world(seed: number, cells = 48): Sim {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = cells;
  raw.world.heightCells = cells;
  raw.world.circumscription = 0.2;
  const pipeline = withoutMinds(SIM_PIPELINE);
  pipeline.splice(pipeline.findIndex((d) => d.name === 'body.exposure'), 0, fxDeclare);
  return createSim(validateConfig(raw), pipeline);
}

/** A dry cell whose square of radius r is all dry land, as near the map's middle as possible. */
function dryCentre(sim: Sim, r: number): number {
  const W = sim.config.world.widthCells;
  const water = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  for (let ring = 0; ring < W / 2 - r; ring++) {
    for (let j = W / 2 - ring; j <= W / 2 + ring; j++) {
      for (let i = W / 2 - ring; i <= W / 2 + ring; i++) {
        let dry = true;
        for (let dj = -r; dj <= r && dry; dj++) for (let di = -r; di <= r && dry; di++) dry = water[(j + dj) * W + i + di] === Water.DRY;
        if (dry) return j * W + i;
      }
    }
  }
  throw new Error('no dry square on this map');
}

/** Clear everything still and visible in the square of radius r around cell k, flatten it, and remove the animals. */
function clearAround(sim: Sim, k: number, r: number): void {
  const W = sim.config.world.widthCells;
  const w = sim.state.world;
  const layers = [
    ...PLANT_SPECIES.flatMap((sp) => [coverLayer(sp), foodLayer(sp)]),
    ...STONE_MATERIALS.map((m) => stoneLayer(m)),
    MATERIAL_LAYERS.smallWood,
    MATERIAL_LAYERS.longWood,
    MATERIAL_LAYERS.litter,
    CARCASS_LAYER,
    HARE_LAYER,
  ].map((name) => w.layer<Float32Array>(name));
  const elevation = w.layer<Float32Array>(TERRAIN_LAYERS.elevation);
  const ki = k % W;
  const kj = (k - ki) / W;
  for (let dj = -r; dj <= r; dj++) {
    for (let di = -r; di <= r; di++) {
      const c = (kj + dj) * W + ki + di;
      for (const layer of layers) layer[c] = 0;
      elevation[c] = elevation[k];
    }
  }
  const animals = sim.state.store(ANIMAL_STORE);
  for (let s = 0; s < animals.highWater; s++) if (animals.alive.data[s] === 1) animals.remove(s);
}

function centreOf(sim: Sim, k: number): [number, number] {
  const W = sim.config.world.widthCells;
  const cs = sim.config.world.cellSizeM;
  return [((k % W) + 0.5) * cs, (Math.floor(k / W) + 0.5) * cs];
}

/** A cleared, flat, bright patch at noon on the first day, with its middle cell and centre. */
function patch(seed: number): { sim: Sim; k: number; x: number; y: number } {
  const sim = world(seed);
  const k = dryCentre(sim, 8);
  stepSim(sim, 72);
  clearAround(sim, k, 8);
  const [x, y] = centreOf(sim, k);
  return { sim, k, x, y };
}

const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const u32 = (sim: Sim, name: string) => sim.state.agents.column<Uint32Array>(name).data;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];

/** What the body in `slot` was seen doing: [motion, act, cue, who]. */
function seen(sim: Sim, slot: number): [number, number, number, number] {
  return [u8(sim, SEEN_COLUMNS.seenMotion.name)[slot], u8(sim, SEEN_COLUMNS.seenAct.name)[slot], u32(sim, SEEN_COLUMNS.seenCue.name)[slot], u32(sim, SEEN_COLUMNS.seenWho.name)[slot]];
}

function setSeen(sim: Sim, slot: number, motion: number, act: number, c: number, who = 0): void {
  u8(sim, SEEN_COLUMNS.seenMotion.name)[slot] = motion;
  u8(sim, SEEN_COLUMNS.seenAct.name)[slot] = act;
  u32(sim, SEEN_COLUMNS.seenCue.name)[slot] = c;
  u32(sim, SEEN_COLUMNS.seenWho.name)[slot] = who;
}

/** What a look reports of the person with id `id`: motion, doing, doingOn, holding, looks; null if not named. */
function ofPerson(out: Percepts, id: number): { motion: number; doing: number; on: number; holding: [number, number]; looks: number } | null {
  for (let n = 0; n < out.n; n++) {
    if (out.cue[n] !== cue(CueKind.INDIVIDUAL, id)) continue;
    return { motion: out.motion[n], doing: out.doing[n], on: out.doingOn[n], holding: [out.holding[2 * n], out.holding[2 * n + 1]], looks: out.looks[n] };
  }
  return null;
}

function handOn(sim: Sim): Acts {
  const acts = createActs(sim, createPerception(sim), new Float64Array(ActTally.LENGTH));
  acts.refresh();
  return acts;
}

function holdIn(sim: Sim, slot: number, hand: number, material: number, lengthM: number, x: number, y: number): void {
  const objects = sim.state.store(OBJECT_STORE);
  const o = spawnObject(sim, material, x, y, 1, lengthM, 0);
  objects.column<Uint32Array>('holder').data[o] = idOf(sim, slot);
  u32(sim, ACT_COLUMNS.held.name)[slot * 2 + hand] = objects.id.data[o];
}

test('a body is seen doing what its last tick did: its hands at a thing, walking, running, lying, asleep, by what it approached', () => {
  const { sim, k, x, y } = patch(21);
  const W = sim.config.world.widthCells;
  const tuber = species('tuber');
  sim.state.world.layer<Float32Array>(coverLayer(PLANT_SPECIES[tuber]))[k] = 0.4;
  sim.state.world.layer<Float32Array>(foodLayer(PLANT_SPECIES[tuber]))[k] = 900;
  const b = spawnWithBody(sim, x, y);
  const c = spawnWithBody(sim, x + 1, y);
  stepSim(sim, 1); // the body systems see the bodies
  const acts = handOn(sim);
  assert.deepEqual(seen(sim, b), [Motion.NONE, 0, 0, 0], 'a body whose mind has not acted is seen doing nothing');

  // Digging tubers where it stands: its hands at the tuber cell, standing.
  acts.begin(b, Act.CONSUME, TUBER, PerceptSource.CELL, k, x, y, NO_DRIVES, 0);
  acts.run(b);
  assert.deepEqual(seen(sim, b), [Motion.STILL, Act.CONSUME, TUBER, 0]);

  // Choosing a new act changes nothing that is seen until the act runs (the decide phase only begins acts).
  acts.begin(b, Act.EXPLORE, SELF_CUE, 0, 0, 0, 0, NO_DRIVES, 0);
  assert.deepEqual(seen(sim, b), [Motion.STILL, Act.CONSUME, TUBER, 0]);
  acts.run(b);
  assert.deepEqual(seen(sim, b), [Motion.WALKING, 0, 0, 0], 'walking on a heading');

  // On the way to food 800 m off: walking, its hands at nothing yet.
  f64(sim, 'x')[b] = x;
  f64(sim, 'y')[b] = y;
  sim.state.world.layer<Float32Array>(coverLayer(PLANT_SPECIES[tuber]))[k + 8 * W] = 0.4;
  sim.state.world.layer<Float32Array>(foodLayer(PLANT_SPECIES[tuber]))[k + 8 * W] = 900;
  acts.begin(b, Act.CONSUME, TUBER, PerceptSource.CELL, k + 8 * W, x, y + 800, NO_DRIVES, 0);
  acts.run(b);
  assert.deepEqual(seen(sim, b), [Motion.WALKING, 0, 0, 0]);

  // Keeping away from the person beside it: running.
  f64(sim, 'x')[b] = x;
  f64(sim, 'y')[b] = y;
  acts.begin(b, Act.AVOID, cue(CueKind.INDIVIDUAL, idOf(sim, c)), PerceptSource.AGENT, idOf(sim, c), x + 1, y, NO_DRIVES, 0);
  acts.run(b);
  assert.equal(seen(sim, b)[0], Motion.RUNNING);
  assert.equal(seen(sim, b)[1], 0, 'what it keeps away from is not seen');

  // Resting, and asleep.
  acts.begin(b, Act.REST, SELF_CUE, 0, 0, 0, 0, NO_DRIVES, 0);
  acts.run(b);
  assert.deepEqual(seen(sim, b), [Motion.LYING, 0, 0, 0]);
  f64(sim, SLEEP_COLUMNS.sleepPressure.name)[b] = 1;
  acts.begin(b, Act.SLEEP, SELF_CUE, 0, 0, 0, 0, NO_DRIVES, 0);
  acts.run(b);
  assert.equal(u8(sim, ACT_COLUMNS.actEnd.name)[b], ActEnd.GOING);
  assert.deepEqual(seen(sim, b), [Motion.ASLEEP, 0, 0, 0]);

  // Approaching the person beside it: by that person, who is named in what is seen.
  f64(sim, 'x')[b] = x;
  f64(sim, 'y')[b] = y;
  f64(sim, 'x')[c] = x + 1;
  f64(sim, 'y')[c] = y;
  acts.begin(b, Act.APPROACH, cue(CueKind.INDIVIDUAL, idOf(sim, c)), PerceptSource.AGENT, idOf(sim, c), x + 1, y, NO_DRIVES, 0);
  acts.run(b);
  assert.deepEqual(seen(sim, b), [Motion.STILL, Act.APPROACH, cue(CueKind.INDIVIDUAL, idOf(sim, c)), idOf(sim, c)]);
});

test('a look names what a person works at only as far as that class is seen, and a person acted on only when the look names it', () => {
  const { sim, x, y } = patch(22);
  const me = spawnWithBody(sim, x, y);
  const near = spawnWithBody(sim, x + 40, y); // a herb at 40 m is seen
  const off = spawnWithBody(sim, x - 100, y); // at 100 m it is not
  const striker = spawnWithBody(sim, x, y + 120); // a deer is seen as far as the person is
  const atMe = spawnWithBody(sim, x, y - 30);
  const atNear = spawnWithBody(sim, x + 30, y + 30);
  const atFar = spawnWithBody(sim, x - 30, y - 30);
  const far = spawnWithBody(sim, x + 520, y); // a shape only
  stepSim(sim, 1);
  setSeen(sim, near, Motion.STILL, Act.CONSUME, TUBER);
  setSeen(sim, off, Motion.STILL, Act.CONSUME, TUBER);
  setSeen(sim, striker, Motion.STILL, Act.STRIKE, DEER);
  setSeen(sim, atMe, Motion.STILL, Act.APPROACH, cue(CueKind.INDIVIDUAL, idOf(sim, me)), idOf(sim, me));
  setSeen(sim, atNear, Motion.STILL, Act.APPROACH, cue(CueKind.INDIVIDUAL, idOf(sim, near)), idOf(sim, near));
  setSeen(sim, atFar, Motion.WALKING, Act.APPROACH, FIGURE, idOf(sim, far));
  setSeen(sim, far, Motion.ASLEEP, 0, 0);
  const out = new Percepts();
  createPerception(sim).perceive(me, out);

  assert.deepEqual(ofPerson(out, idOf(sim, near)), { motion: Motion.STILL, doing: Act.CONSUME, on: TUBER, holding: [0, 0], looks: 0 });
  assert.equal(ofPerson(out, idOf(sim, off))!.doing, Act.CONSUME, 'working at something 100 m off is seen');
  assert.equal(ofPerson(out, idOf(sim, off))!.on, 0, '... but not a herb');
  assert.equal(ofPerson(out, idOf(sim, striker))!.on, DEER);
  assert.equal(ofPerson(out, idOf(sim, atMe))!.on, cue(CueKind.INDIVIDUAL, idOf(sim, me)), 'by the looker itself');
  assert.equal(ofPerson(out, idOf(sim, atNear))!.on, cue(CueKind.INDIVIDUAL, idOf(sim, near)));
  assert.equal(ofPerson(out, idOf(sim, atFar))!.on, FIGURE, 'by a person this look cannot tell: a shape');
  assert.equal(ofPerson(out, idOf(sim, atFar))!.motion, Motion.WALKING);
  assert.equal(ofPerson(out, idOf(sim, far)), null, 'nothing is reported of a shape too far to tell who');
  for (let n = 0; n < out.n; n++) {
    if (cueKind(out.cue[n]) === CueKind.INDIVIDUAL) continue;
    assert.deepEqual([out.motion[n], out.doing[n], out.doingOn[n], out.holding[2 * n], out.holding[2 * n + 1], out.looks[n]], [0, 0, 0, 0, 0, 0], 'other percepts carry zeros');
  }
});

test('what a person holds by the same rule; its sex and size; wounds and burns up close; a limp and a hanging arm whenever it is named', () => {
  const { sim, x, y } = patch(23);
  const me = spawnWithBody(sim, x, y);
  const near = spawnWithBody(sim, x + 40, y, HADZA_WOMAN);
  const off = spawnWithBody(sim, x - 100, y);
  const baby = spawnWithBody(sim, x, y + 20, { sex: Sex.FEMALE, ageYears: 0.5, leanKg: 5.5, fatKg: 1.5 });
  const child = spawnWithBody(sim, x, y - 20, { sex: Sex.MALE, ageYears: 10, leanKg: 20, fatKg: 3 });
  stepSim(sim, 1);
  for (const s of [near, off]) {
    holdIn(sim, s, 0, Material.FLINT, 0.1, x, y);
    holdIn(sim, s, 1, Material.WOOD, 2.2, x, y);
    f64(sim, INJURY_COLUMNS.woundCm2.name)[s] = 10;
    f64(sim, INJURY_COLUMNS.burnShare.name)[s] = 0.05;
  }
  f64(sim, INJURY_COLUMNS.mobility.name)[off] = 0.5;
  f64(sim, INJURY_COLUMNS.armUse.name)[off] = 0.5;
  assert.ok(f64(sim, HEAT_COLUMNS.coreC.name)[off] > 0);
  const out = new Percepts();
  createPerception(sim).perceive(me, out);

  const n = ofPerson(out, idOf(sim, near))!;
  assert.deepEqual(n.holding, [COBBLE, POLE], 'a stone and a pole 40 m off');
  assert.equal(n.looks, Looks.FEMALE | Looks.WOUND | Looks.BURN);
  const o = ofPerson(out, idOf(sim, off))!;
  assert.deepEqual(o.holding, [0, POLE], 'at 100 m the pole, not the stone');
  assert.equal(o.looks, Looks.LAME | Looks.ARM, 'at 100 m a limp and a hanging arm, not the wound or the burns');
  assert.equal(ofPerson(out, idOf(sim, baby))!.looks, Looks.FEMALE | Looks.SIZE_SMALL);
  assert.equal(ofPerson(out, idOf(sim, child))!.looks, Looks.SIZE_MID);
  assert.equal(ofPerson(out, idOf(sim, me)), null, 'a look does not name the looker');
});

test('in a running world what is seen of a body is what its act did that tick, never more', () => {
  // Founders choose and act; after each tick's mind, every body's seen columns agree with the act that ran.
  const counts = new Map<string, number>();
  const check: SystemDef = defineSystem({
    name: 'fixture.seenCheck',
    create: (sim) => () => {
      const agents = sim.state.agents;
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        const [motion, act, c, who] = seen(sim, s);
        const kind = u8(sim, ACT_COLUMNS.actKind.name)[s];
        assert.ok(motion !== Motion.NONE, 'every body that acted is seen somehow');
        if (act !== 0) {
          assert.equal(act, kind, 'what its hands did is the act that ran');
          assert.equal(c, u32(sim, ACT_COLUMNS.actCue.name)[s]);
          assert.ok(c !== 0 && c !== SELF_CUE);
          assert.equal(who, u8(sim, ACT_COLUMNS.actSource.name)[s] === PerceptSource.AGENT ? f64(sim, ACT_COLUMNS.actRef.name)[s] : 0);
        } else assert.deepEqual([c, who], [0, 0]);
        if (motion === Motion.ASLEEP) assert.equal(kind, Act.SLEEP);
        if (motion === Motion.LYING) assert.equal(kind, Act.REST);
        const key = `${motion}/${act}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    },
  });
  const raw = JSON.parse(JSON.stringify(defaultConfig(24)));
  raw.world.widthCells = 64;
  raw.world.heightCells = 64;
  raw.world.circumscription = 0.2;
  raw.founders = { count: 20, radiusM: 800 };
  const pipeline = [...SIM_PIPELINE];
  pipeline.splice(pipeline.findIndex((d) => d.name === 'mind') + 1, 0, check);
  const sim = createSim(validateConfig(raw), pipeline);
  stepSim(sim, 2 * sim.config.time.ticksPerDay);
  const of = (motion: number, act = -1) => [...counts].filter(([k]) => k.startsWith(`${motion}/`) && (act < 0 || k === `${motion}/${act}`)).reduce((t, [, v]) => t + v, 0);
  assert.ok(of(Motion.WALKING) > 0, 'walking seen');
  assert.ok(of(Motion.ASLEEP) > 0, 'sleep seen');
  assert.ok(of(Motion.STILL, Act.CONSUME) + of(Motion.WALKING, Act.CONSUME) > 0, 'eating seen');
});
