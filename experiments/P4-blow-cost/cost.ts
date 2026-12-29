// Step 4.6c2: what would make a blow cost the striker? A pilot by script (docs/ROADMAP.md 4.6c2; Q33; preregistration.md,
// committed before any run). Nothing in src/ changes. Each arm is a change to minds, tried here only, between the
// predictor and the choice, the way experiments/E0-what-holds-people's `milkOnly` tries one:
//
//   (a) `answer`      for an hour after a blow lands on a body, awake and choosing, a strike at whoever landed it gains
//                     `answer` on its innate term (pain-elicited fighting: Ulrich & Azrin 1962; Azrin et al. 1964;
//                     Hutchinson, Renfrew & Young 1971). A strike at a person is offered only to a hand that holds
//                     something (src/sim/mind/choice.ts), so "holding something" is the candidate's own condition.
//   (b) `reluctance`  every strike at a person (not one heard of) loses `reluctance` on its innate term.
//   (c) `needWithoutSeparation`  the unmet need that weighs the bonus for uncertainty (DESIGN.md §4.15.1) is read over
//                     every channel but separation (§4.15.8 left whether separation counts to Phase 4).
//
// In every arm, the arm "as built" included, it also reads what each choice that holds a strike at a person predicted
// that strike would bring the striker's pain, by year, so it can be seen whether strikers come to expect pain of striking.
// It draws nothing from the simulation's streams and writes only the innate terms of the choice in hand; with every
// arm's numbers at 0 it is a pass-through (as built, the run's hash must equal the ladder's).

