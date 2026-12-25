// D9, night and day content (docs/DESIGN.md §8.2, §7.6, §6.8.13; 5.5): the share of messages that carry an absent
// referent (a slot said by a token with nothing pointed at, §6.8.3), by the light the speaker stood in when it began
// to signal: by day, at night away from a fire, at night near one. §7.6 predicts absent-referent content
// concentrated at night near fires (Wiessner 2014's finding, tested rather than assumed). The null shuffles which
// messages were said at night among a run's messages, keeping how many were; the ablation (no darkness penalty to
// sight) is compared through per-run effects (D-123).

import { seededUniform } from './permutation.ts';

/** One message, as said when its signal began. */
export interface Said {
  /** A slot carries a referent by token alone (absent, §6.8.3). */
  readonly absent: boolean;
  /** The sky's light at the speaker's eye, through what covers it, was below sight's dark threshold. */
  readonly night: boolean;
  /** A fire's light at the speaker's eye alone reached that threshold. */
  readonly nearFire: boolean;
}

export interface Count {
  readonly n: number;
  readonly absent: number;
}

export interface ContentByLight {
  readonly messages: number;
  readonly day: Count;
  readonly nightAway: Count;
  readonly nightFire: Count;
  /** Absent shares by day and at night (near a fire or not). */
  readonly shareDay: number;
  readonly shareNight: number;
  /** Absent messages said at night, their mean under the shuffled-night null, and the difference. */
  readonly observed: number;
  readonly expected: number;
  readonly statistic: number;
  /** One-sided, more absent content at night than the null; 1 with no message at night or none by day. */
  readonly p: number;
  readonly draws: number;
}

const share = (c: Count): number => (c.n > 0 ? c.absent / c.n : 0);

function counts(said: readonly Said[]): { day: Count; nightAway: Count; nightFire: Count } {
  let dn = 0, da = 0, an = 0, aa = 0, fn = 0, fa = 0;
  for (const s of said) {
    if (!s.night) {
      dn++;
      if (s.absent) da++;
    } else if (s.nearFire) {
      fn++;
      if (s.absent) fa++;
    } else {
      an++;
      if (s.absent) aa++;
    }
  }
  return { day: { n: dn, absent: da }, nightAway: { n: an, absent: aa }, nightFire: { n: fn, absent: fa } };
}

/** A run's effect: the absent share at night less the share by day; 0 if either has no message. */
export function nightEffect(said: readonly Said[]): number {
  const c = counts(said);
  const night: Count = { n: c.nightAway.n + c.nightFire.n, absent: c.nightAway.absent + c.nightFire.absent };
  return night.n > 0 && c.day.n > 0 ? share(night) - share(c.day) : 0;
}

/** D9 over one or more runs (`groups`), the night label shuffled within each run. */
export function contentByLight(groups: readonly (readonly Said[])[], draws = 10_000, seed = 1): ContentByLight {
  const all = groups.flat();
  const c = counts(all);
  const night: Count = { n: c.nightAway.n + c.nightFire.n, absent: c.nightAway.absent + c.nightFire.absent };
  const base = { messages: all.length, ...c, shareDay: share(c.day), shareNight: share(night), observed: night.absent };
  if (night.n === 0 || c.day.n === 0) return { ...base, expected: night.absent, statistic: 0, p: 1, draws: 0 };
  let expected = 0;
  for (const g of groups) {
    let nn = 0, na = 0;
    for (const s of g) {
      if (s.night) nn++;
      if (s.absent) na++;
    }
    if (g.length > 0) expected += (nn * na) / g.length;
  }
  const rand = seededUniform(seed);
  const prepared = groups.map((g) => ({ absent: g.map((s) => (s.absent ? 1 : 0)), nights: g.filter((s) => s.night).length }));
  let atLeast = 0;
  for (let d = 0; d < draws; d++) {
    let total = 0;
    for (const g of prepared) {
      // Draw which of the run's messages were said at night: a partial shuffle of its first `nights` places.
      const a = g.absent.slice();
      for (let i = 0; i < g.nights; i++) {
        const j = i + Math.floor(rand() * (a.length - i));
        const t = a[i];
        a[i] = a[j];
        a[j] = t;
        total += a[i];
      }
    }
    if (total >= night.absent) atLeast++;
  }
  return { ...base, expected, statistic: night.absent - expected, p: (1 + atLeast) / (1 + draws), draws };
}
