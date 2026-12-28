// 4.4m, what an act did to a pressing drive learned apart (DESIGN.md §4.20), described in founders' lives. Written with
// preregistration.md before any founders' run. Read-only: nothing in src/ changes here and nothing social is claimed.
//
//   node experiments/P4-need-context/need.ts <seed> <N|N0> [die=0] [days=48]
//
//   N    SIM_PIPELINE as built      N0   createMemory(sim, { needContext: false })
//   die  0: as built; 1…: every die but the land's and the weather's thrown again once founders are placed (D-126's rethrow)
//
// It watches through a pass-through wrapper on the mind's predictor: at each founder's recall (after remembered things are
// added) it notes felt thirst and whether a drink is among the candidates; after the tick it reads the act begun. It draws
// nothing from the simulation's streams and writes nothing the simulation reads.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { MEMORY, MEMORY_COLUMNS, createMemory, cueOfKey } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, cueKind, cuePayload, isNeedOn } from '../../src/sim/mind/cues.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2] ?? 11);
const arm = process.argv[3] ?? 'N';
const die = Number(process.argv[4] ?? 0);
const DAYS = Number(process.argv[5] ?? 48);
if (arm !== 'N' && arm !== 'N0') throw new Error(`no arm ${arm}`);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };

const isWater = (c: number) => cueKind(c) === CueKind.CLASS && classKind(cuePayload(c)) === ClassKind.WATER;
const isFood = (c: number) => {
  if (cueKind(c) !== CueKind.CLASS) return false;
  const k = classKind(cuePayload(c));
  return k === ClassKind.PLANT || k === ClassKind.CARCASS || k === ClassKind.FOOD;
};
const band = (d: number) => (d >= 2 / 3 ? 2 : d >= 1 / 3 ? 1 : 0);
const choices = [0, 0, 0];
const offered = [0, 0, 0];
const taken = [0, 0, 0];
const waiting = new Map<number, { b: number; far: number }>(); // slot → its band and the nearest drink's, where one was offered at this tick's choice
// The amendment's measure: at a thirst of 1/3 or more, by whether the founder has already finished a drink begun there, and
// by how far the nearest drink on offer is (under 500 m, to 2 km, over).
const FAR = [500, 2000];
const met = new Set<number>();
const metOffered = [[0, 0, 0], [0, 0, 0]];
const metTaken = [[0, 0, 0], [0, 0, 0]];
// The same for food at a hunger of 1/3 or more (the second amendment): a founder has met it once a meal begun there eased
// hunger by 0.1 or more.
const fed = new Set<number>();
const fedOffered = [[0, 0, 0], [0, 0, 0]];
const fedTaken = [[0, 0, 0], [0, 0, 0]];
const hungry = new Map<number, number>();
// What a meal (or a drink) was expected to do to hunger (or thirst), against what it did (the third amendment): for each
// band of the drive as it began, sums of n, e, f, |e − f|, (e − f)², e², f², e f; e held within what the body could show.
const sums = () => [0, 1, 2].map(() => new Float64Array(8));
const meals = sums();
const drinksTold = sums();
let choosing = -1;
const told = new Map<number, Map<number, [number, number]>>();
const awaited = new Map<number, { id: number; ch: number; e: number }>();
function tell(into: Float64Array[], start: number, e0: number, f: number): void {
  const e = Math.max(-start, Math.min(1 - start, e0));
  const q = into[band(start)];
  [1, e, f, Math.abs(e - f), (e - f) * (e - f), e * e, f * f, e * f].forEach((x, i) => (q[i] += x));
}

