// Copying others, the part plainly designed (docs/DESIGN.md §5.6, §5.11): what a mind watches while it
// attends a person adds practice to its own skill at what that person was seen working at, weighed by three
// heritable biases in whom and what to copy. Vicarious associations (§4.7.11) are not here: how a sight of
// another body becomes an outcome in the watcher's own drives is an open question (Q19, §5.11.7).
//
// It reads only what the watcher perceived: the look that ends its attend act (who it names, what their
// hands were seen working at and on what, §5.7.1) and its own ledger (seen eating, watcher-hours, §5.10).
// What it writes is practice (§3.11), learned content of the watcher's own body; nothing in a spawn tick.

import { pow } from '../core/dmath.ts';
import type { Sim } from '../sim.ts';
import { GENETICS_COLUMNS } from '../body/genetics.ts';
import { SkillAct, SkillKind, animalKind, createSkillAccess, materialKind, plantKind } from '../body/skills.ts';
import { Material } from '../world/materials.ts';
import { ACT_COLUMNS, Act, ActTally } from './acts.ts';
import { ClassKind, CueKind, classKind, classWhat } from './cues.ts';
import { MIND_DIAL_DEFAULTS } from './dials.ts';
import type { Ledger } from './ledger.ts';
import { PerceptSource } from './perception.ts';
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
} as const;
const K = COPYING;

/** How copying is built. */
export interface CopyingOptions {
  /** Whether watching adds practice (§5.11.6); false is the ablation. Default true. */
  copying?: boolean;
}

export interface Copying {
  /** Fetch columns afresh: once a tick, before any agent decides. */
  refresh(): void;
  /**
   * Agent `slot` has just looked (`look`) and its ledger has been told: if the act now ending was attend on
   * a person this look names, practise what that person's hands are seen working at (§5.11.1, §5.11.2).
   */
  watched(slot: number, look: Percepts): void;
  /** Agent `slot`'s copying weight for the person at percept `n` of `look` (§5.11.4); 0 if no pair is seen. */
  weight(slot: number, look: Percepts, n: number): number;
  /** The skill pair (SkillAct × 64 + kind) the person at percept `n` of `look` is seen working at, or -1 (§5.11.2). */
  pairOf(look: Percepts, n: number): number;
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
    }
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

  function weight(slot: number, look: Percepts, n: number): number {
    const pair = pairOf(look, n);
    if (pair < 0) return 0;
    const mine = formed !== null && formed[slot] === 1;
    const sb = mine && success ? success[slot] : MIND_DIAL_DEFAULTS.successBias;
    const ab = mine && attended ? attended[slot] : MIND_DIAL_DEFAULTS.attendedModelBias;
    const cb = mine && conformity ? conformity[slot] : MIND_DIAL_DEFAULTS.conformityBias;
    let w = 1;
    if (sb !== 0 || ab !== 0) {
      const e = ledger.find(slot, look.ref[n] >>> 0);
      if (e >= 0) {
        ledger.rates(slot, e, rates);
        const f = K.shareFloor;
        if (sb !== 0) w *= pow((rates[0] + f) / (rates[1] + f), sb);
        if (ab !== 0) w *= pow((rates[2] + f) / (rates[3] + f), ab);
      }
    }
    if (cb !== 0) {
      // Others this look names seen working at the same pair.
      let others = 0;
      for (let m = 0; m < look.n; m++) {
        if (m === n || look.source[m] !== PerceptSource.AGENT || look.cue[m] >>> 24 !== CueKind.INDIVIDUAL) continue;
        if (pairOf(look, m) === pair) others++;
      }
      if (others > 0) w *= pow(1 + others, cb);
    }
    return w < K.weightMost ? w : K.weightMost;
  }

  function watched(slot: number, look: Percepts): void {
    if (!on) return;
    if (actKind[slot] !== Act.ATTEND || actSource[slot] !== PerceptSource.AGENT) return;
    const tick = state.tick;
    if (spawned[slot] === tick) return;
    const model = actRef[slot];
    let n = -1;
    for (let i = 0; i < look.n && n < 0; i++) {
      if (look.source[i] === PerceptSource.AGENT && look.cue[i] >>> 24 === CueKind.INDIVIDUAL && look.ref[i] === model) n = i;
    }
    if (n < 0) return;
    const pair = pairOf(look, n);
    if (pair < 0) return;
    const w = weight(slot, look, n);
    if (!(w > 0)) return;
    let since = tick - actStart[slot];
    if (!(since >= 1)) since = 1;
    if (since > creditMost) since = creditMost;
    const seconds = since * tickS * K.practiceShare * w;
    skills.add(slot, Math.floor(pair / PAIR), pair % PAIR, seconds);
    tally[ActTally.WATCHES] += 1;
    tally[ActTally.WATCH_PRACTICE_S] += seconds;
  }

  return { refresh, watched, weight, pairOf };
}
