// A message's shape on the bodies (docs/DESIGN.md §6.8.1, §6.8.2, §6.8.4): the four slots a speaker's signal
// carries while its act runs, and the four a listener has taken in and not yet decoded. Body state, like the
// act's own columns: what is said and heard, not what anyone learned from it. Kept apart from acts and signals
// so that both can read it.

import type { ColumnSpec } from '../core/store.ts';

/** Slots a message holds (§0.4's K = 4, §6.8.2). */
export const MESSAGE_SLOTS = 4;

/**
 * What a slot's pointing points at, beyond the percept sources (PerceptSource CELL 1, OBJECT 2, ANIMAL 3, AGENT 4):
 * the place the speaker stands in, its 400 m square (§6.8.2), with the place's cue in the pointing's cue.
 */
export const POINT_PLACE = 5;

/**
 * The message a speaker's signal carries (§6.8.1): fixed when the act begins, kept while it runs. Per slot a
 * pointing (its source, 0 for none; what it refers to; the speaker's cue for it), a token (0 for none) and a mime
 * (an act kind, 0 for none).
 */
export const MESSAGE_COLUMNS = {
  msgN: { name: 'msgN', dtype: 'u8', category: 'body' },
  msgPtSrc: { name: 'msgPtSrc', dtype: 'u8', category: 'body', width: MESSAGE_SLOTS },
  msgPtRef: { name: 'msgPtRef', dtype: 'f64', category: 'body', width: MESSAGE_SLOTS },
  msgPtCue: { name: 'msgPtCue', dtype: 'u32', category: 'body', width: MESSAGE_SLOTS },
  msgTok: { name: 'msgTok', dtype: 'u32', category: 'body', width: MESSAGE_SLOTS },
  msgMime: { name: 'msgMime', dtype: 'u8', category: 'body', width: MESSAGE_SLOTS },
} as const satisfies Record<string, ColumnSpec>;

/**
 * The message a listener took in and has not yet decoded (§6.8.4): its slots as the speaker's, the tick it was
 * taken in, the speaker's id and the place the speaker stood in (a place cue). `heardN` 0: nothing waiting.
 */
export const HEARD_COLUMNS = {
  heardN: { name: 'heardN', dtype: 'u8', category: 'body' },
  heardPtSrc: { name: 'heardPtSrc', dtype: 'u8', category: 'body', width: MESSAGE_SLOTS },
  heardPtRef: { name: 'heardPtRef', dtype: 'f64', category: 'body', width: MESSAGE_SLOTS },
  heardPtCue: { name: 'heardPtCue', dtype: 'u32', category: 'body', width: MESSAGE_SLOTS },
  heardTok: { name: 'heardTok', dtype: 'u32', category: 'body', width: MESSAGE_SLOTS },
  heardMime: { name: 'heardMime', dtype: 'u8', category: 'body', width: MESSAGE_SLOTS },
  heardTick: { name: 'heardTick', dtype: 'f64', category: 'body' },
  heardFrom: { name: 'heardFrom', dtype: 'u32', category: 'body' },
  heardPlace: { name: 'heardPlace', dtype: 'u32', category: 'body' },
} as const satisfies Record<string, ColumnSpec>;
