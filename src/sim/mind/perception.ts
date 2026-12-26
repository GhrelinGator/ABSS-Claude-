// Perception: what one agent can see from where it stands (docs/DESIGN.md §4.1, §4.7.3, §4.8).
// A look returns percepts (a cue, a distance, a place to walk to, and what it refers to) and the
// context cues. It gives nothing that is not on the surface of the world: no pathogen loads, no
// toxins, nothing underground, nobody's insides, and never what a thing is for.
//
// Minds call it in the decide phase, which reads tick-start state (§1.6). Everything that moves
// (agents, animals, lying objects, fire) is indexed from copies of its position at the first look of
// the tick. The still world is worked out once per cell and hour and kept as saved state (rule 1).

import type { Sink, Source } from '../core/codec.ts';
import { exp } from '../core/dmath.ts';
import { NeighbourGrid } from '../core/spatial.ts';
import type { ColumnSpec } from '../core/store.ts';
import type { Sim, SimState, StatePart } from '../sim.ts';
import { worldWidthM } from '../config.ts';
import type { SimConfig } from '../config.ts';
import { HEAT_COLUMNS } from '../body/heat.ts';
import { INJURY_COLUMNS } from '../body/injury.ts';
import { BODY_COLUMNS, Sex, fatKgOf } from '../body/metabolism.ts';
import { ANIMAL_STORE, AnimalMode, CARCASS_LAYER, HARE_LAYER, tallCoverOf } from '../world/animals.ts';
import { CLIMATE_CONSTANTS, CLIMATE_PARTS, airTemperatureC, dailyMeanTemperatureC } from '../world/climate.ts';
import { FIRE_LAYERS, FIRE_STORE, FireStage, createFireProbe } from '../world/fire.ts';
import { ambientLight, seasonFraction } from '../world/light.ts';
import {
  MATERIAL_LAYERS,
  OBJECT_STORE,
  ROCK_SHELTER_STORE,
  RockShelterKind,
  STONE_MATERIALS,
  createShelterProbe,
  stoneLayer,
} from '../world/materials.ts';
import { mix32 } from '../world/noise.ts';
import { PLANT_SPECIES, coverLayer, foodLayer } from '../world/plants.ts';
import { TERRAIN_LAYERS, Water } from '../world/terrain.ts';
import { POOL_CONSTANTS, POOL_LAYERS } from '../world/pools.ts';
import {
  CLASS,
  CueKind,
  DayLength,
  LightBand,
  PERCEIVED_CLASSES,
  PlantLook,
  SightGroup,
  Warmth,
  animalClass,
  cue,
  materialClass,
  plantClass,
} from './cues.ts';

/** Every number perception uses (§4.8). Ranges are in full light on open ground [estimates]. */
export const PERCEPTION = {
  /** Range by SightGroup: ground, bush, tree, large, fire, metres. */
  rangeM: [60, 150, 400, 600, 2000] as readonly number[],
  /** Range for telling who a person is, metres, and the most persons a look names. */
  individualM: 150,
  mostIndividuals: 16,
  /** Light at the eye, as a share of full noon sun, below which it is dark, and dim; and what each does to range. */
  darkBelow: 0.01,
  dimBelow: 0.07,
  darkFactor: 0.05,
  dimFactor: 0.3,
  /** Range lost to trees, bushes and reeds around the eye, and to tall cover around a target, at full cover. */
  vegetationLoss: 0.7,
  concealmentLoss: 0.7,
  /** Range factor for an animal lying still (resting, or in ambush). */
  stillAnimalFactor: 0.5,
  /** Heights of the eye and of a target above the ground, metres, for lines of sight. */
  eyeM: 1.6,
  targetM: 1,
  /** Lines of sight are kept for cells up to this many cells away (beyond every range but fire's). */
  sightReachCells: 7,
  /** Least plant cover counted in a cell, and least food above ground, kg, for a plant to look bearing. */
  plantSeenCover: 0.02,
  bearingKg: 1,
  /** Least of each lying thing in a cell, kg, for it to be seen. */
  stoneSeenKg: 5,
  smallWoodKg: 5,
  longWoodKg: 20,
  litterKg: 50,
  carcassKg: 1,
  /** An object with an edge this keen or keener looks edged; wood this long or longer looks long, metres. */
  edgedFrom: 0.5,
  longWoodM: 1.5,
  /** Deciduous leaves are out from mid-spring to mid-autumn (§2.15's canopy). */
  leafFrom: 0.08,
  leafUntil: 0.65,
  /** Air at the skin below this is cold, from this up hot, °C [provisional]. */
  coldBelowC: 10,
  hotFromC: 25,
  /** Side of a place, metres (§4.7.3). */
  placeM: 400,
} as const;
const P = PERCEPTION;

/** What a body is seen doing with its legs and posture (§5.7.1). 0: nothing seen yet. */
export const Motion = { NONE: 0, STILL: 1, LYING: 2, ASLEEP: 3, WALKING: 4, RUNNING: 5 } as const;

/** What can be seen of a person's body, as bits (§5.7.1). Neither size bit: larger than 35 kg. */
export const Looks = {
  FEMALE: 1,
  /** Under 10 kg. */
  SIZE_SMALL: 2,
  /** 10 to 35 kg. */
  SIZE_MID: 4,
  WOUND: 8,
  BURN: 16,
  LAME: 32,
  ARM: 64,
} as const;

/** Every number of seeing others (§5.7.1) [estimates]. */
export const OTHERS = {
  /** Size bands by mass, kg. */
  smallBelowKg: 10,
  midBelowKg: 35,
  /** An open wound this large, cm², or bleeding this fast, mL a minute, shows; and burns over this share of the skin. */
  woundCm2: 5,
  bleedMlMin: 1,
  burnShare: 0.02,
  /** Mobility, and arm use, below which a limp, or an arm that hangs, shows. */
  lameBelow: 0.75,
  armBelow: 0.75,
} as const;

/** The column of the objects in an agent's two hands (acts.ts keeps it, §4.9.3). */
export const HELD_COLUMN = 'held';

/**
 * What a body was seen doing in its last tick (§5.7.2), written as its act runs and read by others'
 * looks in the next tick's decide phase: body state, not anything learned.
 */
