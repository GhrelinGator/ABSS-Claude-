// Side item 23: the preregistered measures (preregistration.md), from drink.ts's JSON in out/ (seeds 11–26) and
// newborns.ts's in out-mothers/ (seeds 11–18). Writes logs/analysis.md.
//
//   node experiments/P4-thirsty-choices/analyse.ts

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const here = new URL('.', import.meta.url).pathname;
const SEEDS = Array.from({ length: 16 }, (_, i) => 11 + i);
const MSEEDS = [11, 12, 13, 14, 15, 16, 17, 18];
const ARMS = ['L', 'L0'] as const;
const WN = ['1–10', '11–20', '21–30', '31–40', '41–48'];
// 4.4l's tables (../P4-last-seen/logs/analysis.md): alive at day 48 by seed, and deaths of thirst.
const REF: Record<string, { alive: number[]; dehydration: number }> = {
  L: { alive: [21, 15, 13, 15, 24, 18, 17, 16, 12, 12, 16, 17, 11, 14, 15, 21], dehydration: 246 },
  L0: { alive: [23, 13, 15, 15, 24, 11, 21, 19, 12, 15, 21, 12, 4, 16, 25, 18], dehydration: 205 },
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Run = any;
const load = (p: string): Run | null => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);
const runs: Record<string, Run[]> = {};
for (const a of ARMS) runs[a] = SEEDS.map((s) => load(`${here}out/${a}-${s}-0.json`)).filter((r) => r);
const L: string[] = [];
const p = (s = '') => L.push(s);
const f = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '–');
const pc = (v: number, d = 1) => (Number.isFinite(v) ? `${(100 * v).toFixed(d)}%` : '–');
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
/** Σ over runs of field k of a windowed block (window w, record length len). */
const tot = (rs: Run[], key: string, len: number, w: number, k: number) => sum(rs.map((r) => r[key][w * len + k]));
const totAll = (rs: Run[], key: string, len: number, k: number) => sum(WN.map((_, w) => tot(rs, key, len, w, k)));

p('# Side item 23 described: why thirsty founders and nursing mothers don\'t drink');
p();
p(`Written by \`analyse.ts\` from \`drink.ts\` (seeds ${SEEDS[0]}–${SEEDS[SEEDS.length - 1]}, 48 days, 100 founders; L as built, L0 \`lastSeen: false\`) and \`newborns.ts\` (seeds 11–18, 26 days). A thirsty choice is one made with felt thirst above 0.5. Runs read: L ${runs.L.length}, L0 ${runs.L0.length}.`);
p();

// ---- checks
p('## Checks');
p();
p('| seed | L | 4.4l L | L0 | 4.4l L0 |');
p('|---|---|---|---|---|');
let match = 0;
SEEDS.forEach((s, i) => {
  const a = runs.L.find((r) => r.seed === s);
  const b = runs.L0.find((r) => r.seed === s);
  const av = a ? a.aliveEnd[a.days - 1] : NaN;
  const bv = b ? b.aliveEnd[b.days - 1] : NaN;
  if (av === REF.L.alive[i] && bv === REF.L0.alive[i]) match++;
  p(`| ${s} | ${av} | ${REF.L.alive[i]} | ${bv} | ${REF.L0.alive[i]} |`);
});
for (const a of ARMS) {
  const d = sum(runs[a].map((r) => r.deaths48.dehydration ?? 0));
  const ch = runs[a].map((r) => r.check);
  p();
  p(`- ${a}: deaths of thirst ${d} (4.4l: ${REF[a].dehydration}); ${sum(ch.map((c) => c.choices))} choices recomputed exactly, ${sum(ch.map((c) => c.acts))} acts checked, ${sum(ch.map((c) => c.termChecks))} winner and best-drink term sums equal to their values.`);
}
p(`- Seeds where both arms match 4.4l alive at day 48: ${match} of ${SEEDS.length}.`);
p();

