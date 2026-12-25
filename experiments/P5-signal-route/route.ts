// Side item 28, by what route do signals cost founders' lives? (2026-12-25, D-124; preregistration.md written and
// committed before this ran on seeds 11–26). A measurement: nothing in src/ changes and nothing social is claimed.
// One run of the real pipeline in the Hadza's temperatures (D-068), 100 founders in a 3 km disc, 48 days, watched
// through 4.4h's pass-through wrapper on the mind's predictor (experiments/P4-hungry-choices/choices.ts), brought up to
// the predictor as 5.4 left it: every call is handed to the real memory unchanged, and a copy is kept of what a choice
// was asked and answered.
//
//   node experiments/P5-signal-route/route.ts <seed> <S|N> [days=48]
//
//   S   the pipeline as built (5.5's S)
//   N   `mindSystem(createMemory, { signals: false })` (§6.8.11's null)
//
// At each choice of a founder it recomputes every candidate's value and softmax weight exactly as choose() does and the
// draw, and stops if a weight differs from the choice's own or the act drawn from the act the body began. At a choice
// that held a signal candidate it recomputes the choice without the signal candidates (the same predictions, innate
// terms and dials, the unmet need over the candidates left, the same uniform draw). After every tick it reads each
// founder's energy and water in and out, its drives and the category of what it is at. It draws nothing from the
// simulation's streams and writes nothing the simulation reads, so its hash at day 48 must equal 5.5's.
//
// Writes experiments/P5-signal-route/out/<cond>-<seed>.json (not committed; analyse.ts reads it) and prints a line.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { exp } from '../../src/sim/core/dmath.ts';
import { STREAM_WORDS, nextFloat } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import type { MindOptions } from '../../src/sim/mind/mind.ts';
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

const seed = Number(process.argv[2] ?? 11);
const cond = process.argv[3] ?? 'S';
const DAYS = Number(process.argv[4] ?? 48);
const NULLS: Record<string, MindOptions> = { N: { signals: false } };
if (cond !== 'S' && !(cond in NULLS)) throw new Error(`no condition ${cond}`);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;

// ---- categories of what is chosen (and of what a body is at): 4.4h's, with signal and a thing heard of added
const CAT = [
  'eatSeen', 'eatRemembered', 'eatHeld', 'gather', 'drink',
  'approachFood', 'approachWater', 'approachPerson', 'approachOther',
  'avoidAnimal', 'avoidPerson', 'avoidOther',
  'explore', 'rest', 'sleep', 'persons', 'objects', 'sleepForced', 'signal', 'heard',
] as const;
const NCAT = CAT.length;
const C = Object.fromEntries(CAT.map((k, i) => [k, i])) as Record<(typeof CAT)[number], number>;
const isEat = (cat: number) => cat <= C.eatHeld;

// ---- what is kept, by day (0..DAYS-1)
// Every founder choice: wins by category, probability mass by category; hungry choices [n, eat wins, Σ P(eat)];
// thirsty choices [n, drink wins, Σ P(drink)].
const wins = new Float64Array(DAYS * NCAT);
const mass = new Float64Array(DAYS * NCAT);
const choicesN = new Float64Array(DAYS);
const hungryC = new Float64Array(DAYS * 3);
const thirstyC = new Float64Array(DAYS * 3);
// Choices that held a signal candidate (S): [n, signal candidates, Σ P(signal), hungry n, hungry Σ P(signal),
// thirsty n, thirsty Σ P(signal), choices whose unmet need changed without them, choices whose drawn act changed
// though no signal won, hungry Σ P(eat) with, hungry Σ P(eat) without, thirsty Σ P(drink) with, thirsty Σ P(drink) without];
// mass by category with and without; wins by category with and (the same draw) without.
const SG = 13;
const sig = new Float64Array(DAYS * SG);
const sigMassWith = new Float64Array(DAYS * NCAT);
const sigMassWithout = new Float64Array(DAYS * NCAT);
const sigWinWith = new Float64Array(DAYS * NCAT);
const sigWinWithout = new Float64Array(DAYS * NCAT);
const check = { choices: 0, acts: 0, heardSkipped: 0, goneSkipped: 0 };

