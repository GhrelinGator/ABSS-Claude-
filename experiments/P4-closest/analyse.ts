// 4.4o: reads out/ written by village.ts and founders.ts and writes logs/analysis.md. Read-only.
//
//   node experiments/P4-closest/analyse.ts

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

type Row = (number | null)[];
interface Future {
  alive: number[];
  real: Row;
  excess: Row;
  home: Row;
}
interface Village {
  seed: number;
  site: boolean;
  there: number;
  futures: Record<string, Future>;
}
interface Run {
  seed: number;
  arm: 'C' | 'C0';
  die: number;
  alives: number[];
  deaths: number[];
  hourly: { founders: number; near: number; able: number; felt: number; overThree: number };
  founderDays: number;
  gone: number;
  found: number;
  kcal: number;
}
const here = new URL('.', import.meta.url).pathname;
const files = readdirSync(`${here}out`);
const load = <T>(f: string) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8')) as T;
const raised = files.filter((f) => f.startsWith('village-')).map((f) => load<Village>(f)).sort((a, b) => a.seed - b.seed);
const villages = raised.filter((v) => v.site && v.there >= 20);
const runs = files.filter((f) => /^C0?-/.test(f)).map((f) => load<Run>(f));

/** Exact two-sided sign-flip test on paired differences, one a village (or a seed). */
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
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const sd = (l: number[]) => Math.sqrt(l.reduce((a, b) => a + (b - mean(l)) ** 2, 0) / (l.length - 1));
/** Years 3 to 5 of one measure of one future of a village. */
const late = (v: Village, future: string, what: 'real' | 'excess' | 'home') => mean(v.futures[future][what].slice(2, 5).filter((x): x is number => x !== null));
const signed = (x: number, n = 3) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(n)}`;

const lines = [
  `# 4.4o: whom one misses`,
  '',
  `Written by \`analyse.ts\` from \`out/\`. Part A: ${villages.length} of ${raised.length} villages (seeds ${raised[0].seed}–${raised.at(-1)!.seed}; the others had no site or fewer than 20 people), ${villages.map((v) => v.there).join(', ')} people when the gates opened; years 3 to 5. Part B: ${runs.length} founders' runs.`,
  '',
  '## Part A: the seven futures (means over villages)',
  '',
  '| future | company | beyond chance | at home at night | alive after 5 years |',
  '|---|---|---|---|---|',
];
for (const f of Object.keys(villages[0].futures)) {
  lines.push(`| ${f} | ${mean(villages.map((v) => late(v, f, 'real'))).toFixed(3)} | ${mean(villages.map((v) => late(v, f, 'excess'))).toFixed(3)} | ${mean(villages.map((v) => late(v, f, 'home'))).toFixed(3)} | ${mean(villages.map((v) => v.futures[f].alive.at(-1)!)).toFixed(1)} |`);
}
const two = (v: Village, a: string, b: string, what: 'real' | 'excess' | 'home') => (late(v, `home-${a}`, what) - late(v, `home-${b}`, what) + late(v, `free-${a}`, what) - late(v, `free-${b}`, what)) / 2;
const tests: [string, number[]][] = [
  ['1. company, built less everyone, over the two needs', villages.map((v) => two(v, 'built', 'everyone', 'real'))],
  ['2. at home at night, built less everyone, need met only at home', villages.map((v) => late(v, 'home-built', 'home') - late(v, 'home-everyone', 'home'))],
  ['3. company, everyone less none, over the two needs', villages.map((v) => two(v, 'everyone', 'none', 'real'))],
];
const ps = tests.map(([, d]) => signFlip(d));
const order = ps.map((_, i) => i).sort((a, b) => ps[a] - ps[b]);
const holm: number[] = [];
order.forEach((i, q) => (holm[i] = Math.min(1, Math.max(q > 0 ? holm[order[q - 1]] : 0, ps[i] * (ps.length - q)))));
const row = (name: string, d: number[], p = '', h = '') => `| ${name} | ${signed(mean(d))} | ${signed(mean(d) - (2.13 * sd(d)) / Math.sqrt(d.length))} to ${signed(mean(d) + (2.13 * sd(d)) / Math.sqrt(d.length))} | ${d.filter((x) => x > 0).length} of ${d.length} | ${p} | ${h} |`;
lines.push('', '## The tests', '', '| | mean difference | 95% interval | villages higher | p | Holm |', '|---|---|---|---|---|---|');
tests.forEach(([name, d], i) => lines.push(row(name, d, ps[i].toFixed(4), holm[i].toFixed(4))));
lines.push('', '## Estimates', '', '| | mean difference | 95% interval | villages higher | | |', '|---|---|---|---|---|---|');
lines.push(row('company, built less script, need met only at home', villages.map((v) => late(v, 'home-built', 'real') - late(v, 'home-script', 'real'))));
lines.push(row('at home at night, built less script, need met only at home', villages.map((v) => late(v, 'home-built', 'home') - late(v, 'home-script', 'home'))));
lines.push(row('company beyond chance, built less everyone, over the two needs', villages.map((v) => two(v, 'built', 'everyone', 'excess'))));
lines.push(row('at home at night, built less everyone, need not felt', villages.map((v) => late(v, 'free-built', 'home') - late(v, 'free-everyone', 'home'))));
lines.push(row('company, built less none, over the two needs', villages.map((v) => two(v, 'built', 'none', 'real'))));

