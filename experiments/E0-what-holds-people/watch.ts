// E0: what is written down of a village as it lives, and what is worked out from it at the end (PLAN.md, Measures). It reads
// the simulation and changes nothing in it.

import { Pedigree, PersonBit, arrivedTogether, companyBeyondChance, createRecorder, giveFlow, peckingOrder, pedigreeOf, sustainedDyads } from '../../src/analysis/index.ts';
import type { Arrival, Blow, Company, PeopleSample } from '../../src/analysis/index.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { stepSim } from '../../src/sim/sim.ts';
import { BODY_PARTS } from '../../src/sim/body/metabolism.ts';
import { ACT_TALLY_PART, Act, ActEnd, ActTally } from '../../src/sim/mind/acts.ts';
import { CHANNELS, createInteroception } from '../../src/sim/mind/interoception.ts';
import { LEDGER, LEDGER_COLUMNS } from '../../src/sim/mind/ledger.ts';
import { ANIMAL_FIELDS, ANIMAL_PARTS } from '../../src/sim/world/animals.ts';
import { E0, ageOf, clearGiven, perYear, persons, spot } from './lib.ts';
import type { Village } from './lib.ts';

export const WATCH = {
  /** Someone's company is asked about from this age; someone is company from this age (no longer carried by the script), years. */
  subjectFrom: 6,
  companyFrom: E0.carriedUntil,
  nearM: 50,
  /** Home at this hour, within this of it: held by the place. */
  nightAt: 21 / 24,
  homeWithinM: 400,
  awayM: 500,
  /** Two reach a well together within this many ticks (30 minutes). */
  togetherTicks: 3,
  wellDays: 10,
  peckingFrom: 14,
} as const;

export interface Seen {
  samples: PeopleSample[];
  blows: Blow[];
  /** Per night: of those there when it began, the share alive and within 400 m of home at 21:00; and the median distance of the living, m. */
  nights: { home: number; median: number }[];
  arrivals: Arrival[];
  years: Year[];
}

export interface Year {
  year: number;
  alive: number;
  grown: number;
  children: number;
  born: number;
  deaths: number[];
  company: Omit<Company, 'people'>;
  away: Omit<Company, 'people'>;
  /** Of waking time, the share within 50 m of each of the three they were closest to as the gates opened, less the share within 50 m of each other person: 0 for a crowd, however full. */
  closest: number;
  /** Each person of the year: id, samples, company as lived, company by chance. */
  people: [number, number, number, number][];
  home: number;
  median: number;
  drives: number[];
  netWaterShare: number;
  netKcal: number;
  eatenKcal: number;
  /** Of those 6 or older all year long: how many had more than half of their food from the net, how many more than half of their water, of how many. */
  leaning: [number, number, number];
  matings: number;
  given: number;
  blows: number;
  /** Attacks on people that landed: big cats' and wolves'. */
  attacks: number;
}

