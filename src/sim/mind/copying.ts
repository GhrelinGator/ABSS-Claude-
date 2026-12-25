// Copying others (docs/DESIGN.md §5.6, §5.11, §5.14): what a mind watches while it attends a person adds
// practice to its own skill at what that person was seen working at, weighed by three heritable biases in
// whom and what to copy (§5.11). Since 4.4's rest (the answer to Q19, D-083), a watcher also learns two
// things from it, at the same weight (§5.14): an injury seen to appear on the person while it acted on a
// thing is learned as pain from acting on that thing, and what the person is seen doing to a kind of thing sets a pull
// toward the same act at the watcher's next choices, predicting nothing about what it brings.
//
// It reads only what the watcher perceived: the look that chose attend and the look that ends it (who they
// name, what their hands were seen working at and on what, how their bodies looked, §5.7.1) and its own
// ledger (seen eating, watcher-hours, §5.10). What it writes is practice (§3.11), a predicted pain through
// the predictor's door, and pulls: learned content, nothing in a spawn tick.

import { exp, pow } from '../core/dmath.ts';
import type { ColumnSpec } from '../core/store.ts';
import type { Sim, SimState } from '../sim.ts';
import { GENETICS_COLUMNS } from '../body/genetics.ts';
import { INJURY } from '../body/injury.ts';
import { SkillAct, SkillKind, animalKind, createSkillAccess, materialKind, plantKind } from '../body/skills.ts';
import { Material } from '../world/materials.ts';
import { ACT_COLUMNS, Act, ActTally } from './acts.ts';
import type { Candidates, Predictor } from './choice.ts';
import { CLASS, ClassKind, CueKind, classKind, classWhat, cue } from './cues.ts';
import { MIND_DIAL_DEFAULTS } from './dials.ts';
import { INTEROCEPTION } from './interoception.ts';
import type { Ledger } from './ledger.ts';
import { Looks, OTHERS, PerceptSource } from './perception.ts';
import type { Percepts } from './perception.ts';

/** Every number of copying (§5.11) [estimates]. */
export const COPYING = {
  /** Seconds of practice for each second watched, at a copying weight of 1 (§5.11.2). */
  practiceShare: 0.25,
  /** A look ending an attend stands for the time since it began, at least a tick and at most this many hours (§5.11.1). */
  creditMostHours: 1,
  /** Added to each share before a ratio is taken, and the most a weight can be (§5.11.4). */
  shareFloor: 0.05,
  weightMost: 4,
  /** Pulls an agent keeps (§5.14.4). */
  pulls: 4,
  /** Hours watched at a weight of 1 that take a pull to 1 − 1/e, and the days over which it halves (§5.14.4). */
  pullRiseHours: 0.5,
  pullHalfLifeDays: 2,
} as const;
const K = COPYING;

/**
 * The pain of the least injury of each kind that shows (§5.14.3), as the watcher's own pain channel would
 * feel it (§4.9.1): an open wound of 5 cm², burns on 2% of the skin, and a broken leg or arm that leaves
 * mobility or arm use at 0.75 [estimates: "about as much as such an injury would hurt itself", D-083].
 */
export const SEEN_PAIN = {
  wound: OTHERS.woundCm2 / INTEROCEPTION.woundMostCm2,
  burn: OTHERS.burnShare * INTEROCEPTION.burnPerShare,
  lame: (1 - OTHERS.lameBelow) / INJURY.legLoss,
  arm: (1 - OTHERS.armBelow) / INJURY.armLoss,
} as const;

/** `watchLooks` beside the Looks bits: they were seen (the person was named), and it stood near enough for wounds to show. */
export const WatchSeen = { KNOWN: 0x100, NEAR: 0x200 } as const;

/** What copying keeps per agent (§5.14.2, §5.14.4). */
export const COPYING_COLUMNS = {
  /** What was seen of the person attended as the attend began: act state, like `actCue`. */
  watchLooks: { name: 'watchLooks', dtype: 'u16', category: 'body' },
  /** Pulls: the act kind, the kind of thing (a class cue), the strength as last set, and the tick it was set. */
  pullAct: { name: 'pullAct', dtype: 'u8', category: 'learned', width: COPYING.pulls },
  pullOn: { name: 'pullOn', dtype: 'u32', category: 'learned', width: COPYING.pulls },
  pullS: { name: 'pullS', dtype: 'f32', category: 'learned', width: COPYING.pulls },
  pullAt: { name: 'pullAt', dtype: 'u32', category: 'learned', width: COPYING.pulls },
} as const satisfies Record<string, ColumnSpec>;
const CC = COPYING_COLUMNS;

