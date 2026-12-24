// 4.4e: reads persist.ts's out/*.json and prints the measures preregistered in preregistration.md.
//
//   node experiments/P4-persistence/analyse.ts pool     write out/pool-survivors.json and out/pool-all.json from A
//   node experiments/P4-persistence/analyse.ts          print the measures (markdown) for every condition found
//
// Survivors are founders alive at the end of day 48 (one compressed year). Tests are two-sided permutation
// tests with labels shuffled within seed (10,000 shuffles, a fixed generator), Holm's correction where a
// family of tests is named in the preregistration.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

type Founder = {
  id: number;
  sex: string;
  age: number;
  dials: number[];
  alleles: number[];
  toWaterM: number;
  food400: number;
  food400safe: number;
  food1500: number;
  food1500safe: number;
  novice400: number;
  deathTick: number;
  cause: string;
  days: number[][];
};
type Run = {
  seed: number;
  cond: string;
  days: number;
  perDay: number;
  perYear: number;
  row: string[];
  dialNames: string[];
  aliveByDay: number[];
  birthsByDay: number[][];
  woman: { hours: number[]; ready: number[]; man150: number[]; man600: number[] };
  conceptions: number;
  births: number;
  newbornDeaths: { tick: number; cause: string }[];
  founders: Founder[];
};

// ABSS_OUT=<directory> reads persist.ts's JSON from there (4.4f); unset, ./out/ as before.
const dir = process.env.ABSS_OUT ? new URL(`file://${process.env.ABSS_OUT.replace(/\/?$/, '/')}`) : new URL('./out/', import.meta.url);
const runs: Run[] = readdirSync(dir)
  .filter((f) => /^(A|B|C|C0)-\d+\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as Run)
  .filter((r) => r.days === 240)
  .sort((a, b) => a.seed - b.seed);
const byCond = (c: string) => runs.filter((r) => r.cond === c);
const A = byCond('A');
if (A.length === 0) throw new Error('no A runs in out/');
const perDay = A[0].perDay;
const perYear = A[0].perYear;
const DAY48 = 48 * perDay;
const livedYear = (F: Founder) => F.deathTick < 0 || F.deathTick > DAY48;

if (process.argv[2] === 'pool') {
  const surv: object[] = [];
  const all: object[] = [];
  for (const r of A)
    for (const F of r.founders) {
      const e = { seed: r.seed, alleles: F.alleles, dials: F.dials };
      all.push(e);
      if (livedYear(F)) surv.push(e);
    }
  writeFileSync(new URL('pool-survivors.json', dir), JSON.stringify(surv));
  writeFileSync(new URL('pool-all.json', dir), JSON.stringify(all));
  console.log(`pool: ${surv.length} survivors of ${all.length} founders`);
  process.exit(0);
}

// ---- helpers ----
function rng(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mean = (a: number[]) => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : NaN);
const sd = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(a.reduce((p, q) => p + (q - m) * (q - m), 0) / Math.max(1, a.length - 1));
};
const median = (a: number[]) => {
  if (a.length === 0) return NaN;
  const b = [...a].sort((p, q) => p - q);
  const h = b.length >> 1;
  return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2;
};
const f = (v: number, d = 0) => (Number.isFinite(v) ? v.toFixed(d) : '—');
const pf = (p: number) => (p < 0.0001 ? '<0.0001' : p.toFixed(4));

/**
 * Two-sided permutation test of stat(x where label) − stat(x where not), labels shuffled within `strata`.
 * Returns [observed difference, p].
 */
