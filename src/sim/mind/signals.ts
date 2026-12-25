// Signals, Floor 1 (docs/DESIGN.md §6.8; 5.2, 5.3): what a speaker says when it signals at a person (encode,
// §6.8.3), its own lexicon (§6.8.5), making up tokens (§6.2), who takes a message in (§6.8.4), and, since 5.3,
// decoding at the listener's next look (§6.8.6): pointings and mimes read from what the look perceives, and each
// token learned from by cross-situational counting, then read to a meaning. Since 5.4 a decoding that holds a place
// other than the listener's, a class and an act gives a thing heard of (§6.8.7, `heardOfIn`), entered in place memory
// at a credence (`credence`, §6.8.8) by the mind system.

import { pow } from '../core/dmath.ts';
import { STREAM_WORDS, nextFloat, nextU32 } from '../core/rng.ts';
import type { ColumnSpec } from '../core/store.ts';
import type { Sim, SimState } from '../sim.ts';
import { worldWidthM } from '../config.ts';
import { GENETICS_COLUMNS } from '../body/genetics.ts';
import { ACTS, ACT_COLUMNS, Act, ActEnd, ActTally } from './acts.ts';
import type { Acts } from './acts.ts';
import { CueKind, SELF_CUE, cue, cueKind, cuePayload } from './cues.ts';
import { PERCEPTION, PerceptSource, SEEN_COLUMNS } from './perception.ts';
import type { Percepts } from './perception.ts';
import { HEARD_COLUMNS, MESSAGE_COLUMNS, MESSAGE_SLOTS, POINT_PLACE } from './message.ts';

/** Every number of signals (§6.8) [estimates unless said]. */
export const SIGNALS = {
  /** Entries in an agent's lexicon (§6.8.5). */
  lexicon: 128,
  /**
   * What a token means to an agent (§6.8.5, as corrected in 5.3, T-045): the referent with the largest weight among
   * the token's entries, once that weight is at least this. One grounded hearing at a learningRate of 1 reaches it.
   */
  meaningLeast: 1,
  /** A token heard with no pointing (§6.8.6): the newest episodic records whose targets and places are candidates. */
  heardRecords: 3,
  /** The most candidates such a token is shared among (§6.8.6). */
  heardCandidates: 12,
} as const;
const L = SIGNALS.lexicon;
const M = MESSAGE_SLOTS;

/** An agent's lexicon (§6.8.5): tokens, the cue each entry binds it to, the weight, the tick last used or heard. All learned. */
export const LEXICON_COLUMNS = {
  lexTok: { name: 'lexTok', dtype: 'u32', category: 'learned', width: L },
  lexRef: { name: 'lexRef', dtype: 'u32', category: 'learned', width: L },
  lexW: { name: 'lexW', dtype: 'f32', category: 'learned', width: L },
  lexUsed: { name: 'lexUsed', dtype: 'u32', category: 'learned', width: L },
} as const satisfies Record<string, ColumnSpec>;

/**
 * How signals are built (§6.8.11): `signals` false offers no signal and takes nothing in (the null model for every
 * Phase 5 description); `coining` false makes up no token, so messages are pointing and mime only; `transmission`
 * false lets messages be taken in and learned from by lexicons but enter nothing in place memory (§6.8.7), the null for belief
 * transmission. All default true.
 */
export interface SignalOptions {
  signals?: boolean;
  coining?: boolean;
  transmission?: boolean;
}

/** The most a teller's word weighs, and the most others who told the same thing that count (§6.8.8). */
export const CREDENCE = { weightMost: 4, othersMost: 4 } as const;

/**
 * Credence (§6.8.8): w = r ^ `reliabilityBias` × `modelWeight` (the copying weight of §5.11.4 with the teller as the
 * model and those who told the same thing as its conformity count), at most 4, and q = w ÷ (1 + w): ½ at every dial's
 * neutral 0, 0.8 at the bound, toward 0 for a teller always wrong when the bias is above 0.
 */
