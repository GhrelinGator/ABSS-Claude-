// Step 4.6c2: what would make a blow cost the striker? A pilot by script (docs/ROADMAP.md 4.6c2; Q33;
// preregistration.md, committed before any run). Nothing in src/ changes and nothing social is claimed.
//
//   node experiments/P4-blow-cost/pilot.ts <seed> [years raised=25] [years after=4]
//
// A valley raised exactly as the ladder raises it (experiments/P4-ladder/ladder.ts), saved, then the ladder's rung
// `healing-0` (no healing from the script) for four years in each arm of cost.ts, watched by
// experiments/P4-why-blows/instrument.ts (every choice recomputed exactly; each strike at a person taken apart) and by
// cost.ts (what strikes at persons were predicted to bring the striker's pain). Arm `built` must end in the ladder's own
// hash for `healing-0` (results/ladder). Writes out/<seed>.json: a summary per arm (the instrument's rows are read here
// and not kept: 17 MB a valley-rung).

import { mkdirSync, writeFileSync } from 'node:fs';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { hashSim } from '../../src/sim/sim.ts';
import { Channel } from '../../src/sim/mind/interoception.ts';
import { DeathCause } from '../../src/sim/body/metabolism.ts';
import { RAISING, WHOLE, begin, open, persons, save, watchers } from '../E0-what-holds-people/lib.ts';
import type { Rules } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
import type { Year } from '../E0-what-holds-people/watch.ts';
import { createInstrument } from '../P4-why-blows/instrument.ts';
import type { Instrument } from '../P4-why-blows/instrument.ts';
import { BUILT, createCost } from './cost.ts';
import type { Arm, Cost } from './cost.ts';

/** The arms (preregistration.md): 0.09 is the median bonus for uncertainty on a strike at a person in 4.6c's villages. */
export const ARMS: Record<string, Arm> = {
  built: BUILT,
  'answer-0.09': { ...BUILT, answer: 0.09 },
  'answer-0.18': { ...BUILT, answer: 0.18 },
  'reluctance-0.09': { ...BUILT, reluctance: 0.09 },
  'reluctance-0.045': { ...BUILT, reluctance: 0.045 },
  'need-without-separation': { ...BUILT, needWithoutSeparation: true },
};

const seed = Number(process.argv[2]);
const RAISE = Number(process.argv[3] ?? 25);
const AFTER = Number(process.argv[4] ?? 4);
const dir = new URL('./out/', import.meta.url).pathname;
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0);

