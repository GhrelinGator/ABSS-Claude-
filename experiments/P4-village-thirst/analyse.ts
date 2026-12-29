// Step 4.6g2: reads out/village-*.json (thirst.ts) and writes logs/analysis.md. Written with plan.md, before any real
// run; the predictions are scored as plan.md words them.
//
//   node experiments/P4-village-thirst/analyse.ts

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const here = new URL('./', import.meta.url).pathname;
const CAUSES = ['?', 'starvation', 'dehydration', 'heat', 'cold', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poison', 'animals', 'blows'];
const CH = ['hunger', 'thirst', 'cold', 'heat', 'pain', 'fatigue', 'mating', 'separation'];
const WINNERS = ['sleep/rest', 'eat', 'on persons', 'walk/explore', 'other'];
const REAL_DAYS = 48; // a model year is 48 real days of a body's growth (RISKS.md)
const ageBand = (a: number) => (a < 1 ? '<1' : a < 2.5 ? '1–2.5' : a < 6 ? '2.5–6' : a < 15 ? '6–15' : '15+');
const BANDS = ['<1', '1–2.5', '2.5–6', '6–15', '15+'];

type Rec = Record<string, number>;
interface Rung { hash: string; equal: boolean | null; alive: number; deathsByCause: number[]; check: Rec; deathFields: string[]; deaths: number[]; people: Rec[]; spells: (Rec & { pred: number[]; kinds: number[]; drawn: number[]; winners: number[]; end: string; key: number | null })[]; years: { deaths: number[]; born: number }[] }
interface Valley { seed: number; site: boolean; there: number; raisedHash: string; ladder: Record<string, string> | null; whole: Rung; 'water-0': Rung; seconds: number }

const files = readdirSync(`${here}out`).filter((f) => /^village-\d+\.json$/.test(f)).sort();
const valleys: Valley[] = files.map((f) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8'))).filter((v) => v.site);
const L: string[] = [];
const p = (s = '') => L.push(s);
const f2 = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : '–');
const f3 = (v: number) => (Number.isFinite(v) ? v.toFixed(3) : '–');
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((100 * a) / b)}%` : '–');
const med = (xs: number[]) => {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b);
  return s.length === 0 ? NaN : s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const deathsOf = (r: Rung) => {
  const F = r.deathFields;
  const out: Rec[] = [];
  for (let i = 0; i < r.deaths.length; i += F.length) out.push(Object.fromEntries(F.map((k, j) => [k, r.deaths[i + j]])));
  return out;
};
const ladderSet = (v: Valley) => (v.seed <= 1008 ? 'ladder' : 'fresh');

p('# 4.6g2: why villagers die of thirst on `water-0` (analysis)');
p();
p(`${valleys.length} valleys with a site: ${valleys.map((v) => v.seed).join(', ')}. Written by analyse.ts from out/village-*.json.`);
p();
p('## The runs and their checks');
p();
p('| valley | people | raised = ladder | whole = ladder | water-0 = ladder | choices recomputed | acts checked | thirst dead (water-0) | logged by the death door | alive at the end (whole, water-0) | minutes |');
p('|---|---|---|---|---|---|---|---|---|---|---|');
for (const v of valleys) {
  const w = v['water-0'];
  const yes = (b: boolean | null | undefined) => (b === null || b === undefined ? 'n/a' : b ? 'yes' : '**no**');
  const logged = w.years.reduce((a, y) => a + (y.deaths[2] ?? 0), 0);
  p(`| ${v.seed} | ${v.there} | ${yes(v.ladder ? v.ladder.raised === v.raisedHash : null)} | ${yes(v.whole.equal)} | ${yes(w.equal)} | ${v.whole.check.choices + w.check.choices} | ${v.whole.check.acts + w.check.acts} | ${deathsOf(w).filter((d) => d.cause === 2).length} | ${logged} | ${v.whole.alive}, ${w.alive} | ${Math.round(v.seconds / 60)} |`);
}
p();

// ---- who dies of thirst
const all: (Rec & { valley: number; set: string })[] = [];
for (const v of valleys) for (const d of deathsOf(v['water-0'])) all.push({ ...d, valley: v.seed, set: ladderSet(v) });
const thirst = all.filter((d) => d.cause === 2);
const wholeOf = (v: number) => new Map(valleys.find((x) => x.seed === v)!.whole.people.map((q) => [q.id, q]));
const waterOf = (v: number) => new Map(valleys.find((x) => x.seed === v)!['water-0'].people.map((q) => [q.id, q]));
p('## 1. Who dies of thirst');
p();
const causes = new Array(CAUSES.length).fill(0);
for (const d of all) causes[d.cause] = (causes[d.cause] ?? 0) + 1;
p(`Deaths on \`water-0\`: ${all.length} (${CAUSES.map((c, i) => (causes[i] ? `${c} ${causes[i]}` : '')).filter(Boolean).join(', ')}); dead of thirst ${thirst.length} (ladder valleys ${thirst.filter((d) => d.set === 'ladder').length}, fresh ${thirst.filter((d) => d.set === 'fresh').length}). On \`whole\`: ${valleys.reduce((a, v) => a + deathsOf(v.whole).length, 0)} deaths, ${valleys.reduce((a, v) => a + deathsOf(v.whole).filter((d) => d.cause === 2).length, 0)} of thirst.`);
p();
p('| age (model years) | dead of thirst | real days, median | not carried | mother alive | mother beside (≤ 2 m) | mother\'s milk kg, median | her milk rate kg/day, median | her thirst, median | ever drank water in the rung | a drink lesson (E0) |');
p('|---|---|---|---|---|---|---|---|---|---|---|');
for (const b of BANDS) {
  const g = thirst.filter((d) => ageBand(d.age) === b);
  if (g.length === 0) continue;
  const m = g.filter((d) => d.motherAlive === 1);
  p(`| ${b} | ${g.length} | ${Math.round(med(g.map((d) => d.age * REAL_DAYS)))} | ${g.filter((d) => d.carried === 0).length} | ${m.length} | ${m.filter((d) => d.motherM >= 0 && d.motherM <= 2).length} | ${f3(med(m.map((d) => d.motherMilkKg)))} | ${f3(med(m.map((d) => d.motherMilkRate)))} | ${f2(med(m.map((d) => d.motherThirst)))} | ${g.filter((d) => d.drinks > 0).length} | ${g.filter((d) => d.lessons > 0).length} |`);
}
p();
const older = thirst.filter((d) => d.age >= 2.5);
p(`**Where they died** (distance to the pool's cell, 0 inside it): all ${thirst.length}: inside ${thirst.filter((d) => d.homeM === 0).length}, within 400 m ${thirst.filter((d) => d.homeM <= 400).length}, median ${Math.round(med(thirst.map((d) => d.homeM)))} m; aged 2.5 or more (${older.length}): inside ${older.filter((d) => d.homeM === 0).length}, within 400 m ${older.filter((d) => d.homeM <= 400).length}, median ${Math.round(med(older.map((d) => d.homeM)))} m. Hour of death: ${[0, 6, 12, 18].map((h) => `${h}–${h + 6} h ${thirst.filter((d) => d.hour >= h && d.hour < h + 6).length}`).join(', ')}.`);
p();
p(`**What the older ones knew** as they died (aged 2.5 or more, ${older.length}): a key for drinking that predicts a fall in thirst of 0.2 or more ${older.filter((d) => d.key <= -0.2).length}; any key ${older.filter((d) => d.key !== 99).length} (median relief ${f3(med(older.filter((d) => d.key !== 99).map((d) => d.key)))}); the pool remembered as a place to drink ${older.filter((d) => d.place === 1).length}; a drink lesson from E0's script ${older.filter((d) => d.lessons > 0).length}; drank water in the rung ${older.filter((d) => d.drinks > 0).length}, deep (begun at a third or more) ${older.filter((d) => d.deep > 0).length}; days since their last drink, median ${f2(med(older.filter((d) => d.sinceDrinkDays >= 0).map((d) => d.sinceDrinkDays)))}.`);
p();

