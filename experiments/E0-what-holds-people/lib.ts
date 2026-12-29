// E0 (PLAN.md), the scripted parts: the site, the net that holds people short of dying, water where the experiment puts
// it, the way home at dusk, births spread out, love for the three closest, strangers, and the valley's own wolves and big
// cats. Experiment only: nothing here is a setting of the simulation, and nothing in src/ knows of it.
//
// What the net gives is hidden from learning: the change it makes in a felt drive is taken out of what the act under way
// is credited with (the pilots' eden.ts), so no act is praised or blamed for a gift.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, loadSim, saveSim, spawnEntity, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { METABOLISM, Sex, basalKcalPerDay, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { fullWaterKg } from '../../src/sim/body/heat.ts';
import { GUT, poisonStrength, stomachMostKgOf } from '../../src/sim/body/gut.ts';
import { bloodVolumeL } from '../../src/sim/body/injury.ts';
import { ACTS, ActEnd, Act } from '../../src/sim/mind/acts.ts';
import type { Candidates } from '../../src/sim/mind/choice.ts';
import { ClassKind, CueKind, classKind, classWhat, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { CHANNELS, Channel, SEPARATION_COLUMN, createInteroception } from '../../src/sim/mind/interoception.ts';
import { LEDGER, LEDGER_COLUMNS, bondAfter } from '../../src/sim/mind/ledger.ts';
import { MEMORY, createMemory, cueOfKey } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { Looks, PerceptSource } from '../../src/sim/mind/perception.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';
import { AnimalKind, BITES_INJURY_FIELDS, bitesOf } from '../../src/sim/world/animals.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { FIRE_LAYERS, FIRE_STORE, FireStage } from '../../src/sim/world/fire.ts';
import { PLANT_SPECIES, coverLayer, foodLayer } from '../../src/sim/world/plants.ts';
import { POOL_LAYERS } from '../../src/sim/world/pools.ts';
import { Soil, TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';

/** Every number of the script, set before any run it is used in. */
export const E0 = {
  women: 8,
  men: 8,
  /** The site: no river, lake or spring within this, and this far from the map's edge, m. */
  dryWithinM: 2500,
  edgeM: 5000,
  /** Fat is held at this share of body mass: a body at 6% or more is nourished enough to bear and to give milk (§3.10, §3.13). */
  fatFloor: 0.065,
  /** Lean tissue is held at this share of what the body built (starvation kills under 0.6). */
  leanFloor: 0.92,
  /**
   * The water deficit is held at this share of body mass (15% kills): thirst two thirds of its range. At 6%, as first
   * planned, a thirst that never passed 0.4 was seldom worth a drink, and the net gave villagers up to half their water;
   * at 10% it gives 1–3% (the rehearsal, D-139).
   */
  waterDeficit: 0.1,
  /** Everyone is kept warm: the core between these, the skin and limbs at least this, °C. Warmth is not one of the reasons tested, and a night's cold is blamed on whatever was done at dusk. */
  coreFrom: 36.6,
  coreTo: 37.8,
  shellFrom: 32,
  /**
   * Blood missing is held at this share of the volume (40% kills), bleeding at this share of it a minute (15 ml of an adult's
   * 4.5 L; as 15 ml for everyone, as first rehearsed, it bled small children to death within a step), infection of a wound at
   * this severity (1 kills), poison at this share of a lethal strength.
   */
  bloodLost: 0.2,
  bleedShare: 1 / 300,
  infection: 0.5,
  poison: 0.6,
  /** Where need is not felt: fat for this many days of rest, the stomach this full, no water missing. */
  easyFatDays: 40,
  easyFill: 0.7,
  /** Infants go where their mother goes until this age, years. */
  carriedUntil: 2.5,
  /** At most one birth in this many days: the pregnancies beyond it wait at their first day. */
  birthEveryDays: 30,
  /** Everyone is brought home at this share of the day (18:14), if farther than `homeM`. */
  duskAt: 0.76,
  homeM: 40,
  /** On a night of finding their own way, this share of people, drawn afresh each dusk, is not brought. */
  ownWay: 0.25,
  /** A pool every this many cells each way, where water is in many places: in sight (400 m) from everywhere. */
  poolEvery: 5,
  poolDepthM: 0.5,
  /** At 2.5 km, as first planned, one to four people of thirty found one in three days (the rehearsal). */
  wellsAtM: 1000,
  /**
   * As a mother puts food to a weaned child's mouth, the first drinks and the first meals of a life after `carriedUntil` are
   * put to the lips: at this hunger or thirst, within this of a pool or of a bearing nut tree, until that many have each
   * taken this much of it away. Without it about half of those born in the village never once ate, hungry beside the
   * grove for twenty years: after long hunger the untried is expected to go as badly as everything has (D-139).
   */
  lessonFrom: 1 / 3,
  lessonWithinM: 100,
  lesson: 0.2,
  lessons: 3,
  /** Beside each pool a grove: nut trees over this share of the cells within `groveCells` of it, this much food standing in each at dawn. */
  groveCells: 1,
  groveCover: 0.3,
  groveKg: 600,
  /** Love: bonds at full rate, a bond b missed at this × b (a person seen twelve hours a day, b 0.87, at 0.4), the closest this many. */
  attachment: 1,
  missedAt: 0.46,
  closest: 3,
  /** Someone counts among the closest while the bond, faded by absence, is at least this. */
  bondLeast: 0.1,
} as const;

export interface Shares {
  food: number;
  water: number;
  warmth: number;
  healing: number;
  poison: number;
  safety: number;
}
export const WHOLE: Shares = { food: 1, water: 1, warmth: 1, healing: 1, poison: 1, safety: 1 };

/** The world one future is lived in. */
export interface Rules {
  /** Food and water: felt, and held short of killing; or none, everyone kept fed and watered wherever they are. */
  need: 'felt' | 'none';
  /** Oases, a pool with a grove of nuts beside it, the only water people can find: one, at home; one every 500 m; or eight, 1 km from a home gone dry and bare. */
  oases: 'home' | 'many' | 'wells';
  /**
   * Bonds, and who is missed: `three`, the closest, by hours in contact (touch, nursing, carrying); `sight`, the three
   * most bond-hours were gathered with, nearly all of them hours in sight; `all`, everyone known, as the simulation had it
   * when E0 ran (§5.12.4, Q30; since 4.4o its ablation `closest: false`); `built`, whoever the simulation's own mind misses
   * (since 4.4o the three closest, §5.19); `none`, no bonds, no one.
   */
  love: 'three' | 'sight' | 'all' | 'built' | 'none';
  strangers: boolean;
  danger: boolean;
  /** Who is brought home at dusk: everyone, three in four drawn afresh each dusk, or no one; or, a control, each set down beside the one they were closest to. */
  night: 'home' | 'mostly' | 'free' | 'closest';
  /** Practice and learning by watching others (the ablations `copying` and `vicarious`). */
  watching: boolean;
  /** Of what each part of the net would give, the share it gives. */
  share: Shares;
  /** Whether the first drinks and meals of a life are shown (`lessonFrom`); left out, they are (E0 always did). */
  shown?: boolean;
  /** By script, `sucklingPull` draws a young body only to a person who makes or holds milk (a pilot, `../P4-ladder/milk.ts`); left out, to anyone it lies against, as built (§5.17.1). */
  milkOnly?: boolean;
}
export const RAISING: Rules = { need: 'felt', oases: 'home', love: 'three', strangers: false, danger: false, night: 'home', watching: true, share: WHOLE };

/** What a village is beside the simulation's own state. */
export interface Meta {
  seed: number;
  home: number;
  wells: number[];
  founders: number[];
  /** Everyone born there: id, mother, father, the tick. */
  born: [number, number, number, number][];
  /** The tick before which no waiting pregnancy may begin. */
  nextBirthAt: number;
  /** Deep drinks and deep meals each person has had, up to `lessons`. */
  lessons: Record<string, [number, number]>;
  /** As the gates first opened: whom each person was closest to, the closest first. */
  closest?: Record<string, number[]>;
}

/** What the net gave and what people took themselves since it was last cleared, over persons of 6 years or more. */
export interface Given {
  netKcal: number;
  netWaterKg: number;
  netWarmTicks: number;
  personTicks: number;
  /** What the net gave each person, of any age: kcal, kg of water. */
  each: Map<number, [number, number]>;
}

export interface Village {
  sim: Sim;
  meta: Meta;
  rules: Rules;
  given: Given;
}

export function configOf(seed: number) {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 80, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  return validateConfig(raw);
}

/** A number in [0, 1) from three integers: the script's own dice, which hold no state and touch no stream of the sim. */
export function dice(a: number, b: number, c: number): number {
  let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b ^ 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c ^ 0x94d049bb, 0x27d4eb2f);
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

const isWater = (c: number) => cueKind(c) === CueKind.CLASS && classKind(cuePayload(c)) === ClassKind.WATER;
const NUT = PLANT_SPECIES.find((sp) => sp.name === 'nut')!;
const NUT_INDEX = PLANT_SPECIES.indexOf(NUT);
const isNut = (c: number) => cueKind(c) === CueKind.CLASS && classKind(cuePayload(c)) === ClassKind.PLANT && classWhat(cuePayload(c)) === NUT_INDEX;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
export const persons = (sim: Sim): number[] => {
  const { agents } = sim.state;
  const sex = agents.column<Uint8Array>('sex').data;
  const out: number[] = [];
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) out.push(s);
  return out;
};
export const ageOf = (sim: Sim, slot: number): number => (sim.state.tick - f64(sim, 'born')[slot]) / ticksPerYear(sim.config);
export const spot = (sim: Sim, cell: number): [number, number] => {
  const { widthCells: W, cellSizeM: cs } = sim.config.world;
  return [((cell % W) + 0.5) * cs, (Math.floor(cell / W) + 0.5) * cs];
};

/** The home of a valley: of the dry cells that qualify, the one with most food standing within 1 km; −1 if there is none. */
export function siteOf(sim: Sim): number {
  const { widthCells: W, heightCells: H, cellSizeM: cs } = sim.config.world;
  const kind = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  const soil = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.soil);
  const N = W * H;
  // Cells within `dryWithinM` of permanent water, by stamping discs.
  const wet = new Uint8Array(N);
  const r = Math.ceil(E0.dryWithinM / cs);
  for (let k = 0; k < N; k++) {
    if (kind[k] === Water.DRY) continue;
    const i = k % W;
    const j = (k - i) / W;
    for (let dj = -r; dj <= r; dj++) {
      const y = j + dj;
      if (y < 0 || y >= H) continue;
      const half = Math.floor(Math.sqrt(r * r - dj * dj));
      wet.fill(1, y * W + Math.max(0, i - half), y * W + Math.min(W - 1, i + half) + 1);
    }
  }
  // Food standing, summed over squares by a running table.
  const food = new Float64Array(N);
  for (const sp of PLANT_SPECIES) {
    const kg = sim.state.world.layer<Float32Array>(foodLayer(sp));
    const kcal = (sp.food as { kcalPerKg?: number }).kcalPerKg ?? 0;
    for (let k = 0; k < N; k++) food[k] += kg[k] * kcal;
  }
  const sum = new Float64Array((W + 1) * (H + 1));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) sum[(j + 1) * (W + 1) + i + 1] = food[j * W + i] + sum[j * (W + 1) + i + 1] + sum[(j + 1) * (W + 1) + i] - sum[j * (W + 1) + i];
  const e = Math.ceil(E0.edgeM / cs);
  const q = Math.round(1000 / cs);
  let best = -1;
  let most = -1;
  for (let j = e; j < H - e; j++) {
    for (let i = e; i < W - e; i++) {
      const k = j * W + i;
      if (wet[k] === 1 || soil[k] === Soil.ROCK) continue;
      const v = sum[(j + q + 1) * (W + 1) + i + q + 1] - sum[(j - q) * (W + 1) + i + q + 1] - sum[(j + q + 1) * (W + 1) + i - q] + sum[(j - q) * (W + 1) + i - q];
      if (v > most) {
        most = v;
        best = k;
      }
    }
  }
  return best;
}

