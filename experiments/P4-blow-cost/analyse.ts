// Step 4.6c2: reads out/<seed>.json (pilot.ts) and writes the preregistered readings (preregistration.md) as markdown.
// Read-only.
//
//   node experiments/P4-blow-cost/analyse.ts > experiments/P4-blow-cost/logs/analysis.md

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { DeathCause } from '../../src/sim/body/metabolism.ts';

const dir = new URL('./out/', import.meta.url).pathname;
/** The ladder's `healing-0` hashes (results/ladder at f0caf60): `built` must end in them. */
const LADDER: Record<number, string> = {
  1001: '3bdf33024c6c6b1ccc8683cc7e2885a5', 1002: '3df0866abfb1193c897375dfcf77b0fb', 1003: 'a1518b859ec390521ec9ca146e35b9c3',
  1004: '71bed404ff7285848ddb3e34377eb5f8', 1005: '9df08bf217720265dfa680cd0a5ab85d', 1006: '91a86aa797cd39fa775bf10a1e6124da',
  1007: 'c6dfdc11411d61124ab4b78633267f41', 1008: 'f4e9f5c6b5a739dc76e8e5400f21a446',
};
const CAUSES = ['', 'hunger', 'thirst', 'heat', 'cold', 'blood loss', 'infection', 'lightning', 'old age', 'birth defects', 'poison', 'animals', 'blows'];

interface Read {
  strikes: number;
  personDays: number;
  byChildren: number;
  answeredHour: number;
  answeredDay: number;
  carriedByAnswer: number;
  painPredMedian: number | null;
  painPredOver01: number;
  hurtOver: number;
  withOutcome: number;
}
interface ArmOut {
  hash: string;
  alive: number;
  born: number;
  died: number;
  growth: number;
  deathsByCause: number[];
  blowAges: number[];
  all: Read;
  byYear: Read[];
  check: { choices: number; acts: number };
  cost: { fields: string[]; counts: number[]; bins: number };
}
interface Valley {
  seed: number;
  after: number;
  there: number;
  arms: Record<string, ArmOut>;
}
const valleys: Valley[] = (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []).map((f) => JSON.parse(readFileSync(dir + f, 'utf8')));
const ARMS = valleys.length > 0 ? Object.keys(valleys[0].arms) : [];
const lines: string[] = [];
const say = (s = '') => lines.push(s);
const pct = (x: number) => (Number.isFinite(x) ? `${(100 * x).toFixed(1)}%` : '–');
const signed = (x: number) => (Number.isFinite(x) ? `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}` : '–');
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Pooled over `vs`. */
function pool(vs: Valley[], arm: string) {
  const a = vs.map((v) => v.arms[arm]);
  const years = sum(vs.map((v) => v.after));
  const costAt = (o: ArmOut, year: number, k: string) => o.cost.counts[year * o.cost.fields.length + o.cost.fields.indexOf(k)];
  const bins = a[0].cost.bins;
  const painByYear = Array.from({ length: bins }, (_, y) => {
    const n = sum(a.map((o) => costAt(o, y, 'strikeCands')));
    return { mean: sum(a.map((o) => costAt(o, y, 'painSum'))) / n, over01: sum(a.map((o) => costAt(o, y, 'painOver01'))) / n, n };
  });
  const costAll = (k: string) => sum(a.flatMap((o) => Array.from({ length: bins }, (_, y) => costAt(o, y, k))));
  // Added after the results came in (results.md): cost.ts's years start at the tick its sim was made, before the save's
  // tick is loaded, so every count fell into its last bin. Read over the four years together, and by year among strikes begun.
  const painAll = { mean: costAll('painSum') / costAll('strikeCands'), over01: costAll('painOver01') / costAll('strikeCands') };
  const begunByYear = Array.from({ length: a[0].byYear.length }, (_, y) =>
    sum(a.map((o) => o.byYear[y].painPredOver01)) / sum(a.map((o) => o.byYear[y].strikes)));
  const strikes = sum(a.map((o) => o.all.strikes));
  return {
    growth: (sum(a.map((o) => o.born)) - sum(a.map((o) => o.died))) / years,
    standing: a.filter((o) => o.growth >= 0).length,
    born: sum(a.map((o) => o.born)),
    died: sum(a.map((o) => o.died)),
    byBlows: sum(a.map((o) => o.deathsByCause[DeathCause.BLOWS])),
    causes: CAUSES.map((_, i) => sum(a.map((o) => o.deathsByCause[i] ?? 0))),
    blowAges: a.flatMap((o) => o.blowAges),
    strikes,
    perPersonDay: strikes / sum(a.map((o) => o.all.personDays)),
    children: sum(a.map((o) => o.all.byChildren)) / strikes,
    answeredHour: sum(a.map((o) => o.all.answeredHour)) / strikes,
    answeredDay: sum(a.map((o) => o.all.answeredDay)) / strikes,
    carried: sum(a.map((o) => o.all.carriedByAnswer)) / strikes,
    hurtOver: sum(a.map((o) => o.all.hurtOver)) / sum(a.map((o) => o.all.withOutcome)),
    painByYear,
    painAll,
    begunByYear,
    reach: {
      answerChoices: costAll('answerChoices'),
      answerCands: costAll('answerCands'),
      reluctanceCands: costAll('reluctanceCands'),
      needLowered: costAll('needLowered') / costAll('choices'),
      needDrop: (costAll('needSum') - costAll('needWithoutSum')) / Math.max(1, costAll('needLowered')),
      separationTop: costAll('separationTop') / costAll('choices'),
    },
    perValley: (f: (o: ArmOut) => number) => a.map(f),
  };
}