// ---- the net in whole, for the same people (prediction 4)
p('## 2. The same people with the net (`whole`)');
p();
p('Every person of the saved valley lives in both rungs; ids match. Share of a person\'s ticks in `whole` at a thirst of 0.6 or more (the net holds water at a deficit of 10% of mass, a thirst of two thirds), and the water the net gave them there.');
p();
p('| age at the rung\'s start | who (on `water-0`) | n | ticks at thirst ≥ 0.6 in `whole`, mean share | net water in `whole`, kg a person, mean | drinks in `whole`, mean (sip, between, deep) | suckles in `whole`, mean |');
p('|---|---|---|---|---|---|---|');
const p4: { dead: number[]; lived: number[] } = { dead: [], lived: [] };
for (const b of BANDS) {
  for (const who of ['dead of thirst', 'lived'] as const) {
    const rows: Rec[] = [];
    for (const v of valleys) {
      const wh = wholeOf(v.seed);
      for (const q of waterOf(v.seed).values()) {
        if (ageBand(q.age0) !== b) continue;
        const died = q.cause === 2;
        if ((who === 'dead of thirst') !== died || (!died && q.cause !== -1)) continue;
        const o = wh.get(q.id);
        if (o === undefined || o.ticks === 0) continue;
        rows.push(o);
        (died ? p4.dead : p4.lived).push(o.t60 / o.ticks);
      }
    }
    if (rows.length === 0) continue;
    const d = (k: number) => f2(mean(rows.map((o) => (o.drinks as unknown as number[])[k])));
    p(`| ${b} | ${who} | ${rows.length} | ${f3(mean(rows.map((o) => o.t60 / o.ticks)))} | ${f2(mean(rows.map((o) => o.netKg)))} | ${d(0)}, ${d(1)}, ${d(2)} | ${f2(mean(rows.map((o) => o.suckles)))} |`);
  }
}
p();