export const SEEN_COLUMNS = {
  seenMotion: { name: 'seenMotion', dtype: 'u8', category: 'body' },
  /** The act kind its hands worked at, or the approach act's kind when it stood by what it approached; 0 for neither. */
  seenAct: { name: 'seenAct', dtype: 'u8', category: 'body' },
  /** The cue of what that act was on, as the act classed it when it began; 0 for none. */
  seenCue: { name: 'seenCue', dtype: 'u32', category: 'body' },
  /** The id of the person it was on, if a person; 0 otherwise. */
  seenWho: { name: 'seenWho', dtype: 'u32', category: 'body' },
} as const satisfies Record<string, ColumnSpec>;

// ALIBI: every animal that grips something feels what it grips, and what happens when it acts depends on
// it, whether or not anyone else exists (§4.16).
/** How many 400 m places (§4.8) span the world's width, for `placeIndex`. */
export function placeColumnsOf(config: SimConfig): number {
  return Math.ceil(worldWidthM(config) / PERCEPTION.placeM);
}

/** The 400 m place (§4.8) a position (x, y) is in, with `columns` from `placeColumnsOf`: what a look's place cue carries. */
export function placeIndex(x: number, y: number, columns: number): number {
  return Math.floor(y / PERCEPTION.placeM) * columns + Math.floor(x / PERCEPTION.placeM);
}

/**
 * The class touch reports for a held thing (§4.16.1): the class sight would give it lying, nothing finer.
 * -1 for a material no class names.
 */
export function touchClass(material: number, edge: number, lengthM: number): number {
  return materialClass(material, edge >= PERCEPTION.edgedFrom, lengthM >= PERCEPTION.longWoodM);
}

/** What a percept refers to: a cell (by index), or the id of an object, an animal group or an agent. */
export const PerceptSource = { CELL: 1, OBJECT: 2, ANIMAL: 3, AGENT: 4 } as const;

/** The name of the saved still-view part. */
export const STILL_VIEW_PART = 'mind.stillView';

/**
 * The output of one look. `ref` and the position are for acts to find a target; a mind attends
 * only to the cues, never to `ref` (an id beyond the range for telling who is not a cue).
 */
export class Percepts {
  static readonly CAPACITY = 128;
  n = 0;
  readonly cue = new Uint32Array(Percepts.CAPACITY);
  /** Distance from the eye, metres: to a cell's nearest point, or to an object, group or agent. */
  readonly dist = new Float64Array(Percepts.CAPACITY);
  /** Where to go: a cell's centre, or the thing's position. */
  readonly x = new Float64Array(Percepts.CAPACITY);
  readonly y = new Float64Array(Percepts.CAPACITY);
  readonly ref = new Float64Array(Percepts.CAPACITY);
  readonly source = new Uint8Array(Percepts.CAPACITY);
  /** Context cues (§4.7.3). */
  place = 0;
  light = 0;
  dayLength = 0;
  warmth = 0;
  /** Light at the eye as a share of full noon sun, and the factor it and vegetation put on every range. */
  lightLevel = 0;
  rangeFactor = 0;
  /** What the hands hold, as touch cues (§4.16.1): `touchN` of them. A look clears it; the mind fills it. */
  touchN = 0;
  readonly touch = new Uint32Array(2);
  /**
   * What is seen of each named person (§5.7.3), by percept index; zeros for every other percept: its
   * Motion, the act kind its hands worked at (or approach, when by what it approached) and the cue of
   * what it was on, the class cues of what its two hands hold, and its Looks bits.
   */
  readonly motion = new Uint8Array(Percepts.CAPACITY);
  readonly doing = new Uint8Array(Percepts.CAPACITY);
  readonly doingOn = new Uint32Array(Percepts.CAPACITY);
  readonly holding = new Uint32Array(Percepts.CAPACITY * 2);
  readonly looks = new Uint8Array(Percepts.CAPACITY);
  /**
   * 1 if the named person stood near enough for an open wound or burns to show (§5.7.1's ground range), so
   * that their absence was seen too (§5.14.2); 0 otherwise and for every other percept.
   */
  readonly near = new Uint8Array(Percepts.CAPACITY);

  push(c: number, dist: number, x: number, y: number, ref: number, source: number): void {
    const n = this.n;
    if (n === Percepts.CAPACITY) throw new Error('Percepts: more percepts than the capacity.');
    this.cue[n] = c;
    this.dist[n] = dist;
    this.x[n] = x;
    this.y[n] = y;
    this.ref[n] = ref;
    this.source[n] = source;
    this.motion[n] = 0;
    this.doing[n] = 0;
    this.doingOn[n] = 0;
    this.holding[2 * n] = 0;
    this.holding[2 * n + 1] = 0;
    this.looks[n] = 0;
    this.near[n] = 0;
    this.n = n + 1;
  }
}

/**
 * The still view of each cell for the current hour (rule 1): a 64-bit mask of the still classes
 * seen there, made at the first look at the cell in the hour. Saved, because what it holds depends
 * on when it was made; it holds nothing any agent learned.
 */
class StillView implements StatePart {
  readonly name = STILL_VIEW_PART;
  readonly holdsLearned = false;
  /** The hour the stamps refer to. */
  hour = -1;
  /** hour + 1 for cells whose mask is current, anything else for stale ones. */
  readonly stamp: Uint32Array;
  readonly mask: Uint32Array;

  constructor(cells: number) {
    this.stamp = new Uint32Array(cells);
    this.mask = new Uint32Array(cells * 2);
  }

  write(sink: Sink): void {
    const { stamp, mask } = this;
    const want = this.hour + 1;
    sink.f64(this.hour);
    let count = 0;
    for (let k = 0; k < stamp.length; k++) if (stamp[k] === want && want > 0) count++;
    sink.u32(count);
    if (count === 0) return;
    for (let k = 0; k < stamp.length; k++) {
      if (stamp[k] !== want) continue;
      sink.u32(k);
      sink.u32(mask[2 * k]);
      sink.u32(mask[2 * k + 1]);
    }
  }

  read(source: Source): void {
    this.hour = source.f64();
    this.stamp.fill(0);
    this.mask.fill(0);
    const count = source.u32();
    for (let n = 0; n < count; n++) {
      const k = source.u32();
      if (k >= this.stamp.length) throw new Error('Snapshot still view names a cell outside the map.');
      this.stamp[k] = this.hour + 1;
      this.mask[2 * k] = source.u32();
      this.mask[2 * k + 1] = source.u32();
    }
  }
}

