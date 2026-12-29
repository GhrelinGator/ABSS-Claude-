// Step 4.6g2, why villagers die of thirst on the ladder's `water-0` (docs/ROADMAP.md 4.6g2; plan.md, committed before
// any run). A measurement: nothing in src/ changes, and nothing social is claimed.
//
// A pass-through on a mind's predictor, after experiments/P4-warmth/instrument.ts (whose checks it copies): every call
// goes to the real memory unchanged, and a copy is kept of what each choice was asked and answered. At every choice it
// recomputes each candidate's value and softmax weight exactly as choose() does (src/sim/mind/choice.ts) and the draw,
// and stops if a weight differs from the choice's own or the act drawn from the act the body began. Then, for 4.6g's
// questions in E0's rig, where the one pool people can drink from is the home cell (100 m; E0.poolDepthM):
//   - every spell of thirst (from a third of its range to under a third again, death, or the end): how far from the pool,
//     whether water was in the look or remembered, what consume on the best water candidate was predicted to bring
//     (every channel: thirst, and the cold, hunger and fatigue a consume is expected to bring in that context, 4.6g §3),
//     its value apart (by the drives, the bonus for uncertainty, the innate terms), its chance at the softmax, what won
//     instead; and, as the spell began, what the person's own keys for drinking hold and whether the pool is a place it
//     remembers for drinking;
//   - every drink drawn, by thirst at its start, and what it did to thirst by its end (as memory sees it);
//   - per person: time at a thirst of a third and of 0.6, carried, the net's water (in `whole`), drinks;
//   - every death with its cause and circumstances.
// It draws nothing from the simulation's streams and writes nothing the simulation reads, so a run watched ends in the
// same hash as one not watched (thirst.ts checks it against the ladder's).

