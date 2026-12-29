// The ladder: reads out/*.json written by ladder.ts, and E0's own pulled supports for the same valleys, and writes
// logs/<name>.md. Read-only.
//
//   node experiments/P4-ladder/analyse.ts [name=analysis]

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

interface Year {
  year: number;
  alive: number;
  born: number;
  deaths: number[];
  home: number;
  leaning: [number, number, number];
  netWaterShare: number;
  netKcal: number;
  eatenKcal: number;
  blows: number;
}
interface Valley {
  seed: number;
  site: boolean;
  there: number;
  raised: Year[];
  rungs: Record<string, { years: Year[] }>;
  unshown: Year[];
}
const CAUSES = ['', 'hunger', 'thirst', 'heat', 'cold', 'blood loss', 'infection', 'lightning', 'old age', 'birth defects', 'poison', 'animals', 'blows'];
const here = new URL('.', import.meta.url).pathname;
const valleys = readdirSync(`${here}out`)
  .filter((f) => /^\d+\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8')) as Valley)
  .filter((v) => v.site)
  .sort((a, b) => a.seed - b.seed);
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const signed = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`;
const growth = (y: Year[]) => (y.reduce((a, q) => a + q.born, 0) - y.reduce((a, q) => a + q.deaths.reduce((p, n) => p + n, 0), 0)) / y.length;

/** E0's number for a rung, over the same valleys, where it pulled that support. */
const before = new Map<string, number[]>();
for (const v of valleys) {
  const f = `${here}../E0-what-holds-people/data/${v.seed}.json.gz`;
  if (!existsSync(f)) continue;
  const old = JSON.parse(gunzipSync(readFileSync(f)).toString('utf8')) as { props: Record<string, { everyYear: Year[] }> };
  for (const [name, p] of Object.entries(old.props)) before.set(name.replace('prop-', ''), [...(before.get(name.replace('prop-', '')) ?? []), growth(p.everyYear)]);
}

const lines = [
  '# The ladder: what a village still needs from the script',
  '',
  `Written by \`analyse.ts\` from \`out/\`. Valleys ${valleys.map((v) => v.seed).join(', ')}; ${valleys.map((v) => v.there).join(', ')} people when copied. Growth: births less deaths a village-year over four years. A rung stands if its mean is 0 or more and at least five valleys of eight are.`,
  '',
  '| rung | growth | valleys at 0 or more | stands | E0, same valleys | alive after four years | blows on persons a village-year | deaths by cause, all valleys |',
  '|---|---|---|---|---|---|---|---|',
];
for (const name of Object.keys(valleys[0].rungs)) {
  const g = valleys.map((v) => growth(v.rungs[name].years));
  const up = g.filter((x) => x >= 0).length;
  const dead = new Float64Array(CAUSES.length);
  for (const v of valleys) for (const y of v.rungs[name].years) y.deaths.forEach((n, i) => (dead[i] += n));
  const causes = [...dead].map((n, i) => [n, CAUSES[i]] as const).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0]).map(([n, c]) => `${c} ${n}`).join(', ');
  const old = before.get(name);
  // Blows on persons (the act tally), kept in the log because results/<name> keeps only the last run's out/ (2026-12-29).
  const blows = mean(valleys.map((v) => mean(v.rungs[name].years.map((y) => y.blows))));
  lines.push(`| ${name} | **${signed(mean(g))}** | ${up} of ${g.length} | ${mean(g) >= 0 && up >= (5 / 8) * g.length ? '**yes**' : 'no'} | ${old ? signed(mean(old)) : ''} | ${mean(valleys.map((v) => v.rungs[name].years.at(-1)!.alive)).toFixed(1)} | ${blows.toFixed(0)} | ${causes || '–'} |`);
}
const last = (y: Year[]) => y.slice(-5);
const lean = (y: Year[], i: 0 | 1) => last(y).reduce((a, q) => a + q.leaning[i], 0) / Math.max(1, last(y).reduce((a, q) => a + q.leaning[2], 0));
lines.push('', '## Raised with nobody shown their first drinks and meals', '', '| the last five years of raising | shown | not shown |', '|---|---|---|');
const both = (name: string, f: (y: Year[]) => number, digits: number, percent = false) => {
  const s = (x: number) => (percent ? `${(100 * x).toFixed(digits)}%` : x.toFixed(digits));
  lines.push(`| ${name} | ${s(mean(valleys.map((v) => f(v.raised))))} | ${s(mean(valleys.map((v) => f(v.unshown))))} |`);
};
both('people at the end', (y) => y.at(-1)!.alive, 1);
both('of those 6 or older, with most of their food from the net', (y) => lean(y, 0), 1, true);
both('... most of their water', (y) => lean(y, 1), 1, true);
both('growth a year', (y) => growth(last(y)), 2);
mkdirSync(`${here}logs`, { recursive: true });
writeFileSync(`${here}logs/${process.argv[2] ?? 'analysis'}.md`, `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