function permTest(x: number[], label: boolean[], strata: number[], stat: (a: number[]) => number, shuffles = 10000): [number, number] {
  const diff = (lab: boolean[]) => {
    const a: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < x.length; i++) (lab[i] ? a : b).push(x[i]);
    return stat(a) - stat(b);
  };
  const obs = diff(label);
  const groups = new Map<number, number[]>();
  strata.forEach((s, i) => {
    if (!groups.has(s)) groups.set(s, []);
    groups.get(s)!.push(i);
  });
  const r = rng(12345);
  const lab = [...label];
  let extreme = 0;
  for (let k = 0; k < shuffles; k++) {
    for (const idx of groups.values()) {
      for (let i = idx.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        const t = lab[idx[i]];
        lab[idx[i]] = lab[idx[j]];
        lab[idx[j]] = t;
      }
    }
    if (Math.abs(diff(lab)) >= Math.abs(obs) - 1e-12) extreme++;
  }
  return [obs, (extreme + 1) / (shuffles + 1)];
}
function holm(ps: number[]): number[] {
  const order = ps.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(ps.length);
  let run = 0;
  order.forEach(([p, i], k) => {
    run = Math.max(run, Math.min(1, (ps.length - k) * p));
    out[i] = run;
  });
  return out;
}

const all = (rs: Run[]) => rs.flatMap((r) => r.founders.map((F) => ({ F, seed: r.seed })));
const out: string[] = [];
const say = (s = '') => out.push(s);

// ---- 1. Life table ----
function lifeTable(rs: Run[], causes: boolean): void {
  const fs = all(rs).map((x) => x.F);
  const years = 5;
  const py = new Array<number>(years).fill(0);
  const dead = new Array<number>(years).fill(0);
  const byCause = new Map<string, number[]>();
  const start = new Array<number>(years).fill(0);
  for (const F of fs) {
    const end = F.deathTick < 0 ? years * perYear : F.deathTick;
    for (let y = 0; y < years; y++) {
      const a = y * perYear;
      const b = (y + 1) * perYear;
      if (end > a) start[y]++;
      py[y] += Math.max(0, Math.min(end, b) - a) / perYear;
    }
    if (F.deathTick >= 0) {
      const y = Math.min(years - 1, Math.floor((F.deathTick - 1) / perYear));
      dead[y]++;
      if (!byCause.has(F.cause)) byCause.set(F.cause, new Array<number>(years).fill(0));
      byCause.get(F.cause)![y]++;
    }
  }
  say(`| Year since founding | 1 | 2 | 3 | 4 | 5 |`);
  say(`|---|---|---|---|---|---|`);
  say(`| founders alive at its start | ${start.join(' | ')} |`);
  say(`| person-years at risk | ${py.map((v) => f(v, 1)).join(' | ')} |`);
  say(`| deaths, all causes | ${dead.join(' | ')} |`);
  say(`| deaths a person-year, all causes | ${dead.map((d, y) => f(d / py[y], 2)).join(' | ')} |`);
  say(`| share living through the year, of those who began it | ${start.map((s, y) => f(1 - dead[y] / s, 2)).join(' | ')} |`);
  if (causes) {
    const sorted = [...byCause].sort((a, b) => b[1].reduce((p, q) => p + q) - a[1].reduce((p, q) => p + q));
    for (const [c, d] of sorted) say(`| ${c}: deaths (a person-year) | ${d.map((k, y) => `${k} (${f(k / py[y], 3)})`).join(' | ')} |`);
  }
}
say('## 1. Life table (founders, seeds pooled)');
for (const c of ['A', 'B', 'C', 'C0']) {
  const rs = byCond(c);
  if (rs.length === 0) continue;
  say();
  say(`**${c}** (${rs.length} seeds, ${rs.reduce((p, r) => p + r.founders.length, 0)} founders)`);
  say();
  lifeTable(rs, c === 'A');
}
{
  const nb = A.flatMap((r) => r.newbornDeaths);
  say();
  say(`Newborns in A: ${A.reduce((p, r) => p + r.births, 0)} born, ${nb.length} died (${[...new Set(nb.map((d) => d.cause))].map((c) => `${c} ${nb.filter((d) => d.cause === c).length}`).join(', ')}).`);
}

