// E0: the valleys of the experiment, the first `n` seeds from `from` upward that have a site (lib.ts, siteOf). It makes each
// world and looks at its land on the first day; nobody lives in it.
//
//   node experiments/E0-what-holds-people/sites.ts [from, default 1001] [n, default 32]

import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { configOf, siteOf } from './lib.ts';

const from = Number(process.argv[2] ?? 1001);
const n = Number(process.argv[3] ?? 32);
const found: number[] = [];
const none: number[] = [];
for (let seed = from; found.length < n; seed++) {
  const sim = createSim(configOf(seed), SIM_PIPELINE);
  stepSim(sim, 1);
  (siteOf(sim) >= 0 ? found : none).push(seed);
}
console.log(`with a site: ${found.join(' ')}`);
console.log(`without: ${none.join(' ') || 'none'}`);
