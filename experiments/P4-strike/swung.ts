// Side work 12, the strike curve by mass (2026-11-30, DESIGN.md §5.8.4, §4.9.3): what founders swing, at
// what, and how hard. A diagnostic, not an experiment (docs/GUARDRAILS.md §4, step 4: measure each link).
//
//   node experiments/P4-strike/swung.ts [founders=100] [days=20] [seed=11]
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068), with the mind system
// wrapped: the wrapper runs the real mind unchanged and, after its acts, reads for every body whose act is
// strike or manipulate the seconds that act worked in this tick (`actWorkS`), and the things in its hands:
// material, mass and length. Blows in the tick are the seconds worked ÷ ACTS.blowS (rubbing two pieces of
// wood is not a blow and is left out). A blow's energy is read from acts' own door (`blowEnergyJ`), so it
// follows the code. Nothing is written: the run is the same run as bench/founders.ts's with these settings.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import * as ACTS_MODULE from '../../src/sim/mind/acts.ts';
import { ACT_COLUMNS, ACTS, Act } from '../../src/sim/mind/acts.ts';
import { HELD_COLUMN, PerceptSource } from '../../src/sim/mind/perception.ts';
import { INJURY_COLUMNS } from '../../src/sim/body/injury.ts';
import { Material, OBJECT_STORE } from '../../src/sim/world/materials.ts';
import { strength } from '../../src/sim/body/fitness.ts';
import { strengthAtAge } from '../../src/sim/body/lifecourse.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 20);
const seed = Number(args[2] ?? 11);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perYear = ticksPerYear(config);
const perDay = config.time.ticksPerDay;

/** acts' own door where it exists (since T-030); on `main` before it, 3.3's formula (T-028). */
const blowEnergyJ: (kg: number, lengthM: number, material: number, onHeld: boolean) => number =
  (ACTS_MODULE as unknown as Record<string, unknown>).blowEnergyJ !== undefined
    ? ((ACTS_MODULE as unknown as Record<string, unknown>).blowEnergyJ as (kg: number, l: number, m: number, h: boolean) => number)
    : (kg) => Math.min(0.5 * kg * ACTS.blowMs * ACTS.blowMs, ACTS.blowMostJ);

const TARGETS = ['person', 'animal', 'thing', 'in hand'] as const;
type Target = (typeof TARGETS)[number];
interface Swing {
  target: Target;
  blows: number;
  material: number;
  kg: number;
  lengthM: number;
  j: number; // a blow's energy before the edge, J (acts' door)
  strength: number;
}
const swings: Swing[] = [];

const realMind = SIM_PIPELINE.find((s) => s.name === 'mind')!;
const watchedMind = defineSystem({
  name: realMind.name,
  every: realMind.every,
  declare: realMind.declare ?? undefined,
  init: realMind.init ?? undefined,
  create(sim) {
    const step = realMind.create(sim);
    const agents = sim.state.agents;
    const objects = sim.state.store(OBJECT_STORE);
    let workBefore = new Float64Array(0);
    let startBefore = new Float64Array(0);
    return () => {
      const workS0 = agents.column<Float64Array>(ACT_COLUMNS.actWorkS.name).data;
      const start0 = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
      if (workBefore.length < workS0.length) {
        workBefore = new Float64Array(workS0.length);
        startBefore = new Float64Array(workS0.length);
      }
      workBefore.set(workS0.subarray(0, workBefore.length));
      startBefore.set(start0.subarray(0, startBefore.length));
      step();
      const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      const source = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
      const workS = agents.column<Float64Array>(ACT_COLUMNS.actWorkS.name).data;
      const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
      const held = agents.column<Uint32Array>(HELD_COLUMN).data;
      const lean = agents.column<Float64Array>(BODY_COLUMNS.leanKg.name).data;
      const born = agents.column<Float64Array>(BODY_COLUMNS.born.name).data;
      const strain = agents.column<Float64Array>(INJURY_COLUMNS.strain.name).data;
      const mass = objects.column<Float32Array>('mass').data;
      const length = objects.column<Float32Array>('length').data;
      const material = objects.column<Uint8Array>('material').data;
      const tick = sim.state.tick;
      for (let s = 0; s < agents.highWater; s++) {
        if (!agents.isAlive(s)) continue;
        const k = kind[s];
        if (k !== Act.STRIKE && k !== Act.MANIPULATE) continue;
        const same = s < startBefore.length && start[s] === startBefore[s];
        const worked = workS[s] - (same ? workBefore[s] : 0);
        if (!(worked > 0)) continue;
        // What a strike swings is the first thing held, in either hand (acts' `heldBy`).
        const h0 = objects.slotOf(held[s * ACTS.hands]);
        const o = h0 >= 0 ? h0 : objects.slotOf(held[s * ACTS.hands + 1]);
        if (o < 0) continue;
        if (k === Act.MANIPULATE) {
          const o2 = objects.slotOf(held[s * ACTS.hands + 1]);
          if (o2 >= 0 && material[o] === Material.WOOD && material[o2] === Material.WOOD) continue; // rubbing
        }
        const target: Target = k === Act.MANIPULATE ? 'in hand' : source[s] === PerceptSource.AGENT ? 'person' : source[s] === PerceptSource.ANIMAL ? 'animal' : 'thing';
        const st = strength(lean[s], strain[s]) * strengthAtAge((tick - born[s]) / perYear);
        swings.push({
          target, blows: Math.round(worked / ACTS.blowS), material: material[o], kg: mass[o], lengthM: length[o],
          j: blowEnergyJ(mass[o], length[o], material[o], k === Act.MANIPULATE) * st, strength: st,
        });
      }
    };
  },
});

