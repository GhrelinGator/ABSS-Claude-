// Metabolism: what keeping a body alive and moving costs, where the energy is
// stored, and starvation (docs/DESIGN.md §3.1, §3.8).
//
// The body's energy is one conserved stock: the gut's contents, fat, and lean
// tissue, counted at the energy densities of their change. Fat is never stored
// on its own; it is whatever the stock leaves after the gut and the lean mass,
// so no part of the body can hold energy the stock didn't account for.

import { ticksPerYear } from '../core/clock.ts';
import { exp } from '../core/dmath.ts';
import { defineSystem } from '../core/registry.ts';
import { CARCASS_LAYER, CARCASS_LOAD_LAYER, dilutedLoad } from '../world/animals.ts';
import { bodyYears, clockFactorOf, solidsAtAge } from './lifecourse.ts';
import type { SystemDef } from '../core/registry.ts';
import type { ColumnSpec } from '../core/store.ts';
import type { Sink, Source } from '../core/codec.ts';
import type { Sim, SimState, StatePart } from '../sim.ts';

export const Sex = { NONE: 0, FEMALE: 1, MALE: 2 } as const;

/**
 * How hard the body worked while it wasn't moving from place to place, as an
 * index into METABOLISM.effortRatio. STILL is 0, so a tick nobody describes is
 * spent lying or sitting awake.
 */
export const Effort = { STILL: 0, SLEEP: 1, LIGHT: 2, MODERATE: 3, HEAVY: 4, SPEAK: 5 } as const;

/**
 * Causes of death counted in `body.deaths` (index = cause). Starvation is metabolism's;
 * dehydration, hyperthermia and hypothermia body.heat's (§3.9); shock (blood or plasma lost),
 * infection and lightning body.injury's (§3.10); old age body.aging's (§3.12); a recessive
 * disorder body.genetics's (§3.14).
 */
export const DeathCause = {
  STARVATION: 1,
  DEHYDRATION: 2,
  HYPERTHERMIA: 3,
  HYPOTHERMIA: 4,
  SHOCK: 5,
  INFECTION: 6,
  LIGHTNING: 7,
  OLD_AGE: 8,
  /** Two broken copies of a gene the body cannot live without (§3.14): body.genetics's. */
  CONGENITAL: 9,
  /** A plant's poison at a lethal strength (§4.9.2): body.gut's. */
  POISONING: 10,
  /** Shock from wounds an animal dealt in the last 6 hours (§2.17): body.injury's. */
  ANIMAL: 11,
  /** Shock from a person's blows in the last 6 hours (§5.8.4): body.injury's. */
  BLOWS: 12,
} as const;

