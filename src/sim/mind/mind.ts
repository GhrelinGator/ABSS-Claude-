// The mind system (docs/DESIGN.md §4.7.2, §4.9.4): each tick, first every agent that must choose looks
// and chooses, reading the state as the tick began (§1.6); then every agent's act runs, in an order
// drawn afresh each tick, so no agent has a standing first claim on what is left in a cell.

import type { Sink, Source } from '../core/codec.ts';
import { defineSystem } from '../core/registry.ts';
import type { SystemDef } from '../core/registry.ts';
import { STREAM_WORDS, StreamDomain, globalStreamOffset, nextInt } from '../core/rng.ts';
import type { Sim, SimState, StatePart } from '../sim.ts';
import { Sex, BODY_COLUMNS } from '../body/metabolism.ts';
import { GENETICS_COLUMNS } from '../body/genetics.ts';
import { REPRODUCTION, REPRODUCTION_COLUMNS } from '../body/reproduction.ts';
import { ticksPerYear } from '../core/clock.ts';
import { LIFECOURSE, bodyYears, clockFactorOf } from '../body/lifecourse.ts';
import { SLEEP, SLEEP_COLUMNS } from '../body/sleep.ts';
import { OBJECT_STORE } from '../world/materials.ts';
import { ACTS, ACT_COLUMNS, ACT_TALLY_PART, Act, ActEnd, ActTally, PERSON_PLACE, PLACE_TARGET, createActs, declareActs } from './acts.ts';
import { CHOICE, Candidates, DEFAULT_CHOICE_DIALS, PREDICTION_LENGTH, choose, gatherCandidates, interrupts } from './choice.ts';
import { BLANK_PREDICTOR } from './choice.ts';
import type { Predictor } from './choice.ts';
import { ClassKind, CueKind, SELF_CUE, classKind, cue, cueKind, cuePayload, showsFood } from './cues.ts';
import { CHANNELS, Channel, createInteroception } from './interoception.ts';
import { Looks, PerceptSource, Percepts, createPerception, declarePerception, placeColumnsOf, placeIndex, touchClass } from './perception.ts';
import { createMemory, declareMemory, keyOf } from './memory.ts';
import { LEDGER, createLedger, declareLedger } from './ledger.ts';
import type { Ledger, LedgerOptions } from './ledger.ts';
import { createCopying, declareCopying } from './copying.ts';
import type { CopyingOptions } from './copying.ts';
import { CREDENCE, createSignals, credence, declareSignals, heardOfIn } from './signals.ts';
import { MIND_DIAL_DEFAULTS } from './dials.ts';
import type { SignalOptions } from './signals.ts';

/**
 * Whether mate is offered (§5.13.6); false is the null model for mating's description. `otherSex` false leaves
 * out the other-sex dial's term (§5.16.3), its null model. Both default true.
 */
export interface MatingOptions {
  mating?: boolean;
  otherSex?: boolean;
}

/**
 * Whether a young body may suckle at a person and a small person be lifted and carried (§5.15.3); both false
 * is the null model for their description. `sucklingPull` false leaves out a young body's pull toward suckling
 * at a body it lies against (§5.17.3); with the ledger's `birthBond` false, the null model for §5.17. Default true.
 */
export interface RearingActsOptions {
  suckling?: boolean;
  carrying?: boolean;
  sucklingPull?: boolean;
}

/**
 * Whether "go there" offers the spot where each of the persons perceived most recently was last perceived (§5.18.2);
 * false is the null model for §5.18 (§5.18.6). Default true.
 */
export interface LastSeenOptions {
  lastSeen?: boolean;
}

/**
 * Whether an edge that cuts meat from a carcass cuts its skin away as a hide (§2.15, side item 26); false is its null
 * model (the skin stays on the carcass, read by nothing). Default true.
 */
export interface HidesOptions {
  hides?: boolean;
}

/**
 * Whether a thirsty body is drawn to the water at hand and a hungry one to the food in sight at hand (§4.21); false is
 * its null model. Default true.
 */
export interface SwallowingOptions {
  swallowingPull?: boolean;
}