/** The eight wells: `wellsAtM` from home toward the eight winds. */
export function wellsOf(sim: Sim, home: number): number[] {
  const { widthCells: W, cellSizeM: cs } = sim.config.world;
  const d = E0.wellsAtM / cs;
  const a = d * Math.SQRT1_2;
  return [[0, -d], [a, -a], [d, 0], [a, a], [0, d], [-a, a], [-d, 0], [-a, -a]].map(([i, j]) => home + Math.round(j) * W + Math.round(i));
}

/**
 * A watcher on the minds, for experiments that read choices (experiments/P4-why-blows): `wrap` is handed each village's
 * predictor as the pipeline is made and returns a pass-through to use instead, and `after` runs after every step of the
 * mind system. Unset, the pipeline is exactly as before; set, it must draw nothing and write nothing the simulation reads.
 */
export const watchers: { wrap: ((memory: Memory, sim: Sim) => Memory) | null; after: () => void } = { wrap: null, after: () => {} };

/**
 * Systems of the simulation's own put in place of the pipeline's by name, for an experiment's off switch
 * (experiments/P4-held-cover: `exposureSystem({ lieOn: false })`). Empty, the pipeline is exactly as before.
 */
export const swapped = new Map<string, SystemDef>();

/** The simulation's pipeline with the script in it. `v` is filled in by the caller before the first step. */
export function pipelineOf(v: Village): SystemDef[] {
  const out: SystemDef[] = [];
  for (const own of SIM_PIPELINE) {
    const system = swapped.get(own.name) ?? own;
    // No wildfires: one kills a village whole (22 of 23 asleep, 26 of 40 from half a kilometre off in the rehearsals) and says
    // nothing about what holds it together. Fire keeps its state, so saves keep their shape, and never takes a step.
    if (system.name === 'world.fire') {
      out.push({ ...system, create: () => () => undefined });
      continue;
    }
    if (system.name !== 'mind') {
      out.push(system);
      continue;
    }
    const wrap = watchers.wrap;
    const mind = mindSystem((sim) => (wrap === null ? loving(v, createMemory(sim)) : wrap(loving(v, createMemory(sim)), sim)), {
      copying: v.rules.watching,
      vicarious: v.rules.watching,
      closest: v.rules.love !== 'all',
    });
    out.push(before(v), wrap === null ? mind : watched(mind), net(v));
  }
  out.push(after(v));
  return out;
}

