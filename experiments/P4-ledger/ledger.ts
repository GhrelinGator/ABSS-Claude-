// Side work 11, the per-individual ledger without co-rearing (2026-11-30, DESIGN.md §5.10): that nothing
// founders do changes with it, and what their ledgers hold. A description, not an experiment: nothing here
// has a null model or a preregistered threshold, and nothing social is claimed (an entry is what one agent
// perceived of another, not a tie between them).
//
//   node experiments/P4-ledger/ledger.ts [founders=100] [days=20] [seed=11]
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068). It prints a fingerprint of
// behaviour (every act tally, deaths by cause, who is alive and where) that must be the same on `main`,
// where there is no ledger, and, where there is one, the `ledgers` observer every 5 days and how many
// entries record gives and blows against the tallies of gives and blows.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ActTally } from '../../src/sim/mind/acts.ts';
import { MIND_PARTS } from '../../src/sim/mind/mind.ts';
import { BODY_PARTS, DeathCause } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { getObserver, observerNames } from '../../src/analysis/index.ts';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 20);
const seed = Number(args[2] ?? 11);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const sim = createSim(config, SIM_PIPELINE);
const tally = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const hasLedger = observerNames().includes('ledgers');
const t0 = performance.now();
const lines: string[] = [];
for (let d = 1; d <= DAYS; d++) {
  stepSim(sim, perDay);
  if (d % 5 === 0 && hasLedger) {
    const m = getObserver('ledgers').observe(viewOf(sim));
    const f = (k: string, p = 2) => (m[k] === undefined ? '-' : (m[k] as number).toFixed(p));
    lines.push(
      `day ${d}: ${m.minds} alive; know ${f('meanKnown', 1)} a mind (any: ${f('shareKnowingAny')}), ${f('meanHoursSeen', 1)} h seen an entry, seen eating ${f('shareSeenEating', 3)} of it; entries with gives ${m.entriesWithGives}, with harm ${m.entriesWithHarm} (mean ${f('meanHarm')})`,
    );
  }
}
const sec = (performance.now() - t0) / 1000;
const agents = sim.state.agents;
let digest = 0;
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1) continue;
  digest = (digest * 31 + agents.id.data[s] + Math.round(agents.column<Float64Array>('x').data[s] * 1000) + Math.round(agents.column<Float64Array>('y').data[s] * 7)) % 1_000_000_007;
}
let tallyDigest = 0;
for (let i = 0; i < ActTally.LENGTH; i++) tallyDigest = (tallyDigest * 131 + Math.round(tally[i] * 1000)) % 1_000_000_007;
const causes = Object.entries(DeathCause)
  .filter(([, v]) => deaths[v] > 0)
  .map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`)
  .join(', ');
console.log(`seed ${seed}, ${N} founders, ${DAYS} days, the Hadza's temperatures (${sec.toFixed(1)} s)`);
console.log(`fingerprint: alive ${agents.count}; deaths ${causes}; act tally ${tallyDigest}; who and where ${digest}`);
console.log(`decisions ${tally[ActTally.DECISIONS]}, gives done ${tally[ActTally.GIVEN]}, blows on persons ${tally[ActTally.BLOWS_ON_PERSONS]}`);
for (const l of lines) console.log(l);