/**
 * How the mind system is built: `copying` false (§5.11.6), `separation` false (§5.12.6), `closest` false (§5.19.4), `mating` false
 * (§5.13.6), `vicarious` false (§5.14.7), `suckling` and `carrying` false (§5.15.3), `otherSex` false
 * (§5.16.3), `sucklingPull` and `birthBond` false (§5.17.3), `signals`, `coining` and `transmission` false
 * (§6.8.11), `lastSeen` false (§5.18.6), `hides` false (§2.15) and `swallowingPull` false (§4.21.4) are null models.
 */
export type MindOptions = CopyingOptions & LedgerOptions & MatingOptions & RearingActsOptions & SignalOptions & LastSeenOptions & HidesOptions & SwallowingOptions;

export const MIND_PARTS = { acts: ACT_TALLY_PART } as const;

function actTally(): StatePart {
  const counts = new Float64Array(ActTally.LENGTH);
  return {
    name: MIND_PARTS.acts,
    holdsLearned: false,
    readings: () => counts,
    write(sink: Sink) {
      sink.array(counts);
    },
    read(source: Source) {
      const saved = source.array('f64');
      if (saved.length !== counts.length) throw new Error(`${MIND_PARTS.acts}: snapshot has the wrong length.`);
      counts.set(saved);
    },
  };
}

/**
 * coRearedMateAversion (§5.13.5): for agent `slot` with the dial at `dial` and its mating channel at `m`, mate
 * on a person it names and its ledger marks co-reared is worth max(0, dial) × m² less (the candidate's innate
 * term). A shape names no one; every other candidate keeps its innate 0.
 */
export function mateAversion(ledger: Ledger, slot: number, cands: Candidates, dial: number, m: number): void {
  if (!(dial > 0) || !(m > 0)) return;
  for (let i = 0; i < cands.n; i++) {
    if (cands.act[i] !== Act.MATE || cueKind(cands.cue[i]) !== CueKind.INDIVIDUAL) continue;
    const e = ledger.find(slot, cands.ref[i]);
    if (e >= 0 && ledger.coReared(slot, e)) cands.innate[i] = -dial * m * m;
  }
}

/**
 * otherSexBias (§5.16.2): for a chooser whose own body is female when `female`, with the dial at `dial` and its
 * mating channel at `m`, mate on a person the look names and shows as the other sex gains max(0, dial) × m² on
 * the candidate's innate term (added to whatever the aversion set). A shape shows no sex; mate on a person of the
 * chooser's own sex, and every other candidate, gains nothing.
 */
export function otherSexTerm(look: Percepts, female: boolean, cands: Candidates, dial: number, m: number): void {
  if (!(dial > 0) || !(m > 0)) return;
  const gain = dial * m * m;
  for (let i = 0; i < cands.n; i++) {
    if (cands.act[i] !== Act.MATE || cueKind(cands.cue[i]) !== CueKind.INDIVIDUAL) continue;
    const who = cands.ref[i];
    for (let j = 0; j < look.n; j++) {
      if (look.source[j] !== PerceptSource.AGENT || look.ref[j] !== who || cueKind(look.cue[j]) !== CueKind.INDIVIDUAL) continue;
      if (((look.looks[j] & Looks.FEMALE) !== 0) !== female) cands.innate[i] += gain;
      break;
    }
  }
}

/**
 * sucklingPull (§5.17.1): for a chooser under weaning age with the dial at `dial` and the more pressing of its
 * hunger and thirst at `u`, consume on a person within 0.4 m (a body it lies against, or the one carrying it)
 * gains max(0, dial) × u² on the candidate's innate term. Consume on a person farther off, and every other
 * candidate, gains nothing; consume on a person is offered only to a body under weaning age (§5.15.1).
 */
export function sucklingTerm(cands: Candidates, dial: number, u: number): void {
  if (!(dial > 0) || !(u > 0)) return;
  const gain = dial * u * u;
  for (let i = 0; i < cands.n; i++) {
    if (cands.act[i] === Act.CONSUME && cands.source[i] === PerceptSource.AGENT && cands.dist[i] <= ACTS.touchM) cands.innate[i] += gain;
  }
}

