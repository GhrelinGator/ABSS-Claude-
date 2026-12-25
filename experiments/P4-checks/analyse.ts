// 4.5: reads experiments/P4-checks/out/<cond>-<seed>.json for conditions T, G0 and F0 on seeds 11–18 and
// applies the rules of preregistration.md, in its order: each check's minimum first, then (only if met) the
// pooled test and the rank test against its null. Prints markdown (kept as logs/analysis.md).
//
//   node experiments/P4-checks/analyse.ts [seeds=11-18]

import { readFileSync } from 'node:fs';
import { choicePermutation, median, rankTest } from '../../src/analysis/index.ts';
import type { ChoiceEvent, ChoiceTest } from '../../src/analysis/index.ts';

const range = (process.argv[2] ?? '11-18').split('-').map(Number);
const SEEDS: number[] = [];
for (let s = range[0]; s <= (range[1] ?? range[0]); s++) SEEDS.push(s);
const ALPHA = 0.05;
const MIN_EVENTS = 20;

type Cand = [number, number, number];
interface Give {
  tick: number;
  from: number;
  to: number;
  kg: number;
  x: boolean;
  c: Cand[];
}
interface Test {
  events: number;
  informative: number;
  statistic: number;
  p: number;
}
interface Run {
  seed: number;
  cond: string;
  days: number;
  seconds: number;
  hash: string;
  alive: number[];
  bodies: number;
  births: { id: number; mother: number; tick: number; last: number }[];
  transfers: { gives: number; foodGives: number; excluded: number; toInfants: number; takes: number; other: number };
  gives: Give[];
  d1: { gives: number; bond: Test; injured: Test; bondInjured: Test; kin: Test | null; reciprocity: number; inflowGini: number };
  d10: { techniques: number; firsts: number; exposedFirsts: number; test: Test; events: [number, number, number][]; watchTicks: number; watchTicksWithWork: number; watchPairs: number };
  d2: { dyads: number; present: number; durations: number[]; meanDuration: number; maxDuration: number; sustainedDyadDays: number; careDays: number; inDyad: number; fires: boolean };
}

const load = (cond: string): Run[] => SEEDS.map((s) => JSON.parse(readFileSync(new URL(`./out/${cond}-${s}.json`, import.meta.url), 'utf8')) as Run);
const T = load('T');
const G0 = load('G0');
const F0 = load('F0');

const lines: string[] = [];
const say = (s = ''): void => void lines.push(s);
const f = (x: number, d = 3): string => (Number.isFinite(x) ? x.toFixed(d) : '–');
const pf = (p: number): string => (p < 0.0001 ? p.toExponential(1) : p.toFixed(4));
const effect = (t: Test): number => (t.informative > 0 ? t.statistic / t.informative : 0);

// Events for a give statistic, the receiver first (as the recorder keeps candidates).
const giveEvents = (runs: Run[], value: (c: Cand) => number): ChoiceEvent[] =>
  runs.flatMap((r) => r.gives.filter((g) => !g.x).map((g) => ({ chosen: 0, values: g.c.map(value) })));
const diffusionEvents = (runs: Run[]): ChoiceEvent[] =>
  runs.flatMap((r) =>
    r.d10.events.map(([n, k, v]) => {
      // n at risk, k of them exposed, the one who did it first among the k if v = 1, else first after them.
      const values = new Array<number>(n).fill(0);
      for (let i = 0; i < k; i++) values[i] = 1;
      return { chosen: v === 1 ? 0 : k, values };
    }),
  );

say('# 4.5 analysis: Phase 4\'s checks that fit within one lifetime');
say();
say(`Seeds ${SEEDS[0]}–${SEEDS[SEEDS.length - 1]}, ${T[0].days} days, 100 founders in a 3 km disc, the Hadza's temperatures. Conditions: T (the real pipeline), G0 (separation off, 4.4d's two dispositions left out), F0 (copying and vicarious learning off, the two dispositions left out). Rules as in \`preregistration.md\`; α = ${ALPHA} one-sided; minimum ${MIN_EVENTS} informative events a seed (median).`);
say();