export const METABOLISM = {
  /** Energy density of fat, kcal per kg (39.5 MJ/kg; Hall 2008). */
  fatKcalPerKg: 39_500 / 4.184,
  /** Energy density of a change in lean mass, kcal per kg (7.6 MJ/kg; Hall 2008). */
  leanKcalPerKg: 7_600 / 4.184,
  /** Forbes's constant: dL/dF = forbesKg / F (Hall 2008, after Forbes). */
  forbesKg: 10.4,
  /**
   * The most the gut passes into the tissues, kcal per minute (§3.8, T-042): healthy people pass between 1 and
   * 4 kcal a minute (Brener et al. 1983 and others, via Marathe et al. 2017), and a 600 kcal solid meal's first
   * half left at 3.2 (J Nucl Med 1989;30:1106). A full gut (§4.9.1) is six hours of it.
   */
  absorbKcalPerMinute: 3,
  /**
   * Minutes of each of the gut's two first-order stages (§3.8, T-042): food is ground into chyme, and chyme
   * passes on. Two equal stages of 40 minutes fit the median curve of 189 adults' 267 kcal meal (Vasavid et
   * al. 2014: a lag of 18.6 min, half gone in 68.7, 1.1% left at 4 h) and half-times of 57–95 minutes for
   * solid meals of 150–600 kcal.
   */
  emptyingMinutes: 40,
  /**
   * Share of absorbed energy spent as heat in absorbing it, on top of the activity ratios. 0: FAO's
   * ratios already carry the average response to food (FAO/WHO/UNU 2004, ch. 2; T-014). Kept as a
   * setting so a body model with fasting ratios could charge it.
   */
  thermicShare: 0,
  /**
   * Adaptive thermogenesis (§3.8, T-025): the largest share of its basal rate a starving body withholds.
   * The UNU's account of Keys et al. (1950) and Grande: "the basal metabolic rate fell by 15%, when
   * expressed on a fat-free basis"; 11.8–16.3% per kg of active tissue.
   */
  withheldMax: 0.15,
  /**
   * The deficit ramp, in multiples of the basal rate: nothing is withheld for a deficit below the first,
   * all of withheldMax from the second (Müller et al. 2015: 108 kcal a day at −50% of needs, about 6% of a resting rate near 1,800 [assumed],
   * some 0.8 × basal; Grande's and Keys's semistarvation, 1.1–1.3 × basal, the full 15%).
   */
  withheldDeficitFrom: 0.5,
  withheldDeficitFull: 1.2,
  /**
   * The depletion ramp: all of withheldMax once lean mass is this share below built lean mass (the gap
   * hunger opens, which closes as fat returns). Keys's men kept 13.8% at day 168, a quarter of their
   * mass lost, near 0.19 here; Dulloo & Jacquet (1998) tied it to how depleted fat stores were.
   */
  withheldDepletionFull: 0.15,
  /** Days over which the tissues' energy balance, which the deficit ramp reads, is averaged [estimate: a day's meals]. */
  balanceDays: 1,
  /**
   * Time constant, days, with which the withheld share follows its target (Müller et al. 2015:
   * significant within 3 days; the UNU: "complete by the end of three weeks").
   */
  withheldDays: 6,
  /** Below this share of its built lean mass, a body dies of starvation [estimate, DESIGN §3.8]. */
  starveLeanShare: 2 / 3,
  /**
   * Physical activity ratios, multiples of the basal rate, by Effort index
   * (FAO/WHO/UNU 2004, Table 5.1; HEAVY is an estimate). SPEAK (§6.8.1, D-119): standing while speaking at a
   * raised voice, STILL's 1.4 and 0.1: speech at 67 dB at about 1 m took about 7 W above rest, 77 dB about
   * 35 W (Lindblom & Moon 2000, one subject, 20 J a mL of O2), against a basal rate near 70 W; men reading at a
   * comfortable level took 362 mL O2 a minute against 358 at quiet breathing, loudly 428 (Russell, Cerny &
   * Stathopoulos 1998, as Lindblom & Moon reproduce it).
   */
  effortRatio: [1.4, 1.0, 2.2, 4.1, 6.0, 1.5] as readonly number[],
  /** The upright body's share while moving, as a multiple of the basal rate. */
  movingRatio: 1.4,
  /** Below this speed the body walks; at or above it, it runs (m/s). */
  runFromMps: 2.0,
  /** Pandolf's terrain factor (light brush), the same everywhere for now. */
  terrainFactor: 1.2,
  /** Pandolf's walking term: watts per kg per (m/s)². */
  walkWattsPerKg: 1.5,
  /** Net cost of running, kcal per kg per km. */
  runKcalPerKgKm: 1.0,
  /** Pandolf's grade term, as joules per kg per metre climbed (0.35 W/kg per m/s per percent). */
  climbJoulesPerKgM: 35,
  /** Pandolf's load term: watts per kg of body and load per (load ÷ body mass)². */
  loadWattsPerKg: 2.0,
  /** Share of a body's mass left as carcass meat when it dies [estimate: muscle, fat and organs of a large mammal; deer here give 55 kg]. */
  carcassShare: 0.5,
  /** Ages at death are counted in one-year bins from 0 to this; older deaths go in the last bin. */
  oldestDeathBinYears: 120,
} as const;
const M = METABOLISM;
const JOULES_PER_KCAL = 4184;

/**
 * Schofield equations, kcal a day from body mass in kg (FAO/WHO/UNU 2004,
 * Table 5.2): [upper age of the band in years, slope, intercept].
 */
const SCHOFIELD: Readonly<Record<1 | 2, ReadonlyArray<readonly [number, number, number]>>> = {
  [Sex.FEMALE]: [
    [3, 58.317, -31.1],
    [10, 20.315, 485.9],
    [18, 13.384, 692.6],
    [30, 14.818, 486.6],
    [60, 8.126, 845.6],
    [Infinity, 9.082, 658.5],
  ],
  [Sex.MALE]: [
    [3, 59.512, -30.4],
    [10, 22.706, 504.3],
    [18, 17.686, 658.2],
    [30, 15.057, 692.2],
    [60, 11.472, 873.1],
    [Infinity, 11.711, 587.7],
  ],
};

