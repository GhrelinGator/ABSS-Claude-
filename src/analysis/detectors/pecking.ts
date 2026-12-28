// E0's measure of a pecking order (docs/DESIGN.md §8.6): is it settled who may hit whom, or do some only hit a lot? Two
// signs, each against two nulls. Read-only arithmetic on recorded blows; tests/unit/pecking.test.ts has the controls.

import { seededUniform } from './permutation.ts';

export interface Blow {
  readonly tick: number;
  readonly by: number;
  readonly to: number;
}

export interface Sign {
  /** Threes or pairs that could show the sign, and the share that did. */
  readonly n: number;
  readonly share: number;
  /** The share under each null, and the one-sided p of a share at least as high. */
  readonly coin: number;
  readonly pCoin: number;
  readonly totals: number;
  readonly pTotals: number;
}

export interface Pecking {
  readonly blows: number;
  readonly pairs: number;
  /** Threes in line (A over B, B over C, A over C) rather than in a circle. */
  readonly inLine: Sign;
  /** Pairs where the one ahead in one period was ahead in the next. */
  readonly lasting: Sign;
}

/** Who gave more in each pair: +1 if the lower id did, −1 the higher; pairs that came out even are left out. */
function ahead(by: ArrayLike<number>, to: ArrayLike<number>, use: (i: number) => boolean): Map<string, number> {
  const net = new Map<string, number>();
  for (let i = 0; i < by.length; i++) {
    if (!use(i) || by[i] === to[i]) continue;
    const low = by[i] < to[i];
    const key = low ? `${by[i]} ${to[i]}` : `${to[i]} ${by[i]}`;
    net.set(key, (net.get(key) ?? 0) + (low ? 1 : -1));
  }
  for (const [k, v] of net) if (v === 0) net.delete(k);
  return net;
}

function line(net: Map<string, number>): { n: number; hits: number } {
  const beats = new Map<number, Set<number>>();
  const linked = new Map<number, Set<number>>();
  const add = (m: Map<number, Set<number>>, a: number, b: number) => {
    let s = m.get(a);
    if (s === undefined) m.set(a, (s = new Set()));
    s.add(b);
  };
  for (const [k, v] of net) {
    const [a, b] = k.split(' ').map(Number);
    add(beats, v > 0 ? a : b, v > 0 ? b : a);
    add(linked, a, b);
    add(linked, b, a);
  }
  const all = [...linked.keys()].sort((a, b) => a - b);
  let n = 0;
  let hits = 0;
  for (const a of all) {
    const la = [...linked.get(a)!].filter((x) => x > a).sort((x, y) => x - y);
    for (let i = 0; i < la.length; i++) {
      for (let j = i + 1; j < la.length; j++) {
        const b = la[i];
        const c = la[j];
        if (!linked.get(b)!.has(c)) continue;
        n++;
        // A circle has everyone ahead of exactly one.
        const wins = (p: number, q: number, r: number) => (beats.get(p)?.has(q) ? 1 : 0) + (beats.get(p)?.has(r) ? 1 : 0);
        if (!(wins(a, b, c) === 1 && wins(b, a, c) === 1 && wins(c, a, b) === 1)) hits++;
      }
    }
  }
  return { n, hits };
}

/**
 * Is there an order in who hits whom? `inLine`: threes in line; `lasting`: a pair's direction in one period of
 * `periodTicks` foretells the next. The coin null redraws which of the two gave each blow; the totals null keeps how many
 * blows each gave and each received in every period and shuffles who gave them to whom, so "some hit a lot, some are hit a
 * lot" stays and "who hits whom" goes. An order is claimed only when both signs exceed both nulls.
 */
export function peckingOrder(blows: readonly Blow[], periodTicks: number, draws = 1000, seed = 1): Pecking {
  const N = blows.length;
  const by = Float64Array.from(blows, (b) => b.by);
  const to = Float64Array.from(blows, (b) => b.to);
  const period = Int32Array.from(blows, (b) => Math.floor(b.tick / periodTicks));
  const periods = [...new Set(period)].sort((a, b) => a - b);
  const signs = (B: ArrayLike<number>, T: ArrayLike<number>) => {
    const l = line(ahead(B, T, () => true));
    let n = 0;
    let hits = 0;
    let last: Map<string, number> | null = null;
    let lastPeriod = Number.NaN;
    for (const p of periods) {
      const now = ahead(B, T, (i) => period[i] === p);
      if (last !== null && p === lastPeriod + 1) {
        for (const [k, v] of now) {
          const w = last.get(k);
          if (w === undefined) continue;
          n++;
          if (w > 0 === v > 0) hits++;
        }
      }
      last = now;
      lastPeriod = p;
    }
    return { line: l, last: { n, hits } };
  };
  const real = signs(by, to);
  const u = seededUniform(seed);
  const shareOf = (x: { n: number; hits: number }) => (x.n > 0 ? x.hits / x.n : Number.NaN);
  const nulls = { coin: { line: [] as number[], last: [] as number[] }, totals: { line: [] as number[], last: [] as number[] } };
  const byPeriod = periods.map((p) => Array.from(period.keys()).filter((i) => period[i] === p));
  for (let d = 0; d < draws; d++) {
    const B = by.slice();
    const T = to.slice();
    for (let i = 0; i < N; i++) if (u() < 0.5) [B[i], T[i]] = [T[i], B[i]];
    const c = signs(B, T);
    nulls.coin.line.push(shareOf(c.line));
    nulls.coin.last.push(shareOf(c.last));
    const S = to.slice();
    for (const own of byPeriod) {
      for (let i = own.length - 1; i > 0; i--) {
        const j = Math.floor(u() * (i + 1));
        [S[own[i]], S[own[j]]] = [S[own[j]], S[own[i]]];
      }
      // No one hits themselves: swap such a blow's target with another's where neither then does.
      for (const i of own) {
        for (let t = 0; t < 50 && S[i] === by[i]; t++) {
          const j = own[Math.floor(u() * own.length)];
          if (S[j] !== by[i] && S[i] !== by[j]) [S[i], S[j]] = [S[j], S[i]];
        }
      }
    }
    const q = signs(by, S);
    nulls.totals.line.push(shareOf(q.line));
    nulls.totals.last.push(shareOf(q.last));
  }
  const sign = (r: { n: number; hits: number }, coin: number[], totals: number[]): Sign => {
    const share = shareOf(r);
    const over = (l: number[]) => {
      const ok = l.filter((x) => !Number.isNaN(x));
      return { mean: ok.length > 0 ? ok.reduce((a, b) => a + b, 0) / ok.length : Number.NaN, p: r.n > 0 ? (1 + ok.filter((x) => x >= share - 1e-12).length) / (1 + ok.length) : 1 };
    };
    const c = over(coin);
    const t = over(totals);
    return { n: r.n, share, coin: c.mean, pCoin: c.p, totals: t.mean, pTotals: t.p };
  };
  return {
    blows: N,
    pairs: ahead(by, to, () => true).size,
    inLine: sign(real.line, nulls.coin.line, nulls.totals.line),
    lasting: sign(real.last, nulls.coin.last, nulls.totals.last),
  };
}
