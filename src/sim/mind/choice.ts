// Choosing (docs/DESIGN.md §4.7.10, §4.9.5, §4.10.5): the candidates physics allows, each valued by the
// change in the drive channels its predictions say it brings, weighed by the drives as they are now, and
// a softmax over them. Predictions come through one interface: the blank predictor has learned nothing,
// so every candidate is valued alike (the random-policy baseline); memory (3.4) is the real one.

import { exp } from '../core/dmath.ts';
import { nextFloat } from '../core/rng.ts';
import { ACTS, Act } from './acts.ts';
import { CHANNELS, Channel } from './interoception.ts';
import { ClassKind, CueKind, classKind, cue, cueKind, cuePayload, SELF_CUE } from './cues.ts';
import { Looks, Motion, PerceptSource } from './perception.ts';
import type { Percepts } from './perception.ts';

export const CHOICE = {
  /** Percepts considered, nearest first, and the most of them that may be persons [provisional]. */
  percepts: 24,
  persons: 4,
  /**
   * Most candidates (§4.9.5; 128 since 4.3, so four persons' acts never push things out, §5.8.8; 136 since
   * side work 10, when plants and carcasses also offer gathering a portion and held portions offer eating, §5.9.6;
   * 140 since 4.3's last act, mate on each of four persons, §5.13.6; 149 since 4.4b, suckling at and lifting each
   * of four persons and setting down the one carried, §5.15.3; 153 since 5.2, signal at each of four, §6.8.1; 156 since
   * 4.4l, the spot each of three persons was last perceived, §5.18.2).
   */
  most: 156,
  /** The choosing dials of a mind with no genome, and of the blank predictor (§4.7.10's toy values; 3.4 puts them on the genome) [provisional]. */
  curiosity: 0.3,
  explorationTemperature: 0.01,
  riskTolerance: 0,
  /** 3.7c's dials at their neutral 0 (§4.15.3): a mind with no genome, and the blank predictor, are unchanged by them. */
  needCuriosity: 0,
  restlessness: 0,
  /** Prior variance of a key no experience has touched (§4.7.6). */
  priorVariance: 0.04,
} as const;
const K = CHOICE;

/** What a predictor writes: the predicted change in each channel, then v and σ²_pain. */
export const PREDICTION_LENGTH = CHANNELS + 2;

/** The dials a choice reads (§4.7.10, §4.10.6, §4.15.3). */
export interface ChoiceDials {
  curiosity: number;
  explorationTemperature: number;
  riskTolerance: number;
  /** Weight on the unmet need in the bonus for uncertainty (§4.15.1). */
  needCuriosity: number;
  /** Share of the more pressing intake drive's cost a walk on a heading is worth (§4.15.2). */
  restlessness: number;
}
export const DEFAULT_CHOICE_DIALS: Readonly<ChoiceDials> = Object.freeze({
  curiosity: K.curiosity,
  explorationTemperature: K.explorationTemperature,
  riskTolerance: K.riskTolerance,
  needCuriosity: K.needCuriosity,
  restlessness: K.restlessness,
});

