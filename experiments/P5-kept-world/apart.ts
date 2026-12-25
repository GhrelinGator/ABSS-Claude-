// Side item 29, the kept world: what keeps living agents apart? (2026-12-25, D-129; preregistration.md written and
// committed before this ran on seeds 11–26). A measurement, experiment only: nothing in src/ changes, nothing social is
// claimed, and the floor below is never a setting to keep.
//
//   node experiments/P5-kept-world/apart.ts <seed> <KL|KL0|KH|PL> [days=96] [bare]
//
//   KL    the kept world (the floor below) with the pipeline as on main (4.4l on)
//   KL0   the kept world with `mindSystem(createMemory, { lastSeen: false })` (§5.18.6's null)
//   KH    the well-kept world: as KL with the high floor (fat under 6 kg or lean under 0.95 of built)
//   PL    the plain world: the pipeline as on main, no floor
//   bare  no instrument: the floor (if any) and the steps alone; prints the state hash at day 48 and at the end
//
// The floor (FLOOR=hold, the default; FLOOR=fat is the pilot's, D-125): a founder-sized body (15 kg lean or more) whose
// fat is under 3 kg, or whose lean mass is under 0.8 of its built lean, gets 30 kcal a tick into its gut (at most what
// the gut passes, 3 kcal a minute, §3.8); its water is never more than 5% short. Run after every other system. KH's
// high floor: fat under 6 kg or lean under 0.95 of built.
//
// The instrument: 4.4h's pass-through wrapper on the mind's predictor as side item 28 brought it up (route.ts): at each
// choice of a founder it recomputes every candidate's value and softmax weight exactly as choose() does and the draw,
// and stops if a weight differs from the choice's own or the act drawn from the act the body began. Each value is split
// into its terms (the eight drives, the pain spread, curiosity, the unmet need, restlessness, the innate term). Kept:
// what wins and the mass by category; at choices that hold a walk toward a person (approach in sight, follow) or to a
// person's last spot (§5.18), and at choices of a founder being called by a signal (the speaker going and within 23 m
// as the tick began, seen by a read-only system before the mind), what wins and what the winner's terms hold over the
// best such candidate's. After every tick: founders' lean, fat, place and what they are at; each tick a founder is
// stood signalled at (the speaker seen signalling), what the addressee was doing; each hour, every living founder's
// nearest living person, the same for a uniform scatter of the same persons over the disc they occupy, and the same
// with every other person where it was 24–72 hours before (a lag drawn for each, a seeded stream of this script's); each death
// of a founder with its cause, its body and its nearest company. It draws nothing from the simulation's streams and
// writes nothing the simulation reads: the hash must equal the bare run's.
//
// Writes experiments/P5-kept-world/out/<arm>-<seed>.json (not committed; analyse.ts reads it) and prints a line.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { exp } from '../../src/sim/core/dmath.ts';
import { STREAM_WORDS, nextFloat } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACTS, ACT_COLUMNS, ACT_TALLY_PART, Act, ActEnd, ActTally, PERSON_PLACE } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import type { MindOptions } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { restlessWorth, unmetNeed, valueOf } from '../../src/sim/mind/choice.ts';
import type { Candidates, Predictor } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { Motion, PERCEPTION, PerceptSource, SEEN_COLUMNS } from '../../src/sim/mind/perception.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex, fatKgOf, ingest } from '../../src/sim/body/metabolism.ts';
import { HEAT_COLUMNS, drink, fullWaterKg } from '../../src/sim/body/heat.ts';
import { BirthEvent, REPRODUCTION_PARTS } from '../../src/sim/body/reproduction.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { ambientLight } from '../../src/sim/world/light.ts';
import { ENCOUNTER } from '../../src/sim/world/animals.ts';
import { viewOf } from '../../src/sim/readonly.ts';
import { lexiconConvergence, lexiconReadings } from '../../src/analysis/index.ts';

const seed = Number(process.argv[2] ?? 11);
const arm = process.argv[3] ?? 'KL';
const DAYS = Number(process.argv[4] ?? 96);
const BARE = process.argv[5] === 'bare';
if (!['KL', 'KL0', 'KH', 'PL'].includes(arm)) throw new Error(`no arm ${arm}`);
const KEEP = arm.startsWith('K');
const FLOOR = arm === 'KH' ? 'high' : process.env.FLOOR ?? 'hold';
if (!['hold', 'fat', 'high'].includes(FLOOR)) throw new Error(`no floor ${FLOOR}`);
const mindOptions: MindOptions = arm === 'KL0' ? { lastSeen: false } : {};

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const perHour = perDay / 24;
const WDAYS = 24;
const NW = Math.ceil(DAYS / WDAYS);
const winOf = (day: number) => Math.min(NW - 1, Math.floor(day / WDAYS));

