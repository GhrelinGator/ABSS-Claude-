// Side item 23 (2026-12-25; ./preregistration.md written and committed before this ran): ../P4-last-seen/newborns.ts,
// copied (that file left as it is), with three additions, named in the arm after '+':
//   hide<K>kg, h<from>-<to>   side work 25's cover (../P4-infant-cover/newborns.ts), ported unchanged: a hide of K kg
//                             wrapped round each living newborn under 24 days between <from>:00 and <to>:00, written
//                             after body.exposure and before body.heat (only the hide and hours parts are ported)
//   refund                    the fetal catch-up made gradual: at each tick's end, water the fetus of a scripted
//                             pregnancy has drawn since the last tick is given back to its mother through `drink` (as a
//                             mother who carried to term would have replaced it over months); its energy is left drawn
// and the instrument also keeps each watched mother's thirsty choices (felt thirst above 0.5): drink and approach water
// offered and won, softmax share, the winner minus the best drink candidate term by term, what won instead.
//   node experiments/P4-thirsty-choices/newborns.ts <seed> feed+hide2kg+h18-10[+refund] [days=26]
// Out: experiments/P4-thirsty-choices/out-mothers/<arm>-<seed>.json. What follows is 4.4l's header.
//
// Copied for 4.4l (2026-12-25; ./preregistration.md written before this ran) from ../P4-newborn-deaths/newborns.ts, left
// as it is there. Changes: arm A0 (arm A with `lastSeen: false`, §5.18.6); the category `kinRecalled` (approach on the
// newborn's or mother's cue at its spot, offered from memory, target kind PERSON_PLACE) kept apart from `kinApproach`
// and from "the other among the candidates", so 4.4i's states read as before; the JSON written to ./out-newborns/.
//
// 4.4i, why newborns die (2026-12-24, D-110; preregistration.md written before this ran on seeds 11–18).
// A measurement: nothing in src/ changes and nothing social is claimed (a mother's care for the newborn she bore is
// built in by D-098's dials and counted as given, D-102). The scripted start of ../P4-birth-dispositions/rearing.ts
// (copied, that file left as it is): every founder woman of 19–35 made pregnant at tick 1 and moved on to 0.98 of
// gestation, delivering about 0.7 days in. The real pipeline in the Hadza's temperatures, 100 founders, 26 days.
//
//   node experiments/P4-last-seen/newborns.ts <seed> [A|A0|stay|carry|feed] [days=26]
//
//   A      as on `main`, watched
//   A0     as A, with `lastSeen: false` (§5.18.6)
//   stay   at each tick's end, a mother more than 0.4 m from her living, uncarried newborn is put back where it lies
//   carry  at each tick's end, a living newborn not carried is put in its living mother's arms (the columns `pick up`
//          sets; no free hand needed: a sling), unless she carries someone else
//   feed   as carry, and at each tick's end the newborn takes milk from her through `nurse`, swallowed, up to its
//          stomach's and gut's room and the suckling rate for the tick (the sums `suckle` makes, §5.15.1)
//   water  as feed, and the mother's body water topped up to full at each tick's end through `drink` (added after the
//          first pooled results, not preregistered: it separates the newborn's body from its mother's dehydration)
//
//   ABSS_HASH=1     also print the state hash at the end (with ABSS_PLAIN=1: the plain pipeline, no instrument; arm A only)
//   ABSS_OUT=<dir>  write the JSON there instead of experiments/P4-newborn-deaths/out/ (not committed)
//
// The instrument (copied from ../P4-hungry-choices/choices.ts, D-111): a pass-through wrapper on the mind's predictor
// sees every choice of a mother whose newborn lives and is under 24 days old, and every choice of such a newborn. Once
// the choice is made it recomputes every candidate's value term by term as choice.ts does, the softmax weights and the
// draw, and stops the run if a weight differs from what the choice left in `cands.value` or the act drawn differs from
// the act the body began. It draws nothing from the simulation's streams and writes nothing the simulation reads.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { exp } from '../../src/sim/core/dmath.ts';
import { STREAM_WORDS, nextFloat } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, ACTS, Act, PERSON_PLACE } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { restlessWorth, unmetNeed, valueOf } from '../../src/sim/mind/choice.ts';
import type { Candidates, Predictor } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import { REPRODUCTION, REPRODUCTION_COLUMNS, mate, nurse } from '../../src/sim/body/reproduction.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, METABOLISM, Sex, basalKcalPerDay, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { HEAT_COLUMNS, SURROUNDINGS, drink, fullWaterKg } from '../../src/sim/body/heat.ts';
import { GUT, GUT_COLUMNS, gutRateShare, gutVolumeShare, swallow } from '../../src/sim/body/gut.ts';
import { bodyYears, clockFactorOf } from '../../src/sim/body/lifecourse.ts';
import { OBJECT_STORE } from '../../src/sim/world/materials.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { EXPOSURE } from '../../src/sim/body/exposure.ts';

