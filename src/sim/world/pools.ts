// Water that comes with rain (docs/DESIGN.md §2.18, side item 34): the soil's overflow runs down the drains,
// stands in the hollows the terrain keeps until the sun takes it back, and runs in small streams on the day it flows.

import { defineSystem } from '../core/registry.ts';
import type { SystemDef } from '../core/registry.ts';
import type { Sim, SimState } from '../sim.ts';
import { CLIMATE_CONSTANTS, CLIMATE_PARTS, dailyMeanTemperatureC } from './climate.ts';
import { TERRAIN_CONSTANTS, TERRAIN_LAYERS, Water, fillDepressions } from './terrain.ts';

/** The layers of rain water. The climate writes `runoff` only when it exists, so a pipeline without pools is unchanged. */
export const POOL_LAYERS = {
  /** The day's overflow of each dry cell's soil bucket, mm (written by world.climate, §2.11). */
  runoff: 'water.runoff',
  /** Depth of standing water over each cell's lowest ground, m: the state of the hollows (§2.18 step 3). */
  pool: 'water.pool',
  /** 1 on a day when at least `runningM3PerDay` of the day's water runs through the cell (§2.18 step 4). */
  running: 'water.running',
} as const;

export const POOL_CONSTANTS = {
  /**
   * Standing water at least this deep at a cell's lowest point can be seen and drunk from as water (§2.18 step 5).
   * An estimate: enough to scoop from, half of Lee's "ankle deep" (2013, pp. 27–28).
   */
  drinkDepthM: 0.05,
  /** A small stream runs, for sight and drinking, on a day this much passes: 1 litre a second (an estimate). */
  runningM3PerDay: 86.4,
} as const;
const P = POOL_CONSTANTS;
const C = CLIMATE_CONSTANTS;

/** Is there water a body could drink in dry cell `k` today (§2.18 step 5)? */
export function rainWaterAt(pool: Float32Array, running: Uint8Array, k: number): boolean {
  return running[k] === 1 || pool[k] >= P.drinkDepthM;
}

interface Hollows {
  /** Cells, upstream first: every cell comes before the cell it drains to. */
  order: Int32Array;
  /** The hollow each cell belongs to, or -1. */
  hollowOf: Int32Array;
  /** Per hollow: where its cells start in `cells`, how many, and its spill level (m). */
  start: Int32Array;
  count: Int32Array;
  spill: Float64Array;
  /** Each hollow's cells, sorted by elevation (ties by index), and their elevations. */
  cells: Int32Array;
  ground: Float64Array;
  /** For each cell, the hollows whose spill leaves through it: exitStart[k] to exitStart[k + 1] in exitList. */
  exitStart: Int32Array;
  exitList: Int32Array;
}

