// 4.4h, why hungry founders don't eat (2026-12-24, D-110; preregistration.md written before this ran on seeds 11–18).
// A measurement: nothing in src/ changes and nothing social is claimed. One run of the real pipeline in the Hadza's
// temperatures (D-068), 100 founders in a 3 km disc, 48 days, watched through a pass-through wrapper on the mind's
// predictor (it hands every call to the real memory and keeps a copy of what it was asked and answered).
//
//   node experiments/P4-hungry-choices/choices.ts <seed> [days=48] [A|cur0|need0|rest0|temp]
//
//   A      the ordinary pipeline
//   cur0   every founder's `curiosity` 0 (both alleles and the expressed value), at tick 0 before any mind runs
//   need0  likewise `needCuriosity` 0;  rest0 `restlessness` 0;  temp `explorationTemperature` 0.001 (its least)
//
//   ABSS_HASH=1         print the state hash at the end (with ABSS_PLAIN=1: the plain pipeline, no instrument)
//   ABSS_OUT=<dir>      write the JSON there instead of ./out/
//
// At each choice the wrapper sees the candidates as gathered ("go there" added), the drives, each candidate's
// prediction (8 channel changes, v, σ²_pain), the innate term before and after the pull of what was seen done
// (§5.14.4), the chooser's dials and its random stream before the draw. Once the choice is made (at the next
// call, or at the end of the mind's tick) it recomputes every candidate's value term by term as choice.ts does,
// the softmax weights and the draw, and stops the run if a weight differs from what the choice left in
// `cands.value` or the act drawn differs from the act the body began. It draws nothing from the simulation's
// streams and writes nothing the simulation reads: arm A hashes as the plain pipeline does.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { exp } from '../../src/sim/core/dmath.ts';
import { STREAM_WORDS, nextFloat } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { founders as foundersSystem } from '../../src/sim/mind/founders.ts';
import { ACT_COLUMNS, ACTS, Act, ActEnd } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { restlessWorth, unmetNeed, valueOf } from '../../src/sim/mind/choice.ts';
import type { Candidates, Predictor } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel, createInteroception } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, LightBand, classKind, classWhat, cueKind, cuePayload, plantClass } from '../../src/sim/mind/cues.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';
import { GENE_DIALS, GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, METABOLISM, Sex } from '../../src/sim/body/metabolism.ts';
import { GUT, GUT_COLUMNS } from '../../src/sim/body/gut.ts';
import { SLEEP, SLEEP_COLUMNS } from '../../src/sim/body/sleep.ts';
import { PLANT_SPECIES, foodLayer } from '../../src/sim/world/plants.ts';
import { CARCASS_LAYER } from '../../src/sim/world/animals.ts';
import { OBJECT_STORE } from '../../src/sim/world/materials.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2] ?? 11);
const DAYS = Number(process.argv[3] ?? 48);
const arm = process.argv[4] ?? 'A';
const ARMS: Record<string, [string, number] | null> = {
  A: null,
  cur0: ['curiosity', 0],
  need0: ['needCuriosity', 0],
  rest0: ['restlessness', 0],
  temp: ['explorationTemperature', 0.001],
};
if (!(arm in ARMS)) throw new Error(`no arm ${arm}`);
const plain = process.env.ABSS_PLAIN === '1';

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const perHour = perDay / 24;
const tickH = 1 / perHour;
const W = config.world.widthCells;
const H = config.world.heightCells;
const cs = config.world.cellSizeM;
const DIALS = GENE_DIALS.length;
const WINDOWS = 5;
const windowOf = (tick: number) => Math.min(WINDOWS - 1, Math.floor(tick / perDay / 10));

// ---- categories of what is chosen (and of what a body is at)
const CAT = [
  'eatSeen', 'eatRemembered', 'eatHeld', 'gather', 'drink',
  'approachFood', 'approachWater', 'approachPerson', 'approachOther',
  'avoidAnimal', 'avoidPerson', 'avoidOther',
  'explore', 'rest', 'sleep', 'persons', 'objects', 'sleepForced',
] as const;
const NCAT = CAT.length;
const C = Object.fromEntries(CAT.map((k, i) => [k, i])) as Record<(typeof CAT)[number], number>;
const isEat = (cat: number) => cat <= C.eatHeld;

// ---- terms of a value
const TERMS = [
  'hunger', 'thirst', 'cold', 'heat', 'pain', 'fatigue', 'mating', 'separation',
  'painSpread', 'curiosity', 'needCuriosity', 'restlessness', 'innate', 'pull',
] as const;
const NT = TERMS.length;

// ---- meal endings
const END = ['failed', 'full', 'spent', 'cap2h', 'doneOther', 'limit3h', 'intPain', 'intDrive', 'intMustSleep', 'intOther'] as const;
const NEND = END.length;
const E = Object.fromEntries(END.map((k, i) => [k, i])) as Record<(typeof END)[number], number>;