// ---- the instrument
let flushPending: () => void = () => {};
let curCatOf: (slot: number) => number = () => -1;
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
  const MOST = 160;
  const preds = new Float64Array(MOST * (CHANNELS + 2));
  const one = new Float64Array(CHANNELS + 2);
  const predBuf = new Float64Array(MOST * CHANNELS);
  const predBuf2 = new Float64Array(MOST * CHANNELS);
  const base = new Float64Array(MOST);
  const spread = new Float64Array(MOST);
  const V = new Float64Array(MOST);
  const w = new Float64Array(MOST);
  const w2 = new Float64Array(MOST);
  const cat = new Uint8Array(MOST);

  let size = 0;
  let curCat = new Int8Array(0);
  function grow(n: number): void {
    if (n <= size) return;
    let m = size === 0 ? 256 : size;
    while (m < n) m *= 2;
    const c = new Int8Array(m).fill(-1);
    c.set(curCat);
    curCat = c;
    size = m;
  }
  curCatOf = (slot) => (slot < size ? curCat[slot] : -1);
  dropSlot = (slot) => {
    if (slot < size) curCat[slot] = -1;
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
        if (k === ClassKind.WATER) return C.drink;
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

  function flush(): void {
    if (!active) return;
    active = false;
    const cands = pCands!;
    const n = cands.n;
    if (predicted !== n) throw new Error(`route: ${predicted} predictions for ${n} candidates at tick ${pTick}.`);
    // 1. Values exactly as choose() makes them.
    let nSig = 0;
    let n2 = 0;
    for (let i = 0; i < n; i++) {
      const o = i * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) one[q] = preds[o + q];
      base[i] = valueOf(pDrives, 0, one, 0, pRisk);
      const variance = one[CHANNELS] > 0 ? one[CHANNELS] : 0;
      spread[i] = Math.sqrt(variance);
      for (let ch = 0; ch < CHANNELS; ch++) predBuf[i * CHANNELS + ch] = one[ch];
      if (cands.act[i] === Act.SIGNAL && cands.heard[i] !== 1) nSig++;
      else {
        for (let ch = 0; ch < CHANNELS; ch++) predBuf2[n2 * CHANNELS + ch] = one[ch];
        n2++;
      }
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
      if (wi !== cands.value[i]) throw new Error(`route: weight ${i} is ${wi}, the choice had ${cands.value[i]} (tick ${pTick}, slot ${pSlot}).`);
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
          throw new Error(`route: drew act ${cands.act[chosen]} on ${cands.cue[chosen]}/${cands.ref[chosen]}, the body began ${k} on ${c}/${ref} (tick ${pTick}).`);
        }
        check.acts++;
      }
    } else check.goneSkipped++;

    // 3. What it is kept as.
    const day = Math.min(DAYS - 1, Math.floor(pTick / perDay));
    for (let i = 0; i < n; i++) cat[i] = catOf(pSlot, cands, i);
    const win = cat[chosen];
    grow(pSlot + 1);
    curCat[pSlot] = win;
    choicesN[day] += 1;
    wins[day * NCAT + win] += 1;
    let pEat = 0;
    let pDrink = 0;
    let pSig = 0;
    for (let i = 0; i < n; i++) {
      const p = w[i] / sum;
      mass[day * NCAT + cat[i]] += p;
      if (isEat(cat[i])) pEat += p;
      else if (cat[i] === C.drink) pDrink += p;
      else if (cat[i] === C.signal) pSig += p;
    }
    const hungry = pDrives[Channel.HUNGER] > 0.5;
    const thirsty = pDrives[Channel.THIRST] > 0.5;
    if (hungry) {
      hungryC[day * 3] += 1;
      if (isEat(win)) hungryC[day * 3 + 1] += 1;
      hungryC[day * 3 + 2] += pEat;
    }
    if (thirsty) {
      thirstyC[day * 3] += 1;
      if (win === C.drink) thirstyC[day * 3 + 1] += 1;
      thirstyC[day * 3 + 2] += pDrink;
    }
    if (nSig === 0) return;

    // 4. The same choice without the signal candidates: the unmet need over those left, the same draw.
    const need2 = pNeedCur > 0 ? unmetNeed(pDrives, 0, predBuf2, n2) : 0;
    const weight2 = pCur + (pNeedCur > 0 ? pNeedCur * need2 : 0);
    let best2 = -Infinity;
    for (let i = 0; i < n; i++) {
      if (cat[i] === C.signal) continue;
      let v = base[i] + weight2 * spread[i] + cands.innate[i];
      if (cands.act[i] === Act.EXPLORE) v += restless;
      V[i] = v;
      if (v > best2) best2 = v;
    }
    let sum2 = 0;
    let last2 = -1;
    for (let i = 0; i < n; i++) {
      if (cat[i] === C.signal) {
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
      if (cat[i] === C.signal) continue;
      r2 -= w2[i];
      if (r2 < 0) {
        chosen2 = i;
        break;
      }
    }
    let pEat2 = 0;
    let pDrink2 = 0;
    for (let i = 0; i < n; i++) {
      const p = w[i] / sum;
      const p2 = w2[i] / sum2;
      sigMassWith[day * NCAT + cat[i]] += p;
      sigMassWithout[day * NCAT + cat[i]] += p2;
      if (isEat(cat[i])) pEat2 += p2;
      else if (cat[i] === C.drink) pDrink2 += p2;
    }
    sigWinWith[day * NCAT + win] += 1;
    sigWinWithout[day * NCAT + cat[chosen2]] += 1;
    const g = day * SG;
    sig[g] += 1;
    sig[g + 1] += nSig;
    sig[g + 2] += pSig;
    if (hungry) {
      sig[g + 3] += 1;
      sig[g + 4] += pSig;
      sig[g + 9] += pEat;
      sig[g + 10] += pEat2;
    }
    if (thirsty) {
      sig[g + 5] += 1;
      sig[g + 6] += pSig;
      sig[g + 11] += pDrink;
      sig[g + 12] += pDrink2;
    }
    if (weight2 !== weight) sig[g + 7] += 1;
    if (win !== C.signal && chosen2 !== chosen) sig[g + 8] += 1;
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

const inner = mindSystem((sm) => watch(createMemory(sm), sm), NULLS[cond] ?? {});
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
const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? wrappedMind : s));
if (!pipeline.includes(wrappedMind)) throw new Error('the mind system was not replaced');
const sim = createSim(config, pipeline);
const agents = sim.state.agents;
const deathTally = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const causeName = new Map<number, string>(Object.entries(DeathCause).map(([k, v]) => [v, k.toLowerCase()]));
const store = agents as unknown as { remove: (slot: number) => void };
const realRemove = store.remove.bind(agents);
store.remove = (slot: number) => {
  dropSlot(slot);
  realRemove(slot);
};