/**
 * swallowingPull (§4.21.2): for a chooser with the dial at `dial`, its hunger at `hunger` and its thirst at `thirst`,
 * consume within reach (2 m, §4.9.3) gains max(0, dial) × need² on the candidate's innate term: on water the need is
 * thirst, on food in sight (a plant bearing, a carcass, a portion lying or held) hunger. A plant that shows no food, a person, what is
 * farther off, what is remembered or heard of (it carries the place it is at), and every other candidate, gains nothing.
 */
export function swallowingTerm(cands: Candidates, dial: number, hunger: number, thirst: number): void {
  if (!(dial > 0) || !(hunger > 0 || thirst > 0)) return;
  const wet = thirst > 0 ? dial * thirst * thirst : 0;
  const solid = hunger > 0 ? dial * hunger * hunger : 0;
  for (let i = 0; i < cands.n; i++) {
    if (cands.act[i] !== Act.CONSUME || cands.place[i] !== 0 || !(cands.dist[i] <= ACTS.reachM)) continue;
    const c = cands.cue[i];
    if (cueKind(c) !== CueKind.CLASS || cands.source[i] === PerceptSource.AGENT) continue;
    const thing = cuePayload(c);
    if (classKind(thing) === ClassKind.WATER) cands.innate[i] += wet;
    else if (showsFood(thing)) cands.innate[i] += solid;
  }
}

/** Does this look see a person within 0.4 m: a body the looker lies against, or the one carrying it (§4.21.2 item 4)? */
export function againstSomeone(look: Percepts): boolean {
  for (let i = 0; i < look.n; i++) if (look.source[i] === PerceptSource.AGENT && look.dist[i] <= ACTS.touchM) return true;
  return false;
}

/**
 * disclosureTendency (§6.8.9): for agent `slot` (id `me`) with the dial at `dial` and softmax temperature `temperature`,
 * a signal at a person the look names and sees attending the chooser gains max(0, dial) × the chooser's bond to that
 * person now × the temperature on its innate term, so the dial × the bond is added to its log-odds against every other
 * candidate. A person the ledger does not hold, or not seen attending, gains nothing; so does every other candidate.
 * Returns how many candidates gained.
 */
export function disclosureTerm(ledger: Ledger, slot: number, me: number, look: Percepts, cands: Candidates, dial: number, temperature: number): number {
  if (!(dial > 0)) return 0;
  const atMe = cue(CueKind.INDIVIDUAL, me);
  let gained = 0;
  for (let i = 0; i < cands.n; i++) {
    if (cands.act[i] !== Act.SIGNAL) continue;
    const who = cands.ref[i];
    for (let j = 0; j < look.n; j++) {
      if (look.source[j] !== PerceptSource.AGENT || look.ref[j] !== who || cueKind(look.cue[j]) !== CueKind.INDIVIDUAL) continue;
      if (look.doing[j] === Act.ATTEND && look.doingOn[j] === atMe) {
        const e = ledger.find(slot, who);
        const b = e >= 0 ? ledger.bond(slot, e) : 0;
        if (b > 0) {
          cands.innate[i] += dial * b * temperature;
          gained++;
        }
      }
      break;
    }
  }
  return gained;
}

/**
 * "Go there" for persons (§5.18.2, §5.18.3): for agent `slot` standing at (`x`, `y`), the spots where the persons its
 * ledger holds and `look` does not name were last perceived, the `LEDGER.recalled` most recent farther than reach, each
 * added to `cands` as approach on the person's individual cue, target kind `PERSON_PLACE`, reference the person's id,
 * at the spot, with the spot's 400 m place (`columns` from `placeColumnsOf`) as where it is valued. `spots` is room for
 * 3 × `LEDGER.recalled` numbers. Returns how many were added.
 */
