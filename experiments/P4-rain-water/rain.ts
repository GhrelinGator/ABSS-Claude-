// Side item 34, water that comes with rain, described in founders' lives (2026-12-25; preregistration.md written and
// committed before this ran on seeds 11–26). Nothing in src/ changes here and nothing social is claimed. One run of the
// real pipeline in the Hadza's temperatures (D-068), 100 founders in a 3 km disc, 48 days.
//
//   node experiments/P4-rain-water/rain.ts <seed> <R|R0> [die=0] [days=48]
//
//   R    SIM_PIPELINE as built (side item 34, §2.18)
//   R0   SIM_PIPELINE without world.pools: the world before side item 34 (4.4l's L)
//   die  0: as built; 1…: every die but the land's and the weather's thrown again after the founders are placed
//        (D-126's rethrow, copied from ../P4-thirsty-choices/drink.ts)
//
// It watches through a pass-through wrapper on the mind's predictor: at each founder's recall (after remembered
// candidates are added) it counts thirsty choices (felt thirst above 0.5) and whether a drink is among the candidates
// (any; on a cell of rain water in sight). After every tick it counts drinks begun and water drunk, on permanent water
// and on rain water. At noon each day it measures the distance from each living founder's cell to permanent water and
// to any drinkable water (a chamfer distance over 100 m cells, as side item 23's A1) and counts the world's rain water.
// It draws nothing from the simulation's streams and writes nothing the simulation reads (the hash is printed).
//
// Writes experiments/P4-rain-water/out/<arm>-<seed>-<die>.json (not committed; analyse.ts reads them).

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import type { Predictor } from '../../src/sim/mind/choice.ts';
import { Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { POOL_LAYERS, rainWaterAt } from '../../src/sim/world/pools.ts';
import { TERRAIN_LAYERS, Water, fillDepressions } from '../../src/sim/world/terrain.ts';

const seed = Number(process.argv[2] ?? 11);
const arm = process.argv[3] ?? 'R';
const die = Number(process.argv[4] ?? 0);
const DAYS = Number(process.argv[5] ?? 48);
if (arm !== 'R' && arm !== 'R0') throw new Error(`no arm ${arm}`);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const W = config.world.widthCells;
const H = config.world.heightCells;
const cs = config.world.cellSizeM;
const N = W * H;
const WINDOWS = 5;
const windowOf = (tick: number) => Math.min(WINDOWS - 1, Math.floor(tick / perDay / 10));

function rethrow(sim: Sim, d: number): void {
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + d * 1000 + sim.config.seed) >>> 0;
  for (const dom of Object.values(StreamDomain)) if (!keep.includes(dom)) seedStream(sim.state.streams, dom * STREAM_WORDS, s, dom, 0);
  const agents = sim.state.agents;
  const rng = agents.column<Uint32Array>('rng').data;
  for (let a = 0; a < agents.highWater; a++) {
    if (agents.alive.data[a] === 1) seedStream(rng, a * STREAM_WORDS, s, StreamDomain.AGENT, agents.id.data[a]);
  }
}

// Thirsty choices by window: [thirsty, any drink offered, drink on a rain-water cell in sight offered, choices].
const TH = 4;
const thirsty = new Float64Array(WINDOWS * TH);
let simRef: Sim | null = null;

function kindOfCue(c: number): number {
  return cueKind(c) === CueKind.CLASS ? classKind(cuePayload(c)) : 0;
}

function watch(mem: Memory): Predictor {
  const wrapper: Predictor = {
    refresh: () => mem.refresh(),
    learn: (slot, look, drives, offset, gutPain) => mem.learn(slot, look, drives, offset, gutPain),
    recall(slot, look, cands, drives, offset) {
      mem.recall(slot, look, cands, drives, offset);
      const sim = simRef!;
      if (sim.state.agents.column<Float64Array>(BODY_COLUMNS.born.name).data[slot] > 0) return;
      const t = windowOf(sim.state.tick) * TH;
      thirsty[t + 3] += 1;
      if (!(drives[offset + Channel.THIRST] > 0.5)) return;
      thirsty[t] += 1;
      const kind = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
      let any = false;
      let rain = false;
      for (let i = 0; i < cands.n; i++) {
        if (cands.act[i] !== Act.CONSUME || kindOfCue(cands.cue[i]) !== ClassKind.WATER) continue;
        any = true;
        if (cands.place[i] === 0 && cands.source[i] === PerceptSource.CELL && kind[cands.ref[i]] === Water.DRY) rain = true;
      }
      if (any) thirsty[t + 1] += 1;
      if (rain) thirsty[t + 2] += 1;
    },
    observe: (slot, c, act, pain, weight) => mem.observe(slot, c, act, pain, weight),
    recallEpisode: (slot, out) => mem.recallEpisode(slot, out),
    hearingContext: (slot, look, records, out) => mem.hearingContext(slot, look, records, out),
    learningRateOf: (slot) => mem.learningRateOf(slot),
    tellCount: (slot, place, key, teller) => mem.tellCount(slot, place, key, teller),
    hear: (slot, place, key, teller, count, credence, tick) => mem.hear(slot, place, key, teller, count, credence, tick),
    get heardCheck() {
      return mem.heardCheck;
    },
    begin: (slot, look) => mem.begin(slot, look),
    predict: (c, act, distM, out, there, credence) => mem.predict(c, act, distM, out, there, credence),
    get dials() {
      return mem.dials;
    },
  };
  return wrapper;
}