function watch(m: Memory): Memory {
  const own = Object.create(m) as Memory;
  own.recall = (slot, look, cands, drives, offset) => {
    m.recall!(slot, look, cands, drives, offset);
    const b = band(drives[offset + Channel.THIRST]);
    choices[b]++;
    if (drives[offset + Channel.HUNGER] >= 1 / 3) {
      let bite = Infinity;
      for (let i = 0; i < cands.n; i++) if (cands.act[i] === Act.CONSUME && isFood(cands.cue[i]) && cands.dist[i] < bite) bite = cands.dist[i];
      if (bite < Infinity) {
        const f = bite < FAR[0] ? 0 : bite < FAR[1] ? 1 : 2;
        fedOffered[fed.has(agents.id.data[slot]) ? 1 : 0][f]++;
        hungry.set(slot, f);
      }
    }
    let near = Infinity;
    for (let i = 0; i < cands.n; i++) if (cands.act[i] === Act.CONSUME && isWater(cands.cue[i]) && cands.dist[i] < near) near = cands.dist[i];
    if (near === Infinity) return;
    const far = near < FAR[0] ? 0 : near < FAR[1] ? 1 : 2;
    offered[b]++;
    if (b > 0) metOffered[met.has(agents.id.data[slot]) ? 1 : 0][far]++;
    waiting.set(slot, { b, far });
  };
  own.begin = (slot, look) => {
    choosing = slot;
    told.set(slot, new Map());
    m.begin(slot, look);
  };
  own.predict = (c, act, dist, out, there, credence) => {
    m.predict(c, act, dist, out, there, credence);
    if (act !== Act.CONSUME || !(isFood(c) || isWater(c))) return;
    const t = told.get(choosing)!;
    if (!t.has(c)) t.set(c, [out[Channel.HUNGER], out[Channel.THIRST]]);
  };
  own.learn = (slot, look, drives, offset, gutPain) => {
    const w = awaited.get(slot);
    if (w !== undefined) {
      if (w.id === agents.id.data[slot]) {
        const start = col<Float32Array>(ACT_COLUMNS.actDrives.name)[slot * CHANNELS + w.ch];
        tell(w.ch === Channel.HUNGER ? meals : drinksTold, start, w.e, drives[offset + w.ch] - start);
      }
      awaited.delete(slot);
    }
    m.learn!(slot, look, drives, offset, gutPain);
  };
  return own;
}

const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((sm) => watch(createMemory(sm, { needContext: arm === 'N' }))) : s));
const sim = createSim(validateConfig(raw), pipeline);
const agents = sim.state.agents;
const col = <A>(name: string) => agents.column(name).data as A;
const perDay = sim.config.time.ticksPerDay;

function rethrow(s0: Sim, d: number): void {
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + d * 1000 + s0.config.seed) >>> 0;
  for (const domain of Object.values(StreamDomain)) if (!keep.includes(domain)) seedStream(s0.state.streams, domain * STREAM_WORDS, s, domain, 0);
  const rng = col<Uint32Array>('rng');
  for (let a = 0; a < agents.highWater; a++) if (agents.alive.data[a] === 1) seedStream(rng, a * STREAM_WORDS, s, 0x40000000 + agents.id.data[a], 0);
}

const living = () => {
  const sex = col<Uint8Array>(BODY_COLUMNS.sex.name);
  const l: number[] = [];
  for (let a = 0; a < agents.highWater; a++) if (agents.alive.data[a] === 1 && sex[a] !== Sex.NONE) l.push(a);
  return l;
};

stepSim(sim, 1);
if (die > 0) rethrow(sim, die);
waiting.clear();
choices.fill(0);
offered.fill(0);
for (const x of metOffered) x.fill(0);
for (const x of fedOffered) x.fill(0);
hungry.clear();
told.clear();
awaited.clear();
for (const q of [...meals, ...drinksTold]) q.fill(0);

