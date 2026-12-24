// 4.4e, can a population last? (2026-12-23, D-100; preregistration.md written before this ran.)
// A measurement: nothing in src/ changes and nothing social is claimed. One run of the real pipeline in the
// Hadza's temperatures (D-068), 100 founders in a 3 km disc, watched without changing it (conditions A, B)
// or with founders' dials replaced at tick 0 (C, C0).
//
//   node experiments/P4-persistence/persist.ts <seed> [days=240] [A|B|C|C0] [pool.json]
//
//   A   the ordinary pipeline
//   B   blank minds throughout (`blankMind`, a random policy that learns nothing)
//   C   each founder's 19 dials (alleles and expressed values) replaced, right after the founders are placed
//       and before any mind runs, by those of a day-48 survivor of A drawn from the other seven seeds
//   C0  as C, drawn from every founder of the other seven seeds (the control for moving dials at all)
//
// Writes experiments/P4-persistence/out/<cond>-<seed>.json (not committed; analyse.ts reads it) and prints a
// line. What it records, per founder: sex, age, place and dials at founding; place measures (distance to the
// nearest river, spring or lake cell; digestible plant food standing within 400 m and 1.5 km; a novice's best
// rate within 400 m); the tick and exact cause of death (a pass-through wrapper on the agents store's
// `remove` reads which cause the death door has just counted); and, in A, one row a day of the energy chain
// (kcal in and out, fat, hours food went down, kcal while it did, sleep, hunger, digging with and without a
// stick, kcal by what was eaten, the best rate in reach). Per year since founding: woman-hours alive, fertile
// (matingReadiness > 0), and fertile with a fertile man within 150 m and 600 m (no lines of sight). Where food
// went down within a 600 s tick is not resolved, so food is put to the act the body is at after the tick.
//
// Added in 4.4f (2026-12-24, experiments/P4-need-learning/), changing nothing when unset: ABSS_NEED_GAIN=off builds
// the mind with need-weighted learning left out (`createMemory(sim, { needGain: false })`, DESIGN.md §4.19), and
// ABSS_OUT=<directory> writes the JSON there instead of ./out/.
//
// Added in 4.4g (2026-12-24, experiments/P4-founder-fat/), changing nothing when unset: ABSS_FAT_SPREAD=off gives every
// founder of a sex the same fat, as before 4.4g (`config.founders.fatSpread: false`, DESIGN.md §4.9.6); each founder's
// record gains `fatKg`, its fat after the first tick, and the JSON `fatSpread`.
//
// Added in side work 22 (2026-12-24, experiments/P4-shell/), changing nothing when unset: ABSS_SHELL=off runs the
// one-node body of DESIGN.md §3.9 before the shell (`heatSystem({ shell: false })`, §3.9.1), and the JSON gains `shell`.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { founders as foundersSystem } from '../../src/sim/mind/founders.ts';
import { ACT_COLUMNS, ACTS, Act } from '../../src/sim/mind/acts.ts';
import { blankMind, mindSystem } from '../../src/sim/mind/mind.ts';
import { heatSystem } from '../../src/sim/body/heat.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { CHANNELS, Channel, createInteroception } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, classWhat, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { GENE_DIALS, GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { BirthEvent, REPRODUCTION_COLUMNS, REPRODUCTION_PARTS, matingReadiness } from '../../src/sim/body/reproduction.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { SkillAct, bySkill, plantKind, skillLevel } from '../../src/sim/body/skills.ts';
import { PLANT_SPECIES, foodLayer } from '../../src/sim/world/plants.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { Material, OBJECT_STORE } from '../../src/sim/world/materials.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2] ?? 11);
const DAYS = Number(process.argv[3] ?? 240);
const cond = process.argv[4] ?? 'A';
const poolFile = process.argv[5];
if (!['A', 'B', 'C', 'C0'].includes(cond)) throw new Error(`no condition ${cond}`);
if ((cond === 'C' || cond === 'C0') && !poolFile) throw new Error(`${cond} needs a pool file`);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
const fatOff = process.env.ABSS_FAT_SPREAD === 'off';
if (fatOff) raw.founders.fatSpread = false;
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const perHour = perDay / 24;
const perYear = ticksPerYear(config);
const tickH = 1 / perHour;
const W = config.world.widthCells;
const H = config.world.heightCells;
const cs = config.world.cellSizeM;
const ha = (cs * cs) / 10000;
const DIALS = GENE_DIALS.length;
const dialNames = GENE_DIALS.map((g) => g.dial.name);

