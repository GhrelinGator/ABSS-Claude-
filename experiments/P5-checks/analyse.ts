// 5.5's analysis (preregistration.md, written before any real run): reads experiments/P5-checks/out/ and prints the
// markdown of logs/analysis.md, each check's minimum first, then its tests, as preregistered.
//
//   node experiments/P5-checks/analyse.ts

import { readFileSync, readdirSync } from 'node:fs';
import { contentByLight, followedWithin, lexiconConvergence, median, nightEffect, rankTest, shareTest } from '../../src/analysis/index.ts';
import type { Reading, Said } from '../../src/analysis/index.ts';
import { AnimalKind } from '../../src/sim/world/animals.ts';

const here = new URL('.', import.meta.url).pathname;
const CONDS = ['S', 'N', 'C0', 'L0'];
const CAUSES = ['', 'starvation', 'dehydration', 'hyperthermia', 'hypothermia', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poisoning', 'animal'];
/** 6 hours of 10-minute ticks: the window after a message in which a listener's strike counts (preregistered). */
const WINDOW = 36;
const LARGE = new Set<number>([AnimalKind.DEER, AnimalKind.AUROCHS]);
const MIN = 20;

interface Run {
  seed: number;
  cond: string;
  days: number;
  hash: string;
  alive48: number;
  deaths48: number[];
  tally: Record<string, number>;
  killed: { deer: number; aurochs: number; wolf: number; cat: number };
  readings: Reading[];
  daily: Array<{ day: number; readings: number; sharedTokens: number; pairs: number; alike: number }>;
  signals: Array<Said & { tick: number; slots: number; pointed: number; tokens: number }>;
  heard: Array<{ listener: number; tick: number; from: number }>;
  attends: Array<{ agent: number; tick: number }>;
  strikes: Array<{ agent: number; tick: number; kind: number }>;
}

const files = readdirSync(`${here}out`).filter((f) => f.endsWith('.json'));
const runs: Run[] = files.map((f) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8')));
const arm = (c: string) => runs.filter((r) => r.cond === c).sort((a, b) => a.seed - b.seed);
const A = Object.fromEntries(CONDS.map((c) => [c, arm(c)])) as Record<string, Run[]>;
const S = A.S;
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const fmt = (p: number) => (p < 0.0001 ? '< 0.0001' : p.toFixed(4));
const range = (xs: number[]) => (xs.length ? `median ${median(xs)}, ${Math.min(...xs)}–${Math.max(...xs)}` : '—');

const lines: string[] = [];
const p = (s = '') => lines.push(s);
p(`# 5.5 checks: seeds ${S.map((r) => r.seed).join(', ')}, ${S[0]?.days} days, 100 founders`);
p();
p('Written by `analyse.ts` from `out/`. S: the real pipeline (5.4 as built); N: `{ signals: false }`; C0: `{ coining: false }`; L0: no darkness penalty to sight.');
p();
p('## Runs');
p();
p('| seed | S alive d48 | N | C0 | L0 | S hash |');
p('|---|---|---|---|---|---|');
const at = (c: string, seed: number) => A[c].find((r) => r.seed === seed)?.alive48 ?? '—';
for (const r of S) p(`| ${r.seed} | ${r.alive48} | ${at('N', r.seed)} | ${at('C0', r.seed)} | ${at('L0', r.seed)} | \`${r.hash.slice(0, 12)}\` |`);
p(`| **sum** | **${sum(S.map((r) => r.alive48))}** | **${sum(A.N.map((r) => r.alive48))}** | **${sum(A.C0.map((r) => r.alive48))}** | **${sum(A.L0.map((r) => r.alive48))}** | |`);
p();
p('Recorded against the tallies (S, all seeds): signals begun ' + `${sum(S.map((r) => r.signals.length))} against ${sum(S.map((r) => r.tally.SIGNAL_BEGUN))}; messages taken in ${sum(S.map((r) => r.heard.length))} against ${sum(S.map((r) => r.tally.MESSAGES_TAKEN_IN))}.`);
p();
p('Deaths in days 1–48 by cause:');
p();
p('| cause | S | N | C0 | L0 |');
p('|---|---|---|---|---|');
CAUSES.forEach((c, i) => {
  if (!c) return;
  const v = CONDS.map((k) => sum(A[k].map((r) => r.deaths48[i] ?? 0)));
  if (v.some((n) => n > 0)) p(`| ${c} | ${v.join(' | ')} |`);
});

// ---- D5
p();
p('## D5, lexicon convergence');
p();
const d5 = lexiconConvergence(S.map((r) => r.readings), 10_000, 1);
const seedsShared = S.filter((r) => lexiconConvergence([r.readings], 1, 1).sharedTokens > 0).length;
const d5ok = d5.pairs >= MIN && seedsShared >= 4;
p(`Minimum (pooled pairs of living minds understanding the same token at day 48 at least ${MIN}, and a shared token in at least 4 of S's seeds): pairs ${d5.pairs}, seeds with a shared token ${seedsShared}. **${d5ok ? 'Met' : 'Not met: not testable at this size'}.**`);
p();
p(`S at day 48: ${d5.readings} readings (tokens understood, summed over minds), ${d5.sharedTokens} tokens understood by two or more, ${d5.pairs} pairs, ${d5.alike} alike; expected under the shuffled-token null ${d5.expected.toFixed(2)}, p ${fmt(d5.p)}${d5ok ? '' : ' (reported, not tested)'}.`);
const per = (r: Run) => {
  const c = lexiconConvergence([r.readings], 10_000, r.seed);
  return c.pairs > 0 ? c.alike - c.expected : 0;
};
const eS = S.map(per);
const eC = A.C0.map(per);
const rk5 = rankTest(eS, eC);
p(`(2) per-seed alike − expected, S against C0: S ${eS.map((x) => x.toFixed(2)).join(', ')}; C0 ${eC.map((x) => x.toFixed(2)).join(', ')}; U ${rk5.u}, p ${fmt(rk5.p)}${d5ok ? '' : ' (reported, not tested)'}.`);
p(`C0 at day 48: ${sum(A.C0.map((r) => r.readings.length))} readings (no token exists with nothing coined). L0: ${sum(A.L0.map((r) => r.readings.length))}. N: ${sum(A.N.map((r) => r.readings.length))}.`);
const maxDay = (r: Run, k: 'sharedTokens' | 'pairs' | 'readings') => Math.max(0, ...r.daily.map((d) => d[k]));
p(`Described, any day of 48 (S, per seed): the most tokens understood by two or more living minds ${range(S.map((r) => maxDay(r, 'sharedTokens')))}; the most pairs ${range(S.map((r) => maxDay(r, 'pairs')))}; the most readings ${range(S.map((r) => maxDay(r, 'readings')))}.`);

// ---- Dialects
p();
p('## Dialects');
p();
p('Not run, as preregistered: the harness starts founders in one disc, and dialects presuppose tokens shared within a region (D5).');

// ---- D9
p();
p('## D9, absent referents by light');
p();
const said = (r: Run) => r.signals.map((s) => ({ absent: s.absent, night: s.night, nearFire: s.nearFire }));
const d9 = contentByLight(S.map(said), 10_000, 1);
const nightN = d9.nightAway.n + d9.nightFire.n;
const absentN = d9.day.absent + d9.nightAway.absent + d9.nightFire.absent;
const d9ok = nightN >= MIN && d9.day.n >= MIN && absentN >= MIN;
p(`Minimum (pooled over S: at least ${MIN} messages begun at night, ${MIN} by day and ${MIN} with an absent referent): night ${nightN}, day ${d9.day.n}, absent ${absentN}. **${d9ok ? 'Met' : 'Not met: not testable at this size'}.**`);
p();
p('| arm | by day (absent / n) | night, away from fire | night, near fire | absent share by day | at night |');
p('|---|---|---|---|---|---|');
for (const c of CONDS) {
  if (c === 'N') continue;
  const x = contentByLight(A[c].map(said), 1, 1);
  p(`| ${c} | ${x.day.absent} / ${x.day.n} | ${x.nightAway.absent} / ${x.nightAway.n} | ${x.nightFire.absent} / ${x.nightFire.n} | ${x.shareDay.toFixed(3)} | ${x.shareNight.toFixed(3)} |`);
}
p();
p(`(1) S, absent messages at night ${d9.observed} against ${d9.expected.toFixed(2)} expected under the shuffled-night null, p ${fmt(d9.p)}${d9ok ? '' : ' (reported, not tested)'}.`);
const nS = S.map((r) => nightEffect(said(r)));
const nL = A.L0.map((r) => nightEffect(said(r)));
const rk9 = rankTest(nS, nL);
p(`(2) per-seed night − day absent share, S against L0: S ${nS.map((x) => x.toFixed(2)).join(', ')}; L0 ${nL.map((x) => x.toFixed(2)).join(', ')}; U ${rk9.u}, p ${fmt(rk9.p)}${d9ok ? '' : ' (reported, not tested)'}.`);
const fireOk = d9.nightFire.n >= MIN;
p(`Near fire: ${d9.nightFire.n} messages at night near a fire in S (minimum ${MIN}): **${fireOk ? 'testable' : 'not testable at this size'}**.`);
if (fireOk) {
  const night = S.flatMap(said).filter((s) => s.night);
  const ft = shareTest(night.filter((s) => s.nearFire).map((s) => s.absent), night.filter((s) => !s.nearFire).map((s) => s.absent), 10_000, 1);
  p(`At night, absent share near a fire ${ft.shareA.toFixed(3)} (${ft.hitsA}/${ft.nA}) against away ${ft.shareB.toFixed(3)} (${ft.hitsB}/${ft.nB}), p ${fmt(ft.p)}.`);
}
const slots = S.flatMap((r) => r.signals);
p(`Described (S): ${slots.length} messages, ${sum(slots.map((s) => s.slots))} slots, ${sum(slots.map((s) => s.pointed))} pointed at, ${sum(slots.map((s) => s.tokens))} with a token.`);

// ---- Recruiting
p();
p('## Recruiting');
p();
const large = (r: Run) => r.strikes.filter((s) => LARGE.has(s.kind)).map((s) => ({ agent: s.agent, tick: s.tick }));
const outS = S.flatMap((r) => followedWithin(r.heard.map((h) => ({ agent: h.listener, tick: h.tick })), large(r), WINDOW));
const outN = A.N.flatMap((r) => followedWithin(r.attends, large(r), WINDOW));
const recruited = outS.filter(Boolean).length;
const rOk = recruited >= MIN;
p(`Minimum (pooled over S: at least ${MIN} messages taken in followed within 6 hours by the listener beginning a strike on a deer or aurochs group): ${recruited} of ${outS.length}. **${rOk ? 'Met' : 'Not met: not testable at this size'}.**`);
p();
const st = shareTest(outS, outN, 10_000, 1);
p(`(1) share followed by such a strike: S after a message taken in ${st.shareA.toFixed(4)} (${st.hitsA}/${st.nA}); N after attending a person within 23 m ${st.shareB.toFixed(4)} (${st.hitsB}/${st.nB}); p ${fmt(st.p)}${rOk ? '' : ' (reported, not tested)'}.`);
const outSa = S.flatMap((r) => followedWithin(r.attends, large(r), WINDOW));
p(`Described: S after attending a person within 23 m ${(outSa.filter(Boolean).length / Math.max(1, outSa.length)).toFixed(4)} (${outSa.filter(Boolean).length}/${outSa.length}).`);
const kills = (r: Run) => r.killed.deer + r.killed.aurochs;
const rkR = rankTest(S.map(kills), A.N.map(kills));
p(`(2) deer and aurochs killed by persons a seed, S against N: S ${S.map(kills).join(', ')}; N ${A.N.map(kills).join(', ')}; U ${rkR.u}, p ${fmt(rkR.p)}${rOk ? '' : ' (reported, not tested)'}.`);
p();
p('| arm | strikes begun on deer or aurochs | on wolves or cats | deer killed | aurochs killed | wolves and cats killed |');
p('|---|---|---|---|---|---|');
for (const c of CONDS) {
  const rs = A[c];
  const big = sum(rs.map((r) => r.strikes.filter((s) => LARGE.has(s.kind)).length));
  const pred = sum(rs.map((r) => r.strikes.filter((s) => s.kind === AnimalKind.WOLF || s.kind === AnimalKind.CAT).length));
  p(`| ${c} | ${big} | ${pred} | ${sum(rs.map((r) => r.killed.deer))} | ${sum(rs.map((r) => r.killed.aurochs))} | ${sum(rs.map((r) => r.killed.wolf + r.killed.cat))} |`);
}
console.log(lines.join('\n'));
