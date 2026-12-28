// 4.4m: reads out/*.json written by need.ts and writes logs/analysis.md. Read-only.
//
//   node experiments/P4-need-context/analyse.ts

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

interface Run {
  seed: number;
  arm: 'N' | 'N0';
  die: number;
  alive: number;
  deaths: number[];
  choices: number[];
  offered: number[];
  taken: number[];
  met: number;
  metOffered: number[][];
  metTaken: number[][];
  fed: number;
  fedOffered: number[][];
  fedTaken: number[][];
  eatenKcal: number;
  mealsTold: number[][];
  drinksTold: number[][];
  drinks: { n: number; at: number; eased: number; deep: number; deepEased: number };
  founderDays: number;
  waterKg: number;
  held: number;
  compounds: number;
}

const here = new URL('.', import.meta.url).pathname;
const runs = readdirSync(`${here}out`)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8')) as Run);
const seeds = [...new Set(runs.map((r) => r.seed))].sort((a, b) => a - b);
const dice = [...new Set(runs.map((r) => r.die))].sort((a, b) => a - b);
const of = (arm: string, seed?: number) => runs.filter((r) => r.arm === arm && (seed === undefined || r.seed === seed));
const sum = (l: readonly Run[], f: (r: Run) => number) => l.reduce((a, r) => a + f(r), 0);
const lines: string[] = [];
const out = (s = '') => lines.push(s);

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

/** Two arms' pooled shares, a seed at a time and over all; seeds with nothing to count in either arm are left out. */
function share(name: string, top: (r: Run) => number, bottom: (r: Run) => number): void {
  const d: number[] = [];
  let left = 0;
  for (const s of seeds) {
    const a = of('N', s);
    const b = of('N0', s);
    const na = sum(a, bottom);
    const nb = sum(b, bottom);
    if (na === 0 || nb === 0) {
      left++;
      continue;
    }
    d.push(sum(a, top) / na - sum(b, top) / nb);
  }
  const [ta, na, tb, nb] = [sum(of('N'), top), sum(of('N'), bottom), sum(of('N0'), top), sum(of('N0'), bottom)];
  const pct = (x: number, n: number) => `${((100 * x) / n).toFixed(2)}%`;
  out(
    `| ${name} | ${ta} of ${na} = **${pct(ta, na)}** | ${tb} of ${nb} = **${pct(tb, nb)}** | ${(ta / na / (tb / nb)).toFixed(2)} | ${d.filter((x) => x > 0).length} of ${d.length}${left ? ` (${left} seeds left out)` : ''} | ${signFlip(d).toFixed(4)} |`,
  );
}

/** What was expected of a meal against what it brought, from the sums need.ts keeps: how many, the means, the mean miss, the correlation. */
function told(l: readonly Run[], what: 'mealsTold' | 'drinksTold', bands: readonly number[]): { n: number; e: number; f: number; miss: number; r: number } {
  const q = new Float64Array(8);
  for (const run of l) for (const b of bands) run[what][b].forEach((x, i) => (q[i] += x));
  const n = q[0];
  const cov = q[7] / n - (q[1] / n) * (q[2] / n);
  const sd = Math.sqrt((q[5] / n - (q[1] / n) ** 2) * (q[6] / n - (q[2] / n) ** 2));
  return { n, e: q[1] / n, f: q[2] / n, miss: q[3] / n, r: cov / sd };
}

