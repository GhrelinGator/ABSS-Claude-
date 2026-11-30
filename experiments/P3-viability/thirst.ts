// Phase 3.7: why learners die of thirst (docs/GUARDRAILS.md §4, the nudge protocol's step 4: measure each
// link). A diagnostic, not an experiment: it reads the run and changes nothing in it.
//
//   node experiments/P3-viability/thirst.ts [founders=100] [days=40] [seed=7] [--blank] [--hadza]
//
// For every founder it follows, tick by tick: how far the nearest water is (river, spring or lake cell;
// perception sees water up to 400 m, DESIGN.md §4.8), its thirst, every tick it spends drinking, and
// whether its memory holds water: the (water, consume) association's predicted change in thirst, and a
// remembered water cell (§4.10.4). At the end it groups the founders by how they died and prints the
// links of the chain "thirsty → water in reach → drinks → learns that drinking quenches thirst →
// remembers where → goes back when thirsty".
//
// Added for side work 4, thirst in the warmth (2026-11-30, DESIGN.md §4.18): `--hadza` runs in the Hadza's
// temperatures (LAKE_EYASI_TEMPERATURE, §4.17), as founders' runs now do. Founders are grouped by the
// cause body.metabolism's death tally counted in the tick they died (the drive at its limit only where two
// causes rose in one tick), and for each group it adds the water balance (kg a day lost, taken in with food,
// drunk), sweat, how much of a thirsty founder's thirst anything it has learned is expected to relieve
// (the thirst part of §4.15.1's unmet need, read from the whole association table, not only what is in
// sight), whether eating is learned to relieve thirst, the search dials (§4.15.3), and acts begun while
// thirsty split into drinking, eating, explore and approaching water. A table by day gives the same water
// balance for all living founders and the deaths of dehydration.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { Act, ACT_COLUMNS, ActTally } from '../../src/sim/mind/acts.ts';
import { blankMind } from '../../src/sim/mind/mind.ts';
import { CHANNELS, Channel, createInteroception } from '../../src/sim/mind/interoception.ts';
import { MEMORY_COLUMNS } from '../../src/sim/mind/memory.ts';
import { CLASS, CueKind, cue, cueKind } from '../../src/sim/mind/cues.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { HEAT_COLUMNS } from '../../src/sim/body/heat.ts';
import { BODY_PARTS, DeathCause } from '../../src/sim/body/metabolism.ts';
import { MIND_PARTS } from '../../src/sim/mind/mind.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const blank = process.argv.includes('--blank');
const hadza = process.argv.includes('--hadza');
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 40);
const seed = Number(args[2] ?? 7);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
if (hadza) raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const pipeline = blank ? SIM_PIPELINE.map((s) => (s.name === 'mind' ? blankMind : s)) : SIM_PIPELINE;
const sim = createSim(config, pipeline);
const W = config.world.widthCells;
const H = config.world.heightCells;
const cellM = config.world.cellSizeM;
const perDay = config.time.ticksPerDay;
const perHour = perDay / 24;

// Distance to the nearest water cell, metres (a two-pass chamfer transform, 3-4 weights).
const kind = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
const dist = new Float64Array(W * H).fill(1e9);
for (let k = 0; k < W * H; k++) if (kind[k] !== Water.DRY) dist[k] = 0;
const D1 = cellM;
const D2 = cellM * Math.SQRT2;
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const k = y * W + x;
    if (x > 0) dist[k] = Math.min(dist[k], dist[k - 1] + D1);
    if (y > 0) {
      dist[k] = Math.min(dist[k], dist[k - W] + D1);
      if (x > 0) dist[k] = Math.min(dist[k], dist[k - W - 1] + D2);
      if (x < W - 1) dist[k] = Math.min(dist[k], dist[k - W + 1] + D2);
    }
  }
for (let y = H - 1; y >= 0; y--)
  for (let x = W - 1; x >= 0; x--) {
    const k = y * W + x;
    if (x < W - 1) dist[k] = Math.min(dist[k], dist[k + 1] + D1);
    if (y < H - 1) {
      dist[k] = Math.min(dist[k], dist[k + W] + D1);
      if (x < W - 1) dist[k] = Math.min(dist[k], dist[k + W + 1] + D2);
      if (x > 0) dist[k] = Math.min(dist[k], dist[k + W - 1] + D2);
    }
  }
