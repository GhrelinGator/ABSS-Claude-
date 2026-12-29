// Step 4.6e, milk that has stopped comes back to suckling (docs/ROADMAP.md 4.6e; preregistration.md, committed before
// any run). Fresh valleys raised as the ladder raises them (E0's script, everyone shown their first drinks and meals,
// brought home every night for five years, then three nights in four), saved, then four years each of the ladder's
// rungs `whole`, `food-0`, `water-0` and `fed-0`. `built` is main with T-056; `off` is `relactation: false`, main before
// it. The arm holds from the first tick of the raising.
//
//   node experiments/P4-milk-back/villages.ts <seed> <built|off> [years raised=25] [years after=4]
//
// It listens by wrapping body.reproduction: after it runs, a rise in `body.relactations` names the breasts that have
// just started again (priming 0, the onset just set to 0.02 kg a day and faded one tick), each followed daily for 30
// days. It draws nothing from the simulation's streams and writes nothing the simulation reads.
//
// Writes experiments/P4-milk-back/out/<arm>-<seed>.json (kept by compute.ts) and prints a line a phase.

import { mkdirSync, writeFileSync } from 'node:fs';
import { hashSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { BODY_PARTS } from '../../src/sim/body/metabolism.ts';
import { REPRODUCTION, REPRODUCTION_COLUMNS, REPRODUCTION_PARTS, RELACTATION_COLUMNS, reproductionSystem } from '../../src/sim/body/reproduction.ts';
import { RAISING, WHOLE, begin, open, persons, save, swapped } from '../E0-what-holds-people/lib.ts';
import type { Rules } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
import type { Year } from '../E0-what-holds-people/watch.ts';

const seed = Number(process.argv[2]);
const arm = process.argv[3];
if (!Number.isInteger(seed) || (arm !== 'built' && arm !== 'off')) throw new Error('usage: villages.ts <seed> <built|off> [raise] [after]');
const RAISE = Number(process.argv[4] ?? 25);
const AFTER = Number(process.argv[5] ?? 4);
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const file = `${dir}${arm}-${seed}.json`;
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0);
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const partOf = (sim: Sim, name: string) => sim.state.parts.find((p) => p.name === name);
const readOf = (sim: Sim, name: string) => Array.from((partOf(sim, name)?.readings!() as Float64Array | undefined) ?? []);

/** A breast that started again, followed for 30 days. */
interface Restart {
  tick: number;
  id: number;
  ageYears: number;
  daysSinceDelivered: number;
  /** A child of hers under 5 model years alive when it started. */
  ownYoung: boolean;
  /** Most milk a day made in the 30 days after, and the milk taken from her in them, kg. */
  mostPerDay: number;
  takenKg: number;
  /** Days followed (fewer if she died). */
  days: number;
  outAt: number;
}
let restarts: Restart[] = [];
let following: Restart[] = [];