const drinks = { n: 0, at: 0, eased: 0, deep: 0, deepEased: 0 };
const last = new Map<number, { start: number; thirst: number }>();
const meal = new Map<number, { start: number; hunger: number }>();
let founderDays = 0;
for (let t = 1; t < DAYS * perDay; t++) {
  const t0 = sim.state.tick;
  stepSim(sim, 1);
  const kind = col<Uint8Array>(ACT_COLUMNS.actKind.name);
  const cueOf = col<Uint32Array>(ACT_COLUMNS.actCue.name);
  const start = col<Float64Array>(ACT_COLUMNS.actStart.name);
  const at = col<Float32Array>(ACT_COLUMNS.actDrives.name);
  for (const [slot, w] of waiting) {
    if (agents.alive.data[slot] !== 1 || kind[slot] !== Act.CONSUME || !isWater(cueOf[slot])) continue;
    taken[w.b]++;
    if (w.b > 0) metTaken[met.has(agents.id.data[slot]) ? 1 : 0][w.far]++;
  }
  waiting.clear();
  for (const [slot, t] of told) {
    if (agents.alive.data[slot] !== 1 || kind[slot] !== Act.CONSUME || start[slot] !== t0) continue;
    const e = t.get(cueOf[slot]);
    if (e === undefined) continue;
    const water = isWater(cueOf[slot]);
    awaited.set(slot, { id: agents.id.data[slot], ch: water ? Channel.THIRST : Channel.HUNGER, e: e[water ? 1 : 0] });
  }
  told.clear();
  for (const [slot, f] of hungry) if (agents.alive.data[slot] === 1 && kind[slot] === Act.CONSUME && isFood(cueOf[slot])) fedTaken[fed.has(agents.id.data[slot]) ? 1 : 0][f]++;
  hungry.clear();
  // A drink is followed to the founder's next act: the thirst each began at.
  for (const a of living()) {
    const id = agents.id.data[a];
    const d = last.get(id);
    if (d && start[a] !== d.start) {
      const now = at[a * CHANNELS + Channel.THIRST];
      drinks.n++;
      drinks.at += d.thirst;
      drinks.eased += d.thirst - now;
      if (d.thirst >= 1 / 3) {
        drinks.deep++;
        drinks.deepEased += d.thirst - now;
        met.add(id);
      }
      last.delete(id);
    }
    const m = meal.get(id);
    if (m && start[a] !== m.start) {
      if (m.hunger - at[a * CHANNELS + Channel.HUNGER] >= 0.1) fed.add(id);
      meal.delete(id);
    }
    if (kind[a] === Act.CONSUME && isFood(cueOf[a]) && !meal.has(id) && at[a * CHANNELS + Channel.HUNGER] >= 1 / 3) meal.set(id, { start: start[a], hunger: at[a * CHANNELS + Channel.HUNGER] });
    if (kind[a] === Act.CONSUME && isWater(cueOf[a]) && !last.has(id)) last.set(id, { start: start[a], thirst: at[a * CHANNELS + Channel.THIRST] });
  }
  if (t % perDay === 0) founderDays += living().length;
}

const key = col<Uint32Array>(MEMORY_COLUMNS.memKey.name);
const l = living();
let held = 0;
let compounds = 0;
for (const a of l) {
  for (let i = 0; i < MEMORY.slots; i++) {
    const k = key[a * MEMORY.slots + i];
    if (k === 0) continue;
    held++;
    if (isNeedOn(cueOfKey(k))) compounds++;
  }
}
const part = (name: string) => Array.from(sim.state.parts.find((p) => p.name === name)!.readings!() as Float64Array);
const out = {
  seed, arm, die, days: DAYS, alive: l.length, deaths: part(BODY_PARTS.deaths), choices, offered, taken, met: met.size, metOffered, metTaken, mealsTold: meals.map((q) => Array.from(q)), drinksTold: drinksTold.map((q) => Array.from(q)), fed: fed.size, fedOffered, fedTaken, eatenKcal: part(ACT_TALLY_PART)[ActTally.KCAL], drinks, founderDays,
  waterKg: part(ACT_TALLY_PART)[ActTally.WATER_KG], held, compounds, hash: hashSim(sim),
};
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${arm}-${seed}-${die}.json`, JSON.stringify(out));
console.log(arm, seed, die, 'alive', l.length, 'thirst deaths', out.deaths[2], 'taken/offered at thirst ≥ 1/3', `${taken[1] + taken[2]}/${offered[1] + offered[2]}`, 'met, near', `${metTaken[1][0]}/${metOffered[1][0]}`, 'food', `${fedTaken[1][0]}/${fedOffered[1][0]}`, 'deep drinks', drinks.deep, out.hash);
