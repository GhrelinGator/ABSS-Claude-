// Permutation tests for Phase 4's detectors (docs/DESIGN.md §8.4.1). Seeded, so a test and a report give
// the same p-value every time; nothing here touches the simulation or its random streams.

/** A small seeded generator (mulberry32): the analysis layer's own, for permutations only. */
export function seededUniform(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * One choice among candidates: `values` holds a covariate for each candidate (the chosen one among them) and
 * `chosen` is the index of the one chosen. A give is a choice of a receiver among the persons the giver could
 * have given to (§8.4.2); a first performance is a choice of who acquires among those who had not (§8.4.4).
 */
export interface ChoiceEvent {
  readonly chosen: number;
  readonly values: ArrayLike<number>;
}

export interface ChoiceTest {
  /** Events given, and those that carry information (two or more candidates whose values differ). */
  readonly events: number;
  readonly informative: number;
  /** Sum over events of the chosen one's value, and its expectation were the choice blind to the covariate. */
  readonly observed: number;
  readonly expected: number;
  /** observed − expected: above 0 when the chosen ones have higher values than chance. */
  readonly statistic: number;
  /** One-sided: the share of permuted statistics at least as high, counting the observed (Phipson & Smyth 2010). */
  readonly p: number;
  readonly draws: number;
}

/**
 * The conditional permutation test: for each draw, every event's chosen one is replaced by a candidate drawn
 * uniformly from its own candidates, which is the same as shuffling the covariate among them. The null is a
 * choice blind to the covariate within each event's own set of candidates.
 */
export function choicePermutation(events: readonly ChoiceEvent[], draws = 10_000, seed = 1): ChoiceTest {
  if (!(Number.isInteger(draws) && draws >= 1)) throw new RangeError(`choicePermutation: draws ${draws}.`);
  const used: ChoiceEvent[] = [];
  const means: number[] = [];
  let observed = 0;
  let expected = 0;
  for (const event of events) {
    const n = event.values.length;
    if (n < 1 || !(event.chosen >= 0 && event.chosen < n)) throw new RangeError(`choicePermutation: chosen ${event.chosen} of ${n}.`);
    let sum = 0;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < n; i++) {
      const v = event.values[i];
      if (!Number.isFinite(v)) throw new RangeError('choicePermutation: a value is not finite.');
      sum += v;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    observed += event.values[event.chosen];
    expected += sum / n;
    if (n >= 2 && hi > lo) {
      used.push(event);
      means.push(sum / n);
    }
  }
  const statistic = observed - expected;
  const rand = seededUniform(seed);
  const tolerance = 1e-9 * (1 + Math.abs(statistic));
  let atLeast = 0;
  for (let d = 0; d < draws; d++) {
    let s = 0;
    for (let e = 0; e < used.length; e++) {
      const values = used[e].values;
      s += values[Math.floor(rand() * values.length)] - means[e];
    }
    if (s >= statistic - tolerance) atLeast++;
  }
  return { events: events.length, informative: used.length, observed, expected, statistic, p: (1 + atLeast) / (1 + draws), draws };
}

export interface RankTest {
  /** Mann–Whitney U of the first sample over the second (ties count a half). */
  readonly u: number;
  /** One-sided: the chance, under exchangeable labels, of a U at least as high (exact for small samples, else drawn). */
  readonly p: number;
  readonly meanA: number;
  readonly meanB: number;
}

/** Whether sample `a` tends to be higher than sample `b`: a one-sided rank test by permutation of the labels. */
export function rankTest(a: readonly number[], b: readonly number[], draws = 20_000, seed = 1): RankTest {
  if (a.length === 0 || b.length === 0) throw new RangeError('rankTest: an empty sample.');
  const pooled = [...a, ...b];
  const u = (first: readonly number[], second: readonly number[]): number => {
    let s = 0;
    for (const x of first) for (const y of second) s += x > y ? 1 : x === y ? 0.5 : 0;
    return s;
  };
  const observed = u(a, b);
  const n = pooled.length;
  const k = a.length;
  let atLeast = 0;
  let total = 0;
  const tolerance = 1e-9;
  if (choose(n, k) <= 200_000) {
    // Every split of the pooled values into k and n − k.
    const pick: number[] = [];
    const walk = (start: number): void => {
      if (pick.length === k) {
        const inA = new Set(pick);
        const first = pick.map((i) => pooled[i]);
        const second = pooled.filter((_, i) => !inA.has(i));
        total++;
        if (u(first, second) >= observed - tolerance) atLeast++;
        return;
      }
      for (let i = start; i <= n - (k - pick.length); i++) {
        pick.push(i);
        walk(i + 1);
        pick.pop();
      }
    };
    walk(0);
    return { u: observed, p: atLeast / total, meanA: mean(a), meanB: mean(b) };
  }
  const rand = seededUniform(seed);
  const order = pooled.slice();
  for (let d = 0; d < draws; d++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = order[i];
      order[i] = order[j];
      order[j] = t;
    }
    if (u(order.slice(0, k), order.slice(k)) >= observed - tolerance) atLeast++;
  }
  return { u: observed, p: (1 + atLeast) / (1 + draws), meanA: mean(a), meanB: mean(b) };
}

function choose(n: number, k: number): number {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c;
}

export function mean(values: readonly number[]): number {
  if (values.length === 0) return NaN;
  let s = 0;
  for (const v of values) s += v;
  return s / values.length;
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((x, y) => x - y);
  const m = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
}

/** Gini coefficient of non-negative amounts (0 when all are equal, near 1 when one holds everything). */
export function gini(values: readonly number[]): number {
  const n = values.length;
  if (n === 0) return NaN;
  const sorted = [...values].sort((x, y) => x - y);
  let total = 0;
  let weighted = 0;
  for (let i = 0; i < n; i++) {
    total += sorted[i];
    weighted += (i + 1) * sorted[i];
  }
  if (total === 0) return 0;
  return (2 * weighted) / (n * total) - (n + 1) / n;
}
