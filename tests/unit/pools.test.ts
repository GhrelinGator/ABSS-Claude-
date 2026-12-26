// Water that comes with rain (docs/DESIGN.md §2.18, side item 34): runoff kept, hollows filled and emptied by the
// sun, small streams running on the day water passes, and a pipeline without it unchanged.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, hashSim, loadSim, saveSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { CLIMATE_CONSTANTS as C, CLIMATE_PARTS, LAKE_EYASI_TEMPERATURE, dailyMeanTemperatureC } from '../../src/sim/world/climate.ts';
import { POOL_CONSTANTS, POOL_LAYERS, rainWaterAt } from '../../src/sim/world/pools.ts';
import { TERRAIN_CONSTANTS, TERRAIN_LAYERS, Water, fillDepressions } from '../../src/sim/world/terrain.ts';

const WORLD = new Set(['world.terrain', 'world.climate', 'world.pools']);

function config(seed: number, cells: number) {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = cells;
  raw.world.heightCells = cells;
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  return validateConfig(raw);
}

function worldSim(seed: number, cells: number, withPools = true): Sim {
  return createSim(config(seed, cells), SIM_PIPELINE.filter((s) => WORLD.has(s.name) && (withPools || s.name !== 'world.pools')));
}

function days(sim: Sim, n: number): void {
  for (let i = 0; i < n * sim.config.time.ticksPerDay; i++) stepSim(sim);
}

test('without world.pools the climate keeps no runoff and no layer of rain water exists', () => {
  const sim = worldSim(11, 96, false);
  days(sim, 3);
  for (const name of Object.values(POOL_LAYERS)) assert.ok(!sim.state.world.layerNames().includes(name), name);
});

test('the full pipeline lists world.pools right after the climate', () => {
  const names = SIM_PIPELINE.map((s) => s.name);
  assert.equal(names.indexOf('world.pools'), names.indexOf('world.climate') + 1);
});

test('rain water: runoff only from dry cells, pools never negative or above the spill, streams run only on days with runoff', () => {
  const sim = worldSim(11, 160);
  const w = sim.state.world;
  const runoff = w.layer<Float32Array>(POOL_LAYERS.runoff);
  const pool = w.layer<Float32Array>(POOL_LAYERS.pool);
  const running = w.layer<Uint8Array>(POOL_LAYERS.running);
  const kind = w.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  const flow = w.layer<Float32Array>(TERRAIN_LAYERS.flow);
  const elevation = w.layer<Float32Array>(TERRAIN_LAYERS.elevation);
  const filled = fillDepressions(160, 160, elevation);
  let wetDays = 0;
  let ranDays = 0;
  let pooledDays = 0;
  for (let d = 0; d < 40; d++) {
    days(sim, 1);
    let anyRunoff = false;
    let anyRunning = false;
    let anyPool = false;
    for (let k = 0; k < kind.length; k++) {
      if (kind[k] !== Water.DRY) {
        assert.equal(runoff[k], 0);
        assert.equal(pool[k], 0);
        assert.equal(running[k], 0);
      }
      assert.ok(pool[k] >= 0 && Number.isFinite(pool[k]));
      if (pool[k] > 0) {
        anyPool = true;
        // Standing water lies within a hollow and never above its rim.
        assert.ok(filled[k] > elevation[k], `pool on cell ${k} outside a hollow`);
        assert.ok(elevation[k] + pool[k] <= filled[k] + 1e-3, `pool on cell ${k} above its spill`);
      }
      if (runoff[k] > 0) anyRunoff = true;
      if (running[k] === 1) {
        anyRunning = true;
        assert.ok(flow[k] >= TERRAIN_CONSTANTS.streamMinFlowKm2);
        assert.equal(pool[k], 0);
      }
    }
    if (anyRunning) assert.ok(anyRunoff, `day ${d}: a stream ran without runoff`);
    if (anyRunoff) wetDays++;
    if (anyRunning) ranDays++;
    if (anyPool) pooledDays++;
  }
  assert.ok(wetDays > 0 && ranDays > 0 && pooledDays > 0, `${wetDays} days of runoff, ${ranDays} running, ${pooledDays} pooled`);
});

test('a hollow with nothing running in loses exactly the day’s open-water evaporation from its level', () => {
  const sim = worldSim(11, 160);
  const w = sim.state.world;
  const runoff = w.layer<Float32Array>(POOL_LAYERS.runoff);
  const pool = w.layer<Float32Array>(POOL_LAYERS.pool);
  const elevation = w.layer<Float32Array>(TERRAIN_LAYERS.elevation);
  const weather = sim.state.parts.find((p) => p.name === CLIMATE_PARTS.weather)!.readings!();
  let checked = 0;
  for (let d = 0; d < 60 && checked < 3; d++) {
    const before = Float32Array.from(pool);
    days(sim, 1);
    let dry = true;
    for (let k = 0; k < runoff.length; k++) if (runoff[k] > 0) dry = false;
    if (!dry) continue;
    const tick = sim.state.tick - sim.config.time.ticksPerDay;
    const reference = dailyMeanTemperatureC(sim.config, tick, weather, C.referenceElevationM);
    for (let k = 0; k < pool.length; k++) {
      if (!(before[k] > 0.02)) continue;
      const t = reference - C.lapseRatePerM * (elevation[k] - C.referenceElevationM);
      const mm = Math.min(C.maxEvaporationMm, Math.max(0, C.evaporationPerDegreeMm * (t + C.evaporationOffsetC)));
      // Each wet cell's depth falls by the evaporation at the hollow's lowest cell: within a few mm of its own.
      const fall = before[k] - pool[k];
      assert.ok(Math.abs(fall - mm / 1000) < 0.002, `cell ${k} fell ${fall} m on a dry day, evaporation ${mm} mm`);
      checked++;
    }
  }
  assert.ok(checked > 0, 'no wet hollow on a dry day to check');
});

test('rain water is seen and drunk only where it stands deep enough or runs', () => {
  const pool = new Float32Array([0, 0.049, 0.05, 0.3, 0]);
  const running = new Uint8Array([0, 0, 0, 0, 1]);
  const seen = [0, 1, 2, 3, 4].map((k) => rainWaterAt(pool, running, k));
  assert.deepEqual(seen, [false, false, true, true, true]);
  assert.equal(POOL_CONSTANTS.drinkDepthM, 0.05);
});

test('a run with rain water saves and loads to the same hash mid-day', () => {
  const sim = worldSim(12, 96);
  days(sim, 9);
  for (let i = 0; i < 37; i++) stepSim(sim);
  const copy = loadSim(saveSim(sim), sim.pipeline);
  assert.equal(hashSim(copy), hashSim(sim));
  days(sim, 4);
  days(copy, 4);
  assert.equal(hashSim(copy), hashSim(sim));
});
