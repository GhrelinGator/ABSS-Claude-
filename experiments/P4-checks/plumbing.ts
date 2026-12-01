// Side work 16 (docs/DESIGN.md §8.4): does Phase 4's recorder see what the simulation's own tallies count?
// A plumbing check, not an experiment: it prints only counts of events recorded beside the tallies acts keep
// (gives done, takes won, attend acts begun), never a detector's statistic, so the preregistration drafts in
// this folder are written before any detector has read a real run (GUARDRAILS.md T10).
//
//   node experiments/P4-checks/plumbing.ts [founders=100] [days=10] [seed=11]

import { createRecorder } from '../../src/analysis/index.ts';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { Act, ActTally } from '../../src/sim/mind/acts.ts';
import { MIND_PARTS } from '../../src/sim/mind/mind.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const args = process.argv.slice(2);
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 10);
const seed = Number(args[2] ?? 11);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);

function run(record: boolean): { hash: string; out: string[] } {
  const sim = createSim(config, SIM_PIPELINE);
  const view = viewOf(sim);
  const recorder = createRecorder();
  const ticks = DAYS * config.time.ticksPerDay;
  for (let t = 0; t < ticks; t++) {
    stepSim(sim, 1);
    if (record) recorder.afterTick(view);
  }
  const out: string[] = [];
  if (record) {
    const r = recorder.records;
    const tally = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
    const how = (h: string) => r.transfers.filter((t) => t.how === h);
    const gives = how('give');
    const watchers = new Set(r.watches.map((w) => `${w.watcher}>${w.watched}`));
    out.push(`gives recorded ${gives.length} (of food ${gives.filter((g) => g.food).length}); gives done by the tally ${tally[ActTally.GIVEN]}`);
    out.push(`takes recorded ${how('take').length}; takes won by the tally ${tally[ActTally.TAKES_WON]}; other transfers ${how('other').length}`);
    out.push(`candidates a give: ${gives.length === 0 ? '-' : (gives.reduce((s, g) => s + g.candidates.length, 0) / gives.length).toFixed(2)}`);
    out.push(`watch ticks ${r.watches.length} (with work seen ${r.watches.filter((w) => w.technique !== 0).length}), watcher-watched pairs ${watchers.size}; attend acts begun ${tally[ActTally.BEGUN + Act.ATTEND]}`);
    out.push(`first performances ${r.firsts.length}; bodies ${r.lives.size}; genomes ${r.newcomers.length}; position samples ${r.positions.length}`);
  }
  return { hash: hashSim(sim), out };
}

const t0 = performance.now();
const recorded = run(true);
const bare = run(false);
console.log(`seed ${seed}, ${N} founders, ${DAYS} days, the Hadza's temperatures (${((performance.now() - t0) / 1000).toFixed(0)} s for both runs)`);
for (const line of recorded.out) console.log(line);
console.log(`state hash with the recorder ${recorded.hash}, without ${bare.hash}: ${recorded.hash === bare.hash ? 'the same' : 'DIFFERENT'}`);