// ---- the floor (experiment only)
const FLOOR_FAT_KG = FLOOR === 'high' ? 6 : 3;
const FLOOR_LEAN_SHARE = FLOOR === 'high' ? 0.95 : FLOOR === 'hold' ? 0.8 : 0;
const FLOOR_KCAL = 30;
let fedTick = new Float64Array(0); // per slot: the last tick the floor fed it
const given = new Float64Array(NW * 2); // kcal, kg of water, by window
const keep = defineSystem({
  name: 'experiment.keep',
  create: (sim) => () => {
    const ag = sim.state.agents;
    const f = (n: string) => ag.column<Float64Array>(n).data;
    const energy = f(BODY_COLUMNS.energy.name), gut = f(BODY_COLUMNS.gut.name), lean = f(BODY_COLUMNS.leanKg.name);
    const built = f(BODY_COLUMNS.leanBuiltKg.name), water = f(HEAT_COLUMNS.water.name);
    const sx = ag.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
    if (fedTick.length < ag.highWater) {
      const b = new Float64Array(ag.highWater + 64).fill(-1);
      b.set(fedTick);
      fedTick = b;
    }
    const w = winOf(Math.floor(sim.state.tick / perDay));
    for (let s = 0; s < ag.highWater; s++) {
      if (ag.alive.data[s] !== 1 || sx[s] === Sex.NONE || lean[s] < 15) continue;
      if (fatKgOf(energy[s], gut[s], lean[s]) < FLOOR_FAT_KG || lean[s] < FLOOR_LEAN_SHARE * built[s]) {
        given[w * 2] += ingest(sim, s, FLOOR_KCAL);
        fedTick[s] = sim.state.tick;
      }
      const short = 0.95 * fullWaterKg(lean[s]) - water[s];
      if (short > 0) {
        drink(sim, s, short);
        given[w * 2 + 1] += short;
      }
    }
  },
});

