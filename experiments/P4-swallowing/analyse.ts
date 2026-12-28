// 4.4n: reads out/*.json written by swallow.ts and writes logs/<name>.md: arm P against another. Read-only.
//
//   node experiments/P4-swallowing/analyse.ts [name=analysis] [against=P0]

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

interface Run {
  seed: number;
  arm: 'P' | 'P0' | 'T' | 'W';
  die: number;
  alives: number[];
  deaths: number[];
  fates: Record<string, number[]>;
  beside: { water: number[][]; food: number[][] };
  began: { thirst: number[]; hunger: number[] };
  had: number;
  everDrank: number;
  passed: number[];
  meals: number;
  toxicMeals: number;
  hungryMeals?: number[];
  decisions?: number;
  awake?: number;
  founderDays: number;
  kcal: number;
  waterKg: number;
}

const here = new URL('.', import.meta.url).pathname;
const Q = process.argv[3] ?? 'P0';
const WHAT: Record<string, string> = { P0: '`swallowingPull: false`', T: 'by script, the pull within 0.4 m (4.4n as first merged)', W: 'by script, the pull toward plants that show no food too' };
/** At hand, as swallow.ts counted it: within reach, 2 m; the second batch, before 4.4p, counted 0.4 m (its analyses are in logs/). */
const AT_HAND = 'within reach (2 m)';
const runs = readdirSync(`${here}out`).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8')) as Run);
const seeds = [...new Set(runs.map((r) => r.seed))].sort((a, b) => a - b);
const dice = [...new Set(runs.map((r) => r.die))].sort((a, b) => a - b);
const of = (arm: string, seed?: number) => runs.filter((r) => r.arm === arm && (seed === undefined || r.seed === seed));
const sum = (l: readonly Run[], f: (r: Run) => number) => l.reduce((a, r) => a + f(r), 0);
for (const s of seeds) if (of('P', s).length !== dice.length || of(Q, s).length !== dice.length) throw new Error(`seed ${s} is not whole`);

/** Exact two-sided sign-flip test on paired differences, one a seed. */
function signFlip(d: number[]): number {
  const n = d.length;
  const obs = Math.abs(d.reduce((a, b) => a + b, 0));
  let hit = 0;
  for (let m = 0; m < 1 << n; m++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += m & (1 << i) ? -d[i] : d[i];
    if (Math.abs(s) >= obs - 1e-9) hit++;
  }
  return hit / (1 << n);
}