export function credence(r: number, reliabilityBias: number, modelWeight: number): number {
  let w = reliabilityBias !== 0 ? pow(r, reliabilityBias) * modelWeight : modelWeight;
  if (w > CREDENCE.weightMost) w = CREDENCE.weightMost;
  return w / (1 + w);
}

/**
 * What a decoding holds that can enter place memory as a thing heard of (§6.8.7): the first place among its cues that
 * is not `here` (the listener's place cue), the first class, and the first act seen mimed, written into `out` as
 * [place, class, act]. False unless it holds all three.
 */
export function heardOfIn(d: Decoded, here: number, out: Uint32Array): boolean {
  let place = 0;
  let cls = 0;
  for (let i = 0; i < d.n; i++) {
    const c = d.cue[i];
    const k = cueKind(c);
    if (place === 0 && k === CueKind.PLACE && c !== here) place = c;
    else if (cls === 0 && k === CueKind.CLASS) cls = c;
  }
  if (place === 0 || cls === 0 || d.acts === 0) return false;
  out[0] = place;
  out[1] = cls;
  out[2] = d.act[0];
  return true;
}

export function declareSignals(state: SimState): void {
  for (const spec of Object.values(MESSAGE_COLUMNS)) state.agents.ensureColumn(spec);
  for (const spec of Object.values(HEARD_COLUMNS)) state.agents.ensureColumn(spec);
  for (const spec of Object.values(LEXICON_COLUMNS)) state.agents.ensureColumn(spec);
}

/**
 * What token `token` means in the lexicon whose entries for one agent start at `base` in columns `tok`, `ref` and `w`
 * (§6.8.5, T-045): the referent with the largest weight among the token's entries (the lowest cue on a tie), once
 * that weight is at least `meaningLeast`; 0 for nothing. A referent that recurs across the situations a token is
 * heard in gathers weight while the rest spread thin (§6.8.6), so it is the strongest, not a share of the sum, that
 * is read. Pure, so that observers and the page read meanings by the rule minds use.
 */
export function lexiconMeaning(tok: ArrayLike<number>, ref: ArrayLike<number>, w: ArrayLike<number>, base: number, token: number): number {
  if (token === 0) return 0;
  let best = 0;
  let bestW = 0;
  for (let e = base; e < base + L; e++) {
    if (tok[e] !== token) continue;
    const we = w[e];
    const r = ref[e];
    if (best === 0 || we > bestW || (we === bestW && r < best)) {
      best = r;
      bestW = we;
    }
  }
  return bestW >= SIGNALS.meaningLeast ? best : 0;
}

/**
 * What one decoding gave (§6.8.6): the cues obtained from pointings and from tokens read to a meaning (each once),
 * the act kinds of mimes seen, and who said it (the speaker's id when the look named it, 0 for no one known).
 */
export class Decoded {
  n = 0;
  readonly cue = new Uint32Array(2 * MESSAGE_SLOTS);
  acts = 0;
  readonly act = new Uint8Array(MESSAGE_SLOTS);
  from = 0;
}

/** The chance a speaker with the dial at `dial` makes up a token (§6.8.3): min(1, max(0, dial)). */
export function coiningChance(dial: number): number {
  return dial > 0 ? (dial < 1 ? dial : 1) : 0;
}