// ---- per tick: founders' energy and water, drives and what they are at, by day
const t0 = performance.now();
stepSim(sim, 1);
const f64 = (name: string) => agents.column<Float64Array>(name).data;
const founders: Array<{ id: number; slot: number }> = [];
{
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) founders.push({ id: agents.id.data[s], slot: s });
}
const nF = founders.length;
const gone = new Uint8Array(nF);
const intero = createInteroception(sim);
const drives = new Float64Array(CHANNELS);
const E = 6; // kcal in, kcal out, water in, water out, ticks alive, ticks hungry
const flow = new Float64Array(DAYS * E);
const budget = new Float64Array(DAYS * NCAT); // ticks at each category
const aliveEnd = new Float64Array(DAYS);
const prev = new Float64Array(nF * 4);
const readFlows = (s: number, o: number) => {
  prev[o] = f64(BODY_COLUMNS.energyIn.name)[s];
  prev[o + 1] = f64(BODY_COLUMNS.energyOut.name)[s];
  prev[o + 2] = f64(HEAT_COLUMNS.waterIn.name)[s];
  prev[o + 3] = f64(HEAT_COLUMNS.waterOut.name)[s];
};
for (let i = 0; i < nF; i++) readFlows(founders[i].slot, i * 4);
let deaths24: number[] = [];
while (sim.state.tick < DAYS * perDay) {
  const tickBefore = sim.state.tick;
  stepSim(sim, 1);
  intero.refresh();
  const day = Math.min(DAYS - 1, Math.floor(tickBefore / perDay));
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
    if (drives[Channel.HUNGER] > 0.5) flow[f + 5] += 1;
    const ct = curCatOf(s);
    if (ct >= 0) budget[day * NCAT + ct] += 1;
  }
  if ((sim.state.tick % perDay) === 0) aliveEnd[sim.state.tick / perDay - 1] = living;
  if (sim.state.tick === 24 * perDay) deaths24 = Array.from(deathTally);
}
const seconds = (performance.now() - t0) / 1000;
const hash = hashSim(sim);
const named = (t: ArrayLike<number>) => Object.fromEntries(Array.from(t).map((v, i) => [causeName.get(i) ?? `cause${i}`, v]).filter(([, v]) => (v as number) > 0));

const out = {
  seed, cond, days: DAYS, founders: nF, hash, seconds, check, cats: CAT, perDay,
  aliveEnd: Array.from(aliveEnd),
  deaths24: named(deaths24), deaths48: named(deathTally),
  choicesN: Array.from(choicesN), wins: Array.from(wins), mass: Array.from(mass),
  hungry: Array.from(hungryC), thirsty: Array.from(thirstyC),
  sig: Array.from(sig), sigMassWith: Array.from(sigMassWith), sigMassWithout: Array.from(sigMassWithout),
  sigWinWith: Array.from(sigWinWith), sigWinWithout: Array.from(sigWinWithout),
  flow: Array.from(flow), budget: Array.from(budget),
};
const here = new URL('.', import.meta.url).pathname;
mkdirSync(`${here}out`, { recursive: true });
writeFileSync(`${here}out/${cond}-${seed}.json`, JSON.stringify(out));
let withSig = 0;
for (let d = 0; d < DAYS; d++) withSig += sig[d * SG];
console.log(
  `${cond} seed ${seed}: hash ${hash}; alive d48 ${aliveEnd[DAYS - 1]}; ${check.choices} choices recomputed, ${check.acts} acts checked ` +
    `(${check.heardSkipped} heard, ${check.goneSkipped} gone); ${withSig} with a signal candidate; ${seconds.toFixed(0)} s`,
);