const lines = [
  `# 4.4n in founders' lives: seeds ${seeds.join(', ')}, throws ${dice.join(', ')}, 100 founders, ${runs[0].alives.length} days`,
  '',
  `Written by \`analyse.ts\` from \`out/\` (${of('P').length} runs of P, as built; ${of(Q).length} of ${Q}, ${WHAT[Q]}). In need: a felt thirst or hunger of 1/3 or more. At hand: ${AT_HAND}. p: an exact two-sided sign-flip over the seeds, each seed's throws pooled.`,
  '',
  '## 1. In need, with the thing at hand: is it taken?',
  '',
  `| choices | P | ${Q} | P ÷ ${Q} | seeds higher in P | p |`,
  '|---|---|---|---|---|---|',
];
function share(name: string, top: (r: Run) => number, bottom: (r: Run) => number): void {
  const d: number[] = [];
  let left = 0;
  for (const s of seeds) {
    const [a, b] = [of('P', s), of(Q, s)];
    const [na, nb] = [sum(a, bottom), sum(b, bottom)];
    if (na === 0 || nb === 0) left++;
    else d.push(sum(a, top) / na - sum(b, top) / nb);
  }
  const [ta, na, tb, nb] = [sum(of('P'), top), sum(of('P'), bottom), sum(of(Q), top), sum(of(Q), bottom)];
  const pct = (x: number, n: number) => `${x} of ${n} = **${((100 * x) / Math.max(1, n)).toFixed(1)}%**`;
  lines.push(`| ${name} | ${pct(ta, na)} | ${pct(tb, nb)} | ${(ta / na / (tb / nb)).toFixed(1)} | ${d.filter((x) => x > 0).length} of ${d.length}${left ? ` (${left} left out: none in one arm)` : ''} | ${signFlip(d).toFixed(4)} |`);
}
share('thirsty, water at hand, never yet drunk in thirst', (r) => r.beside.water[0][1], (r) => r.beside.water[0][0]);
share('thirsty, water at hand, has drunk in thirst', (r) => r.beside.water[1][1], (r) => r.beside.water[1][0]);
share('hungry, food in sight at hand, never yet eaten in hunger', (r) => r.beside.food[0][1], (r) => r.beside.food[0][0]);
share('hungry, food in sight at hand, has eaten in hunger', (r) => r.beside.food[1][1], (r) => r.beside.food[1][0]);
share('founders ever thirsty with water at hand that ever drank then', (r) => r.everDrank, (r) => r.had);
share('meals begun in need that were of a poisonous plant', (r) => r.toxicMeals, (r) => r.meals);
if (runs.every((r) => r.hungryMeals !== undefined)) {
  share('meals begun in hunger that were over in one tick, with nothing eaten', (r) => r.hungryMeals![1], (r) => r.hungryMeals![0]);
  share('decisions an awake tick', (r) => r.decisions!, (r) => r.awake!);
}
const passed = (arm: string) => {
  const l = of(arm).flatMap((r) => r.passed).sort((a, b) => a - b);
  return `${l.length} founders let water pass before their first drink in thirst, ${l.length ? `a median ${l[l.length >> 1]} times, at most ${l.at(-1)}` : ''}`;
};
lines.push('', `P: ${passed('P')}. ${Q}: ${passed(Q)}.`, '', '## 2. Lives', '', `| over ${of('P').length * 100} founders an arm | P | ${Q} | P − ${Q} | seeds higher in P | p |`, '|---|---|---|---|---|---|');
function lives(name: string, f: (r: Run) => number): void {
  const d = seeds.map((s) => sum(of('P', s), f) - sum(of(Q, s), f));
  const [a, b] = [sum(of('P'), f), sum(of(Q), f)];
  lines.push(`| ${name} | ${a} | ${b} | ${a - b} | ${d.filter((x) => x > 0).length} up, ${d.filter((x) => x < 0).length} down | ${signFlip(d).toFixed(4)} |`);
}
lives('dead of thirst, that had had water at hand in need and never drank', (r) => r.fates[2]?.[2] ?? 0);
lives('dead of thirst, that never had water at hand in need', (r) => (r.fates[2]?.[0] ?? 0) - (r.fates[2]?.[1] ?? 0));
for (const [i, name] of [[2, 'thirst'], [1, 'starvation'], [10, 'poison'], [11, 'animals'], [12, 'blows'], [4, 'cold'], [6, 'infection']] as const) lives(`deaths by ${name}`, (r) => r.deaths[i]);
for (const day of [10, 20, 30, 48]) lives(`alive at day ${day}`, (r) => r.alives[day - 1]);
for (const d of dice) lines.push(`| alive at day 48, throw ${d} | ${sum(of('P').filter((r) => r.die === d), (r) => r.alives[47])} | ${sum(of(Q).filter((r) => r.die === d), (r) => r.alives[47])} | | | |`);
function rate(name: string, f: (r: Run) => number, digits: number): void {
  const a = (l: readonly Run[]) => sum(l, f) / sum(l, (r) => r.founderDays);
  const d = seeds.map((s) => a(of('P', s)) - a(of(Q, s)));
  lines.push(`| ${name} a living founder-day | ${a(of('P')).toFixed(digits)} | ${a(of(Q)).toFixed(digits)} | ${(a(of('P')) - a(of(Q))).toFixed(digits)} | ${d.filter((x) => x > 0).length} up, ${d.filter((x) => x < 0).length} down | ${signFlip(d).toFixed(4)} |`);
}
rate('kcal eaten', (r) => r.kcal, 0);
rate('kg of water drunk', (r) => r.waterKg, 2);
mkdirSync(`${here}logs`, { recursive: true });
writeFileSync(`${here}logs/${process.argv[2] ?? 'analysis'}.md`, `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
