// 4.4n, what is at the mouth is swallowed in need (docs/DESIGN.md §4.21), described in founders' lives. Read-only: nothing
// in src/ changes here, and nothing social is claimed.
//
//   node experiments/P4-swallowing/swallow.ts <seed> <P|P0|T|W> [die=0] [days=48]
//
//   P    SIM_PIPELINE as built      P0   mindSystem(createMemory, { swallowingPull: false })
//   T    4.4n as first merged, by script: the pull within 0.4 m, where two bodies touch, not 2 m (T-052)
//   W    as T, and the same pull toward plants that show no food too (the first batch's version, T-050; before 4.4p,
//        when the second batch ran, P was T)
//   die  0: as built; 1…: every die but the land's and the weather's thrown again once founders are placed (D-126's rethrow)
//
// It listens through a pass-through wrapper on the mind's predictor, as experiments/P4-untried/untried.ts does: at each
// founder's recall it notes its needs and what can be swallowed at hand; after the tick it reads the act begun. It draws
// nothing from the simulation's streams and writes nothing the simulation reads.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACTS, ACT_COLUMNS, ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, classWhat, cueKind, cuePayload, showsFood } from '../../src/sim/mind/cues.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { PLANT_SPECIES } from '../../src/sim/world/plants.ts';

const seed = Number(process.argv[2]);
const arm = process.argv[3];
const die = Number(process.argv[4] ?? 0);
const DAYS = Number(process.argv[5] ?? 48);
if (!['P', 'P0', 'T', 'W'].includes(arm)) throw new Error(`no arm ${arm}`);
/** At hand: within reach, 2 m (the second batch counted 0.4 m, `ACTS.touchM`). */
const AT_HAND_M = ACTS.reachM;

/** A need presses from a third of its range (§4.20.2). */
const PRESSING = 1 / 3;
const is = (c: number, ...kinds: number[]) => cueKind(c) === CueKind.CLASS && kinds.includes(classKind(cuePayload(c)));
const isWater = (c: number) => is(c, ClassKind.WATER);
const isFood = (c: number) => is(c, ClassKind.PLANT, ClassKind.CARCASS, ClassKind.FOOD);
const shows = (c: number) => isFood(c) && showsFood(cuePayload(c));
const toxic = (c: number) => is(c, ClassKind.PLANT) && PLANT_SPECIES[classWhat(cuePayload(c))].toxin !== null;

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };

/** Choices made in need with the thing at hand: before a founder's first such mouthful, and after: [choices, taken]. */
const beside = { water: [[0, 0], [0, 0]], food: [[0, 0], [0, 0]] };
const drunk = new Set<number>();
const eaten = new Set<number>();
/** Thirsty choices with water at hand that a founder let pass before its first drink in thirst. */
const passed = new Map<number, number>();
/** Founders ever thirsty with water at hand. */
const had = new Set<number>();
interface Open {
  id: number;
  water: boolean;
  food: boolean;
}
const open = new Map<number, Open>();
/** What was begun at such choices: drink, eat, or anything else, by which need was the more pressing. */
const began = { thirst: [0, 0, 0], hunger: [0, 0, 0] };
const more = new Map<number, 'thirst' | 'hunger'>();

function watch(m: Memory): Memory {
  const own = Object.create(m) as Memory;
  own.recall = (slot, look, cands, drives, offset) => {
    m.recall!(slot, look, cands, drives, offset);
    const h = drives[offset + Channel.HUNGER];
    const t = drives[offset + Channel.THIRST];
    if (arm === 'T' || arm === 'W') {
      const dial = agents.column<Float64Array>(GENETICS_COLUMNS.swallowingPull.name).data[slot];
      for (let i = 0; i < cands.n; i++) {
        if (cands.act[i] !== Act.CONSUME || cands.place[i] !== 0 || cands.dist[i] > ACTS.touchM) continue;
        if (isWater(cands.cue[i])) cands.innate[i] += dial * t * t;
        else if (isFood(cands.cue[i]) && (arm === 'W' || shows(cands.cue[i]))) cands.innate[i] += dial * h * h;
      }
    }
    if (h < PRESSING && t < PRESSING) return;
    const o: Open = { id: agents.id.data[slot], water: false, food: false };
    let any = false;
    for (let i = 0; i < cands.n; i++) {
      if (cands.act[i] !== Act.CONSUME || cands.place[i] !== 0 || cands.dist[i] > AT_HAND_M) continue;
      if (t >= PRESSING && isWater(cands.cue[i])) o.water = true;
      if (h >= PRESSING && shows(cands.cue[i])) o.food = true;
      if (isWater(cands.cue[i]) || isFood(cands.cue[i])) any = true;
    }
    if (!any) return;
    open.set(slot, o);
    more.set(slot, t >= h ? 'thirst' : 'hunger');
  };
  return own;
}

