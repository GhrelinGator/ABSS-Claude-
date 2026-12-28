// E0's measures of who is with whom (docs/DESIGN.md §8.6; experiments/E0-what-holds-people/PLAN.md): company beyond what
// sharing a place and a daily round would bring, and who reaches a place together. Read-only arithmetic on recorded tracks;
// each has a positive control and a null in tests/unit/together.test.ts.

/** What a person counts as at a sample: one whose company is asked about, and one who can be company. */
export const PersonBit = { SUBJECT: 1, COMPANY: 2 } as const;

/** Where every living person was at one sample. */
export interface PeopleSample {
  readonly tick: number;
  readonly ids: ArrayLike<number>;
  readonly x: ArrayLike<number>;
  readonly y: ArrayLike<number>;
  readonly bits: ArrayLike<number>;
}

export interface CompanyOptions {
  /** Samples a day; a sample's twin on another day is that many samples away. */
  readonly perDay: number;
  /** Someone is company within this, m. */
  readonly nearM?: number;
  /** The days by which everyone else's track is shifted, both ways. */
  readonly shiftDays?: readonly number[];
  /** Only samples from this index, and before this one, are asked about; shifted twins may lie outside. */
  readonly from?: number;
  readonly to?: number;
  /** Only subjects farther than this from a point. */
  readonly beyond?: { readonly x: number; readonly y: number; readonly m: number };
}

export interface Company {
  /** Subject-samples counted. */
  readonly n: number;
  /** The share of them with company, and the share they would have had if everyone else had lived the same day some days off. */
  readonly real: number;
  readonly chance: number;
  /** real − chance: 0 for a crowd that shares only a place and its hours. */
  readonly excess: number;
  /** The same for each subject, by id: samples, real and chance. */
  readonly people: ReadonlyMap<number, { readonly n: number; readonly real: number; readonly chance: number }>;
}

/**
 * Company beyond chance. For each subject at each sample: is anyone who can be company within `nearM`? The null keeps the
 * subject where it was and puts everyone else where they were at the same hour one to three days before and after, so all
 * that comes of living in one place and keeping the same hours is in it, and only being together on the day is not.
 */
export function companyBeyondChance(samples: readonly PeopleSample[], options: CompanyOptions): Company {
  const near = options.nearM ?? 50;
  const near2 = near * near;
  const shifts: number[] = [];
  for (const d of options.shiftDays ?? [1, 2, 3]) shifts.push(-d * options.perDay, d * options.perDay);
  const from = Math.max(0, options.from ?? 0);
  const to = Math.min(samples.length, options.to ?? samples.length);
  const beyond = options.beyond;
  const met = (at: PeopleSample, id: number, x: number, y: number): boolean => {
    for (let j = 0; j < at.ids.length; j++) {
      if ((at.bits[j] & PersonBit.COMPANY) === 0 || at.ids[j] === id) continue;
      const dx = at.x[j] - x;
      const dy = at.y[j] - y;
      if (dx * dx + dy * dy <= near2) return true;
    }
    return false;
  };
  let n = 0;
  let real = 0;
  let chance = 0;
  const own = new Map<number, [number, number, number]>();
  for (let t = from; t < to; t++) {
    const now = samples[t];
    const twins = shifts.map((s) => samples[t + s]).filter((s) => s !== undefined);
    if (twins.length === 0) continue;
    for (let i = 0; i < now.ids.length; i++) {
      if ((now.bits[i] & PersonBit.SUBJECT) === 0) continue;
      const x = now.x[i];
      const y = now.y[i];
      if (beyond && (x - beyond.x) * (x - beyond.x) + (y - beyond.y) * (y - beyond.y) <= beyond.m * beyond.m) continue;
      n++;
      const here = met(now, now.ids[i], x, y) ? 1 : 0;
      real += here;
      let hits = 0;
      for (const twin of twins) if (met(twin, now.ids[i], x, y)) hits++;
      chance += hits / twins.length;
      let o = own.get(now.ids[i]);
      if (o === undefined) own.set(now.ids[i], (o = [0, 0, 0]));
      o[0]++;
      o[1] += here;
      o[2] += hits / twins.length;
    }
  }
  const people = new Map([...own].map(([id, [k, r, c]]) => [id, { n: k, real: r / k, chance: c / k }]));
  if (n === 0) return { n, real: Number.NaN, chance: Number.NaN, excess: Number.NaN, people };
  return { n, real: real / n, chance: chance / n, excess: (real - chance) / n, people };
}

/** Someone's first arrival at one of several places. */
export interface Arrival {
  readonly id: number;
  readonly place: number;
  readonly tick: number;
}

export interface Together {
  readonly people: number;
  readonly pairs: number;
  /** Pairs that reached the same place within `withinTicks` of each other. */
  readonly together: number;
  readonly share: number;
}

/** Of all pairs who arrived anywhere, the share who reached the same place within `withinTicks` of each other. */
export function arrivedTogether(arrivals: readonly Arrival[], withinTicks: number): Together {
  let pairs = 0;
  let together = 0;
  for (let i = 0; i < arrivals.length; i++) {
    for (let j = i + 1; j < arrivals.length; j++) {
      pairs++;
      if (arrivals[i].place === arrivals[j].place && Math.abs(arrivals[i].tick - arrivals[j].tick) <= withinTicks) together++;
    }
  }
  return { people: arrivals.length, pairs, together, share: pairs > 0 ? together / pairs : Number.NaN };
}
