// The per-individual ledger (docs/DESIGN.md §5.4, §5.10): for each person an agent knows, how long it has
// seen them (familiarity), how long it has seen them eating (observed foraging success), what has passed
// between their hands by gives (net gives, recency-weighted), and how much their blows hurt it (harm
// received). Since side work 13 also how long others were seen watching each person (watcher-hours,
// §5.11.3), which the copying weight reads with seen eating (§5.11.4). Since 4.2's rest also hours in contact,
// hours in the younger one's early childhood (the co-reared mark, §5.12.2) and bond strength (§5.12.3), from
// which each look works out the separation drive (§5.12.4). Since 4.4d bonds to persons seen as infants grow
// faster for a window after the looker's own body delivers (§5.17.2). Since 5.4 signal reliability (§5.4, §6.8.8):
// how often what each person told proved true or false when the agent went and looked. Since 4.4l where each person was
// when last perceived (§5.18.1), which "go there" offers for the persons perceived most recently and not in sight (§5.18.2).
// Since 4.4o the separation drive feels the absence of the three persons one is closest to, not of everyone (§5.19).
//
// Everything here is learned content in store columns of category `learned`, so a new agent knows no one
// (T5) and the blank-slate guardrail covers it. It is written only from what the agent perceives: its own
// looks (the persons a look names, §4.8, and what they were seen doing, §5.7) and what lands on its body or
// leaves its hands within reach (a give, a blow, §5.8), and its own body's age and last delivery, and since 5.4 what its
// own look found where a person had told of something (§6.8.7). Copying reads seen eating and watcher-hours (§5.11); the
// separation drive reads bonds (§5.12.4); credence reads reliability and disclosure bonds (§6.8.8, §6.8.9).

import { ticksPerYear } from '../core/clock.ts';
import { exp } from '../core/dmath.ts';
import type { ColumnSpec } from '../core/store.ts';
import type { Sim, SimState } from '../sim.ts';
import { GENETICS_COLUMNS } from '../body/genetics.ts';
import { INJURY_COLUMNS } from '../body/injury.ts';
import { bodyYears, clockFactorOf } from '../body/lifecourse.ts';
import { BODY_COLUMNS } from '../body/metabolism.ts';
import { REPRODUCTION_COLUMNS } from '../body/reproduction.ts';
import { ACT_COLUMNS, Act } from './acts.ts';
import { INTERRUPT } from './choice.ts';
import { ClassKind, CueKind, classKind, cue } from './cues.ts';
import { MIND_DIAL_DEFAULTS } from './dials.ts';
import { INTEROCEPTION, SEPARATION_COLUMN } from './interoception.ts';
import { Looks, PerceptSource, Percepts, SEEN_COLUMNS } from './perception.ts';

/** Every number of the ledger (§5.10) [estimates]. */
export const LEDGER = {
  /** Persons an agent can know at once; past it, the one perceived least recently is forgotten (§5.10.2). */
  entries: 64,
  /** A look credits each person it names with the time since the last look, at least a tick, at most this many hours (§5.10.3). */
  creditMostHours: 1,
  /** Net gives halve over this many days (§5.10.5). */
  netHalfLifeDays: 7,
  /** Bond-hours at which a bond grows from 0 to 1 − 1/e at attachmentStrength 1 (§5.12.3). */
  bondHours: 100,
  /** Bond-hours an hour in contact counts, in place of an hour seen; and a thing put into the hand (§5.12.3). */
  contactBondHours: 4,
  giveBondHours: 2,
  /** Rearing hours count this many times in a bond (§5.12.3). */
  rearingBondFactor: 2,
  /** A bond halves over this many days of absence (§5.12.3). */
  bondHalfLifeDays: 14,
  /** A looker in its own early childhood: body age under this many years (§5.12.1). */
  earlyChildhoodYears: 6,
  /** Rearing hours at which a person is marked co-reared (§5.12.2). */
  coRearedHours: 240,
  /** Absence is felt in full after this many hours unperceived (§5.12.4). */
  absentHours: 1,
  /** Persons whose absence is felt: those with the strongest bonds as they stand now (§5.19.1) [estimate]. */
  closest: 3,
  /** Distress seen: an open wound or burns, and a limp or an arm that hangs (§5.12.4). */
  distressWound: 1,
  distressLame: 0.5,
  /**
   * Hours after a delivery during which bonds to persons seen as infants grow at attachmentStrength +
   * birthBondGain (§5.17.2) [source: ewes' sensitive period, the first 4 h after birth, Mora-Medina et al. 2016].
   */
  birthWindowHours: 4,
  /** Persons whose last spot "go there" offers at a choice: those perceived most recently, not in sight (§5.18.2) [estimate]. */
  recalled: 3,
} as const;
const L = LEDGER.entries;
const LN2 = 0.6931471805599453;