const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((sm) => watch(createMemory(sm)), { swallowingPull: arm === 'P' }) : s));
const sim = createSim(validateConfig(raw), pipeline);
const agents = sim.state.agents;
const part = (name: string) => sim.state.parts.find((p) => p.name === name)!.readings!() as Float64Array;
const deaths = part(BODY_PARTS.deaths);
const tally = part(ACT_TALLY_PART);
const perDay = sim.config.time.ticksPerDay;
const living = () => {
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const l = new Set<number>();
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) l.add(agents.id.data[s]);
  return l;
};

stepSim(sim, 1);
if (die > 0) {
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + die * 1000 + seed) >>> 0;
  for (const domain of Object.values(StreamDomain)) if (!keep.includes(domain)) seedStream(sim.state.streams, domain * STREAM_WORDS, s, domain, 0);
  const rng = agents.column<Uint32Array>('rng').data;
  for (let a = 0; a < agents.highWater; a++) if (agents.alive.data[a] === 1) seedStream(rng, a * STREAM_WORDS, s, 0x40000000 + agents.id.data[a], 0);
}

let alive = living();
let was = deaths.slice();
const alives: number[] = [];
let founderDays = 0;
/** Of the dead by cause: [died, ever thirsty with water at hand, of those never drank in thirst]. */
const fates: Record<number, number[]> = {};
let toxicMeals = 0;
let meals = 0;
/** Meals begun in hunger: how many, and how many of them were over in one tick. */
const hungryMeals = [0, 0];
const meal = new Map<number, number>();
for (let t = 1; t < DAYS * perDay; t++) {
  open.clear();
  more.clear();
  stepSim(sim, 1);
  const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const on = agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
  for (const [slot, o] of open) {
    if (agents.alive.data[slot] !== 1 || agents.id.data[slot] !== o.id) continue;
    const drank = kind[slot] === Act.CONSUME && isWater(on[slot]);
    const ate = kind[slot] === Act.CONSUME && isFood(on[slot]);
    const ateSeen = kind[slot] === Act.CONSUME && shows(on[slot]);
    began[more.get(slot)!][drank ? 0 : ate ? 1 : 2]++;
    if (ate) {
      meals++;
      if (toxic(on[slot])) toxicMeals++;
    }
    if (o.water) {
      had.add(o.id);
      const b = beside.water[drunk.has(o.id) ? 1 : 0];
      b[0]++;
      if (drank) b[1]++;
      if (!drank && !drunk.has(o.id)) passed.set(o.id, (passed.get(o.id) ?? 0) + 1);
      if (drank) drunk.add(o.id);
    }
    if (o.food) {
      const b = beside.food[eaten.has(o.id) ? 1 : 0];
      b[0]++;
      if (ateSeen) b[1]++;
      if (ateSeen) eaten.add(o.id);
    }
  }
  // Every meal begun at a hunger of 1/3 or more, followed to the founder's next act: over in one tick, it brought nothing.
  const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
  const at = agents.column<Float32Array>(ACT_COLUMNS.actDrives.name).data;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    const id = agents.id.data[s];
    const m = meal.get(id);
    if (m !== undefined && start[s] !== m) {
      hungryMeals[0]++;
      if (start[s] - m <= 1) hungryMeals[1]++;
      meal.delete(id);
    }
    if (kind[s] === Act.CONSUME && isFood(on[s]) && !meal.has(id) && at[s * CHANNELS + Channel.HUNGER] >= PRESSING) meal.set(id, start[s]);
  }
  const now = living();
  const gone = [...alive].filter((id) => !now.has(id));
  if (gone.length > 0) {
    const causes: number[] = [];
    deaths.forEach((n, i) => {
      for (let q = was[i]; q < n; q++) causes.push(i);
    });
    // Two who die in one tick of different causes cannot be told apart from outside: taken in order.
    gone.forEach((id, i) => {
      const f = (fates[causes[i] ?? 0] ??= [0, 0, 0]);
      f[0]++;
      if (had.has(id)) f[1]++;
      if (had.has(id) && !drunk.has(id)) f[2]++;
    });
    was = deaths.slice();
  }
  alive = now;
  if (t % perDay === 0) {
    alives.push(now.size);
    founderDays += now.size;
  }
}
alives.push(alive.size);
const out = {
  seed, arm, die, days: DAYS, alives, deaths: [...deaths], fates, beside, began,
  had: had.size, everDrank: [...had].filter((id) => drunk.has(id)).length, passed: [...passed.values()],
  meals, toxicMeals, hungryMeals, decisions: tally[ActTally.DECISIONS], awake: tally[ActTally.AWAKE_TICKS], founderDays, kcal: tally[ActTally.KCAL], waterKg: tally[ActTally.WATER_KG], hash: hashSim(sim),
};
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${arm}-${seed}-${die}.json`, `${JSON.stringify(out)}\n`);
console.log(arm, seed, die, 'alive', alive.size, 'thirst', deaths[2], 'hunger', deaths[1], 'poison', deaths[10], 'water at hand', JSON.stringify(beside.water), 'kcal', (out.kcal / founderDays).toFixed(0), out.hash);
