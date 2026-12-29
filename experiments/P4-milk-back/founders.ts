// Step 4.6e, founders with and without milk coming back (preregistration.md, F1–F3). 100 founders, 48 days, the Hadza's
// temperatures; `built` is SIM_PIPELINE as built (T-056), `off` swaps in `reproductionSystem({ relactation: false })`.
//
//   node experiments/P4-milk-back/founders.ts <seed> <built|off> [die=0] [days=48]
//
// die 0: as built; 1…: every die but the land's and the weather's thrown again once founders are placed (D-126).
// Writes experiments/P4-milk-back/out-founders/<arm>-<seed>-<die>.json: alive at the end, deaths by cause, births,
// relactations, and a digest of who is alive where (ids and positions, rounded to a millimetre), which must equal the
// other arm's in a run with no relactation (F2).

import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { REPRODUCTION_PARTS, reproductionSystem } from '../../src/sim/body/reproduction.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2]);
const arm = process.argv[3];
const die = Number(process.argv[4] ?? 0);
const DAYS = Number(process.argv[5] ?? 48);
if (!Number.isInteger(seed) || (arm !== 'built' && arm !== 'off')) throw new Error('usage: founders.ts <seed> <built|off> [die] [days]');

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const pipeline = arm === 'off' ? SIM_PIPELINE.map((s) => (s.name === 'body.reproduction' ? reproductionSystem({ relactation: false }) : s)) : SIM_PIPELINE;
const sim: Sim = createSim(validateConfig(raw), pipeline);

if (die > 0) {
  // As swallow.ts's rethrow (D-126): every stream but the land's, the climate's and the wind's, and every agent's.
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + die * 1000 + seed) >>> 0;
  for (const d of Object.values(StreamDomain) as number[]) if (!keep.includes(d)) seedStream(sim.state.streams, d * STREAM_WORDS, s, d, 0);
  const a = sim.state.agents;
  const rng = a.column<Uint32Array>('rng').data;
  for (let i = 0; i < a.highWater; i++) if (a.alive.data[i] === 1) seedStream(rng, i * STREAM_WORDS, s, StreamDomain.AGENT, a.id.data[i]);
}

stepSim(sim, DAYS * sim.config.time.ticksPerDay);
const agents = sim.state.agents;
const sex = agents.column<Uint8Array>('sex').data;
const x = agents.column<Float64Array>('x').data;
const y = agents.column<Float64Array>('y').data;
const where: string[] = [];
let alive = 0;
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1 || sex[s] === Sex.NONE) continue;
  alive++;
  where.push(`${agents.id.data[s]}:${Math.round(x[s] * 1000)}:${Math.round(y[s] * 1000)}`);
}
const readOf = (name: string) => Array.from((sim.state.parts.find((p) => p.name === name)?.readings!() as Float64Array | undefined) ?? []);
const out = {
  seed,
  arm,
  die,
  days: DAYS,
  alive,
  deathsByCause: readOf(BODY_PARTS.deaths),
  births: readOf(REPRODUCTION_PARTS.births),
  relactations: readOf(REPRODUCTION_PARTS.relactations)[0] ?? 0,
  digest: createHash('sha256').update(where.join(',')).digest('hex').slice(0, 16),
};
const dir = new URL('./out-founders/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${arm}-${seed}-${die}.json`, `${JSON.stringify(out)}\n`);
console.log(seed, arm, die, `alive ${alive}, relactations ${out.relactations}, digest ${out.digest}`);
