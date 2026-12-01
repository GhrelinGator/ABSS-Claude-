// D2, sustained dyads (docs/DESIGN.md §8.2, §8.4.3; the check of §7.4): two persons who keep near each other
// and give to each other, day after day. A dyad-day is sustained when the two were within `radiusM` in at
// least `closeShare` of that day's samples in which both lived, and each gave the other something within the
// last `giveWindowDays` days. A dyad's durations are its runs of consecutive sustained days. With a pedigree,
// a sustained day also counts as one of shared care when a child of both, under `careAgeYears`, was within
// `radiusM` of both at one sample of it. "Dyad" and "care" are labels for those measurements.

import type { Pedigree } from '../genealogy.ts';
import { mean, median } from './permutation.ts';
import { givesOf } from './gives.ts';
import type { Positions, Records } from './records.ts';

export interface DyadOptions {
  readonly radiusM?: number;
  readonly closeShare?: number;
  readonly giveWindowDays?: number;
  readonly foodOnly?: boolean;
  /** A run of this many sustained days or more counts as present; default 3. */
  readonly minDays?: number;
  readonly pedigree?: Pedigree | null;
  /** A shared child counts while younger than this many compressed years; default 4.17, weaning on the body clock (§3.13.1). */
  readonly careAgeYears?: number;
}

export interface Dyad {
  readonly a: number;
  readonly b: number;
  /** Lengths, in days, of its runs of consecutive sustained days. */
  readonly durations: readonly number[];
  readonly sustainedDays: number;
  readonly careDays: number;
}

export interface DyadResult {
  /** Dyads with at least one sustained day. */
  readonly dyads: readonly Dyad[];
  /** Every run of every dyad. */
  readonly durations: readonly number[];
  readonly meanDuration: number;
  readonly medianDuration: number;
  readonly maxDuration: number;
  readonly sustainedDyadDays: number;
  readonly careDays: number;
  readonly fires: boolean;
}

const PAIR = 2 ** 21;

function pairKey(a: number, b: number): number {
  if (a >= PAIR || b >= PAIR) throw new RangeError('dyads: ids past 2^21.');
  return a < b ? a * PAIR + b : b * PAIR + a;
}