export function declareCopying(state: SimState): void {
  for (const spec of Object.values(CC)) state.agents.ensureColumn(spec);
}

/** The kind of thing a cue is (§5.14.4): a class as it is; a named person is "a person", a shape's class; else 0. */
const FIGURE_CUE = cue(CueKind.CLASS, CLASS.figure);
export function kindOf(c: number): number {
  const k = c >>> 24;
  if (k === CueKind.CLASS) return c >>> 0;
  if (k === CueKind.INDIVIDUAL) return FIGURE_CUE;
  return 0;
}

/** How copying is built. */
export interface CopyingOptions {
  /** Whether watching adds practice (§5.11.6); false is the ablation. Default true. */
  copying?: boolean;
  /** Whether injuries seen are learned and pulls set by watching (§5.14.7); false is the ablation. Default true. */
  vicarious?: boolean;
}

export interface Copying {
  /** Fetch columns afresh: once a tick, before any agent decides. */
  refresh(): void;
  /**
   * Agent `slot` has just looked (`look`) and its ledger has been told: if the act now ending was attend on
   * a person this look names, practise what that person's hands are seen working at (§5.11.1, §5.11.2), and
   * learn from it (§5.14): an injury seen to appear, through `predictor`'s door if it has one, and a pull.
   */
  watched(slot: number, look: Percepts, predictor?: Predictor): void;
  /** Agent `slot` chose to attend the person with id `ref` in `look`: keep what it saw of that body (§5.14.2). */
  began(slot: number, look: Percepts, ref: number): void;
  /**
   * Add agent `slot`'s pulls to the candidates' innate term (§5.14.4), its softmax temperature being
   * `temperature`: each candidate of a pull's act on a thing of its kind gains imitationPull⁺ × strength × T.
   */
  pull(slot: number, cands: Candidates, temperature: number): void;
  /** Agent `slot`'s copying weight for the person at percept `n` of `look` (§5.11.4); 0 if no pair is seen. */
  weight(slot: number, look: Percepts, n: number): number;
  /** The weight for what the person at percept `n` is seen doing to a kind of thing (§5.14.5); 0 if nothing is seen. */
  actWeight(slot: number, look: Percepts, n: number): number;
  /** The skill pair (SkillAct × 64 + kind) the person at percept `n` of `look` is seen working at, or -1 (§5.11.2). */
  pairOf(look: Percepts, n: number): number;
  /** Agent `slot`'s pull toward act `act` on things of kind `kind` (a class cue) now, 0 if none (§5.14.4). */
  pullOf(slot: number, act: number, kind: number): number;
  /**
   * §5.11.4's weight with the person in agent `slot`'s ledger entry `entry` (as the ledger's `find` gives it; −1 for one
   * it does not hold, whose ratios count 1) as the model and `others` as its conformity count, at most 4: what a teller's
   * word is weighed by (§6.8.8), the others being those who told the same thing.
   */
  modelWeight(slot: number, entry: number, others: number): number;
}

/** A skill pair as one number: SkillAct × 64 + kind (kinds are fewer than 64). */
const PAIR = 64;

