// A kept world (2026-12-25, D-125): checks.ts's run (../P5-checks/) with a script that keeps founders from starving or
// drying out, to see what else stands between living agents and one another. Experiment only: never a setting to keep.
//
//   KEEP=1 node experiments/P5-kept-world/kept.ts <seed> S [days=48]      (KEEP unset: the plain world)
//
// The floor: a body whose fat is under 3 kg gets 30 kcal a tick in its gut; water is never more than 5% short. Bodies
// under 15 kg lean are left alone. It is not tight: 82 of 800 still starved in the pilot. Prints a PILOT line of JSON.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { HEAT_COLUMNS, drink, fullWaterKg } from '../../src/sim/body/heat.ts';
import { REPRODUCTION_PARTS } from '../../src/sim/body/reproduction.ts';
import { lexiconConvergence, lexiconReadings } from '../../src/analysis/index.ts';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACTS, ACT_COLUMNS, ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import type { MindOptions } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { MESSAGE_COLUMNS, HEARD_COLUMNS, MESSAGE_SLOTS } from '../../src/sim/mind/message.ts';
import { PERCEPTION, PerceptSource } from '../../src/sim/mind/perception.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex, fatKgOf, ingest } from '../../src/sim/body/metabolism.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { ambientLight } from '../../src/sim/world/light.ts';
import { createFireProbe } from '../../src/sim/world/fire.ts';
import { createShelterProbe } from '../../src/sim/world/materials.ts';
import { ANIMAL_FIELDS, ANIMAL_PARTS, ANIMAL_STORE } from '../../src/sim/world/animals.ts';

const seed = Number(process.argv[2] ?? 11);
const cond = process.argv[3] ?? 'S';
const DAYS = Number(process.argv[4] ?? 48);
const plain = process.argv[5] === 'plain';
const NULLS: Record<string, MindOptions> = { N: { signals: false }, C0: { coining: false } };
if (!['S', 'N', 'C0', 'L0'].includes(cond)) throw new Error(`no condition ${cond}`);
if (cond === 'L0') {
  const P = PERCEPTION as { darkFactor: number; dimFactor: number };
  P.darkFactor = 1;
  P.dimFactor = 1;
  if (P.darkFactor !== 1 || (PERCEPTION as { dimFactor: number }).dimFactor !== 1) throw new Error('L0: perception could not be changed');
}

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const base = cond in NULLS ? SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, NULLS[cond]) : s)) : SIM_PIPELINE;
const KEEP = process.env.KEEP === '1';
const given = { kcal: 0, kg: 0 };
// Scripted floor (experiment only): fat never under 3 kg, water never more than 5% short.
const keep = defineSystem({
  name: 'experiment.keep',
  create: (sim) => () => {
    const ag = sim.state.agents;
    const f = (n: string) => ag.column<Float64Array>(n).data;
    const energy = f(BODY_COLUMNS.energy.name), gut = f(BODY_COLUMNS.gut.name), lean = f(BODY_COLUMNS.leanKg.name), water = f(HEAT_COLUMNS.water.name);
    const sx = ag.column<Uint8Array>('sex').data;
    for (let s = 0; s < ag.highWater; s++) {
      if (ag.alive.data[s] !== 1 || sx[s] === Sex.NONE || lean[s] < 15) continue;
      if (fatKgOf(energy[s], gut[s], lean[s]) < 3) { ingest(sim, s, 30); given.kcal += 30; }
      const short = 0.95 * fullWaterKg(lean[s]) - water[s];
      if (short > 0) { drink(sim, s, short); given.kg += short; }
    }
  },
});
const pipeline = KEEP ? [...base, keep] : base;
if (cond in NULLS && !pipeline.some((s, i) => s !== SIM_PIPELINE[i])) throw new Error('the mind system was not replaced');

const sim = createSim(config, pipeline);
const agents = sim.state.agents;
const animals = sim.state.store(ANIMAL_STORE);
const shelter = createShelterProbe(sim);
const fires = createFireProbe(sim);
const sky = new Float64Array(3);
const fireOut = new Float64Array(2);

interface Signal { tick: number; speaker: number; absent: boolean; slots: number; pointed: number; tokens: number; ambient: number; skyLight: number; fireLight: number; night: boolean; nearFire: boolean }
const signals: Signal[] = [];
const heard: Array<{ listener: number; tick: number; from: number }> = [];
const attends: Array<{ agent: number; tick: number }> = [];
const strikes: Array<{ agent: number; tick: number; kind: number }> = [];
const daily: Array<{ day: number; readings: number; sharedTokens: number; pairs: number; alike: number }> = [];

