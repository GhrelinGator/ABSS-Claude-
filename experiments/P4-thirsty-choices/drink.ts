// Side item 23, why thirsty founders don't drink, and whether 4.4l's thirst deaths hold (2026-12-25; preregistration.md
// written and committed before this ran on seeds 11–26). A measurement: nothing in src/ changes and nothing social is
// claimed. One run of the real pipeline in the Hadza's temperatures (D-068), 100 founders in a 3 km disc, 48 days,
// watched through 4.4h's pass-through wrapper on the mind's predictor as side item 28 brought it up to 5.4
// (../P5-signal-route/route.ts), with 4.4l's spots (target kind PERSON_PLACE) kept as their own category.
//
//   node experiments/P4-thirsty-choices/drink.ts <seed> <L|L0> [days=48] [die=0]
//
//   L    the pipeline as built (4.4l's L)
//   L0   `mindSystem(createMemory, { lastSeen: false })` (§5.18.6)
//   die  0: as built; 1…: every die but the land's and the weather's thrown again after the founders are placed
//        (D-126's `rethrow`, copied from ../P5-luck-amnesia-close/run.ts)
//
//   ABSS_PLAIN=1   no instrument: the plain pipeline, writing only alive, deaths by cause and the hash (part 2's luck)
//
// At each choice of a founder it recomputes every candidate's value term by term and softmax weight exactly as choose()
// does and the draw, and stops if a weight differs from the choice's own, the terms do not add up to the value, or the
// act drawn differs from the act the body began. A thirsty choice (felt thirst above 0.5) is kept by window: what was
// offered, what won, the softmax share, the winner minus the best drink candidate term by term. A drink won at a thirsty
// choice is followed to the founder's next choice (water taken in, felt thirst against predicted). At a choice that held
// a spot it recomputes the choice without the spots (same predictions, innate terms, dials and uniform draw; the unmet
// need over the candidates left). After every tick it reads each founder's water and energy in and out, felt thirst and
// the category of what it is at. It draws nothing from the simulation's streams and writes nothing the simulation reads.
//
// Added after the first results (not preregistered): at each choice, the founder's distance to the nearest water cell
// (spring, river or lake; a chamfer distance over the 100 m cells, from the cell the founder stands in; the water layer
// does not change in a run), by window, for thirsty choices with and without drink offered and for all choices; and
// every drink won (thirsty or not) followed to the founder's next choice: thirst at the choice, felt and predicted change.
//
// Writes experiments/P4-thirsty-choices/out/<arm>-<seed>-<die>.json (plain: plain-<arm>-<seed>-<die>.json; not
// committed; analyse.ts reads them) and prints a line.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { exp } from '../../src/sim/core/dmath.ts';
import { STREAM_WORDS, StreamDomain, nextFloat, seedStream } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act, PERSON_PLACE } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { restlessWorth, unmetNeed, valueOf } from '../../src/sim/mind/choice.ts';
import type { Candidates, Predictor } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel, createInteroception } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex } from '../../src/sim/body/metabolism.ts';
import { HEAT_COLUMNS } from '../../src/sim/body/heat.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';

const seed = Number(process.argv[2] ?? 11);
const arm = process.argv[3] ?? 'L';
const DAYS = Number(process.argv[4] ?? 48);
const die = Number(process.argv[5] ?? 0);
if (arm !== 'L' && arm !== 'L0') throw new Error(`no arm ${arm}`);
const plain = process.env.ABSS_PLAIN === '1';

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const WINDOWS = 5;
const windowOf = (tick: number) => Math.min(WINDOWS - 1, Math.floor(tick / perDay / 10));

/** D-126's rethrow, copied: every die but the land's and the weather's, run-wide streams and each agent's own. */
function rethrow(sim: Sim, d: number): void {
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + d * 1000 + sim.config.seed) >>> 0;
  for (const dom of Object.values(StreamDomain)) if (!keep.includes(dom)) seedStream(sim.state.streams, dom * STREAM_WORDS, s, dom, 0);
  const agents = sim.state.agents;
  const rng = agents.column<Uint32Array>('rng').data;
  for (let a = 0; a < agents.highWater; a++) {
    if (agents.alive.data[a] === 1) seedStream(rng, a * STREAM_WORDS, s, StreamDomain.AGENT, agents.id.data[a]);
  }
}

