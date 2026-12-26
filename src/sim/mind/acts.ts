// The solo acts (docs/DESIGN.md §4.9.3): what each act does to the body and the world in a tick. An
// act first walks to its goal if it is out of reach, then works for the time left. What the body did
// is written to metabolism's columns (effort, metres, seconds moving, metres climbed, load), so the
// bodies charge for it in the same tick. Physics decides what an act can do to a thing; the mind's
// knowledge never does. Since 3.6 an act that works on a thing achieves what the body's skill at it
// allows, between a novice's and an expert's, and adds the seconds it worked as practice (§4.12).
// Since side work 10 a portion of food can be gathered into a hand and eaten later (§5.9). Since 4.4b a young
// body suckles at a person, and a small body can be lifted, carried in the arms and set down (§5.15).

import { ticksPerYear } from '../core/clock.ts';
import { cosTurn, sinTurn } from '../core/dmath.ts';
import { STREAM_WORDS, nextFloat } from '../core/rng.ts';
import type { ColumnSpec } from '../core/store.ts';
import type { Sim, SimState } from '../sim.ts';
import { FITNESS_COLUMNS, capacity as capacityFrom, strength as strengthFrom, tiredness } from '../body/fitness.ts';
import { GUT, GUT_COLUMNS, gutRateShare, gutVolumeShare, poison, swallow } from '../body/gut.ts';
import { HEAT_COLUMNS, drink, fullWaterKg } from '../body/heat.ts';
import { INJURY_COLUMNS, exposeGut, meatDose, strikeBody, waterDose } from '../body/injury.ts';
import { LIFECOURSE, bodyYears, capacityAtAge, clockFactorOf, solidsAtAge, strengthAtAge, walkingAtAge } from '../body/lifecourse.ts';
import { BODY_COLUMNS, Effort, METABOLISM, fatKgOf, ingest } from '../body/metabolism.ts';
import { REPRODUCTION, REPRODUCTION_COLUMNS, mate, nurse } from '../body/reproduction.ts';
import { SLEEP, SLEEP_COLUMNS, sleepiness } from '../body/sleep.ts';
import { SkillAct, SkillKind, animalKind, bySkill, createSkillAccess, materialKind, plantKind } from '../body/skills.ts';
import { ANIMAL_STORE, CARCASS_HIDE_LAYER, CARCASS_LAYER, CARCASS_LOAD_LAYER, MOVED_TICK_COLUMN, bitesOf, strikeAnimal } from '../world/animals.ts';
import type { StrikeOutcome } from '../world/animals.ts';
import { sparksAt, rubWood } from '../world/fire.ts';
import {
  FoodMaterial,
  MATERIAL_CONSTANTS,
  Material,
  OBJECT_COLUMNS,
  OBJECT_STORE,
  foodSpecies,
  isFoodMaterial,
  plantFoodMaterial,
  materialById,
  portionLength,
  spawnObject,
  spawnPortion,
  strikeObjects,
  takeStone,
  takeWood,
} from '../world/materials.ts';
import { WATER_PATHOGEN_LAYER } from '../world/pathogens.ts';
import { PLANT_SPECIES, foodLayer } from '../world/plants.ts';
import { TERRAIN_LAYERS, Water } from '../world/terrain.ts';
import { POOL_LAYERS, rainWaterAt } from '../world/pools.ts';
import { ClassKind, classKind, classWhat, cuePayload, touchCue } from './cues.ts';
import { HELD_COLUMN, Motion, PerceptSource, SEEN_COLUMNS, touchClass } from './perception.ts';
import type { Perception } from './perception.ts';
import type { Ledger } from './ledger.ts';
import { HEARD_COLUMNS } from './message.ts';

/**
 * Act kinds (§5.5). 0 is "whatever was done" in an association key (§4.7.5), never an act. Since 4.3 the
 * acts on persons (§5.8): GIVE to TAKE (strike a person is STRIKE), and since 4.3's last act MATE (§5.13);
 * since 5.2 SIGNAL, a bout of voice and gesture at a person (§6.8.1).
 * An association key holds act kinds 0..23 and a node's signature a 32-bit mask of them (§5.13.1).
 */
export const Act = {
  NONE: 0,
  CONSUME: 1,
  APPROACH: 2,
  AVOID: 3,
  EXPLORE: 4,
  REST: 5,
  SLEEP: 6,
  PICK_UP: 7,
  DROP: 8,
  STRIKE: 9,
  MANIPULATE: 10,
  GIVE: 11,
  TAKE: 12,
  TOUCH: 13,
  FOLLOW: 14,
  ATTEND: 15,
  MATE: 16,
  SIGNAL: 17,
} as const;
export const ACT_KINDS = 18;

/**
 * An act's target that is a place, beyond the percept sources (PerceptSource CELL 1, OBJECT 2, ANIMAL 3, AGENT 4):
 * a 400 m square walked to because something was heard of there (§6.8.7). Its cue is the place's, its reference the
 * association key of the thing heard of, its aim the square's centre; reached within `placeReachM`.
 */
export const PLACE_TARGET = 5;
/**
 * An act's target that is the spot where a person was last perceived (§5.18.4): its cue is the person's individual
 * cue, its reference the person's id, its aim the spot. A walk there, done on arrival within `reachM`; it does not
 * follow the person, whose position now is not known.
 */
export const PERSON_PLACE = 6;
if (ACT_KINDS > 24) throw new Error('acts: an association key holds act kinds 0..23 (§5.13.1).');

/** The name of the mind's tally part (`mind.acts`), which acts and memory both write. */
export const ACT_TALLY_PART = 'mind.acts';

/** How an act stands at the end of a tick. */
export const ActEnd = { GOING: 0, DONE: 1, FAILED: 2 } as const;

/** Every number the acts use (§4.9.3) [estimates unless said]. */
export const ACTS = {
  /** Walking and running speeds, m/s, before mobility and tiredness (Hadza walking, from memory). */
  walkMs: 1.2,
  runMs: 3,
  /** Avoid: seconds run at the start, and how far from the thing it keeps, m. Explore: how long it walks, s. */
  avoidRunS: 60,
  avoidM: 300,
  exploreS: 1800,
  /** A thing is reached within this many metres; a cell at its nearest point, this far inside (or off a lake's shore). */
  reachM: 2,
  insideM: 0.5,
  /** A walk to a place heard of (§6.8.7) ends done within this many metres of the place's centre [estimate]. */
  placeReachM: 100,
  /** Walks are checked for lakes every this many metres. */
  shoreStepM: 20,
  /** Eating plants by hand, an expert's kg an hour at a dense stand, by catalogue name; density at which it is half that, kg a hectare. */
  plantKgPerHour: { grass: 0.3, tuber: 0.5, berry: 1.5, nut: 1, greens: 1, bitterRoot: 0.5, nightshade: 1.5, reed: 0.5 } as Readonly<Record<string, number>>,
  /** A novice's share of an expert's rate (§4.12): picked 0.7, stripped 0.5, dug by hand 0.4, opened 0.3. */
  plantNoviceShare: { grass: 0.5, tuber: 0.4, berry: 0.7, nut: 0.3, greens: 0.7, bitterRoot: 0.4, nightshade: 0.7, reed: 0.4 } as Readonly<Record<string, number>>,
  halfRateKgHa: 20,
  /**
   * A held stick digs (§4.15.5): an expert's kg an hour at a dense stand for the species dug from the
   * ground (Hadza women's //ekwa, the mean of 1.23, 2.02 and 2.20 kg an hour, Hawkes, O'Connell & Blurton
   * Jones 1995), a novice's share of it (as by hand), and the least length of wood that digs, m [estimate].
   */
  stickKgPerHour: 1.8,
  stickNoviceShare: 0.4,
  stickLeastM: 0.5,
  /** Time spent finding there is nothing to eat, s. */
  searchS: 300,
  /** Meat: an expert's kg an hour by hand and with a keen edge held, and a novice's share of each (§4.12); the least edge that cuts; kcal a kg; raw digestibility. */
  meatKgPerHourHand: 0.2,
  meatKgPerHourEdge: 2,
  meatNoviceShareHand: 0.7,
  meatNoviceShareEdge: 0.4,
  cuttingEdge: 0.5,
  /**
   * The least skin on a carcass that comes away as a hide, kg, and a hide's thickness, m, and length over width
   * (§2.15, side item 26) [estimates].
   */
  leastHideKg: 0.1,
  hideThicknessM: 0.003,
  hideAspect: 1.5,
  meatKcalPerKg: 1500,
  meatDigestible: 0.9,
  /** Share of raw lean meat that is water (§4.14.2, T-017) [estimate: raw venison about 73%]. */
  meatWaterShare: 0.72,
  /**
   * A portion of food a hand holds without a container, kg, by plant species and for meat (§5.9.2)
   * [estimates, by form]: a cupped handful (about 0.15 L) of small loose things; a bunch of leaves held by the
   * stems; roots gripped, one large or a few together (reed's thinner, less); a piece of meat torn or cut away.
   */
  portionKg: { grass: 0.1, tuber: 2, berry: 0.1, nut: 0.1, greens: 0.4, bitterRoot: 2, nightshade: 0.1, reed: 1 } as Readonly<Record<string, number>>,
  meatPortionKg: 2,
  /**
   * Eating a portion already got out (§5.9.3): chewing and swallowing alone, kg an hour, for every food
   * [estimate: people eat a soft meal at about 30–50 g a minute; raw roots and raw meat take longer].
   */
  chewKgPerHour: 1.5,
  /** Drinking, kg a minute; a sip when not short of water, kg. */
  drinkKgPerMinute: 1,
  sipKg: 0.1,
  /** Most held in all, kg × strength; hands. */
  holdKgPerStrength: 25,
  hands: 2,
  /** Seconds to pick up or drop a thing. */
  handleS: 60,
  /**
   * Striking: blows an act, the hand's speed in a full swing (m/s, 3.3's estimate: no stone held in the fist
   * was measured; boxers' straight punches are about 9), seconds a blow, and the most work a swing gives arm
   * and thing, J × strength (T-028: men's best average strike energy, 311.5 J at the best mass of about
   * 1.3 kg, Sprenger, Siegenthaler, Kneubuehl & Jackowski 2016, Int J Legal Med; heavier things gave less).
   *
   * The full swing (T-030, §5.8.4): the arm turns about the shoulder, `swingArmM` from shoulder to grip
   * [estimate], with its own moment `swingArmKgM2` about the shoulder [estimate: a 4 kg arm with a radius of
   * gyration of 0.32 m]; the work falls to nothing as the turning load the grip holds up (kg × g × the
   * thing's centre of mass beyond the grip) reaches `gripMostNm`, fitted so that 1 m things with their mass
   * in the far quarter strike hardest at about 1.3 kg (Sprenger et al. 2016).
   *
   * A blow on a thing held in the other hand (manipulate, knapping) is controlled, since the other hand holds
   * what is struck: the thing meets it at `knapMs` (T-031: a 600 g hammerstone meets the core at 4.02 m/s for
   * untrained knappers, 2.75 trained, 2.43 experts, Bril, Parry & Dietrich 2015; founders are novices, and
   * choosing how hard to strike is not built), never harder than the full swing of the same thing.
   */
  blows: 5,
  blowMs: 8,
  knapMs: 4,
  blowS: 12,
  blowMostJ: 300,
  swingArmM: 0.65,
  swingArmKgM2: 0.4,
  gripMostNm: 82,
  /** Rubbing wood: an attempt's seconds and watts × strength; the act's work, s. */
  rubS: 120,
  rubW: 40,
  manipulateS: 600,
  /** Precision of a blow or a rub (§2.15–§2.17): a novice's and an expert's (§4.12). */
  precisionNovice: 0.5,
  precisionExpert: 0.9,
  /**
   * Hand work keeps its pace while tiredness is below 1 and falls to this share of it at 1, past the
   * endurance time of moderate work: the 8-hour limit of 33% of maximal aerobic capacity ÷ the 43–48%
   * digging takes (Bernard, after Bernard & Kenney; §4.15.4).
   */
  handsPastEndurance: 0.75,
  /** Eating ends after this much work, s; rest ends below this tiredness. */
  eatMostS: 7200,
  restedBelow: 0.1,
  /**
   * Acts on persons (§5.8) [estimates]: touch keeps the bodies this close, m (inside exposure's 0.5 m of
   * contact, §3.9); follow keeps within this, m; follow and attend lose a person farther than this, m
   * (a person's shape in full light, §4.8); the share of a blow a body standing or moving lets land; the
   * exponent of the contest of grips when taking.
   */
  touchM: 0.4,
  followM: 10,
  lostM: 600,
  blowLandsOnMoving: 0.5,
  gripExponent: 2,
  /**
   * Mating (§5.13.3) [estimates]: seconds of moderate work once both are within `touchM` (intravaginal
   * ejaculation latency, a median of about 5.4 minutes, Waldinger et al. 2005, as remembered).
   */
  mateS: 300,
  /**
   * Suckling (§5.15.1): milk taken, kg a minute [Medela's summary of studies of exclusively breastfed infants,
   * read 2026-12-19: feeds at 1–3 months averaged 106–126 mL over 29–36 minutes, 3.0–4.3 g a minute].
   */
  suckleKgPerMinute: 0.004,
  /**
   * Carrying (§5.15.2): the heaviest person that can be lifted into the arms, kg ["foraging mothers carry their
   * children everywhere from birth to the age of four" (Lee 1972, via Hawkes, O'Connell & Blurton Jones 2018);
   * a forager boy of 4 on §3.12's frame curve with 14% fat weighs 13.6 kg, rounded up].
   */
  carryMostKg: 14,
  /**
   * Voice range, m (§6.8.1, D-119): how far a raised voice is understood outdoors, the distance at which half of
   * isolated words spoken at 65.3 dB(A) at 1 m (ISO 9921's raised effort is 66) were recognised in a rural
   * open field's daytime noise of 41.6 dB(A): 77.8% at 11 m, 35.9% at 33 m (Meyer, Dentel & Meunier 2013),
   * interpolated in level (6 dB a doubling of distance, ISO 9921-1).
   */
  voiceM: 23,
  /**
   * Each act's time limit from its start, hours (§5.8: give, take, touch 1; follow 3; attend 1; §5.13: mate 1;
   * §6.8.1: signal 1, the walk to within voice range and the bout together).
   * Pick up 3 since side work 10, as eating: gathering a portion works for up to 2 hours after a walk (§5.9.2).
   */
  limitHours: [0, 3, 1, 1, 1, 1, 12, 3, 1, 1, 1, 1, 1, 1, 3, 1, 1, 1] as readonly number[],
} as const;
const K = ACTS;