// A small seeded generator for drawing from the pool (mulberry32); the simulation's own streams are untouched.
function rng(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type PoolEntry = { seed: number; alleles: number[]; dials: number[] };
const pool: PoolEntry[] = poolFile ? (JSON.parse(readFileSync(poolFile, 'utf8')) as PoolEntry[]).filter((p) => p.seed !== seed) : [];
let draws = 0;

// Condition C / C0: replace each founder's dials right after the founders system places them (tick 0).
const wrappedFounders = defineSystem({
  name: foundersSystem.name,
  every: foundersSystem.every,
  declare: foundersSystem.declare ?? undefined,
  init: foundersSystem.init ?? undefined,
  create(sim) {
    const step = foundersSystem.create(sim);
    let done = false;
    const draw = rng(seed * 1000 + (cond === 'C' ? 1 : 2));
    return () => {
      step();
      if (done || pool.length === 0) return;
      const agents = sim.state.agents;
      if (agents.count === 0) return;
      done = true;
      const alleles = agents.column<Float64Array>(GENETICS_COLUMNS.alleles.name).data;
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        const p = pool[Math.floor(draw() * pool.length)];
        for (let i = 0; i < 2 * DIALS; i++) alleles[s * 2 * DIALS + i] = p.alleles[i];
        for (let d = 0; d < DIALS; d++) agents.column<Float64Array>(dialNames[d]).data[s] = p.dials[d];
        draws++;
      }
    };
  },
});

let pipeline = SIM_PIPELINE.map((s) => (s === foundersSystem ? wrappedFounders : s));
if (cond === 'B') pipeline = pipeline.map((s) => (s.name === 'mind' ? blankMind : s));
const needOff = process.env.ABSS_NEED_GAIN === 'off';
if (needOff && cond !== 'B') pipeline = pipeline.map((s) => (s.name === 'mind' ? mindSystem((sm) => createMemory(sm, { needGain: false })) : s));
const shellOff = process.env.ABSS_SHELL === 'off';
if (shellOff) pipeline = pipeline.map((s) => (s.name === 'body.heat' ? heatSystem({ shell: false }) : s));
const outDir = process.env.ABSS_OUT ? new URL(`file://${process.env.ABSS_OUT.replace(/\/?$/, '/')}`) : new URL('./out/', import.meta.url);
const sim = createSim(config, pipeline);
const agents = sim.state.agents;
const deathTally = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const birthTally = sim.state.parts.find((p) => p.name === REPRODUCTION_PARTS.births)!.readings!() as Float64Array;
const causeName = new Map<number, string>(Object.entries(DeathCause).map(([k, v]) => [v, k.toLowerCase()]));

// Exact cause of each death: the death door counts the cause, then removes the agent.
const seenTally = new Float64Array(deathTally.length);
const died = new Map<number, { tick: number; cause: string }>();
const store = agents as unknown as { remove: (slot: number) => void };
const realRemove = store.remove.bind(agents);
store.remove = (slot: number) => {
  let cause = 'unknown';
  for (let i = 0; i < deathTally.length; i++) {
    if (deathTally[i] > seenTally[i]) {
      cause = causeName.get(i) ?? `cause${i}`;
      seenTally[i] = deathTally[i];
    }
  }
  died.set(agents.id.data[slot], { tick: sim.state.tick, cause });
  realRemove(slot);
};

const food = PLANT_SPECIES.map((sp) => sim.state.world.layer<Float32Array>(foodLayer(sp)));
const kcalPerKg = PLANT_SPECIES.map((sp) => sp.kcalPerKg * sp.rawDigestible);
const expert = PLANT_SPECIES.map((sp) => ACTS.plantKgPerHour[sp.name]);
const novice = PLANT_SPECIES.map((sp, i) => expert[i] * ACTS.plantNoviceShare[sp.name]);
const toxic = PLANT_SPECIES.map((sp) => sp.toxin !== null);
const dug = PLANT_SPECIES.map((sp) => sp.food.kind === 'stock');

