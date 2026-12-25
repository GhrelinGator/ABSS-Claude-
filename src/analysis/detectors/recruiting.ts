// Recruiting (docs/DESIGN.md §7.10, §6.8.13; 5.5): whether a body that has just taken in a message strikes large
// prey sooner than a body in the same situation with no message. A message's trigger is the tick a listener took
// it in; the comparison's is the tick a body began attending a person within voice range in a run with signals
// left out, where a message would have been taken in had there been one. Under Floor 1 as built a message about
// things in view moves only words (§6.8.12), so any effect would come from what listeners learned (D-123).

import { seededUniform } from './permutation.ts';

/** Something a body did or met at a tick. */
export interface Moment {
  readonly agent: number;
  readonly tick: number;
}

/** For each trigger, whether the same body has an act in the `window` ticks after it (tick + 1 to tick + window). */
export function followedWithin(triggers: readonly Moment[], acts: readonly Moment[], window: number): boolean[] {
  const byAgent = new Map<number, number[]>();
  for (const a of acts) {
    const list = byAgent.get(a.agent);
    if (list) list.push(a.tick);
    else byAgent.set(a.agent, [a.tick]);
  }
  for (const list of byAgent.values()) list.sort((x, y) => x - y);
  return triggers.map((t) => {
    const list = byAgent.get(t.agent);
    if (!list) return false;
    // The first act after the trigger's tick.
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid] <= t.tick) lo = mid + 1;
      else hi = mid;
    }
    return lo < list.length && list[lo] <= t.tick + window;
  });
}

export interface ShareTest {
  readonly nA: number;
  readonly hitsA: number;
  readonly nB: number;
  readonly hitsB: number;
  readonly shareA: number;
  readonly shareB: number;
  /** One-sided, `a`'s share above `b`'s: labels shuffled over the pooled outcomes; 1 if either is empty. */
  readonly p: number;
  readonly draws: number;
}

/** Whether outcomes `a` are true more often than outcomes `b`. */
export function shareTest(a: readonly boolean[], b: readonly boolean[], draws = 10_000, seed = 1): ShareTest {
  const hitsA = a.filter(Boolean).length;
  const hitsB = b.filter(Boolean).length;
  const base = { nA: a.length, hitsA, nB: b.length, hitsB, shareA: a.length > 0 ? hitsA / a.length : 0, shareB: b.length > 0 ? hitsB / b.length : 0 };
  if (a.length === 0 || b.length === 0) return { ...base, p: 1, draws: 0 };
  const pooled = [...a, ...b].map((x) => (x ? 1 : 0));
  const rand = seededUniform(seed);
  let atLeast = 0;
  for (let d = 0; d < draws; d++) {
    let h = 0;
    for (let i = 0; i < a.length; i++) {
      const j = i + Math.floor(rand() * (pooled.length - i));
      const t = pooled[i];
      pooled[i] = pooled[j];
      pooled[j] = t;
      h += pooled[i];
    }
    if (h >= hitsA) atLeast++;
  }
  return { ...base, p: (1 + atLeast) / (1 + draws), draws };
}
