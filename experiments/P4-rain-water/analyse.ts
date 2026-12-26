// Side item 34: reads out/*.json written by rain.ts and writes logs/analysis.md. Read-only.
//
//   node experiments/P4-rain-water/analyse.ts

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

interface Run {
  seed: number;
  arm: string;
  die: number;
  days: number;
  alive: number;
  deaths: Record<string, number>;
  hollow: { cells: number; over5cm: number; over30cm: number; over1m: number };
  thirsty: number[];
  drinks: number[];
  daily: number[][];
  hash: string;
}

const here = new URL('.', import.meta.url).pathname;
const runs: Run[] = readdirSync(`${here}out`)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8')) as Run);
const seeds = [...new Set(runs.map((r) => r.seed))].sort((a, b) => a - b);
const dice = [...new Set(runs.map((r) => r.die))].sort((a, b) => a - b);
const get = (arm: string, seed: number, die: number) => runs.find((r) => r.arm === arm && r.seed === seed && r.die === die);
const L: Record<number, number> = { 11: 21, 12: 15, 13: 13, 14: 15, 15: 24, 16: 18, 17: 17, 18: 16, 19: 12, 20: 12, 21: 16, 22: 17, 23: 11, 24: 14, 25: 15, 26: 21 };
const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const f1 = (x: number) => x.toFixed(1);
const lines: string[] = [];
const out = (s = '') => lines.push(s);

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

out(`# Side item 34 described: seeds ${seeds.join(', ')}, dice ${dice.join(', ')}, 48 days, 100 founders`);
out();
out('Written by `analyse.ts` from `out/`. R: side item 34 as built; R0: the pipeline without `world.pools` (4.4l\'s L).');
out();

// 1. The check.
out('## 1. R0 at die 0 against 4.4l\'s L');
out();
out('| seed | L | R0 | R |');
out('|---|---|---|---|');
let sl = 0, s0 = 0, sr = 0, match = 0;
for (const s of seeds) {
  const r0 = get('R0', s, 0), r = get('R', s, 0);
  sl += L[s]; s0 += r0?.alive ?? 0; sr += r?.alive ?? 0;
  if (r0 && r0.alive === L[s]) match++;
  out(`| ${s} | ${L[s]} | ${r0?.alive ?? '–'} | ${r?.alive ?? '–'} |`);
}
out(`| **sum** | **${sl}** | **${s0}** | **${sr}** |`);
const thirst0 = seeds.reduce((a, s) => a + (get('R0', s, 0)?.deaths.dehydration ?? 0), 0);
out();
out(`R0 matches L on ${match} of ${seeds.length} seeds; deaths of thirst in R0 at die 0: ${thirst0} (L: 246).`);
out();

// 2. The world.
out('## 2. The world\'s rain water (die 0 of R; land and weather are the same in every throw)');
out();
out('| seed | hollow cells | ≥5 cm deep | ≥30 cm | ≥1 m | cells with standing water ≥5 cm: mean / max | days with runoff | days running | cells running on those days, mean |');
out('|---|---|---|---|---|---|---|---|---|');
const world: number[][] = [];
for (const s of seeds) {
  const r = get('R', s, 0);
  if (!r) continue;
  const d = r.daily;
  const wet = d.map((x) => x[1]);
  const runDays = d.filter((x) => x[2] > 0);
  const row = [r.hollow.cells, r.hollow.over5cm, r.hollow.over30cm, r.hollow.over1m, wet.reduce((a, b) => a + b, 0) / wet.length, Math.max(...wet), d.filter((x) => x[3] > 0).length, runDays.length, runDays.length ? runDays.reduce((a, x) => a + x[2], 0) / runDays.length : 0];
  world.push(row);
  out(`| ${s} | ${row[0]} | ${row[1]} | ${row[2]} | ${row[3]} | ${f1(row[4])} / ${row[5]} | ${row[6]} | ${row[7]} | ${Math.round(row[8])} |`);
}
const mean = (i: number) => world.reduce((a, r) => a + r[i], 0) / world.length;
out(`| **mean** | ${f1(mean(0))} | ${f1(mean(1))} | ${f1(mean(2))} | ${f1(mean(3))} | ${f1(mean(4))} / ${f1(mean(5))} | ${f1(mean(6))} | ${f1(mean(7))} | ${Math.round(mean(8))} |`);
out();
out(`The map has ${512 * 512} cells of 100 m; a day is counted at noon (days 1–${runs[0]?.days ?? 48}).`);
out();

// 3. Distance.
out('## 3. Distance from living founders to drinkable water (noon each day, founder-days)');
out();
out('| arm | days | founder-days | to permanent water, mean m | to any drinkable water, mean m | any ≤150 m | ≤500 m | ≤1 km | permanent ≤150 m | ≤500 m | ≤1 km |');
out('|---|---|---|---|---|---|---|---|---|---|---|');
for (const arm of ['R', 'R0']) {
  for (const which of ['all', 'running', 'not running', '1–10', '11–20', '21–30', '31–40', '41–48']) {
    const acc = new Array(9).fill(0);
    let n = 0;
    for (const r of runs) {
      if (r.arm !== arm) continue;
      // The world's running days are R's (the same weather in R0).
      const rr = get('R', r.seed, 0);
      for (let q = 0; q < r.daily.length; q++) {
        const x = r.daily[q];
        const day = x[0];
        const ran = rr ? rr.daily[q][2] > 0 : false;
        if (which === 'running' && !ran) continue;
        if (which === 'not running' && ran) continue;
        if (which.includes('–')) {
          const [a, b] = which.split('–').map(Number);
          if (day < a || day > b) continue;
        }
        const w = x[4];
        n += w;
        for (let i = 0; i < 8; i++) acc[i] += x[5 + i] * w;
      }
    }
    if (n === 0) continue;
    out(`| ${arm} | ${which} | ${n} | ${Math.round(acc[0] / n)} | ${Math.round(acc[1] / n)} | ${pct(acc[2] / n)} | ${pct(acc[3] / n)} | ${pct(acc[4] / n)} | ${pct(acc[5] / n)} | ${pct(acc[6] / n)} | ${pct(acc[7] / n)} |`);
  }
}
out();
out('All throws pooled. In R0 "any" is permanent water only.');
out();

