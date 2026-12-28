// E0: reads every valley's futures (valley.ts) and works out the preregistered tests and the tables (PLAN.md,
// PREREGISTRATION.md). Read-only.
//
//   node experiments/E0-what-holds-people/analyse.ts [folder of packed valleys, default data/ beside this file]

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { FUTURES } from './futures.ts';

interface Test {
  observed: number;
  expected: number;
  informative: number;
  p: number;
}
interface Sign {
  n: number;
  share: number;
  coin: number;
  totals: number;
}
interface Result {
  name: string;
  seed: number;
  there: number;
  alive: number[];
  excess: number[];
  real: number[];
  chance: number[];
  awayExcess: (number | null)[];
  home: number[];
  median: number[];
  gives: { n: number; bond: Test; injured: Test };
  couples: { pairs: number; mean: number; longest: number; careDays: number };
  pecking: { blows: number; inLine: Sign; lasting: Sign };
  wells: { people: number; pairs: number; together: number; share: number } | null;
  everyYear: { people: [number, number, number, number][]; attacks?: number; deaths: number[]; drives: number[]; netWaterShare: number; netKcal: number; eatenKcal: number; born: number }[];
}

const here = new URL('.', import.meta.url).pathname;
const from = (process.argv[2] ?? `${here}data`).replace(/\/$/, '');
const valleys = new Map<number, Map<string, Result>>();
const raised = new Map<number, { site: boolean; ages?: number[]; log?: (Result['everyYear'][number] & { year: number; alive: number })[] }>();
for (const f of readdirSync(from).filter((x) => /^\d+\.json\.gz$/.test(x))) {
  const seed = Number(f.split('.')[0]);
  const v = JSON.parse(gunzipSync(readFileSync(`${from}/${f}`)).toString('utf8')) as { raised: { site: boolean }; futures: Record<string, Result> };
  raised.set(seed, v.raised);
  if (Object.keys(v.futures).length > 0) valleys.set(seed, new Map(Object.entries(v.futures)));
}
const whole = [...valleys.entries()].filter(([, m]) => m.size === Object.keys(FUTURES).length).sort((a, b) => a[0] - b[0]);
const lines: string[] = [];
const out = (s = '') => lines.push(s);
const mean = (l: number[]) => (l.length > 0 ? l.reduce((a, b) => a + b, 0) / l.length : Number.NaN);
const sd = (l: number[]) => Math.sqrt(l.reduce((a, b) => a + (b - mean(l)) ** 2, 0) / Math.max(1, l.length - 1));
const f2 = (x: number | null) => (x === null || Number.isNaN(x) ? '–' : x.toFixed(2));
const f3 = (x: number | null) => (x === null || Number.isNaN(x) ? '–' : x.toFixed(3));

/** Two-sided sign-flip over valleys: exact to 20, else 200,000 seeded draws. */
function signFlip(d: number[]): number {
  const n = d.length;
  if (n === 0) return Number.NaN;
  const obs = Math.abs(d.reduce((a, b) => a + b, 0));
  let hit = 0;
  if (n <= 20) {
    for (let m = 0; m < 1 << n; m++) {
      let s = 0;
      for (let i = 0; i < n; i++) s += m & (1 << i) ? -d[i] : d[i];
      if (Math.abs(s) >= obs - 1e-12) hit++;
    }
    return hit / (1 << n);
  }
  let a = 20261227;
  const u = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const draws = 200_000;
  for (let k = 0; k < draws; k++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += u() < 0.5 ? -d[i] : d[i];
    if (Math.abs(s) >= obs - 1e-12) hit++;
  }
  return (hit + 1) / (draws + 1);
}

/** Company beyond chance, and the share at home at 21:00, in a year (−1: the last) of a future. */
const E = (m: Map<string, Result>, name: string, year = -1) => m.get(name)!.excess.at(year)!;
const H = (m: Map<string, Result>, name: string, year = -1) => m.get(name)!.home.at(year)!;
const over = (l: string[], f: (x: string) => number) => mean(l.map(f));
const LD = ['love-safe', 'love-danger', 'none-safe', 'none-danger'];
const O = 3; // the year all open futures share
const at = (m: Map<string, Result>, name: string, g: (m: Map<string, Result>, n: string, y?: number) => number) => g(m, name, Math.min(O, m.get(name)!.excess.length) - 1);

