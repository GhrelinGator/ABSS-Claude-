// 4.4o, whom one misses (docs/DESIGN.md §5.19), in E0's villages: one is raised by E0's script to its second generation and
// copied, down to each memory; the copies differ only in whom people miss. Nobody is brought home at night.
//
//   node experiments/P4-closest/village.ts <seed> [years to raise=25] [years open=5]
//
// Each valley's results go to out/village-<seed>.json; one that is there is skipped. The rig is experiments/E0-what-holds-people
// (lib.ts, watch.ts), unchanged but for the choice of who is missed.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { RAISING, WHOLE, begin, open, persons, save } from '../E0-what-holds-people/lib.ts';
import type { Rules } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
import { hashSim } from '../../src/sim/sim.ts';

const seed = Number(process.argv[2]);
const RAISE = Number(process.argv[3] ?? 25);
const OPEN = Number(process.argv[4] ?? 5);
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const file = `${dir}village-${seed}.json`;

/** Food and water felt and met only at home, or not felt at all; and who is missed. No wolves or big cats. */
const future = (need: Rules['need'], love: Rules['love']): Rules => ({ need, oases: 'home', love, danger: false, strangers: false, night: 'free', watching: true, share: WHOLE });
const FUTURES: Record<string, Rules> = {
  'home-built': future('felt', 'built'),
  'home-everyone': future('felt', 'all'),
  'home-none': future('felt', 'none'),
  'home-script': future('felt', 'three'),
  'free-built': future('none', 'built'),
  'free-everyone': future('none', 'all'),
  'free-none': future('none', 'none'),
};

if (!existsSync(file)) {
  const t0 = Date.now();
  const secs = () => ((Date.now() - t0) / 1000).toFixed(0);
  const v = begin(seed, RAISING);
  if (v === null) writeFileSync(file, JSON.stringify({ seed, site: false }));
  else {
    live(v, Math.min(5, RAISE));
    if (RAISE > 5) {
      v.rules = { ...v.rules, night: 'mostly' };
      live(v, RAISE - 5);
    }
    const there = persons(v.sim).length;
    console.log(seed, `raised in ${secs()} s: ${there} people`);
    const saved = save(v);
    const futures: Record<string, unknown> = {};
    for (const [name, rules] of Object.entries(FUTURES)) {
      const copy = open(structuredClone(saved), rules);
      const { result } = live(copy, OPEN);
      futures[name] = { ...result, hash: hashSim(copy.sim) };
      const g = (l: unknown) => (l as (number | null)[]).map((q) => (q === null ? '-' : q.toFixed(2))).join('/');
      console.log(seed, name, `alive ${(result.alive as number[]).join('/')} | company ${g(result.real)}, beyond chance ${g(result.excess)} | home at night ${g(result.home)} | ${secs()} s`);
    }
    writeFileSync(file, `${JSON.stringify({ seed, site: true, there, raised: hashSim(v.sim), futures, seconds: Number(secs()) })}\n`);
  }
}
