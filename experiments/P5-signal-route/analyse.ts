// Side item 28's summary (D-124): reads out/<cond>-<seed>.json from route.ts and writes logs/analysis.md.
//
//   node experiments/P5-signal-route/analyse.ts
//
// The primary measure and its rule are preregistration.md's: S, seeds 11–18, days 1–24, eating's and drinking's
// probability lost at choices that held a signal candidate, as a share of S's eating and drinking probability over all
// choices in those days (material at 2% or more, negligible under 0.5% for both, small between).

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const here = new URL('.', import.meta.url).pathname;
interface Run {
  seed: number; cond: string; days: number; founders: number; hash: string; seconds: number; perDay: number;
  check: { choices: number; acts: number; heardSkipped: number; goneSkipped: number };
  cats: string[]; aliveEnd: number[]; deaths24: Record<string, number>; deaths48: Record<string, number>;
  choicesN: number[]; wins: number[]; mass: number[]; hungry: number[]; thirsty: number[];
  sig: number[]; sigMassWith: number[]; sigMassWithout: number[]; sigWinWith: number[]; sigWinWithout: number[];
  flow: number[]; budget: number[];
}
const runs: Run[] = readdirSync(`${here}out`).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8')));
const CAT = runs[0].cats;
const NCAT = CAT.length;
const SG = 13;
const E = 6;
const EAT = [0, 1, 2];
const DRINK = CAT.indexOf('drink');
const SIGNAL = CAT.indexOf('signal');
const A = [11, 12, 13, 14, 15, 16, 17, 18];
const B = [19, 20, 21, 22, 23, 24, 25, 26];
const get = (cond: string, seeds: number[]) => runs.filter((r) => r.cond === cond && seeds.includes(r.seed)).sort((a, b) => a.seed - b.seed);
const days = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from - 1 + i); // 1-based inclusive → indices
const sumOver = (rs: Run[], f: (r: Run, d: number) => number, ds: number[]) => rs.reduce((t, r) => t + ds.reduce((u, d) => u + f(r, d), 0), 0);
const pct = (x: number, dp = 2) => `${(100 * x).toFixed(dp)}%`;
const f = (x: number, dp = 2) => x.toFixed(dp);
const lines: string[] = [];
const say = (s = '') => lines.push(s);

// ---- the hashes against 5.5's
const ref = new Map<string, string>();
for (const line of readFileSync(`${here}../P5-checks/logs/runs.txt`, 'utf8').split('\n')) {
  const m = /^(\w+) seed (\d+): hash ([0-9a-f]+)/.exec(line);
  if (m) ref.set(`${m[1]}-${m[2]}`, m[3]);
}
let matched = 0;
const mism: string[] = [];
for (const r of runs) {
  if (ref.get(`${r.cond}-${r.seed}`) === r.hash) matched++;
  else mism.push(`${r.cond}-${r.seed}`);
}
say('# P5 signal route: analysis');
say();
say(`Written by \`analyse.ts\` from ${runs.length} runs of \`route.ts\`. Seeds 11–18 carry the rule; 19–26 are reported beside them.`);
say();
say(`- **Hashes at day 48 equal to 5.5's for the same condition and seed:** ${matched} of ${runs.length}${mism.length ? ` (differ: ${mism.join(', ')})` : ''}.`);
say(`- **Choices recomputed exactly:** ${runs.reduce((t, r) => t + r.check.choices, 0).toLocaleString('en-US')}; acts checked against the act begun ${runs.reduce((t, r) => t + r.check.acts, 0).toLocaleString('en-US')} (${runs.reduce((t, r) => t + r.check.goneSkipped, 0)} skipped: the chooser died in the tick; ${runs.reduce((t, r) => t + r.check.heardSkipped, 0)} walks to a thing heard of).`);
say();

