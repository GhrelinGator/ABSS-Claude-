// 4.4's rest, watching teaches injuries seen and choices seen (2026-12-01, DESIGN.md §5.14, D-083): how
// often founders learn a pain from an injury seen to appear on someone they attended, how many pulls toward
// acts seen they hold, and what changes against the same runs with it off (§5.14.7, the null model). A
// description, not an experiment: no threshold was preregistered and nothing social is claimed (§7.2's
// check needs births that live, which wait for Q21).
//
//   node experiments/P4-vicarious/vicarious.ts [founders=100] [days=20] [seed=11] [--off]
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068), with the mind system built
// with `vicarious` on or off. It prints attends and what watching gave (practice, pains learned, pulls set),
// the pulls the living hold at the end by act, deaths by cause and who is alive, acts begun of each kind
// that a pull can move, and food eaten.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_KINDS, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { COPYING, COPYING_COLUMNS } from '../../src/sim/mind/copying.ts';
import { MIND_PARTS, mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 20);
const seed = Number(args[2] ?? 11);
const vicarious = !flags.includes('--off');

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { vicarious }) : s));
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

// The living's pulls now (strength halving over pullHalfLifeDays since set), and who can feel one.
const agents = sim.state.agents;
const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
const dial = agents.column<Float64Array>(GENETICS_COLUMNS.imitationPull.name).data;
const pAct = agents.column<Uint8Array>(COPYING_COLUMNS.pullAct.name).data;
const pS = agents.column<Float32Array>(COPYING_COLUMNS.pullS.name).data;
const pAt = agents.column<Uint32Array>(COPYING_COLUMNS.pullAt.name).data;
const names = Object.fromEntries(Object.entries(Act).map(([k, v]) => [v, k.toLowerCase()]));
const byAct = new Map<string, number>();
let living = 0;
let feel = 0;
let holding = 0;
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1 || sex[s] === Sex.NONE) continue;
  living++;
  if (dial[s] > 0) feel++;
  let any = false;
  for (let q = 0; q < COPYING.pulls; q++) {
    const i = s * COPYING.pulls + q;
    if (!(pS[i] > 0)) continue;
    const now = pS[i] * Math.pow(0.5, (sim.state.tick - pAt[i]) / (COPYING.pullHalfLifeDays * perDay));
    if (now < 0.1) continue;
    any = true;
    const a = names[pAct[i]];
    byAct.set(a, (byAct.get(a) ?? 0) + 1);
  }
  if (any) holding++;
}
const causes = Object.entries(DeathCause)
  .filter(([, v]) => deaths[v] > 0)
  .map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`)
  .join(', ');
const r = (x: number, p = 0) => x.toFixed(p);
let plantKg = 0;
for (let k = 0; k < 8; k++) plantKg += tally[ActTally.PLANT_KG + k];
const begun = (a: number) => tally[ActTally.BEGUN + a];
console.log(`seed ${seed}, ${N} founders, ${DAYS} days, the Hadza's temperatures, vicarious ${vicarious ? 'on' : 'off'} (${sec.toFixed(1)} s)`);
console.log(`alive by 5 days: ${alive.join(' / ')}; deaths ${causes}`);
console.log(
  `attends begun ${begun(Act.ATTEND)}, done ${tally[ActTally.DONE + Act.ATTEND]}; watches that gave practice ${tally[ActTally.WATCHES]} ` +
    `(${r(tally[ActTally.WATCH_PRACTICE_S] / 3600, 2)} h); injuries seen that moved a pain ${tally[ActTally.WATCH_PAINS]}; pulls set ${tally[ActTally.WATCH_PULLS]}`,
);
console.log(
  `living ${living}, with imitationPull > 0 ${feel}, holding a pull of 0.1 or more ${holding}; pulls by act: ${[...byAct.entries()].map(([a, n]) => `${a} ${n}`).join(', ') || 'none'}`,
);
const kinds = Array.from({ length: ACT_KINDS }, (_, a) => a).filter((a) => begun(a) > 0);
console.log(`acts begun: ${kinds.map((a) => `${names[a]} ${begun(a)}`).join(', ')}`);
console.log(`decisions ${tally[ActTally.DECISIONS]}; eaten ${r(tally[ActTally.KCAL] / 1000)} thousand kcal; plants ${r(plantKg)} kg, meat ${r(tally[ActTally.MEAT_KG])} kg, water ${r(tally[ActTally.WATER_KG])} kg; blows on persons ${tally[ActTally.BLOWS_ON_PERSONS]}, given ${tally[ActTally.GIVEN]}`);
