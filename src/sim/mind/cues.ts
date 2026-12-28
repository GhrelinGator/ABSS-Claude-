// Cues: what a mind can attend to (docs/DESIGN.md §4.7.3, §4.8). A cue is a perception, never a
// label: a mind gets "a thing of perceived class 17", never what the thing is for. A cue is a 28-bit
// number, a 4-bit kind and a 24-bit payload, so an association key (cue, act kind) fits in 32 bits.
//
// The class catalogue is built from the world's own catalogues in their order, so a class number
// means the same thing in every run of one version of the code.

import { GROUP_KINDS } from '../world/animals.ts';
import { FoodMaterial, MATERIALS, Material, isFoodMaterial, plantFoodMaterial } from '../world/materials.ts';
import { PLANT_SPECIES } from '../world/plants.ts';

/** Kinds of cue (the top 4 bits). 0 is never a cue, so a zeroed key means "empty". */
export const CueKind = {
  CLASS: 1,
  INDIVIDUAL: 2,
  PLACE: 3,
  LIGHT: 4,
  DAY_LENGTH: 5,
  WARMTH: 6,
  NODE: 7,
  SELF: 8,
  /** What a hand holds, as touch reports it: the class sight would give it lying (§4.16.1). */
  TOUCH: 9,
  /**
   * An act on a thing together with something of the body's: a touch class in hand (§4.16.3), or, with the
   * payload's top bit set, a drive that presses (§4.20.2). A kind past 10 would not fit the keys (§5.13.1).
   */
  TOUCH_ON: 10,
} as const;

/** Largest payload a cue can carry (24 bits). */
export const CUE_PAYLOAD_MAX = 0xffffff;

export function cue(kind: number, payload: number): number {
  if (payload < 0 || payload > CUE_PAYLOAD_MAX || payload !== Math.floor(payload)) {
    throw new RangeError(`cue: payload ${payload} does not fit in 24 bits.`);
  }
  return ((kind << 24) | payload) >>> 0;
}

export function cueKind(c: number): number {
  return c >>> 24;
}

export function cuePayload(c: number): number {
  return c & CUE_PAYLOAD_MAX;
}

/** The cue of untargeted acts (rest, sleep, explore). */
export const SELF_CUE = cue(CueKind.SELF, 0);

/** The touch cue of a held thing of class `c` (§4.16.1). */
export function touchCue(c: number): number {
  return cue(CueKind.TOUCH, c);
}

/**
 * The cue of an act on the thing whose cue is `target` with touch cue `t` in hand (§4.16.3): touch's
 * class × 256 + the target's class. 0 when the target is not a class of thing (a person, or nothing).
 */
export function touchOnCue(t: number, target: number): number {
  if (target >>> 24 !== CueKind.CLASS) return 0;
  return ((CueKind.TOUCH_ON << 24) | ((t & 0xff) << 8) | (target & 0xff)) >>> 0;
}

/** Levels at which a drive presses (§4.20.2): from a third of its range, and from two thirds. The higher holds the lower. */
export const NEED_LEVEL = { PRESSING: 0, HARD: 1 } as const;
export const NEED_LEVELS = 2;
const NEED_FROM = 1 / 3;
const NEED_HARD_FROM = 2 / 3;
/** The highest level a drive of `d` presses at, or -1 when it is slight. */
export function needLevel(d: number): number {
  return d >= NEED_HARD_FROM ? NEED_LEVEL.HARD : d >= NEED_FROM ? NEED_LEVEL.PRESSING : -1;
}

const NEED_ON_FLAG = (CueKind.TOUCH_ON << 24) | (1 << 23);
const NEED_ON_IDS = 1 << 17;
/**
 * The cue of an act on the thing whose cue is `target` while drive `channel` presses at level `level` (§4.20.2):
 * the payload's top bit, the kind of target (2 bits: a class, a person, a place, none), the drive (3), the level (1)
 * and the target's own number (17). 0 when the target is of another kind, or its number does not fit.
 */
export function needOnCue(channel: number, level: number, target: number): number {
  const kind = target >>> 24;
  const id = target & CUE_PAYLOAD_MAX;
  if (id >= NEED_ON_IDS) return 0;
  const what = kind === CueKind.CLASS ? 0 : kind === CueKind.INDIVIDUAL ? 1 : kind === CueKind.PLACE ? 2 : kind === CueKind.SELF ? 3 : -1;
  if (what < 0) return 0;
  return (NEED_ON_FLAG | (what << 21) | (channel << 18) | (level << 17) | id) >>> 0;
}

/** Is `c` a cue of `needOnCue`'s? */
export function isNeedOn(c: number): boolean {
  return c >>> 23 === NEED_ON_FLAG >>> 23;
}

/** How a plant looks: no green leaves, in leaf, or bearing what it bears above ground. */
export const PlantLook = { BARE: 0, LEAF: 1, BEARING: 2 } as const;
const PLANT_LOOKS = 3;