// ---- last spells (prediction 5)
p('## 3. The last spell of those dead of thirst');
p();
const spellsOf = (v: Valley) => v['water-0'].spells;
const last = thirst.map((d) => spellsOf(valleys.find((v) => v.seed === d.valley)!).find((s) => s.id === d.id && s.end === 'thirst')).filter((s) => s !== undefined);
const describe = (title: string, ss: typeof last) => {
  if (ss.length === 0) return;
  const W = ss.reduce((a, s) => a + s.withWater, 0);
  const N = ss.reduce((a, s) => a + s.n, 0);
  const sum = (k: string) => ss.reduce((a, s) => a + (s[k] as number), 0);
  const kinds = [0, 1, 2].map((k) => ss.reduce((a, s) => a + s.kinds[k], 0));
  const drawn = [0, 1, 2].map((k) => ss.reduce((a, s) => a + s.drawn[k], 0));
  const winners = WINNERS.map((_, k) => ss.reduce((a, s) => a + s.winners[k], 0));
  const lost = winners.reduce((a, b) => a + b, 0);
  p(`**${title}** (${ss.length} spells): ${f2(med(ss.map((s) => (s.to - s.from) / 144)))} days from a third to death (median); ${N} choices, ${pct(sum('dark'), N)} in dim or dark light; water in the look at ${pct(sum('seen'), N)} (spells where it ever was ${ss.filter((s) => s.seen > 0).length}); distance to the pool as the spell began, median ${Math.round(med(ss.map((s) => s.home0)))} m, least during it ${Math.round(med(ss.map((s) => s.homeMin)))} m; carried ${pct(sum('carried'), sum('ticks'))} of its ticks.`);
  p();
  p(`- A drink offered at ${W} choices (${pct(W, N)}): within reach ${kinds[0]}, seen beyond ${kinds[1]}, remembered ${kinds[2]}. **Mean chance of drinking at those choices ${f3(sum('pDrink') / W)}**; drinks drawn ${drawn.join(', ')} (reach, seen, remembered).`);
  if (W > 0) {
    p(`- The best drink offered, its predictions a choice (mean): ${CH.map((c, k) => `${c} ${f3(ss.reduce((a, s) => a + s.pred[k], 0) / W)}`).join(', ')}.`);
    p(`- Its value apart (mean): by the drives ${f3(sum('base') / W)}, bonus for uncertainty ${f3(sum('bonus') / W)}, innate ${f3(sum('innate') / W)}, total ${f3(sum('total') / W)}; the winner's total ${f3(sum('winTotal') / W)}.`);
    p(`- What won instead (${lost}): ${WINNERS.map((w, k) => `${w} ${winners[k]}`).join(', ')}.`);
  }
  p(`- As the spell began: a key for drinking held ${ss.filter((s) => s.key !== null).length}, predicting a fall of 0.2 or more ${ss.filter((s) => s.key !== null && s.key <= -0.2).length} (median ${f3(med(ss.filter((s) => s.key !== null).map((s) => s.key as number)))}, learned a median ${f2(med(ss.filter((s) => s.key !== null).map((s) => s.keyDays)))} days before); the pool remembered ${ss.filter((s) => s.place === 1).length}; a deep drink earlier in the rung ${ss.filter((s) => s.deepBefore > 0).length}.`);
  p();
};
describe('Aged 2.5 or more', last.filter((s) => s.age >= 2.5));
describe('Under 2.5', last.filter((s) => s.age < 2.5));

