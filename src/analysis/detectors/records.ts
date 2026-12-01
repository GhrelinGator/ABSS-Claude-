// What Phase 4's detectors read (docs/DESIGN.md §8.4): a recorder that looks at the simulation after
// every tick, through the read-only view only, and keeps the events the state holds for one tick and then
// loses: things passing from one hand to another (a give or a take), who stood watching whom and what that
// person was doing, the first time each person did each kind of work, where everyone was each sample, and
// each new body's genome. It never writes to the simulation (tests/guardrails/observer-isolation.test.ts).
//
// The labels here are the analysis layer's: a "give" is a thing that left one hand for another's while the
// first body's act was give. Nothing in the simulation knows the word for any of what is detected from it.

import type { RoArray, SimView, StoreView } from '../../sim/readonly.ts';
import {
  ACT_COLUMNS,
  Act,
  ActEnd,
  CueKind,
  GENETICS_COLUMNS,
  GENE_DIALS,
  HELD_COLUMN,
  INJURY_COLUMNS,
  LEDGER,
  LEDGER_COLUMNS,
  Motion,
  OBJECT_STORE,
  OTHERS,
  PerceptSource,
  SEEN_COLUMNS,
  bondAfter,
  isFoodMaterial,
} from '../../sim/readonly.ts';

/** One body's span in the run: the ticks it was first and last seen alive. */
export interface Life {
  readonly id: number;
  /** 1 female, 2 male (the body's own value); 0 if it had no body. */
  readonly sex: number;
  readonly first: number;
  last: number;
}

/** A person the giver could have given to instead (§8.4.2): its bond as the giver's ledger held it, and whether an injury showed. */
export interface Candidate {
  readonly id: number;
  readonly bond: number;
  readonly injured: boolean;
}

/** A thing that left one living hand for another's in one tick. */
export interface Transfer {
  readonly tick: number;
  readonly from: number;
  readonly to: number;
  /** 'give': the first body's act was give and it ended done; 'take': the second's was take; 'other': neither (never seen so far). */
  readonly how: 'give' | 'take' | 'other';
  readonly material: number;
  readonly kg: number;
  readonly food: boolean;
  /** For a give: the receiver first, then every other person the giver could have given to (§8.4.2). Empty otherwise. */
  readonly candidates: readonly Candidate[];
}

/** One tick of a body standing at attend on a person, and what that person was doing that tick (a technique, or 0). */
export interface Watch {
  readonly tick: number;
  readonly watcher: number;
  readonly watched: number;
  readonly technique: number;
}

/** The first tick a body was seen doing a technique (§8.4.4). */
export interface First {
  readonly tick: number;
  readonly id: number;
  readonly technique: number;
}

/** Where every living person was at one sample. */
export interface Positions {
  readonly tick: number;
  readonly ids: Uint32Array;
  readonly x: Float64Array;
  readonly y: Float64Array;
}

/** A body's genome as first seen: each dial's genetic value, the mean of its two alleles (no developmental noise). */
export interface Newcomer {
  readonly id: number;
  readonly tick: number;
  readonly genetic: Float64Array;
}

export interface Records {
  readonly ticksPerDay: number;
  readonly daysPerYear: number;
  readonly sampleTicks: number;
  /** The last tick recorded. */
  tick: number;
  readonly lives: Map<number, Life>;
  readonly transfers: Transfer[];
  readonly watches: Watch[];
  readonly firsts: First[];
  readonly positions: Positions[];
  readonly newcomers: Newcomer[];
}

export interface RecorderOptions {
  /** Ticks between position samples; default an hour. */
  readonly sampleTicks?: number;
  /** A give's other candidates: persons the giver had perceived within this many hours before its act began; default 1. */
  readonly candidateHours?: number;
}

export interface Recorder {
  /** Call once after every tick of the run, starting with the first; skipping ticks loses events. */
  afterTick(view: SimView): void;
  readonly records: Records;
}

// A technique is an act on a kind of thing, as another body could see it done (§5.7.2): the act kind seen at
// the hands, and the class of what it worked on, every person counting as one kind.
const TECH_ACT = 0x10000000;
/** The target of a technique on a person: no cue has kind 0, so this payload names no class. */
export const PERSON_TARGET = 0xffffff;

/** The technique for act kind `act` on a thing classed `cue`, or on the person with id `who` (non-zero); 0 for none. */
export function techniqueOf(act: number, cue: number, who: number): number {
  if (act === 0) return 0;
  const target = who !== 0 || cue >>> 24 === CueKind.INDIVIDUAL ? PERSON_TARGET : cue >>> 0;
  return target === 0 ? 0 : act * TECH_ACT + target;
}

/** The act kind of a technique. */
export function techniqueAct(technique: number): number {
  return Math.floor(technique / TECH_ACT);
}

/** The target of a technique: a class cue, or PERSON_TARGET. */
export function techniqueTarget(technique: number): number {
  return technique % TECH_ACT;
}

