// The Westermarck test's detector (docs/DESIGN.md §7.5, §8.4.5): how a heritable dial's genetic value (the
// mean of its two alleles, without developmental noise) changes over generations in one run, as the slope of
// value on generation across every body the run made; and, across seeds, whether the slopes of one condition
// (inbreeding depression on) are higher than another's (off, where the dial only drifts), by a rank test.
// A body's generation is one more than the later of its parents' (founders 0), read from the genealogy.

import type { Pedigree } from '../genealogy.ts';
import { mean, rankTest } from './permutation.ts';
import type { RankTest } from './permutation.ts';
import type { Records } from './records.ts';

export interface DialSeries {
  /** Bodies counted, and the deepest generation among them. */
  readonly bodies: number;
  readonly generations: number;
  /** Mean genetic value by generation, generation 0 first (NaN where none). */
  readonly meanByGeneration: readonly number[];
  /** Least-squares slope of genetic value on generation, per generation (NaN with fewer than two generations). */
  readonly slope: number;
}

/** Each body's generation: 0 without parents in the genealogy, else one more than the later parent's. */
export function generations(pedigree: Pedigree): Map<number, number> {
  const out = new Map<number, number>();
  // Ids grow with every body made, so parents come before their children.
  const ids = [...pedigree.records.keys()].sort((x, y) => x - y);
  for (const id of ids) {
    const rec = pedigree.records.get(id);
    if (!rec) continue;
    const gm = rec.motherId === 0 ? -1 : (out.get(rec.motherId) ?? 0);
    const gf = rec.fatherId === 0 ? -1 : (out.get(rec.fatherId) ?? 0);
    out.set(id, rec.motherId === 0 && rec.fatherId === 0 ? 0 : 1 + Math.max(gm, gf));
  }
  return out;
}

/** Dial `dial`'s genetic values in one run, by generation. Bodies not in the genealogy count as generation 0. */
export function dialSeries(records: Records, pedigree: Pedigree | null, dial: number): DialSeries {
  const gen = pedigree === null ? new Map<number, number>() : generations(pedigree);
  const xs: number[] = [];
  const ys: number[] = [];
  for (const n of records.newcomers) {
    if (!(dial >= 0 && dial < n.genetic.length)) throw new RangeError(`dialSeries: dial ${dial}.`);
    xs.push(gen.get(n.id) ?? 0);
    ys.push(n.genetic[dial]);
  }
  const top = xs.length === 0 ? -1 : xs.reduce((m, x) => (x > m ? x : m), 0);
  const byGen: number[][] = Array.from({ length: top + 1 }, () => []);
  for (let i = 0; i < xs.length; i++) byGen[xs[i]].push(ys[i]);
  return { bodies: xs.length, generations: top, meanByGeneration: byGen.map(mean), slope: olsSlope(xs, ys) };
}

function olsSlope(xs: readonly number[], ys: readonly number[]): number {
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) * (xs[i] - mx);
  }
  return sxx > 0 ? sxy / sxx : NaN;
}

export interface SlopeComparison extends RankTest {
  readonly fires: boolean;
}

/**
 * Whether the dial rose more under `treatment` than under `control`, one slope per seed each: present when
 * the rank test's one-sided p is under `alpha` and the treatment's mean slope is above 0.
 */
export function compareSlopes(treatment: readonly number[], control: readonly number[], alpha = 0.05, seed = 1): SlopeComparison {
  const a = treatment.filter(Number.isFinite);
  const b = control.filter(Number.isFinite);
  const test = rankTest(a, b, 20_000, seed);
  return { ...test, fires: test.p < alpha && test.meanA > 0 };
}
