// The smoke test's comparison: thirst.ts's valley and rungs, not watched; prints the hashes. Not for the real runs.
//   node experiments/P4-village-thirst/bare.ts <seed> <years raised> <years after>
import { hashSim } from '../../src/sim/sim.ts';
import { RAISING, WHOLE, begin, open, save } from '../E0-what-holds-people/lib.ts';
import type { Rules } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
const [seed, RAISE, AFTER] = process.argv.slice(2).map(Number);
const UP: Rules = { ...RAISING, love: 'built' };
const v = begin(seed, { ...UP, shown: true })!;
live(v, Math.min(5, RAISE));
if (RAISE > 5) {
  v.rules = { ...v.rules, night: 'mostly' };
  live(v, RAISE - 5);
}
console.log(seed, 'raised', hashSim(v.sim));
const saved = save(v);
for (const [name, rules] of Object.entries({ whole: UP, 'water-0': { ...UP, share: { ...WHOLE, water: 0 } } })) {
  const u = open(structuredClone(saved), rules);
  live(u, AFTER);
  console.log(seed, name, hashSim(u.sim));
}
