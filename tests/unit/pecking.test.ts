// A pecking order (docs/DESIGN.md §8.6): scripted blows, no simulation. An order shows in both signs above both nulls;
// a few who hit everyone, or a few whom everyone hits, do not make one; nor do blows at random.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { peckingOrder, seededUniform } from '../../src/analysis/index.ts';
import type { Blow } from '../../src/analysis/index.ts';

const YEAR = 6912;
/** `n` blows among `people`, over three periods, each from `draw`. */
function blows(n: number, draw: (u: () => number) => [number, number], seed = 3): Blow[] {
  const u = seededUniform(seed);
  return Array.from({ length: n }, () => {
    let [by, to] = draw(u);
    while (by === to) [by, to] = draw(u);
    return { tick: Math.floor(u() * 3 * YEAR), by, to };
  });
}

test('an order shows: threes in line and lasting directions, above both nulls', () => {
  // Twelve people; the higher ranked gives nine blows in ten, and all hit about as much.
  const p = peckingOrder(
    blows(900, (u) => {
      const a = Math.floor(u() * 12);
      const b = Math.floor(u() * 12);
      const up = u() < 0.9;
      return a < b === up ? [a, b] : [b, a];
    }),
    YEAR,
    300,
  );
  assert.ok(p.inLine.share > 0.95 && p.inLine.pCoin < 0.01, JSON.stringify(p.inLine));
  assert.ok(p.lasting.share > 0.85 && p.lasting.pCoin < 0.01 && p.lasting.pTotals < 0.01, JSON.stringify(p.lasting));
  assert.ok(p.pairs > 55);
});

test('some hit a lot, at whoever is there: not an order', () => {
  // Three of twenty give most blows, at random targets, themselves hit like the rest.
  const p = peckingOrder(blows(700, (u) => [u() < 0.7 ? Math.floor(u() * 3) : Math.floor(u() * 20), Math.floor(u() * 20)]), YEAR, 300);
  assert.ok(p.lasting.pCoin < 0.05, 'the coin alone would call it one');
  assert.ok(p.lasting.pTotals > 0.05 || p.inLine.pTotals > 0.05, `keeping the totals does not: ${JSON.stringify(p)}`);
});

test('blows at random: neither sign', () => {
  const p = peckingOrder(blows(600, (u) => [Math.floor(u() * 15), Math.floor(u() * 15)]), YEAR, 300);
  assert.ok(p.inLine.pCoin > 0.01 && p.lasting.pCoin > 0.01 && Math.abs(p.lasting.share - 0.5) < 0.15, JSON.stringify(p));
  const none = peckingOrder([], YEAR, 10);
  assert.ok(none.blows === 0 && Number.isNaN(none.inLine.share) && none.inLine.pCoin === 1);
});