/** Whether a body shows an injury another could see near enough (§5.7.1's thresholds): a wound, bleeding, burns, a limp or an arm that hangs. */
export function injuryShows(agents: StoreView, slot: number): boolean {
  if (!agents.hasColumn(INJURY_COLUMNS.woundCm2.name)) return false;
  return (
    agents.column(INJURY_COLUMNS.woundCm2.name)[slot] >= OTHERS.woundCm2 ||
    agents.column(INJURY_COLUMNS.bleedMlMin.name)[slot] >= OTHERS.bleedMlMin ||
    agents.column(INJURY_COLUMNS.burnShare.name)[slot] >= OTHERS.burnShare ||
    agents.column(INJURY_COLUMNS.mobility.name)[slot] < OTHERS.lameBelow ||
    agents.column(INJURY_COLUMNS.armUse.name)[slot] < OTHERS.armBelow
  );
}

export function createRecorder(options: RecorderOptions = {}): Recorder {
  let records: Records | null = null;
  const slotOf = new Map<number, number>();
  const done = new Map<number, Set<number>>();
  const genomePending = new Set<number>();
  let prevId = new Float64Array(0);
  let prevHolder = new Float64Array(0);
  let started = false;

  function begin(view: SimView): Records {
    const perDay = view.config.time.ticksPerDay;
    const sampleTicks = options.sampleTicks ?? Math.max(1, Math.round(perDay / 24));
    if (!(Number.isInteger(sampleTicks) && sampleTicks >= 1)) throw new RangeError(`recorder: sampleTicks ${sampleTicks}.`);
    return {
      ticksPerDay: perDay,
      daysPerYear: view.config.time.daysPerYear,
      sampleTicks,
      tick: -1,
      lives: new Map(),
      transfers: [],
      watches: [],
      firsts: [],
      positions: [],
      newcomers: [],
    };
  }

  function col(store: StoreView, name: string): RoArray | null {
    return store.hasColumn(name) ? store.column(name) : null;
  }

  function afterTick(view: SimView): void {
    if (records === null) records = begin(view);
    const r = records;
    const tick = view.tick;
    if (tick <= r.tick) throw new Error(`recorder: tick ${tick} after ${r.tick}; call afterTick once after each tick.`);
    if (started && tick !== r.tick + 1) throw new Error(`recorder: ticks ${r.tick + 1}..${tick - 1} were skipped.`);
    started = true;
    r.tick = tick;
    const agents = view.agents;
    const alive = agents.column('alive');
    const ids = agents.column('id');
    const sex = col(agents, 'sex');

    // Who is alive, and since when.
    slotOf.clear();
    for (let s = 0; s < agents.highWater; s++) {
      if (alive[s] !== 1) continue;
      if (sex !== null && sex[s] === 0) continue;
      const id = ids[s];
      slotOf.set(id, s);
      const life = r.lives.get(id);
      if (life) life.last = tick;
      else {
        r.lives.set(id, { id, sex: sex !== null ? sex[s] : 0, first: tick, last: tick });
        genomePending.add(id);
      }
    }

    // Each new body's genome, once formed.
    const formed = col(agents, GENETICS_COLUMNS.genomeFormed.name);
    if (formed !== null && genomePending.size > 0) {
      const alleles = agents.column(GENETICS_COLUMNS.alleles.name);
      const width = agents.columnWidth(GENETICS_COLUMNS.alleles.name);
      for (const id of genomePending) {
        const s = slotOf.get(id);
        if (s === undefined) {
          genomePending.delete(id);
          continue;
        }
        if (formed[s] !== 1) continue;
        const genetic = new Float64Array(GENE_DIALS.length);
        for (let d = 0; d < GENE_DIALS.length; d++) genetic[d] = (alleles[s * width + 2 * d] + alleles[s * width + 2 * d + 1]) / 2;
        r.newcomers.push({ id, tick, genetic });
        genomePending.delete(id);
      }
    } else if (formed === null) genomePending.clear();

    const seenAct = col(agents, SEEN_COLUMNS.seenAct.name);
    const kind = col(agents, ACT_COLUMNS.actKind.name);
    if (seenAct !== null) {
      const seenCue = agents.column(SEEN_COLUMNS.seenCue.name);
      const seenWho = agents.column(SEEN_COLUMNS.seenWho.name);
      const techniqueAt = (s: number): number => techniqueOf(seenAct[s], seenCue[s], seenWho[s]);

      // First performances.
      for (const [id, s] of slotOf) {
        const t = techniqueAt(s);
        if (t === 0) continue;
        let set = done.get(id);
        if (!set) {
          set = new Set();
          done.set(id, set);
        }
        if (set.has(t)) continue;
        set.add(t);
        r.firsts.push({ tick, id, technique: t });
      }

      // Watching: a body at attend on a person.
      if (kind !== null) {
        const source = agents.column(ACT_COLUMNS.actSource.name);
        const ref = agents.column(ACT_COLUMNS.actRef.name);
        for (const [id, s] of slotOf) {
          if (kind[s] !== Act.ATTEND || source[s] !== PerceptSource.AGENT) continue;
          const watched = ref[s];
          const w = slotOf.get(watched);
          r.watches.push({ tick, watcher: id, watched, technique: w === undefined ? 0 : techniqueAt(w) });
        }
      }
    }

    // Things that changed hands.
    let objects: StoreView | null = null;
    try {
      objects = view.store(OBJECT_STORE);
    } catch {
      objects = null;
    }
    if (objects !== null && objects.hasColumn('holder')) {
      const n = objects.highWater;
      const oAlive = objects.column('alive');
      const oId = objects.column('id');
      const holder = objects.column('holder');
      const material = objects.column('material');
      const mass = objects.column('mass');
      for (let o = 0; o < n && o < prevId.length; o++) {
        if (oAlive[o] !== 1 || oId[o] !== prevId[o]) continue;
        const from = prevHolder[o];
        const to = holder[o];
        if (from === 0 || to === 0 || from === to) continue;
        r.transfers.push(transfer(view, tick, from, to, material[o], mass[o]));
      }
      if (prevId.length < n) {
        prevId = new Float64Array(Math.max(n, 2 * prevId.length));
        prevHolder = new Float64Array(prevId.length);
      }
      for (let o = 0; o < prevId.length; o++) {
        const live = o < n && oAlive[o] === 1;
        prevId[o] = live ? oId[o] : 0;
        prevHolder[o] = live ? holder[o] : 0;
      }
    }

    // Where everyone is.
    if (tick % r.sampleTicks === 0) {
      const xs = agents.column('x');
      const ys = agents.column('y');
      const m = slotOf.size;
      const p: Positions = { tick, ids: new Uint32Array(m), x: new Float64Array(m), y: new Float64Array(m) };
      let i = 0;
      for (const [id, s] of slotOf) {
        p.ids[i] = id;
        p.x[i] = xs[s];
        p.y[i] = ys[s];
        i++;
      }
      r.positions.push(p);
    }
  }

  function transfer(view: SimView, tick: number, from: number, to: number, material: number, kg: number): Transfer {
    const agents = view.agents;
    const food = isFoodMaterial(material);
    const sf = slotOf.get(from);
    const st = slotOf.get(to);
    const kind = col(agents, ACT_COLUMNS.actKind.name);
    let how: Transfer['how'] = 'other';
    if (kind !== null) {
      const end = agents.column(ACT_COLUMNS.actEnd.name);
      const ref = agents.column(ACT_COLUMNS.actRef.name);
      if (st !== undefined && kind[st] === Act.TAKE && end[st] === ActEnd.DONE && ref[st] === from) how = 'take';
      else if (sf !== undefined && kind[sf] === Act.GIVE && end[sf] === ActEnd.DONE && ref[sf] === to) how = 'give';
    }
    const candidates: Candidate[] = [];
    if (how === 'give' && sf !== undefined && st !== undefined) {
      candidates.push({ id: to, bond: bondOf(view, sf, to), injured: injuryShows(agents, st) });
      if (agents.hasColumn(LEDGER_COLUMNS.ledId.name)) {
        const L = LEDGER.entries;
        const led = agents.column(LEDGER_COLUMNS.ledId.name);
        const seenAt = agents.column(LEDGER_COLUMNS.ledSeenAt.name);
        const since = agents.column(ACT_COLUMNS.actStart.name)[sf] - (options.candidateHours ?? 1) * (view.config.time.ticksPerDay / 24);
        const motion = col(agents, SEEN_COLUMNS.seenMotion.name);
        const held = col(agents, HELD_COLUMN);
        for (let e = sf * L; e < (sf + 1) * L; e++) {
          const id = led[e];
          if (id === 0 || id === to || seenAt[e] < since) continue;
          const s = slotOf.get(id);
          if (s === undefined) continue;
          // Only a person who could have taken it: awake, with a free hand (§5.8.2).
          if (motion !== null && motion[s] === Motion.ASLEEP) continue;
          if (held !== null && held[2 * s] !== 0 && held[2 * s + 1] !== 0) continue;
          candidates.push({ id, bond: bondOf(view, sf, id), injured: injuryShows(agents, s) });
        }
      }
    }
    return { tick, from, to, how, material, kg, food, candidates };
  }

  /** Agent `slot`'s bond to the person `id` as its ledger holds it now (0 if none, or no bonds are kept). */
  function bondOf(view: SimView, slot: number, id: number): number {
    const agents = view.agents;
    if (!agents.hasColumn(LEDGER_COLUMNS.ledBond.name)) return 0;
    const L = LEDGER.entries;
    const led = agents.column(LEDGER_COLUMNS.ledId.name);
    const bond = agents.column(LEDGER_COLUMNS.ledBond.name);
    const seenAt = agents.column(LEDGER_COLUMNS.ledSeenAt.name);
    for (let e = slot * L; e < (slot + 1) * L; e++) {
      if (led[e] === id) return bondAfter(bond[e], view.tick - seenAt[e], view.config.time.ticksPerDay);
    }
    return 0;
  }

  return {
    afterTick,
    get records(): Records {
      if (records === null) throw new Error('recorder: nothing recorded yet.');
      return records;
    },
  };
}

/** Whether the body `id` was alive at `tick` by the records. */
export function aliveAt(records: Records, id: number, tick: number): boolean {
  const life = records.lives.get(id);
  return life !== undefined && life.first <= tick && tick <= life.last;
}