/** The hollows of a landscape and the order water runs through it: derived once, never saved (§1.5). */
function findHollows(W: number, H: number, elevation: Float32Array, drain: Int32Array, kind: Uint8Array): Hollows {
  const N = W * H;
  // Upstream first (Kahn's method over the drains; ties by cell index).
  const into = new Int32Array(N);
  for (let k = 0; k < N; k++) if (drain[k] >= 0) into[drain[k]]++;
  const order = new Int32Array(N);
  let head = 0;
  let tail = 0;
  for (let k = 0; k < N; k++) if (into[k] === 0) order[tail++] = k;
  while (head < tail) {
    const d = drain[order[head++]];
    if (d >= 0 && --into[d] === 0) order[tail++] = d;
  }
  if (tail !== N) throw new Error('world.pools: the drains form a loop.');

  // Hollows: dry cells below the filled surface, grouped by the cell on the rim their drains leave through. A chain
  // that meets a river, spring or lake first lies under that water's level and is no hollow of its own.
  const filled = fillDepressions(W, H, elevation);
  const exitOf = new Int32Array(N).fill(-1);
  for (let n = N - 1; n >= 0; n--) {
    // Downstream first, so a cell's outlet is settled before the cell.
    const k = order[n];
    if (kind[k] !== Water.DRY || !(filled[k] > elevation[k])) continue;
    const d = drain[k];
    if (d < 0) continue;
    if (kind[d] !== Water.DRY) exitOf[k] = -2;
    else if (filled[d] > elevation[d]) exitOf[k] = exitOf[d];
    else exitOf[k] = d;
  }
  const hollowOf = new Int32Array(N).fill(-1);
  const byExit = new Map<number, number>();
  let hollows = 0;
  for (let k = 0; k < N; k++) {
    const e = exitOf[k];
    if (e < 0) continue;
    let h = byExit.get(e);
    if (h === undefined) {
      h = hollows++;
      byExit.set(e, h);
    }
    hollowOf[k] = h;
  }
  const count = new Int32Array(hollows);
  for (let k = 0; k < N; k++) if (hollowOf[k] >= 0) count[hollowOf[k]]++;
  const start = new Int32Array(hollows);
  for (let h = 1; h < hollows; h++) start[h] = start[h - 1] + count[h - 1];
  const fill = new Int32Array(hollows);
  const total = hollows === 0 ? 0 : start[hollows - 1] + count[hollows - 1];
  const cells = new Int32Array(total);
  for (let k = 0; k < N; k++) {
    const h = hollowOf[k];
    if (h >= 0) cells[start[h] + fill[h]++] = k;
  }
  const ground = new Float64Array(total);
  const spill = new Float64Array(hollows);
  const exitCell = new Int32Array(hollows);
  for (const [e, h] of byExit) exitCell[h] = e;
  for (let h = 0; h < hollows; h++) {
    const part = Array.from(cells.subarray(start[h], start[h] + count[h]));
    part.sort((a, b) => elevation[a] - elevation[b] || a - b);
    let s = Infinity;
    for (let q = 0; q < part.length; q++) {
      cells[start[h] + q] = part[q];
      ground[start[h] + q] = elevation[part[q]];
      if (filled[part[q]] < s) s = filled[part[q]];
    }
    spill[h] = s;
  }
  const exitStart = new Int32Array(N + 1);
  for (let h = 0; h < hollows; h++) exitStart[exitCell[h] + 1]++;
  for (let k = 0; k < N; k++) exitStart[k + 1] += exitStart[k];
  const exitList = new Int32Array(hollows);
  const placed = new Int32Array(N);
  for (let h = 0; h < hollows; h++) {
    const e = exitCell[h];
    exitList[exitStart[e] + placed[e]++] = h;
  }
  return { order, hollowOf, start, count, spill, cells, ground, exitStart, exitList };
}