/** Basal metabolic rate, kcal a day, for a body of this sex, age (years) and mass (kg). */
export function basalKcalPerDay(sex: number, ageYears: number, massKg: number): number {
  const bands = SCHOFIELD[sex as 1 | 2];
  if (!bands) throw new RangeError(`basalKcalPerDay: no such sex ${sex}.`);
  let band = bands[bands.length - 1];
  for (const candidate of bands) {
    if (ageYears < candidate[0]) {
      band = candidate;
      break;
    }
  }
  const rate = band[1] * massKg + band[2];
  return rate > 1 ? rate : 1;
}

/** Fat in kg from the energy stock, the gut and the lean mass. */
export function fatKgOf(energyKcal: number, gutKcal: number, leanKg: number): number {
  return (energyKcal - gutKcal - M.leanKcalPerKg * leanKg) / M.fatKcalPerKg;
}

export const BODY_COLUMNS = {
  sex: { name: 'sex', dtype: 'u8', category: 'genome' },
  born: { name: 'born', dtype: 'f64', category: 'identity' },
  leanKg: { name: 'leanKg', dtype: 'f64', category: 'body' },
  leanBuiltKg: { name: 'leanBuiltKg', dtype: 'f64', category: 'body' },
  /** Food eaten and not yet absorbed, kcal: a share of `energy`, not a store of its own. */
  gut: { name: 'gut', dtype: 'f64', category: 'body' },
  /** Of the gut's food, the part ground fine enough to pass on (§3.8, T-042), kcal: a share of `gut`. */
  chyme: { name: 'chyme', dtype: 'f64', category: 'body' },
  energy: { name: 'energy', dtype: 'f64', category: 'body', conserved: { quantity: 'energy', role: 'stock' } },
  energyIn: { name: 'energyIn', dtype: 'f64', category: 'body', conserved: { quantity: 'energy', role: 'inflow' } },
  energyOut: { name: 'energyOut', dtype: 'f64', category: 'body', conserved: { quantity: 'energy', role: 'outflow' } },
  // What the body did this tick: written by whatever makes it act, cleared by metabolism.
  effort: { name: 'effort', dtype: 'u8', category: 'body' },
  movedM: { name: 'movedM', dtype: 'f64', category: 'body' },
  movingS: { name: 'movingS', dtype: 'f64', category: 'body' },
  climbedM: { name: 'climbedM', dtype: 'f64', category: 'body' },
  loadKg: { name: 'loadKg', dtype: 'f64', category: 'body' },
  /** Heat made by shivering this tick, W: asked for by body.heat (§3.9), charged and cleared by metabolism. */
  shiverW: { name: 'shiverW', dtype: 'f64', category: 'body' },
  /** Heat made in the last tick apart from shivering, W: written by metabolism, read by body.heat. */
  heatW: { name: 'heatW', dtype: 'f64', category: 'body' },
  /**
   * What the body spent on its activity in the last tick, in multiples of its basal rate (effort,
   * standing while moving, the motion, the load; not food's thermic effect, healing or shivering):
   * written by metabolism, read by body.fitness (§3.11).
   */
  exertion: { name: 'exertion', dtype: 'f64', category: 'body' },
  /**
   * The daily load, in load-hours, the body was used to when it formed (§3.11): written by formBody,
   * read once and cleared by body.fitness.
   */
  conditionedTo: { name: 'conditionedTo', dtype: 'f64', category: 'body' },
  /**
   * The frame (built lean mass less trained muscle, kg) the body grows toward and ages from (§3.12):
   * written by formBody when the spec gives it, otherwise set by body.aging the first tick it sees the
   * body. 0 until then.
   */
  adultFrameKg: { name: 'adultFrameKg', dtype: 'f64', category: 'body' },
  /** Share of the basal rate the body withholds while starving (adaptive thermogenesis, §3.8, T-025); 0 when fed. */
  basalWithheld: { name: 'basalWithheld', dtype: 'f64', category: 'body' },
  /** The tissues' energy balance, kcal a day, averaged over about a day: what the withheld share's deficit ramp reads. */
  netPerDay: { name: 'netPerDay', dtype: 'f64', category: 'body' },
} as const satisfies Record<string, ColumnSpec>;
const C = BODY_COLUMNS;
/** body.injury's heat of healing (§3.10), named here so metabolism need not import injury. */
const HEAL_COLUMN = 'healW';
/** body.injury's lean tissue lost to wounds and still to be rebuilt (§3.10): not a sign of hunger. */
const REBUILD_COLUMN = 'rebuildKg';
/** body.fitness's trained muscle (§3.11), named here so metabolism need not import fitness. */
const TRAINED_COLUMN = 'trainedKg';
/** body.gut's stomach (§4.9.2), named here so metabolism need not import gut: its bulk passes with its energy. */
const STOMACH_COLUMN = 'stomachKg';
/** body.reproduction's heat of pregnancy and of making milk, and the mass a pregnancy adds (§3.13). */
const REPRO_HEAT_COLUMN = 'reproW';
const GRAVID_COLUMN = 'gravidKg';
/** body.genetics's expressed basal scale (§3.14), named here so metabolism need not import genetics. */
const BASAL_SCALE_COLUMN = 'basalScale';