/** Where a mind's predictions come from (§4.7.5–§4.7.9, §4.10). */
export interface Predictor {
  /** Fetch whatever it reads afresh: once a tick, before any agent decides. */
  refresh?(): void;
  /**
   * Learn from agent `slot`'s act that just ended, before it chooses again (§4.10.2), with the drives now
   * and the part of pain the gut adds now (§4.13.1; 0 if not given).
   */
  learn?(slot: number, look: Percepts, drives: Float64Array, offset: number, gutPain?: number): void;
  /** Add remembered things to the candidates, by their worth to drives `drives` (from `offset`) (§4.10.4). */
  recall?(slot: number, look: Percepts, cands: Candidates, drives: Float64Array, offset: number): void;
  /**
   * Agent `slot` saw an injury of pain `pain` appear on a person it attended while that person did act `act`
   * to what it saw as cue `c`, at copying weight `weight` (§5.14.3): move only the pain it predicts for that
   * act on that cue, and only up. Returns true if it moved. Absent: nothing is learned by watching.
   */
  observe?(slot: number, c: number, act: number, pain: number, weight: number): boolean;
  /**
   * Agent `slot`'s record of most worth in its episodic buffer (§6.8.3): when its |worth| reaches the least worth
   * remembered, writes its act kind, its target's cue, its place's cue and the cue of its first hidden-cause node
   * if still held (0 for none) into `out[0..3]` and returns true; false when nothing is worth saying. Absent: a mind
   * with nothing to say (the blank predictor).
   */
  recallEpisode?(slot: number, out: Uint32Array): boolean;
  /**
   * What is active for agent `slot` now and just before (§6.8.6), the candidates for what a heard token refers to
   * when nothing was pointed at with it: the cues of its active hidden-cause nodes in `look` (two at most), its
   * salient percepts (two at most), then the target and place of each of its `records` newest episodic records,
   * newest first, written into `out` as they are; returns how many. Absent: none of these are candidates.
   */
  hearingContext?(slot: number, look: Percepts, records: number, out: Uint32Array): number;
  /** Agent `slot`'s `learningRate`, read without changing the dials of the agent last begun (§6.8.6). Absent: the toy's. */
  learningRateOf?(slot: number): number;
  /**
   * Things heard of (§6.8.7): the tell count the thing of association key `key` (a class and an act) at place `place`
   * would have once the person with id `teller` tells agent `slot` of it (1 if not held as heard; one more if `teller`
   * is not the last who told it); and `hear`, which enters it in place memory or updates it with that count and
   * credence (returns 1 entered, 2 told again, 0 no room). Absent: nothing heard is kept.
   */
  tellCount?(slot: number, place: number, key: number, teller: number): number;
  hear?(slot: number, place: number, key: number, teller: number, count: number, credence: number, tick: number): number;
  /** After `learn`: [0] −1 if no walk to a thing heard of was checked, 0 a miss, 1 a hit; [1] the teller's id (§6.8.7). */
  readonly heardCheck?: Float64Array;
  /** A choice is about to be valued by agent `slot`, in the context of this look. */
  begin(slot: number, look: Percepts): void;
  /**
   * Predict for act `act` on cue `c` (with the trip of `distM`; `there`, a place cue, if the thing is
   * remembered elsewhere): changes in `out[0..7]`, v in `out[8]`, σ²_pain in `out[9]`. For a thing heard of
   * (§6.8.7), `credence` q (below 1) scales what the act on the thing itself is predicted to bring, now and later.
   */
  predict(c: number, act: number, distM: number, out: Float64Array, there?: number, credence?: number): void;
  /** The choosing dials of the agent last begun; the defaults if absent. */
  readonly dials?: ChoiceDials;
}

/** A predictor that has learned nothing (3.3): no change expected, prior uncertainty everywhere. */
export const BLANK_PREDICTOR: Predictor = {
  begin() {},
  predict(_c, _act, _distM, out) {
    for (let ch = 0; ch < CHANNELS; ch++) out[ch] = 0;
    out[CHANNELS] = K.priorVariance;
    out[CHANNELS + 1] = 0;
  },
};

/** Value of a predicted outcome for drives `d` (from `offset`), §4.7.10. */
export function valueOf(d: Float64Array, offset: number, p: Float64Array, curiosity: number, riskTolerance: number): number {
  let v = 0;
  for (let ch = 0; ch < CHANNELS; ch++) {
    const now = d[offset + ch];
    let next = now + p[ch];
    if (next < 0) next = 0;
    else if (next > 1) next = 1;
    v += now * now - next * next;
  }
  const variance = p[CHANNELS] > 0 ? p[CHANNELS] : 0;
  return v - (1 - riskTolerance) * p[CHANNELS + 1] + curiosity * Math.sqrt(variance);
}