// ALIBI: rain the ground cannot hold runs downhill and stands where the land holds it until the sun takes it
// back, whether or not anything ever drinks it.
export const pools: SystemDef = defineSystem({
  name: 'world.pools',
  declare(state: SimState) {
    state.world.ensureLayer(POOL_LAYERS.runoff, 'f32');
    state.world.ensureLayer(POOL_LAYERS.pool, 'f32');
    state.world.ensureLayer(POOL_LAYERS.running, 'u8');
    state.world.ensureLayer(TERRAIN_LAYERS.elevation, 'f32');
    state.world.ensureLayer(TERRAIN_LAYERS.waterKind, 'u8');
    state.world.ensureLayer(TERRAIN_LAYERS.drain, 'i32');
    state.world.ensureLayer(TERRAIN_LAYERS.flow, 'f32');
  },
  create(sim: Sim) {
    const { config, state } = sim;
    const { widthCells: W, heightCells: H, cellSizeM: cs } = config.world;
    const N = W * H;
    const area = cs * cs;
    const ticksPerDay = config.time.ticksPerDay;
    const world = state.world;
    const runoff = world.layer<Float32Array>(POOL_LAYERS.runoff);
    const pool = world.layer<Float32Array>(POOL_LAYERS.pool);
    const running = world.layer<Uint8Array>(POOL_LAYERS.running);
    const weather = state.parts.find((p) => p.name === CLIMATE_PARTS.weather);
    if (!weather || !weather.readings) throw new Error('world.pools needs world.climate earlier in the pipeline.');
    const weatherValues = weather.readings();
    // Derived from the landscape on first use (it is built after systems are created) and never saved.
    let hollows: Hollows | null = null;
    let elevation: Float32Array;
    let kind: Uint8Array;
    let drain: Int32Array;
    let flow: Float32Array;
    let incoming: Float64Array;
    let inHollow: Float64Array;

    /** Volume (m³) a hollow holds at `level`: the integral of its wet area, which grows along its sorted cells. */
    function volumeAt(h: Hollows, x: number, level: number): number {
      const s0 = h.start[x];
      const n = h.count[x];
      let v = 0;
      for (let i = 0; i < n; i++) {
        const lo = h.ground[s0 + i];
        if (level <= lo) break;
        const hi = i + 1 < n ? h.ground[s0 + i + 1] : h.spill[x];
        const span = hi - lo;
        const d = level < hi ? level - lo : span;
        if (span > 0) v += area * (i * d + (d * d) / (2 * span));
      }
      return v;
    }

    /** The level at which a hollow holds `v` m³ (below its spill volume). */
    function levelOf(h: Hollows, x: number, v: number): number {
      const s0 = h.start[x];
      const n = h.count[x];
      let left = v;
      for (let i = 0; i < n; i++) {
        const lo = h.ground[s0 + i];
        const hi = i + 1 < n ? h.ground[s0 + i + 1] : h.spill[x];
        const span = hi - lo;
        if (!(span > 0)) continue;
        const whole = area * span * (i + 0.5);
        if (left <= whole) {
          // area × (i·d + d² ÷ (2·span)) = left, for d in [0, span].
          const d = span * (Math.sqrt(i * i + (2 * left) / (area * span)) - i);
          return lo + (d < span ? d : span);
        }
        left -= whole;
      }
      return h.spill[x];
    }

    /** A hollow's day: what ran in is added, what overflows runs on, then the sun takes its share. Returns the spill, m³. */
    function settle(h: Hollows, x: number, inflow: number, evaporationM: number): number {
      const s0 = h.start[x];
      const n = h.count[x];
      const lowest = h.ground[s0];
      const depth = pool[h.cells[s0]];
      let v = depth > 0 ? volumeAt(h, x, lowest + depth) + inflow : inflow;
      const full = volumeAt(h, x, h.spill[x]);
      let out = 0;
      if (v > full) {
        out = v - full;
        v = full;
      }
      let level = v > 0 ? levelOf(h, x, v) : lowest;
      // On the hollow's own shape the level falls by the day's evaporation, whatever its size (§2.18 step 3).
      level -= evaporationM;
      for (let q = 0; q < n; q++) {
        const d = level - h.ground[s0 + q];
        pool[h.cells[s0 + q]] = d > 0 ? d : 0;
      }
      return out;
    }

    function newDay(tick: number): void {
      if (hollows === null) {
        elevation = world.layer<Float32Array>(TERRAIN_LAYERS.elevation);
        kind = world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
        drain = world.layer<Int32Array>(TERRAIN_LAYERS.drain);
        flow = world.layer<Float32Array>(TERRAIN_LAYERS.flow);
        hollows = findHollows(W, H, elevation, drain, kind);
        incoming = new Float64Array(N);
        inHollow = new Float64Array(hollows.count.length);
      }
      const h = hollows;
      incoming.fill(0);
      inHollow.fill(0);
      const atReference = dailyMeanTemperatureC(config, tick, weatherValues, C.referenceElevationM);
      for (let n = 0; n < N; n++) {
        const k = h.order[n];
        let q = incoming[k] + (runoff[k] * area) / 1000;
        const x = h.hollowOf[k];
        if (x >= 0) {
          inHollow[x] += q;
          continue;
        }
        for (let e = h.exitStart[k]; e < h.exitStart[k + 1]; e++) {
          const y = h.exitList[e];
          const low = h.cells[h.start[y]];
          const temperature = atReference - C.lapseRatePerM * (elevation[low] - C.referenceElevationM);
          let mm = C.evaporationPerDegreeMm * (temperature + C.evaporationOffsetC);
          if (mm < 0) mm = 0;
          else if (mm > C.maxEvaporationMm) mm = C.maxEvaporationMm;
          q += settle(h, y, inHollow[y], mm / 1000);
        }
        // Water that reaches a river, spring or lake joins it; rivers and lakes do not change (§2.10).
        if (kind[k] !== Water.DRY) {
          running[k] = 0;
          continue;
        }
        running[k] = flow[k] >= TERRAIN_CONSTANTS.streamMinFlowKm2 && q >= P.runningM3PerDay ? 1 : 0;
        const d = drain[k];
        if (d >= 0) incoming[d] += q;
      }
    }

    return () => {
      const tick = state.tick;
      if (tick % ticksPerDay === 0) newDay(tick);
    };
  },
});
