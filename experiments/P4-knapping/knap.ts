// Side work 14, knapping's blow and §2.15's flaking (2026-11-30, DESIGN.md §2.15, §5.8.11 item 5): what
// founders knap, how hard, and what breaks off. A diagnostic, not an experiment (docs/GUARDRAILS.md §4,
// step 4: measure each link).
//
//   node experiments/P4-knapping/knap.ts [founders=100] [days=20] [seed=11]
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068), with the mind system wrapped:
// the wrapper runs the real mind unchanged and, after its acts, reads
//   - for every body whose act is manipulate with two things held that are not both wood (a blow on a thing
//     held in the other hand: knapping), the seconds that act worked in this tick (`actWorkS`) ÷ ACTS.blowS as
//     its blows, what each hand holds (material, mass) and a blow's energy from acts' own door;
//   - full swings (strike) at a lying piece where the pair throws hot sparks (iron sulfide and stone as hard), and which of the two was going on
//     in a tick in which acts lit a fire;
//   - every object that came into being during the mind's step (an id at or past the store's `nextId` before
//     it) and lies on the ground, not food: a piece broken off by a blow (flake, shard or split), with its
//     material, mass and edge. Pieces taken up from a cell are in a hand when the step ends, portions are food.
// Nothing is written: the run is the same run as bench/founders.ts's with these settings.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, ACTS, Act, ActTally, blowEnergyJ } from '../../src/sim/mind/acts.ts';
import { HELD_COLUMN, PerceptSource } from '../../src/sim/mind/perception.ts';
import { MIND_PARTS } from '../../src/sim/mind/mind.ts';
import { INJURY_COLUMNS } from '../../src/sim/body/injury.ts';
import { Material, OBJECT_STORE, isFoodMaterial } from '../../src/sim/world/materials.ts';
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

interface Knap {
  blows: number;
  hammer: number;
  hammerKg: number;
  struck: number;
  struckKg: number;
  j: number;
}
interface Piece {
  material: number;
  kg: number;
  edge: number;
}
const knaps: Knap[] = [];
const pieces: Piece[] = [];
/** Blows of harder stone on iron sulfide by a full swing at a lying piece (strike), and fires lit in ticks with only knapping or only striking on it. */
let swingSparkBlows = 0;
const firesBy = { knap: 0, swing: 0, both: 0, neither: 0 };
let tallyRef: Float64Array | null = null;
/** A pair that throws hot sparks (§2.15): iron sulfide and anything within a point of its hardness or harder (flint, quartzite, granite, iron sulfide). */
const HARDER = (m: number): boolean => m === Material.FLINT || m === Material.QUARTZITE || m === Material.GRANITE || m === Material.PYRITE;
const SPARKS = (a: number, b: number): boolean => (a === Material.PYRITE && HARDER(b)) || (b === Material.PYRITE && HARDER(a));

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
      const firstNew = objects.nextId;
      if (tallyRef === null) tallyRef = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
      const firesBefore = tallyRef[ActTally.FIRES_LIT];
      step();
      let knapOnPyrite = false;
      let swingOnPyrite = false;
      const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      const workS = agents.column<Float64Array>(ACT_COLUMNS.actWorkS.name).data;
      const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
      const held = agents.column<Uint32Array>(HELD_COLUMN).data;
      const lean = agents.column<Float64Array>(BODY_COLUMNS.leanKg.name).data;
      const born = agents.column<Float64Array>(BODY_COLUMNS.born.name).data;
      const strain = agents.column<Float64Array>(INJURY_COLUMNS.strain.name).data;
      const mass = objects.column<Float32Array>('mass').data;
      const length = objects.column<Float32Array>('length').data;
      const material = objects.column<Uint8Array>('material').data;
      const edge = objects.column<Float32Array>('edge').data;
      const holder = objects.column<Uint32Array>('holder').data;
      const tick = sim.state.tick;
      const ref = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
      const source = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
      for (let s = 0; s < agents.highWater; s++) {
        if (!agents.isAlive(s) || (kind[s] !== Act.MANIPULATE && kind[s] !== Act.STRIKE)) continue;
        if (kind[s] === Act.STRIKE) {
          if (source[s] !== PerceptSource.OBJECT) continue;
          const same = s < startBefore.length && start[s] === startBefore[s];
          const worked = workS[s] - (same ? workBefore[s] : 0);
          // What a strike swings is the first thing held, in either hand (acts' `heldBy`).
          const h0 = objects.slotOf(held[s * ACTS.hands]);
          const a = h0 >= 0 ? h0 : objects.slotOf(held[s * ACTS.hands + 1]);
          const t = objects.slotOf(ref[s]);
          if (worked > 0 && a >= 0 && t >= 0 && SPARKS(material[a], material[t])) {
            swingSparkBlows += Math.round(worked / ACTS.blowS);
            swingOnPyrite = true;
          }
          continue;
        }
        const same = s < startBefore.length && start[s] === startBefore[s];
        const worked = workS[s] - (same ? workBefore[s] : 0);
        if (!(worked > 0)) continue;
        const a = objects.slotOf(held[s * ACTS.hands]);
        const b = objects.slotOf(held[s * ACTS.hands + 1]);
        if (a < 0 || b < 0) continue;
        if (material[a] === Material.WOOD && material[b] === Material.WOOD) continue; // rubbing
        const st = strength(lean[s], strain[s]) * strengthAtAge((tick - born[s]) / perYear);
        if (SPARKS(material[a], material[b])) knapOnPyrite = true;
        knaps.push({
          blows: Math.round(worked / ACTS.blowS), hammer: material[a], hammerKg: mass[a], struck: material[b], struckKg: mass[b],
          j: blowEnergyJ(mass[a], length[a], material[a], true) * st,
        });
      }
      const lit = tallyRef[ActTally.FIRES_LIT] - firesBefore;
      if (lit > 0) firesBy[knapOnPyrite && swingOnPyrite ? 'both' : knapOnPyrite ? 'knap' : swingOnPyrite ? 'swing' : 'neither'] += lit;
      for (let o = 0; o < objects.highWater; o++) {
        if (!objects.isAlive(o) || objects.id.data[o] < firstNew || holder[o] !== 0 || isFoodMaterial(material[o])) continue;
        pieces.push({ material: material[o], kg: mass[o], edge: edge[o] });
      }
    };
  },
});

