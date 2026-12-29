// Step 4.6g2, why villagers die of thirst on the ladder's `water-0` (docs/ROADMAP.md 4.6g2; plan.md, committed before
// any run). A measurement through instrument.ts: nothing in src/ changes, and nothing social is claimed.
//
//   node experiments/P4-village-thirst/thirst.ts <seed> [years raised=25] [years after=4]
//
// A valley raised exactly as the ladder raises it (experiments/P4-ladder/ladder.ts: E0's script, everyone shown their
// first drinks and meals, brought home every night for five years, then three nights in four), saved, then the ladder's
// rungs `whole` and `water-0` for four years each, watched. On valleys 1001–1008 the hashes must equal the ladder's
// after T-056 (`compute/ladder` at 65b0ff0, the branch results/ladder; `src/` is unchanged since): they are written
// down here and compared as the run goes. Fresh valleys have no ladder to equal; the instrument's own checks hold there.
//
// Writes experiments/P4-village-thirst/out/village-<seed>.json (not committed; analyse.ts reads it) and prints a line.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { hashSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { BODY_PARTS } from '../../src/sim/body/metabolism.ts';
import { RAISING, WHOLE, begin, open, persons, save, watchers } from '../E0-what-holds-people/lib.ts';
import type { Rules } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
import type { Year } from '../E0-what-holds-people/watch.ts';
import { createInstrument } from './instrument.ts';
import type { Instrument } from './instrument.ts';

/** The ladder after T-056 (results/ladder, 65b0ff0): the raised valley's hash and each watched rung's. */
const LADDER: Record<number, { raised: string; whole: string; 'water-0': string }> = {
  1001: { raised: 'a900debdb9c7d66e46b5462bd11ca322', whole: 'eaae3cca59735857bb831e241ec3d0e8', 'water-0': 'b4ca01f8394ffc5b8dddf3d9179aa9a6' },
  1002: { raised: '9b222c7e62b157ef41b7109afb9cbc4e', whole: 'b0977642475685f7e21182e3a17245b8', 'water-0': '34da02f3613d7ef08dbc96abf7607557' },
  1003: { raised: 'bb98d5df0914ae3797bc69420ccac10e', whole: '9efe28a030c46084c769aa639dd9a90f', 'water-0': 'f91e0c9b32e2b89348a054ca9787d9a9' },
  1004: { raised: '5535bb957837778ac8706ed9599a3722', whole: 'f6ac58d2e6e2fbd4ade4a183444e1769', 'water-0': 'f0b00e85cab5433c0030dc81dc2991ef' },
  1005: { raised: '9bebbdbcc2138df58d902240944a188d', whole: '23507348cbb04adfa847f6b94e8e0962', 'water-0': 'd6d3ecc202f87d206ed69b494e12019a' },
  1006: { raised: 'b2803382a08ee41efabe158a1093ff14', whole: 'b517a61be55f92a3372528977b65aa43', 'water-0': 'abf51762a6fd2016b6c5e2197d6e89e4' },
  1007: { raised: 'e81e76f33ec91e6b699f38c571422293', whole: 'bfffcf73615b2823b0baad069d6d3eb1', 'water-0': '780bf56c6c9b8dd19c4a1d30bf3e0070' },
  1008: { raised: 'fc7beed8b89f65f7be2dcd7aacc4e0e9', whole: '409c910fe1c2de2a218f7e7b1bd6870e', 'water-0': 'f083326291cbb692452e7e0c4ec3021b' },
};

const seed = Number(process.argv[2]);
const RAISE = Number(process.argv[3] ?? 25);
const AFTER = Number(process.argv[4] ?? 4);
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const file = `${dir}village-${seed}.json`;
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0);
const deathsOf = (sim: Sim) => Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array);
// The ladder's rules (ladder.ts runs a whole ladder when imported, so they are written out here, as warm.ts does).
const UP: Rules = { ...RAISING, love: 'built' };
const RUNGS: Record<string, Rules> = { whole: UP, 'water-0': { ...UP, share: { ...WHOLE, water: 0 } } };
const full = RAISE === 25 && AFTER === 4 ? LADDER[seed] : undefined;

if (!existsSync(file)) {
  const v = begin(seed, { ...UP, shown: true });
  if (v === null) writeFileSync(file, JSON.stringify({ seed, site: false }));
  else {
    live(v, Math.min(5, RAISE));
    if (RAISE > 5) {
      v.rules = { ...v.rules, night: 'mostly' };
      live(v, RAISE - 5);
    }
    const there = persons(v.sim).length;
    const raisedHash = hashSim(v.sim);
    console.log(seed, `raised in ${secs()} s: ${there} people, hash ${raisedHash}${full ? (full.raised === raisedHash ? ' (= ladder)' : ` (LADDER ${full.raised})`) : ''}`);
    const saved = save(v);
    const out: Record<string, unknown> = { seed, site: true, raise: RAISE, after: AFTER, there, raisedHash, ladder: full ?? null };
    for (const [name, rules] of Object.entries(RUNGS)) {
      let inst: Instrument | null = null;
      watchers.wrap = (memory, sim) => {
        inst = createInstrument(sim);
        return inst.wrap(memory);
      };
      watchers.after = () => inst!.after();
      const u = open(structuredClone(saved), rules);
      watchers.wrap = null;
      inst!.start(saved.meta.home, (id) => u.meta.lessons[id]?.[0] ?? 0, (id) => u.given.each.get(id)?.[1] ?? 0);
      const years: Year[] = [];
      live(u, AFTER, (y) => years.push({ ...y, people: [] }));
      watchers.after = () => {};
      const hash = hashSim(u.sim);
      const res = inst!.result();
      const equal = full ? full[name as 'whole' | 'water-0'] === hash : null;
      out[name] = { hash, equal, alive: persons(u.sim).length, years, deathsByCause: deathsOf(u.sim), ...res };
      const c = res.check as { choices: number; acts: number };
      const dead = (res.deaths as number[]).length / (res.deathFields as unknown[]).length;
      console.log(seed, name, `hash ${hash}${equal === null ? '' : equal ? ' (= ladder)' : ' (DIFFERS from the ladder)'}; alive ${persons(u.sim).length} of ${there}; ${c.choices} choices recomputed, ${c.acts} acts checked; ${dead} deaths | ${secs()} s`);
    }
    writeFileSync(file, JSON.stringify({ ...out, seconds: Number(secs()) }));
  }
}