export function spotCandidates(ledger: Ledger, slot: number, look: Percepts, x: number, y: number, columns: number, cands: Candidates, spots: Float64Array): number {
  const n = ledger.recent(slot, look, x, y, ACTS.reachM, spots);
  let added = 0;
  for (let q = 0; q < n; q++) {
    const id = spots[q * 3];
    const sx = spots[q * 3 + 1];
    const sy = spots[q * 3 + 2];
    const dx = sx - x;
    const dy = sy - y;
    const n0 = cands.n;
    cands.add(Act.APPROACH, cue(CueKind.INDIVIDUAL, id), PERSON_PLACE, id, sx, sy, Math.sqrt(dx * dx + dy * dy), cue(CueKind.PLACE, placeIndex(sx, sy, columns)));
    if (cands.n > n0) added++;
  }
  return added;
}

/** How a walk to where a person was last perceived ended, as the next look checks it (§5.18.4). */
export const SpotCheck = { NONE: 0, FOUND: 1, MISSED: 2, FAILED: 3 } as const;

/**
 * Agent `slot`'s walk to where the person with id `id` was last perceived ended `how` (an `ActEnd`), and `look` is the
 * look that follows (§5.18.4): done and the look names the person, FOUND; done and it does not, MISSED, and failed,
 * FAILED, both forgetting the spot; still going (out of time or interrupted), NONE, the spot kept.
 */
export function spotCheck(ledger: Ledger, slot: number, look: Percepts, how: number, id: number): number {
  if (how !== ActEnd.DONE && how !== ActEnd.FAILED) return SpotCheck.NONE;
  if (how === ActEnd.DONE) {
    for (let j = 0; j < look.n; j++) {
      if (look.source[j] === PerceptSource.AGENT && cueKind(look.cue[j]) === CueKind.INDIVIDUAL && look.ref[j] === id) return SpotCheck.FOUND;
    }
  }
  ledger.forgetSpot(slot, id);
  return how === ActEnd.DONE ? SpotCheck.MISSED : SpotCheck.FAILED;
}

/**
 * Build the mind system with a given predictor factory: memory in the real pipeline (`mind` below), the
 * blank predictor for the random-policy baseline (`blankMind`), or a stand-in in tests. `options.copying`
 * false leaves out practice by watching (§5.11.6), the null model for copying; `options.separation` false
 * keeps every bond and feels nothing (§5.12.6), the null model for the separation drive; `options.vicarious`
 * false leaves out injuries seen and pulls (§5.14.7).
 */
