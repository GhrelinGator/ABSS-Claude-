// 4.6g (side item 37), on `main` after T-056, fresh seeds above 1130. Read-only: it watches the mind's doors and the
// bodies' columns and changes nothing (the state hash at the end is printed to show it).
// lastdays.ts repeated, and three questions added: how far water and its signs (reeds, greens) were when thirst
// pressed and what the eye's range let through; what a drink taken in passing (thirst under a third) teaches; and
// who, after a deep drink (begun at a third or more), goes back to it the next time thirst presses.
//
//   node experiments/P4-finding-water/reach.ts <seed> [die=0] [days=48]

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { MEMORY_COLUMNS, actOfKey, createMemory, cueOfKey } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, PERCEIVED_CLASSES, classKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { PERCEPTION } from '../../src/sim/mind/perception.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { POOL_LAYERS } from '../../src/sim/world/pools.ts';

const [seed, die, days] = [Number(process.argv[2]), Number(process.argv[3] ?? 0), Number(process.argv[4] ?? 48)];
const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const isWater = (c: number) => cueKind(c) === CueKind.CLASS && classKind(cuePayload(c)) === ClassKind.WATER;
// Signs: every look of reed and of greens, the two plants that need ground at least 0.3 moist (world/plants.ts).
const SIGN = new Set<number>();
for (const [i, k] of PERCEIVED_CLASSES.entries()) if (/^(reed|greens), (bare|in leaf|bearing)$/.test(k.name)) SIGN.add(i);
const isSign = (c: number) => cueKind(c) === CueKind.CLASS && SIGN.has(cuePayload(c));
const WATER_RANGE = PERCEPTION.rangeM[2];
const REACH = 2;
const PRESS = 1 / 3;
const HARD = 2 / 3;

/** One spell of thirst: from the choice at which it reached a third to the one at which it was under a third again, or death. */
interface Spell {
  id: number;
  /** Which of the founder's spells (1 = its first). */
  nth: number;
  from: number;
  to: number;
  /** Real distance to the nearest water anywhere when it began, m. */
  real: number;
  /** Had the founder begun a drink at a third or more before this spell? */
  deepBefore: boolean;
  /** Choices; those with water in the look, the nearest seen; those in bright light; mean range factor. */
  n: number;
  seen: number;
  seenAt: number;
  bright: number;
  rf: number;
  /** Choices at which real water lay within the bright, open-ground range (400 m) but none was seen; within 400 × the look's range factor. */
  inRangeUnseen: number;
  inFactorUnseen: number;
  /** Choices with real water within 400 m, 1 km, 2 km. */
  within400: number;
  within1k: number;
  within2k: number;
  /** Choices with a sign in the look and no water; the nearest sign's own real distance to water, summed, and the founder's. */
  signNoWater: number;
  signToWater: number[];
  selfToWater: number[];
  /** Choices with water seen beyond reach (2 m); what consume on it predicted for thirst (summed), and how often it was chosen. */
  far: number;
  farPred: number;
  farChosen: number;
  /** Choices with water at hand; chosen. */
  hand: number;
  handChosen: number;
  /** Choices at which remembered water was offered; the nearest; chosen; offered at a place of an earlier deep drink. */
  recalled: number;
  recalledAt: number;
  recalledChosen: number;
  recalledDeep: number;
  /** Drinks begun: at hand, seen beyond reach, remembered; at a place of an earlier deep drink. */
  drinksHand: number;
  drinksSeen: number;
  drinksMem: number;
  drinksDeepPlace: number;
  /** Approaches on water. */
  toward: number;
  /** How the spell ended: 'eased', 'thirst', 'other', 'end'. */
  end: string;
  /** The founder's swallowingPull (§4.21.2) and needContext (§4.20.5). */
  pull: number;
  needContext: number;
}

interface Choice {
  tick: number;
  thirst: number;
  /** Water candidates: the cell, dist, from memory, at a deep place, and predicted thirst change. */
  w: { cell: number; d: number; mem: boolean; deep: boolean; pred: number }[];
  /** Dim or dark at the eye; cold now. */
  dark: number;
  cold: number;
}