/**
 * Forbes's constant for a body (§3.8, §3.12): 10.4 kg for a grown body, scaled by its frame (built lean
 * mass less trained muscle) ÷ its adult frame while the frame is short of it. `adultFrameKg` 0 is unknown.
 */
export function forbesKgOf(leanBuiltKg: number, trainedKg: number, adultFrameKg: number): number {
  let scale = 1;
  if (adultFrameKg > 0) {
    const frame = leanBuiltKg - trainedKg;
    if (frame < adultFrameKg) scale = frame / adultFrameKg;
  }
  return M.forbesKg * scale;
}

/**
 * The change in lean mass, kg, when `netKcal` enters a body's tissues (negative: leaves them), split
 * between fat and lean by Forbes's rule at the body's present fat (§3.8).
 */
export function leanShiftKg(netKcal: number, fatKg: number, forbesKg: number): number {
  const leanPerFat = forbesKg / fatKg;
  const fatChange = netKcal / (M.fatKcalPerKg + M.leanKcalPerKg * leanPerFat);
  return leanPerFat * fatChange;
}

export const BODY_PARTS = { deaths: 'body.deaths', deathAges: 'body.deathAges' } as const;
/** Readings of `body.deaths`: index = DeathCause, value = deaths so far. */
const DEATH_SLOTS = 13;

function declareBody(state: SimState): void {
  for (const spec of Object.values(BODY_COLUMNS)) state.agents.ensureColumn(spec);
  // Where a dead body's flesh goes (§3.12), so a pipeline without animals still holds it.
  state.world.ensureLayer(CARCASS_LAYER, 'f32');
  state.world.ensureLayer(CARCASS_LOAD_LAYER, 'f32');
}

/** A tally kept in the state: `body.deaths` (by cause) or `body.deathAges` (by whole years of age). */
function tally(name: string, length: number): StatePart {
  const counts = new Float64Array(length);
  return {
    name,
    holdsLearned: false,
    readings: () => counts,
    write(sink: Sink) {
      sink.array(counts);
    },
    read(source: Source) {
      const saved = source.array('f64');
      if (saved.length !== counts.length) throw new Error(`${name}: snapshot has the wrong length.`);
      counts.set(saved);
    },
  };
}

function readings(state: SimState, name: string, who: string): Float64Array {
  const part = state.parts.find((p) => p.name === name);
  if (!part || !part.readings) throw new Error(`${who} needs body.metabolism in the pipeline (${name} is missing).`);
  return part.readings() as Float64Array;
}

/**
 * The one door every body's death goes through (§3.12). A system that kills bodies makes it in its
 * `create`; the door counts the death by cause (DeathCause) and by age, leaves half the body's mass as
 * carcass meat, fresh and clean, in the cell where it lay (§2.13–§2.16), and removes the agent.
 */
export function deathDoor(sim: Sim, who: string): (slot: number, cause: number) => void {
  const { config, state } = sim;
  const agents = state.agents;
  const byCause = readings(state, BODY_PARTS.deaths, who);
  const byAge = readings(state, BODY_PARTS.deathAges, who);
  const meat = state.world.layer<Float32Array>(CARCASS_LAYER);
  const meatLoad = state.world.layer<Float32Array>(CARCASS_LOAD_LAYER);
  const { widthCells: W, heightCells: H, cellSizeM: cs } = config.world;
  const perYear = ticksPerYear(config);
  const oldest = M.oldestDeathBinYears;
  return (slot: number, cause: number) => {
    if (!(cause > 0 && cause < byCause.length)) throw new RangeError(`${who}: no such cause of death ${cause}.`);
    const f64 = (name: string) => agents.column<Float64Array>(name).data;
    const lean = f64(C.leanKg.name)[slot];
    const mass = lean + fatKgOf(f64(C.energy.name)[slot], f64(C.gut.name)[slot], lean);
    const age = (state.tick - f64(C.born.name)[slot]) / perYear;
    byCause[cause] += 1;
    byAge[age >= oldest ? oldest : age > 0 ? Math.floor(age) : 0] += 1;
    let i = Math.floor(f64('x')[slot] / cs);
    let j = Math.floor(f64('y')[slot] / cs);
    i = i < 0 ? 0 : i >= W ? W - 1 : i;
    j = j < 0 ? 0 : j >= H ? H - 1 : j;
    const k = j * W + i;
    const kg = mass > 0 ? M.carcassShare * mass : 0;
    meatLoad[k] = dilutedLoad(meatLoad[k], meat[k], kg);
    meat[k] += kg;
    agents.remove(slot);
  };
}

