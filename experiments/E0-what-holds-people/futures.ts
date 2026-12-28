// E0's futures (PLAN.md, Parts 2 to 4): what each copy of a raised village lives in, for how long, and from which save.

import { RAISING, WHOLE } from './lib.ts';
import type { Rules } from './lib.ts';

export interface Future {
  readonly rules: Rules;
  readonly years: number;
  /** The save it opens: the raised village, or the end of another future. */
  readonly from: string;
  /** Whether its end is saved, for a future that opens it. */
  readonly keep?: boolean;
  /** Another throw of every die but the land's and the weather's. */
  readonly throw?: number;
}

/** Years of each part: raising, with the gates open, after the reason is gone, with home dry. Where oases are in many places the gates stay open as long as the first two parts together, so that a village whose reason went is compared with one of its own age that never had it. */
export const YEARS = { raise: 25, open: 3, gone: 2, wells: 1 } as const;

const open = (need: Rules['need'], oases: Rules['oases'], love: boolean, danger: boolean, strangers = false): Rules => ({ need, oases, love, danger, strangers, night: 'free', watching: true, share: WHOLE });

export const FUTURES: Record<string, Future> = {};
// Part 2, the gates open: need (none; felt, met in many places; felt, met only at home) × love × danger.
for (const [need, felt, oases] of [['none', 'none', 'home'], ['many', 'felt', 'many'], ['home', 'felt', 'home']] as const) {
  for (const love of [true, false]) {
    for (const danger of [false, true]) {
      FUTURES[`open-${need}-${love ? 'love' : 'none'}-${danger ? 'danger' : 'safe'}`] = { rules: open(felt, oases, love, danger), years: need === 'many' ? YEARS.open + YEARS.gone : YEARS.open, from: 'raised', keep: need === 'home' };
    }
  }
}
// Strangers every morning, with home the only place that meets need, and with no need.
FUTURES['open-home-strangers-safe'] = { rules: open('felt', 'home', true, false, true), years: YEARS.open, from: 'raised', keep: true };
FUTURES['open-none-strangers-safe'] = { rules: open('none', 'home', true, false, true), years: YEARS.open, from: 'raised' };
// Part 3, the reason gone: what was met only at home is now met in many places.
for (const [name, f] of Object.entries(FUTURES)) {
  if (!name.startsWith('open-home-')) continue;
  FUTURES[name.replace('open-', 'gone-')] = { rules: { ...f.rules, oases: 'many' }, years: YEARS.gone, from: name };
}
// Part 4, the well runs dry: home bare, eight oases 2.5 km off.
FUTURES['wells-love'] = { rules: open('felt', 'wells', true, false), years: YEARS.wells, from: 'raised' };
FUTURES['wells-none'] = { rules: open('felt', 'wells', false, false), years: YEARS.wells, from: 'raised' };
FUTURES['wells-strangers'] = { rules: open('felt', 'wells', true, false, true), years: YEARS.wells, from: 'raised' };
// The size of luck: the same future, other dice.
for (const t of [1, 2]) FUTURES[`luck-${t}`] = { rules: FUTURES['open-home-love-safe'].rules, years: YEARS.open, from: 'raised', throw: t };

export const RAISED: Rules = RAISING;