let memory: Memory;
const sim = createSim(
  validateConfig(raw),
  SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((sm) => watch(createMemory(sm))) : s)),
);
const agents = sim.state.agents;
const px = () => agents.column<Float64Array>('x').data;
const py = () => agents.column<Float64Array>('y').data;
const { widthCells: W, heightCells: H, cellSizeM: CS } = sim.config.world;
const kind = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
const pool = sim.state.world.layer<Float32Array>(POOL_LAYERS.pool);
const running = sim.state.world.layer<Uint8Array>(POOL_LAYERS.running);

/** The real distance to the nearest cell with water to drink, m, by rings out to 12 km; kept per cell and hour. */
const nearCache = new Map<number, number>();
let cacheHour = -1;
function nearestWater(x: number, y: number): number {
  const hour = Math.floor(sim.state.tick / 6);
  if (hour !== cacheHour) {
    nearCache.clear();
    cacheHour = hour;
  }
  const ci = Math.floor(x / CS);
  const cj = Math.floor(y / CS);
  const key = cj * W + ci;
  const hit = nearCache.get(key);
  // Within a cell the distance differs by at most a cell's diagonal; the cell's centre stands for it.
  if (hit !== undefined) return hit;
  const cx = (ci + 0.5) * CS;
  const cy = (cj + 0.5) * CS;
  let best = Infinity;
  for (let r = 0; r <= 120; r++) {
    if (best < (r - 1) * CS) break;
    for (let j = cj - r; j <= cj + r; j++) {
      if (j < 0 || j >= H) continue;
      for (let i = ci - r; i <= ci + r; i += j === cj - r || j === cj + r ? 1 : 2 * r || 1) {
        if (i < 0 || i >= W) continue;
        const k = j * W + i;
        if (kind[k] === Water.DRY && !(pool[k] >= 0.05) && running[k] !== 1) continue;
        const dx = Math.max(i * CS - cx, 0, cx - (i + 1) * CS);
        const dy = Math.max(j * CS - cy, 0, cy - (j + 1) * CS);
        const d = Math.hypot(dx, dy);
        if (d < best) best = d;
      }
    }
  }
  nearCache.set(key, best);
  return best;
}

const spells: Spell[] = [];
const openSpell = new Map<number, Spell>();
const nth = new Map<number, number>();
/** Per founder: the 400 m places where it began a drink at a third or more. */
const deepPlaces = new Map<number, Set<number>>();
const choice = new Map<number, Choice>();
/** Every drink begun: [thirst at its start, source 0 hand / 1 seen / 2 remembered, place remembered after it (filled later), real distance]. */
const drinks: { id: number; t: number; src: number; cell: number; kept: number; tick: number; dark: number; cold0: number; dCold: number; dThirst: number; ticks: number }[] = [];
const pendingDrink = new Map<number, number>();
let curSlot = -1;

function placeHolds(slot: number, cell: number): boolean {
  const keys = agents.column<Uint32Array>(MEMORY_COLUMNS.placeKey.name).data;
  const cells = agents.column<Uint32Array>(MEMORY_COLUMNS.placeCell.name).data;
  const w = MEMORY_COLUMNS.placeKey.width!;
  for (let q = slot * w; q < (slot + 1) * w; q++) if (keys[q] !== 0 && cells[q] === cell && isWater(cueOfKey(keys[q])) && actOfKey(keys[q]) === Act.CONSUME) return true;
  return false;
}