// ALIBI: an animal that watches another of its kind at work gets better at that work itself, a little, for
// what it saw (observing a movement shapes the observer's own); it needs no lasting tie to the one watched,
// and only what it chose to watch is ever copied (§5.11.1).
export function createCopying(sim: Sim, ledger: Ledger, tally: Float64Array, options: CopyingOptions = {}): Copying {
  const { state, config } = sim;
  const agents = state.agents;
  const on = options.copying !== false;
  const vicarious = options.vicarious !== false;
  declareCopying(state);
  const halfLifeTicks = K.pullHalfLifeDays * config.time.ticksPerDay;
  const LN2 = 0.6931471805599453;
  const P = K.pulls;
  const pullNow = new Float64Array(P);
  const ticksPerHour = config.time.ticksPerDay / 24;
  const tickS = 86400 / config.time.ticksPerDay;
  const creditMost = K.creditMostHours * ticksPerHour;
  const genomes = agents.hasColumn(GENETICS_COLUMNS.genomeFormed.name);
  const skills = createSkillAccess(sim);
  const rates = new Float64Array(4);

  let spawned = agents.column<Float64Array>('spawnTick').data;
  let actKind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  let actSource = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
  let actRef = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
  let actStart = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
  let formed: Uint8Array | null = null;
  let success: Float64Array | null = null;
  let attended: Float64Array | null = null;
  let conformity: Float64Array | null = null;
  let imitation: Float64Array | null = null;
  let watchLooks = agents.column<Uint16Array>(CC.watchLooks.name).data;
  let pullAct = agents.column<Uint8Array>(CC.pullAct.name).data;
  let pullOn = agents.column<Uint32Array>(CC.pullOn.name).data;
  let pullS = agents.column<Float32Array>(CC.pullS.name).data;
  let pullAt = agents.column<Uint32Array>(CC.pullAt.name).data;

  function refresh(): void {
    spawned = agents.column<Float64Array>('spawnTick').data;
    actKind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
    actSource = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
    actRef = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
    actStart = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
    if (genomes) {
      const G = GENETICS_COLUMNS;
      formed = agents.column<Uint8Array>(G.genomeFormed.name).data;
      success = agents.column<Float64Array>(G.successBias.name).data;
      attended = agents.column<Float64Array>(G.attendedModelBias.name).data;
      conformity = agents.column<Float64Array>(G.conformityBias.name).data;
      imitation = agents.column<Float64Array>(G.imitationPull.name).data;
    }
    watchLooks = agents.column<Uint16Array>(CC.watchLooks.name).data;
    pullAct = agents.column<Uint8Array>(CC.pullAct.name).data;
    pullOn = agents.column<Uint32Array>(CC.pullOn.name).data;
    pullS = agents.column<Float32Array>(CC.pullS.name).data;
    pullAt = agents.column<Uint32Array>(CC.pullAt.name).data;
    skills.refresh();
  }

  /** The material kind of a lying or held thing of class `c`, or -1 (food and the rest: nothing worked, §5.9.1). */
  function materialKindOf(c: number): number {
    const kind = classKind(c);
    if (kind === ClassKind.STONE) return materialKind(classWhat(c));
    if (kind === ClassKind.WOOD) return materialKind(Material.WOOD);
    if (kind === ClassKind.HIDE) return materialKind(Material.HIDE);
    return -1;
  }

  function isClass(c: number): boolean {
    return c !== 0 && c >>> 24 === CueKind.CLASS;
  }

  function pairOf(look: Percepts, n: number): number {
    const a = look.doing[n];
    const c = look.doingOn[n];
    if (a === Act.CONSUME || a === Act.PICK_UP) {
      // Eating or gathering a plant's food or a carcass's meat practises consume on it (§4.12, §5.9.2).
      if (!isClass(c)) return -1;
      const k = classKind(c & 0xffffff);
      if (k === ClassKind.PLANT) return SkillAct.CONSUME * PAIR + plantKind(classWhat(c & 0xffffff));
      if (k === ClassKind.CARCASS) return SkillAct.CONSUME * PAIR + SkillKind.CARCASS;
      return -1;
    }
    if (a === Act.STRIKE) {
      if (c === 0) return -1;
      if (c >>> 24 === CueKind.INDIVIDUAL) return SkillAct.STRIKE * PAIR + SkillKind.AGENT;
      if (!isClass(c)) return -1;
      const cls = c & 0xffffff;
      const k = classKind(cls);
      if (k === ClassKind.FIGURE) return SkillAct.STRIKE * PAIR + SkillKind.AGENT;
      if (k === ClassKind.ANIMAL) return SkillAct.STRIKE * PAIR + animalKind(classWhat(cls));
      if (k === ClassKind.HARE) return SkillAct.STRIKE * PAIR + SkillKind.HARE;
      const m = materialKindOf(cls);
      return m >= 0 ? SkillAct.STRIKE * PAIR + m : -1;
    }
    if (a === Act.MANIPULATE) {
      // The thing worked is the second held (§4.12); both must be made out, and neither food (§5.9.1).
      const h0 = look.holding[2 * n];
      const h1 = look.holding[2 * n + 1];
      if (!isClass(h0) || !isClass(h1)) return -1;
      if (classKind(h0 & 0xffffff) === ClassKind.FOOD) return -1;
      const m = materialKindOf(h1 & 0xffffff);
      return m >= 0 ? SkillAct.MANIPULATE * PAIR + m : -1;
    }
    return -1;
  }

  /** Is the person at percept `m` of `look` named (§5.11.3's others are persons the look names)? */
  function named(look: Percepts, m: number): boolean {
    return look.source[m] === PerceptSource.AGENT && look.cue[m] >>> 24 === CueKind.INDIVIDUAL;
  }

  function weight(slot: number, look: Percepts, n: number): number {
    const pair = pairOf(look, n);
    if (pair < 0) return 0;
    return weighed(slot, look, n, pair, -1, 0);
  }

  function actWeight(slot: number, look: Percepts, n: number): number {
    const doing = look.doing[n];
    const kind = kindOf(look.doingOn[n]);
    if (doing === 0 || kind === 0) return 0;
    return weighed(slot, look, n, -1, doing, kind);
  }

  /**
   * §5.11.4's weight for the person at percept `n`, its conformity term counting others the look names at the
   * same skill pair (`pair` ≥ 0, §5.11.3) or doing the same act `doing` to the same kind `kind` (§5.14.5).
   */
  function weighed(slot: number, look: Percepts, n: number, pair: number, doing: number, kind: number): number {
    const mine = formed !== null && formed[slot] === 1;
    const sb = mine && success ? success[slot] : MIND_DIAL_DEFAULTS.successBias;
    const ab = mine && attended ? attended[slot] : MIND_DIAL_DEFAULTS.attendedModelBias;
    const cb = mine && conformity ? conformity[slot] : MIND_DIAL_DEFAULTS.conformityBias;
    // Others this look names seen working at the same pair.
    let others = 0;
    if (cb !== 0) {
      for (let m = 0; m < look.n; m++) {
        if (m === n || !named(look, m)) continue;
        if (pair >= 0 ? pairOf(look, m) === pair : look.doing[m] === doing && kindOf(look.doingOn[m]) === kind) others++;
      }
    }
    return weightWith(sb, ab, cb, slot, sb !== 0 || ab !== 0 ? ledger.find(slot, look.ref[n] >>> 0) : -1, others);
  }

  /** §5.11.4's product for the dials given, the model in ledger entry `e` (−1: ratios of 1) and `others` conforming. */
  function weightWith(sb: number, ab: number, cb: number, slot: number, e: number, others: number): number {
    let w = 1;
    if ((sb !== 0 || ab !== 0) && e >= 0) {
      ledger.rates(slot, e, rates);
      const f = K.shareFloor;
      if (sb !== 0) w *= pow((rates[0] + f) / (rates[1] + f), sb);
      if (ab !== 0) w *= pow((rates[2] + f) / (rates[3] + f), ab);
    }
    if (cb !== 0 && others > 0) w *= pow(1 + others, cb);
    return w < K.weightMost ? w : K.weightMost;
  }

  function modelWeight(slot: number, entry: number, others: number): number {
    const mine = formed !== null && formed[slot] === 1;
    const sb = mine && success ? success[slot] : MIND_DIAL_DEFAULTS.successBias;
    const ab = mine && attended ? attended[slot] : MIND_DIAL_DEFAULTS.attendedModelBias;
    const cb = mine && conformity ? conformity[slot] : MIND_DIAL_DEFAULTS.conformityBias;
    return weightWith(sb, ab, cb, slot, entry, others < 0 ? 0 : others);
  }

  function watched(slot: number, look: Percepts, predictor?: Predictor): void {
    if (!on && !vicarious) return;
    if (actKind[slot] !== Act.ATTEND || actSource[slot] !== PerceptSource.AGENT) return;
    const tick = state.tick;
    if (spawned[slot] === tick) return;
    const model = actRef[slot];
    let n = -1;
    for (let i = 0; i < look.n && n < 0; i++) {
      if (named(look, i) && look.ref[i] === model) n = i;
    }
    if (n < 0) return;
    let since = tick - actStart[slot];
    if (!(since >= 1)) since = 1;
    if (since > creditMost) since = creditMost;
    if (on) practise(slot, look, n, since);
    if (vicarious) learnFrom(slot, look, n, since, tick, predictor);
  }

  /** The skill boost (§5.11.2). */
  function practise(slot: number, look: Percepts, n: number, since: number): void {
    const pair = pairOf(look, n);
    if (pair < 0) return;
    const w = weight(slot, look, n);
    if (!(w > 0)) return;
    const seconds = since * tickS * K.practiceShare * w;
    skills.add(slot, Math.floor(pair / PAIR), pair % PAIR, seconds);
    tally[ActTally.WATCHES] += 1;
    tally[ActTally.WATCH_PRACTICE_S] += seconds;
  }

  function pullDial(slot: number): number {
    const g = formed !== null && formed[slot] === 1 && imitation !== null ? imitation[slot] : MIND_DIAL_DEFAULTS.imitationPull;
    return g > 0 ? g : 0;
  }

  /** Pull `i`'s strength at `tick` (§5.14.4): as last set, halving over `pullHalfLifeDays`. */
  function strengthAt(i: number, tick: number): number {
    const s = pullS[i];
    if (!(s > 0)) return 0;
    const age = tick - pullAt[i];
    return age > 0 ? s * exp((-age / halfLifeTicks) * LN2) : s;
  }

  /** (a) and (b) at the look that ends an attend, on the person at percept `n`, watched for `since` ticks (§5.14). */
  function learnFrom(slot: number, look: Percepts, n: number, since: number, tick: number, predictor?: Predictor): void {
    const doing = look.doing[n];
    const thing = look.doingOn[n];
    const kind = kindOf(thing);
    if (doing === 0 || kind === 0) return;
    const w = weighed(slot, look, n, -1, doing, kind);
    if (!(w > 0)) return;

    // (a) An injury seen to appear while the person did this (§5.14.3).
    const was = watchLooks[slot];
    if (predictor && predictor.observe && (was & WatchSeen.KNOWN) !== 0) {
      const appeared = look.looks[n] & ~was;
      let free = 1;
      if ((appeared & Looks.LAME) !== 0) free *= 1 - SEEN_PAIN.lame;
      if ((appeared & Looks.ARM) !== 0) free *= 1 - SEEN_PAIN.arm;
      if ((was & WatchSeen.NEAR) !== 0) {
        if ((appeared & Looks.WOUND) !== 0) free *= 1 - SEEN_PAIN.wound;
        if ((appeared & Looks.BURN) !== 0) free *= 1 - SEEN_PAIN.burn;
      }
      const pain = 1 - free;
      if (pain > 0 && predictor.observe(slot, thing, doing, pain, w)) tally[ActTally.WATCH_PAINS] += 1;
    }

    // (b) A pull toward the same act on things of the same kind (§5.14.4), for a mind that can feel one.
    if (!(pullDial(slot) > 0)) return;
    const base = slot * P;
    let j = -1;
    let weakest = base;
    let weakestS = Infinity;
    for (let q = 0; q < P && j < 0; q++) {
      const i = base + q;
      if (pullS[i] > 0 && pullAct[i] === doing && pullOn[i] === kind) {
        j = i;
        break;
      }
      const sNow = strengthAt(i, tick);
      if (sNow < weakestS) {
        weakestS = sNow;
        weakest = i;
      }
    }
    let before = 0;
    if (j >= 0) before = strengthAt(j, tick);
    else {
      j = weakest;
      pullAct[j] = doing;
      pullOn[j] = kind;
    }
    const hours = since / ticksPerHour;
    pullS[j] = 1 - (1 - before) * exp((-w * hours) / K.pullRiseHours);
    pullAt[j] = tick;
    tally[ActTally.WATCH_PULLS] += 1;
  }

  function began(slot: number, look: Percepts, ref: number): void {
    let bits = 0;
    for (let i = 0; i < look.n; i++) {
      if (!named(look, i) || look.ref[i] !== ref) continue;
      bits = look.looks[i] | WatchSeen.KNOWN | (look.near[i] !== 0 ? WatchSeen.NEAR : 0);
      break;
    }
    watchLooks[slot] = bits;
  }

  function pull(slot: number, cands: Candidates, temperature: number): void {
    if (!vicarious) return;
    const g = pullDial(slot);
    if (!(g > 0)) return;
    const tick = state.tick;
    const base = slot * P;
    let any = false;
    for (let q = 0; q < P; q++) {
      pullNow[q] = strengthAt(base + q, tick);
      if (pullNow[q] > 0) any = true;
    }
    if (!any) return;
    for (let i = 0; i < cands.n; i++) {
      const kind = kindOf(cands.cue[i]);
      if (kind === 0) continue;
      const a = cands.act[i];
      for (let q = 0; q < P; q++) {
        if (pullNow[q] > 0 && pullAct[base + q] === a && pullOn[base + q] === kind) cands.innate[i] += g * pullNow[q] * temperature;
      }
    }
  }

  function pullOf(slot: number, act: number, kind: number): number {
    const base = slot * P;
    for (let q = 0; q < P; q++) {
      if (pullS[base + q] > 0 && pullAct[base + q] === act && pullOn[base + q] === kind) return strengthAt(base + q, state.tick);
    }
    return 0;
  }

  return { refresh, watched, began, pull, weight, actWeight, pairOf, pullOf, modelWeight };
}