// Condition: one dial of every founder set at tick 0, right after the founders system places them.
const ablate = ARMS[arm];
let ablated = 0;
const wrappedFounders = defineSystem({
  name: foundersSystem.name,
  every: foundersSystem.every,
  declare: foundersSystem.declare ?? undefined,
  init: foundersSystem.init ?? undefined,
  create(sim) {
    const step = foundersSystem.create(sim);
    let done = false;
    return () => {
      step();
      if (done || ablate === null) return;
      const agents = sim.state.agents;
      if (agents.count === 0) return;
      done = true;
      const d = GENE_DIALS.findIndex((g) => g.dial.name === ablate[0]);
      if (d < 0) throw new Error(`no dial ${ablate[0]}`);
      const alleles = agents.column<Float64Array>(GENETICS_COLUMNS.alleles.name).data;
      const col = agents.column<Float64Array>(ablate[0]).data;
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        alleles[s * 2 * DIALS + 2 * d] = ablate[1];
        alleles[s * 2 * DIALS + 2 * d + 1] = ablate[1];
        col[s] = ablate[1];
        ablated++;
      }
    };
  },
});

// ---- the instrument
let simRef: Sim | null = null;
let flushPending: () => void = () => {};
const wrappedMind = (() => {
  const inner = mindSystem((sm) => watch(createMemory(sm), sm));
  return defineSystem({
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
})();

// Per decision of a hungry founder: one record of F numbers.
const F = {
  founder: 0, tick: 1, hunger: 2, n: 3, eatSeen: 4, eatRem: 5, eatHeld: 6, lookFood: 7, drop: 8, winCat: 9,
  winArgmax: 10, eatArgmax: 11, pEat: 12, temp: 13, need: 14, dur: 15, eatMuH: 16, eatSpread: 17, dark: 18,
  winTerms: 19, eatTerms: 19 + NT, mass: 19 + 2 * NT, count: 19 + 2 * NT + NCAT,
} as const;
const FL = 19 + 2 * NT + 2 * NCAT;
let rec = new Float64Array(FL * 65536);
let nrec = 0;
// Meals: founder, start tick, hungry at start, kcal, ticks, work s, ending, source cat, food kind, interrupting channel, distance;
// added after the first results (not preregistered): species, plant look, hunger, fatigue and cold at start and end, the
// chosen candidate's predicted change in hunger and fatigue, and the gut's kcal and the stomach's kg at the end.
const ML = 23;
let meals = new Float64Array(ML * 16384);
let nmeals = 0;
// Every founder decision (hungry or not), by window: [decisions, eating won].
const allDec = new Float64Array(WINDOWS * 2);
const check = { decisions: 0, actChecked: 0, actSkipped: 0, forced: 0 };

// Founders: index by id.
const founderIndex = new Map<number, number>();
const founderIds: number[] = [];

function watch(mem: Memory, sim: Sim): Predictor {
  simRef = sim;
  const { state } = sim;
  const agents = state.agents;
  const objects = state.store(OBJECT_STORE);
  const food = PLANT_SPECIES.map((sp) => state.world.layer<Float32Array>(foodLayer(sp)));
  const carcass = state.world.layer<Float32Array>(CARCASS_LAYER);
  const dug = PLANT_SPECIES.map((sp) => sp.food.kind === 'stock');
  const fullGutKcal = METABOLISM.absorbKcalPerMinute * 60 * 6;
  const consumeLimit = Math.max(1, Math.round(ACTS.limitHours[Act.CONSUME] * perHour));
  const col = <T>(name: string) => agents.column<T & { length: number }>(name).data as T;

  // The pending choice.
  let active = false;
  let pSlot = -1;
  let pId = 0;
  let pTick = 0;
  let pCands: Candidates | null = null;
  let pLook: Percepts | null = null;
  const pDrives = new Float64Array(CHANNELS);
  const pRng = new Uint32Array(STREAM_WORDS);
  let pCur = 0;
  let pNeedCur = 0;
  let pRisk = 0;
  let pRest = 0;
  let pTemp = 0;
  let pLookFood = 0;
  let pDark = 0;
  let pIn = 0;
  let predicted = 0;
  const preds = new Float64Array(160 * (CHANNELS + 2));
  const innateBase = new Float64Array(160);
  const one = new Float64Array(CHANNELS + 2);
  const predBuf = new Float64Array(160 * CHANNELS);
  const V = new Float64Array(160);
  const w = new Float64Array(160);
  const spread = new Float64Array(160);
  const cat = new Uint8Array(160);
  const terms = new Float64Array(NT);

  // Per slot.
  let size = 0;
  let lastRec = new Int32Array(0);
  let lastDec = new Float64Array(0);
  let curCat = new Int8Array(0);
  let meal = new Float64Array(0); // per slot: open (0/1), start, in0, hungry, source cat, kind, distance, species, look, μ hunger, μ fatigue
  const MS = 11;
  function grow(n: number): void {
    if (n <= size) return;
    let m = size === 0 ? 256 : size;
    while (m < n) m *= 2;
    const a = new Int32Array(m).fill(-1);
    a.set(lastRec);
    lastRec = a;
    const b = new Float64Array(m).fill(-1);
    b.set(lastDec);
    lastDec = b;
    const c = new Int8Array(m).fill(-1);
    c.set(curCat);
    curCat = c;
    const d = new Float64Array(m * MS);
    d.set(meal);
    meal = d;
    size = m;
  }
  instrument.curCat = (slot) => (slot < size ? curCat[slot] : -1);
  instrument.dropSlot = (slot) => {
    if (slot >= size) return;
    lastRec[slot] = -1;
    lastDec[slot] = -1;
    curCat[slot] = -1;
    meal[slot * MS] = 0;
  };

  function isFounder(slot: number): boolean {
    return col<Float64Array>(BODY_COLUMNS.born.name)[slot] <= 0;
  }
  function founderOf(slot: number): number {
    const id = agents.id.data[slot];
    let i = founderIndex.get(id);
    if (i === undefined) {
      i = founderIds.length;
      founderIndex.set(id, i);
      founderIds.push(id);
    }
    return i;
  }

  function kindOfCue(c: number): number {
    const ck = cueKind(c);
    if (ck === CueKind.CLASS) return classKind(cuePayload(c));
    if (ck === CueKind.INDIVIDUAL) return ClassKind.FIGURE;
    return 0;
  }
  const foodish = (k: number) => k === ClassKind.PLANT || k === ClassKind.CARCASS || k === ClassKind.FOOD;

  function isHeld(slot: number, ref: number): boolean {
    const held = col<Uint32Array>(ACT_COLUMNS.held.name);
    return held[slot * 2] === ref || held[slot * 2 + 1] === ref;
  }

  function catOf(slot: number, act: number, c: number, source: number, ref: number, place: number): number {
    const k = kindOfCue(c);
    switch (act) {
      case Act.CONSUME:
        if (source === PerceptSource.AGENT) return C.persons;
        if (k === ClassKind.WATER) return C.drink;
        if (foodish(k)) {
          if (place !== 0) return C.eatRemembered;
          if (source === PerceptSource.OBJECT && ref !== 0 && isHeld(slot, ref)) return C.eatHeld;
          return C.eatSeen;
        }
        return C.objects;
      case Act.PICK_UP:
        if (source === PerceptSource.AGENT) return C.persons;
        return foodish(k) ? C.gather : C.objects;
      case Act.APPROACH:
        if (foodish(k)) return C.approachFood;
        if (k === ClassKind.WATER) return C.approachWater;
        if (k === ClassKind.FIGURE) return C.approachPerson;
        return C.approachOther;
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
      case Act.TOUCH:
      case Act.FOLLOW:
      case Act.ATTEND:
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

  /** Digestible plant food standing in cells whose centre is within 150 m of (x, y)? */
  function foodNear(x: number, y: number): boolean {
    const cx = Math.floor(x / cs);
    const cy = Math.floor(y / cs);
    for (let dy = -2; dy <= 2; dy++) {
      const yy = cy + dy;
      if (yy < 0 || yy >= H) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const xx = cx + dx;
        if (xx < 0 || xx >= W) continue;
        const ddx = (xx + 0.5) * cs - x;
        const ddy = (yy + 0.5) * cs - y;
        if (ddx * ddx + ddy * ddy > 150 * 150) continue;
        const k = yy * W + xx;
        for (let s = 0; s < food.length; s++) if (food[s][k] > 0.001) return true;
      }
    }
    return false;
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
    out[12] = innateBase[i];
    out[13] = pCands!.innate[i] - innateBase[i];
  }

  function flush(): void {
    if (!active) return;
    active = false;
    const cands = pCands!;
    const n = cands.n;
    if (predicted !== n) throw new Error(`choices: ${predicted} predictions for ${n} candidates at tick ${pTick}.`);
    // Values exactly as choose() makes them.
    for (let i = 0; i < n; i++) {
      const o = i * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) one[q] = preds[o + q];
      V[i] = valueOf(pDrives, 0, one, 0, pRisk);
      const variance = one[CHANNELS] > 0 ? one[CHANNELS] : 0;
      spread[i] = Math.sqrt(variance);
      for (let ch = 0; ch < CHANNELS; ch++) predBuf[i * CHANNELS + ch] = one[ch];
    }
    const need = pNeedCur > 0 ? unmetNeed(pDrives, 0, predBuf, n) : 0;
    const weight = pCur + (pNeedCur > 0 ? pNeedCur * need : 0);
    const restless = pRest > 0 ? restlessWorth(pDrives, 0, pRest) : 0;
    let best = -Infinity;
    for (let i = 0; i < n; i++) {
      let v = V[i] + weight * spread[i] + cands.innate[i];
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
      if (wi !== cands.value[i]) throw new Error(`choices: weight ${i} is ${wi}, the choice had ${cands.value[i]} (tick ${pTick}, slot ${pSlot}).`);
    }
    let r = nextFloat(pRng, 0) * sum;
    let chosen = n - 1;
    for (let i = 0; i < n; i++) {
      r -= w[i];
      if (r < 0) {
        chosen = i;
        break;
      }
    }
    check.decisions++;
    // The act the body began must be the one drawn.
    if (agents.alive.data[pSlot] === 1 && agents.id.data[pSlot] === pId) {
      const k = col<Uint8Array>(ACT_COLUMNS.actKind.name)[pSlot];
      const c = col<Uint32Array>(ACT_COLUMNS.actCue.name)[pSlot];
      const ref = col<Float64Array>(ACT_COLUMNS.actRef.name)[pSlot];
      if (k !== cands.act[chosen] || c !== cands.cue[chosen] || ref !== cands.ref[chosen]) {
        throw new Error(`choices: drew act ${cands.act[chosen]} on ${cands.cue[chosen]}/${cands.ref[chosen]}, the body began ${k} on ${c}/${ref} (tick ${pTick}).`);
      }
      check.actChecked++;
    } else check.actSkipped++;

    let eatSeen = 0;
    let eatRem = 0;
    let eatHeld = 0;
    let bestEat = -1;
    let pEat = 0;
    for (let i = 0; i < n; i++) {
      const ct = catOf(pSlot, cands.act[i], cands.cue[i], cands.source[i], cands.ref[i], cands.place[i]);
      cat[i] = ct;
      if (!isEat(ct)) continue;
      if (ct === C.eatSeen) eatSeen++;
      else if (ct === C.eatRemembered) eatRem++;
      else eatHeld++;
      pEat += w[i];
      if (bestEat < 0 || V[i] > V[bestEat]) bestEat = i;
    }
    pEat /= sum;
    const win = cat[chosen];
    const tick = pTick;
    const wdx = windowOf(tick);
    allDec[wdx * 2] += 1;
    if (isEat(win)) allDec[wdx * 2 + 1] += 1;
    grow(pSlot + 1);
    curCat[pSlot] = win;
    lastDec[pSlot] = tick;
    lastRec[pSlot] = -1;
    // A meal begins.
    if (isEat(win)) {
      const m = pSlot * MS;
      meal[m] = 1;
      meal[m + 1] = tick;
      meal[m + 2] = pIn;
      meal[m + 3] = pDrives[Channel.HUNGER] > 0.5 ? 1 : 0;
      meal[m + 4] = win;
      const k = kindOfCue(cands.cue[chosen]);
      let fk = 3;
      if (k === ClassKind.PLANT) {
        const s = classWhat(cuePayload(cands.cue[chosen]));
        fk = s >= 0 && dug[s] ? 1 : 0;
      } else if (k === ClassKind.CARCASS) fk = 2;
      meal[m + 5] = fk;
      meal[m + 6] = cands.dist[chosen];
      const cls = cuePayload(cands.cue[chosen]);
      const sp = k === ClassKind.PLANT ? classWhat(cls) : -1;
      meal[m + 7] = sp;
      meal[m + 8] = sp >= 0 ? cls - plantClass(sp, 0) : -1;
      meal[m + 9] = preds[chosen * (CHANNELS + 2) + Channel.HUNGER];
      meal[m + 10] = preds[chosen * (CHANNELS + 2) + Channel.FATIGUE];
    } else meal[pSlot * MS] = 0;
    if (!(pDrives[Channel.HUNGER] > 0.5)) return;

    // The record of a hungry decision.
    if ((nrec + 1) * FL > rec.length) {
      const g = new Float64Array(rec.length * 2);
      g.set(rec);
      rec = g;
    }
    const b = nrec * FL;
    rec.fill(0, b, b + FL);
    rec[b + F.founder] = founderOf(pSlot);
    rec[b + F.tick] = tick;
    rec[b + F.hunger] = pDrives[Channel.HUNGER];
    rec[b + F.n] = n;
    rec[b + F.eatSeen] = eatSeen;
    rec[b + F.eatRem] = eatRem;
    rec[b + F.eatHeld] = eatHeld;
    rec[b + F.lookFood] = pLookFood;
    if (bestEat < 0) {
      const x = col<Float64Array>('x')[pSlot];
      const y = col<Float64Array>('y')[pSlot];
      rec[b + F.drop] = pLookFood > 0 ? 1 : foodNear(x, y) ? 2 : 3;
    }
    rec[b + F.winCat] = win;
    rec[b + F.winArgmax] = V[chosen] === best ? 1 : 0;
    rec[b + F.eatArgmax] = bestEat >= 0 && V[bestEat] === best ? 1 : 0;
    rec[b + F.pEat] = pEat;
    rec[b + F.temp] = pTemp;
    rec[b + F.need] = need;
    rec[b + F.dur] = -1;
    rec[b + F.dark] = pDark;
    termsOf(chosen, weight, restless, terms);
    for (let t = 0; t < NT; t++) rec[b + F.winTerms + t] = terms[t];
    if (bestEat >= 0) {
      termsOf(bestEat, weight, restless, terms);
      for (let t = 0; t < NT; t++) rec[b + F.eatTerms + t] = terms[t];
      rec[b + F.eatMuH] = preds[bestEat * (CHANNELS + 2) + Channel.HUNGER];
      rec[b + F.eatSpread] = spread[bestEat];
    }
    for (let i = 0; i < n; i++) {
      rec[b + F.mass + cat[i]] += w[i] / sum;
      rec[b + F.count + cat[i]] += 1;
    }
    lastRec[pSlot] = nrec;
    nrec++;
  }
  flushPending = flush;

  /** Agent `slot`'s act has ended or been cut short, and it is about to choose again: close what it began. */
  function ended(slot: number, drives: Float64Array): void {
    if (slot >= size) return;
    const tick = state.tick;
    const r = lastRec[slot];
    if (r >= 0) rec[r * FL + F.dur] = tick - lastDec[slot];
    lastRec[slot] = -1;
    const m = slot * MS;
    if (meal[m] !== 1) return;
    meal[m] = 0;
    const kind = col<Uint8Array>(ACT_COLUMNS.actKind.name)[slot];
    if (kind !== Act.CONSUME) throw new Error(`choices: a meal of slot ${slot} ended as act ${kind}.`);
    const end = col<Uint8Array>(ACT_COLUMNS.actEnd.name)[slot];
    const start = col<Float64Array>(ACT_COLUMNS.actStart.name)[slot];
    const workS = col<Float64Array>(ACT_COLUMNS.actWorkS.name)[slot];
    const ref = col<Float64Array>(ACT_COLUMNS.actRef.name)[slot];
    const c = col<Uint32Array>(ACT_COLUMNS.actCue.name)[slot];
    const before = col<Float32Array>(ACT_COLUMNS.actDrives.name);
    let how: number = E.doneOther;
    let channel = -1;
    if (end === ActEnd.FAILED) how = E.failed;
    else if (end === ActEnd.DONE) {
      const stomach = col<Float64Array>(GUT_COLUMNS.stomachKg.name)[slot];
      const gut = col<Float64Array>(BODY_COLUMNS.gut.name)[slot];
      const k = kindOfCue(c);
      let spent = false;
      if (k === ClassKind.PLANT) {
        const s = classWhat(cuePayload(c));
        spent = s >= 0 && !(food[s][ref] > 0.001);
      } else if (k === ClassKind.CARCASS) spent = !(carcass[ref] > 0.001);
      else if (k === ClassKind.FOOD) {
        const o = objects.slotOf(ref);
        spent = o < 0 || objects.alive.data[o] !== 1;
      }
      if (stomach >= GUT.stomachMostKg - 0.1 || gut >= fullGutKcal - 80) how = E.full;
      else if (spent) how = E.spent;
      else if (workS >= ACTS.eatMostS - 1) how = E.cap2h;
      else how = E.doneOther;
    } else if (tick - start >= consumeLimit) how = E.limit3h;
    else {
      const pressure = agents.hasColumn(SLEEP_COLUMNS.sleepPressure.name) ? col<Float64Array>(SLEEP_COLUMNS.sleepPressure.name)[slot] : 0;
      if (drives[Channel.PAIN] - before[slot * CHANNELS + Channel.PAIN] > 0.1) how = E.intPain;
      else {
        for (let ch = 0; ch < CHANNELS; ch++) {
          if (drives[ch] >= 0.8 && before[slot * CHANNELS + ch] < 0.8) {
            how = E.intDrive;
            channel = ch;
            break;
          }
        }
        if (how !== E.intDrive) how = pressure >= SLEEP.mustSleepAt ? E.intMustSleep : E.intOther;
      }
    }
    if ((nmeals + 1) * ML > meals.length) {
      const g = new Float64Array(meals.length * 2);
      g.set(meals);
      meals = g;
    }
    const q = nmeals * ML;
    meals[q] = founderOf(slot);
    meals[q + 1] = meal[m + 1];
    meals[q + 2] = meal[m + 3];
    meals[q + 3] = col<Float64Array>(BODY_COLUMNS.energyIn.name)[slot] - meal[m + 2];
    meals[q + 4] = tick - meal[m + 1];
    meals[q + 5] = workS;
    meals[q + 6] = how;
    meals[q + 7] = meal[m + 4];
    meals[q + 8] = meal[m + 5];
    meals[q + 9] = channel;
    meals[q + 10] = meal[m + 6];
    meals[q + 11] = meal[m + 7];
    meals[q + 12] = meal[m + 8];
    meals[q + 13] = before[slot * CHANNELS + Channel.HUNGER];
    meals[q + 14] = drives[Channel.HUNGER];
    meals[q + 15] = before[slot * CHANNELS + Channel.FATIGUE];
    meals[q + 16] = drives[Channel.FATIGUE];
    meals[q + 17] = before[slot * CHANNELS + Channel.COLD];
    meals[q + 18] = drives[Channel.COLD];
    meals[q + 19] = meal[m + 9];
    meals[q + 20] = meal[m + 10];
    meals[q + 21] = col<Float64Array>(BODY_COLUMNS.gut.name)[slot];
    meals[q + 22] = col<Float64Array>(GUT_COLUMNS.stomachKg.name)[slot];
    nmeals++;
  }

  const wrapper: Predictor = {
    refresh() {
      mem.refresh();
    },
    learn(slot, look, drives, offset, gutPain) {
      flush();
      if (isFounder(slot)) {
        ended(slot, drives);
        // A sleep the body could not refuse is begun without a choice (no recall follows).
        grow(slot + 1);
        curCat[slot] = C.sleepForced;
        check.forced++;
      }
      mem.learn(slot, look, drives, offset, gutPain);
    },
    recall(slot, look, cands, drives, offset) {
      flush();
      if (isFounder(slot)) check.forced--;
      mem.recall(slot, look, cands, drives, offset);
      if (!isFounder(slot)) return;
      active = true;
      pSlot = slot;
      pId = agents.id.data[slot];
      pTick = state.tick;
      pCands = cands;
      pLook = look;
      for (let ch = 0; ch < CHANNELS; ch++) pDrives[ch] = drives[offset + ch];
      pIn = col<Float64Array>(BODY_COLUMNS.energyIn.name)[slot];
      let lf = 0;
      for (let i = 0; i < look.n; i++) if (foodish(kindOfCue(look.cue[i]))) lf++;
      pLookFood = lf;
      pDark = cuePayload(look.light) === LightBand.DARK ? 1 : 0;
      predicted = -1;
    },
    observe(slot, c, act, pain, weight) {
      return mem.observe(slot, c, act, pain, weight);
    },
    begin(slot, look) {
      mem.begin(slot, look);
      if (!active || slot !== pSlot) return;
      const cands = pCands!;
      for (let i = 0; i < cands.n; i++) innateBase[i] = cands.innate[i];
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
    predict(c, act, distM, out, there) {
      mem.predict(c, act, distM, out, there);
      if (!active || predicted < 0) return;
      const o = predicted * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) preds[o + q] = out[q];
      predicted++;
    },
    get dials() {
      return mem.dials;
    },
  };
  void pLook;
  return wrapper;
}
const instrument = {
  curCat: (_slot: number) => -1 as number,
  dropSlot: (_slot: number) => {},
};

let pipeline = SIM_PIPELINE.map((s) => (s === foundersSystem ? wrappedFounders : s));
if (!plain) pipeline = pipeline.map((s) => (s.name === 'mind' ? wrappedMind : s));
const sim = createSim(config, pipeline);
const agents = sim.state.agents;
const deathTally = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const causeName = new Map<number, string>(Object.entries(DeathCause).map(([k, v]) => [v, k.toLowerCase()]));

// Exact cause of each death (as 4.4e): the death door counts the cause, then removes the agent.
const seenTally = new Float64Array(deathTally.length);
const died = new Map<number, { tick: number; cause: string }>();
const store = agents as unknown as { remove: (slot: number) => void };
const realRemove = store.remove.bind(agents);
store.remove = (slot: number) => {
  let cause = 'unknown';
  for (let i = 0; i < deathTally.length; i++) {
    if (deathTally[i] > seenTally[i]) {
      cause = causeName.get(i) ?? `cause${i}`;
      seenTally[i] = deathTally[i];
    }
  }
  died.set(agents.id.data[slot], { tick: sim.state.tick, cause });
  instrument.dropSlot(slot);
  realRemove(slot);
};

const t0 = performance.now();
if (plain || process.env.ABSS_HASH === '1') {
  stepSim(sim, DAYS * perDay);
  console.log(`seed ${seed} arm ${arm} ${plain ? 'plain' : 'instrumented'} ${DAYS} days hash ${hashSim(sim)} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  if (!plain) console.log(`checked ${check.decisions} choices, ${check.actChecked} acts (${check.actSkipped} skipped)`);
  process.exit(0);
}

// ---- per tick: hungry hours by what the body is at, and energy in and out by window
stepSim(sim, 1);
const f64 = (name: string) => agents.column<Float64Array>(name).data;
type Founder = { id: number; slot: number; sex: string; deathTick: number; cause: string };
const founders: Founder[] = [];
{
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    founders.push({ id: agents.id.data[s], slot: s, sex: sex[s] === Sex.FEMALE ? 'F' : 'M', deathTick: -1, cause: '' });
  }
}
const nF = founders.length;
const intero = createInteroception(sim);
const drives = new Float64Array(CHANNELS);
const hungry = new Float64Array(nF * WINDOWS * NCAT); // hungry ticks by what the body is at
const hungryAte = new Float64Array(nF * WINDOWS * NCAT); // of them, with food going down
const energy = new Float64Array(nF * WINDOWS * 3); // kcal in, kcal out, ticks alive
const prevIn = new Float64Array(nF);
const prevOut = new Float64Array(nF);
for (let i = 0; i < nF; i++) {
  prevIn[i] = f64(BODY_COLUMNS.energyIn.name)[founders[i].slot];
  prevOut[i] = f64(BODY_COLUMNS.energyOut.name)[founders[i].slot];
}
while (sim.state.tick < DAYS * perDay) {
  const tickBefore = sim.state.tick;
  stepSim(sim, 1);
  intero.refresh();
  const wdx = windowOf(tickBefore);
  const alive = agents.alive.data;
  const ids = agents.id.data;
  const eIn = f64(BODY_COLUMNS.energyIn.name);
  const eOut = f64(BODY_COLUMNS.energyOut.name);
  for (let i = 0; i < nF; i++) {
    const Fd = founders[i];
    if (Fd.deathTick >= 0) continue;
    const s = Fd.slot;
    if (alive[s] !== 1 || ids[s] !== Fd.id) {
      const d = died.get(Fd.id);
      Fd.deathTick = d ? d.tick : sim.state.tick;
      Fd.cause = d ? d.cause : 'unknown';
      continue;
    }
    const gained = eIn[s] - prevIn[i];
    const spent = eOut[s] - prevOut[i];
    prevIn[i] = eIn[s];
    prevOut[i] = eOut[s];
    const e = (i * WINDOWS + wdx) * 3;
    energy[e] += gained;
    energy[e + 1] += spent;
    energy[e + 2] += 1;
    intero.read(s, drives, 0);
    if (drives[Channel.HUNGER] > 0.5) {
      const ct = instrument.curCat(s);
      if (ct >= 0) {
        const h = (i * WINDOWS + wdx) * NCAT + ct;
        hungry[h] += 1;
        if (gained > 1e-9) hungryAte[h] += 1;
      }
    }
  }
}
const seconds = (performance.now() - t0) / 1000;

// ---- fate, and the tables
const fateOfId = new Map<number, number>();
const fateIdx: number[] = []; // by instrument founder index
for (const Fd of founders) fateOfId.set(Fd.id, Fd.deathTick < 0 ? 0 : 1);
for (let i = 0; i < founderIds.length; i++) fateIdx.push(fateOfId.get(founderIds[i]) ?? 1);
const zeros = (n: number) => new Array(n).fill(0);
type Cell = {
  n: number; eatOffered: number; eatSeen: number; eatRem: number; eatHeld: number; drop: number[]; dark: number; darkNoEat: number;
  winCat: number[]; winHours: number[]; winArgmax: number; eatArgmax: number; eatArgmaxLost: number; pEat: number; eatWins: number;
  pEatOffered: number; eatWinsOffered: number; need: number; temp: number; hunger: number;
  beatN: number; beat: number[]; beatWin: number[]; beatEat: number[]; eatMuH: number; eatSpread: number; eatRelief: number;
  mass: number[]; count: number[];
  beatByCat: number[][]; beatByCatN: number[];
};
const cell = (): Cell => ({
  n: 0, eatOffered: 0, eatSeen: 0, eatRem: 0, eatHeld: 0, drop: zeros(4), dark: 0, darkNoEat: 0,
  winCat: zeros(NCAT), winHours: zeros(NCAT), winArgmax: 0, eatArgmax: 0, eatArgmaxLost: 0, pEat: 0, eatWins: 0,
  pEatOffered: 0, eatWinsOffered: 0, need: 0, temp: 0, hunger: 0,
  beatN: 0, beat: zeros(NT), beatWin: zeros(NT), beatEat: zeros(NT), eatMuH: 0, eatSpread: 0, eatRelief: 0,
  mass: zeros(NCAT), count: zeros(NCAT),
  beatByCat: Array.from({ length: NCAT }, () => zeros(NT)), beatByCatN: zeros(NCAT),
});
const dec: Cell[][] = Array.from({ length: WINDOWS }, () => [cell(), cell()]);
for (let r = 0; r < nrec; r++) {
  const b = r * FL;
  const f = fateIdx[rec[b + F.founder]];
  const c = dec[windowOf(rec[b + F.tick])][f];
  const win = rec[b + F.winCat];
  const offered = rec[b + F.eatSeen] + rec[b + F.eatRem] + rec[b + F.eatHeld] > 0;
  c.n++;
  c.hunger += rec[b + F.hunger];
  c.need += rec[b + F.need];
  c.temp += rec[b + F.temp];
  if (rec[b + F.dark]) c.dark++;
  if (rec[b + F.eatSeen] > 0) c.eatSeen++;
  if (rec[b + F.eatRem] > 0) c.eatRem++;
  if (rec[b + F.eatHeld] > 0) c.eatHeld++;
  c.winCat[win]++;
  if (rec[b + F.dur] > 0) c.winHours[win] += rec[b + F.dur] * tickH;
  if (rec[b + F.winArgmax]) c.winArgmax++;
  c.pEat += rec[b + F.pEat];
  if (isEat(win)) c.eatWins++;
  for (let k = 0; k < NCAT; k++) {
    c.mass[k] += rec[b + F.mass + k];
    c.count[k] += rec[b + F.count + k];
  }
  if (!offered) {
    c.drop[rec[b + F.drop]]++;
    if (rec[b + F.dark]) c.darkNoEat++;
    continue;
  }
  c.eatOffered++;
  c.pEatOffered += rec[b + F.pEat];
  if (isEat(win)) c.eatWinsOffered++;
  if (rec[b + F.eatArgmax]) {
    c.eatArgmax++;
    if (!isEat(win)) c.eatArgmaxLost++;
  }
  c.eatMuH += rec[b + F.eatMuH];
  c.eatSpread += rec[b + F.eatSpread];
  if (rec[b + F.eatMuH] < -0.01) c.eatRelief++;
  if (isEat(win)) continue;
  c.beatN++;
  c.beatByCatN[win]++;
  for (let t = 0; t < NT; t++) {
    const d = rec[b + F.winTerms + t] - rec[b + F.eatTerms + t];
    c.beat[t] += d;
    c.beatWin[t] += rec[b + F.winTerms + t];
    c.beatEat[t] += rec[b + F.eatTerms + t];
    c.beatByCat[win][t] += d;
  }
}
// Meals by window, fate, hungry at start.
type MealCell = { n: number; kcal: number[]; hours: number; work: number; walkM: number; end: number[]; channel: number[]; source: number[]; kind: number[]; kcalByEnd: number[] };
const mealCell = (): MealCell => ({ n: 0, kcal: [], hours: 0, work: 0, walkM: 0, end: zeros(NEND), channel: zeros(CHANNELS), source: zeros(3), kind: zeros(4), kcalByEnd: zeros(NEND) });
const mealT: MealCell[][][] = Array.from({ length: WINDOWS }, () => [
  [mealCell(), mealCell()],
  [mealCell(), mealCell()],
]);
for (let q = 0; q < nmeals; q++) {
  const b = q * ML;
  const m = mealT[windowOf(meals[b + 1])][fateIdx[meals[b]]][meals[b + 2]];
  m.n++;
  m.kcal.push(Math.round(meals[b + 3]));
  m.hours += meals[b + 4] * tickH;
  m.work += meals[b + 5] / 3600;
  m.walkM += meals[b + 10];
  m.end[meals[b + 6]]++;
  m.kcalByEnd[meals[b + 6]] += meals[b + 3];
  if (meals[b + 9] >= 0) m.channel[meals[b + 9]]++;
  m.source[meals[b + 7]]++;
  m.kind[meals[b + 8]]++;
}
// Hungry ticks and energy by window and fate.
const hungryT = Array.from({ length: WINDOWS }, () => [zeros(NCAT), zeros(NCAT)]);
const hungryAteT = Array.from({ length: WINDOWS }, () => [zeros(NCAT), zeros(NCAT)]);
const energyT = Array.from({ length: WINDOWS }, () => [zeros(3), zeros(3)]);
for (let i = 0; i < nF; i++) {
  const f = founders[i].deathTick < 0 ? 0 : 1;
  for (let wd = 0; wd < WINDOWS; wd++) {
    for (let k = 0; k < NCAT; k++) {
      hungryT[wd][f][k] += hungry[(i * WINDOWS + wd) * NCAT + k];
      hungryAteT[wd][f][k] += hungryAte[(i * WINDOWS + wd) * NCAT + k];
    }
    for (let q = 0; q < 3; q++) energyT[wd][f][q] += energy[(i * WINDOWS + wd) * 3 + q];
  }
}
const deaths: Record<string, number> = {};
for (const Fd of founders) if (Fd.deathTick >= 0) deaths[Fd.cause] = (deaths[Fd.cause] ?? 0) + 1;
const alive = founders.filter((Fd) => Fd.deathTick < 0).length;

const out = {
  seed, arm, days: DAYS, founders: nF, alive, deaths, ablated, seconds,
  check,
  cats: CAT, terms: TERMS, ends: END,
  allDec: Array.from(allDec),
  dec, meals: mealT, hungry: hungryT, hungryAte: hungryAteT, energy: energyT,
  fates: [founders.filter((Fd) => Fd.deathTick < 0).length, founders.filter((Fd) => Fd.deathTick >= 0).length],
  // ABSS_ROWS=1: every meal's row (ML numbers, the fate replacing the founder index), for analyse.ts's addenda.
  mealRows: process.env.ABSS_ROWS === '1' ? Array.from({ length: nmeals }, (_, q) => Array.from(meals.subarray(q * ML, (q + 1) * ML), (v, j) => (j === 0 ? fateIdx[v] : Math.round(v * 1e4) / 1e4))) : undefined,
  species: PLANT_SPECIES.map((sp) => sp.name),
};
const outDir = process.env.ABSS_OUT ? process.env.ABSS_OUT.replace(/\/?$/, '/') : new URL('./out/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}${arm}-${seed}.json`, JSON.stringify(out));
console.log(
  `seed ${seed} arm ${arm}: alive ${alive}/${nF} at day ${DAYS}; starvation ${deaths.starvation ?? 0}; ${nrec} hungry choices, ${nmeals} meals; ` +
    `checked ${check.decisions} choices and ${check.actChecked} acts; ${seconds.toFixed(1)} s`,
);
