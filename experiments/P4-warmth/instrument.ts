// Step 4.6d, what keeps a villager warm? (docs/ROADMAP.md 4.6d; preregistration.md, committed before any run.) A
// measurement: nothing in src/ changes, and nothing social is claimed.
//
// A pass-through on a mind's predictor, after experiments/P4-why-blows/instrument.ts: every call goes to the real memory
// unchanged, and a copy is kept of what each choice was asked and answered. At every choice it recomputes each
// candidate's value and softmax weight exactly as choose() does (src/sim/mind/choice.ts) and the draw, and stops if a
// weight differs from the choice's own or the act drawn from the act the body began. Then:
//   - a sleep or rest drawn: what it was predicted to do to cold, what the keys of the persons within 0.5 m and of the
//     nearest person in sight hold for that act on cold (context keys, DESIGN.md §4.7.3), the self key's; then what the
//     act did to cold by its end (as memory sees it: the drives less those it began with) and over 6 hours from its
//     start, and the contact during it;
//   - a walk toward a person drawn (approach, follow in sight; touch apart): every drive's prediction against what came
//     by its end and over 6 hours, and the contact in those hours;
//   - a choice that held such a walk and drew something else: the winner's predictions and the best walk's, and for one
//     in eight what came over 6 hours.
// After every step of the mind (so the bodies as the last tick left them), for every person: contact, shivering, the
// cold drive, core, asleep, by age, hour and contact; by part of the year; the air at sleepers. Every death with its
// cause and circumstances. It draws nothing from the simulation's streams and writes nothing the simulation reads, so a
// run watched ends in the same hash as one not watched.