/** What one agent knows of the persons it has perceived (§5.10.2). All learned content. */
export const LEDGER_COLUMNS = {
  /** Who (an agent's id, never reused; 0: empty) and the tick each was last perceived. */
  ledId: { name: 'ledId', dtype: 'u32', category: 'learned', width: L },
  ledSeenAt: { name: 'ledSeenAt', dtype: 'u32', category: 'learned', width: L },
  /**
   * Where it was when last perceived, metres (§5.18.1): its position as the look gave it, or the other body's at a give
   * or a blow. −1 in `ledSeenX`: the spot is forgotten (a walk there found no one, §5.18.4) until it is next perceived.
   */
  ledSeenX: { name: 'ledSeenX', dtype: 'f32', category: 'learned', width: L },
  ledSeenY: { name: 'ledSeenY', dtype: 'f32', category: 'learned', width: L },
  /** Hours seen (familiarity, §5.10.3) and hours seen eating (§5.10.4). */
  ledSeenH: { name: 'ledSeenH', dtype: 'f32', category: 'learned', width: L },
  ledEatH: { name: 'ledEatH', dtype: 'f32', category: 'learned', width: L },
  /** Net gives (received minus given) when last changed, and that tick (§5.10.5). */
  ledNet: { name: 'ledNet', dtype: 'f32', category: 'learned', width: L },
  ledNetAt: { name: 'ledNetAt', dtype: 'u32', category: 'learned', width: L },
  /** Harm received: the bruise pain of each blow landed, summed (§5.10.6). */
  ledHarm: { name: 'ledHarm', dtype: 'f32', category: 'learned', width: L },
  /** Watcher-hours: each look's hours × the other persons it named seen attending this one (§5.11.3). */
  ledWatchH: { name: 'ledWatchH', dtype: 'f32', category: 'learned', width: L },
  /** Hours seen in contact (§5.12.1), and hours seen in the younger one's early childhood (§5.12.1, §5.12.2). */
  ledTouchH: { name: 'ledTouchH', dtype: 'f32', category: 'learned', width: L },
  ledRearH: { name: 'ledRearH', dtype: 'f32', category: 'learned', width: L },
  /** Bond strength, as it stood when the person was last perceived (`ledSeenAt`) (§5.12.3). */
  ledBond: { name: 'ledBond', dtype: 'f32', category: 'learned', width: L },
  /** Signal reliability (§5.4, §6.8.8): things heard of from this person found where told (hits) and not (misses). */
  ledSigHit: { name: 'ledSigHit', dtype: 'u16', category: 'learned', width: L },
  ledSigMiss: { name: 'ledSigMiss', dtype: 'u16', category: 'learned', width: L },
} as const satisfies Record<string, ColumnSpec>;
const C = LEDGER_COLUMNS;

export function declareLedger(state: SimState): void {
  for (const spec of Object.values(C)) state.agents.ensureColumn(spec);
  state.agents.ensureColumn(SEPARATION_COLUMN);
}

/** Bond `bond`, as it stood at the tick its person was last perceived, after `absentTicks` of absence (§5.12.3). */
export function bondAfter(bond: number, absentTicks: number, ticksPerDay: number): number {
  if (!(bond > 0) || !(absentTicks > 0)) return bond;
  return bond * exp((-LN2 * absentTicks) / (LEDGER.bondHalfLifeDays * ticksPerDay));
}