// ---- 2. Who lives through the first year ----
say();
say('## 2. Why those who pass the first year go on living');
{
  const xs = all(A);
  const label = xs.map((x) => livedYear(x.F));
  const strata = xs.map((x) => x.seed);
  const names = A[0].dialNames;
  say();
  say(`Survivors (alive at the end of day 48): ${label.filter((v) => v).length} of ${xs.length}.`);
  say();
  say('| Dial | founders mean (sd) | survivors − first-year dead, sd units | p | Holm p |');
  say('|---|---|---|---|---|');
  const rows: [string, number, number, number, number][] = [];
  for (let d = 0; d < names.length; d++) {
    const v = xs.map((x) => x.F.dials[d]);
    const s = sd(v);
    const [obs, p] = permTest(v, label, strata, mean);
    rows.push([names[d], mean(v), s, obs / s, p]);
  }
  const hp = holm(rows.map((r) => r[4]));
  rows.forEach((r, i) => say(`| ${r[0]} | ${f(r[1], 3)} (${f(r[2], 3)}) | ${f(r[3], 2)} | ${pf(r[4])} | ${pf(hp[i])} |`));
  say();
  say('Body and place (not dials; place tested as a family of 4, Holm):');
  say();
  say('| Measure | survivors median | first-year dead median | survivors − dead (means, sd units) | p | Holm p |');
  say('|---|---|---|---|---|---|');
  const body: [string, (F: Founder) => number][] = [
    ['female (share)', (F) => (F.sex === 'F' ? 1 : 0)],
    ['age at founding, years', (F) => F.age],
  ];
  for (const [nm, g] of body) {
    const v = xs.map((x) => g(x.F));
    const [obs, p] = permTest(v, label, strata, mean);
    say(`| ${nm} | ${f(mean(v.filter((_, i) => label[i])), 2)} (mean) | ${f(mean(v.filter((_, i) => !label[i])), 2)} (mean) | ${f(obs / sd(v), 2)} | ${pf(p)} | — |`);
  }
  const place: [string, (F: Founder) => number][] = [
    ['to the nearest river, spring or lake, m', (F) => F.toWaterM],
    ['digestible plant food within 400 m, thousand kcal', (F) => F.food400 / 1000],
    ['digestible plant food within 1.5 km, thousand kcal', (F) => F.food1500 / 1000],
    ["a novice's best rate within 400 m, kcal an hour", (F) => F.novice400],
  ];
  const pr: [string, number, number, number, number][] = [];
  for (const [nm, g] of place) {
    const v = xs.map((x) => g(x.F));
    const [obs, p] = permTest(v, label, strata, mean);
    pr.push([nm, median(v.filter((_, i) => label[i])), median(v.filter((_, i) => !label[i])), obs / sd(v), p]);
  }
  const ph = holm(pr.map((r) => r[4]));
  pr.forEach((r, i) => say(`| ${r[0]} | ${f(r[1], 1)} | ${f(r[2], 1)} | ${f(r[3], 2)} | ${pf(r[4])} | ${pf(ph[i])} |`));
}
{
  say();
  say('Founders alive, by condition and seed:');
  say();
  say(`| Condition | day | ${A.map((r) => r.seed).join(' | ')} | all |`);
  say(`|---|---|${A.map(() => '---').join('|')}|---|`);
  for (const c of ['A', 'B', 'C0', 'C']) {
    const rs = byCond(c);
    if (rs.length === 0) continue;
    for (const d of [48, 96, 240]) {
      const v = rs.map((r) => r.aliveByDay[d - 1] ?? NaN);
      say(`| ${c} | ${d} | ${v.join(' | ')} | ${v.reduce((p, q) => p + q, 0)} |`);
    }
  }
  const C = byCond('C');
  const C0 = byCond('C0');
  if (C.length && C0.length) {
    const c48 = C.map((r) => r.aliveByDay[47]);
    const k48 = C0.map((r) => r.aliveByDay[47]);
    const sumC = c48.reduce((p, q) => p + q, 0);
    const sumK = k48.reduce((p, q) => p + q, 0);
    const wins = c48.filter((v, i) => v > k48[i]).length;
    const ratio = sumC / sumK;
    const verdict = ratio >= 1.5 && wins >= 6 ? 'dials decide who lives' : sumC > sumK ? 'dials matter a little' : 'not shown';
    say();
    say(`C against C0 at day 48: ${sumC} against ${sumK} (${f(ratio, 2)} times), C ahead on ${wins} of ${c48.length} seeds: **${verdict}** (the preregistered threshold: at least 1.5 times and ahead on 6 of 8).`);
  }
}