/** The mind system with `watchers.after` run after each of its steps. */
function watched(inner: SystemDef): SystemDef {
  return defineSystem({
    name: inner.name,
    every: inner.every,
    declare: inner.declare ?? undefined,
    init: inner.init ?? undefined,
    create(sim) {
      const step = inner.create(sim);
      return () => {
        step();
        watchers.after();
      };
    },
  });
}

// ---------------------------------------------------------------- before the minds: water, dials, animals

/** The world's real water, set aside while the minds see the experiment's: the wet cells and what each held. It changes only at the start of a day. */
interface RealWater {
  cells: Int32Array;
  kind: Uint8Array;
  pool: Float32Array;
  running: Uint8Array;
  n: number;
  /** Where the experiment has water for people. */
  pools: number[];
}
const real = new WeakMap<Sim, RealWater>();

function before(v: Village): SystemDef {
  return defineSystem({
    name: 'e0.before',
    create(sim: Sim) {
      const { world, agents } = sim.state;
      const { widthCells: W, heightCells: H } = sim.config.world;
      const kind = world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
      const pool = world.layer<Float32Array>(POOL_LAYERS.pool);
      const running = world.layer<Uint8Array>(POOL_LAYERS.running);
      const kept: RealWater = { cells: new Int32Array(W * H), kind: new Uint8Array(W * H), pool: new Float32Array(W * H), running: new Uint8Array(W * H), n: 0, pools: [] };
      real.set(sim, kept);
      let pools: number[] | null = null;
      const nutCover = world.layer<Float32Array>(coverLayer(NUT));
      const nutFood = world.layer<Float32Array>(foodLayer(NUT));
      const stage = world.layer<Uint8Array>(FIRE_LAYERS.stage);
      const fires = sim.state.store(FIRE_STORE);
      const grove = (k: number, then: (cell: number) => void) => {
        for (let dj = -E0.groveCells; dj <= E0.groveCells; dj++) {
          for (let di = -E0.groveCells; di <= E0.groveCells; di++) {
            const i = (k % W) + di;
            const j = Math.floor(k / W) + dj;
            if (i >= 0 && i < W && j >= 0 && j < H && kind[j * W + i] === Water.DRY) then(j * W + i);
          }
        }
      };
      return () => {
        const { rules, meta } = v;
        if (pools === null) {
          pools = rules.oases === 'wells' ? meta.wells : [meta.home];
          if (rules.oases === 'wells') grove(meta.home, (k) => (nutCover[k] = nutFood[k] = 0));
          if (rules.oases === 'many') {
            const hi = meta.home % W;
            const hj = (meta.home - hi) / W;
            pools = [];
            for (let j = hj % E0.poolEvery; j < H; j += E0.poolEvery) for (let i = hi % E0.poolEvery; i < W; i += E0.poolEvery) pools.push(j * W + i);
          }
        }
        const dawn = sim.state.tick % sim.config.time.ticksPerDay === 0;
        // What a spark or an ember of someone's lit goes out at once: with fire's own step left out nothing else would end it.
        if (fires.count > 0) {
          const cell = fires.column<Int32Array>('cell').data;
          for (let f = 0; f < fires.highWater; f++) {
            if (fires.alive.data[f] !== 1) continue;
            stage[cell[f]] = FireStage.NONE;
            fires.remove(f);
          }
        }
        if (dawn || kept.pools.length === 0) {
          for (const k of pools) {
            // Each dawn the grove bears again; at an opening in the day, only one that was not there yet does.
            grove(k, (c) => {
              const fresh = nutCover[c] < E0.groveCover;
              if (fresh) nutCover[c] = E0.groveCover;
              if ((dawn || fresh) && nutFood[c] < E0.groveKg) nutFood[c] = E0.groveKg;
            });
          }
          kept.pools = pools;
          kept.n = 0;
          for (let k = 0; k < W * H; k++) {
            if (kind[k] === Water.DRY && pool[k] === 0 && running[k] === 0) continue;
            kept.cells[kept.n] = k;
            kept.kind[kept.n] = kind[k];
            kept.pool[kept.n] = pool[k];
            kept.running[kept.n++] = running[k];
          }
        }
        // The only water people can see and drink is the experiment's (the rest of the world keeps its own).
        for (let n = 0; n < kept.n; n++) {
          const k = kept.cells[n];
          kind[k] = Water.DRY;
          pool[k] = 0;
          running[k] = 0;
        }
        for (const k of pools) pool[k] = E0.poolDepthM;
        const a = f64(sim, 'attachmentStrength');
        const s = f64(sim, 'separationSensitivity');
        for (let slot = 0; slot < agents.highWater; slot++) {
          a[slot] = rules.love === 'none' ? 0 : E0.attachment;
          // For everyone, and as built, the simulation works the drive out itself; for the script's three it is replaced in `loving`.
          s[slot] = rules.love === 'all' || rules.love === 'built' ? E0.missedAt : 0;
        }
        if (dawn) keepAway(v);
      };
    },
  });
}

