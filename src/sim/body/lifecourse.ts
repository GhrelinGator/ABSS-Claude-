// The course of a life, as pure functions of age (docs/DESIGN.md §3.5, §3.12,
// §3.13): the frame curve a body grows along and shrinks along, what age takes
// from capacity, strength and skill after their peak, the age at which a body
// dies of old age, fertility by age, and what a young body cannot yet do. Ages are compressed years (§1.1),
// and since 4.2a a young body's growth, digestion, walking and basal band read its body age (§3.13.1).
// Nothing here holds state.

import { exp, log } from '../core/dmath.ts';
import type { SimConfig } from '../config.ts';

/** Every number of the life course, in one place. Estimates unless a source is named (docs/RESEARCH.md). */
export const LIFECOURSE = {
  /**
   * The frame curve: share of the adult frame (built lean mass less trained muscle) by age, as
   * [age in years, share] points, interpolated linearly and flat beyond the last. Growth after the
   * foragers of Walker et al. (2006); the loss after 35 is an estimate (sarcopenia, as remembered).
   */
  frameFemale: [
    [0, 0.075], [1, 0.19], [2, 0.24], [5, 0.32], [10, 0.43], [13, 0.55], [15, 0.72], [18, 0.93],
    [20, 1], [35, 1], [50, 0.96], [65, 0.9], [80, 0.82], [100, 0.7],
  ] as ReadonlyArray<readonly [number, number]>,
  frameMale: [
    [0, 0.065], [1, 0.18], [2, 0.23], [5, 0.31], [10, 0.42], [13, 0.52], [15, 0.62], [18, 0.84],
    [20, 0.95], [22, 1], [35, 1], [50, 0.96], [65, 0.9], [80, 0.82], [100, 0.7],
  ] as ReadonlyArray<readonly [number, number]>,
  /** A body grows only while younger than this (years); from then on its frame can only shrink. */
  growthEndsYears: 25,
  /** Time constant of growing toward the curve, days, and of shrinking toward it. */
  growthDays: 2,
  shrinkDays: 20,
  /** Growth never takes fat below this share of body mass. */
  growthKeepsFatShare: 0.01,
  /** What age leaves of capacity, of strength (on top of the frame's loss) and of skill: [age, factor] points. */
  capacityByAge: [[30, 1], [80, 0.65], [100, 0.5]] as ReadonlyArray<readonly [number, number]>,
  /**
   * Strength before 20 (T-054, §3.12 item 4): a child is weaker than its frame alone makes it. For each year
   * from 3 to 15, measured grip at that age (Dodds et al. 2014, PLoS One, Table 2, boys' medians, linear
   * between them and carried back from 5 to 3) ÷ 51 kg, men's peak median, ÷ the strength the frame curve
   * gives a boy of that age through the infant clock; joined linearly to 1 at 20, so adults are as they were.
   * Nothing under 3 was read, so the factor at 3 holds below it.
   */
  strengthByAge: [
    [3, 0.24], [4, 0.31], [5, 0.38], [6, 0.43], [7, 0.48], [8, 0.52], [9, 0.57], [10, 0.61],
    [11, 0.66], [12, 0.7], [13, 0.73], [14, 0.76], [15, 0.78], [20, 1], [40, 1], [80, 0.72], [100, 0.58],
  ] as ReadonlyArray<readonly [number, number]>,
  skillByAge: [[50, 1], [80, 0.8], [100, 0.6]] as ReadonlyArray<readonly [number, number]>,
  /**
   * The hazard of dying of old age, per year: oldAgeA × e^(oldAgeB × age). The senescent (Gompertz)
   * term of the Siler model Gurven & Kaplan (2007, Table 2) fitted to the average of five forager
   * populations: 1.47 × 10⁻⁴ and 0.086 (the rate doubles every 8.1 years).
   */
  oldAgeA: 1.47e-4,
  oldAgeB: 0.086,
  /**
   * A female's chance of conceiving, as a share of its peak, by age (§3.13): menarche at about 15–16 in
   * foragers and a few years of anovulatory cycles, then the shape of Coale & Trussell's natural-fertility
   * schedule after 30, and menopause at about 50 [estimate].
   */
  fecundityFemale: [[15, 0], [19, 1], [30, 1], [35, 0.86], [40, 0.65], [44, 0.3], [48, 0.05], [50, 0]] as ReadonlyArray<readonly [number, number]>,
  /** A male's share of his peak, by age: from about 13–16, falling slowly after 45 [estimate]. */
  fecundityMale: [[13, 0], [16, 1], [45, 1], [70, 0.6], [90, 0.3]] as ReadonlyArray<readonly [number, number]>,
  /** Share of solid food's energy a young body digests (milk is always digested): from about six months, all by two [estimate]. */
  solidsByAge: [[0.3, 0], [1, 0.5], [2, 1]] as ReadonlyArray<readonly [number, number]>,
  /** Share of an adult's walking a young body can do: first steps at about a year, near an adult's pace by ten [estimate]. */
  walkingByAge: [[0.75, 0], [1.25, 0.2], [3, 0.5], [6, 0.8], [10, 1]] as ReadonlyArray<readonly [number, number]>,
  /**
   * The infant clock (§3.13.1, D-086): body years a compressed year from birth until the body age reaches
   * `infantClockEndsYears`, so infancy lasts infantClockEndsYears ÷ this compressed years. Chosen by
   * T-032's rule from FAO/WHO/UNU 2004's infant requirements: the largest factor, in steps of 0.05, at
   * which a nursed infant's daily energy in every month of its first body year is within two individual
   * SDs of a real infant's at the same mass (at 0.6, 1.08–1.27 times it, against 1.32–1.47 at 1). So
   * infancy lasts 2.5 ÷ 0.6 = 4.17 compressed years. 1 is the calendar (the clock before 4.2a);
   * `config.infancy.clockFactor` replaces it for a run.
   */
  infantClockFactor: 0.6,
  /** Body age at which the infant clock ends: weaning, about 2.5 years (Sellen 2001; Quinlan & Quinlan 2008). */
  infantClockEndsYears: 2.5,
  /** Age by which childhood has caught up with the calendar: the start of the adolescent spurt. */
  catchUpEndsYears: 13,
} as const;
const K = LIFECOURSE;