say('## The runs');
say();
say('| cond | seed | s | alive d0 | d48 | d96 | d240 | bodies | births | gives (food) | excluded | to infants | takes | watch ticks | with work | first perf. | hash |');
say('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const runs of [T, G0, F0])
  for (const r of runs) {
    const a = (d: number): number => r.alive[Math.min(d, r.days)];
    say(`| ${r.cond} | ${r.seed} | ${r.seconds.toFixed(0)} | ${a(0)} | ${a(48)} | ${a(96)} | ${a(240)} | ${r.bodies} | ${r.births.length} | ${r.transfers.gives} (${r.transfers.foodGives}) | ${r.transfers.excluded} | ${r.transfers.toInfants} | ${r.transfers.takes} | ${r.d10.watchTicks} | ${r.d10.watchTicksWithWork} | ${r.d10.firsts} | ${r.hash.slice(0, 8)} |`);
  }
say();
for (const runs of [T, G0, F0]) {
  const sum = (g: (r: Run) => number): number => runs.reduce((s, r) => s + g(r), 0);
  say(`${runs[0].cond}: alive at day 48 ${sum((r) => r.alive[48])}, at day 96 ${sum((r) => r.alive[Math.min(96, r.days)])}; births ${sum((r) => r.births.length)} (living past a day: ${sum((r) => r.births.filter((b) => b.last - b.tick >= 144).length)}); food gives ${sum((r) => r.transfers.foodGives)}, of which excluded by the birth rule ${sum((r) => r.transfers.excluded)}; takes ${sum((r) => r.transfers.takes)}.`);
  say();
}

// ---- C4-gives -------------------------------------------------------------------------------------------
say('## C4-gives (D1): food along bonds and to the injured bonded');
say();
say('Per seed (gives kept after the birth exclusion; informative = two or more candidates whose values differ; effect = statistic ÷ informative, 0 with none):');
say();
say('| cond | seed | gives | cand./give | bond: inf. | stat. | effect | p | bond×inj.: inf. | stat. | effect | p | injured: inf. | p | reciprocity | inflow Gini |');
say('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const runs of [T, G0])
  for (const r of runs) {
    const kept = r.gives.filter((g) => !g.x);
    const cpg = kept.length ? kept.reduce((s, g) => s + g.c.length, 0) / kept.length : NaN;
    const b = r.d1.bond;
    const bi = r.d1.bondInjured;
    say(`| ${r.cond} | ${r.seed} | ${r.d1.gives} | ${f(cpg, 2)} | ${b.informative} | ${f(b.statistic)} | ${f(effect(b))} | ${pf(b.p)} | ${bi.informative} | ${f(bi.statistic)} | ${f(effect(bi))} | ${pf(bi.p)} | ${r.d1.injured.informative} | ${pf(r.d1.injured.p)} | ${f(r.d1.reciprocity, 2)} | ${f(r.d1.inflowGini, 2)} |`);
  }
say();
const giveCheck = (name: string, key: 'bond' | 'bondInjured', value: (c: Cand) => number, seedOffset: number): void => {
  const inf = T.map((r) => r.d1[key].informative);
  const med = median(inf);
  say(`**${name}.** Minimum: median informative gives a seed in T ${f(med, 1)} (seeds: ${inf.join(', ')}), against ${MIN_EVENTS}.`);
  const pooledT = choicePermutation(giveEvents(T, value), 10_000, 1 + seedOffset);
  const pooledG = choicePermutation(giveEvents(G0, value), 10_000, 1 + seedOffset);
  const line = (c: string, t: ChoiceTest): string => `${c} pooled: ${t.events} gives, ${t.informative} informative, statistic ${f(t.statistic)}, p ${pf(t.p)}`;
  if (med < MIN_EVENTS) {
    say(`**Not testable at this size.** (Reported, not tested: ${line('T', pooledT)}; ${line('G0', pooledG)}.)`);
  } else {
    const rank = rankTest(T.map((r) => effect(r.d1[key])), G0.map((r) => effect(r.d1[key])));
    const one = pooledT.statistic > 0 && pooledT.p < ALPHA;
    const two = rank.p < ALPHA;
    say(`(1) ${line('T', pooledT)}: ${one ? 'met' : 'not met'}. (${line('G0', pooledG)}.)`);
    say(`(2) Effects T against G0: mean ${f(rank.meanA)} against ${f(rank.meanB)}, U ${rank.u}, p ${pf(rank.p)}: ${two ? 'met' : 'not met'}.`);
    say(one && two ? '**Present by the preregistered rule; a claim, held for the owner.**' : '**Not present by the preregistered rule.**');
  }
  say();
};
giveCheck('Along bonds', 'bond', (c) => c[1], 0);
giveCheck('To the injured bonded (bond × injured)', 'bondInjured', (c) => (c[2] ? c[1] : 0), 2);
{
  const pi = choicePermutation(giveEvents(T, (c) => c[2]), 10_000, 2);
  say(`Reported, not tested: to the injured (T pooled) ${pi.informative} informative of ${pi.events}, statistic ${f(pi.statistic)}, p ${pf(pi.p)}. Kin bias by the genealogy: ${T.map((r) => (r.d1.kin ? r.d1.kin.informative : 0)).reduce((a, b) => a + b, 0)} informative gives over all seeds of T.`);
  say();
}

// ---- C4-social-foraging (a) ------------------------------------------------------------------------------
say('## C4-social-foraging (a) (D10): first performances follow who watched');
say();
say('| cond | seed | techniques | first perf. | exposed firsts | informative | stat. | effect | p | watch pairs |');
say('|---|---|---|---|---|---|---|---|---|---|');
for (const runs of [T, F0])
  for (const r of runs) {
    const t = r.d10.test;
    say(`| ${r.cond} | ${r.seed} | ${r.d10.techniques} | ${r.d10.firsts} | ${r.d10.exposedFirsts} | ${t.informative} | ${f(t.statistic)} | ${f(effect(t))} | ${pf(t.p)} | ${r.d10.watchPairs} |`);
  }
say();
{
  const inf = T.map((r) => r.d10.test.informative);
  const med = median(inf);
  say(`**Minimum:** median informative first performances a seed in T ${f(med, 1)} (seeds: ${inf.join(', ')}), against ${MIN_EVENTS}.`);
  const pooledT = choicePermutation(diffusionEvents(T), 10_000, 1);
  const pooledF = choicePermutation(diffusionEvents(F0), 10_000, 1);
  const line = (c: string, t: ChoiceTest): string => `${c} pooled: ${t.events} first performances, ${t.informative} informative, statistic ${f(t.statistic)}, p ${pf(t.p)}`;
  if (med < MIN_EVENTS) {
    say(`**Not testable at this size.** (Reported, not tested: ${line('T', pooledT)}; ${line('F0', pooledF)}.)`);
  } else {
    const rank = rankTest(T.map((r) => effect(r.d10.test)), F0.map((r) => effect(r.d10.test)));
    const one = pooledT.statistic > 0 && pooledT.p < ALPHA;
    const two = rank.p < ALPHA;
    say(`(1) ${line('T', pooledT)}: ${one ? 'met' : 'not met'}. (${line('F0', pooledF)}.)`);
    say(`(2) Effects T against F0: mean ${f(rank.meanA)} against ${f(rank.meanB)}, U ${rank.u}, p ${pf(rank.p)}: ${two ? 'met' : 'not met'}.`);
    say(one && two ? '**Present by the preregistered rule; a claim, held for the owner.**' : '**Not present by the preregistered rule.**');
  }
  say();
}

// ---- C4-dyads --------------------------------------------------------------------------------------------
say('## C4-dyads (D2): sustained dyads and child cost');
say();
say('| cond | seed | dyads (≥1 day) | present (run ≥ 3 days) | persons in one | sustained dyad-days | longest run | mean run | shared-care days |');
say('|---|---|---|---|---|---|---|---|---|');
for (const runs of [T, G0, F0])
  for (const r of runs) say(`| ${r.cond} | ${r.seed} | ${r.d2.dyads} | ${r.d2.present} | ${r.d2.inDyad} | ${r.d2.sustainedDyadDays} | ${r.d2.maxDuration} | ${f(r.d2.meanDuration, 2)} | ${r.d2.careDays} |`);
say();
{
  const care = T.filter((r) => r.d2.careDays > 0).length;
  const present = T.filter((r) => r.d2.present > 0).length;
  const half = Math.ceil(SEEDS.length / 2);
  say(`**Precondition:** seeds of T with a shared-care day ${care} of ${SEEDS.length}, with a sustained dyad ${present} of ${SEEDS.length}; each needs ${half}. ${care >= half && present >= half ? 'Met: the cheap-children arm is due (preregistration.md).' : '**Not testable at this size**; the cheap-children arm is not run.'}`);
  say();
}

say('## Not testable at this size (by the owner\'s answer to Q24, D-110)');
say();
say('C4-social-foraging (b), offspring of skilled foragers against orphans; C4-westermarck, the co-reared aversion over five generations: both need children who grow up, and no child lives past its first days.');
console.log(lines.join('\n'));