export function mindSystem(makePredictor: (sim: Sim) => Predictor, options: MindOptions = {}): SystemDef {
  // ALIBI: an animal that feels its body, sees around it and does one thing at a time, chosen among what
  // it can do to what it sees, needs no other animal to do so (§4.7, §4.9).
  return defineSystem({
    name: 'mind',
    declare(state: SimState) {
      declarePerception(state);
      declareActs(state);
      declareMemory(state);
      declareLedger(state);
      declareCopying(state);
      declareSignals(state);
      state.addPart(actTally());
    },
    create(sim: Sim) {
      const { config, state } = sim;
      const agents = state.agents;
      const objects = state.store(OBJECT_STORE);
      const tallyPart = state.parts.find((p) => p.name === MIND_PARTS.acts);
      if (!tallyPart || !tallyPart.readings) throw new Error('mind: its tally is missing.');
      const tally = tallyPart.readings() as Float64Array;
      const perception = createPerception(sim);
      const intero = createInteroception(sim);
      // Who it has perceived and what passed between them (§5.10), and its bonds to them (§5.12): written by
      // looks, gives and blows; the separation drive is worked out from it at each look (§5.12.4).
      const ledger = createLedger(sim, options);
      const acts = createActs(sim, perception, tally, ledger, options.hides !== false);
      // What it watched while attending a person adds to its own skill (§5.11); an injury seen to appear is
      // learned as pain, and what was seen done pulls toward the same act (§5.14).
      const copying = createCopying(sim, ledger, tally, options);
      const predictor = makePredictor(sim);
      // Signals (§6.8): offered when there is something to say, and decoded at the listener's next look, unless left
      // out; the columns are there either way.
      const signalling = options.signals !== false;
      const signals = createSignals(sim, tally, options);
      // What is decoded of an absent place enters place memory as a thing heard of (§6.8.7), unless left out; how
      // far a teller is credited (§6.8.8) and the pull to signal at those watching (§6.8.9) read the genome.
      const transmitting = signalling && options.transmission !== false && predictor.hear !== undefined && predictor.tellCount !== undefined;
      const heardOf = new Uint32Array(3);
      const reliabilityName = GENETICS_COLUMNS.reliabilityBias.name;
      const disclosureName = GENETICS_COLUMNS.disclosureTendency.name;
      const recallEpisode = predictor.recallEpisode ? predictor.recallEpisode.bind(predictor) : undefined;
      const hearingContext = predictor.hearingContext ? predictor.hearingContext.bind(predictor) : undefined;
      const rateOf = (slot: number) => (predictor.learningRateOf ? predictor.learningRateOf(slot) : MIND_DIAL_DEFAULTS.learningRate);
      const ticksPerHour = Math.max(1, Math.round(config.time.ticksPerDay / 24));
      const look = new Percepts();
      const cands = new Candidates();
      const order = new Int32Array(Percepts.CAPACITY);
      const drives = new Float64Array(CHANNELS);
      const prediction = new Float64Array(PREDICTION_LENGTH);
      const heldIds = new Float64Array(2);
      const heldCues = new Uint32Array(2);
      let shuffle = new Int32Array(64);
      const resolve = globalStreamOffset(StreamDomain.RESOLVE);
      let pressure: Float64Array | null = null;
      // A sleep begun past the limit carries this as its reference (§4.15.6).
      const UNREFUSED = 1;
      // Mate (§5.13): offered to bodies 18 or older when the pipeline keeps reproduction (its door and the
      // mating channel), unless left out; the aversion read from the genome when there is one.
      const mating = options.mating !== false && agents.hasColumn(REPRODUCTION_COLUMNS.matingPressure.name);
      const perYear = ticksPerYear(config);
      const aversionName = GENETICS_COLUMNS.coRearedMateAversion.name;
      // The other-sex dial's term (§5.16), unless left out; read from the genome when there is one.
      const otherSex = mating && options.otherSex !== false;
      const otherSexName = GENETICS_COLUMNS.otherSexBias.name;
      // Suckling and carrying (§5.15): offered unless left out.
      const suckling = options.suckling !== false;
      const carrying = options.carrying !== false;
      // A young body's pull toward suckling at a body it lies against (§5.17.1), unless left out; read from the genome.
      const pull = suckling && options.sucklingPull !== false;
      const pullName = GENETICS_COLUMNS.sucklingPull.name;
      const infantClock = clockFactorOf(config);
      // A thirsty body's pull to the water at hand, and a hungry one's to food (§4.21), unless left out; read from the genome.
      const swallowing = options.swallowingPull !== false;
      const swallowingName = GENETICS_COLUMNS.swallowingPull.name;
      // Where persons not in sight were last perceived (§5.18): offered by "go there", unless left out.
      const lastSeen = options.lastSeen !== false;
      const placeColumns = placeColumnsOf(config);
      const spots = new Float64Array(3 * LEDGER.recalled);
      let posX = agents.column<Float64Array>('x').data;
      let posY = agents.column<Float64Array>('y').data;
      let actKindOf = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      let actEndOf = agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data;
      let actSourceOf = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
      let actRefOf = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;

      /** Is agent `slot`'s own body old enough to mate (§5.13.4)? */
      function grown(slot: number): boolean {
        return (state.tick - agents.column<Float64Array>(BODY_COLUMNS.born.name).data[slot]) / perYear >= REPRODUCTION.matingFromYears;
      }

      /** Is agent `slot`'s own body under weaning age (§5.15.1)? */
      function young(slot: number): boolean {
        const age = (state.tick - agents.column<Float64Array>(BODY_COLUMNS.born.name).data[slot]) / perYear;
        return bodyYears(age, infantClock) < LIFECOURSE.infantClockEndsYears;
      }

      function averse(slot: number): void {
        if (!agents.hasColumn(aversionName)) return;
        mateAversion(ledger, slot, cands, agents.column<Float64Array>(aversionName).data[slot], drives[Channel.MATING]);
      }

      function drawn(slot: number): void {
        if (!agents.hasColumn(otherSexName)) return;
        const female = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data[slot] === Sex.FEMALE;
        otherSexTerm(look, female, cands, agents.column<Float64Array>(otherSexName).data[slot], drives[Channel.MATING]);
      }

      function pulled(slot: number): void {
        if (!agents.hasColumn(pullName)) return;
        const h = drives[Channel.HUNGER];
        const t = drives[Channel.THIRST];
        sucklingTerm(cands, agents.column<Float64Array>(pullName).data[slot], h > t ? h : t);
      }

      function swallows(slot: number): void {
        if (!agents.hasColumn(swallowingName)) return;
        swallowingTerm(cands, agents.column<Float64Array>(swallowingName).data[slot], drives[Channel.HUNGER], drives[Channel.THIRST]);
      }

      /** Agent `slot`'s credence in what the person with id `teller` (0: no one known) told it, the `count`th to tell it (§6.8.8). */
      function credenceOf(slot: number, teller: number, count: number): number {
        const e = teller !== 0 ? ledger.find(slot, teller) : -1;
        const r = e >= 0 ? ledger.reliability(slot, e) : 1;
        const others = count - 1 < CREDENCE.othersMost ? count - 1 : CREDENCE.othersMost;
        const rb = agents.hasColumn(reliabilityName) ? agents.column<Float64Array>(reliabilityName).data[slot] : MIND_DIAL_DEFAULTS.reliabilityBias;
        return credence(r, rb, copying.modelWeight(slot, e, others));
      }

      /** What agent `slot` just decoded, if it names an absent place, a class and an act, enters place memory (§6.8.7). */
      function transmit(slot: number): void {
        if (!heardOfIn(signals.decoded, look.place, heardOf)) return;
        const place = cuePayload(heardOf[0]);
        const key = keyOf(heardOf[1], heardOf[2]);
        const teller = signals.decoded.from;
        const count = predictor.tellCount!(slot, place, key, teller);
        predictor.hear!(slot, place, key, teller, count, credenceOf(slot, teller, count), state.tick);
      }

      function disclosed(slot: number, temperature: number): void {
        if (!agents.hasColumn(disclosureName)) return;
        tally[ActTally.DISCLOSED] += disclosureTerm(ledger, slot, agents.id.data[slot], look, cands, agents.column<Float64Array>(disclosureName).data[slot], temperature);
      }

      function offerSpots(slot: number): void {
        tally[ActTally.PERSON_OFFERED] += spotCandidates(ledger, slot, look, posX[slot], posY[slot], placeColumns, cands, spots);
      }

      function checkSpot(slot: number): void {
        if (actKindOf[slot] !== Act.APPROACH || actSourceOf[slot] !== PERSON_PLACE) return;
        const r = spotCheck(ledger, slot, look, actEndOf[slot], actRefOf[slot]);
        if (r === SpotCheck.FOUND) tally[ActTally.PERSON_FOUND] += 1;
        else if (r === SpotCheck.MISSED) tally[ActTally.PERSON_MISSED] += 1;
        else if (r === SpotCheck.FAILED) tally[ActTally.PERSON_FAILED] += 1;
      }

      function heldCuesOf(slot: number): number {
        const n = acts.heldBy(slot, heldIds);
        const material = objects.column<Uint8Array>('material').data;
        const edge = objects.column<Float32Array>('edge').data;
        const length = objects.column<Float32Array>('length').data;
        for (let h = 0; h < n; h++) {
          const o = objects.slotOf(heldIds[h]);
          const c = touchClass(material[o], edge[o], length[o]);
          heldCues[h] = c >= 0 ? cue(CueKind.CLASS, c) : SELF_CUE;
        }
        return n;
      }

      /** Is agent `slot` past the sleep pressure at which sleep cannot be refused (§4.15.6)? */
      function mustSleep(slot: number): boolean {
        return pressure !== null && pressure[slot] >= SLEEP.mustSleepAt;
      }

      function decide(slot: number): void {
        perception.perceive(slot, look);
        ledger.look(slot, look);
        // Separation is felt at looks and holds between them (§5.12.4).
        drives[Channel.SEPARATION] = ledger.felt(slot, look);
        copying.watched(slot, look, predictor);
        // What the hands hold is felt with every look (§4.16.1).
        look.touchN = acts.touchOf(slot, look.touch);
        // The act that just ended is learned from before the next is chosen (§4.10.2).
        if (predictor.learn) predictor.learn(slot, look, drives, 0, intero.gutPain(slot));
        // A walk to a thing heard of, checked at this look, counts for or against its teller (§6.8.7, §6.8.8).
        const check = predictor.heardCheck;
        if (check !== undefined && check[0] >= 0) ledger.checked(slot, check[1], check[0] === 1);
        // A walk to where a person was last perceived, checked at this look (§5.18.4).
        if (lastSeen) checkSpot(slot);
        // A message waiting is decoded at the look, before anything is chosen, and forgotten (§6.8.6); an absent place
        // it names with a class and an act is a thing heard of (§6.8.7).
        if (signalling && signals.decode(slot, look, state.tick, hearingContext, rateOf(slot)) && transmitting) transmit(slot);
        if (mustSleep(slot)) {
          // Not a choice: the body sleeps, and the act is marked as a sleep it could not refuse (ref 1).
          acts.begin(slot, Act.SLEEP, SELF_CUE, 0, UNREFUSED, 0, 0, drives, 0);
          tally[ActTally.SLEEPS_UNREFUSED] += 1;
          return;
        }
        const heldN = heldCuesOf(slot);
        const carried = acts.carryingOf(slot);
        const lifts = carrying && carried === 0 && acts.carriedByOf(slot) === 0;
        const nursling = young(slot);
        const suckles = suckling && nursling;
        // Something to say: its record of most worth in about the last day (§6.8.3).
        const says = signalling && signals.draft(slot, recallEpisode);
        gatherCandidates(look, heldIds, heldCues, heldN, order, cands, mating && grown(slot), suckles, lifts, carried, says);
        if (predictor.recall) predictor.recall(slot, look, cands, drives, 0);
        // And where persons not in sight were last perceived (§5.18.2).
        if (lastSeen) offerSpots(slot);
        if (mating) averse(slot);
        if (otherSex) drawn(slot);
        if (pull && suckles) pulled(slot);
        // What is at a young body's mouth when it lies against someone is that body (§5.17.1), not the ground (§4.21.2).
        if (swallowing && !(nursling && againstSomeone(look))) swallows(slot);
        predictor.begin(slot, look);
        const dials = predictor.dials ?? DEFAULT_CHOICE_DIALS;
        // What it saw others do pulls toward the same acts (§5.14.4).
        copying.pull(slot, cands, dials.explorationTemperature);
        // A signal at a person watching it gains by the bond (§6.8.9).
        if (says) disclosed(slot, dials.explorationTemperature);
        const rng = agents.column<Uint32Array>('rng').data;
        const i = choose(cands, predictor, drives, 0, prediction, rng, slot * STREAM_WORDS, dials);
        if (cands.heard[i] === 1) {
          // A thing heard of: a walk to the place it was heard of, to see (§6.8.7).
          acts.begin(slot, Act.APPROACH, cands.place[i], PLACE_TARGET, cands.ref[i], cands.x[i], cands.y[i], drives, 0);
          tally[ActTally.HEARD_GONE] += 1;
          tally[ActTally.DECISIONS] += 1;
          return;
        }
        // What the person to be attended looks like now, to tell an injury that appears while it is watched (§5.14.2).
        if (cands.act[i] === Act.ATTEND) copying.began(slot, look, cands.ref[i]);
        // The message is fixed as the signal begins (§6.8.1), from the look it was chosen by.
        if (cands.act[i] === Act.SIGNAL) signals.commit(slot, look, state.tick);
        // A walk to where a person was last perceived (§5.18.4).
        if (cands.source[i] === PERSON_PLACE) tally[ActTally.PERSON_GONE] += 1;
        acts.begin(slot, cands.act[i], cands.cue[i], cands.source[i], cands.ref[i], cands.x[i], cands.y[i], drives, 0, cands.hand[i]);
        tally[ActTally.DECISIONS] += 1;
      }

      return () => {
        const tick = state.tick;
        intero.refresh();
        acts.refresh();
        ledger.refresh();
        copying.refresh();
        signals.refresh();
        if (predictor.refresh) predictor.refresh();
        const alive = agents.alive.data;
        const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
        const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
        const end = agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data;
        const started = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
        const before = agents.column<Float32Array>(ACT_COLUMNS.actDrives.name).data;
        const refOf = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
        pressure = agents.hasColumn(SLEEP_COLUMNS.sleepPressure.name) ? agents.column<Float64Array>(SLEEP_COLUMNS.sleepPressure.name).data : null;
        posX = agents.column<Float64Array>('x').data;
        posY = agents.column<Float64Array>('y').data;
        actKindOf = kind;
        actEndOf = end;
        actSourceOf = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
        actRefOf = refOf;

        // What a dead body held drops where it lay; a dead body's burden is set down, and no one carries the dead (§5.15.2).
        if (objects.count > 0) {
          const holder = objects.column<Uint32Array>('holder').data;
          for (let o = 0; o < objects.highWater; o++) {
            if (objects.alive.data[o] === 1 && holder[o] !== 0 && agents.slotOf(holder[o]) < 0) holder[o] = 0;
          }
        }
        acts.settleCarrying();

        // 1. Decide, from the state as the tick began.
        const onTheHour = tick % ticksPerHour === 0;
        let n = 0;
        for (let slot = 0; slot < agents.highWater; slot++) {
          if (alive[slot] !== 1 || sex[slot] === Sex.NONE) continue;
          if (n === shuffle.length) {
            const grown = new Int32Array(shuffle.length * 2);
            grown.set(shuffle);
            shuffle = grown;
          }
          shuffle[n++] = slot;
          intero.read(slot, drives, 0);
          const k = kind[slot];
          const asleep = k === Act.SLEEP && end[slot] === ActEnd.GOING;
          if (!asleep) tally[ActTally.AWAKE_TICKS] += 1;
          if (k === Act.NONE || end[slot] !== ActEnd.GOING || (!asleep && mustSleep(slot))) {
            decide(slot);
            continue;
          }
          if (tick - started[slot] >= acts.limitTicks(k)) {
            decide(slot);
            continue;
          }
          // A sleep the body could not refuse is ended only by pain or its usual end (§4.15.6).
          const woken = asleep
            ? drives[Channel.PAIN] - before[slot * CHANNELS + Channel.PAIN] > 0.1 ||
              (onTheHour && refOf[slot] !== UNREFUSED && interrupts(before, slot * CHANNELS, drives, 0))
            : interrupts(before, slot * CHANNELS, drives, 0);
          if (woken) {
            tally[ActTally.INTERRUPTS] += 1;
            decide(slot);
          }
        }

        // 2. Act, in an order drawn afresh each tick (§1.6).
        const s = state.streams;
        for (let i = n - 1; i > 0; i--) {
          const j = nextInt(s, resolve, i + 1);
          const t = shuffle[i];
          shuffle[i] = shuffle[j];
          shuffle[j] = t;
        }
        for (let i = 0; i < n; i++) {
          const slot = shuffle[i];
          if (alive[slot] === 1) acts.run(slot);
        }

        // 3. Whoever attends a body that stood signalling, within voice range, takes its message in (§6.8.4).
        if (signalling) signals.takeIn(acts, tick);
      };
    },
  });
}

/** The mind system of the real pipeline: it learns (§4.10). */
export const mind: SystemDef = mindSystem(createMemory);

/**
 * The same mind with a predictor that never learns: the random-policy baseline (§4.9, §7.1). It learns
 * nothing by watching either, keeps no pulls (§5.14.6), does not signal (§6.8.11), and, remembering no things,
 * is offered no spot where a person was last perceived (§5.18.6).
 */
export const blankMind: SystemDef = mindSystem(() => BLANK_PREDICTOR, { vicarious: false, signals: false, lastSeen: false });

export { CHOICE };