/** Gravity, m/s². */
const G = 9.81;

/**
 * A blow's energy at strength 1, J (§4.9.3, §5.8.4, T-030), with a thing of `kg`, `lengthM` long, of
 * `material`. A full swing (strike) turns the arm about the shoulder: wood is gripped at one end and
 * reaches beyond the hand (a lever), anything else is held in the fist. The thing's moment about the
 * shoulder J = kg × ((r + d)² + L²/12); the swing turns at most at blowMs ÷ r and gives arm and thing at
 * most blowMostJ × (1 − kg × g × d ÷ gripMostNm), shared by their moments; the thing's energy is the
 * lesser. A blow on a thing held in the other hand (`onHeld`: manipulate, knapping) is controlled: ½ × kg ×
 * (knapMs)², never more than the full swing of the same thing (T-031), so a pole too heavy to swing by its end
 * gives none. Exported for watchers (experiments/P4-strike, experiments/P4-knapping).
 */
export function blowEnergyJ(kg: number, lengthM: number, material: number, onHeld: boolean): number {
  if (!(kg > 0)) return 0;
  if (onHeld) {
    const e = 0.5 * kg * K.knapMs * K.knapMs;
    const full = blowEnergyJ(kg, lengthM, material, false);
    return e < full ? e : full;
  }
  const r = K.swingArmM;
  const lever = material === Material.WOOD && lengthM > 0;
  const d = lever ? 0.5 * lengthM : 0;
  const L = lever ? lengthM : 0;
  const reach = (r + d) * (r + d) + (L * L) / 12;
  const j = kg * reach;
  // ½ J (v ÷ r)², written so that a thing in the fist (reach = r²) gives ½ × kg × v² to the bit, as before.
  const bySpeed = 0.5 * kg * K.blowMs * K.blowMs * (reach / (r * r));
  const hold = 1 - (kg * G * d) / K.gripMostNm;
  const byWork = hold > 0 ? (K.blowMostJ * hold * j) / (K.swingArmKgM2 + j) : 0;
  return bySpeed < byWork ? bySpeed : byWork;
}

/** What an agent is doing (§4.9.3): body state, not anything it learned. */
export const ACT_COLUMNS = {
  actKind: { name: 'actKind', dtype: 'u8', category: 'body' },
  actEnd: { name: 'actEnd', dtype: 'u8', category: 'body' },
  /** The target's cue (§4.7.3), what it refers to (PerceptSource and a cell, object, group or agent), and the goal. */
  actCue: { name: 'actCue', dtype: 'u32', category: 'body' },
  actSource: { name: 'actSource', dtype: 'u8', category: 'body' },
  actRef: { name: 'actRef', dtype: 'f64', category: 'body' },
  actX: { name: 'actX', dtype: 'f64', category: 'body' },
  actY: { name: 'actY', dtype: 'f64', category: 'body' },
  /** The tick it began, seconds of work done, and what it got (kg eaten or drunk, things picked up). */
  actStart: { name: 'actStart', dtype: 'f64', category: 'body' },
  actWorkS: { name: 'actWorkS', dtype: 'f64', category: 'body' },
  actGot: { name: 'actGot', dtype: 'f64', category: 'body' },
  /** The drive channels as the act began (§4.7.2's interrupts; 3.4's learning). */
  actDrives: { name: 'actDrives', dtype: 'f32', category: 'body', width: 8 },
  /** Ids of the objects in the two hands; 0 for an empty hand. */
  held: { name: HELD_COLUMN, dtype: 'u32', category: 'body', width: 2 },
  /** For an act on a person (§5.8): give's index among the things held (as `heldBy` lists them), take's hand of the person. */
  actHand: { name: 'actHand', dtype: 'u8', category: 'body' },
  /** What the hands held as the act began, as touch cues (§4.16.2); 0 for none. */
  actTouch: { name: 'actTouch', dtype: 'u32', category: 'body', width: 2 },
  /** The id of the portion an act of gathering puts what it gets into (§5.9.2); 0 until it gets anything. */
  actPortion: { name: 'actPortion', dtype: 'u32', category: 'body' },
  /** Metres walked in the agent's last tick: animals notice a body that moves (§2.17). */
  movedTickM: { name: MOVED_TICK_COLUMN, dtype: 'f64', category: 'body' },
  /** The id of the person this body carries in its arms, and of the body carrying it; 0 for none (§5.15.2). */
  carrying: { name: 'carrying', dtype: 'u32', category: 'body' },
  carriedBy: { name: 'carriedBy', dtype: 'u32', category: 'body' },
} as const satisfies Record<string, ColumnSpec>;
const C = ACT_COLUMNS;
const B = BODY_COLUMNS;

/**
 * Running tallies of what acts did, by index (`mind.acts`). Read them by name: since 4.3's last act made 17
 * act kinds, every index from DONE on moved by 1, 2 or 3 (§5.13.6), and since 5.2's signal (18 kinds) by 1,
 * 2 or 3 again (§6.8.1).
 */
export const ActTally = {
  /** Acts begun, done and failed, by kind: 0..17, 18..35, 36..53. */
  BEGUN: 0,
  DONE: 18,
  FAILED: 36,
  /** Kg of each plant species eaten: 54..61. */
  PLANT_KG: 54,
  MEAT_KG: 62,
  WATER_KG: 63,
  KCAL: 64,
  DECISIONS: 65,
  AWAKE_TICKS: 66,
  INTERRUPTS: 67,
  POISON_UNITS: 68,
  PIECES: 69,
  EMBERS: 70,
  FIRES_LIT: 71,
  /** Blows landed on animals, and animals killed by them (§2.17). */
  BLOWS_ON_ANIMALS: 72,
  ANIMALS_KILLED: 73,
  /** Hidden-cause nodes posited and strengthened, and unexplained residuals that were salient (§4.11). */
  NODES_POSITED: 74,
  NODES_STRENGTHENED: 75,
  RESIDUALS_SALIENT: 76,
  /** Kg of plant food dug with a held stick (§4.15.5), and sleeps a body could not refuse (§4.15.6). */
  STICK_KG: 77,
  SLEEPS_UNREFUSED: 78,
  /** Acts on persons (§5.8): things given, contests of grip won and lost, blows landed on persons. */
  GIVEN: 79,
  TAKES_WON: 80,
  TAKES_LOST: 81,
  BLOWS_ON_PERSONS: 82,
  /** Food that can be held (§5.9): portions made, kg gathered into them, kg eaten from them. */
  PORTIONS: 83,
  PORTION_KG: 84,
  PORTION_EATEN_KG: 85,
  /** Copying (§5.11): looks ending an attend that added practice, and the seconds of practice they added. */
  WATCHES: 86,
  WATCH_PRACTICE_S: 87,
  /** Mating (§5.13): pairs that mated (each pair once; each body's act also counts as done). */
  MATINGS: 88,
  /** Watching (§5.14): injuries seen to appear that moved a predicted pain, and pulls set. */
  WATCH_PAINS: 89,
  WATCH_PULLS: 90,
  /** Suckling and carrying (§5.15): kg of milk taken by suckling, persons lifted and persons set down. */
  MILK_KG: 91,
  PERSONS_LIFTED: 92,
  PERSONS_SET_DOWN: 93,
  /**
   * Signals (§6.8): ticks a body stood signalling within voice range of the person it addressed; bodies that took a
   * message in (each body each bout once), of them the person addressed (the bout done); tokens coined; slots said,
   * slots said by pointing, slots said by token.
   */
  SIGNAL_TICKS: 94,
  MESSAGES_TAKEN_IN: 95,
  MESSAGES_DELIVERED: 96,
  TOKENS_COINED: 97,
  SLOTS_SAID: 98,
  SLOTS_POINTED: 99,
  SLOTS_TOKEN: 100,
  /**
   * Decoding (§6.8.6, 5.3): messages decoded at a listener's look; pointings heard, and of them those the look
   * perceived (each gave a cue); mimes heard, and of them those seen (the look named the speaker); tokens heard (each
   * learned from), of them those heard with their slot's pointing decoded (grounded), and those read to a meaning.
   */
  MESSAGES_DECODED: 101,
  POINTINGS_HEARD: 102,
  POINTINGS_DECODED: 103,
  MIMES_HEARD: 104,
  MIMES_DECODED: 105,
  TOKENS_HEARD: 106,
  TOKENS_GROUNDED: 107,
  TOKENS_READ: 108,
  /**
   * Transmission (§6.8.7–§6.8.9, 5.4): things heard of entered in place memory (new), told again (already held as
   * heard), and left out for want of room (the place's things all found by the agent itself); things heard of offered
   * by "go there", walks begun to one, and walks done whose look found the thing (hits), did not (misses), or walks
   * failed (removed, uncounted); signal candidates given disclosure's term (each candidate once).
   */
  HEARD_ENTERED: 109,
  HEARD_RETOLD: 110,
  HEARD_NO_ROOM: 111,
  HEARD_OFFERED: 112,
  HEARD_GONE: 113,
  HEARD_HITS: 114,
  HEARD_MISSES: 115,
  HEARD_FAILED: 116,
  DISCLOSED: 117,
  /**
   * Where a person was last seen (§5.18, 4.4l): persons offered from memory (each candidate once), walks begun to a
   * person's spot, and walks done whose look named the person (found), did not (missed), or failed; a spot missed or
   * failed is forgotten.
   */
  PERSON_OFFERED: 118,
  PERSON_GONE: 119,
  PERSON_FOUND: 120,
  PERSON_MISSED: 121,
  PERSON_FAILED: 122,
  /** Hides from carcasses (§2.15, side item 26): hides cut away by an edge that cut meat, and their kg. */
  HIDES_CUT: 123,
  HIDE_KG: 124,
  LENGTH: 125,
} as const;
if (ActTally.DONE !== ACT_KINDS || ActTally.FAILED !== 2 * ACT_KINDS || ActTally.PLANT_KG !== 3 * ACT_KINDS) {
  throw new Error('acts: the tally holds begun, done and failed for each act kind.');
}