// ---- 3. The energy chain ----
say();
say('## 3. The energy chain of starvation (A)');
{
  const R = Object.fromEntries(A[0].row.map((k, i) => [k, i])) as Record<string, number>;
  const xs = all(A);
  const fullDays = (F: Founder) => (F.deathTick < 0 ? F.days : F.days.slice(0, -1)); // the last row is the part-day of death
  const starver = (F: Founder) => !livedYear(F) && F.cause === 'starvation';
  const liver = livedYear;
  const otherDead = (F: Founder) => !livedYear(F) && F.cause !== 'starvation';
  type Link = [string, (ds: number[][]) => number];
  const sum = (ds: number[][], k: string) => ds.reduce((p, d) => p + d[R[k]], 0);
  const links: Link[] = [
    ['L1 food in reach: best rate within 400 m by hand, kcal/h', (ds) => sum(ds, 'best400') / ds.length],
    ['L1 (with a stick held, for dug food), kcal/h', (ds) => sum(ds, 'best400stick') / ds.length],
    ['L2 eats when hungry: share of hunger > 0.5 hours with food going down', (ds) => (sum(ds, 'hungryH') > 0 ? sum(ds, 'hungryEatH') / sum(ds, 'hungryH') : NaN)],
    ['L3 handling rate: kcal an hour food went down', (ds) => (sum(ds, 'eatH') > 0 ? sum(ds, 'eatKcal') / sum(ds, 'eatH') : NaN)],
    ['L4 hours food went down a day', (ds) => sum(ds, 'eatH') / ds.length],
    ['L5 eaten ÷ spent', (ds) => sum(ds, 'kcalIn') / sum(ds, 'kcalOut')],
  ];
  const extra: Link[] = [
    ['kcal eaten a day', (ds) => sum(ds, 'kcalIn') / ds.length],
    ['kcal spent a day', (ds) => sum(ds, 'kcalOut') / ds.length],
    ['hours asleep a day', (ds) => sum(ds, 'sleepH') / ds.length],
    ['hours of hunger > 0.5 a day', (ds) => sum(ds, 'hungryH') / ds.length],
    ['hours of thirst > 0.5 a day', (ds) => sum(ds, 'thirstyH') / ds.length],
    ['hours digging with a stick a day', (ds) => sum(ds, 'stickH') / ds.length],
    ['hours digging by hand a day', (ds) => sum(ds, 'handDigH') / ds.length],
    ['share of kcal from seasonal plants', (ds) => sum(ds, 'kSeasonal') / Math.max(1e-9, sum(ds, 'kcalIn'))],
    ['share of kcal from dug plants', (ds) => sum(ds, 'kDug') / Math.max(1e-9, sum(ds, 'kcalIn'))],
    ['share of kcal from meat', (ds) => sum(ds, 'kMeat') / Math.max(1e-9, sum(ds, 'kcalIn'))],
    ['share of kcal from held portions', (ds) => sum(ds, 'kPortion') / Math.max(1e-9, sum(ds, 'kcalIn'))],
  ];
  const groupCount = (g: (F: Founder) => boolean) => xs.filter((x) => g(x.F)).length;
  say();
  say(`Groups: starvers (died of starvation in the first year) ${groupCount(starver)}, livers (alive at day 48) ${groupCount(liver)}, other first-year dead ${groupCount(otherDead)}. Days 1–10 of each founder's life (full days only; a founder dead before day 10 gives the days it had).`);
  say();
  say('| Measure, days 1–10 | starvers median | livers median | other dead median | starvers − livers, share of livers | p (medians, within seed) | differs? |');
  say('|---|---|---|---|---|---|---|');
  const window = (F: Founder, a: number, b: number) => fullDays(F).slice(a - 1, b);
  let first = '';
  for (const [nm, g] of [...links, ...extra]) {
    const isLink = links.some((l) => l[0] === nm);
    const pick = xs.filter((x) => (starver(x.F) || liver(x.F)) && window(x.F, 1, 10).length > 0);
    const vals = pick.map((x) => g(window(x.F, 1, 10)));
    const keep = vals.map((v) => Number.isFinite(v));
    const v = vals.filter((_, i) => keep[i]);
    const lab = pick.filter((_, i) => keep[i]).map((x) => starver(x.F));
    const str = pick.filter((_, i) => keep[i]).map((x) => x.seed);
    const [obs, p] = permTest(v, lab, str, median, 4000);
    const ms = median(v.filter((_, i) => lab[i]));
    const ml = median(v.filter((_, i) => !lab[i]));
    const od = median(xs.filter((x) => otherDead(x.F) && window(x.F, 1, 10).length > 0).map((x) => g(window(x.F, 1, 10))).filter(Number.isFinite));
    const rel = obs / Math.abs(ml);
    const differs = Math.abs(rel) >= 0.2 && p < 0.05;
    if (isLink && differs && first === '') first = nm;
    say(`| ${nm} | ${f(ms, 2)} | ${f(ml, 2)} | ${f(od, 2)} | ${f(100 * rel, 0)}% | ${pf(p)} | ${isLink ? (differs ? '**yes**' : 'no') : '(not a link)'} |`);
  }
  say();
  say(`**The first link that differs (most upstream, by the preregistered rule): ${first || 'none'}.**`);
  // Day of first difference: sliding 3-day windows.
  say();
  say('Day from which each link first differs (3-day windows, the same rule; founders alive through the window):');
  say();
  for (const [nm, g] of links) {
    let at = 'never in days 1–48';
    for (let d = 1; d <= 46; d++) {
      const pick = xs.filter((x) => (starver(x.F) || liver(x.F)) && fullDays(x.F).length >= d + 2);
      const vals = pick.map((x) => g(window(x.F, d, d + 2)));
      const keep = vals.map((v) => Number.isFinite(v));
      const v = vals.filter((_, i) => keep[i]);
      const lab = pick.filter((_, i) => keep[i]).map((x) => starver(x.F));
      if (lab.filter((b) => b).length < 10) break;
      const str = pick.filter((_, i) => keep[i]).map((x) => x.seed);
      const [obs, p] = permTest(v, lab, str, median, 1000);
      const ml = median(v.filter((_, i) => !lab[i]));
      if (Math.abs(obs / Math.abs(ml)) >= 0.2 && p < 0.05) {
        at = `day ${d}`;
        break;
      }
    }
    say(`- ${nm}: ${at}`);
  }
  // Day by day, medians.
  say();
  say('Day by day (medians of founders alive that full day; s starvers, l livers):');
  say();
  const cols: [string, (d: number[]) => number][] = [
    ['eaten', (d) => d[R.kcalIn]],
    ['spent', (d) => d[R.kcalOut]],
    ['fat kg', (d) => d[R.fatKg]],
    ['h eating', (d) => d[R.eatH]],
    ['kcal/h eating', (d) => (d[R.eatH] > 0 ? d[R.eatKcal] / d[R.eatH] : NaN)],
    ['h asleep', (d) => d[R.sleepH]],
    ['h stick', (d) => d[R.stickH]],
    ['h dig by hand', (d) => d[R.handDigH]],
    ['in reach', (d) => d[R.best400]],
  ];
  say(`| day | n s/l | ${cols.map((c) => `${c[0]} s / l`).join(' | ')} |`);
  say(`|---|---|${cols.map(() => '---').join('|')}|`);
  for (const d of [1, 2, 3, 5, 7, 10, 14, 20, 30, 40, 47]) {
    const S = xs.filter((x) => starver(x.F) && fullDays(x.F).length >= d).map((x) => fullDays(x.F)[d - 1]);
    const L = xs.filter((x) => liver(x.F)).map((x) => fullDays(x.F)[d - 1]);
    say(`| ${d} | ${S.length}/${L.length} | ${cols.map(([, g]) => `${f(median(S.map(g).filter(Number.isFinite)), 1)} / ${f(median(L.map(g).filter(Number.isFinite)), 1)}`).join(' | ')} |`);
  }
  // Starvers' last days.
  say();
  say("Starvers' last full days before death (medians):");
  say();
  say(`| days before death | n | ${cols.map((c) => c[0]).join(' | ')} |`);
  say(`|---|---|${cols.map(() => '---').join('|')}|`);
  for (const back of [1, 3, 5, 10]) {
    const S = xs.filter((x) => starver(x.F) && fullDays(x.F).length >= back).map((x) => fullDays(x.F)[fullDays(x.F).length - back]);
    say(`| ${back} | ${S.length} | ${cols.map(([, g]) => f(median(S.map(g).filter(Number.isFinite)), 1)).join(' | ')} |`);
  }
  // Do livers get better? Days 1–10 against days 39–48, paired.
  say();
  const L = xs.filter((x) => liver(x.F) && fullDays(x.F).length >= 48);
  const paired = (g: (ds: number[][]) => number) => {
    const a = L.map((x) => g(window(x.F, 1, 10)));
    const b = L.map((x) => g(window(x.F, 39, 48)));
    const up = a.filter((v, i) => b[i] > v).length;
    return `${f(median(a), 2)} → ${f(median(b), 2)} (higher later for ${up} of ${L.length})`;
  };
  say(`Livers, days 1–10 → days 39–48 (medians, paired): eaten ÷ spent ${paired(links[5][1])}; handling rate ${paired(links[3][1])}; hours eating ${paired(links[4][1])}; hours digging with a stick ${paired(extra[5][1])}; best rate in reach by hand ${paired(links[0][1])}.`);
}