// ---- 1–2 thirsty choices
for (const a of ARMS) {
  const rs = runs[a];
  if (!rs.length) continue;
  const r0 = rs[0];
  const { TH, THF, THL, cats, terms } = r0;
  const NT = terms.length;
  const NC = cats.length;
  p(`## 1–2. Thirsty choices, ${a}`);
  p();
  p('| days | all choices | thirsty | mean thirst | drink offered | seen | remembered | approach water seen / remembered | any water | spot | drink won (of thirsty) | drink won where offered | its softmax share | water won | winner best-valued | drink best-valued, lost the draw | best drink predicts relief | its mean Δthirst |');
  p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (let w = 0; w < WN.length; w++) {
    const g = (k: number) => tot(rs, 'thirsty', THL, w, k);
    const n = g(TH.n);
    const off = g(TH.drinkOff);
    const all = sum(rs.map((r) => r.allC[w * 3]));
    p(`| ${WN[w]} | ${all} | ${n} (${pc(n / all)}) | ${f(g(TH.thirstSum) / n)} | ${pc(off / n)} | ${pc(g(TH.drinkSeenOff) / n)} | ${pc(g(TH.drinkRemOff) / n)} | ${pc(g(TH.approachWaterSeenOff) / n)} / ${pc(g(TH.approachWaterRemOff) / n)} | ${pc(g(TH.waterOff) / n)} | ${pc(g(TH.spotOff) / n)} | ${pc(g(TH.drinkWon) / n)} | ${pc(g(TH.drinkWon) / off)} | ${pc(g(TH.pDrinkWhereOff) / off)} | ${pc(g(TH.waterWon) / n)} | ${pc(g(TH.winBest) / n)} | ${pc(g(TH.drinkBestLost) / off)} | ${pc(g(TH.bestDrinkRelief) / off)} | ${f(g(TH.bestDrinkPredSum) / off, 3)} |`);
  }
  p();
  p(`Term by term, the winner minus the best drink candidate, where drink was offered and lost (mean; positive favours the winner), ${a}:`);
  p();
  p('| days | n | ' + terms.join(' | ') + ' | total |');
  p('|---|---|' + terms.map(() => '---').join('|') + '|---|');
  for (let w = 0; w < WN.length; w++) {
    const n = tot(rs, 'thirsty', THL, w, TH.drinkLost);
    const vals = Array.from({ length: NT }, (_, q) => tot(rs, 'thirsty', THL, w, THF + q) / n);
    p(`| ${WN[w]} | ${n} | ${vals.map((v) => f(v, 3)).join(' | ')} | ${f(sum(vals), 3)} |`);
  }
  p();
  const topCats = (base: number, label: string) => {
    for (let w = 0; w < WN.length; w++) {
      const xs = Array.from({ length: NC }, (_, c) => tot(rs, 'thirsty', THL, w, base + c));
      const n = sum(xs);
      const top = xs.map((v, c) => [v, c]).sort((x, y) => y[0] - x[0]).slice(0, 7).filter(([v]) => v > 0);
      p(`- ${label}, days ${WN[w]} (${n}): ${top.map(([v, c]) => `${cats[c]} ${pc(v / n)}`).join(', ')}`);
    }
  };
  p(`What won the thirsty choices, ${a}:`);
  p();
  topCats(THF + NT, 'all thirsty');
  p();
  p(`What beat drink where it was offered, ${a}:`);
  p();
  topCats(THF + NT + NC, 'drink lost');
  p();
}

// ---- 3 felt
p('## 3. Drinks won at thirsty choices, to the next choice');
p();
p('| arm | days | kind | won | took in water | mean kg | felt Δthirst (took water) | predicted (took water) | mean abs. error | mean distance, m | within 2 m | died first | felt Δ (took none) | predicted (took none) |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const a of ARMS) {
  const rs = runs[a];
  if (!rs.length) continue;
  const { DR, DRL } = rs[0];
  for (let w = 0; w < WN.length; w++) {
    for (const k of [0, 1]) {
      const g = (q: number) => sum(rs.map((r) => r.drinks[(w * 2 + k) * DRL + q]));
      const n = g(DR.n);
      if (n === 0) continue;
      const got = g(DR.got);
      const not = n - got - g(DR.died);
      p(`| ${a} | ${WN[w]} | ${k ? 'remembered' : 'seen'} | ${n} | ${pc(got / n)} | ${f(g(DR.kg) / got)} | ${f(g(DR.feltGot) / got, 3)} | ${f(g(DR.predGot) / got, 3)} | ${f(g(DR.absErrGot) / got, 3)} | ${f(g(DR.distSum) / n, 0)} | ${pc(g(DR.inReach) / n)} | ${g(DR.died)} | ${f(g(DR.feltNot) / not, 3)} | ${f(g(DR.predNot) / not, 3)} |`);
    }
  }
}
p();