/** The best rate, kcal an hour of work by hand (or with a stick held, for dug species), rested, from plant food within `radiusM`, at skill levels `lv`. */
function bestRate(x: number, y: number, radiusM: number, lv: ArrayLike<number>, stick = false): number {
  const cx = Math.floor(x / cs);
  const cy = Math.floor(y / cs);
  const r = Math.ceil(radiusM / cs);
  let best = 0;
  for (let dy = -r; dy <= r; dy++) {
    const yy = cy + dy;
    if (yy < 0 || yy >= H) continue;
    for (let dx = -r; dx <= r; dx++) {
      const xx = cx + dx;
      if (xx < 0 || xx >= W || (dx * dx + dy * dy) * cs * cs > radiusM * radiusM) continue;
      const k = yy * W + xx;
      for (let s = 0; s < PLANT_SPECIES.length; s++) {
        const stock = food[s][k];
        if (!(stock > 0.001)) continue;
        const d = stock / ha;
        const perHour = stick && dug[s] ? bySkill(ACTS.stickKgPerHour * ACTS.stickNoviceShare, ACTS.stickKgPerHour, lv[s]) : bySkill(novice[s], expert[s], lv[s]);
        const rate = ((perHour * d) / (d + ACTS.halfRateKgHa)) * kcalPerKg[s];
        if (rate > best) best = rate;
      }
    }
  }
  return best;
}

/** Digestible kcal of plant food standing within `radiusM` (all species, and those without poison). */
function standing(x: number, y: number, radiusM: number): [number, number] {
  const cx = Math.floor(x / cs);
  const cy = Math.floor(y / cs);
  const r = Math.ceil(radiusM / cs);
  let all = 0;
  let safe = 0;
  for (let dy = -r; dy <= r; dy++) {
    const yy = cy + dy;
    if (yy < 0 || yy >= H) continue;
    for (let dx = -r; dx <= r; dx++) {
      const xx = cx + dx;
      if (xx < 0 || xx >= W || (dx * dx + dy * dy) * cs * cs > radiusM * radiusM) continue;
      const k = yy * W + xx;
      for (let s = 0; s < PLANT_SPECIES.length; s++) {
        const v = food[s][k] * kcalPerKg[s];
        if (!(v > 0)) continue;
        all += v;
        if (!toxic[s]) safe += v;
      }
    }
  }
  return [all, safe];
}

const waterKind = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
/** Metres to the nearest river, spring or lake cell's centre (searched out to 10 km). */
function toWater(x: number, y: number): number {
  const cx = Math.floor(x / cs);
  const cy = Math.floor(y / cs);
  let best = Infinity;
  for (let r = 0; r <= 100; r++) {
    if (best < (r - 1) * cs) break;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const i = cx + dx;
        const j = cy + dy;
        if (i < 0 || j < 0 || i >= W || j >= H) continue;
        const w = waterKind[j * W + i];
        if (w !== Water.RIVER && w !== Water.SPRING && w !== Water.LAKE) continue;
        const d = Math.hypot((i + 0.5) * cs - x, (j + 0.5) * cs - y);
        if (d < best) best = d;
      }
    }
  }
  return best;
}

// The daily row, in order (A only).
const ROW = [
  'kcalIn', 'kcalOut', 'fatKg', 'eatH', 'eatKcal', 'sleepH', 'hungryH', 'hungryEatH', 'stickH', 'handDigH',
  'kSeasonal', 'kDug', 'kMeat', 'kPortion', 'kMilk', 'kOther', 'best400', 'thirstyH', 'best400stick',
  // Hours at each act kind (Act order 0..16: none, consume, approach, avoid, explore, rest, sleep, pick up, drop,
  // strike, manipulate, give, take, touch, follow, attend, mate).
  'h0', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8', 'h9', 'h10', 'h11', 'h12', 'h13', 'h14', 'h15', 'h16',
] as const;
const R = Object.fromEntries(ROW.map((k, i) => [k, i])) as Record<(typeof ROW)[number], number>;