// ---- every spell, for comparison
p('## 4. Every spell of thirst on `water-0`, by how it ended');
p();
p('| age | ended | spells | days, median | choices with a drink offered | chance of drinking there, mean | predicted thirst of the best drink, mean | key ≤ −0.2 as it began | pool remembered |');
p('|---|---|---|---|---|---|---|---|---|');
const every = valleys.flatMap((v) => spellsOf(v));
for (const b of BANDS) {
  for (const e of ['eased', 'thirst', 'other', 'end']) {
    const ss = every.filter((s) => ageBand(s.age) === b && s.end === e);
    if (ss.length === 0) continue;
    const W = ss.reduce((a, s) => a + s.withWater, 0);
    p(`| ${b} | ${e} | ${ss.length} | ${f2(med(ss.map((s) => (s.to - s.from) / 144)))} | ${W} | ${f3(ss.reduce((a, s) => a + s.pDrink, 0) / W)} | ${f3(ss.reduce((a, s) => a + s.pred[1], 0) / W)} | ${pct(ss.filter((s) => s.key !== null && s.key <= -0.2).length, ss.length)} | ${pct(ss.filter((s) => s.place === 1).length, ss.length)} |`);
  }
}
p();

// ---- drinks
p('## 5. Drinks, by thirst at their start');
p();
p('| rung | age | persons | drinks a person (sip, between, deep) | thirst change by the drink\'s end, mean (sip, between, deep) |');
p('|---|---|---|---|---|');
for (const r of ['whole', 'water-0'] as const) {
  for (const b of BANDS) {
    const ps = valleys.flatMap((v) => v[r].people).filter((q) => ageBand(q.age0) === b);
    if (ps.length === 0) continue;
    const dr = [0, 1, 2].map((k) => ps.reduce((a, q) => a + (q.drinks as unknown as number[])[k], 0));
    const dt = [0, 1, 2].map((k) => ps.reduce((a, q) => a + (q.dThirst as unknown as number[])[k], 0) / Math.max(1, ps.reduce((a, q) => a + (q.ended as unknown as number[])[k], 0)));
    p(`| ${r} | ${b} | ${ps.length} | ${dr.map((x) => f2(x / ps.length)).join(', ')} | ${dt.map(f3).join(', ')} |`);
  }
}
p();

// ---- predictions
p('## 6. The predictions, as plan.md words them');
p();
const under = thirst.filter((d) => d.age < 2.5).length;
const near = older.filter((d) => d.homeM <= 400).length;
const knew = older.filter((d) => d.key <= -0.2 && d.place === 1).length;
const olderLast = last.filter((s) => s.age >= 2.5);
const W5 = olderLast.reduce((a, s) => a + s.withWater, 0);
const chance = W5 > 0 ? olderLast.reduce((a, s) => a + s.pDrink, 0) / W5 : NaN;
const holds = (b: boolean) => (b ? '**holds**' : '**fails**');
p(`1. At least half of the dead of thirst under 2.5 model years: ${under} of ${thirst.length}: ${holds(2 * under >= thirst.length && thirst.length > 0)}.`);
p(`2. Of those 2.5 or more, at least half within 400 m of the pool's cell: ${near} of ${older.length}: ${older.length ? holds(2 * near >= older.length) : 'empty'}.`);
p(`3. Of those 2.5 or more, at least half hold a key of −0.2 or deeper and remember the pool (as they died): ${knew} of ${older.length}: ${older.length ? holds(2 * knew >= older.length) : 'empty'}.`);
p(`4. In \`whole\`, the dead of thirst spend a larger share at a thirst of 0.6 or more than those who live: ${f3(mean(p4.dead))} against ${f3(mean(p4.lived))}: ${p4.dead.length ? holds(mean(p4.dead) > mean(p4.lived)) : 'empty'}.`);
p(`5. In the last spells of those 2.5 or more, a drink offered had a mean chance under 0.1: ${f3(chance)}: ${W5 > 0 ? holds(chance < 0.1) : 'empty'}.`);
p();
mkdirSync(`${here}logs`, { recursive: true });
writeFileSync(`${here}logs/analysis.md`, `${L.join('\n')}\n`);
console.log(L.join('\n'));
