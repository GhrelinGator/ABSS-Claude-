// D10, technique diffusion (docs/DESIGN.md §8.2, §8.4.4; the check of §7.2): whether the order in which
// persons first do a technique follows who watched it done. A technique is an act on a kind of thing as
// another body could see it done (`techniqueOf`). At each first performance, the persons at risk are those
// alive who had not yet done it; each is "exposed" if it had stood at attend on someone while that one was
// doing it, before then. The statistic is how much more often the one who did it first was exposed than
// those at risk (an order-of-acquisition diffusion analysis, after Hoppitt & Laland's NBDA), against the
// permutation in which the one who did it is drawn from those at risk. Also each technique's spread: how many
// had done it by each day. "Diffusion" is a label for those measurements.

import { Act } from '../../sim/readonly.ts';
import { choicePermutation } from './permutation.ts';
import type { ChoiceEvent, ChoiceTest } from './permutation.ts';
import { PERSON_TARGET, techniqueAct, techniqueTarget } from './records.ts';
import type { Records } from './records.ts';

export interface DiffusionOptions {
  /** Act kinds whose techniques count; default the work of foraging and knapping: consume, pick up, manipulate, strike. */
  readonly acts?: readonly number[];
  /** Whether acts on persons count as techniques; default false. */
  readonly onPersons?: boolean;
  /** Exposure counts only within this many days before the first performance; default the whole run. */
  readonly windowDays?: number;
  readonly draws?: number;
  readonly seed?: number;
  readonly alpha?: number;
}

export interface Diffusion {
  /** Techniques done by anyone, and first performances counted. */
  readonly techniques: number;
  readonly firsts: number;
  /** First performances by one who had watched the technique done first. */
  readonly exposedFirsts: number;
  /** Each first performance as a choice among those at risk (1 exposed, 0 not), for pooling across seeds (4.5). */
  readonly events: readonly ChoiceEvent[];
  readonly test: ChoiceTest;
  /** Each technique's spread: how many had done it by the end of each day (day 0 first). */
  readonly spread: ReadonlyMap<number, readonly number[]>;
  readonly fires: boolean;
}

export const FORAGING_ACTS: readonly number[] = [Act.CONSUME, Act.PICK_UP, Act.MANIPULATE, Act.STRIKE];

export function techniqueDiffusion(records: Records, options: DiffusionOptions = {}): Diffusion {
  const acts = new Set(options.acts ?? FORAGING_ACTS);
  const onPersons = options.onPersons ?? false;
  const counts = (t: number): boolean => acts.has(techniqueAct(t)) && (onPersons || techniqueTarget(t) !== PERSON_TARGET);
  const windowTicks = options.windowDays === undefined ? Infinity : options.windowDays * records.ticksPerDay;

  // The first tick each person watched each technique done.
  const watchedAt = new Map<number, Map<number, number[]>>();
  for (const w of records.watches) {
    if (w.technique === 0 || !counts(w.technique) || w.watcher === w.watched) continue;
    let byTech = watchedAt.get(w.watcher);
    if (!byTech) {
      byTech = new Map();
      watchedAt.set(w.watcher, byTech);
    }
    const list = byTech.get(w.technique);
    if (list) list.push(w.tick);
    else byTech.set(w.technique, [w.tick]);
  }
  const exposed = (id: number, technique: number, tick: number): boolean => {
    const list = watchedAt.get(id)?.get(technique);
    if (!list) return false;
    for (const t of list) if (t < tick && tick - t <= windowTicks) return true;
    return false;
  };

  // First performances by technique, in order.
  const byTech = new Map<number, { tick: number; id: number }[]>();
  for (const f of records.firsts) {
    if (!counts(f.technique)) continue;
    const list = byTech.get(f.technique);
    if (list) list.push({ tick: f.tick, id: f.id });
    else byTech.set(f.technique, [{ tick: f.tick, id: f.id }]);
  }

  const lives = [...records.lives.values()];
  const events: ChoiceEvent[] = [];
  let exposedFirsts = 0;
  const spread = new Map<number, number[]>();
  const lastDay = Math.floor(records.tick / records.ticksPerDay);
  for (const [technique, list] of byTech) {
    list.sort((x, y) => x.tick - y.tick || x.id - y.id);
    const firstAt = new Map<number, number>();
    for (const f of list) firstAt.set(f.id, f.tick);
    for (const f of list) {
      const values: number[] = [];
      let chosen = -1;
      for (const life of lives) {
        if (life.first > f.tick || life.last < f.tick) continue;
        const at = firstAt.get(life.id);
        if (at !== undefined && at < f.tick) continue;
        if (life.id === f.id) chosen = values.length;
        values.push(exposed(life.id, technique, f.tick) ? 1 : 0);
      }
      if (chosen < 0) continue;
      if (values[chosen] === 1) exposedFirsts++;
      events.push({ chosen, values });
    }
    const curve = new Array<number>(lastDay + 1).fill(0);
    for (const f of list) {
      const day = Math.floor(f.tick / records.ticksPerDay);
      for (let d = day; d <= lastDay; d++) curve[d]++;
    }
    spread.set(technique, curve);
  }
  const test = choicePermutation(events, options.draws ?? 10_000, options.seed ?? 1);
  return {
    techniques: byTech.size,
    firsts: events.length,
    exposedFirsts,
    events,
    test,
    spread,
    fires: test.informative > 0 && test.statistic > 0 && test.p < (options.alpha ?? 0.05),
  };
}