const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? watchedMind : s));
const sim = createSim(config, pipeline);
const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const tally = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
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
  `${f(q(xs, 0.1), d)} / ${f(q(xs, 0.25), d)} / ${f(q(xs, 0.5), d)} / ${f(q(xs, 0.75), d)} / ${f(q(xs, 0.9), d)} (n ${xs.filter(Number.isFinite).length})`;
const matName = (m: number): string => Object.entries(Material).find(([, v]) => v === m)?.[0].toLowerCase() ?? `#${m}`;
const each = <T extends { blows: number }>(xs: T[]): T[] => xs.flatMap((x) => Array.from({ length: Math.max(0, x.blows) }, () => x));
const STONE = (m: number): boolean => m !== Material.WOOD && m !== Material.HIDE && !isFoodMaterial(m);
const SPARKING = (k: Knap): boolean => SPARKS(k.hammer, k.struck);

console.log(`knapping: ${N} founders, ${DAYS} days, seed ${seed}, the Hadza's temperatures (${seconds.toFixed(0)} s)`);
console.log(`alive at day ${DAYS}: ${N - [...deaths].reduce((a, b) => a + b, 0)} of ${N}`);
console.log(`deaths by cause: ${Object.entries(DeathCause).filter(([, v]) => deaths[v] > 0).map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`).join(', ')}`);
console.log(
  `acts: manipulate begun ${tally[ActTally.BEGUN + Act.MANIPULATE]}, strike begun ${tally[ActTally.BEGUN + Act.STRIKE]}; ` +
    `pieces ${tally[ActTally.PIECES]}, embers ${tally[ActTally.EMBERS]}, fires lit ${tally[ActTally.FIRES_LIT]}; meat ${f(tally[ActTally.MEAT_KG])} kg`,
);
const blows = each(knaps);
const stoneOnStone = blows.filter((k) => STONE(k.hammer) && STONE(k.struck));
console.log(`knapping blows (a thing struck on one held in the other hand, not wood on wood): ${blows.length}; stone on stone ${stoneOnStone.length}`);
console.log(`  per blow (10th / 25th / median / 75th / 90th percentile):`);
console.log(`    hammer kg:  ${quart(blows.map((k) => k.hammerKg), 2)}`);
console.log(`    struck kg:  ${quart(blows.map((k) => k.struckKg), 2)}`);
console.log(`    J a blow:   ${quart(blows.map((k) => k.j), 2)}`);
const pairs = new Map<string, number>();
for (const k of blows) {
  const key = `${matName(k.hammer)} on ${matName(k.struck)}`;
  pairs.set(key, (pairs.get(key) ?? 0) + 1);
}
console.log(`  pairs: ${[...pairs].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([m, n]) => `${m} ${n}`).join(', ')}`);
console.log(`  of a sparking pair (iron sulfide and stone as hard): ${blows.filter(SPARKING).length} blows, J ${quart(blows.filter(SPARKING).map((k) => k.j), 2)}`);
console.log(`full swings of a sparking pair (iron sulfide and stone as hard), one lying: ${swingSparkBlows} blows; fires lit in ticks with knapping on it ${firesBy.knap}, swinging at it ${firesBy.swing}, both ${firesBy.both}, neither ${firesBy.neither}`);
console.log(`pieces broken off by blows, lying (any act): ${pieces.length}`);
const byMat = new Map<string, Piece[]>();
for (const p of pieces) {
  const m = matName(p.material);
  if (!byMat.has(m)) byMat.set(m, []);
  byMat.get(m)!.push(p);
}
for (const [m, ps] of [...byMat].sort((x, y) => y[1].length - x[1].length)) {
  console.log(`  ${m}: ${ps.length}, keen (edge >= ${ACTS.cuttingEdge}) ${ps.filter((p) => p.edge >= ACTS.cuttingEdge).length}; g ${quart(ps.map((p) => p.kg * 1000), 0)}`);
}