/** Whether wolves and big cats are about at all: where danger is on, and where less than the whole of safety is given (part 5). */
const hunted = (rules: Rules): boolean => rules.danger || rules.share.safety < 1;

/** No wolves or big cats, but the share of their groups the lesser safety leaves (part 5) or where danger is on. */
function keepAway(v: Village): void {
  if (v.rules.danger) return;
  const animals = v.sim.state.store('animals');
  const kind = animals.column<Uint8Array>('kind').data;
  for (let g = 0; g < animals.highWater; g++) {
    if (animals.alive.data[g] !== 1 || (kind[g] !== AnimalKind.WOLF && kind[g] !== AnimalKind.CAT)) continue;
    if (dice(v.meta.seed, animals.id.data[g], 77) < v.rules.share.safety) animals.remove(g);
  }
}

/** Put the valley's own wolves and big cats back as they were on its first day. */
export function bringPredators(v: Village): number {
  const first = createSim(configOf(v.meta.seed), SIM_PIPELINE);
  stepSim(first, 1);
  const from = first.state.store('animals');
  const to = v.sim.state.store('animals');
  const kind = from.column<Uint8Array>('kind').data;
  let n = 0;
  for (let g = 0; g < from.highWater; g++) {
    if (from.alive.data[g] !== 1 || (kind[g] !== AnimalKind.WOLF && kind[g] !== AnimalKind.CAT)) continue;
    const slot = spawnEntity(v.sim.state, to);
    for (const c of from.columns) {
      const d = to.column(c.name).data;
      for (let w = 0; w < c.width; w++) d[slot * c.width + w] = c.data[g * c.width + w];
    }
    // References into the first day's world are dropped.
    to.column<Uint32Array>('preyId').data[slot] = 0;
    to.column<Uint32Array>('preyAgent').data[slot] = 0;
    n++;
  }
  return n;
}

// ---------------------------------------------------------------- love: the three closest

/** The memory, with the separation drive read over a person's three closest only (PLAN.md; Q30). */
function loving(v: Village, memory: Memory): Memory {
  const own = Object.create(memory) as Memory;
  const LESSONS = [
    [Channel.THIRST, isWater],
    [Channel.HUNGER, isNut],
  ] as const;
  // The first drinks and meals are put to the lips: thirsty beside a pool, or hungry beside a nut tree, it is the one thing chosen, for the stronger need that can be met there.
  own.recall = (slot: number, look: Percepts, cands: Candidates, drives: Float64Array, offset: number) => {
    memory.recall!(slot, look, cands, drives, offset);
    if (v.rules.milkOnly === true) dryLeft(v, slot, cands, drives, offset);
    if (v.rules.shown === false) return;
    const thirst = drives[offset + Channel.THIRST];
    const hunger = drives[offset + Channel.HUNGER];
    if ((thirst < E0.lessonFrom && hunger < E0.lessonFrom) || ageOf(v.sim, slot) < E0.carriedUntil) return;
    const had = v.meta.lessons[v.sim.state.agents.id.data[slot]] ?? [0, 0];
    for (const w of thirst >= hunger ? [0, 1] : [1, 0]) {
      const [channel, is] = LESSONS[w];
      if (drives[offset + channel] < E0.lessonFrom || had[w] >= E0.lessons) continue;
      let shown = false;
      for (let i = 0; i < cands.n; i++) {
        if (cands.act[i] !== Act.CONSUME || !is(cands.cue[i]) || cands.dist[i] >= E0.lessonWithinM) continue;
        cands.innate[i] = 10;
        shown = true;
      }
      if (shown) return;
    }
  };
  own.learn = (slot: number, look: Percepts, drives: Float64Array, offset: number, gutPain: number) => {
    const { agents } = v.sim.state;
    // A drink or a meal that took a real thirst or hunger away counts, whether shown or not.
    if (agents.column<Uint8Array>('actKind').data[slot] === Act.CONSUME) {
      const what = agents.column<Uint32Array>('actCue').data[slot];
      for (let w = 0; w < LESSONS.length; w++) {
        const [channel, is] = LESSONS[w];
        if (!is(what) || agents.column<Float32Array>('actDrives').data[slot * CHANNELS + channel] - drives[offset + channel] < E0.lesson) continue;
        const had = (v.meta.lessons[agents.id.data[slot]] ??= [0, 0]);
        if (had[w] < E0.lessons) had[w]++;
      }
    }
    if (v.rules.love !== 'all' && v.rules.love !== 'built') {
      const felt = v.rules.love === 'none' ? 0 : missing(v.sim, slot, look, v.rules.love === 'sight');
      drives[offset + Channel.SEPARATION] = felt;
      v.sim.state.agents.column<Float32Array>(SEPARATION_COLUMN.name).data[slot] = felt;
    }
    memory.learn!(slot, look, drives, offset, gutPain);
  };
  return own;
}