const seed = Number(process.argv[2] ?? 11);
const armArg = process.argv[3] ?? 'A';
const [arm, ...extraParts] = armArg.split('+');
const DAYS = Number(process.argv[4] ?? 26);
if (!['A', 'A0', 'stay', 'carry', 'feed', 'water'].includes(arm)) throw new Error(`no arm ${arm}`);
// Side item 23: side work 25's cover (the hide and hours parts) and the refund, from the arm's name.
const cover = { hideClo: 0, from: 18, to: 7 };
let refund = false;
for (const p of extraParts) {
  let m: RegExpMatchArray | null;
  if ((m = p.match(/^hide([\d.]+)kg$/))) cover.hideClo = EXPOSURE.hideCloPerKg * Number(m[1]);
  else if ((m = p.match(/^h(\d+)-(\d+)$/))) { cover.from = Number(m[1]); cover.to = Number(m[2]); }
  else if (p === 'refund') refund = true;
  else throw new Error(`no part ${p}`);
}
const plain = process.env.ABSS_PLAIN === '1';
if (plain && arm !== 'A') throw new Error('ABSS_PLAIN is for arm A only');

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const perHour = perDay / 24;
const perYear = ticksPerYear(config);
const tickS = 86_400 / perDay;
const gestationTicks = REPRODUCTION.gestationYears * perYear;
const infantClock = clockFactorOf(config);
const WINDOW_DAYS = 24;
const WINDOW = WINDOW_DAYS * perDay;
const NEAR_M = 0.4;

// ---- what is chosen, by category (4.4h's, and acts on the other of the pair apart)
const CAT = [
  'eat', 'drink', 'gather', 'approachFood', 'approachWater', 'approachPerson', 'approachOther',
  'avoidAnimal', 'avoidPerson', 'avoidOther', 'explore', 'rest', 'sleep', 'persons', 'objects', 'sleepForced',
  'kinApproach', 'kinLift', 'kinStay', 'kinSuckle', 'kinOther', 'kinRecalled', 'unknown',
] as const;
const NCAT = CAT.length;
const C = Object.fromEntries(CAT.map((k, i) => [k, i])) as Record<(typeof CAT)[number], number>;
/** Acts on the other of the pair that keep or bring the two together (for a newborn: suckling too). */
const caring = (ct: number) => ct === C.kinApproach || ct === C.kinLift || ct === C.kinStay || ct === C.kinSuckle;

const TERMS = [
  'hunger', 'thirst', 'cold', 'heat', 'pain', 'fatigue', 'mating', 'separation',
  'painSpread', 'curiosity', 'needCuriosity', 'restlessness', 'innate', 'pull',
] as const;
const NT = TERMS.length;

const ROLES = ['mother', 'newborn'] as const;
const STATES = ['near', 'awaySeen', 'awayUnseen', 'orphan'] as const;
const BANDS = ['day0', 'days1to3', 'days4on'] as const;
const bandOf = (ageTicks: number) => (ageTicks < perDay ? 0 : ageTicks < 4 * perDay ? 1 : 2);

// One cell per role × state × band.
const K = {
  dec: 0, kinOffered: 1, kinWon: 2, kinBest: 3, kinBestLost: 4, sepPos: 5, needy: 6, needyKin: 7, needyKinWon: 8,
  lost: 9, kinSepPred: 10, winArgmax: 11, liftOffered: 12, drives: 13, winCat: 13 + CHANNELS, offered: 13 + CHANNELS + NCAT,
  winTerms: 13 + CHANNELS + 2 * NCAT, kinTerms: 13 + CHANNELS + 2 * NCAT + NT, winTermsK: 13 + CHANNELS + 2 * NCAT + 2 * NT,
} as const;
const KL = K.winTermsK + NT;
const NCELL = ROLES.length * STATES.length * BANDS.length;
const cells = new Float64Array(NCELL * KL);
const cellOf = (role: number, st: number, band: number) => ((role * STATES.length + st) * BANDS.length + band) * KL;
const check = { decisions: 0, watched: 0, actChecked: 0, actSkipped: 0 };
/** Acts on the other of the pair that won, by role and act kind (added after the first pooled results, not preregistered). */
const kinActs = new Float64Array(2 * 32);
// Side item 23: watched mothers' thirsty choices, by band of the newborn's age: MT fields, then the winner minus the
// best drink candidate by term (NT, where drink was offered and lost), then wins by category (NCAT).
const MT = {
  n: 0, drinkOff: 1, waterOff: 2, drinkWon: 3, waterWon: 4, pDrink: 5, winBest: 6, drinkBestLost: 7, bestDrinkPred: 8,
  bestDrinkRelief: 9, drinkLost: 10, near: 11, pDrinkWhereOff: 12, thirstSum: 13,
} as const;
const MTF = 14;
const MTL = MTF + NT + NCAT;
const momThirsty = new Float64Array(BANDS.length * MTL);
const refunded = { kg: 0, mothers: 0 };

// ---- newborns, filled in the main loop; read by the instrument
interface Newborn {
  id: number;
  born: number;
  mother: number;
  alive: boolean;
  diedAt: number;
  cause: string;
  kcalIn0: number;
  kcalOut0: number;
  waterIn0: number;
  waterOut0: number;
  massKg0: number;
  fatKg0: number;
  basal0: number;
  last: { kcalIn: number; kcalOut: number; waterIn: number; waterOut: number; fatKg: number; deficitShare: number; coreC: number; alone: number; hour: number; carried: number; near: number };
  milkDays: number[];
}
const newborns = new Map<number, Newborn>();
const momNb = new Map<number, number>(); // mother id → her latest newborn's id
const isWatchedNb = (id: number, tick: number) => {
  const n = newborns.get(id);
  return n !== undefined && n.alive && tick - n.born < WINDOW;
};

