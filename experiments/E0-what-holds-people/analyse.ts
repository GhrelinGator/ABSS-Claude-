// E0: reads every valley's futures (valley.ts) and works out the preregistered checks, tests and estimates
// (PREREGISTRATION.md). Read-only.
//
//   node experiments/E0-what-holds-people/analyse.ts [folder of packed valleys, default data/ beside this file]
//
// Writes analysis.md, and numbers.json (the means of every future, for a chart), into logs/ beside this file or into the
// folder given.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { DEGREES, FUTURES, PROPS, SUPPORTS, YEARS } from './futures.ts';

type Numbers = readonly (number | null | undefined)[];
interface Sign {
  n: number;
  share: number;
  coin: number;
  totals: number;
}
interface YearOf {
  alive: number;
  /** Each person of the year: id, waking hours seen, company as lived, company by chance. */
  people: [number, number, number, number][];
  attacks: number;
  /** By DeathCause. */
  deaths: number[];
  born: number;
  netWaterShare: number;
  netKcal: number;
  eatenKcal: number;
}
interface Result {
  there: number;
  alive: number[];
  excess: (number | null)[];
  real: (number | null)[];
  chance: (number | null)[];
  closest: (number | null)[];
  home: (number | null)[];
  median: (number | null)[];
  gives: { n: number; bond: { observed: number; expected: number; informative: number } };
  couples: { longest: number; careDays: number };
  pecking: { blows: number; inLine: Sign; lasting: Sign };
  wells: { people: number; pairs: number; together: number; share: number | null } | null;
  everyYear: YearOf[];
}
interface Raising {
  site: boolean;
  ages?: number[];
  log?: YearOf[];
}
interface Valley {
  raised: Raising;
  alone: Raising | null;
  futures: Record<string, Result>;
  props: Record<string, Result>;
}

/** The years read: with the gates open the third to the fifth, two years for the raising's habits to wear off; after the reason went the second and third, against the same two years of a village that never had one. */
const LATE = [3, 4, 5];
const AFTER = [2, 3];
const AFTER_AGE = AFTER.map((y) => y + YEARS.open);
/** A person counts in a year when seen for this many waking hours (24 days of them). */
const SEEN = 24 * 24;
/** Fewer valleys than this with a number: that test is not testable. */
const LEAST = 12;

const here = new URL('.', import.meta.url).pathname;
const from = (process.argv[2] ?? `${here}data`).replace(/\/$/, '');
const all = new Map<number, Valley>();
for (const f of readdirSync(from)) if (/^\d+\.json\.gz$/.test(f)) all.set(Number(f.split('.')[0]), JSON.parse(gunzipSync(readFileSync(`${from}/${f}`)).toString('utf8')) as Valley);
const names = Object.keys(FUTURES);
const seeds = [...all.keys()].sort((a, b) => a - b);
/** The valleys read: a site, sixteen people or more, every future lived. */
const whole = seeds.map((s) => [s, all.get(s)!] as const).filter(([, v]) => v.raised.site && v.raised.ages!.length >= 16 && names.every((n) => v.futures[n] !== undefined));

const lines: string[] = [];
const out = (s = '') => lines.push(s);
const known = (l: Numbers) => l.filter((x): x is number => typeof x === 'number' && !Number.isNaN(x));
const mean = (l: Numbers) => {
  const r = known(l);
  return r.length > 0 ? r.reduce((a, b) => a + b, 0) / r.length : Number.NaN;
};
const sd = (l: readonly number[]) => (l.length > 1 ? Math.sqrt(l.reduce((a, b) => a + (b - mean(l)) ** 2, 0) / (l.length - 1)) : Number.NaN);
const se = (l: readonly number[]) => sd(l) / Math.sqrt(l.length);
const fix = (x: number, n: number) => (Number.isNaN(x) ? '–' : x.toFixed(n));
const pShown = (p: number) => (Number.isNaN(p) ? '–' : p < 0.0001 ? '<0.0001' : p.toFixed(4));

