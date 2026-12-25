// 4.5, Phase 4's checks that fit within one lifetime (2026-12-24, D-110; preregistration.md written and
// committed before this read a real run). One run of a condition on one seed: the real pipeline, or a null
// model with mechanisms left out, 100 founders in a 3 km disc in the Hadza's temperatures (as
// experiments/P4-persistence/persist.ts A, the founders' baseline), the recorder of DESIGN.md §8.4 read after
// every tick. Nothing in src/sim/ changes; the recorder only reads (tests/guardrails/observer-isolation.test.ts).
//
//   node experiments/P4-checks/checks.ts <seed> <T|G0|F0> [days=240]
//
//   T   the real pipeline
//   G0  C4-gives' null: the separation drive off, and both of 4.4d's dispositions left out
//       (`mindSystem(createMemory, { separation: false, sucklingPull: false, birthBond: false })`)
//   F0  C4-social-foraging's null: copying and vicarious learning off, and both of 4.4d's dispositions left out
//       (`mindSystem(createMemory, { copying: false, vicarious: false, sucklingPull: false, birthBond: false })`)
//
// Writes experiments/P4-checks/out/<cond>-<seed>.json (not committed; analyse.ts reads it) and prints a line.
// What it keeps: every food give with its candidates (bond, injury) and whether the preregistration's
// birth exclusion removes it from the tested statistic; each first performance of a foraging technique as a
// choice among those at risk (n at risk, how many exposed, whether the one who did it was); D1, D2 and D10's
// per-seed results; the living by day, births, and the state hash at the end.

import { mkdirSync, writeFileSync } from 'node:fs';
import { createRecorder, giveFlow, givesOf, pedigreeOf, sustainedDyads, techniqueDiffusion } from '../../src/analysis/index.ts';
import type { Records, Transfer } from '../../src/analysis/index.ts';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import type { MindOptions } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2] ?? 11);
const cond = process.argv[3] ?? 'T';
const DAYS = Number(process.argv[4] ?? 240);
const NULLS: Record<string, MindOptions> = {
  G0: { separation: false, sucklingPull: false, birthBond: false },
  F0: { copying: false, vicarious: false, sucklingPull: false, birthBond: false },
};
if (cond !== 'T' && !(cond in NULLS)) throw new Error(`no condition ${cond}`);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;

const pipeline = cond === 'T' ? SIM_PIPELINE : SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, NULLS[cond]) : s));
if (cond !== 'T' && !pipeline.some((s, i) => s !== SIM_PIPELINE[i])) throw new Error('the mind system was not replaced');

const t0 = performance.now();
const sim = createSim(config, pipeline);
const view = viewOf(sim);
const recorder = createRecorder();
for (let t = 0; t < DAYS * perDay; t++) {
  stepSim(sim, 1);
  recorder.afterTick(view);
}
const records = recorder.records;
const pedigree = pedigreeOf(view);
const seconds = (performance.now() - t0) / 1000;

// Births in the run: a mother's delivery at the child's first tick.
const born = new Map<number, { mother: number; tick: number }>();
if (pedigree) for (const r of pedigree.records.values()) if (r.motherId !== 0) born.set(r.id, { mother: r.motherId, tick: r.bornTick });
const deliveredAt = new Map<number, number>();
for (const b of born.values()) deliveredAt.set(b.mother, Math.min(deliveredAt.get(b.mother) ?? Infinity, b.tick));
// The preregistered exclusion, taken wide: a give from a woman who has delivered to any body born in the run
// before the give (every infant she could have seen in her window is among them).
const excluded = (t: Transfer): boolean => {
  const d = deliveredAt.get(t.from);
  const b = born.get(t.to);
  return d !== undefined && d <= t.tick && b !== undefined && b.tick <= t.tick;
};
const food = givesOf(records, true);
const kept = food.filter((t) => !excluded(t));
const tested: Records = { ...records, transfers: kept };
const d1 = giveFlow(tested, { pedigree });
const d10 = techniqueDiffusion(records);
const d2 = sustainedDyads(records, { pedigree });

const alive: number[] = [];
const lives = [...records.lives.values()];
for (let d = 0; d <= DAYS; d++) {
  const tick = Math.min(d * perDay, records.tick);
  alive.push(lives.filter((l) => l.first <= tick && tick <= l.last).length);
}
const inDyad = new Set<number>();
for (const y of d2.dyads) if (y.durations.some((n) => n >= 3)) (inDyad.add(y.a), inDyad.add(y.b));
const test = (x: { events: number; informative: number; statistic: number; p: number }) => ({ events: x.events, informative: x.informative, statistic: x.statistic, p: x.p });

const out = {
  seed,
  cond,
  days: DAYS,
  seconds,
  hash: hashSim(sim),
  alive,
  bodies: records.lives.size,
  births: [...born.entries()].map(([id, b]) => ({ id, mother: b.mother, tick: b.tick, last: records.lives.get(id)?.last ?? -1 })),
  transfers: {
    gives: records.transfers.filter((t) => t.how === 'give').length,
    foodGives: food.length,
    excluded: food.length - kept.length,
    toInfants: food.filter((t) => born.has(t.to)).length,
    takes: records.transfers.filter((t) => t.how === 'take').length,
    other: records.transfers.filter((t) => t.how === 'other').length,
  },
  gives: food.map((t) => ({ tick: t.tick, from: t.from, to: t.to, kg: t.kg, x: excluded(t), c: t.candidates.map((c) => [c.id, c.bond, c.injured ? 1 : 0]) })),
  d1: {
    gives: d1.gives,
    bond: test(d1.bond),
    injured: test(d1.injured),
    bondInjured: test(d1.bondInjured),
    kin: d1.kin ? test(d1.kin) : null,
    reciprocity: d1.reciprocity,
    inflowGini: d1.inflowGini,
  },
  d10: {
    techniques: d10.techniques,
    firsts: d10.firsts,
    exposedFirsts: d10.exposedFirsts,
    test: test(d10.test),
    // [at risk, of them exposed, the one who did it exposed (1) or not (0)]
    events: d10.events.map((e) => {
      let k = 0;
      for (let i = 0; i < e.values.length; i++) k += e.values[i];
      return [e.values.length, k, e.values[e.chosen]];
    }),
    watchTicks: records.watches.length,
    watchTicksWithWork: records.watches.filter((w) => w.technique !== 0).length,
    watchPairs: new Set(records.watches.map((w) => `${w.watcher}>${w.watched}`)).size,
  },
  d2: {
    dyads: d2.dyads.length,
    present: d2.dyads.filter((y) => y.durations.some((n) => n >= 3)).length,
    durations: d2.durations,
    meanDuration: d2.meanDuration,
    maxDuration: d2.maxDuration,
    sustainedDyadDays: d2.sustainedDyadDays,
    careDays: d2.careDays,
    inDyad: inDyad.size,
    fires: d2.fires,
  },
};

const dir = new URL('./out/', import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL(`${cond}-${seed}.json`, dir), JSON.stringify(out));
console.log(
  `${cond} seed ${seed}: ${seconds.toFixed(0)} s; alive at day 48 ${alive[Math.min(48, DAYS)]}, at day ${DAYS} ${alive[DAYS]}; births ${born.size}; ` +
    `food gives ${food.length} (excluded ${food.length - kept.length}), takes ${out.transfers.takes}; first performances ${d10.firsts}; ` +
    `watch ticks ${records.watches.length}; sustained dyads ${out.d2.present}; hash ${out.hash}`,
);