// ---- categories of what is chosen (and of what a body is at): side item 28's, with water and spots split
const CAT = [
  'eatSeen', 'eatRemembered', 'eatHeld', 'gather', 'drinkSeen', 'drinkRemembered',
  'approachFood', 'approachWaterSeen', 'approachWaterRemembered', 'approachPerson', 'spot', 'approachOther',
  'avoidAnimal', 'avoidPerson', 'avoidOther',
  'explore', 'rest', 'sleep', 'persons', 'objects', 'sleepForced', 'signal', 'heard',
] as const;
const NCAT = CAT.length;
const C = Object.fromEntries(CAT.map((k, i) => [k, i])) as Record<(typeof CAT)[number], number>;
const isDrink = (c: number) => c === C.drinkSeen || c === C.drinkRemembered;
const isWater = (c: number) => isDrink(c) || c === C.approachWaterSeen || c === C.approachWaterRemembered;

// ---- terms of a value (4.4h's)
const TERMS = [
  'hunger', 'thirst', 'cold', 'heat', 'pain', 'fatigue', 'mating', 'separation',
  'painSpread', 'curiosity', 'needCuriosity', 'restlessness', 'innate', 'pull',
] as const;
const NT = TERMS.length;

// ---- what is kept
// Thirsty choices by window: TH fields, then winner − best drink by term (NT, where drink was offered and lost), then
// wins by category (NCAT), then wins by category where drink was offered and lost (NCAT).
const TH = {
  n: 0, drinkSeenOff: 1, drinkRemOff: 2, drinkOff: 3, waterOff: 4, drinkWon: 5, waterWon: 6, pDrink: 7, pWater: 8,
  winBest: 9, drinkBestLost: 10, bestDrinkRelief: 11, bestDrinkPredSum: 12, drinkLost: 13, spotOff: 14, thirstSum: 15,
  pDrinkWhereOff: 16, approachWaterSeenOff: 17, approachWaterRemOff: 18,
} as const;
const THF = 19;
const THL = THF + NT + 2 * NCAT;
const thirsty = new Float64Array(WINDOWS * THL);
// All choices by window: [n, drink wins, water wins].
const allC = new Float64Array(WINDOWS * 3);
// Drinks won at a thirsty choice, by window and kind (0 seen, 1 remembered): DR fields.
const DR = { n: 0, got: 1, kg: 2, feltGot: 3, predGot: 4, absErrGot: 5, distSum: 6, inReach: 7, feltNot: 8, died: 9, predNot: 10 } as const;
const DRL = 11;
const drinks = new Float64Array(WINDOWS * 2 * DRL);
// Choices that held a spot, by window: SP fields.
const SP = {
  n: 0, cands: 1, pSpot: 2, tn: 3, tpSpot: 4, tpDrinkWith: 5, tpDrinkWithout: 6, tpWaterWith: 7, tpWaterWithout: 8,
  tChanged: 9, tToWater: 10, tFromWater: 11, needChanged: 12, spotWon: 13, tSpotWon: 14,
} as const;
const SPL = 15;
const spots = new Float64Array(WINDOWS * SPL);
// Per founder and day: [thirsty n, drink offered, water offered, drink won, water won, spot won, spot won thirsty].
const FD = 7;
const check = { choices: 0, acts: 0, heardSkipped: 0, goneSkipped: 0, termChecks: 0 };
// Added after the first results: distance to water, by window: thirsty with drink offered, thirsty without, all choices;
// bins up to 150 m, 500 m, 1 km, 2 km, 5 km, beyond. Every drink won, by window: DA fields.
const BINS = [150, 500, 1000, 2000, 5000, Infinity];
const NB = BINS.length;
const distHist = new Float64Array(WINDOWS * 3 * NB);
const distSum = new Float64Array(WINDOWS * 3 * 2); // [Σ m, n]
const DA = { n: 0, thirstSum: 1, got: 2, feltGot: 3, predGot: 4, kg: 5, thirstGot: 6, died: 7, predSum: 8 } as const;
const DAL = 9;
const drinksAll = new Float64Array(WINDOWS * DAL);
let waterDistAt: (slot: number) => number = () => NaN;