// ---- 4 fates
p('## 4. Fates: thirsty choices of founders who die of thirst, in their last 2 days, and of founders alive at day 48');
p();
p('| arm | group | founders | thirsty choices | drink offered | any water offered | drink won | water won | a spot walk begun (2-day windows) |');
p('|---|---|---|---|---|---|---|---|---|');
for (const a of ARMS) {
  const rs = runs[a];
  if (!rs.length) continue;
  const FD = rs[0].FD;
  const groups: Record<string, { n: number; acc: number[]; win2: number; win2spot: number }> = {
    'died of thirst, last 2 days': { n: 0, acc: new Array(FD).fill(0), win2: 0, win2spot: 0 },
    'died otherwise, last 2 days': { n: 0, acc: new Array(FD).fill(0), win2: 0, win2spot: 0 },
    'alive at day 48, days 1–48': { n: 0, acc: new Array(FD).fill(0), win2: 0, win2spot: 0 },
  };
  for (const r of rs) {
    const D = r.days;
    r.fate.forEach((fa: { tick: number; cause: string }, i: number) => {
      const row = (d: number) => r.perFounderDay.slice((i * D + d) * FD, (i * D + d + 1) * FD) as number[];
      if (fa.cause === 'alive') {
        const g = groups['alive at day 48, days 1–48'];
        g.n++;
        for (let d = 0; d < D; d++) row(d).forEach((v, k) => (g.acc[k] += v));
        for (let d = 1; d < D; d++) {
          g.win2++;
          if (row(d - 1)[5] + row(d)[5] > 0) g.win2spot++;
        }
      } else {
        const dd = Math.min(D - 1, Math.floor(fa.tick / r.perDay));
        const g = groups[fa.cause === 'dehydration' ? 'died of thirst, last 2 days' : 'died otherwise, last 2 days'];
        g.n++;
        for (let d = Math.max(0, dd - 1); d <= dd; d++) row(d).forEach((v, k) => (g.acc[k] += v));
        g.win2++;
        if (row(Math.max(0, dd - 1))[5] + (dd > 0 ? row(dd)[5] : 0) > 0) g.win2spot++;
      }
    });
  }
  for (const [name, g] of Object.entries(groups)) {
    const n = g.acc[0];
    p(`| ${a} | ${name} | ${g.n} | ${n} | ${pc(g.acc[1] / n)} | ${pc(g.acc[2] / n)} | ${pc(g.acc[3] / n)} | ${pc(g.acc[4] / n)} | ${pc(g.win2spot / g.win2)} |`);
  }
}
p();
p('The last column: for the dying, the share who began a spot walk in their last 2 days; for those alive at day 48, the share of their 2-day windows with one (measure 7).');
p();

// ---- 5 spots
const rsL = runs.L;
if (rsL.length) {
  const { SP, SPL } = rsL[0];
  p('## 5. Choices of L that held a spot, recomputed without the spots');
  p();
  p('| days | choices with a spot | spots offered a choice | P(spot) | spot won | thirsty with a spot | thirsty P(spot) | P(drink) with | without | P(water) with | without | drawn act changed | to water | from water | unmet need changed |');
  p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  let T = new Array(SPL).fill(0);
  for (let w = 0; w <= WN.length; w++) {
    const g = (k: number) => (w < WN.length ? tot(rsL, 'spots', SPL, w, k) : T[k]);
    if (w < WN.length) for (let k = 0; k < SPL; k++) T[k] += tot(rsL, 'spots', SPL, w, k);
    const n = g(SP.n);
    const tn = g(SP.tn);
    p(`| ${w < WN.length ? WN[w] : '**1–48**'} | ${n} | ${f(g(SP.cands) / n)} | ${pc(g(SP.pSpot) / n, 2)} | ${pc(g(SP.spotWon) / n, 2)} | ${tn} | ${pc(g(SP.tpSpot) / tn, 2)} | ${pc(g(SP.tpDrinkWith) / tn, 2)} | ${pc(g(SP.tpDrinkWithout) / tn, 2)} | ${pc(g(SP.tpWaterWith) / tn, 2)} | ${pc(g(SP.tpWaterWithout) / tn, 2)} | ${g(SP.tChanged)} | ${g(SP.tToWater)} | ${g(SP.tFromWater)} | ${g(SP.needChanged)} |`);
  }
  T = [];
  p();
}

