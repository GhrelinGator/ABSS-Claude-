// What a look's ledger costs (side work 11, DESIGN.md §5.10): 100 founders on seed 14 in the Hadza's
// temperatures run for 10 days and a half (to noon); then every living founder looks again and again, timed with and without
// the ledger's credit for the persons each look names. A look's cost includes perception's warm caches.
//
//   node bench/ledger-look.ts [days=10] [seed=14] [radiusM=3000]   (a small radius crowds the founders)

import { defaultConfig, validateConfig } from '../src/sim/config.ts';
import { createSim, stepSim } from '../src/sim/sim.ts';
import { SIM_PIPELINE } from '../src/sim/pipeline.ts';
import { LAKE_EYASI_TEMPERATURE } from '../src/sim/world/climate.ts';
import { createPerception, Percepts, PerceptSource } from '../src/sim/mind/perception.ts';
import { createLedger } from '../src/sim/mind/ledger.ts';

const args = process.argv.slice(2);
const days = Number(args[0] ?? 10);
const seed = Number(args[1] ?? 14);
const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: Number(args[2] ?? 3000) };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const sim = createSim(validateConfig(raw), SIM_PIPELINE);
// Noon, when a look names the most.
stepSim(sim, days * sim.config.time.ticksPerDay + sim.config.time.ticksPerDay / 2);
const perception = createPerception(sim);
const ledger = createLedger(sim);
ledger.refresh();
const look = new Percepts();
const agents = sim.state.agents;
const living: number[] = [];
for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) living.push(s);
let named = 0;
for (const s of living) {
  perception.perceive(s, look);
  for (let n = 0; n < look.n; n++) if (look.source[n] === PerceptSource.AGENT && look.cue[n] >>> 24 === 2) named++;
}
const rounds = 200;
function time(withLedger: boolean): number {
  const t0 = performance.now();
  for (let r = 0; r < rounds; r++) {
    for (const s of living) {
      perception.perceive(s, look);
      if (withLedger) ledger.look(s, look);
    }
  }
  return ((performance.now() - t0) * 1000) / (rounds * living.length);
}
time(true);
const out: string[] = [];
for (let i = 0; i < 3; i++) out.push(`without ${time(false).toFixed(3)} µs, with ${time(true).toFixed(3)} µs a look`);
console.log(`seed ${seed}, day ${days}: ${living.length} alive, ${(named / living.length).toFixed(2)} persons named a look`);
for (const l of out) console.log(l);

// The worst a look asks of the ledger: 16 persons named (perception's most), each found among 64 held, the
// first agent's look built by hand from the founders' own ids.
const me = living[0];
const others = living.slice(1, 65);
for (const s of others) ledger.gave(s, me);
const worst = new Percepts();
for (let n = 0; n < 16; n++) worst.push((2 << 24) | agents.id.data[others[(n * 4) % others.length]], 10, 0, 0, agents.id.data[others[(n * 4) % others.length]], PerceptSource.AGENT);
const reps = 200_000;
for (let i = 0; i < 3; i++) {
  const t0 = performance.now();
  for (let r = 0; r < reps; r++) ledger.look(me, worst);
  console.log(`16 persons named, 64 held: ${(((performance.now() - t0) * 1000) / reps).toFixed(3)} µs a look's credit`);
}