type Founder = {
  id: number;
  slot: number;
  sex: string;
  age: number;
  x: number;
  y: number;
  dials: number[];
  alleles: number[];
  fatKg: number;
  toWaterM: number;
  food400: number;
  food400safe: number;
  food1500: number;
  food1500safe: number;
  novice400: number;
  deathTick: number;
  cause: string;
  days: number[][];
};

const t0 = performance.now();
stepSim(sim, 1);
const f64 = (name: string) => agents.column<Float64Array>(name).data;
const founders: Founder[] = [];
{
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const born = f64(BODY_COLUMNS.born.name);
  const alleles = f64(GENETICS_COLUMNS.alleles.name);
  const energy = f64(BODY_COLUMNS.energy.name);
  const gut = f64(BODY_COLUMNS.gut.name);
  const lean = f64(BODY_COLUMNS.leanKg.name);
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    const x = f64('x')[s];
    const y = f64('y')[s];
    const [f4, f4s] = standing(x, y, 400);
    const [f15, f15s] = standing(x, y, 1500);
    founders.push({
      id: agents.id.data[s],
      slot: s,
      sex: sex[s] === Sex.FEMALE ? 'F' : 'M',
      age: (sim.state.tick - born[s]) / perYear,
      x,
      y,
      dials: dialNames.map((n) => f64(n)[s]),
      alleles: Array.from(alleles.subarray(s * 2 * DIALS, (s + 1) * 2 * DIALS)),
      fatKg: fatKgOf(energy[s], gut[s], lean[s]),
      toWaterM: toWater(x, y),
      food400: f4,
      food400safe: f4s,
      food1500: f15,
      food1500safe: f15s,
      novice400: bestRate(x, y, 400, new Float64Array(PLANT_SPECIES.length)),
      deathTick: -1,
      cause: '',
      days: [],
    });
  }
}
const n = founders.length;
const daily = cond === 'A';
const intero = createInteroception(sim);
const drives = new Float64Array(CHANNELS);
const day = founders.map(() => new Float64Array(ROW.length));
const bestN = new Float64Array(n);
const bestH = new Float64Array(n);
const bestS = new Float64Array(n);
const lastIn = new Float64Array(n);
const lastOut = new Float64Array(n);
const lastFat = new Float64Array(n);
const prevIn = new Float64Array(n);
const in0 = new Float64Array(n);
const out0 = new Float64Array(n);
for (let i = 0; i < n; i++) {
  prevIn[i] = f64(BODY_COLUMNS.energyIn.name)[founders[i].slot];
  in0[i] = prevIn[i];
  out0[i] = f64(BODY_COLUMNS.energyOut.name)[founders[i].slot];
}
const lv = new Float64Array(PLANT_SPECIES.length);
const objects = sim.state.store(OBJECT_STORE);
// Per year since founding (index 0..4): woman-hours alive, fertile, and fertile with a fertile man within 150 m / 600 m.
const YEARS = Math.ceil(DAYS / config.time.daysPerYear);
const woman = { hours: new Float64Array(YEARS), ready: new Float64Array(YEARS), man150: new Float64Array(YEARS), man600: new Float64Array(YEARS) };
const birthsByDay: number[][] = [];
const aliveByDay: number[] = [];

function holdsStick(slot: number): boolean {
  const held = agents.column<Uint32Array>(ACT_COLUMNS.held.name).data;
  const holder = objects.column<Uint32Array>('holder').data;
  const material = objects.column<Uint8Array>('material').data;
  const length = objects.column<Float32Array>('length').data;
  for (let h = 0; h < 2; h++) {
    const oid = held[slot * 2 + h];
    if (oid === 0) continue;
    const o = objects.slotOf(oid);
    if (o < 0 || holder[o] !== agents.id.data[slot]) continue;
    if (material[o] === Material.WOOD && length[o] >= ACTS.stickLeastM) return true;
  }
  return false;
}