/** `milkOnly`: what §5.17.1 is about to add to suckling at a person who neither makes nor holds milk is taken off beforehand. */
function dryLeft(v: Village, slot: number, cands: Candidates, drives: Float64Array, offset: number): void {
  const u = Math.max(drives[offset + Channel.HUNGER], drives[offset + Channel.THIRST]);
  const pull = f64(v.sim, 'sucklingPull')[slot] * u * u;
  const [milk, rate] = [f64(v.sim, 'milkKg'), f64(v.sim, 'milkRate')];
  const { agents } = v.sim.state;
  for (let i = 0; i < cands.n; i++) {
    if (cands.act[i] !== Act.CONSUME || cands.source[i] !== PerceptSource.AGENT || cands.dist[i] > ACTS.touchM) continue;
    const other = agents.slotOf(cands.ref[i]);
    if (other >= 0 && !(milk[other] > 0) && !(rate[other] > 0)) cands.innate[i] -= pull;
  }
}

const top = new Int32Array(E0.closest);
const topHours = new Float64Array(E0.closest);

/**
 * Fill `top` with the entries of a person's closest, among bonds not yet faded. Returns how many. The closest are those it
 * has spent most time in contact with (`ledTouchH`: touch, nursing, carrying), ties by bond-hours. By bond-hours alone
 * (`bySight`) hours in sight outweigh contact a hundredfold, and in a crowd everyone's three are the same three who stay at
 * home most: half to two thirds of all namings in the rehearsal's villages, a tenth by chance (D-139).
 */
export function closestOf(sim: Sim, slot: number, bySight = false): number {
  const L = LEDGER.entries;
  const { agents, tick } = { agents: sim.state.agents, tick: sim.state.tick };
  const c32 = (name: string) => agents.column<Float32Array>(name).data;
  const id = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
  const seenAt = agents.column<Uint32Array>(LEDGER_COLUMNS.ledSeenAt.name).data;
  const bond = c32(LEDGER_COLUMNS.ledBond.name);
  const seenH = c32(LEDGER_COLUMNS.ledSeenH.name);
  const touchH = c32(LEDGER_COLUMNS.ledTouchH.name);
  const rearH = c32(LEDGER_COLUMNS.ledRearH.name);
  let n = 0;
  for (let e = slot * L; e < (slot + 1) * L; e++) {
    if (id[e] === 0 || !(bond[e] > 0)) continue;
    if (bondAfter(bond[e], tick - seenAt[e], sim.config.time.ticksPerDay) < E0.bondLeast) continue;
    const hours = seenH[e] + (LEDGER.contactBondHours - 1) * touchH[e] + (LEDGER.rearingBondFactor - 1) * rearH[e] + (bySight ? 0 : 1e6 * touchH[e]);
    let at = n;
    while (at > 0 && topHours[at - 1] < hours) at--;
    if (at >= E0.closest) continue;
    if (n < E0.closest) n++;
    for (let q = n - 1; q > at; q--) {
      top[q] = top[q - 1];
      topHours[q] = topHours[q - 1];
    }
    top[at] = e;
    topHours[at] = hours;
  }
  return n;
}
export const closestEntries = top;

/** Separation as §5.12.4 has it, over three. */
function missing(sim: Sim, slot: number, look: Percepts, bySight: boolean): number {
  const agents = sim.state.agents;
  const tick = sim.state.tick;
  if (agents.column<Float64Array>('spawnTick').data[slot] === tick) return 0;
  const n = closestOf(sim, slot, bySight);
  if (n === 0) return 0;
  const id = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
  const seenAt = agents.column<Uint32Array>(LEDGER_COLUMNS.ledSeenAt.name).data;
  const bond = agents.column<Float32Array>(LEDGER_COLUMNS.ledBond.name).data;
  const hour = sim.config.time.ticksPerDay / 24;
  let free = 1;
  for (let q = 0; q < n; q++) {
    const e = top[q];
    let d = 0;
    for (let p = 0; p < look.n; p++) {
      if (look.source[p] !== PerceptSource.AGENT || cueKind(look.cue[p]) !== CueKind.INDIVIDUAL || look.ref[p] >>> 0 !== id[e]) continue;
      const bits = look.looks[p];
      d = (bits & (Looks.WOUND | Looks.BURN)) !== 0 ? LEDGER.distressWound : (bits & (Looks.LAME | Looks.ARM)) !== 0 ? LEDGER.distressLame : 0;
    }
    const away = tick - seenAt[e];
    const absent = away >= hour ? 1 : away / hour;
    const u = E0.missedAt * bondAfter(bond[e], away, sim.config.time.ticksPerDay) * (absent > d ? absent : d);
    free *= 1 - (u < 1 ? u : 1);
  }
  return 1 - free;
}

// ---------------------------------------------------------------- the net, right after the minds

