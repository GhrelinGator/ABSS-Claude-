// Side work 13, copying others (2026-11-30, DESIGN.md §5.11): how much founders watch while attending, how
// much practice it gives them, and what changes against the same runs with copying off (§5.11.6, the null
// model). A description, not an experiment: no threshold was preregistered and nothing social is claimed
// (§7.2's check needs births, which wait for Q11).
//
//   node experiments/P4-copying/copying.ts [founders=100] [days=20] [seed=11] [--off]
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068), with the mind system built
// with copying on or off. It prints the act tallies for attending and watching, the practice watching gave,
// deaths by cause and who is alive, food eaten, and the living's skill at eating and digging.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { Act, ActTally } from '../../src/sim/mind/acts.ts';
import { MIND_PARTS, mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex } from '../../src/sim/body/metabolism.ts';
import { SkillAct, SkillKind, plantKind, skillLevel } from '../../src/sim/body/skills.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';

const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 20);
const seed = Number(args[2] ?? 11);
const copying = !flags.includes('--off');

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { copying }) : s));
const sim = createSim(config, pipeline);
const tally = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const t0 = performance.now();
const alive: number[] = [];
for (let d = 1; d <= DAYS; d++) {
  stepSim(sim, perDay);
  if (d % 5 === 0) alive.push(sim.state.agents.count);
}
const sec = (performance.now() - t0) / 1000;

// The living's skill: at eating and digging each plant species and meat, the best pair each founder has.
const agents = sim.state.agents;
const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
const kinds = [...PLANT_SPECIES.map((_, i) => plantKind(i)), SkillKind.CARCASS];
let best = 0;
let mean = 0;
let n = 0;
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1 || sex[s] === Sex.NONE) continue;
  let top = 0;
  let sum = 0;
  for (const k of kinds) {
    const l = skillLevel(sim, s, SkillAct.CONSUME, k);
    if (l > top) top = l;
    sum += l;
  }
  best += top;
  mean += sum / kinds.length;
  n++;
}
const causes = Object.entries(DeathCause)
  .filter(([, v]) => deaths[v] > 0)
  .map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`)
  .join(', ');
const r = (x: number, p = 0) => x.toFixed(p);
console.log(`seed ${seed}, ${N} founders, ${DAYS} days, the Hadza's temperatures, copying ${copying ? 'on' : 'off'} (${sec.toFixed(1)} s)`);
console.log(`alive by 5 days: ${alive.join(' / ')}; deaths ${causes}`);
console.log(
  `attends begun ${tally[ActTally.BEGUN + Act.ATTEND]}, done ${tally[ActTally.DONE + Act.ATTEND]}, failed ${tally[ActTally.FAILED + Act.ATTEND]}; ` +
    `watches that gave practice ${tally[ActTally.WATCHES]}, practice from watching ${r(tally[ActTally.WATCH_PRACTICE_S] / 3600, 2)} h in all`,
);
console.log(`decisions ${tally[ActTally.DECISIONS]}; eaten ${r(tally[ActTally.KCAL] / 1000)} thousand kcal; plants ${r(tally[ActTally.PLANT_KG] + tally[ActTally.PLANT_KG + 1] + tally[ActTally.PLANT_KG + 2] + tally[ActTally.PLANT_KG + 3] + tally[ActTally.PLANT_KG + 4] + tally[ActTally.PLANT_KG + 5] + tally[ActTally.PLANT_KG + 6] + tally[ActTally.PLANT_KG + 7])} kg, meat ${r(tally[ActTally.MEAT_KG])} kg`);
console.log(`the living's skill at eating (consume × each plant and meat): best pair ${n ? r(best / n, 3) : '-'}, mean over pairs ${n ? r(mean / n, 3) : '-'} (${n} alive)`);