/** The same people in two copies: those alive to the end of year O in both, their company beyond chance in the first less in the second. */
const same = (m: Map<string, Result>, a: string, b: string) => {
  const of = (name: string) => new Map((m.get(name)!.everyYear[O - 1].people ?? []).filter((p) => p[1] >= 24 * 24).map((p) => [p[0], p[2] - p[3]]));
  const [x, y] = [of(a), of(b)];
  const both = [...x.keys()].filter((id) => y.has(id));
  return both.length >= 3 ? mean(both.map((id) => x.get(id)! - y.get(id)!)) : Number.NaN;
};
const danger = (f: (a: string, b: string) => number) => mean(['none', 'many', 'home'].flatMap((n) => ['love', 'none'].map((l) => f(`open-${n}-${l}-danger`, `open-${n}-${l}-safe`))).filter((q) => !Number.isNaN(q)));

const tests: [string, string, (m: Map<string, Result>) => number][] = [
  ['Need, met only at home, holds people in place', 'share at home at 21:00, home − many', (m) => over(LD, (x) => at(m, `open-home-${x}`, H) - at(m, `open-many-${x}`, H))],
  ['Need, met only at home, holds people to each other', 'company beyond chance, home − many', (m) => over(LD, (x) => at(m, `open-home-${x}`, E) - at(m, `open-many-${x}`, E))],
  ['Love holds people in place', 'share at home at 21:00, love − none', (m) => over(['none', 'many', 'home'], (n) => over(['safe', 'danger'], (d) => at(m, `open-${n}-love-${d}`, H) - at(m, `open-${n}-none-${d}`, H)))],
  ['Love holds people to each other', 'company beyond chance, love − none', (m) => over(['none', 'many', 'home'], (n) => over(['safe', 'danger'], (d) => at(m, `open-${n}-love-${d}`, E) - at(m, `open-${n}-none-${d}`, E)))],
  ['Love, against being strangers every morning', 'company beyond chance, love − strangers', (m) => over(['none', 'home'], (n) => at(m, `open-${n}-love-safe`, E) - at(m, `open-${n}-strangers-safe`, E))],
  ['Danger holds people to each other', 'company beyond chance of the same people, alive in both copies, danger − safe', (m) => danger((a, b) => same(m, a, b))],
  ['Love and home together do more than each alone', '(love − none at home) − (love − none in many places)', (m) => over(['safe', 'danger'], (d) => at(m, `open-home-love-${d}`, E) - at(m, `open-home-none-${d}`, E) - (at(m, `open-many-love-${d}`, E) - at(m, `open-many-none-${d}`, E)))],
  ['It lasts when the reason is gone', 'company beyond chance, after a reason − never one, same age', (m) => over(LD, (x) => E(m, `gone-home-${x}`) - E(m, `open-many-${x}`))],
  ['Leaving, they leave together', 'pairs reaching the same well within 30 minutes, love − strangers', (m) => (m.get('wells-love')!.wells!.share || 0) - (m.get('wells-strangers')!.wells!.share || 0)],
];