if (BARE) {
  // The state hash covers the pipeline's names (sim.ts, writeSim), so the bare run lists a system of the watcher's name
  // that does nothing, where the instrumented run lists the watcher.
  const idle = defineSystem({ name: 'experiment.calledBefore', create: () => () => {} });
  const mind = arm === 'KL0' ? mindSystem(createMemory, mindOptions) : SIM_PIPELINE.find((s) => s.name === 'mind')!;
  const base = SIM_PIPELINE.flatMap((s) => (s.name === 'mind' ? [idle, mind] : [s]));
  const sim = createSim(config, KEEP ? [...base, keep] : base);
  const t0 = performance.now();
  stepSim(sim, Math.min(48, DAYS) * perDay);
  const h48 = hashSim(sim);
  const lex = process.argv[6] === 'lexicon';
  // Added after the runs (results.md): the readings of every token two living persons or more understand, and D5's
  // statistic over this run's readings (analysis only; `lexicon` after `bare`).
  const shared = (day: number) => {
    const readings = lexiconReadings(viewOf(sim));
    const by = new Map<number, Array<{ holder: number; meaning: number }>>();
    for (const r of readings) {
      if (!by.has(r.token)) by.set(r.token, []);
      by.get(r.token)!.push({ holder: r.holder, meaning: r.meaning });
    }
    const c = lexiconConvergence([readings], 10_000, 1);
    const two = [...by.entries()].filter(([, v]) => v.length >= 2).map(([token, v]) => ({ token, readers: v }));
    console.log('LEXICON ' + JSON.stringify({ arm, seed, day, readings: readings.length, shared: two, d5: { pairs: c.pairs, alike: c.alike, expected: c.expected, p: c.p } }));
    return readings;
  };
  const r48 = lex ? shared(48) : [];
  if (DAYS > 48) stepSim(sim, (DAYS - 48) * perDay);
  const rEnd = lex ? shared(DAYS) : [];
  if (lex) {
    const here = new URL('.', import.meta.url).pathname;
    mkdirSync(`${here}out`, { recursive: true });
    writeFileSync(`${here}out/lexicon-${arm}-${seed}.json`, JSON.stringify({ r48, rEnd }));
  }
  console.log(`BARE ${arm} seed ${seed} floor ${KEEP ? FLOOR : 'none'}: hash d48 ${h48}, d${DAYS} ${hashSim(sim)}; ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(0);
}

// ---- categories of what is chosen (and of what a body is at)
const CAT = [
  'eat', 'gather', 'drink', 'approachFood', 'approachWater', 'toward', 'spot', 'attend', 'signal', 'persons',
  'approachOther', 'avoidAnimal', 'avoidPerson', 'avoidOther', 'explore', 'rest', 'sleep', 'objects', 'sleepForced', 'heard',
] as const;
const NCAT = CAT.length;
const C = Object.fromEntries(CAT.map((k, i) => [k, i])) as Record<(typeof CAT)[number], number>;

// ---- terms of a value (4.4h's, the innate term whole)
const TERMS = ['hunger', 'thirst', 'cold', 'heat', 'pain', 'fatigue', 'mating', 'separation', 'painSpread', 'curiosity', 'needCuriosity', 'restlessness', 'innate'] as const;
const NT = TERMS.length;

// ---- what is kept
const choicesN = new Float64Array(DAYS);
const wins = new Float64Array(DAYS * NCAT);
const mass = new Float64Array(DAYS * NCAT);
const budget = new Float64Array(DAYS * NCAT); // founder-ticks at each category
const aliveEnd = new Float64Array(DAYS);
// At choices, by window: [choices, a person named in the look, one named within 23 m, Σ persons named]
const LOOK = 4;
const look = new Float64Array(NW * LOOK);
// Drives at choices, by window: Σ drive and choices with the drive above 0.5, per channel
const drv = new Float64Array(NW * CHANNELS * 2);
// Three analyses: 0 toward a person in sight (approach, follow), 1 to a person's last spot, 2 attend on the speaker
// who calls the chooser. By window: [choices with the candidate, Σ P(its category), wins of its category, wins of the
// best such candidate itself]; when its category lost: the winner's category; Σ winner terms − best candidate terms;
// over every such choice: Σ best candidate terms, Σ winner terms.
const NA = 3;
const AN = 4;
const an = new Float64Array(NA * NW * AN);
const lostTo = new Float64Array(NA * NW * NCAT);
const dTerms = new Float64Array(NA * NW * NT);
const candTerms = new Float64Array(NA * NW * NT);
const winTerms = new Float64Array(NA * NW * NT);
// Choices of a founder being called, by window: [called choices, speaker named in the look, an attend candidate on it]
const called = new Float64Array(NW * 3);
// Who goes toward whom: wins of toward (0) and spot (1) by window, chooser's sex × target's sex (3 × 3; 0 unknown)
const pairs = new Float64Array(2 * NW * 9);
// Ticks a founder is stood signalled at, by window: [ticks, delivered, addressee asleep, addressee chose this tick and
// not attend on the speaker, addressee attending the speaker (not delivered), addressee in an act begun before];
// the category of that act; and signals: [begun at founders, reached voice range, delivered]
const CALL = 6;
const callT = new Float64Array(NW * CALL);
const callMid = new Float64Array(NW * NCAT);
const sigs = new Float64Array(NW * 3);
// Hourly: by window × (day 0, night 1) × (observed 0, scatter 1): founder-hours with the nearest living person within
// each of BIN_EDGES
const BIN_EDGES = [2, 5, 10, 23, 50, 100, 150, 300, 600, 1000, 2000, 5000, Infinity];
const NB = BIN_EDGES.length;
const near = new Float64Array(NW * 2 * 3 * NB);
const spreadR = new Float64Array(NW * 2); // Σ radius of the occupied disc, hours
// Observed founder-hours with the nearest person within 2 m: by the founder's category (NCAT: none), and at 0 m exactly
const nearCat = new Float64Array(NW * (NCAT + 1));
const nearZero = new Float64Array(NW);
// Founder-ticks alive, with lean under ENCOUNTER.wolfPreyLeanKg, with lean under 0.8 of built, fed by the floor, by window
const bodyT = new Float64Array(NW * 4);
const deaths: Array<{ day: number; cause: number | string; sex: number; lean: number; built: number; fat: number; nearM: number; fed: boolean; ageY: number }> = [];
const check = { choices: 0, acts: 0, heardSkipped: 0, goneSkipped: 0 };

// ---- read-only, before the mind: who is being called (the speaker going and within voice range as the tick began)
let calledBy = new Float64Array(0); // per slot: speaker id
let calledAt = new Float64Array(0); // per slot: the tick it was set
const v2 = ACTS.voiceM * ACTS.voiceM;
const before = defineSystem({
  name: 'experiment.calledBefore',
  create: (sim) => () => {
    const a = sim.state.agents;
    if (calledBy.length < a.highWater) {
      const b = new Float64Array(a.highWater + 64);
      b.set(calledBy);
      calledBy = b;
      const c = new Float64Array(a.highWater + 64).fill(-1);
      c.set(calledAt);
      calledAt = c;
    }
    const kind = a.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
    const end = a.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data;
    const ref = a.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
    const x = a.column<Float64Array>('x').data;
    const y = a.column<Float64Array>('y').data;
    for (let s = 0; s < a.highWater; s++) {
      if (a.alive.data[s] !== 1 || kind[s] !== Act.SIGNAL || end[s] !== ActEnd.GOING) continue;
      const t = a.slotOf(ref[s]);
      if (t < 0) continue;
      const dx = x[t] - x[s];
      const dy = y[t] - y[s];
      if (dx * dx + dy * dy > v2) continue;
      calledBy[t] = a.id.data[s];
      calledAt[t] = sim.state.tick;
    }
  },
});

// ---- the instrument
let flushPending: () => void = () => {};
let curCatOf: (slot: number) => number = () => -1;
let lastChoiceOf: (slot: number) => number = () => -1;
let dropSlot: (slot: number) => void = () => {};

function watch(mem: Memory, sim: Parameters<typeof createMemory>[0]): Predictor {
  const { state } = sim;
  const agents = state.agents;
  const col = <T>(name: string) => agents.column<T & { length: number }>(name).data as T;

  let active = false;
  let pSlot = -1;
  let pId = 0;
  let pTick = 0;
  let pCands: Candidates | null = null;
  const pDrives = new Float64Array(CHANNELS);
  const pRng = new Uint32Array(STREAM_WORDS);
  let pCur = 0;
  let pNeedCur = 0;
  let pRisk = 0;
  let pRest = 0;
  let pTemp = 0;
  let predicted = -1;
  let lookNamed = 0;
  let lookNear = 0;
  let lookSpeaker = false;
  let speakerId = 0;
  const MOST = 160;
  const preds = new Float64Array(MOST * (CHANNELS + 2));
  const one = new Float64Array(CHANNELS + 2);
  const predBuf = new Float64Array(MOST * CHANNELS);
  const base = new Float64Array(MOST);
  const spread = new Float64Array(MOST);
  const V = new Float64Array(MOST);
  const w = new Float64Array(MOST);
  const cat = new Uint8Array(MOST);
  const tA = new Float64Array(NT);
  const tB = new Float64Array(NT);

  let size = 0;
  let curCat = new Int8Array(0);
  let lastChoice = new Float64Array(0);
  function grow(n: number): void {
    if (n <= size) return;
    let m = size === 0 ? 256 : size;
    while (m < n) m *= 2;
    const c = new Int8Array(m).fill(-1);
    c.set(curCat);
    curCat = c;
    const l = new Float64Array(m).fill(-1);
    l.set(lastChoice);
    lastChoice = l;
    size = m;
  }
  curCatOf = (slot) => (slot < size ? curCat[slot] : -1);
  lastChoiceOf = (slot) => (slot < size ? lastChoice[slot] : -1);
  dropSlot = (slot) => {
    if (slot < size) {
      curCat[slot] = -1;
      lastChoice[slot] = -1;
    }
  };
  const isFounder = (slot: number) => col<Float64Array>(BODY_COLUMNS.born.name)[slot] <= 0;

  function kindOfCue(c: number): number {
    const ck = cueKind(c);
    if (ck === CueKind.CLASS) return classKind(cuePayload(c));
    if (ck === CueKind.INDIVIDUAL) return ClassKind.FIGURE;
    return 0;
  }
  const foodish = (k: number) => k === ClassKind.PLANT || k === ClassKind.CARCASS || k === ClassKind.FOOD;
  function catOf(cands: Candidates, i: number): number {
    if (cands.heard[i] === 1) return C.heard;
    const act = cands.act[i];
    const k = kindOfCue(cands.cue[i]);
    const source = cands.source[i];
    switch (act) {
      case Act.CONSUME:
        if (source === PerceptSource.AGENT) return C.persons;
        if (k === ClassKind.WATER) return C.drink;
        return foodish(k) ? C.eat : C.objects;
      case Act.PICK_UP:
        if (source === PerceptSource.AGENT) return C.persons;
        return foodish(k) ? C.gather : C.objects;
      case Act.APPROACH:
        if (source === PERSON_PLACE) return C.spot;
        if (foodish(k)) return C.approachFood;
        if (k === ClassKind.WATER) return C.approachWater;
        if (k === ClassKind.FIGURE) return C.toward;
        return C.approachOther;
      case Act.FOLLOW:
        return source === PerceptSource.AGENT ? C.toward : C.approachOther;
      case Act.ATTEND:
        return source === PerceptSource.AGENT ? C.attend : C.objects;
      case Act.AVOID:
        if (k === ClassKind.ANIMAL || k === ClassKind.HARE) return C.avoidAnimal;
        if (k === ClassKind.FIGURE) return C.avoidPerson;
        return C.avoidOther;
      case Act.EXPLORE:
        return C.explore;
      case Act.REST:
        return C.rest;
      case Act.SLEEP:
        return C.sleep;
      case Act.SIGNAL:
        return C.signal;
      case Act.TOUCH:
      case Act.GIVE:
      case Act.TAKE:
      case Act.MATE:
        return C.persons;
      case Act.STRIKE:
      case Act.DROP:
        return source === PerceptSource.AGENT ? C.persons : C.objects;
      default:
        return C.objects;
    }
  }

  function termsOf(i: number, weight: number, restless: number, out: Float64Array): void {
    const o = i * (CHANNELS + 2);
    for (let ch = 0; ch < CHANNELS; ch++) {
      const now = pDrives[ch];
      let next = now + preds[o + ch];
      if (next < 0) next = 0;
      else if (next > 1) next = 1;
      out[ch] = now * now - next * next;
    }
    out[8] = -(1 - pRisk) * preds[o + CHANNELS + 1];
    out[9] = pCur * spread[i];
    out[10] = (weight - pCur) * spread[i];
    out[11] = pCands!.act[i] === Act.EXPLORE ? restless : 0;
    out[12] = pCands!.innate[i];
  }

  // One of the three analyses: `best` the best candidate of the kind (by value), `isCand` which candidates are of it.
  function analyse(a: number, wdw: number, best: number, isCand: (i: number) => boolean, chosen: number, sum: number, weight: number, restless: number): void {
    const n = pCands!.n;
    const o = (a * NW + wdw) * AN;
    an[o] += 1;
    let m = 0;
    for (let i = 0; i < n; i++) if (isCand(i)) m += w[i] / sum;
    an[o + 1] += m;
    if (isCand(chosen)) an[o + 2] += 1;
    if (chosen === best) an[o + 3] += 1;
    termsOf(best, weight, restless, tA);
    termsOf(chosen, weight, restless, tB);
    const t = (a * NW + wdw) * NT;
    for (let q = 0; q < NT; q++) {
      candTerms[t + q] += tA[q];
      winTerms[t + q] += tB[q];
    }
    if (!isCand(chosen)) {
      lostTo[(a * NW + wdw) * NCAT + cat[chosen]] += 1;
      for (let q = 0; q < NT; q++) dTerms[t + q] += tB[q] - tA[q];
    }
  }

  function flush(): void {
    if (!active) return;
    active = false;
    const cands = pCands!;
    const n = cands.n;
    if (predicted !== n) throw new Error(`apart: ${predicted} predictions for ${n} candidates at tick ${pTick}.`);
    // 1. Values exactly as choose() makes them.
    for (let i = 0; i < n; i++) {
      const o = i * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) one[q] = preds[o + q];
      base[i] = valueOf(pDrives, 0, one, 0, pRisk);
      const variance = one[CHANNELS] > 0 ? one[CHANNELS] : 0;
      spread[i] = Math.sqrt(variance);
      for (let ch = 0; ch < CHANNELS; ch++) predBuf[i * CHANNELS + ch] = one[ch];
    }
    const need = pNeedCur > 0 ? unmetNeed(pDrives, 0, predBuf, n) : 0;
    const weight = pCur + (pNeedCur > 0 ? pNeedCur * need : 0);
    const restless = pRest > 0 ? restlessWorth(pDrives, 0, pRest) : 0;
    let best = -Infinity;
    for (let i = 0; i < n; i++) {
      let v = base[i] + weight * spread[i] + cands.innate[i];
      if (cands.act[i] === Act.EXPLORE) v += restless;
      V[i] = v;
      if (v > best) best = v;
    }
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const z = (V[i] - best) / pTemp;
      const wi = z === 0 ? 1 : z < -37 ? 0 : exp(z);
      w[i] = wi;
      sum += wi;
      if (wi !== cands.value[i]) throw new Error(`apart: weight ${i} is ${wi}, the choice had ${cands.value[i]} (tick ${pTick}, slot ${pSlot}).`);
    }
    const u = nextFloat(pRng, 0);
    let r = u * sum;
    let chosen = n - 1;
    for (let i = 0; i < n; i++) {
      r -= w[i];
      if (r < 0) {
        chosen = i;
        break;
      }
    }
    check.choices++;
    // 2. The act the body began must be the one drawn (a walk to a thing heard of is begun as an approach to a place).
    if (agents.alive.data[pSlot] === 1 && agents.id.data[pSlot] === pId) {
      if (cands.heard[chosen] === 1) check.heardSkipped++;
      else {
        const k = col<Uint8Array>(ACT_COLUMNS.actKind.name)[pSlot];
        const c = col<Uint32Array>(ACT_COLUMNS.actCue.name)[pSlot];
        const ref = col<Float64Array>(ACT_COLUMNS.actRef.name)[pSlot];
        if (k !== cands.act[chosen] || c !== cands.cue[chosen] || ref !== cands.ref[chosen]) {
          throw new Error(`apart: drew act ${cands.act[chosen]} on ${cands.cue[chosen]}/${cands.ref[chosen]}, the body began ${k} on ${c}/${ref} (tick ${pTick}).`);
        }
        check.acts++;
      }
    } else check.goneSkipped++;

    // 3. What it is kept as.
    const day = Math.min(DAYS - 1, Math.floor(pTick / perDay));
    const wdw = winOf(day);
    for (let i = 0; i < n; i++) cat[i] = catOf(cands, i);
    const win = cat[chosen];
    grow(pSlot + 1);
    curCat[pSlot] = win;
    lastChoice[pSlot] = pTick;
    choicesN[day] += 1;
    wins[day * NCAT + win] += 1;
    for (let i = 0; i < n; i++) mass[day * NCAT + cat[i]] += w[i] / sum;
    const lo = wdw * LOOK;
    look[lo] += 1;
    if (lookNamed > 0) look[lo + 1] += 1;
    if (lookNear > 0) look[lo + 2] += 1;
    look[lo + 3] += lookNamed;
    for (let ch = 0; ch < CHANNELS; ch++) {
      drv[(wdw * CHANNELS + ch) * 2] += pDrives[ch];
      if (pDrives[ch] > 0.5) drv[(wdw * CHANNELS + ch) * 2 + 1] += 1;
    }
    // Toward a person in sight, to a spot, attend on the speaker calling.
    let bT = -1;
    let bS = -1;
    let bA = -1;
    for (let i = 0; i < n; i++) {
      if (cat[i] === C.toward && (bT < 0 || V[i] > V[bT])) bT = i;
      else if (cat[i] === C.spot && (bS < 0 || V[i] > V[bS])) bS = i;
      else if (speakerId !== 0 && cat[i] === C.attend && cands.ref[i] === speakerId && (bA < 0 || V[i] > V[bA])) bA = i;
    }
    if (bT >= 0) analyse(0, wdw, bT, (i) => cat[i] === C.toward, chosen, sum, weight, restless);
    if (bS >= 0) analyse(1, wdw, bS, (i) => cat[i] === C.spot, chosen, sum, weight, restless);
    if (speakerId !== 0) {
      called[wdw * 3] += 1;
      if (lookSpeaker) called[wdw * 3 + 1] += 1;
      if (bA >= 0) {
        called[wdw * 3 + 2] += 1;
        analyse(2, wdw, bA, (i) => cat[i] === C.attend && cands.ref[i] === speakerId, chosen, sum, weight, restless);
      }
    }
    if ((win === C.toward || win === C.spot) && agents.alive.data[pSlot] === 1) {
      const target = agents.slotOf(cands.ref[chosen]);
      const sx = col<Uint8Array>(BODY_COLUMNS.sex.name);
      const ts = target >= 0 ? sx[target] : 0;
      pairs[((win === C.toward ? 0 : 1) * NW + wdw) * 9 + sx[pSlot] * 3 + ts] += 1;
    }
  }
  flushPending = flush;

  const wrapper: Predictor = {
    refresh() {
      flush();
      mem.refresh();
    },
    learn(slot, lk, drives, offset, gutPain) {
      flush();
      if (isFounder(slot)) {
        // A sleep the body could not refuse is begun without a choice; a choice that follows overwrites this.
        grow(slot + 1);
        curCat[slot] = C.sleepForced;
      }
      mem.learn(slot, lk, drives, offset, gutPain);
    },
    recall(slot, lk, cands, drives, offset) {
      flush();
      mem.recall(slot, lk, cands, drives, offset);
      if (!isFounder(slot)) return;
      active = true;
      pSlot = slot;
      pId = agents.id.data[slot];
      pTick = state.tick;
      pCands = cands;
      for (let ch = 0; ch < CHANNELS; ch++) pDrives[ch] = drives[offset + ch];
      predicted = -1;
      speakerId = slot < calledAt.length && calledAt[slot] === state.tick ? calledBy[slot] : 0;
      lookNamed = 0;
      lookNear = 0;
      lookSpeaker = false;
      for (let i = 0; i < lk.n; i++) {
        if (lk.source[i] !== PerceptSource.AGENT || lk.ref[i] === pId) continue;
        lookNamed++;
        if (lk.dist[i] <= ACTS.voiceM) lookNear++;
        if (lk.ref[i] === speakerId) lookSpeaker = true;
      }
    },
    observe(slot, c, act, pain, wt) {
      flush();
      return mem.observe(slot, c, act, pain, wt);
    },
    recallEpisode(slot, out) {
      flush();
      return mem.recallEpisode(slot, out);
    },
    hearingContext(slot, lk, records, out) {
      flush();
      return mem.hearingContext(slot, lk, records, out);
    },
    learningRateOf(slot) {
      flush();
      return mem.learningRateOf(slot);
    },
    tellCount(slot, place, key, teller) {
      flush();
      return mem.tellCount(slot, place, key, teller);
    },
    hear(slot, place, key, teller, count, credence, tick) {
      flush();
      return mem.hear(slot, place, key, teller, count, credence, tick);
    },
    get heardCheck() {
      flush();
      return mem.heardCheck;
    },
    begin(slot, lk: Percepts) {
      mem.begin(slot, lk);
      if (!active || slot !== pSlot) return;
      const d = mem.dials;
      pCur = d.curiosity;
      pNeedCur = d.needCuriosity;
      pRisk = d.riskTolerance;
      pRest = d.restlessness;
      pTemp = d.explorationTemperature;
      const rng = col<Uint32Array>('rng');
      for (let q = 0; q < STREAM_WORDS; q++) pRng[q] = rng[slot * STREAM_WORDS + q];
      predicted = 0;
    },
    predict(c, act, distM, out, there, credence) {
      mem.predict(c, act, distM, out, there, credence);
      if (!active || predicted < 0) return;
      const o = predicted * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) preds[o + q] = out[q];
      predicted++;
    },
    get dials() {
      return mem.dials;
    },
  };
  return wrapper;
}

const inner = mindSystem((sm) => watch(createMemory(sm), sm), mindOptions);
const wrappedMind = defineSystem({
  name: inner.name,
  every: inner.every,
  declare: inner.declare ?? undefined,
  init: inner.init ?? undefined,
  create(sim) {
    const step = inner.create(sim);
    return () => {
      step();
      flushPending();
    };
  },
});
const pipeline = SIM_PIPELINE.flatMap((s) => (s.name === 'mind' ? [before, wrappedMind] : [s]));
if (!pipeline.includes(wrappedMind)) throw new Error('the mind system was not replaced');
const sim = createSim(config, KEEP ? [...pipeline, keep] : pipeline);
const agents = sim.state.agents;
const deathTally = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const actTally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
const birthTally = sim.state.parts.find((p) => p.name === REPRODUCTION_PARTS.births)!.readings!() as Float64Array;
const store = agents as unknown as { remove: (slot: number) => void };
const realRemove = store.remove.bind(agents);
store.remove = (slot: number) => {
  dropSlot(slot);
  realRemove(slot);
};

// ---- a seeded scatter for the null (experiment only; mulberry32)
let scatterState = (seed * 2654435761) >>> 0;
function rand(): number {
  scatterState = (scatterState + 0x6d2b79f5) >>> 0;
  let t = scatterState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const binOf = (d: number) => {
  let b = 0;
  while (d > BIN_EDGES[b]) b++;
  return b;
};

const t0 = performance.now();
stepSim(sim, 1);
const f64 = (name: string) => agents.column<Float64Array>(name).data;
const founders: Array<{ id: number; slot: number }> = [];
{
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) founders.push({ id: agents.id.data[s], slot: s });
}
const nF = founders.length;
const founderSex = Uint8Array.from(founders.map((f) => agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data[f.slot]));
const gone = new Uint8Array(nF);
const last = new Float64Array(nF * 8); // lean, built, fat, x, y, index among last tick's persons, fed, age years
const prevDeaths = Float64Array.from(deathTally);
let deaths48: number[] = [];
let tally48: number[] = [];
let births48: number[] = [];
let shared48 = 0;
const view = viewOf(sim);
/** Tokens understood by two living persons or more (the pilot's count, analysis only). */
function sharedTokens(): number {
  const byTok = new Map<number, Set<number>>();
  for (const q of lexiconReadings(view) as unknown as Array<{ token: number; holder: number }>) {
    if (!byTok.has(q.token)) byTok.set(q.token, new Set());
    byTok.get(q.token)!.add(q.holder);
  }
  return [...byTok.values()].filter((v) => v.size >= 2).length;
}
const sigSeen = new Set<string>();
const sigEnded = new Set<string>();
let px: number[] = [];
let py: number[] = [];
let pLean: number[] = [];
let pf: number[] = []; // index into founders, or −1
let qx: number[] = []; // last tick's
let qy: number[] = [];
let qLean: number[] = [];
let ps: number[] = []; // slot
const nx = new Float64Array(4096);
const ny = new Float64Array(4096);
const lx = new Float64Array(4096);
const ly = new Float64Array(4096);
const HB = 73;
const snapX: Float64Array[] = Array.from({ length: HB }, () => new Float64Array(0));
const snapY: Float64Array[] = Array.from({ length: HB }, () => new Float64Array(0));
const snapId: Uint32Array[] = Array.from({ length: HB }, () => new Uint32Array(0));
const snapHour = new Float64Array(HB).fill(-1);
/** Distance from last tick's person `a` to the nearest other of companyLeanKg or more then. */
function companyM(a: number): number {
  let bestD = Infinity;
  for (let b = 0; b < qx.length; b++) {
    if (b === a || qLean[b] < ENCOUNTER.companyLeanKg) continue;
    const d = (qx[b] - qx[a]) ** 2 + (qy[b] - qy[a]) ** 2;
    if (d < bestD) bestD = d;
  }
  return Math.sqrt(bestD);
}
while (sim.state.tick < DAYS * perDay) {
  const tickBefore = sim.state.tick;
  stepSim(sim, 1);
  const day = Math.min(DAYS - 1, Math.floor(tickBefore / perDay));
  const wdw = winOf(day);
  const alive = agents.alive.data;
  const ids = agents.id.data;
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const lean = f64(BODY_COLUMNS.leanKg.name);
  const built = f64(BODY_COLUMNS.leanBuiltKg.name);
  const energy = f64(BODY_COLUMNS.energy.name);
  const gut = f64(BODY_COLUMNS.gut.name);
  const born = f64(BODY_COLUMNS.born.name);
  const x = f64('x');
  const y = f64('y');
  const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const end = agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data;
  const ref = f64(ACT_COLUMNS.actRef.name);
  const start = f64(ACT_COLUMNS.actStart.name);
  const source = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
  const seenAct = agents.column<Uint8Array>(SEEN_COLUMNS.seenAct.name).data;
  const seenMotion = agents.column<Uint8Array>(SEEN_COLUMNS.seenMotion.name).data;

  // Persons now (every living body), for nearest company at a death (from the tick before) and the hourly measure.
  [qx, px] = [px, qx];
  [qy, py] = [py, qy];
  [qLean, pLean] = [pLean, qLean];
  px.length = py.length = pf.length = pLean.length = ps.length = 0;
  const fIndex = new Map<number, number>();
  for (let i = 0; i < nF; i++) if (!gone[i]) fIndex.set(founders[i].slot, i);
  for (let s = 0; s < agents.highWater; s++) {
    if (alive[s] !== 1 || sex[s] === Sex.NONE) continue;
    px.push(x[s]);
    py.push(y[s]);
    pLean.push(lean[s]);
    ps.push(s);
    const fi = fIndex.get(s);
    pf.push(fi !== undefined && ids[s] === founders[fi].id ? fi : -1);
  }
  const np = px.length;

  // Deaths this tick: founders gone, with the causes the tally gained.
  const vanished: number[] = [];
  for (let i = 0; i < nF; i++) {
    if (gone[i]) continue;
    const s = founders[i].slot;
    if (alive[s] !== 1 || ids[s] !== founders[i].id) {
      gone[i] = 1;
      vanished.push(i);
    }
  }
  if (vanished.length > 0) {
    const gained: number[] = [];
    for (let c = 0; c < deathTally.length; c++) if (deathTally[c] > prevDeaths[c]) gained.push(c);
    for (const i of vanished) {
      const o = i * 8;
      deaths.push({
        day: tickBefore / perDay,
        cause: gained.length === 1 ? gained[0] : `mixed:${gained.join('+')}`,
        sex: founderSex[i],
        lean: last[o],
        built: last[o + 1],
        fat: last[o + 2],
        nearM: companyM(last[o + 5]),
        fed: last[o + 6] === 1,
        ageY: last[o + 7],
      });
    }
  }
  prevDeaths.set(deathTally);

  // Founders' bodies, places and what they are at.
  let living = 0;
  for (let a = 0; a < np; a++) if (pf[a] >= 0) last[pf[a] * 8 + 5] = a;
  for (let i = 0; i < nF; i++) {
    if (gone[i]) continue;
    const s = founders[i].slot;
    living++;
    const o = i * 8;
    last[o] = lean[s];
    last[o + 1] = built[s];
    last[o + 2] = fatKgOf(energy[s], gut[s], lean[s]);
    last[o + 3] = x[s];
    last[o + 4] = y[s];
    last[o + 6] = s < fedTick.length && fedTick[s] === tickBefore ? 1 : 0;
    last[o + 7] = (tickBefore - born[s]) / (perDay * config.time.daysPerYear);
    const b = wdw * 4;
    bodyT[b] += 1;
    if (lean[s] < ENCOUNTER.wolfPreyLeanKg) bodyT[b + 1] += 1;
    if (lean[s] < 0.8 * built[s]) bodyT[b + 2] += 1;
    if (last[o + 6] === 1) bodyT[b + 3] += 1;
    const ct = curCatOf(s);
    if (ct >= 0) budget[day * NCAT + ct] += 1;
  }
  // Hourly: nearest living person of any size, observed (0); for a uniform scatter of the same persons over the disc
  // they occupy (1); and with every other person where it was 24–72 hours before, a lag drawn for each (2).
  if (tickBefore % perHour === 0 && np >= 2) {
    const hIdx = tickBefore / perHour;
    const night = ambientLight(config, tickBefore) < PERCEPTION.darkBelow ? 1 : 0;
    let cx = 0;
    let cy = 0;
    for (let a = 0; a < np; a++) {
      cx += px[a];
      cy += py[a];
    }
    cx /= np;
    cy /= np;
    let r2 = 0;
    for (let a = 0; a < np; a++) r2 += (px[a] - cx) ** 2 + (py[a] - cy) ** 2;
    const R = Math.sqrt((2 * r2) / np);
    spreadR[wdw * 2 + night] += R;
    for (let a = 0; a < np; a++) {
      const rr = R * Math.sqrt(rand());
      const th = 2 * Math.PI * rand();
      nx[a] = cx + rr * Math.cos(th);
      ny[a] = cy + rr * Math.sin(th);
      const lag = 24 + Math.floor(rand() * 49);
      const k = (hIdx - lag) % HB;
      const sl = ps[a];
      if (hIdx - lag >= 0 && snapHour[k] === hIdx - lag && sl < snapId[k].length && snapId[k][sl] === ids[sl]) {
        lx[a] = snapX[k][sl];
        ly[a] = snapY[k][sl];
      } else lx[a] = NaN;
    }
    for (let a = 0; a < np; a++) {
      if (pf[a] < 0) continue;
      let bo = Infinity;
      let bn = Infinity;
      let bl = Infinity;
      for (let b = 0; b < np; b++) {
        if (b === a) continue;
        const d1 = (px[b] - px[a]) ** 2 + (py[b] - py[a]) ** 2;
        if (d1 < bo) bo = d1;
        const d2 = (nx[b] - nx[a]) ** 2 + (ny[b] - ny[a]) ** 2;
        if (d2 < bn) bn = d2;
        if (lx[b] === lx[b]) {
          const d3 = (lx[b] - px[a]) ** 2 + (ly[b] - py[a]) ** 2;
          if (d3 < bl) bl = d3;
        }
      }
      const g = (wdw * 2 + night) * 3;
      near[(g + 0) * NB + binOf(Math.sqrt(bo))] += 1;
      near[(g + 1) * NB + binOf(Math.sqrt(bn))] += 1;
      if (hIdx >= 72) near[(g + 2) * NB + binOf(Math.sqrt(bl))] += 1;
      if (bo <= 4) {
        if (bo === 0) nearZero[wdw] += 1;
        const ct = curCatOf(ps[a]);
        nearCat[wdw * (NCAT + 1) + (ct >= 0 ? ct : NCAT)] += 1;
      }
    }
    // This hour's snapshot, by slot.
    const k = hIdx % HB;
    if (snapId[k].length < agents.highWater) {
      snapX[k] = new Float64Array(agents.highWater + 64);
      snapY[k] = new Float64Array(agents.highWater + 64);
      snapId[k] = new Uint32Array(agents.highWater + 64);
    }
    snapId[k].fill(0);
    for (let a = 0; a < np; a++) {
      const sl = ps[a];
      snapX[k][sl] = px[a];
      snapY[k][sl] = py[a];
      snapId[k][sl] = ids[sl];
    }
    snapHour[k] = hIdx;
  }

  // Ticks a founder is stood signalled at: what the addressee was doing.
  for (let s = 0; s < agents.highWater; s++) {
    if (alive[s] !== 1 || kind[s] !== Act.SIGNAL || source[s] !== PerceptSource.AGENT) continue;
    const t = agents.slotOf(ref[s]);
    const key = `${ids[s]}:${start[s]}`;
    if (start[s] === tickBefore && t >= 0 && born[t] <= 0) {
      sigs[wdw * 3] += 1;
    }
    // Stood signalling this tick (what others see), counted once more after its end at most.
    if (seenAct[s] !== Act.SIGNAL || sigEnded.has(key)) continue;
    if (end[s] !== ActEnd.GOING) sigEnded.add(key);
    if (t < 0 || born[t] > 0) continue;
    if (!sigSeen.has(key)) {
      sigSeen.add(key);
      sigs[wdw * 3 + 1] += 1;
    }
    const c = wdw * CALL;
    callT[c] += 1;
    if (end[s] === ActEnd.DONE) {
      callT[c + 1] += 1;
      sigs[wdw * 3 + 2] += 1;
    } else if (seenMotion[t] === Motion.ASLEEP) callT[c + 2] += 1;
    else if (kind[t] === Act.ATTEND && end[t] === ActEnd.GOING && ref[t] === ids[s]) callT[c + 4] += 1;
    else if (lastChoiceOf(t) === tickBefore) callT[c + 3] += 1;
    else {
      callT[c + 5] += 1;
      const ct = curCatOf(t);
      if (ct >= 0) callMid[wdw * NCAT + ct] += 1;
    }
  }

  if (sim.state.tick % perDay === 0) aliveEnd[sim.state.tick / perDay - 1] = living;
  if (sim.state.tick === 48 * perDay) {
    deaths48 = Array.from(deathTally);
    tally48 = Array.from(actTally);
    births48 = Array.from(birthTally);
    shared48 = sharedTokens();
  }
}
const seconds = (performance.now() - t0) / 1000;
const hash = hashSim(sim);


const out = {
  seed, arm, floor: KEEP ? FLOOR : 'none', days: DAYS, founders: nF, hash, seconds, check, cats: CAT, terms: TERMS, perDay,
  binEdges: BIN_EDGES.map((b) => (Number.isFinite(b) ? b : -1)), nw: NW,
  aliveEnd: Array.from(aliveEnd), deaths48, deathsEnd: Array.from(deathTally), births48, birthsEnd: Array.from(birthTally),
  tally48, tallyEnd: Array.from(actTally),
  matesDone: actTally[ActTally.DONE + Act.MATE], conceptions: birthTally[BirthEvent.CONCEPTION],
  choicesN: Array.from(choicesN), wins: Array.from(wins), mass: Array.from(mass), budget: Array.from(budget),
  look: Array.from(look), drv: Array.from(drv), an: Array.from(an), lostTo: Array.from(lostTo), dTerms: Array.from(dTerms),
  candTerms: Array.from(candTerms), winTerms: Array.from(winTerms), called: Array.from(called), pairs: Array.from(pairs),
  callT: Array.from(callT), callMid: Array.from(callMid), sigs: Array.from(sigs), near: Array.from(near), spreadR: Array.from(spreadR),
  nearCat: Array.from(nearCat), nearZero: Array.from(nearZero),
  bodyT: Array.from(bodyT), given: Array.from(given), deaths, shared48, sharedEnd: sharedTokens(),
};
const here = new URL('.', import.meta.url).pathname;
mkdirSync(`${here}out`, { recursive: true });
writeFileSync(`${here}out/${arm}-${seed}${FLOOR === 'fat' ? '-fat' : ''}.json`, JSON.stringify(out));
const starved = deathTally[1];
const dried = deathTally[2];
console.log(
  `${arm} seed ${seed} floor ${out.floor}: hash ${hash}; alive d${DAYS} ${aliveEnd[DAYS - 1]}; starved ${starved}, dried ${dried}, animals ${deathTally[11]}; ` +
    `${check.choices} choices recomputed, ${check.acts} acts checked (${check.heardSkipped} heard, ${check.goneSkipped} gone); ${seconds.toFixed(0)} s`,
);