// ---- the instrument
let flushPending: () => void = () => {};
const instrument = { curCat: (_slot: number) => -1, dropSlot: (_slot: number) => {} };
const wrappedMind = (() => {
  const inner = mindSystem((sm) => watch(createMemory(sm), sm), { sucklingPull: true, birthBond: true, lastSeen: arm !== 'A0' });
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

function watch(mem: Memory, sim: Sim): Predictor {
  const { state } = sim;
  const agents = state.agents;
  const col = <T>(name: string) => agents.column<T & { length: number }>(name).data as T;

  let active = false;
  let pSlot = -1;
  let pId = 0;
  let pTick = 0;
  let pRole = 0;
  let pKin = 0;
  let pDist = 0;
  let pKinGone = false;
  let pCands: Candidates | null = null;
  const pDrives = new Float64Array(CHANNELS);
  const pRng = new Uint32Array(STREAM_WORDS);
  let pCur = 0;
  let pNeedCur = 0;
  let pRisk = 0;
  let pRest = 0;
  let pTemp = 0;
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
  const terms2 = new Float64Array(NT);
  const seenCat = new Uint8Array(NCAT);

  let curCat = new Int8Array(0);
  function grow(n: number): void {
    if (n <= curCat.length) return;
    let m = curCat.length === 0 ? 256 : curCat.length;
    while (m < n) m *= 2;
    const c = new Int8Array(m).fill(-1);
    c.set(curCat);
    curCat = c;
  }
  instrument.curCat = (slot) => (slot < curCat.length ? curCat[slot] : -1);
  instrument.dropSlot = (slot) => {
    if (slot < curCat.length) curCat[slot] = -1;
  };

  /** The role of agent `slot` now: 0 mother, 1 newborn, −1 not watched; sets pKin. */
  function roleOf(slot: number): number {
    const id = agents.id.data[slot];
    const tick = state.tick;
    if (isWatchedNb(id, tick)) {
      pKin = newborns.get(id)!.mother;
      return 1;
    }
    const k = momNb.get(id);
    if (k !== undefined && isWatchedNb(k, tick)) {
      pKin = k;
      return 0;
    }
    return -1;
  }

  function catOf(act: number, c: number, source: number, ref: number): number {
    const ck = cueKind(c);
    const onKin = (source === PerceptSource.AGENT && ref === pKin) || (ck === CueKind.INDIVIDUAL && cuePayload(c) === pKin);
    if (onKin) {
      // Offered from memory at its spot (§5.18.2), not from sight: kept apart (4.4l).
      if (act === Act.APPROACH && source === PERSON_PLACE) return C.kinRecalled;
      switch (act) {
        case Act.APPROACH:
          return C.kinApproach;
        case Act.PICK_UP:
          return C.kinLift;
        case Act.TOUCH:
        case Act.FOLLOW:
        case Act.ATTEND:
          return C.kinStay;
        case Act.CONSUME:
          return C.kinSuckle;
        default:
          return C.kinOther;
      }
    }
    const k = ck === CueKind.CLASS ? classKind(cuePayload(c)) : ck === CueKind.INDIVIDUAL ? ClassKind.FIGURE : -1;
    const foodish = k === ClassKind.PLANT || k === ClassKind.CARCASS || k === ClassKind.FOOD;
    switch (act) {
      case Act.CONSUME:
        if (source === PerceptSource.AGENT) return C.persons;
        if (k === ClassKind.WATER) return C.drink;
        return foodish ? C.eat : C.objects;
      case Act.PICK_UP:
        if (source === PerceptSource.AGENT) return C.persons;
        return foodish ? C.gather : C.objects;
      case Act.APPROACH:
        if (foodish) return C.approachFood;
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
    if (predicted !== n) throw new Error(`newborns: ${predicted} predictions for ${n} candidates at tick ${pTick}.`);
    for (let i = 0; i < n; i++) {
      const o = i * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) one[q] = preds[o + q];
      V[i] = valueOf(pDrives, 0, one, 0, pRisk);
      spread[i] = Math.sqrt(one[CHANNELS] > 0 ? one[CHANNELS] : 0);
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
      if (wi !== cands.value[i]) throw new Error(`newborns: weight ${i} is ${wi}, the choice had ${cands.value[i]} (tick ${pTick}, slot ${pSlot}).`);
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
    if (agents.alive.data[pSlot] === 1 && agents.id.data[pSlot] === pId) {
      const k = col<Uint8Array>(ACT_COLUMNS.actKind.name)[pSlot];
      const c = col<Uint32Array>(ACT_COLUMNS.actCue.name)[pSlot];
      const ref = col<Float64Array>(ACT_COLUMNS.actRef.name)[pSlot];
      if (k !== cands.act[chosen] || c !== cands.cue[chosen] || ref !== cands.ref[chosen]) {
        throw new Error(`newborns: drew act ${cands.act[chosen]} on ${cands.cue[chosen]}/${cands.ref[chosen]}, the body began ${k} on ${c}/${ref} (tick ${pTick}).`);
      }
      check.actChecked++;
    } else check.actSkipped++;

    let bestKin = -1;
    let anyKin = false;
    seenCat.fill(0);
    for (let i = 0; i < n; i++) {
      const ct = catOf(cands.act[i], cands.cue[i], cands.source[i], cands.ref[i]);
      cat[i] = ct;
      seenCat[ct] = 1;
      if (ct === C.kinApproach || ct === C.kinLift || ct === C.kinStay || ct === C.kinSuckle || ct === C.kinOther) anyKin = true;
      if (caring(ct) && (bestKin < 0 || V[i] > V[bestKin])) bestKin = i;
    }
    const win = cat[chosen];
    grow(pSlot + 1);
    curCat[pSlot] = win;
    const st = pKinGone ? 3 : pDist <= NEAR_M ? 0 : anyKin ? 1 : 2;
    const nb = newborns.get(pRole === 1 ? pId : pKin)!;
    const b = cellOf(pRole, st, bandOf(pTick - nb.born));
    check.watched++;
    cells[b + K.dec] += 1;
    if (pDrives[Channel.SEPARATION] > 0) cells[b + K.sepPos] += 1;
    for (let ch = 0; ch < CHANNELS; ch++) cells[b + K.drives + ch] += pDrives[ch];
    cells[b + K.winCat + win] += 1;
    if (win >= C.kinApproach && win <= C.kinOther) kinActs[pRole * 32 + cands.act[chosen]] += 1;
    for (let ct = 0; ct < NCAT; ct++) cells[b + K.offered + ct] += seenCat[ct];
    if (seenCat[C.kinLift]) cells[b + K.liftOffered] += 1;
    if (V[chosen] === best) cells[b + K.winArgmax] += 1;
    termsOf(chosen, weight, restless, terms);
    for (let t = 0; t < NT; t++) cells[b + K.winTerms + t] += terms[t];
    const needy = pDrives[Channel.HUNGER] > 0.5 || pDrives[Channel.THIRST] > 0.5;
    if (needy) cells[b + K.needy] += 1;
    if (bestKin >= 0) {
      cells[b + K.kinOffered] += 1;
      if (caring(win)) cells[b + K.kinWon] += 1;
      if (V[bestKin] === best) {
        cells[b + K.kinBest] += 1;
        if (!caring(win)) cells[b + K.kinBestLost] += 1;
      }
      if (needy) {
        cells[b + K.needyKin] += 1;
        if (caring(win)) cells[b + K.needyKinWon] += 1;
      }
      cells[b + K.kinSepPred] += preds[bestKin * (CHANNELS + 2) + Channel.SEPARATION];
      termsOf(bestKin, weight, restless, terms2);
      for (let t = 0; t < NT; t++) {
        cells[b + K.kinTerms + t] += terms2[t];
        cells[b + K.winTermsK + t] += terms[t];
      }
      if (!caring(win)) cells[b + K.lost] += 1;
    }
    // Side item 23: a watched mother's thirsty choice.
    if (pRole === 0 && pDrives[Channel.THIRST] > 0.5) {
      const t = bandOf(pTick - nb.born) * MTL;
      let bestDrink = -1;
      let pDrink = 0;
      let water = false;
      for (let i = 0; i < n; i++) {
        if (cat[i] === C.drink) {
          pDrink += w[i] / sum;
          if (bestDrink < 0 || V[i] > V[bestDrink]) bestDrink = i;
        }
        if (cat[i] === C.drink || cat[i] === C.approachWater) water = true;
      }
      momThirsty[t + MT.n] += 1;
      momThirsty[t + MT.thirstSum] += pDrives[Channel.THIRST];
      if (st === 0) momThirsty[t + MT.near] += 1;
      if (water) momThirsty[t + MT.waterOff] += 1;
      if (win === C.drink) momThirsty[t + MT.drinkWon] += 1;
      if (win === C.drink || win === C.approachWater) momThirsty[t + MT.waterWon] += 1;
      momThirsty[t + MT.pDrink] += pDrink;
      if (V[chosen] === best) momThirsty[t + MT.winBest] += 1;
      momThirsty[t + MTF + NT + win] += 1;
      if (bestDrink >= 0) {
        momThirsty[t + MT.drinkOff] += 1;
        momThirsty[t + MT.pDrinkWhereOff] += pDrink;
        const pr = preds[bestDrink * (CHANNELS + 2) + Channel.THIRST];
        momThirsty[t + MT.bestDrinkPred] += pr;
        if (pr < 0) momThirsty[t + MT.bestDrinkRelief] += 1;
        if (V[bestDrink] === best && win !== C.drink) momThirsty[t + MT.drinkBestLost] += 1;
        if (win !== C.drink) {
          momThirsty[t + MT.drinkLost] += 1;
          termsOf(chosen, weight, restless, terms);
          termsOf(bestDrink, weight, restless, terms2);
          for (let q = 0; q < NT; q++) momThirsty[t + MTF + q] += terms[q] - terms2[q];
        }
      }
    }
  }
  flushPending = flush;

  const wrapper: Predictor = {
    refresh() {
      mem.refresh();
    },
    learn(slot, look, drives, offset, gutPain) {
      flush();
      if (roleOf(slot) >= 0) {
        // A sleep the body could not refuse is begun without a choice (no recall follows).
        grow(slot + 1);
        curCat[slot] = C.sleepForced;
      }
      mem.learn(slot, look, drives, offset, gutPain);
    },
    recall(slot, look, cands, drives, offset) {
      flush();
      mem.recall(slot, look, cands, drives, offset);
      const role = roleOf(slot);
      if (role < 0) return;
      active = true;
      pRole = role;
      pSlot = slot;
      pId = agents.id.data[slot];
      pTick = state.tick;
      pCands = cands;
      for (let ch = 0; ch < CHANNELS; ch++) pDrives[ch] = drives[offset + ch];
      const ks = agents.slotOf(pKin);
      pKinGone = ks < 0;
      const x = col<Float64Array>('x');
      const y = col<Float64Array>('y');
      pDist = ks >= 0 ? Math.hypot(x[slot] - x[ks], y[slot] - y[ks]) : Infinity;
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
  return wrapper;
}

// ---- the run
// Side work 25's cover (hide and hours only), ported: written after body.exposure and before body.heat.
const coverSystem = defineSystem({
  name: 'experiment.cover',
  create: (s) => () => {
    const t = s.state.tick;
    const hour = Math.floor((t % perDay) / perHour);
    const on = cover.from < cover.to ? hour >= cover.from && hour < cover.to : hour >= cover.from || hour < cover.to;
    if (!on) return;
    const ag = s.state.agents;
    const hide = ag.column<Float64Array>(SURROUNDINGS.hideClo.name).data;
    for (const nb of newborns.values()) {
      if (!nb.alive || t - nb.born >= WINDOW) continue;
      const sl = ag.slotOf(nb.id);
      if (sl < 0) continue;
      hide[sl] += cover.hideClo;
    }
  },
});
const pipeline0 = plain ? SIM_PIPELINE : SIM_PIPELINE.map((d) => (d.name === 'mind' ? wrappedMind : d));
const pipeline = cover.hideClo > 0 ? pipeline0.flatMap((d) => (d.name === 'body.exposure' ? [d, coverSystem] : [d])) : pipeline0;
if (cover.hideClo > 0 && pipeline.length !== pipeline0.length + 1) throw new Error('the cover was not placed');
if (plain && arm === 'A0') throw new Error('ABSS_PLAIN is for arm A only');
const sim = createSim(config, pipeline);
const agents = sim.state.agents;
const objects = sim.state.store(OBJECT_STORE);
const deathTally = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const causeName = new Map<number, string>(Object.entries(DeathCause).map(([k, v]) => [v, k.toLowerCase()]));
const f64 = (name: string) => agents.column<Float64Array>(name).data;
const u32 = (name: string) => agents.column<Uint32Array>(name).data;
const u8 = (name: string) => agents.column<Uint8Array>(name).data;
const ageY = (slot: number) => (sim.state.tick - f64(BODY_COLUMNS.born.name)[slot]) / perYear;
const massOf = (slot: number) => {
  const lean = f64(BODY_COLUMNS.leanKg.name)[slot];
  const fat = fatKgOf(f64(BODY_COLUMNS.energy.name)[slot], f64(BODY_COLUMNS.gut.name)[slot], lean);
  return { lean, fat, kg: lean + (fat > 0 ? fat : 0) };
};
const hourOf = (tick: number) => Math.floor((tick % perDay) / perHour);

/** The state of newborn `slot` now, as its record's `last`. */
function snapshot(nb: Newborn, slot: number): void {
  const m = massOf(slot);
  const water = f64(HEAT_COLUMNS.water.name)[slot];
  const ms = agents.slotOf(nb.mother);
  const x = f64('x');
  const y = f64('y');
  nb.last = {
    kcalIn: f64(BODY_COLUMNS.energyIn.name)[slot] - nb.kcalIn0,
    kcalOut: f64(BODY_COLUMNS.energyOut.name)[slot] - nb.kcalOut0,
    waterIn: f64(HEAT_COLUMNS.waterIn.name)[slot] - nb.waterIn0,
    waterOut: f64(HEAT_COLUMNS.waterOut.name)[slot] - nb.waterOut0,
    fatKg: m.fat,
    deficitShare: (fullWaterKg(m.lean) - water) / m.kg,
    coreC: f64(HEAT_COLUMNS.coreC.name)[slot],
    alone: f64(SURROUNDINGS.contact.name)[slot] === 0 ? 1 : 0,
    hour: hourOf(sim.state.tick),
    carried: u32(ACT_COLUMNS.carriedBy.name)[slot] !== 0 ? 1 : 0,
    near: ms >= 0 && Math.hypot(x[slot] - x[ms], y[slot] - y[ms]) <= NEAR_M ? 1 : 0,
  };
}

// Exact cause of each death (as 4.4e, 4.4h): the death door counts the cause, then removes the agent.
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
  const id = agents.id.data[slot];
  died.set(id, { tick: sim.state.tick, cause });
  const nb = newborns.get(id);
  if (nb && nb.alive) snapshot(nb, slot);
  instrument.dropSlot(slot);
  realRemove(slot);
};

const t0 = performance.now();
// 1. Founders are placed at tick 0; then the scripted pregnancies (as rearing.ts).
stepSim(sim, 1);
const women: number[] = [];
const men: number[] = [];
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1) continue;
  const a = ageY(s);
  if (u8(BODY_COLUMNS.sex.name)[s] === Sex.FEMALE && a >= 19 && a <= 35) women.push(s);
  if (u8(BODY_COLUMNS.sex.name)[s] === Sex.MALE && a >= 18) men.push(s);
}
const pregnant = u8(REPRODUCTION_COLUMNS.pregnant.name);
const motherIds = new Set<number>();
const mothers = new Map<number, { dead: boolean; delivered: boolean; deliveredAt: number; diedAt: number; cause: string }>();
for (let i = 0; i < women.length; i++) {
  const wS = women[i];
  const m = men[i % men.length];
  for (let t = 0; t < 2000 && pregnant[wS] !== 1; t++) mate(sim, wS, m);
  if (pregnant[wS] !== 1) continue;
  f64(REPRODUCTION_COLUMNS.conceivedAt.name)[wS] = sim.state.tick - 0.98 * gestationTicks;
  f64(REPRODUCTION_COLUMNS.lossAt.name)[wS] = 0;
  motherIds.add(agents.id.data[wS]);
  mothers.set(agents.id.data[wS], { dead: false, delivered: false, deliveredAt: -1, diedAt: -1, cause: '' });
}

// 2. Run, following each newborn tick by tick, and the scripts at each tick's end.
const DAYN = WINDOW_DAYS;
// By day of life: [newborn-ticks alive, kcal in, kcal out, water in, water out, alone ticks, near ticks, carried ticks,
// core sum, ticks shivering, basal kcal, mother alive ticks]
const DL = 12;
const byDay = new Float64Array(DAYN * DL);
// Mothers' ticks, by where the newborn is (0 near or carried by her, 1 away) and what she is at.
const momTicks = new Float64Array(2 * NCAT);
const feed = { asked: 0, got: 0, ticksAsked: 0, ticksEmpty: 0 };
const script = { moved: 0, lifted: 0, watered: 0 };
const prev = new Map<number, { kIn: number; kOut: number; wIn: number; wOut: number }>();
const momPrev = new Map<number, { kIn: number; kOut: number; wIn: number; wOut: number }>();
const momByDay = new Float64Array(DAYN * 5);
// Strikes begun on a newborn: [by its mother, of them while it was carried, by another, carried, by itself, carried].
const strikes = new Float64Array(6);
const strikeSeen = new Set<string>();
const hands = 2;
const end = DAYS * perDay;
const refundedIn = new Map<number, number>();
while (sim.state.tick < end) {
  stepSim(sim, 1);
  const tick = sim.state.tick;
  // Side item 23: the fetal catch-up made gradual: water the fetus drew this tick given back, until she delivers.
  if (refund) {
    const fetusWaterIn = f64(REPRODUCTION_COLUMNS.fetusWaterIn.name);
    const pregnantNow = u8(REPRODUCTION_COLUMNS.pregnant.name);
    for (const [id, m] of mothers) {
      if (m.dead || m.delivered) continue;
      const ms = agents.slotOf(id);
      if (ms < 0 || pregnantNow[ms] !== 1) continue;
      const before = refundedIn.get(id) ?? 0;
      const kg = fetusWaterIn[ms] - before;
      if (kg > 0) {
        drink(sim, ms, kg);
        refunded.kg += kg;
        if (before === 0) refunded.mothers += 1;
        refundedIn.set(id, fetusWaterIn[ms]);
      }
    }
  }
  const alive = agents.alive.data;
  const ids = agents.id.data;
  const motherOf = u32(REPRODUCTION_COLUMNS.motherId.name);
  const carriedBy = u32(ACT_COLUMNS.carriedBy.name);
  const carrying = u32(ACT_COLUMNS.carrying.name);
  const x = f64('x');
  const y = f64('y');
  const eIn = f64(BODY_COLUMNS.energyIn.name);
  const eOut = f64(BODY_COLUMNS.energyOut.name);
  const wIn = f64(HEAT_COLUMNS.waterIn.name);
  const wOut = f64(HEAT_COLUMNS.waterOut.name);
  const core = f64(HEAT_COLUMNS.coreC.name);
  const shiver = f64(HEAT_COLUMNS.shiverShare.name);
  const contact = f64(SURROUNDINGS.contact.name);
  const held = u32(ACT_COLUMNS.held.name);
  for (let s = 0; s < agents.highWater; s++) {
    if (alive[s] !== 1) continue;
    const mom = motherOf[s];
    if (mom === 0 || !motherIds.has(mom)) continue;
    const id = ids[s];
    let nb = newborns.get(id);
    if (!nb) {
      const m = massOf(s);
      nb = {
        id, born: tick, mother: mom, alive: true, diedAt: -1, cause: '',
        kcalIn0: eIn[s], kcalOut0: eOut[s], waterIn0: wIn[s], waterOut0: wOut[s], massKg0: m.kg, fatKg0: m.fat,
        basal0: basalKcalPerDay(u8(BODY_COLUMNS.sex.name)[s], bodyYears(0, infantClock), m.kg),
        last: { kcalIn: 0, kcalOut: 0, waterIn: 0, waterOut: 0, fatKg: m.fat, deficitShare: 0, coreC: core[s], alone: 0, hour: 0, carried: 0, near: 0 },
        milkDays: [],
      };
      newborns.set(id, nb);
      momNb.set(mom, id);
      const md = mothers.get(mom);
      if (md) {
        md.delivered = true;
        md.deliveredAt = tick;
      }
      prev.set(id, { kIn: eIn[s], kOut: eOut[s], wIn: wIn[s], wOut: wOut[s] });
    }
    const age = tick - nb.born;
    if (age >= WINDOW) continue;
    const d = Math.floor(age / perDay);
    const p = prev.get(id)!;
    const o = d * DL;
    const ms = agents.slotOf(mom);
    const apart = ms >= 0 ? Math.hypot(x[s] - x[ms], y[s] - y[ms]) : Infinity;
    const m = massOf(s);
    byDay[o] += 1;
    byDay[o + 1] += eIn[s] - p.kIn;
    byDay[o + 2] += eOut[s] - p.kOut;
    byDay[o + 3] += wIn[s] - p.wIn;
    byDay[o + 4] += wOut[s] - p.wOut;
    if (contact[s] === 0) byDay[o + 5] += 1;
    if (apart <= NEAR_M) byDay[o + 6] += 1;
    if (carriedBy[s] !== 0) byDay[o + 7] += 1;
    byDay[o + 8] += core[s];
    if (shiver[s] > 0) byDay[o + 9] += 1;
    byDay[o + 10] += basalKcalPerDay(u8(BODY_COLUMNS.sex.name)[s], bodyYears(age / perYear, infantClock), m.kg) / perDay;
    if (ms >= 0) {
      byDay[o + 11] += 1;
      const near = apart <= NEAR_M || carriedBy[s] === mom ? 0 : 1;
      const ct = instrument.curCat(ms);
      momTicks[near * NCAT + (ct >= 0 ? ct : C.unknown)] += 1;
    }
    p.kIn = eIn[s];
    p.kOut = eOut[s];
    p.wIn = wIn[s];
    p.wOut = wOut[s];
    snapshot(nb, s);
  }
  for (const [id, nb] of newborns) {
    if (nb.alive && agents.slotOf(id) < 0) {
      nb.alive = false;
      const dd = died.get(id);
      nb.diedAt = dd ? dd.tick : tick;
      nb.cause = dd ? dd.cause : 'unknown';
    }
  }
  for (const [id, m] of mothers) {
    if (!m.dead && agents.slotOf(id) < 0) {
      m.dead = true;
      const dd = died.get(id);
      m.diedAt = dd ? dd.tick : tick;
      m.cause = dd ? dd.cause : 'unknown';
    }
  }
  // Added after the first pooled results (not preregistered): strikes begun on a newborn, by who struck, and
  // mothers' energy and water by day since delivery.
  {
    const kind = u8(ACT_COLUMNS.actKind.name);
    const aref = f64(ACT_COLUMNS.actRef.name);
    const astart = f64(ACT_COLUMNS.actStart.name);
    for (let s = 0; s < agents.highWater; s++) {
      if (alive[s] !== 1 || kind[s] !== Act.STRIKE) continue;
      const nb = newborns.get(aref[s]);
      if (!nb || !nb.alive || tick - nb.born >= WINDOW) continue;
      const key = `${ids[s]}:${astart[s]}`;
      if (strikeSeen.has(key)) continue;
      strikeSeen.add(key);
      const who = ids[s] === nb.mother ? 0 : ids[s] === nb.id ? 2 : 1;
      strikes[who * 2] += 1;
      if (carriedBy[agents.slotOf(nb.id)] !== 0) strikes[who * 2 + 1] += 1;
    }
    for (const [id, m] of mothers) {
      if (m.dead || m.deliveredAt < 0) continue;
      const ms = agents.slotOf(id);
      const d = Math.floor((tick - m.deliveredAt) / perDay);
      if (d >= DAYN) continue;
      let q = momPrev.get(id);
      if (!q) {
        q = { kIn: eIn[ms], kOut: eOut[ms], wIn: wIn[ms], wOut: wOut[ms] };
        momPrev.set(id, q);
      }
      const o = d * 5;
      momByDay[o] += 1;
      momByDay[o + 1] += eIn[ms] - q.kIn;
      momByDay[o + 2] += eOut[ms] - q.kOut;
      momByDay[o + 3] += wIn[ms] - q.wIn;
      momByDay[o + 4] += wOut[ms] - q.wOut;
      q.kIn = eIn[ms];
      q.kOut = eOut[ms];
      q.wIn = wIn[ms];
      q.wOut = wOut[ms];
    }
  }

  // The scripts.
  if (arm === 'A' || arm === 'A0') continue;
  for (const [id, nb] of newborns) {
    if (!nb.alive) continue;
    const s = agents.slotOf(id);
    const ms = agents.slotOf(nb.mother);
    if (s < 0 || ms < 0) continue;
    if (arm === 'stay') {
      if (carriedBy[s] !== 0 || carrying[ms] !== 0) continue;
      if (Math.hypot(x[s] - x[ms], y[s] - y[ms]) <= NEAR_M) continue;
      x[ms] = x[s];
      y[ms] = y[s];
      // What she holds goes with her (as acts' moveHeld).
      const ox = objects.column<Float64Array>('x').data;
      const oy = objects.column<Float64Array>('y').data;
      for (let h = 0; h < hands; h++) {
        const oid = held[ms * hands + h];
        if (oid === 0) continue;
        const o = objects.slotOf(oid);
        if (o >= 0) {
          ox[o] = x[ms];
          oy[o] = y[ms];
        }
      }
      script.moved++;
      continue;
    }
    // carry and feed
    if (carriedBy[s] === 0 && carrying[ms] === 0 && carrying[s] === 0 && carriedBy[ms] === 0) {
      carrying[ms] = id;
      carriedBy[s] = nb.mother;
      x[s] = x[ms];
      y[s] = y[ms];
      script.lifted++;
    }
    if (arm === 'water') {
      const short = fullWaterKg(f64(BODY_COLUMNS.leanKg.name)[ms]) - f64(HEAT_COLUMNS.water.name)[ms];
      if (short > 0) {
        drink(sim, ms, short);
        script.watered += short;
      }
    }
    if ((arm !== 'feed' && arm !== 'water') || carriedBy[s] !== nb.mother) continue;
    // Up to the room in its stomach and gut, on its own scale, and the suckling rate for one tick (§5.15.1's sums).
    const a = (tick - f64(BODY_COLUMNS.born.name)[s]) / perYear;
    const mm = massOf(s);
    const v = a >= GUT.adultFromYears ? 1 : gutVolumeShare(a, mm.kg);
    const fullGutKcal = METABOLISM.absorbKcalPerMinute * 60 * 6;
    const roomKcal = (fullGutKcal * gutRateShare(v) - f64(BODY_COLUMNS.gut.name)[s]) / REPRODUCTION.milkKcalPerKg;
    const roomBulk = GUT.stomachMostKg * v - f64(GUT_COLUMNS.stomachKg.name)[s];
    let want = (ACTS.suckleKgPerMinute * tickS) / 60;
    const room = roomBulk < roomKcal ? roomBulk : roomKcal;
    if (room < want) want = room > 0 ? room : 0;
    if (!(want > 0)) continue;
    const kg = nurse(sim, ms, s, want);
    if (kg > 0) swallow(sim, s, kg);
    feed.asked += want;
    feed.got += kg;
    feed.ticksAsked++;
    if (kg < want) feed.ticksEmpty++;
  }
}
const seconds = (performance.now() - t0) / 1000;

// 3. Out: a JSON for analyse.ts and a few lines here.
const all = [...newborns.values()];
const through = all.filter((n) => end - n.born >= WINDOW);
const lives = (n: Newborn) => n.alive || n.diedAt - n.born >= WINDOW;
const rec = all.map((n) => ({
  born: n.born, through: end - n.born >= WINDOW, lived: lives(n),
  days: ((n.alive ? Math.min(end, n.born + WINDOW) : Math.min(n.diedAt, n.born + WINDOW)) - n.born) / perDay,
  cause: lives(n) ? '' : n.cause, mother: n.mother, bornHour: hourOf(n.born), massKg0: n.massKg0, fatKg0: n.fatKg0, basal0: n.basal0, ...n.last,
}));
const momAlive = [...mothers.values()].filter((m) => !m.dead).length;
const out = {
  seed, arm: armArg, cover, refund, refunded, days: DAYS, seconds, perDay,
  momThirsty: [...momThirsty], MT, MTF, MTL,
  mothers: mothers.size, delivered: [...mothers.values()].filter((m) => m.delivered).length, momAlive,
  newborns: rec, byDay: [...byDay], DL, cells: [...cells], KL, K, CAT, TERMS, ROLES, STATES, BANDS,
  momTicks: [...momTicks], feed, script, check, kinActs: [...kinActs], strikes: [...strikes], momByDay: [...momByDay],
  motherFates: [...mothers.entries()].map(([id, m]) => ({ id, deliveredAt: m.deliveredAt, diedAt: m.diedAt, cause: m.cause })),
};
const dir = process.env.ABSS_OUT ?? 'experiments/P4-thirsty-choices/out-mothers';
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/${armArg}-${seed}.json`, JSON.stringify(out));
const lived = through.filter(lives).length;
const causes = new Map<string, number>();
for (const r of rec) if (r.through && !r.lived) causes.set(r.cause, (causes.get(r.cause) ?? 0) + 1);
const meanDays = through.length ? rec.filter((r) => r.through).reduce((a, r) => a + r.days, 0) / through.length : NaN;
console.log(`seed ${seed} arm ${armArg}: refunded ${refunded.kg.toFixed(1)} kg to ${refunded.mothers}; ${mothers.size} mothers, ${all.length} newborns, ${lived} of ${through.length} alive at ${WINDOW_DAYS} days, mean ${meanDays.toFixed(1)} days; ${[...causes].map(([c, k]) => `${c} ${k}`).join(', ')}; mothers alive ${momAlive}; feed got ${feed.got.toFixed(1)} of ${feed.asked.toFixed(1)} kg; checked ${check.decisions} choices (${check.watched} watched), ${check.actChecked} acts (${seconds.toFixed(0)} s)`);
if (process.env.ABSS_HASH === '1') console.log(`seed ${seed} arm ${arm} ${plain ? 'plain' : 'instrumented'} hash ${hashSim(sim)}`);
