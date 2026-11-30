// Side work 10, food that can be held (2026-11-30, DESIGN.md §5.9): what founders do with portions of
// food, and what changes against `main`. A description, not an experiment: nothing here has a null model
// or a preregistered threshold, and nothing social is claimed.
//
//   node experiments/P4-held-food/held.ts [founders=100] [days=20] [seed=11]
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068), with the mind system
// wrapped: the wrapper runs the real mind unchanged and, around its acts, reads which body holds each food
// object, so a portion that passed from one body's hand to another's in a tick is counted, as taken if the
// receiver's act that tick was take and as given otherwise. It reads only; the run is the same run without
// it. It also runs on `main`, where nothing is food: the portions' counts are then 0.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { MIND_PARTS } from '../../src/sim/mind/mind.ts';
import { BODY_PARTS, DeathCause } from '../../src/sim/body/metabolism.ts';
import * as M from '../../src/sim/world/materials.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 20);
const seed = Number(args[2] ?? 11);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const isFood: (m: number) => boolean = (M as unknown as { isFoodMaterial?: (m: number) => boolean }).isFoodMaterial ?? (() => false);
const T = ActTally as unknown as Record<string, number | undefined>;

let given = 0;
let taken = 0;
let givenKg = 0;
let foodHeldTicks = 0;
const realMind = SIM_PIPELINE.find((s) => s.name === 'mind')!;
const watchedMind = defineSystem({
  name: realMind.name,
  every: realMind.every,
  declare: realMind.declare ?? undefined,
  init: realMind.init ?? undefined,
  create(sim) {
    const step = realMind.create(sim);
    const objects = sim.state.store(M.OBJECT_STORE);
    const agents = sim.state.agents;
    let before = new Uint32Array(0);
    return () => {
      const n = objects.highWater;
      if (before.length < n) before = new Uint32Array(n * 2);
      const holder0 = objects.column<Uint32Array>('holder').data;
      for (let o = 0; o < n; o++) before[o] = objects.alive.data[o] === 1 ? holder0[o] : 0;
      step();
      const holder = objects.column<Uint32Array>('holder').data;
      const material = objects.column<Uint8Array>('material').data;
      const mass = objects.column<Float32Array>('mass').data;
      const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      for (let o = 0; o < Math.min(n, objects.highWater); o++) {
        if (objects.alive.data[o] !== 1 || !isFood(material[o])) continue;
        if (holder[o] !== 0) foodHeldTicks++;
        if (before[o] === 0 || holder[o] === 0 || before[o] === holder[o]) continue;
        const r = agents.slotOf(holder[o]);
        if (r >= 0 && kind[r] === Act.TAKE) taken++;
        else {
          given++;
          givenKg += mass[o];
        }
      }
    };
  },
});
const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? watchedMind : s));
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
const causes = Object.entries(DeathCause)
  .filter(([, v]) => deaths[v] > 0)
  .map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`)
  .join(', ');
const at = (name: string) => (T[name] === undefined ? NaN : tally[T[name]!]);
const plantKg = PLANT_SPECIES.map((sp, s) => `${sp.name} ${tally[ActTally.PLANT_KG + s].toFixed(0)}`).join(', ');
console.log(`seed ${seed}, ${N} founders, ${DAYS} days, the Hadza's temperatures (${sec.toFixed(0)} s)`);
console.log(`alive by 5 days: ${alive.join(' ')}`);
console.log(`deaths: ${causes}`);
console.log(`kcal eaten ${tally[ActTally.KCAL].toFixed(0)}; plant kg ${plantKg}; meat kg ${tally[ActTally.MEAT_KG].toFixed(1)}; water kg ${tally[ActTally.WATER_KG].toFixed(0)}`);
console.log(
  `pick up begun ${tally[ActTally.BEGUN + Act.PICK_UP]}, done ${tally[ActTally.DONE + Act.PICK_UP]}, failed ${tally[ActTally.FAILED + Act.PICK_UP]}; consume begun ${tally[ActTally.BEGUN + Act.CONSUME]}; decisions ${tally[ActTally.DECISIONS]}`,
);
console.log(
  `portions made ${at('PORTIONS')}, kg gathered ${at('PORTION_KG').toFixed(1)}, kg eaten from portions ${at('PORTION_EATEN_KG').toFixed(1)}; food-held agent-ticks ${foodHeldTicks}`,
);
console.log(`food passed hand to hand: given ${given} (${givenKg.toFixed(2)} kg), taken ${taken}; all gives done ${tally[ActTally.GIVEN]}, takes won ${tally[ActTally.TAKES_WON]}`);