/** What the preregistration reads of one arm, from the instrument's rows and aggregates and cost.ts's counts. */
function summary(res: Record<string, unknown>, years: Year[], perDay: number, perYear: number, tick0: number) {
  const fields = res.fields as string[];
  const flat = res.rows as number[];
  const n = fields.length;
  const at = Object.fromEntries(fields.map((k, i) => [k, i])) as Record<string, number>;
  const rows: number[][] = [];
  for (let o = 0; o + n <= flat.length; o += n) rows.push(flat.slice(o, o + n));
  const aggFields = res.aggFields as string[];
  const agg = res.agg as number[];
  const NA = aggFields.length;
  const bins = res.bins as number;
  const A = (bin: number, k: string) => agg[(bin * 2) * NA + aggFields.indexOf(k)] + agg[(bin * 2 + 1) * NA + aggFields.indexOf(k)];
  // Who struck whom when, to find a strike answered.
  const pairs = new Map<string, number[]>();
  for (const r of rows) {
    const k = `${r[at.striker]}-${r[at.victim]}`;
    (pairs.get(k) ?? pairs.set(k, []).get(k)!).push(r[at.tick]);
  }
  const answered = (r: number[], within: number) => (pairs.get(`${r[at.victim]}-${r[at.striker]}`) ?? []).some((t) => t > r[at.tick] && t <= r[at.tick] + within);
  const median = (xs: number[]) => {
    if (xs.length === 0) return null;
    const s = [...xs].sort((a, b) => a - b);
    return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  };
  const P = `pred${Channel.PAIN}`;
  const D = `delta${Channel.PAIN}`;
  const read = (rs: number[][], personTicks: number, drawn: number, drawnNoBonus: number, drawnNoPull: number) => {
    const out = rs.filter((r) => r[at.outTicks] >= 0);
    return {
      strikes: rs.length,
      personDays: personTicks / perDay,
      perPersonDay: rs.length / (personTicks / perDay),
      byChildren: rs.filter((r) => r[at.strikerAge] < 15).length,
      answeredHour: rs.filter((r) => answered(r, perDay / 24)).length,
      answeredDay: rs.filter((r) => answered(r, perDay)).length,
      carriedByAnswer: rs.filter((r) => r[at.pull] > 0.001).length,
      painPredMedian: median(rs.map((r) => r[at[P]])),
      painPredOver01: rs.filter((r) => r[at[P]] >= 0.01).length,
      triedPainMedian: median(rs.map((r) => r[at.triedPain])),
      hurtOver: out.filter((r) => r[at[D]] > 0.1).length,
      withOutcome: out.length,
      cutBonus: drawn > 0 ? 1 - drawnNoBonus / drawn : null,
      cutPull: drawn > 0 ? 1 - drawnNoPull / drawn : null,
    };
  };
  const byYear = [];
  for (let b = 0; b < bins; b++) {
    const rs = rows.filter((r) => Math.min(bins - 1, Math.floor((r[at.tick] - tick0) / perYear)) === b);
    byYear.push(read(rs, A(b, 'personTicks'), A(b, 'drawn'), A(b, 'drawnNoBonus'), A(b, 'drawnNoPull')));
  }
  let pt = 0;
  let dr = 0;
  let dnb = 0;
  let dnp = 0;
  for (let b = 0; b < bins; b++) {
    pt += A(b, 'personTicks');
    dr += A(b, 'drawn');
    dnb += A(b, 'drawnNoBonus');
    dnp += A(b, 'drawnNoPull');
  }
  // Deaths, as the instrument saw them: [tick, id, cause, age, ...] in nines.
  const dl = res.deaths as number[];
  const DF = (res.deathFields as string[]).length;
  const blowAges: number[] = [];
  for (let o = 0; o + DF <= dl.length; o += DF) if (dl[o + 2] === DeathCause.BLOWS) blowAges.push(Number(dl[o + 3].toFixed(1)));
  const born = years.reduce((a, y) => a + y.born, 0);
  const died = years.reduce((a, y) => a + y.deaths.reduce((p, q) => p + q, 0), 0);
  return {
    born,
    died,
    growth: (born - died) / years.length,
    deathsByCause: years.reduce((acc, y) => acc.map((x, i) => x + (y.deaths[i] ?? 0)), new Array<number>(13).fill(0)),
    blowsLanded: years.map((y) => y.blows),
    aliveByYear: years.map((y) => y.alive),
    blowAges,
    all: read(rows, pt, dr, dnb, dnp),
    byYear,
    check: res.check,
  };
}

const v = begin(seed, { ...RAISING, love: 'built', shown: true });
if (v === null) throw new Error(`valley ${seed} has no site`);
live(v, Math.min(5, RAISE));
if (RAISE > 5) {
  v.rules = { ...v.rules, night: 'mostly' };
  live(v, RAISE - 5);
}
const there = persons(v.sim).length;
const raisedHash = hashSim(v.sim);
console.log(seed, `raised in ${secs()} s: ${there} people, hash ${raisedHash}`);
const saved = save(v);
const rules: Rules = { ...RAISING, love: 'built', share: { ...WHOLE, healing: 0 } };
const out: Record<string, unknown> = { seed, raise: RAISE, after: AFTER, there, raisedHash, arms: {} };
for (const [name, arm] of Object.entries(ARMS)) {
  let inst: Instrument | null = null;
  let cost: Cost | null = null;
  watchers.wrap = (memory, sim) => {
    inst = createInstrument(sim, ticksPerYear(sim.config), AFTER);
    cost = createCost(sim, arm, AFTER);
    return inst.wrap(cost.wrap(memory));
  };
  watchers.after = () => inst!.after();
  const u = open(structuredClone(saved), rules);
  watchers.wrap = null;
  const tick0 = u.sim.state.tick;
  const years: Year[] = [];
  live(u, AFTER, (y) => years.push({ ...y, people: [] }));
  watchers.after = () => {};
  const hash = hashSim(u.sim);
  const res = inst!.result();
  const s = summary(res, years, u.sim.config.time.ticksPerDay, ticksPerYear(u.sim.config), tick0);
  (out.arms as Record<string, unknown>)[name] = { arm, hash, alive: persons(u.sim).length, ...s, cost: cost!.result() };
  const c = res.check as { choices: number; acts: number };
  console.log(seed, name, `hash ${hash}; alive ${persons(u.sim).length} of ${there}; growth ${s.growth.toFixed(2)}; by blows ${s.deathsByCause[DeathCause.BLOWS]}; ` +
    `${s.all.strikes} strikes at persons (${s.all.perPersonDay.toFixed(3)} a person-day); ${c.choices} choices recomputed | ${secs()} s`);
}
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${seed}.json`, `${JSON.stringify({ ...out, seconds: Number(secs()) })}\n`);