/** The candidates of one choice. */
export class Candidates {
  n = 0;
  readonly act = new Uint8Array(K.most);
  readonly cue = new Uint32Array(K.most);
  readonly source = new Uint8Array(K.most);
  readonly ref = new Float64Array(K.most);
  readonly x = new Float64Array(K.most);
  readonly y = new Float64Array(K.most);
  readonly dist = new Float64Array(K.most);
  /** For a remembered thing, the place cue where it was (§4.10.4); 0 for what is seen. */
  readonly place = new Uint32Array(K.most);
  /** For an act on a person (§5.8): give's index among the things held, take's hand of the person; else 0. */
  readonly hand = new Uint8Array(K.most);
  readonly value = new Float64Array(K.most);
  /** √v of each candidate's prediction, the spread the bonus for uncertainty weighs (§4.15.1). */
  readonly spread = new Float64Array(K.most);
  /** Each candidate's predicted changes, CHANNELS a candidate (§4.15.1's unmet need reads them). */
  readonly predicted = new Float64Array(K.most * CHANNELS);
  /**
   * A term the body adds to a candidate's value whatever was learned: 0 but for mate on a person the chooser
   * was reared beside, which `coRearedMateAversion` lowers (§5.13.5), and mate on a person seen as the other
   * sex, which `otherSexBias` raises (§5.16.2), and, for a young chooser, consume on a person within 0.4 m, which
   * `sucklingPull` raises (§5.17.1), and consume on water or food in sight within 0.4 m, which `swallowingPull` raises in
   * thirst or hunger (§4.21.2). Set after `gatherCandidates`.
   */
  readonly innate = new Float64Array(K.most);
  /**
   * A thing heard of (§6.8.7): 1, with `cred` its credence q, `act` and `cue` the act and class heard of (what it is
   * valued as), `place` the place heard of, `ref` its association key and the position the place's centre; chosen,
   * it is a walk to the place. 0 and a credence of 1 for every other candidate. Set after `add`.
   */
  readonly heard = new Uint8Array(K.most);
  readonly cred = new Float64Array(K.most);

  add(act: number, c: number, source: number, ref: number, x: number, y: number, dist: number, place = 0, hand = 0): void {
    if (this.n >= K.most) return;
    const i = this.n++;
    this.innate[i] = 0;
    this.heard[i] = 0;
    this.cred[i] = 1;
    this.hand[i] = hand;
    this.act[i] = act;
    this.cue[i] = c;
    this.source[i] = source;
    this.ref[i] = ref;
    this.x[i] = x;
    this.y[i] = y;
    this.dist[i] = dist;
    this.place[i] = place;
  }
}

/**
 * Fill `out` with what physics allows (§4.9.5): the nearest percepts with their acts, the held objects'
 * acts, rest, sleep and explore. `heldIds` and `heldCues` are the objects in hand and how they look. Since
 * 4.3 a person seen also offers touch, follow and attend, strike when something is held, give for each
 * thing held, and take for each of its hands the look saw holding something (§5.8.8). Since side work 10 a
 * plant or a carcass also offers gathering a portion (pick up) into a free hand, a portion lying offers
 * eating and picking up, and each portion held offers eating (§5.9.6). Since 4.3's last act, when `mates`
 * (the chooser's own body is 18 or older, §5.13.4), a person seen at an adult's size offers mate (§5.13.3).
 * Since 4.4b (§5.15), when `suckles` (the chooser's body is under weaning age) a person seen offers consume;
 * when `lifts` (the chooser neither carries nor is carried) a person seen under 35 kg offers pick up into a
 * free hand; and `carried`, the id of the person the chooser carries (0 for none), takes a hand and offers
 * drop. Since 5.2, when `says` (the chooser has something to say, §6.8.3), a person the look names and does not
 * see asleep offers signal (§6.8.1).
 */