while (sim.state.tick < DAYS * perDay) {
  stepSim(sim, 1);
  const tick = sim.state.tick; // ticks done
  intero.refresh();
  const alive = agents.alive.data;
  const ids = agents.id.data;
  const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const cueOf = agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
  const eIn = f64(BODY_COLUMNS.energyIn.name);
  const eOut = f64(BODY_COLUMNS.energyOut.name);
  const hourly = tick % perHour === 0;
  for (let i = 0; i < n; i++) {
    const F = founders[i];
    if (F.deathTick >= 0) continue;
    const s = F.slot;
    if (alive[s] !== 1 || ids[s] !== F.id) {
      const d = died.get(F.id);
      F.deathTick = d ? d.tick : tick;
      F.cause = d ? d.cause : 'unknown';
      if (daily) {
        // The part-day before death: in and out as last seen alive.
        const row = day[i];
        row[R.kcalIn] = lastIn[i] - in0[i];
        row[R.kcalOut] = lastOut[i] - out0[i];
        row[R.fatKg] = lastFat[i];
        row[R.best400] = bestH[i] > 0 ? bestN[i] / bestH[i] : 0;
        row[R.best400stick] = bestH[i] > 0 ? bestS[i] / bestH[i] : 0;
        F.days.push(Array.from(row, (v) => Math.round(v * 100) / 100));
      }
      continue;
    }
    if (!daily) continue;
    const row = day[i];
    intero.read(s, drives, 0);
    const k = kind[s];
    const gained = eIn[s] - prevIn[s];
    prevIn[s] = eIn[s];
    lastIn[i] = eIn[s];
    lastOut[i] = eOut[s];
    const ate = gained > 1e-9;
    if (k === Act.SLEEP) row[R.sleepH] += tickH;
    if (k <= 16) row[R.h0 + k] += tickH;
    if (drives[Channel.HUNGER] > 0.5) {
      row[R.hungryH] += tickH;
      if (ate) row[R.hungryEatH] += tickH;
    }
    if (drives[Channel.THIRST] > 0.5) row[R.thirstyH] += tickH;
    let group = R.kOther;
    if (k === Act.CONSUME) {
      const c = cueOf[s];
      const ck = cueKind(c);
      if (ck === CueKind.INDIVIDUAL) group = R.kMilk;
      else if (ck === CueKind.CLASS) {
        const cls = cuePayload(c);
        const kk = classKind(cls);
        if (kk === ClassKind.PLANT) {
          const sp = classWhat(cls);
          if (sp >= 0 && dug[sp]) {
            group = R.kDug;
            if (holdsStick(s)) row[R.stickH] += tickH;
            else row[R.handDigH] += tickH;
          } else group = R.kSeasonal;
        } else if (kk === ClassKind.CARCASS) group = R.kMeat;
        else if (kk === ClassKind.FOOD) group = R.kPortion;
      }
    }
    if (ate) {
      row[R.eatH] += tickH;
      row[R.eatKcal] += gained;
      row[group] += gained;
    }
    if (hourly) {
      for (let q = 0; q < PLANT_SPECIES.length; q++) lv[q] = skillLevel(sim, s, SkillAct.CONSUME, plantKind(q));
      bestN[i] += bestRate(f64('x')[s], f64('y')[s], 400, lv);
      bestS[i] += bestRate(f64('x')[s], f64('y')[s], 400, lv, true);
      bestH[i]++;
      lastFat[i] = fatKgOf(f64(BODY_COLUMNS.energy.name)[s], f64(BODY_COLUMNS.gut.name)[s], f64(BODY_COLUMNS.leanKg.name)[s]);
    }
  }
  if (hourly) {
    // Women and men of 18 or more, fertile (readiness above 0), and fertile pairs within 150 m and 600 m.
    const year = Math.min(YEARS - 1, Math.floor((tick - 1) / perYear));
    const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
    const born = f64(BODY_COLUMNS.born.name);
    const balance = f64(REPRODUCTION_COLUMNS.balancePerDay.name);
    const lean = f64(BODY_COLUMNS.leanKg.name);
    const energy = f64(BODY_COLUMNS.energy.name);
    const gut = f64(BODY_COLUMNS.gut.name);
    const x = f64('x');
    const y = f64('y');
    const readyW: number[] = [];
    const readyM: number[] = [];
    for (let s = 0; s < agents.highWater; s++) {
      if (alive[s] !== 1 || sex[s] === Sex.NONE) continue;
      const age = (sim.state.tick - born[s]) / perYear;
      if (age < 18) continue;
      const fat = fatKgOf(energy[s], gut[s], lean[s]);
      const ready = matingReadiness(sex[s], age, balance[s], fat, lean[s] + fat) > 0;
      if (sex[s] === Sex.FEMALE) {
        woman.hours[year]++;
        if (ready) readyW.push(s);
      } else if (ready) readyM.push(s);
    }
    for (const w of readyW) {
      woman.ready[year]++;
      let near = Infinity;
      for (const m of readyM) near = Math.min(near, Math.hypot(x[w] - x[m], y[w] - y[m]));
      if (near <= 150) woman.man150[year]++;
      if (near <= 600) woman.man600[year]++;
    }
  }
  if (tick % perDay === 0) {
    aliveByDay.push(founders.filter((F) => F.deathTick < 0).length);
    birthsByDay.push([birthTally[BirthEvent.CONCEPTION], birthTally[BirthEvent.BIRTH]]);
    if (daily) {
      for (let i = 0; i < n; i++) {
        const F = founders[i];
        if (F.deathTick >= 0) continue;
        const s = F.slot;
        const row = day[i];
        row[R.kcalIn] = f64(BODY_COLUMNS.energyIn.name)[s] - in0[i];
        row[R.kcalOut] = f64(BODY_COLUMNS.energyOut.name)[s] - out0[i];
        in0[i] = f64(BODY_COLUMNS.energyIn.name)[s];
        out0[i] = f64(BODY_COLUMNS.energyOut.name)[s];
        row[R.fatKg] = fatKgOf(f64(BODY_COLUMNS.energy.name)[s], f64(BODY_COLUMNS.gut.name)[s], f64(BODY_COLUMNS.leanKg.name)[s]);
        row[R.best400] = bestH[i] > 0 ? bestN[i] / bestH[i] : 0;
        row[R.best400stick] = bestH[i] > 0 ? bestS[i] / bestH[i] : 0;
        bestN[i] = 0;
        bestS[i] = 0;
        bestH[i] = 0;
        F.days.push(Array.from(row, (v) => Math.round(v * 100) / 100));
        row.fill(0);
      }
    }
  }
}
const sec = (performance.now() - t0) / 1000;

