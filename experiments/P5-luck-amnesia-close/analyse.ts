// Reads out/ and prints the markdown kept in logs/analysis.md (preregistration.md says what each number is for).
//   node experiments/P5-luck-amnesia-close/analyse.ts
import { readFileSync, readdirSync } from 'node:fs';

const dir = `${new URL('.', import.meta.url).pathname}out/`;
const load = (p: string): any[] => readdirSync(dir).filter((f) => f.startsWith(p)).map((f) => JSON.parse(readFileSync(dir + f, 'utf8')));
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
const mean = (v: number[]) => sum(v) / v.length;
const sd = (v: number[]) => { const m = mean(v); return Math.sqrt(sum(v.map((x) => (x - m) ** 2)) / (v.length - 1)); };
const CAUSE = ['', 'starvation', 'dehydration', 'heat', 'cold', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poisoning', 'animals', 'blows'];
const p = (s = '') => console.log(s);

p('# Luck, amnesia, starting close: the numbers');
p('\nWritten by `analyse.ts` from `out/`.\n\n## 1. Luck\n');
const luck = load('luck-');
const seeds = [...new Set(luck.map((r) => r.seed))].sort((a, b) => a - b);
p('| group | throws | alive at day 48: ordinary run | mean | least–most | sd | sd if every founder had the same chance |\n|---|---|---|---|---|---|---|');
let varSum = 0;
let meanSum = 0;
const fate: { s: number; f: number; sex: number; fat: number; v: number[] }[] = [];
for (const s of seeds) {
  const rs = luck.filter((r) => r.seed === s).sort((a, b) => a.die - b.die);
  const n = rs.map((r) => sum(r.lived));
  const m = mean(n);
  varSum += sd(n) ** 2;
  meanSum += m;
  p(`| ${s} | ${n.length} | ${n[0]} | ${m.toFixed(1)} | ${Math.min(...n)}–${Math.max(...n)} | ${sd(n).toFixed(1)} | ${Math.sqrt((m * (100 - m)) / 100).toFixed(1)} |`);
  for (let f = 0; f < rs[0].lived.length; f++) fate.push({ s, f, sex: rs[0].people[f].sex, fat: rs[0].people[f].fat, v: rs.map((r) => r.lived[f]) });
}
const sdSum = Math.sqrt(varSum);
p(`\nEight groups together: mean ${meanSum.toFixed(0)} of 800 alive, sd ${sdSum.toFixed(1)}. Two arms of eight groups differ by more than **${(1.96 * Math.SQRT2 * sdSum).toFixed(0)}** by chance less than 1 time in 20.`);
const k = fate[0].v.length;
const icc = (rows: typeof fate, centre: (r: (typeof fate)[0]) => number) => {
  // One-way ANOVA on 0/1 fates, with each founder's expected level (centre) taken out of the between part.
  const msw = sum(rows.map((r) => { const m = mean(r.v); return sum(r.v.map((x) => (x - m) ** 2)); })) / (rows.length * (k - 1));
  const msb = (k * sum(rows.map((r) => (mean(r.v) - centre(r)) ** 2))) / (rows.length - 1);
  return { between: Math.max(0, (msb - msw) / k), within: msw };
};
const all = mean(fate.map((r) => mean(r.v)));
const total = icc(fate, () => all);
const share = total.between / (total.between + total.within);
p(`\nOf the variance in founders' fates, **${(100 * share).toFixed(1)}%** is the founder's (with its place and group), ${(100 - 100 * share).toFixed(1)}% luck.`);
const bySex = (x: number) => mean(fate.filter((r) => r.sex === x).map((r) => mean(r.v)));
const sexRes = icc(fate, (r) => bySex(r.sex));
const cell = new Map<string, number[]>();
for (const x of [...new Set(fate.map((r) => r.sex))]) {
  const g = fate.filter((r) => r.sex === x).sort((a, b) => a.fat - b.fat);
  g.forEach((r, i) => { const q = `${x}:${Math.floor((5 * i) / g.length)}`; (r as any).q = q; cell.set(q, [...(cell.get(q) ?? []), mean(r.v)]); });
}
const fatRes = icc(fate, (r) => mean(cell.get((r as any).q)!));
p(`Of the founder's part, sex takes ${(100 * (1 - sexRes.between / total.between)).toFixed(0)}%, sex and fat fifths together ${(100 * (1 - fatRes.between / total.between)).toFixed(0)}%.`);
p('\n| chance of living a year, by fat at the start (leanest fifth to fattest) | 1 | 2 | 3 | 4 | 5 | all |\n|---|---|---|---|---|---|---|');
for (const x of [...new Set(fate.map((r) => r.sex))].sort()) p(`| sex ${x} | ${[0, 1, 2, 3, 4].map((q) => mean(cell.get(`${x}:${q}`)!).toFixed(2)).join(' | ')} | ${bySex(x).toFixed(2)} |`);
const ps = fate.map((r) => mean(r.v)).sort((a, b) => a - b);
p(`\nFounders who never lived a year in ${k} throws: ${ps.filter((x) => x === 0).length} of ${ps.length}; who lived in at least half: ${ps.filter((x) => x >= 0.5).length}; in every one: ${ps.filter((x) => x === 1).length}; best ${ps[ps.length - 1].toFixed(2)}.`);

p('\n## 2. Amnesia\n');
const am = load('amnesia-').sort((a, b) => a.seed - b.seed);
p('| world | alive at day 48 | 48 days later, mean of throws: kept all | memory wiped, skill kept | all wiped |\n|---|---|---|---|---|');
const diffs: number[] = [];
const tot: Record<string, [number, number]> = { K: [0, 0], M: [0, 0], W: [0, 0] };
const cause: Record<string, number[]> = { K: [], M: [], W: [] };
const e: Record<string, [number, number]> = { K: [0, 0], M: [0, 0], W: [0, 0] };
const curve: Record<string, number[]> = { K: [], M: [], W: [] };
for (const w of am) {
  const a = (x: string) => w.rows.filter((r: any) => r.arm === x);
  const m = (x: string) => mean(a(x).map((r: any) => sum(r.lived)));
  p(`| ${w.seed} | ${w.rows[0].start} | ${m('K').toFixed(1)} | ${m('M').toFixed(1)} | ${m('W').toFixed(1)} |`);
  diffs.push(m('K') - m('W'));
  for (const x of ['K', 'M', 'W']) for (const r of a(x)) {
    tot[x][0] += sum(r.lived); tot[x][1] += r.start;
    r.deaths.forEach((d: number, i: number) => (cause[x][i] = (cause[x][i] ?? 0) + d));
    r.alive.forEach((d: number, i: number) => (curve[x][i] = (curve[x][i] ?? 0) + d));
    for (const q of r.kcal) if (q.length) { e[x][0] += q[0]; e[x][1] += q[1]; }
  }
}
const sh = (x: string) => tot[x][0] / tot[x][1];
let ge = 0;
const obs = Math.abs(sum(diffs));
for (let i = 0; i < 2 ** diffs.length; i++) { let t = 0; for (let j = 0; j < diffs.length; j++) t += (i >> j) & 1 ? diffs[j] : -diffs[j]; if (Math.abs(t) >= obs - 1e-9) ge++; }
p(`\nShare alive 48 days later: kept ${sh('K').toFixed(3)}, memory wiped ${sh('M').toFixed(3)}, all wiped ${sh('W').toFixed(3)}. **W ÷ K ${(sh('W') / sh('K')).toFixed(2)}**, M ÷ K ${(sh('M') / sh('K')).toFixed(2)}; sign-flip over ${diffs.length} worlds p = ${(ge / 2 ** diffs.length).toFixed(4)}.`);
p(`Eaten ÷ spent, first ten days (those who lived them): kept ${(e.K[0] / e.K[1]).toFixed(2)}, memory wiped ${(e.M[0] / e.M[1]).toFixed(2)}, all wiped ${(e.W[0] / e.W[1]).toFixed(2)}.`);
p('\n| share alive after | 8 | 16 | 24 | 32 | 40 | 48 days |\n|---|---|---|---|---|---|---|');
for (const x of ['K', 'M', 'W']) p(`| ${x} | ${[8, 16, 24, 32, 40, 48].map((d) => (curve[x][d - 1] / tot[x][1]).toFixed(2)).join(' | ')} |`);
p('\n| deaths | kept | memory wiped | all wiped |\n|---|---|---|---|');
CAUSE.forEach((c, i) => { if (c && (cause.K[i] || cause.M[i] || cause.W[i])) p(`| ${c} | ${cause.K[i]} | ${cause.M[i]} | ${cause.W[i]} |`); });

p('\n## 3. Starting close\n');
const cl = load('close-');
for (const world of ['kept', 'plain']) {
  p(`### The ${world} world (8 groups of 100 a row)\n`);
  p('| start within | alive day 24 / 48 | awake time with someone within 60 m, by 8-day stretch | within 23 m, first / last stretch | nearest person, median m, first / last | signals begun / delivered | words two share | gives / matings / conceptions | starved / thirst / animals / blows |\n|---|---|---|---|---|---|---|---|---|');
  for (const r of [3000, 1000, 300, 100]) {
    const v = cl.filter((x) => x.world === world && x.radiusM === r);
    const co = v[0].co.map((_: any, i: number) => [0, 1, 2].map((j) => sum(v.map((x) => x.co[i][j]))));
    const med = (i: number) => { const m = v.map((x) => x.median[i]).filter((x) => x !== null && Number.isFinite(x)).sort((a, b) => a - b); return Math.round(mean([m[Math.floor((m.length - 1) / 2)], m[Math.ceil((m.length - 1) / 2)]])); };
    const D = (i: number) => sum(v.map((x) => x.deaths[i]));
    const L = co.length - 1;
    p(`| ${r} m | ${sum(v.map((x) => x.alive[2]))} / ${sum(v.map((x) => x.alive[5]))} | ${co.map((c: number[]) => (c[2] / c[0]).toFixed(2)).join(', ')} | ${(co[0][1] / co[0][0]).toFixed(3)} / ${(co[L][1] / co[L][0]).toFixed(3)} | ${med(0)} / ${med(L)} | ${sum(v.map((x) => x.signals))} / ${sum(v.map((x) => x.delivered))} | ${v[0].words.map((_: any, i: number) => sum(v.map((x) => x.words[i]))).join(', ')} | ${sum(v.map((x) => x.gives))} / ${sum(v.map((x) => x.mates))} / ${sum(v.map((x) => x.births[0]))} | ${D(1)} / ${D(2)} / ${D(11)} / ${D(12)} |`);
  }
  p();
}
