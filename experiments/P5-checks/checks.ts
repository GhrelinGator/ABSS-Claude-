// 5.5, Phase 5's checks within founders' lives (2026-12-25, D-123; preregistration.md written and committed before
// this read a real run). One run of a condition on one seed: 100 founders in a 3 km disc in the Hadza's temperatures
// (D-068), 48 days, as 5.4's T, with what the checks need read after every tick. Nothing in src/sim/ changes.
//
//   node experiments/P5-checks/checks.ts <seed> <S|N|C0|L0> [days=48] [plain]
//
//   S   the real pipeline (5.4 as built; 5.4's T)
//   N   signals left out (`mindSystem(createMemory, { signals: false })`): the null for recruiting
//   C0  nothing coined (`{ coining: false }`): D5's ablation (no token exists)
//   L0  no darkness penalty to sight (§7.6's ablation): perception's range factors for dark and dim held at 1, as in
//       full light (PERCEPTION.darkFactor and dimFactor set to 1 in this process; experiment only, as 5.4's D0); the
//       light cue a look carries is unchanged
//   plain: no reading after ticks, to print the hash a run gives without it
//
// Writes experiments/P5-checks/out/<cond>-<seed>.json (not committed; analyse.ts reads it) and prints a line.
// What it keeps, each read after the tick it happened in:
// - every signal begun: whether a slot carries a referent by token alone (absent), its slots, pointings and tokens,
//   and the light at the speaker's eye as perception works it out (the sky's light through what covers the eye;
//   a fire's light), the tick taken as the act's start;
// - every message taken in (listener, tick, speaker);
// - every attend begun on a person within voice range (23 m) at the end of the tick it began;
// - every strike begun on an animal group, with the group's kind;
// - the living's lexicon readings at day 48 (D5), and each day's shared tokens and pairs;
// - founders alive and deaths by cause at day 48, the acts' tallies, animals killed by persons by kind, the hash.

import { mkdirSync, writeFileSync } from 'node:fs';
import { lexiconConvergence, lexiconReadings } from '../../src/analysis/index.ts';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACTS, ACT_COLUMNS, ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import type { MindOptions } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { MESSAGE_COLUMNS, HEARD_COLUMNS, MESSAGE_SLOTS } from '../../src/sim/mind/message.ts';
import { PERCEPTION, PerceptSource } from '../../src/sim/mind/perception.ts';
import { BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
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
const pipeline = cond in NULLS ? SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, NULLS[cond]) : s)) : SIM_PIPELINE;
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
