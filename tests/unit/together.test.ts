// Company beyond chance, and arriving together (docs/DESIGN.md §8.6): scripted people, no simulation. A pair that walks
// together scores; a crowd that shares a spring, however full it is, does not; nor one that keeps the same hours.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PersonBit, arrivedTogether, companyBeyondChance, seededUniform } from '../../src/analysis/index.ts';
import type { PeopleSample } from '../../src/analysis/index.ts';

const DAY = 24;
const BOTH = PersonBit.SUBJECT | PersonBit.COMPANY;
/** Samples of `n` people over `days`, each placed by `where(person, day, hour)`. */
function people(n: number, days: number, where: (p: number, d: number, h: number) => [number, number], bits: (p: number) => number = () => BOTH): PeopleSample[] {
  const out: PeopleSample[] = [];
  for (let t = 0; t < days * DAY; t++) {
    const at = Array.from({ length: n }, (_, p) => where(p, Math.floor(t / DAY), t % DAY));
    out.push({ tick: t * 6, ids: at.map((_, p) => p + 1), x: at.map((a) => a[0]), y: at.map((a) => a[1]), bits: at.map((_, p) => bits(p)) });
  }
  return out;
}
/** A walk of its own for each (walker, day): somewhere within 3 km, new every six hours. */
const roam = (w: number, d: number, h: number): [number, number] => {
  const u = seededUniform(1 + w * 7919 + d * 104729 + Math.floor(h / 6) * 13);
  return [10_000 + (u() - 0.5) * 6000, 10_000 + (u() - 0.5) * 6000];
};

test('two who walk together have company far beyond chance; two who walk alone have none', () => {
  const pair = companyBeyondChance(people(2, 20, (_, d, h) => roam(1, d, h)), { perDay: DAY });
  assert.ok(pair.real === 1 && pair.excess > 0.95, `together ${JSON.stringify(pair)}`);
  const apart = companyBeyondChance(people(2, 20, (p, d, h) => roam(p, d, h)), { perDay: DAY });
  assert.ok(Math.abs(apart.excess) < 0.03, `apart ${JSON.stringify(apart)}`);
});

test('a crowd at a spring scores nothing: not when it lies there all day, not when it comes and goes at random, not when all keep the same hours', () => {
  const spot = (p: number, d: number, h: number): [number, number] => {
    const u = seededUniform(p * 31 + d * 977 + h * 7);
    return [10_000 + (u() - 0.5) * 60, 10_000 + (u() - 0.5) * 60];
  };
  const always = companyBeyondChance(people(30, 12, spot), { perDay: DAY });
  assert.ok(always.real > 0.99 && Math.abs(always.excess) < 0.01, `always there ${JSON.stringify(always)}`);
  // Each is at the spring in a third of the hours, whenever it likes, and out alone otherwise.
  const visits = companyBeyondChance(people(6, 40, (p, d, h) => (seededUniform(p * 101 + d * 13 + h * 1009)() < 1 / 3 ? spot(p, d, h) : roam(p, d, h))), { perDay: DAY });
  assert.ok(visits.real > 0.2 && Math.abs(visits.excess) < 0.03, `visitors ${JSON.stringify(visits)}`);
  // All at the spring from eight to noon every day.
  const hours = companyBeyondChance(people(6, 20, (p, d, h) => (h >= 8 && h < 12 ? spot(p, d, h) : roam(p, d, h))), { perDay: DAY });
  assert.ok(hours.real > 0.15 && Math.abs(hours.excess) < 0.02, `same hours ${JSON.stringify(hours)}`);
});

test('one family among a crowd shows; away from home it is asked apart; who cannot be company does not count', () => {
  // Four people of whom 1 and 2 roam together, the others alone; home at (10 km, 10 km).
  const at = (p: number, d: number, h: number) => roam(p < 2 ? 0 : p, d, h);
  const some = companyBeyondChance(people(4, 30, at), { perDay: DAY });
  assert.ok(some.excess > 0.45 && some.excess < 0.55, JSON.stringify(some));
  const own = (id: number) => some.people.get(id)!;
  assert.ok(own(1).real - own(1).chance > 0.95 && Math.abs(own(3).real - own(3).chance) < 0.05, 'person by person: the two who roam together, not the others');
  const away = companyBeyondChance(people(4, 30, at), { perDay: DAY, beyond: { x: 10_000, y: 10_000, m: 500 } });
  assert.ok(away.n < some.n && away.n > 0.8 * some.n && away.excess > 0.45, JSON.stringify(away));
  // A carried infant is no one's company, and is not asked.
  const carried = companyBeyondChance(people(2, 20, (_, d, h) => roam(1, d, h), (p) => (p === 0 ? BOTH : 0)), { perDay: DAY });
  assert.ok(carried.real === 0 && carried.n === 20 * DAY, JSON.stringify(carried));
  // A window of days uses twins from outside it.
  const late = companyBeyondChance(people(2, 20, (_, d, h) => roam(1, d, h)), { perDay: DAY, from: 18 * DAY });
  assert.ok(late.n === 2 * 2 * DAY && late.excess > 0.95);
  assert.ok(Number.isNaN(companyBeyondChance([], { perDay: DAY }).excess));
});

test('arriving together: a band that leaves as one, and a crowd that scatters over the same wells', () => {
  const band = Array.from({ length: 10 }, (_, i) => ({ id: i, place: 3, tick: 100 + (i % 3) }));
  assert.equal(arrivedTogether(band, 3).share, 1);
  const u = seededUniform(5);
  const crowd = Array.from({ length: 40 }, (_, i) => ({ id: i, place: Math.floor(u() * 8), tick: Math.floor(u() * 432) }));
  const c = arrivedTogether(crowd, 3);
  assert.equal(c.pairs, 780);
  assert.ok(c.share < 0.02, `scattered ${c.share}`);
  // Same well, a day apart: not together.
  assert.equal(arrivedTogether([{ id: 1, place: 2, tick: 10 }, { id: 2, place: 2, tick: 154 }], 3).together, 0);
  assert.ok(Number.isNaN(arrivedTogether([], 3).share));
});