/** Light at the eye, as a band (§4.8). */
export const LightBand = { DARK: 0, DIM: 1, BRIGHT: 2 } as const;
/** Day length and its trend over the year (§4.7.3). */
export const DayLength = { SHORT: 0, LENGTHENING: 1, LONG: 2, SHORTENING: 3 } as const;
/** Air at the skin, as a band (§4.8). */
export const Warmth = { COLD: 0, MILD: 1, HOT: 2 } as const;

/**
 * How far a class can be seen in full light on open ground (§4.8), by group. A class's group is
 * a property of how big and how visible the thing is, not of what it is.
 */
export const SightGroup = {
  /** Things on the ground: herbs, stone, wood, litter, hides, hares, objects. */
  GROUND: 0,
  /** Bushes, reeds, long wood, carcasses. */
  BUSH: 1,
  /** Trees, water, rock shelters. */
  TREE: 2,
  /** Large animals and a person's shape. */
  LARGE: 3,
  /** Fire: smoke by day, glow by night. */
  FIRE: 4,
} as const;

export interface PerceivedClass {
  /** A description for people reading the code and the analysis; minds never see it. */
  readonly name: string;
  readonly group: number;
  /** True if the class is part of a cell's still view (§4.8, rule 1); its class number is then below 64. */
  readonly still: boolean;
}

/**
 * What physics makes of a perceived class: which acts it allows (§4.9.3). Acts and the candidates of a
 * choice read it; a mind never does (it gets only the class number).
 */
export const ClassKind = {
  PLANT: 1,
  HARE: 2,
  CARCASS: 3,
  STONE: 4,
  WOOD: 5,
  LITTER: 6,
  WATER: 7,
  SHELTER: 8,
  HIDE: 9,
  ANIMAL: 10,
  FIGURE: 11,
  FIRE: 12,
  /** A portion of food lying or held (§5.9.5). */
  FOOD: 13,
} as const;

function buildClasses() {
  const classes: PerceivedClass[] = [];
  const kinds: number[] = [];
  const whats: number[] = [];
  let kindNow = 0;
  let whatNow = -1;
  const add = (name: string, group: number, still: boolean): number => {
    classes.push(Object.freeze({ name, group, still }));
    kinds.push(kindNow);
    whats.push(whatNow);
    return classes.length - 1;
  };
  const as = (kind: number, what = -1) => {
    kindNow = kind;
    whatNow = what;
  };
  // Still classes first, so each has a bit in a cell's 64-bit still mask.
  const plant: number[] = [];
  for (const [index, species] of PLANT_SPECIES.entries()) {
    as(ClassKind.PLANT, index);
    // Nut trees are the only trees (§2.15's canopy); berry bushes and reeds stand about head high; the rest are herbs.
    const group = species.name === 'nut' ? SightGroup.TREE : species.woody || species.name === 'reed' ? SightGroup.BUSH : SightGroup.GROUND;
    plant.push(add(`${species.name}, bare`, group, true));
    add(`${species.name}, in leaf`, group, true);
    add(`${species.name}, bearing`, group, true);
  }
  as(ClassKind.HARE);
  const hare = add('hare', SightGroup.GROUND, true);
  as(ClassKind.CARCASS);
  const carcass = add('carcass', SightGroup.BUSH, true);
  // Material classes, by material id: plain (loose stone, or a stone object), edged, small and long wood, hide.
  const plainOf = new Int16Array(MATERIALS.length + 1).fill(-1);
  for (const m of MATERIALS) {
    as(ClassKind.STONE, m.id);
    if (m.id >= Material.FLINT && m.id <= Material.PYRITE) plainOf[m.id] = add(`${m.name}, lying`, SightGroup.GROUND, true);
  }
  as(ClassKind.WOOD, 0);
  const smallWood = add('wood, small', SightGroup.GROUND, true);
  as(ClassKind.WOOD, 1);
  const longWood = add('wood, long', SightGroup.BUSH, true);
  as(ClassKind.LITTER);
  const litter = add('litter', SightGroup.GROUND, true);
  as(ClassKind.WATER);
  const flowing = add('water, flowing', SightGroup.TREE, true);
  const standing = add('water, standing', SightGroup.TREE, true);
  as(ClassKind.SHELTER);
  const overhang = add('rock overhang', SightGroup.TREE, true);
  const cave = add('cave', SightGroup.TREE, true);
  const stillCount = classes.length;
  // Classes seen only fresh: edged stone and hides (objects only), animals, a person's shape, fire.
  const edgedOf = new Int16Array(MATERIALS.length + 1).fill(-1);
  for (const m of MATERIALS) {
    as(ClassKind.STONE, m.id);
    if (m.id >= Material.FLINT && m.id <= Material.PYRITE) edgedOf[m.id] = add(`${m.name}, keen edge`, SightGroup.GROUND, false);
  }
  as(ClassKind.HIDE);
  const hide = add('hide', SightGroup.GROUND, false);
  const animalOf = new Int16Array(16).fill(-1);
  for (const g of GROUP_KINDS) {
    as(ClassKind.ANIMAL, g.kind);
    animalOf[g.kind] = add(g.name, SightGroup.LARGE, false);
  }
  as(ClassKind.FIGURE);
  const figure = add('a person too far away to tell who', SightGroup.LARGE, false);
  as(ClassKind.FIRE);
  const flaming = add('fire, flaming', SightGroup.FIRE, false);
  const smouldering = add('fire, smouldering', SightGroup.FIRE, false);
  // Portions of food (§5.9.5), appended so no earlier class number changes: things on the ground.
  const foodOf = new Int16Array(FoodMaterial.PLANT_FIRST + PLANT_SPECIES.length).fill(-1);
  as(ClassKind.FOOD, FoodMaterial.MEAT);
  foodOf[FoodMaterial.MEAT] = add('meat, a piece', SightGroup.GROUND, false);
  for (const [index, species] of PLANT_SPECIES.entries()) {
    const m = plantFoodMaterial(index);
    as(ClassKind.FOOD, m);
    foodOf[m] = add(`${species.name}, a portion`, SightGroup.GROUND, false);
  }
  if (stillCount > 64) throw new Error(`cues: ${stillCount} still classes do not fit a 64-bit mask.`);
  // A touch-on cue packs two class numbers in 8 bits each (§4.16.3).
  if (classes.length > 256) throw new Error(`cues: ${classes.length} classes do not fit a touch-on cue.`);
  return {
    classes: Object.freeze(classes),
    kindOf: Uint8Array.from(kinds),
    whatOf: Int16Array.from(whats),
    stillCount,
    plant: Object.freeze(plant),
    hare,
    carcass,
    plainOf,
    edgedOf,
    smallWood,
    longWood,
    litter,
    flowing,
    standing,
    overhang,
    cave,
    hide,
    animalOf,
    figure,
    flaming,
    smouldering,
    foodOf,
  };
}