export function gatherCandidates(
  look: Percepts,
  heldIds: Float64Array,
  heldCues: Uint32Array,
  heldN: number,
  order: Int32Array,
  out: Candidates,
  mates = false,
  suckles = false,
  lifts = false,
  carried = 0,
  says = false,
): void {
  out.n = 0;
  // Hands free for things: a person carried takes one (§5.15.2).
  const free = ACTS.hands - heldN - (carried !== 0 ? 1 : 0);
  // The nearest percepts first (insertion sort of their indices by distance, ties by index).
  const n = look.n;
  for (let i = 0; i < n; i++) {
    let j = i;
    while (j > 0 && look.dist[order[j - 1]] > look.dist[i]) {
      order[j] = order[j - 1];
      j--;
    }
    order[j] = i;
  }
  let taken = 0;
  let persons = 0;
  for (let q = 0; q < n && taken < K.percepts; q++) {
    const i = order[q];
    const c = look.cue[i];
    const src = look.source[i];
    const x = look.x[i];
    const y = look.y[i];
    const d = look.dist[i];
    const ref = look.ref[i];
    const ck = cueKind(c);
    const kind = ck === CueKind.CLASS ? classKind(cuePayload(c)) : ck === CueKind.INDIVIDUAL ? ClassKind.FIGURE : 0;
    if (kind === 0) continue;
    if (kind === ClassKind.FIGURE) {
      if (persons >= K.persons) continue;
      persons++;
    }
    taken++;
    switch (kind) {
      case ClassKind.PLANT:
      case ClassKind.CARCASS:
      case ClassKind.FOOD:
        // Eaten where it is, or (a free hand) a portion gathered from it or the portion lying taken up (§5.9.6).
        out.add(Act.CONSUME, c, src, ref, x, y, d);
        if (free > 0) out.add(Act.PICK_UP, c, src, ref, x, y, d);
        break;
      case ClassKind.WATER:
        out.add(Act.CONSUME, c, src, ref, x, y, d);
        break;
      case ClassKind.STONE:
      case ClassKind.WOOD:
      case ClassKind.HIDE:
        // A thing can be taken up only into a free hand (3.4: offered with both hands full, it could only fail).
        if (free > 0) out.add(Act.PICK_UP, c, src, ref, x, y, d);
        if (src === PerceptSource.OBJECT && heldN > 0) out.add(Act.STRIKE, c, src, ref, x, y, d);
        break;
      case ClassKind.ANIMAL:
        // A deer, aurochs, wolf or big cat can be struck with something held (§2.17).
        if (src === PerceptSource.ANIMAL && heldN > 0) out.add(Act.STRIKE, c, src, ref, x, y, d);
        break;
      case ClassKind.FIGURE:
        // A person (§5.8): named or a shape, it can be touched, followed and watched, struck with something
        // held, given each thing held, and have taken what the look saw in its hands.
        if (src !== PerceptSource.AGENT) break;
        out.add(Act.TOUCH, c, src, ref, x, y, d);
        out.add(Act.FOLLOW, c, src, ref, x, y, d);
        out.add(Act.ATTEND, c, src, ref, x, y, d);
        if (heldN > 0) out.add(Act.STRIKE, c, src, ref, x, y, d);
        for (let h = 0; h < heldN; h++) out.add(Act.GIVE, c, src, ref, x, y, d, 0, h);
        for (let h = 0; h < ACTS.hands; h++) if (look.holding[2 * i + h] !== 0) out.add(Act.TAKE, c, src, ref, x, y, d, 0, h);
        if (mates && (look.looks[i] & (Looks.SIZE_SMALL | Looks.SIZE_MID)) === 0) out.add(Act.MATE, c, src, ref, x, y, d);
        // A young body suckles at a person; a small person can be lifted into a free hand's arm (§5.15).
        if (suckles) out.add(Act.CONSUME, c, src, ref, x, y, d);
        if (lifts && free > 0 && ref !== carried && (look.looks[i] & (Looks.SIZE_SMALL | Looks.SIZE_MID)) !== 0) out.add(Act.PICK_UP, c, src, ref, x, y, d);
        // A person named and not seen asleep can be signalled at, when there is something to say (§6.8.1).
        if (says && ck === CueKind.INDIVIDUAL && look.motion[i] !== Motion.ASLEEP) out.add(Act.SIGNAL, c, src, ref, x, y, d);
        break;
      default:
        break;
    }
    out.add(Act.APPROACH, c, src, ref, x, y, d);
    out.add(Act.AVOID, c, src, ref, x, y, d);
  }
  for (let h = 0; h < heldN; h++) {
    const hc = heldCues[h];
    // A portion of food held can be eaten where the body is (§5.9.3).
    if (cueKind(hc) === CueKind.CLASS && classKind(cuePayload(hc)) === ClassKind.FOOD) out.add(Act.CONSUME, hc, PerceptSource.OBJECT, heldIds[h], 0, 0, 0);
    out.add(Act.DROP, hc, PerceptSource.OBJECT, heldIds[h], 0, 0, 0);
  }
  if (heldN >= 2) out.add(Act.MANIPULATE, heldCues[0], PerceptSource.OBJECT, heldIds[0], 0, 0, 0);
  // The person carried can be set down where the body stands (§5.15.2).
  if (carried !== 0) out.add(Act.DROP, cue(CueKind.INDIVIDUAL, carried), PerceptSource.AGENT, carried, 0, 0, 0);
  out.add(Act.REST, SELF_CUE, 0, 0, 0, 0, 0);
  out.add(Act.SLEEP, SELF_CUE, 0, 0, 0, 0, 0);
  out.add(Act.EXPLORE, SELF_CUE, 0, 0, 0, 0, 0);
}

/**
 * The unmet need (§4.15.1): for each channel, the most any candidate is predicted to relieve it (at most
 * the drive), and of what is left the largest. `pred` holds each candidate's predicted changes, CHANNELS a
 * candidate.
 */
