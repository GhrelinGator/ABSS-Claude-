// The per-individual ledger (docs/DESIGN.md §5.4, §5.10): for each person an agent knows, how long it has
// seen them (familiarity), how long it has seen them eating (observed foraging success), what has passed
// between their hands by gives (net gives, recency-weighted), and how much their blows hurt it (harm
// received). Four of §5.4's seven entries; bond strength, the co-reared flag and signal reliability wait
// for their own milestones (§5.10.1). Since side work 13 also how long others were seen watching each person
// (watcher-hours, §5.11.3), which the copying weight reads with seen eating (§5.11.4).
//
// Everything here is learned content in store columns of category `learned`, so a new agent knows no one
// (T5) and the blank-slate guardrail covers it. It is written only from what the agent perceives: its own
// looks (the persons a look names, §4.8, and what they were seen doing, §5.7) and what lands on its body or
// leaves its hands within reach (a give, a blow, §5.8). Copying reads seen eating and watcher-hours (§5.11);
// nothing else in the simulation reads it (§5.10.8).

import { exp } from '../core/dmath.ts';
import type { ColumnSpec } from '../core/store.ts';
import type { Sim, SimState } from '../sim.ts';
import { INJURY_COLUMNS } from '../body/injury.ts';
import { ACT_COLUMNS, Act } from './acts.ts';
import { INTERRUPT } from './choice.ts';
import { ClassKind, CueKind, classKind } from './cues.ts';
import { INTEROCEPTION } from './interoception.ts';
import { PerceptSource } from './perception.ts';
import type { Percepts } from './perception.ts';

/** Every number of the ledger (§5.10) [estimates]. */
export const LEDGER = {
  /** Persons an agent can know at once; past it, the one perceived least recently is forgotten (§5.10.2). */
  entries: 64,
  /** A look credits each person it names with the time since the last look, at least a tick, at most this many hours (§5.10.3). */
  creditMostHours: 1,
  /** Net gives halve over this many days (§5.10.5). */
  netHalfLifeDays: 7,
} as const;
const L = LEDGER.entries;
const LN2 = 0.6931471805599453;

/** What one agent knows of the persons it has perceived (§5.10.2). All learned content. */
export const LEDGER_COLUMNS = {
  /** Who (an agent's id, never reused; 0: empty) and the tick each was last perceived. */
  ledId: { name: 'ledId', dtype: 'u32', category: 'learned', width: L },
  ledSeenAt: { name: 'ledSeenAt', dtype: 'u32', category: 'learned', width: L },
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
} as const satisfies Record<string, ColumnSpec>;
const C = LEDGER_COLUMNS;

export function declareLedger(state: SimState): void {
  for (const spec of Object.values(C)) state.agents.ensureColumn(spec);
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
  /**
   * What the copying weight reads of agent `slot`'s entry `entry` (as `find` gives it, §5.11.3), into `out`:
   * its hours seen eating ÷ hours seen, the same over everyone known, its watcher-hours ÷ hours seen, and the
   * same over everyone known (0 where nothing was seen).
   */
  rates(slot: number, entry: number, out: Float64Array): void;
}

// ALIBI: telling one animal of one's own kind from another, and remembering which struck, which put food
// in reach and which has been seen at food, is worth having among any others of that kind, whatever comes
// of it (neighbours known by sight are answered differently from strangers in animals that live alone).
// It records what was perceived and nothing else; nothing reads it yet (§5.10.9).
export function createLedger(sim: Sim): Ledger {
  const { state, config } = sim;
  const agents = state.agents;
  const ticksPerDay = config.time.ticksPerDay;
  const ticksPerHour = ticksPerDay / 24;
  const creditMost = LEDGER.creditMostHours * ticksPerHour;

  let ids = agents.id.data;
  let spawned = agents.column<Float64Array>('spawnTick').data;
  let started = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
  let bruise: Float64Array | null = null;
  let ledId = agents.column<Uint32Array>(C.ledId.name).data;
  let seenAt = agents.column<Uint32Array>(C.ledSeenAt.name).data;
  let seenH = agents.column<Float32Array>(C.ledSeenH.name).data;
  let eatH = agents.column<Float32Array>(C.ledEatH.name).data;
  let net = agents.column<Float32Array>(C.ledNet.name).data;
  let netAt = agents.column<Uint32Array>(C.ledNetAt.name).data;
  let harm = agents.column<Float32Array>(C.ledHarm.name).data;
  let watchH = agents.column<Float32Array>(C.ledWatchH.name).data;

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
    seenH[e] = 0;
    eatH[e] = 0;
    net[e] = 0;
    netAt[e] = 0;
    harm[e] = 0;
    watchH[e] = 0;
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
      seenH = agents.column<Float32Array>(C.ledSeenH.name).data;
      eatH = agents.column<Float32Array>(C.ledEatH.name).data;
      net = agents.column<Float32Array>(C.ledNet.name).data;
      netAt = agents.column<Uint32Array>(C.ledNetAt.name).data;
      harm = agents.column<Float32Array>(C.ledHarm.name).data;
      watchH = agents.column<Float32Array>(C.ledWatchH.name).data;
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
      for (let n = 0; n < look.n; n++) {
        if (look.source[n] !== PerceptSource.AGENT || look.cue[n] >>> 24 !== CueKind.INDIVIDUAL) continue;
        const id = look.ref[n] >>> 0;
        if (id === me) continue;
        const e = entryFor(slot, id);
        seenAt[e] = tick;
        seenH[e] += hours;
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
        seenAt[e] = tick;
        addNet(e, -1, tick);
      }
      if (spawned[receiver] !== tick) {
        const e = entryFor(receiver, ids[giver]);
        seenAt[e] = tick;
        addNet(e, 1, tick);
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
      seenAt[e] = tick;
      harm[e] += share < 1 ? share : 1;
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
  };
}
