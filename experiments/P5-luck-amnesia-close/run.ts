// Three tests the owner chose on 2026-12-25 (D-126; preregistration.md written before any of the real runs):
//   luck     the same founders, world and weather, with every other die thrown again after they are placed
//   amnesia  founders alive after a year, going on with what they learned, or with it wiped
//   close    founders started in a disc of 3000, 1000, 300 or 100 m, in the plain world and in a kept one
// Experiment only: nothing here is a setting to keep, and nothing in src/ changes.
//
//   node run.ts luck <seed> <firstDie> <lastDie> [days=48]
//   node run.ts amnesia <seed> <dice> [days=48]
//   node run.ts close <seed> <radiusM> <plain|kept> [days=48]
//
// Each writes one JSON file into out/ (not committed) and prints a line.

import { mkdirSync, writeFileSync } from 'node:fs';
import { lexiconReadings } from '../../src/analysis/index.ts';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { learnedContentProblems } from '../../src/sim/core/audit.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex, fatKgOf, ingest } from '../../src/sim/body/metabolism.ts';
import { HEAT_COLUMNS, drink, fullWaterKg } from '../../src/sim/body/heat.ts';
import { REPRODUCTION_PARTS } from '../../src/sim/body/reproduction.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { createSim, hashSim, loadSim, saveSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const here = new URL('.', import.meta.url).pathname;
const out = process.env.OUT ?? `${here}out/`;
mkdirSync(out, { recursive: true });

function configFor(seed: number, radiusM: number) {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  return validateConfig(raw);
}
const f64 = (sim: Sim, n: string) => sim.state.agents.column<Float64Array>(n).data;
const u8 = (sim: Sim, n: string) => sim.state.agents.column<Uint8Array>(n).data;
const readings = (sim: Sim, n: string) => Array.from(sim.state.parts.find((p) => p.name === n)!.readings!() as Float64Array);

/** Throw every die again but the land's and the weather's: run-wide streams and each agent's own. */
function rethrow(sim: Sim, die: number): void {
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + die * 1000 + sim.config.seed) >>> 0;
  for (const d of Object.values(StreamDomain)) if (!keep.includes(d)) seedStream(sim.state.streams, d * STREAM_WORDS, s, d, 0);
  const agents = sim.state.agents;
  const rng = agents.column<Uint32Array>('rng').data;
  for (let a = 0; a < agents.highWater; a++) {
    if (agents.alive.data[a] === 1) seedStream(rng, a * STREAM_WORDS, s, StreamDomain.AGENT, agents.id.data[a]);
  }
}

const living = (sim: Sim): number[] => {
  const r: number[] = [];
  const sex = u8(sim, 'sex');
  for (let a = 0; a < sim.state.agents.highWater; a++) if (sim.state.agents.alive.data[a] === 1 && sex[a] !== Sex.NONE) r.push(a);
  return r;
};

/** Wipe everything learned. `skills: false` leaves what skilled hands kept. */
function wipe(sim: Sim, slots: number[], keepSkills: boolean): void {
  for (const c of sim.state.agents.columns) {
    if (c.category !== 'learned' || (keepSkills && /^skill/i.test(c.name))) continue;
    for (const a of slots) c.data.fill(0, a * c.width, (a + 1) * c.width);
  }
  if (!keepSkills) for (const a of slots) {
    const left = learnedContentProblems(sim.state, a);
    if (left.length > 0) throw new Error(`wipe left ${left.join('; ')}`);
  }
}

const kept: SystemDef = defineSystem({
  name: 'experiment.keep',
  create: (sim) => () => {
    const energy = f64(sim, BODY_COLUMNS.energy.name);
    const gut = f64(sim, BODY_COLUMNS.gut.name);
    const lean = f64(sim, BODY_COLUMNS.leanKg.name);
    const built = f64(sim, BODY_COLUMNS.leanBuiltKg.name);
    const water = f64(sim, HEAT_COLUMNS.water.name);
    for (const a of living(sim)) {
      if (lean[a] < 15) continue;
      if (fatKgOf(energy[a], gut[a], lean[a]) < 5 || lean[a] < 0.85 * built[a]) ingest(sim, a, 60);
      const short = 0.95 * fullWaterKg(lean[a]) - water[a];
      if (short > 0) drink(sim, a, short);
    }
  },
});

const [mode, seedArg, a3, a4, a5] = process.argv.slice(2);
const seed = Number(seedArg);

