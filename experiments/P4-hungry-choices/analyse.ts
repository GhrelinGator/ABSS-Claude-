// 4.4h: reads choices.ts's out/*.json and prints the measures preregistered in preregistration.md (markdown).
//
//   node experiments/P4-hungry-choices/analyse.ts [outDir]
//
// Seeds are pooled by summing counts (ratios of sums, not means of ratios). "Live" are founders alive at the end of
// day 48; "die" died before. Nothing here is a statistical test: the preregistered bars are fixed thresholds.

import { readFileSync, readdirSync } from 'node:fs';

const dir = process.argv[2] ?? new URL('./out/', import.meta.url).pathname;
type Cell = {
  n: number; eatOffered: number; eatSeen: number; eatRem: number; eatHeld: number; drop: number[]; dark: number; darkNoEat: number;
  winCat: number[]; winHours: number[]; winArgmax: number; eatArgmax: number; eatArgmaxLost: number; pEat: number; eatWins: number;
  pEatOffered: number; eatWinsOffered: number; need: number; temp: number; hunger: number;
  beatN: number; beat: number[]; beatWin: number[]; beatEat: number[]; eatMuH: number; eatSpread: number; eatRelief: number;
  mass: number[]; count: number[]; beatByCat: number[][]; beatByCatN: number[];
};
type MealCell = { n: number; kcal: number[]; hours: number; work: number; walkM: number; end: number[]; channel: number[]; source: number[]; kind: number[]; kcalByEnd: number[] };
type Run = {
  seed: number; arm: string; days: number; founders: number; alive: number; deaths: Record<string, number>; ablated: number;
  check: { decisions: number; actChecked: number; actSkipped: number; forced: number };
  cats: string[]; terms: string[]; ends: string[]; allDec: number[];
  dec: Cell[][]; meals: MealCell[][][]; hungry: number[][][]; hungryAte: number[][][]; energy: number[][][]; fates: number[];
};
const runs: Run[] = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Run);
const ARMS = ['A', 'cur0', 'need0', 'rest0', 'temp'].filter((a) => runs.some((r) => r.arm === a));
const of = (arm: string) => runs.filter((r) => r.arm === arm).sort((a, b) => a.seed - b.seed);
const A = of('A');
if (A.length === 0) throw new Error('no runs of arm A');
const CAT = A[0].cats;
const TERMS = A[0].terms;
const END = A[0].ends;
const NCAT = CAT.length;
const NT = TERMS.length;
const WIN = ['1–10', '11–20', '21–30', '31–40', '41–48'];
const NW = WIN.length;
const FATE = ['live', 'die'];
const isEat = (k: number) => k <= 2;
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const pct = (x: number, d = 0) => (Number.isFinite(x) ? `${(100 * x).toFixed(d)}%` : '–');
const f2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2) : '–');
const f3 = (x: number) => (Number.isFinite(x) ? x.toFixed(3) : '–');
const median = (a: number[]) => {
  if (a.length === 0) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Pool Cells over runs, windows `ws` and fates `fs`. */
function pool(rs: Run[], ws: number[], fs: number[]): Cell {
  const z = (n: number) => new Array(n).fill(0);
  const c: Cell = {
    n: 0, eatOffered: 0, eatSeen: 0, eatRem: 0, eatHeld: 0, drop: z(4), dark: 0, darkNoEat: 0, winCat: z(NCAT), winHours: z(NCAT),
    winArgmax: 0, eatArgmax: 0, eatArgmaxLost: 0, pEat: 0, eatWins: 0, pEatOffered: 0, eatWinsOffered: 0, need: 0, temp: 0, hunger: 0,
    beatN: 0, beat: z(NT), beatWin: z(NT), beatEat: z(NT), eatMuH: 0, eatSpread: 0, eatRelief: 0, mass: z(NCAT), count: z(NCAT),
    beatByCat: Array.from({ length: NCAT }, () => z(NT)), beatByCatN: z(NCAT),
  };
  for (const r of rs) {
    for (const w of ws) {
      for (const f of fs) {
        const s = r.dec[w][f];
        for (const k of Object.keys(c) as (keyof Cell)[]) {
          const v = s[k] as unknown;
          if (typeof v === 'number') (c[k] as number) += v;
          else if (Array.isArray(v) && typeof v[0] === 'number') (v as number[]).forEach((x, i) => ((c[k] as number[])[i] += x));
          else if (Array.isArray(v)) (v as number[][]).forEach((row, i) => row.forEach((x, j) => ((c[k] as number[][])[i][j] += x)));
        }
      }
    }
  }
  return c;
}
function poolMeals(rs: Run[], ws: number[], fs: number[], hungry: number): MealCell {
  const z = (n: number) => new Array(n).fill(0);
  const m: MealCell = { n: 0, kcal: [], hours: 0, work: 0, walkM: 0, end: z(END.length), channel: z(8), source: z(3), kind: z(4), kcalByEnd: z(END.length) };
  for (const r of rs) for (const w of ws) for (const f of fs) {
    const s = r.meals[w][f][hungry];
    m.n += s.n;
    m.kcal.push(...s.kcal);
    m.hours += s.hours;
    m.work += s.work;
    m.walkM += s.walkM;
    s.end.forEach((x, i) => (m.end[i] += x));
    s.kcalByEnd.forEach((x, i) => (m.kcalByEnd[i] += x));
    s.channel.forEach((x, i) => (m.channel[i] += x));
    s.source.forEach((x, i) => (m.source[i] += x));
    s.kind.forEach((x, i) => (m.kind[i] += x));
  }
  return m;
}
/** Hungry ticks by category (and with food going down), pooled. */
function hungryTicks(rs: Run[], ws: number[], fs: number[]): [number[], number[]] {
  const h = new Array(NCAT).fill(0);
  const a = new Array(NCAT).fill(0);
  for (const r of rs) for (const w of ws) for (const f of fs) {
    r.hungry[w][f].forEach((x, i) => (h[i] += x));
    r.hungryAte[w][f].forEach((x, i) => (a[i] += x));
  }
  return [h, a];
}
function eatSpent(rs: Run[], ws: number[], fs = [0, 1]): number {
  let i = 0;
  let o = 0;
  for (const r of rs) for (const w of ws) for (const f of fs) {
    i += r.energy[w][f][0];
    o += r.energy[w][f][1];
  }
  return i / o;
}
const L2 = (rs: Run[], ws: number[], fs = [0, 1]) => {
  const [h, a] = hungryTicks(rs, ws, fs);
  return sum(a) / sum(h);
};
const ALLW = [0, 1, 2, 3, 4];
const BOTH = [0, 1];
const out: string[] = [];
const p = (s = '') => out.push(s);

p(`# 4.4h analysis (generated by \`analyse.ts\`)`);
p();
p(`Runs: ${ARMS.map((a) => `${a} seeds ${of(a).map((r) => r.seed).join(', ')}`).join('; ')}. 48 days, 100 founders each.`);
const chk = runs.reduce((s, r) => [s[0] + r.check.decisions, s[1] + r.check.actChecked, s[2] + r.check.actSkipped], [0, 0, 0]);
p(`Instrument check: ${chk[0]} choices recomputed with every softmax weight equal to the choice's own, ${chk[1]} acts drawn equal to the act begun (${chk[2]} not checkable: the chooser died in the tick).`);
p();

// ---- Measure 1
p('## 1. Was eating among the candidates? (arm A, hungry decisions)');
p();
p('| days | fate | hungry decisions | eating offered | seen | remembered | held | not offered: cap | none seen, food ≤150 m | none seen or near | in the dark |');
p('|---|---|---|---|---|---|---|---|---|---|---|');
for (let w = 0; w < NW; w++) {
  for (const f of [0, 1, -1]) {
    const c = pool(A, [w], f < 0 ? BOTH : [f]);
    if (c.n === 0) continue;
    p(`| ${WIN[w]} | ${f < 0 ? 'all' : FATE[f]} | ${c.n} | ${pct(c.eatOffered / c.n, 1)} | ${pct(c.eatSeen / c.n)} | ${pct(c.eatRem / c.n)} | ${pct(c.eatHeld / c.n)} | ${pct(c.drop[1] / c.n, 2)} | ${pct(c.drop[2] / c.n, 2)} | ${pct(c.drop[3] / c.n, 2)} | ${pct(c.dark / c.n)} |`);
  }
}
{
  const c = pool(A, ALLW, BOTH);
  p();
  p(`All windows: eating offered in ${pct(c.eatOffered / c.n, 1)} of ${c.n} hungry decisions; of the ${c.n - c.eatOffered} without it, ${c.darkNoEat} were in the dark. Every hungry decision of every founder, by seed: ${A.map((r) => pct(pool([r], ALLW, BOTH).eatOffered / pool([r], ALLW, BOTH).n, 1)).join(', ')}.`);
}
p();

// ---- Measure 2
p('## 2. What won, and what beat eating (arm A)');
p();
p('### Winners of hungry decisions with eating offered (share of decisions)');
p();
const shown = CAT.map((_, i) => i);
p(`| days | fate | n | ${shown.map((i) => CAT[i]).join(' | ')} |`);
p(`|---|---|---|${shown.map(() => '---').join('|')}|`);
for (let w = 0; w < NW; w++) {
  for (const f of [0, 1]) {
    const c = pool(A, [w], [f]);
    if (c.n === 0) continue;
    // winCat counts include decisions without eating offered; those are under 1% (measure 1).
    p(`| ${WIN[w]} | ${FATE[f]} | ${c.n} | ${shown.map((i) => pct(c.winCat[i] / c.n, 1)).join(' | ')} |`);
  }
}
p();
p('(Winners are counted over all hungry decisions; decisions without eating offered are the small share in measure 1.)');
p();
p('### Eating\'s share, the draw, and the best-valued candidate (hungry decisions with eating offered)');
p();
p('| days | fate | eating won | softmax\'s expected share for eating | winner was best-valued | eating was best-valued | eating best-valued but lost the draw | best eating predicts hunger relief (μ < −0.01) | mean μ hunger, best eating | mean √v, best eating | mean unmet need N | mean hunger | mean temperature |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (let w = 0; w < NW; w++) {
  for (const f of [0, 1, -1]) {
    const c = pool(A, [w], f < 0 ? BOTH : [f]);
    if (c.eatOffered === 0) continue;
    const o = c.eatOffered;
    p(`| ${WIN[w]} | ${f < 0 ? 'all' : FATE[f]} | ${pct(c.eatWinsOffered / o, 1)} | ${pct(c.pEatOffered / o, 1)} | ${pct(c.winArgmax / c.n, 1)} | ${pct(c.eatArgmax / o, 1)} | ${pct(c.eatArgmaxLost / o, 1)} | ${pct(c.eatRelief / o)} | ${f3(c.eatMuH / o)} | ${f3(c.eatSpread / o)} | ${f2(c.need / c.n)} | ${f2(c.hunger / c.n)} | ${f3(c.temp / c.n)} |`);
  }
}
p();
p('### Softmax weight by kind of candidate, and candidates by kind (hungry decisions, all windows)');
p();
{
  const c = pool(A, ALLW, BOTH);
  p(`| kind | mean candidates | mean share of the softmax |`);
  p('|---|---|---|');
  for (let i = 0; i < NCAT; i++) if (c.count[i] > 0) p(`| ${CAT[i]} | ${f2(c.count[i] / c.n)} | ${pct(c.mass[i] / c.n, 1)} |`);
}
p();
p('### What beat eating, term by term: mean of (winner − best eating candidate) where something else won');
p();
p('Positive favours the winner. The hunger term is the relief each is predicted to bring hunger; the two bonus terms are `curiosity` × √v and `needCuriosity` × N × √v.');
p();
p(`| days | fate | n | ${TERMS.join(' | ')} | total |`);
p(`|---|---|---|${TERMS.map(() => '---').join('|')}|---|`);
for (let w = 0; w < NW; w++) {
  for (const f of [0, 1, -1]) {
    const c = pool(A, [w], f < 0 ? BOTH : [f]);
    if (c.beatN === 0) continue;
    p(`| ${WIN[w]} | ${f < 0 ? 'all' : FATE[f]} | ${c.beatN} | ${c.beat.map((x) => f3(x / c.beatN)).join(' | ')} | ${f3(sum(c.beat) / c.beatN)} |`);
  }
}
p();
p('Levels behind the differences, days 1–10, both fates (mean of each term):');
p();
{
  const c = pool(A, [0], BOTH);
  p(`| | ${TERMS.join(' | ')} | total |`);
  p(`|---|${TERMS.map(() => '---').join('|')}|---|`);
  p(`| winner | ${c.beatWin.map((x) => f3(x / c.beatN)).join(' | ')} | ${f3(sum(c.beatWin) / c.beatN)} |`);
  p(`| best eating | ${c.beatEat.map((x) => f3(x / c.beatN)).join(' | ')} | ${f3(sum(c.beatEat) / c.beatN)} |`);
}
p();
p('By what won (all windows, both fates; kinds winning at least 1% of these decisions):');
p();
{
  const c = pool(A, ALLW, BOTH);
  p(`| winner | n | ${TERMS.join(' | ')} | total |`);
  p(`|---|---|${TERMS.map(() => '---').join('|')}|---|`);
  for (let k = 0; k < NCAT; k++) {
    const n = c.beatByCatN[k];
    if (n < 0.01 * c.beatN) continue;
    p(`| ${CAT[k]} | ${n} | ${c.beatByCat[k].map((x) => f3(x / n)).join(' | ')} | ${f3(sum(c.beatByCat[k]) / n)} |`);
  }
}
p();
p('### Hungry hours by what the body is at (arm A; hunger > 0.5 at the end of a tick)');
p();
p(`| days | fate | hungry hours a founder-day alive | food going down | ${CAT.join(' | ')} |`);
p(`|---|---|---|---|${CAT.map(() => '---').join('|')}|`);
for (let w = 0; w < NW; w++) {
  for (const f of [0, 1]) {
    const [h, a] = hungryTicks(A, [w], [f]);
    const tot = sum(h);
    if (tot === 0) continue;
    let ticks = 0;
    for (const r of A) ticks += r.energy[w][f][2];
    p(`| ${WIN[w]} | ${FATE[f]} | ${f2((tot / ticks) * 24)} | ${pct(sum(a) / tot, 1)} | ${h.map((x) => pct(x / tot, 1)).join(' | ')} |`);
  }
}
p();
p('Food going down while at each kind (share of hungry ticks at that kind with energy taken in), all windows:');
{
  const [h, a] = hungryTicks(A, ALLW, BOTH);
  p();
  p(`| ${CAT.join(' | ')} |`);
  p(`|${CAT.map(() => '---').join('|')}|`);
  p(`| ${h.map((x, i) => (x > 0 ? pct(a[i] / x, 1) : '–')).join(' | ')} |`);
}
p();

// ---- Measure 3
p('## 3. Meals (arm A): consume on a plant, carcass or portion');
p();
p(`| days | begun | fate | meals | got nothing | median kcal (if any) | mean kcal | mean hours | mean hours of work | mean metres to the food | ${END.join(' | ')} |`);
p(`|---|---|---|---|---|---|---|---|---|---|${END.map(() => '---').join('|')}|`);
for (let w = 0; w < NW; w++) {
  for (const hg of [1, 0]) {
    for (const f of [0, 1]) {
      const m = poolMeals(A, [w], [f], hg);
      if (m.n === 0) continue;
      const got = m.kcal.filter((k) => k > 0);
      p(`| ${WIN[w]} | ${hg ? 'hungry' : 'not hungry'} | ${FATE[f]} | ${m.n} | ${pct((m.n - got.length) / m.n)} | ${median(got)} | ${(sum(m.kcal) / m.n).toFixed(0)} | ${f2(m.hours / m.n)} | ${f2(m.work / m.n)} | ${(m.walkM / m.n).toFixed(0)} | ${m.end.map((x) => pct(x / m.n)).join(' | ')} |`);
    }
  }
}
p();
{
  const m = poolMeals(A, ALLW, BOTH, 1);
  p(`Meals begun hungry, all windows: ${m.n}; by source seen ${pct(m.source[0] / m.n)}, remembered ${pct(m.source[1] / m.n)}, held ${pct(m.source[2] / m.n)}; by food: seasonal plant ${pct(m.kind[0] / m.n)}, dug plant ${pct(m.kind[1] / m.n)}, carcass ${pct(m.kind[2] / m.n)}, portion ${pct(m.kind[3] / m.n)}.`);
  p(`Kcal by ending (share of all kcal from meals begun hungry): ${END.map((e, i) => `${e} ${pct(m.kcalByEnd[i] / sum(m.kcalByEnd))}`).join(', ')}.`);
  p(`Interrupting drives (meals ended by a drive crossing 0.8): ${['hunger', 'thirst', 'cold', 'heat', 'pain', 'fatigue', 'mating', 'separation'].map((c, i) => `${c} ${m.channel[i]}`).join(', ')}.`);
  const day1 = poolMeals(A, [0], BOTH, 1);
  const got = day1.kcal.filter((k) => k > 0);
  p(`Days 1–10, begun hungry: ${day1.n} meals, ${pct((day1.n - got.length) / day1.n)} got nothing, median ${median(got)} kcal of those that got something, ${pct(day1.end[END.indexOf('full')] / day1.n)} ended full.`);
}
p();

// ---- Measure 4
p('## 4. Ablations against A (same founders)');
p();
p('| arm | alive at day 48 | starvation | hungry hours with food going down (L2) | × A | seeds moving as pooled | eaten ÷ spent, days 1–10 | − A | 11–20 | 21–30 | 31–40 | 41–48 | eating won, hungry decisions | passes both bars |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const l2A = L2(A, ALLW);
const esA = eatSpent(A, [0]);
for (const arm of ARMS) {
  const rs = of(arm);
  const alive = sum(rs.map((r) => r.alive));
  const starv = sum(rs.map((r) => r.deaths.starvation ?? 0));
  const l2 = L2(rs, ALLW);
  const ratio = l2 / l2A;
  let same = 0;
  for (const r of rs) {
    const a = A.find((x) => x.seed === r.seed)!;
    const d = L2([r], ALLW) - L2([a], ALLW);
    if ((ratio >= 1 && d > 0) || (ratio < 1 && d < 0)) same++;
  }
  const es = eatSpent(rs, [0]);
  const c = pool(rs, ALLW, BOTH);
  const passes = arm !== 'A' && (ratio >= 1.5 || ratio <= 1 / 1.5) && Math.abs(es - esA) >= 0.05 && same >= 6;
  p(`| ${arm} | ${alive} | ${starv} | ${pct(l2, 1)} | ${f2(ratio)} | ${arm === 'A' ? '–' : `${same} of ${rs.length}`} | ${f3(es)} | ${arm === 'A' ? '–' : (es - esA >= 0 ? '+' : '') + f3(es - esA)} | ${[1, 2, 3, 4].map((w) => f3(eatSpent(rs, [w]))).join(' | ')} | ${pct(c.eatWins / c.n, 1)} | ${arm === 'A' ? '–' : passes ? 'yes' : 'no'} |`);
}
p();
p('By seed, hungry hours with food going down:');
p();
p(`| arm | ${A.map((r) => r.seed).join(' | ')} |`);
p(`|---|${A.map(() => '---').join('|')}|`);
for (const arm of ARMS) p(`| ${arm} | ${of(arm).map((r) => pct(L2([r], ALLW), 1)).join(' | ')} |`);
p();
p('By seed, founders alive at day 48:');
p();
p(`| arm | ${A.map((r) => r.seed).join(' | ')} |`);
p(`|---|${A.map(() => '---').join('|')}|`);
for (const arm of ARMS) p(`| ${arm} | ${of(arm).map((r) => r.alive).join(' | ')} |`);
p();
p('Deaths by cause (pooled):');
p();
const causes = [...new Set(runs.flatMap((r) => Object.keys(r.deaths)))].sort();
p(`| arm | ${causes.join(' | ')} |`);
p(`|---|${causes.map(() => '---').join('|')}|`);
for (const arm of ARMS) p(`| ${arm} | ${causes.map((k) => sum(of(arm).map((r) => r.deaths[k] ?? 0))).join(' | ')} |`);
p();
p('Hungry hours by what the body is at, all windows, by arm (share of hungry hours):');
p();
p(`| arm | hungry hours | ${CAT.join(' | ')} |`);
p(`|---|---|${CAT.map(() => '---').join('|')}|`);
for (const arm of ARMS) {
  const [h] = hungryTicks(of(arm), ALLW, BOTH);
  const tot = sum(h);
  p(`| ${arm} | ${(tot / 6).toFixed(0)} | ${h.map((x) => pct(x / tot, 1)).join(' | ')} |`);
}
console.log(out.join('\n'));
