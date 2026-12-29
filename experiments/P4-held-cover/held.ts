// Step 4.6d2, a held newborn's covered share (docs/ROADMAP.md 4.6d2; preregistration.md, committed before any run). The
// null model of T-055: fresh valleys raised and run with a body small enough to lie on another's front covered 19.5%
// (`built`, main after 4.6d2) and with every pair at 12% (`off`: `exposureSystem({ lieOn: false })`, which computes
// exactly what main did before 4.6d2).
//
//   node experiments/P4-held-cover/held.ts <seed> <built|off> [years raised=25] [years after=4]
//
// As 4.6d's warm.ts village (experiments/P4-warmth/warm.ts, read there): a valley raised exactly as the ladder raises it
// (E0's script, everyone shown their first drinks and meals, brought home every night for five years, then three nights
// in four), saved, then the ladder's rungs `whole` and `warmth-0` for four years each, watched by 4.6d's instrument
// (deaths with age, cause and contact; every choice recomputed). The arm holds from the first tick of the raising.
//
// Writes experiments/P4-held-cover/out/<arm>-<seed>.json (not committed; analyse.ts reads it) and prints a line.

import { mkdirSync, writeFileSync } from 'node:fs';
import { hashSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { BODY_PARTS } from '../../src/sim/body/metabolism.ts';
import { exposureSystem } from '../../src/sim/body/exposure.ts';
import { RAISING, WHOLE, begin, open, persons, save, spot, swapped, watchers } from '../E0-what-holds-people/lib.ts';
import type { Rules } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
import type { Year } from '../E0-what-holds-people/watch.ts';
import { createInstrument } from '../P4-warmth/instrument.ts';
import type { Instrument } from '../P4-warmth/instrument.ts';

const seed = Number(process.argv[2]);
const arm = process.argv[3];
if (!Number.isInteger(seed) || (arm !== 'built' && arm !== 'off')) throw new Error('usage: held.ts <seed> <built|off> [raise] [after]');
const RAISE = Number(process.argv[4] ?? 25);
const AFTER = Number(process.argv[5] ?? 4);
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const file = `${dir}${arm}-${seed}.json`;
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0);
const deathsOf = (sim: Sim) => Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array);

if (arm === 'off') swapped.set('body.exposure', exposureSystem({ lieOn: false }));

// The ladder's rules (experiments/P4-ladder/ladder.ts runs a whole ladder when imported, so they are written out here).
const UP: Rules = { ...RAISING, love: 'built' };
const RUNGS: Record<string, Rules> = { whole: UP, 'warmth-0': { ...UP, share: { ...WHOLE, warmth: 0 } } };
const v = begin(seed, { ...UP, shown: true });
if (v === null) {
  writeFileSync(file, JSON.stringify({ seed, arm, site: false }));
  console.log(seed, arm, 'no site');
} else {
  const raised: Year[] = [];
  live(v, Math.min(5, RAISE), (y) => raised.push({ ...y, people: [] }));
  if (RAISE > 5) {
    v.rules = { ...v.rules, night: 'mostly' };
    live(v, RAISE - 5, (y) => raised.push({ ...y, people: [] }));
  }
  const there = persons(v.sim).length;
  const raisedHash = hashSim(v.sim);
  const raisedDeaths = deathsOf(v.sim);
  console.log(seed, arm, `raised in ${secs()} s: ${there} people, hash ${raisedHash}`);
  const saved = save(v);
  const out: Record<string, unknown> = { seed, arm, site: true, raise: RAISE, after: AFTER, there, raisedHash, raised, raisedDeaths };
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
    console.log(seed, arm, name, `hash ${hash}; alive ${persons(u.sim).length} of ${there}; ${c.choices} choices recomputed, ${c.acts} acts checked; ${dead} deaths | ${secs()} s`);
  }
  writeFileSync(file, JSON.stringify({ ...out, seconds: Number(secs()) }));
}
