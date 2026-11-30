// Knapping's blow and flaking, fitted together (docs/DESIGN.md §2.15, §5.8.11 item 5; T-031). A blow on a
// thing held in the other hand meets it at knappers' 4 m/s; a flake's size is set by where the blow lands,
// within the contact the striking thing makes, and the blow must carry the material's flaking energy per kg
// of that flake; harder stone on iron sulfide throws a spark per 2 J × heat. The targets were written in
// T-031 before the first run.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { strength as strengthFrom } from '../../src/sim/body/fitness.ts';
import { INJURY_COLUMNS } from '../../src/sim/body/injury.ts';
import { BODY_COLUMNS } from '../../src/sim/body/metabolism.ts';
import { SkillAct, materialKind, practiceHours } from '../../src/sim/body/skills.ts';
import { ACTS, ACT_COLUMNS, Act, ActEnd, ActTally, blowEnergyJ, createActs } from '../../src/sim/mind/acts.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CueKind, cue, materialClass } from '../../src/sim/mind/cues.ts';
import { PerceptSource, createPerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { MATERIALS, MATERIAL_CONSTANTS, Material, OBJECT_STORE, spawnObject, strikeObjects } from '../../src/sim/world/materials.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

/** A founding man's strength (§5.8.11: 0.92). */
const FOUNDER = 0.92;

function makeSim(seed: number, minds = false): Sim {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  return createSim(validateConfig(raw), minds ? SIM_PIPELINE : withoutMinds(SIM_PIPELINE));
}
function stream(id: number): Uint32Array {
  const s = new Uint32Array(STREAM_WORDS);
  seedStream(s, 0, 99, StreamDomain.FIXTURE, id);
  return s;
}
const col = (sim: Sim, name: string) => sim.state.store(OBJECT_STORE).column<Float32Array>(name).data;
const materialOf = (sim: Sim, slot: number) => sim.state.store(OBJECT_STORE).column<Uint8Array>('material').data[slot];

/**
 * `blows` blows of a fresh hammer on a fresh core each time, at `energy` and `precision`; the masses (kg) of
 * the flakes that came off the core (pieces of the core's material when the hammer's is another).
 */
function coreFlakes(sim: Sim, hammer: number, hammerKg: number, core: number, coreKg: number, energy: number, precision: number, blows: number, s: Uint32Array): number[] {
  const out: number[] = [];
  for (let n = 0; n < blows; n++) {
    const h = spawnObject(sim, hammer, 10, 10, hammerKg, 0.08, 0);
    const c = spawnObject(sim, core, 10, 10, coreKg, 0.1, 0.1);
    const got = strikeObjects(sim, h, c, energy, precision, s, 0);
    for (const p of got.pieces) if (materialOf(sim, p) === core) out.push(col(sim, 'mass')[p]);
    sim.state.store(OBJECT_STORE).remove(h);
    sim.state.store(OBJECT_STORE).remove(c);
    for (const p of got.pieces) sim.state.store(OBJECT_STORE).remove(p);
  }
  return out;
}
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

test('the catalogue: flaking energies per kg of flake for the stones that flake, and none for the rest', () => {
  for (const m of MATERIALS) assert.equal(m.flakeJPerKg > 0, m.id === Material.FLINT || m.id === Material.QUARTZITE || m.id === Material.PYRITE, m.name);
  const of = (id: number) => MATERIALS.find((m) => m.id === id)!.flakeJPerKg;
  assert.equal(of(Material.FLINT), 50);
  assert.ok(of(Material.QUARTZITE) > of(Material.PYRITE) && of(Material.PYRITE) > of(Material.FLINT));
});

test('a novice with a 0.6 kg quartzite hammer at the measured blow flakes a held flint core in at least a quarter of blows, flakes of 5–30 g', () => {
  const sim = makeSim(4);
  const energy = blowEnergyJ(0.6, 0.08, Material.QUARTZITE, true) * FOUNDER;
  assert.ok(Math.abs(energy - 4.8 * FOUNDER) < 1e-9);
  const blows = 400;
  const flakes = coreFlakes(sim, Material.QUARTZITE, 0.6, Material.FLINT, 1, energy, ACTS.precisionNovice, blows, stream(1));
  assert.ok(flakes.length >= blows / 4, `${flakes.length} flakes from ${blows} blows`);
  const m = median(flakes) * 1000;
  assert.ok(m >= 5 && m <= 30, `median flake ${m.toFixed(1)} g`);
  for (const kg of flakes) assert.ok(kg >= MATERIAL_CONSTANTS.leastPieceKg && kg <= MATERIAL_CONSTANTS.flakeShareOfStriker * 0.6 + 1e-6);
});

test('quartzite cores flake less often than flint under the same blows', () => {
  const sim = makeSim(4);
  const energy = 4.8 * FOUNDER;
  const flint = coreFlakes(sim, Material.QUARTZITE, 0.6, Material.FLINT, 1, energy, 0.5, 400, stream(2)).length;
  const quartzite = coreFlakes(sim, Material.FLINT, 0.6, Material.QUARTZITE, 1, energy, 0.5, 400, stream(2)).length;
  assert.ok(quartzite > 0 && quartzite < 0.6 * flint, `flint ${flint}, quartzite ${quartzite}`);
});

test('a blow under 0.1 J detaches nothing; the same landing gives the same flake whatever the energy past its threshold', () => {
  const sim = makeSim(4);
  assert.deepEqual(coreFlakes(sim, Material.FLINT, 1, Material.FLINT, 1, 0.08, 1, 200, stream(3)), []);
  // With the same draws (the same landing places), every flake that came off at 5 J comes off with the same
  // mass at 20 J; past every landing place's threshold (3 J for a 0.6 kg hammer's largest flake, reached at
  // 6 J of blow), more energy changes nothing (Dibble & Pelcin 1995).
  const at = (j: number) => coreFlakes(sim, Material.FLINT, 0.6, Material.FLINT, 2, j, 0.5, 300, stream(4));
  const five = at(5);
  const twenty = at(20);
  const sixty = at(60);
  assert.ok(five.length > 0 && five.length < twenty.length);
  for (const kg of five) assert.ok(twenty.includes(kg), `${kg} kg at 5 J`);
  assert.deepEqual(sixty, twenty);
});

test('flint on iron sulfide at the measured blow of a 0.6 kg stone throws a spark nearly every blow', () => {
  const sim = makeSim(4);
  const s = stream(5);
  const energy = blowEnergyJ(0.6, 0.08, Material.FLINT, true) * FOUNDER;
  let any = 0;
  let sparks = 0;
  for (let n = 0; n < 100; n++) {
    const out = strikeObjects(sim, spawnObject(sim, Material.FLINT, 5, 5, 0.6, 0.08, 0), spawnObject(sim, Material.PYRITE, 5, 5, 0.4, 0.06, 0), energy, 0.5, s, 0);
    sparks += out.sparks;
    if (out.sparks > 0) any++;
  }
  assert.ok(any >= 90, `${any} of 100 blows threw sparks (${sparks} in all)`);
});

test('in the act: a novice knaps a held flint core with a held stone; a pole too heavy to swing by its end strikes nothing', () => {
  const sim = makeSim(9, true);
  const water = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  let k = 0;
  while (water[k] !== Water.DRY) k++;
  const W = sim.config.world.widthCells;
  const cs = sim.config.world.cellSizeM;
  const x = ((k % W) + 0.5) * cs;
  const y = (Math.floor(k / W) + 0.5) * cs;
  const knapper = spawnWithBody(sim, x, y);
  const poler = spawnWithBody(sim, x, y);
  stepSim(sim, 1);
  const objects = sim.state.store(OBJECT_STORE);
  const held = sim.state.agents.column<Uint32Array>(ACT_COLUMNS.held.name).data;
  const hold = (slot: number, hand: number, o: number) => {
    objects.column<Uint32Array>('holder').data[o] = sim.state.agents.id.data[slot];
    held[slot * 2 + hand] = objects.id.data[o];
  };
  hold(knapper, 0, spawnObject(sim, Material.QUARTZITE, x, y, 0.6, 0.08, 0));
  hold(knapper, 1, spawnObject(sim, Material.FLINT, x, y, 1, 0.1, 0.1));
  hold(poler, 0, spawnObject(sim, Material.WOOD, x, y, 10, 3, 0));
  hold(poler, 1, spawnObject(sim, Material.FLINT, x, y, 1, 0.1, 0.1));
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  acts.refresh();
  const flintCue = cue(CueKind.CLASS, materialClass(Material.FLINT, false, false));
  const end = sim.state.agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data;

  const lean = sim.state.agents.column<Float64Array>(BODY_COLUMNS.leanKg.name).data[knapper];
  const strain = sim.state.agents.column<Float64Array>(INJURY_COLUMNS.strain.name).data[knapper];
  assert.ok(strengthFrom(lean, strain) > 0.5);
  acts.begin(knapper, Act.MANIPULATE, flintCue, PerceptSource.OBJECT, 0, 0, 0, new Float64Array(CHANNELS), 0);
  acts.run(knapper);
  assert.ok(tally[ActTally.PIECES] >= 5, `${tally[ActTally.PIECES]} pieces from one tick of knapping`);
  assert.ok(practiceHours(sim, knapper, SkillAct.MANIPULATE, materialKind(Material.FLINT)) > 0);

  const before = tally[ActTally.PIECES];
  acts.refresh();
  acts.begin(poler, Act.MANIPULATE, flintCue, PerceptSource.OBJECT, 0, 0, 0, new Float64Array(CHANNELS), 0);
  acts.run(poler);
  assert.equal(end[poler], ActEnd.FAILED);
  assert.equal(tally[ActTally.PIECES], before);
  assert.equal(practiceHours(sim, poler, SkillAct.MANIPULATE, materialKind(Material.FLINT)), 0);
});