// ---- 6 luck
p('## 6. Luck: deaths of thirst in days 1–48, L·d against L0·d, d = 1…5 (plain runs)');
p();
const plainRuns: Record<string, Run> = {};
for (const a of ARMS) for (const s of SEEDS) for (let d = 1; d <= 5; d++) {
  const r = load(`${here}out/plain-${a}-${s}-${d}.json`);
  if (r) plainRuns[`${a}-${s}-${d}`] = r;
}
const deh = (r: Run) => (r ? r.deaths.dehydration ?? 0 : NaN);
p('| seed | ' + [1, 2, 3, 4, 5].map((d) => `L·${d} / L0·${d}`).join(' | ') + ' | Σ L | Σ L0 | Σ L − L0 | alive Σ L / L0 | die 0 (4.4l) L / L0 |');
p('|---|' + [1, 2, 3, 4, 5].map(() => '---').join('|') + '|---|---|---|---|---|');
const seedDiffs: number[] = [];
const pairDiffs: number[] = [];
let SL = 0;
let SL0 = 0;
let AL = 0;
let AL0 = 0;
let complete = true;
for (const s of SEEDS) {
  const cells: string[] = [];
  let a1 = 0;
  let b1 = 0;
  let aa = 0;
  let bb = 0;
  for (let d = 1; d <= 5; d++) {
    const x = plainRuns[`L-${s}-${d}`];
    const y = plainRuns[`L0-${s}-${d}`];
    if (!x || !y) complete = false;
    cells.push(`${deh(x)} / ${deh(y)}`);
    a1 += deh(x);
    b1 += deh(y);
    aa += x ? x.alive : NaN;
    bb += y ? y.alive : NaN;
    pairDiffs.push(deh(x) - deh(y));
  }
  seedDiffs.push(a1 - b1);
  SL += a1;
  SL0 += b1;
  AL += aa;
  AL0 += bb;
  const r0 = runs.L.find((r) => r.seed === s);
  const q0 = runs.L0.find((r) => r.seed === s);
  p(`| ${s} | ${cells.join(' | ')} | ${a1} | ${b1} | ${a1 - b1} | ${aa} / ${bb} | ${r0 ? r0.deaths48.dehydration ?? 0 : '–'} / ${q0 ? q0.deaths48.dehydration ?? 0 : '–'} |`);
}
p(`| **sum** | | | | | | **${SL}** | **${SL0}** | **${SL - SL0}** | ${AL} / ${AL0} | |`);
p();
if (complete) {
  // Exact two-sided sign-flip on the 16 seed sums.
  const obs = Math.abs(sum(seedDiffs));
  let ge = 0;
  const M = 1 << seedDiffs.length;
  for (let m = 0; m < M; m++) {
    let t = 0;
    for (let i = 0; i < seedDiffs.length; i++) t += (m >> i) & 1 ? -seedDiffs[i] : seedDiffs[i];
    if (Math.abs(t) >= obs - 1e-9) ge++;
  }
  const pExact = ge / M;
  // 200,000 seeded random flips on the 80 pairs.
  let st = 0x9e3779b9 >>> 0;
  const rnd = () => {
    st ^= st << 13;
    st >>>= 0;
    st ^= st >>> 17;
    st ^= st << 5;
    st >>>= 0;
    return st;
  };
  const obs2 = Math.abs(sum(pairDiffs));
  let ge2 = 0;
  const R = 200000;
  for (let k = 0; k < R; k++) {
    let t = 0;
    for (let i = 0; i < pairDiffs.length; i++) t += rnd() & 1 ? -pairDiffs[i] : pairDiffs[i];
    if (Math.abs(t) >= obs2 - 1e-9) ge2++;
  }
  const up = seedDiffs.filter((v) => v > 0).length;
  const down = seedDiffs.filter((v) => v < 0).length;
  p(`L − L0 over dice 1–5: ${SL - SL0} (${SL} against ${SL0}; ${pc((SL - SL0) / SL0)}); L above in ${up} seeds, below in ${down}. **Exact two-sided sign-flip on the 16 seed sums: p = ${f(pExact, 4)}.** On the 80 pairs, 200,000 random flips: p = ${f(ge2 / R, 4)} (${pairDiffs.filter((v) => v > 0).length} pairs up, ${pairDiffs.filter((v) => v < 0).length} down).`);
  p();
  p(`**Preregistered:** holds if L − L0 > 0 and p < 0.05 on the 16 sums: **${SL - SL0 > 0 && pExact < 0.05 ? 'holds' : 'does not hold'}**.`);
} else p('(not all luck runs are in yet)');
p();