if (mode === 'luck') {
  const DAYS = Number(a5 ?? 48);
  for (let die = Number(a3); die <= Number(a4); die++) {
    const sim = createSim(configFor(seed, 3000), SIM_PIPELINE);
    const perDay = sim.config.time.ticksPerDay;
    stepSim(sim, 1);
    const ids = living(sim).map((a) => sim.state.agents.id.data[a]);
    const people = living(sim).map((a) => ({ sex: u8(sim, 'sex')[a], fat: fatKgOf(f64(sim, BODY_COLUMNS.energy.name)[a], f64(sim, BODY_COLUMNS.gut.name)[a], f64(sim, BODY_COLUMNS.leanKg.name)[a]) }));
    if (die > 0) rethrow(sim, die);
    stepSim(sim, perDay * DAYS - 1);
    const now = new Set(living(sim).map((a) => sim.state.agents.id.data[a]));
    const lived = ids.map((id) => (now.has(id) ? 1 : 0));
    const n = lived.reduce((x: number, y) => x + y, 0);
    writeFileSync(`${out}luck-${seed}-${die}.json`, JSON.stringify({ seed, die, hash: hashSim(sim), lived, people, deaths: readings(sim, BODY_PARTS.deaths) }));
    console.log(`luck seed ${seed} die ${die}: ${n} of ${ids.length} alive at day ${DAYS}`);
  }
} else if (mode === 'amnesia') {
  const DICE = Number(a3);
  const DAYS = Number(a4 ?? 48);
  const first = createSim(configFor(seed, 3000), SIM_PIPELINE);
  const perDay = first.config.time.ticksPerDay;
  stepSim(first, perDay * 48);
  const saved = saveSim(first);
  const rows: unknown[] = [];
  for (const arm of ['K', 'M', 'W']) {
    for (let die = 1; die <= DICE; die++) {
      const sim = loadSim(saved, SIM_PIPELINE);
      const slots = living(sim).filter((a) => f64(sim, BODY_COLUMNS.leanKg.name)[a] >= 15);
      const ids = slots.map((a) => sim.state.agents.id.data[a]);
      if (arm === 'W') wipe(sim, slots, false);
      if (arm === 'M') wipe(sim, slots, true);
      rethrow(sim, die);
      const d0 = readings(sim, BODY_PARTS.deaths);
      const eIn = f64(sim, BODY_COLUMNS.energyIn.name);
      const eOut = f64(sim, BODY_COLUMNS.energyOut.name);
      const at0 = slots.map((a) => [eIn[a], eOut[a]]);
      const sex = slots.map((a) => u8(sim, 'sex')[a]);
      const alive: number[] = [];
      let kcal: number[][] = [];
      for (let day = 1; day <= DAYS; day++) {
        stepSim(sim, perDay);
        const now = new Set(living(sim).map((a) => sim.state.agents.id.data[a]));
        alive.push(ids.filter((id) => now.has(id)).length);
        if (day === 10) kcal = slots.map((a, i) => (now.has(ids[i]) ? [eIn[a] - at0[i][0], eOut[a] - at0[i][1]] : []));
      }
      const now = new Set(living(sim).map((a) => sim.state.agents.id.data[a]));
      const deaths = readings(sim, BODY_PARTS.deaths).map((x, i) => x - d0[i]);
      rows.push({ arm, die, start: ids.length, sex, lived: ids.map((id) => (now.has(id) ? 1 : 0)), alive, kcal, deaths });
    }
  }
  writeFileSync(`${out}amnesia-${seed}.json`, JSON.stringify({ seed, rows }));
  const mean = (arm: string) => (rows as any[]).filter((r) => r.arm === arm).reduce((x, r) => x + r.alive[DAYS - 1], 0) / DICE;
  console.log(`amnesia seed ${seed}: ${(rows[0] as any).start} at day 48; mean alive ${DAYS} days later: kept ${mean('K')}, memory wiped ${mean('M')}, all wiped ${mean('W')}`);
} else if (mode === 'close') {
  const radiusM = Number(a3);
  const world = a4;
  const DAYS = Number(a5 ?? 48);
  if (!['plain', 'kept'].includes(world)) throw new Error('plain or kept');
  const sim = createSim(configFor(seed, radiusM), world === 'kept' ? [...SIM_PIPELINE, kept] : SIM_PIPELINE);
  const perDay = sim.config.time.ticksPerDay;
  const weeks = Math.ceil(DAYS / 8);
  // By 8-day stretch: awake person-ticks, those with another person within 23 m and within 60 m, summed nearest distance.
  const co = Array.from({ length: weeks }, () => [0, 0, 0]);
  const near: number[][] = Array.from({ length: weeks }, () => []);
  const words: number[] = [];
  const alive: number[] = [];
  for (let t = 0; t < perDay * DAYS; t++) {
    stepSim(sim, 1);
    const w = Math.floor(t / (perDay * 8));
    const L = living(sim);
    if (t % 6 === 5) {
      const x = f64(sim, 'x');
      const y = f64(sim, 'y');
      const kind = u8(sim, ACT_COLUMNS.actKind.name);
      for (const a of L) {
        if (kind[a] === Act.SLEEP) continue;
        let best = Infinity;
        for (const b of L) if (b !== a) best = Math.min(best, Math.hypot(x[a] - x[b], y[a] - y[b]));
        co[w][0]++;
        if (best <= 23) co[w][1]++;
        if (best <= 60) co[w][2]++;
        if (t % 144 === 71) near[w].push(best);
      }
    }
    if ((t + 1) % (perDay * 8) === 0) {
      alive.push(L.length);
      const by = new Map<string, Set<number>>();
      for (const q of lexiconReadings(viewOf(sim))) {
        const k = `${q.token}:${q.meaning}`;
        by.set(k, (by.get(k) ?? new Set()).add(q.holder));
      }
      words.push([...by.values()].filter((v) => v.size >= 2).length);
    }
  }
  const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
  const n = (which: number, act: number) => tally[which + act];
  const median = near.map((v) => { v.sort((p, q) => p - q); return v.length ? v[Math.floor(v.length / 2)] : null; });
  const r = {
    seed, radiusM, world, days: DAYS, alive, co, median, words,
    deaths: readings(sim, BODY_PARTS.deaths), births: readings(sim, REPRODUCTION_PARTS.births),
    signals: n(ActTally.BEGUN, Act.SIGNAL), delivered: n(ActTally.DONE, Act.SIGNAL),
    gives: n(ActTally.DONE, Act.GIVE), mates: n(ActTally.DONE, Act.MATE), strikes: n(ActTally.BEGUN, Act.STRIKE),
  };
  writeFileSync(`${out}close-${seed}-${radiusM}-${world}.json`, JSON.stringify(r));
  console.log(`close seed ${seed} ${radiusM} m ${world}: alive ${alive.join('/')}; within 60 m ${co.map((c) => (c[0] ? (c[2] / c[0]).toFixed(2) : '-')).join('/')}; signals ${r.signals}, delivered ${r.delivered}; words ${words.join('/')}`);
} else throw new Error('luck, amnesia or close');