const cap = () => agents.highWater;
let lastId = new Uint32Array(cap() + 64);
let lastStart = new Float64Array(cap() + 64).fill(-1);
let lastKind = new Uint8Array(cap() + 64);
let lastHeard = new Float64Array(cap() + 64).fill(-1);

function readTick(): void {
  if (agents.highWater > lastId.length) {
    const grow = <T extends Uint32Array | Float64Array | Uint8Array>(a: T, fill: number): T => {
      const b = new (a.constructor as new (n: number) => T)(agents.highWater + 64);
      b.fill(fill);
      b.set(a);
      return b;
    };
    lastId = grow(lastId, 0);
    lastStart = grow(lastStart, -1);
    lastKind = grow(lastKind, 0);
    lastHeard = grow(lastHeard, -1);
  }
  const alive = agents.alive.data;
  const sex = agents.column<Uint8Array>('sex').data;
  const id = agents.column<Uint32Array>('id').data;
  const x = agents.column<Float64Array>('x').data;
  const y = agents.column<Float64Array>('y').data;
  const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
  const source = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
  const ref = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
  const hasMsg = agents.hasColumn(MESSAGE_COLUMNS.msgN.name);
  for (let s = 0; s < agents.highWater; s++) {
    if (alive[s] !== 1 || sex[s] === Sex.NONE) continue;
    if (lastId[s] !== id[s]) {
      lastId[s] = id[s];
      lastStart[s] = -1;
      lastKind[s] = 0;
      lastHeard[s] = -1;
    }
    if (start[s] !== lastStart[s] || kind[s] !== lastKind[s]) {
      lastStart[s] = start[s];
      lastKind[s] = kind[s];
      const k = kind[s];
      if (k === Act.SIGNAL && hasMsg) {
        const n = agents.column<Uint8Array>(MESSAGE_COLUMNS.msgN.name).data[s];
        const src = agents.column<Uint8Array>(MESSAGE_COLUMNS.msgPtSrc.name).data;
        const tok = agents.column<Uint32Array>(MESSAGE_COLUMNS.msgTok.name).data;
        let absent = false;
        let pointed = 0;
        let tokens = 0;
        for (let q = s * MESSAGE_SLOTS; q < s * MESSAGE_SLOTS + n; q++) {
          if (src[q] !== 0) pointed++;
          if (tok[q] !== 0) tokens++;
          if (src[q] === 0 && tok[q] !== 0) absent = true;
        }
        const ambient = ambientLight(config, start[s]);
        shelter.at(x[s], y[s], sky);
        fires.at(x[s], y[s], fireOut);
        const skyLight = ambient * (1 - sky[2]);
        signals.push({
          tick: start[s],
          speaker: id[s],
          absent,
          slots: n,
          pointed,
          tokens,
          ambient,
          skyLight,
          fireLight: fireOut[0],
          night: skyLight < PERCEPTION.darkBelow,
          nearFire: fireOut[0] >= PERCEPTION.darkBelow,
        });
      } else if (k === Act.ATTEND && source[s] === PerceptSource.AGENT) {
        const t = agents.slotOf(ref[s]);
        if (t >= 0 && Math.hypot(x[t] - x[s], y[t] - y[s]) <= ACTS.voiceM) attends.push({ agent: id[s], tick: start[s] });
      } else if (k === Act.STRIKE && source[s] === PerceptSource.ANIMAL) {
        const g = animals.slotOf(ref[s]);
        strikes.push({ agent: id[s], tick: start[s], kind: g >= 0 ? animals.column<Uint8Array>('kind').data[g] : 0 });
      }
    }
    if (hasMsg) {
      const hn = agents.column<Uint8Array>(HEARD_COLUMNS.heardN.name).data[s];
      const ht = agents.column<Float64Array>(HEARD_COLUMNS.heardTick.name).data[s];
      if (hn > 0 && ht !== lastHeard[s]) {
        lastHeard[s] = ht;
        heard.push({ listener: id[s], tick: ht, from: agents.column<Uint32Array>(HEARD_COLUMNS.heardFrom.name).data[s] });
      }
    }
  }
}