export function declareActs(state: SimState): void {
  for (const spec of Object.values(C)) state.agents.ensureColumn(spec);
  // The skin an edge cuts away with meat (§2.15), so a pipeline without animals still holds the layer.
  state.world.ensureLayer(CARCASS_HIDE_LAYER, 'f32');
}

export interface Acts {
  /** Fetch columns and layers afresh: once a tick, before any act runs. */
  refresh(): void;
  /**
   * Begin an act for agent `slot` aimed at a percept (or none), with the drives as they are now; `hand` is
   * for an act on a person (§5.8): give's index among the things held as `heldBy` lists them, take's hand of
   * the person; 0 otherwise.
   */
  begin(slot: number, kind: number, cueId: number, source: number, ref: number, x: number, y: number, drives: Float64Array, offset: number, hand?: number): void;
  /** Run agent `slot`'s act for one tick. */
  run(slot: number): void;
  /** Ticks an act of this kind may last. */
  limitTicks(kind: number): number;
  /** End agent `slot`'s act as `how` (ActEnd), counted in the tally: a signal taken in, or out of time (§6.8.4). */
  endAct(slot: number, how: number): void;
  /** Ids of the objects agent `slot` holds, alive and still its own; writes up to two into `out`, returns how many. */
  heldBy(slot: number, out: Float64Array): number;
  /** What agent `slot`'s hands hold, as touch cues (§4.16.1), one for each class held; writes into `out`, returns how many. */
  touchOf(slot: number, out: Uint32Array): number;
  /** The id of the person agent `slot` carries, and of the body carrying it; 0 for none (§5.15.2). */
  carryingOf(slot: number): number;
  carriedByOf(slot: number): number;
  /**
   * Once a tick, before anyone decides: undo carrying whose other body is gone (dead) or no longer holds it,
   * so a dead carrier's burden is set down and a carrier holds no dead body (§5.15.2 item 5).
   */
  settleCarrying(): void;
}

function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

/**
 * The acts of the mind system. `ledger`, when given, is told of every give and every blow on a person as it
 * lands (§5.10.7); without it nothing is recorded, and the acts do the same. `hides` false is the null model of
 * hides from carcasses (§2.15, side item 26): an edge that cuts meat cuts no skin away.
 */
