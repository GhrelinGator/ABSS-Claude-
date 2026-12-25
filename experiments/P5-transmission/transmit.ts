// 5.4, things heard of, credibility and disclosure described in founders' lives (2026-12-25; preregistration.md written
// before this ran). A description: nothing social is claimed. One run of the real pipeline in the Hadza's temperatures
// (D-068), 100 founders in a 3 km disc, 48 days, with 5.4 as built (T), transmission left out (X), every body's
// disclosureTendency held at 0 (D0, experiment only) or signals left out (N) (§6.8.11).
//
//   node experiments/P5-transmission/transmit.ts <seed> [T|X|D0|N] [days=48]
//   node experiments/P5-transmission/transmit.ts summary      (reads out/, prints the markdown of logs/analysis.md)
//
// Writes experiments/P5-transmission/out/<cond>-<seed>.json (not committed) and prints a line. At day 48: founders
// alive, deaths by cause, the acts' tallies, the things heard of the living hold (credence, tell count) and the hits and
// misses their ledgers count.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { MEMORY_COLUMNS, createMemory } from '../../src/sim/mind/memory.ts';
import { LEDGER_COLUMNS } from '../../src/sim/mind/ledger.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const here = new URL('.', import.meta.url).pathname;
const out = `${here}out/`;
const CAUSES = ['', 'starvation', 'dehydration', 'hyperthermia', 'hypothermia', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poisoning', 'animal'];
const CONDS = ['T', 'X', 'D0', 'N'];

if (process.argv[2] === 'summary') {
  summary();
} else {
  run(Number(process.argv[2] ?? 11), process.argv[3] ?? 'T', Number(process.argv[4] ?? 48));
}

function run(seed: number, cond: string, DAYS: number): void {
  if (!CONDS.includes(cond)) throw new Error(`no condition ${cond}`);
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const config = validateConfig(raw);
  const perDay = config.time.ticksPerDay;

  let pipeline = SIM_PIPELINE.slice();
  if (cond === 'X') pipeline = pipeline.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { transmission: false }) : s));
  if (cond === 'N') pipeline = pipeline.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { signals: false }) : s));
  if (cond === 'D0') {
    // Every living body's disclosureTendency held at 0 before the mind runs: the dial's own null (experiment only).
    const zero = defineSystem({
      name: 'experiment.disclosureZero',
      create: (sim) => () => {
        const agents = sim.state.agents;
        const d = agents.column<Float64Array>(GENETICS_COLUMNS.disclosureTendency.name).data;
        for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) d[s] = 0;
      },
    });
    pipeline.splice(pipeline.findIndex((s) => s.name === 'mind'), 0, zero);
  }
  const sim = createSim(config, pipeline);
  const agents = sim.state.agents;
  const r = {
    seed,
    cond,
    days: DAYS,
    alive48: 0,
    deaths48: [] as number[],
    tally: {} as Record<string, number>,
    held: [] as Array<{ q: number; n: number }>,
    ledgerHits: 0,
    ledgerMisses: 0,
    disclosers: 0,
  };
  for (let day = 1; day <= DAYS; day++) stepSim(sim, perDay);
  const alive = agents.alive.data;
  const sex = agents.column<Uint8Array>('sex').data;
  for (let s = 0; s < agents.highWater; s++) if (alive[s] === 1 && sex[s] !== Sex.NONE) r.alive48++;
  r.deaths48 = Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!());
  const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
  for (const [name, i] of Object.entries(ActTally)) if (i >= ActTally.SIGNAL_TICKS && name !== 'LENGTH') r.tally[name] = tally[i];
  r.tally.SIGNAL_BEGUN = tally[ActTally.BEGUN + Act.SIGNAL];
  r.tally.SIGNAL_DONE = tally[ActTally.DONE + Act.SIGNAL];
  // Things heard of the living hold, and their ledgers' checked records.
  const heard = agents.column<Uint8Array>(MEMORY_COLUMNS.placeHeard.name);
  const cred = agents.column<Float32Array>(MEMORY_COLUMNS.placeCred.name);
  const hits = agents.column<Uint16Array>(LEDGER_COLUMNS.ledSigHit.name);
  const misses = agents.column<Uint16Array>(LEDGER_COLUMNS.ledSigMiss.name);
  const dial = agents.column<Float64Array>(GENETICS_COLUMNS.disclosureTendency.name).data;
  for (let s = 0; s < agents.highWater; s++) {
    if (alive[s] !== 1) continue;
    if (dial[s] > 0) r.disclosers++;
    const w = heard.width;
    for (let j = s * w; j < (s + 1) * w; j++) if (heard.data[j] > 0) r.held.push({ q: cred.data[j], n: heard.data[j] });
    const lw = hits.width;
    for (let e = s * lw; e < (s + 1) * lw; e++) {
      r.ledgerHits += hits.data[e];
      r.ledgerMisses += misses.data[e];
    }
  }
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}${cond}-${seed}.json`, JSON.stringify(r));
  const t = r.tally;
  console.log(
    `${cond} seed ${seed}: alive d48 ${r.alive48}; signals begun ${t.SIGNAL_BEGUN}, delivered ${t.SIGNAL_DONE}, decoded ${t.MESSAGES_DECODED}; ` +
      `heard of: entered ${t.HEARD_ENTERED}, retold ${t.HEARD_RETOLD}, no room ${t.HEARD_NO_ROOM}, offered ${t.HEARD_OFFERED}, gone ${t.HEARD_GONE}, ` +
      `hits ${t.HEARD_HITS}, misses ${t.HEARD_MISSES}, failed ${t.HEARD_FAILED}, held d48 ${r.held.length}; disclosed ${t.DISCLOSED}`,
  );
}

function summary(): void {
  const files = readdirSync(out).filter((f) => f.endsWith('.json'));
  const rows = files.map((f) => JSON.parse(readFileSync(`${out}${f}`, 'utf8')));
  const by = (c: string) => rows.filter((x) => x.cond === c).sort((a, b) => a.seed - b.seed);
  const arms = Object.fromEntries(CONDS.map((c) => [c, by(c)])) as Record<string, any[]>;
  const T = arms.T;
  const sum = (rs: any[], f: (x: any) => number) => rs.reduce((a, x) => a + f(x), 0);
  const lines: string[] = [];
  const p = (s = '') => lines.push(s);
  p(`# 5.4 transmission described: seeds ${T.map((x) => x.seed).join(', ')}, ${T[0]?.days} days, 100 founders`);
  p();
  p('Written by `transmit.ts summary` from `out/`. T: 5.4 as built; X: `{ transmission: false }`; D0: T with every `disclosureTendency` held at 0; N: `{ signals: false }`.');
  p();
  p('## Founders alive at day 48');
  p();
  p('| seed | T | X | D0 | N |');
  p('|---|---|---|---|---|');
  const at = (c: string, seed: number) => arms[c].find((y) => y.seed === seed)?.alive48 ?? '—';
  for (const x of T) p(`| ${x.seed} | ${x.alive48} | ${at('X', x.seed)} | ${at('D0', x.seed)} | ${at('N', x.seed)} |`);
  const tot = (c: string) => sum(arms[c], (x) => x.alive48);
  p(`| **sum** | **${tot('T')}** | **${tot('X')}** | **${tot('D0')}** | **${tot('N')}** |`);
  p();
  const cmp = (c: string) => {
    let above = 0;
    let below = 0;
    for (const x of T) {
      const y = arms[c].find((z) => z.seed === x.seed);
      if (!y) continue;
      if (x.alive48 > y.alive48) above++;
      if (x.alive48 < y.alive48) below++;
    }
    const s = tot(c);
    return `T against ${c}: ${(((tot('T') - s) * 100) / s).toFixed(1)}% (T above in ${above} seeds, below in ${below})`;
  };
  p(['X', 'D0', 'N'].map(cmp).join('. ') + '.');
  p();
  p('## Deaths in days 1–48 by cause');
  p();
  p('| cause | T | X | D0 | N |');
  p('|---|---|---|---|---|');
  CAUSES.forEach((c, i) => {
    if (!c) return;
    const v = CONDS.map((k) => sum(arms[k], (x) => x.deaths48[i] ?? 0));
    if (v.some((n) => n > 0)) p(`| ${c} | ${v.join(' | ')} |`);
  });
  p();
  p('## Signals, decoding and things heard of (sums over seeds)');
  p();
  const keys = ['SIGNAL_BEGUN', 'SIGNAL_DONE', 'MESSAGES_TAKEN_IN', 'MESSAGES_DECODED', 'TOKENS_HEARD', 'TOKENS_READ', 'HEARD_ENTERED', 'HEARD_RETOLD', 'HEARD_NO_ROOM', 'HEARD_OFFERED', 'HEARD_GONE', 'HEARD_HITS', 'HEARD_MISSES', 'HEARD_FAILED', 'DISCLOSED'];
  p('| tally | T | X | D0 |');
  p('|---|---|---|---|');
  for (const k of keys) p(`| ${k} | ${['T', 'X', 'D0'].map((c) => sum(arms[c], (x) => x.tally[k] ?? 0)).join(' | ')} |`);
  p();
  const held = T.flatMap((x) => x.held as Array<{ q: number; n: number }>);
  const qs = held.map((h) => h.q).sort((a, b) => a - b);
  p(`Things heard of held by the living at day 48 (T): ${held.length}${qs.length > 0 ? `, credence ${qs[0].toFixed(3)}–${qs[qs.length - 1].toFixed(3)} (median ${qs[Math.floor(qs.length / 2)].toFixed(3)}), told by more than one ${held.filter((h) => h.n > 1).length}` : ''}.`);
  p(`Hits and misses in the living's ledgers at day 48 (T): ${sum(T, (x) => x.ledgerHits)} and ${sum(T, (x) => x.ledgerMisses)}.`);
  p(`Living founders with disclosureTendency above 0 at day 48: T ${sum(T, (x) => x.disclosers)}, D0 ${sum(arms.D0, (x) => x.disclosers)}.`);
  p();
  p('Per seed (T): entered, offered, gone, hits, misses, failed, disclosed.');
  p();
  p('| seed | entered | offered | gone | hits | misses | failed | disclosed |');
  p('|---|---|---|---|---|---|---|---|');
  for (const x of T) {
    const t = x.tally;
    p(`| ${x.seed} | ${t.HEARD_ENTERED} | ${t.HEARD_OFFERED} | ${t.HEARD_GONE} | ${t.HEARD_HITS} | ${t.HEARD_MISSES} | ${t.HEARD_FAILED} | ${t.DISCLOSED} |`);
  }
  console.log(lines.join('\n'));
}