function net(v: Village): SystemDef {
  return defineSystem({
    name: 'e0.net',
    create(sim: Sim) {
      const { world, agents } = sim.state;
      const kind = world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
      const pool = world.layer<Float32Array>(POOL_LAYERS.pool);
      const running = world.layer<Uint8Array>(POOL_LAYERS.running);
      const intero = createInteroception(sim);
      const was = new Float64Array(CHANNELS);
      const is = new Float64Array(CHANNELS);
      // How far beyond each edge the net last left each body: nothing, unless it gives less than the whole (part 5).
      const last = new Map<number, Float64Array>();
      let l: Float64Array = new Float64Array(9);
      /** Of a body `gap` beyond edge `i`, what the net gives back: the share `s` of what it slipped since last time. */
      const back = (i: number, gap: number, s: number): number => {
        if (!(gap > l[i])) {
          l[i] = gap > 0 ? gap : 0;
          return 0;
        }
        const give = s * (gap - l[i]);
        l[i] = gap - give;
        return give;
      };
      return () => {
        const { rules, given } = v;
        const water = real.get(sim)!;
        for (const k of water.pools) pool[k] = 0;
        for (let n = 0; n < water.n; n++) {
          const k = water.cells[n];
          kind[k] = water.kind[n];
          pool[k] = water.pool[n];
          running[k] = water.running[n];
        }
        // A gore or a bite lands inside body.injury, after the net, and bleeds a body dry within the step: held here, before it lands. A wolf's or a big cat's keeps its force where danger is on.
        const bites = bitesOf(sim.state);
        if (bites !== null && bites.n > 0 && rules.share.healing > 0) {
          const dealt = Array.from({ length: bites.n }, (_, i) => {
            const w = new Float64Array(BITES_INJURY_FIELDS);
            return { id: bites.entry(i, w), w };
          });
          bites.clear();
          for (const { id, w } of dealt) {
            const [openCm2, bleed, dirt, leg, arm, kind] = w;
            const slot = agents.slotOf(id);
            const most = slot < 0 ? 0 : (E0.bleedShare * 1000 * bloodVolumeL(f64(sim, 'leanKg')[slot])) / rules.share.healing;
            const deadly = hunted(rules) && (kind === AnimalKind.WOLF || kind === AnimalKind.CAT);
            bites.push(id, { openCm2, bleedMlMin: deadly ? bleed : Math.min(bleed, most), dirt, breakChance: 0, breakShare: 0, leg: leg > 0 }, leg, arm, kind);
          }
        }
        intero.refresh();
        const c = (name: string) => agents.column<Float64Array>(name).data;
        const energy = c('energy');
        const energyIn = c('energyIn');
        const gut = c('gut');
        const lean = c('leanKg');
        const built = c('leanBuiltKg');
        const stomach = c('stomachKg');
        const poison = c('poisonActive');
        const kg = c('water');
        const waterIn = c('waterIn');
        const core = c('coreC');
        const shell = c('shellC');
        const blood = c('bloodLostL');
        const bleed = c('bleedMlMin');
        const leak = c('burnLeakL');
        const infection = c('woundInfection');
        const sex = agents.column<Uint8Array>('sex').data;
        const at = agents.column<Float32Array>('actDrives').data;
        const S = rules.share;
        for (const slot of persons(sim)) {
          intero.read(slot, was, 0);
          const id = agents.id.data[slot];
          const known = last.get(id);
          if (known === undefined) last.set(id, (l = new Float64Array(9)));
          else l = known;
          const counted = ageOf(sim, slot) >= 6;
          let each = given.each.get(id);
          if (each === undefined) given.each.set(id, (each = [0, 0]));
          // Food: lean tissue and fat, as shares of what the body built (a child's grows) and of its mass.
          const flesh = back(0, E0.leanFloor * built[slot] - lean[slot], S.food);
          if (flesh > 0) {
            const kcal = flesh * METABOLISM.leanKcalPerKg;
            energy[slot] += kcal;
            energyIn[slot] += kcal;
            lean[slot] += flesh;
            each[0] += kcal;
            if (counted) given.netKcal += kcal;
          }
          const mass = lean[slot] + Math.max(0, fatKgOf(energy[slot], gut[slot], lean[slot]));
          let fatEdge = (E0.fatFloor / (1 - E0.fatFloor)) * lean[slot];
          if (rules.need === 'none') {
            fatEdge = Math.max(fatEdge, (E0.easyFatDays * basalKcalPerDay(sex[slot], ageOf(sim, slot), mass)) / METABOLISM.fatKcalPerKg);
            const full = E0.easyFill * stomachMostKgOf(sim, slot);
            if (stomach[slot] < full) stomach[slot] = full;
          }
          const fat = back(1, fatEdge - fatKgOf(energy[slot], gut[slot], lean[slot]), S.food);
          if (fat > 0) {
            const kcal = fat * METABOLISM.fatKcalPerKg;
            energy[slot] += kcal;
            energyIn[slot] += kcal;
            each[0] += kcal;
            if (counted) given.netKcal += kcal;
          }
          // Water, warmth: nothing before the body has been seen by body.heat.
          if (core[slot] !== 0) {
            const full = fullWaterKg(lean[slot]);
            const wet = back(2, (rules.need === 'none' ? full : full - E0.waterDeficit * mass) - kg[slot], S.water);
            if (wet > 0) {
              waterIn[slot] += wet;
              kg[slot] += wet;
              each[1] += wet;
              if (counted) given.netWaterKg += wet;
            }
            const warmed = back(3, E0.coreFrom - core[slot], S.warmth) - back(4, core[slot] - E0.coreTo, S.warmth);
            core[slot] += warmed;
            if (shell[slot] > 0) shell[slot] += back(7, E0.shellFrom - shell[slot], S.warmth);
            if (warmed !== 0 && counted) given.netWarmTicks++;
          }
          // Wounds, infection and poison: they hurt, and stop short of killing.
          const volume = bloodVolumeL(lean[slot]);
          blood[slot] -= back(5, blood[slot] - E0.bloodLost * volume, S.healing);
          if (S.healing > 0) {
            const drip = (E0.bleedShare * 1000 * volume) / S.healing;
            if (bleed[slot] > drip) bleed[slot] = drip;
            const seep = (0.1 * volume) / S.healing;
            if (leak[slot] > seep) leak[slot] = seep;
          }
          infection[slot] -= back(6, infection[slot] - E0.infection, S.healing);
          const deadly = poisonStrength(1, mass);
          const most = (E0.poison * GUT.lethalAt) / deadly;
          const strong = back(8, poison[slot] - most, S.poison);
          if (strong > 0) poison[slot] = S.poison === 1 ? most : poison[slot] - strong;
          if (counted) given.personTicks++;
          // Hidden from learning.
          intero.read(slot, is, 0);
          for (let ch = 0; ch < CHANNELS; ch++) if (is[ch] !== was[ch]) at[slot * CHANNELS + ch] += is[ch] - was[ch];
        }
        if (last.size > 4 * agents.count + 64) for (const id of last.keys()) if (agents.slotOf(id) < 0) last.delete(id);
      };
    },
  });
}