export function unmetNeed(d: Float64Array, offset: number, pred: Float64Array, n: number): number {
  let most = 0;
  for (let ch = 0; ch < CHANNELS; ch++) {
    const drive = d[offset + ch];
    let relief = 0;
    for (let i = 0; i < n; i++) {
      const fall = -pred[i * CHANNELS + ch];
      if (fall > relief) relief = fall;
    }
    if (relief > drive) relief = drive;
    const left = drive - relief;
    if (left > most) most = left;
  }
  return most;
}

/** What restlessness adds to a walk on a heading (§4.15.2): r × the more pressing intake drive, squared. */
export function restlessWorth(d: Float64Array, offset: number, restlessness: number): number {
  const h = d[offset + Channel.HUNGER];
  const t = d[offset + Channel.THIRST];
  const m = h > t ? h : t;
  return restlessness * m * m;
}

/**
 * Value every candidate with `predictor` for drives `d` (from `offset`) and draw one by softmax from the
 * agent's stream (`s`, `o`), with the agent's choosing dials. Returns its index. The bonus for uncertainty
 * is (curiosity + needCuriosity × the unmet need) × √v, and explore gains restlessness's worth (§4.15).
 */
export function choose(
  cands: Candidates,
  predictor: Predictor,
  d: Float64Array,
  offset: number,
  scratch: Float64Array,
  s: Uint32Array,
  o: number,
  dials: Readonly<ChoiceDials> = DEFAULT_CHOICE_DIALS,
): number {
  const n = cands.n;
  // 1. Each candidate's value without the bonus, its spread, and what it predicts.
  for (let i = 0; i < n; i++) {
    predictor.predict(cands.cue[i], cands.act[i], cands.dist[i], scratch, cands.place[i], cands.cred[i]);
    cands.value[i] = valueOf(d, offset, scratch, 0, dials.riskTolerance);
    const variance = scratch[CHANNELS] > 0 ? scratch[CHANNELS] : 0;
    cands.spread[i] = Math.sqrt(variance);
    for (let ch = 0; ch < CHANNELS; ch++) cands.predicted[i * CHANNELS + ch] = scratch[ch];
  }
  // 2. The bonus for uncertainty, weighed up by the unmet need, and restlessness on explore.
  const weight = dials.curiosity + (dials.needCuriosity > 0 ? dials.needCuriosity * unmetNeed(d, offset, cands.predicted, n) : 0);
  const restless = dials.restlessness > 0 ? restlessWorth(d, offset, dials.restlessness) : 0;
  let best = -Infinity;
  for (let i = 0; i < n; i++) {
    // The innate term is 0 for every candidate but mate on a person reared beside (§5.13.5) or seen as the
    // other sex (§5.16.2), a young body's consume on a person it lies against (§5.17.1), and consume on water
    // or food in sight at hand in need (§4.21.2); x + 0 is x.
    let v = cands.value[i] + weight * cands.spread[i] + cands.innate[i];
    if (cands.act[i] === Act.EXPLORE) v += restless;
    cands.value[i] = v;
    if (v > best) best = v;
  }
  let sum = 0;
  for (let i = 0; i < n; i++) {
    // exp(0) is exactly 1, and below e^-37 a weight is under half the rounding step of a sum of at least
    // 1 (the best's own weight): skipping exp for both changes nothing but the time.
    const z = (cands.value[i] - best) / dials.explorationTemperature;
    const w = z === 0 ? 1 : z < -37 ? 0 : exp(z);
    cands.value[i] = w;
    sum += w;
  }
  let r = nextFloat(s, o) * sum;
  for (let i = 0; i < n; i++) {
    r -= cands.value[i];
    if (r < 0) return i;
  }
  return n - 1;
}

/** Channels whose crossing into their top fifth interrupts an act (§4.7.2). */
export const INTERRUPT = { painRise: 0.1, driveHigh: 0.8 } as const;

/** Does going from drives `before` to `now` interrupt an act (§4.7.2, §4.9.4)? */
export function interrupts(before: Float32Array, bOff: number, now: Float64Array, nOff: number): boolean {
  if (now[nOff + Channel.PAIN] - before[bOff + Channel.PAIN] > INTERRUPT.painRise) return true;
  for (let ch = 0; ch < CHANNELS; ch++) {
    if (now[nOff + ch] >= INTERRUPT.driveHigh && before[bOff + ch] < INTERRUPT.driveHigh) return true;
  }
  return false;
}