export interface BodySpec {
  readonly sex: 1 | 2;
  readonly ageYears: number;
  readonly leanKg: number;
  readonly fatKg: number;
  /**
   * The daily load, in load-hours, the body has been living at (§3.11): an adult formed after a
   * forager's life comes with that life's fitness and trained muscle. 0, the default, is a body that
   * has never worked, like a newborn.
   */
  readonly conditionedTo?: number;
  /**
   * The frame (lean mass, kg, without trained muscle) the body grows toward and ages from (§3.12).
   * Left out, body.aging sets it from the body's frame and the frame curve at its age.
   */
  readonly adultFrameKg?: number;
}

/**
 * Give a newly spawned agent its body. Call it right after spawnAgent: sex is
 * fixed at conception, so a slot that already has a body is refused. The
 * body's energy is recorded as the first inflow, which keeps the audit's
 * identity from the first tick.
 */
export function formBody(sim: Sim, slot: number, spec: BodySpec): void {
  const agents = sim.state.agents;
  if (!agents.isAlive(slot)) throw new Error(`formBody: slot ${slot} holds no agent.`);
  const sex = agents.column<Uint8Array>(C.sex.name).data;
  if (sex[slot] !== Sex.NONE) throw new Error(`formBody: agent id ${agents.id.data[slot]} already has a body.`);
  if (spec.sex !== Sex.FEMALE && spec.sex !== Sex.MALE) throw new RangeError(`formBody: no such sex ${spec.sex}.`);
  if (!(spec.ageYears >= 0 && spec.ageYears < 200)) throw new RangeError(`formBody: age ${spec.ageYears}.`);
  if (!(spec.leanKg > 0 && spec.leanKg < 500)) throw new RangeError(`formBody: lean mass ${spec.leanKg}.`);
  if (!(spec.fatKg > 0 && spec.fatKg < 500)) throw new RangeError(`formBody: fat ${spec.fatKg}.`);
  const conditioned = spec.conditionedTo ?? 0;
  if (!(conditioned >= 0 && conditioned < 1000)) throw new RangeError(`formBody: conditioned to ${conditioned}.`);
  const adultFrame = spec.adultFrameKg ?? 0;
  if (!(adultFrame >= 0 && adultFrame < 500)) throw new RangeError(`formBody: adult frame ${adultFrame}.`);
  const energy = M.fatKcalPerKg * spec.fatKg + M.leanKcalPerKg * spec.leanKg;
  sex[slot] = spec.sex;
  agents.column<Float64Array>(C.born.name).data[slot] = sim.state.tick - spec.ageYears * ticksPerYear(sim.config);
  agents.column<Float64Array>(C.leanKg.name).data[slot] = spec.leanKg;
  agents.column<Float64Array>(C.leanBuiltKg.name).data[slot] = spec.leanKg;
  agents.column<Float64Array>(C.gut.name).data[slot] = 0;
  agents.column<Float64Array>(C.chyme.name).data[slot] = 0;
  agents.column<Float64Array>(C.energy.name).data[slot] = energy;
  agents.column<Float64Array>(C.energyIn.name).data[slot] = energy;
  agents.column<Float64Array>(C.energyOut.name).data[slot] = 0;
  agents.column<Float64Array>(C.conditionedTo.name).data[slot] = conditioned;
  agents.column<Float64Array>(C.adultFrameKg.name).data[slot] = adultFrame;
  agents.column<Float64Array>(C.basalWithheld.name).data[slot] = 0;
  agents.column<Float64Array>(C.netPerDay.name).data[slot] = 0;
}

/**
 * Put solid food into an agent's gut: `kcal` of metabolizable energy, which the world has already given
 * up. A young body digests only a share of it (§3.13: none before about 0.3 years, all from 2); the rest
 * passes through and is never counted. Returns the kcal the body took in. Milk goes in through `nurse`.
 */
