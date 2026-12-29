// Step 4.6c, why do people hit each other? (docs/ROADMAP.md 4.6c; preregistration.md, committed before any run.) A
// measurement: nothing in src/ changes, and nothing social is claimed.
//
// A pass-through on a mind's predictor, after experiments/P5-signal-route/route.ts: every call goes to the real memory
// unchanged, and a copy is kept of what each choice was asked and answered. At every choice it recomputes each
// candidate's value and softmax weight exactly as choose() does (src/sim/mind/choice.ts) and the draw, and stops if a
// weight differs from the choice's own or the act drawn from the act the body began. At a choice that holds a strike at
// a person it takes that strike's value apart (what it was expected to bring each drive, the risk term, the bonus for
// the untried, the pull of what was seen done) and recomputes the choice without the bonus, without the pull and
// without both on those candidates, at the same draw. At each strike begun at a person it notes who struck whom (age,
// sex, bond now, one of the three closest, what each held, asleep or not), what the striker's memory held of striking
// that person and anyone it knows, and, at the striker's next choice, what came of it. It also notes strikes begun at
// animals and every death with its cause. It draws nothing from the simulation's streams and writes nothing the
// simulation reads, so a run watched ends in the same hash as one not watched.

import { exp } from '../../src/sim/core/dmath.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { STREAM_WORDS, nextFloat } from '../../src/sim/core/rng.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { restlessWorth, unmetNeed, valueOf } from '../../src/sim/mind/choice.ts';
import type { Candidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, classWhat, cue, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';
import { keyOf } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { LEDGER, LEDGER_COLUMNS, bondAfter } from '../../src/sim/mind/ledger.ts';
import { BODY_COLUMNS, BODY_PARTS } from '../../src/sim/body/metabolism.ts';
import { OBJECT_STORE } from '../../src/sim/world/materials.ts';

/** The columns of a strike row, in order (the output carries them). */
export const ROW = [
  'tick', 'named', 'striker', 'strikerAge', 'strikerSex', 'victim', 'victimAge', 'victimSex', 'distM', 'victimAsleep', 'victimResting',
  'bond', 'closest', 'bonded', 'victimHolds', 'victimHoldsFood', 'heldMaterial', 'heldKg', 'heldEdge',
  'base', 'risk', 'spread', 'weight', 'bonus', 'pull', 'V', 'bestOtherV', 'bestOtherAct', 'bestOtherKind', 'p', 'pStrikes', 'nStrikes',
  'tried', 'variance', 'prior', 'lastUsed',
  ...Array.from({ length: CHANNELS }, (_, c) => `pred${c}`),
  ...Array.from({ length: CHANNELS }, (_, c) => `gain${c}`),
  ...Array.from({ length: CHANNELS }, (_, c) => `key${c}`),
  ...Array.from({ length: CHANNELS }, (_, c) => `drive${c}`),
  'harmFromVictim', 'harmToVictim', 'triedPersons', 'triedPain', 'triedFatigue',
  'curiosity', 'needCuriosity', 'temperature', 'learningRate',
  'drawnNoBonus', 'drawnNoPull', 'drawnNeither',
  'outTicks', 'outEnd', 'outHarm', 'outVictimAlive',
  ...Array.from({ length: CHANNELS }, (_, c) => `delta${c}`),
] as const;
const R = Object.fromEntries(ROW.map((k, i) => [k, i])) as Record<(typeof ROW)[number], number>;
const NR = ROW.length;

/** Per bin and group (0: under 15 years, 1: 15 or older), summed over choices. */
export const AGG = [
  'choices', 'withStrike', 'pStrike', 'pNoBonus', 'pNoPull', 'pNeither', 'drawn', 'drawnNoBonus', 'drawnNoPull', 'drawnNeither',
  'pUntried', 'pRegrown', 'pRecent', 'candidates', 'untried', 'regrown', 'pulled', 'pStrikeAnimal', 'drawnAnimal', 'personTicks',
] as const;
const A = Object.fromEntries(AGG.map((k, i) => [k, i])) as Record<(typeof AGG)[number], number>;
const NA = AGG.length;

export interface Instrument {
  wrap(memory: Memory): Memory;
  /** After every step of the mind system. */
  after(): void;
  result(): Record<string, unknown>;
}

/** `binTicks`: the width of a bin of the aggregates, from the tick the instrument was made at; `bins` of them. */
export function createInstrument(sim: Sim, binTicks: number, bins: number): Instrument {
  const { state, config } = sim;
  const agents = state.agents;
  const objects = state.store(OBJECT_STORE);
  const perYear = ticksPerYear(config);
  const perDay = config.time.ticksPerDay;
  const tick0 = state.tick;
  const col = <T>(name: string) => agents.column(name).data as unknown as T;
  const L = LEDGER.entries;

  const rows: number[] = [];
  const animalStrikes: number[] = []; // tick, striker id, animal kind, striker age
  const deaths: number[] = []; // tick, id, cause, age, sex, act kind, act source, act target's class kind, its class what
  const agg = new Float64Array(bins * 2 * NA);
  const check = { choices: 0, acts: 0, heardSkipped: 0, goneSkipped: 0 };
  /** Strikers waiting for their next choice: slot → [row index, striker id]. */
  const pending = new Map<number, [number, number]>();

  // ---- deaths, by cause, read from the death door's tally as each body is removed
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
    const c = col<Uint32Array>(ACT_COLUMNS.actCue.name)[slot];
    const ck = cueKind(c);
    const kind = ck === CueKind.CLASS ? classKind(cuePayload(c)) : ck === CueKind.INDIVIDUAL ? ClassKind.FIGURE : 0;
    deaths.push(
      state.tick, agents.id.data[slot], cause, ageOf(slot), col<Uint8Array>(BODY_COLUMNS.sex.name)[slot],
      col<Uint8Array>(ACT_COLUMNS.actKind.name)[slot], col<Uint8Array>(ACT_COLUMNS.actSource.name)[slot], kind,
      ck === CueKind.CLASS ? classWhat(cuePayload(c)) : -1,
    );
    pending.delete(slot);
    realRemove(slot);
  };

  function ageOf(slot: number): number {
    return (state.tick - col<Float64Array>(BODY_COLUMNS.born.name)[slot]) / perYear;
  }
  /** Agent `slot`'s ledger entry for the person with id `id`, or −1. */
  function entryOf(slot: number, id: number): number {
    const ids = col<Uint32Array>(LEDGER_COLUMNS.ledId.name);
    for (let e = slot * L; e < (slot + 1) * L; e++) if (ids[e] === id) return e;
    return -1;
  }
  function bondNow(e: number): number {
    const b = col<Float32Array>(LEDGER_COLUMNS.ledBond.name)[e];
    if (!(b > 0)) return 0;
    return bondAfter(b, state.tick - col<Uint32Array>(LEDGER_COLUMNS.ledSeenAt.name)[e], perDay);
  }
  /** Is the person with id `id` among the three agent `slot` holds the strongest bonds to now (§5.19)? And how many bonds it has. */
  function closest(slot: number, id: number): [boolean, number] {
    const ids = col<Uint32Array>(LEDGER_COLUMNS.ledId.name);
    let mine = -1;
    const bonds: number[] = [];
    for (let e = slot * L; e < (slot + 1) * L; e++) {
      if (ids[e] === 0) continue;
      const b = bondNow(e);
      if (!(b > 0)) continue;
      bonds.push(b);
      if (ids[e] === id) mine = b;
    }
    if (!(mine > 0)) return [false, bonds.length];
    bonds.sort((a, b) => b - a);
    return [mine >= bonds[Math.min(2, bonds.length - 1)], bonds.length];
  }
  function harm(slot: number, fromId: number): number {
    const e = entryOf(slot, fromId);
    return e < 0 ? 0 : col<Float32Array>(LEDGER_COLUMNS.ledHarm.name)[e];
  }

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
  let pRate = 0;
  let predicted = -1;
  const MOST = 160;
  const preds = new Float64Array(MOST * (CHANNELS + 2));
  const one = new Float64Array(CHANNELS + 2);
  const predBuf = new Float64Array(MOST * CHANNELS);
  const base = new Float64Array(MOST);
  const spread = new Float64Array(MOST);
  const V = new Float64Array(MOST);
  const V2 = new Float64Array(MOST);
  const w = new Float64Array(MOST);
  const w2 = new Float64Array(MOST);
  const isS = new Uint8Array(MOST);
  const ent = new Float64Array(2 * CHANNELS + 4);

  const isStrikePerson = (cands: Candidates, i: number) => cands.act[i] === Act.STRIKE && cands.source[i] === PerceptSource.AGENT && cands.heard[i] !== 1;
  const kindOfCue = (c: number) => {
    const ck = cueKind(c);
    return ck === CueKind.CLASS ? classKind(cuePayload(c)) : ck === CueKind.INDIVIDUAL ? ClassKind.FIGURE : 0;
  };

  /** Softmax over V (the candidates in `n`), drawn at u: [P of the strike-person candidates, 1 if one is drawn]. */
  function drawOver(vals: Float64Array, n: number, u: number): [number, number] {
    let best = -Infinity;
    for (let i = 0; i < n; i++) if (vals[i] > best) best = vals[i];
    let sum = 0;
    let pS = 0;
    for (let i = 0; i < n; i++) {
      const z = (vals[i] - best) / pTemp;
      const wi = z === 0 ? 1 : z < -37 ? 0 : exp(z);
      w2[i] = wi;
      sum += wi;
      if (isS[i]) pS += wi;
    }
    let r = u * sum;
    let chosen = n - 1;
    for (let i = 0; i < n; i++) {
      r -= w2[i];
      if (r < 0) {
        chosen = i;
        break;
      }
    }
    return [pS / sum, isS[chosen]];
  }

  function flush(): void {
    if (!active) return;
    active = false;
    const cands = pCands!;
    const n = cands.n;
    if (predicted !== n) throw new Error(`blows: ${predicted} predictions for ${n} candidates at tick ${pTick}.`);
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
    let nS = 0;
    for (let i = 0; i < n; i++) {
      let v = base[i] + weight * spread[i] + cands.innate[i];
      if (cands.act[i] === Act.EXPLORE) v += restless;
      V[i] = v;
      if (v > best) best = v;
      isS[i] = isStrikePerson(cands, i) ? 1 : 0;
      nS += isS[i];
    }
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const z = (V[i] - best) / pTemp;
      const wi = z === 0 ? 1 : z < -37 ? 0 : exp(z);
      w[i] = wi;
      sum += wi;
      if (wi !== cands.value[i]) throw new Error(`blows: weight ${i} is ${wi}, the choice had ${cands.value[i]} (tick ${pTick}, slot ${pSlot}).`);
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
          throw new Error(`blows: drew act ${cands.act[chosen]} on ${cands.cue[chosen]}/${cands.ref[chosen]}, the body began ${k} on ${c}/${ref} (tick ${pTick}).`);
        }
        check.acts++;
      }
    } else check.goneSkipped++;

    // 3. Aggregates.
    const age = alive ? ageOf(pSlot) : 99;
    const bin = Math.min(bins - 1, Math.floor((pTick - tick0) / binTicks));
    const g = (bin * 2 + (age < 15 ? 0 : 1)) * NA;
    agg[g + A.choices] += 1;
    let pAnimal = 0;
    for (let i = 0; i < n; i++) if (cands.act[i] === Act.STRIKE && cands.source[i] === PerceptSource.ANIMAL) pAnimal += w[i] / sum;
    agg[g + A.pStrikeAnimal] += pAnimal;
    if (cands.act[chosen] === Act.STRIKE && cands.source[chosen] === PerceptSource.ANIMAL) {
      agg[g + A.drawnAnimal] += 1;
      animalStrikes.push(pTick, pId, classWhat(cuePayload(cands.cue[chosen])), age);
    }
    if (nS === 0) return;
    agg[g + A.withStrike] += 1;
    let pS = 0;
    for (let i = 0; i < n; i++) {
      if (!isS[i]) continue;
      const p = w[i] / sum;
      pS += p;
      agg[g + A.candidates] += 1;
      const tried = mem!.entry(pSlot, keyOf(cands.cue[i], Act.STRIKE), ent);
      const variance = spread[i] * spread[i];
      const prior = 0.04 * pRate;
      if (!tried) {
        agg[g + A.untried] += 1;
        agg[g + A.pUntried] += p;
      } else if (variance >= 0.999 * prior) {
        agg[g + A.regrown] += 1;
        agg[g + A.pRegrown] += p;
      } else agg[g + A.pRecent] += p;
      if (cands.innate[i] > 0) agg[g + A.pulled] += 1;
    }
    agg[g + A.pStrike] += pS;
    const drawn = isS[chosen];
    agg[g + A.drawn] += drawn;
    // 4. The same choice at the same draw without the bonus, without the pull, without both, on strikes at persons.
    const counter: number[] = [];
    for (const [noBonus, noPull, pi, di] of [[1, 0, A.pNoBonus, A.drawnNoBonus], [0, 1, A.pNoPull, A.drawnNoPull], [1, 1, A.pNeither, A.drawnNeither]] as const) {
      for (let i = 0; i < n; i++) V2[i] = isS[i] ? V[i] - (noBonus ? weight * spread[i] : 0) - (noPull ? cands.innate[i] : 0) : V[i];
      const [p2, d2] = drawOver(V2, n, u);
      agg[g + pi] += p2;
      agg[g + di] += d2;
      counter.push(d2);
    }
    if (!drawn || !alive) return;

    // 5. A strike begun at a person: the row.
    const i = chosen;
    const row = new Array<number>(NR).fill(0);
    const victimId = cands.ref[i];
    const t = agents.slotOf(victimId);
    row[R.tick] = pTick;
    row[R.named] = cueKind(cands.cue[i]) === CueKind.INDIVIDUAL ? 1 : 0;
    row[R.striker] = pId;
    row[R.strikerAge] = age;
    row[R.strikerSex] = col<Uint8Array>(BODY_COLUMNS.sex.name)[pSlot];
    row[R.victim] = victimId;
    row[R.distM] = cands.dist[i];
    if (t >= 0) {
      row[R.victimAge] = ageOf(t);
      row[R.victimSex] = col<Uint8Array>(BODY_COLUMNS.sex.name)[t];
      const vk = col<Uint8Array>(ACT_COLUMNS.actKind.name)[t];
      row[R.victimAsleep] = vk === Act.SLEEP ? 1 : 0;
      row[R.victimResting] = vk === Act.REST ? 1 : 0;
      const held = col<Uint32Array>(ACT_COLUMNS.held.name);
      const material = objects.column<Uint8Array>('material').data;
      for (let h = 0; h < 2; h++) {
        const o = held[t * 2 + h] !== 0 ? objects.slotOf(held[t * 2 + h]) : -1;
        if (o < 0) continue;
        row[R.victimHolds] += 1;
        if (material[o] >= 10) row[R.victimHoldsFood] += 1;
      }
      row[R.harmToVictim] = harm(t, pId);
    } else row[R.victimAge] = -1;
    {
      const held = col<Uint32Array>(ACT_COLUMNS.held.name);
      const o = held[pSlot * 2] !== 0 ? objects.slotOf(held[pSlot * 2]) : -1;
      if (o >= 0) {
        row[R.heldMaterial] = objects.column<Uint8Array>('material').data[o];
        row[R.heldKg] = objects.column<Float32Array>('mass').data[o];
        row[R.heldEdge] = objects.column<Float32Array>('edge').data[o];
      }
    }
    const e = entryOf(pSlot, victimId);
    row[R.bond] = e >= 0 ? bondNow(e) : 0;
    const [isClosest, bonded] = closest(pSlot, victimId);
    row[R.closest] = isClosest ? 1 : 0;
    row[R.bonded] = bonded;
    row[R.harmFromVictim] = harm(pSlot, victimId);
    row[R.base] = base[i];
    row[R.risk] = -(1 - pRisk) * preds[i * (CHANNELS + 2) + CHANNELS + 1];
    row[R.spread] = spread[i];
    row[R.weight] = weight;
    row[R.bonus] = weight * spread[i];
    row[R.pull] = cands.innate[i];
    row[R.V] = V[i];
    let bo = -1;
    for (let q = 0; q < n; q++) if (!isS[q] && (bo < 0 || V[q] > V[bo])) bo = q;
    row[R.bestOtherV] = bo >= 0 ? V[bo] : -1;
    row[R.bestOtherAct] = bo >= 0 ? cands.act[bo] : -1;
    row[R.bestOtherKind] = bo >= 0 ? kindOfCue(cands.cue[bo]) : -1;
    row[R.p] = w[i] / sum;
    row[R.pStrikes] = pS;
    row[R.nStrikes] = nS;
    const tried = mem!.entry(pSlot, keyOf(cands.cue[i], Act.STRIKE), ent);
    row[R.tried] = tried ? 1 : 0;
    row[R.variance] = spread[i] * spread[i];
    row[R.prior] = 0.04 * pRate;
    row[R.lastUsed] = tried ? ent[2 * CHANNELS + 3] : -1;
    for (let ch = 0; ch < CHANNELS; ch++) {
      const p = preds[i * (CHANNELS + 2) + ch];
      row[R.pred0 + ch] = p;
      const now = pDrives[ch];
      let next = now + p;
      next = next < 0 ? 0 : next > 1 ? 1 : next;
      row[R.gain0 + ch] = now * now - next * next;
      row[R.key0 + ch] = tried ? ent[ch] + ent[CHANNELS + ch] : 0;
      row[R.drive0 + ch] = now;
    }
    // What its memory holds of striking each person it knows.
    {
      const ids = col<Uint32Array>(LEDGER_COLUMNS.ledId.name);
      let nT = 0;
      let pain = 0;
      let tired = 0;
      for (let q = pSlot * L; q < (pSlot + 1) * L; q++) {
        if (ids[q] === 0) continue;
        if (!mem!.entry(pSlot, keyOf(cue(CueKind.INDIVIDUAL, ids[q]), Act.STRIKE), ent)) continue;
        nT++;
        pain += ent[Channel.PAIN] + ent[CHANNELS + Channel.PAIN];
        tired += ent[Channel.FATIGUE] + ent[CHANNELS + Channel.FATIGUE];
      }
      row[R.triedPersons] = nT;
      row[R.triedPain] = nT > 0 ? pain / nT : 0;
      row[R.triedFatigue] = nT > 0 ? tired / nT : 0;
    }
    row[R.curiosity] = pCur;
    row[R.needCuriosity] = pNeedCur;
    row[R.temperature] = pTemp;
    row[R.learningRate] = pRate;
    row[R.drawnNoBonus] = counter[0];
    row[R.drawnNoPull] = counter[1];
    row[R.drawnNeither] = counter[2];
    row[R.outTicks] = -1;
    pending.set(pSlot, [rows.length / NR, pId]);
    for (const x of row) rows.push(x);
  }

  /** What came of a strike, at the striker's next choice. */
  function outcome(slot: number, drives: Float64Array, offset: number): void {
    const p = pending.get(slot);
    if (p === undefined) return;
    pending.delete(slot);
    const [r, id] = p;
    if (agents.id.data[slot] !== id) return;
    const o = r * NR;
    rows[o + R.outTicks] = state.tick - rows[o + R.tick];
    rows[o + R.outEnd] = col<Uint8Array>(ACT_COLUMNS.actEnd.name)[slot] + (col<Uint8Array>(ACT_COLUMNS.actKind.name)[slot] === Act.STRIKE ? 0 : 10);
    const t = agents.slotOf(rows[o + R.victim]);
    rows[o + R.outVictimAlive] = t >= 0 ? 1 : 0;
    rows[o + R.outHarm] = t >= 0 ? harm(t, id) - rows[o + R.harmToVictim] : -1;
    const began = col<Float32Array>(ACT_COLUMNS.actDrives.name);
    for (let ch = 0; ch < CHANNELS; ch++) rows[o + R.delta0 + ch] = drives[offset + ch] - began[slot * CHANNELS + ch];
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
      outcome(slot, drives, offset);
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
      pRate = d.learningRate;
      const rng = col<Uint32Array>('rng');
      for (let q = 0; q < STREAM_WORDS; q++) pRng[q] = rng[slot * STREAM_WORDS + q];
      predicted = 0;
    };
    own.predict = (c: number, act: number, distM: number, out: Float64Array, there?: number, credence?: number) => {
      inner.predict(c, act, distM, out, there, credence);
      if (!active || predicted < 0) return;
      if (predicted >= MOST) throw new Error('blows: more predictions than room');
      const o = predicted * (CHANNELS + 2);
      for (let q = 0; q < CHANNELS + 2; q++) preds[o + q] = out[q];
      predicted++;
    };
    return own;
  }

  /** After every step of the mind system: the last choice, then the living counted by bin and group. */
  function after(): void {
    flush();
    const bin = Math.min(bins - 1, Math.floor((state.tick - tick0) / binTicks));
    const alive = agents.alive.data;
    const born = col<Float64Array>(BODY_COLUMNS.born.name);
    const sex = col<Uint8Array>(BODY_COLUMNS.sex.name);
    for (let s = 0; s < agents.highWater; s++) {
      if (alive[s] !== 1 || sex[s] === 0) continue;
      const young = (state.tick - born[s]) / perYear < 15;
      agg[(bin * 2 + (young ? 0 : 1)) * NA + A.personTicks] += 1;
    }
  }

  return {
    wrap,
    after,
    result: () => {
      flush();
      return {
        check,
        fields: ROW,
        rows: rows.map((x) => (Number.isInteger(x) ? x : Number(x.toPrecision(6)))),
        aggFields: AGG,
        agg: Array.from(agg, (x) => Number(x.toPrecision(8))),
        bins,
        binTicks,
        tick0,
        perDay,
        perYear,
        animalStrikes,
        deathFields: ['tick', 'id', 'cause', 'age', 'sex', 'actKind', 'actSource', 'targetKind', 'targetWhat'],
        deaths: deaths.map((x) => (Number.isInteger(x) ? x : Number(x.toPrecision(6)))),
      };
    },
  };
}