/** Two-sided sign-flip over valleys: exact to 20, else 200,000 seeded draws. */
function signFlip(d: readonly number[]): number {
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
/** The normal quantile above a half, by bisection on Zelen and Severo's tail (good to 1e-7). */
function normal(p: number): number {
  const tail = (x: number) => {
    const t = 1 / (1 + 0.2316419 * x);
    return 0.3989422804014327 * Math.exp((-x * x) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  };
  let lo = 0;
  let hi = 8;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (tail(m) > 1 - p) lo = m;
    else hi = m;
  }
  return lo;
}
/** Half of a 95% interval: Student's t for n valleys, from the normal by its first two corrections. */
const half = (d: readonly number[]) => (1.96 + 2.37 / (d.length - 1) + 2.82 / (d.length - 1) ** 2) * se(d);

// ---------------------------------------------------------------- the measures

type Measure = (r: Result) => (number | null)[];
/** Home at night; company as lived; company beyond what sharing a place and its hours would bring; near one's own closest three over near anyone else. */
const HOME: Measure = (r) => r.home;
const COMPANY: Measure = (r) => r.real;
const BEYOND: Measure = (r) => r.excess;
const CLOSEST: Measure = (r) => r.closest;
const MEASURES = [HOME, COMPANY, BEYOND, CLOSEST];

const read = (v: Valley, name: string, m: Measure, years: readonly number[] = LATE) => mean(years.map((y) => m(v.futures[name])[y - 1]));
const over = (l: readonly string[], f: (x: string) => number) => mean(l.map(f));
const NEEDS = ['none', 'many', 'home'];
const SAFETY = ['safe', 'danger'];
const LD = ['love-safe', 'love-danger', 'none-safe', 'none-danger'];
const byNeed = (v: Valley, m: Measure) => over(LD, (x) => read(v, `open-home-${x}`, m) - read(v, `open-many-${x}`, m));
const loveAt = (v: Valley, need: string, m: Measure) => over(SAFETY, (d) => read(v, `open-${need}-love-${d}`, m) - read(v, `open-${need}-none-${d}`, m));
const byLove = (v: Valley, m: Measure) => over(NEEDS, (n) => loveAt(v, n, m));
const against = (v: Valley, other: string, m: Measure) => over(['none', 'home'], (n) => read(v, `open-${n}-love-safe`, m) - read(v, `open-${n}-${other}-safe`, m));
const lasting = (v: Valley, m: Measure, of = LD) => over(of, (x) => read(v, `gone-home-${x}`, m, AFTER) - read(v, `open-many-${x}`, m, AFTER_AGE));
const byDanger = (f: (a: string, b: string) => number) => mean(NEEDS.flatMap((n) => ['love', 'none'].map((l) => f(`open-${n}-${l}-danger`, `open-${n}-${l}-safe`))));

/** The same people in two copies, those alive to the end of the fifth year in both: their company beyond chance over the late years, the first copy's less the second's. */
function same(v: Valley, a: string, b: string): number {
  const of = (name: string) => {
    const years = LATE.map((y) => new Map(v.futures[name].everyYear[y - 1].people.filter((p) => p[1] >= SEEN).map((p) => [p[0], p[2] - p[3]])));
    return new Map([...years.at(-1)!.keys()].map((id) => [id, mean(years.map((m) => m.get(id)))]));
  };
  const [x, y] = [of(a), of(b)];
  const both = [...x.keys()].filter((id) => y.has(id));
  return both.length >= 3 ? mean(both.map((id) => x.get(id)! - y.get(id)!)) : Number.NaN;
}
/** Giving along bonds: the receiver's bond over what a choice blind to it would give, a give, over the futures where the closest three are loved and no one is a stranger; twenty gives with a choice to them at least. */
const loving = names.filter((n) => FUTURES[n].rules.love === 'three' && !FUTURES[n].rules.strangers);
function givesAlong(v: Valley): number {
  const g = loving.map((n) => v.futures[n].gives.bond);
  const n = g.reduce((a, b) => a + b.informative, 0);
  return n >= 20 ? g.reduce((a, b) => a + (b.observed - b.expected), 0) / n : Number.NaN;
}
/** A pecking order: the lesser of its two signs over the greater of their two nulls; ten threes and ten pairs at least in a future. */
function pecks(v: Valley): number {
  const l = names.filter((n) => n.startsWith('open-')).map((n) => v.futures[n].pecking).filter((p) => p.inLine.n >= 10 && p.lasting.n >= 10);
  if (l.length === 0) return Number.NaN;
  const beyond = (s: (p: Result['pecking']) => Sign) => mean(l.map((p) => s(p).share - Math.max(s(p).coin, s(p).totals)));
  return Math.min(beyond((p) => p.inLine), beyond((p) => p.lasting));
}
/** Of the pairs who reached a well in the first days, the share at the same one within half an hour. */
const left = (v: Valley, name: string) => (v.futures[name].wells!.pairs > 0 ? v.futures[name].wells!.together / v.futures[name].wells!.pairs : Number.NaN);

const TESTS: [string, string, (v: Valley) => number][] = [
  ['Need met only at home holds people in place', 'home at night, only home − many places', (v) => byNeed(v, HOME)],
  ['Need met only at home holds people to each other', 'company beyond chance, only home − many places', (v) => byNeed(v, BEYOND)],
  ['Love holds people in place', 'home at night, love − none', (v) => byLove(v, HOME)],
  ['Love keeps people in company', 'company as lived, love − none', (v) => byLove(v, COMPANY)],
  ['Love holds people to each other, not only to a place', 'company beyond chance, love − none', (v) => byLove(v, BEYOND)],
  ['Love keeps people by their own closest', 'near the closest three over near anyone else, love − none', (v) => byLove(v, CLOSEST)],
  ['Love, against being strangers every morning', 'company as lived, love − strangers', (v) => against(v, 'strangers', COMPANY)],
  ['Missing the closest three, against missing everyone', 'company as lived, three − everyone', (v) => against(v, 'all', COMPANY)],
  ['Love and home together do more than each alone', 'company as lived, (love − none) only home − (love − none) many places', (v) => loveAt(v, 'home', COMPANY) - loveAt(v, 'many', COMPANY)],
  ['Danger holds people to each other', 'company beyond chance of the same people, danger − safe', (v) => byDanger((a, b) => same(v, a, b))],
  ['It lasts when the reason is gone', 'company as lived, after a reason − never one, same age', (v) => lasting(v, COMPANY)],
  ['Leaving, they leave together', 'pairs at the same well within 30 minutes, love − strangers', (v) => left(v, 'wells-love') - left(v, 'wells-strangers')],
  ['Food goes along bonds', 'the receiver’s bond over a blind choice’s, a give', givesAlong],
  ['There is a pecking order', 'the lesser of its two signs over the greater of their nulls', pecks],
];

const values = (f: (v: Valley) => number) => known(whole.map(([, v]) => f(v)));
const done = TESTS.map(([name, what, f]) => {
  const d = values(f);
  return { name, what, d, p: signFlip(d), testable: d.length >= LEAST };
});
// Holm over every test, the untestable ones too (at p 1): their number was fixed before the run.
const pOf = done.map((t) => (t.testable ? t.p : 1));
const holm = new Array<number>(done.length).fill(1);
let worst = 0;
[...pOf.keys()].sort((a, b) => pOf[a] - pOf[b]).forEach((i, k) => {
  worst = Math.max(worst, Math.min(1, pOf[i] * (done.length - k)));
  holm[i] = worst;
});

out('# E0: what holds people together');
out();
out(`Written by \`analyse.ts\`. Valleys raised: ${seeds.filter((s) => all.get(s)!.raised.site).length}; read: ${whole.length}${whole.length > 0 ? ` (seeds ${whole.map(([s]) => s).join(', ')})` : ''}.`);

// ---------------------------------------------------------------- the checks, read first

out();
out('## 1. Checks');
out();
out('| valley | alive after 25 years | under 10 / 10 to 17 / 18 and over | the net’s share of water, years 20–25 | of food | |');
out('|---|---|---|---|---|---|');
let good = 0;
const parent: [number[], number[]] = [[], []];
const share = (l: YearOf[]): [number, number] => [mean(l.map((y) => y.netWaterShare)), mean(l.map((y) => y.netKcal / (y.netKcal + y.eatenKcal)))];
for (const s of seeds) {
  const r = all.get(s)!.raised;
  if (!r.site || !r.ages || !r.log) {
    out(`| ${s} | no site | | | | |`);
    continue;
  }
  const c = [r.ages.filter((x) => x < 10).length, r.ages.filter((x) => x >= 10 && x < 18).length, r.ages.filter((x) => x >= 18).length];
  const [water, food] = share(r.log.slice(-6));
  parent[0].push(water);
  parent[1].push(food);
  const ok = r.ages.length >= 30 && c.every((x) => x >= 5);
  if (ok) good++;
  out(`| ${s} | ${r.ages.length} | ${c.join(' / ')} | ${fix(100 * water, 0)}% | ${fix(100 * food, 0)}% | ${ok ? '' : 'short'} |`);
}
out();
out(`1. **Raising:** ${good} of ${parent[0].length} have 30 people or more, with five in each age group.`);
out(`2. **The script is not the parent:** over the last six years of raising the net gave ${fix(100 * mean(parent[0]), 0)}% of the water and ${fix(100 * mean(parent[1]), 0)}% of the food of those 6 or older (a quarter at most).`);
const hunted = names.filter((n) => FUTURES[n].rules.danger);
const inDanger = (f: (y: YearOf) => number) => mean(whole.flatMap(([, v]) => hunted.flatMap((n) => v.futures[n].everyYear.map(f))));
out(`3. **Danger was there:** ${fix(inDanger((y) => y.attacks), 1)} attacks by wolves or big cats landed a village-year (one at least), and ${fix(inDanger((y) => y.deaths[11]), 1)} people were killed by them.`);
const leash = (m: Measure) => values((v) => read(v, 'open-none-leash-safe', m) - read(v, 'open-none-none-safe', m));
const LABELS = ['home at night', 'company as lived', 'company beyond chance', 'near the closest three'];
out(`4. **The measures move when people are kept together** (each set down every dusk beside the one they were closest to, less the same village left alone): ${[1, 2, 3].map((i) => `${LABELS[i]} ${fix(mean(leash(MEASURES[i])), 3)} (above 0 in ${leash(MEASURES[i]).filter((x) => x > 0).length} of ${leash(MEASURES[i]).length})`).join('; ')}.`);
const luck = (m: Measure) => Math.sqrt(mean(values((v) => sd(['open-home-love-safe', 'luck-1', 'luck-2'].map((n) => read(v, n, m))) ** 2)));
out(`5. **The size of luck** (one village, one future, other dice; standard deviation): ${LABELS.map((l, i) => `${l} ${fix(luck(MEASURES[i]), 3)}`).join('; ')}.`);

// ---------------------------------------------------------------- the tests

out();
out('## 2. The tests');
out();
out(`Each is one number a valley, a difference between copies of the same village; p is a two-sided sign-flip over valleys, then Holm over all ${done.length}. "Could see": the true difference these valleys would have found four times in five at Holm's strictest step.`);
out();
out('| | | what is compared | mean | 95% interval | valleys above 0 | p | p, Holm | could see | |');
out('|---|---|---|---|---|---|---|---|---|---|');
const strictest = normal(1 - 0.05 / done.length / 2) + 0.8416;
done.forEach((t, i) => {
  const m = mean(t.d);
  const verdict = !t.testable ? `not testable: ${t.d.length} valleys with a number` : holm[i] < 0.05 ? (m > 0 ? '**yes**' : '**the other way**') : 'not shown';
  out(`| ${i + 1} | ${t.name} | ${t.what} | **${fix(m, 3)}** | ${fix(m - half(t.d), 3)} to ${fix(m + half(t.d), 3)} | ${t.d.filter((x) => x > 0).length} of ${t.d.length} | ${pShown(t.p)} | ${pShown(holm[i])} | ${fix(strictest * se(t.d), 3)} | ${verdict} |`);
});

out();
out('The same comparisons on every measure (mean over valleys ± its standard error; not tests):');
out();
out(`| | ${LABELS.join(' | ')} |`);
out('|---|---|---|---|---|');
const row = (label: string, f: (v: Valley, m: Measure) => number) => {
  out(`| ${label} | ${MEASURES.map((m) => values((v) => f(v, m))).map((d) => `${fix(mean(d), 3)} ± ${fix(se(d), 3)}`).join(' | ')} |`);
};
row('need only at home − in many places', byNeed);
row('need in many places − not felt', (v, m) => over(LD, (x) => read(v, `open-many-${x}`, m) - read(v, `open-none-${x}`, m)));
row('love − none', byLove);
row('… need not felt', (v, m) => loveAt(v, 'none', m));
row('… need met in many places', (v, m) => loveAt(v, 'many', m));
row('… need met only at home', (v, m) => loveAt(v, 'home', m));
row('love − strangers every morning', (v, m) => against(v, 'strangers', m));
row('the closest three missed − everyone missed', (v, m) => against(v, 'all', m));
row('the three most held − the three most seen', (v, m) => against(v, 'sight', m));
row('danger − safe (whoever is alive: it kills the lone)', (v, m) => byDanger((a, b) => read(v, a, m) - read(v, b, m)));
row('after a reason − never one, same age', lasting);
row('… with love', (v, m) => lasting(v, m, LD.slice(0, 2)));
row('… without', (v, m) => lasting(v, m, LD.slice(2)));

// ---------------------------------------------------------------- every future

out();
out('## 3. Every future (means over valleys)');
out();
out('| future | home at night, by year | company as lived, by year | by chance | beyond chance | near the closest three over anyone else | median km from home, last year | alive, of those there |');
out('|---|---|---|---|---|---|---|---|');
const numbers: Record<string, Record<string, number>> = {};
for (const name of names) {
  const l = whole.map(([, v]) => v.futures[name]);
  if (l.length === 0) continue;
  const span = name.startsWith('gone') ? AFTER : name.startsWith('wells') ? [1] : LATE;
  const by = (m: Measure) => Array.from({ length: Math.min(...l.map((r) => r.real.length)) }, (_, y) => fix(mean(l.map((r) => m(r)[y])), 2)).join(' / ');
  const late = (m: Measure) => known(l.map((r) => mean(span.map((y) => m(r)[y - 1]))));
  const chance: Measure = (r) => r.chance;
  numbers[name] = Object.fromEntries(
    ([['home', HOME], ['company', COMPANY], ['chance', chance], ['beyond', BEYOND], ['closest', CLOSEST]] as [string, Measure][]).flatMap(([k, m]) => [
      [k, mean(late(m))],
      [`${k}Se`, se(late(m))],
    ]),
  );
  out(`| ${name} | ${by(HOME)} | ${by(COMPANY)} | ${fix(mean(late(chance)), 2)} | ${fix(mean(late(BEYOND)), 3)} | ${fix(mean(late(CLOSEST)), 3)} | ${fix(mean(l.map((r) => r.median.at(-1))) / 1000, 1)} | ${fix(mean(l.map((r) => r.alive.at(-1))), 0)} of ${fix(mean(l.map((r) => r.there)), 0)} |`);
}
out();
out('By chance, beyond it and near the closest are over the years the tests read.');

out();
out('## 4. Wells: who reached one in the first ten days');
out();
out('| future | people who did, a valley | pairs | at the same one within 30 minutes |');
out('|---|---|---|---|');
for (const name of names.filter((n) => n.startsWith('wells'))) {
  const l = whole.map(([, v]) => v.futures[name].wells!);
  const pairs = l.reduce((a, w) => a + w.pairs, 0);
  const both = l.reduce((a, w) => a + w.together, 0);
  out(`| ${name} | ${fix(mean(l.map((w) => w.people)), 1)} | ${pairs} | ${both} (${fix(both / Math.max(1, pairs), 3)}) |`);
}

out();
out('## 5. Gives, couples, blows (a village-year)');
out();
out('| future | gives of food | couples’ longest run, days | days of shared care | blows between those 14 or older | threes in line (coin, totals) | lasting (coin, totals) |');
out('|---|---|---|---|---|---|---|');
for (const name of names) {
  const l = whole.map(([, v]) => v.futures[name]);
  if (l.length === 0) continue;
  const y = l[0].real.length;
  const s = (g: (p: Result['pecking']) => Sign) => `${fix(mean(l.map((r) => g(r.pecking).share)), 2)} (${fix(mean(l.map((r) => g(r.pecking).coin)), 2)}, ${fix(mean(l.map((r) => g(r.pecking).totals)), 2)})`;
  out(`| ${name} | ${fix(mean(l.map((r) => r.gives.n)) / y, 0)} | ${fix(mean(l.map((r) => r.couples.longest)), 1)} | ${fix(mean(l.map((r) => r.couples.careDays)), 1)} | ${fix(mean(l.map((r) => r.pecking.blows)) / y, 0)} | ${s((p) => p.inLine)} | ${s((p) => p.lasting)} |`);
}

// ---------------------------------------------------------------- the estimates

const deathsOf = (y: YearOf) => y.deaths.reduce((a, b) => a + b, 0);
out();
out('## 6. Learning by watching: the raising with it, less the raising without (an estimate, not a test)');
out();
const twins = seeds.map((s) => all.get(s)!).filter((v) => v.raised.log && v.alone?.log);
if (twins.length > 0) {
  out(`${twins.length} valleys, the last six years of 25; people of 6 or older.`);
  out();
  out('| | with | without | difference ± standard error | p, alone |');
  out('|---|---|---|---|---|');
  const twin = (label: string, digits: number, f: (l: YearOf[]) => number) => {
    const [a, b] = [twins.map((v) => f(v.raised.log!.slice(-6))), twins.map((v) => f(v.alone!.log!.slice(-6)))];
    const d = a.map((x, i) => x - b[i]);
    out(`| ${label} | ${fix(mean(a), digits)} | ${fix(mean(b), digits)} | ${fix(mean(d), digits)} ± ${fix(se(d), digits)} | ${pShown(signFlip(d))} |`);
  };
  twin('alive at the end', 1, (l) => l.at(-1)!.alive);
  twin('kcal a day a person gets by its own acts', 0, (l) => mean(l.map((y) => y.eatenKcal)));
  twin('the net’s share of food, %', 1, (l) => 100 * share(l)[1]);
  twin('the net’s share of water, %', 1, (l) => 100 * share(l)[0]);
  twin('births a year', 2, (l) => mean(l.map((y) => y.born)));
  twin('deaths a year', 2, (l) => mean(l.map(deathsOf)));
}

out();
out('## 7. The supports, pulled one at a time (estimates)');
out();
const pulled = seeds.map((s) => all.get(s)!).filter((v) => Object.keys(PROPS).every((n) => v.props?.[n] !== undefined));
if (pulled.length > 0) {
  const CAUSES = ['', 'hunger', 'thirst', 'heat', 'cold', 'blood loss', 'infection', 'lightning', 'old age', 'birth defects', 'poison', 'animals', 'blows'];
  out(`${pulled.length} valleys, ${YEARS.props} years, everyone still brought home at dusk. Growth is births less deaths a village-year. The hole a support leaves is the share of it a village cannot do without: the least at which births keep up with deaths.`);
  out();
  out('| support | the net gives | alive at the end, of those there | births a year | deaths a year | growth ± standard error | what they died of |');
  out('|---|---|---|---|---|---|---|');
  const prop = (label: string, degree: number, name: string) => {
    const l = pulled.map((v) => v.props[name]);
    const yearly = (f: (y: YearOf) => number) => l.map((r) => mean(r.everyYear.map(f)));
    const grow = yearly((y) => y.born - deathsOf(y));
    const by = CAUSES.map((c, i) => [c, l.reduce((a, r) => a + r.everyYear.reduce((q, y) => q + (y.deaths[i] ?? 0), 0), 0)] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    out(`| ${label} | ${100 * degree}% | ${fix(mean(l.map((r) => r.alive.at(-1))), 1)} of ${fix(mean(pulled.map((v) => v.raised.ages!.length)), 1)} | ${fix(mean(yearly((y) => y.born)), 2)} | ${fix(mean(yearly(deathsOf)), 2)} | ${fix(mean(grow), 2)} ± ${fix(se(grow), 2)} | ${by.slice(0, 4).map(([c, n]) => `${c} ${n}`).join(', ')} |`);
  };
  prop('all of them', 1, 'prop-whole');
  for (const s of SUPPORTS) for (const d of DEGREES) prop(s, d, `prop-${s}-${100 * d}`);
}

const to = process.argv[2] ? from : `${here}logs`;
mkdirSync(to, { recursive: true });
writeFileSync(`${to}/analysis.md`, `${lines.join('\n')}\n`);
writeFileSync(`${to}/numbers.json`, `${JSON.stringify({ valleys: whole.length, futures: numbers, tests: done.map((t, i) => ({ name: t.name, what: t.what, mean: mean(t.d), se: se(t.d), valleys: t.d.length, p: t.p, holm: holm[i], testable: t.testable })) }, null, 1)}\n`);
console.log(lines.join('\n'));
