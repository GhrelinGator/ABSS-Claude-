// Signals, Floor 1 (docs/DESIGN.md §6.8; 5.2): what a speaker says when it signals at a person (encode,
// §6.8.3), its own lexicon (§6.8.5), making up tokens (§6.2), and who takes a message in (§6.8.4). Nothing is
// decoded yet (5.3), so a message changes nothing a listener knows: a run differs from one without signals only
// by the time spent signalling and attending, and the draws that choosing among more candidates takes.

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
   * What a token means to an agent (§6.8.5): the referent with the largest weight among the token's entries, if
   * that weight is at least this share of the token's summed weight, and the sum is at least `meaningLeast`.
   */
  meaningShare: 0.5,
  meaningLeast: 1,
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
 * Phase 5 description); `coining` false makes up no token, so messages are pointing and mime only. Both default true.
 */
export interface SignalOptions {
  signals?: boolean;
  coining?: boolean;
}

export function declareSignals(state: SimState): void {
  for (const spec of Object.values(MESSAGE_COLUMNS)) state.agents.ensureColumn(spec);
  for (const spec of Object.values(HEARD_COLUMNS)) state.agents.ensureColumn(spec);
  for (const spec of Object.values(LEXICON_COLUMNS)) state.agents.ensureColumn(spec);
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
    if (tok === 0) return 0;
    const base = slot * L;
    let sum = 0;
    let best = 0;
    let bestW = 0;
    for (let e = 0; e < L; e++) {
      if (lexTok[base + e] !== tok) continue;
      const w = lexW[base + e];
      sum += w;
      const r = lexRef[base + e];
      if (best === 0 || w > bestW || (w === bestW && r < best)) {
        best = r;
        bestW = w;
      }
    }
    return sum >= SIGNALS.meaningLeast && bestW >= SIGNALS.meaningShare * sum ? best : 0;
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

  return {
    refresh,
    draft,
    commit,
    takeIn,
    tokenFor,
    meaningOf,
    lexiconSize(slot) {
      let n = 0;
      for (let e = 0; e < L; e++) if (lexTok[slot * L + e] !== 0) n++;
      return n;
    },
  };
}