say('# 4.6c2: what would make a blow cost the striker? Analysis');
say('');
say(`Valleys ${valleys.map((v) => v.seed).join(', ')}; generated by \`analyse.ts\`. The predictions are \`preregistration.md\`'s. Each arm is the ladder's \`healing-0\`, ${valleys[0]?.after ?? 4} years.`);
say('');
say('## Checks');
say('');
say('| valley | people | `built` hash | = ladder | choices recomputed (every arm) |');
say('|---|---|---|---|---|');
for (const v of valleys) {
  const h = v.arms.built.hash;
  say(`| ${v.seed} | ${v.there} | \`${h.slice(0, 8)}\` | ${h === LADDER[v.seed] ? 'yes' : '**no**'} | ${ARMS.map((a) => v.arms[a].check.choices).join(', ')} |`);
}
say('');

function table(title: string, vs: Valley[]): void {
  if (vs.length === 0) return;
  say(`## ${title}`);
  say('');
  say('| arm | growth a village-year (0 or more) | deaths: by blows / all | strikes at persons a person-day | by children | answered within an hour / a day | carried by the answer | striker hurt > 0.1 over the strike | pain expected of a strike at a person offered, four years (share ≥ 0.01) | share of strikes begun expected to hurt (≥ 0.01), years 1–4 |');
  say('|---|---|---|---|---|---|---|---|---|---|');
  for (const arm of ARMS) {
    const p = pool(vs, arm);
    say(`| ${arm} | **${signed(p.growth)}** (${p.standing} of ${vs.length}) | ${p.byBlows} / ${p.died} | ${p.perPersonDay.toFixed(3)} | ${pct(p.children)} | ${pct(p.answeredHour)} / ${pct(p.answeredDay)} | ${pct(p.carried)} | ${pct(p.hurtOver)} | ${p.painAll.mean.toFixed(4)} (${pct(p.painAll.over01)}) | ${p.begunByYear.map(pct).join(', ')} |`);
  }
  say('');
}
table('All eight valleys, pooled', valleys);
table('The step\'s three (1001–1003)', valleys.filter((v) => v.seed <= 1003));

say('## By valley');
say('');
say(`| arm | ${valleys.map((v) => v.seed).join(' | ')} |`);
say(`|---|${valleys.map(() => '---').join('|')}|`);
for (const arm of ARMS) say(`| ${arm}: growth, by blows | ${valleys.map((v) => `${signed(v.arms[arm].growth)}, ${v.arms[arm].deathsByCause[DeathCause.BLOWS]}`).join(' | ')} |`);
say('');

say('## Deaths by cause, and who blows kill');
say('');
say('| arm | causes (all valleys) | ages of those killed by blows: under 2 / 2–14 / 15 or older |');
say('|---|---|---|');
for (const arm of ARMS) {
  const p = pool(valleys, arm);
  const causes = p.causes.map((n, i) => [CAUSES[i], n] as const).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]).map(([c, n]) => `${c} ${n}`).join(', ');
  const ages = p.blowAges;
  say(`| ${arm} | ${causes} | ${ages.filter((a) => a < 2).length} / ${ages.filter((a) => a >= 2 && a < 15).length} / ${ages.filter((a) => a >= 15).length} |`);
}
say('');

