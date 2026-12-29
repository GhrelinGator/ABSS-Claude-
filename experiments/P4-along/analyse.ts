// 4.6f: reads out/ written by village.ts and writes logs/analysis.md. Read-only. Written with the preregistration,
// before any valley ran.
//
//   node experiments/P4-along/analyse.ts

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

type Row = (number | null)[];
interface Tally {
  looks: number;
  mismatches: number;
  largest: number;
  beyond: number;
  raised: number;
  builtSum: number;
  armSum: number;
  named: number[];
  unseen: number;
}
interface Future {
  alive: number[];
  real: Row;
  excess: Row;
  home: Row;
  wells: { people: number; pairs: number; together: number } | null;
  hash: string;
  tally: Tally | null;
}
interface Village {
  seed: number;
  site: boolean;
  there: number;
  futures: Record<string, Future>;
}
const here = new URL('.', import.meta.url).pathname;
const files = existsSync(`${here}out`) ? readdirSync(`${here}out`).filter((f) => f.startsWith('village-')) : [];
const raised = files.map((f) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8')) as Village).sort((a, b) => a.seed - b.seed);
const villages = raised.filter((v) => v.site && v.there >= 20);
const ARMS = ['along', 'reach', 'soon'] as const;

/** Exact two-sided sign-flip test on paired differences, one a village. */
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
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
const signed = (x: number, n = 3) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(n)}`;
/** Years 3 to 5 of one measure of one future of a village. */
const late = (v: Village, future: string, what: 'real' | 'excess' | 'home') => mean(v.futures[future][what].slice(2, 5).filter((x): x is number => x !== null));
/** Arm less built, averaged over the two needs. */
const two = (v: Village, arm: string, what: 'real' | 'excess' | 'home') => (late(v, `home-${arm}`, what) - late(v, 'home-built', what) + late(v, `none-${arm}`, what) - late(v, 'none-built', what)) / 2;
const share = (f: Future) => (f.wells && f.wells.pairs > 0 ? f.wells.together / f.wells.pairs : 0);
const row = (name: string, d: number[]) => `| ${name} | ${signed(mean(d))} | ${d.filter((x) => x > 0).length} up, ${d.filter((x) => x < 0).length} down | ${signFlip(d).toFixed(4)} |`;

const lines = [
  '# 4.6f: what would make people go along? A pilot by script',
  '',
  `Written by \`analyse.ts\` from \`out/\`. ${villages.length} of ${raised.length} villages (seeds ${raised[0]?.seed}–${raised.at(-1)?.seed}; the others had no site or fewer than 20 people), ${villages.map((v) => v.there).join(', ')} people when the gates opened. Read \`preregistration.md\` first.`,
  '',
];
if (villages.length > 0) {
  const names = Object.keys(villages[0].futures);
  lines.push('## Every future (means over villages; the 5-year ones over years 3 to 5)', '', '| future | company | beyond chance | at home at night | alive at the end | pairs at a well together |', '|---|---|---|---|---|---|');
  for (const f of names) {
    const wells = f.startsWith('wells');
    const m = (what: 'real' | 'excess' | 'home') => mean(villages.map((v) => (wells ? mean(v.futures[f][what].filter((x): x is number => x !== null)) : late(v, f, what))));
    const together = wells ? `${sum(villages.map((v) => v.futures[f].wells?.together ?? 0))} of ${sum(villages.map((v) => v.futures[f].wells?.pairs ?? 0))} (${mean(villages.map((v) => share(v.futures[f]))).toFixed(3)})` : '';
    lines.push(`| ${f} | ${m('real').toFixed(3)} | ${m('excess').toFixed(3)} | ${m('home').toFixed(3)} | ${mean(villages.map((v) => v.futures[f].alive.at(-1)!)).toFixed(1)} | ${together} |`);
  }
  lines.push('', '## The predictions', '', '| measure | arm − built | valleys | p (sign-flip) |', '|---|---|---|---|');
  for (const arm of ARMS) lines.push(row(`A1. company beyond chance, \`${arm}\`, over the two needs`, villages.map((v) => two(v, arm, 'excess'))));
  for (const arm of ARMS) lines.push(row(`A2. pairs at a well together, \`${arm}\``, villages.map((v) => share(v.futures[`wells-${arm}`]) - share(v.futures['wells-built']))));
  lines.push(row('A2. pairs at a well together, `built` − strangers', villages.map((v) => share(v.futures['wells-built']) - share(v.futures['wells-strangers']))));
  for (const arm of ARMS) lines.push(row(`A3. at home at night, \`${arm}\`, over the two needs`, villages.map((v) => two(v, arm, 'home'))));
  for (const arm of ARMS) lines.push(row(`company as lived, \`${arm}\`, over the two needs`, villages.map((v) => two(v, arm, 'real'))));
  lines.push('');
  for (const arm of ARMS) {
    const a = sum(villages.map((v) => v.futures[`wells-${arm}`].alive.at(-1)!));
    const b = sum(villages.map((v) => v.futures['wells-built'].alive.at(-1)!));
    lines.push(`- A4. Alive at the end of the wells year, \`${arm}\` against \`built\`: ${a} against ${b} (${signed((100 * (a - b)) / b, 1)}%).`);
  }
  lines.push('', '## A5, the instrument (summed over villages)', '', '| future | looks | differ from built | raised by the arm | mean drive, built → arm | closest named ≤0.9 / 0.9–10 / 10–61 / 61–150 m, out of sight |', '|---|---|---|---|---|---|');
  for (const f of names) {
    const ts = villages.map((v) => v.futures[f].tally).filter((t): t is Tally => t !== null);
    if (ts.length === 0) continue;
    const s = (k: (t: Tally) => number) => sum(ts.map(k));
    const looks = s((t) => t.looks);
    lines.push(`| ${f} | ${looks} | ${s((t) => t.mismatches)} (largest ${Math.max(...ts.map((t) => t.largest)).toExponential(1)}) | ${s((t) => t.raised)} (${((100 * s((t) => t.raised)) / looks).toFixed(1)}%) | ${(s((t) => t.builtSum) / looks).toFixed(3)} → ${(s((t) => t.armSum) / looks).toFixed(3)} | ${[0, 1, 2, 3].map((k) => s((t) => t.named[k])).join(' / ')}, ${s((t) => t.unseen)} |`);
  }
  const same = names.filter((f) => !f.endsWith('-built') && f !== 'wells-strangers').filter((f) => villages.every((v) => v.futures[f].hash === v.futures[f.replace(/-[a-z]+$/, '-built')].hash));
  lines.push('', `Futures whose hash equals \`built\`'s in every village (the arm never changed a choice): ${same.length > 0 ? same.join(', ') : 'none'}.`);
}
mkdirSync(`${here}logs`, { recursive: true });
writeFileSync(`${here}logs/analysis.md`, `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
