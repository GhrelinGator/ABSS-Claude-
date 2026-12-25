// 5.3, decoding and lexicons described in founders' lives (2026-12-24; preregistration.md written before this ran).
// A description: nothing social is claimed. One run of the real pipeline in the Hadza's temperatures (D-068), 100
// founders in a 3 km disc, 48 days, with signals and decoding as built (D) or signals left out (N, §6.8.11).
//
//   node experiments/P5-decoding/decode.ts <seed> [D|N] [days=48]
//   node experiments/P5-decoding/decode.ts summary      (reads out/, prints the markdown of logs/analysis.md)
//
// Writes experiments/P5-decoding/out/<cond>-<seed>.json (not committed) and prints a line. A read-only observer after
// the mind system reads each tick: the decoding tallies' change, by day and night; each listener's waiting message,
// to time its decoding or see it lost; the tokens of each signal begun, to tell a token said by someone other than its
// first sayer. At day 48 the `lexicons` observer, founders alive and deaths by cause.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { HEARD_COLUMNS, MESSAGE_COLUMNS, MESSAGE_SLOTS } from '../../src/sim/mind/message.ts';
import { LEXICON_COLUMNS, SIGNALS, lexiconMeaning } from '../../src/sim/mind/signals.ts';
import { BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { getObserver } from '../../src/analysis/index.ts';

const here = new URL('.', import.meta.url).pathname;
const out = `${here}out/`;
const CAUSES = ['', 'starvation', 'dehydration', 'hyperthermia', 'hypothermia', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poisoning', 'animal'];
const WATCHED = [
  'MESSAGES_TAKEN_IN',
  'MESSAGES_DECODED',
  'POINTINGS_HEARD',
  'POINTINGS_DECODED',
  'MIMES_HEARD',
  'MIMES_DECODED',
  'TOKENS_HEARD',
  'TOKENS_GROUNDED',
  'TOKENS_READ',
] as const;

if (process.argv[2] === 'summary') {
  summary();
} else {
  run(Number(process.argv[2] ?? 11), process.argv[3] ?? 'D', Number(process.argv[4] ?? 48));
}

function run(seed: number, cond: string, DAYS: number): void {
  if (!['D', 'N'].includes(cond)) throw new Error(`no condition ${cond}`);
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const config = validateConfig(raw);
  const perDay = config.time.ticksPerDay;
  const perHour = perDay / 24;

  const r = {
    seed,
    cond,
    days: DAYS,
    day: Object.fromEntries(WATCHED.map((k) => [k, 0])) as Record<string, number>,
    night: Object.fromEntries(WATCHED.map((k) => [k, 0])) as Record<string, number>,
    latencies: [] as number[],
    refilled: 0,
    lostToDeath: 0,
    waitingAtEnd: 0,
    understoodFromOther48: 0,
    tokensSaid: 0,
    saidHeard: 0,
    sayersOfHeard: 0,
    alive48: 0,
    deaths48: [] as number[],
    lexicons48: {} as Record<string, number>,
    tally: {} as Record<string, number>,
  };
  const firstSayer = new Map<number, number>();
  const heardSayers = new Set<number>();

  const observer = defineSystem({
    name: 'experiment.decoding',
    create: (sim) => {
      const agents = sim.state.agents;
      const tallyPart = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!;
      const last = new Float64Array(ActTally.LENGTH);
      let prevN = new Uint8Array(0);
      let prevAt = new Float64Array(0);
      let prevId = new Float64Array(0);
      return () => {
        const tick = sim.state.tick;
        const tally = tallyPart.readings!() as Float64Array;
        const hour = (tick % perDay) / perHour;
        const bin = hour >= 6 && hour < 18 ? r.day : r.night;
        for (const k of WATCHED) {
          const i = ActTally[k];
          bin[k] += tally[i] - last[i];
          last[i] = tally[i];
        }
        const hw = agents.highWater;
        if (prevN.length < hw) {
          const n = new Uint8Array(hw * 2);
          n.set(prevN);
          prevN = n;
          const a = new Float64Array(hw * 2);
          a.set(prevAt);
          prevAt = a;
          const d = new Float64Array(hw * 2);
          d.set(prevId);
          prevId = d;
        }
        const alive = agents.alive.data;
        const ids = agents.id.data;
        const heardN = agents.column<Uint8Array>(HEARD_COLUMNS.heardN.name).data;
        const heardTick = agents.column<Float64Array>(HEARD_COLUMNS.heardTick.name).data;
        const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
        const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
        const msgN = agents.column<Uint8Array>(MESSAGE_COLUMNS.msgN.name).data;
        const msgTok = agents.column<Uint32Array>(MESSAGE_COLUMNS.msgTok.name).data;
        for (let s = 0; s < hw; s++) {
          const same = alive[s] === 1 && ids[s] === prevId[s];
          // A message that waited at the last tick: decoded (timed), lost with its listener, or replaced by a newer
          // one this tick (decoded and another taken in, or overwritten: the tallies tell which in sum).
          if (prevN[s] > 0) {
            if (!same) r.lostToDeath++;
            else if (heardN[s] === 0) r.latencies.push(tick - prevAt[s]);
            else if (heardTick[s] !== prevAt[s]) r.refilled++;
          }
          // A signal begun this tick: its tokens, and who said each first.
          if (alive[s] === 1 && kind[s] === Act.SIGNAL && start[s] === tick) {
            for (let q = 0; q < msgN[s]; q++) {
              const t = msgTok[s * MESSAGE_SLOTS + q];
              if (t === 0) continue;
              r.tokensSaid++;
              const first = firstSayer.get(t);
              if (first === undefined) firstSayer.set(t, ids[s]);
              else if (first !== ids[s]) {
                r.saidHeard++;
                heardSayers.add(ids[s]);
              }
            }
          }
          prevN[s] = alive[s] === 1 ? heardN[s] : 0;
          prevAt[s] = heardTick[s];
          prevId[s] = ids[s];
        }
      };
    },
  });

  let pipeline = SIM_PIPELINE.slice();
  if (cond === 'N') pipeline = pipeline.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { signals: false }) : s));
  pipeline.splice(pipeline.findIndex((s) => s.name === 'mind') + 1, 0, observer);
  const sim = createSim(config, pipeline);
  const agents = sim.state.agents;
  const deaths = () => Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!());
  const living = () => {
    let n = 0;
    for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && agents.column<Uint8Array>('sex').data[s] !== Sex.NONE) n++;
    return n;
  };
  for (let day = 1; day <= DAYS; day++) {
    stepSim(sim, perDay);
    if (day === 48) {
      r.alive48 = living();
      r.deaths48 = deaths();
      r.lexicons48 = getObserver('lexicons').observe(viewOf(sim));
      // Tokens a living mind understands whose first sayer was someone else (learned from hearing, not made up).
      const L = SIGNALS.lexicon;
      const tok = agents.column<Uint32Array>(LEXICON_COLUMNS.lexTok.name).data;
      const ref = agents.column<Uint32Array>(LEXICON_COLUMNS.lexRef.name).data;
      const w = agents.column<Float32Array>(LEXICON_COLUMNS.lexW.name).data;
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        const seen = new Set<number>();
        for (let e = s * L; e < (s + 1) * L; e++) {
          const t = tok[e];
          if (t === 0 || seen.has(t)) continue;
          seen.add(t);
          if (lexiconMeaning(tok, ref, w, s * L, t) !== 0 && firstSayer.get(t) !== agents.id.data[s]) r.understoodFromOther48++;
        }
      }
    }
  }
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && agents.column<Uint8Array>(HEARD_COLUMNS.heardN.name).data[s] > 0) r.waitingAtEnd++;
  const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
  for (const [name, i] of Object.entries(ActTally)) if (i >= ActTally.SIGNAL_TICKS && name !== 'LENGTH') r.tally[name] = tally[i];
  r.tally.SIGNAL_BEGUN = tally[ActTally.BEGUN + Act.SIGNAL];
  r.tally.SIGNAL_DONE = tally[ActTally.DONE + Act.SIGNAL];
  r.sayersOfHeard = heardSayers.size;
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}${cond}-${seed}.json`, JSON.stringify(r));
  const sum = (k: string) => r.day[k] + r.night[k];
  console.log(
    `${cond} seed ${seed}: alive d48 ${r.alive48}; begun ${r.tally.SIGNAL_BEGUN}, taken in ${sum('MESSAGES_TAKEN_IN')}, decoded ${sum('MESSAGES_DECODED')} ` +
      `(lost ${r.lostToDeath}, waiting at the end ${r.waitingAtEnd}); pointings ${sum('POINTINGS_DECODED')}/${sum('POINTINGS_HEARD')}, mimes ${sum('MIMES_DECODED')}/${sum('MIMES_HEARD')}; ` +
      `tokens heard ${sum('TOKENS_HEARD')}, grounded ${sum('TOKENS_GROUNDED')}, read ${sum('TOKENS_READ')}; said ${r.tokensSaid}, said from another ${r.saidHeard}; ` +
      `lexicons d48 holders ${r.lexicons48.holders ?? 0}, understood ${r.lexicons48.understood ?? 0}, shared ${r.lexicons48.sharedTokens ?? 0}, understood from another ${r.understoodFromOther48}`,
  );
}

function summary(): void {
  const files = readdirSync(out).filter((f) => f.endsWith('.json'));
  const rows = files.map((f) => JSON.parse(readFileSync(`${out}${f}`, 'utf8')));
  const by = (c: string) => rows.filter((x) => x.cond === c).sort((a, b) => a.seed - b.seed);
  const D = by('D');
  const N = by('N');
  // S and N of side item 27, per seed, as its summary wrote them.
  const cost = readFileSync(`${here}../P5-signal-cost/logs/analysis.md`, 'utf8');
  const base = new Map<number, { s: number; n: number }>();
  // Its first table only: later tables have rows of the same shape.
  for (const m of cost.matchAll(/^\| (\d+) \| (\d+) \| (\d+) \| -?\d+ \|/gm)) if (!base.has(Number(m[1]))) base.set(Number(m[1]), { s: Number(m[2]), n: Number(m[3]) });
  const sum = (rs: any[], f: (x: any) => number) => rs.reduce((a, x) => a + f(x), 0);
  const both = (x: any, k: string) => x.day[k] + x.night[k];
  const pct = (a: number, b: number) => (b > 0 ? `${((100 * a) / b).toFixed(0)}%` : '—');
  const lines: string[] = [];
  const p = (s = '') => lines.push(s);
  p(`# 5.3 decoding described: seeds ${D.map((x) => x.seed).join(', ')}, ${D[0]?.days} days, 100 founders`);
  p();
  p('Written by `decode.ts summary` from `out/`. D: signals and decoding as built in 5.3; S: 5.2 as built and N: `{ signals: false }`, both from `experiments/P5-signal-cost/logs/analysis.md`; N re-run here on the seeds marked.');
  p();
  p('## Founders alive at day 48');
  p();
  p('| seed | D | S (5.2) | N | N re-run |');
  p('|---|---|---|---|---|');
  for (const x of D) {
    const b = base.get(x.seed);
    const rerun = N.find((y) => y.seed === x.seed);
    p(`| ${x.seed} | ${x.alive48} | ${b?.s ?? '—'} | ${b?.n ?? '—'} | ${rerun ? rerun.alive48 : ''} |`);
  }
  const sS = sum(D, (x) => base.get(x.seed)?.s ?? 0);
  const sN = sum(D, (x) => base.get(x.seed)?.n ?? 0);
  const sD = sum(D, (x) => x.alive48);
  const below = D.filter((x) => x.alive48 < (base.get(x.seed)?.s ?? 0)).length;
  const above = D.filter((x) => x.alive48 > (base.get(x.seed)?.s ?? 0)).length;
  p(`| **sum** | **${sD}** | **${sS}** | **${sN}** | |`);
  p();
  p(`D against S: ${((100 * (sD - sS)) / sS).toFixed(1)}% (D above S in ${above} seeds, below in ${below}). D against N: ${((100 * (sD - sN)) / sN).toFixed(1)}%.`);
  p();
  p('Deaths in days 1–48 (D): ' + CAUSES.map((c, i) => [c, sum(D, (x) => x.deaths48[i] ?? 0)] as [string, number]).filter(([c, v]) => c && v > 0).map(([c, v]) => `${c} ${v}`).join(', ') + '.');
  p();
  p('## Decoding (D, all seeds)');
  p();
  p('| Measure | Sum | Day (06–18) | Night |');
  p('|---|---|---|---|');
  const row = (name: string, k: string) => p(`| ${name} | ${sum(D, (x) => both(x, k))} | ${sum(D, (x) => x.day[k])} | ${sum(D, (x) => x.night[k])} |`);
  row('messages taken in', 'MESSAGES_TAKEN_IN');
  row('messages decoded', 'MESSAGES_DECODED');
  row('pointings heard', 'POINTINGS_HEARD');
  row('pointings decoded', 'POINTINGS_DECODED');
  row('mimes heard', 'MIMES_HEARD');
  row('mimes decoded (the speaker named)', 'MIMES_DECODED');
  row('tokens heard', 'TOKENS_HEARD');
  row('tokens grounded (heard with their pointing decoded)', 'TOKENS_GROUNDED');
  row('tokens read to a meaning', 'TOKENS_READ');
  p();
  const lat = D.flatMap((x) => x.latencies as number[]).sort((a, b) => a - b);
  const med = lat.length > 0 ? lat[Math.floor(lat.length / 2)] : NaN;
  const within2 = lat.filter((v) => v <= 2).length;
  const takenIn = sum(D, (x) => both(x, 'MESSAGES_TAKEN_IN'));
  const decodedN = sum(D, (x) => both(x, 'MESSAGES_DECODED'));
  const lost = sum(D, (x) => x.lostToDeath);
  const waiting = sum(D, (x) => x.waitingAtEnd);
  p(`Ticks from taking in to decoding (messages not followed at once by another): median ${med}, ${within2} of ${lat.length} within two ticks, longest ${lat.length > 0 ? lat[lat.length - 1] : '—'}; ${sum(D, (x) => x.refilled)} were decoded or overwritten in a tick that brought the listener another. Messages lost with their listener: ${lost}; waiting at the end: ${waiting}; so overwritten before a look: ${takenIn - decodedN - lost - waiting}.`);
  p(`Pointings decoded of heard: ${pct(sum(D, (x) => both(x, 'POINTINGS_DECODED')), sum(D, (x) => both(x, 'POINTINGS_HEARD')))} (day ${pct(sum(D, (x) => x.day.POINTINGS_DECODED), sum(D, (x) => x.day.POINTINGS_HEARD))}, night ${pct(sum(D, (x) => x.night.POINTINGS_DECODED), sum(D, (x) => x.night.POINTINGS_HEARD))}). Mimes decoded of heard: ${pct(sum(D, (x) => both(x, 'MIMES_DECODED')), sum(D, (x) => both(x, 'MIMES_HEARD')))}.`);
  p();
  p('## Saying and lexicons (D)');
  p();
  p(`Signals begun: ${sum(D, (x) => x.tally.SIGNAL_BEGUN)}; delivered: ${sum(D, (x) => x.tally.SIGNAL_DONE)}; tokens made up: ${sum(D, (x) => x.tally.TOKENS_COINED)}; slots said by token: ${sum(D, (x) => x.tokensSaid)}; of them a token first said by someone else: ${sum(D, (x) => x.saidHeard)}, by ${sum(D, (x) => x.sayersOfHeard)} speakers.`);
  p();
  p('At day 48, the `lexicons` observer (sums over seeds):');
  p();
  p('| living minds | holding any entry | entries | tokens | understood | understood by 2+ | such pairs | pairs alike |');
  p('|---|---|---|---|---|---|---|---|');
  const lx = (k: string) => sum(D, (x) => x.lexicons48[k] ?? 0);
  p(`| ${lx('minds')} | ${lx('holders')} | ${lx('entries')} | ${lx('tokens')} | ${lx('understood')} | ${lx('sharedTokens')} | ${lx('understoodPairs')} | ${lx('pairsAlike')} |`);
  p();
  p(`Tokens understood at day 48 whose first sayer was someone else (learned by hearing): ${sum(D, (x) => x.understoodFromOther48)}.`);
  console.log(lines.join('\n'));
}
