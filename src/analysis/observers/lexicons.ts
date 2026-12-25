// What the living hold in their lexicons at the moment of sampling (docs/DESIGN.md §6.8.5, 5.3): entries held,
// tokens held, tokens that mean something to their holder by the rule minds use (§6.8.5), and, for tokens that
// mean something to two or more of the living, how many pairs of such holders read them alike. A description,
// not a detector: lexicon convergence (D5, §8.2) is 5.5's preregistered check, against a shuffled-token null.

import type { Measurements, Observer } from '../observer.ts';
import { LEXICON_COLUMNS, SIGNALS, lexiconMeaning } from '../../sim/readonly.ts';

export const lexicons: Observer = {
  name: 'lexicons',
  observe(view): Measurements {
    const agents = view.agents;
    if (!agents.hasColumn(LEXICON_COLUMNS.lexTok.name)) return {};
    const alive = agents.column('alive');
    const sex = agents.column('sex');
    const tok = agents.column(LEXICON_COLUMNS.lexTok.name);
    const ref = agents.column(LEXICON_COLUMNS.lexRef.name);
    const w = agents.column(LEXICON_COLUMNS.lexW.name);
    const L = SIGNALS.lexicon;
    let minds = 0;
    let holders = 0;
    let entries = 0;
    let tokens = 0;
    let understood = 0;
    // token → the meanings its holders give it (one per holder that understands it).
    const readings = new Map<number, number[]>();
    for (let slot = 0; slot < agents.highWater; slot++) {
      if (alive[slot] !== 1 || sex[slot] === 0) continue;
      minds += 1;
      const base = slot * L;
      const seen = new Set<number>();
      for (let e = base; e < base + L; e++) {
        const t = tok[e];
        if (t === 0) continue;
        entries += 1;
        if (seen.has(t)) continue;
        seen.add(t);
        const m = lexiconMeaning(tok, ref, w, base, t);
        if (m === 0) continue;
        understood += 1;
        const list = readings.get(t);
        if (list) list.push(m);
        else readings.set(t, [m]);
      }
      if (seen.size > 0) holders += 1;
      tokens += seen.size;
    }
    let shared = 0;
    let pairs = 0;
    let alike = 0;
    for (const list of readings.values()) {
      if (list.length < 2) continue;
      shared += 1;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          pairs += 1;
          if (list[i] === list[j]) alike += 1;
        }
      }
    }
    const out: Measurements = { minds, holders, entries, tokens, understood, sharedTokens: shared, understoodPairs: pairs, pairsAlike: alike };
    if (minds > 0) out.meanEntries = entries / minds;
    return out;
  },
};