/** Declare what perception keeps: call from the declaring step of the system that owns minds. */
export function declarePerception(state: SimState): void {
  state.addPart(new StillView(state.world.widthCells * state.world.heightCells));
  for (const spec of Object.values(SEEN_COLUMNS)) state.agents.ensureColumn(spec);
}

export interface Perception {
  /** Look from agent `slot` now; fills `out` and returns the number of percepts. */
  perceive(slot: number, out: Percepts): number;
  /** An act changed what lies or grows in `cell`: its still view is made afresh at the next look. */
  invalidate(cell: number): void;
}

const SOURCE_NONE = 0;

// ALIBI: light reaches eyes from what is lit, trees and reeds and ridges block it, and things hidden in
// tall plants or lying still are harder to make out, whoever is looking and whether or not anyone else exists.
/** A reusable look for one simulation (§4.8). It writes nothing but its own still view. */
export function createPerception(sim: Sim): Perception {
  const { config, state } = sim;
  const { widthCells: W, heightCells: H, cellSizeM: cs } = config.world;
  const world = state.world;
  const agents = state.agents;
  const view = state.parts.find((p) => p.name === STILL_VIEW_PART) as StillView | undefined;
  if (!view) throw new Error('createPerception: call declarePerception from a declaring step first.');
  const weatherPart = state.parts.find((p) => p.name === CLIMATE_PARTS.weather);
  if (!weatherPart || !weatherPart.readings) throw new Error('Perception needs world.climate.');
  const weather = weatherPart.readings();

  // Layers of the still world.
  const elevation = world.layer<Float32Array>(TERRAIN_LAYERS.elevation);
  const waterKind = world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  // Water that comes with rain (§2.18), when the world has it.
  const hasPools = world.layerNames().includes(POOL_LAYERS.pool);
  const pool = hasPools ? world.layer<Float32Array>(POOL_LAYERS.pool) : null;
  const running = hasPools ? world.layer<Uint8Array>(POOL_LAYERS.running) : null;
  const cover = PLANT_SPECIES.map((sp) => world.layer<Float32Array>(coverLayer(sp)));
  const food = PLANT_SPECIES.map((sp) => world.layer<Float32Array>(foodLayer(sp)));
  const bearsInSight = PLANT_SPECIES.map((sp) => sp.visible && sp.food.kind === 'seasonal');
  const woody = PLANT_SPECIES.map((sp) => sp.woody);
  const minTemperature = PLANT_SPECIES.map((sp) => sp.minTemperatureC);
  const plantBits = PLANT_SPECIES.map((_, s) => [plantClass(s, PlantLook.BARE), plantClass(s, PlantLook.LEAF), plantClass(s, PlantLook.BEARING)]);
  const indexOf = (name: string) => {
    const s = PLANT_SPECIES.findIndex((sp) => sp.name === name);
    if (s < 0) throw new Error(`Perception needs the plant species "${name}".`);
    return s;
  };
  const grass = cover[indexOf('grass')];
  const berry = cover[indexOf('berry')];
  const nut = cover[indexOf('nut')];
  const reed = cover[indexOf('reed')];
  const hares = world.layer<Float32Array>(HARE_LAYER);
  const carcass = world.layer<Float32Array>(CARCASS_LAYER);
  const stones = STONE_MATERIALS.map((m) => world.layer<Float32Array>(stoneLayer(m)));
  const stoneBits = STONE_MATERIALS.map((m) => materialClass(m.id, false, false));
  const smallWood = world.layer<Float32Array>(MATERIAL_LAYERS.smallWood);
  const longWood = world.layer<Float32Array>(MATERIAL_LAYERS.longWood);
  const litter = world.layer<Float32Array>(MATERIAL_LAYERS.litter);
  const stage = world.layer<Uint8Array>(FIRE_LAYERS.stage);

  // Stores of moving things.
  const animals = state.store(ANIMAL_STORE);
  const objects = state.store(OBJECT_STORE);
  const fireStore = state.store(FIRE_STORE);
  const shelters = state.store(ROCK_SHELTER_STORE);

  const shelterProbe = createShelterProbe(sim);
  const fireProbe = createFireProbe(sim);
  const hereShelter = new Float64Array(3);
  const hereFire = new Float64Array(2);

  const widthM = W * cs;
  const heightM = H * cs;
  const placeColumns = placeColumnsOf(config);
  const ticksPerHour = Math.max(1, Math.round(config.time.ticksPerDay / 24));
  const hareKey = mix32(config.seed ^ 0x5a17e3b1);

  // Sight groups as masks over the still classes, for "which still classes reach this far".
  const groupMask = [new Uint32Array(2), new Uint32Array(2), new Uint32Array(2)];
  for (let c = 0; c < CLASS.stillCount; c++) {
    const g = PERCEIVED_CLASSES[c].group;
    if (g > SightGroup.TREE) throw new Error('A still class must be seen at tree range or nearer.');
    groupMask[g][c >>> 5] |= 1 << (c & 31);
  }
  // Within ground range every still class reaches, within bush range the bush and tree ones, and so on.
  const reach = [
    [groupMask[0][0] | groupMask[1][0] | groupMask[2][0], groupMask[0][1] | groupMask[1][1] | groupMask[2][1]],
    [groupMask[1][0] | groupMask[2][0], groupMask[1][1] | groupMask[2][1]],
    [groupMask[2][0], groupMask[2][1]],
  ];
  const R = P.rangeM;

  // Window offsets, nearest first; and lines of sight per viewing cell, kept for the run (rule 4).
  const SR = P.sightReachCells;
  const side = 2 * SR + 1;
  const sightWords = Math.ceil((side * side) / 32);
  const offsets: { di: number; dj: number; bit: number; d2: number; floor: number }[] = [];
  for (let dj = -SR; dj <= SR; dj++) {
    for (let di = -SR; di <= SR; di++) {
      // The least distance from anywhere in the viewing cell to the nearest point of this one.
      const gi = Math.max(0, Math.abs(di) - 1) * cs;
      const gj = Math.max(0, Math.abs(dj) - 1) * cs;
      offsets.push({ di, dj, bit: (dj + SR) * side + (di + SR), d2: di * di + dj * dj, floor: Math.sqrt(gi * gi + gj * gj) });
    }
  }
  offsets.sort((a, b) => a.floor - b.floor || a.d2 - b.d2 || a.dj - b.dj || a.di - b.di);
  const offI = new Int32Array(offsets.map((o) => o.di));
  const offJ = new Int32Array(offsets.map((o) => o.dj));
  const offBit = new Int32Array(offsets.map((o) => o.bit));
  const offFloor = new Float64Array(offsets.map((o) => o.floor));
  // The cells a line of sight passes over, for each offset: steps along the line at cell centres.
  const stepBegin = new Int32Array(offsets.length + 1);
  const stepI: number[] = [];
  const stepJ: number[] = [];
  const stepAt: number[] = [];
  offsets.forEach((o, n) => {
    stepBegin[n] = stepI.length;
    const m = Math.max(Math.abs(o.di), Math.abs(o.dj));
    for (let s = 1; s < m; s++) {
      stepI.push(Math.round((o.di * s) / m));
      stepJ.push(Math.round((o.dj * s) / m));
      stepAt.push(s / m);
    }
  });
  stepBegin[offsets.length] = stepI.length;
  const stepDi = new Int32Array(stepI);
  const stepDj = new Int32Array(stepJ);
  const stepShare = new Float64Array(stepAt);
  // Two bits per line from a viewing cell: worked out yet, and clear. Lines are worked out when a look
  // first needs them, so a cell walked through costs the few lines its looks used, not all 225.
  const sightKnown = new Uint32Array(W * H * sightWords);
  const sightClear = new Uint32Array(W * H * sightWords);
  // Offset bit -> its index in the nearest-first order, for the steps along its line.
  const orderOfBit = new Int32Array(side * side);
  for (let o = 0; o < offBit.length; o++) orderOfBit[offBit[o]] = o;

  const inSight = (viewer: number, di: number, dj: number): boolean => {
    if (di < -SR || di > SR || dj < -SR || dj > SR) return true;
    const bit = (dj + SR) * side + (di + SR);
    const word = viewer * sightWords + (bit >>> 5);
    const flag = 1 << (bit & 31);
    if ((sightKnown[word] & flag) === 0) {
      const vi = viewer % W;
      const vj = (viewer - vi) / W;
      const ti = vi + di;
      const tj = vj + dj;
      let clear = ti >= 0 && ti < W && tj >= 0 && tj < H;
      if (clear) {
        const eye = elevation[viewer] + P.eyeM;
        const rise = elevation[tj * W + ti] + P.targetM - eye;
        const o = orderOfBit[bit];
        for (let q = stepBegin[o]; q < stepBegin[o + 1]; q++) {
          if (elevation[(vj + stepDj[q]) * W + vi + stepDi[q]] > eye + rise * stepShare[q]) {
            clear = false;
            break;
          }
        }
      }
      sightKnown[word] |= flag;
      if (clear) sightClear[word] |= flag;
    }
    return (sightClear[word] & flag) !== 0;
  };

  // Rock shelters by cell, rebuilt if the store changes (it is made at setup and then fixed).
  const shelterKind = new Uint8Array(W * H);
  let sheltersSeenId = -1;
  function refreshShelters(): void {
    if (shelters.nextId === sheltersSeenId) return;
    sheltersSeenId = shelters.nextId;
    shelterKind.fill(0);
    const kind = shelters.column<Uint8Array>('kind').data;
    const sx = shelters.column<Float64Array>('x').data;
    const sy = shelters.column<Float64Array>('y').data;
    for (let s = 0; s < shelters.highWater; s++) {
      if (shelters.alive.data[s] !== 1) continue;
      const k = cellOf(sx[s], sy[s]);
      // A cave is the more enclosed; it shows if a cell has both.
      if (kind[s] === RockShelterKind.CAVE || shelterKind[k] === 0) shelterKind[k] = kind[s];
    }
  }

  function cellOf(x: number, y: number): number {
    let i = Math.floor(x / cs);
    let j = Math.floor(y / cs);
    if (i < 0) i = 0;
    else if (i >= W) i = W - 1;
    if (j < 0) j = 0;
    else if (j >= H) j = H - 1;
    return j * W + i;
  }

  // ---- what changes once a tick
  let tick = -1;
  let hour = -1;
  let ambient = 0;
  let season = 0;
  let leafOut = false;
  let dayLength = 0;
  /** Air now and the day's mean, at the climate's reference height; a cell's differ by the lapse rate (§2.11). */
  let airRef = 0;
  let meanRef = 0;

  function refreshTick(): void {
    const now = state.tick;
    if (now === tick) return;
    tick = now;
    hour = Math.floor(now / ticksPerHour);
    ambient = ambientLight(config, now);
    season = seasonFraction(config, now);
    leafOut = season >= P.leafFrom && season < P.leafUntil;
    // Quarters of the year centred on the equinoxes and solstices (the year starts at the spring equinox).
    const quarter = Math.floor((season + 0.125 - Math.floor(season + 0.125)) * 4);
    dayLength = quarter === 0 ? DayLength.LENGTHENING : quarter === 1 ? DayLength.LONG : quarter === 2 ? DayLength.SHORTENING : DayLength.SHORT;
    airRef = airTemperatureC(config, now, weather, CLIMATE_CONSTANTS.referenceElevationM);
    meanRef = dailyMeanTemperatureC(config, now, weather, CLIMATE_CONSTANTS.referenceElevationM);
    if (view!.hour !== hour) view!.hour = hour;
  }

  const lapse = (k: number) => CLIMATE_CONSTANTS.lapseRatePerM * (elevation[k] - CLIMATE_CONSTANTS.referenceElevationM);

  // ---- the still view of a cell (rule 1)
  // Each still class as its bit in a cell's mask, split into the low and the high 32 bits.
  const lowBit = new Int32Array(CLASS.stillCount);
  const highBit = new Int32Array(CLASS.stillCount);
  for (let c = 0; c < CLASS.stillCount; c++) {
    lowBit[c] = c < 32 ? 1 << c : 0;
    highBit[c] = c < 32 ? 0 : 1 << (c - 32);
  }

  function workOutStill(k: number): void {
    let m0 = 0;
    let m1 = 0;
    let c: number;
    let meanC = Number.NaN;
    for (let s = 0; s < cover.length; s++) {
      if (cover[s][k] < P.plantSeenCover) continue;
      let look: number;
      if (bearsInSight[s] && food[s][k] >= P.bearingKg) look = PlantLook.BEARING;
      else if (woody[s]) look = leafOut ? PlantLook.LEAF : PlantLook.BARE;
      else {
        if (meanC !== meanC) meanC = meanRef - lapse(k);
        look = meanC >= minTemperature[s] ? PlantLook.LEAF : PlantLook.BARE;
      }
      c = plantBits[s][look];
      m0 |= lowBit[c];
      m1 |= highBit[c];
    }
    const h = hares[k];
    if (h > 1e-6) {
      const draw = mix32(mix32(hareKey ^ Math.imul(k + 1, 0x9e3779b1)) ^ Math.imul(hour + 1, 0x85ebca6b)) / 4294967296;
      if (draw < 1 - exp(-h)) {
        m0 |= lowBit[CLASS.hare];
        m1 |= highBit[CLASS.hare];
      }
    }
    if (carcass[k] >= P.carcassKg) {
      m0 |= lowBit[CLASS.carcass];
      m1 |= highBit[CLASS.carcass];
    }
    for (let m = 0; m < stones.length; m++) if (stones[m][k] >= P.stoneSeenKg) {
      m0 |= lowBit[stoneBits[m]];
      m1 |= highBit[stoneBits[m]];
    }
    if (smallWood[k] >= P.smallWoodKg) {
      m0 |= lowBit[CLASS.smallWood];
      m1 |= highBit[CLASS.smallWood];
    }
    if (longWood[k] >= P.longWoodKg) {
      m0 |= lowBit[CLASS.longWood];
      m1 |= highBit[CLASS.longWood];
    }
    if (litter[k] >= P.litterKg) {
      m0 |= lowBit[CLASS.litter];
      m1 |= highBit[CLASS.litter];
    }
    const water = waterKind[k];
    if (water === Water.RIVER || water === Water.SPRING) {
      m0 |= lowBit[CLASS.flowing];
      m1 |= highBit[CLASS.flowing];
    } else if (water === Water.LAKE) {
      m0 |= lowBit[CLASS.standing];
      m1 |= highBit[CLASS.standing];
    } else if (pool !== null) {
      if (running![k] === 1) {
        m0 |= lowBit[CLASS.flowing];
        m1 |= highBit[CLASS.flowing];
      } else if (pool[k] >= POOL_CONSTANTS.drinkDepthM) {
        m0 |= lowBit[CLASS.standing];
        m1 |= highBit[CLASS.standing];
      }
    }
    const shelter = shelterKind[k];
    if (shelter === RockShelterKind.OVERHANG) {
      m0 |= lowBit[CLASS.overhang];
      m1 |= highBit[CLASS.overhang];
    } else if (shelter === RockShelterKind.CAVE) {
      m0 |= lowBit[CLASS.cave];
      m1 |= highBit[CLASS.cave];
    }
    view!.mask[2 * k] = m0;
    view!.mask[2 * k + 1] = m1;
    view!.stamp[k] = hour + 1;
  }

  // ---- moving things, indexed once a tick from copies of their positions (rule 2)
  const agentGrid = new NeighbourGrid(widthM, heightM, 200);
  const animalGrid = new NeighbourGrid(widthM, heightM, 400);
  const objectGrid = new NeighbourGrid(widthM, heightM, 100);
  const fireGrid = new NeighbourGrid(widthM, heightM, 500);
  let agentsAt = -1;
  let agentsId = -1;
  let agentsCount = -1;
  let animalsAt = -1;
  let animalsId = -1;
  let animalsCount = -1;
  let objectsAt = -1;
  let objectsId = -1;
  let objectsCount = -1;
  let firesAt = -1;
  let firesId = -1;
  let firesCount = -1;
  // Fires as points: burning cells at their centres and burning objects, with their class and reference.
  let fireX = new Float64Array(64);
  let fireY = new Float64Array(64);
  let fireClass = new Int16Array(64);
  let fireRef = new Float64Array(64);
  let fireSource = new Uint8Array(64);
  let fireN = 0;

  function refreshAgents(): void {
    if (agentsAt === tick && agentsId === agents.nextId && agentsCount === agents.count) return;
    agentsAt = tick;
    agentsId = agents.nextId;
    agentsCount = agents.count;
    const alive = agents.alive.data;
    agentGrid.build(agents.column<Float64Array>('x').data, agents.column<Float64Array>('y').data, agents.highWater, (s) => alive[s] === 1);
    fetchOthers();
  }

  function refreshAnimals(): void {
    if (animalsAt === tick && animalsId === animals.nextId && animalsCount === animals.count) return;
    animalsAt = tick;
    animalsId = animals.nextId;
    animalsCount = animals.count;
    const alive = animals.alive.data;
    animalGrid.build(animals.column<Float32Array>('x').data, animals.column<Float32Array>('y').data, animals.highWater, (s) => alive[s] === 1);
  }

  const burnColumn = objects.hasColumn('burnKw') ? objects.column<Float32Array>('burnKw') : null;

  function refreshObjects(): void {
    if (objectsAt === tick && objectsId === objects.nextId && objectsCount === objects.count) return;
    objectsAt = tick;
    objectsId = objects.nextId;
    objectsCount = objects.count;
    const alive = objects.alive.data;
    const holder = objects.column<Uint32Array>('holder').data;
    const burn = burnColumn ? burnColumn.data : null;
    objectGrid.build(
      objects.column<Float64Array>('x').data,
      objects.column<Float64Array>('y').data,
      objects.highWater,
      (s) => alive[s] === 1 && holder[s] === 0 && !(burn !== null && burn[s] > 0),
    );
  }

  function pushFire(x: number, y: number, c: number, ref: number, source: number): void {
    if (fireN === fireX.length) {
      const n = fireX.length * 2;
      const grow = <T extends Float64Array | Int16Array | Uint8Array>(a: T, b: T): T => {
        b.set(a);
        return b;
      };
      fireX = grow(fireX, new Float64Array(n));
      fireY = grow(fireY, new Float64Array(n));
      fireClass = grow(fireClass, new Int16Array(n));
      fireRef = grow(fireRef, new Float64Array(n));
      fireSource = grow(fireSource, new Uint8Array(n));
    }
    fireX[fireN] = x;
    fireY[fireN] = y;
    fireClass[fireN] = c;
    fireRef[fireN] = ref;
    fireSource[fireN] = source;
    fireN++;
  }

  function refreshFires(): void {
    if (firesAt === tick && firesId === objects.nextId && firesCount === fireStore.count) return;
    firesAt = tick;
    firesId = objects.nextId;
    firesCount = fireStore.count;
    fireN = 0;
    if (fireStore.count > 0) {
      const cell = fireStore.column<Int32Array>('cell').data;
      for (let s = 0; s < fireStore.highWater; s++) {
        if (fireStore.alive.data[s] !== 1) continue;
        const k = cell[s];
        const st = stage[k];
        if (st === FireStage.NONE) continue;
        const i = k % W;
        pushFire((i + 0.5) * cs, ((k - i) / W + 0.5) * cs, st === FireStage.FLAMING ? CLASS.flaming : CLASS.smouldering, k, PerceptSource.CELL);
      }
    }
    if (burnColumn !== null) {
      const burn = burnColumn.data;
      const ox = objects.column<Float64Array>('x').data;
      const oy = objects.column<Float64Array>('y').data;
      const ids = objects.id.data;
      for (let s = 0; s < objects.highWater; s++) {
        if (objects.alive.data[s] === 1 && burn[s] > 0) pushFire(ox[s], oy[s], CLASS.flaming, ids[s], PerceptSource.OBJECT);
      }
    }
    if (fireN > 0) fireGrid.build(fireX, fireY, fireN, () => true);
  }

  // ---- nearest of each class among fresh things, gathered then emitted in class order
  const classCount = PERCEIVED_CLASSES.length;
  const bestD = new Float64Array(classCount).fill(Infinity);
  const bestX = new Float64Array(classCount);
  const bestY = new Float64Array(classCount);
  const bestRef = new Float64Array(classCount);
  const bestSource = new Uint8Array(classCount);
  const touched = new Int32Array(classCount);
  let touchedN = 0;

  function offer(c: number, d: number, x: number, y: number, ref: number, source: number): void {
    const was = bestD[c];
    if (!(d < was || (d === was && ref < bestRef[c]))) return;
    if (was === Infinity) touched[touchedN++] = c;
    bestD[c] = d;
    bestX[c] = x;
    bestY[c] = y;
    bestRef[c] = ref;
    bestSource[c] = source;
  }

  function flush(out: Percepts): void {
    // Class order, so the output does not depend on the order things were found in.
    for (let a = 1; a < touchedN; a++) {
      const c = touched[a];
      let b = a;
      while (b > 0 && touched[b - 1] > c) {
        touched[b] = touched[b - 1];
        b--;
      }
      touched[b] = c;
    }
    for (let n = 0; n < touchedN; n++) {
      const c = touched[n];
      out.push(cue(CueKind.CLASS, c), bestD[c], bestX[c], bestY[c], bestRef[c], bestSource[c]);
      bestD[c] = Infinity;
      bestSource[c] = SOURCE_NONE;
    }
    touchedN = 0;
  }

  // Persons named in a look, nearest first, with the range factor each is seen at (light, plants, cover).
  const whoSlot = new Int32Array(P.mostIndividuals + 1);
  const whoD = new Float64Array(P.mostIndividuals + 1);
  const whoHide = new Float64Array(P.mostIndividuals + 1);

  // ---- what is seen of a person (§5.7)
  const groupOf = Int8Array.from(PERCEIVED_CLASSES.map((c) => c.group));
  const figureCue = cue(CueKind.CLASS, CLASS.figure);
  const col = <T extends Float64Array | Float32Array | Uint8Array | Uint32Array>(name: string): T | null =>
    agents.hasColumn(name) ? agents.column<T>(name).data : null;
  // The columns a look reads of others, fetched with the agents' index (they move only when agents are spawned).
  const none64: Float64Array = new Float64Array(0);
  let seenMotion: Uint8Array = new Uint8Array(0);
  let seenAct: Uint8Array = new Uint8Array(0);
  let seenCue: Uint32Array = new Uint32Array(0);
  let seenWho: Uint32Array = new Uint32Array(0);
  let heldCol: Uint32Array | null = null;
  let sexCol: Uint8Array | null = null;
  let leanCol = none64;
  let energyCol = none64;
  let gutCol = none64;
  let coreCol: Float64Array | null = null;
  let woundCol: Float64Array | null = null;
  let bleedCol = none64;
  let burnCol = none64;
  let mobilityCol = none64;
  let armCol = none64;
  function fetchOthers(): void {
    seenMotion = agents.column<Uint8Array>(SEEN_COLUMNS.seenMotion.name).data;
    seenAct = agents.column<Uint8Array>(SEEN_COLUMNS.seenAct.name).data;
    seenCue = agents.column<Uint32Array>(SEEN_COLUMNS.seenCue.name).data;
    seenWho = agents.column<Uint32Array>(SEEN_COLUMNS.seenWho.name).data;
    heldCol = col<Uint32Array>(HELD_COLUMN);
    sexCol = col<Uint8Array>(BODY_COLUMNS.sex.name);
    if (sexCol !== null) {
      leanCol = agents.column<Float64Array>(BODY_COLUMNS.leanKg.name).data;
      energyCol = agents.column<Float64Array>(BODY_COLUMNS.energy.name).data;
      gutCol = agents.column<Float64Array>(BODY_COLUMNS.gut.name).data;
    }
    coreCol = col<Float64Array>(HEAT_COLUMNS.coreC.name);
    woundCol = col<Float64Array>(INJURY_COLUMNS.woundCm2.name);
    if (woundCol !== null) {
      bleedCol = agents.column<Float64Array>(INJURY_COLUMNS.bleedMlMin.name).data;
      burnCol = agents.column<Float64Array>(INJURY_COLUMNS.burnShare.name).data;
      mobilityCol = agents.column<Float64Array>(INJURY_COLUMNS.mobility.name).data;
      armCol = agents.column<Float64Array>(INJURY_COLUMNS.armUse.name).data;
    }
  }

  // ALIBI: what another animal is doing, what is in its grip and what shape its body is in are on its surface
  // for any eye near enough, whether or not anything ever comes of seeing them (§5.7.4).
  /**
   * Fill percept `n` (person in slot `s`, `d` metres off, seen at range factor `hide`) with what can be
   * seen of it (§5.7.1). `me` is the looker's id; the first `who` entries of whoSlot are the persons named.
   */
  function seeOther(out: Percepts, n: number, s: number, d: number, hide: number, me: number, who: number): void {
    const ids = agents.id.data;
    out.motion[n] = seenMotion[s];
    const a = seenAct[s];
    if (a !== 0) {
      out.doing[n] = a;
      const target = seenWho[s];
      if (target !== 0) {
        // A person acted on: who it is if this look names it, or it is the looker; else a person's shape.
        let named = target === me;
        for (let q = 0; q < who && !named; q++) named = ids[whoSlot[q]] === target;
        out.doingOn[n] = named ? cue(CueKind.INDIVIDUAL, target) : figureCue;
      } else {
        const c = seenCue[s];
        if (c >>> 24 === CueKind.CLASS) {
          const k = c & 0xffffff;
          if (k < groupOf.length && d <= R[groupOf[k]] * hide) out.doingOn[n] = c;
        }
      }
    }
    // What its hands hold, each within its own class's range.
    const held = heldCol;
    if (held !== null && (held[2 * s] | held[2 * s + 1]) !== 0 && objects.count > 0) {
      const holder = objects.column<Uint32Array>('holder').data;
      const material = objects.column<Uint8Array>('material').data;
      const edge = objects.column<Float32Array>('edge').data;
      const length = objects.column<Float32Array>('length').data;
      for (let h = 0; h < 2; h++) {
        const oid = held[2 * s + h];
        if (oid === 0) continue;
        const o = objects.slotOf(oid);
        if (o < 0 || holder[o] !== ids[s]) continue;
        const c = touchClass(material[o], edge[o], length[o]);
        if (c >= 0 && d <= R[groupOf[c]] * hide) out.holding[2 * n + h] = cue(CueKind.CLASS, c);
      }
    }
    // Its body.
    let bits = 0;
    const sex = sexCol;
    if (sex !== null && sex[s] !== Sex.NONE) {
      if (sex[s] === Sex.FEMALE) bits |= Looks.FEMALE;
      const lean = leanCol[s];
      const fat = fatKgOf(energyCol[s], gutCol[s], lean);
      const kg = lean + (fat > 0 ? fat : 0);
      if (kg < OTHERS.smallBelowKg) bits |= Looks.SIZE_SMALL;
      else if (kg < OTHERS.midBelowKg) bits |= Looks.SIZE_MID;
    }
    const core = coreCol;
    const wound = woundCol;
    if (wound !== null && core !== null && core[s] !== 0) {
      if (d <= R[SightGroup.GROUND] * hide) {
        out.near[n] = 1;
        if (wound[s] >= OTHERS.woundCm2 || bleedCol[s] >= OTHERS.bleedMlMin) bits |= Looks.WOUND;
        if (burnCol[s] >= OTHERS.burnShare) bits |= Looks.BURN;
      }
      if (mobilityCol[s] < OTHERS.lameBelow) bits |= Looks.LAME;
      if (armCol[s] < OTHERS.armBelow) bits |= Looks.ARM;
    }
    out.looks[n] = bits;
  }

  /** Concealment of a target in cell k: tall plants hide what is in them (§4.8). */
  const concealment = (k: number) => {
    const tall = tallCoverOf(season, grass[k], berry[k], nut[k], reed[k]);
    return 1 - P.concealmentLoss * (tall < 1 ? tall : 1);
  };

  function perceive(slot: number, out: Percepts): number {
    if (!agents.isAlive(slot)) throw new Error(`perceive: slot ${slot} is not a live agent.`);
    refreshTick();
    refreshShelters();
    const px = agents.column<Float64Array>('x').data[slot];
    const py = agents.column<Float64Array>('y').data[slot];
    const k = cellOf(px, py);
    const vi = k % W;
    const vj = (k - vi) / W;

    // Light at the eye, and the range factor from it and from the plants around the eye.
    shelterProbe.at(px, py, hereShelter);
    fireProbe.at(px, py, hereFire);
    const lightLevel = ambient * (1 - hereShelter[2]) + hereFire[0];
    const band = lightLevel < P.darkBelow ? LightBand.DARK : lightLevel < P.dimBelow ? LightBand.DIM : LightBand.BRIGHT;
    const fLight = band === LightBand.DARK ? P.darkFactor : band === LightBand.DIM ? P.dimFactor : 1;
    const around = nut[k] + 0.5 * berry[k] + reed[k];
    const fPlants = 1 - P.vegetationLoss * (around < 1 ? around : 1);
    const f = fLight * fPlants;

    out.n = 0;
    out.touchN = 0;
    out.lightLevel = lightLevel;
    out.rangeFactor = f;
    out.light = cue(CueKind.LIGHT, band);
    out.dayLength = cue(CueKind.DAY_LENGTH, dayLength);
    out.place = cue(CueKind.PLACE, placeIndex(px, py, placeColumns));
    // The air at the skin: what body.exposure gives a body in this cell (§3.9).
    const air = airRef - lapse(k);
    out.warmth = cue(CueKind.WARMTH, air < P.coldBelowC ? Warmth.COLD : air < P.hotFromC ? Warmth.MILD : Warmth.HOT);

    // The still world: cells nearest first, each class at the nearest cell where it shows.
    const stillReach = R[SightGroup.TREE] * f;
    const reach2 = stillReach * stillReach;
    const ground2 = R[SightGroup.GROUND] * f * (R[SightGroup.GROUND] * f);
    const bush2 = R[SightGroup.BUSH] * f * (R[SightGroup.BUSH] * f);
    let seen0 = 0;
    let seen1 = 0;
    const stamp = view!.stamp;
    const mask = view!.mask;
    const want = hour + 1;
    for (let o = 0; o < offI.length; o++) {
      if (offFloor[o] > stillReach) break;
      const ti = vi + offI[o];
      const tj = vj + offJ[o];
      if (ti < 0 || ti >= W || tj < 0 || tj >= H) continue;
      // Distance to the cell's nearest point, squared.
      const x0 = ti * cs;
      const y0 = tj * cs;
      const dx = px < x0 ? x0 - px : px > x0 + cs ? px - x0 - cs : 0;
      const dy = py < y0 ? y0 - py : py > y0 + cs ? py - y0 - cs : 0;
      const d2 = dx * dx + dy * dy;
      if (d2 > reach2) continue;
      const tk = tj * W + ti;
      if (stamp[tk] !== want) workOutStill(tk);
      let new0 = mask[2 * tk] & ~seen0;
      let new1 = mask[2 * tk + 1] & ~seen1;
      if ((new0 | new1) === 0) continue;
      const g = d2 <= ground2 ? 0 : d2 <= bush2 ? 1 : 2;
      new0 &= reach[g][0];
      new1 &= reach[g][1];
      if ((new0 | new1) === 0) continue;
      if (!inSight(k, offI[o], offJ[o])) continue;
      seen0 |= new0;
      seen1 |= new1;
      const d = Math.sqrt(d2);
      const cx = x0 + cs / 2;
      const cy = y0 + cs / 2;
      while (new0 !== 0) {
        const b = 31 - Math.clz32(new0 & -new0);
        new0 &= new0 - 1;
        out.push(cue(CueKind.CLASS, b), d, cx, cy, tk, PerceptSource.CELL);
      }
      while (new1 !== 0) {
        const b = 31 - Math.clz32(new1 & -new1);
        new1 &= new1 - 1;
        out.push(cue(CueKind.CLASS, 32 + b), d, cx, cy, tk, PerceptSource.CELL);
      }
    }

    // Lying objects within ground range.
    if (objects.count > 0) {
      refreshObjects();
      const found = objectGrid.query(px, py, R[SightGroup.GROUND] * f);
      if (found > 0) {
        const material = objects.column<Uint8Array>('material').data;
        const edge = objects.column<Float32Array>('edge').data;
        const length = objects.column<Float32Array>('length').data;
        const ids = objects.id.data;
        for (let q = 0; q < found; q++) {
          const s = objectGrid.result[q];
          const ox = objectGrid.x[s];
          const oy = objectGrid.y[s];
          const tk = cellOf(ox, oy);
          const tki = tk % W;
          if (!inSight(k, tki - vi, (tk - tki) / W - vj)) continue;
          const c = materialClass(material[s], edge[s] >= P.edgedFrom, length[s] >= P.longWoodM);
          if (c < 0) continue;
          const dx = ox - px;
          const dy = oy - py;
          offer(c, Math.sqrt(dx * dx + dy * dy), ox, oy, ids[s], PerceptSource.OBJECT);
        }
      }
    }

    // Animal groups: the nearest of each kind seen.
    if (animals.count > 0) {
      refreshAnimals();
      const found = animalGrid.query(px, py, R[SightGroup.LARGE] * f);
      if (found > 0) {
        const kind = animals.column<Uint8Array>('kind').data;
        const mode = animals.column<Uint8Array>('mode').data;
        const ids = animals.id.data;
        for (let q = 0; q < found; q++) {
          const s = animalGrid.result[q];
          const c = animalClass(kind[s]);
          if (c < 0) continue;
          const ax = animalGrid.x[s];
          const ay = animalGrid.y[s];
          const dx = ax - px;
          const dy = ay - py;
          const d = Math.sqrt(dx * dx + dy * dy);
          const tk = cellOf(ax, ay);
          const still = mode[s] === AnimalMode.REST || mode[s] === AnimalMode.AMBUSH ? P.stillAnimalFactor : 1;
          if (d > R[SightGroup.LARGE] * f * concealment(tk) * still) continue;
          const tki = tk % W;
          if (!inSight(k, tki - vi, (tk - tki) / W - vj)) continue;
          offer(c, d, ax, ay, ids[s], PerceptSource.ANIMAL);
        }
      }
    }

    // Fire: not shortened by darkness or hidden by terrain; light and smoke rise above both.
    if (fireStore.count > 0 || (burnColumn !== null && objects.count > 0)) {
      refreshFires();
      if (fireN > 0) {
        const found = fireGrid.query(px, py, R[SightGroup.FIRE] * fPlants + cs);
        const half = cs / 2;
        for (let q = 0; q < found; q++) {
          const p = fireGrid.result[q];
          const dx = fireX[p] - px;
          const dy = fireY[p] - py;
          let d = Math.sqrt(dx * dx + dy * dy);
          if (fireSource[p] === PerceptSource.CELL) d = d > half ? d - half : 0;
          if (d > R[SightGroup.FIRE] * fPlants) continue;
          offer(fireClass[p], d, fireX[p], fireY[p], fireRef[p], fireSource[p]);
        }
      }
    }

    // Persons: who they are within the range for telling, the nearest shape beyond it.
    let who = 0;
    let figureSlot = -1;
    let figureD = Infinity;
    if (agents.count > 1) {
      refreshAgents();
      const found = agentGrid.query(px, py, R[SightGroup.LARGE] * f);
      // Persons stand together, so the last cell's concealment and line of sight are kept.
      let lastCell = -1;
      let lastHide = 0;
      let lastSeen = false;
      for (let q = 0; q < found; q++) {
        const s = agentGrid.result[q];
        if (s === slot) continue;
        const ox = agentGrid.x[s];
        const oy = agentGrid.y[s];
        const tk = cellOf(ox, oy);
        if (tk !== lastCell) {
          lastCell = tk;
          lastHide = f * concealment(tk);
          const tki = tk % W;
          lastSeen = inSight(k, tki - vi, (tk - tki) / W - vj);
        }
        if (!lastSeen) continue;
        const hide = lastHide;
        const dx = ox - px;
        const dy = oy - py;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > R[SightGroup.LARGE] * hide) continue;
        if (d <= P.individualM * hide) {
          // Insert into the nearest-first list, ties by id.
          const id = agents.id.data[s];
          let at = who;
          while (at > 0 && (whoD[at - 1] > d || (whoD[at - 1] === d && agents.id.data[whoSlot[at - 1]] > id))) {
            whoD[at] = whoD[at - 1];
            whoSlot[at] = whoSlot[at - 1];
            whoHide[at] = whoHide[at - 1];
            at--;
          }
          whoD[at] = d;
          whoSlot[at] = s;
          whoHide[at] = hide;
          if (who < P.mostIndividuals) who++;
        } else if (d < figureD || (d === figureD && agents.id.data[s] < agents.id.data[figureSlot])) {
          figureD = d;
          figureSlot = s;
        }
      }
    }
    if (figureSlot >= 0) offer(CLASS.figure, figureD, agentGrid.x[figureSlot], agentGrid.y[figureSlot], agents.id.data[figureSlot], PerceptSource.AGENT);
    flush(out);
    const me = agents.id.data[slot];
    for (let n = 0; n < who; n++) {
      const s = whoSlot[n];
      const id = agents.id.data[s];
      out.push(cue(CueKind.INDIVIDUAL, id), whoD[n], agentGrid.x[s], agentGrid.y[s], id, PerceptSource.AGENT);
      seeOther(out, out.n - 1, s, whoD[n], whoHide[n], me, who);
    }
    return out.n;
  }

  return {
    perceive,
    invalidate(cell: number): void {
      if (cell >= 0 && cell < view.stamp.length) view.stamp[cell] = 0;
    },
  };
}