// ---- primary
function share(rs: Run[], ds: number[]) {
  const eatWith = sumOver(rs, (r, d) => EAT.reduce((t, c) => t + r.sigMassWith[d * NCAT + c], 0), ds);
  const eatWithout = sumOver(rs, (r, d) => EAT.reduce((t, c) => t + r.sigMassWithout[d * NCAT + c], 0), ds);
  const eatAll = sumOver(rs, (r, d) => EAT.reduce((t, c) => t + r.mass[d * NCAT + c], 0), ds);
  const drWith = sumOver(rs, (r, d) => r.sigMassWith[d * NCAT + DRINK], ds);
  const drWithout = sumOver(rs, (r, d) => r.sigMassWithout[d * NCAT + DRINK], ds);
  const drAll = sumOver(rs, (r, d) => r.mass[d * NCAT + DRINK], ds);
  const eatWinWith = sumOver(rs, (r, d) => EAT.reduce((t, c) => t + r.sigWinWith[d * NCAT + c], 0), ds);
  const eatWinWithout = sumOver(rs, (r, d) => EAT.reduce((t, c) => t + r.sigWinWithout[d * NCAT + c], 0), ds);
  const eatWinAll = sumOver(rs, (r, d) => EAT.reduce((t, c) => t + r.wins[d * NCAT + c], 0), ds);
  const drWinWith = sumOver(rs, (r, d) => r.sigWinWith[d * NCAT + DRINK], ds);
  const drWinWithout = sumOver(rs, (r, d) => r.sigWinWithout[d * NCAT + DRINK], ds);
  const drWinAll = sumOver(rs, (r, d) => r.wins[d * NCAT + DRINK], ds);
  const s = (k: number) => sumOver(rs, (r, d) => r.sig[d * SG + k], ds);
  const choices = sumOver(rs, (r, d) => r.choicesN[d], ds);
  return {
    eatLost: eatWithout - eatWith, eatAll, eatShare: (eatWithout - eatWith) / eatAll,
    drLost: drWithout - drWith, drAll, drShare: (drWithout - drWith) / drAll,
    eatWinWith, eatWinWithout, eatWinAll, drWinWith, drWinWithout, drWinAll,
    choices, withSig: s(0), sigCands: s(1), pSig: s(2), hungryN: s(3), hungryPSig: s(4), thirstyN: s(5), thirstyPSig: s(6),
    needChanged: s(7), drawChanged: s(8), hEatWith: s(9), hEatWithout: s(10), tDrWith: s(11), tDrWithout: s(12),
    sigWon: sumOver(rs, (r, d) => r.wins[d * NCAT + SIGNAL], ds),
  };
}
function primaryTable(label: string, rs: Run[]) {
  say(`### ${label}`);
  say();
  say('| | days 1–24 | days 25–48 |');
  say('|---|---|---|');
  const a = share(rs, days(1, 24));
  const b = share(rs, days(25, 48));
  const row = (name: string, g: (x: ReturnType<typeof share>) => string) => say(`| ${name} | ${g(a)} | ${g(b)} |`);
  row('**eating lost at the share** (Σ ΔP(eat) ÷ Σ P(eat), all choices)', (x) => `**${pct(x.eatShare, 3)}** (${f(x.eatLost, 1)} of ${f(x.eatAll, 0)})`);
  row('**drinking lost at the share**', (x) => `**${pct(x.drShare, 3)}** (${f(x.drLost, 1)} of ${f(x.drAll, 0)})`);
  row('meals begun with the draw held: with → without signal candidates (all meals begun)', (x) => `${x.eatWinWith} → ${x.eatWinWithout} (${x.eatWinAll})`);
  row('drinks begun with the draw held: with → without (all drinks begun)', (x) => `${x.drWinWith} → ${x.drWinWithout} (${x.drWinAll})`);
  row('founders\' choices', (x) => x.choices.toLocaleString('en-US'));
  row('choices that held a signal candidate', (x) => `${x.withSig.toLocaleString('en-US')} (${pct(x.withSig / x.choices, 1)})`);
  row('signal candidates at such a choice (mean)', (x) => f(x.sigCands / Math.max(1, x.withSig)));
  row('probability the signal candidates took (mean at such a choice)', (x) => pct(x.pSig / Math.max(1, x.withSig), 3));
  row('… at a hungry one (hunger > 0.5; n)', (x) => `${pct(x.hungryPSig / Math.max(1, x.hungryN), 3)} (${x.hungryN})`);
  row('… at a thirsty one (thirst > 0.5; n)', (x) => `${pct(x.thirstyPSig / Math.max(1, x.thirstyN), 3)} (${x.thirstyN})`);
  row('signals chosen', (x) => `${x.sigWon}`);
  row('P(eat) at hungry such choices: with → without', (x) => `${pct(x.hEatWith / Math.max(1, x.hungryN), 3)} → ${pct(x.hEatWithout / Math.max(1, x.hungryN), 3)}`);
  row('P(drink) at thirsty such choices: with → without', (x) => `${pct(x.tDrWith / Math.max(1, x.thirstyN), 3)} → ${pct(x.tDrWithout / Math.max(1, x.thirstyN), 3)}`);
  row('such choices whose unmet need changed without them', (x) => `${x.needChanged}`);
  row('such choices whose drawn act changed though no signal won', (x) => `${x.drawChanged}`);
  say();
  return a;
}
say('## Primary: the signal candidates\' share of the softmax (S)');
say();
const p = primaryTable('Seeds 11–18 (the rule)', get('S', A));
const verdict = p.eatShare >= 0.02 || p.drShare >= 0.02 ? 'material' : p.eatShare < 0.005 && p.drShare < 0.005 ? 'negligible' : 'small';
say(`**By the rule written beforehand (seeds 11–18, days 1–24): the share route is ${verdict}** (eating ${pct(p.eatShare, 3)}, drinking ${pct(p.drShare, 3)}; material at 2% or more, negligible under 0.5% for both).`);
say();
primaryTable('Seeds 19–26 (beside it)', get('S', B));