/** Linear interpolation in a table of [x, y] points, flat beyond its ends. */
function interpolate(points: ReadonlyArray<readonly [number, number]>, x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const hi = points[i];
    if (x <= hi[0]) {
      const lo = points[i - 1];
      return lo[1] + ((hi[1] - lo[1]) * (x - lo[0])) / (hi[0] - lo[0]);
    }
  }
  return points[points.length - 1][1];
}

/** The infant clock's factor for a run (§3.13.1): the config's, when it gives one, or the body's constant. */
export function clockFactorOf(config: SimConfig): number {
  return config.infancy === undefined ? K.infantClockFactor : config.infancy.clockFactor;
}

/**
 * A body's age in body years (§3.13.1) at `ageYears` compressed years since its birth, with the infant
 * clock's factor `k`: k × the age to the end of infancy (body age infantClockEndsYears), then linearly to
 * the age of catchUpEndsYears, and the age itself from there. With k = 1 it is the age, exactly.
 */
export function bodyYears(ageYears: number, k: number): number {
  if (k >= 1 || ageYears >= K.catchUpEndsYears) return ageYears;
  const end = K.infantClockEndsYears;
  const endsAt = end / k;
  if (ageYears <= endsAt || endsAt >= K.catchUpEndsYears) return k * ageYears;
  return end + ((ageYears - endsAt) * (K.catchUpEndsYears - end)) / (K.catchUpEndsYears - endsAt);
}

/** The frame curve: the share of its adult frame a body of this sex (1 female, 2 male) has at this (body) age. */
export function frameShare(sex: number, ageYears: number): number {
  return interpolate(sex === 1 ? K.frameFemale : K.frameMale, ageYears);
}

/** What age leaves of a body's capacity for sustained work (§3.11). */
export function capacityAtAge(ageYears: number): number {
  return interpolate(K.capacityByAge, ageYears);
}

/** What age leaves of a body's strength, on top of what the shrinking frame takes. */
export function strengthAtAge(ageYears: number): number {
  return interpolate(K.strengthByAge, ageYears);
}

/** What age leaves of a skill's expression (§3.11). */
export function skillAtAge(ageYears: number): number {
  return interpolate(K.skillByAge, ageYears);
}

/** The hazard of dying of old age at this age, per year. */
export function oldAgeHazard(ageYears: number): number {
  return K.oldAgeA * exp(K.oldAgeB * ageYears);
}

/**
 * The age at which a body now `ageYears` old dies of old age, given a unit exponential draw `reserve`:
 * where the hazard accumulated since `ageYears` reaches the reserve. Exactly a per-tick hazard of
 * oldAgeHazard, with one draw per body.
 */
export function oldAgeDeathAge(ageYears: number, reserve: number): number {
  const b = K.oldAgeB;
  return log(exp(b * ageYears) + (b * reserve) / K.oldAgeA) / b;
}

/** A body's chance of conceiving or siring, as a share of its peak, at this age (sex 1 female, 2 male). */
export function fecundityAtAge(sex: number, ageYears: number): number {
  return interpolate(sex === 1 ? K.fecundityFemale : K.fecundityMale, ageYears);
}

/** The share of solid food's energy a body of this (body) age digests (§3.13). */
export function solidsAtAge(ageYears: number): number {
  return interpolate(K.solidsByAge, ageYears);
}

/** The share of an adult's walking a body of this (body) age can do (§3.13). */
export function walkingAtAge(ageYears: number): number {
  return interpolate(K.walkingByAge, ageYears);
}