const watchedMind = mindSystem((sm) => watch(createMemory(sm)), {});
const base = arm === 'R0' ? SIM_PIPELINE.filter((s) => s.name !== 'world.pools') : SIM_PIPELINE;
const pipeline = base.map((s) => (s.name === 'mind' ? watchedMind : s));
if (!pipeline.includes(watchedMind)) throw new Error('the mind system was not replaced');
if (arm === 'R' && !pipeline.some((s) => s.name === 'world.pools')) throw new Error('R has no world.pools');

const sim = createSim(config, pipeline);
simRef = sim;
const agents = sim.state.agents;
const world = sim.state.world;
const kind = world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
const elevation = world.layer<Float32Array>(TERRAIN_LAYERS.elevation);
const hasPools = world.layerNames().includes(POOL_LAYERS.pool);
const pool = hasPools ? world.layer<Float32Array>(POOL_LAYERS.pool) : null;
const running = hasPools ? world.layer<Uint8Array>(POOL_LAYERS.running) : null;
const runoff = hasPools ? world.layer<Float32Array>(POOL_LAYERS.runoff) : null;
const deathTally = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const causeName = new Map<number, string>(Object.entries(DeathCause).map(([k, v]) => [v, k.toLowerCase()]));
const named = (t: ArrayLike<number>) =>
  Object.fromEntries(Array.from(t).map((v, i) => [causeName.get(i) ?? `cause${i}`, v]).filter(([, v]) => (v as number) > 0));

// The terrain's hollows (dry cells below the filled surface) and how deep.
const filled = fillDepressions(W, H, elevation);
const hollow = { cells: 0, over5cm: 0, over30cm: 0, over1m: 0 };
for (let k = 0; k < N; k++) {
  if (kind[k] !== Water.DRY || !(filled[k] > elevation[k])) continue;
  const d = filled[k] - elevation[k];
  hollow.cells++;
  if (d >= 0.05) hollow.over5cm++;
  if (d >= 0.3) hollow.over30cm++;
  if (d >= 1) hollow.over1m++;
}

/** A chamfer distance (1 and √2 a cell) in metres from every cell to the nearest cell where `wet` is true. */
const distBuf = new Float64Array(N);
function chamfer(wet: (k: number) => boolean): Float64Array {
  const dist = distBuf;
  for (let k = 0; k < N; k++) dist[k] = wet(k) ? 0 : Infinity;
  const R2 = Math.SQRT2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    let v = dist[k];
    if (i > 0 && dist[k - 1] + 1 < v) v = dist[k - 1] + 1;
    if (j > 0) {
      if (dist[k - W] + 1 < v) v = dist[k - W] + 1;
      if (i > 0 && dist[k - W - 1] + R2 < v) v = dist[k - W - 1] + R2;
      if (i < W - 1 && dist[k - W + 1] + R2 < v) v = dist[k - W + 1] + R2;
    }
    dist[k] = v;
  }
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) {
    const k = j * W + i;
    let v = dist[k];
    if (i < W - 1 && dist[k + 1] + 1 < v) v = dist[k + 1] + 1;
    if (j < H - 1) {
      if (dist[k + W] + 1 < v) v = dist[k + W] + 1;
      if (i < W - 1 && dist[k + W + 1] + R2 < v) v = dist[k + W + 1] + R2;
      if (i > 0 && dist[k + W - 1] + R2 < v) v = dist[k + W - 1] + R2;
    }
    dist[k] = v;
  }
  return dist;
}
const permDist = Float64Array.from(chamfer((k) => kind[k] !== Water.DRY));
const cellOf = (x: number, y: number) => {
  let i = Math.floor(x / cs);
  let j = Math.floor(y / cs);
  i = i < 0 ? 0 : i >= W ? W - 1 : i;
  j = j < 0 ? 0 : j >= H ? H - 1 : j;
  return j * W + i;
};