function waterDist(x: number, y: number): number {
  const cx = Math.min(W - 1, Math.max(0, Math.floor(x / cellM)));
  const cy = Math.min(H - 1, Math.max(0, Math.floor(y / cellM)));
  return dist[cy * W + cx];
}

const waterCues = [cue(CueKind.CLASS, CLASS.flowing), cue(CueKind.CLASS, CLASS.standing)];
const drinkKeys = waterCues.map((c) => c * 16 + Act.CONSUME);

stepSim(sim, 1);
const agents = sim.state.agents;
const intero = createInteroception(sim);
const drives = new Float64Array(CHANNELS);
const n = agents.highWater;
const col = <T>(name: string) => agents.column<T & { length: number }>(name).data as unknown as T;
const xs = () => col<Float64Array>('x');
const ys = () => col<Float64Array>('y');
const deathTally = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const causeName = new Map<number, string>(Object.entries(DeathCause).map(([k, i]) => [i, k.toLowerCase()]));
const dial = (name: string) => Array.from(col<Float64Array>(name).subarray(0, n));
const needCuriosity = dial(GENETICS_COLUMNS.needCuriosity.name);
const restlessness = dial(GENETICS_COLUMNS.restlessness.name);

type Rec = {
  startDist: number;
  drinkTicks: number;
  firstDrinkH: number;
  thirstyTicks: number; // thirst > 0.3
  thirstyNearTicks: number; // ... and water within 400 m
  thirstyDrinkTicks: number;
  maxThirst: number;
  lastThirst: number;
  lastHunger: number;
  diedH: number;
  cause: string;
  learnedQuench: number; // most negative thirst "now" held by a (water, consume) key, ever
  eatQuench: number; // most negative thirst "now" held by a (class other than water, consume) key, ever
  rememberedWater: boolean; // a water cell in place memory, ever
  lastDist: number;
  meanDist: number;
  distN: number;
  outKg: number; // water lost over the life, kg
  drunkKg: number; // water taken in while drinking, kg
  otherInKg: number; // water taken in otherwise (with food), kg
  sweat: number; // sum of sweat shares over ticks alive
  ticks: number;
  firstThirsty50H: number; // first hour with thirst > 0.5
  thirstyHours: number; // hourly samples with thirst > 0.5 ...
  knownRelief: number; // ... the sum over them of the most any key predicts thirst falls, capped at thirst
  hungerWhenThirsty: number; // ... and of hunger in them
  begunThirsty: Float64Array; // acts begun while thirst > 0.5, by kind
  begunDrink: number; // ... consume begun on water
  begunApproachWater: number; // ... approach begun toward water
  holdsWater: boolean; // a water cell in place memory at the last hourly look
  begunKnowing: number; // acts begun while thirst > 0.5 and holding a water cell in place memory
  drinkKnowing: number; // ... of them drinks
  drinkStartThirst: number; // sum of thirst at the start of every drink begun
  drinksBegun: number;
  near: Float64Array; // acts begun while thirst > 0.5 with water within 150 m: [never drank, drank but not learned, learned]
  nearDrink: Float64Array; // ... of them drinks
};
const recs: Rec[] = [];
for (let s = 0; s < n; s++) {
  recs.push({
    startDist: waterDist(xs()[s], ys()[s]),
    drinkTicks: 0,
    firstDrinkH: -1,
    thirstyTicks: 0,
    thirstyNearTicks: 0,
    thirstyDrinkTicks: 0,
    maxThirst: 0,
    lastThirst: 0,
    lastHunger: 0,
    diedH: -1,
    cause: 'alive',
    learnedQuench: 0,
    eatQuench: 0,
    rememberedWater: false,
    lastDist: 0,
    meanDist: 0,
    distN: 0,
    outKg: 0,
    drunkKg: 0,
    otherInKg: 0,
    sweat: 0,
    ticks: 0,
    firstThirsty50H: -1,
    thirstyHours: 0,
    knownRelief: 0,
    hungerWhenThirsty: 0,
    begunThirsty: new Float64Array(16),
    begunDrink: 0,
    begunApproachWater: 0,
    holdsWater: false,
    begunKnowing: 0,
    drinkKnowing: 0,
    drinkStartThirst: 0,
    drinksBegun: 0,
    near: new Float64Array(3),
    nearDrink: new Float64Array(3),
  });
}
const lastStart = new Float64Array(n).fill(-1);
const T = MEMORY_COLUMNS.memKey.width;
const PT = MEMORY_COLUMNS.placeKey.width;
const prevIn = Float64Array.from(col<Float64Array>(HEAT_COLUMNS.waterIn.name).subarray(0, n));
const prevOut = Float64Array.from(col<Float64Array>(HEAT_COLUMNS.waterOut.name).subarray(0, n));
const prevTally = Float64Array.from(deathTally);
const actTally = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
const prevActs = Float64Array.from(actTally);
const SPECIES = PLANT_SPECIES.length;

