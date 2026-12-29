// Step 4.6f, what would make people go *along*? A pilot by script (docs/ROADMAP.md 4.6f; preregistration.md, committed
// before any run). Nothing in src/ changes, and nothing here is built.
//
// As built (§5.12.4, §5.19), the absence of the three persons one is closest to is felt only once they are out of
// sight, rising over an hour; a closest person in sight, however far, is not missed at all. So a mind can learn to go
// back to someone, never to keep up with someone who is walking away. Here, by script, a closest person who is still
// in sight (named by the look, within 150 m) is missed by distance: absence 0 within `from` metres, 1 at `to`, linear
// between. Where that person was last named is held, so losing sight of them never eases the ache: out of sight, the
// absence is the larger of the built hour's ramp and the one held at the last look that named them.
//
//   `along`: from 61 m (200 ft, the boundary toddlers of 15–30 months kept from a seated mother without being recalled,
//            Anderson 1972) to 150 m (the farthest a person is told apart, PERCEPTION.individualM).
//   `reach`: from 0.9 m (3 ft, Anderson's "close to": within the mother's reach) to 61 m.
//   `soon`:  distance as built, but a closest person out of sight is missed whole at the first look that does not name
//            them, not over an hour (added after the smoke test: closest persons were named at 61–150 m at almost no
//            look, so `along` all but never acts; Anderson's mothers fetched a child who "remained out of their
//            mother's sight", and §5.12.4's hour is an estimate beside "infants protest within minutes").
//   `built`: the simulation's own mind, untouched.
//
// Everything else is as the separation drive has it: the three closest by bond as it stands, `separationSensitivity`
// (E0 sets it to 0.46 for everyone, `E0.missedAt`), bonds, distress seen. The script recomputes the built value at every
// look and counts any difference from what the ledger felt (it must be none), then replaces it, in the drive and in the
// channel interoception reads, as E0's `loving` does for the script's three.
//
//   node experiments/P4-along/village.ts <seed> [years raised=25] [years open=5] [years with wells=1]
//
// Writes experiments/P4-along/out/village-<seed>.json (kept by compute.ts); one that is there is skipped.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { RAISING, WHOLE, begin, open, persons, save, watchers } from '../E0-what-holds-people/lib.ts';
import type { Rules } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
import { hashSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { CueKind } from '../../src/sim/mind/cues.ts';
import { MIND_DIAL_DEFAULTS } from '../../src/sim/mind/dials.ts';
import { Channel, SEPARATION_COLUMN } from '../../src/sim/mind/interoception.ts';
import { LEDGER, LEDGER_COLUMNS, bondAfter } from '../../src/sim/mind/ledger.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { Looks, PerceptSource } from '../../src/sim/mind/perception.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';

const seed = Number(process.argv[2]);
if (!Number.isInteger(seed)) throw new Error('usage: village.ts <seed> [raise] [open] [wells]');
const RAISE = Number(process.argv[3] ?? 25);
const OPEN = Number(process.argv[4] ?? 5);
const WELLS = Number(process.argv[5] ?? 1);
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const file = `${dir}village-${seed}.json`;

/** Where absence starts and where it is whole, metres, for a closest person still in sight. */
export const ALONG = {
  along: { from: 61, to: 150, soon: false },
  reach: { from: 0.9, to: 61, soon: false },
  soon: { from: Number.POSITIVE_INFINITY, to: Number.POSITIVE_INFINITY, soon: true },
} as const;
type Arm = 'built' | keyof typeof ALONG;

/** What the script saw over one future. */
interface Tally {
  /** Looks at which the drive was worked out (a body that can feel it, not spawned this tick). */
  looks: number;
  /** Looks at which the recomputed built value differed from the ledger's, and the largest difference. */
  mismatches: number;
  largest: number;
  /** Looks with a closest person in sight beyond `from`; looks at which distance raised the drive. */
  beyond: number;
  raised: number;
  /** Sums of the drive as built and as the arm has it, over looks. */
  builtSum: number;
  armSum: number;
  /** Closest persons at looks: named within 0.9 m, 0.9–10 m, 10–61 m, 61–150 m; and not named (out of sight). */
  named: number[];
  unseen: number;
}
const blank = (): Tally => ({ looks: 0, mismatches: 0, largest: 0, beyond: 0, raised: 0, builtSum: 0, armSum: 0, named: [0, 0, 0, 0], unseen: 0 });
const BINS = [0.9, 10, 61];

/** The memory with the separation drive replaced by the arm's, after the ledger has felt it (`../E0…/lib.ts`, `loving`). */
function alongOf(memory: Memory, sim: Sim, span: { from: number; to: number; soon: boolean }, tally: Tally): Memory {
  const own = Object.create(memory) as Memory;
  const agents = sim.state.agents;
  const L = LEDGER.entries;
  const perDay = sim.config.time.ticksPerDay;
  const absentTicks = (LEDGER.absentHours * perDay) / 24;
  const bondNow = new Float64Array(L);
  const nearest = new Int32Array(LEDGER.closest);
  const distress = new Float64Array(L);
  const seenAtM = new Float64Array(L);
  /** Absence held at the last look that named a person, by (looker id × 2³² + person id). */
  const held = new Map<number, number>();
  const ramp = (m: number) => (m <= span.from ? 0 : m >= span.to ? 1 : (m - span.from) / (span.to - span.from));
  own.learn = (slot: number, look: Percepts, drives: Float64Array, offset: number, gutPain: number) => {
    const tick = sim.state.tick;
    const felt = drives[offset + Channel.SEPARATION];
    const spawned = agents.column<Float64Array>('spawnTick').data;
    const formed = agents.column<Uint8Array>('genomeFormed').data;
    const dial = agents.column<Float64Array>('separationSensitivity').data;
    const raw = formed[slot] === 1 ? dial[slot] : MIND_DIAL_DEFAULTS.separationSensitivity;
    const sens = raw > 0 ? raw : 0;
    if (spawned[slot] !== tick && sens > 0) {
      const id = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
      const seenAt = agents.column<Uint32Array>(LEDGER_COLUMNS.ledSeenAt.name).data;
      const bond = agents.column<Float32Array>(LEDGER_COLUMNS.ledBond.name).data;
      const me = agents.id.data[slot] * 4294967296;
      const base = slot * L;
      distress.fill(0);
      seenAtM.fill(-1);
      for (let n = 0; n < look.n; n++) {
        if (look.source[n] !== PerceptSource.AGENT || look.cue[n] >>> 24 !== CueKind.INDIVIDUAL) continue;
        const who = look.ref[n] >>> 0;
        let e = -1;
        for (let i = base; i < base + L; i++) {
          if (id[i] === who) {
            e = i;
            break;
          }
        }
        if (e < 0) continue;
        seenAtM[e - base] = look.dist[n];
        held.set(me + who, ramp(look.dist[n]));
        const bits = look.looks[n];
        const d = (bits & (Looks.WOUND | Looks.BURN)) !== 0 ? LEDGER.distressWound : (bits & (Looks.LAME | Looks.ARM)) !== 0 ? LEDGER.distressLame : 0;
        if (d !== 0) distress[e - base] = d;
      }
      let found = 0;
      for (let i = 0; i < L; i++) {
        const e = base + i;
        bondNow[i] = id[e] === 0 || !(bond[e] > 0) ? 0 : bondAfter(bond[e], tick - seenAt[e], perDay);
        if (!(bondNow[i] > 0)) continue;
        let at = found;
        while (at > 0 && bondNow[nearest[at - 1]] < bondNow[i]) at--;
        if (at >= LEDGER.closest) continue;
        if (found < LEDGER.closest) found++;
        for (let q = found - 1; q > at; q--) nearest[q] = nearest[q - 1];
        nearest[at] = i;
      }
      let freeBuilt = 1;
      let freeArm = 1;
      let beyond = false;
      for (let i = 0; i < L; i++) {
        const b = bondNow[i];
        if (!(b > 0)) continue;
        let missed = false;
        for (let q = 0; q < found && !missed; q++) missed = nearest[q] === i;
        const away = tick - seenAt[base + i];
        const absent = !missed ? 0 : away >= absentTicks ? 1 : away / absentTicks;
        const d = distress[i];
        const u = sens * b * (absent > d ? absent : d);
        freeBuilt *= 1 - (u < 1 ? u : 1);
        let a = span.soon && missed && away > 0 ? 1 : absent;
        if (missed) {
          const h = seenAtM[i] >= 0 ? ramp(seenAtM[i]) : (held.get(me + id[base + i]) ?? 0);
          if (seenAtM[i] > span.from) beyond = true;
          if (seenAtM[i] < 0) tally.unseen++;
          else {
            let k = 0;
            while (k < BINS.length && seenAtM[i] > BINS[k]) k++;
            tally.named[k]++;
          }
          if (h > a) a = h;
        }
        const w = sens * b * (a > d ? a : d);
        freeArm *= 1 - (w < 1 ? w : 1);
      }
      const built = 1 - freeBuilt;
      const arm = 1 - freeArm;
      tally.looks++;
      const diff = Math.abs(built - felt);
      if (diff > 0) {
        tally.mismatches++;
        if (diff > tally.largest) tally.largest = diff;
      }
      if (beyond) tally.beyond++;
      if (arm > built) tally.raised++;
      tally.builtSum += built;
      tally.armSum += arm;
      drives[offset + Channel.SEPARATION] = arm;
      agents.column<Float32Array>(SEPARATION_COLUMN.name).data[slot] = arm;
    }
    memory.learn!(slot, look, drives, offset, gutPain);
  };
  return own;
}

/** The futures: E0's (`futures.ts`), with the simulation's own mind (`built`) in place of the script's three. Nobody is brought home. */
const gates = (need: Rules['need'], oases: Rules['oases'], strangers = false): Rules => ({ need, oases, love: 'built', danger: false, strangers, night: 'free', watching: true, share: WHOLE });
const FUTURES: [string, Rules, Arm, 'open' | 'wells'][] = [];
for (const arm of ['built', 'along', 'reach', 'soon'] as const) {
  FUTURES.push([`home-${arm}`, gates('felt', 'home'), arm, 'open']);
  FUTURES.push([`none-${arm}`, gates('none', 'home'), arm, 'open']);
  FUTURES.push([`wells-${arm}`, gates('felt', 'wells'), arm, 'wells']);
}
FUTURES.push(['wells-strangers', gates('felt', 'wells', true), 'built', 'wells']);

if (!existsSync(file)) {
  const t0 = Date.now();
  const secs = () => ((Date.now() - t0) / 1000).toFixed(0);
  const v = begin(seed, { ...RAISING, love: 'built' });
  if (v === null) writeFileSync(file, JSON.stringify({ seed, site: false }));
  else {
    live(v, Math.min(5, RAISE));
    if (RAISE > 5) {
      v.rules = { ...v.rules, night: 'mostly' };
      live(v, RAISE - 5);
    }
    const there = persons(v.sim).length;
    const raised = hashSim(v.sim);
    console.log(seed, `raised in ${secs()} s: ${there} people, hash ${raised}`);
    const saved = save(v);
    const futures: Record<string, unknown> = {};
    for (const [name, rules, arm, part] of FUTURES) {
      const tally = blank();
      watchers.wrap = arm === 'built' ? null : (memory, sim) => alongOf(memory, sim, ALONG[arm], tally);
      const u = open(structuredClone(saved), rules);
      watchers.wrap = null;
      const { result } = live(u, part === 'open' ? OPEN : WELLS);
      futures[name] = { ...result, hash: hashSim(u.sim), tally: arm === 'built' ? null : tally };
      const g = (l: unknown) => (l as (number | null)[]).map((q) => (q === null ? '-' : q.toFixed(2))).join('/');
      const w = result.wells as { people: number; pairs: number; together: number } | null;
      console.log(
        seed,
        name,
        `alive ${(result.alive as number[]).join('/')} | company ${g(result.real)}, beyond chance ${g(result.excess)} | home at night ${g(result.home)}` +
          (w ? ` | wells: ${w.people} came, ${w.together} of ${w.pairs} pairs together` : '') +
          (arm === 'built' ? '' : ` | ${tally.looks} looks, ${tally.mismatches} differ from built (largest ${tally.largest.toExponential(1)}), raised at ${tally.raised}, mean ${(tally.builtSum / Math.max(1, tally.looks)).toFixed(3)} → ${(tally.armSum / Math.max(1, tally.looks)).toFixed(3)}; closest named ${tally.named.join('/')}, unseen ${tally.unseen}`) +
          ` | ${secs()} s`,
      );
    }
    writeFileSync(file, `${JSON.stringify({ seed, site: true, there, raised, futures, seconds: Number(secs()) })}\n`);
  }
}