function watch(m: Memory): Memory {
  memory = m;
  const own = Object.create(m) as Memory;
  own.recall = (slot, look, cands, drives, offset) => {
    const before = cands.n;
    m.recall(slot, look, cands, drives, offset);
    const id = agents.id.data[slot];
    // A drink begun at the choice before: is its cell remembered now that it has ended?
    const pd = pendingDrink.get(slot);
    if (pd !== undefined) {
      const dr = drinks[pd];
      // learn() ran before recall at this look, so the drink has ended and been learned from.
      dr.kept = placeHolds(slot, dr.cell) ? 1 : 0;
      // What the drink did, from its start to this look: cold and thirst, and how long it took.
      dr.dCold = drives[offset + Channel.COLD] - dr.cold0;
      dr.dThirst = drives[offset + Channel.THIRST] - dr.t;
      dr.ticks = sim.state.tick - dr.tick;
      pendingDrink.delete(slot);
    }
    const t = drives[offset + Channel.THIRST];
    const deep = deepPlaces.get(id);
    const w: Choice['w'] = [];
    for (let i = 0; i < cands.n; i++) {
      if (!isWater(cands.cue[i]) || cands.act[i] !== Act.CONSUME) continue;
      const mem = cands.place[i] !== 0 && i >= before;
      const cell = cands.ref[i];
      w.push({ cell, d: cands.dist[i], mem, deep: deep !== undefined && deep.has(memory.placeOfCell(cell)), pred: NaN });
    }
    choice.set(slot, { tick: sim.state.tick, thirst: t, w, dark: look.lightLevel < PERCEPTION.dimBelow ? 1 : 0, cold: drives[offset + Channel.COLD] });
    let s = openSpell.get(id);
    if (t < PRESS) {
      if (s) {
        s.end = 'eased';
        s.to = sim.state.tick;
        openSpell.delete(id);
      }
      return;
    }
    const [x, y] = [px()[slot], py()[slot]];
    const real = nearestWater(x, y);
    if (!s) {
      const k = (nth.get(id) ?? 0) + 1;
      nth.set(id, k);
      s = {
        id, nth: k, from: sim.state.tick, to: -1, real, deepBefore: deep !== undefined && deep.size > 0,
        n: 0, seen: 0, seenAt: Infinity, bright: 0, rf: 0, inRangeUnseen: 0, inFactorUnseen: 0, within400: 0, within1k: 0, within2k: 0,
        signNoWater: 0, signToWater: [], selfToWater: [], far: 0, farPred: 0, farChosen: 0, hand: 0, handChosen: 0,
        recalled: 0, recalledAt: Infinity, recalledChosen: 0, recalledDeep: 0, drinksHand: 0, drinksSeen: 0, drinksMem: 0, drinksDeepPlace: 0,
        toward: 0, end: 'end', pull: agents.column<Float64Array>('swallowingPull').data[slot], needContext: agents.column<Float64Array>('needContext').data[slot],
      };
      spells.push(s);
      openSpell.set(id, s);
    }
    s.n++;
    s.rf += look.rangeFactor;
    if (look.lightLevel >= PERCEPTION.dimBelow) s.bright++;
    let seenNear = Infinity;
    let signBest = Infinity;
    let signs = 0;
    for (let i = 0; i < look.n; i++) {
      if (isWater(look.cue[i]) && look.dist[i] < seenNear) seenNear = look.dist[i];
      if (isSign(look.cue[i])) {
        // Each sign class's nearest cell: how far it lies from water.
        signs++;
        const d = nearestWater(look.x[i], look.y[i]);
        if (d < signBest) signBest = d;
      }
    }
    if (seenNear < Infinity) {
      s.seen++;
      if (seenNear < s.seenAt) s.seenAt = seenNear;
    } else {
      if (real <= WATER_RANGE) s.inRangeUnseen++;
      if (real <= WATER_RANGE * look.rangeFactor) s.inFactorUnseen++;
      if (signs > 0) {
        s.signNoWater++;
        s.signToWater.push(signBest);
        s.selfToWater.push(real);
      }
    }
    if (real <= 400) s.within400++;
    if (real <= 1000) s.within1k++;
    if (real <= 2000) s.within2k++;
    for (const c of w) {
      if (c.mem) {
        s.recalled++;
        if (c.d < s.recalledAt) s.recalledAt = c.d;
        if (c.deep) s.recalledDeep++;
      }
    }
  };
  own.begin = (slot, look) => {
    curSlot = slot;
    m.begin(slot, look);
  };
  own.predict = (c, act, distM, out, there, credence) => {
    m.predict(c, act, distM, out, there, credence);
    if (curSlot >= 0 && act === Act.CONSUME && isWater(c)) {
      const ch = choice.get(curSlot);
      if (ch) for (const wc of ch.w) if (Number.isNaN(wc.pred) && wc.d === distM && (wc.mem ? (there ?? 0) !== 0 : (there ?? 0) === 0)) {
        wc.pred = out[Channel.THIRST];
        break;
      }
    }
  };
  return own;
}

