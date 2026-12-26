// Side item 33, water near founders read at the source (2026-12-25, D-131). A measurement of the world as generated and
// of where founders start: nothing in src/ changes. For each seed it builds the run side item 23 used (100 founders in a
// 3 km disc, the Hadza's temperatures), steps one tick so the founders are placed, and reads:
//   - the map: the share of land (not lake) within 150 m, 500 m, 1, 2 and 5 km of drinkable water (a spring, river or
//     lake cell; a chamfer distance over the 100 m cells, 1 and √2 a cell, as side item 23's A1), and its mean;
//   - the water: cells by kind, separate bodies of water (8-connected wet cells), springs, river length (cells × 100 m);
//   - the founding disc (every land cell within 3 km of the centre): the same shares and mean;
//   - the founders at tick 0: each one's distance to water, binned and averaged, and the centre's;
//   - for the reading only, the map's and the founders' distances again with the world's own small streams counted
//     as water (catchments of 0.5 km² and of 2 km²; nothing in the simulation drinks from them).
//
//   node experiments/P4-water-near/near.ts <seed> [radiusM=3000]
//
// Prints one JSON line. It draws nothing from the simulation's streams after the founders are placed.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { BODY_COLUMNS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { TERRAIN_CONSTANTS, TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';

const seed = Number(process.argv[2] ?? 11);
const radiusM = Number(process.argv[3] ?? 3000);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const sim = createSim(config, SIM_PIPELINE);
stepSim(sim, 1);

const W = config.world.widthCells;
const H = config.world.heightCells;
const cs = config.world.cellSizeM;
const kind = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
const flow = sim.state.world.layer<Float32Array>(TERRAIN_LAYERS.flow);

// Chamfer distance, in cells, to the nearest cell where `wet(k)` holds (side item 23's A1).
const R2 = Math.SQRT2;
function chamfer(wet: (k: number) => boolean): Float64Array {
  const d = new Float64Array(W * H).fill(Infinity);
  for (let k = 0; k < W * H; k++) if (wet(k)) d[k] = 0;
  const relax = (k: number, i: number, j: number, di: number, dj: number, c: number) => {
    const ii = i + di;
    const jj = j + dj;
    if (ii < 0 || jj < 0 || ii >= W || jj >= H) return;
    const v = d[jj * W + ii] + c;
    if (v < d[k]) d[k] = v;
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    relax(k, i, j, -1, 0, 1); relax(k, i, j, 0, -1, 1); relax(k, i, j, -1, -1, R2); relax(k, i, j, 1, -1, R2);
  }
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) {
    const k = j * W + i;
    relax(k, i, j, 1, 0, 1); relax(k, i, j, 0, 1, 1); relax(k, i, j, 1, 1, R2); relax(k, i, j, -1, 1, R2);
  }
  return d;
}
// Drinkable water as built: a spring, river or lake cell.
const dist = chamfer((k) => kind[k] !== Water.DRY);
// For the reading only (nothing in the simulation uses it): the same with the world's own small streams added, the
// cells where at least streamMinFlowKm2 (0.5 km², runoff-weighted) drains past and the water table meets the ground
// (DESIGN.md §2.10 step 11), and with catchments of 2 km² and more.
const STREAM_KM2 = [TERRAIN_CONSTANTS.streamMinFlowKm2, 2];
const distStream = STREAM_KM2.map((a) => chamfer((k) => kind[k] !== Water.DRY || flow[k] >= a));

const BINS = [150, 500, 1000, 2000, 5000];
type Tally = { n: number; sum: number; within: number[] };
const tally = (): Tally => ({ n: 0, sum: 0, within: BINS.map(() => 0) });
const add = (t: Tally, m: number) => {
  t.n++;
  t.sum += m;
  for (let b = 0; b < BINS.length; b++) if (m <= BINS[b]) t.within[b]++;
};
const show = (t: Tally) => ({ n: t.n, meanM: Math.round(t.sum / t.n), within: t.within.map((w) => +(w / t.n).toFixed(3)) });