// Mass by category at choices with a signal candidate, days 1–24, seeds 11–18.
say('### Where the signal candidates\' probability came from (S, seeds 11–18, days 1–24, choices that held one)');
say();
say('| category | Σ P with | Σ P without | without − with |');
say('|---|---|---|---|');
{
  const rs = get('S', A);
  const ds = days(1, 24);
  const rows = CAT.map((c, k) => {
    const w = sumOver(rs, (r, d) => r.sigMassWith[d * NCAT + k], ds);
    const wo = sumOver(rs, (r, d) => r.sigMassWithout[d * NCAT + k], ds);
    return { c, w, wo };
  }).filter((x) => x.w > 0.5 || x.wo > 0.5).sort((a, b) => b.wo - b.w - (a.wo - a.w));
  for (const x of rows) say(`| ${x.c} | ${f(x.w, 1)} | ${f(x.wo, 1)} | ${f(x.wo - x.w, 1)} |`);
}
say();

// ---- secondary
const WIN = [[1, 10], [11, 20], [21, 30], [31, 40], [41, 48]] as const;
function secondary(label: string, seeds: number[]) {
  const S = get('S', seeds);
  const N = get('N', seeds);
  say(`### ${label}`);
  say();
  say(`| | ${WIN.map(([a, b]) => `days ${a}–${b}`).join(' | ')} |`);
  say(`|---|${WIN.map(() => '---').join('|')}|`);
  const row = (name: string, g: (rs: Run[], ds: number[]) => string) => {
    say(`| ${name} | ${WIN.map(([a, b]) => `${g(S, days(a, b))} · ${g(N, days(a, b))}`).join(' | ')} |`);
  };
  row('eaten ÷ spent (S · N)', (rs, ds) => f(sumOver(rs, (r, d) => r.flow[d * E], ds) / sumOver(rs, (r, d) => r.flow[d * E + 1], ds), 3));
  row('water in ÷ out', (rs, ds) => f(sumOver(rs, (r, d) => r.flow[d * E + 2], ds) / sumOver(rs, (r, d) => r.flow[d * E + 3], ds), 3));
  row('kcal in a founder-day', (rs, ds) => f((sumOver(rs, (r, d) => r.flow[d * E], ds) / sumOver(rs, (r, d) => r.flow[d * E + 4], ds)) * rs[0].perDay, 0));
  row('kcal out a founder-day', (rs, ds) => f((sumOver(rs, (r, d) => r.flow[d * E + 1], ds) / sumOver(rs, (r, d) => r.flow[d * E + 4], ds)) * rs[0].perDay, 0));
  row('founder-days', (rs, ds) => f(sumOver(rs, (r, d) => r.flow[d * E + 4], ds) / rs[0].perDay, 0));
  row('hours hungry a founder-day', (rs, ds) => f((24 * sumOver(rs, (r, d) => r.flow[d * E + 5], ds)) / sumOver(rs, (r, d) => r.flow[d * E + 4], ds), 1));
  row('hungry choices won by eating', (rs, ds) => pct(sumOver(rs, (r, d) => r.hungry[d * 3 + 1], ds) / sumOver(rs, (r, d) => r.hungry[d * 3], ds), 1));
  row('thirsty choices won by drinking', (rs, ds) => pct(sumOver(rs, (r, d) => r.thirsty[d * 3 + 1], ds) / Math.max(1, sumOver(rs, (r, d) => r.thirsty[d * 3], ds)), 1));
  row('choices a founder-day', (rs, ds) => f((sumOver(rs, (r, d) => r.choicesN[d], ds) / sumOver(rs, (r, d) => r.flow[d * E + 4], ds)) * rs[0].perDay, 1));
  say();
  say('Hours a founder-day by what the body is at (S · N):');
  say();
  say(`| | ${WIN.map(([a, b]) => `days ${a}–${b}`).join(' | ')} |`);
  say(`|---|${WIN.map(() => '---').join('|')}|`);
  for (let k = 0; k < NCAT; k++) {
    const h = (rs: Run[], ds: number[]) => (24 * sumOver(rs, (r, d) => r.budget[d * NCAT + k], ds)) / sumOver(rs, (r, d) => r.flow[d * E + 4], ds);
    const total = h(S, days(1, 48)) + h(N, days(1, 48));
    if (total < 0.02) continue;
    say(`| ${CAT[k]} | ${WIN.map(([a, b]) => `${f(h(S, days(a, b)))} · ${f(h(N, days(a, b)))}`).join(' | ')} |`);
  }
  say();
  const at = (rs: Run[], day: number) => rs.reduce((t, r) => t + r.aliveEnd[day - 1], 0);
  say(`Founders alive (S · N) at the end of day 10: ${at(S, 10)} · ${at(N, 10)}; 20: ${at(S, 20)} · ${at(N, 20)}; 24: ${at(S, 24)} · ${at(N, 24)}; 30: ${at(S, 30)} · ${at(N, 30)}; 40: ${at(S, 40)} · ${at(N, 40)}; 48: ${at(S, 48)} · ${at(N, 48)} (by seed at 48: S ${S.map((r) => r.aliveEnd[47]).join(', ')}; N ${N.map((r) => r.aliveEnd[47]).join(', ')}).`);
  say();
  const causes = (rs: Run[], k: 'deaths24' | 'deaths48') => {
    const t: Record<string, number> = {};
    for (const r of rs) for (const [c, v] of Object.entries(r[k])) t[c] = (t[c] ?? 0) + v;
    return t;
  };
  for (const k of ['deaths24', 'deaths48'] as const) {
    const s = causes(S, k);
    const n = causes(N, k);
    const names = [...new Set([...Object.keys(s), ...Object.keys(n)])].sort((a, b) => (n[b] ?? 0) + (s[b] ?? 0) - (n[a] ?? 0) - (s[a] ?? 0));
    say(`Deaths by day ${k === 'deaths24' ? 24 : 48} (S · N): ${names.map((c) => `${c} ${s[c] ?? 0} · ${n[c] ?? 0}`).join('; ')}.`);
    say();
  }
}
say('## Secondary: the two arms\' days (S · N)');
say();
secondary('Seeds 11–18', A);
secondary('Seeds 19–26', B);