export interface Signals {
  /** Fetch columns afresh: once a tick, before anyone decides. */
  refresh(): void;
  /**
   * Has agent `slot` something to say (§6.8.3)? Recalls its record of most worth through `recallEpisode` and keeps it
   * for `commit`. False when there is no door (a mind that recalls nothing) or no record reaches the least worth remembered.
   */
  draft(slot: number, recallEpisode: ((slot: number, out: Uint32Array) => boolean) | undefined): boolean;
  /**
   * Agent `slot` begins a signal (§6.8.1, §6.8.3): the message of its last draft, with `look` the look it chose by,
   * is fixed on its body, naming what it holds a token for and making up tokens for absent referents it has none for.
   */
  commit(slot: number, look: Percepts, tick: number): void;
  /**
   * At the end of a tick (§6.8.4): every awake body attending a body that stood signalling this tick, within voice
   * range, takes its message in; a bout whose addressee took it in ends done, and one out of time ends failed.
   */
  takeIn(acts: Acts, tick: number): void;
  /**
   * At agent `slot`'s look, before it chooses (§6.8.6): decode the message waiting, if any, and forget it. Pointings
   * give the look's own cue for what was pointed at, if it perceives it; mimes give the act if the look names the
   * speaker; each token is learned from (its pointing's cue alone if decoded, else what `context` gives as active now
   * and just before, the place and the other pointings' cues, each an equal share), the weights growing by share ×
   * `rate` (the listener's learningRate), then read. False when nothing waited. What was decoded is in `decoded`.
   */
  decode(slot: number, look: Percepts, tick: number, context: ((slot: number, look: Percepts, records: number, out: Uint32Array) => number) | undefined, rate: number): boolean;
  /** What the last decode gave. */
  readonly decoded: Decoded;
  /** The token agent `slot` says for referent cue `ref`, 0 for none (§6.8.5). */
  tokenFor(slot: number, ref: number): number;
  /** What token `tok` means to agent `slot`, a cue, 0 for nothing (§6.8.5). */
  meaningOf(slot: number, tok: number): number;
  /** Entries agent `slot`'s lexicon holds. */
  lexiconSize(slot: number): number;
}

