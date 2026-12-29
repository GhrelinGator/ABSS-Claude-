// Step 4.6d, what keeps a villager warm? (docs/ROADMAP.md 4.6d; preregistration.md, committed before any run.) A
// measurement through instrument.ts: nothing in src/ changes, and nothing social is claimed.
//
//   node experiments/P4-warmth/warm.ts village <seed> [years raised=25] [years after=4]
//   node experiments/P4-warmth/warm.ts kept <seed> [days=96]
//
// village: a valley raised exactly as the ladder raises it (experiments/P4-ladder/ladder.ts: E0's script, everyone
//   shown their first drinks and meals, brought home every night for five years, then three nights in four), saved,
//   then the ladder's rungs `whole` and `warmth-0` for four years each, watched; their hashes must equal the ladder's
//   (experiments/P4-ladder/out/<seed>.json on the branch results/ladder, sent after 4.6b on the same `main`).
// kept: the kept world's KL (experiments/P5-kept-world/apart.ts: 100 founders in a 3 km disc in the Hadza's
//   temperatures, the pipeline as on `main`, the `hold` floor copied unchanged), run bare and watched; the two hashes
//   must be equal. Aggregates from day 49, as the kept world read them; deaths from day 0.
//
// Writes experiments/P4-warmth/out/<mode>-<seed>.json (not committed; analyse.ts reads it) and prints a line.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex, fatKgOf, ingest } from '../../src/sim/body/metabolism.ts';
import { HEAT_COLUMNS, drink, fullWaterKg } from '../../src/sim/body/heat.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { RAISING, WHOLE, begin, open, persons, save, spot, watchers } from '../E0-what-holds-people/lib.ts';
import type { Rules } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
import type { Year } from '../E0-what-holds-people/watch.ts';
import { createInstrument } from './instrument.ts';
import type { Instrument } from './instrument.ts';

const mode = process.argv[2];
const seed = Number(process.argv[3]);
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0);
const deathsOf = (sim: Sim) => Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array);

if (mode === 'village') {
  const RAISE = Number(process.argv[4] ?? 25);
  const AFTER = Number(process.argv[5] ?? 4);
  // The ladder's rules (experiments/P4-ladder/ladder.ts, which runs a whole ladder when imported, so they are written out here).
  const UP: Rules = { ...RAISING, love: 'built' };
  const RUNGS: Record<string, Rules> = { whole: UP, 'warmth-0': { ...UP, share: { ...WHOLE, warmth: 0 } } };
  const v = begin(seed, { ...UP, shown: true });
  if (v === null) throw new Error(`valley ${seed} has no site`);
  live(v, Math.min(5, RAISE));
  if (RAISE > 5) {
    v.rules = { ...v.rules, night: 'mostly' };
    live(v, RAISE - 5);
  }
  const there = persons(v.sim).length;
  const raisedHash = hashSim(v.sim);
  console.log(seed, `raised in ${secs()} s: ${there} people, hash ${raisedHash}`);
  const saved = save(v);
  const out: Record<string, unknown> = { mode, seed, raise: RAISE, after: AFTER, there, raisedHash };
  for (const [name, rules] of Object.entries(RUNGS)) {
    let inst: Instrument | null = null;
    watchers.wrap = (memory, sim) => {
      inst = createInstrument(sim, sim.state.tick, spot(sim, saved.meta.home));
      return inst.wrap(memory);
    };
    watchers.after = () => inst!.after();
    const u = open(structuredClone(saved), rules);
    watchers.wrap = null;
    const years: Year[] = [];
    live(u, AFTER, (y) => years.push({ ...y, people: [] }));
    watchers.after = () => {};
    const hash = hashSim(u.sim);
    const res = inst!.result();
    out[name] = { hash, alive: persons(u.sim).length, years, deathsByCause: deathsOf(u.sim), ...res };
    const c = res.check as { choices: number; acts: number };
    const dead = (res.deaths as number[]).length / (res.deathFields as unknown[]).length;
    console.log(seed, name, `hash ${hash}; alive ${persons(u.sim).length} of ${there}; ${c.choices} choices recomputed, ${c.acts} acts checked; ${dead} deaths | ${secs()} s`);
  }
  writeFileSync(`${dir}village-${seed}.json`, JSON.stringify({ ...out, seconds: Number(secs()) }));
} else if (mode === 'kept') {
  const DAYS = Number(process.argv[4] ?? 96);
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const config = validateConfig(raw);
  const perDay = config.time.ticksPerDay;
  // The kept world's floor, `hold` (experiments/P5-kept-world/apart.ts, copied unchanged but for its window tally).
  const keep: SystemDef = defineSystem({
    name: 'experiment.keep',
    create: (sim) => () => {
      const ag = sim.state.agents;
      const f = (n: string) => ag.column<Float64Array>(n).data;
      const energy = f(BODY_COLUMNS.energy.name), gut = f(BODY_COLUMNS.gut.name), lean = f(BODY_COLUMNS.leanKg.name);
      const built = f(BODY_COLUMNS.leanBuiltKg.name), water = f(HEAT_COLUMNS.water.name);
      const sx = ag.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
      for (let s = 0; s < ag.highWater; s++) {
        if (ag.alive.data[s] !== 1 || sx[s] === Sex.NONE || lean[s] < 15) continue;
        if (fatKgOf(energy[s], gut[s], lean[s]) < 3 || lean[s] < 0.8 * built[s]) ingest(sim, s, 30);
        const short = 0.95 * fullWaterKg(lean[s]) - water[s];
        if (short > 0) drink(sim, s, short);
      }
    },
  });
  // Bare.
  const bare = createSim(config, [...SIM_PIPELINE, keep]);
  stepSim(bare, DAYS * perDay);
  const bareHash = hashSim(bare);
  // Watched.
  let inst: Instrument | null = null;
  const inner = mindSystem((sim) => {
    inst = createInstrument(sim, 48 * perDay, null);
    return inst.wrap(createMemory(sim));
  });
  const mind = defineSystem({
    name: inner.name,
    every: inner.every,
    declare: inner.declare ?? undefined,
    init: inner.init ?? undefined,
    create(sim) {
      const step = inner.create(sim);
      return () => {
        step();
        inst!.after();
      };
    },
  });
  const sim = createSim(config, [...SIM_PIPELINE.map((s) => (s.name === 'mind' ? mind : s)), keep]);
  stepSim(sim, DAYS * perDay);
  const hash = hashSim(sim);
  if (hash !== bareHash) throw new Error(`kept ${seed}: watched ${hash}, bare ${bareHash}`);
  const res = inst!.result();
  writeFileSync(`${dir}kept-${seed}.json`, JSON.stringify({ mode, seed, days: DAYS, hash, seconds: Number(secs()), alive: persons(sim).length, deathsByCause: deathsOf(sim), perYear: ticksPerYear(config), ...res }));
  const c = res.check as { choices: number; acts: number };
  console.log(`kept ${seed}: hash ${hash} (= bare); alive ${persons(sim).length}; ${c.choices} choices recomputed, ${c.acts} acts checked; ${secs()} s`);
} else throw new Error('mode: village or kept');