/**
 * How the ledger is built: `separation` false keeps every entry and feels nothing (§5.12.6); `birthBond` false
 * leaves out the window after a delivery, so bonds to infants grow at attachmentStrength alone (§5.17.3); `closest`
 * false feels the absence of everyone bonded to, as before 4.4o (§5.19.4).
 */
export interface LedgerOptions {
  readonly separation?: boolean;
  readonly birthBond?: boolean;
  readonly closest?: boolean;
}

/**
 * Net gives `net`, last changed at tick `at`, as they stand at tick `tick` (§5.10.5): halved every
 * `LEDGER.netHalfLifeDays`. Readers use this; the ledger applies it when the value next changes.
 */
export function netGivesNow(net: number, at: number, tick: number, ticksPerDay: number): number {
  if (net === 0 || tick <= at) return net;
  return net * exp((-LN2 * (tick - at)) / (LEDGER.netHalfLifeDays * ticksPerDay));
}

/** The doors to an agent's ledger. Columns are fetched by `refresh`, once a tick before any of the others. */
export interface Ledger {
  refresh(): void;
  /** Agent `slot` has just looked (`look`): credit each person it names (§5.10.3, §5.10.4). */
  look(slot: number, look: Percepts): void;
  /** Agent `giver` has put a thing into agent `receiver`'s hand (§5.10.5). */
  gave(giver: number, receiver: number): void;
  /** Agent `striker` has landed a blow of effective energy `joules` on agent `target`, asleep or not as it lay (§5.10.6). */
  struck(striker: number, target: number, joules: number, asleep: boolean): void;
  /** The entry agent `slot` holds for the person with id `id`, or −1 (tests and readers). */
  find(slot: number, id: number): number;
  /** Agent `slot`'s bond to the person in entry `entry` (as `find` gives it) as it stands now (§5.12.3). */
  bond(slot: number, entry: number): number;
  /** Is the person in agent `slot`'s entry `entry` marked co-reared (§5.12.2)? */
  coReared(slot: number, entry: number): boolean;
  /**
   * The separation agent `slot` feels at its look `look`, after `look` has credited it (§5.12.4): the absence of the
   * three persons it is closest to (§5.19) and the distress it sees on anyone bonded; written as the channel
   * interoception reads, and returned. 0 for a body spawned this tick, and with separation off.
   */
  felt(slot: number, look: Percepts): number;
  /**
   * What the copying weight reads of agent `slot`'s entry `entry` (as `find` gives it, §5.11.3), into `out`:
   * its hours seen eating ÷ hours seen, the same over everyone known, its watcher-hours ÷ hours seen, and the
   * same over everyone known (0 where nothing was seen).
   */
  rates(slot: number, entry: number, out: Float64Array): void;
  /**
   * Agent `slot` went to see a thing the person with id `id` told it of, and found it (`hit`) or not (§6.8.7): counted
   * in that person's entry, if it holds one (§6.8.8). Each count stops at 65,535.
   */
  checked(slot: number, id: number, hit: boolean): void;
  /** Agent `slot`'s reliability r for the person in entry `entry` (§6.8.8): (hits + 1) ÷ (hits + misses + 2) ÷ ½. */
  reliability(slot: number, entry: number): number;
  /**
   * The persons agent `slot`, standing at (`x`, `y`), could walk back to (§5.18.2): of the entries whose spot is known,
   * whose person `look` does not name and whose spot is farther than `reachM` from (x, y), the `LEDGER.recalled`
   * perceived most recently (ties: the earlier entry), written into `out` as [id, x, y] each, most recent first.
   * Returns how many.
   */
  recent(slot: number, look: Percepts, x: number, y: number, reachM: number, out: Float64Array): number;
  /** Agent `slot` went to the spot where the person with id `id` was last perceived and did not find it: the spot is forgotten (§5.18.4). */
  forgetSpot(slot: number, id: number): void;
  /** The spot of agent `slot`'s entry `entry` into `out` [x, y]; false if it is not known (tests and readers). */
  spot(slot: number, entry: number, out: Float64Array): boolean;
}

/** Signal reliability by Laplace's rule, scaled so a teller never checked counts 1 (§6.8.8): toward 2 always right, 0 always wrong. */
export function reliabilityOf(hits: number, misses: number): number {
  return (hits + 1) / (hits + misses + 2) / 0.5;
}