export function createSignals(sim: Sim, tally: Float64Array, options: SignalOptions = {}): Signals {
  const { config, state } = sim;
  const agents = state.agents;
  const coins = options.coining !== false;
  const dialName = GENETICS_COLUMNS.coiningPropensity.name;
  const placeColumns = Math.ceil(worldWidthM(config) / PERCEPTION.placeM);
  const MC = MESSAGE_COLUMNS;
  const HC = HEARD_COLUMNS;
  const LC = LEXICON_COLUMNS;
  const AC = ACT_COLUMNS;
  const u8 = (name: string) => agents.column<Uint8Array>(name).data;
  const u32 = (name: string) => agents.column<Uint32Array>(name).data;
  const f32 = (name: string) => agents.column<Float32Array>(name).data;
  const f64 = (name: string) => agents.column<Float64Array>(name).data;

  let lexTok = u32(LC.lexTok.name);
  let lexRef = u32(LC.lexRef.name);
  let lexW = f32(LC.lexW.name);
  let lexUsed = u32(LC.lexUsed.name);

  /** The last draft: act kind, target cue, place cue, node cue (§6.8.3), and whose it is. */
  const recalled = new Uint32Array(4);
  let draftOf = -1;

  function refresh(): void {
    lexTok = u32(LC.lexTok.name);
    lexRef = u32(LC.lexRef.name);
    lexW = f32(LC.lexW.name);
    lexUsed = u32(LC.lexUsed.name);
    draftOf = -1;
  }

  // ---- the lexicon (§6.8.5)

  function meaningOf(slot: number, tok: number): number {
    return lexiconMeaning(lexTok, lexRef, lexW, slot * L, tok);
  }

  function tokenFor(slot: number, ref: number): number {
    if (ref === 0) return 0;
    const base = slot * L;
    let best = 0;
    let bestW = -1;
    for (let e = 0; e < L; e++) {
      const tok = lexTok[base + e];
      if (tok === 0 || lexRef[base + e] !== ref) continue;
      const w = lexW[base + e];
      if (!(w > bestW || (w === bestW && tok < best))) continue;
      if (meaningOf(slot, tok) !== ref) continue;
      best = tok;
      bestW = w;
    }
    return best;
  }

  /** Mark the entry (tok, ref) used at `tick`; saying a token changes no weight (§6.8.5). */
  function used(slot: number, tok: number, ref: number, tick: number): void {
    const base = slot * L;
    for (let e = 0; e < L; e++) {
      if (lexTok[base + e] === tok && lexRef[base + e] === ref) {
        lexUsed[base + e] = tick;
        return;
      }
    }
  }

  /** A new entry (tok, ref, w): an empty one, else the one used least recently (the lowest index on a tie). */
  function enter(slot: number, tok: number, ref: number, w: number, tick: number): void {
    const base = slot * L;
    let at = -1;
    for (let e = 0; e < L; e++) {
      if (lexTok[base + e] === 0) {
        at = e;
        break;
      }
      if (at < 0 || lexUsed[base + e] < lexUsed[base + at]) at = e;
    }
    lexTok[base + at] = tok;
    lexRef[base + at] = ref;
    lexW[base + at] = w;
    lexUsed[base + at] = tick;
  }

  /** Add `dw` to the weight binding `tok` to `ref`, marked heard at `tick`, entering it if missing (§6.8.6). */
  function strengthen(slot: number, tok: number, ref: number, dw: number, tick: number): void {
    const base = slot * L;
    for (let e = 0; e < L; e++) {
      if (lexTok[base + e] === tok && lexRef[base + e] === ref) {
        lexW[base + e] += dw;
        lexUsed[base + e] = tick;
        return;
      }
    }
    enter(slot, tok, ref, dw, tick);
  }

  /**
   * Make up a token for referent `ref` (§6.8.3), with chance c = min(1, max(0, coiningPropensity)), drawn from the
   * agent's own stream only when 0 < c < 1: a new nonzero id from its stream, entered at weight 1. 0 if none is made.
   */
  function coin(slot: number, ref: number, tick: number): number {
    if (!coins || !agents.hasColumn(dialName)) return 0;
    const c = coiningChance(agents.column<Float64Array>(dialName).data[slot]);
    if (!(c > 0)) return 0;
    const rng = agents.column<Uint32Array>('rng').data;
    const o = slot * STREAM_WORDS;
    if (c < 1 && !(nextFloat(rng, o) < c)) return 0;
    let tok = nextU32(rng, o);
    if (tok === 0) tok = 1;
    enter(slot, tok, ref, 1, tick);
    tally[ActTally.TOKENS_COINED] += 1;
    return tok;
  }

  // ---- encode (§6.8.3)

  function draft(slot: number, recallEpisode: ((slot: number, out: Uint32Array) => boolean) | undefined): boolean {
    draftOf = -1;
    if (recallEpisode === undefined || !recallEpisode(slot, recalled)) return false;
    draftOf = slot;
    return true;
  }

  function commit(slot: number, look: Percepts, tick: number): void {
    if (draftOf !== slot) throw new Error('signals: a signal begun with nothing drafted.');
    const id = agents.id.data[slot];
    const n0 = slot * M;
    const ptSrc = u8(MC.msgPtSrc.name);
    const ptRef = f64(MC.msgPtRef.name);
    const ptCue = u32(MC.msgPtCue.name);
    const toks = u32(MC.msgTok.name);
    const mimes = u8(MC.msgMime.name);
    for (let q = 0; q < M; q++) {
      ptSrc[n0 + q] = 0;
      ptRef[n0 + q] = 0;
      ptCue[n0 + q] = 0;
      toks[n0 + q] = 0;
      mimes[n0 + q] = 0;
    }
    let n = 0;
    // 1. The act, mimed: always shown.
    mimes[n0 + n] = recalled[0];
    n++;
    // 2–4. The target, the place, the node: pointed at when present (named too if a token exists), else said by
    // token, made up if none is held, or left out.
    for (let r = 1; r < 4 && n < M; r++) {
      const c = recalled[r];
      if (c === 0) continue;
      let ref = c;
      let src = 0;
      let pref = 0;
      let pcue = 0;
      const kind = cueKind(c);
      if (r === 1 && c === SELF_CUE) {
        // The speaker itself: always present; its referent is its own person.
        ref = cue(CueKind.INDIVIDUAL, id);
        src = PerceptSource.AGENT;
        pref = id;
        pcue = ref;
      } else if (r === 1 && (kind === CueKind.CLASS || kind === CueKind.INDIVIDUAL)) {
        // Present if the look perceives it: the nearest instance (the lowest index on a tie).
        let at = -1;
        for (let i = 0; i < look.n; i++) {
          if (look.cue[i] !== c) continue;
          if (kind === CueKind.INDIVIDUAL && look.source[i] !== PerceptSource.AGENT) continue;
          if (at < 0 || look.dist[i] < look.dist[at]) at = i;
        }
        if (at >= 0) {
          src = look.source[at];
          pref = look.ref[at];
          pcue = c;
        }
      } else if (r === 2 && kind === CueKind.PLACE) {
        if (c === look.place) {
          src = POINT_PLACE;
          pref = cuePayload(c);
          pcue = c;
        }
      } else if (!(r === 3 && kind === CueKind.NODE)) {
        // A target of another kind is nothing a slot carries.
        continue;
      }
      let tok = tokenFor(slot, ref);
      if (src === 0 && tok === 0) {
        // Absent and unnamed: only absent referents are ever made up (§6.2).
        tok = coin(slot, ref, tick);
        if (tok === 0) continue;
      } else if (tok !== 0) {
        used(slot, tok, ref, tick);
      }
      ptSrc[n0 + n] = src;
      ptRef[n0 + n] = pref;
      ptCue[n0 + n] = pcue;
      toks[n0 + n] = tok;
      if (src !== 0) tally[ActTally.SLOTS_POINTED] += 1;
      if (tok !== 0) tally[ActTally.SLOTS_TOKEN] += 1;
      n++;
    }
    u8(MC.msgN.name)[slot] = n;
    tally[ActTally.SLOTS_SAID] += n;
    draftOf = -1;
  }

  // ---- taking in (§6.8.4)

  function takeIn(acts: Acts, tick: number): void {
    const alive = agents.alive.data;
    const ids = agents.id.data;
    const kind = u8(AC.actKind.name);
    const end = u8(AC.actEnd.name);
    const source = u8(AC.actSource.name);
    const refOf = f64(AC.actRef.name);
    const started = f64(AC.actStart.name);
    const seenAct = u8(SEEN_COLUMNS.seenAct.name);
    const x = f64('x');
    const y = f64('y');
    const v2 = ACTS.voiceM * ACTS.voiceM;
    const limit = acts.limitTicks(Act.SIGNAL);
    const hw = agents.highWater;
    for (let s = 0; s < hw; s++) {
      if (alive[s] !== 1 || kind[s] !== Act.SIGNAL || end[s] !== ActEnd.GOING) continue;
      // Stood signalling this tick, within voice range of the person addressed (§6.8.1, what others see).
      if (seenAct[s] === Act.SIGNAL) {
        const speaker = ids[s];
        const to = refOf[s];
        let delivered = false;
        for (let b = 0; b < hw; b++) {
          if (b === s || alive[b] !== 1 || kind[b] !== Act.ATTEND || end[b] !== ActEnd.GOING) continue;
          if (source[b] !== PerceptSource.AGENT || refOf[b] !== speaker) continue;
          const dx = x[b] - x[s];
          const dy = y[b] - y[s];
          if (dx * dx + dy * dy > v2) continue;
          receive(b, s, speaker, tick);
          if (ids[b] === to) delivered = true;
        }
        if (delivered) {
          acts.endAct(s, ActEnd.DONE);
          tally[ActTally.MESSAGES_DELIVERED] += 1;
          continue;
        }
      }
      if (tick - started[s] >= limit - 1) acts.endAct(s, ActEnd.FAILED);
    }
  }

  /** Listener `b` takes in the message of speaker `s` (id `speaker`) at `tick`; a later message overwrites one not decoded. */
  function receive(b: number, s: number, speaker: number, tick: number): void {
    const n = u8(MC.msgN.name)[s];
    const from = s * M;
    const to = b * M;
    const sp = u8(MC.msgPtSrc.name);
    const sr = f64(MC.msgPtRef.name);
    const sc = u32(MC.msgPtCue.name);
    const st = u32(MC.msgTok.name);
    const sm = u8(MC.msgMime.name);
    const hp = u8(HC.heardPtSrc.name);
    const hr = f64(HC.heardPtRef.name);
    const hc = u32(HC.heardPtCue.name);
    const ht = u32(HC.heardTok.name);
    const hm = u8(HC.heardMime.name);
    for (let q = 0; q < M; q++) {
      hp[to + q] = sp[from + q];
      hr[to + q] = sr[from + q];
      hc[to + q] = sc[from + q];
      ht[to + q] = st[from + q];
      hm[to + q] = sm[from + q];
    }
    u8(HC.heardN.name)[b] = n;
    f64(HC.heardTick.name)[b] = tick;
    u32(HC.heardFrom.name)[b] = speaker;
    const x = f64('x')[s];
    const y = f64('y')[s];
    u32(HC.heardPlace.name)[b] = cue(CueKind.PLACE, Math.floor(y / PERCEPTION.placeM) * placeColumns + Math.floor(x / PERCEPTION.placeM));
    tally[ActTally.MESSAGES_TAKEN_IN] += 1;
  }

  // ---- decode (§6.8.6)

  const decoded = new Decoded();
  const ptCue = new Uint32Array(M);
  const context = new Uint32Array(2 + 2 + 2 * SIGNALS.heardRecords);
  const situation = new Uint32Array(SIGNALS.heardCandidates);

  /** Does `look` name the person with id `id` (a percept of a person, not a shape)? */
  function names(look: Percepts, id: number): boolean {
    for (let i = 0; i < look.n; i++) {
      if (look.source[i] === PerceptSource.AGENT && look.ref[i] === id && cueKind(look.cue[i]) === CueKind.INDIVIDUAL) return true;
    }
    return false;
  }

  /**
   * The listener's own cue for a pointing (§6.8.6 item 1), 0 if its look does not perceive what was pointed at: a
   * person it names, or itself ("at me", its own person); the place the speaker stood in, when it names the speaker;
   * a cell, object or animal group it sees (on a cell with several things, the one of the speaker's cue if seen there,
   * else the nearest).
   */
  function pointed(self: number, look: Percepts, src: number, ref: number, spoken: number, speakerNamed: boolean): number {
    if (src === POINT_PLACE) return speakerNamed ? spoken : 0;
    if (src === PerceptSource.AGENT && ref === self) return cue(CueKind.INDIVIDUAL, self);
    let at = -1;
    for (let i = 0; i < look.n; i++) {
      if (look.source[i] !== src || look.ref[i] !== ref) continue;
      if (src === PerceptSource.AGENT && cueKind(look.cue[i]) !== CueKind.INDIVIDUAL) continue;
      if (look.cue[i] === spoken) return spoken;
      if (at < 0 || look.dist[i] < look.dist[at]) at = i;
    }
    return at >= 0 ? look.cue[at] : 0;
  }

  /** Add `c` to the decoded cues, once. */
  function obtained(c: number): void {
    for (let i = 0; i < decoded.n; i++) if (decoded.cue[i] === c) return;
    decoded.cue[decoded.n++] = c;
  }

  /** Add `c` to the situation's candidates, once, if it is a kind a token can refer to and there is room. */
  function candidate(self: number, c: number, n: number): number {
    if (c === SELF_CUE) c = cue(CueKind.INDIVIDUAL, self);
    const k = cueKind(c);
    if (k !== CueKind.CLASS && k !== CueKind.INDIVIDUAL && k !== CueKind.PLACE && k !== CueKind.NODE) return n;
    if (n === SIGNALS.heardCandidates) return n;
    for (let i = 0; i < n; i++) if (situation[i] === c) return n;
    situation[n] = c;
    return n + 1;
  }

  function decode(
    slot: number,
    look: Percepts,
    tick: number,
    contextOf: ((slot: number, look: Percepts, records: number, out: Uint32Array) => number) | undefined,
    rate: number,
  ): boolean {
    decoded.n = 0;
    decoded.acts = 0;
    decoded.from = 0;
    const heardN = u8(HC.heardN.name);
    const n = heardN[slot];
    if (n === 0) return false;
    heardN[slot] = 0;
    // Nothing is learned by a body in the tick it was spawned (the blank-slate rule).
    if (f64('spawnTick')[slot] === tick) return false;
    const self = agents.id.data[slot];
    const speaker = u32(HC.heardFrom.name)[slot];
    const speakerNamed = names(look, speaker);
    if (speakerNamed) decoded.from = speaker;
    tally[ActTally.MESSAGES_DECODED] += 1;
    const o = slot * M;
    const hp = u8(HC.heardPtSrc.name);
    const hr = f64(HC.heardPtRef.name);
    const hc = u32(HC.heardPtCue.name);
    const ht = u32(HC.heardTok.name);
    const hm = u8(HC.heardMime.name);
    // 1–2. Pointings and mimes.
    for (let q = 0; q < n; q++) {
      ptCue[q] = 0;
      const src = hp[o + q];
      if (src !== 0) {
        tally[ActTally.POINTINGS_HEARD] += 1;
        const c = pointed(self, look, src, hr[o + q], hc[o + q], speakerNamed);
        if (c !== 0) {
          ptCue[q] = c;
          obtained(c);
          tally[ActTally.POINTINGS_DECODED] += 1;
        }
      }
      const mime = hm[o + q];
      if (mime !== 0) {
        tally[ActTally.MIMES_HEARD] += 1;
        if (speakerNamed) {
          decoded.act[decoded.acts++] = mime;
          tally[ActTally.MIMES_DECODED] += 1;
        }
      }
    }
    // 3. Tokens: learned from, then read.
    let k = -1;
    for (let q = 0; q < n; q++) {
      const tok = ht[o + q];
      if (tok === 0) continue;
      tally[ActTally.TOKENS_HEARD] += 1;
      if (ptCue[q] !== 0) {
        // Named while pointed at: the pointing's cue alone, weight 1 (§6.3 (a), (c)).
        tally[ActTally.TOKENS_GROUNDED] += 1;
        if (rate > 0) strengthen(slot, tok, ptCue[q], rate, tick);
      } else {
        // What is active now and just before, each an equal share (§6.3 (b)), gathered once a message.
        if (k < 0) {
          k = candidate(self, look.place, 0);
          const m = contextOf ? contextOf(slot, look, SIGNALS.heardRecords, context) : 0;
          for (let i = 0; i < m; i++) k = candidate(self, context[i], k);
          for (let i = 0; i < n; i++) if (ptCue[i] !== 0) k = candidate(self, ptCue[i], k);
        }
        const dw = k > 0 ? rate / k : 0;
        if (dw > 0) for (let i = 0; i < k; i++) strengthen(slot, tok, situation[i], dw, tick);
      }
      const meaning = meaningOf(slot, tok);
      if (meaning !== 0) {
        obtained(meaning);
        tally[ActTally.TOKENS_READ] += 1;
      }
    }
    return true;
  }

  return {
    refresh,
    draft,
    commit,
    takeIn,
    decode,
    decoded,
    tokenFor,
    meaningOf,
    lexiconSize(slot) {
      let n = 0;
      for (let e = 0; e < L; e++) if (lexTok[slot * L + e] !== 0) n++;
      return n;
    },
  };
}