say('## What each arm reached');
say('');
say('| arm | choices with an answer offered | answer candidates | candidates the reluctance touched | choices at which the need fell (mean fall) | choices with separation the strongest drive |');
say('|---|---|---|---|---|---|');
for (const arm of ARMS) {
  const r = pool(valleys, arm).reach;
  say(`| ${arm} | ${r.answerChoices} | ${r.answerCands} | ${r.reluctanceCands} | ${pct(r.needLowered)} (${r.needDrop.toFixed(3)}) | ${pct(r.separationTop)} |`);
}
say('');

if (ARMS.includes('built')) {
  say('## Against the predictions');
  say('');
  const b = pool(valleys, 'built');
  const per = (o: ArmOut) => o.all.strikes / o.all.personDays;
  const blows = (o: ArmOut) => o.deathsByCause[DeathCause.BLOWS];
  const count = (arm: string, test: (o: ArmOut, built: ArmOut) => boolean) => valleys.filter((v) => test(v.arms[arm], v.arms.built)).length;
  const lastPain = (arm: string) => pool(valleys, arm).painAll.over01; // the four years together (see pool)
  const rows: string[][] = [];
  for (const [arm, cut] of [['reluctance-0.09', 0.8], ['reluctance-0.045', 0.4]] as const) {
    const p = pool(valleys, arm);
    rows.push([`1. strikes a person-day cut by ≥ ${100 * cut}%, ${arm}`, `${pct(1 - p.perPersonDay / b.perPersonDay)}; ${count(arm, (o, k) => per(o) <= (1 - cut) * per(k))} of ${valleys.length}`]);
    rows.push([`2. deaths by blows at most half, ${arm}`, `${p.byBlows} against ${b.byBlows}; ${count(arm, (o, k) => blows(o) <= blows(k) / 2)} of ${valleys.length}`]);
  }
  const r9 = pool(valleys, 'reluctance-0.09');
  rows.push(['2. growth 0 or more, reluctance-0.09', `${signed(r9.growth)}; ${r9.standing} of ${valleys.length}`]);
  for (const arm of ['answer-0.09', 'answer-0.18']) {
    const p = pool(valleys, arm);
    rows.push([`3. answered within an hour ≥ 30%, ${arm}`, `${pct(p.answeredHour)}; ${count(arm, (o) => o.all.answeredHour >= 0.3 * o.all.strikes)} of ${valleys.length}`]);
    rows.push([`3. strikes a person-day fall by no more than 20%, ${arm}`, `${p.perPersonDay >= b.perPersonDay ? 'rose ' : 'fell '}${pct(Math.abs(p.perPersonDay / b.perPersonDay - 1))}; ${count(arm, (o, k) => per(o) >= 0.8 * per(k))} of ${valleys.length}`]);
    rows.push([`4. share of strikes expected to hurt (≥ 0.01) (read over the four years) ≥ 1.5 times built's, ${arm}`, `${pct(lastPain(arm))} against ${pct(lastPain('built'))} (× ${(lastPain(arm) / lastPain('built')).toFixed(2)})`]);
    rows.push([`5. deaths by blows not fewer than half of built's, ${arm}`, `${p.byBlows} against ${b.byBlows}; ${count(arm, (o, k) => blows(o) >= blows(k) / 2)} of ${valleys.length}`]);
  }
  for (const arm of ['reluctance-0.09', 'reluctance-0.045', 'need-without-separation']) rows.push([`4. share expected to hurt (read over the four years) within 0.75–1.33 times built's, ${arm}`, `${pct(lastPain(arm))} against ${pct(lastPain('built'))} (× ${(lastPain(arm) / lastPain('built')).toFixed(2)})`]);
  const c = pool(valleys, 'need-without-separation');
  rows.push(['6. (c) cuts strikes a person-day by 10–60%', `${pct(1 - c.perPersonDay / b.perPersonDay)}; ${count('need-without-separation', (o, k) => per(o) <= 0.9 * per(k) && per(o) >= 0.4 * per(k))} of ${valleys.length}`]);
  rows.push(['6. (c) cuts deaths by blows less than reluctance-0.09', `${c.byBlows} against ${r9.byBlows} (built ${b.byBlows})`]);
  say('| prediction | found (pooled; valleys) |');
  say('|---|---|');
  for (const [k, x] of rows) say(`| ${k} | ${x} |`);
  say('');
}
console.log(lines.join('\n'));