// Newborns: every death that was not a founder's.
const founderIds = new Set(founders.map((F) => F.id));
const newbornDeaths: { tick: number; cause: string }[] = [];
for (const [id, d] of died) if (!founderIds.has(id)) newbornDeaths.push(d);

mkdirSync(outDir, { recursive: true });
const out = {
  seed,
  cond,
  days: DAYS,
  perDay,
  perYear,
  row: ROW,
  dialNames,
  draws,
  seconds: sec,
  needGain: needOff ? 'off' : 'on',
  fatSpread: fatOff ? 'off' : 'on',
  shell: shellOff ? 'off' : 'on',
  aliveByDay,
  birthsByDay,
  woman: Object.fromEntries(Object.entries(woman).map(([k, v]) => [k, Array.from(v)])),
  conceptions: birthTally[BirthEvent.CONCEPTION],
  births: birthTally[BirthEvent.BIRTH],
  newbornDeaths,
  founders: founders.map(({ slot, ...F }) => F),
};
writeFileSync(new URL(`${cond}-${seed}.json`, outDir), JSON.stringify(out));
const causes = new Map<string, number>();
for (const F of founders) if (F.deathTick >= 0) causes.set(F.cause, (causes.get(F.cause) ?? 0) + 1);
console.log(
  `${cond} seed ${seed}, ${DAYS} days (${sec.toFixed(1)} s${draws ? `, ${draws} founders given pooled dials` : ''}): alive at days 48/96/240 ${[48, 96, 240].map((d) => aliveByDay[d - 1] ?? '—').join('/')}; conceptions ${out.conceptions}, births ${out.births}; founders' deaths ${[...causes].map(([c, k]) => `${c} ${k}`).join(', ')}`,
);