export function ingest(sim: Sim, slot: number, kcal: number): number {
  const agents = sim.state.agents;
  if (!agents.isAlive(slot)) throw new Error(`ingest: slot ${slot} holds no agent.`);
  if (agents.column<Uint8Array>(C.sex.name).data[slot] === Sex.NONE) {
    throw new Error(`ingest: agent id ${agents.id.data[slot]} has no body.`);
  }
  if (!(kcal >= 0 && Number.isFinite(kcal))) throw new RangeError(`ingest: ${kcal} kcal.`);
  const age = (sim.state.tick - agents.column<Float64Array>(C.born.name).data[slot]) / ticksPerYear(sim.config);
  const digested = solidsAtAge(bodyYears(age, clockFactorOf(sim.config)));
  const taken = digested >= 1 ? kcal : kcal * digested;
  agents.column<Float64Array>(C.gut.name).data[slot] += taken;
  agents.column<Float64Array>(C.energy.name).data[slot] += taken;
  agents.column<Float64Array>(C.energyIn.name).data[slot] += taken;
  return taken;
}

/**
 * Energy (kcal) a body of mass `massKg` carrying `loadKg` spends on moving
 * `movedM` metres in `movingS` seconds and climbing `climbedM` metres, over and
 * above its basal share. Pandolf et al. (1977) for walking, climbing and load;
 * the net cost of running above METABOLISM.runFromMps.
 */
export function motionKcal(massKg: number, loadKg: number, movedM: number, movingS: number, climbedM: number): number {
  const total = massKg + loadKg;
  let joules = 0;
  if (movedM > 0) {
    const speed = movedM / movingS;
    if (speed < M.runFromMps) joules += M.terrainFactor * total * M.walkWattsPerKg * speed * movedM;
    else joules += M.runKcalPerKgKm * total * (movedM / 1000) * JOULES_PER_KCAL;
  }
  if (climbedM > 0) joules += M.climbJoulesPerKgM * M.terrainFactor * total * climbedM;
  return joules / JOULES_PER_KCAL;
}