// ALIBI: telling one animal of one's own kind from another, and remembering which struck, which put food
// in reach and which has been seen at food, is worth having among any others of that kind, whatever comes
// of it (neighbours known by sight are answered differently from strangers in animals that live alone).
// It records what was perceived and nothing else (§5.10.9); bonds grow from it by `attachmentStrength`, and
// the separation drive reads them by `separationSensitivity` (§5.12.5, each with its own alibi). Where each
// was last perceived (§5.18.5): an animal that leaves its young, its den mate or its mate to feed has to find
// it again where it left it, whether or not any group ever forms; whether going back is worth it is learned.
// Absence is felt for the few one is closest to (§5.19.3): a young animal has a few who feed and carry it, a parent a
// few young at a time, and finding them ends it, while an absence felt for every animal ever met is ended by nothing.
export function createLedger(sim: Sim, options: LedgerOptions = {}): Ledger {
  const { state, config } = sim;
  const agents = state.agents;
  const ticksPerDay = config.time.ticksPerDay;
  const ticksPerHour = ticksPerDay / 24;
  const creditMost = LEDGER.creditMostHours * ticksPerHour;
  const absentTicks = LEDGER.absentHours * ticksPerHour;
  const perYear = ticksPerYear(config);
  const infantClock = clockFactorOf(config);
  const feels = options.separation !== false;
  const few = options.closest !== false;
  const windowed = options.birthBond !== false;
  const windowTicks = LEDGER.birthWindowHours * ticksPerHour;
  const genomes = agents.hasColumn(GENETICS_COLUMNS.genomeFormed.name);
  const bodies = agents.hasColumn(BODY_COLUMNS.born.name);
  const distress = new Float32Array(L);
  // Each entry's bond as it stands at the look, and the closest persons' places among them (§5.19.1).
  const bondNow = new Float64Array(L);
  const nearest = new Int32Array(LEDGER.closest);
  // The persons a look names, and the entries "go there" offers by recency (§5.18.2).
  const named = new Float64Array(Percepts.CAPACITY);
  const recentE = new Int32Array(LEDGER.recalled);

  let ids = agents.id.data;
  let spawned = agents.column<Float64Array>('spawnTick').data;
  let started = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
  let bruise: Float64Array | null = null;
  let ledId = agents.column<Uint32Array>(C.ledId.name).data;
  let seenAt = agents.column<Uint32Array>(C.ledSeenAt.name).data;
  let spotX = agents.column<Float32Array>(C.ledSeenX.name).data;
  let spotY = agents.column<Float32Array>(C.ledSeenY.name).data;
  let px = agents.column<Float64Array>('x').data;
  let py = agents.column<Float64Array>('y').data;
  let seenH = agents.column<Float32Array>(C.ledSeenH.name).data;
  let eatH = agents.column<Float32Array>(C.ledEatH.name).data;
  let net = agents.column<Float32Array>(C.ledNet.name).data;
  let netAt = agents.column<Uint32Array>(C.ledNetAt.name).data;
  let harm = agents.column<Float32Array>(C.ledHarm.name).data;
  let watchH = agents.column<Float32Array>(C.ledWatchH.name).data;
  let touchH = agents.column<Float32Array>(C.ledTouchH.name).data;
  let rearH = agents.column<Float32Array>(C.ledRearH.name).data;
  let bond = agents.column<Float32Array>(C.ledBond.name).data;
  let sigHit = agents.column<Uint16Array>(C.ledSigHit.name).data;
  let sigMiss = agents.column<Uint16Array>(C.ledSigMiss.name).data;
  let sepFelt = agents.column<Float32Array>(SEPARATION_COLUMN.name).data;
  let seenAct: Uint8Array | null = null;
  let seenWho: Uint32Array | null = null;
  // Who a body carries and who carries it (§5.15.2): bodies in contact the whole time.
  let carrying: Uint32Array | null = null;
  let carriedBy: Uint32Array | null = null;
  let born: Float64Array | null = null;
  let formed: Uint8Array | null = null;
  let attachment: Float64Array | null = null;
  let sensitivity: Float64Array | null = null;
  let windowGain: Float64Array | null = null;
  // The tick of the body's last delivery at term (§5.17.2), when the pipeline keeps reproduction.
  let deliveredAt: Float64Array | null = null;

  /** A dial of agent `slot` read as a liability: max(0, value), the neutral 0 without a genome (§5.12.5). */
  function liability(col: Float64Array | null, slot: number, neutral: number): number {
    const v = formed !== null && formed[slot] === 1 && col !== null ? col[slot] : neutral;
    return v > 0 ? v : 0;
  }

  /**
   * Entry `e`'s person is perceived now, at (`x`, `y`): its bond is decayed over the absence since it last was, less
   * `notAbsent` ticks, and where it is is its spot (§5.18.1).
   */
  function perceivedNow(e: number, tick: number, notAbsent: number, x: number, y: number): void {
    const b = bond[e];
    if (b > 0) {
      const away = tick - seenAt[e] - notAbsent;
      if (away > 0) bond[e] = bondAfter(b, away, ticksPerDay);
    }
    seenAt[e] = tick;
    spotX[e] = x;
    spotY[e] = y;
  }

  /** Grow entry `e`'s bond by `x` bond-hours at gain `a` (§5.12.3). */
  function grow(e: number, a: number, x: number): void {
    if (!(a > 0) || !(x > 0)) return;
    bond[e] = 1 - (1 - bond[e]) * exp((-a * x) / LEDGER.bondHours);
  }

  function find(slot: number, id: number): number {
    const base = slot * L;
    for (let e = 0; e < L; e++) if (ledId[base + e] === id) return base + e;
    return -1;
  }

  /**
   * The entry agent `slot` holds for `id`, made if there is none: in an empty place, or in place of the
   * person perceived least recently (ties: the first). Returns its index into the columns.
   */
  function entryFor(slot: number, id: number): number {
    const base = slot * L;
    for (let e = base; e < base + L; e++) if (ledId[e] === id) return e;
    let empty = -1;
    let oldest = -1;
    for (let e = base; e < base + L && empty < 0; e++) {
      if (ledId[e] === 0) empty = e;
      else if (oldest < 0 || seenAt[e] < seenAt[oldest]) oldest = e;
    }
    const e = empty >= 0 ? empty : oldest;
    ledId[e] = id;
    seenAt[e] = 0;
    spotX[e] = -1;
    spotY[e] = 0;
    seenH[e] = 0;
    eatH[e] = 0;
    net[e] = 0;
    netAt[e] = 0;
    harm[e] = 0;
    watchH[e] = 0;
    touchH[e] = 0;
    rearH[e] = 0;
    bond[e] = 0;
    sigHit[e] = 0;
    sigMiss[e] = 0;
    return e;
  }

  /** Add `delta` to entry `e`'s net gives at `tick`, decaying what it held first. */
  function addNet(e: number, delta: number, tick: number): void {
    net[e] = netGivesNow(net[e], netAt[e], tick, ticksPerDay) + delta;
    netAt[e] = tick;
  }

  return {
    refresh() {
      ids = agents.id.data;
      spawned = agents.column<Float64Array>('spawnTick').data;
      started = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
      bruise = agents.hasColumn(INJURY_COLUMNS.bruiseJ.name) ? agents.column<Float64Array>(INJURY_COLUMNS.bruiseJ.name).data : null;
      ledId = agents.column<Uint32Array>(C.ledId.name).data;
      seenAt = agents.column<Uint32Array>(C.ledSeenAt.name).data;
      spotX = agents.column<Float32Array>(C.ledSeenX.name).data;
      spotY = agents.column<Float32Array>(C.ledSeenY.name).data;
      px = agents.column<Float64Array>('x').data;
      py = agents.column<Float64Array>('y').data;
      seenH = agents.column<Float32Array>(C.ledSeenH.name).data;
      eatH = agents.column<Float32Array>(C.ledEatH.name).data;
      net = agents.column<Float32Array>(C.ledNet.name).data;
      netAt = agents.column<Uint32Array>(C.ledNetAt.name).data;
      harm = agents.column<Float32Array>(C.ledHarm.name).data;
      watchH = agents.column<Float32Array>(C.ledWatchH.name).data;
      touchH = agents.column<Float32Array>(C.ledTouchH.name).data;
      rearH = agents.column<Float32Array>(C.ledRearH.name).data;
      bond = agents.column<Float32Array>(C.ledBond.name).data;
      sigHit = agents.column<Uint16Array>(C.ledSigHit.name).data;
      sigMiss = agents.column<Uint16Array>(C.ledSigMiss.name).data;
      sepFelt = agents.column<Float32Array>(SEPARATION_COLUMN.name).data;
      seenAct = agents.hasColumn(SEEN_COLUMNS.seenAct.name) ? agents.column<Uint8Array>(SEEN_COLUMNS.seenAct.name).data : null;
      seenWho = agents.hasColumn(SEEN_COLUMNS.seenWho.name) ? agents.column<Uint32Array>(SEEN_COLUMNS.seenWho.name).data : null;
      carrying = agents.hasColumn(ACT_COLUMNS.carrying.name) ? agents.column<Uint32Array>(ACT_COLUMNS.carrying.name).data : null;
      carriedBy = agents.hasColumn(ACT_COLUMNS.carriedBy.name) ? agents.column<Uint32Array>(ACT_COLUMNS.carriedBy.name).data : null;
      born = bodies ? agents.column<Float64Array>(BODY_COLUMNS.born.name).data : null;
      if (genomes) {
        const G = GENETICS_COLUMNS;
        formed = agents.column<Uint8Array>(G.genomeFormed.name).data;
        attachment = agents.column<Float64Array>(G.attachmentStrength.name).data;
        sensitivity = agents.column<Float64Array>(G.separationSensitivity.name).data;
        windowGain = agents.column<Float64Array>(G.birthBondGain.name).data;
      }
      deliveredAt = agents.hasColumn(REPRODUCTION_COLUMNS.deliveredAt.name) ? agents.column<Float64Array>(REPRODUCTION_COLUMNS.deliveredAt.name).data : null;
    },

    look(slot, look) {
      const tick = state.tick;
      if (spawned[slot] === tick) return;
      const me = ids[slot];
      // Scan sampling: each look stands for the time since the last (when the act now ending began).
      let since = tick - started[slot];
      if (!(since >= 1)) since = 1;
      if (since > creditMost) since = creditMost;
      const hours = since / ticksPerHour;
      // Its own early childhood, from its own body (§5.12.1); its own touch in its last tick (§5.7.2).
      const young = born !== null && bodyYears((tick - born[slot]) / perYear, infantClock) < LEDGER.earlyChildhoodYears;
      const meCue = cue(CueKind.INDIVIDUAL, me);
      // Touch, and since 4.4b suckling at a person, are the bodies in contact (§5.15.1 item 7); so is carrying (§5.15.2 item 8).
      const own = seenAct !== null ? seenAct[slot] : 0;
      const touching = seenWho !== null && (own === Act.TOUCH || own === Act.CONSUME) ? seenWho[slot] : 0;
      const inArms = carrying !== null ? carrying[slot] : 0;
      const armsOf = carriedBy !== null ? carriedBy[slot] : 0;
      const a = liability(attachment, slot, MIND_DIAL_DEFAULTS.attachmentStrength);
      // In the hours after its own body delivered, bonds to persons seen as infants grow at a + w (§5.17.2).
      const delivered = deliveredAt !== null ? deliveredAt[slot] : 0;
      const w = windowed && delivered > 0 && tick - delivered < windowTicks ? liability(windowGain, slot, MIND_DIAL_DEFAULTS.birthBondGain) : 0;
      for (let n = 0; n < look.n; n++) {
        if (look.source[n] !== PerceptSource.AGENT || look.cue[n] >>> 24 !== CueKind.INDIVIDUAL) continue;
        const id = look.ref[n] >>> 0;
        if (id === me) continue;
        const e = entryFor(slot, id);
        perceivedNow(e, tick, since, look.x[n], look.y[n]);
        seenH[e] += hours;
        // Contact, and the younger one's early childhood, as the looker can know them (§5.12.1).
        const other = look.doing[n];
        const contact = touching === id || inArms === id || armsOf === id || ((other === Act.TOUCH || other === Act.CONSUME) && look.doingOn[n] === meCue);
        const infant = (look.looks[n] & Looks.SIZE_SMALL) !== 0;
        const rearing = young || infant;
        if (contact) touchH[e] += hours;
        if (rearing) rearH[e] += hours;
        grow(e, infant ? a + w : a, hours * (contact ? LEDGER.contactBondHours : 1) * (rearing ? LEDGER.rearingBondFactor : 1));
        if (look.doing[n] === Act.CONSUME) {
          // Hands at consume on anything but water (§5.10.4): water is seen wherever a person is named.
          const on = look.doingOn[n];
          if (on === 0 || (on >>> 24 === CueKind.CLASS && classKind(on & 0xffffff) !== ClassKind.WATER)) eatH[e] += hours;
        }
        // Others this look names seen watching it (§5.11.3): attend on it, which the look names, so its
        // individual cue. The looker's own watching is not seen as another's.
        const it = look.cue[n];
        let watchers = 0;
        for (let m = 0; m < look.n; m++) {
          if (m === n || look.source[m] !== PerceptSource.AGENT || look.doing[m] !== Act.ATTEND) continue;
          if (look.cue[m] >>> 24 === CueKind.INDIVIDUAL && look.doingOn[m] === it) watchers++;
        }
        if (watchers > 0) watchH[e] += hours * watchers;
      }
    },

    gave(giver, receiver) {
      const tick = state.tick;
      if (spawned[giver] !== tick) {
        const e = entryFor(giver, ids[receiver]);
        perceivedNow(e, tick, 0, px[receiver], py[receiver]);
        addNet(e, -1, tick);
      }
      if (spawned[receiver] !== tick) {
        const e = entryFor(receiver, ids[giver]);
        perceivedNow(e, tick, 0, px[giver], py[giver]);
        addNet(e, 1, tick);
        // A thing put into the hand grows the receiver's bond (§5.12.3).
        grow(e, liability(attachment, receiver, MIND_DIAL_DEFAULTS.attachmentStrength), LEDGER.giveBondHours);
      }
    },

    struck(striker, target, joules, asleep) {
      const tick = state.tick;
      if (spawned[target] === tick) return;
      const most = INTEROCEPTION.bruiseMostJ;
      // A sleeper feels it as someone's only if the bruise it now carries is enough to wake it (§5.10.6).
      if (asleep && (bruise === null || bruise[target] / most < INTERRUPT.painRise)) return;
      const share = joules / most;
      const e = entryFor(target, ids[striker]);
      perceivedNow(e, tick, 0, px[striker], py[striker]);
      harm[e] += share < 1 ? share : 1;
    },

    bond(slot, entry) {
      const e = slot * L + entry;
      return bondAfter(bond[e], state.tick - seenAt[e], ticksPerDay);
    },

    coReared(slot, entry) {
      return rearH[slot * L + entry] >= LEDGER.coRearedHours;
    },

    felt(slot, look) {
      const tick = state.tick;
      if (!feels || spawned[slot] === tick) return 0;
      const sens = liability(sensitivity, slot, MIND_DIAL_DEFAULTS.separationSensitivity);
      if (!(sens > 0)) {
        sepFelt[slot] = 0;
        return 0;
      }
      const base = slot * L;
      // Distress seen on the persons this look names (§5.12.4): only what shows on the surface.
      distress.fill(0);
      for (let n = 0; n < look.n; n++) {
        if (look.source[n] !== PerceptSource.AGENT || look.cue[n] >>> 24 !== CueKind.INDIVIDUAL) continue;
        const bits = look.looks[n];
        const d = (bits & (Looks.WOUND | Looks.BURN)) !== 0 ? LEDGER.distressWound : (bits & (Looks.LAME | Looks.ARM)) !== 0 ? LEDGER.distressLame : 0;
        if (d === 0) continue;
        const e = find(slot, look.ref[n] >>> 0);
        if (e >= 0) distress[e - base] = d;
      }
      // Bonds as they stand now, and the closest: the strongest of them, ties to the earlier entry (§5.19.1).
      let found = 0;
      for (let i = 0; i < L; i++) {
        const e = base + i;
        bondNow[i] = ledId[e] === 0 || !(bond[e] > 0) ? 0 : bondAfter(bond[e], tick - seenAt[e], ticksPerDay);
        if (!few || !(bondNow[i] > 0)) continue;
        let at = found;
        while (at > 0 && bondNow[nearest[at - 1]] < bondNow[i]) at--;
        if (at >= LEDGER.closest) continue;
        if (found < LEDGER.closest) found++;
        for (let q = found - 1; q > at; q--) nearest[q] = nearest[q - 1];
        nearest[at] = i;
      }
      let free = 1;
      for (let i = 0; i < L; i++) {
        const b = bondNow[i];
        if (!(b > 0)) continue;
        let missed = !few;
        for (let q = 0; q < found && !missed; q++) missed = nearest[q] === i;
        const away = tick - seenAt[base + i];
        const absent = !missed ? 0 : away >= absentTicks ? 1 : away / absentTicks;
        const d = distress[i];
        const u = sens * b * (absent > d ? absent : d);
        free *= 1 - (u < 1 ? u : 1);
      }
      const v = 1 - free;
      sepFelt[slot] = v;
      return v;
    },

    find(slot, id) {
      const e = find(slot, id);
      return e < 0 ? -1 : e - slot * L;
    },

    rates(slot, entry, out) {
      const base = slot * L;
      let seen = 0;
      let eat = 0;
      let watch = 0;
      for (let e = base; e < base + L; e++) {
        if (ledId[e] === 0) continue;
        seen += seenH[e];
        eat += eatH[e];
        watch += watchH[e];
      }
      const e = base + entry;
      const mine = seenH[e];
      out[0] = mine > 0 ? eatH[e] / mine : 0;
      out[1] = seen > 0 ? eat / seen : 0;
      out[2] = mine > 0 ? watchH[e] / mine : 0;
      out[3] = seen > 0 ? watch / seen : 0;
    },

    checked(slot, id, hit) {
      if (id === 0) return;
      const e = find(slot, id);
      if (e < 0) return;
      if (hit) {
        if (sigHit[e] < 0xffff) sigHit[e]++;
      } else if (sigMiss[e] < 0xffff) sigMiss[e]++;
    },

    reliability(slot, entry) {
      const e = slot * L + entry;
      return reliabilityOf(sigHit[e], sigMiss[e]);
    },

    recent(slot, look, x, y, reachM, out) {
      let namedN = 0;
      for (let n = 0; n < look.n; n++) {
        if (look.source[n] === PerceptSource.AGENT && look.cue[n] >>> 24 === CueKind.INDIVIDUAL) named[namedN++] = look.ref[n];
      }
      const base = slot * L;
      const reach2 = reachM * reachM;
      let found = 0;
      for (let e = base; e < base + L; e++) {
        const id = ledId[e];
        if (id === 0 || spotX[e] < 0) continue;
        let seen = false;
        for (let m = 0; m < namedN && !seen; m++) seen = named[m] === id;
        if (seen) continue;
        const dx = spotX[e] - x;
        const dy = spotY[e] - y;
        if (dx * dx + dy * dy <= reach2) continue;
        // Into the most recent few; ties keep the earlier entry.
        let at = found;
        while (at > 0 && seenAt[recentE[at - 1]] < seenAt[e]) at--;
        if (at >= LEDGER.recalled) continue;
        for (let q = found < LEDGER.recalled ? found : LEDGER.recalled - 1; q > at; q--) recentE[q] = recentE[q - 1];
        recentE[at] = e;
        if (found < LEDGER.recalled) found++;
      }
      for (let q = 0; q < found; q++) {
        const e = recentE[q];
        out[q * 3] = ledId[e];
        out[q * 3 + 1] = spotX[e];
        out[q * 3 + 2] = spotY[e];
      }
      return found;
    },

    forgetSpot(slot, id) {
      const e = find(slot, id);
      if (e < 0) return;
      spotX[e] = -1;
      spotY[e] = 0;
    },

    spot(slot, entry, out) {
      const e = slot * L + entry;
      if (ledId[e] === 0 || spotX[e] < 0) return false;
      out[0] = spotX[e];
      out[1] = spotY[e];
      return true;
    },
  };
}
