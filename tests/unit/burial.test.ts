// Stone on the ground is buried (docs/DESIGN.md §2.15, side item 30, T-049): a piece of stone lying where it lies sinks
// 5 mm a compressed year × the rot factor and is gone when it has sunk by its own thickness; a flake in weeks, a cobble in
// years; never on bare rock, never while held, and from the start again once moved. Without the system nothing changes.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, hashSim, loadSim, saveSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { MATERIAL_CONSTANTS, Material, OBJECT_COLUMNS, OBJECT_STORE, slabThicknessOf, spawnObject } from '../../src/sim/world/materials.ts';
import { Soil, TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { withoutMinds } from '../fixtures/bodies.ts';

const flake = (kg: number) => Math.cbrt(kg / (0.06 * 2600));
const cobble = (kg: number) => 1.6 * Math.cbrt(kg / 2600);

function makeSim(burial = true): Sim {
  const raw = JSON.parse(JSON.stringify(defaultConfig(5)));
  raw.world.widthCells = 32;
  raw.world.heightCells = 32;
  raw.climate.temperature = { meanC: 12, seasonalSwingC: 0, dailySwingC: 0 };
  const pipeline = withoutMinds(SIM_PIPELINE);
  return createSim(validateConfig(raw), burial ? pipeline : pipeline.filter((s) => s.name !== 'world.burial'));
}

/** The middle of the first dry cell whose soil is (or is not) bare rock. */
function ground(sim: Sim, rock: boolean): [number, number] {
  const soil = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.soil);
  const water = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  const cs = sim.config.world.cellSizeM;
  const W = sim.config.world.widthCells;
  let k = -1;
  for (let c = 0; c < soil.length && k < 0; c++) if (water[c] === Water.DRY && (soil[c] === Soil.ROCK) === rock) k = c;
  if (k < 0) {
    // No such ground on this small map: make some, before anything has read it.
    k = W * 10 + 10;
    soil[k] = rock ? Soil.ROCK : Soil.LOAM;
    water[k] = Water.DRY;
  }
  return [((k % W) + 0.5) * cs, (Math.floor(k / W) + 0.5) * cs];
}

const days = (sim: Sim, n: number) => stepSim(sim, n * sim.config.time.ticksPerDay);
const lies = (sim: Sim, slot: number) => sim.state.store(OBJECT_STORE).alive.data[slot] === 1;

test('a slab half as wide as it is long: 3 mm for a 3 g flake, 3 cm for a 0.15 kg stone, 8 cm for a 3 kg one', () => {
  assert.ok(Math.abs(slabThicknessOf(0.003, flake(0.003), 2600) - 0.0032) < 1e-4);
  assert.ok(Math.abs(slabThicknessOf(0.15, cobble(0.15), 2600) - 0.03) < 1e-3);
  assert.ok(Math.abs(slabThicknessOf(3, cobble(3), 2600) - 0.082) < 1e-3);
  assert.equal(slabThicknessOf(1, 0, 2600), 0);
});

test('a flake is gone in weeks and a cobble lies on; on bare rock nothing sinks; wood is not its business', () => {
  const sim = makeSim();
  const [x, y] = ground(sim, false);
  const [rx, ry] = ground(sim, true);
  const chip = spawnObject(sim, Material.FLINT, x, y, 0.003, flake(0.003), 0.9);
  const larger = spawnObject(sim, Material.QUARTZITE, x + 1, y, 0.03, flake(0.03), 0.6);
  const stone = spawnObject(sim, Material.GRANITE, x + 2, y, 0.6, cobble(0.6), 0);
  const onRock = spawnObject(sim, Material.FLINT, rx, ry, 0.003, flake(0.003), 0.9);
  const stick = spawnObject(sim, Material.WOOD, x + 3, y, 0.5, 1, 0);
  let gone = 0;
  let largerGone = 0;
  const year = sim.config.time.daysPerYear;
  for (let d = 1; d <= 3 * year; d++) {
    days(sim, 1);
    if (gone === 0 && !lies(sim, chip)) gone = d;
    if (largerGone === 0 && !lies(sim, larger)) largerGone = d;
  }
  assert.ok(gone > 12 && gone < 80, `the 3 g flake is out of sight on day ${gone}`);
  // Ten times the mass is 2.15 times as thick.
  assert.ok(largerGone > 1.6 * gone && largerGone < 2.8 * gone, `the 30 g one on day ${largerGone}`);
  assert.ok(lies(sim, stone), 'a cobble is not, after three years');
  const sunk = sim.state.store(OBJECT_STORE).column<Float32Array>(OBJECT_COLUMNS.sunkM).data;
  assert.ok(sunk[stone] > 0.3 * 3 * MATERIAL_CONSTANTS.burialMPerYear && sunk[stone] < 3 * 3 * MATERIAL_CONSTANTS.burialMPerYear, `sunk ${sunk[stone]} m`);
  assert.ok(lies(sim, onRock) && sunk[onRock] === 0, 'nothing buries a flake on bare rock');
  assert.equal(sunk[stick], 0, 'wood rots; it is not buried here');
});

test('held it does not sink, and once moved it starts again', () => {
  const sim = makeSim();
  const [x, y] = ground(sim, false);
  const objects = sim.state.store(OBJECT_STORE);
  const s = spawnObject(sim, Material.FLINT, x, y, 0.03, flake(0.03), 0.9);
  const sunk = () => objects.column<Float32Array>(OBJECT_COLUMNS.sunkM).data[s];
  days(sim, 10);
  const first = sunk();
  assert.ok(first > 0, 'lying, it sinks');
  objects.column<Float64Array>('x').data[s] = x + 5;
  days(sim, 1);
  assert.equal(sunk(), 0, 'moved, it lies on top again');
  days(sim, 5);
  assert.ok(sunk() > 0 && sunk() < first);
  objects.column<Uint32Array>('holder').data[s] = 12345;
  days(sim, 30);
  assert.equal(sunk(), 0, 'held');
  assert.ok(lies(sim, s));
});

test('saved and loaded midway it goes on the same; a pipeline without it keeps no count and loses no stone', () => {
  const sim = makeSim();
  const [x, y] = ground(sim, false);
  for (let i = 0; i < 40; i++) spawnObject(sim, Material.FLINT, x + i, y, 0.002 + i * 0.001, flake(0.002 + i * 0.001), 0.9);
  days(sim, 20);
  const copy = loadSim(saveSim(sim), withoutMinds(SIM_PIPELINE));
  days(sim, 40);
  days(copy, 40);
  assert.equal(hashSim(copy), hashSim(sim));
  assert.ok(sim.state.store(OBJECT_STORE).count < 40, 'some are gone');
  const without = makeSim(false);
  assert.ok(!without.state.store(OBJECT_STORE).hasColumn(OBJECT_COLUMNS.sunkM));
  const [wx, wy] = ground(without, false);
  const chip = spawnObject(without, Material.FLINT, wx, wy, 0.003, flake(0.003), 0.9);
  days(without, 200);
  assert.ok(lies(without, chip));
});