// ---- Not preregistered: by sex (added after seeing section 2's sex difference) ----
say();
say('## Not preregistered: by sex (added after section 2 showed the sex difference)');
{
  const R = Object.fromEntries(A[0].row.map((k, i) => [k, i])) as Record<string, number>;
  const xs = all(A);
  say();
  say('| Sex | founders | alive day 48 | day 96 | day 240 | starved in year 1 | eaten a day, days 1–10 (median) | spent a day, days 1–10 (median) | fat at day 1 end, kg (median) |');
  say('|---|---|---|---|---|---|---|---|---|');
  for (const sx of ['F', 'M']) {
    const fs = xs.filter((x) => x.F.sex === sx).map((x) => x.F);
    const alive = (d: number) => fs.filter((F) => F.deathTick < 0 || F.deathTick > d * perDay).length;
    const fd = (F: Founder) => (F.deathTick < 0 ? F.days : F.days.slice(0, -1)).slice(0, 10);
    const ok = fs.filter((F) => fd(F).length > 0);
    const per = (F: Founder, k: string) => fd(F).reduce((p, d) => p + d[R[k]], 0) / fd(F).length;
    say(`| ${sx === 'F' ? 'women' : 'men'} | ${fs.length} | ${alive(48)} | ${alive(96)} | ${alive(240)} | ${fs.filter((F) => F.cause === 'starvation' && F.deathTick <= DAY48).length} | ${f(median(ok.map((F) => per(F, 'kcalIn'))))} | ${f(median(ok.map((F) => per(F, 'kcalOut'))))} | ${f(median(ok.map((F) => fd(F)[0][R.fatKg])), 1)} |`);
  }
  if (R.h0 !== undefined) {
    const names = ['none', 'consume', 'approach', 'avoid', 'explore', 'rest', 'sleep', 'pick up', 'drop', 'strike', 'manipulate', 'give', 'take', 'touch', 'follow', 'attend', 'mate'];
    const groups: [string, (F: Founder) => boolean][] = [
      ['women', (F) => F.sex === 'F'],
      ['men', (F) => F.sex === 'M'],
      ['starvers', (F) => !livedYear(F) && F.cause === 'starvation'],
      ['livers', livedYear],
    ];
    const fd = (F: Founder, a: number, b: number) => (F.deathTick < 0 ? F.days : F.days.slice(0, -1)).slice(a - 1, b);
    for (const [a, b] of [[1, 10], [39, 48]]) {
      say();
      say(`Hours a day at each act, days ${a}–${b} (means over founders alive those days; acts under 0.2 h in every group left out):`);
      say();
      const means = groups.map(([, g]) => {
        const fs = xs.map((x) => x.F).filter((F) => g(F) && fd(F, a, b).length > 0);
        return { n: fs.length, h: names.map((_, k) => mean(fs.map((F) => fd(F, a, b).reduce((p, d) => p + d[R.h0 + k], 0) / fd(F, a, b).length))) };
      });
      const shown = names.map((_, k) => k).filter((k) => means.some((m) => m.h[k] >= 0.2));
      say(`| Group | n | ${shown.map((k) => names[k]).join(' | ')} |`);
      say(`|---|---|${shown.map(() => '---').join('|')}|`);
      groups.forEach(([nm], i) => say(`| ${nm} | ${means[i].n} | ${shown.map((k) => f(means[i].h[k], 1)).join(' | ')} |`));
    }
  }
  for (const c of ['B', 'C', 'C0']) {
    const rs = byCond(c);
    if (!rs.length) continue;
    const ys = all(rs);
    const alive = (sx: string) => ys.filter((x) => x.F.sex === sx && (x.F.deathTick < 0 || x.F.deathTick > DAY48)).length;
    say();
    say(`${c}: alive at day 48, women ${alive('F')} of ${ys.filter((x) => x.F.sex === 'F').length}, men ${alive('M')} of ${ys.filter((x) => x.F.sex === 'M').length}.`);
  }
}