// ---------------------------------------------------------------- after the bodies: births, infants, dusk

function after(v: Village): SystemDef {
  return defineSystem({
    name: 'e0.after',
    create(sim: Sim) {
      const { agents } = sim.state;
      const known = new Set<number>();
      const mothers = new Map<number, number>();
      return () => {
        const { meta, rules } = v;
        const tick = sim.state.tick;
        const perDay = sim.config.time.ticksPerDay;
        if (tick === 0) return;
        const ids = agents.id.data;
        const x = f64(sim, 'x');
        const y = f64(sim, 'y');
        const motherId = agents.column<Uint32Array>('motherId').data;
        const fatherId = agents.column<Uint32Array>('fatherId').data;
        const all = persons(sim);
        if (known.size === 0) {
          for (const id of meta.founders) known.add(id);
          for (const [id, mother] of meta.born) {
            known.add(id);
            mothers.set(id, mother);
          }
        }
        for (const s of all) {
          if (known.has(ids[s])) continue;
          known.add(ids[s]);
          mothers.set(ids[s], motherId[s]);
          meta.born.push([ids[s], motherId[s], fatherId[s], tick]);
        }
        // Births spread out: of the pregnancies that wait at their first day, the one conceived first goes on when one may.
        const pregnant = agents.column<Uint8Array>('pregnant').data;
        const conceivedAt = f64(sim, 'conceivedAt');
        const waiting = waitingOf(v, all, pregnant, conceivedAt);
        if (waiting.length > 0 && tick >= meta.nextBirthAt) {
          const go = waiting.shift()!;
          held.get(v)!.delete(go);
          // Two ticks back, so it is not taken for one that has only just begun.
          conceivedAt[agents.slotOf(go)] = tick - 2;
          meta.nextBirthAt = tick + E0.birthEveryDays * perDay;
        }
        for (const id of waiting) conceivedAt[agents.slotOf(id)] = tick;
        // Dusk.
        const [hx, hy] = spot(sim, meta.home);
        if (tick % perDay === Math.floor(E0.duskAt * perDay)) {
          if (rules.night === 'closest') {
            const closest = meta.closest ?? {};
            for (const s of all) {
              const c = (closest[ids[s]] ?? []).map((id) => agents.slotOf(id)).find((q) => q >= 0);
              if (c === undefined || c === s) continue;
              const { widthCells, heightCells, cellSizeM } = sim.config.world;
              // Someone at the map's edge is met inside it.
              x[s] = Math.min(widthCells * cellSizeM - 1, Math.max(1, x[c] + (dice(meta.seed + tick, ids[s], 1) - 0.5) * 10));
              y[s] = Math.min(heightCells * cellSizeM - 1, Math.max(1, y[c] + (dice(meta.seed + tick, ids[s], 2) - 0.5) * 10));
              const end = agents.column<Uint8Array>('actEnd').data;
              if (agents.column<Uint8Array>('actKind').data[s] !== Act.SLEEP && end[s] === ActEnd.GOING) end[s] = ActEnd.FAILED;
            }
          } else if (rules.night !== 'free') {
            const day = Math.floor(tick / perDay);
            const end = agents.column<Uint8Array>('actEnd').data;
            const kind = agents.column<Uint8Array>('actKind').data;
            for (const s of all) {
              const dx = x[s] - hx;
              const dy = y[s] - hy;
              if (dx * dx + dy * dy <= E0.homeM * E0.homeM) continue;
              if (rules.night === 'mostly' && dice(meta.seed + day, ids[s], 3) < E0.ownWay) continue;
              x[s] = hx + (dice(meta.seed + day, ids[s], 1) - 0.5) * E0.homeM;
              y[s] = hy + (dice(meta.seed + day, ids[s], 2) - 0.5) * E0.homeM;
              // What it was walking to is not here: it chooses afresh.
              if (kind[s] !== Act.SLEEP && end[s] === ActEnd.GOING) end[s] = ActEnd.FAILED;
            }
          }
          if (rules.strangers) forgetPersons(sim);
        }
        if (rules.love === 'none' && tick % perDay === 0) agents.column<Float32Array>(LEDGER_COLUMNS.ledBond.name).data.fill(0);
        // Infants go with their mothers; one without a mother stays at home.
        for (const s of all) {
          if (ageOf(sim, s) >= E0.carriedUntil) continue;
          const m = agents.slotOf(mothers.get(ids[s]) ?? 0);
          x[s] = m >= 0 ? x[m] : hx;
          y[s] = m >= 0 ? y[m] : hy;
        }
      };
    },
  });
}

/** The pregnancies that wait, by mother's id, in the order they were conceived. */
const held = new WeakMap<Village, Set<number>>();
function waitingOf(v: Village, all: number[], pregnant: Uint8Array, conceivedAt: Float64Array): number[] {
  const { agents } = v.sim.state;
  let h = held.get(v);
  if (h === undefined) held.set(v, (h = new Set()));
  const tick = v.sim.state.tick;
  for (const id of h) if (agents.slotOf(id) < 0 || pregnant[agents.slotOf(id)] !== 1) h.delete(id);
  // One begun within the last tick (or held when the village was saved) joins the queue.
  for (const s of all) if (pregnant[s] === 1 && tick - conceivedAt[s] <= 1 && !h.has(agents.id.data[s])) h.add(agents.id.data[s]);
  return [...h];
}