// The map's land.
const map = tally();
const mapStream = STREAM_KM2.map(() => tally());
for (let k = 0; k < W * H; k++) {
  if (kind[k] === Water.LAKE) continue;
  add(map, dist[k] * cs);
  for (let a = 0; a < STREAM_KM2.length; a++) add(mapStream[a], distStream[a][k] * cs);
}

// The water.
const byKind = [0, 0, 0, 0];
for (let k = 0; k < W * H; k++) byKind[kind[k]]++;
const seen = new Uint8Array(W * H);
let bodies = 0;
let bodiesNoLake = 0;
const stack: number[] = [];
for (let k0 = 0; k0 < W * H; k0++) {
  if (kind[k0] === Water.DRY || seen[k0]) continue;
  bodies++;
  let lake = false;
  seen[k0] = 1;
  stack.push(k0);
  while (stack.length) {
    const k = stack.pop() as number;
    if (kind[k] === Water.LAKE) lake = true;
    const i = k % W;
    const j = (k - i) / W;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = i + di;
      const jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
      const kk = jj * W + ii;
      if (kind[kk] !== Water.DRY && !seen[kk]) { seen[kk] = 1; stack.push(kk); }
    }
  }
  if (!lake) bodiesNoLake++;
}
// Cells that would be wet with a lower river threshold (for the reading only; nothing uses this).
const riverIf = (km2: number) => { let n = 0; for (let k = 0; k < W * H; k++) if (kind[k] === Water.DRY && flow[k] >= km2) n++; return n; };

// The founders and their disc.
const agents = sim.state.agents;
const xs = agents.column<Float64Array>('x').data;
const ys = agents.column<Float64Array>('y').data;
const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
const cellOf = (x: number, y: number) => {
  let i = Math.floor(x / cs);
  let j = Math.floor(y / cs);
  i = i < 0 ? 0 : i >= W ? W - 1 : i;
  j = j < 0 ? 0 : j >= H ? H - 1 : j;
  return j * W + i;
};
const founders = tally();
const foundersStream = STREAM_KM2.map(() => tally());
let mx = 0;
let my = 0;
let nf = 0;
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1 || sex[s] === Sex.NONE) continue;
  const c = cellOf(xs[s], ys[s]);
  add(founders, dist[c] * cs);
  for (let a = 0; a < STREAM_KM2.length; a++) add(foundersStream[a], distStream[a][c] * cs);
  mx += xs[s];
  my += ys[s];
  nf++;
}
// The disc's centre is not stored; the founders' mean position estimates it (within ~0.2 km for 100 points in 3 km).
mx /= nf;
my /= nf;
const disc = tally();
const r = Math.ceil(radiusM / cs);
const ci = Math.floor(mx / cs);
const cj = Math.floor(my / cs);
for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
  const i = ci + di;
  const j = cj + dj;
  if (i < 0 || j < 0 || i >= W || j >= H || (di * di + dj * dj) * cs * cs > radiusM * radiusM) continue;
  const k = j * W + i;
  if (kind[k] !== Water.LAKE) add(disc, dist[k] * cs);
}

const areaKm2 = (W * H * cs * cs) / 1e6;
console.log(JSON.stringify({
  seed,
  radiusM,
  map: show(map),
  water: {
    springs: byKind[Water.SPRING], riverCells: byKind[Water.RIVER], lakeCells: byKind[Water.LAKE],
    bodies, bodiesNoLake, areaKm2,
    springsPer100Km2: +((100 * byKind[Water.SPRING]) / areaKm2).toFixed(2),
    riverKmPerKm2: +(((byKind[Water.RIVER] + byKind[Water.SPRING]) * cs) / 1000 / areaKm2).toFixed(3),
    dryCellsAtFlow1: riverIf(1), dryCellsAtFlow3: riverIf(3),
  },
  disc: show(disc),
  founders: show(founders),
  streamsKm2: STREAM_KM2,
  mapStream: mapStream.map(show),
  foundersStream: foundersStream.map(show),
  centreToWaterM: Math.round(dist[cellOf(mx, my)] * cs),
}));
