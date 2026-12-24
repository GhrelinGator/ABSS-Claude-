// 4.4f, before building (ROADMAP 4.4f, D-106): how much room is there for "need speeds up learning"?
// A read-only look at the real pipeline (4.4e's condition A: 100 founders in a 3 km disc, the Hadza's
// temperatures, D-068), nothing in src/ changed. The mind is the real one; its memory is wrapped so that each
// time an act of eating or drinking is learned from, this script reads, without writing anything:
//   - the drives at the act's start and the outcome (drives now minus then), hunger and thirst;
//   - the held prediction the update compared with (outcome − error), and the error;
//   - the act's own (target, consume) key's "now" before and after, so its gain is Δnow ÷ error;
//   - the share of the error no key absorbed, R ÷ (Σv + R) = residual ÷ error (§4.10.2, §4.11.4).
// Any rule that makes an act teach more by weighing its outcome as more reliable (R ÷ m) or its keys as less
// certain (v × m) can at most absorb that left share: on the act's own key the gain rises by the factor
// 1 ÷ (1 − ℓ(1 − 1/m)), never past 1 ÷ (1 − ℓ). The script prints that factor at m = 2 and 3.
//
//   node experiments/P4-need-learning/room.ts <seed> [days=14] [on|off]
//
// The third argument (added once the dial was built, §4.19): `off` builds the memory with need-weighted learning
// left out (`createMemory(sim, { needGain: false })`), `on` (the default) with it. Before the dial existed the
// script ran on `main` as it was (logs/room.jsonl). `signedError` is (outcome − held prediction) ÷ |outcome|:
// positive when the prediction promised more relief than came (preregistration.md, measure 5).
//
// Prints one JSON line of summaries (by trial on the key, and by days since founding).

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ENTRY_LENGTH, createMemory, keyOf } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2] ?? 11);
const DAYS = Number(process.argv[3] ?? 14);
const ARM = process.argv[4] ?? 'on';
if (ARM !== 'on' && ARM !== 'off') throw new Error(`no arm ${ARM}`);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;

type Row = { day: number; trial: number; ch: number; d0: number; o: number; p: number; own: number; g: number; left: number };
const rows: Row[] = [];
const trials = new Map<string, number>();
const before = new Float64Array(ENTRY_LENGTH);
const after = new Float64Array(ENTRY_LENGTH);

let agentsRef: { column<T>(name: string): { data: T }; id: { data: Uint32Array } } | null = null;

const watched = mindSystem((sim) => {
  const m: Memory = createMemory(sim, { needGain: ARM === 'on' });
  agentsRef = sim.state.agents as never;
  return new Proxy(m, {
    get(target, prop, recv) {
      if (prop !== 'learn') return Reflect.get(target, prop, recv);
      return (slot: number, look: Percepts, drives: Float64Array, offset: number, gut?: number) => {
        const ag = agentsRef!;
        const act = ag.column<Uint8Array>(ACT_COLUMNS.actKind.name).data[slot];
        if (act !== Act.CONSUME) return target.learn(slot, look, drives, offset, gut);
        const start = ag.column<Float32Array>(ACT_COLUMNS.actDrives.name).data;
        const cueT = ag.column<Uint32Array>(ACT_COLUMNS.actCue.name).data[slot];
        const k = keyOf(cueT, act);
        const had = target.entry(slot, k, before);
        if (!had) before.fill(0);
        const o = new Float64Array(CHANNELS);
        for (let ch = 0; ch < CHANNELS; ch++) o[ch] = drives[offset + ch] - start[slot * CHANNELS + ch];
        target.learn(slot, look, drives, offset, gut);
        target.entry(slot, k, after);
        // Which intake channel the act moved: hunger or thirst, whichever fell more.
        const ch = o[Channel.HUNGER] <= o[Channel.THIRST] ? Channel.HUNGER : Channel.THIRST;
        if (!(o[ch] < -0.005)) return;
        const err = target.error[ch];
        if (!(Math.abs(err) > 1e-6)) return;
        const id = `${ag.id.data[slot]}:${k}`;
        const n = (trials.get(id) ?? 0) + 1;
        trials.set(id, n);
        rows.push({
          day: Math.floor(sim.state.tick / perDay),
          trial: n,
          ch,
          d0: start[slot * CHANNELS + ch],
          o: o[ch],
          p: o[ch] - err,
          own: before[ch],
          g: (after[ch] - before[ch]) / err,
          left: target.residual[ch] / err,
        });
      };
    },
  }) as Memory;
});

const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? watched : s));
const sim = createSim(config, pipeline);
stepSim(sim, DAYS * perDay);

function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}
function quantile(xs: number[], q: number): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
}
const r3 = (x: number) => Math.round(x * 1000) / 1000;
function summary(sel: Row[]) {
  const lift = (m: number) => sel.map((r) => 1 / (1 - r.left * (1 - 1 / m)));
  return {
    n: sel.length,
    d0: r3(median(sel.map((r) => r.d0))),
    o: r3(median(sel.map((r) => r.o))),
    predictedShare: r3(median(sel.map((r) => r.p / r.o))),
    ownShare: r3(median(sel.map((r) => r.own / r.o))),
    gainOwn: r3(median(sel.map((r) => r.g))),
    left: r3(median(sel.map((r) => r.left))),
    leftP90: r3(quantile(sel.map((r) => r.left), 0.9)),
    liftAt2: r3(median(lift(2))),
    liftAt3: r3(median(lift(3))),
    signedError: r3(median(sel.map((r) => (r.o - r.p) / Math.abs(r.o)))),
    signedErrorMean: r3(sel.reduce((a, r) => a + (r.o - r.p) / Math.abs(r.o), 0) / Math.max(1, sel.length)),
  };
}
const out: Record<string, unknown> = { seed, days: DAYS, arm: ARM };
for (const [name, ch] of [['hunger', Channel.HUNGER], ['thirst', Channel.THIRST]] as const) {
  const mine = rows.filter((r) => r.ch === ch);
  out[name] = {
    all: summary(mine),
    trial1: summary(mine.filter((r) => r.trial === 1)),
    trial2to5: summary(mine.filter((r) => r.trial >= 2 && r.trial <= 5)),
    trial6to20: summary(mine.filter((r) => r.trial >= 6 && r.trial <= 20)),
    trialOver20: summary(mine.filter((r) => r.trial > 20)),
    days0to3: summary(mine.filter((r) => r.day < 4)),
    days4to7: summary(mine.filter((r) => r.day >= 4 && r.day < 8)),
    days8to13: summary(mine.filter((r) => r.day >= 8)),
    hungry: summary(mine.filter((r) => r.d0 > 0.5)),
  };
}
console.log(JSON.stringify(out));