const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? watchedMind : s));
const sim = createSim(config, pipeline);
const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const t0 = performance.now();
stepSim(sim, DAYS * perDay);
const seconds = (performance.now() - t0) / 1000;

const q = (xs: number[], p: number): number => {
  const a = xs.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  if (a.length === 0) return NaN;
  return a[Math.min(a.length - 1, Math.floor(p * a.length))];
};
const f = (x: number, d = 1): string => (Number.isFinite(x) ? x.toFixed(d) : '–');
const quart = (xs: number[], d = 1): string =>
  `${f(q(xs, 0.1), d)} / ${f(q(xs, 0.25), d)} / ${f(q(xs, 0.5), d)} / ${f(q(xs, 0.75), d)} / ${f(q(xs, 0.9), d)} (max ${f(q(xs, 1), d)}, n ${xs.filter(Number.isFinite).length})`;
const matName = (m: number): string => Object.entries(Material).find(([, v]) => v === m)?.[0].toLowerCase() ?? `#${m}`;
/** Every blow as its own entry. */
const each = (xs: Swing[]): Swing[] => xs.flatMap((x) => Array.from({ length: Math.max(1, x.blows) }, () => x));

console.log(`things swung: ${N} founders, ${DAYS} days, seed ${seed}, the Hadza's temperatures (${seconds.toFixed(0)} s)`);
console.log(`alive at day ${DAYS}: ${N - [...deaths].reduce((a, b) => a + b, 0)} of ${N}`);
console.log(`deaths by cause: ${Object.entries(DeathCause).filter(([, v]) => deaths[v] > 0).map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`).join(', ')}`);
console.log('per blow (10th / 25th / median / 75th / 90th percentile):');
for (const t of TARGETS) {
  const b = each(swings.filter((s) => s.target === t));
  if (b.length === 0) continue;
  console.log(`  at ${t}: ${b.length} blows`);
  console.log(`    kg:        ${quart(b.map((s) => s.kg), 2)}`);
  console.log(`    J a blow:  ${quart(b.map((s) => s.j))}`);
  const mats = new Map<string, number>();
  for (const s of b) mats.set(matName(s.material), (mats.get(matName(s.material)) ?? 0) + 1);
  console.log(`    material:  ${[...mats].sort((x, y) => y[1] - x[1]).map(([m, n]) => `${m} ${n}`).join(', ')}`);
  const heavy = b.filter((s) => s.kg >= 2);
  if (heavy.length > 0) {
    const hm = new Map<string, number>();
    for (const s of heavy) hm.set(matName(s.material), (hm.get(matName(s.material)) ?? 0) + 1);
    console.log(`    of 2 kg or more: ${heavy.length} blows (${[...hm].map(([m, n]) => `${m} ${n}`).join(', ')}); length m ${quart(heavy.map((s) => s.lengthM), 2)}; J ${quart(heavy.map((s) => s.j))}`);
  }
}
