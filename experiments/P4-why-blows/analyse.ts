// Step 4.6c: reads out/village-<seed>.json and out/founders-<seed>.json (blows.ts) and prints the preregistered readings
// (preregistration.md) and the descriptions beside them, as markdown.
//
//   node experiments/P4-why-blows/analyse.ts > experiments/P4-why-blows/logs/analysis.md

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { Act } from '../../src/sim/mind/acts.ts';
import { ClassKind } from '../../src/sim/mind/cues.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import { Channel } from '../../src/sim/mind/interoception.ts';
import { DeathCause } from '../../src/sim/body/metabolism.ts';
import { AnimalKind } from '../../src/sim/world/animals.ts';

const dir = new URL('./out/', import.meta.url).pathname;
type Rec = Record<string, unknown>;
interface Set {
  name: string;
  valley: number;
  rung: string;
  fields: string[];
  rows: number[];
  agg: number[];
  aggFields: string[];
  bins: number;
  perDay: number;
  perYear: number;
  animalStrikes: number[];
  deaths: number[];
  check: Rec;
  hash: string;
  years?: Array<{ blows: number; deaths: number[]; alive: number }>;
}
const sets: Set[] = [];
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
for (const f of files) {
  const j = JSON.parse(readFileSync(dir + f, 'utf8')) as Rec;
  if (j.mode === 'village') {
    for (const rung of ['whole', 'healing-0']) {
      const r = j[rung] as Rec;
      sets.push({ ...(r as unknown as Set), name: `${j.seed} ${rung}`, valley: j.seed as number, rung });
    }
  } else sets.push({ ...(j as unknown as Set), name: `founders ${j.seed}`, valley: j.seed as number, rung: 'founders' });
}