// By day, all living founders: founder-days, kg lost, with food, drunk; deaths of dehydration.
const byDay = Array.from({ length: DAYS }, () => ({ fd: 0, out: 0, food: 0, drunk: 0, sweat: 0, dehyd: 0, kcal: 0, meat: 0, hunger: 0, thirst: 0, cold: 0, eating: 0, coldRelief: 0, coldN: 0, plants: new Float64Array(SPECIES) }));

for (let tick = 1; tick < DAYS * perDay; tick++) {
  stepSim(sim, 1);
  intero.refresh();
  const alive = agents.alive.data;
  const actKind = col<Uint8Array>(ACT_COLUMNS.actKind.name);
  const actCue = col<Uint32Array>(ACT_COLUMNS.actCue.name);
  const actStart = col<Float64Array>(ACT_COLUMNS.actStart.name);
  const wIn = col<Float64Array>(HEAT_COLUMNS.waterIn.name);
  const wOut = col<Float64Array>(HEAT_COLUMNS.waterOut.name);
  const sweatShare = col<Float64Array>(HEAT_COLUMNS.sweatShare.name);
  const x = xs();
  const y = ys();
  const hour = tick / perHour;
  const day = byDay[Math.min(DAYS - 1, Math.floor(tick / perDay))];
  // Which causes rose this tick.
  const rose: number[] = [];
  for (let c = 0; c < deathTally.length; c++) if (deathTally[c] > prevTally[c]) rose.push(c);
  if (deathTally[DeathCause.DEHYDRATION] > prevTally[DeathCause.DEHYDRATION]) day.dehyd += deathTally[DeathCause.DEHYDRATION] - prevTally[DeathCause.DEHYDRATION];
  prevTally.set(deathTally);
  for (let p = 0; p < SPECIES; p++) day.plants[p] += actTally[ActTally.PLANT_KG + p] - prevActs[ActTally.PLANT_KG + p];
  day.meat += actTally[ActTally.MEAT_KG] - prevActs[ActTally.MEAT_KG];
  day.kcal += actTally[ActTally.KCAL] - prevActs[ActTally.KCAL];
  prevActs.set(actTally);
  for (let s = 0; s < n; s++) {
    const r = recs[s];
    if (r.diedH >= 0) continue;
    if (alive[s] !== 1) {
      r.diedH = hour;
      if (rose.length === 1) r.cause = causeName.get(rose[0]) ?? `cause ${rose[0]}`;
      else r.cause = r.lastThirst >= 0.9 ? 'dehydration?' : r.lastHunger >= 0.9 ? 'starvation?' : 'other?';
      continue;
    }
    intero.read(s, drives, 0);
    const thirst = drives[Channel.THIRST];
    const d = waterDist(x[s], y[s]);
    // What the mind decided on: the drive and place at the start of this tick, that is at the end of the last
    // one. A drink takes in up to 10 kg in a tick (1 kg a minute), so by the tick's end thirst has fallen.
    const t0 = r.lastThirst;
    const d0 = tick === 1 ? d : r.lastDist;
    r.lastThirst = thirst;
    r.lastHunger = drives[Channel.HUNGER];
    r.lastDist = d;
    r.meanDist += d;
    r.distN += 1;
    r.ticks += 1;
    r.sweat += sweatShare[s];
    if (thirst > r.maxThirst) r.maxThirst = thirst;
    const drinking = actKind[s] === Act.CONSUME && waterCues.includes(actCue[s]);
    const dIn = wIn[s] - prevIn[s];
    const dOut = wOut[s] - prevOut[s];
    prevIn[s] = wIn[s];
    prevOut[s] = wOut[s];
    r.outKg += dOut;
    if (drinking) r.drunkKg += dIn;
    else r.otherInKg += dIn;
    day.fd += 1 / perDay;
    day.out += dOut;
    day.sweat += sweatShare[s] / perDay;
    day.hunger += drives[Channel.HUNGER] / perDay;
    day.thirst += thirst / perDay;
    day.cold += drives[Channel.COLD] / perDay;
    if (actKind[s] === Act.CONSUME && !drinking) day.eating += 1 / perDay;
    if (drinking) day.drunk += dIn;
    else day.food += dIn;
    if (drinking) {
      r.drinkTicks++;
      if (r.firstDrinkH < 0) r.firstDrinkH = hour;
    }
    if (thirst > 0.3) {
      r.thirstyTicks++;
      if (d <= 400) r.thirstyNearTicks++;
      if (drinking) r.thirstyDrinkTicks++;
    }
    if (thirst > 0.5 && r.firstThirsty50H < 0) r.firstThirsty50H = hour;
    if (actStart[s] !== lastStart[s]) {
      lastStart[s] = actStart[s];
      if (drinking) {
        r.drinksBegun += 1;
        r.drinkStartThirst += t0;
      }
      if (t0 > 0.5) {
        r.begunThirsty[actKind[s]] += 1;
        if (drinking) r.begunDrink += 1;
        if (d0 <= 150) {
          const g = r.drinksBegun === (drinking ? 1 : 0) ? 0 : r.learnedQuench < -0.02 ? 2 : 1;
          r.near[g] += 1;
          if (drinking) r.nearDrink[g] += 1;
        }
        if (r.holdsWater) {
          r.begunKnowing += 1;
          if (drinking) r.drinkKnowing += 1;
        }
        if (actKind[s] === Act.APPROACH && waterCues.includes(actCue[s])) r.begunApproachWater += 1;
      }
    }
    if (!blank && tick % perHour === 0) {
      const keys = col<Uint32Array>(MEMORY_COLUMNS.memKey.name);
      const now = col<Float32Array>(MEMORY_COLUMNS.memNow.name);
      let best = 0; // the most any key predicts thirst falls (a negative change)
      let warms = 0; // the most a (class, consume) key other than water predicts the cold drive falls
      for (let q = 0; q < T; q++) {
        const key = keys[s * T + q];
        if (key === 0) continue;
        const v = now[(s * T + q) * CHANNELS + Channel.THIRST];
        if (v < best) best = v;
        if (key === drinkKeys[0] || key === drinkKeys[1]) {
          if (v < r.learnedQuench) r.learnedQuench = v;
        } else if (key % 16 === Act.CONSUME && cueKind(key >>> 4) === CueKind.CLASS) {
          if (v < r.eatQuench) r.eatQuench = v;
          const c = now[(s * T + q) * CHANNELS + Channel.COLD];
          if (c < warms) warms = c;
        }
      }
      day.coldRelief += warms;
      day.coldN += 1;
      if (thirst > 0.5) {
        r.thirstyHours += 1;
        r.knownRelief += Math.min(thirst, -best);
        r.hungerWhenThirsty += drives[Channel.HUNGER];
      }
      const pk = col<Uint32Array>(MEMORY_COLUMNS.placeKey.name);
      r.holdsWater = false;
      for (let q = 0; q < PT; q++) if (drinkKeys.includes(pk[s * PT + q])) r.holdsWater = true;
      if (r.holdsWater) r.rememberedWater = true;
    }
  }
}