// ---- 7 where walks lead: thirsty ticks by category, and water flows
p('## 7. Thirsty hours: what founders were at, and water in and out');
p();
for (const a of ARMS) {
  const rs = runs[a];
  if (!rs.length) continue;
  const cats = rs[0].cats;
  const NC = cats.length;
  for (let w = 0; w < WN.length; w++) {
    const xs = Array.from({ length: NC }, (_, c) => sum(rs.map((r) => r.thirstyBudget[w * NC + c])));
    const n = sum(xs);
    const top = xs.map((v, c) => [v, c]).sort((x, y) => y[0] - x[0]).slice(0, 6).filter(([v]) => v > 0);
    const spot = xs[cats.indexOf('spot')];
    p(`- ${a}, days ${WN[w]}: ${n} thirsty founder-ticks: ${top.map(([v, c]) => `${cats[c]} ${pc(v / n)}`).join(', ')}; at a spot walk ${pc(spot / n, 2)}`);
  }
}
p();
p('| arm | days | founder-days | water in, kg a day | water out, kg a day | in ÷ out | hours thirsty a day | mean thirst | kcal in ÷ out |');
p('|---|---|---|---|---|---|---|---|---|');
for (const a of ARMS) {
  const rs = runs[a];
  if (!rs.length) continue;
  const E = 7;
  const perDay = rs[0].perDay;
  for (let w = 0; w < WN.length; w++) {
    const d0 = w * 10;
    const d1 = w === WN.length - 1 ? 48 : d0 + 10;
    const g = (k: number) => sum(rs.map((r) => sum(Array.from({ length: d1 - d0 }, (_, i) => r.flow[(d0 + i) * E + k]))));
    const days = g(4) / perDay;
    p(`| ${a} | ${WN[w]} | ${f(days, 0)} | ${f(g(2) / days)} | ${f(g(3) / days)} | ${f(g(2) / g(3))} | ${f((24 * g(5)) / g(4), 1)} | ${f(g(6) / g(4))} | ${f(g(0) / g(1))} |`);
  }
}
p();