const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
stepSim(sim, 1);
if (die > 0) {
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + die * 1000 + seed) >>> 0;
  for (const domain of Object.values(StreamDomain)) if (!keep.includes(domain)) seedStream(sim.state.streams, domain * STREAM_WORDS, s, domain, 0);
  const rng = agents.column<Uint32Array>('rng').data;
  for (let a = 0; a < agents.highWater; a++) if (agents.alive.data[a] === 1) seedStream(rng, a * STREAM_WORDS, s, 0x40000000 + agents.id.data[a], 0);
}
const ids = () => {
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const l = new Map<number, number>();
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) l.set(agents.id.data[s], s);
  return l;
};
let alive = ids();
const founders = new Set(alive.keys());
const thirstDead = new Set<number>();
for (let t = 1; t < days * 144; t++) {
  choice.clear();
  curSlot = -1;
  const before = deaths[2];
  stepSim(sim, 1);
  const k = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const on = agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
  const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
  const ref = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
  for (const [slot, ch] of choice) {
    if (agents.alive.data[slot] !== 1 || start[slot] !== ch.tick) continue;
    const id = agents.id.data[slot];
    if (!founders.has(id)) continue;
    const s = openSpell.get(id);
    const water = isWater(on[slot]);
    // Which water candidate was chosen: the one whose cell is the act's (a cell is offered once, seen or remembered).
    let picked = -1;
    if (water) for (let i = 0; i < ch.w.length; i++) if (ch.w[i].cell === ref[slot]) picked = i;
    if (s) {
      for (let i = 0; i < ch.w.length; i++) {
        const c = ch.w[i];
        if (c.mem) {
          if (i === picked && k[slot] === Act.CONSUME) s.recalledChosen++;
        } else if (c.d > REACH) {
          s.far++;
          if (!Number.isNaN(c.pred)) s.farPred += c.pred;
          if (i === picked && k[slot] === Act.CONSUME) s.farChosen++;
        } else {
          s.hand++;
          if (i === picked && k[slot] === Act.CONSUME) s.handChosen++;
        }
      }
      if (water && k[slot] === Act.APPROACH) s.toward++;
    }
    if (water && k[slot] === Act.CONSUME) {
      const c = picked >= 0 ? ch.w[picked] : null;
      const src = c === null ? 1 : c.mem ? 2 : c.d > REACH ? 1 : 0;
      const cell = ref[slot];
      const pl = memory.placeOfCell(cell);
      const deep = deepPlaces.get(id);
      if (s) {
        if (src === 0) s.drinksHand++;
        else if (src === 1) s.drinksSeen++;
        else s.drinksMem++;
        if (deep !== undefined && deep.has(pl) && s.deepBefore) s.drinksDeepPlace++;
      }
      pendingDrink.set(slot, drinks.length);
      drinks.push({ id, t: ch.thirst, src, cell, kept: -1, tick: ch.tick, dark: ch.dark, cold0: ch.cold, dCold: NaN, dThirst: NaN, ticks: -1 });
      if (ch.thirst >= PRESS) {
        if (deep === undefined) deepPlaces.set(id, new Set([pl]));
        else deep.add(pl);
      }
    }
  }
  const now = ids();
  const gone = [...alive.keys()].filter((id) => !now.has(id));
  // Of those gone this tick, as many as thirst took: those whose spell of thirst had lasted longest (as lastdays.ts).
  const took = gone.filter((id) => openSpell.has(id)).sort((a, b) => openSpell.get(a)!.from - openSpell.get(b)!.from).slice(0, deaths[2] - before);
  for (const id of took) thirstDead.add(id);
  for (const id of gone) {
    const s = openSpell.get(id);
    if (s) {
      s.end = thirstDead.has(id) ? 'thirst' : 'other';
      s.to = sim.state.tick;
      openSpell.delete(id);
    }
  }
  alive = now;
}
for (const s of openSpell.values()) s.to = sim.state.tick;
const fin = (v: number) => (v === Infinity ? null : Math.round(v * 10) / 10);
const out = {
  seed,
  die,
  alive: alive.size,
  thirstDead: thirstDead.size,
  hash: hashSim(sim),
  spells: spells.map((s) => ({ ...s, real: fin(s.real), seenAt: fin(s.seenAt), recalledAt: fin(s.recalledAt), signToWater: s.signToWater.map(fin), selfToWater: s.selfToWater.map(fin) })),
  drinks,
};
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}reach-${seed}-${die}.json`, `${JSON.stringify(out)}\n`);
console.log(seed, die, 'alive', alive.size, 'dead of thirst', thirstDead.size, 'drinks', drinks.length, 'spells', spells.length, 'hash', out.hash);