// 4. Founders.
out('## 4. Founders alive at day 48 (mean over the throws, per seed)');
out();
out(`| seed | ${dice.map((d) => `R d${d}`).join(' | ')} | ${dice.map((d) => `R0 d${d}`).join(' | ')} | R mean | R0 mean | R − R0 |`);
out(`|---|${dice.map(() => '---|').join('')}${dice.map(() => '---|').join('')}---|---|---|`);
const diffs: number[] = [];
let mr = 0, m0 = 0;
for (const s of seeds) {
  const rv = dice.map((d) => get('R', s, d)?.alive ?? NaN);
  const r0v = dice.map((d) => get('R0', s, d)?.alive ?? NaN);
  const a = rv.reduce((x, y) => x + y, 0) / rv.length;
  const b = r0v.reduce((x, y) => x + y, 0) / r0v.length;
  mr += a; m0 += b;
  diffs.push(a - b);
  out(`| ${s} | ${rv.join(' | ')} | ${r0v.join(' | ')} | ${f1(a)} | ${f1(b)} | ${f1(a - b)} |`);
}
out(`| **sum** | ${dice.map((d) => seeds.reduce((x, s) => x + (get('R', s, d)?.alive ?? 0), 0)).join(' | ')} | ${dice.map((d) => seeds.reduce((x, s) => x + (get('R0', s, d)?.alive ?? 0), 0)).join(' | ')} | **${f1(mr)}** | **${f1(m0)}** | **${f1(mr - m0)}** |`);
out();
out(`R above R0 in ${diffs.filter((d) => d > 0).length} seeds, below in ${diffs.filter((d) => d < 0).length}; exact sign-flip p = ${signFlip(diffs).toFixed(3)}.`);
out();
out('### Deaths in days 1–48 by cause (mean per throw, summed over seeds)');
out();
const causes = [...new Set(runs.flatMap((r) => Object.keys(r.deaths)))].sort();
out('| cause | R | R0 | R at die 0 | R0 at die 0 |');
out('|---|---|---|---|---|');
const thirstDiffs: number[] = [];
for (const c of causes) {
  const m = (arm: string) => runs.filter((r) => r.arm === arm).reduce((a, r) => a + (r.deaths[c] ?? 0), 0) / dice.length;
  const z = (arm: string) => runs.filter((r) => r.arm === arm && r.die === 0).reduce((a, r) => a + (r.deaths[c] ?? 0), 0);
  out(`| ${c} | ${f1(m('R'))} | ${f1(m('R0'))} | ${z('R')} | ${z('R0')} |`);
}
for (const s of seeds) {
  const t = (arm: string) => dice.reduce((a, d) => a + (get(arm, s, d)?.deaths.dehydration ?? 0), 0) / dice.length;
  thirstDiffs.push(t('R') - t('R0'));
}
out();
out(`Deaths of thirst, R − R0 per seed (mean over throws): lower in R on ${thirstDiffs.filter((d) => d < 0).length} seeds, higher on ${thirstDiffs.filter((d) => d > 0).length}; exact sign-flip p = ${signFlip(thirstDiffs).toFixed(3)}.`);
out();

// 5. Thirsty choices and drinks.
out('## 5. Thirsty choices and drinks');
out();
out('Thirsty: felt thirst above 0.5 at the mind\'s recall. Offered: a drink among the candidates (any; on a cell of rain water in sight). Drinks begun and kg drunk by founders, on permanent water and on rain water.');
out();
out('| arm | throws | days | choices | thirsty | drink offered | rain water offered | drinks begun, permanent / rain | kg drunk, permanent / rain |');
out('|---|---|---|---|---|---|---|---|---|');
const windows = ['1–10', '11–20', '21–30', '31–40', '41–48'];
for (const arm of ['R', 'R0']) {
  for (const which of ['die 0', 'all']) {
    for (let w = -1; w < 5; w++) {
      const t = [0, 0, 0, 0];
      const dr = [0, 0, 0, 0];
      for (const r of runs) {
        if (r.arm !== arm || (which === 'die 0' && r.die !== 0)) continue;
        for (let q = 0; q < 5; q++) {
          if (w >= 0 && q !== w) continue;
          for (let i = 0; i < 4; i++) {
            t[i] += r.thirsty[q * 4 + i];
            dr[i] += r.drinks[q * 4 + i];
          }
        }
      }
      out(`| ${arm} | ${which} | ${w < 0 ? '1–48' : windows[w]} | ${t[3]} | ${t[0]} (${pct(t[0] / t[3])}) | ${pct(t[1] / t[0])} | ${pct(t[2] / t[0])} | ${dr[0]} / ${dr[1]} | ${Math.round(dr[2])} / ${Math.round(dr[3])} |`);
    }
  }
}
out();
mkdirSync(`${here}logs`, { recursive: true });
writeFileSync(`${here}logs/analysis.md`, lines.join('\n') + '\n');
console.log(lines.slice(0, 200).join('\n'));