const BUILT = buildClasses();

/** Every perceived class, by class number. */
export const PERCEIVED_CLASSES: readonly PerceivedClass[] = BUILT.classes;

/** Class numbers of the things perception names (read-only lookups; the arrays are not to be written). */
export const CLASS = Object.freeze({
  stillCount: BUILT.stillCount,
  hare: BUILT.hare,
  carcass: BUILT.carcass,
  smallWood: BUILT.smallWood,
  longWood: BUILT.longWood,
  litter: BUILT.litter,
  flowing: BUILT.flowing,
  standing: BUILT.standing,
  overhang: BUILT.overhang,
  cave: BUILT.cave,
  hide: BUILT.hide,
  figure: BUILT.figure,
  flaming: BUILT.flaming,
  smouldering: BUILT.smouldering,
});

/** The class of plant species `species` (its catalogue index) with look `look` (PlantLook). */
export function plantClass(species: number, look: number): number {
  return BUILT.plant[species] + look;
}

/**
 * The class of a lying thing of material id `material`: stone plain or edged, wood small or long, hide, a
 * portion of food (§5.9.5); -1 for none.
 */
export function materialClass(material: number, edged: boolean, long: boolean): number {
  if (material === Material.WOOD) return long ? BUILT.longWood : BUILT.smallWood;
  if (material === Material.HIDE) return BUILT.hide;
  if (isFoodMaterial(material)) return BUILT.foodOf[material];
  if (material < 0 || material >= BUILT.plainOf.length) return -1;
  return edged ? BUILT.edgedOf[material] : BUILT.plainOf[material];
}

/** The class of an animal group of kind `kind` (AnimalKind); -1 for none. */
export function animalClass(kind: number): number {
  return kind >= 0 && kind < BUILT.animalOf.length ? BUILT.animalOf[kind] : -1;
}

export const PLANT_LOOK_COUNT = PLANT_LOOKS;

/** What physics makes of class `c` (ClassKind), 0 for none. */
export function classKind(c: number): number {
  return c >= 0 && c < BUILT.kindOf.length ? BUILT.kindOf[c] : 0;
}

/**
 * Which one of its kind class `c` is: a plant's catalogue index, a stone's material id, 0 for small and
 * 1 for long wood, an animal group's kind, a portion's food material id; -1 for the rest.
 */
export function classWhat(c: number): number {
  return c >= 0 && c < BUILT.whatOf.length ? BUILT.whatOf[c] : -1;
}

/**
 * Is there food in sight in class `c`: a plant bearing (its edible part above ground, §4.8), a carcass, or a portion of
 * food (§5.9.5)? A plant in leaf or bare shows none, and one that keeps its food underground never does.
 */
export function showsFood(c: number): boolean {
  const kind = classKind(c);
  return kind === ClassKind.PLANT ? c === plantClass(BUILT.whatOf[c], PlantLook.BEARING) : kind === ClassKind.CARCASS || kind === ClassKind.FOOD;
}