// ---- the instrument
let flushPending: () => void = () => {};
let curCatOf: (slot: number) => number = () => -1;
let dropSlot: (slot: number) => void = () => {};
let founderIndexOf: (slot: number) => number = () => -1;
let perFounderDay = new Float64Array(0);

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
  const MOST = 160;
  const preds = new Float64Array(MOST * (CHANNELS + 2));
  const innateBase = new Float64Array(MOST);
  const one = new Float64Array(CHANNELS + 2);
  const predBuf = new Float64Array(MOST * CHANNELS);
  const predBuf2 = new Float64Array(MOST * CHANNELS);
  const base = new Float64Array(MOST);
  const spread = new Float64Array(MOST);
  const V = new Float64Array(MOST);
  const w = new Float64Array(MOST);
  const w2 = new Float64Array(MOST);
  const cat = new Uint8Array(MOST);
  const terms = new Float64Array(NT);
  const terms2 = new Float64Array(NT);

  let size = 0;
  let curCat = new Int8Array(0);
  // A drink won, followed to the slot's next choice: [tick, thirst, predicted Δthirst, water in, distance, window, kind,
  // id, thirsty (1/0)] (tick −1: none pending).
  let pend = new Float64Array(0);
  const PE = 9;
  function grow(n: number): void {
    if (n <= size) return;
    let m = size === 0 ? 256 : size;
    while (m < n) m *= 2;
    const c = new Int8Array(m).fill(-1);
    c.set(curCat);
    curCat = c;
    const p = new Float64Array(m * PE).fill(-1);
    p.set(pend);
    pend = p;
    size = m;
  }
  curCatOf = (slot) => (slot < size ? curCat[slot] : -1);
  dropSlot = (slot) => {
    if (slot >= size) return;
    curCat[slot] = -1;
    const o = slot * PE;
    if (pend[o] >= 0) {
      if (pend[o + 8] === 1) drinks[(pend[o + 5] * 2 + pend[o + 6]) * DRL + DR.died] += 1;
      drinksAll[pend[o + 5] * DAL + DA.died] += 1;
      pend[o] = -1;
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
  function isHeld(slot: number, ref: number): boolean {
    const held = col<Uint32Array>(ACT_COLUMNS.held.name);
    return held[slot * 2] === ref || held[slot * 2 + 1] === ref;
  }
  function catOf(slot: number, cands: Candidates, i: number): number {
    if (cands.heard[i] === 1) return C.heard;
    const act = cands.act[i];
    const k = kindOfCue(cands.cue[i]);
    const source = cands.source[i];
    switch (act) {
      case Act.CONSUME:
        if (source === PerceptSource.AGENT) return C.persons;
        if (k === ClassKind.WATER) return cands.place[i] !== 0 ? C.drinkRemembered : C.drinkSeen;
        if (foodish(k)) {
          if (cands.place[i] !== 0) return C.eatRemembered;
          if (source === PerceptSource.OBJECT && cands.ref[i] !== 0 && isHeld(slot, cands.ref[i])) return C.eatHeld;
          return C.eatSeen;
        }
        return C.objects;
      case Act.PICK_UP:
        if (source === PerceptSource.AGENT) return C.persons;
        return foodish(k) ? C.gather : C.objects;
      case Act.APPROACH:
        if (source === PERSON_PLACE) return C.spot;
        if (foodish(k)) return C.approachFood;
        if (k === ClassKind.WATER) return cands.place[i] !== 0 ? C.approachWaterRemembered : C.approachWaterSeen;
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
      case Act.SIGNAL:
        return C.signal;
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

  /** Candidate i's value term by term (4.4h's), into out; returns their sum. */
  function termsOf(i: number, weight: number, restless: number, out: Float64Array): number {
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
    let s = 0;
    for (let t = 0; t < NT; t++) s += out[t];
    return s;
  }

  /** Close the slot's pending drink at its next choice (thirst now `thirstNow`). */
  function closeDrink(slot: number, thirstNow: number): void {
    if (slot >= size) return;
    const o = slot * PE;
    if (pend[o] < 0) return;
    if (pend[o + 7] !== agents.id.data[slot]) {
      pend[o] = -1;
      return;
    }
    const d = (pend[o + 5] * 2 + pend[o + 6]) * DRL;
    const kg = col<Float64Array>(HEAT_COLUMNS.waterIn.name)[slot] - pend[o + 3];
    const felt = thirstNow - pend[o + 1];
    const da = pend[o + 5] * DAL;
    if (kg > 0) {
      drinksAll[da + DA.got] += 1;
      drinksAll[da + DA.feltGot] += felt;
      drinksAll[da + DA.predGot] += pend[o + 2];
      drinksAll[da + DA.kg] += kg;
      drinksAll[da + DA.thirstGot] += pend[o + 1];
    }
    if (pend[o + 8] !== 1) {
      pend[o] = -1;
      return;
    }
    if (kg > 0) {
      drinks[d + DR.got] += 1;
      drinks[d + DR.kg] += kg;
      drinks[d + DR.feltGot] += felt;
      drinks[d + DR.predGot] += pend[o + 2];
      drinks[d + DR.absErrGot] += Math.abs(felt - pend[o + 2]);
    } else {
      drinks[d + DR.feltNot] += felt;
      drinks[d + DR.predNot] += pend[o + 2];
    }
    pend[o] = -1;
  }

  function flush(): void {
    if (!active) return;
    active = false;
    const cands = pCands!;
    const n = cands.n;
    if (predicted !== n) throw new Error(`drink: ${predicted} predictions for ${n} candidates at tick ${pTick}.`);
    // 1. Values exactly as choose() makes them.
    let nSpot = 0;
    let n2 = 0;
    for (let i = 0; i < n; i++) {
      const o = i * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) one[q] = preds[o + q];
      base[i] = valueOf(pDrives, 0, one, 0, pRisk);
      const variance = one[CHANNELS] > 0 ? one[CHANNELS] : 0;
      spread[i] = Math.sqrt(variance);
      for (let ch = 0; ch < CHANNELS; ch++) predBuf[i * CHANNELS + ch] = one[ch];
      cat[i] = catOf(pSlot, cands, i);
      if (cat[i] === C.spot) nSpot++;
      else {
        for (let ch = 0; ch < CHANNELS; ch++) predBuf2[n2 * CHANNELS + ch] = one[ch];
        n2++;
      }
    }
    const need = pNeedCur > 0 ? unmetNeed(pDrives, 0, predBuf, n) : 0;
    const weight = pCur + (pNeedCur > 0 ? pNeedCur * need : 0);
    const restless = pRest > 0 ? restlessWorth(pDrives, 0, pRest) : 0;
    let best = -Infinity;
    let argBest = -1;
    for (let i = 0; i < n; i++) {
      let v = base[i] + weight * spread[i] + cands.innate[i];
      if (cands.act[i] === Act.EXPLORE) v += restless;
      V[i] = v;
      if (v > best) {
        best = v;
        argBest = i;
      }
    }
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const z = (V[i] - best) / pTemp;
      const wi = z === 0 ? 1 : z < -37 ? 0 : exp(z);
      w[i] = wi;
      sum += wi;
      if (wi !== cands.value[i]) throw new Error(`drink: weight ${i} is ${wi}, the choice had ${cands.value[i]} (tick ${pTick}, slot ${pSlot}).`);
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
    // 2. The act the body began must be the one drawn.
    if (agents.alive.data[pSlot] === 1 && agents.id.data[pSlot] === pId) {
      if (cands.heard[chosen] === 1) check.heardSkipped++;
      else {
        const k = col<Uint8Array>(ACT_COLUMNS.actKind.name)[pSlot];
        const c = col<Uint32Array>(ACT_COLUMNS.actCue.name)[pSlot];
        const ref = col<Float64Array>(ACT_COLUMNS.actRef.name)[pSlot];
        if (k !== cands.act[chosen] || c !== cands.cue[chosen] || ref !== cands.ref[chosen]) {
          throw new Error(`drink: drew act ${cands.act[chosen]} on ${cands.cue[chosen]}/${cands.ref[chosen]}, the body began ${k} on ${c}/${ref} (tick ${pTick}).`);
        }
        check.acts++;
      }
    } else check.goneSkipped++;

    // 3. What it is kept as.
    const win = cat[chosen];
    const wnd = windowOf(pTick);
    const day = Math.min(DAYS - 1, Math.floor(pTick / perDay));
    grow(pSlot + 1);
    curCat[pSlot] = win;
    const a = wnd * 3;
    allC[a] += 1;
    if (isDrink(win)) allC[a + 1] += 1;
    if (isWater(win)) allC[a + 2] += 1;
    const fi = founderIndexOf(pSlot);
    const fo = fi >= 0 ? (fi * DAYS + day) * FD : -1;
    if (fo >= 0 && win === C.spot) perFounderDay[fo + 5] += 1;
    const isThirsty = pDrives[Channel.THIRST] > 0.5;
    let pDrink = 0;
    let pWater = 0;
    let pSpot = 0;
    let bestDrink = -1;
    let off = 0; // bits: 1 drink seen, 2 drink remembered, 4 approach water seen, 8 approach water remembered, 16 spot
    for (let i = 0; i < n; i++) {
      const p = w[i] / sum;
      const ct = cat[i];
      if (isDrink(ct)) {
        pDrink += p;
        if (bestDrink < 0 || V[i] > V[bestDrink]) bestDrink = i;
        off |= ct === C.drinkSeen ? 1 : 2;
      }
      if (isWater(ct)) pWater += p;
      if (ct === C.approachWaterSeen) off |= 4;
      else if (ct === C.approachWaterRemembered) off |= 8;
      else if (ct === C.spot) {
        pSpot += p;
        off |= 16;
      }
    }
    {
      // Added after the first results: distance to water at this choice, and every drink won.
      const dm = waterDistAt(pSlot);
      const bin = BINS.findIndex((b) => dm <= b);
      const grp = isThirsty ? (bestDrink >= 0 ? 0 : 1) : -1;
      for (const g of grp >= 0 ? [grp, 2] : [2]) {
        distHist[(wnd * 3 + g) * NB + bin] += 1;
        distSum[(wnd * 3 + g) * 2] += dm;
        distSum[(wnd * 3 + g) * 2 + 1] += 1;
      }
      if (isDrink(win) && !isThirsty) {
        const o = pSlot * PE;
        pend[o] = pTick;
        pend[o + 1] = pDrives[Channel.THIRST];
        pend[o + 2] = preds[chosen * (CHANNELS + 2) + Channel.THIRST];
        pend[o + 3] = col<Float64Array>(HEAT_COLUMNS.waterIn.name)[pSlot];
        pend[o + 4] = cands.dist[chosen];
        pend[o + 5] = wnd;
        pend[o + 6] = win === C.drinkSeen ? 0 : 1;
        pend[o + 7] = pId;
        pend[o + 8] = 0;
      }
      if (isDrink(win)) {
        drinksAll[wnd * DAL + DA.n] += 1;
        drinksAll[wnd * DAL + DA.thirstSum] += pDrives[Channel.THIRST];
        drinksAll[wnd * DAL + DA.predSum] += preds[chosen * (CHANNELS + 2) + Channel.THIRST];
      }
    }
    if (isThirsty) {
      const t = wnd * THL;
      thirsty[t + TH.n] += 1;
      thirsty[t + TH.thirstSum] += pDrives[Channel.THIRST];
      if (off & 1) thirsty[t + TH.drinkSeenOff] += 1;
      if (off & 2) thirsty[t + TH.drinkRemOff] += 1;
      if (off & 4) thirsty[t + TH.approachWaterSeenOff] += 1;
      if (off & 8) thirsty[t + TH.approachWaterRemOff] += 1;
      if (off & 16) thirsty[t + TH.spotOff] += 1;
      if (off & 15) thirsty[t + TH.waterOff] += 1;
      if (isDrink(win)) thirsty[t + TH.drinkWon] += 1;
      if (isWater(win)) thirsty[t + TH.waterWon] += 1;
      thirsty[t + TH.pDrink] += pDrink;
      thirsty[t + TH.pWater] += pWater;
      if (chosen === argBest) thirsty[t + TH.winBest] += 1;
      thirsty[t + THF + NT + win] += 1;
      if (bestDrink >= 0) {
        thirsty[t + TH.drinkOff] += 1;
        thirsty[t + TH.pDrinkWhereOff] += pDrink;
        const pr = preds[bestDrink * (CHANNELS + 2) + Channel.THIRST];
        thirsty[t + TH.bestDrinkPredSum] += pr;
        if (pr < 0) thirsty[t + TH.bestDrinkRelief] += 1;
        if (isDrink(cat[argBest]) && !isDrink(win)) thirsty[t + TH.drinkBestLost] += 1;
        if (!isDrink(win)) {
          thirsty[t + TH.drinkLost] += 1;
          const sw = termsOf(chosen, weight, restless, terms);
          const sd = termsOf(bestDrink, weight, restless, terms2);
          if (Math.abs(sw - V[chosen]) > 1e-9 || Math.abs(sd - V[bestDrink]) > 1e-9) {
            throw new Error(`drink: terms add to ${sw}/${sd}, the values are ${V[chosen]}/${V[bestDrink]} (tick ${pTick}).`);
          }
          check.termChecks++;
          for (let q = 0; q < NT; q++) thirsty[t + THF + q] += terms[q] - terms2[q];
          thirsty[t + THF + NT + NCAT + win] += 1;
        }
      }
      if (fo >= 0) {
        perFounderDay[fo] += 1;
        if (bestDrink >= 0) perFounderDay[fo + 1] += 1;
        if (off & 15) perFounderDay[fo + 2] += 1;
        if (isDrink(win)) perFounderDay[fo + 3] += 1;
        if (isWater(win)) perFounderDay[fo + 4] += 1;
        if (win === C.spot) perFounderDay[fo + 6] += 1;
      }
      if (isDrink(win)) {
        const o = pSlot * PE;
        pend[o] = pTick;
        pend[o + 1] = pDrives[Channel.THIRST];
        pend[o + 2] = preds[chosen * (CHANNELS + 2) + Channel.THIRST];
        pend[o + 3] = col<Float64Array>(HEAT_COLUMNS.waterIn.name)[pSlot];
        pend[o + 4] = cands.dist[chosen];
        pend[o + 5] = wnd;
        pend[o + 6] = win === C.drinkSeen ? 0 : 1;
        pend[o + 7] = pId;
        pend[o + 8] = 1;
        const d = (wnd * 2 + pend[o + 6]) * DRL;
        drinks[d + DR.n] += 1;
        drinks[d + DR.distSum] += cands.dist[chosen];
        if (cands.dist[chosen] <= 2) drinks[d + DR.inReach] += 1;
      }
    }
    if (nSpot === 0) return;

    // 4. The same choice without the spots: the unmet need over those left, the same draw.
    const need2 = pNeedCur > 0 ? unmetNeed(pDrives, 0, predBuf2, n2) : 0;
    const weight2 = pCur + (pNeedCur > 0 ? pNeedCur * need2 : 0);
    let best2 = -Infinity;
    for (let i = 0; i < n; i++) {
      if (cat[i] === C.spot) continue;
      let v = base[i] + weight2 * spread[i] + cands.innate[i];
      if (cands.act[i] === Act.EXPLORE) v += restless;
      V[i] = v;
      if (v > best2) best2 = v;
    }
    let sum2 = 0;
    let last2 = -1;
    for (let i = 0; i < n; i++) {
      if (cat[i] === C.spot) {
        w2[i] = 0;
        continue;
      }
      const z = (V[i] - best2) / pTemp;
      const wi = z === 0 ? 1 : z < -37 ? 0 : exp(z);
      w2[i] = wi;
      sum2 += wi;
      last2 = i;
    }
    let r2 = u * sum2;
    let chosen2 = last2;
    for (let i = 0; i < n; i++) {
      if (cat[i] === C.spot) continue;
      r2 -= w2[i];
      if (r2 < 0) {
        chosen2 = i;
        break;
      }
    }
    let pDrink2 = 0;
    let pWater2 = 0;
    for (let i = 0; i < n; i++) {
      const p2 = w2[i] / sum2;
      if (isDrink(cat[i])) pDrink2 += p2;
      if (isWater(cat[i])) pWater2 += p2;
    }
    const g = wnd * SPL;
    spots[g + SP.n] += 1;
    spots[g + SP.cands] += nSpot;
    spots[g + SP.pSpot] += pSpot;
    if (win === C.spot) spots[g + SP.spotWon] += 1;
    if (weight2 !== weight) spots[g + SP.needChanged] += 1;
    if (isThirsty) {
      spots[g + SP.tn] += 1;
      spots[g + SP.tpSpot] += pSpot;
      spots[g + SP.tpDrinkWith] += pDrink;
      spots[g + SP.tpDrinkWithout] += pDrink2;
      spots[g + SP.tpWaterWith] += pWater;
      spots[g + SP.tpWaterWithout] += pWater2;
      if (win === C.spot) spots[g + SP.tSpotWon] += 1;
      if (chosen2 !== chosen) spots[g + SP.tChanged] += 1;
      const w1 = isWater(win);
      const w2c = isWater(cat[chosen2]);
      if (w2c && !w1) spots[g + SP.tToWater] += 1;
      if (w1 && !w2c) spots[g + SP.tFromWater] += 1;
    }
  }
  flushPending = flush;

  const wrapper: Predictor = {
    refresh() {
      flush();
      mem.refresh();
    },
    learn(slot, look, drives, offset, gutPain) {
      flush();
      if (isFounder(slot)) {
        // A sleep the body could not refuse is begun without a choice; a choice that follows overwrites this.
        grow(slot + 1);
        curCat[slot] = C.sleepForced;
      }
      mem.learn(slot, look, drives, offset, gutPain);
    },
    recall(slot, look, cands, drives, offset) {
      flush();
      mem.recall(slot, look, cands, drives, offset);
      if (!isFounder(slot)) return;
      closeDrink(slot, drives[offset + Channel.THIRST]);
      active = true;
      pSlot = slot;
      pId = agents.id.data[slot];
      pTick = state.tick;
      pCands = cands;
      for (let ch = 0; ch < CHANNELS; ch++) pDrives[ch] = drives[offset + ch];
      predicted = -1;
    },
    observe(slot, c, act, pain, weight) {
      flush();
      return mem.observe(slot, c, act, pain, weight);
    },
    recallEpisode(slot, out) {
      flush();
      return mem.recallEpisode(slot, out);
    },
    hearingContext(slot, look, records, out) {
      flush();
      return mem.hearingContext(slot, look, records, out);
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

const options = arm === 'L0' ? { lastSeen: false } : {};
const plainMind = arm === 'L0' ? mindSystem(createMemory, { lastSeen: false }) : null;
const inner = mindSystem((sm) => watch(createMemory(sm), sm), options);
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
const pipeline = plain
  ? SIM_PIPELINE.map((s) => (s.name === 'mind' && plainMind ? plainMind : s))
  : SIM_PIPELINE.map((s) => (s.name === 'mind' ? wrappedMind : s));
if (!plain && !pipeline.includes(wrappedMind)) throw new Error('the mind system was not replaced');

const sim = createSim(config, pipeline);
const agents = sim.state.agents;
const deathTally = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const causeName = new Map<number, string>(Object.entries(DeathCause).map(([k, v]) => [v, k.toLowerCase()]));
const named = (t: ArrayLike<number>) => Object.fromEntries(Array.from(t).map((v, i) => [causeName.get(i) ?? `cause${i}`, v]).filter(([, v]) => (v as number) > 0));
const here = new URL('.', import.meta.url).pathname;
mkdirSync(`${here}out`, { recursive: true });
// Added after the first results: a chamfer distance (1 and √2 a cell) from every cell to the nearest wet one, metres.
{
  const W = config.world.widthCells;
  const H = config.world.heightCells;
  const cs = config.world.cellSizeM;
  const kind = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  const dist = new Float64Array(W * H).fill(Infinity);
  for (let k = 0; k < W * H; k++) if (kind[k] !== Water.DRY) dist[k] = 0;
  const R2 = Math.SQRT2;
  const relax = (k: number, i: number, j: number, di: number, dj: number, c: number) => {
    const ii = i + di;
    const jj = j + dj;
    if (ii < 0 || jj < 0 || ii >= W || jj >= H) return;
    const v = dist[jj * W + ii] + c;
    if (v < dist[k]) dist[k] = v;
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    relax(k, i, j, -1, 0, 1); relax(k, i, j, 0, -1, 1); relax(k, i, j, -1, -1, R2); relax(k, i, j, 1, -1, R2);
  }
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) {
    const k = j * W + i;
    relax(k, i, j, 1, 0, 1); relax(k, i, j, 0, 1, 1); relax(k, i, j, 1, 1, R2); relax(k, i, j, -1, 1, R2);
  }
  const xs = () => agents.column<Float64Array>('x').data;
  const ys = () => agents.column<Float64Array>('y').data;
  waterDistAt = (slot) => {
    let i = Math.floor(xs()[slot] / cs);
    let j = Math.floor(ys()[slot] / cs);
    i = i < 0 ? 0 : i >= W ? W - 1 : i;
    j = j < 0 ? 0 : j >= H ? H - 1 : j;
    return dist[j * W + i] * cs;
  };
}
const t0 = performance.now();
stepSim(sim, 1);
const founders: Array<{ id: number; slot: number }> = [];
{
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) founders.push({ id: agents.id.data[s], slot: s });
}
const nF = founders.length;
if (die > 0) rethrow(sim, die);

if (plain) {
  stepSim(sim, DAYS * perDay - 1);
  const ids = new Set<number>();
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) ids.add(agents.id.data[s]);
  const alive = founders.filter((f) => ids.has(f.id)).length;
  const hash = hashSim(sim);
  const seconds = (performance.now() - t0) / 1000;
  writeFileSync(`${here}out/plain-${arm}-${seed}-${die}.json`, JSON.stringify({ seed, arm, die, days: DAYS, hash, alive, deaths: named(deathTally) }));
  console.log(`plain ${arm} seed ${seed} die ${die}: hash ${hash}; alive d${DAYS} ${alive}; dehydration ${named(deathTally).dehydration ?? 0}; ${seconds.toFixed(0)} s`);
  process.exit(0);
}

// ---- instrumented: each founder's death cause (as 4.4e: the death door counts it, then removes the agent)
const slotToFounder = new Map<number, number>();
founders.forEach((f, i) => slotToFounder.set(f.slot, i));
founderIndexOf = (slot) => {
  const i = slotToFounder.get(slot);
  return i !== undefined && agents.id.data[slot] === founders[i].id ? i : -1;
};
perFounderDay = new Float64Array(nF * DAYS * FD);
const fate = founders.map(() => ({ tick: -1, cause: 'alive' }));
const seenTally = new Float64Array(deathTally.length);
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
  const fi = founderIndexOf(slot);
  if (fi >= 0) fate[fi] = { tick: sim.state.tick, cause };
  dropSlot(slot);
  realRemove(slot);
};

// ---- per tick: founders' energy and water, felt thirst and what they are at, by day
const f64 = (name: string) => agents.column<Float64Array>(name).data;
const gone = new Uint8Array(nF);
const intero = createInteroception(sim);
const drives = new Float64Array(CHANNELS);
const E = 7; // kcal in, kcal out, water in, water out, ticks alive, ticks thirsty, Σ thirst
const flow = new Float64Array(DAYS * E);
const budget = new Float64Array(WINDOWS * NCAT); // ticks at each category
const thirstyBudget = new Float64Array(WINDOWS * NCAT); // thirsty ticks at each category
const aliveEnd = new Float64Array(DAYS);
const prev = new Float64Array(nF * 4);
const readFlows = (s: number, o: number) => {
  prev[o] = f64(BODY_COLUMNS.energyIn.name)[s];
  prev[o + 1] = f64(BODY_COLUMNS.energyOut.name)[s];
  prev[o + 2] = f64(HEAT_COLUMNS.waterIn.name)[s];
  prev[o + 3] = f64(HEAT_COLUMNS.waterOut.name)[s];
};
for (let i = 0; i < nF; i++) readFlows(founders[i].slot, i * 4);
// Felt thirst at each founder's last living tick (to read the dying).
const lastThirst = new Float64Array(nF);
while (sim.state.tick < DAYS * perDay) {
  const tickBefore = sim.state.tick;
  stepSim(sim, 1);
  intero.refresh();
  const day = Math.min(DAYS - 1, Math.floor(tickBefore / perDay));
  const wnd = windowOf(tickBefore);
  const alive = agents.alive.data;
  const ids = agents.id.data;
  const eIn = f64(BODY_COLUMNS.energyIn.name);
  const eOut = f64(BODY_COLUMNS.energyOut.name);
  const wIn = f64(HEAT_COLUMNS.waterIn.name);
  const wOut = f64(HEAT_COLUMNS.waterOut.name);
  let living = 0;
  for (let i = 0; i < nF; i++) {
    if (gone[i]) continue;
    const s = founders[i].slot;
    if (alive[s] !== 1 || ids[s] !== founders[i].id) {
      gone[i] = 1;
      continue;
    }
    living++;
    const o = i * 4;
    const f = day * E;
    flow[f] += eIn[s] - prev[o];
    flow[f + 1] += eOut[s] - prev[o + 1];
    flow[f + 2] += wIn[s] - prev[o + 2];
    flow[f + 3] += wOut[s] - prev[o + 3];
    flow[f + 4] += 1;
    readFlows(s, o);
    intero.read(s, drives, 0);
    const th = drives[Channel.THIRST];
    lastThirst[i] = th;
    flow[f + 6] += th;
    const ct = curCatOf(s);
    if (ct >= 0) budget[wnd * NCAT + ct] += 1;
    if (th > 0.5) {
      flow[f + 5] += 1;
      if (ct >= 0) thirstyBudget[wnd * NCAT + ct] += 1;
    }
  }
  if ((sim.state.tick % perDay) === 0) aliveEnd[sim.state.tick / perDay - 1] = living;
}
const seconds = (performance.now() - t0) / 1000;
const hash = hashSim(sim);

const out = {
  seed, arm, die, days: DAYS, founders: nF, hash, seconds, check, cats: CAT, terms: TERMS, perDay,
  TH, THF, THL, DR, DRL, SP, SPL, FD,
  aliveEnd: Array.from(aliveEnd), deaths48: named(deathTally),
  fate, lastThirst: Array.from(lastThirst),
  allC: Array.from(allC), thirsty: Array.from(thirsty), drinks: Array.from(drinks), spots: Array.from(spots),
  BINS: BINS.map(String), distHist: Array.from(distHist), distSum: Array.from(distSum), DA, DAL, drinksAll: Array.from(drinksAll),
  perFounderDay: Array.from(perFounderDay), flow: Array.from(flow), budget: Array.from(budget), thirstyBudget: Array.from(thirstyBudget),
};
writeFileSync(`${here}out/${arm}-${seed}-${die}.json`, JSON.stringify(out));
let withSpot = 0;
for (let wi = 0; wi < WINDOWS; wi++) withSpot += spots[wi * SPL];
console.log(
  `${arm} seed ${seed} die ${die}: hash ${hash}; alive d${DAYS} ${aliveEnd[DAYS - 1]}; dehydration ${named(deathTally).dehydration ?? 0}; ` +
    `${check.choices} choices recomputed, ${check.acts} acts checked, ${check.termChecks} term sums (${check.heardSkipped} heard, ${check.goneSkipped} gone); ` +
    `${withSpot} with a spot; ${seconds.toFixed(0)} s`,
);