// Group by the cause counted when the body died.
function groupOf(r: Rec): string {
  return r.cause.replace('?', '');
}
const groups = new Map<string, Rec[]>();
for (const r of recs) {
  const g = groupOf(r);
  if (!groups.has(g)) groups.set(g, []);
  groups.get(g)!.push(r);
}
const med = (a: number[]) => {
  if (a.length === 0) return NaN;
  const b = [...a].sort((p, q) => p - q);
  return b[Math.floor(b.length / 2)];
};
const mean = (a: number[]) => (a.length === 0 ? NaN : a.reduce((p, q) => p + q, 0) / a.length);
const f = (v: number, d = 0) => (Number.isFinite(v) ? v.toFixed(d) : '—');
const lifeDays = (r: Rec) => (r.diedH >= 0 ? r.diedH : DAYS * 24) / 24;
const guessed = recs.filter((r) => r.cause.endsWith('?')).length;
console.log(
  `thirst diagnosis: ${N} founders, ${DAYS} days, seed ${seed}, ${blank ? 'blank minds' : 'memory'}, ${hadza ? "the Hadza's temperatures" : 'default temperatures'}`,
);
console.log(`groups by the death tally's cause (${guessed} of ${n} guessed from the drive at its limit, two causes in one tick)`);
const kinds = Object.keys(Act);
const order = [...groups.keys()].sort((a, b) => groups.get(b)!.length - groups.get(a)!.length);
for (const g of order) {
  const rs = groups.get(g)!;
  const share = (p: (r: Rec) => boolean) => `${rs.filter(p).length}/${rs.length}`;
  const begun = new Float64Array(16);
  for (const r of rs) for (let k = 0; k < 16; k++) begun[k] += r.begunThirsty[k];
  const bt = begun.reduce((a, b) => a + b, 0);
  const drinkB = rs.reduce((a, r) => a + r.begunDrink, 0);
  const apprW = rs.reduce((a, r) => a + r.begunApproachWater, 0);
  const mix = kinds
    .map((name, k) => [name, begun[k]] as const)
    .filter(([, v]) => v > 0)
    .map(([name, v]) => `${name.toLowerCase()} ${((100 * v) / bt).toFixed(0)}%`)
    .join(', ');
  const thirstyNear = rs.reduce((a, r) => a + r.thirstyNearTicks, 0) / Math.max(1, rs.reduce((a, r) => a + r.thirstyTicks, 0));
  const th = rs.filter((r) => r.thirstyHours > 0);
  console.log(`\n[${g}] ${rs.length} founders; died at day (median) ${f(med(rs.filter((r) => r.diedH >= 0).map((r) => r.diedH / 24)), 1)}`);
  console.log(`  start: median ${f(med(rs.map((r) => r.startDist)))} m from water; within 400 m ${share((r) => r.startDist <= 400)}`);
  console.log(`  ever drank ${share((r) => r.drinkTicks > 0)}; first drink at hour (median of drinkers) ${f(med(rs.filter((r) => r.firstDrinkH >= 0).map((r) => r.firstDrinkH)), 1)}; drinking ticks a life (median) ${f(med(rs.map((r) => r.drinkTicks)))}`);
  console.log(`  learned that drinking quenches (a (water, consume) key predicting thirst < −0.02) ${share((r) => r.learnedQuench < -0.02)}; remembered a water cell ${share((r) => r.rememberedWater)}`);
  console.log(`  thirsty (> 0.3) ticks with water within 400 m: ${(100 * thirstyNear).toFixed(0)}%; mean distance from water over life (median) ${f(med(rs.map((r) => r.meanDist / Math.max(1, r.distN))))} m; at the end ${f(med(rs.map((r) => r.lastDist)))} m`);
  console.log(`  acts begun while thirst > 0.5: ${mix || '—'} (${bt}); of them drinking ${f((100 * drinkB) / Math.max(1, bt))}%, approaching water ${f((100 * apprW) / Math.max(1, bt))}%`);
  console.log(
    `  water a day (mean): lost ${f(mean(rs.map((r) => r.outKg / lifeDays(r))), 2)} kg, with food ${f(mean(rs.map((r) => r.otherInKg / lifeDays(r))), 2)}, drunk ${f(mean(rs.map((r) => r.drunkKg / lifeDays(r))), 2)}; sweat ${f(100 * mean(rs.map((r) => r.sweat / Math.max(1, r.ticks))), 1)}% of its most`,
  );
  if (!blank) {
    console.log(
      `  first thirst > 0.5 at day (median) ${f(med(rs.filter((r) => r.firstThirsty50H >= 0).map((r) => r.firstThirsty50H / 24)), 1)} (${share((r) => r.firstThirsty50H >= 0)}); in thirsty hours (thirst > 0.5): thirst learned to be relievable ${f(100 * mean(th.map((r) => r.knownRelief / r.thirstyHours)), 0)}% of a drive's limit, hunger ${f(mean(th.map((r) => r.hungerWhenThirsty / r.thirstyHours)), 2)}`,
    );
    console.log(
      `  drinks begun ${rs.reduce((a, r) => a + r.drinksBegun, 0)}, at thirst (mean) ${f(rs.reduce((a, r) => a + r.drinkStartThirst, 0) / Math.max(1, rs.reduce((a, r) => a + r.drinksBegun, 0)), 2)}; drinking learned to lower thirst by (median of the learners) ${f(-med(rs.filter((r) => r.learnedQuench < -0.02).map((r) => r.learnedQuench)), 2)}; acts begun while thirst > 0.5 holding a water cell in memory ${rs.reduce((a, r) => a + r.begunKnowing, 0)}, of them drinks ${rs.reduce((a, r) => a + r.drinkKnowing, 0)}`,
    );
    const nb = [0, 1, 2].map((g) => rs.reduce((a, r) => a + r.near[g], 0));
    const nd = [0, 1, 2].map((g) => rs.reduce((a, r) => a + r.nearDrink[g], 0));
    console.log(
      `  acts begun while thirst > 0.5 with water within 150 m, of them drinks: never drank before ${nd[0]} of ${nb[0]}; drank, relief not learned ${nd[1]} of ${nb[1]}; relief learned ${nd[2]} of ${nb[2]}`,
    );
    console.log(
      `  eating learned to relieve thirst (a (thing, consume) key predicting thirst < −0.02) ${share((r) => r.eatQuench < -0.02)}; dials (median): needCuriosity ${f(med(rs.map((r) => needCuriosity[recs.indexOf(r)])), 2)}, restlessness ${f(med(rs.map((r) => restlessness[recs.indexOf(r)])), 2)}`,
    );
  }
}
console.log(`\nby day, all living founders: founder-days, water a founder-day lost / with food / drunk (kg), sweat, deaths of dehydration; mean hunger, thirst and cold; share of time eating; the most eating is learned to lower the cold drive (mean of founders' best); kcal eaten a founder-day; kg eaten a founder-day by plant and meat; the water share of food eaten`);
console.log(`  plants: ${PLANT_SPECIES.map((p) => p.name).join(', ')}`);
for (let d0 = 0; d0 < DAYS; d0 += 4) {
  const span = byDay.slice(d0, Math.min(DAYS, d0 + 4));
  const fd = span.reduce((a, b) => a + b.fd, 0);
  const sum = (k: 'out' | 'food' | 'drunk' | 'sweat' | 'dehyd' | 'kcal' | 'meat' | 'hunger' | 'thirst' | 'cold' | 'eating' | 'coldRelief' | 'coldN') => span.reduce((a, b) => a + b[k], 0);
  console.log(
    `  days ${d0 + 1}–${d0 + span.length}: ${f(fd, 0)}, ${f(sum('out') / fd, 2)} / ${f(sum('food') / fd, 2)} / ${f(sum('drunk') / fd, 2)}, ${f((100 * sum('sweat')) / fd, 1)}%, ${sum('dehyd')}; ${f(sum('hunger') / fd, 2)} ${f(sum('thirst') / fd, 2)} ${f(sum('cold') / fd, 2)}; eating ${f((100 * sum('eating')) / fd, 0)}%; ${f(-sum('coldRelief') / Math.max(1, sum('coldN')), 3)}; ${f(sum('kcal') / fd, 0)} kcal; ${PLANT_SPECIES.map((_, p) => f(span.reduce((a, b) => a + b.plants[p], 0) / fd, 2)).join(' ')} | meat ${f(sum('meat') / fd, 2)}; water share ${f(PLANT_SPECIES.reduce((a, sp, p) => a + sp.waterShare * span.reduce((q, b) => q + b.plants[p], 0), 0.72 * sum('meat')) / (PLANT_SPECIES.reduce((a, _, p) => a + span.reduce((q, b) => q + b.plants[p], 0), 0) + sum('meat')), 2)}`,
  );
}
