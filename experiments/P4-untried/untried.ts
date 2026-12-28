// Side item 35 (docs/DECISIONS.md D-139): do founders die beside what they have never tried? At every choice a founder
// makes thirsty (or hungry) past a third with water (or food) within reach: has it ever drunk (eaten) at such a need, what
// does its mind expect of doing so, and what does it do instead? And of the dead, by cause: was water ever within reach
// while they were thirsty, and did they ever drink then? Read-only: a pass-through wrapper on the mind's predictor, as in
// experiments/P4-need-context/need.ts. A description; nothing social is claimed.
//
//   node experiments/P4-untried/untried.ts <seed> [days=48]
//   node experiments/P4-untried/untried.ts sum            adds up out/*.json into logs/analysis.md

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const here = new URL('.', import.meta.url).pathname;
/** Within reach, m; at hand, m, where a bend of the knees would do; and pressing: a third of a drive's range (§4.20's first level). */
const REACH_M = 10;
const AT_HAND_M = 1;
const PRESSING = 1 / 3;
const CAUSES = ['', 'hunger', 'thirst', 'heat', 'cold', 'blood loss', 'infection', 'lightning', 'old age', 'birth defects', 'poison', 'animals', 'blows'];

interface Told {
  /** Choices, how many took it, and sums of what it was expected to do: to the need, and to the other drives where worse. */
  n: number;
  taken: number;
  relief: number;
  worse: number;
  instead: Record<string, number>;
}
interface Fate {
  died: number;
  /** Water never within reach while thirsty; within reach but never drunk then; of those, had it at hand; of those, had drunk when not thirsty; drunk. */
  never: number;
  passed: number;
  atHand: number;
  sipped: number;
  drunk: number;
}
interface Out {
  seed: number;
  alive: number;
  thirst: { untried: Told; tried: Told };
  hunger: { untried: Told; tried: Told };
  fates: Record<string, Fate>;
  /** Thirsty choices beside water before a founder's first drink at such a need, one number a founder that had any. */
  passed: number[];
  hash: string;
}
const told = (): Told => ({ n: 0, taken: 0, relief: 0, worse: 0, instead: {} });

if (process.argv[2] === 'sum') {
  sum();
} else {
  const seed = Number(process.argv[2]);
  const days = Number(process.argv[3] ?? 48);
  mkdirSync(`${here}out`, { recursive: true });
  writeFileSync(`${here}out/${seed}.json`, `${JSON.stringify(run(seed, days))}\n`);
}

function run(seed: number, days: number): Out {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const isWater = (c: number) => cueKind(c) === CueKind.CLASS && classKind(cuePayload(c)) === ClassKind.WATER;
  const isFood = (c: number) => {
    if (cueKind(c) !== CueKind.CLASS) return false;
    const k = classKind(cuePayload(c));
    return k === ClassKind.PLANT || k === ClassKind.CARCASS || k === ClassKind.FOOD;
  };
  const NEEDS = [
    { channel: Channel.THIRST, is: isWater, untried: told(), tried: told(), took: new Set<number>(), chances: new Map<number, number>() },
    { channel: Channel.HUNGER, is: isFood, untried: told(), tried: told(), took: new Set<number>(), chances: new Map<number, number>() },
  ];
  const sipped = new Set<number>();
  const atHand = new Set<number>();
  /** Choices of this tick, to be matched with the act begun: slot, which need, the entry it counts in, which candidates are within reach, and of those the one expected to relieve the need most. */
  interface Open {
    slot: number;
    k: number;
    into: Told;
    within: Set<number>;
    best: number;
    worse: number;
  }
  let open: Open[] = [];
  // The mind predicts every candidate of a choice once, in order, right after recalling: the wrapper listens.
  let hearing: Open[] = [];
  let next = 0;
  let thirstNow = new Map<number, number>();
  const watch = (m: Memory): Memory => {
    const own = Object.create(m) as Memory;
    own.recall = (slot, look, cands, drives, offset) => {
      m.recall!(slot, look, cands, drives, offset);
      const id = agents.id.data[slot];
      thirstNow.set(slot, drives[offset + Channel.THIRST]);
      hearing = [];
      next = 0;
      NEEDS.forEach((need, k) => {
        if (drives[offset + need.channel] < PRESSING) return;
        const within = new Set<number>();
        for (let i = 0; i < cands.n; i++) if (cands.act[i] === Act.CONSUME && need.is(cands.cue[i]) && cands.dist[i] <= REACH_M) within.add(i);
        if (within.size === 0) return;
        if (k === 0) for (const i of within) if (cands.dist[i] <= AT_HAND_M) atHand.add(id);
        const into = need.took.has(id) ? need.tried : need.untried;
        if (into === need.untried) need.chances.set(id, (need.chances.get(id) ?? 0) + 1);
        const o = { slot, k, into, within, best: Infinity, worse: 0 };
        hearing.push(o);
        open.push(o);
      });
    };
    own.predict = (c, act, dist, out, there, credence) => {
      m.predict(c, act, dist, out, there, credence);
      const i = next++;
      for (const o of hearing) {
        const channel = NEEDS[o.k].channel;
        if (!o.within.has(i) || out[channel] >= o.best) continue;
        o.best = out[channel];
        o.worse = 0;
        for (let q = 0; q < CHANNELS; q++) if (q !== channel && out[q] > 0) o.worse += out[q];
      }
    };
    return own;
  };
  const sim = createSim(validateConfig(raw), SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((sm) => watch(createMemory(sm))) : s)));
  const agents = sim.state.agents;
  const kind = () => agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const on = () => agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
  const names = Object.fromEntries(Object.entries(Act).map(([k, v]) => [v, k.toLowerCase()]));
  const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const fates: Record<string, Fate> = {};
  const living = () => {
    const l = new Set<number>();
    for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) l.add(agents.id.data[s]);
    return l;
  };
  stepSim(sim, 1);
  let alive = living();
  let was = deaths.slice();
  open = [];
  for (let t = 1; t < days * sim.config.time.ticksPerDay; t++) {
    thirstNow = new Map();
    open = [];
    const ids = new Map([...alive].map((id) => [agents.slotOf(id), id]));
    stepSim(sim, 1);
    for (const { slot, k, into, best, worse } of open) {
      into.n++;
      into.relief += best;
      into.worse += worse;
      const need = NEEDS[k];
      const act = kind()[slot];
      if (act === Act.CONSUME && need.is(on()[slot])) {
        into.taken++;
        need.took.add(ids.get(slot)!);
      } else {
        const w = act === Act.CONSUME ? (isFood(on()[slot]) ? 'eat' : isWater(on()[slot]) ? 'drink' : 'consume') : names[act];
        into.instead[w] = (into.instead[w] ?? 0) + 1;
      }
    }
    for (const [slot, thirst] of thirstNow) if (thirst < PRESSING && kind()[slot] === Act.CONSUME && isWater(on()[slot])) sipped.add(ids.get(slot)!);
    const now = living();
    const gone = [...alive].filter((id) => !now.has(id));
    if (gone.length > 0) {
      const causes: string[] = [];
      deaths.forEach((n, i) => {
        for (let q = was[i]; q < n; q++) causes.push(CAUSES[i]);
      });
      gone.forEach((id, i) => {
        // Two who die in one tick of different causes cannot be told apart from outside: taken in order.
        const f = (fates[causes[i] ?? 'unknown'] ??= { died: 0, never: 0, passed: 0, atHand: 0, sipped: 0, drunk: 0 });
        f.died++;
        if (NEEDS[0].took.has(id)) f.drunk++;
        else if (!NEEDS[0].chances.has(id)) f.never++;
        else {
          f.passed++;
          if (atHand.has(id)) f.atHand++;
          if (sipped.has(id)) f.sipped++;
        }
      });
      was = deaths.slice();
    }
    alive = now;
  }
  const of = (k: number) => ({ untried: NEEDS[k].untried, tried: NEEDS[k].tried });
  return { seed, alive: alive.size, thirst: of(0), hunger: of(1), fates, passed: [...NEEDS[0].chances.values()], hash: hashSim(sim) };
}