/** Everything the living know of one another is gone: ledgers, bonds, and what acts on each person were learned to do. */
export function forgetPersons(sim: Sim): number {
  const { agents } = sim.state;
  for (const c of agents.columns) if (c.name.startsWith('led')) c.data.fill(0);
  agents.column<Float32Array>(SEPARATION_COLUMN.name).data.fill(0);
  const S = MEMORY.slots;
  const key = agents.column<Uint32Array>('memKey').data;
  const now = agents.column<Float32Array>('memNow').data;
  const later = agents.column<Float32Array>('memLater').data;
  const count = agents.column<Uint16Array>('memCount').data;
  const flat = ['memVar', 'memLaterVar', 'memPainVar', 'memUsed'].map((n) => agents.column(n).data);
  let gone = 0;
  for (const a of persons(sim)) {
    const keep: { k: number; now: Float32Array; later: Float32Array; flat: number[] }[] = [];
    let lost = 0;
    for (let q = a * S; q < (a + 1) * S; q++) {
      if (key[q] === 0) continue;
      const c = cueOfKey(key[q]);
      if (cueKind(c) === CueKind.INDIVIDUAL) lost++;
      else keep.push({ k: key[q], now: now.slice(q * CHANNELS, (q + 1) * CHANNELS), later: later.slice(q * CHANNELS, (q + 1) * CHANNELS), flat: flat.map((f) => f[q]) });
    }
    if (lost === 0) continue;
    gone += lost;
    key.fill(0, a * S, (a + 1) * S);
    now.fill(0, a * S * CHANNELS, (a + 1) * S * CHANNELS);
    later.fill(0, a * S * CHANNELS, (a + 1) * S * CHANNELS);
    for (const f of flat) f.fill(0, a * S, (a + 1) * S);
    for (const e of keep) {
      let i = Math.imul(e.k, 0x9e3779b1) >>> (32 - Math.log2(S));
      while (key[a * S + i] !== 0) i = (i + 1) & (S - 1);
      const q = a * S + i;
      key[q] = e.k;
      now.set(e.now, q * CHANNELS);
      later.set(e.later, q * CHANNELS);
      flat.forEach((f, n) => (f[q] = e.flat[n]));
    }
    count[a] = keep.length;
  }
  return gone;
}

// ---------------------------------------------------------------- a village begun, saved, opened

const noGifts = (): Given => ({ netKcal: 0, netWaterKg: 0, netWarmTicks: 0, personTicks: 0, each: new Map() });

/** The eight youngest women and eight youngest men of the 80 founders the valley draws, with blank minds, at its home on its first day; null if the valley has no site. (Drawn at any age, the mothers were past bearing by year 16 and villages ended with hardly a child under ten: the rehearsal, D-139.) */
export function begin(seed: number, rules: Rules = RAISING): Village | null {
  const v = { rules, given: noGifts() } as Village;
  v.meta = { seed, home: 0, wells: [], founders: [], born: [], nextBirthAt: 0, lessons: {} };
  const config = configOf(seed);
  // The world is made at tick 0, so the site can be read only after a step; the founders are moved before they do anything.
  const probe = createSim(config, SIM_PIPELINE);
  stepSim(probe, 1);
  const home = siteOf(probe);
  if (home < 0) return null;
  v.meta.home = home;
  v.meta.wells = wellsOf(probe, home);
  v.sim = createSim(config, pipelineOf(v));
  const { agents } = v.sim.state;
  stepSim(v.sim, 1);
  const sex = agents.column<Uint8Array>('sex').data;
  const [hx, hy] = spot(v.sim, home);
  const want = [0, E0.women, E0.men];
  for (const s of persons(v.sim).sort((a, b) => ageOf(v.sim, a) - ageOf(v.sim, b) || a - b)) {
    if (want[sex[s]] > 0) {
      want[sex[s]]--;
      const id = agents.id.data[s];
      v.meta.founders.push(id);
      f64(v.sim, 'x')[s] = hx + (dice(seed, id, 1) - 0.5) * E0.homeM;
      f64(v.sim, 'y')[s] = hy + (dice(seed, id, 2) - 0.5) * E0.homeM;
      // Its first act was chosen elsewhere. It arrives hungry and thirsty, so the first drink and meal of its life are deep ones.
      agents.column<Uint8Array>('actEnd').data[s] = ActEnd.FAILED;
      const lean = f64(v.sim, 'leanKg')[s];
      const mass = lean + fatKgOf(f64(v.sim, 'energy')[s], f64(v.sim, 'gut')[s], lean);
      const water = f64(v.sim, 'water');
      const thirsty = fullWaterKg(lean) - E0.waterDeficit * mass;
      f64(v.sim, 'waterOut')[s] += water[s] - thirsty;
      water[s] = thirsty;
    } else {
      agents.remove(s);
    }
  }
  if (want[1] + want[2] > 0) throw new Error(`seed ${seed}: too few of one sex among the founders drawn.`);
  return v;
}

export const save = (v: Village): { state: Uint8Array; meta: Meta } => ({ state: saveSim(v.sim), meta: structuredClone(v.meta) });

/** A saved village opened under other rules: everything it was, down to each memory. */
export function open(saved: { state: Uint8Array; meta: Meta }, rules: Rules): Village {
  const v = { rules, given: noGifts() } as Village;
  v.meta = structuredClone(saved.meta);
  v.sim = loadSim(saved.state, pipelineOf(v));
  // The raising has emptied the valley of them, so they come back wherever they are let be.
  if (hunted(rules)) bringPredators(v);
  // The gates open the first time no one is brought home at dusk.
  if (v.meta.closest === undefined && (rules.night === 'free' || rules.night === 'closest')) {
    const { agents } = v.sim.state;
    const known = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
    v.meta.closest = {};
    for (const s of persons(v.sim)) {
      const n = closestOf(v.sim, s);
      if (n > 0) v.meta.closest[agents.id.data[s]] = Array.from(top.subarray(0, n), (e) => known[e]);
    }
  }
  // Strangers from the first moment, not only from the first dusk.
  if (rules.strangers) forgetPersons(v.sim);
  return v;
}

export const perYear = (v: Village): number => ticksPerYear(v.sim.config);
export function clearGiven(v: Village): void {
  Object.assign(v.given, noGifts());
}