// ---- added after the first results (not preregistered): distance to water, and every drink won
const withAdd = (a: string) => runs[a].filter((r) => r.distHist);
if (withAdd('L').length) {
  p('## Added after the first results (not preregistered)');
  p();
  p('### A1. How far from water the founders were when they chose');
  p();
  p('Distance from the cell a founder stood in to the nearest spring, river or lake cell (a chamfer distance over 100 m cells; 0 means a wet cell). Sight reaches 60–600 m by what is looked at, in full light on open ground.');
  p();
  p('| arm | days | choices | ' + ['≤150 m', '150–500 m', '0.5–1 km', '1–2 km', '2–5 km', '>5 km'].join(' | ') + ' | mean, m |');
  p('|---|---|---|---|---|---|---|---|---|---|');
  const GN = ['thirsty, drink offered', 'thirsty, none offered', 'all choices'];
  for (const a of ARMS) {
    const rs = withAdd(a);
    if (!rs.length) continue;
    const NB = rs[0].BINS.length;
    for (let g = 0; g < 3; g++) {
      for (let w = -1; w < WN.length; w++) {
        const ws = w < 0 ? [0, 1, 2, 3, 4] : [w];
        const h = Array.from({ length: NB }, (_, b) => sum(rs.map((r) => sum(ws.map((x) => r.distHist[(x * 3 + g) * NB + b])))));
        const n = sum(h);
        const m = sum(rs.map((r) => sum(ws.map((x) => r.distSum[(x * 3 + g) * 2])))) / n;
        if (w >= 0 && g === 2) continue;
        p(`| ${a} (${rs.length} seeds) | ${GN[g]}, ${w < 0 ? '1–48' : WN[w]} | ${n} | ${h.map((v) => pc(v / n)).join(' | ')} | ${f(m, 0)} |`);
      }
    }
  }
  p();
  p('### A2. Every drink won, thirsty or not, to the founder\'s next choice');
  p();
  p('| arm | days | drinks won | mean thirst at the choice | predicted Δthirst | took in water | mean kg | felt Δthirst (took water) | predicted (took water) | thirst at the choice (took water) |');
  p('|---|---|---|---|---|---|---|---|---|---|');
  for (const a of ARMS) {
    const rs = withAdd(a);
    if (!rs.length) continue;
    const { DA, DAL } = rs[0];
    for (let w = 0; w < WN.length; w++) {
      const g = (k: number) => sum(rs.map((r) => r.drinksAll[w * DAL + k]));
      const n = g(DA.n);
      const got = g(DA.got);
      p(`| ${a} | ${WN[w]} | ${n} | ${f(g(DA.thirstSum) / n, 3)} | ${f(g(DA.predSum) / n, 3)} | ${pc(got / n)} | ${f(g(DA.kg) / got)} | ${f(g(DA.feltGot) / got, 3)} | ${f(g(DA.predGot) / got, 3)} | ${f(g(DA.thirstGot) / got, 3)} |`);
    }
  }
  p();
}

