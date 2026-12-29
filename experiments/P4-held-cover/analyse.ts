// Step 4.6d2: reads out/<arm>-<seed>.json (held.ts) and prints the tables preregistration.md names, by arm, pooled over the
// valleys with a site and valley by valley. Nothing here is fitted; every number is a count or a mean over deaths.
//
//   node experiments/P4-held-cover/analyse.ts > experiments/P4-held-cover/logs/analysis.md

import { readFileSync, readdirSync } from 'node:fs';
import { DEATH_F } from '../P4-warmth/instrument.ts';

const dir = new URL('./out/', import.meta.url).pathname;
const CAUSES = ['', 'starvation', 'thirst', 'heat', 'cold', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poison', 'animals', 'blows'];
const AGES: [string, number, number][] = [['under 30 days', 0, 30 / 365], ['30 days–1', 30 / 365, 1], ['1–2.5', 1, 2.5], ['2.5–15', 2.5, 15], ['15 and over', 15, 999]];
const f = (name: (typeof DEATH_F)[number]) => DEATH_F.indexOf(name);
const median = (xs: number[]) => {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const fx = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '–');

type Run = Record<string, any>;
const runs: Run[] = readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => JSON.parse(readFileSync(dir + n, 'utf8')));
const seeds = [...new Set(runs.map((r) => r.seed))].sort((a, b) => a - b);
const of = (arm: string, seed: number) => runs.find((r) => r.arm === arm && r.seed === seed);
const sited = seeds.filter((s) => of('built', s)?.site && of('off', s)?.site);

console.log(`# 4.6d2 held cover: analysis\n\nValleys with both arms and a site: ${sited.join(', ')} (of ${seeds.join(', ')}).\n`);

// Checks.
console.log('## Checks\n');
for (const s of sited) {
  const b = of('built', s)!;
  const o = of('off', s)!;
  const firstBirth = (r: Run) => r.raised.findIndex((y: any) => y.born > 0);
  const checks = ['whole', 'warmth-0'].map((rung) => `${rung}: built ${b[rung].check.choices}/${b[rung].check.acts}, off ${o[rung].check.choices}/${o[rung].check.acts}`);
  console.log(`- ${s}: raised hashes ${b.raisedHash === o.raisedHash ? 'equal' : 'differ'} (first year with a birth: ${firstBirth(b) + 1}); choices recomputed / acts checked: ${checks.join('; ')}`);
}

// The rungs, pooled.
for (const rung of ['warmth-0', 'whole']) {
  console.log(`\n## \`${rung}\`, ${sited.length} valleys pooled, four years each\n`);
  console.log('| arm | born | died | births less deaths a village-year | dead of cold | under 30 days / 30 days–1 / 1–2.5 / 2.5–15 / 15+ | newborns dead of cold: median age, hours | their contact, mean of last 6 h | deaths by cause |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const arm of ['built', 'off']) {
    let born = 0;
    let died = 0;
    const cold: number[][] = [];
    const byCause = new Array(CAUSES.length).fill(0);
    for (const s of sited) {
      const r = of(arm, s)![rung];
      born += r.years.reduce((a: number, y: any) => a + y.born, 0);
      died += r.years.reduce((a: number, y: any) => a + y.deaths.reduce((p: number, q: number) => p + q, 0), 0);
      const n = DEATH_F.length;
      for (let i = 0; i < r.deaths.length; i += n) {
        const d = r.deaths.slice(i, i + n);
        byCause[d[f('cause')]] += 1;
        if (d[f('cause')] === 4) cold.push(d);
      }
    }
    const groups = AGES.map(([, lo, hi]) => cold.filter((d) => d[f('age')] >= lo && d[f('age')] < hi).length);
    const newborn = cold.filter((d) => d[f('age')] < 30 / 365);
    const causes = byCause.map((c, i) => (c > 0 && CAUSES[i] ? `${CAUSES[i]} ${c}` : '')).filter(Boolean).join(', ');
    console.log(`| ${arm} | ${born} | ${died} | ${fx((born - died) / (4 * sited.length))} | ${cold.length} | ${groups.join(' / ')} | ${fx(median(newborn.map((d) => d[f('age')] * 365 * 24)), 1)} | ${fx(mean(newborn.map((d) => d[f('contactMean6h')])), 3)} | ${causes} |`);
  }
  console.log('\nBy valley (births less deaths a village-year; dead of cold under 1):\n');
  console.log(`| arm | ${sited.join(' | ')} |`);
  console.log(`|---|${sited.map(() => '---').join('|')}|`);
  for (const arm of ['built', 'off']) {
    const cells = sited.map((s) => {
      const r = of(arm, s)![rung];
      const born = r.years.reduce((a: number, y: any) => a + y.born, 0);
      const died = r.years.reduce((a: number, y: any) => a + y.deaths.reduce((p: number, q: number) => p + q, 0), 0);
      let cold = 0;
      for (let i = 0; i < r.deaths.length; i += DEATH_F.length) if (r.deaths[i + f('cause')] === 4 && r.deaths[i + f('age')] < 1) cold++;
      return `${fx((born - died) / 4)}; ${cold}`;
    });
    console.log(`| ${arm} | ${cells.join(' | ')} |`);
  }
}

// The raising.
console.log('\n## The raising (25 years, warmth given by the script)\n');
console.log('| arm | born | died | dead of cold | people at the end |');
console.log('|---|---|---|---|---|');
for (const arm of ['built', 'off']) {
  let born = 0;
  let died = 0;
  let cold = 0;
  let there = 0;
  for (const s of sited) {
    const r = of(arm, s)!;
    born += r.raised.reduce((a: number, y: any) => a + y.born, 0);
    died += r.raised.reduce((a: number, y: any) => a + y.deaths.reduce((p: number, q: number) => p + q, 0), 0);
    cold += r.raisedDeaths[4] ?? 0;
    there += r.there;
  }
  console.log(`| ${arm} | ${born} | ${died} | ${cold} | ${there} |`);
}