const view = viewOf(sim);
const t0 = performance.now();
for (let day = 1; day <= DAYS; day++) {
  if (plain) {
    stepSim(sim, perDay);
    continue;
  }
  for (let t = 0; t < perDay; t++) {
    stepSim(sim, 1);
    readTick();
  }
  const c = lexiconConvergence([lexiconReadings(view)], 1, 1);
  daily.push({ day, readings: c.readings, sharedTokens: c.sharedTokens, pairs: c.pairs, alike: c.alike });
}
const hash = hashSim(sim);
if (plain) {
  console.log(`${cond} seed ${seed} plain: hash ${hash}`);
  process.exit(0);
}

const alive = agents.alive.data;
const sex = agents.column<Uint8Array>('sex').data;
let alive48 = 0;
for (let s = 0; s < agents.highWater; s++) if (alive[s] === 1 && sex[s] !== Sex.NONE) alive48++;
const deaths48 = Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!());
const tallyArr = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
const tally: Record<string, number> = {};
for (const [name, i] of Object.entries(ActTally)) if (i >= ActTally.SIGNAL_TICKS && name !== 'LENGTH') tally[name] = tallyArr[i];
tally.SIGNAL_BEGUN = tallyArr[ActTally.BEGUN + Act.SIGNAL];
tally.SIGNAL_DONE = tallyArr[ActTally.DONE + Act.SIGNAL];
tally.STRIKE_BEGUN = tallyArr[ActTally.BEGUN + Act.STRIKE];
tally.ATTEND_BEGUN = tallyArr[ActTally.BEGUN + Act.ATTEND];
tally.ANIMALS_KILLED = tallyArr[ActTally.ANIMALS_KILLED];
tally.BLOWS_ON_ANIMALS = tallyArr[ActTally.BLOWS_ON_ANIMALS];
const counts = sim.state.parts.find((p) => p.name === ANIMAL_PARTS.counts)!.readings!();
const killed = {
  deer: counts[ANIMAL_FIELDS.killedByPersonsDeer],
  aurochs: counts[ANIMAL_FIELDS.killedByPersonsAurochs],
  wolf: counts[ANIMAL_FIELDS.killedByPersonsWolf],
  cat: counts[ANIMAL_FIELDS.killedByPersonsCat],
};
const readings = lexiconReadings(view);
const byTok = new Map<number, Set<number>>();
for (const q of readings as any[]) { const t = q.token, w = q.holder; if (!byTok.has(t)) byTok.set(t, new Set()); byTok.get(t)!.add(w); }
const T = (k: string, a: string) => tallyArr[(ActTally as any)[a] + (Act as any)[k]];
console.log('PILOT ' + JSON.stringify({ keep: KEEP, seed, days: DAYS, alive: (() => { let n = 0; const sx = agents.column<Uint8Array>('sex').data; for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sx[s] !== Sex.NONE) n++; return n; })(), deaths: Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!()), births: Array.from(sim.state.parts.find((p) => p.name === REPRODUCTION_PARTS.births)!.readings!()), sigBegun: tally.SIGNAL_BEGUN, sigDone: tally.SIGNAL_DONE, takenIn: tally.MESSAGES_TAKEN_IN, tokHeard: tally.TOKENS_HEARD, tokRead: tally.TOKENS_READ, heardEntered: tally.HEARD_ENTERED, giveDone: T('GIVE', 'DONE'), mateDone: T('MATE', 'DONE'), copyAttend: T('ATTEND', 'DONE'), readings: readings.length, tokensUnderstoodByTwo: [...byTok.values()].filter((v) => v.size >= 2).length, daily: daily.filter((d) => d.day % 24 === 0), given }));

const here = new URL('.', import.meta.url).pathname;
mkdirSync(`${here}out`, { recursive: true });
writeFileSync(
  `${here}out/${cond}-${seed}.json`,
  JSON.stringify({ seed, cond, days: DAYS, hash, alive48, deaths48, tally, killed, readings, daily, signals, heard, attends, strikes }),
);
const nights = signals.filter((s) => s.night).length;
console.log(
  `${cond} seed ${seed}: hash ${hash}; alive d48 ${alive48}; signals begun ${signals.length} (tally ${tally.SIGNAL_BEGUN ?? 0}), ` +
    `at night ${nights}, absent ${signals.filter((s) => s.absent).length}; taken in ${heard.length} (tally ${tally.MESSAGES_TAKEN_IN ?? 0}); ` +
    `attends within 23 m ${attends.length}; strikes on animals ${strikes.length}; readings d48 ${readings.length}; ` +
    `${((performance.now() - t0) / 1000).toFixed(0)} s`,
);
