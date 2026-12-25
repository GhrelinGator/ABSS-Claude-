// Phase 5's checks (docs/DESIGN.md §8.5; 5.5, D-123): each fires on a scripted positive control and stays quiet on
// its null (§8.3 item 2; GUARDRAILS.md §4 step 2). Every fixture here is scripted and never part of a run.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contentByLight, followedWithin, lexiconConvergence, lexiconReadings, nightEffect, seededUniform, shareTest } from '../../src/analysis/index.ts';
import type { Reading, Said } from '../../src/analysis/index.ts';
import { LEXICON_COLUMNS, SIGNALS } from '../../src/sim/readonly.ts';
import type { SimView, StoreView } from '../../src/sim/readonly.ts';

/** Readings of three tokens shared by five holders each, and 30 tokens held by one, meanings among cues 1–10. */
function lexicon(sharedMeaning: (token: number, holder: number) => number): Reading[] {
  const out: Reading[] = [];
  for (let t = 1; t <= 3; t++) for (let h = 1; h <= 5; h++) out.push({ holder: h + 5 * (t - 1), token: 1000 + t, meaning: sharedMeaning(t, h) });
  const rand = seededUniform(7);
  for (let k = 0; k < 30; k++) out.push({ holder: 100 + k, token: 2000 + k, meaning: 1 + Math.floor(rand() * 10) });
  return out;
}

test('D5: a token its holders read alike is found against the shuffled-token null', () => {
  const r = lexiconConvergence([lexicon((t) => t)], 2_000, 1);
  assert.equal(r.sharedTokens, 3);
  assert.equal(r.pairs, 30);
  assert.equal(r.alike, 30);
  assert.equal(r.agreement, 1);
  assert.ok(r.expected < 10, `expected ${r.expected}`);
  assert.ok(r.p < 0.01, `p ${r.p}`);
});

test('D5: holders who each read a shared token differently give nothing, and no shared token gives p 1', () => {
  const r = lexiconConvergence([lexicon((t, h) => h + 5 * (t - 1))], 2_000, 1);
  assert.equal(r.alike, 0);
  assert.ok(r.p > 0.5, `p ${r.p}`);
  const none = lexiconConvergence([[{ holder: 1, token: 5, meaning: 3 }, { holder: 2, token: 6, meaning: 3 }]], 100, 1);
  assert.equal(none.pairs, 0);
  assert.equal(none.p, 1);
  // Runs are shuffled apart: agreement within each of two runs is still found.
  const two = lexiconConvergence([lexicon((t) => t), lexicon((t) => t)], 2_000, 1);
  assert.equal(two.pairs, 60);
  assert.ok(two.p < 0.01);
});

test('D5: lexiconReadings reads the living minds by the rule minds use', () => {
  const L = SIGNALS.lexicon;
  const n = 3;
  const cols: Record<string, ArrayLike<number>> = {
    alive: [1, 1, 0],
    sex: [1, 2, 1],
    id: [11, 12, 13],
    [LEXICON_COLUMNS.lexTok.name]: new Uint32Array(n * L),
    [LEXICON_COLUMNS.lexRef.name]: new Uint32Array(n * L),
    [LEXICON_COLUMNS.lexW.name]: new Float32Array(n * L),
  };
  const set = (slot: number, e: number, tok: number, ref: number, w: number) => {
    (cols[LEXICON_COLUMNS.lexTok.name] as Uint32Array)[slot * L + e] = tok;
    (cols[LEXICON_COLUMNS.lexRef.name] as Uint32Array)[slot * L + e] = ref;
    (cols[LEXICON_COLUMNS.lexW.name] as Float32Array)[slot * L + e] = w;
  };
  set(0, 0, 77, 500, 1.5); // understood
  set(0, 1, 77, 600, 0.5); // a weaker referent of the same token
  set(0, 2, 88, 700, 0.4); // below the meaning bar
  set(1, 5, 77, 500, 2);
  set(2, 0, 77, 500, 3); // dead
  const agents = {
    name: 'agents',
    count: 2,
    highWater: n,
    hasColumn: (c: string) => c in cols,
    columnWidth: () => 1,
    column: (c: string) => cols[c],
  } as unknown as StoreView;
  const view = { agents } as unknown as SimView;
  const r = lexiconReadings(view);
  assert.deepEqual(r, [
    { holder: 11, token: 77, meaning: 500 },
    { holder: 12, token: 77, meaning: 500 },
  ]);
});

function messages(nDay: number, absentDay: number, nNight: number, absentNight: number, fire = 0): Said[] {
  const out: Said[] = [];
  for (let i = 0; i < nDay; i++) out.push({ absent: i < absentDay, night: false, nearFire: false });
  for (let i = 0; i < nNight; i++) out.push({ absent: i < absentNight, night: true, nearFire: i < fire });
  return out;
}

test('D9: absent content concentrated at night is found against the shuffled-night null', () => {
  const r = contentByLight([messages(200, 20, 100, 50, 30)], 2_000, 1);
  assert.equal(r.messages, 300);
  assert.deepEqual(r.day, { n: 200, absent: 20 });
  assert.deepEqual(r.nightFire, { n: 30, absent: 30 });
  assert.deepEqual(r.nightAway, { n: 70, absent: 20 });
  assert.equal(r.shareNight, 0.5);
  assert.ok(Math.abs(r.expected - (100 * 70) / 300) < 1e-9);
  assert.ok(r.p < 0.001, `p ${r.p}`);
  assert.ok(Math.abs(nightEffect(messages(200, 20, 100, 50)) - 0.4) < 1e-12);
});

test('D9: the same share by day and night gives nothing; no night gives p 1 and an effect of 0', () => {
  const r = contentByLight([messages(200, 40, 100, 20)], 2_000, 1);
  assert.ok(Math.abs(r.statistic) < 1e-9);
  assert.ok(r.p > 0.3, `p ${r.p}`);
  const less = contentByLight([messages(200, 100, 100, 10)], 2_000, 1);
  assert.ok(less.p > 0.99, `p ${less.p}`);
  const day = contentByLight([messages(50, 5, 0, 0)], 100, 1);
  assert.equal(day.p, 1);
  assert.equal(nightEffect(messages(50, 5, 0, 0)), 0);
});

test('recruiting: followedWithin counts the same body acting within the window after, not at or before', () => {
  const acts = [
    { agent: 1, tick: 10 },
    { agent: 1, tick: 50 },
    { agent: 2, tick: 15 },
  ];
  const out = followedWithin(
    [
      { agent: 1, tick: 10 }, // the act at 10 is not after; 50 is beyond 10 + 36
      { agent: 1, tick: 14 }, // 50 = 14 + 36: within
      { agent: 2, tick: 0 }, // 15 within
      { agent: 3, tick: 0 }, // no acts
      { agent: 1, tick: 50 },
    ],
    acts,
    36,
  );
  assert.deepEqual(out, [false, true, true, false, false]);
});

test('recruiting: shareTest finds a higher share and stays quiet on equal ones', () => {
  const bools = (n: number, hits: number) => Array.from({ length: n }, (_, i) => i < hits);
  const r = shareTest(bools(100, 40), bools(200, 10), 2_000, 1);
  assert.equal(r.shareA, 0.4);
  assert.equal(r.shareB, 0.05);
  assert.ok(r.p < 0.001, `p ${r.p}`);
  const same = shareTest(bools(100, 10), bools(200, 20), 2_000, 1);
  assert.ok(same.p > 0.3, `p ${same.p}`);
  assert.equal(shareTest([], bools(3, 1)).p, 1);
});
