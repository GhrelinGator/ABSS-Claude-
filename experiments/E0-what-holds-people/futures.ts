// E0's futures (PLAN.md, Parts 2 to 4): what each copy of a raised village lives in, for how long, and from which save.

import { RAISING, WHOLE } from './lib.ts';
import type { Rules, Shares } from './lib.ts';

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
export const YEARS = { raise: 25, open: 5, gone: 3, wells: 1, props: 4 } as const;

const open = (need: Rules['need'], oases: Rules['oases'], love: Rules['love'], danger: boolean, strangers = false): Rules => ({ need, oases, love, danger, strangers, night: 'free', watching: true, share: WHOLE });

export const FUTURES: Record<string, Future> = {};
// Part 2, the gates open: need (none; felt, met in many places; felt, met only at home) × love × danger.
for (const [need, felt, oases] of [['none', 'none', 'home'], ['many', 'felt', 'many'], ['home', 'felt', 'home']] as const) {
  for (const love of ['three', 'none'] as const) {
    for (const danger of [false, true]) {
      FUTURES[`open-${need}-${love === 'three' ? 'love' : 'none'}-${danger ? 'danger' : 'safe'}`] = { rules: open(felt, oases, love, danger), years: need === 'many' ? YEARS.open + YEARS.gone : YEARS.open, from: 'raised', keep: need === 'home' };
    }
  }
}
// Strangers every morning, with home the only place that meets need, and with no need.
FUTURES['open-home-strangers-safe'] = { rules: open('felt', 'home', 'three', false, true), years: YEARS.open, from: 'raised', keep: true };
FUTURES['open-none-strangers-safe'] = { rules: open('none', 'home', 'three', false, true), years: YEARS.open, from: 'raised' };
// Who is missed (Q30): everyone known, as the simulation has it; or the three seen most, instead of the three most held.
for (const love of ['all', 'sight'] as const) {
  FUTURES[`open-home-${love}-safe`] = { rules: open('felt', 'home', love, false), years: YEARS.open, from: 'raised' };
  FUTURES[`open-none-${love}-safe`] = { rules: open('none', 'home', love, false), years: YEARS.open, from: 'raised' };
}
// A control: every dusk each is set down beside the one they were closest to, so the measures can be seen to move when people are kept together.
FUTURES['open-none-leash-safe'] = { rules: { ...open('none', 'home', 'none', false), night: 'closest' }, years: YEARS.open, from: 'raised' };
// Part 3, the reason gone: what was met only at home is now met in many places.
for (const [name, f] of Object.entries(FUTURES)) {
  if (!name.startsWith('open-home-') || !f.keep) continue;
  FUTURES[name.replace('open-', 'gone-')] = { rules: { ...f.rules, oases: 'many' }, years: YEARS.gone, from: name };
}
// Part 4, the well runs dry: home bare, eight oases 1 km off, one toward each wind.
FUTURES['wells-love'] = { rules: open('felt', 'wells', 'three', false), years: YEARS.wells, from: 'raised' };
FUTURES['wells-none'] = { rules: open('felt', 'wells', 'none', false), years: YEARS.wells, from: 'raised' };
FUTURES['wells-strangers'] = { rules: open('felt', 'wells', 'three', false, true), years: YEARS.wells, from: 'raised' };
// The size of luck: the same future, other dice.
for (const t of [1, 2]) FUTURES[`luck-${t}`] = { rules: FUTURES['open-home-love-safe'].rules, years: YEARS.open, from: 'raised', throw: t };

/** Part 1: every valley is raised twice, the second time with no one learning by watching (the simulation's ablations `copying` and `vicarious`). Only the first is opened. */
export const RAISINGS: Record<string, Rules> = { raised: RAISING, alone: { ...RAISING, watching: false } };

// Part 5, the props pulled one at a time and by degrees, everyone still brought home at dusk: what share of each the village could do without.
export const SUPPORTS: readonly (keyof Shares)[] = ['food', 'water', 'warmth', 'healing', 'poison', 'safety'];
export const DEGREES = [0.75, 0.5, 0.25, 0] as const;
export const PROPS: Record<string, Future> = { 'prop-whole': { rules: RAISING, years: YEARS.props, from: 'raised' } };
for (const support of SUPPORTS) {
  for (const share of DEGREES) PROPS[`prop-${support}-${100 * share}`] = { rules: { ...RAISING, share: { ...WHOLE, [support]: share } }, years: YEARS.props, from: 'raised' };
}
