// The ladder (docs/ROADMAP.md, 4.6): what does a village still need from the script to go on living? One is raised by E0's
// script to its second generation and copied, down to each memory; each copy lives on with one support less. And a second
// village is raised from the same founders with nobody shown their first drinks and meals. Run again after every change to
// bodies, minds or the world that is meant to last, on the same seeds, so the rungs can be compared.
//
//   node experiments/P4-ladder/ladder.ts <seed> [years to raise=25] [years after=4]
//
// Results go to out/<seed>.json; one that is there is skipped. The rig is experiments/E0-what-holds-people (lib.ts, watch.ts);
// whom people miss is the simulation's own mind's doing (`built`, DESIGN.md §5.19), at E0's strength.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { RAISING, WHOLE, begin, open, persons, save } from '../E0-what-holds-people/lib.ts';
import type { Rules, Shares } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
import type { Year } from '../E0-what-holds-people/watch.ts';
import { hashSim } from '../../src/sim/sim.ts';

const seed = Number(process.argv[2]);
const RAISE = Number(process.argv[3] ?? 25);
const AFTER = Number(process.argv[4] ?? 4);
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const file = `${dir}${seed}.json`;

const UP: Rules = { ...RAISING, love: 'built' };
const less = (share: Partial<Shares>, rest: Partial<Rules> = {}): Rules => ({ ...UP, ...rest, share: { ...WHOLE, ...share } });
/** Every copy: everyone still brought home at dusk, but for `gates`. */
export const RUNGS: Record<string, Rules> = {
  whole: UP,
  // One support at a time, all of it and half of it.
  ...Object.fromEntries((['food', 'water', 'warmth', 'healing', 'poison', 'safety'] as const).flatMap((s) => [0, 0.5].map((d) => [`${s}-${100 * d}`, less({ [s]: d })]))),
  // Food and water both; then those and poison.
  'fed-0': less({ food: 0, water: 0 }),
  'fed-poison-0': less({ food: 0, water: 0, poison: 0 }),
  // Nobody brought home, every support kept.
  gates: less({}, { night: 'free' }),
};

interface Lived {
  years: Year[];
  hash: string;
}
const lived = (v: Parameters<typeof live>[0], years: number, log: Year[] = []): Lived => {
  live(v, years, (y) => log.push({ ...y, people: [] }));
  return { years: log, hash: hashSim(v.sim) };
};

/** Raised as E0's villages were: brought home every night for five years, then three nights in four. */
function raise(shown: boolean) {
  const v = begin(seed, { ...UP, shown });
  if (v === null) return null;
  const log: Year[] = [];
  lived(v, Math.min(5, RAISE), log);
  if (RAISE > 5) {
    v.rules = { ...v.rules, night: 'mostly' };
    lived(v, RAISE - 5, log);
  }
  return { v, log };
}

if (!existsSync(file)) {
  const t0 = Date.now();
  const secs = () => ((Date.now() - t0) / 1000).toFixed(0);
  const up = raise(true);
  if (up === null) writeFileSync(file, JSON.stringify({ seed, site: false }));
  else {
    const there = persons(up.v.sim).length;
    console.log(seed, `raised in ${secs()} s: ${there} people`);
    const saved = save(up.v);
    const rungs: Record<string, Lived> = {};
    for (const [name, rules] of Object.entries(RUNGS)) {
      const r = lived(open(structuredClone(saved), rules), AFTER);
      rungs[name] = r;
      const born = r.years.reduce((a, y) => a + y.born, 0);
      const died = r.years.reduce((a, y) => a + y.deaths.reduce((p, q) => p + q, 0), 0);
      console.log(seed, name, `alive ${r.years.at(-1)!.alive} of ${there}, born ${born}, died ${died} | ${secs()} s`);
    }
    // Nobody shown: do those born here learn to eat and drink by themselves?
    const alone = raise(false)!;
    console.log(seed, `unshown: ${persons(alone.v.sim).length} people, leaning on the net for food, water ${alone.log.at(-1)!.leaning.join(', ')} | ${secs()} s`);
    writeFileSync(file, `${JSON.stringify({ seed, site: true, there, raised: up.log, rungs, unshown: alone.log, hashes: [hashSim(up.v.sim), hashSim(alone.v.sim)], seconds: Number(secs()) })}\n`);
  }
}