stepSim(sim, 1);
const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
const founders = new Set<number>();
for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) founders.add(agents.id.data[s]);
if (die > 0) rethrow(sim, die);

// Daily records: [day, wet cells >= 5 cm, running cells, any runoff, founders alive, mean perm dist, mean any dist,
// share any <=150 m, <=500 m, <=1 km, share perm <=150, <=500, <=1 km].
const daily: number[][] = [];
// Drinks: [begun on permanent, begun on rain, kg permanent, kg rain] by window.
const drinks = new Float64Array(WINDOWS * 4);
const lastStart = new Float64Array(4096).fill(-1);
const lastGot = new Float64Array(4096);
const lastRain = new Uint8Array(4096);
const t0 = Date.now();
for (let tick = 1; tick < DAYS * perDay; tick++) {
  stepSim(sim, 1);
  const now = sim.state.tick - 1;
  const kindCol = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const cue = agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
  const src = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
  const ref = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
  const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
  const got = agents.column<Float64Array>(ACT_COLUMNS.actGot.name).data;
  const ids = agents.id.data;
  const w4 = windowOf(now) * 4;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1 || !founders.has(ids[s])) continue;
    if (kindCol[s] !== Act.CONSUME || kindOfCue(cue[s]) !== ClassKind.WATER) continue;
    if (start[s] !== lastStart[s]) {
      lastStart[s] = start[s];
      lastGot[s] = 0;
      lastRain[s] = src[s] === PerceptSource.CELL && kind[ref[s]] === Water.DRY ? 1 : 0;
      drinks[w4 + lastRain[s]] += 1;
    }
    const add = got[s] - lastGot[s];
    if (add > 0) drinks[w4 + 2 + lastRain[s]] += add;
    lastGot[s] = got[s];
  }
  if (sim.state.tick % perDay === perDay / 2) {
    const day = Math.floor(sim.state.tick / perDay) + 1;
    let wetCells = 0;
    let runCells = 0;
    let anyRunoff = 0;
    if (pool && running && runoff) {
      for (let k = 0; k < N; k++) {
        if (pool[k] >= 0.05) wetCells++;
        if (running[k] === 1) runCells++;
        if (runoff[k] > 0) anyRunoff = 1;
      }
    }
    const anyDist = pool && running ? chamfer((k) => kind[k] !== Water.DRY || rainWaterAt(pool, running, k)) : permDist;
    const xs = agents.column<Float64Array>('x').data;
    const ys = agents.column<Float64Array>('y').data;
    let n = 0;
    let sp = 0;
    let sa = 0;
    const within = [0, 0, 0, 0, 0, 0];
    for (let s = 0; s < agents.highWater; s++) {
      if (agents.alive.data[s] !== 1 || !founders.has(ids[s])) continue;
      const k = cellOf(xs[s], ys[s]);
      const p = permDist[k] * cs;
      const a = anyDist[k] * cs;
      n++;
      sp += p;
      sa += a;
      if (a <= 150) within[0]++;
      if (a <= 500) within[1]++;
      if (a <= 1000) within[2]++;
      if (p <= 150) within[3]++;
      if (p <= 500) within[4]++;
      if (p <= 1000) within[5]++;
    }
    daily.push([day, wetCells, runCells, anyRunoff, n, n ? sp / n : 0, n ? sa / n : 0, ...within.map((v) => (n ? v / n : 0))]);
  }
}
let alive = 0;
for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && founders.has(agents.id.data[s])) alive++;
const hash = hashSim(sim);
const here = new URL('.', import.meta.url).pathname;
mkdirSync(`${here}out`, { recursive: true });
const out = { seed, arm, die, days: DAYS, alive, deaths: named(deathTally), hollow, thirsty: Array.from(thirsty), drinks: Array.from(drinks), daily, hash };
writeFileSync(`${here}out/${arm}-${seed}-${die}.json`, JSON.stringify(out));
console.log(`${arm} seed ${seed} die ${die}: alive ${alive}, thirst deaths ${out.deaths.dehydration ?? 0}, ${((Date.now() - t0) / 1000).toFixed(0)} s, ${hash}`);