export function sustainedDyads(records: Records, options: DyadOptions = {}): DyadResult {
  const R = options.radiusM ?? 50;
  const closeShare = options.closeShare ?? 0.5;
  const windowDays = options.giveWindowDays ?? 7;
  const minDays = options.minDays ?? 3;
  const careAgeTicks = (options.careAgeYears ?? 2.5 / 0.6) * records.daysPerYear * records.ticksPerDay;
  const perDay = records.ticksPerDay;
  const dayOf = (tick: number): number => Math.floor(tick / perDay);

  // Samples per day, and in each the pairs within R.
  const samplesByDay = new Map<number, Positions[]>();
  for (const p of records.positions) {
    const d = dayOf(p.tick);
    const list = samplesByDay.get(d);
    if (list) list.push(p);
    else samplesByDay.set(d, [p]);
  }
  // close[day] = pairKey -> samples within R
  const within = new Map<number, Map<number, number>>();
  for (const [d, samples] of samplesByDay) {
    const counts = new Map<number, number>();
    for (const p of samples) forPairsWithin(p, R, (a, b) => counts.set(pairKey(a, b), (counts.get(pairKey(a, b)) ?? 0) + 1));
    within.set(d, counts);
  }

  // Gives each way, by day.
  const giveDays = new Map<string, number[]>();
  for (const t of givesOf(records, options.foodOnly ?? true)) {
    const key = `${t.from}>${t.to}`;
    const list = giveDays.get(key);
    if (list) list.push(dayOf(t.tick));
    else giveDays.set(key, [dayOf(t.tick)]);
  }
  const gaveWithin = (from: number, to: number, day: number): boolean => {
    const list = giveDays.get(`${from}>${to}`);
    if (!list) return false;
    for (const g of list) if (g <= day && g > day - windowDays) return true;
    return false;
  };
  const bothAlive = (a: number, b: number, tick: number): boolean => {
    const la = records.lives.get(a);
    const lb = records.lives.get(b);
    return la !== undefined && lb !== undefined && la.first <= tick && tick <= la.last && lb.first <= tick && tick <= lb.last;
  };

  // Children of each pair, for shared care.
  const pedigree = options.pedigree ?? null;
  const children = new Map<number, number[]>();
  if (pedigree !== null) {
    for (const rec of pedigree.records.values()) {
      if (rec.motherId === 0 || rec.fatherId === 0) continue;
      const key = pairKey(rec.motherId, rec.fatherId);
      const list = children.get(key);
      if (list) list.push(rec.id);
      else children.set(key, [rec.id]);
    }
  }

  const sustained = new Map<number, number[]>();
  const careDaysOf = new Map<number, number>();
  const days = [...samplesByDay.keys()].sort((x, y) => x - y);
  for (const d of days) {
    const samples = samplesByDay.get(d) as Positions[];
    for (const [key, count] of within.get(d) as Map<number, number>) {
      const a = Math.floor(key / PAIR);
      const b = key % PAIR;
      let both = 0;
      for (const p of samples) if (bothAlive(a, b, p.tick)) both++;
      if (both === 0 || count / both < closeShare) continue;
      if (!gaveWithin(a, b, d) || !gaveWithin(b, a, d)) continue;
      const list = sustained.get(key);
      if (list) list.push(d);
      else sustained.set(key, [d]);
      const kids = children.get(key);
      if (kids && pedigree !== null && sharedCare(samples, a, b, kids, pedigree, careAgeTicks, R)) careDaysOf.set(key, (careDaysOf.get(key) ?? 0) + 1);
    }
  }

  const dyads: Dyad[] = [];
  const all: number[] = [];
  let dyadDays = 0;
  let care = 0;
  for (const [key, list] of sustained) {
    const durations: number[] = [];
    let run = 1;
    for (let i = 1; i <= list.length; i++) {
      if (i < list.length && list[i] === list[i - 1] + 1) run++;
      else {
        durations.push(run);
        run = 1;
      }
    }
    const careDays = careDaysOf.get(key) ?? 0;
    dyads.push({ a: Math.floor(key / PAIR), b: key % PAIR, durations, sustainedDays: list.length, careDays });
    all.push(...durations);
    dyadDays += list.length;
    care += careDays;
  }
  dyads.sort((x, y) => x.a - y.a || x.b - y.b);
  const maxDuration = all.reduce((m, x) => (x > m ? x : m), 0);
  return {
    dyads,
    durations: all,
    meanDuration: mean(all),
    medianDuration: median(all),
    maxDuration,
    sustainedDyadDays: dyadDays,
    careDays: care,
    fires: maxDuration >= minDays,
  };
}

/** Call `visit(a, b)` once for each pair of persons in one sample within `r` metres of each other. */
function forPairsWithin(p: Positions, r: number, visit: (a: number, b: number) => void): void {
  const cells = new Map<string, number[]>();
  for (let i = 0; i < p.ids.length; i++) {
    const key = `${Math.floor(p.x[i] / r)},${Math.floor(p.y[i] / r)}`;
    const list = cells.get(key);
    if (list) list.push(i);
    else cells.set(key, [i]);
  }
  const r2 = r * r;
  for (let i = 0; i < p.ids.length; i++) {
    const cx = Math.floor(p.x[i] / r);
    const cy = Math.floor(p.y[i] / r);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const list = cells.get(`${cx + dx},${cy + dy}`);
        if (!list) continue;
        for (const j of list) {
          if (j <= i) continue;
          const ex = p.x[i] - p.x[j];
          const ey = p.y[i] - p.y[j];
          if (ex * ex + ey * ey <= r2) visit(p.ids[i], p.ids[j]);
        }
      }
    }
  }
}

function sharedCare(samples: readonly Positions[], a: number, b: number, kids: readonly number[], pedigree: Pedigree, careAgeTicks: number, r: number): boolean {
  const r2 = r * r;
  for (const p of samples) {
    const ia = p.ids.indexOf(a);
    const ib = p.ids.indexOf(b);
    if (ia < 0 || ib < 0) continue;
    for (const kid of kids) {
      const rec = pedigree.records.get(kid);
      if (!rec || p.tick - rec.bornTick >= careAgeTicks || p.tick < rec.bornTick) continue;
      const ik = p.ids.indexOf(kid);
      if (ik < 0) continue;
      const near = (i: number): boolean => (p.x[i] - p.x[ik]) ** 2 + (p.y[i] - p.y[ik]) ** 2 <= r2;
      if (near(ia) && near(ib)) return true;
    }
  }
  return false;
}