function sum(): void {
  const all = readdirSync(`${here}out`).filter((f) => /^\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(`${here}out/${f}`, 'utf8')) as Out).sort((a, b) => a.seed - b.seed);
  const add = (l: Told[]): Told => {
    const s = told();
    for (const t of l) {
      s.n += t.n;
      s.taken += t.taken;
      s.relief += t.relief;
      s.worse += t.worse;
      for (const [k, n] of Object.entries(t.instead)) s.instead[k] = (s.instead[k] ?? 0) + n;
    }
    return s;
  };
  const lines = ['# Side item 35: what founders do beside water and food they have never tried', '', `Written by \`untried.ts sum\`. Seeds ${all.map((o) => o.seed).join(', ')}; 100 founders each, 48 days, the Hadza's temperatures, \`main\` as built. Alive at the end: ${all.reduce((a, o) => a + o.alive, 0)} of ${100 * all.length}.`, ''];
  lines.push('## Choices at a need of a third or more, with one within 10 m', '', '| | choices | taken | expected change in that need | other feelings expected worse by | instead |', '|---|---|---|---|---|---|');
  for (const [need, word] of [['thirst', 'drunk'], ['hunger', 'eaten']] as const) {
    for (const [k, label] of [['untried', `never yet ${word} at such a need`], ['tried', `has ${word} at such a need`]] as const) {
      const t = add(all.map((o) => o[need][k]));
      const other = Object.entries(t.instead).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, n]) => `${w} ${((100 * n) / Math.max(1, t.n - t.taken)).toFixed(0)}%`).join(', ');
      lines.push(`| ${need}, ${label} | ${t.n} | ${((100 * t.taken) / Math.max(1, t.n)).toFixed(1)}% | ${(t.relief / Math.max(1, t.n)).toFixed(2)} | ${(t.worse / Math.max(1, t.n)).toFixed(2)} | ${other} |`);
    }
  }
  const fates: Record<string, Fate> = {};
  for (const o of all) for (const [c, f] of Object.entries(o.fates)) {
    const s = (fates[c] ??= { died: 0, never: 0, passed: 0, atHand: 0, sipped: 0, drunk: 0 });
    for (const k of Object.keys(s) as (keyof Fate)[]) s[k] += f[k];
  }
  lines.push('', '## The dead, by cause: was water within 10 m while they were thirsty, and did they drink then?', '', '| died of | how many | never within reach | within reach, never drunk | of those, within 1 m | of those, had drunk when not thirsty | drunk |', '|---|---|---|---|---|---|---|');
  for (const [c, f] of Object.entries(fates).sort((a, b) => b[1].died - a[1].died)) lines.push(`| ${c} | ${f.died} | ${f.never} | ${f.passed} | ${f.atHand} | ${f.sipped} | ${f.drunk} |`);
  const passed = all.flatMap((o) => o.passed).sort((a, b) => a - b);
  lines.push('', `Founders with any thirsty choice beside water before their first drink at such a need: ${passed.length}; such choices each: median ${passed[passed.length >> 1]}, most ${passed.at(-1)}.`);
  mkdirSync(`${here}logs`, { recursive: true });
  writeFileSync(`${here}logs/analysis.md`, `${lines.join('\n')}\n`);
  console.log(lines.join('\n'));
}
