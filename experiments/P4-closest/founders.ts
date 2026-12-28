// 4.4o, whom one misses (docs/DESIGN.md §5.19), in founders' lives. Read-only: nothing in src/ changes here.
//
//   node experiments/P4-closest/founders.ts <seed> <C|C0> [die=0] [days=48]
//
//   C    SIM_PIPELINE as built      C0   mindSystem(createMemory, { closest: false })
//   die  0: as built; 1…: every die but the land's and the weather's thrown again once founders are placed (D-126's rethrow)

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_TALLY_PART, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { SEPARATION_COLUMN } from '../../src/sim/mind/interoception.ts';
import { LEDGER, LEDGER_COLUMNS } from '../../src/sim/mind/ledger.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const [seed, arm] = [Number(process.argv[2]), process.argv[3]];
const die = Number(process.argv[4] ?? 0);
const DAYS = Number(process.argv[5] ?? 48);
if (arm !== 'C' && arm !== 'C0') throw new Error(`no arm ${arm}`);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const sim = createSim(validateConfig(raw), SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { closest: arm === 'C' }) : s)));
const agents = sim.state.agents;
const part = (name: string) => sim.state.parts.find((p) => p.name === name)!.readings!() as Float64Array;
const perDay = sim.config.time.ticksPerDay;

stepSim(sim, 1);
if (die > 0) {
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + die * 1000 + seed) >>> 0;
  for (const domain of Object.values(StreamDomain)) if (!keep.includes(domain)) seedStream(sim.state.streams, domain * STREAM_WORDS, s, domain, 0);
  const rng = agents.column<Uint32Array>('rng').data;
  for (let a = 0; a < agents.highWater; a++) if (agents.alive.data[a] === 1) seedStream(rng, a * STREAM_WORDS, s, 0x40000000 + agents.id.data[a], 0);
}

const alives: number[] = [];
let founderDays = 0;
// Every hour: founders, those with another within 150 m; those that can feel separation, its sum, those holding more than three bonds.
const hourly = { founders: 0, near: 0, able: 0, felt: 0, overThree: 0 };
for (let t = 1; t < DAYS * perDay; t++) {
  stepSim(sim, 1);
  if (t % (perDay / 24) === 0) {
    const x = agents.column<Float64Array>('x').data;
    const y = agents.column<Float64Array>('y').data;
    const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
    const felt = agents.column<Float32Array>(SEPARATION_COLUMN.name).data;
    const att = agents.column<Float64Array>(GENETICS_COLUMNS.attachmentStrength.name).data;
    const sens = agents.column<Float64Array>(GENETICS_COLUMNS.separationSensitivity.name).data;
    const bond = agents.column<Float32Array>(LEDGER_COLUMNS.ledBond.name).data;
    const l: number[] = [];
    for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) l.push(s);
    for (const s of l) {
      hourly.founders++;
      if (l.some((r) => r !== s && (x[s] - x[r]) ** 2 + (y[s] - y[r]) ** 2 <= 150 * 150)) hourly.near++;
      if (!(att[s] > 0 && sens[s] > 0)) continue;
      hourly.able++;
      hourly.felt += felt[s];
      let n = 0;
      for (let e = s * LEDGER.entries; e < (s + 1) * LEDGER.entries; e++) if (bond[e] > 0) n++;
      if (n > LEDGER.closest) hourly.overThree++;
    }
    if (t % perDay === 0) {
      alives.push(l.length);
      founderDays += l.length;
    }
  }
}
const sexes = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
let alive = 0;
for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sexes[s] !== Sex.NONE) alive++;
alives.push(alive);
const tally = part(ACT_TALLY_PART);
const out = { seed, arm, die, days: DAYS, alives, deaths: [...part(BODY_PARTS.deaths)], hourly, founderDays, gone: tally[ActTally.PERSON_GONE], found: tally[ActTally.PERSON_FOUND], kcal: tally[ActTally.KCAL], hash: hashSim(sim) };
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${arm}-${seed}-${die}.json`, `${JSON.stringify(out)}\n`);
console.log(arm, seed, die, 'alive', alive, 'company', (hourly.near / hourly.founders).toFixed(3), 'felt', (hourly.felt / Math.max(1, hourly.able)).toFixed(4), 'over three bonds', (hourly.overThree / Math.max(1, hourly.able)).toFixed(3), 'walks back', out.gone, 'found', out.found, out.hash);