// ---- added after the results had been read (not preregistered)
say('## Added after the results (not preregistered)');
say();
{
  const all = [...A, ...B];
  const S = get('S', all);
  const N = get('N', all);
  const diff = all.map((_, i) => N[i].aliveEnd[47] - S[i].aliveEnd[47]);
  const obs = Math.abs(diff.reduce((t, x) => t + x, 0));
  let extreme = 0;
  const total = 1 << diff.length;
  for (let m = 0; m < total; m++) {
    let s = 0;
    for (let i = 0; i < diff.length; i++) s += (m >> i) & 1 ? -diff[i] : diff[i];
    if (Math.abs(s) >= obs) extreme++;
  }
  const sA = S.slice(0, 8).reduce((t, r) => t + r.aliveEnd[47], 0);
  const nA = N.slice(0, 8).reduce((t, r) => t + r.aliveEnd[47], 0);
  const sB = S.slice(8).reduce((t, r) => t + r.aliveEnd[47], 0);
  const nB = N.slice(8).reduce((t, r) => t + r.aliveEnd[47], 0);
  say(`- **The cost on these founders** (5.4's dials drew new founders, so item 27's founders are no longer on \`main\`): alive at day 48, S ${sA + sB} against N ${nA + nB} on seeds 11–26 (11–18: ${sA} against ${nA}; 19–26: ${sB} against ${nB}); per-seed N − S ${diff.join(', ')}; exact two-sided sign-flip over all 2^16 assignments p = ${(extreme / total).toFixed(3)}.`);
  const ds = days(1, 24);
  const sAll = get('S', all);
  const withSig = sumOver(sAll, (r, d) => r.sig[d * SG], ds);
  const changed = sumOver(sAll, (r, d) => r.sig[d * SG + 8], ds) + sumOver(sAll, (r, d) => r.wins[d * NCAT + SIGNAL], ds);
  const choices = sumOver(sAll, (r, d) => r.choicesN[d], ds);
  const firstDay = (r: Run) => r.sig.findIndex((v, k) => k % SG === 0 && v > 0) / SG + 1;
  say(`- **How soon the arms part:** in days 1–24 on seeds 11–26, ${changed.toLocaleString('en-US')} of S's ${choices.toLocaleString('en-US')} founder choices (${pct(changed / choices, 2)}) drew a different act than the same draw would have without the signal candidates (a signal, or another act moved along the cumulative weights); the first choice with a signal candidate came on day ${Math.min(...sAll.map(firstDay)) === Math.max(...sAll.map(firstDay)) ? `${Math.min(...sAll.map(firstDay))} of every run` : `${Math.min(...sAll.map(firstDay))}–${Math.max(...sAll.map(firstDay))} of a run`}. From then on positions, encounters and every later draw differ, so S and N are different histories of the same founders, not the same history with signals added.`);
}
say();

writeFileSync(`${here}logs/analysis.md`, lines.join('\n') + '\n');
console.log(lines.slice(0, 40).join('\n'));