const ACT_NAME = Object.fromEntries(Object.entries(Act).map(([k, v]) => [v, k.toLowerCase()]));
const KIND_NAME = Object.fromEntries(Object.entries(ClassKind).map(([k, v]) => [v, k.toLowerCase()]));
const CAUSE = Object.fromEntries(Object.entries(DeathCause).map(([k, v]) => [v, k.toLowerCase()]));
const ANIMAL = Object.fromEntries(Object.entries(AnimalKind).map(([k, v]) => [v, k.toLowerCase()]));
const pct = (x: number) => (Number.isFinite(x) ? `${(100 * x).toFixed(1)}%` : '–');
const f3 = (x: number) => (Number.isFinite(x) ? x.toFixed(3) : '–');
const f4 = (x: number) => (Number.isFinite(x) ? x.toFixed(4) : '–');
const median = (xs: number[]) => {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const quart = (xs: number[], q: number) => {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};

/** Rows as objects. */
function rowsOf(s: Set): Array<Record<string, number>> {
  const n = s.fields.length;
  const out: Array<Record<string, number>> = [];
  for (let o = 0; o + n <= s.rows.length; o += n) {
    const r: Record<string, number> = {};
    for (let k = 0; k < n; k++) r[s.fields[k]] = s.rows[o + k];
    out.push(r);
  }
  return out;
}
/** Aggregates summed over bins, for groups `gs` (0: under 15, 1: 15 or older). */
function aggOf(s: Set, gs = [0, 1]): Record<string, number> {
  const NA = s.aggFields.length;
  const out: Record<string, number> = Object.fromEntries(s.aggFields.map((k) => [k, 0]));
  for (let b = 0; b < s.bins; b++) for (const g of gs) for (let k = 0; k < NA; k++) out[s.aggFields[k]] += s.agg[(b * 2 + g) * NA + k];
  return out;
}

interface Reading {
  strikes: number;
  perPersonDay: number;
  cutBonus: number;
  cutPull: number;
  cutNeither: number;
  untriedOrRegrown: number;
  untried: number;
  baseMedian: number;
  painLow: number;
  pulled: number;
  backWithinDay: number;
  hurtOver: number;
  closest: number;
}
function read(s: Set): Reading {
  const a = aggOf(s);
  const rows = rowsOf(s);
  const day = s.perDay;
  const pairs = new Map<string, number[]>();
  for (const r of rows) {
    const k = `${r.striker}-${r.victim}`;
    (pairs.get(k) ?? pairs.set(k, []).get(k)!).push(r.tick);
  }
  for (const ts of pairs.values()) ts.sort((x, y) => x - y);
  const back = rows.filter((r) => (pairs.get(`${r.victim}-${r.striker}`) ?? []).some((t) => t > r.tick && t <= r.tick + day)).length;
  const withOut = rows.filter((r) => r.outTicks >= 0);
  return {
    strikes: rows.length,
    perPersonDay: rows.length / (a.personTicks / day),
    cutBonus: 1 - a.drawnNoBonus / a.drawn,
    cutPull: 1 - a.drawnNoPull / a.drawn,
    cutNeither: 1 - a.drawnNeither / a.drawn,
    untriedOrRegrown: rows.filter((r) => r.tried === 0 || r.variance >= 0.999 * r.prior).length / rows.length,
    untried: rows.filter((r) => r.tried === 0).length / rows.length,
    baseMedian: median(rows.map((r) => r.base)),
    painLow: rows.filter((r) => r[`pred${Channel.PAIN}`] < 0.01).length / rows.length,
    pulled: rows.filter((r) => r.pull > 0).length / rows.length,
    backWithinDay: back / rows.length,
    hurtOver: withOut.filter((r) => r[`delta${Channel.PAIN}`] > 0.1).length / withOut.length,
    closest: rows.filter((r) => r.closest === 1).length / rows.length,
  };
}

const out: string[] = [];
const say = (s = '') => out.push(s);
say('# 4.6c: why do people hit each other? Analysis');
say('');
say(`Files: ${files.join(', ')}. Generated by \`analyse.ts\`; the predictions are \`preregistration.md\`'s.`);
say('');
say('## Checks');
say('');
say('| run | hash | choices recomputed | acts checked | strikes at persons |');
say('|---|---|---|---|---|');
for (const s of sets) say(`| ${s.name} | \`${s.hash.slice(0, 8)}\` | ${(s.check as Rec).choices} | ${(s.check as Rec).acts} | ${s.fields ? s.rows.length / s.fields.length : 0} |`);
say('');

const primary = sets.filter((s) => s.valley >= 1001 && s.valley <= 1003);
const replica = sets.filter((s) => s.valley === 1004 || s.valley === 1007);
const founders = sets.filter((s) => s.rung === 'founders');
function pooled(group: Set[]): Set {
  // Rows and aggregates of several sets taken together (aggregates summed bin by bin; bins may differ, so summed over bins first).
  const first = group[0];
  const NA = first.aggFields.length;
  const agg = new Array(2 * NA).fill(0);
  for (const s of group) for (let b = 0; b < s.bins; b++) for (let g = 0; g < 2; g++) for (let k = 0; k < NA; k++) agg[g * NA + k] += s.agg[(b * 2 + g) * NA + k];
  // Rows keep their own ticks; pairs are looked for only within a set, so offset each set's ticks far apart.
  const rows: number[] = [];
  const n = first.fields.length;
  const ti = first.fields.indexOf('tick');
  group.forEach((s, j) => {
    for (let o = 0; o + n <= s.rows.length; o += n) {
      const r = s.rows.slice(o, o + n);
      r[ti] += j * 1e9;
      rows.push(...r);
    }
  });
  return { ...first, name: 'pooled', rows, agg, bins: 1 };
}

function table(title: string, group: Set[], withPool: boolean): void {
  if (group.length === 0) return;
  say(`## ${title}`);
  say('');
  say('| run | strikes at persons | a living person-day | 1. cut by no bonus | 4. cut by no pull | neither | 2. untried or regrown (untried) | 3. base, median | pain predicted < 0.01 | pull > 0 | 5. struck back within a day | pain up > 0.1 over the act | 6. at one of the three closest |');
  say('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  const line = (name: string, r: Reading) =>
    say(`| ${name} | ${r.strikes} | ${f4(r.perPersonDay)} | ${pct(r.cutBonus)} | ${pct(r.cutPull)} | ${pct(r.cutNeither)} | ${pct(r.untriedOrRegrown)} (${pct(r.untried)}) | ${f4(r.baseMedian)} | ${pct(r.painLow)} | ${pct(r.pulled)} | ${pct(r.backWithinDay)} | ${pct(r.hurtOver)} | ${pct(r.closest)} |`);
  for (const s of group) line(s.name, read(s));
  if (withPool && group.length > 1) line('**pooled**', read(pooled(group)));
  say('');
}

table('The preregistered readings: valleys 1001–1003', primary, true);
table('Replication: valleys 1004 and 1007', replica, true);
table('Founders, seeds 91–96', founders, true);

// Prediction 7: founders' rate against the villages' whole.
if (founders.length > 0 && primary.length > 0) {
  const f = read(pooled(founders));
  const w = read(pooled(primary.filter((s) => s.rung === 'whole')));
  say(`**7.** Strikes at persons a living person-day: founders ${f4(f.perPersonDay)}, villages' \`whole\` ${f4(w.perPersonDay)}: ${f3(w.perPersonDay / f.perPersonDay)} times as many in villages.`);
  say('');
}

// ---- descriptions, pooled over valleys 1001–1003 and over founders
function describe(title: string, group: Set[]): void {
  if (group.length === 0) return;
  const p = pooled(group);
  const rows = rowsOf(p);
  if (rows.length === 0) return;
  const a = aggOf(p, [0, 1]);
  const kids = aggOf(p, [0]);
  const n = rows.length;
  say(`## What a strike is (${title})`);
  say('');
  say(`- **Who strikes:** under 15 ${pct(rows.filter((r) => r.strikerAge < 15).length / n)} of strikes (${pct(kids.personTicks / a.personTicks)} of living person-time); women ${pct(rows.filter((r) => r.strikerSex === 2).length / n)}. Strikes by the 10% who strike most: ${pct(top10(rows))}.`);
  say(`- **Who is struck:** under 15 ${pct(rows.filter((r) => r.victimAge >= 0 && r.victimAge < 15).length / n)}, under 2 ${pct(rows.filter((r) => r.victimAge >= 0 && r.victimAge < 2).length / n)}; asleep ${pct(rows.filter((r) => r.victimAsleep === 1).length / n)}, resting ${pct(rows.filter((r) => r.victimResting === 1).length / n)}; holding something ${pct(rows.filter((r) => r.victimHolds > 0).length / n)} (food ${pct(rows.filter((r) => r.victimHoldsFood > 0).length / n)}); named ${pct(rows.filter((r) => r.named === 1).length / n)}; bonded ${pct(rows.filter((r) => r.bond > 0).length / n)}, bond median ${f3(median(rows.map((r) => r.bond)))}; one of the three closest ${pct(rows.filter((r) => r.closest === 1).length / n)}; within 2 m at the choice ${pct(rows.filter((r) => r.distM <= 2).length / n)}, distance median ${f3(median(rows.map((r) => r.distM)))} m.`);
  const mats: Record<string, number> = {};
  for (const r of rows) {
    const m = r.heldMaterial >= 10 ? 'food' : r.heldMaterial === 7 ? 'wood' : r.heldMaterial === 8 ? 'hide' : r.heldMaterial >= 1 ? 'stone' : 'nothing';
    mats[m] = (mats[m] ?? 0) + 1;
  }
  say(`- **Struck with:** ${Object.entries(mats).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${pct(v / n)}`).join(', ')}; held mass median ${f3(median(rows.map((r) => r.heldKg)))} kg.`);
  say(`- **Its value:** V median ${f4(median(rows.map((r) => r.V)))}: base ${f4(median(rows.map((r) => r.base)))} (risk term ${f4(median(rows.map((r) => r.risk)))}), bonus ${f4(median(rows.map((r) => r.bonus)))} (weight ${f3(median(rows.map((r) => r.weight)))} × spread ${f4(median(rows.map((r) => r.spread)))}), pull ${f4(median(rows.map((r) => r.pull)))} (mean ${f4(rows.reduce((s, r) => s + r.pull, 0) / n)}); the best other candidate ${f4(median(rows.map((r) => r.bestOtherV)))}; V above the best other in ${pct(rows.filter((r) => r.V > r.bestOtherV).length / n)}; without the bonus above it in ${pct(rows.filter((r) => r.V - r.bonus > r.bestOtherV).length / n)}; its probability median ${f3(median(rows.map((r) => r.p)))}, ${f3(median(rows.map((r) => r.nStrikes)))} strike candidates at persons a choice.`);
  const ch = ['hunger', 'thirst', 'cold', 'heat', 'pain', 'fatigue', 'mating', 'separation'];
  say(`- **Expected of it, by drive** (median predicted change; mean gain now² − next²): ${ch.map((c, i) => `${c} ${f4(median(rows.map((r) => r[`pred${i}`])))} / ${f4(rows.reduce((s, r) => s + r[`gain${i}`], 0) / n)}`).join('; ')}.`);
  const tried = rows.filter((r) => r.tried === 1);
  say(`- **Of this person:** key untried ${pct(1 - tried.length / n)}, tried and regrown ${pct(rows.filter((r) => r.tried === 1 && r.variance >= 0.999 * r.prior).length / n)}, tried recently ${pct(rows.filter((r) => r.tried === 1 && r.variance < 0.999 * r.prior).length / n)}; where tried, last used a median ${f3(median(tried.map((r) => (r.tick % 1e9 - r.lastUsed) / p.perDay)))} days before; what the key holds (median, now + later): pain ${f4(median(tried.map((r) => r[`key${Channel.PAIN}`])))}, fatigue ${f4(median(tried.map((r) => r[`key${Channel.FATIGUE}`])))}, hunger ${f4(median(tried.map((r) => r[`key${Channel.HUNGER}`])))}, separation ${f4(median(tried.map((r) => r[`key${Channel.SEPARATION}`])))} (the whole prediction's ${f4(median(tried.map((r) => r[`pred${Channel.SEPARATION}`])))}), cold ${f4(median(tried.map((r) => r[`key${Channel.COLD}`])))} (${f4(median(tried.map((r) => r[`pred${Channel.COLD}`])))}).`);
  {
    const by = new Map<number, Array<Record<string, number>>>();
    for (const r of rows) (by.get(r.striker) ?? by.set(r.striker, []).get(r.striker)!).push(r);
    const ranked = [...by.entries()].sort((x, y) => y[1].length - x[1].length);
    const k = Math.max(1, Math.ceil(ranked.length / 10));
    const topR = ranked.slice(0, k).flatMap(([, v]) => v);
    const restR = ranked.slice(k).flatMap(([, v]) => v);
    const dial = (rs: Array<Record<string, number>>, f: string) => f3(median(rs.map((r) => r[f])));
    say(`- **The most frequent strikers** (the top tenth, ${k} of ${ranked.length}; their strikes against the rest's): age ${dial(topR, 'strikerAge')} against ${dial(restR, 'strikerAge')}; curiosity ${dial(topR, 'curiosity')} against ${dial(restR, 'curiosity')}; needCuriosity ${dial(topR, 'needCuriosity')} against ${dial(restR, 'needCuriosity')}; temperature ${f4(median(topR.map((r) => r.temperature)))} against ${f4(median(restR.map((r) => r.temperature)))}; learningRate ${dial(topR, 'learningRate')} against ${dial(restR, 'learningRate')}; separation at the strike ${dial(topR, `drive${Channel.SEPARATION}`)} against ${dial(restR, `drive${Channel.SEPARATION}`)}; the strike's probability ${dial(topR, 'p')} against ${dial(restR, 'p')}.`);
  }
  say(`- **Of anyone it knows:** persons it holds a tried strike key for, median ${f3(median(rows.map((r) => r.triedPersons)))} (none ${pct(rows.filter((r) => r.triedPersons === 0).length / n)}); predicted pain on them ${f4(median(rows.filter((r) => r.triedPersons > 0).map((r) => r.triedPain)))}; harm it had taken from this person before ${pct(rows.filter((r) => r.harmFromVictim > 0).length / n)}, dealt to them before ${pct(rows.filter((r) => r.harmToVictim > 0).length / n)}.`);
  const outs = rows.filter((r) => r.outTicks >= 0);
  say(`- **What came of it** (${outs.length} with a next choice): ${f3(median(outs.map((r) => r.outTicks)))} ticks to the next choice; ended done ${pct(outs.filter((r) => r.outEnd === 1).length / outs.length)}, failed ${pct(outs.filter((r) => r.outEnd === 2).length / outs.length)}, interrupted ${pct(outs.filter((r) => r.outEnd === 0).length / outs.length)}; harm landed > 0 ${pct(outs.filter((r) => r.outHarm > 0).length / outs.length)}, mean ${f3(mean(outs.filter((r) => r.outHarm >= 0).map((r) => r.outHarm)))}; change over the act (median): ${ch.map((c, i) => `${c} ${f4(median(outs.map((r) => r[`delta${i}`])))}`).join(', ')}.`);
  // Done again.
  const byPair = new Map<string, number[]>();
  const byStriker = new Map<number, number[]>();
  for (const r of rows) {
    const k = `${r.striker}-${r.victim}`;
    (byPair.get(k) ?? byPair.set(k, []).get(k)!).push(r.tick);
    (byStriker.get(r.striker) ?? byStriker.set(r.striker, []).get(r.striker)!).push(r.tick);
  }
  const gaps = (m: Map<unknown, number[]>) => {
    const g: number[] = [];
    let last = 0;
    for (const ts of m.values()) {
      ts.sort((x, y) => x - y);
      for (let i = 1; i < ts.length; i++) g.push((ts[i] - ts[i - 1]) / p.perDay);
      last += 1;
    }
    return g;
  };
  const pg = gaps(byPair);
  const sg = gaps(byStriker);
  say(`- **Done again:** ${byPair.size} pairs, ${byStriker.size} strikers; the same pair again: ${pct(pg.length / n)} of strikes are repeats, a median ${f3(median(pg))} days after (quartiles ${f3(quart(pg, 0.25))}–${f3(quart(pg, 0.75))}); within 11 days ${pct(pg.filter((x) => x <= 11).length / Math.max(1, pg.length))} of repeats; the striker again at anyone a median ${f3(median(sg))} days after.`);
  // Best other.
  const bo: Record<string, number> = {};
  for (const r of rows) {
    const k = `${ACT_NAME[r.bestOtherAct] ?? r.bestOtherAct} ${KIND_NAME[r.bestOtherKind] ?? ''}`.trim();
    bo[k] = (bo[k] ?? 0) + 1;
  }
  say(`- **The best other candidate was:** ${Object.entries(bo).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => `${k} ${pct(v / n)}`).join(', ')}.`);
  const N = rows.filter((r) => r.needCuriosity > 0).map((r) => (r.weight - r.curiosity) / r.needCuriosity);
  const top: Record<string, number> = {};
  for (const r of rows) {
    let best = 0;
    for (let c = 1; c < 8; c++) if (r[`drive${c}`] > r[`drive${best}`]) best = c;
    top[ch[best]] = (top[ch[best]] ?? 0) + 1;
  }
  say(`- **The need behind the bonus:** the unmet need N (weight = curiosity + needCuriosity × N) median ${f3(median(N))} (quartiles ${f3(quart(N, 0.25))}–${f3(quart(N, 0.75))}); of the weight, curiosity's part ${pct(rows.reduce((t, r) => t + r.curiosity, 0) / rows.reduce((t, r) => t + r.weight, 0))}; drives at the strike (median): ${ch.map((c, i) => `${c} ${f3(median(rows.map((r) => r[`drive${i}`])))}`).join(', ')}; the strongest drive was ${Object.entries(top).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${pct(v / n)}`).join(', ')}.`);
  say(`- **Dials of strikers** (median): curiosity ${f3(median(rows.map((r) => r.curiosity)))}, needCuriosity ${f3(median(rows.map((r) => r.needCuriosity)))}, temperature ${f4(median(rows.map((r) => r.temperature)))}, learningRate ${f3(median(rows.map((r) => r.learningRate)))}.`);
  say(`- **Choices that held a strike at a person:** ${pct(a.withStrike / a.choices)} of all choices; P(strike at a person) there ${f4(a.pStrike / a.withStrike)} on average; of that probability, keys untried ${pct(a.pUntried / a.pStrike)}, regrown ${pct(a.pRegrown / a.pStrike)}, recent ${pct(a.pRecent / a.pStrike)}; candidates untried ${pct(a.untried / a.candidates)}, regrown ${pct(a.regrown / a.candidates)}, pulled ${pct(a.pulled / a.candidates)}. Expected strikes from the probabilities ${f3(a.pStrike)} against ${a.drawn} drawn; without the bonus ${f3(a.pNoBonus)}, without the pull ${f3(a.pNoPull)}, without both ${f3(a.pNeither)}.`);
  say('');
}
function mean(xs: number[]): number {
  return xs.length === 0 ? NaN : xs.reduce((s, x) => s + x, 0) / xs.length;
}
function top10(rows: Array<Record<string, number>>): number {
  const c = new Map<number, number>();
  for (const r of rows) c.set(r.striker, (c.get(r.striker) ?? 0) + 1);
  const v = [...c.values()].sort((x, y) => y - x);
  const k = Math.max(1, Math.ceil(v.length / 10));
  return v.slice(0, k).reduce((s, x) => s + x, 0) / rows.length;
}

describe('valleys 1001–1003, both rungs', primary);
describe('valleys 1004 and 1007, both rungs', replica);
describe('founders, seeds 91–96', founders);

// ---- deaths: by blows (who struck last) and by animals (what the dead had struck at)
say('## Deaths');
say('');
for (const s of sets) {
  const D = s.deaths;
  const per = 9;
  const rows = rowsOf(s);
  const six = s.perDay / 4;
  const lines: string[] = [];
  const causes: Record<string, number> = {};
  for (let o = 0; o + per <= D.length; o += per) {
    const [tick, id, cause, age, sex, actKind, actSource, targetKind, targetWhat] = D.slice(o, o + per);
    causes[CAUSE[cause] ?? cause] = (causes[CAUSE[cause] ?? cause] ?? 0) + 1;
    if (cause === DeathCause.BLOWS) {
      const by = rows.filter((r) => r.victim === id && r.tick <= tick && r.tick >= tick - six);
      const last = by.at(-1);
      lines.push(`  - blows: ${id}, ${age.toFixed(1)} y, ${sex === 2 ? 'f' : 'm'}; ${by.length} strikes in the 6 h before${last ? `, the last by ${last.striker} (${last.strikerAge.toFixed(1)} y; bond ${last.bond.toFixed(2)}; ${last.closest ? 'one of its three closest' : 'not of its three closest'}; asleep ${last.victimAsleep ? 'yes' : 'no'}; key ${last.tried ? 'tried' : 'untried'})` : ''}`);
    }
    if (cause === DeathCause.ANIMAL) {
      const A = s.animalStrikes;
      const mine: string[] = [];
      for (let q = 0; q + 4 <= A.length; q += 4) if (A[q + 1] === id && A[q] <= tick && A[q] >= tick - six) mine.push(`${ANIMAL[A[q + 2]] ?? A[q + 2]} at ${((tick - A[q]) / (s.perDay / 24)).toFixed(1)} h before`);
      lines.push(`  - animal: ${id}, ${age.toFixed(1)} y; at death doing ${ACT_NAME[actKind] ?? actKind} on ${actSource === PerceptSource.ANIMAL ? 'an animal' : (KIND_NAME[targetKind] ?? targetKind)} ${targetKind === ClassKind.ANIMAL ? `(${ANIMAL[targetWhat] ?? targetWhat})` : ''}; strikes begun at animals in the 6 h before: ${mine.length > 0 ? mine.join(', ') : 'none'}`);
    }
  }
  const A = s.animalStrikes;
  const kinds: Record<string, number> = {};
  for (let q = 0; q + 4 <= A.length; q += 4) kinds[ANIMAL[A[q + 2]] ?? A[q + 2]] = (kinds[ANIMAL[A[q + 2]] ?? A[q + 2]] ?? 0) + 1;
  say(`- **${s.name}:** ${Object.entries(causes).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}; strikes begun at animals: ${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`);
  for (const l of lines) say(l);
}
say('');
console.log(out.join('\n'));
