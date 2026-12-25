// 5.2, the signal act described in founders' lives (2026-12-24; preregistration.md written before this ran).
// A description: nothing decodes in 5.2 and nothing social is claimed. One run of the real pipeline in the Hadza's
// temperatures (D-068), 100 founders in a 3 km disc, with signals (S) or with them left out (N, §6.8.11).
//
//   node experiments/P5-signal-act/describe.ts <seed> [days=240] [S|N]
//   node experiments/P5-signal-act/describe.ts summary      (reads out/, prints the markdown of logs/analysis.md)
//
// Writes experiments/P5-signal-act/out/<cond>-<seed>.json (not committed) and prints a line. A read-only observer
// after the mind system reads each tick: signals begun (the distance to the addressee and whether it was attending
// the speaker), bouts ended and how, ticks stood signalling with the awake bodies within voice range and those
// attending, and the messages fixed (slots, pointings, tokens, mimes). Tallies, the coining dial and lexicons are
// read from the state.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, ACTS, ACT_TALLY_PART, Act, ActEnd, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { MESSAGE_COLUMNS, MESSAGE_SLOTS } from '../../src/sim/mind/message.ts';
import { LEXICON_COLUMNS, SIGNALS, coiningChance } from '../../src/sim/mind/signals.ts';
import { PerceptSource, SEEN_COLUMNS, Motion } from '../../src/sim/mind/perception.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const here = new URL('.', import.meta.url).pathname;
const out = `${here}out/`;
const ACT_NAMES = ['none', 'consume', 'approach', 'avoid', 'explore', 'rest', 'sleep', 'pick up', 'drop', 'strike', 'manipulate', 'give', 'take', 'touch', 'follow', 'attend', 'mate', 'signal'];
const CAUSES = ['', 'starvation', 'dehydration', 'hyperthermia', 'hypothermia', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poisoning', 'animal'];

if (process.argv[2] === 'summary') {
  summary();
} else {
  run(Number(process.argv[2] ?? 11), Number(process.argv[3] ?? 240), process.argv[4] ?? 'S');
}

function run(seed: number, DAYS: number, cond: string): void {
  if (!['S', 'N'].includes(cond)) throw new Error(`no condition ${cond}`);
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
    begun: 0,
    begunD48: 0,
    begunWithin: 0,
    begun100: 0,
    begunFar: 0,
    begunAttended: 0,
    done: 0,
    failedOutOfTime: 0,
    failedOther: 0,
    interrupted: 0,
    signalTicks: 0,
    signalTicksD48: 0,
    awakeTicks: 0,
    bystanderTicks: 0,
    bystanders: 0,
    attendingTicks: 0,
    attending: 0,
    messages: 0,
    messagesAbsent: 0,
    mimes: new Array(ACT_NAMES.length).fill(0) as number[],
    pointKinds: [0, 0, 0, 0, 0, 0] as number[],
    alive48: 0,
    alive96: 0,
    aliveEnd: 0,
    deaths48: [] as number[],
    tally: {} as Record<string, number>,
    coiners: 0,
    founders: 0,
    lexEntries: 0,
    lexHolders: 0,
    speakers: 0,
  };
  const spoke = new Set<number>();

  const observer = defineSystem({
    name: 'experiment.signals',
    create: (sim) => {
      const agents = sim.state.agents;
      let prevKind = new Uint8Array(0);
      let prevEnd = new Uint8Array(0);
      let prevStart = new Float64Array(0);
      return () => {
        const tick = sim.state.tick;
        const hw = agents.highWater;
        if (prevKind.length < hw) {
          const k = new Uint8Array(hw * 2);
          k.set(prevKind);
          prevKind = k;
          const e = new Uint8Array(hw * 2);
          e.set(prevEnd);
          prevEnd = e;
          const st = new Float64Array(hw * 2);
          st.set(prevStart);
          prevStart = st;
        }
        const alive = agents.alive.data;
        const ids = agents.id.data;
        const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
        const end = agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data;
        const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
        const source = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
        const ref = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
        const seenAct = agents.column<Uint8Array>(SEEN_COLUMNS.seenAct.name).data;
        const motion = agents.column<Uint8Array>(SEEN_COLUMNS.seenMotion.name).data;
        const x = agents.column<Float64Array>('x').data;
        const y = agents.column<Float64Array>('y').data;
        const msgN = agents.column<Uint8Array>(MESSAGE_COLUMNS.msgN.name).data;
        const ptSrc = agents.column<Uint8Array>(MESSAGE_COLUMNS.msgPtSrc.name).data;
        const tok = agents.column<Uint32Array>(MESSAGE_COLUMNS.msgTok.name).data;
        const mime = agents.column<Uint8Array>(MESSAGE_COLUMNS.msgMime.name).data;
        const d48 = tick < 48 * perDay;
        const limit = Math.round(ACTS.limitHours[Act.SIGNAL] * perHour);
        for (let s = 0; s < hw; s++) {
          if (alive[s] !== 1) continue;
          if (!(kind[s] === Act.SLEEP && end[s] === ActEnd.GOING)) r.awakeTicks++;
          // A signal begun this tick: its message, and where its addressee was.
          if (kind[s] === Act.SIGNAL && start[s] === tick) {
            r.begun++;
            if (d48) r.begunD48++;
            spoke.add(ids[s]);
            const t = agents.slotOf(ref[s]);
            if (t >= 0) {
              const d = Math.hypot(x[t] - x[s], y[t] - y[s]);
              if (d <= ACTS.voiceM) r.begunWithin++;
              else if (d <= 100) r.begun100++;
              else r.begunFar++;
              if (kind[t] === Act.ATTEND && end[t] === ActEnd.GOING && source[t] === PerceptSource.AGENT && ref[t] === ids[s]) r.begunAttended++;
            }
            r.messages++;
            let absent = false;
            for (let q = 0; q < msgN[s]; q++) {
              const j = s * MESSAGE_SLOTS + q;
              if (mime[j] !== 0) r.mimes[mime[j]]++;
              r.pointKinds[ptSrc[j]]++;
              if (tok[j] !== 0 && ptSrc[j] === 0) absent = true;
            }
            if (absent) r.messagesAbsent++;
          }
          // A bout that ended this tick, begun this tick or earlier; or one replaced by a choice before it ended.
          const wasSignal = prevKind[s] === Act.SIGNAL && prevEnd[s] === ActEnd.GOING;
          const same = kind[s] === Act.SIGNAL && (start[s] === tick || (wasSignal && start[s] === prevStart[s]));
          if (same && end[s] !== ActEnd.GOING) {
            if (end[s] === ActEnd.DONE) r.done++;
            else if (tick - start[s] >= limit - 1) r.failedOutOfTime++;
            else r.failedOther++;
          } else if (wasSignal && !same) {
            // Its act was replaced while it went on: interrupted (a drive crossed into its top fifth, or pain rose).
            r.interrupted++;
          }
          // Stood signalling this tick: who was within voice range.
          if (kind[s] === Act.SIGNAL && seenAct[s] === Act.SIGNAL) {
            r.signalTicks++;
            if (d48) r.signalTicksD48++;
            let near = 0;
            let att = 0;
            for (let b = 0; b < hw; b++) {
              if (b === s || alive[b] !== 1) continue;
              if (Math.hypot(x[b] - x[s], y[b] - y[s]) > ACTS.voiceM) continue;
              if (motion[b] === Motion.ASLEEP) continue;
              if (ids[b] !== ref[s]) near++;
              if (kind[b] === Act.ATTEND && source[b] === PerceptSource.AGENT && ref[b] === ids[s]) att++;
            }
            if (near > 0) r.bystanderTicks++;
            r.bystanders += near;
            if (att > 0) r.attendingTicks++;
            r.attending += att;
          }
          prevKind[s] = kind[s];
          prevEnd[s] = end[s];
          prevStart[s] = start[s];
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
  stepSim(sim, 1);
  {
    const dial = agents.column<Float64Array>(GENETICS_COLUMNS.coiningPropensity.name).data;
    for (let s = 0; s < agents.highWater; s++) {
      if (agents.alive.data[s] !== 1) continue;
      r.founders++;
      if (coiningChance(dial[s]) > 0) r.coiners++;
    }
  }
  for (let day = 1; day <= DAYS; day++) {
    stepSim(sim, day === 1 ? perDay - 1 : perDay);
    if (day === 48) {
      r.alive48 = living();
      r.deaths48 = deaths();
    }
    if (day === 96) r.alive96 = living();
  }
  r.aliveEnd = living();
  const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
  for (const [name, i] of Object.entries(ActTally)) if (name !== 'LENGTH' && name !== 'BEGUN' && name !== 'DONE' && name !== 'FAILED' && name !== 'PLANT_KG') r.tally[name] = tally[i];
  r.tally.SIGNAL_BEGUN = tally[ActTally.BEGUN + Act.SIGNAL];
  r.tally.SIGNAL_DONE = tally[ActTally.DONE + Act.SIGNAL];
  r.tally.SIGNAL_FAILED = tally[ActTally.FAILED + Act.SIGNAL];
  r.tally.ATTEND_BEGUN = tally[ActTally.BEGUN + Act.ATTEND];
  const lexTok = agents.column<Uint32Array>(LEXICON_COLUMNS.lexTok.name).data;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    let n = 0;
    for (let e = 0; e < SIGNALS.lexicon; e++) if (lexTok[s * SIGNALS.lexicon + e] !== 0) n++;
    r.lexEntries += n;
    if (n > 0) r.lexHolders++;
  }
  r.speakers = spoke.size;
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}${cond}-${seed}.json`, JSON.stringify(r));
  console.log(
    `${cond} seed ${seed}: begun ${r.begun} (d1-48 ${r.begunD48}) by ${r.speakers}; done ${r.done}, out of time ${r.failedOutOfTime}, other ${r.failedOther}, interrupted ${r.interrupted}; ` +
      `taken in ${r.tally.MESSAGES_TAKEN_IN}, delivered ${r.tally.MESSAGES_DELIVERED}; coined ${r.tally.TOKENS_COINED}; alive d48 ${r.alive48}, d96 ${r.alive96}, end ${r.aliveEnd}`,
  );
}

function summary(): void {
  const files = readdirSync(out).filter((f) => f.endsWith('.json'));
  const rows = files.map((f) => JSON.parse(readFileSync(`${out}${f}`, 'utf8')));
  const by = (c: string) => rows.filter((x) => x.cond === c).sort((a, b) => a.seed - b.seed);
  const S = by('S');
  const N = by('N');
  const sum = (rs: any[], f: (x: any) => number) => rs.reduce((a, x) => a + f(x), 0);
  const range = (rs: any[], f: (x: any) => number) => {
    const v = rs.map(f);
    return `${Math.min(...v)}–${Math.max(...v)}`;
  };
  const pct = (a: number, b: number) => (b > 0 ? `${((100 * a) / b).toFixed(1)}%` : '—');
  const lines: string[] = [];
  const p = (s = '') => lines.push(s);
  p(`# 5.2 signals described: seeds ${S.map((x) => x.seed).join(', ')}, ${S[0]?.days} days, 100 founders`);
  p();
  p('Written by `describe.ts summary` from `out/`. S: signals as built; N: `{ signals: false }`. Sums over seeds, per-seed range in brackets.');
  p();
  p('## Signals (S)');
  p();
  p('| Measure | Sum | Per seed |');
  p('|---|---|---|');
  const row = (name: string, f: (x: any) => number) => p(`| ${name} | ${sum(S, f)} | ${range(S, f)} |`);
  row('signals begun', (x) => x.begun);
  row('of them in days 1–48', (x) => x.begunD48);
  row('founders who ever signalled', (x) => x.speakers);
  row('begun within 23 m of the addressee', (x) => x.begunWithin);
  row('begun 23–100 m off', (x) => x.begun100);
  row('begun farther', (x) => x.begunFar);
  row('begun with the addressee already attending the speaker', (x) => x.begunAttended);
  row('bouts done (addressee took it in)', (x) => x.done);
  row('bouts out of time', (x) => x.failedOutOfTime);
  row('bouts failed otherwise (gone, asleep, past 600 m, a shore)', (x) => x.failedOther);
  row('bouts interrupted (another act chosen before it ended)', (x) => x.interrupted);
  row('ticks stood signalling within 23 m (10 min each)', (x) => x.signalTicks);
  row('of them in days 1–48', (x) => x.signalTicksD48);
  row('ticks with an awake body other than the addressee within 23 m', (x) => x.bystanderTicks);
  row('ticks with anyone attending the speaker within 23 m', (x) => x.attendingTicks);
  row('messages taken in', (x) => x.tally.MESSAGES_TAKEN_IN);
  row('messages delivered (by the addressee)', (x) => x.tally.MESSAGES_DELIVERED);
  row('messages overheard (taken in by others)', (x) => x.tally.MESSAGES_TAKEN_IN - x.tally.MESSAGES_DELIVERED);
  row('tokens made up', (x) => x.tally.TOKENS_COINED);
  row('slots said', (x) => x.tally.SLOTS_SAID);
  row('slots said by pointing', (x) => x.tally.SLOTS_POINTED);
  row('slots said by token', (x) => x.tally.SLOTS_TOKEN);
  row('messages with an absent referent (a token, no pointing)', (x) => x.messagesAbsent);
  row('founders whose coining dial reads above 0', (x) => x.coiners);
  row('living bodies holding a lexicon at the end', (x) => x.lexHolders);
  row('lexicon entries at the end', (x) => x.lexEntries);
  p();
  const awake = sum(S, (x) => x.awakeTicks);
  p(`Share of awake ticks stood signalling: ${pct(sum(S, (x) => x.signalTicks), awake)}. Delivered of begun: ${pct(sum(S, (x) => x.done), sum(S, (x) => x.begun))}. Messages with an absent referent: ${pct(sum(S, (x) => x.messagesAbsent), sum(S, (x) => x.messages))}.`);
  p();
  const mimes = S.reduce((a: number[], x) => a.map((v, i) => v + x.mimes[i]), new Array(ACT_NAMES.length).fill(0));
  p(`Acts mimed (the act of the record said): ${ACT_NAMES.map((n, i) => [n, mimes[i]] as [string, number]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([n, v]) => `${n} ${v}`).join(', ')}.`);
  const pk = S.reduce((a: number[], x) => a.map((v, i) => v + x.pointKinds[i]), [0, 0, 0, 0, 0, 0]);
  p(`Slots by pointing: none ${pk[0]}, a cell ${pk[1]}, an object ${pk[2]}, an animal group ${pk[3]}, a person ${pk[4]}, the place stood in ${pk[5]}.`);
  p();
  p('## Founders alive, S beside N');
  p();
  p('| | S | N |');
  p('|---|---|---|');
  p(`| alive at day 48 | ${sum(S, (x) => x.alive48)} (${range(S, (x) => x.alive48)}) | ${sum(N, (x) => x.alive48)} (${range(N, (x) => x.alive48)}) |`);
  p(`| alive at day 96 | ${sum(S, (x) => x.alive96)} | ${sum(N, (x) => x.alive96)} |`);
  p(`| alive at the end | ${sum(S, (x) => x.aliveEnd)} | ${sum(N, (x) => x.aliveEnd)} |`);
  for (let c = 1; c < CAUSES.length; c++) {
    const s = sum(S, (x) => x.deaths48[c] ?? 0);
    const n = sum(N, (x) => x.deaths48[c] ?? 0);
    if (s + n > 0) p(`| deaths of ${CAUSES[c]}, days 1–48 | ${s} | ${n} |`);
  }
  p(`| attends begun | ${sum(S, (x) => x.tally.ATTEND_BEGUN)} | ${sum(N, (x) => x.tally.ATTEND_BEGUN)} |`);
  console.log(lines.join('\n'));
}