out('# E0: what holds people together');
out();
out(`Written by \`analyse.ts\`. Valleys raised: ${[...raised.values()].filter((r) => r.site).length} (no site: ${[...raised.values()].filter((r) => !r.site).length}); with every future lived: ${whole.length}${whole.length > 0 ? ` (seeds ${whole.map(([s]) => s).join(', ')})` : ''}.`);
out();
out('## 1. The tests');
out();
out('Each is one number a valley, a difference between copies of the same village; p is a two-sided sign-flip over valleys, then Holm over all eleven.');
out();
const done: { name: string; what: string; d: number[]; p: number; note: string }[] = tests.map(([name, what, f]) => {
  const d = whole.map(([, m]) => f(m)).filter((x) => !Number.isNaN(x));
  return { name, what, d, p: signFlip(d), note: '' };
});
// Giving along bonds: the receiver's bond over what a choice blind to it would give, a give, over the futures with love.
const loving = Object.keys(FUTURES).filter((n) => n.includes('-love'));
const give = whole.map(([, m]) => {
  const g = loving.map((n) => m.get(n)!.gives.bond);
  const n = g.reduce((a, b) => a + b.informative, 0);
  return n >= 20 ? g.reduce((a, b) => a + (b.observed - b.expected), 0) / n : Number.NaN;
});
const giveOk = give.filter((x) => !Number.isNaN(x));
done.push({ name: 'Food goes along bonds', what: 'the receiver’s bond over a blind choice’s, a give', d: giveOk, p: signFlip(giveOk), note: giveOk.length < 12 ? 'not testable: fewer than 12 valleys with 20 gives' : '' });
// A pecking order: the lesser of its two signs over the greater of their nulls.
const peck = whole.map(([, m]) => {
  const l = Object.keys(FUTURES).filter((n) => n.startsWith('open-') && m.get(n)!.pecking.inLine.n >= 10 && m.get(n)!.pecking.lasting.n >= 10).map((n) => m.get(n)!.pecking);
  if (l.length === 0) return Number.NaN;
  const over2 = (s: (p: Result['pecking']) => Sign) => mean(l.map((p) => s(p).share - Math.max(s(p).coin, s(p).totals)));
  return Math.min(over2((p) => p.inLine), over2((p) => p.lasting));
});
const peckOk = peck.filter((x) => !Number.isNaN(x));
done.push({ name: 'There is a pecking order', what: 'the lesser of its two signs, over the greater of their nulls', d: peckOk, p: signFlip(peckOk), note: peckOk.length < 12 ? 'not testable: fewer than 12 valleys with enough blows' : '' });
const order = done.map((_, i) => i).sort((a, b) => done[a].p - done[b].p);
const holm = new Array<number>(done.length);
let worst = 0;
order.forEach((i, k) => {
  worst = Math.max(worst, Math.min(1, done[i].p * (done.length - k)));
  holm[i] = worst;
});
out('| | what is compared | mean | spread between valleys | valleys above 0 | p | p, Holm | |');
out('|---|---|---|---|---|---|---|---|');
done.forEach((t, i) => out(`| ${t.name} | ${t.what} | **${f3(mean(t.d))}** | ${f3(sd(t.d))} | ${t.d.filter((x) => x > 0).length} of ${t.d.length} | ${Number.isNaN(t.p) ? '–' : t.p.toFixed(4)} | ${Number.isNaN(holm[i]) ? '–' : holm[i].toFixed(4)} | ${t.note || (holm[i] < 0.05 ? (mean(t.d) > 0 ? '**yes**' : '**the other way**') : 'not shown')} |`));
out();
out('## 2. Every future (means over valleys)');
out();
out('| future | company beyond chance, by year | company (chance), last year | beyond 500 m from home | at home at 21:00, by year | median km from home, last year | alive, of those there |');
out('|---|---|---|---|---|---|---|');
for (const name of Object.keys(FUTURES)) {
  const l = whole.map(([, m]) => m.get(name)!);
  if (l.length === 0) continue;
  const years = Math.min(...l.map((r) => r.excess.length));
  const by = (g: (r: Result) => number[]) => Array.from({ length: years }, (_, y) => f2(mean(l.map((r) => g(r)[y])))).join(' / ');
  const by3 = (g: (r: Result) => number[]) => Array.from({ length: years }, (_, y) => f3(mean(l.map((r) => g(r)[y]).filter((x) => x !== null && !Number.isNaN(x))))).join(' / ');
  const lastOf = (g: (r: Result) => (number | null)[]) => mean(l.map((r) => g(r).at(-1)!).filter((x) => x !== null && !Number.isNaN(x)) as number[]);
  out(`| ${name} | ${by3((r) => r.excess)} | ${f2(lastOf((r) => r.real))} (${f2(lastOf((r) => r.chance))}) | ${f3(lastOf((r) => r.awayExcess))} | ${by((r) => r.home)} | ${(lastOf((r) => r.median) / 1000).toFixed(1)} | ${lastOf((r) => r.alive).toFixed(0)} of ${mean(l.map((r) => r.there)).toFixed(0)} |`);
}
out();
out('## 3. Wells: who reached one in the first three days');
out();
out('| future | people who did | pairs | reached the same one within 30 minutes |');
out('|---|---|---|---|');
for (const name of ['wells-love', 'wells-none', 'wells-strangers']) {
  const l = whole.map(([, m]) => m.get(name)!.wells!);
  if (l.length > 0) out(`| ${name} | ${mean(l.map((w) => w.people)).toFixed(1)} a valley | ${l.reduce((a, w) => a + w.pairs, 0)} | ${l.reduce((a, w) => a + w.together, 0)} (${f3(l.reduce((a, w) => a + w.together, 0) / Math.max(1, l.reduce((a, w) => a + w.pairs, 0)))}) |`);
}
out();
out('## 4. Gives, couples, blows (all futures, a year of a village)');
out();
out('| future | gives of food | couples’ longest run, days | days of shared care | blows between those 14 or older | threes in line (coin, totals) | lasting (coin, totals) |');
out('|---|---|---|---|---|---|---|');
for (const name of Object.keys(FUTURES)) {
  const l = whole.map(([, m]) => m.get(name)!);
  if (l.length === 0) continue;
  const y = l[0].excess.length;
  const s = (g: (p: Result['pecking']) => Sign) => `${f2(mean(l.map((r) => g(r.pecking).share).filter((x) => x !== null)))} (${f2(mean(l.map((r) => g(r.pecking).coin).filter((x) => x !== null)))}, ${f2(mean(l.map((r) => g(r.pecking).totals).filter((x) => x !== null)))})`;
  out(`| ${name} | ${(mean(l.map((r) => r.gives.n)) / y).toFixed(0)} | ${mean(l.map((r) => r.couples.longest)).toFixed(1)} | ${mean(l.map((r) => r.couples.careDays)).toFixed(1)} | ${(mean(l.map((r) => r.pecking.blows)) / y).toFixed(0)} | ${s((p) => p.inLine)} | ${s((p) => p.lasting)} |`);
}
out();
const raw = whole.map(([, m]) => danger((a, b) => at(m, a, E) - at(m, b, E)));
out(`Danger, over whoever was alive in each copy (so the lone, whom it kills, are missing from one): company beyond chance ${f3(mean(raw))} higher (p ${signFlip(raw).toFixed(4)}); not a test, since it cannot tell people keeping together from the lone being killed.`);
out();
const hunted = Object.keys(FUTURES).filter((n) => n.endsWith('-danger'));
const attacks = whole.flatMap(([, m]) => hunted.flatMap((n) => m.get(n)!.everyYear.map((y) => y.attacks ?? Number.NaN)));
const byBeasts = whole.flatMap(([, m]) => hunted.flatMap((n) => m.get(n)!.everyYear.map((y) => y.deaths[11])));
out(`Danger: ${mean(attacks).toFixed(1)} attacks by wolves or big cats landed a village-year, ${mean(byBeasts).toFixed(1)} people killed by them.`);
out();
out('## 5. Raising');
out();
out('| valley | alive at the end | under 10 / 10 to 17 / 18 and over | the net’s share of water, years 20–25 | of food | |');
out('|---|---|---|---|---|---|');
let good = 0;
for (const [seed, r] of [...raised.entries()].sort((a, b) => a[0] - b[0])) {
  if (!r.site || !r.ages || !r.log) {
    out(`| ${seed} | no site | | | | |`);
    continue;
  }
  const a = r.ages;
  const c = [a.filter((x) => x < 10).length, a.filter((x) => x >= 10 && x < 18).length, a.filter((x) => x >= 18).length];
  const last = r.log.slice(-6);
  const water = mean(last.map((y) => y.netWaterShare));
  const food = mean(last.map((y) => y.netKcal / (y.netKcal + y.eatenKcal)));
  const ok = a.length >= 30 && c.every((x) => x >= 5);
  if (ok) good++;
  out(`| ${seed} | ${a.length} | ${c.join(' / ')} | ${(100 * water).toFixed(0)}% | ${(100 * food).toFixed(0)}% | ${ok ? '' : 'short of the check'}${water > 0.25 || food > 0.25 ? ' the script is the parent' : ''} |`);
}
out();
out(`${good} valleys pass the raising check (30 people, five or more in each age group).`);
mkdirSync(`${here}logs`, { recursive: true });
writeFileSync(`${process.argv[2] ? from : `${here}logs`}/analysis.md`, `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
