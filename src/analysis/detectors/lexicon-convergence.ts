// D5, lexicon convergence (docs/DESIGN.md §8.2, §6.8.13; 5.5): per token, whether the minds that understand it
// read it alike more often than chance. A token is a 32-bit id first made up by one speaker (§6.8.3); others come
// to hold it only by hearing it (§6.8.6). The statistic is, over every pair of living minds that both understand
// the same token, how many give it the same meaning. The shuffled-token null keeps who understands which tokens
// and how often each meaning is read, and shuffles the meanings among all readings of a run: agreement above it is
// agreement carried by the token, not by what minds commonly mean by anything (D-123).

import type { SimView } from '../../sim/readonly.ts';
import { LEXICON_COLUMNS, SIGNALS, lexiconMeaning } from '../../sim/readonly.ts';
import { seededUniform } from './permutation.ts';

/** One living mind's reading of one token it understands: its holder's id, the token and the cue it means. */
export interface Reading {
  readonly holder: number;
  readonly token: number;
  readonly meaning: number;
}

/** Every token each living person understands at this moment, read by the rule minds use (`lexiconMeaning`, §6.8.5). */
export function lexiconReadings(view: SimView): Reading[] {
  const agents = view.agents;
  const out: Reading[] = [];
  if (!agents.hasColumn(LEXICON_COLUMNS.lexTok.name)) return out;
  const alive = agents.column('alive');
  const sex = agents.column('sex');
  const id = agents.column('id');
  const tok = agents.column(LEXICON_COLUMNS.lexTok.name);
  const ref = agents.column(LEXICON_COLUMNS.lexRef.name);
  const w = agents.column(LEXICON_COLUMNS.lexW.name);
  const L = SIGNALS.lexicon;
  for (let slot = 0; slot < agents.highWater; slot++) {
    if (alive[slot] !== 1 || sex[slot] === 0) continue;
    const base = slot * L;
    const seen = new Set<number>();
    for (let e = base; e < base + L; e++) {
      const t = tok[e];
      if (t === 0 || seen.has(t)) continue;
      seen.add(t);
      const m = lexiconMeaning(tok, ref, w, base, t);
      if (m !== 0) out.push({ holder: id[slot], token: t, meaning: m });
    }
  }
  return out;
}

export interface Convergence {
  /** Readings given, tokens understood by two or more minds, and pairs of such minds. */
  readonly readings: number;
  readonly sharedTokens: number;
  readonly pairs: number;
  /** Pairs that read their token alike, and the share. */
  readonly alike: number;
  readonly agreement: number;
  /** The mean of `alike` under the shuffled-token null, and alike − that. */
  readonly expected: number;
  readonly statistic: number;
  /** One-sided: the share of shuffles with at least as many pairs alike, counting the observed (Phipson & Smyth 2010). */
  readonly p: number;
  readonly draws: number;
}

/**
 * D5 over one or more runs (`groups`, one array of readings each; each shuffled within itself). With no pair, p is 1.
 */
export function lexiconConvergence(groups: readonly (readonly Reading[])[], draws = 10_000, seed = 1): Convergence {
  // Per group: the readings' meanings, and the pairs (indices into them) that share a token.
  const prepared = groups.map((readings) => {
    const byToken = new Map<number, number[]>();
    readings.forEach((r, i) => {
      const list = byToken.get(r.token);
      if (list) list.push(i);
      else byToken.set(r.token, [i]);
    });
    const a: number[] = [];
    const b: number[] = [];
    let shared = 0;
    for (const list of byToken.values()) {
      if (list.length < 2) continue;
      shared += 1;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        a.push(list[i]);
        b.push(list[j]);
      }
    }
    return { meanings: readings.map((r) => r.meaning), a, b, shared };
  });
  const alikeOf = (meanings: readonly number[], a: readonly number[], b: readonly number[]): number => {
    let n = 0;
    for (let k = 0; k < a.length; k++) if (meanings[a[k]] === meanings[b[k]]) n++;
    return n;
  };
  let readings = 0;
  let sharedTokens = 0;
  let pairs = 0;
  let alike = 0;
  for (const g of prepared) {
    readings += g.meanings.length;
    sharedTokens += g.shared;
    pairs += g.a.length;
    alike += alikeOf(g.meanings, g.a, g.b);
  }
  if (pairs === 0) return { readings, sharedTokens, pairs, alike, agreement: 0, expected: 0, statistic: 0, p: 1, draws: 0 };
  const rand = seededUniform(seed);
  let atLeast = 0;
  let sum = 0;
  for (let d = 0; d < draws; d++) {
    let total = 0;
    for (const g of prepared) {
      if (g.a.length === 0) continue;
      const m = g.meanings.slice();
      for (let i = m.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const t = m[i];
        m[i] = m[j];
        m[j] = t;
      }
      total += alikeOf(m, g.a, g.b);
    }
    sum += total;
    if (total >= alike) atLeast++;
  }
  const expected = sum / draws;
  return { readings, sharedTokens, pairs, alike, agreement: alike / pairs, expected, statistic: alike - expected, p: (1 + atLeast) / (1 + draws), draws };
}