const fade = Math.exp(-1 / 144 / REPRODUCTION.milkOnsetDays);
function listen(sim: Sim): () => void {
  const agents = sim.state.agents;
  let was = readOf(sim, REPRODUCTION_PARTS.relactations)[0] ?? 0;
  const perDay = sim.config.time.ticksPerDay;
  const perYear = ticksPerYear(sim.config);
  return () => {
    const tally = readOf(sim, REPRODUCTION_PARTS.relactations);
    if (tally.length === 0) return;
    const tick = sim.state.tick;
    if (tally[0] > was) {
      const onset = f64(sim, REPRODUCTION_COLUMNS.milkOnset.name);
      const primed = f64(sim, RELACTATION_COLUMNS.milkPrimed.name);
      const delivered = f64(sim, REPRODUCTION_COLUMNS.deliveredAt.name);
      const born = f64(sim, 'born');
      const mother = agents.column<Uint32Array>(REPRODUCTION_COLUMNS.motherId.name).data;
      const out = f64(sim, REPRODUCTION_COLUMNS.milkOutKg.name);
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1 || primed[s] !== 0 || Math.abs(onset[s] - REPRODUCTION.milkBackPerDay * fade) > 1e-12) continue;
        const id = agents.id.data[s];
        if (restarts.some((r) => r.id === id && r.tick === tick)) continue;
        let ownYoung = false;
        for (let c = 0; c < agents.highWater; c++) {
          if (agents.alive.data[c] === 1 && mother[c] === id && (tick - born[c]) / perYear < 5) ownYoung = true;
        }
        const r: Restart = { tick, id, ageYears: (tick - born[s]) / perYear, daysSinceDelivered: (tick - delivered[s]) / perDay, ownYoung, mostPerDay: 0, takenKg: 0, days: 0, outAt: out[s] };
        restarts.push(r);
        following.push(r);
      }
      was = tally[0];
    }
    if (tick % perDay === 0 && following.length > 0) {
      const rate = f64(sim, REPRODUCTION_COLUMNS.milkRate.name);
      const out = f64(sim, REPRODUCTION_COLUMNS.milkOutKg.name);
      following = following.filter((r) => {
        const s = agents.slotOf(r.id);
        if (s < 0 || agents.alive.data[s] !== 1) return false;
        r.days = (tick - r.tick) / perDay;
        if (rate[s] > r.mostPerDay) r.mostPerDay = rate[s];
        r.takenKg = out[s] - r.outAt;
        return r.days < 30;
      });
    }
  };
}
const own = reproductionSystem({ relactation: arm === 'built' });
const heard: SystemDef = {
  ...own,
  create: (sim) => {
    const run = own.create(sim);
    const after = listen(sim);
    return () => {
      run();
      after();
    };
  },
};
swapped.set('body.reproduction', heard);

const UP: Rules = { ...RAISING, love: 'built' };
const RUNGS: Record<string, Rules> = {
  whole: UP,
  'food-0': { ...UP, share: { ...WHOLE, food: 0 } },
  'water-0': { ...UP, share: { ...WHOLE, water: 0 } },
  'fed-0': { ...UP, share: { ...WHOLE, food: 0, water: 0 } },
};
const phase = (sim: Sim, years: Year[], deathsWas: number[], agesWas: number[], relWas: number) => {
  const deaths = readOf(sim, BODY_PARTS.deaths);
  const ages = readOf(sim, BODY_PARTS.deathAges);
  const done = restarts.map(({ outAt: _o, ...r }) => r);
  restarts = [];
  following = [];
  return {
    years: years.length,
    born: years.reduce((a, y) => a + y.born, 0),
    died: years.reduce((a, y) => a + y.deaths.reduce((p, q) => p + q, 0), 0),
    alive: persons(sim).length,
    deathsByCause: deaths.map((d, i) => d - (deathsWas[i] ?? 0)),
    deathsByAge: ages.slice(0, 10).map((d, i) => d - (agesWas[i] ?? 0)),
    relactations: (readOf(sim, REPRODUCTION_PARTS.relactations)[0] ?? 0) - relWas,
    restarts: done,
    hash: hashSim(sim),
  };
};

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
  const out: Record<string, unknown> = { seed, arm, site: true, raise: RAISE, after: AFTER, raising: phase(v.sim, raised, [], [], 0) };
  const r0 = out.raising as ReturnType<typeof phase>;
  console.log(seed, arm, `raised in ${secs()} s: ${r0.alive} people, ${r0.relactations} relactations, hash ${r0.hash}`);
  const saved = save(v);
  for (const [name, rules] of Object.entries(RUNGS)) {
    const u = open(structuredClone(saved), rules);
    const [d0, a0, rel0] = [readOf(u.sim, BODY_PARTS.deaths), readOf(u.sim, BODY_PARTS.deathAges), readOf(u.sim, REPRODUCTION_PARTS.relactations)[0] ?? 0];
    restarts = [];
    following = [];
    const years: Year[] = [];
    live(u, AFTER, (y) => years.push({ ...y, people: [] }));
    const res = phase(u.sim, years, d0, a0, rel0);
    out[name] = res;
    console.log(seed, arm, name, `born ${res.born}, died ${res.died} (under 5: ${res.deathsByAge.slice(0, 5).reduce((a, b) => a + b, 0)}), alive ${res.alive}, relactations ${res.relactations} | ${secs()} s`);
  }
  writeFileSync(file, JSON.stringify({ ...out, seconds: Number(secs()) }));
}