import { exp } from '../../src/sim/core/dmath.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { STREAM_WORDS, nextFloat } from '../../src/sim/core/rng.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { restlessWorth, unmetNeed, valueOf } from '../../src/sim/mind/choice.ts';
import type { Candidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel, createInteroception } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, PERCEIVED_CLASSES, classKind, cue, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { PERCEPTION, PerceptSource } from '../../src/sim/mind/perception.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';
import { ENTRY_LENGTH, MEMORY_COLUMNS, actOfKey, cueOfKey, keyOf } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { BODY_COLUMNS, BODY_PARTS, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { HEAT_COLUMNS, fullWaterKg } from '../../src/sim/body/heat.ts';

const THIRST = Channel.THIRST;
/** A spell of thirst counts from a third of its range ("pressing", §4.20.2), as 4.6g's did. */
export const PRESS = 1 / 3;
/** Held near the net's floor: E0.waterDeficit (10% of mass) is thirst at two thirds; this is a little below it. */
export const HELD = 0.6;
/** Within reach of water (ACTS.reachM), as 4.6g. */
const REACH = 2;
/** Drinks by thirst at their start: a sip (under 0.1), between, deep (a third or more), as 4.6g. */
export const BANDS = ['sip', 'between', 'deep'] as const;
const bandOf = (t: number) => (t < 0.1 ? 0 : t < PRESS ? 1 : 2);
/** What won a thirsty choice that held a water candidate: sleep or rest, eating (consume not water), on persons, walks and looks, the rest. */
export const WINNERS = ['sleep/rest', 'eat', 'on persons', 'walk/explore', 'other'] as const;
/** Water candidates: within reach and in the look, seen beyond reach, remembered (a place offered by memory). */
export const WATER_KINDS = ['hand', 'seen', 'remembered'] as const;

const isWater = (c: number) => cueKind(c) === CueKind.CLASS && classKind(cuePayload(c)) === ClassKind.WATER;
const WATER_CUES = PERCEIVED_CLASSES.flatMap((_, i) => (classKind(i) === ClassKind.WATER ? [cue(CueKind.CLASS, i)] : []));

export interface Spell {
  id: number;
  nth: number;
  age: number;
  from: number;
  to: number;
  /** 'eased' (under a third again), 'thirst' (died of it), 'other' (died of something else), 'end' (the rung ended). */
  end: string;
  /** Distance to the pool's cell (0 inside it), m: as the spell began, the least during it. */
  home0: number;
  homeMin: number;
  /** Ticks in the spell; of them carried. */
  ticks: number;
  carried: number;
  /** Choices made; in dim or dark light; with water in the look; the nearest seen, m. */
  n: number;
  dark: number;
  seen: number;
  seenAt: number;
  /** Choices with a water candidate of each kind (hand, seen, remembered); and with any. */
  kinds: number[];
  withWater: number;
  /** Of the choices with any: the softmax chance of a drink, summed; drinks drawn, by kind. */
  pDrink: number;
  drawn: number[];
  /** The best water candidate (by total value) at each such choice: its predictions, value by the drives, bonus, innate, total; the winner's total. */
  pred: number[];
  base: number;
  bonus: number;
  innate: number;
  total: number;
  winTotal: number;
  /** When a water candidate was offered and something else drawn: what. */
  winners: number[];
  /** As the spell began: the deepest relief of thirst the person's consume keys on water hold (now + later; null: none held), days since it was last learned; the pool a remembered place for drinking. */
  key: number | null;
  keyDays: number;
  place: number;
  /** Drinks the person had begun in the rung before the spell, at a third or more. */
  deepBefore: number;
}

interface Person {
  id: number;
  sex: number;
  age0: number;
  ticks: number;
  carried: number;
  t33: number;
  t60: number;
  /** Over ticks at a third or more: distance to the pool, summed; ticks within the pool's cell. */
  home33: number;
  in33: number;
  drinks: number[];
  /** Per band: thirst change by the drink's end, summed; how many ended. */
  dThirst: number[];
  ended: number[];
  suckles: number;
  netKg: number;
  netLast: number;
  spells: number;
  eased: number;
  key0: number | null;
  place0: number;
  lessons0: number;
  cause: number;
  ageDeath: number;
  lastDrink: number;
}

export const DEATH_F = [
  'tick', 'id', 'cause', 'age', 'sex', 'hour', 'carried', 'motherAlive', 'motherM', 'motherMilkKg', 'motherMilkRate', 'motherThirst',
  'homeM', 'deficit', 'thirst', 'lessons', 'drinks', 'deep', 'sinceDrinkDays', 'key', 'place', 'spells', 'netKg', 'suckling',
] as const;

export interface Instrument {
  wrap(memory: Memory): Memory;
  /** Once the village is loaded and before its first step: the pool's cell, the script's drink lessons, the net's gifts. */
  start(homeCell: number, lessonsOf: (id: number) => number, giftsOf: (id: number) => number): void;
  /** After every step of the mind system. */
  after(): void;
  result(): Record<string, unknown>;
}

export function createInstrument(sim: Sim): Instrument {
  const { state, config } = sim;
  const agents = state.agents;
  const perYear = ticksPerYear(config);
  const perDay = config.time.ticksPerDay;
  const perHour = perDay / 24;
  const { widthCells: W, cellSizeM: CS } = config.world;
  const col = <T>(name: string) => agents.column(name).data as unknown as T;
  const intero = createInteroception(sim);
  const dr = new Float64Array(CHANNELS);
  const ent = new Float64Array(ENTRY_LENGTH);

  let homeCell = -1;
  let lessonsOf: (id: number) => number = () => 0;
  let giftsOf: (id: number) => number = () => 0;
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  /** Distance from a point to the pool's cell, m (0 inside it), as perception measures a cell. */
  const homeM = (x: number, y: number) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));

  const people = new Map<number, Person>();
  const spells: Spell[] = [];
  const open = new Map<number, Spell>();
  const deaths: number[] = [];
  const check = { choices: 0, acts: 0, heardSkipped: 0, goneSkipped: 0 };
  const ageOf = (slot: number) => (state.tick - col<Float64Array>(BODY_COLUMNS.born.name)[slot]) / perYear;

  /** The deepest relief of thirst a slot's consume keys on water hold (now + later), and days since that key was last learned. */
  function keyOfSlot(slot: number): [number | null, number] {
    let best: number | null = null;
    let days = -1;
    for (const c of WATER_CUES) {
      if (!mem!.entry(slot, keyOf(c, Act.CONSUME), ent)) continue;
      const v = ent[THIRST] + ent[CHANNELS + THIRST];
      if (best === null || v < best) {
        best = v;
        days = (state.tick - ent[2 * CHANNELS + 3]) / perDay;
      }
    }
    return [best, days];
  }
  /** Whether a slot remembers the pool's cell as a place to drink (§4.10.4). */
  function placeHeld(slot: number): number {
    const keys = col<Uint32Array>(MEMORY_COLUMNS.placeKey.name);
    const cells = col<Uint32Array>(MEMORY_COLUMNS.placeCell.name);
    const w = MEMORY_COLUMNS.placeKey.width!;
    for (let q = slot * w; q < (slot + 1) * w; q++) if (keys[q] !== 0 && cells[q] === homeCell && isWater(cueOfKey(keys[q])) && actOfKey(keys[q]) === Act.CONSUME) return 1;
    return 0;
  }
  function personOf(slot: number, id: number): Person {
    let p = people.get(id);
    if (p === undefined) {
      const [k] = keyOfSlot(slot);
      p = {
        id, sex: col<Uint8Array>(BODY_COLUMNS.sex.name)[slot], age0: ageOf(slot), ticks: 0, carried: 0, t33: 0, t60: 0, home33: 0, in33: 0,
        drinks: [0, 0, 0], dThirst: [0, 0, 0], ended: [0, 0, 0], suckles: 0, netKg: 0, netLast: giftsOf(id), spells: 0, eased: 0,
        key0: k, place0: placeHeld(slot), lessons0: lessonsOf(id), cause: -1, ageDeath: -1, lastDrink: -1,
      };
      people.set(id, p);
    }
    return p;
  }
  function spellOf(slot: number, id: number): Spell {
    let s = open.get(id);
    if (s !== undefined) return s;
    const p = personOf(slot, id);
    p.spells++;
    const [key, keyDays] = keyOfSlot(slot);
    const h = homeM(col<Float64Array>('x')[slot], col<Float64Array>('y')[slot]);
    s = {
      id, nth: p.spells, age: ageOf(slot), from: state.tick, to: -1, end: 'end', home0: h, homeMin: h, ticks: 0, carried: 0,
      n: 0, dark: 0, seen: 0, seenAt: Infinity, kinds: [0, 0, 0], withWater: 0, pDrink: 0, drawn: [0, 0, 0],
      pred: new Array(CHANNELS).fill(0), base: 0, bonus: 0, innate: 0, total: 0, winTotal: 0, winners: new Array(WINNERS.length).fill(0),
      key, keyDays, place: placeHeld(slot), deepBefore: p.drinks[2],
    };
    spells.push(s);
    open.set(id, s);
    return s;
  }
  function close(id: number, end: string): void {
    const s = open.get(id);
    if (s === undefined) return;
    s.end = end;
    s.to = state.tick;
    open.delete(id);
    if (end === 'eased') people.get(id)!.eased++;
  }

  // ---- deaths, by cause, read from the death door's tally as each body is removed (taken afresh at start(), D-154)
  const tally = state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
  const tallyWas = Float64Array.from(tally);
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
    if (sex[slot] !== 0 && homeCell >= 0) {
      const id = agents.id.data[slot];
      const x = col<Float64Array>('x');
      const y = col<Float64Array>('y');
      const p = personOf(slot, id);
      p.cause = cause;
      p.ageDeath = ageOf(slot);
      close(id, cause === 2 ? 'thirst' : 'other');
      const m = agents.slotOf(col<Uint32Array>('motherId')[slot]);
      let mThirst = -1;
      if (m >= 0) {
        intero.refresh();
        intero.read(m, dr, 0);
        mThirst = dr[THIRST];
      }
      intero.refresh();
      intero.read(slot, dr, 0);
      const lean = col<Float64Array>(BODY_COLUMNS.leanKg.name)[slot];
      const mass = lean + Math.max(0, fatKgOf(col<Float64Array>(BODY_COLUMNS.energy.name)[slot], col<Float64Array>(BODY_COLUMNS.gut.name)[slot], lean));
      const [key] = keyOfSlot(slot);
      const kind = col<Uint8Array>(ACT_COLUMNS.actKind.name)[slot];
      const src = col<Uint8Array>(ACT_COLUMNS.actSource.name)[slot];
      deaths.push(
        state.tick, id, cause, ageOf(slot), sex[slot], Math.floor((state.tick % perDay) / perHour), col<Uint32Array>('carriedBy')[slot] !== 0 ? 1 : 0,
        m >= 0 ? 1 : 0, m >= 0 ? Math.hypot(x[m] - x[slot], y[m] - y[slot]) : -1, m >= 0 ? col<Float64Array>('milkKg')[m] : -1, m >= 0 ? col<Float64Array>('milkRate')[m] : -1, mThirst,
        homeM(x[slot], y[slot]), (fullWaterKg(lean) - col<Float64Array>(HEAT_COLUMNS.water.name)[slot]) / mass, dr[THIRST], lessonsOf(id),
        p.drinks[0] + p.drinks[1] + p.drinks[2], p.drinks[2], p.lastDrink >= 0 ? (state.tick - p.lastDrink) / perDay : -1, key ?? 99,
        placeHeld(slot), p.spells, p.netKg, kind === Act.CONSUME && src === PerceptSource.AGENT ? 1 : 0,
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
  let pDark = 0;
  let pSeen = Infinity;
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
  const base = new Float64Array(MOST);
  const spread = new Float64Array(MOST);
  const V = new Float64Array(MOST);
  const w = new Float64Array(MOST);
  /** Drinks waiting for their end: slot → [id, band]. */
  const ending = new Map<number, [number, number]>();

  const waterKindOf = (cands: Candidates, i: number) => {
    if (cands.act[i] !== Act.CONSUME || !isWater(cands.cue[i]) || cands.heard[i] === 1) return -1;
    return cands.place[i] !== 0 ? 2 : cands.dist[i] <= REACH ? 0 : 1;
  };
  const winnerOf = (cands: Candidates, i: number) => {
    const a = cands.act[i];
    if (a === Act.SLEEP || a === Act.REST) return 0;
    if (a === Act.CONSUME) return 1;
    if (cands.source[i] === PerceptSource.AGENT) return 2;
    if (a === Act.APPROACH || a === Act.EXPLORE || a === Act.FOLLOW || a === Act.AVOID) return 3;
    return 4;
  };

  function flush(): void {
    if (!active) return;
    active = false;
    const cands = pCands!;
    const n = cands.n;
    if (predicted !== n) throw new Error(`thirst: ${predicted} predictions for ${n} candidates at tick ${pTick}.`);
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
      if (wi !== cands.value[i]) throw new Error(`thirst: weight ${i} is ${wi}, the choice had ${cands.value[i]} (tick ${pTick}, slot ${pSlot}).`);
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
          throw new Error(`thirst: drew act ${cands.act[chosen]} on ${cands.cue[chosen]}/${cands.ref[chosen]}, the body began ${k} on ${c}/${ref} (tick ${pTick}).`);
        }
        check.acts++;
      }
    } else check.goneSkipped++;
    if (!alive || homeCell < 0) return;

    // 3. Drinks and suckling, at any thirst.
    const p = personOf(pSlot, pId);
    const drawnKind = waterKindOf(cands, chosen);
    if (drawnKind >= 0) {
      const b = bandOf(pDrives[THIRST]);
      p.drinks[b]++;
      p.lastDrink = pTick;
      ending.set(pSlot, [pId, b]);
    } else if (cands.act[chosen] === Act.CONSUME && cands.source[chosen] === PerceptSource.AGENT) p.suckles++;
    if (pDrives[THIRST] < PRESS) return;

    // 4. A thirsty choice.
    const s = spellOf(pSlot, pId);
    s.n++;
    s.dark += pDark;
    if (pSeen < Infinity) {
      s.seen++;
      if (pSeen < s.seenAt) s.seenAt = pSeen;
    }
    let bw = -1;
    let pd = 0;
    const had = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const k = waterKindOf(cands, i);
      if (k < 0) continue;
      had[k] = 1;
      pd += w[i] / sum;
      if (bw < 0 || V[i] > V[bw]) bw = i;
    }
    if (bw < 0) return;
    for (let k = 0; k < 3; k++) s.kinds[k] += had[k];
    s.withWater++;
    s.pDrink += pd;
    if (drawnKind >= 0) s.drawn[drawnKind]++;
    for (let ch = 0; ch < CHANNELS; ch++) s.pred[ch] += preds[bw * (CHANNELS + 2) + ch];
    s.base += base[bw];
    s.bonus += weight * spread[bw];
    s.innate += cands.innate[bw];
    s.total += V[bw];
    s.winTotal += V[chosen];
    if (drawnKind < 0) s.winners[winnerOf(cands, chosen)]++;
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
      const e = ending.get(slot);
      if (e !== undefined) {
        ending.delete(slot);
        const p = people.get(e[0]);
        if (p !== undefined && agents.id.data[slot] === e[0]) {
          p.dThirst[e[1]] += drives[offset + THIRST] - col<Float32Array>(ACT_COLUMNS.actDrives.name)[slot * CHANNELS + THIRST];
          p.ended[e[1]]++;
        }
      }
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
      pDark = look.lightLevel < PERCEPTION.dimBelow ? 1 : 0;
      pSeen = Infinity;
      for (let i = 0; i < look.n; i++) if (isWater(look.cue[i]) && look.dist[i] < pSeen) pSeen = look.dist[i];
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
      if (predicted >= MOST) throw new Error('thirst: more predictions than room');
      const o = predicted * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) preds[o + q] = out[q];
      predicted++;
    };
    return own;
  }

  function start(cell: number, lessons: (id: number) => number, gifts: (id: number) => number): void {
    homeCell = cell;
    lessonsOf = lessons;
    giftsOf = gifts;
    x0 = (cell % W) * CS;
    x1 = x0 + CS;
    y0 = Math.floor(cell / W) * CS;
    y1 = y0 + CS;
    tallyWas.set(tally);
  }

  /** After every step of the mind system: the last choice, then every person as the last tick left it. */
  function after(): void {
    flush();
    if (homeCell < 0) return;
    intero.refresh();
    const alive = agents.alive.data;
    const ids = agents.id.data;
    const sex = col<Uint8Array>(BODY_COLUMNS.sex.name);
    const carried = col<Uint32Array>('carriedBy');
    const x = col<Float64Array>('x');
    const y = col<Float64Array>('y');
    for (let s = 0; s < agents.highWater; s++) {
      if (alive[s] !== 1 || sex[s] === 0) continue;
      const id = ids[s];
      const p = personOf(s, id);
      p.ticks++;
      const c = carried[s] !== 0 ? 1 : 0;
      p.carried += c;
      // What the net has given this person since the year's record was cleared (watch.ts clears it each year).
      const g = giftsOf(id);
      p.netKg += g >= p.netLast ? g - p.netLast : g;
      p.netLast = g;
      intero.read(s, dr, 0);
      const t = dr[THIRST];
      if (t >= HELD) p.t60++;
      if (t < PRESS) {
        close(id, 'eased');
        continue;
      }
      const h = homeM(x[s], y[s]);
      p.t33++;
      p.home33 += h;
      if (h === 0) p.in33++;
      const sp = spellOf(s, id);
      sp.ticks++;
      sp.carried += c;
      if (h < sp.homeMin) sp.homeMin = h;
    }
  }

  function result(): Record<string, unknown> {
    for (const id of [...open.keys()]) close(id, 'end');
    const r3 = (v: number) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null);
    return {
      check,
      perYear,
      perDay,
      deathFields: DEATH_F,
      deaths: deaths.map(r3),
      people: [...people.values()].map((p) => ({ ...p, age0: r3(p.age0), ageDeath: r3(p.ageDeath), home33: r3(p.home33), netKg: r3(p.netKg), netLast: undefined, key0: p.key0 === null ? null : r3(p.key0), dThirst: p.dThirst.map(r3) })),
      spells: spells.map((s) => ({ ...s, age: r3(s.age), home0: r3(s.home0), homeMin: r3(s.homeMin), seenAt: r3(s.seenAt), pDrink: r3(s.pDrink), pred: s.pred.map(r3), base: r3(s.base), bonus: r3(s.bonus), innate: r3(s.innate), total: r3(s.total), winTotal: r3(s.winTotal), key: s.key === null ? null : r3(s.key), keyDays: r3(s.keyDays) })),
    };
  }

  return { wrap, start, after, result };
}