if (runs.length > 0) {
  const seeds = [...new Set(runs.map((r) => r.seed))].sort((a, b) => a - b);
  const of = (arm: string, seed?: number) => runs.filter((r) => r.arm === arm && (seed === undefined || r.seed === seed));
  const sum = (l: readonly Run[], f: (r: Run) => number) => l.reduce((a, r) => a + f(r), 0);
  lines.push('', `## Part B: founders (seeds ${seeds[0]}–${seeds.at(-1)}, ${of('C').length} runs an arm of 100 founders)`, '', '| | C, as built | C0, everyone | C − C0 | seeds higher in C | p |', '|---|---|---|---|---|---|');
  const count = (name: string, f: (r: Run) => number) => {
    const d = seeds.map((s) => sum(of('C', s), f) - sum(of('C0', s), f));
    lines.push(`| ${name} | ${sum(of('C'), f)} | ${sum(of('C0'), f)} | ${sum(of('C'), f) - sum(of('C0'), f)} | ${d.filter((x) => x > 0).length} up, ${d.filter((x) => x < 0).length} down | ${signFlip(d).toFixed(4)} |`);
  };
  count('alive at day 48', (r) => r.alives[47]);
  count('alive at day 20', (r) => r.alives[19]);
  for (const [i, name] of [[1, 'starvation'], [2, 'thirst'], [11, 'animals'], [12, 'blows'], [4, 'cold'], [10, 'poison']] as const) count(`deaths by ${name}`, (r) => r.deaths[i]);
  count('walks back to where a person was last seen', (r) => r.gone);
  count('... that found them', (r) => r.found);
  const share = (name: string, top: (r: Run) => number, bottom: (r: Run) => number, digits = 3) => {
    const v = (l: readonly Run[]) => sum(l, top) / sum(l, bottom);
    const d = seeds.map((s) => v(of('C', s)) - v(of('C0', s)));
    lines.push(`| ${name} | ${v(of('C')).toFixed(digits)} | ${v(of('C0')).toFixed(digits)} | ${signed(v(of('C')) - v(of('C0')), digits)} | ${d.filter((x) => x > 0).length} up, ${d.filter((x) => x < 0).length} down | ${signFlip(d).toFixed(4)} |`);
  };
  share('share of founder-hours with another within 150 m', (r) => r.hourly.near, (r) => r.hourly.founders);
  share('separation felt, mean over those who can', (r) => r.hourly.felt, (r) => r.hourly.able, 4);
  share('share of their hours holding more than three bonds', (r) => r.hourly.overThree, (r) => r.hourly.able);
}
mkdirSync(`${here}logs`, { recursive: true });
writeFileSync(`${here}logs/analysis.md`, `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