// ---- 8–9 mothers
const MARMS = ['feed+hide2kg+h18-10', 'feed+hide2kg+h18-10+refund'];
const mruns: Record<string, Run[]> = {};
for (const a of MARMS) mruns[a] = MSEEDS.map((s) => load(`${here}out-mothers/${a}-${s}.json`)).filter((r) => r);
if (mruns[MARMS[0]].length) {
  p('## 8. Nursing mothers: water, and deaths of thirst (M: `feed+hide2kg+h18-10`; MR: `+refund`)');
  p();
  p('| arm | runs | mothers | delivered | water given back, kg a mother | died within 24 days of delivering | of thirst | median days to death of thirst | other causes | newborns alive at 24 days |');
  p('|---|---|---|---|---|---|---|---|---|---|');
  for (const a of MARMS) {
    const rs = mruns[a];
    if (!rs.length) continue;
    const perDay = rs[0].perDay;
    let mothers = 0;
    let delivered = 0;
    let died = 0;
    let thirst = 0;
    const tdays: number[] = [];
    const other = new Map<string, number>();
    let nbLived = 0;
    let nbThrough = 0;
    let given = 0;
    let givenTo = 0;
    for (const r of rs) {
      mothers += r.mothers;
      delivered += r.delivered;
      given += r.refunded.kg;
      givenTo += r.refunded.mothers;
      for (const m of r.motherFates) {
        if (m.deliveredAt < 0 || m.diedAt < 0) continue;
        const days = (m.diedAt - m.deliveredAt) / perDay;
        if (days > 24) continue;
        died++;
        if (m.cause === 'dehydration') {
          thirst++;
          tdays.push(days);
        } else other.set(m.cause, (other.get(m.cause) ?? 0) + 1);
      }
      for (const n of r.newborns) {
        if (r.days * perDay - n.born < 24 * perDay) continue;
        nbThrough++;
        if (!n.cause) nbLived++;
      }
    }
    p(`| ${a.endsWith('refund') ? 'MR' : 'M'} | ${rs.length} | ${mothers} | ${delivered} | ${givenTo ? f(given / givenTo) : '0'} | ${died} | ${thirst} | ${f(median(tdays), 1)} | ${[...other].map(([c, k]) => `${c} ${k}`).join(', ')} | ${nbLived} of ${nbThrough} |`);
  }
  p();
  p('Mothers\' water by day since delivering (per mother-day alive):');
  p();
  p('| arm | day | mother-days | water in (food and drinks), kg | lost, kg | in ÷ lost | kcal in | kcal out |');
  p('|---|---|---|---|---|---|---|---|');
  const ratios: Record<string, number> = {};
  for (const a of MARMS) {
    const rs = mruns[a];
    if (!rs.length) continue;
    const perDay = rs[0].perDay;
    let dIn = 0;
    let dOut = 0;
    for (let d = 0; d <= 6; d++) {
      const g = (k: number) => sum(rs.map((r) => r.momByDay[d * 5 + k]));
      const md = g(0) / perDay;
      if (d >= 1) {
        dIn += g(3);
        dOut += g(4);
      }
      p(`| ${a.endsWith('refund') ? 'MR' : 'M'} | ${d} | ${f(md, 0)} | ${f(g(3) / md)} | ${f(g(4) / md)} | ${f(g(3) / g(4))} | ${f(g(1) / md, 0)} | ${f(g(2) / md, 0)} |`);
    }
    ratios[a] = dIn / dOut;
  }
  p();
  for (const a of MARMS) if (a in ratios) p(`- ${a.endsWith('refund') ? 'MR' : 'M'}: water in ÷ lost over days 1–6, ${f(ratios[a])}.`);
  p();

  p('## 9. Watched mothers\' thirsty choices');
  p();
  for (const a of MARMS) {
    const rs = mruns[a];
    if (!rs.length) continue;
    const { MT, MTF, MTL, TERMS, CAT, BANDS } = rs[0];
    const NT = TERMS.length;
    p(`**${a.endsWith('refund') ? 'MR' : 'M'}:**`);
    p();
    p('| newborn\'s age | thirsty choices | mean thirst | with the newborn near | drink offered | any water | drink won where offered | its softmax share | water won | winner best-valued | drink best-valued, lost | best drink predicts relief | its mean Δthirst |');
    p('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (let b = 0; b < BANDS.length; b++) {
      const g = (k: number) => sum(rs.map((r) => r.momThirsty[b * MTL + k]));
      const n = g(MT.n);
      const off = g(MT.drinkOff);
      p(`| ${BANDS[b]} | ${n} | ${f(g(MT.thirstSum) / n)} | ${pc(g(MT.near) / n)} | ${pc(off / n)} | ${pc(g(MT.waterOff) / n)} | ${pc(g(MT.drinkWon) / off)} | ${pc(g(MT.pDrinkWhereOff) / off)} | ${pc(g(MT.waterWon) / n)} | ${pc(g(MT.winBest) / n)} | ${pc(g(MT.drinkBestLost) / off)} | ${pc(g(MT.bestDrinkRelief) / off)} | ${f(g(MT.bestDrinkPred) / off, 3)} |`);
    }
    p();
    p('| newborn\'s age | n (drink lost) | ' + TERMS.join(' | ') + ' | total |');
    p('|---|---|' + TERMS.map(() => '---').join('|') + '|---|');
    for (let b = 0; b < BANDS.length; b++) {
      const n = sum(rs.map((r) => r.momThirsty[b * MTL + MT.drinkLost]));
      const vals = Array.from({ length: NT }, (_, q) => sum(rs.map((r) => r.momThirsty[b * MTL + MTF + q])) / n);
      p(`| ${BANDS[b]} | ${n} | ${vals.map((v) => f(v, 3)).join(' | ')} | ${f(sum(vals), 3)} |`);
    }
    p();
    const xs = Array.from({ length: CAT.length }, (_, c) => sum(rs.map((r) => sum([0, 1, 2].map((b) => r.momThirsty[b * MTL + MTF + NT + c])))));
    const n = sum(xs);
    const top = xs.map((v, c) => [v, c]).sort((x, y) => y[0] - x[0]).slice(0, 8).filter(([v]) => v > 0);
    p(`What won mothers' thirsty choices (${n}): ${top.map(([v, c]) => `${CAT[c]} ${pc(v / n)}`).join(', ')}.`);
    p();
  }
}

writeFileSync(`${here}logs/analysis.md`, L.join('\n') + '\n');
console.log(`wrote logs/analysis.md (${L.length} lines)`);
