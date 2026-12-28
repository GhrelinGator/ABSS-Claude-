// 4.4n, a diagnosis (exploratory, read-only): what the meals begun in hunger with food at hand are, how long they last and
// what they bring, by plant and look; and who a founder meets.   node experiments/P4-swallowing/meals.ts <seed> <P|P0> [days=48]

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, PlantLook, classKind, classWhat, cueKind, cuePayload, plantClass } from '../../src/sim/mind/cues.ts';
import { LEDGER, LEDGER_COLUMNS } from '../../src/sim/mind/ledger.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';

const [seed, arm, days] = [Number(process.argv[2]), process.argv[3], Number(process.argv[4] ?? 48)];
const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const sim = createSim(validateConfig(raw), SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { swallowingPull: arm === 'P' }) : s)));
const agents = sim.state.agents;
const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
const looks = Object.fromEntries(Object.entries(PlantLook).map(([k, v]) => [v, k.toLowerCase()]));

const nameOf = (c: number): string => {
  const p = cuePayload(c);
  if (cueKind(c) !== CueKind.CLASS) return 'other';
  const k = classKind(p);
  if (k === ClassKind.PLANT) {
    const sp = classWhat(p);
    return `${PLANT_SPECIES[sp].name} ${looks[p - plantClass(sp, 0)]}`;
  }
  return k === ClassKind.WATER ? 'water' : k === ClassKind.CARCASS ? 'carcass' : k === ClassKind.FOOD ? 'portion' : 'other';
};
interface M { n: number; ticks: number; one: number; hunger: number; ends: Record<string, number>; mj: number }
const by: Record<string, M> = {};
const was = new Map<number, { start: number; name: string; hunger: number; gut: number }>();
let [awake, decisions, near, looked] = [0, 0, 0, 0];
const gutOf = () => (agents.hasColumn('gutKcal') ? agents.column<Float64Array>('gutKcal').data : null);
for (let t = 0; t < days * 144; t++) {
  stepSim(sim, 1);
  const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const on = agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
  const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
  const at = agents.column<Float32Array>(ACT_COLUMNS.actDrives.name).data;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) { was.delete(s); continue; }
    const m = was.get(s);
    if (m && start[s] !== m.start) {
      const q = (by[m.name] ??= { n: 0, ticks: 0, one: 0, hunger: 0, ends: {}, mj: 0 });
      q.n++;
      q.ticks += start[s] - m.start;
      if (start[s] - m.start <= 1) q.one++;
      q.hunger += m.hunger - at[s * CHANNELS + Channel.HUNGER];
      was.delete(s);
    }
    if (kind[s] === Act.CONSUME && !was.has(s) && at[s * CHANNELS + Channel.HUNGER] >= 1 / 3) was.set(s, { start: start[s], name: nameOf(on[s]), hunger: at[s * CHANNELS + Channel.HUNGER], gut: 0 });
  }
  if (t % 6 === 0) {
    const x = agents.column<Float64Array>('x').data;
    const y = agents.column<Float64Array>('y').data;
    for (let s = 0; s < agents.highWater; s++) {
      if (agents.alive.data[s] !== 1) continue;
      looked++;
      for (let r = 0; r < agents.highWater; r++) if (r !== s && agents.alive.data[r] === 1 && (x[s] - x[r]) ** 2 + (y[s] - y[r]) ** 2 <= 150 * 150) { near++; break; }
    }
  }
}
let known = 0;
let alive = 0;
const led = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) { alive++; for (let e = 0; e < LEDGER.entries; e++) if (led[s * LEDGER.entries + e] !== 0) known++; }
const kg = PLANT_SPECIES.map((p, i) => `${p.name} ${tally[ActTally.PLANT_KG + i].toFixed(0)}`).join(', ');
console.log(`${arm} ${seed}: alive ${alive}; decisions per awake tick ${(tally[ActTally.DECISIONS] / tally[ActTally.AWAKE_TICKS]).toFixed(3)}; company within 150 m ${((100 * near) / looked).toFixed(1)}%; persons known by the living ${(known / Math.max(1, alive)).toFixed(1)}; kg: ${kg}`);
for (const [n, q] of Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 16)) console.log(`  ${n.padEnd(22)} ${String(q.n).padStart(7)} meals, ${(q.ticks / q.n).toFixed(1)} ticks each, ${((100 * q.one) / q.n).toFixed(0)}% one tick, hunger eased by ${(q.hunger / q.n).toFixed(3)}`);