// ---- 4. Replacement ----
say();
say('## 4. What replacement would take (A)');
{
  const yrs = 5;
  const wh = new Array<number>(yrs).fill(0);
  const ready = new Array<number>(yrs).fill(0);
  const m150 = new Array<number>(yrs).fill(0);
  const m600 = new Array<number>(yrs).fill(0);
  for (const r of A)
    for (let y = 0; y < yrs; y++) {
      wh[y] += r.woman.hours[y] ?? 0;
      ready[y] += r.woman.ready[y] ?? 0;
      m150[y] += r.woman.man150[y] ?? 0;
      m600[y] += r.woman.man600[y] ?? 0;
    }
  const hoursPerYear = 24 * (perYear / perDay);
  const womanYears = wh.reduce((p, q) => p + q, 0) / hoursPerYear;
  const conceptions = A.reduce((p, r) => p + r.conceptions, 0);
  const births = A.reduce((p, r) => p + r.births, 0);
  say();
  say(`| Year since founding | 1 | 2 | 3 | 4 | 5 | all |`);
  say(`|---|---|---|---|---|---|---|`);
  const tot = (a: number[]) => a.reduce((p, q) => p + q, 0);
  say(`| woman-years alive (18 or more) | ${wh.map((v) => f(v / hoursPerYear, 1)).join(' | ')} | ${f(womanYears, 1)} |`);
  say(`| share of woman-hours fertile (readiness > 0) | ${wh.map((v, y) => f((100 * ready[y]) / v, 1) + '%').join(' | ')} | ${f((100 * tot(ready)) / tot(wh), 1)}% |`);
  say(`| of fertile woman-hours, a fertile man within 150 m | ${ready.map((v, y) => f((100 * m150[y]) / v, 1) + '%').join(' | ')} | ${f((100 * tot(m150)) / tot(ready), 1)}% |`);
  say(`| of fertile woman-hours, a fertile man within 600 m | ${ready.map((v, y) => f((100 * m600[y]) / v, 1) + '%').join(' | ')} | ${f((100 * tot(m600)) / tot(ready), 1)}% |`);
  const concByYear = new Array<number>(yrs).fill(0);
  for (const r of A) {
    let prev = 0;
    r.birthsByDay.forEach(([c], d) => {
      const y = Math.min(yrs - 1, Math.floor(d / 48));
      concByYear[y] += c - prev;
      prev = c;
    });
  }
  say(`| conceptions | ${concByYear.join(' | ')} | ${conceptions} |`);
  say();
  // Women's yearly survival from the life table (women founders only).
  const women = all(A).map((x) => x.F).filter((F) => F.sex === 'F');
  const surv: number[] = [];
  for (let y = 0; y < yrs; y++) {
    const began = women.filter((F) => F.deathTick < 0 || F.deathTick > y * perYear).length;
    const lived = women.filter((F) => F.deathTick < 0 || F.deathTick > (y + 1) * perYear).length;
    surv.push(began > 0 ? lived / began : NaN);
  }
  // Expected woman-years from 18 to 45 for a woman alive at 18: years 1–5 at A's rates, then year 5's.
  const womanYearsFrom = (s: (t: number) => number) => {
    let l = 1;
    let e = 0;
    for (let t = 0; t < 27; t++) {
      const p = s(t);
      e += (l + l * p) / 2;
      l *= p;
    }
    return e;
  };
  const lastRate = Number.isFinite(surv[yrs - 1]) ? surv[yrs - 1] : surv.filter(Number.isFinite).at(-1)!;
  const E_A = womanYearsFrom((t) => (t < yrs && Number.isFinite(surv[t]) ? surv[t] : lastRate));
  const b_A = births / womanYears;
  const c_A = conceptions / womanYears;
  const bornAlive = births;
  const I_A = 0; // no newborn has lived to 18; the oldest is reported in the life table's note
  const E_H = womanYearsFrom(() => 0.98);
  const b_H = 6 / 27;
  const I_H = 0.55;
  const daughters = (I: number, E: number, b: number) => 0.5 * I * E * b;
  say(`Women founders' share living through each year: ${surv.map((v) => f(v, 2)).join(', ')} (years 1–5; from year 6 on taken at ${f(lastRate, 2)}).`);
  say();
  say(`Births ${bornAlive}, conceptions ${conceptions} in ${f(womanYears, 1)} woman-years: ${f(b_A, 4)} births and ${f(c_A, 4)} conceptions a woman-year.`);
  say();
  say('daughters = ½ × I (survival from birth to 18) × E (woman-years alive from 18 to 45) × b (births a woman-year)');
  say();
  say('| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | needed, the other two at the Hadza\'s |');
  say('|---|---|---|---|---|');
  const need = (v: number) => (v > 0 && Number.isFinite(v) ? f(v, 3) : 'none would do');
  say(`| I, birth to 18 | ${f(I_A, 2)} | ${I_H} | ${need(1 / (0.5 * E_A * b_A))} | ${need(1 / (0.5 * E_H * b_H))} |`);
  say(`| E, woman-years from 18 | ${f(E_A, 2)} | ${f(E_H, 1)} (0.98 a year) | ${need(1 / (0.5 * I_A * b_A))} | ${need(1 / (0.5 * I_H * b_H))} |`);
  say(`| b, births a woman-year | ${f(b_A, 4)} | ${f(b_H, 3)} (6 in 27 years) | ${need(1 / (0.5 * I_A * E_A))} | ${need(1 / (0.5 * I_H * E_H))} |`);
  say(`| daughters | ${f(daughters(I_A, E_A, b_A), 4)} | ${f(daughters(I_H, E_H, b_H), 2)} | | |`);
  say();
  say(`With I at the Hadza's 0.55 and E and b at A's, daughters would be ${f(daughters(I_H, E_A, b_A), 4)}; E at the Hadza's with I and b at A's (I = 0) is 0; I and E at the Hadza's with b at A's, ${f(daughters(I_H, E_H, b_A), 3)}.`);
}

console.log(out.join('\n'));