export function createActs(sim: Sim, perception: Perception, tally: Float64Array, ledger: Ledger | null = null, hides = true): Acts {
  const { config, state } = sim;
  const { widthCells: W, heightCells: H, cellSizeM: cs } = config.world;
  const world = state.world;
  const agents = state.agents;
  const objects = state.store(OBJECT_STORE);
  const animals = state.store(ANIMAL_STORE);
  const dt = 86_400 / config.time.ticksPerDay;
  const ticksPerHour = config.time.ticksPerDay / 24;
  const perYear = ticksPerYear(config);
  const infantClock = clockFactorOf(config);
  const widthM = W * cs;
  const heightM = H * cs;
  const hectares = (cs * cs) / 10_000;
  /** An adult's full gut, kcal (§4.9.1): six hours of absorption; a young body's is on its own scale (§3.13.2). */
  const fullGutKcal = METABOLISM.absorbKcalPerMinute * 60 * 6;

  const plantRate = PLANT_SPECIES.map((sp) => {
    const r = K.plantKgPerHour[sp.name];
    if (r === undefined) throw new Error(`Acts: no eating rate for the plant species "${sp.name}".`);
    return r;
  });
  const plantNovice = PLANT_SPECIES.map((sp, i) => {
    const share = K.plantNoviceShare[sp.name];
    if (share === undefined) throw new Error(`Acts: no novice's share for the plant species "${sp.name}".`);
    return plantRate[i] * share;
  });
  // Species whose food is a stock in the ground are dug, so a stick digs them (§4.15.5).
  const plantDug = PLANT_SPECIES.map((sp) => sp.food.kind === 'stock');
  // What a hand holds of each species' food (§5.9.2).
  const portionMost = PLANT_SPECIES.map((sp) => {
    const kg = K.portionKg[sp.name];
    if (kg === undefined) throw new Error(`Acts: no portion for the plant species "${sp.name}".`);
    return kg;
  });

  // Skills (§4.12): read once a tick by a working act, practised by the seconds it worked.
  const skills = createSkillAccess(sim);
  function precisionOf(slot: number, act: number, kind: number): number {
    return bySkill(K.precisionNovice, K.precisionExpert, skills.level(slot, act, kind));
  }

  // Layers: fixed for the run once the world exists; read lazily (create runs before world setup, §1.5).
  let elevation: Float32Array | null = null;
  let waterKind: Uint8Array | null = null;
  let food: Float32Array[] = [];
  let carcass: Float32Array | null = null;
  let carcassLoad: Float32Array | null = null;
  let carcassHide: Float32Array | null = null;
  let pathogen: Float32Array | null = null;
  // Water that comes with rain (§2.18), when the world has it.
  let pool: Float32Array | null = null;
  let running: Uint8Array | null = null;
  function layers(): void {
    if (elevation) return;
    if (world.layerNames().includes(POOL_LAYERS.pool)) {
      pool = world.layer<Float32Array>(POOL_LAYERS.pool);
      running = world.layer<Uint8Array>(POOL_LAYERS.running);
    }
    elevation = world.layer<Float32Array>(TERRAIN_LAYERS.elevation);
    waterKind = world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
    food = PLANT_SPECIES.map((sp) => world.layer<Float32Array>(foodLayer(sp)));
    carcass = world.layer<Float32Array>(CARCASS_LAYER);
    carcassLoad = world.layer<Float32Array>(CARCASS_LOAD_LAYER);
    carcassHide = world.layer<Float32Array>(CARCASS_HIDE_LAYER);
    pathogen = world.layer<Float32Array>(WATER_PATHOGEN_LAYER);
  }

  const f = (name: string) => agents.column<Float64Array>(name).data;
  let ax = f('x');
  let ay = f('y');
  let ids = agents.id.data;
  let rng = agents.column<Uint32Array>('rng').data;
  let kind = agents.column<Uint8Array>(C.actKind.name).data;
  let end = agents.column<Uint8Array>(C.actEnd.name).data;
  let cueOf = agents.column<Uint32Array>(C.actCue.name).data;
  let sourceOf = agents.column<Uint8Array>(C.actSource.name).data;
  let refOf = f(C.actRef.name);
  let gx = f(C.actX.name);
  let gy = f(C.actY.name);
  let started = f(C.actStart.name);
  let workS = f(C.actWorkS.name);
  let got = f(C.actGot.name);
  let drivesAt = agents.column<Float32Array>(C.actDrives.name).data;
  let held = agents.column<Uint32Array>(C.held.name).data;
  let handOf = agents.column<Uint8Array>(C.actHand.name).data;
  let touchAt = agents.column<Uint32Array>(C.actTouch.name).data;
  let portionOf = agents.column<Uint32Array>(C.actPortion.name).data;
  let movedTick = f(C.movedTickM.name);
  let carrying = agents.column<Uint32Array>(C.carrying.name).data;
  let carriedBy = agents.column<Uint32Array>(C.carriedBy.name).data;
  let seenMotion = agents.column<Uint8Array>(SEEN_COLUMNS.seenMotion.name).data;
  let seenAct = agents.column<Uint8Array>(SEEN_COLUMNS.seenAct.name).data;
  let seenCue = agents.column<Uint32Array>(SEEN_COLUMNS.seenCue.name).data;
  let seenWho = agents.column<Uint32Array>(SEEN_COLUMNS.seenWho.name).data;
  let effort = agents.column<Uint8Array>(B.effort.name).data;
  // What a listener took in (§6.8.4), when the pipeline holds it: attend reads it to end done.
  const hears = () => agents.hasColumn(HEARD_COLUMNS.heardN.name);
  let heardN: Uint8Array | null = hears() ? agents.column<Uint8Array>(HEARD_COLUMNS.heardN.name).data : null;
  let heardTick: Float64Array | null = hears() ? f(HEARD_COLUMNS.heardTick.name) : null;
  let heardFrom: Uint32Array | null = hears() ? agents.column<Uint32Array>(HEARD_COLUMNS.heardFrom.name).data : null;
  let moved = f(B.movedM.name);
  let moving = f(B.movingS.name);
  let climbed = f(B.climbedM.name);
  let load = f(B.loadKg.name);
  let born = f(B.born.name);
  let lean = f(B.leanKg.name);
  let energy = f(B.energy.name);
  let gut = f(B.gut.name);
  let water = f(HEAT_COLUMNS.water.name);
  let core = f(HEAT_COLUMNS.coreC.name);
  let stomach = f(GUT_COLUMNS.stomachKg.name);
  let mobility = f(INJURY_COLUMNS.mobility.name);
  let armUse = f(INJURY_COLUMNS.armUse.name);
  let strain = f(INJURY_COLUMNS.strain.name);
  let fitness = f(FITNESS_COLUMNS.fitness.name);
  let fatigue = f(FITNESS_COLUMNS.fatigue.name);
  let acute = f(FITNESS_COLUMNS.acuteLoad.name);
  let pressure = f(SLEEP_COLUMNS.sleepPressure.name);

  // Objects' columns, fetched when used (the store grows as pieces break off).
  const objF32 = (name: string) => objects.column<Float32Array>(name).data;
  const objF64 = (name: string) => objects.column<Float64Array>(name).data;
  const objHolder = () => objects.column<Uint32Array>('holder').data;

  function cellOf(x: number, y: number): number {
    let i = Math.floor(x / cs);
    let j = Math.floor(y / cs);
    i = i < 0 ? 0 : i >= W ? W - 1 : i;
    j = j < 0 ? 0 : j >= H ? H - 1 : j;
    return j * W + i;
  }

  function isLake(x: number, y: number): boolean {
    return (waterKind as Uint8Array)[cellOf(x, y)] === Water.LAKE;
  }

  /** Age in years, and whether the body systems have seen this body yet (they set core temperature). */
  function ageOf(slot: number): number {
    return (state.tick - born[slot]) / perYear;
  }

  function tiredOf(slot: number): number {
    return tiredness(acute[slot], capacityFrom(fitness[slot], fatigue[slot]) * capacityAtAge(ageOf(slot)));
  }

  // Wounds animals dealt this tick (§2.17): a body in jaws or under horns does not walk this tick.
  const bites = bitesOf(state);
  const strikeOut: StrikeOutcome = { landed: 0, killed: false, cell: -1, away: false };

  /** Share of walking speed: mobility (injury, youth) and tiredness. */
  function legsOf(slot: number): number {
    if (bites !== null && bites.n > 0 && bites.holds(ids[slot])) return 0;
    // A body carried in another's arms walks nowhere itself (§5.15.2).
    if (carriedBy[slot] !== 0) return 0;
    const walking = walkingAtAge(bodyYears(ageOf(slot), infantClock));
    const m = core[slot] === 0 ? walking : mobility[slot] * walking;
    return m * (1 - 0.5 * tiredOf(slot));
  }

  /** Share of hand work: arm use, and the pace past the endurance time of the work (§4.15.4). */
  function handsOf(slot: number): number {
    const a = core[slot] === 0 ? 1 : armUse[slot];
    return tiredOf(slot) >= 1 ? a * K.handsPastEndurance : a;
  }

  /**
   * Share of its rates at which a body eats or gathers solid food: the share of solid food a body of its body
   * age digests (§3.13; T-033): none to 0.3 body years, all from 2. A newborn cannot bite, chew or dig.
   */
  function mouthOf(slot: number): number {
    return solidsAtAge(bodyYears(ageOf(slot), infantClock));
  }

  function strengthNow(slot: number): number {
    return strengthFrom(lean[slot], strain[slot]) * strengthAtAge(ageOf(slot));
  }

  /** A blow's energy with the object in slot `o` (§4.9.3, §5.8.4): `blowEnergyJ` × strength (T-028, T-030). */
  function blowJ(slot: number, o: number, onHeld: boolean): number {
    return blowEnergyJ(objF32('mass')[o], objF32('length')[o], objects.column<Uint8Array>('material').data[o], onHeld) * strengthNow(slot);
  }

  function heldBy(slot: number, out: Float64Array): number {
    const id = ids[slot];
    const holder = objHolder();
    let n = 0;
    for (let h = 0; h < K.hands; h++) {
      const oid = held[slot * K.hands + h];
      if (oid === 0) continue;
      const o = objects.slotOf(oid);
      if (o < 0 || holder[o] !== id) {
        held[slot * K.hands + h] = 0;
        continue;
      }
      out[n++] = oid;
    }
    return n;
  }
  const heldScratch = new Float64Array(2);

  function touchOf(slot: number, out: Uint32Array): number {
    const n = heldBy(slot, heldScratch);
    const material = objects.column<Uint8Array>('material').data;
    const edge = objF32('edge');
    const length = objF32('length');
    let m = 0;
    for (let h = 0; h < n; h++) {
      const o = objects.slotOf(heldScratch[h]);
      const c = touchClass(material[o], edge[o], length[o]);
      if (c < 0) continue;
      const t = touchCue(c);
      if (m > 0 && out[0] === t) continue;
      out[m++] = t;
    }
    return m;
  }
  const touchScratch = new Uint32Array(2);

  function heldMass(slot: number): number {
    const n = heldBy(slot, heldScratch);
    const mass = objF32('mass');
    let kg = 0;
    for (let h = 0; h < n; h++) kg += mass[objects.slotOf(heldScratch[h])];
    return kg;
  }

  /** A body's mass, kg: lean and fat, as a look sees it (§5.7.1). */
  function massOf(t: number): number {
    const fat = fatKgOf(energy[t], gut[t], lean[t]);
    return lean[t] + (fat > 0 ? fat : 0);
  }

  /** Agent `slot`'s gut volume share (§3.13.2): 1 for an adult, its mass's share of an adult's for a young body. */
  function gutVolumeOf(slot: number): number {
    const age = ageOf(slot);
    return age >= GUT.adultFromYears ? 1 : gutVolumeShare(age, massOf(slot));
  }

  /** The slot of the person agent `slot` carries, or -1 (§5.15.2). */
  function carriedSlot(slot: number): number {
    const id = carrying[slot];
    return id === 0 ? -1 : agents.slotOf(id);
  }

  /** What agent `slot` bears in its hands and arms, kg: the things it holds and the person it carries (§5.15.2). */
  function bearing(slot: number): number {
    const c = carriedSlot(slot);
    return c < 0 ? heldMass(slot) : heldMass(slot) + massOf(c);
  }

  /** Move what agent `slot`'s hands hold to where it stands. */
  function moveHeld(slot: number): void {
    const n = heldBy(slot, heldScratch);
    if (n === 0) return;
    const ox = objF64('x');
    const oy = objF64('y');
    for (let h = 0; h < n; h++) {
      const o = objects.slotOf(heldScratch[h]);
      ox[o] = ax[slot];
      oy[o] = ay[slot];
    }
  }

  /** Move what the agent holds, and the person it carries with what that one holds, to where it stands. */
  function carryHeld(slot: number): void {
    moveHeld(slot);
    const c = carriedSlot(slot);
    if (c >= 0) {
      ax[c] = ax[slot];
      ay[c] = ay[slot];
      moveHeld(c);
    }
  }

  // ---- walking

  let blocked = false;
  // Seconds walked and run in the current tick, for what the body is seen doing (§5.7.2).
  let walkedS = 0;
  let ranS = 0;
  /**
   * Walk agent `slot` toward (tx, ty) for at most `seconds`, running for the first `runS` of them.
   * Returns the seconds used; sets `blocked` when a lake's shore stopped it.
   */
  function walk(slot: number, tx: number, ty: number, seconds: number, runS: number): number {
    blocked = false;
    const legs = legsOf(slot);
    if (!(legs > 0.01)) {
      blocked = true;
      return 0;
    }
    const x0 = ax[slot];
    const y0 = ay[slot];
    const dx = tx - x0;
    const dy = ty - y0;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist === 0) return 0;
    const run = runS > 0 ? (runS < seconds ? runS : seconds) : 0;
    let reach = K.runMs * legs * run + K.walkMs * legs * (seconds - run);
    if (reach > dist) reach = dist;
    // Stop at a lake's shore: the last sample before the first one in a lake.
    const ux = dx / dist;
    const uy = dy / dist;
    let go = reach;
    for (let s = K.shoreStepM; ; s += K.shoreStepM) {
      const at = s < reach ? s : reach;
      if (isLake(x0 + ux * at, y0 + uy * at)) {
        go = at - K.shoreStepM > 0 ? at - K.shoreStepM : 0;
        blocked = true;
        break;
      }
      if (at >= reach) break;
    }
    if (go <= 0) return 0;
    const x1 = clamp(x0 + ux * go, 0.01, widthM - 0.01);
    const y1 = clamp(y0 + uy * go, 0.01, heightM - 0.01);
    const runDist = K.runMs * legs * run;
    const used = go <= runDist ? go / (K.runMs * legs) : run + (go - runDist) / (K.walkMs * legs);
    const elev = elevation as Float32Array;
    const rise = elev[cellOf(x1, y1)] - elev[cellOf(x0, y0)];
    ax[slot] = x1;
    ay[slot] = y1;
    walkedS += used;
    if (run > 0) ranS += used < run ? used : run;
    moved[slot] += go;
    movedTick[slot] += go;
    moving[slot] += used;
    if (rise > 0) climbed[slot] += rise;
    carryHeld(slot);
    return used;
  }

  /** Where to stand to reach cell `k` from (x, y): just inside it, or just off a lake's shore. */
  function aimAtCell(k: number, x: number, y: number, out: Float64Array): void {
    const i = k % W;
    const j = (k - i) / W;
    const lake = (waterKind as Uint8Array)[k] === Water.LAKE;
    const x0 = i * cs;
    const y0 = j * cs;
    let px = clamp(x, x0, x0 + cs);
    let py = clamp(y, y0, y0 + cs);
    if (lake) {
      // Just outside, toward the agent.
      if (x < x0) px = x0 - K.insideM;
      else if (x > x0 + cs) px = x0 + cs + K.insideM;
      if (y < y0) py = y0 - K.insideM;
      else if (y > y0 + cs) py = y0 + cs + K.insideM;
    } else {
      px = clamp(px, x0 + K.insideM, x0 + cs - K.insideM);
      py = clamp(py, y0 + K.insideM, y0 + cs - K.insideM);
    }
    out[0] = clamp(px, 0.01, widthM - 0.01);
    out[1] = clamp(py, 0.01, heightM - 0.01);
  }
  const aim = new Float64Array(2);

  /** The target's position now, into `aim`; false if it is gone. */
  function targetNow(slot: number): boolean {
    const src = sourceOf[slot];
    const ref = refOf[slot];
    if (src === PerceptSource.ANIMAL) {
      const g = animals.slotOf(ref);
      if (g < 0) return false;
      aim[0] = animals.column<Float64Array>('x').data[g];
      aim[1] = animals.column<Float64Array>('y').data[g];
      return true;
    }
    if (src === PerceptSource.AGENT) {
      const a = agents.slotOf(ref);
      if (a < 0) return false;
      aim[0] = ax[a];
      aim[1] = ay[a];
      return true;
    }
    if (src === PerceptSource.OBJECT) {
      const o = objects.slotOf(ref);
      if (o < 0) return false;
      aim[0] = objF64('x')[o];
      aim[1] = objF64('y')[o];
      return true;
    }
    aim[0] = gx[slot];
    aim[1] = gy[slot];
    return true;
  }

  /** Is agent `slot` where it can work on its target? */
  function reached(slot: number): boolean {
    const dx = aim[0] - ax[slot];
    const dy = aim[1] - ay[slot];
    const d2 = dx * dx + dy * dy;
    if (sourceOf[slot] === PerceptSource.CELL) {
      const k = refOf[slot];
      if ((waterKind as Uint8Array)[k] !== Water.LAKE && cellOf(ax[slot], ay[slot]) === k) return true;
      return d2 <= 1;
    }
    if (sourceOf[slot] === PLACE_TARGET) return d2 <= K.placeReachM * K.placeReachM;
    return d2 <= K.reachM * K.reachM;
  }

  // ---- work

  let workEffort: number = Effort.STILL;
  let workUsed = 0;
  /** An approach ended the tick by what it approached (§5.7.1). */
  let byTarget = false;

  function finish(slot: number, how: number): void {
    end[slot] = how;
    tally[(how === ActEnd.DONE ? ActTally.DONE : ActTally.FAILED) + kind[slot]] += 1;
  }

  /** Set by `plantKgPerHourNow`: whether a held stick dug. */
  let stickUsed = false;

  /**
   * Kg an hour agent `slot` gets of plant species `s` from a cell holding `stock` kg of its food: by hand or
   * with a stick, by skill, density, arm use and tiredness (§4.9.3, §4.12, §4.15). Sets `stickUsed`.
   */
  function plantKgPerHourNow(slot: number, s: number, stock: number): number {
    const density = stock / hectares;
    const level = skills.level(slot, SkillAct.CONSUME, plantKind(s));
    stickUsed = plantDug[s] && holdsStick(slot);
    const perHour = stickUsed ? bySkill(K.stickKgPerHour * K.stickNoviceShare, K.stickKgPerHour, level) : bySkill(plantNovice[s], plantRate[s], level);
    return (perHour * density) / (density + K.halfRateKgHa) * handsOf(slot) * mouthOf(slot);
  }

  /** Set by `meatKgPerHourNow`: whether a keen edge held cut the meat. */
  let edgeUsed = false;

  /** Kg an hour agent `slot` gets of carcass meat: by hand, or faster with a keen edge held, by skill (§4.9.3, §4.12). */
  function meatKgPerHourNow(slot: number): number {
    // A keen edge held cuts meat away; hands alone tear it slowly.
    const n = heldBy(slot, heldScratch);
    let edged = false;
    const edge = objF32('edge');
    for (let h = 0; h < n; h++) if (edge[objects.slotOf(heldScratch[h])] >= K.cuttingEdge) edged = true;
    edgeUsed = edged;
    const expert = edged ? K.meatKgPerHourEdge : K.meatKgPerHourHand;
    const novice = expert * (edged ? K.meatNoviceShareEdge : K.meatNoviceShareHand);
    return bySkill(novice, expert, skills.level(slot, SkillAct.CONSUME, SkillKind.CARCASS)) * handsOf(slot) * mouthOf(slot);
  }

  function eatPlant(slot: number, seconds: number): void {
    const k = refOf[slot];
    const s = classWhat(cuePayload(cueOf[slot]));
    const sp = PLANT_SPECIES[s];
    const layer = food[s];
    const stock = layer[k];
    const skillKind = plantKind(s);
    const rate = plantKgPerHourNow(slot, s, stock);
    const stick = stickUsed;
    workEffort = plantDug[s] ? Effort.MODERATE : Effort.LIGHT;
    if (!(stock > 0.001) || !(rate > 0)) {
      workUsed = seconds < K.searchS ? seconds : K.searchS;
      finish(slot, workS[slot] === 0 ? ActEnd.FAILED : ActEnd.DONE);
      return;
    }
    const kcalPerKg = sp.kcalPerKg * sp.rawDigestible;
    const v = gutVolumeOf(slot);
    const room = GUT.stomachMostKg * v - stomach[slot];
    const toFill = (fullGutKcal * gutRateShare(v) - gut[slot]) / kcalPerKg;
    let kg = (rate * seconds) / 3600;
    let full = false;
    if (kg >= stock) kg = stock;
    if (kg >= room) {
      kg = room > 0 ? room : 0;
      full = true;
    }
    if (kg >= toFill) {
      kg = toFill > 0 ? toFill : 0;
      full = true;
    }
    if (kg > 0) {
      tally[ActTally.KCAL] += ingest(sim, slot, kg * kcalPerKg);
      swallow(sim, slot, kg);
      // The food's own water goes into the body as it is swallowed (§4.14.2).
      if (sp.waterShare > 0) drink(sim, slot, kg * sp.waterShare);
      if (sp.toxin !== null) {
        const units = kg * sp.toxin.dosePerKg;
        poison(sim, slot, units, sp.toxin.delayHours);
        tally[ActTally.POISON_UNITS] += units;
      }
      layer[k] = stock - kg;
      perception.invalidate(k);
      tally[ActTally.PLANT_KG + s] += kg;
      if (stick) tally[ActTally.STICK_KG] += kg;
      got[slot] += kg;
    }
    workUsed = (kg / rate) * 3600;
    if (kg > 0) skills.add(slot, SkillAct.CONSUME, skillKind, workUsed);
    if (full || layer[k] <= 0.001 || workS[slot] + workUsed >= K.eatMostS) finish(slot, ActEnd.DONE);
  }

  /** Does agent `slot` hold a piece of wood long enough to dig with (§4.15.5)? */
  function holdsStick(slot: number): boolean {
    const n = heldBy(slot, heldScratch);
    if (n === 0) return false;
    const material = objects.column<Uint8Array>('material').data;
    const length = objF32('length');
    for (let h = 0; h < n; h++) {
      const o = objects.slotOf(heldScratch[h]);
      if (material[o] === Material.WOOD && length[o] >= K.stickLeastM) return true;
    }
    return false;
  }

  const hideDensity = materialById(Material.HIDE).densityKgM3;

  // ALIBI: an animal's skin is a sheet of tissue laid over its meat; an edge that cuts the meat away cuts through the
  // skin and frees it, and what is freed is matter like any other piece. It would come off a carcass that a forager
  // alone in the world cut meat from (§2.15, side item 26).
  /**
   * Agent `slot` has just taken meat from the carcass in cell `k`: if a keen edge held cut it, the skin on the
   * carcass comes away with it, as one hide lying where the body stands, held by no one. Its time is inside the
   * rate meat is cut at (§2.15).
   */
  function cutHide(slot: number, k: number): void {
    if (!hides || !edgeUsed) return;
    const skin = carcassHide as Float32Array;
    const kg = skin[k];
    if (!(kg >= K.leastHideKg)) return;
    // A sheet `hideThicknessM` thick, `hideAspect` times as long as it is wide.
    const length = Math.sqrt((K.hideAspect * kg) / (hideDensity * K.hideThicknessM));
    spawnObject(sim, Material.HIDE, ax[slot], ay[slot], kg, length, 0);
    skin[k] = 0;
    tally[ActTally.HIDES_CUT] += 1;
    tally[ActTally.HIDE_KG] += kg;
  }

  function eatMeat(slot: number, seconds: number): void {
    const k = refOf[slot];
    const meat = carcass as Float32Array;
    const stock = meat[k];
    workEffort = Effort.LIGHT;
    const rate = meatKgPerHourNow(slot);
    if (!(stock > 0.001) || !(rate > 0)) {
      workUsed = seconds < K.searchS ? seconds : K.searchS;
      finish(slot, workS[slot] === 0 ? ActEnd.FAILED : ActEnd.DONE);
      return;
    }
    const kcalPerKg = K.meatKcalPerKg * K.meatDigestible;
    const v = gutVolumeOf(slot);
    const room = GUT.stomachMostKg * v - stomach[slot];
    const toFill = (fullGutKcal * gutRateShare(v) - gut[slot]) / kcalPerKg;
    let kg = (rate * seconds) / 3600;
    let full = false;
    if (kg >= stock) kg = stock;
    if (kg >= room) {
      kg = room > 0 ? room : 0;
      full = true;
    }
    if (kg >= toFill) {
      kg = toFill > 0 ? toFill : 0;
      full = true;
    }
    if (kg > 0) {
      tally[ActTally.KCAL] += ingest(sim, slot, kg * kcalPerKg);
      swallow(sim, slot, kg);
      drink(sim, slot, kg * K.meatWaterShare);
      exposeGut(sim, slot, meatDose(kg, (carcassLoad as Float32Array)[k]));
      meat[k] = stock - kg;
      perception.invalidate(k);
      tally[ActTally.MEAT_KG] += kg;
      got[slot] += kg;
      cutHide(slot, k);
    }
    workUsed = (kg / rate) * 3600;
    if (kg > 0) skills.add(slot, SkillAct.CONSUME, SkillKind.CARCASS, workUsed);
    if (full || meat[k] <= 0.001 || workS[slot] + workUsed >= K.eatMostS) finish(slot, ActEnd.DONE);
  }

  function drinkHere(slot: number, seconds: number): void {
    const k = refOf[slot];
    workEffort = Effort.STILL;
    if ((waterKind as Uint8Array)[k] === Water.DRY && (pool === null || !rainWaterAt(pool, running as Uint8Array, k))) {
      workUsed = 0;
      finish(slot, ActEnd.FAILED);
      return;
    }
    const short = core[slot] === 0 ? 0 : fullWaterKg(lean[slot]) - water[slot];
    let kg = short > 0 ? short + K.sipKg : K.sipKg;
    const most = (K.drinkKgPerMinute * seconds) / 60;
    let done = true;
    if (kg > most) {
      kg = most;
      done = false;
    }
    if (kg > 0) {
      drink(sim, slot, kg);
      exposeGut(sim, slot, waterDose(kg, (pathogen as Float32Array)[k]));
      tally[ActTally.WATER_KG] += kg;
      got[slot] += kg;
    }
    workUsed = (kg / K.drinkKgPerMinute) * 60;
    if (done) finish(slot, ActEnd.DONE);
  }

  // ---- food that can be held (§5.9)

  /** Does agent `slot` have a free hand? A person carried takes one (§5.15.2). */
  function freeHand(slot: number): boolean {
    let used = carrying[slot] !== 0 ? 1 : 0;
    for (let h = 0; h < K.hands; h++) if (inHand(slot, h) !== 0) used++;
    return used < K.hands;
  }

  /** Let go of object id `oid` from agent `slot`'s hands' column (the object itself is dealt with by the caller). */
  function unhand(slot: number, oid: number): void {
    for (let h = 0; h < K.hands; h++) if (held[slot * K.hands + h] === oid) held[slot * K.hands + h] = 0;
  }

  /**
   * Gather a portion (§5.9.2): pick up on a plant or a carcass works as eating there works, at the same rate,
   * skill and effort, but what it gets goes into a portion in a free hand, not the stomach.
   */
  function gather(slot: number, seconds: number): void {
    const k = refOf[slot];
    const c = cuePayload(cueOf[slot]);
    const meat = classKind(c) === ClassKind.CARCASS;
    const s = meat ? -1 : classWhat(c);
    const layer = meat ? (carcass as Float32Array) : food[s];
    const stock = layer[k];
    workEffort = !meat && plantDug[s] ? Effort.MODERATE : Effort.LIGHT;
    // The portion this act fills, if it has made one and it is still in hand.
    let o = -1;
    if (portionOf[slot] !== 0) {
      const p = objects.slotOf(portionOf[slot]);
      if (p < 0 || objHolder()[p] !== ids[slot]) {
        // It left the hand (dropped, given, taken or eaten while gathering): the act is over.
        workUsed = 0;
        finish(slot, ActEnd.DONE);
        return;
      }
      o = p;
    } else if (!freeHand(slot)) {
      workUsed = 0;
      finish(slot, ActEnd.FAILED);
      return;
    }
    const rate = meat ? meatKgPerHourNow(slot) : plantKgPerHourNow(slot, s, stock);
    const stick = !meat && stickUsed;
    if (!(stock > 0.001) || !(rate > 0)) {
      workUsed = seconds < K.searchS ? seconds : K.searchS;
      finish(slot, workS[slot] === 0 ? ActEnd.FAILED : ActEnd.DONE);
      return;
    }
    const has = o >= 0 ? objF32('mass')[o] : 0;
    let room = (meat ? K.meatPortionKg : portionMost[s]) - has;
    // At most 25 kg × strength held in all (§4.9.3).
    const canHold = K.holdKgPerStrength * strengthNow(slot) - bearing(slot);
    if (canHold < room) room = canHold;
    let kg = (rate * seconds) / 3600;
    let full = false;
    if (kg >= stock) kg = stock;
    if (kg >= room) {
      kg = room > 0 ? room : 0;
      full = true;
    }
    if (!(kg > 0)) {
      workUsed = 0;
      finish(slot, got[slot] > 0 ? ActEnd.DONE : ActEnd.FAILED);
      return;
    }
    const load = meat ? (carcassLoad as Float32Array)[k] : 0;
    if (o < 0) {
      o = spawnPortion(sim, meat ? FoodMaterial.MEAT : plantFoodMaterial(s), ax[slot], ay[slot], kg, load);
      tally[ActTally.PORTIONS] += 1;
      // A free hand and the strength were checked; if the hand could not close on it, it lies where it was made.
      if (grasp(slot, o)) portionOf[slot] = objects.id.data[o];
      else full = true;
    } else {
      if (meat) {
        const loads = objF32(OBJECT_COLUMNS.pathogenLoad);
        loads[o] = (loads[o] * has + load * kg) / (has + kg);
      }
      objF32('mass')[o] = has + kg;
      objF32('length')[o] = portionLength(has + kg);
    }
    layer[k] = stock - kg;
    perception.invalidate(k);
    if (meat) cutHide(slot, k);
    tally[ActTally.PORTION_KG] += kg;
    if (stick) tally[ActTally.STICK_KG] += kg;
    got[slot] += kg;
    workUsed = (kg / rate) * 3600;
    skills.add(slot, SkillAct.CONSUME, meat ? SkillKind.CARCASS : plantKind(s), workUsed);
    if (full || layer[k] <= 0.001 || workS[slot] + workUsed >= K.eatMostS) finish(slot, ActEnd.DONE);
  }

  /**
   * Eat a portion (§5.9.3), held or lying where no one holds it: chewing alone, and to the body exactly what
   * eating that food where it grew or lay does.
   */
  function eatPortion(slot: number, seconds: number): void {
    workEffort = Effort.STILL;
    const oid = refOf[slot];
    const o = objects.slotOf(oid);
    const material = objects.column<Uint8Array>('material').data;
    const holder = o >= 0 ? objHolder()[o] : 0;
    if (o < 0 || !isFoodMaterial(material[o]) || (holder !== 0 && holder !== ids[slot])) {
      workUsed = 0;
      finish(slot, workS[slot] === 0 ? ActEnd.FAILED : ActEnd.DONE);
      return;
    }
    const s = foodSpecies(material[o]);
    const sp = s >= 0 ? PLANT_SPECIES[s] : null;
    const kcalPerKg = sp !== null ? sp.kcalPerKg * sp.rawDigestible : K.meatKcalPerKg * K.meatDigestible;
    const v = gutVolumeOf(slot);
    const room = GUT.stomachMostKg * v - stomach[slot];
    const toFill = (fullGutKcal * gutRateShare(v) - gut[slot]) / kcalPerKg;
    const has = objF32('mass')[o];
    // A young body chews at the share of solid food it can take in (T-033).
    const mouth = mouthOf(slot);
    let kg = ((K.chewKgPerHour * seconds) / 3600) * mouth;
    let full = false;
    if (kg >= has) kg = has;
    if (kg >= room) {
      kg = room > 0 ? room : 0;
      full = true;
    }
    if (kg >= toFill) {
      kg = toFill > 0 ? toFill : 0;
      full = true;
    }
    if (!(kg > 0)) {
      workUsed = 0;
      finish(slot, workS[slot] === 0 ? ActEnd.FAILED : ActEnd.DONE);
      return;
    }
    tally[ActTally.KCAL] += ingest(sim, slot, kg * kcalPerKg);
    swallow(sim, slot, kg);
    if (sp !== null) {
      // The food's own water, and a plant's poison with its delay, as eating it where it grew (§4.14.2, §4.9.2).
      if (sp.waterShare > 0) drink(sim, slot, kg * sp.waterShare);
      if (sp.toxin !== null) {
        const units = kg * sp.toxin.dosePerKg;
        poison(sim, slot, units, sp.toxin.delayHours);
        tally[ActTally.POISON_UNITS] += units;
      }
      tally[ActTally.PLANT_KG + s] += kg;
    } else {
      drink(sim, slot, kg * K.meatWaterShare);
      exposeGut(sim, slot, meatDose(kg, objF32(OBJECT_COLUMNS.pathogenLoad)[o]));
      tally[ActTally.MEAT_KG] += kg;
    }
    tally[ActTally.PORTION_EATEN_KG] += kg;
    got[slot] += kg;
    const left = has - kg;
    const gone = !(left >= MATERIAL_CONSTANTS.leastPieceKg);
    if (gone) {
      objects.remove(o);
      unhand(slot, oid);
    } else {
      objF32('mass')[o] = left;
    }
    workUsed = (kg / (K.chewKgPerHour * mouth)) * 3600;
    if (full || gone || workS[slot] + workUsed >= K.eatMostS) finish(slot, ActEnd.DONE);
  }

  /** Take an object into a free hand if strength allows; false if not. A person carried takes a hand (§5.15.2). */
  function grasp(slot: number, o: number): boolean {
    let hand = -1;
    for (let h = 0; h < K.hands; h++) {
      const oid = held[slot * K.hands + h];
      if (oid === 0 || objects.slotOf(oid) < 0 || objHolder()[objects.slotOf(oid)] !== ids[slot]) {
        hand = h;
        break;
      }
    }
    if (hand < 0 || !freeHand(slot)) return false;
    const mass = objF32('mass')[o];
    if (bearing(slot) + mass > K.holdKgPerStrength * strengthNow(slot)) return false;
    objHolder()[o] = ids[slot];
    held[slot * K.hands + hand] = objects.id.data[o];
    objF64('x')[o] = ax[slot];
    objF64('y')[o] = ay[slot];
    return true;
  }

  function pickUp(slot: number, seconds: number): void {
    workEffort = Effort.LIGHT;
    workUsed = seconds < K.handleS ? seconds : K.handleS;
    if (!freeHand(slot)) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    if (sourceOf[slot] === PerceptSource.OBJECT) {
      const o = objects.slotOf(refOf[slot]);
      if (o < 0 || objHolder()[o] !== 0 || !grasp(slot, o)) {
        finish(slot, ActEnd.FAILED);
        return;
      }
    } else {
      // A cell's loose stone or fallen wood: a piece of it becomes an object, then is taken up.
      const k = refOf[slot];
      const c = cuePayload(cueOf[slot]);
      const what = classWhat(c);
      const i = k % W;
      const px = clamp(ax[slot], i * cs + K.insideM, (i + 1) * cs - K.insideM);
      const py = clamp(ay[slot], ((k - i) / W) * cs + K.insideM, ((k - i) / W + 1) * cs - K.insideM);
      const o =
        classKind(c) === ClassKind.WOOD
          ? takeWood(sim, what === 1, px, py, rng, slot * STREAM_WORDS)
          : takeStone(sim, what, px, py, rng, slot * STREAM_WORDS);
      perception.invalidate(k);
      if (o < 0 || !grasp(slot, o)) {
        finish(slot, ActEnd.FAILED);
        return;
      }
    }
    got[slot] += 1;
    finish(slot, ActEnd.DONE);
  }

  function dropHeld(slot: number): void {
    if (sourceOf[slot] === PerceptSource.AGENT) {
      setDown(slot);
      return;
    }
    workEffort = Effort.STILL;
    workUsed = 0;
    const o = objects.slotOf(refOf[slot]);
    if (o < 0 || objHolder()[o] !== ids[slot]) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    objHolder()[o] = 0;
    objF64('x')[o] = ax[slot];
    objF64('y')[o] = ay[slot];
    for (let h = 0; h < K.hands; h++) if (held[slot * K.hands + h] === refOf[slot]) held[slot * K.hands + h] = 0;
    workUsed = K.handleS;
    finish(slot, ActEnd.DONE);
  }

  /**
   * Strike `b` with `a` (object slots) `blows` times at `precision`, with a full swing, or (`onHeld`, b held
   * in the other hand) a controlled knapping blow (T-031); returns the blows struck.
   */
  function blowsOn(slot: number, a: number, b: number, blows: number, precision: number, onHeld: boolean): number {
    const sOff = slot * STREAM_WORDS;
    let n = 0;
    for (; n < blows; n++) {
      if (objects.alive.data[a] !== 1 || objects.alive.data[b] !== 1) break;
      const energy = blowJ(slot, a, onHeld);
      const out = strikeObjects(sim, a, b, energy, precision, rng, sOff);
      tally[ActTally.PIECES] += out.pieces.length;
      if (out.sparks > 0 && sparksAt(sim, ax[slot], ay[slot], out.sparks, out.sparkHeat, rng, sOff)) tally[ActTally.FIRES_LIT] += 1;
    }
    return n;
  }

  /** Blows on an animal with the first held object, through the world's door (§2.17). */
  function strikeAtAnimal(slot: number, seconds: number, n: number): void {
    const g = animals.slotOf(refOf[slot]);
    if (n === 0 || g < 0) {
      workUsed = 0;
      finish(slot, ActEnd.FAILED);
      return;
    }
    const o = objects.slotOf(heldScratch[0]);
    const joules = blowJ(slot, o, false);
    if (!(joules > 0)) {
      // Too heavy to swing by its end (T-030): nothing is swung, nothing lands.
      workUsed = 0;
      finish(slot, ActEnd.FAILED);
      return;
    }
    const left = K.blows - got[slot];
    let blows = Math.floor(seconds / K.blowS);
    if (blows > left) blows = left;
    const skillKind = animalKind(animals.column<Uint8Array>('kind').data[g]);
    const precision = precisionOf(slot, SkillAct.STRIKE, skillKind);
    strikeAnimal(sim, g, slot, joules, objF32('edge')[o], precision, blows, rng, slot * STREAM_WORDS, strikeOut);
    got[slot] += strikeOut.landed;
    tally[ActTally.BLOWS_ON_ANIMALS] += strikeOut.landed;
    workUsed = strikeOut.landed * K.blowS;
    skills.add(slot, SkillAct.STRIKE, skillKind, workUsed);
    if (strikeOut.killed) {
      tally[ActTally.ANIMALS_KILLED] += 1;
      perception.invalidate(strikeOut.cell);
    }
    if (strikeOut.killed || strikeOut.away || got[slot] >= K.blows || strikeOut.landed < blows) finish(slot, ActEnd.DONE);
  }

  function strike(slot: number, seconds: number): void {
    workEffort = Effort.MODERATE;
    const n = heldBy(slot, heldScratch);
    if (sourceOf[slot] === PerceptSource.ANIMAL) {
      strikeAtAnimal(slot, seconds, n);
      return;
    }
    const target = objects.slotOf(refOf[slot]);
    // A portion of food is not offered as a thing to strike (§5.9.6): nothing would come of it.
    if (n === 0 || target < 0 || objHolder()[target] !== 0 || isFoodMaterial(objects.column<Uint8Array>('material').data[target])) {
      workUsed = 0;
      finish(slot, ActEnd.FAILED);
      return;
    }
    const striker = objects.slotOf(heldScratch[0]);
    if (!(blowJ(slot, striker, false) > 0)) {
      // Too heavy to swing by its end (T-030): nothing is swung, nothing lands.
      workUsed = 0;
      finish(slot, ActEnd.FAILED);
      return;
    }
    const left = K.blows - got[slot];
    let blows = Math.floor(seconds / K.blowS);
    if (blows > left) blows = left;
    const skillKind = materialKind(objects.column<Uint8Array>('material').data[target]);
    const struck = blowsOn(slot, striker, target, blows, precisionOf(slot, SkillAct.STRIKE, skillKind), false);
    got[slot] += struck;
    workUsed = struck * K.blowS;
    skills.add(slot, SkillAct.STRIKE, skillKind, workUsed);
    if (got[slot] >= K.blows || struck < blows) finish(slot, ActEnd.DONE);
  }

  function manipulate(slot: number, seconds: number): void {
    workEffort = Effort.HEAVY;
    const n = heldBy(slot, heldScratch);
    if (n < 2) {
      workUsed = 0;
      finish(slot, ActEnd.FAILED);
      return;
    }
    const a = objects.slotOf(heldScratch[0]);
    const b = objects.slotOf(heldScratch[1]);
    const material = objects.column<Uint8Array>('material').data;
    let left = K.manipulateS - workS[slot];
    if (left > seconds) left = seconds;
    // The one worked is the second held: wood when rubbing, the struck one when striking (§4.12). Struck
    // with or against a portion of food, nothing is worked (§5.9.1): a novice's precision, no practice.
    const onFood = isFoodMaterial(material[a]) || isFoodMaterial(material[b]);
    const skillKind = onFood ? -1 : materialKind(material[b]);
    const precision = onFood ? K.precisionNovice : precisionOf(slot, SkillAct.MANIPULATE, skillKind);
    if (material[a] === Material.WOOD && material[b] === Material.WOOD) {
      const attempts = Math.floor(left / K.rubS);
      const energy = K.rubS * K.rubW * strengthNow(slot);
      let caught = false;
      let made = 0;
      for (; made < attempts && !caught; made++) {
        const r = rubWood(sim, a, b, energy, precision, rng, slot * STREAM_WORDS);
        if (r.ember) tally[ActTally.EMBERS] += 1;
        if (r.caught) {
          tally[ActTally.FIRES_LIT] += 1;
          caught = true;
        }
      }
      workUsed = left;
      skills.add(slot, SkillAct.MANIPULATE, skillKind, made * K.rubS);
    } else {
      if (!(blowJ(slot, a, true) > 0)) {
        // Too heavy to swing by its end (T-030, T-031): nothing is struck.
        workUsed = 0;
        finish(slot, ActEnd.FAILED);
        return;
      }
      const blows = Math.floor(left / K.blowS);
      const struck = blowsOn(slot, a, b, blows, precision, true);
      if (!onFood) skills.add(slot, SkillAct.MANIPULATE, skillKind, struck * K.blowS);
      workUsed = struck < blows ? struck * K.blowS : left;
      if (struck < blows) {
        finish(slot, ActEnd.DONE);
        return;
      }
    }
    if (workS[slot] + workUsed >= K.manipulateS - 1e-9) finish(slot, ActEnd.DONE);
  }

  // ---- acts on persons (§5.8)

  /** Is agent `t` asleep in a sleep still going? (It reads the act columns as they stand when asked.) */
  function asleep(t: number): boolean {
    return kind[t] === Act.SLEEP && end[t] === ActEnd.GOING;
  }

  /** Grip: strength × arm use (§5.8.3). */
  function gripOf(t: number): number {
    return strengthNow(t) * (core[t] === 0 ? 1 : armUse[t]);
  }

  /** The id of what agent `t`'s hand `h` holds, if it is alive and still its own; 0 otherwise. */
  function inHand(t: number, h: number): number {
    const oid = held[t * K.hands + h];
    if (oid === 0) return 0;
    const o = objects.slotOf(oid);
    return o >= 0 && objHolder()[o] === ids[t] ? oid : 0;
  }

  /**
   * Give (§5.8.2): the giver's `actHand`-th thing held (in the order `heldBy` lists them, as choice offered
   * it) into a free hand of the person, if it is awake and can hold it.
   */
  function give(slot: number, t: number, seconds: number): void {
    workEffort = Effort.LIGHT;
    workUsed = seconds < K.handleS ? seconds : K.handleS;
    const n = heldBy(slot, heldScratch);
    const h = handOf[slot];
    const oid = h < n ? heldScratch[h] : 0;
    if (oid === 0 || asleep(t) || !grasp(t, objects.slotOf(oid))) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    for (let g = 0; g < K.hands; g++) if (held[slot * K.hands + g] === oid) held[slot * K.hands + g] = 0;
    got[slot] += 1;
    tally[ActTally.GIVEN] += 1;
    if (ledger !== null) ledger.gave(slot, t);
    finish(slot, ActEnd.DONE);
  }

  /** Take (§5.8.3): what the person's hand `actHand` holds, against its grip unless it sleeps. */
  function take(slot: number, t: number, seconds: number): void {
    workEffort = Effort.LIGHT;
    workUsed = seconds < K.handleS ? seconds : K.handleS;
    const h = handOf[slot];
    const oid = inHand(t, h);
    if (oid === 0) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    const o = objects.slotOf(oid);
    // A free hand and the strength to hold it, or there is nothing to pull for.
    if (!freeHand(slot) || bearing(slot) + objF32('mass')[o] > K.holdKgPerStrength * strengthNow(slot)) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    if (!asleep(t)) {
      const ft = gripOf(slot);
      const fh = gripOf(t);
      const a = ft * ft;
      const b = fh * fh;
      const wins = a + b > 0 ? nextFloat(rng, slot * STREAM_WORDS) * (a + b) < a : false;
      if (!wins) {
        tally[ActTally.TAKES_LOST] += 1;
        finish(slot, ActEnd.FAILED);
        return;
      }
    }
    objHolder()[o] = 0;
    held[t * K.hands + h] = 0;
    if (!grasp(slot, o)) {
      // Cannot happen after the checks above; kept so a thing is never left held by no one.
      objHolder()[o] = ids[t];
      held[t * K.hands + h] = oid;
      finish(slot, ActEnd.FAILED);
      return;
    }
    got[slot] += 1;
    tally[ActTally.TAKES_WON] += 1;
    finish(slot, ActEnd.DONE);
  }

  /** Blows on a person with the first thing held (§5.8.4). */
  function strikePerson(slot: number, t: number, seconds: number): void {
    workEffort = Effort.MODERATE;
    const n = heldBy(slot, heldScratch);
    if (n === 0) {
      workUsed = 0;
      finish(slot, ActEnd.FAILED);
      return;
    }
    const o = objects.slotOf(heldScratch[0]);
    const joules = blowJ(slot, o, false);
    if (!(joules > 0)) {
      // Too heavy to swing by its end (T-030): nothing is swung, nothing lands.
      workUsed = 0;
      finish(slot, ActEnd.FAILED);
      return;
    }
    const edge = objF32('edge')[o];
    const left = K.blows - got[slot];
    let blows = Math.floor(seconds / K.blowS);
    if (blows > left) blows = left;
    const sleeping = asleep(t);
    const still = sleeping || (kind[t] === Act.REST && end[t] === ActEnd.GOING);
    const lands = precisionOf(slot, SkillAct.STRIKE, SkillKind.AGENT) * (still ? 1 : K.blowLandsOnMoving);
    const sOff = slot * STREAM_WORDS;
    for (let b = 0; b < blows; b++) {
      if (nextFloat(rng, sOff) < lands) {
        const e = strikeBody(sim, t, joules, edge > 1 ? 1 : edge < 0 ? 0 : edge);
        if (ledger !== null) ledger.struck(slot, t, e, sleeping);
        tally[ActTally.BLOWS_ON_PERSONS] += 1;
      }
    }
    got[slot] += blows;
    workUsed = blows * K.blowS;
    skills.add(slot, SkillAct.STRIKE, SkillKind.AGENT, workUsed);
    if (got[slot] >= K.blows) finish(slot, ActEnd.DONE);
  }

  /** Is agent `t` old enough to mate (§5.13.4)? */
  function grown(t: number): boolean {
    return ageOf(t) >= REPRODUCTION.matingFromYears;
  }

  /** Bodies whose mate act another completed this tick, so they are seen at it (§5.13.3 item 4). */
  const matedNow: number[] = [];

  /**
   * Mate (§5.13.3): keep within touch of the person; if its own act is mate on this one and still going,
   * the two mate (the door, once for the pair) and both acts end done. Otherwise wait until the hour is out.
   * Both must be 18 or older (§5.13.4).
   */
  function mateWith(slot: number, seconds: number, last: boolean): void {
    const t = sourceOf[slot] === PerceptSource.AGENT ? agents.slotOf(refOf[slot]) : -1;
    if (t < 0 || t === slot || !grown(slot) || !grown(t)) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    const rest = seconds - walkWithin(slot, K.touchM, seconds);
    byTarget = distToAim(slot) <= K.touchM;
    effort[slot] = Effort.STILL;
    if (byTarget && kind[t] === Act.MATE && end[t] === ActEnd.GOING && sourceOf[t] === PerceptSource.AGENT && refOf[t] === ids[slot]) {
      workUsed = rest < K.mateS ? rest : K.mateS;
      if (agents.hasColumn(REPRODUCTION_COLUMNS.milkKg.name)) mate(sim, slot, t);
      got[slot] += 1;
      got[t] += 1;
      workS[slot] += workUsed;
      workS[t] += workUsed;
      // Both bodies did the work this tick: the second's own run finds its act done.
      effort[slot] = workUsed * 2 >= seconds ? Effort.MODERATE : Effort.STILL;
      effort[t] = Effort.MODERATE;
      tally[ActTally.MATINGS] += 1;
      finish(slot, ActEnd.DONE);
      finish(t, ActEnd.DONE);
      matedNow.push(t);
      return;
    }
    if (last) finish(slot, ActEnd.FAILED);
  }

  // ---- suckling and carrying (§5.15)

  /** Is agent `t`'s body under weaning age (§5.15.1: body age under the end of infancy's clock, §3.13.1)? */
  function young(t: number): boolean {
    return bodyYears(ageOf(t), infantClock) < LIFECOURSE.infantClockEndsYears;
  }

  /**
   * Suckle (§5.15.1): keep within touch of the person and take milk through the door `nurse` at
   * `suckleKgPerMinute`, up to the gut's room. The person is not asked. Done when the breast gives less than
   * was asked after something came, the gut is full or the work reaches `eatMostS`; failed if nothing came at
   * the first try, or if the body cannot get there.
   */
  function suckle(slot: number, seconds: number, last: boolean): void {
    const t = agents.slotOf(refOf[slot]);
    if (t < 0 || t === slot || !young(slot) || !agents.hasColumn(REPRODUCTION_COLUMNS.milkKg.name)) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    const rest = seconds - walkWithin(slot, K.touchM, seconds);
    byTarget = distToAim(slot) <= K.touchM;
    effort[slot] = Effort.STILL;
    if (!byTarget) {
      // Not there yet: a body that cannot walk, or a shore in the way, cannot get there (§5.15.1 item 2).
      if (blocked || last) finish(slot, ActEnd.FAILED);
      return;
    }
    if (!(rest > 0)) return;
    // Up to the room in the stomach and the gut, on the body's own scale (§3.13.2).
    const v = gutVolumeOf(slot);
    const roomKcal = (fullGutKcal * gutRateShare(v) - gut[slot]) / REPRODUCTION.milkKcalPerKg;
    const roomBulk = GUT.stomachMostKg * v - stomach[slot];
    const room = roomBulk < roomKcal ? roomBulk : roomKcal;
    let want = (K.suckleKgPerMinute * rest) / 60;
    let full = false;
    if (want >= room) {
      want = room > 0 ? room : 0;
      full = true;
    }
    const kg = want > 0 ? nurse(sim, t, slot, want) : 0;
    if (!(kg > 0)) {
      workUsed = 0;
      finish(slot, got[slot] > 0 ? ActEnd.DONE : ActEnd.FAILED);
      return;
    }
    // Milk is swallowed: its mass fills the stomach as eaten food's does (§3.13.2, T-034).
    swallow(sim, slot, kg);
    got[slot] += kg;
    tally[ActTally.MILK_KG] += kg;
    workUsed = (kg / K.suckleKgPerMinute) * 60;
    workS[slot] += workUsed;
    if (full || kg < want || workS[slot] >= K.eatMostS) finish(slot, ActEnd.DONE);
  }

  /**
   * Lift a person into the arms (§5.15.2): fails if it weighs more than `carryMostKg`, if what is held and it
   * would be more than strength allows, if there is no free hand, or if either body is already carried or
   * carrying. Its position becomes the carrier's.
   */
  function lift(slot: number, t: number, seconds: number): void {
    workEffort = Effort.LIGHT;
    workUsed = seconds < K.handleS ? seconds : K.handleS;
    if (t < 0 || t === slot || carrying[slot] !== 0 || carriedBy[slot] !== 0 || carrying[t] !== 0 || carriedBy[t] !== 0 || !freeHand(slot)) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    const kg = massOf(t);
    if (!(kg <= K.carryMostKg) || bearing(slot) + kg > K.holdKgPerStrength * strengthNow(slot)) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    carrying[slot] = ids[t];
    carriedBy[t] = ids[slot];
    carryHeld(slot);
    got[slot] += 1;
    tally[ActTally.PERSONS_LIFTED] += 1;
    finish(slot, ActEnd.DONE);
  }

  /** Set down the person carried (§5.15.2 item 5), where the carrier stands. */
  function setDown(slot: number): void {
    workEffort = Effort.STILL;
    workUsed = 0;
    if (carrying[slot] === 0 || refOf[slot] !== carrying[slot]) {
      finish(slot, ActEnd.FAILED);
      return;
    }
    const t = carriedSlot(slot);
    carrying[slot] = 0;
    if (t >= 0) carriedBy[t] = 0;
    workUsed = K.handleS;
    tally[ActTally.PERSONS_SET_DOWN] += 1;
    finish(slot, ActEnd.DONE);
  }

  /** Distance from agent `slot` to `aim`. */
  function distToAim(slot: number): number {
    const dx = aim[0] - ax[slot];
    const dy = aim[1] - ay[slot];
    return Math.sqrt(dx * dx + dy * dy);
  }

  /** Walk toward `aim` until `keepM` from it (at most the tick's `seconds`); returns the seconds used. */
  function walkWithin(slot: number, keepM: number, seconds: number): number {
    const d = distToAim(slot);
    if (d <= keepM) return 0;
    const go = d - keepM * 0.5;
    const tx = ax[slot] + ((aim[0] - ax[slot]) / d) * go;
    const ty = ay[slot] + ((aim[1] - ay[slot]) / d) * go;
    return walk(slot, clamp(tx, 0.01, widthM - 0.01), clamp(ty, 0.01, heightM - 0.01), seconds, 0);
  }

  // ---- the tick of one act

  const limits = K.limitHours.map((h) => Math.max(1, Math.round(h * ticksPerHour)));

  /** What the body was seen doing this tick (§5.7.2), from its act `k0` and what the tick's run did. */
  function markSeen(slot: number, k0: number): void {
    let m: number;
    if (ranS > 0) m = Motion.RUNNING;
    else if (walkedS * 2 >= dt) m = Motion.WALKING;
    else if (k0 === Act.SLEEP && end[slot] === ActEnd.GOING) m = Motion.ASLEEP;
    else if (k0 === Act.REST) m = Motion.LYING;
    else m = Motion.STILL;
    seenMotion[slot] = m;
    let a = 0;
    if (workUsed > 0 && (k0 === Act.CONSUME || k0 === Act.PICK_UP || k0 === Act.DROP || k0 === Act.STRIKE || k0 === Act.MANIPULATE || k0 === Act.GIVE || k0 === Act.TAKE)) a = k0;
    else if (byTarget) a = k0 === Act.APPROACH || k0 === Act.TOUCH || k0 === Act.FOLLOW || k0 === Act.ATTEND || k0 === Act.MATE || k0 === Act.SIGNAL ? k0 : Act.APPROACH;
    else if (k0 === Act.MATE && matedNow.length > 0 && matedNow.includes(slot)) a = k0;
    seenAct[slot] = a;
    seenCue[slot] = a === 0 ? 0 : cueOf[slot];
    seenWho[slot] = a !== 0 && sourceOf[slot] === PerceptSource.AGENT ? refOf[slot] : 0;
  }

  function run(slot: number): void {
    walkedS = 0;
    ranS = 0;
    byTarget = false;
    workUsed = 0;
    const k0 = kind[slot];
    runAct(slot);
    markSeen(slot, k0);
  }

  function runAct(slot: number): void {
    const k0 = kind[slot];
    let rest = dt;
    movedTick[slot] = 0;
    workEffort = Effort.STILL;
    workUsed = 0;
    if (k0 === Act.NONE || end[slot] !== ActEnd.GOING) {
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.SLEEP) {
      if (sleepiness(config, state.tick, pressure[slot]) <= SLEEP.wakeAt) {
        finish(slot, ActEnd.DONE);
      } else {
        effort[slot] = Effort.SLEEP;
      }
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.REST) {
      if (tiredOf(slot) < K.restedBelow && state.tick > started[slot]) finish(slot, ActEnd.DONE);
      effort[slot] = Effort.STILL;
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.DROP) {
      dropHeld(slot);
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.MANIPULATE) {
      manipulate(slot, rest);
      workS[slot] += workUsed;
      effort[slot] = workUsed * 2 >= rest ? workEffort : Effort.STILL;
      load[slot] += bearing(slot);
      return;
    }

    // Acts with a place to be: walk there first.
    if (!targetNow(slot)) {
      finish(slot, ActEnd.FAILED);
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.EXPLORE) {
      // On a heading for a while, until a shore or the edge stops it.
      const left = K.exploreS - workS[slot];
      const used = walk(slot, gx[slot], gy[slot], left < rest ? left : rest, 0);
      workS[slot] += used;
      const dx = gx[slot] - ax[slot];
      const dy = gy[slot] - ay[slot];
      if (blocked || used === 0 || workS[slot] >= K.exploreS - 1e-9 || dx * dx + dy * dy <= 1) finish(slot, ActEnd.DONE);
      load[slot] += bearing(slot);
      return;
    }
    const last = state.tick - started[slot] >= limits[k0] - 1;
    if (k0 === Act.AVOID) {
      // Keep at least avoidM from it: run the first minute, walk after, stand when far enough.
      let dx = ax[slot] - aim[0];
      let dy = ay[slot] - aim[1];
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < K.avoidM) {
        if (d < 1e-6) {
          dx = 1;
          dy = 0;
        } else {
          dx /= d;
          dy /= d;
        }
        const away = K.avoidM - (d < 1e-6 ? 0 : d);
        const runFor = K.avoidRunS - workS[slot];
        const tx = clamp(ax[slot] + dx * away, 0.01, widthM - 0.01);
        const ty = clamp(ay[slot] + dy * away, 0.01, heightM - 0.01);
        workS[slot] += walk(slot, tx, ty, rest, runFor > 0 ? runFor : 0);
      }
      if (last) finish(slot, ActEnd.DONE);
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.FOLLOW || k0 === Act.ATTEND) {
      // Keep up with the person (follow) or keep eyes on it from here (attend), until it is lost (§5.8.6–7).
      if (distToAim(slot) > K.lostM) {
        finish(slot, ActEnd.FAILED);
        load[slot] += bearing(slot);
        return;
      }
      if (k0 === Act.FOLLOW) {
        const used = walkWithin(slot, K.followM, rest);
        workS[slot] += used;
        if (blocked && distToAim(slot) > K.followM) {
          finish(slot, ActEnd.FAILED);
          load[slot] += bearing(slot);
          return;
        }
        byTarget = distToAim(slot) <= K.followM;
      } else {
        byTarget = true;
        effort[slot] = Effort.STILL;
        // What it attended to has happened: a message from that person taken in at an earlier tick of this act
        // ends it done, so it decides at once (§6.8.4); reading only earlier ticks, the order acts run in changes nothing.
        if (heardN !== null && heardN[slot] > 0 && (heardFrom as Uint32Array)[slot] === refOf[slot]) {
          const at = (heardTick as Float64Array)[slot];
          if (at >= started[slot] && at < state.tick) {
            finish(slot, ActEnd.DONE);
            load[slot] += bearing(slot);
            return;
          }
        }
      }
      if (last) finish(slot, ActEnd.DONE);
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.SIGNAL) {
      // Walk to within voice range of the person, following it as it moves, then stand and signal at it, voice
      // and gesture (§6.8.1). Failed if it is gone (targetNow), farther than a shape is seen, seen asleep, or a
      // shore stops the way; done when it takes the message in, which is seen to at the tick's end (§6.8.4).
      const t = agents.slotOf(refOf[slot]);
      if (distToAim(slot) > K.lostM || t < 0 || seenMotion[t] === Motion.ASLEEP) {
        finish(slot, ActEnd.FAILED);
        load[slot] += bearing(slot);
        return;
      }
      const used = walkWithin(slot, K.voiceM, rest);
      workS[slot] += used;
      if (blocked && distToAim(slot) > K.voiceM) {
        finish(slot, ActEnd.FAILED);
        load[slot] += bearing(slot);
        return;
      }
      byTarget = distToAim(slot) <= K.voiceM;
      if (byTarget) {
        // Speaking at a raised voice costs a little above standing (Effort.SPEAK, D-119).
        effort[slot] = Effort.SPEAK;
        tally[ActTally.SIGNAL_TICKS] += 1;
      }
      load[slot] += bearing(slot);
      return;
    }
    if (!reached(slot)) {
      const used = walk(slot, aim[0], aim[1], rest, 0);
      rest -= used;
      if (!reached(slot)) {
        if (blocked || used === 0) finish(slot, ActEnd.FAILED);
        load[slot] += bearing(slot);
        return;
      }
    }
    if (k0 === Act.APPROACH && (sourceOf[slot] === PLACE_TARGET || sourceOf[slot] === PERSON_PLACE)) {
      // A place heard of, or the spot a person was last perceived: done on arrival, for the next look to see what is
      // there (§6.8.7, §5.18.4).
      finish(slot, ActEnd.DONE);
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.APPROACH) {
      // Stay by it, following it if it moves, until the act's hour is out.
      byTarget = true;
      if (last) finish(slot, ActEnd.DONE);
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.TOUCH) {
      // The body against the person's, a hand on it, until the act's hour is out (§5.8.5).
      if (sourceOf[slot] !== PerceptSource.AGENT) {
        finish(slot, ActEnd.FAILED);
        load[slot] += bearing(slot);
        return;
      }
      rest -= walkWithin(slot, K.touchM, rest);
      byTarget = distToAim(slot) <= K.touchM;
      effort[slot] = Effort.STILL;
      if (last) finish(slot, ActEnd.DONE);
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.MATE) {
      mateWith(slot, rest, last);
      load[slot] += bearing(slot);
      return;
    }
    if (k0 === Act.CONSUME && sourceOf[slot] === PerceptSource.AGENT) {
      // Suckling at a person: within touch, not within reach (§5.15.1).
      suckle(slot, rest, last);
      load[slot] += bearing(slot);
      return;
    }
    if (rest > 0) {
      switch (k0) {
        case Act.CONSUME: {
          const c = classKind(cuePayload(cueOf[slot]));
          if (sourceOf[slot] === PerceptSource.OBJECT) eatPortion(slot, rest);
          else if (c === ClassKind.PLANT) eatPlant(slot, rest);
          else if (c === ClassKind.CARCASS) eatMeat(slot, rest);
          else if (c === ClassKind.WATER) drinkHere(slot, rest);
          else finish(slot, ActEnd.FAILED);
          break;
        }
        case Act.PICK_UP: {
          // On a plant or a carcass, a portion of its food is gathered into a hand (§5.9.2).
          const c = classKind(cuePayload(cueOf[slot]));
          if (sourceOf[slot] === PerceptSource.CELL && (c === ClassKind.PLANT || c === ClassKind.CARCASS)) gather(slot, rest);
          // On a person, it is lifted into the arms (§5.15.2).
          else if (sourceOf[slot] === PerceptSource.AGENT) lift(slot, agents.slotOf(refOf[slot]), rest);
          else pickUp(slot, rest);
          break;
        }
        case Act.STRIKE:
          if (sourceOf[slot] === PerceptSource.AGENT) strikePerson(slot, agents.slotOf(refOf[slot]), rest);
          else strike(slot, rest);
          break;
        case Act.GIVE:
        case Act.TAKE: {
          const t = sourceOf[slot] === PerceptSource.AGENT ? agents.slotOf(refOf[slot]) : -1;
          if (t < 0 || t === slot) finish(slot, ActEnd.FAILED);
          else if (k0 === Act.GIVE) give(slot, t, rest);
          else take(slot, t, rest);
          break;
        }
        default:
          finish(slot, ActEnd.FAILED);
      }
      workS[slot] += workUsed;
      effort[slot] = workUsed * 2 >= rest ? workEffort : Effort.STILL;
    }
    load[slot] += bearing(slot);
  }

  function begin(slot: number, k: number, cueId: number, source: number, ref: number, x: number, y: number, drives: Float64Array, offset: number, hand = 0): void {
    kind[slot] = k;
    handOf[slot] = hand;
    portionOf[slot] = 0;
    end[slot] = ActEnd.GOING;
    cueOf[slot] = cueId;
    sourceOf[slot] = source;
    refOf[slot] = ref;
    started[slot] = state.tick;
    workS[slot] = 0;
    got[slot] = 0;
    for (let ch = 0; ch < 8; ch++) drivesAt[slot * 8 + ch] = drives[offset + ch];
    // What the hands held as it began: what it is learned with (§4.16.2).
    const felt = touchOf(slot, touchScratch);
    for (let h = 0; h < K.hands; h++) touchAt[slot * K.hands + h] = h < felt ? touchScratch[h] : 0;
    tally[ActTally.BEGUN + k] += 1;
    if (k === Act.EXPLORE) {
      const u = nextFloat(rng, slot * STREAM_WORDS);
      const far = K.walkMs * K.exploreS;
      gx[slot] = clamp(ax[slot] + far * cosTurn(u), 0.01, widthM - 0.01);
      gy[slot] = clamp(ay[slot] + far * sinTurn(u), 0.01, heightM - 0.01);
      return;
    }
    if (source === PerceptSource.CELL) {
      aimAtCell(ref, ax[slot], ay[slot], aim);
      gx[slot] = aim[0];
      gy[slot] = aim[1];
      return;
    }
    gx[slot] = x;
    gy[slot] = y;
  }

  return {
    refresh() {
      layers();
      skills.refresh();
      matedNow.length = 0;
      ax = f('x');
      ay = f('y');
      ids = agents.id.data;
      rng = agents.column<Uint32Array>('rng').data;
      kind = agents.column<Uint8Array>(C.actKind.name).data;
      end = agents.column<Uint8Array>(C.actEnd.name).data;
      cueOf = agents.column<Uint32Array>(C.actCue.name).data;
      sourceOf = agents.column<Uint8Array>(C.actSource.name).data;
      refOf = f(C.actRef.name);
      gx = f(C.actX.name);
      gy = f(C.actY.name);
      started = f(C.actStart.name);
      workS = f(C.actWorkS.name);
      got = f(C.actGot.name);
      drivesAt = agents.column<Float32Array>(C.actDrives.name).data;
      held = agents.column<Uint32Array>(C.held.name).data;
      handOf = agents.column<Uint8Array>(C.actHand.name).data;
      touchAt = agents.column<Uint32Array>(C.actTouch.name).data;
      portionOf = agents.column<Uint32Array>(C.actPortion.name).data;
      movedTick = f(C.movedTickM.name);
      carrying = agents.column<Uint32Array>(C.carrying.name).data;
      carriedBy = agents.column<Uint32Array>(C.carriedBy.name).data;
      seenMotion = agents.column<Uint8Array>(SEEN_COLUMNS.seenMotion.name).data;
      seenAct = agents.column<Uint8Array>(SEEN_COLUMNS.seenAct.name).data;
      seenCue = agents.column<Uint32Array>(SEEN_COLUMNS.seenCue.name).data;
      seenWho = agents.column<Uint32Array>(SEEN_COLUMNS.seenWho.name).data;
      effort = agents.column<Uint8Array>(B.effort.name).data;
      if (hears()) {
        heardN = agents.column<Uint8Array>(HEARD_COLUMNS.heardN.name).data;
        heardTick = f(HEARD_COLUMNS.heardTick.name);
        heardFrom = agents.column<Uint32Array>(HEARD_COLUMNS.heardFrom.name).data;
      }
      moved = f(B.movedM.name);
      moving = f(B.movingS.name);
      climbed = f(B.climbedM.name);
      load = f(B.loadKg.name);
      born = f(B.born.name);
      lean = f(B.leanKg.name);
      energy = f(B.energy.name);
      gut = f(B.gut.name);
      water = f(HEAT_COLUMNS.water.name);
      core = f(HEAT_COLUMNS.coreC.name);
      stomach = f(GUT_COLUMNS.stomachKg.name);
      mobility = f(INJURY_COLUMNS.mobility.name);
      armUse = f(INJURY_COLUMNS.armUse.name);
      strain = f(INJURY_COLUMNS.strain.name);
      fitness = f(FITNESS_COLUMNS.fitness.name);
      fatigue = f(FITNESS_COLUMNS.fatigue.name);
      acute = f(FITNESS_COLUMNS.acuteLoad.name);
      pressure = f(SLEEP_COLUMNS.sleepPressure.name);
    },
    begin,
    run,
    limitTicks: (k) => limits[k],
    endAct: finish,
    heldBy,
    touchOf,
    carryingOf: (slot) => carrying[slot],
    carriedByOf: (slot) => carriedBy[slot],
    settleCarrying() {
      const alive = agents.alive.data;
      for (let slot = 0; slot < agents.highWater; slot++) {
        if (alive[slot] !== 1) continue;
        if (carrying[slot] !== 0) {
          const t = agents.slotOf(carrying[slot]);
          if (t < 0 || carriedBy[t] !== ids[slot]) carrying[slot] = 0;
        }
        if (carriedBy[slot] !== 0) {
          const c = agents.slotOf(carriedBy[slot]);
          if (c < 0 || carrying[c] !== ids[slot]) carriedBy[slot] = 0;
        }
      }
    },
  };
}