import { ticksPerYear } from '../../src/sim/core/clock.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { Act } from '../../src/sim/mind/acts.ts';
import { unmetNeed } from '../../src/sim/mind/choice.ts';
import type { Candidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { LEDGER, LEDGER_COLUMNS } from '../../src/sim/mind/ledger.ts';

export interface Arm {
  answer: number;
  reluctance: number;
  needWithoutSeparation: boolean;
}
export const BUILT: Arm = { answer: 0, reluctance: 0, needWithoutSeparation: false };

/** Per year after the copy opened: what the arm did and what strikes at persons were predicted to bring. */
export const COUNTS = [
  'choices', 'withStrike', 'strikeCands', 'painSum', 'painOver01', 'painOver05',
  'hitsFelt', 'answerChoices', 'answerCands', 'reluctanceCands', 'needLowered', 'needSum', 'needWithoutSum', 'separationTop',
] as const;
const K = Object.fromEntries(COUNTS.map((k, i) => [k, i])) as Record<(typeof COUNTS)[number], number>;
const NK = COUNTS.length;

export interface Cost {
  wrap(memory: Memory): Memory;
  result(): { fields: readonly string[]; counts: number[]; bins: number };
}

export function createCost(sim: Sim, arm: Arm, bins: number): Cost {
  const { state, config } = sim;
  const agents = state.agents;
  const L = LEDGER.entries;
  const hour = config.time.ticksPerDay / 24;
  const perYear = ticksPerYear(config);
  const tick0 = state.tick;
  const counts = new Float64Array(bins * NK);
  const binOf = () => Math.min(bins - 1, Math.floor((state.tick - tick0) / perYear)) * NK;

  // ---- blows felt: who last landed one on whom, read from each ledger's harm (§5.10.6) once a tick
  let snapHarm = new Float32Array(0);
  let snapId = new Uint32Array(0);
  let hitTick = new Float64Array(0);
  let hitId = new Uint32Array(0);
  function scan(): void {
    const harm = agents.column<Float32Array>(LEDGER_COLUMNS.ledHarm.name).data;
    const ids = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
    const n = agents.highWater * L;
    if (snapHarm.length < n) {
      const grow = <T extends Float32Array | Uint32Array | Float64Array>(a: T, make: (k: number) => T): T => {
        const b = make(n);
        b.set(a);
        return b;
      };
      snapHarm = grow(snapHarm, (k) => new Float32Array(k));
      snapId = grow(snapId, (k) => new Uint32Array(k));
      hitTick = grow(hitTick, (k) => new Float64Array(k).fill(-1e9));
      hitId = grow(hitId, (k) => new Uint32Array(k));
    }
    const tick = state.tick;
    let felt = 0;
    for (let e = 0; e < n; e++) {
      const id = ids[e];
      const h = harm[e];
      // A new person in an entry starts at no harm (entryFor), so harm there now is a blow just landed.
      if (id !== 0 && (id !== snapId[e] ? h > 0 : h > snapHarm[e])) {
        hitTick[e] = tick;
        hitId[e] = id;
        felt++;
      }
      snapHarm[e] = h;
      snapId[e] = id;
    }
    counts[binOf() + K.hitsFelt] += felt;
  }
  /** Did the person with id `id` land a blow agent `slot` felt within the last hour? */
  function struckBy(slot: number, id: number): boolean {
    const ids = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
    for (let e = slot * L; e < (slot + 1) * L && e < hitId.length; e++) {
      if (ids[e] === id) return hitId[e] === id && state.tick - hitTick[e] < hour;
    }
    return false;
  }

  // ---- the choice in hand
  const isStrikePerson = (c: Candidates, i: number) => c.act[i] === Act.STRIKE && c.source[i] === PerceptSource.AGENT && c.heard[i] !== 1;
  let active = false;
  let pSlot = -1;
  let pCands: Candidates | null = null;
  let counted = -1;
  let needCur = 0;
  const drives = new Float64Array(CHANNELS);
  const MOST = 160;
  const pred = new Float64Array(MOST * CHANNELS);
  const spread = new Float64Array(MOST);

  /** The unmet need over every channel but separation (choice.ts's unmetNeed, one channel left out). */
  function needWithout(n: number): number {
    let most = 0;
    for (let ch = 0; ch < CHANNELS; ch++) {
      if (ch === Channel.SEPARATION) continue;
      let relief = 0;
      for (let i = 0; i < n; i++) {
        const fall = -pred[i * CHANNELS + ch];
        if (fall > relief) relief = fall;
      }
      if (relief > drives[ch]) relief = drives[ch];
      const left = drives[ch] - relief;
      if (left > most) most = left;
    }
    return most;
  }

  /** Every prediction of the choice is in: read the strikes, and (c) reweigh the bonus through the innate terms. */
  function predicted(): void {
    const c = pCands!;
    const n = c.n;
    const b = binOf();
    counts[b + K.choices] += 1;
    let any = 0;
    for (let i = 0; i < n; i++) {
      if (!isStrikePerson(c, i)) continue;
      any = 1;
      const p = pred[i * CHANNELS + Channel.PAIN];
      counts[b + K.strikeCands] += 1;
      counts[b + K.painSum] += p;
      if (p >= 0.01) counts[b + K.painOver01] += 1;
      if (p >= 0.05) counts[b + K.painOver05] += 1;
    }
    counts[b + K.withStrike] += any;
    if (arm.needWithoutSeparation && needCur > 0) {
      const N = unmetNeed(drives, 0, pred, n);
      const N2 = needWithout(n);
      counts[b + K.needSum] += N;
      counts[b + K.needWithoutSum] += N2;
      if (N2 < N) {
        counts[b + K.needLowered] += 1;
        // The bonus is (curiosity + needCuriosity × N) × spread in choose(); this leaves (curiosity + needCuriosity × N2) × spread.
        const d = needCur * (N2 - N);
        for (let i = 0; i < n; i++) c.innate[i] += d * spread[i];
      }
      let top = 0;
      for (let ch = 1; ch < CHANNELS; ch++) if (drives[ch] > drives[top]) top = ch;
      if (top === Channel.SEPARATION) counts[b + K.separationTop] += 1;
    }
  }

  function wrap(inner: Memory): Memory {
    const own = Object.create(inner) as Memory;
    own.refresh = () => {
      active = false;
      inner.refresh();
      scan();
    };
    own.learn = (slot: number, look: Percepts, d: Float64Array, offset: number, gutPain?: number) => {
      active = false;
      inner.learn(slot, look, d, offset, gutPain);
    };
    own.recall = (slot: number, look: Percepts, cands: Candidates, d: Float64Array, offset: number) => {
      active = false;
      inner.recall(slot, look, cands, d, offset);
      const b = binOf();
      if (arm.answer > 0) {
        let offered = 0;
        for (let i = 0; i < cands.n; i++) {
          if (!isStrikePerson(cands, i) || !struckBy(slot, cands.ref[i])) continue;
          cands.innate[i] += arm.answer;
          offered++;
        }
        counts[b + K.answerCands] += offered;
        if (offered > 0) counts[b + K.answerChoices] += 1;
      }
      if (arm.reluctance > 0) {
        for (let i = 0; i < cands.n; i++) {
          if (!isStrikePerson(cands, i)) continue;
          cands.innate[i] -= arm.reluctance;
          counts[b + K.reluctanceCands] += 1;
        }
      }
      active = true;
      pSlot = slot;
      pCands = cands;
      for (let ch = 0; ch < CHANNELS; ch++) drives[ch] = d[offset + ch];
      counted = -1;
    };
    own.begin = (slot: number, look: Percepts) => {
      inner.begin(slot, look);
      if (!active || slot !== pSlot) return;
      needCur = inner.dials.needCuriosity;
      counted = 0;
      if (pCands!.n === 0) {
        active = false;
        predicted();
      }
    };
    own.predict = (c: number, act: number, distM: number, out: Float64Array, there?: number, credence?: number) => {
      inner.predict(c, act, distM, out, there, credence);
      if (!active || counted < 0) return;
      if (counted >= MOST) throw new Error('cost: more predictions than room');
      for (let ch = 0; ch < CHANNELS; ch++) pred[counted * CHANNELS + ch] = out[ch];
      spread[counted] = Math.sqrt(out[CHANNELS] > 0 ? out[CHANNELS] : 0);
      counted++;
      if (counted === pCands!.n) {
        active = false;
        predicted();
      }
    };
    return own;
  }

  return { wrap, result: () => ({ fields: COUNTS, counts: Array.from(counts, (x) => Number(x.toPrecision(10))), bins }) };
}