import { exp } from '../../src/sim/core/dmath.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { STREAM_WORDS, nextFloat } from '../../src/sim/core/rng.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ACT_COLUMNS, Act, ActEnd } from '../../src/sim/mind/acts.ts';
import { restlessWorth, unmetNeed, valueOf } from '../../src/sim/mind/choice.ts';
import type { Candidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel, createInteroception } from '../../src/sim/mind/interoception.ts';
import { SELF_CUE } from '../../src/sim/mind/cues.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';
import { keyOf } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { BODY_COLUMNS, BODY_PARTS, basalKcalPerDay, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { HEAT_COLUMNS, SURROUNDINGS, shiverMostBasalAt } from '../../src/sim/body/heat.ts';
import { bodyYears, clockFactorOf } from '../../src/sim/body/lifecourse.ts';

const COLD = Channel.COLD;
/** Age groups: under 1, 1–2.5, 2.5–15, 15 and over. */
export const GROUPS = ['<1', '1-2.5', '2.5-15', '15+'] as const;
const NG = GROUPS.length;
const groupOf = (age: number) => (age < 1 ? 0 : age < 2.5 ? 1 : age < 15 ? 2 : 3);
/** Contact: none; a small body against a big one; one body; two or more. */
export const CONTACT = ['none', 'small', 'one', 'two+'] as const;
const NC = CONTACT.length;
const levelOf = (c: number) => (c < 0.005 ? 0 : c < 0.06 ? 1 : c < 0.18 ? 2 : 3);
const SIX_H = 36;

const fieldsOf = <T extends readonly string[]>(f: T) => Object.fromEntries(f.map((k, i) => [k, i])) as Record<T[number], number>;
const ch8 = (p: string) => Array.from({ length: CHANNELS }, (_, c) => `${p}${c}`);

export const TICK_F = ['ticks', 'asleep', 'shiverKcal', 'cold', 'coreBelow35', 'coldAsleep', 'shiverKcalAsleep'] as const;
export const SEASON_F = ['ticks', 'contact', 'shiverKcal', 'cold'] as const;
export const AIR_F = ['n', 'air', 'radiant', 'wind', 'rain'] as const;
export const REST_F = [
  'n', 'coldStart', 'predCold', 'selfKey', 'selfKeyN', 'personKey', 'personKeyN', 'nearKey', 'nearKeyN', 'nearDist',
  'outN', 'actCold', 'actTicks', 'actContact', 'sixN', 'sixCold', 'sixColdMean', 'sixContact', 'sixDied',
] as const;
export const WALK_F = [
  'n', 'p', 'spread', ...ch8('drive'), ...ch8('pred'), 'outN', 'actTicks', 'endContact', ...ch8('act'),
  'sixN', ...ch8('six'), 'sixColdMean', 'sixContact', 'sixDied',
] as const;
export const LOST_F = ['n', 'dV', ...ch8('win'), ...ch8('walk'), 'sixN', ...ch8('six'), 'sixColdMean', 'sixContact', 'sixDied'] as const;
export const CHOICE_F = ['choices', 'withWalk', 'pWalk', 'drawnWalk', 'drawnRest'] as const;
export const DEATH_F = [
  'tick', 'id', 'cause', 'age', 'sex', 'hour', 'dayOfYear', 'contactNow', 'contactMean6h', 'contactAny6h', 'nearestM',
  'motherAlive', 'motherM', 'carried', 'asleep', 'fatKg', 'leanKg', 'coreC', 'airC', 'radiantC', 'windMs', 'rainMmH', 'homeM',
] as const;
/** Winners of a choice that held a walk toward a person: sleep or rest, eating or drinking, other acts on persons, acts on objects, the rest. */
export const WINNERS = ['sleep/rest', 'consume', 'on persons', 'objects', 'other'] as const;
const WALK_KINDS = ['approach', 'follow', 'touch'] as const;

const TK = fieldsOf(TICK_F), SE = fieldsOf(SEASON_F), AI = fieldsOf(AIR_F), RE = fieldsOf(REST_F);
const WA = fieldsOf(WALK_F), LO = fieldsOf(LOST_F), CH = fieldsOf(CHOICE_F);

export interface Instrument {
  wrap(memory: Memory): Memory;
  /** After every step of the mind system. */
  after(): void;
  result(): Record<string, unknown>;
}

/** `fromTick`: aggregates count from this tick (deaths always); `home`: the village's home spot, for deaths' distance. */
export function createInstrument(sim: Sim, fromTick: number, home: [number, number] | null): Instrument {
  const { state, config } = sim;
  const agents = state.agents;
  const perYear = ticksPerYear(config);
  const perDay = config.time.ticksPerDay;
  const perHour = perDay / 24;
  const daysPerYear = config.time.daysPerYear;
  const infantClock = clockFactorOf(config);
  const col = <T>(name: string) => agents.column(name).data as unknown as T;
  const intero = createInteroception(sim);
  const dr = new Float64Array(CHANNELS);

  const tickAgg = new Float64Array(NG * 24 * NC * TICK_F.length);
  const seasonAgg = new Float64Array(NG * 8 * 2 * SEASON_F.length);
  const airAgg = new Float64Array(8 * 24 * AIR_F.length);
  const restAgg = new Float64Array(NG * 2 * NC * 2 * REST_F.length);
  const walkAgg = new Float64Array(NG * 2 * WALK_KINDS.length * WALK_F.length);
  const lostAgg = new Float64Array(NG * 2 * WINNERS.length * LOST_F.length);
  const choiceAgg = new Float64Array(NG * 2 * CHOICE_F.length);
  const deaths: number[] = [];
  const check = { choices: 0, acts: 0, heardSkipped: 0, goneSkipped: 0 };
  let lostSeen = 0;

  const hourOf = (tick: number) => Math.floor((tick % perDay) / perHour);
  const nightOf = (tick: number) => {
    const h = hourOf(tick);
    return h >= 19 || h < 6 ? 1 : 0;
  };
  const partOf = (tick: number) => Math.floor(((Math.floor(tick / perDay) % daysPerYear) * 8) / daysPerYear);
  const ageOf = (slot: number) => (state.tick - col<Float64Array>(BODY_COLUMNS.born.name)[slot]) / perYear;
  const counting = () => state.tick >= fromTick;

  // ---- contact over the last 6 hours, per slot
  let ringId = new Uint32Array(0);
  let ring = new Float32Array(0);
  function ringFor(slot: number, id: number): number {
    if (slot >= ringId.length) {
      const n = Math.max(slot + 1, 2 * ringId.length, 64);
      const ids = new Uint32Array(n);
      ids.set(ringId);
      const r = new Float32Array(n * SIX_H).fill(-1);
      r.set(ring);
      ringId = ids;
      ring = r;
    }
    if (ringId[slot] !== id) {
      ringId[slot] = id;
      ring.fill(-1, slot * SIX_H, (slot + 1) * SIX_H);
    }
    return slot * SIX_H;
  }

  // ---- acts waiting for their end, and 6-hour follow-ups
  /** slot → [id, kind 0 rest / 1 walk, agg offset, contact sum, ticks]. */
  const ending = new Map<number, [number, number, number, number, number]>();
  interface Follow {
    slot: number;
    id: number;
    due: number;
    agg: Float64Array;
    base: number;
    kind: 0 | 1 | 2; // rest, walk, lost
    start: Float64Array;
    contact: number;
    cold: number;
    ticks: number;
  }
  const follows: Follow[] = [];

  // ---- deaths, by cause, read from the death door's tally as each body is removed
  const tally = state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
  // Taken again at the first step (4.6d-read, D-154): in a village the instrument is made before the saved state is
  // loaded, so a copy taken here is the empty tally, and the first death was filed under the last cause the raising
  // years had counted. The runs of 4.6d were made before this line; analyse.ts mends their first deaths from the year log.
  const tallyWas = Float64Array.from(tally);
  let tallyTaken = false;
  const store = agents as unknown as { remove: (slot: number) => void };
  const realRemove = store.remove.bind(agents);
  store.remove = (slot: number) => {
    let cause = -1;
    for (let c = 0; c < tally.length; c++) {
      if (tally[c] !== tallyWas[c]) {
        cause = c;
        tallyWas[c] = tally[c];
      }
    }
    const sex = col<Uint8Array>(BODY_COLUMNS.sex.name);
    if (sex[slot] !== 0) {
      const id = agents.id.data[slot];
      const x = col<Float64Array>('x');
      const y = col<Float64Array>('y');
      const contact = col<Float64Array>(SURROUNDINGS.contact.name);
      const o = ringFor(slot, id);
      let known = 0;
      let sum = 0;
      let any = 0;
      for (let q = 0; q < SIX_H; q++) {
        const c = ring[o + q];
        if (c < 0) continue;
        known++;
        sum += c;
        if (c >= 0.005) any++;
      }
      let nearest = Infinity;
      for (let s = 0; s < agents.highWater; s++) {
        if (s === slot || agents.alive.data[s] !== 1 || sex[s] === 0) continue;
        const d = Math.hypot(x[s] - x[slot], y[s] - y[slot]);
        if (d < nearest) nearest = d;
      }
      const m = agents.slotOf(col<Uint32Array>('motherId')[slot]);
      const lean = col<Float64Array>(BODY_COLUMNS.leanKg.name)[slot];
      const fat = fatKgOf(col<Float64Array>(BODY_COLUMNS.energy.name)[slot], col<Float64Array>(BODY_COLUMNS.gut.name)[slot], lean);
      const kind = col<Uint8Array>(ACT_COLUMNS.actKind.name)[slot];
      deaths.push(
        state.tick, id, cause, ageOf(slot), sex[slot], hourOf(state.tick), Math.floor(state.tick / perDay) % daysPerYear,
        contact[slot], known > 0 ? sum / known : -1, known > 0 ? any / known : -1, Number.isFinite(nearest) ? nearest : -1,
        m >= 0 ? 1 : 0, m >= 0 ? Math.hypot(x[m] - x[slot], y[m] - y[slot]) : -1, col<Uint32Array>('carriedBy')[slot] !== 0 ? 1 : 0,
        kind === Act.SLEEP ? 1 : 0, fat, lean, col<Float64Array>(HEAT_COLUMNS.coreC.name)[slot],
        col<Float64Array>(SURROUNDINGS.airC.name)[slot], col<Float64Array>(SURROUNDINGS.radiantC.name)[slot],
        col<Float64Array>(SURROUNDINGS.windMs.name)[slot], col<Float64Array>(SURROUNDINGS.rainMmH.name)[slot],
        home ? Math.hypot(x[slot] - home[0], y[slot] - home[1]) : -1,
      );
    }
    ending.delete(slot);
    realRemove(slot);
  };

  // ---- the predictor's side
  let mem: Memory | null = null;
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
  /** Persons within 0.5 m at the choice (their cues), and the nearest person in sight. */
  const nearCues = new Uint32Array(8);
  let nearN = 0;
  let nearestCue = 0;
  let nearestDist = 0;
  const MOST = 160;
  const preds = new Float64Array(MOST * (CHANNELS + 2));
  const one = new Float64Array(CHANNELS + 2);
  const predBuf = new Float64Array(MOST * CHANNELS);
  const base = new Float64Array(MOST);
  const spread = new Float64Array(MOST);
  const V = new Float64Array(MOST);
  const w = new Float64Array(MOST);
  const ent = new Float64Array(2 * CHANNELS + 4);

  /** 0 approach, 1 follow, 2 touch a person in sight; −1 otherwise. */
  const walkKind = (cands: Candidates, i: number) => {
    if (cands.source[i] !== PerceptSource.AGENT || cands.heard[i] === 1) return -1;
    const a = cands.act[i];
    return a === Act.APPROACH ? 0 : a === Act.FOLLOW ? 1 : a === Act.TOUCH ? 2 : -1;
  };
  const winnerOf = (cands: Candidates, i: number) => {
    const a = cands.act[i];
    if (a === Act.SLEEP || a === Act.REST) return 0;
    if (a === Act.CONSUME) return 1;
    if (cands.source[i] === PerceptSource.AGENT) return 2;
    if (cands.source[i] === PerceptSource.OBJECT || a === Act.PICK_UP || a === Act.DROP || a === Act.MANIPULATE) return 3;
    return 4;
  };
  const keyCold = (slot: number, c: number, act: number): number | null =>
    mem!.entry(slot, keyOf(c, act), ent) ? ent[COLD] + ent[CHANNELS + COLD] : null;

  function follow(slot: number, id: number, agg: Float64Array, b: number, kind: 0 | 1 | 2): void {
    follows.push({ slot, id, due: state.tick + SIX_H, agg, base: b, kind, start: Float64Array.from(pDrives), contact: 0, cold: 0, ticks: 0 });
  }

  function flush(): void {
    if (!active) return;
    active = false;
    const cands = pCands!;
    const n = cands.n;
    if (predicted !== n) throw new Error(`warmth: ${predicted} predictions for ${n} candidates at tick ${pTick}.`);
    // 1. Values exactly as choose() makes them.
    for (let i = 0; i < n; i++) {
      const o = i * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) one[q] = preds[o + q];
      base[i] = valueOf(pDrives, 0, one, 0, pRisk);
      spread[i] = Math.sqrt(one[CHANNELS] > 0 ? one[CHANNELS] : 0);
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
      if (wi !== cands.value[i]) throw new Error(`warmth: weight ${i} is ${wi}, the choice had ${cands.value[i]} (tick ${pTick}, slot ${pSlot}).`);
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
    const alive = agents.alive.data[pSlot] === 1 && agents.id.data[pSlot] === pId;
    if (alive) {
      if (cands.heard[chosen] === 1) check.heardSkipped++;
      else {
        const k = col<Uint8Array>(ACT_COLUMNS.actKind.name)[pSlot];
        const c = col<Uint32Array>(ACT_COLUMNS.actCue.name)[pSlot];
        const ref = col<Float64Array>(ACT_COLUMNS.actRef.name)[pSlot];
        if (k !== cands.act[chosen] || c !== cands.cue[chosen] || ref !== cands.ref[chosen]) {
          throw new Error(`warmth: drew act ${cands.act[chosen]} on ${cands.cue[chosen]}/${cands.ref[chosen]}, the body began ${k} on ${c}/${ref} (tick ${pTick}).`);
        }
        check.acts++;
      }
    } else check.goneSkipped++;
    if (!alive || pTick < fromTick) return;

    // 3. What was chosen.
    const g = groupOf(ageOf(pSlot));
    const night = nightOf(pTick);
    const co = (g * 2 + night) * CHOICE_F.length;
    choiceAgg[co + CH.choices] += 1;
    let bestWalk = -1;
    let pWalk = 0;
    for (let i = 0; i < n; i++) {
      if (walkKind(cands, i) < 0) continue;
      pWalk += w[i] / sum;
      if (bestWalk < 0 || V[i] > V[bestWalk]) bestWalk = i;
    }
    if (bestWalk >= 0) {
      choiceAgg[co + CH.withWalk] += 1;
      choiceAgg[co + CH.pWalk] += pWalk;
    }
    const act = cands.act[chosen];
    const contactNow = col<Float64Array>(SURROUNDINGS.contact.name)[pSlot];
    const wk = walkKind(cands, chosen);
    if ((act === Act.SLEEP || act === Act.REST) && cands.heard[chosen] !== 1) {
      choiceAgg[co + CH.drawnRest] += 1;
      const b = (((g * 2 + night) * NC + levelOf(contactNow)) * 2 + (act === Act.SLEEP ? 1 : 0)) * REST_F.length;
      restAgg[b + RE.n] += 1;
      restAgg[b + RE.coldStart] += pDrives[COLD];
      restAgg[b + RE.predCold] += preds[chosen * (CHANNELS + 2) + COLD];
      const self = keyCold(pSlot, SELF_CUE, act);
      if (self !== null) {
        restAgg[b + RE.selfKey] += self;
        restAgg[b + RE.selfKeyN] += 1;
      }
      for (let q = 0; q < nearN; q++) {
        const k = keyCold(pSlot, nearCues[q], act);
        if (k === null) continue;
        restAgg[b + RE.personKey] += k;
        restAgg[b + RE.personKeyN] += 1;
      }
      if (nearestCue !== 0) {
        const k = keyCold(pSlot, nearestCue, act);
        if (k !== null) {
          restAgg[b + RE.nearKey] += k;
          restAgg[b + RE.nearKeyN] += 1;
          restAgg[b + RE.nearDist] += nearestDist;
        }
      }
      ending.set(pSlot, [pId, 0, b, 0, 0]);
      follow(pSlot, pId, restAgg, b, 0);
    } else if (wk >= 0) {
      choiceAgg[co + CH.drawnWalk] += 1;
      const b = ((g * 2 + night) * WALK_KINDS.length + wk) * WALK_F.length;
      walkAgg[b + WA.n] += 1;
      walkAgg[b + WA.p] += w[chosen] / sum;
      walkAgg[b + WA.spread] += spread[chosen];
      for (let ch = 0; ch < CHANNELS; ch++) {
        walkAgg[b + WA.drive0 + ch] += pDrives[ch];
        walkAgg[b + WA.pred0 + ch] += preds[chosen * (CHANNELS + 2) + ch];
      }
      ending.set(pSlot, [pId, 1, b, 0, 0]);
      follow(pSlot, pId, walkAgg, b, 1);
    } else if (bestWalk >= 0) {
      const b = ((g * 2 + night) * WINNERS.length + winnerOf(cands, chosen)) * LOST_F.length;
      lostAgg[b + LO.n] += 1;
      lostAgg[b + LO.dV] += V[chosen] - V[bestWalk];
      for (let ch = 0; ch < CHANNELS; ch++) {
        lostAgg[b + LO.win0 + ch] += preds[chosen * (CHANNELS + 2) + ch];
        lostAgg[b + LO.walk0 + ch] += preds[bestWalk * (CHANNELS + 2) + ch];
      }
      if (lostSeen++ % 8 === 0) follow(pSlot, pId, lostAgg, b, 2);
    }
  }

  /** What came of a sleep, rest or walk, by its end (as memory sees it), at the slot's next lesson. */
  function ended(slot: number, drives: Float64Array, offset: number): void {
    const e = ending.get(slot);
    if (e === undefined) return;
    ending.delete(slot);
    const [id, kind, b, contactSum, ticks] = e;
    if (agents.id.data[slot] !== id) return;
    const began = col<Float32Array>(ACT_COLUMNS.actDrives.name);
    if (kind === 0) {
      restAgg[b + RE.outN] += 1;
      restAgg[b + RE.actCold] += drives[offset + COLD] - began[slot * CHANNELS + COLD];
      restAgg[b + RE.actTicks] += ticks;
      restAgg[b + RE.actContact] += ticks > 0 ? contactSum / ticks : col<Float64Array>(SURROUNDINGS.contact.name)[slot];
    } else {
      walkAgg[b + WA.outN] += 1;
      walkAgg[b + WA.actTicks] += ticks;
      walkAgg[b + WA.endContact] += col<Float64Array>(SURROUNDINGS.contact.name)[slot] >= 0.005 ? 1 : 0;
      for (let ch = 0; ch < CHANNELS; ch++) walkAgg[b + WA.act0 + ch] += drives[offset + ch] - began[slot * CHANNELS + ch];
    }
  }

  function wrap(inner: Memory): Memory {
    mem = inner;
    const own = Object.create(inner) as Memory;
    own.refresh = () => {
      flush();
      inner.refresh();
    };
    own.learn = (slot: number, look: Percepts, drives: Float64Array, offset: number, gutPain?: number) => {
      flush();
      ended(slot, drives, offset);
      inner.learn(slot, look, drives, offset, gutPain);
    };
    own.recall = (slot: number, look: Percepts, cands: Candidates, drives: Float64Array, offset: number) => {
      flush();
      inner.recall(slot, look, cands, drives, offset);
      active = true;
      pSlot = slot;
      pId = agents.id.data[slot];
      pTick = state.tick;
      pCands = cands;
      for (let ch = 0; ch < CHANNELS; ch++) pDrives[ch] = drives[offset + ch];
      nearN = 0;
      nearestCue = 0;
      nearestDist = Infinity;
      for (let i = 0; i < look.n; i++) {
        if (look.source[i] !== PerceptSource.AGENT) continue;
        const d = look.dist[i];
        if (d <= 0.5 && nearN < nearCues.length) nearCues[nearN++] = look.cue[i];
        if (d < nearestDist) {
          nearestDist = d;
          nearestCue = look.cue[i];
        }
      }
      predicted = -1;
    };
    own.begin = (slot: number, look: Percepts) => {
      inner.begin(slot, look);
      if (!active || slot !== pSlot) return;
      const d = inner.dials;
      pCur = d.curiosity;
      pNeedCur = d.needCuriosity;
      pRisk = d.riskTolerance;
      pRest = d.restlessness;
      pTemp = d.explorationTemperature;
      const rng = col<Uint32Array>('rng');
      for (let q = 0; q < STREAM_WORDS; q++) pRng[q] = rng[slot * STREAM_WORDS + q];
      predicted = 0;
    };
    own.predict = (c: number, act: number, distM: number, out: Float64Array, there?: number, credence?: number) => {
      inner.predict(c, act, distM, out, there, credence);
      if (!active || predicted < 0) return;
      if (predicted >= MOST) throw new Error('warmth: more predictions than room');
      const o = predicted * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) preds[o + q] = out[q];
      predicted++;
    };
    return own;
  }

  /** After every step of the mind system: the last choice, then every person as the last tick left it. */
  function after(): void {
    if (!tallyTaken) {
      tallyWas.set(tally);
      tallyTaken = true;
    }
    flush();
    const tick = state.tick;
    intero.refresh();
    const alive = agents.alive.data;
    const ids = agents.id.data;
    const born = col<Float64Array>(BODY_COLUMNS.born.name);
    const sex = col<Uint8Array>(BODY_COLUMNS.sex.name);
    const contact = col<Float64Array>(SURROUNDINGS.contact.name);
    const share = col<Float64Array>(HEAT_COLUMNS.shiverShare.name);
    const core = col<Float64Array>(HEAT_COLUMNS.coreC.name);
    const kind = col<Uint8Array>(ACT_COLUMNS.actKind.name);
    const end = col<Uint8Array>(ACT_COLUMNS.actEnd.name);
    const lean = col<Float64Array>(BODY_COLUMNS.leanKg.name);
    const energy = col<Float64Array>(BODY_COLUMNS.energy.name);
    const gut = col<Float64Array>(BODY_COLUMNS.gut.name);
    const air = col<Float64Array>(SURROUNDINGS.airC.name);
    const radiant = col<Float64Array>(SURROUNDINGS.radiantC.name);
    const wind = col<Float64Array>(SURROUNDINGS.windMs.name);
    const rain = col<Float64Array>(SURROUNDINGS.rainMmH.name);
    const count = counting();
    const hour = hourOf(tick);
    const night = nightOf(tick);
    const part = partOf(tick);
    for (let s = 0; s < agents.highWater; s++) {
      if (alive[s] !== 1 || sex[s] === 0) continue;
      const c = contact[s];
      ring[ringFor(s, ids[s]) + (tick % SIX_H)] = c;
      const e = ending.get(s);
      if (e !== undefined) {
        e[3] += c;
        e[4] += 1;
      }
      if (!count || core[s] === 0) continue;
      const age = (tick - born[s]) / perYear;
      const g = groupOf(age);
      intero.read(s, dr, 0);
      const fat = fatKgOf(energy[s], gut[s], lean[s]);
      const years = bodyYears(age, infantClock);
      const basalW = (basalKcalPerDay(sex[s], years, lean[s] + fat) * 4184) / 86_400;
      const kcal = (share[s] * shiverMostBasalAt(years) * basalW * (86_400 / perDay)) / 4184;
      const asleep = kind[s] === Act.SLEEP && end[s] === ActEnd.GOING ? 1 : 0;
      const t = ((g * 24 + hour) * NC + levelOf(c)) * TICK_F.length;
      tickAgg[t + TK.ticks] += 1;
      tickAgg[t + TK.asleep] += asleep;
      tickAgg[t + TK.shiverKcal] += kcal;
      tickAgg[t + TK.cold] += dr[COLD];
      if (core[s] < 35) tickAgg[t + TK.coreBelow35] += 1;
      if (asleep) {
        tickAgg[t + TK.coldAsleep] += dr[COLD];
        tickAgg[t + TK.shiverKcalAsleep] += kcal;
      }
      const o = ((g * 8 + part) * 2 + night) * SEASON_F.length;
      seasonAgg[o + SE.ticks] += 1;
      if (c >= 0.005) seasonAgg[o + SE.contact] += 1;
      seasonAgg[o + SE.shiverKcal] += kcal;
      seasonAgg[o + SE.cold] += dr[COLD];
      if (asleep) {
        const a = (part * 24 + hour) * AIR_F.length;
        airAgg[a + AI.n] += 1;
        airAgg[a + AI.air] += air[s];
        airAgg[a + AI.radiant] += radiant[s];
        airAgg[a + AI.wind] += wind[s];
        airAgg[a + AI.rain] += rain[s];
      }
    }
    // The 6-hour follow-ups.
    let keep = 0;
    for (let q = 0; q < follows.length; q++) {
      const f = follows[q];
      const s = f.slot;
      const died = alive[s] !== 1 || ids[s] !== f.id;
      const six = f.kind === 0 ? RE.sixN : f.kind === 1 ? WA.sixN : LO.sixN;
      if (died) {
        f.agg[f.base + six + (f.kind === 0 ? RE.sixDied - RE.sixN : f.kind === 1 ? WA.sixDied - WA.sixN : LO.sixDied - LO.sixN)] += 1;
        continue;
      }
      intero.read(s, dr, 0);
      if (contact[s] >= 0.005) f.contact++;
      f.cold += dr[COLD];
      f.ticks++;
      if (tick < f.due) {
        follows[keep++] = f;
        continue;
      }
      f.agg[f.base + six] += 1;
      if (f.kind === 0) {
        f.agg[f.base + RE.sixCold] += dr[COLD] - f.start[COLD];
        f.agg[f.base + RE.sixColdMean] += f.cold / f.ticks;
        f.agg[f.base + RE.sixContact] += f.contact / f.ticks;
      } else {
        const d0 = f.kind === 1 ? WA.six0 : LO.six0;
        for (let ch = 0; ch < CHANNELS; ch++) f.agg[f.base + d0 + ch] += dr[ch] - f.start[ch];
        f.agg[f.base + (f.kind === 1 ? WA.sixColdMean : LO.sixColdMean)] += f.cold / f.ticks;
        f.agg[f.base + (f.kind === 1 ? WA.sixContact : LO.sixContact)] += f.contact / f.ticks;
      }
    }
    follows.length = keep;
  }

  const round = (xs: ArrayLike<number>) => Array.from(xs, (x) => (Number.isInteger(x) ? x : Number(x.toPrecision(8))));
  return {
    wrap,
    after,
    result: () => {
      flush();
      return {
        check,
        fromTick,
        perDay,
        perYear,
        groups: GROUPS,
        contact: CONTACT,
        winners: WINNERS,
        walkKinds: WALK_KINDS,
        tick: { fields: TICK_F, dims: [NG, 24, NC], agg: round(tickAgg) },
        season: { fields: SEASON_F, dims: [NG, 8, 2], agg: round(seasonAgg) },
        air: { fields: AIR_F, dims: [8, 24], agg: round(airAgg) },
        rest: { fields: REST_F, dims: [NG, 2, NC, 2], agg: round(restAgg) },
        walk: { fields: WALK_F, dims: [NG, 2, WALK_KINDS.length], agg: round(walkAgg) },
        lost: { fields: LOST_F, dims: [NG, 2, WINNERS.length], agg: round(lostAgg) },
        choice: { fields: CHOICE_F, dims: [NG, 2], agg: round(choiceAgg) },
        deathFields: DEATH_F,
        deaths: round(deaths),
      };
    },
  };
}
