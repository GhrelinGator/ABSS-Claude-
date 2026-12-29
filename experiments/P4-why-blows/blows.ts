// Step 4.6c, why do people hit each other? (docs/ROADMAP.md 4.6c; preregistration.md, committed before any run.) A
// measurement through instrument.ts: nothing in src/ changes, and nothing social is claimed.
//
//   node experiments/P4-why-blows/blows.ts founders <seed> [days=48]
//   node experiments/P4-why-blows/blows.ts village <seed> [years raised=25] [years after=4]
//
// founders: 100 founders in a 3 km disc in the Hadza's temperatures (D-068), the pipeline as built (`main`'s baseline, arm
//   P of experiments/P4-swallowing with die 0), run once bare and once watched; the two hashes must be equal.
// village: a valley raised exactly as the ladder raises it (experiments/P4-ladder/ladder.ts: E0's script, everyone shown
//   their first drinks and meals, brought home every night for five years, then three nights in four), saved, then the
//   ladder's rungs `whole` and `healing-0` for four years each, watched; their hashes must equal the ladder's
//   (experiments/P4-ladder/out/<seed>.json, on the branch results/ladder), since nothing in src/ or the rig's behaviour
//   has changed since it ran.
//
// Writes experiments/P4-why-blows/out/<mode>-<seed>.json (not committed; analyse.ts reads it) and prints a line.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_TALLY_PART, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { BODY_PARTS } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { RAISING, WHOLE, begin, open, persons, save, watchers } from '../E0-what-holds-people/lib.ts';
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

if (mode === 'founders') {
  const DAYS = Number(process.argv[4] ?? 48);
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const config = validateConfig(raw);
  const perDay = config.time.ticksPerDay;
  // Bare.
  const bare = createSim(config, SIM_PIPELINE);
  stepSim(bare, DAYS * perDay);
  const bareHash = hashSim(bare);
  // Watched.
  let inst: Instrument | null = null;
  const inner = mindSystem((sim) => {
    inst = createInstrument(sim, 6 * perDay, Math.ceil(DAYS / 6));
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
  const sim = createSim(config, SIM_PIPELINE.map((s) => (s.name === 'mind' ? mind : s)));
  stepSim(sim, DAYS * perDay);
  const hash = hashSim(sim);
  if (hash !== bareHash) throw new Error(`founders ${seed}: watched ${hash}, bare ${bareHash}`);
  const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
  const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
  const res = inst!.result();
  writeFileSync(`${dir}founders-${seed}.json`, JSON.stringify({
    mode, seed, days: DAYS, hash, seconds: Number(secs()), alive: persons(sim).length,
    blowsOnPersons: tally[ActTally.BLOWS_ON_PERSONS], deathsByCause: Array.from(deaths), ...res,
  }));
  const c = res.check as { choices: number; acts: number };
  console.log(`founders ${seed}: hash ${hash} (= bare); alive ${persons(sim).length}; ${c.choices} choices recomputed, ${c.acts} acts checked; ` +
    `${(res.rows as number[]).length / (res.fields as unknown[]).length} strikes at persons; ${secs()} s`);
} else if (mode === 'village') {
  const RAISE = Number(process.argv[4] ?? 25);
  const AFTER = Number(process.argv[5] ?? 4);
  // The ladder's rules (experiments/P4-ladder/ladder.ts, which runs a whole ladder when imported, so they are written out here).
  const UP: Rules = { ...RAISING, love: 'built' };
  const RUNGS: Record<string, Rules> = { whole: UP, 'healing-0': { ...UP, share: { ...WHOLE, healing: 0 } } };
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
      inst = createInstrument(sim, ticksPerYear(sim.config), AFTER);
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
    out[name] = { hash, alive: persons(u.sim).length, years, ...res };
    const c = res.check as { choices: number; acts: number };
    console.log(seed, name, `hash ${hash}; alive ${persons(u.sim).length} of ${there}; ${c.choices} choices recomputed, ${c.acts} acts checked; ` +
      `${(res.rows as number[]).length / (res.fields as unknown[]).length} strikes at persons | ${secs()} s`);
  }
  writeFileSync(`${dir}village-${seed}.json`, JSON.stringify({ ...out, seconds: Number(secs()) }));
} else throw new Error('mode: founders or village');