/** Live `years` years, watching. `onYear` is called as each ends. */
export function live(v: Village, years: number, onYear: (y: Year) => void = () => {}): { seen: Seen; result: Record<string, unknown> } {
  const { sim, meta } = v;
  const { agents } = sim.state;
  const perDay = sim.config.time.ticksPerDay;
  const hour = Math.round(perDay / 24);
  const py = perYear(v);
  const view = viewOf(sim);
  const recorder = createRecorder({ sampleTicks: hour });
  const intero = createInteroception(sim);
  const drives = new Float64Array(CHANNELS);
  const [hx, hy] = spot(sim, meta.home);
  const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
  const beasts = sim.state.parts.find((p) => p.name === ANIMAL_PARTS.counts)!.readings!() as Float64Array;
  const landed = () => beasts[ANIMAL_FIELDS.catLandsPerson] + beasts[ANIMAL_FIELDS.wolfAttacksPerson];
  let landedWas = landed();
  const died = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
  const wells = v.rules.oases === 'wells' ? meta.wells.map((k) => spot(sim, k)) : [];
  const seen: Seen = { samples: [], blows: [], nights: [], arrivals: [], years: [] };
  const there = persons(sim)
    .filter((s) => ageOf(sim, s) >= WATCH.subjectFrom)
    .map((s) => agents.id.data[s]);
  const L = LEDGER.entries;
  let harm = Float32Array.from(agents.column<Float32Array>(LEDGER_COLUMNS.ledHarm.name).data);
  let who = Uint32Array.from(agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data);
  // Whom each was closest to as the gates opened; per person, the year's count of pairs of waking hours and near ones, with those and with others.
  const closest = new Map(Object.entries(meta.closest ?? {}).map(([id, l]) => [Number(id), new Set(l)]));
  let own = new Map<number, [number, number, number, number]>();
  const reached = new Set<number>();
  // What every body has taken in since its birth, food (kcal) and water (kg), as the year began.
  const taken = () => {
    const [food, water] = [agents.column<Float64Array>('energyIn').data, agents.column<Float64Array>('waterIn').data];
    return new Map(persons(sim).filter((s) => ageOf(sim, s) >= WATCH.subjectFrom).map((s) => [agents.id.data[s], [food[s], water[s]] as const]));
  };
  let takenWas = taken();
  const began = sim.state.tick;
  let tallyWas = tally.slice();
  let diedWas = died.slice();
  let bornWas = meta.born.length;
  const sums = new Float64Array(CHANNELS);
  let sumN = 0;
  clearGiven(v);

  for (let t = 1; t <= years * py; t++) {
    stepSim(sim, 1);
    const tick = sim.state.tick - 1; // the tick just lived
    recorder.afterTick(view);
    const x = agents.column<Float64Array>('x').data;
    const y = agents.column<Float64Array>('y').data;
    const kind = agents.column<Uint8Array>('actKind').data;
    const end = agents.column<Uint8Array>('actEnd').data;
    // Blows felt as someone's: the ledger of the one struck names the striker (§5.10.6).
    const struckAt = agents.column<Float64Array>('struckAt').data;
    const h = agents.column<Float32Array>(LEDGER_COLUMNS.ledHarm.name).data;
    const w = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
    if (h.length !== harm.length) {
      harm = Float32Array.from(h);
      who = Uint32Array.from(w);
    }
    for (const s of persons(sim)) {
      if (struckAt[s] === tick + 1) {
        for (let e = s * L; e < (s + 1) * L; e++) {
          if (w[e] === 0 || !(h[e] > (who[e] === w[e] ? harm[e] : 0))) continue;
          const by = agents.slotOf(w[e]);
          if (by >= 0 && ageOf(sim, by) >= WATCH.peckingFrom && ageOf(sim, s) >= WATCH.peckingFrom) seen.blows.push({ tick, by: w[e], to: agents.id.data[s] });
          harm[e] = h[e];
        }
      }
      if (wells.length > 0 && t <= WATCH.wellDays * perDay && !reached.has(agents.id.data[s]) && ageOf(sim, s) >= WATCH.subjectFrom) {
        for (let n = 0; n < wells.length; n++) {
          if (Math.abs(x[s] - wells[n][0]) > 50 || Math.abs(y[s] - wells[n][1]) > 50) continue;
          reached.add(agents.id.data[s]);
          seen.arrivals.push({ id: agents.id.data[s], place: n, tick });
        }
      }
    }
    if (tick % perDay === 0 || t === 1) {
      harm.set(h);
      who.set(w);
    }
    if (tick % hour === 0) {
      const l = persons(sim);
      const ids = new Uint32Array(l.length);
      const sx = new Float32Array(l.length);
      const sy = new Float32Array(l.length);
      const bits = new Uint8Array(l.length);
      intero.refresh();
      l.forEach((s, i) => {
        const age = ageOf(sim, s);
        const awake = !(kind[s] === Act.SLEEP && end[s] === ActEnd.GOING);
        ids[i] = agents.id.data[s];
        sx[i] = x[s];
        sy[i] = y[s];
        bits[i] = (age >= WATCH.subjectFrom && awake ? PersonBit.SUBJECT : 0) | (age >= WATCH.companyFrom ? PersonBit.COMPANY : 0);
        if (age >= WATCH.subjectFrom) {
          intero.read(s, drives, 0);
          for (let c = 0; c < CHANNELS; c++) sums[c] += drives[c];
          sumN++;
        }
      });
      seen.samples.push({ tick, ids, x: sx, y: sy, bits });
      for (let i = 0; i < l.length; i++) {
        const mine = closest.get(ids[i]);
        if ((bits[i] & PersonBit.SUBJECT) === 0 || mine === undefined) continue;
        let o = own.get(ids[i]);
        if (o === undefined) own.set(ids[i], (o = [0, 0, 0, 0]));
        for (let j = 0; j < l.length; j++) {
          if (j === i || (bits[j] & PersonBit.COMPANY) === 0) continue;
          const near = (sx[i] - sx[j]) ** 2 + (sy[i] - sy[j]) ** 2 <= WATCH.nearM * WATCH.nearM ? 1 : 0;
          const k = mine.has(ids[j]) ? 0 : 2;
          o[k]++;
          o[k + 1] += near;
        }
      }
    }
    if (tick % perDay === Math.round(WATCH.nightAt * perDay)) {
      let home = 0;
      const far: number[] = [];
      for (const id of there) {
        const s = agents.slotOf(id);
        if (s < 0) continue;
        const d = Math.hypot(x[s] - hx, y[s] - hy);
        far.push(d);
        if (d <= WATCH.homeWithinM) home++;
      }
      far.sort((a, b) => a - b);
      seen.nights.push({ home: there.length > 0 ? home / there.length : Number.NaN, median: far.length > 0 ? far[Math.floor(far.length / 2)] : Number.NaN });
    }
    if (t % py === 0) {
      const l = persons(sim);
      const ages = l.map((s) => ageOf(sim, s));
      const to = seen.samples.length;
      const from = to - 24 * sim.config.time.daysPerYear;
      const last = seen.nights.slice(-sim.config.time.daysPerYear);
      const mean = (f: (n: { home: number; median: number }) => number) => last.reduce((a, n) => a + f(n), 0) / last.length;
      const { people, ...company } = companyBeyondChance(seen.samples, { perDay: 24, nearM: WATCH.nearM, from, to });
      const { people: _, ...away } = companyBeyondChance(seen.samples, { perDay: 24, nearM: WATCH.nearM, from, to, beyond: { x: hx, y: hy, m: WATCH.awayM } });
      void _;
      const takenNow = taken();
      const leaning: [number, number, number] = [0, 0, 0];
      for (const [id, was] of takenWas) {
        const now = takenNow.get(id);
        if (now === undefined) continue;
        const net = v.given.each.get(id) ?? [0, 0];
        if (net[0] > 0.5 * (now[0] - was[0])) leaning[0]++;
        if (net[1] > 0.5 * (now[1] - was[1])) leaning[1]++;
        leaning[2]++;
      }
      const prefer = [...own.values()].filter((o) => o[0] > 0 && o[2] > 0).map((o) => o[1] / o[0] - o[3] / o[2]);
      const year: Year = {
        year: Math.round(t / py),
        alive: l.length,
        grown: ages.filter((a) => a >= 18).length,
        children: ages.filter((a) => a < 10).length,
        born: meta.born.length - bornWas,
        deaths: Array.from(died, (d, i) => d - diedWas[i]),
        company,
        away,
        closest: prefer.length > 0 ? prefer.reduce((a, b) => a + b, 0) / prefer.length : Number.NaN,
        people: [...people].map(([id, p]) => [id, p.n, Number(p.real.toFixed(4)), Number(p.chance.toFixed(4))]),
        home: mean((n) => n.home),
        median: mean((n) => n.median),
        drives: Array.from(sums, (q) => q / Math.max(1, sumN)),
        netWaterShare: v.given.netWaterKg / Math.max(1e-9, v.given.netWaterKg + tally[ActTally.WATER_KG] - tallyWas[ActTally.WATER_KG]),
        netKcal: v.given.netKcal / Math.max(1, v.given.personTicks / perDay),
        eatenKcal: (tally[ActTally.KCAL] - tallyWas[ActTally.KCAL]) / Math.max(1, v.given.personTicks / perDay),
        leaning,
        matings: tally[ActTally.MATINGS] - tallyWas[ActTally.MATINGS],
        given: tally[ActTally.GIVEN] - tallyWas[ActTally.GIVEN],
        blows: tally[ActTally.BLOWS_ON_PERSONS] - tallyWas[ActTally.BLOWS_ON_PERSONS],
        attacks: landed() - landedWas,
      };
      seen.years.push(year);
      onYear(year);
      takenWas = takenNow;
      tallyWas = tally.slice();
      diedWas = died.slice();
      landedWas = landed();
      own = new Map();
      bornWas = meta.born.length;
      sums.fill(0);
      sumN = 0;
      clearGiven(v);
    }
  }

  const pedigree: Pedigree | null = pedigreeOf(view);
  const flow = giveFlow(recorder.records, { pedigree, draws: 2000 });
  const pairs = sustainedDyads(recorder.records, { pedigree });
  const share = (f: (y: Year) => number) => seen.years.map(f);
  const result = {
    seed: meta.seed,
    years,
    there: there.length,
    alive: share((y) => y.alive),
    excess: share((y) => y.company.excess),
    real: share((y) => y.company.real),
    chance: share((y) => y.company.chance),
    closest: share((y) => y.closest),
    awayExcess: share((y) => y.away.excess),
    awayN: share((y) => y.away.n),
    home: share((y) => y.home),
    median: share((y) => y.median),
    nights: seen.nights.map((n) => [Number(n.home.toFixed(3)), Math.round(n.median)]),
    everyYear: seen.years,
    gives: { n: flow.gives, kg: flow.kg, bond: flow.bond, injured: flow.injured, kin: flow.kin, reciprocity: flow.reciprocity },
    couples: { pairs: pairs.dyads.length, mean: pairs.meanDuration, longest: pairs.maxDuration, days: pairs.sustainedDyadDays, careDays: pairs.careDays },
    pecking: peckingOrder(seen.blows, Math.max(1, Math.round(py / 2)), 500),
    wells: wells.length > 0 ? { arrivals: seen.arrivals.map((a) => [a.id, a.place, a.tick - began]), ...arrivedTogether(seen.arrivals, WATCH.togetherTicks) } : null,
  };
  return { seen, result };
}