// ALIBI: a body burns energy to stay alive and more to move and work, stores the surplus as fat
// and lean tissue, draws on them when food runs short, and dies when they run out, whether or not
// it ever meets another body. A body that burns less while its stores run down lasts longer through
// a lean season, alone as much as among others; every mammal studied does it (T-025).
export const metabolism: SystemDef = defineSystem({
  name: 'body.metabolism',
  declare(state: SimState) {
    declareBody(state);
    state.addPart(tally(BODY_PARTS.deaths, DEATH_SLOTS));
    state.addPart(tally(BODY_PARTS.deathAges, M.oldestDeathBinYears + 1));
  },
  create(sim: Sim) {
    const { config, state } = sim;
    const agents = state.agents;
    const secondsPerTick = 86_400 / config.time.ticksPerDay;
    const perYear = ticksPerYear(config);
    const infantClock = clockFactorOf(config);
    const absorbPerTick = (M.absorbKcalPerMinute * secondsPerTick) / 60;
    // The gut's two equal first-order stages (§3.8, T-042), solved exactly over a tick: of food not yet ground,
    // `stay` is still unground at the end of the tick and `handOn` × it is chyme not yet passed; of chyme, `stay`
    // is not yet passed. With no energy waiting, bulk passes at the second stage's share, 1 − stay.
    const stageTicks = secondsPerTick / (M.emptyingMinutes * 60);
    const stay = exp(-stageTicks);
    const handOn = stageTicks * stay;
    // The stomach's bulk, when the pipeline holds body.gut (§4.9.2): it passes with its energy.
    const holdsStomach = agents.hasColumn(STOMACH_COLUMN);
    const ticksPerDay = config.time.ticksPerDay;
    const balanceShare = 1 - exp(-1 / (M.balanceDays * ticksPerDay));
    const withheldShare = 1 - exp(-1 / (M.withheldDays * ticksPerDay));
    const deficitSpan = M.withheldDeficitFull - M.withheldDeficitFrom;
    const ratios = M.effortRatio;
    const dies = deathDoor(sim, 'body.metabolism');
    // The heat of healing and fighting infection, when the pipeline holds body.injury (§3.10).
    const healing = agents.hasColumn(HEAL_COLUMN);
    const rebuilding = agents.hasColumn(REBUILD_COLUMN);
    // Trained muscle, when the pipeline holds body.fitness (§3.11): the frame is built lean mass less it.
    const training = agents.hasColumn(TRAINED_COLUMN);
    // Pregnancy and milk, when the pipeline holds body.reproduction (§3.13).
    const bearing = agents.hasColumn(REPRO_HEAT_COLUMN);
    // The body's own basal rate, when the pipeline holds body.genetics (§3.14).
    const inherited = agents.hasColumn(BASAL_SCALE_COLUMN);

    return () => {
      const tick = state.tick;
      const alive = agents.alive.data;
      const ids = agents.id.data;
      const sex = agents.column<Uint8Array>(C.sex.name).data;
      const born = agents.column<Float64Array>(C.born.name).data;
      const lean = agents.column<Float64Array>(C.leanKg.name).data;
      const leanBuilt = agents.column<Float64Array>(C.leanBuiltKg.name).data;
      const gut = agents.column<Float64Array>(C.gut.name).data;
      const chyme = agents.column<Float64Array>(C.chyme.name).data;
      const stomach = holdsStomach ? agents.column<Float64Array>(STOMACH_COLUMN).data : null;
      const energy = agents.column<Float64Array>(C.energy.name).data;
      const energyOut = agents.column<Float64Array>(C.energyOut.name).data;
      const effort = agents.column<Uint8Array>(C.effort.name).data;
      const moved = agents.column<Float64Array>(C.movedM.name).data;
      const moving = agents.column<Float64Array>(C.movingS.name).data;
      const climbed = agents.column<Float64Array>(C.climbedM.name).data;
      const load = agents.column<Float64Array>(C.loadKg.name).data;
      const shiver = agents.column<Float64Array>(C.shiverW.name).data;
      const heat = agents.column<Float64Array>(C.heatW.name).data;
      const exertion = agents.column<Float64Array>(C.exertion.name).data;
      const heal = healing ? agents.column<Float64Array>(HEAL_COLUMN).data : null;
      const trained = training ? agents.column<Float64Array>(TRAINED_COLUMN).data : null;
      const adultFrame = agents.column<Float64Array>(C.adultFrameKg.name).data;
      const reproW = bearing ? agents.column<Float64Array>(REPRO_HEAT_COLUMN).data : null;
      const gravid = bearing ? agents.column<Float64Array>(GRAVID_COLUMN).data : null;
      const basalScale = inherited ? agents.column<Float64Array>(BASAL_SCALE_COLUMN).data : null;
      const withheld = agents.column<Float64Array>(C.basalWithheld.name).data;
      const owed = rebuilding ? agents.column<Float64Array>(REBUILD_COLUMN).data : null;
      const balance = agents.column<Float64Array>(C.netPerDay.name).data;

      for (let slot = 0; slot < agents.highWater; slot++) {
        if (alive[slot] !== 1) continue;
        const s = sex[slot];
        if (s === Sex.NONE) {
          throw new Error(`body.metabolism: agent id ${ids[slot]} has no body; call formBody right after spawnAgent.`);
        }
        const leanKg = lean[slot];
        const fatKg = fatKgOf(energy[slot], gut[slot], leanKg);
        if (!(fatKg > 0)) throw new Error(`body.metabolism: agent id ${ids[slot]} has ${fatKg} kg of fat.`);
        const mass = leanKg + fatKg;

        // 1. Absorption, in two stages (§3.8, T-042): what is not yet ground is ground, and chyme passes on,
        // at most absorbPerTick. The stomach's bulk passes in the share of the gut's energy that passed, or, with
        // no energy waiting, at the second stage's share (§4.9.2).
        const inGut = gut[slot];
        const ground = chyme[slot] < inGut ? chyme[slot] : inGut;
        const unground = inGut - ground;
        const stillUnground = unground * stay;
        let absorbed = inGut - stillUnground - (ground * stay + unground * handOn);
        if (absorbed > absorbPerTick) absorbed = absorbPerTick;
        if (!(absorbed > 0)) absorbed = 0;
        gut[slot] = inGut - absorbed;
        chyme[slot] = gut[slot] - stillUnground;
        if (stomach !== null && stomach[slot] > 0) {
          const share = inGut > 0 ? absorbed / inGut : 1 - stay;
          stomach[slot] -= stomach[slot] * share;
        }

        // 2. Spending.
        const ratio = ratios[effort[slot]];
        if (ratio === undefined) throw new RangeError(`body.metabolism: agent id ${ids[slot]} has effort ${effort[slot]}.`);
        let movingSeconds = moving[slot];
        const metres = moved[slot];
        const carried = load[slot];
        const shivering = shiver[slot];
        if (!(movingSeconds >= 0 && metres >= 0 && climbed[slot] >= 0 && carried >= 0 && shivering >= 0)) {
          throw new RangeError(`body.metabolism: agent id ${ids[slot]} reports a negative or missing movement.`);
        }
        if (movingSeconds > secondsPerTick) movingSeconds = secondsPerTick;
        if (metres > 0 && movingSeconds === 0) {
          throw new RangeError(`body.metabolism: agent id ${ids[slot]} moved ${metres} m in no time.`);
        }
        const basalPerSecond = basalKcalPerDay(s, bodyYears((tick - born[slot]) / perYear, infantClock), mass) / 86_400;
        // A pregnancy is carried like the body's own mass (§3.13).
        const bulk = gravid ? mass + gravid[slot] : mass;
        let active =
          basalPerSecond * (ratio * (secondsPerTick - movingSeconds) + M.movingRatio * movingSeconds) +
          motionKcal(bulk, carried, metres, movingSeconds, climbed[slot]);
        if (carried > 0) {
          const share = carried / bulk;
          active += (M.loadWattsPerKg * (bulk + carried) * share * share * secondsPerTick) / JOULES_PER_KCAL;
        }
        exertion[slot] = active / (basalPerSecond * secondsPerTick);
        let spent = active + M.thermicShare * absorbed;
        if (heal) {
          const healingW = heal[slot];
          if (!(healingW >= 0)) throw new RangeError(`body.metabolism: agent id ${ids[slot]} reports healing heat ${healingW}.`);
          spent += (healingW * secondsPerTick) / JOULES_PER_KCAL;
          heal[slot] = 0;
        }
        if (reproW) {
          const bearingW = reproW[slot];
          if (!(bearingW >= 0)) throw new RangeError(`body.metabolism: agent id ${ids[slot]} reports the heat of pregnancy or milk ${bearingW}.`);
          spent += (bearingW * secondsPerTick) / JOULES_PER_KCAL;
          reproW[slot] = 0;
        }
        if (basalScale) {
          // The body's basal rate is the Schofield rate × its expressed basal scale (§3.14); exertion
          // stays in multiples of the Schofield rate.
          const scale = basalScale[slot];
          if (!(scale > 0)) throw new Error(`body.metabolism: agent id ${ids[slot]} has no genome; call formGenome right after formBody.`);
          spent += (scale - 1) * basalPerSecond * secondsPerTick;
        }
        // Adaptive thermogenesis (§3.8, T-025): a starving body withholds a share of its own basal rate,
        // whatever it is doing; what work costs above basal, and the exertion fitness reads, are unchanged.
        const ownBasalPerSecond = basalScale ? basalScale[slot] * basalPerSecond : basalPerSecond;
        const kept = withheld[slot];
        if (kept > 0) spent -= kept * ownBasalPerSecond * secondsPerTick;
        heat[slot] = (spent * JOULES_PER_KCAL) / secondsPerTick;
        // Shivering: the heat body.heat asked for (DESIGN.md §3.9).
        spent += (shivering * secondsPerTick) / JOULES_PER_KCAL;
        energy[slot] -= spent;
        energyOut[slot] += spent;

        // 3. Tissues: Forbes's rule splits the net change between fat and lean. Its constant is for
        // a grown body; a body short of its adult frame (growing, or shrunk with age) scales it (§3.12).
        const net = absorbed - spent;
        const newLean = leanKg + leanShiftKg(net, fatKg, forbesKgOf(leanBuilt[slot], trained ? trained[slot] : 0, adultFrame[slot]));
        lean[slot] = newLean;

        // The withheld share follows its target: the larger of the deficit ramp (the balance averaged over
        // about a day, in multiples of the basal rate) and the depletion ramp (lean mass short of built, not
        // counting tissue a wound took that is still to be rebuilt).
        const averaged = balance[slot] + (net * ticksPerDay - balance[slot]) * balanceShare;
        balance[slot] = averaged;
        let deficit = (-averaged / (ownBasalPerSecond * 86_400) - M.withheldDeficitFrom) / deficitSpan;
        deficit = deficit < 0 ? 0 : deficit > 1 ? 1 : deficit;
        let depletion = (1 - (owed ? newLean + owed[slot] : newLean) / leanBuilt[slot]) / M.withheldDepletionFull;
        depletion = depletion < 0 ? 0 : depletion > 1 ? 1 : depletion;
        const target = M.withheldMax * (deficit > depletion ? deficit : depletion);
        withheld[slot] = kept + (target - kept) * withheldShare;

        effort[slot] = Effort.STILL;
        moved[slot] = 0;
        moving[slot] = 0;
        climbed[slot] = 0;
        load[slot] = 0;
        shiver[slot] = 0;

        // 4. Starvation.
        if (newLean < M.starveLeanShare * leanBuilt[slot]) dies(slot, DeathCause.STARVATION);
      }
    };
  },
});