out(`# 4.4m in founders' lives: seeds ${seeds.join(', ')}, throws ${dice.join(', ')}, 100 founders, 48 days`);
out();
out(`Written by \`analyse.ts\` from \`out/\` (${of('N').length} runs of N, ${of('N0').length} of N0). N: as built; N0: \`needContext: false\`. A share is pooled over a seed's throws, and p is an exact two-sided sign-flip over the seeds' differences.`);
out();
if (runs.every((r) => r.mealsTold !== undefined)) {
  out('## 0. What was expected of a meal, and what it did to hunger');
  out();
  out('| meals begun at a hunger of | arm | meals | expected | felt | mean miss | correlation of the two | seeds where N is higher | p |');
  out('|---|---|---|---|---|---|---|---|---|');
  const rows: [string, 'mealsTold' | 'drinksTold', number[]][] = [['**1/3 or more**', 'mealsTold', [1, 2]], ['1/3 to 2/3', 'mealsTold', [1]], ['2/3 and over', 'mealsTold', [2]], ['under 1/3', 'mealsTold', [0]]];
  for (const [name, what, bands] of rows) {
    const d = seeds.map((s) => told(of('N', s), what, bands).r - told(of('N0', s), what, bands).r);
    for (const arm of ['N', 'N0']) {
      const t = told(of(arm), what, bands);
      out(`| ${name} | ${arm} | ${t.n} | ${t.e.toFixed(3)} | ${t.f.toFixed(3)} | ${t.miss.toFixed(4)} | **${t.r.toFixed(3)}** | ${arm === 'N' ? `${d.filter((x) => x > 0).length} of ${d.length}` : ''} | ${arm === 'N' ? signFlip(d).toFixed(4) : ''} |`);
    }
  }
  out();
}
out('## 1. A drink on offer at a thirst of 1/3 or more: is it taken?');
out();
out('| choices | N | N0 | N ÷ N0 | seeds higher in N | p |');
out('|---|---|---|---|---|---|');
const FAR = ['under 500 m', '500 m to 2 km', '2 km and over'];
for (const [m, who] of [[1, 'has drunk deep once'], [0, 'never has']] as const) for (let f = 0; f < 3; f++) share(`${who}, nearest drink ${FAR[f]}`, (r) => r.metTaken[m][f], (r) => r.metOffered[m][f]);
const all = (m: number, x: (r: Run) => number[][]) => (r: Run) => x(r)[m].reduce((a, b) => a + b, 0);
share('has drunk deep once, any distance', all(1, (r) => r.metTaken), all(1, (r) => r.metOffered));
share('never has, any distance', all(0, (r) => r.metTaken), all(0, (r) => r.metOffered));
share('everyone, any distance', (r) => r.taken[1] + r.taken[2], (r) => r.offered[1] + r.offered[2]);
out();
out('And food (a plant, a carcass or a portion) on offer at a hunger of 1/3 or more:');
out();
out('| choices | N | N0 | N ÷ N0 | seeds higher in N | p |');
out('|---|---|---|---|---|---|');
for (const [m, who] of [[1, 'has eaten well once when hungry'], [0, 'never has']] as const) for (let f = 0; f < 3; f++) share(`${who}, nearest food ${FAR[f]}`, (r) => r.fedTaken[m][f], (r) => r.fedOffered[m][f]);
share('everyone, any distance', (r) => all(0, (q) => q.fedTaken)(r) + all(1, (q) => q.fedTaken)(r), (r) => all(0, (q) => q.fedOffered)(r) + all(1, (q) => q.fedOffered)(r));
out();
out('## 2. Is a drink on offer?');
out();
out('| choices at a felt thirst of | N | N0 | N ÷ N0 | seeds higher in N | p |');
out('|---|---|---|---|---|---|');
for (const [b, name] of [[0, 'under 1/3'], [1, '1/3 to 2/3'], [2, '2/3 and over']] as const) share(name, (r) => r.offered[b], (r) => r.choices[b]);
out();
out('## 3. Lives');
out();
out('| over all runs | N | N0 | N − N0 | p |');
out('|---|---|---|---|---|');
const lives = (name: string, f: (r: Run) => number) => {
  const a = sum(of('N'), f);
  const b = sum(of('N0'), f);
  out(`| ${name} | ${a} | ${b} | ${a - b} | ${signFlip(seeds.map((s) => sum(of('N', s), f) - sum(of('N0', s), f))).toFixed(3)} |`);
};
lives('alive at day 48', (r) => r.alive);
for (const [i, name] of [[1, 'deaths of starvation'], [2, 'deaths of thirst'], [10, 'deaths of poison'], [11, 'killed by animals'], [12, 'killed by blows']] as const) lives(name, (r) => r.deaths[i]);
lives('drinks begun at a thirst of 1/3 or more', (r) => r.drinks.deep);
lives('founders that ever finished one', (r) => r.met);
lives('founders that ever ate well when hungry', (r) => r.fed);
lives('food eaten, thousand kcal', (r) => Math.round(r.eatenKcal / 1000));
const aDay = (l: readonly Run[]) => sum(l, (r) => r.eatenKcal) / sum(l, (r) => r.founderDays);
out(`| food eaten, kcal a living founder-day | ${aDay(of('N')).toFixed(0)} | ${aDay(of('N0')).toFixed(0)} | ${(aDay(of('N')) - aDay(of('N0'))).toFixed(0)} | ${signFlip(seeds.map((s) => aDay(of('N', s)) - aDay(of('N0', s)))).toFixed(4)} |`);
for (const d of dice) out(`| alive at day 48, throw ${d} | ${sum(of('N').filter((r) => r.die === d), (r) => r.alive)} | ${sum(of('N0').filter((r) => r.die === d), (r) => r.alive)} | | |`);
const water = (arm: string) => (sum(of(arm), (r) => r.waterKg) / sum(of(arm), (r) => r.founderDays)).toFixed(3);
out(`| water drunk, kg a living founder-day | ${water('N')} | ${water('N0')} | | |`);
const deep = (arm: string) => (sum(of(arm), (r) => r.drinks.deepEased) / sum(of(arm), (r) => r.drinks.deep)).toFixed(2);
out(`| what a drink begun at 1/3 or more eased | ${deep('N')} | ${deep('N0')} | | |`);
out();
out('Deaths by cause, N / N0, in the order of `BODY_PARTS.deaths`:');
out();
const n = of('N')[0].deaths.length;
out(Array.from({ length: n }, (_, i) => `${i}: ${sum(of('N'), (r) => r.deaths[i])} / ${sum(of('N0'), (r) => r.deaths[i])}`).join('; '));
out();
out('## 4. Memory at day 48');
out();
const keys = (arm: string) => sum(of(arm), (r) => r.held) / sum(of(arm), (r) => r.alive);
out(`Keys a living mind: ${keys('N').toFixed(0)} in N, ${keys('N0').toFixed(0)} in N0; compounds ${((100 * sum(of('N'), (r) => r.compounds)) / sum(of('N'), (r) => r.held)).toFixed(1)}% of N's, ${sum(of('N0'), (r) => r.compounds)} in N0.`);
mkdirSync(`${here}logs`, { recursive: true });
writeFileSync(`${here}logs/analysis.md`, `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
