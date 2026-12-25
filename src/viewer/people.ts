// People on the page (docs/DESIGN.md §10.1): what each person is doing, feeling and holding, what it has
// learned, and how each one died. Viewer-only code: it reads the simulation and never writes to it. It
// is kept apart from main.ts, which needs a browser, so that Node's tests can run it.

import {
  COPYING,
  COPYING_COLUMNS,
  GUT_COLUMNS,
  LEDGER,
  LEDGER_COLUMNS,
  LEXICON_COLUMNS,
  MEMORY_COLUMNS,
  SIGNALS,
  bondAfter,
  lexiconMeaning,
  worldWidthM,
  netGivesNow,
  acts,
  clock,
  cues,
  heat,
  injury,
  interoception,
  materials,
  metabolism,
  perception,
  plants,
} from '../sim/index.ts';
import type { RoArray, Sim, SimView } from '../sim/index.ts';
import { PLANT_NAMES } from './render.ts';

const { Act } = acts;
const { Motion } = perception;
const { CueKind, ClassKind, CLASS, PlantLook } = cues;

// ---------------------------------------------------------------- who lived, and how each died

/** One person the page has seen: born or placed, and, once dead, when and of what. */
export interface PersonRecord {
  readonly id: number;
  /** metabolism.Sex. */
  readonly sex: number;
  /** Tick of birth (founders are formed already grown, so theirs lies before tick 0). */
  readonly born: number;
  /** Where it last stood, metres; where it died, once dead. */
  x: number;
  y: number;
  /** Tick of death; -1 while alive. */
  diedAt: number;
  /**
   * metabolism.DeathCause of its death. One cause when it is known; several when people died of
   * different causes in the same tick, so the page cannot tell whose was whose; none if no cause was
   * counted (which would be a fault).
   */
  causes: number[];
}

/**
 * Watches the people in a run, tick by tick, and keeps a record of each: the simulation counts deaths
 * only by cause (`body.deaths`), so a person's own cause is read from which count rose in the tick it
 * disappeared. Call `observe` once after every tick, from the run's first tick on: a step of many ticks
 * at once can join deaths of different causes into one ambiguous record.
 */
export class PeopleWatch {
  /** Every person seen, by id, in the order first seen. */
  readonly people = new Map<number, PersonRecord>();
  private readonly view: SimView;
  private lastCount = -1;
  private lastDeaths = -1;
  private before = new Float64Array(0);
  /** The living: slot and record, in slot order. */
  private slots: number[] = [];
  private records: PersonRecord[] = [];

  constructor(view: SimView) {
    this.view = view;
  }

  /** The living, in slot order, as [slot, record]. */
  living(): ReadonlyArray<readonly [number, PersonRecord]> {
    return this.slots.map((slot, n) => [slot, this.records[n]] as const);
  }

  /** The slot of a living person, or -1. */
  slotOf(id: number): number {
    const n = this.records.findIndex((r) => r.id === id);
    return n < 0 ? -1 : this.slots[n];
  }

  observe(): void {
    const agents = this.view.agents;
    const deaths = this.view.readings(metabolism.BODY_PARTS.deaths);
    let total = 0;
    if (deaths) for (let c = 0; c < deaths.length; c++) total += deaths[c];
    if (agents.count !== this.lastCount || total !== this.lastDeaths) this.reconcile(deaths);
    this.lastCount = agents.count;
    this.lastDeaths = total;
    // Where each living person stands now: once it is gone, its slot is cleared.
    const x = agents.column('x');
    const y = agents.column('y');
    for (let n = 0; n < this.slots.length; n++) {
      const s = this.slots[n];
      this.records[n].x = x[s];
      this.records[n].y = y[s];
    }
  }

  private reconcile(deaths: RoArray | null): void {
    const agents = this.view.agents;
    const alive = agents.column('alive');
    const ids = agents.column('id');
    const sex = agents.column(metabolism.BODY_COLUMNS.sex.name);
    const born = agents.column(metabolism.BODY_COLUMNS.born.name);
    const x = agents.column('x');
    const y = agents.column('y');
    const slots: number[] = [];
    const records: PersonRecord[] = [];
    const seen = new Set<number>();
    for (let s = 0; s < agents.highWater; s++) {
      if (alive[s] !== 1) continue;
      const id = ids[s];
      seen.add(id);
      let record = this.people.get(id);
      if (!record) {
        record = { id, sex: sex[s], born: born[s], x: x[s], y: y[s], diedAt: -1, causes: [] };
        this.people.set(id, record);
      }
      slots.push(s);
      records.push(record);
    }
    const gone = this.records.filter((r) => !seen.has(r.id));
    if (gone.length > 0) {
      // Which counts rose since the last tick, once per death.
      const rose: number[] = [];
      for (let c = 1; deaths && c < deaths.length; c++) {
        const more = deaths[c] - (this.before[c] ?? 0);
        for (let k = 0; k < more; k++) rose.push(c);
      }
      const distinct = [...new Set(rose)];
      for (const record of gone) {
        record.diedAt = this.view.tick;
        record.causes = distinct.length === 1 || (gone.length === 1 && rose.length === 1) ? [rose[0]] : distinct;
      }
    }
    if (deaths) this.before = Float64Array.from(deaths);
    this.slots = slots;
    this.records = records;
  }
}

// ---------------------------------------------------------------- words

/** Words for each cause of death (index: metabolism.DeathCause). */
export const DEATH_WORDS: Readonly<Record<number, string>> = {
  [metabolism.DeathCause.STARVATION]: 'hunger',
  [metabolism.DeathCause.DEHYDRATION]: 'thirst',
  [metabolism.DeathCause.HYPERTHERMIA]: 'heat',
  [metabolism.DeathCause.HYPOTHERMIA]: 'cold',
  [metabolism.DeathCause.SHOCK]: 'blood loss',
  [metabolism.DeathCause.INFECTION]: 'infection',
  [metabolism.DeathCause.LIGHTNING]: 'lightning',
  [metabolism.DeathCause.OLD_AGE]: 'old age',
  [metabolism.DeathCause.CONGENITAL]: 'inherited disorder',
  [metabolism.DeathCause.POISONING]: 'poison',
  [metabolism.DeathCause.ANIMAL]: 'animals',
  [metabolism.DeathCause.BLOWS]: 'blows from a person',
};

/** "thirst", "thirst or hunger", or "a cause not recorded". */
export function causeWords(causes: readonly number[]): string {
  if (causes.length === 0) return 'a cause not recorded';
  return causes.map((c) => DEATH_WORDS[c] ?? `cause ${c}`).join(' or ');
}

/** "day 9 of year 1, 14:20". */
export function momentWords(sim: Sim, tick: number): string {
  const minutes = Math.floor(clock.dayFraction(sim.config, tick) * 1440);
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `day ${clock.dayOfYear(sim.config, tick) + 1} of year ${clock.yearIndex(sim.config, tick) + 1}, ${hh}:${mm}`;
}

/** A plain name for a perceived class, as the page writes it (minds only ever get the number). */
export function classWords(c: number): string {
  const kind = cues.classKind(c);
  const what = cues.classWhat(c);
  switch (kind) {
    case ClassKind.PLANT: {
      const species = plants.PLANT_SPECIES[what];
      const name = (PLANT_NAMES[species?.name ?? ''] ?? species?.name ?? 'plant').toLowerCase();
      const look = (c - cues.plantClass(what, PlantLook.BARE)) | 0;
      return look === PlantLook.BEARING ? `${name} (bearing)` : look === PlantLook.BARE ? `${name} (bare)` : name;
    }
    case ClassKind.HARE:
      return 'a hare';
    case ClassKind.CARCASS:
      return 'a carcass';
    case ClassKind.STONE: {
      const name = materials.MATERIALS.find((m) => m.id === what)?.name ?? 'stone';
      const stone = name === 'pyrite' ? 'iron sulfide' : name;
      return (cues.PERCEIVED_CLASSES[c]?.name ?? '').includes('edge') ? `${stone} with a keen edge` : stone;
    }
    case ClassKind.WOOD:
      return c === CLASS.longWood ? 'a long piece of wood' : 'a stick';
    case ClassKind.LITTER:
      return 'dead leaves and grass';
    case ClassKind.WATER:
      return c === CLASS.flowing ? 'flowing water' : 'standing water';
    case ClassKind.SHELTER:
      return c === CLASS.cave ? 'a cave' : 'a rock overhang';
    case ClassKind.HIDE:
      return 'a hide';
    case ClassKind.ANIMAL: {
      const name = cues.PERCEIVED_CLASSES[c]?.name ?? 'animal';
      return name === 'cat' ? 'a big cat' : name === 'aurochs' ? 'an aurochs' : name === 'deer' ? 'deer' : `a ${name}`;
    }
    case ClassKind.FIGURE:
      return 'someone too far off to tell who';
    case ClassKind.FIRE:
      return c === CLASS.flaming ? 'a fire' : 'smouldering embers';
    case ClassKind.FOOD: {
      if (what === materials.FoodMaterial.MEAT) return 'a piece of meat';
      const species = plants.PLANT_SPECIES[materials.foodSpecies(what)];
      return FOOD_WORDS[species?.name ?? ''] ?? 'some food';
    }
    default:
      return cues.PERCEIVED_CLASSES[c]?.name ?? 'something';
  }
}

/** A portion of each plant's food, in words (§5.9). */
const FOOD_WORDS: Readonly<Record<string, string>> = {
  grass: 'a handful of grass seed',
  tuber: 'some tubers',
  berry: 'a handful of berries',
  nut: 'a handful of nuts',
  greens: 'a bunch of greens',
  bitterRoot: 'some bitter roots',
  nightshade: 'a handful of nightshade berries',
  reed: 'some reed roots',
};

function isFood(c: number): boolean {
  return cues.cueKind(c) === CueKind.CLASS && cues.classKind(cues.cuePayload(c)) === ClassKind.FOOD;
}

/** A plain name for what an act was aimed at; '' for acts aimed at nothing (rest, sleep, explore). */
export function cueWords(c: number): string {
  const kind = cues.cueKind(c);
  const payload = cues.cuePayload(c);
  if (kind === CueKind.CLASS) return classWords(payload);
  if (kind === CueKind.INDIVIDUAL) return `person #${payload}`;
  if (kind === CueKind.PLACE) return 'a place it remembers';
  return '';
}

/** A pull (§5.14.4) in words: the act, and the kind of thing it is toward ("people" for persons). */
function pullWords(act: number, kind: number): string {
  const person = cues.cueKind(kind) === CueKind.CLASS && cues.classKind(cues.cuePayload(kind)) === ClassKind.FIGURE;
  const what = person ? 'people' : cueWords(kind);
  switch (act) {
    case Act.CONSUME:
      return isWater(kind) ? `drinking ${what}` : `eating ${what}`;
    case Act.PICK_UP:
      return `taking up ${what}`;
    case Act.DROP:
      return `putting down ${what}`;
    case Act.STRIKE:
      return `striking ${what}`;
    case Act.MANIPULATE:
      return `working ${what}`;
    case Act.APPROACH:
      return `going to ${what}`;
    case Act.GIVE:
      return `giving to ${what}`;
    case Act.TAKE:
      return `taking from ${what}`;
    case Act.TOUCH:
      return `touching ${what}`;
    case Act.FOLLOW:
      return `following ${what}`;
    case Act.ATTEND:
      return `watching ${what}`;
    case Act.MATE:
      return `mating with ${what}`;
    case Act.SIGNAL:
      return `calling and gesturing at ${what}`;
    default:
      return what;
  }
}

/** As cueWords, with "the" before a plant, so that "by the nut tree" reads as English. */
function theWords(c: number): string {
  const words = cueWords(c);
  if (cues.cueKind(c) === CueKind.CLASS && cues.classKind(cues.cuePayload(c)) === ClassKind.PLANT) return `the ${words}`;
  return words;
}

function isWater(c: number): boolean {
  return cues.cueKind(c) === CueKind.CLASS && cues.classKind(cues.cuePayload(c)) === ClassKind.WATER;
}

function isMeat(c: number): boolean {
  if (cues.cueKind(c) !== CueKind.CLASS) return false;
  const k = cues.classKind(cues.cuePayload(c));
  return k === ClassKind.CARCASS || k === ClassKind.HARE;
}

function isUnderground(c: number): boolean {
  if (cues.cueKind(c) !== CueKind.CLASS) return false;
  const p = cues.cuePayload(c);
  return cues.classKind(p) === ClassKind.PLANT && plants.PLANT_SPECIES[cues.classWhat(p)]?.visible === false;
}

/** Bushes and trees are picked from; herbs are eaten where they grow. */
function isPicked(c: number): boolean {
  if (cues.cueKind(c) !== CueKind.CLASS) return false;
  const p = cues.cuePayload(c);
  const species = cues.classKind(p) === ClassKind.PLANT ? plants.PLANT_SPECIES[cues.classWhat(p)] : undefined;
  return species !== undefined && (species.woody || species.name === 'nut');
}

/**
 * Names of the seven drive channels the page shows: interoception.Channel 0–5 and, since 4.2's rest, separation
 * (§5.12.4). Mating is always 0 until `mate` is built and is left out.
 */
export const DRIVE_NAMES = ['Hunger', 'Thirst', 'Cold', 'Heat', 'Pain', 'Tiredness', 'Separation'] as const;
const DRIVE_CHANNELS = [0, 1, 2, 3, 4, 5, interoception.Channel.SEPARATION] as const;
const DRIVE_ADJECTIVES = ['hungry', 'thirsty', 'cold', 'hot', 'in pain', 'tired', 'feeling separation'] as const;
const DRIVE_STRONG = ['very hungry', 'very thirsty', 'very cold', 'very hot', 'in great pain', 'very tired', 'feeling strong separation'] as const;

/** The drives at or above `from`, strongest first, as words: "very thirsty, hungry". */
export function driveWords(drives: ArrayLike<number>, from = 0.4): string {
  const felt: Array<[number, string]> = [];
  for (let c = 0; c < DRIVE_ADJECTIVES.length; c++) {
    const d = drives[c];
    if (d >= from) felt.push([d, d >= 0.75 ? DRIVE_STRONG[c] : DRIVE_ADJECTIVES[c]]);
  }
  felt.sort((a, b) => b[0] - a[0]);
  return felt.map(([, w]) => w).join(', ');
}

// ---------------------------------------------------------------- tokens on the page

const CONSONANTS = 'bdfgklmnprstvz';
const VOWELS = 'aeiou';

/**
 * A token as the page writes it (§6.8.5): its 32-bit id spelt as three syllables, so that two people's tokens can be
 * told apart and compared by eye. Only the page spells tokens; a mind has the id, never a sound.
 */
export function tokenWords(tok: number): string {
  let v = tok >>> 0;
  let out = '';
  for (let i = 0; i < 3; i++) {
    const syllable = v % (CONSONANTS.length * VOWELS.length);
    v = Math.floor(v / (CONSONANTS.length * VOWELS.length));
    out += CONSONANTS[Math.floor(syllable / VOWELS.length)] + VOWELS[syllable % VOWELS.length];
  }
  return out;
}

// ---------------------------------------------------------------- reading a person

export interface PersonReader {
  /** Fetch the columns afresh: call once before reading, each time the run has moved on. */
  refresh(): void;
  /** What it is doing now, in words: "walking to flowing water to drink", "asleep". */
  doing(slot: number): string;
  /** What its hands hold, in words; empty for empty hands. */
  holding(slot: number): string[];
  /** Its drives now (0 to 1), in DRIVE_NAMES's order, written into `out`. */
  drives(slot: number, out: Float64Array): void;
  /** Its body as labelled lines. */
  body(slot: number): Array<[string, string]>;
  /** What its memory holds, in words. */
  learned(slot: number): string;
  /** The persons its ledger holds (§5.10), in words: how many, the most seen, gives and harm. */
  known(slot: number): string;
  /** Its lexicon (§6.8.5), in words: the tokens it holds and what those it understands mean to it. */
  words(slot: number): string;
  /** "woman, 31" */
  who(slot: number): string;
}

export function createPersonReader(sim: Sim, view: SimView): PersonReader {
  const feel = interoception.createInteroception(sim);
  const channels = new Float64Array(interoception.CHANNELS);
  const perYear = clock.ticksPerYear(sim.config);
  const minutesPerTick = clock.minutesPerTick(sim.config);
  const A = acts.ACT_COLUMNS;
  const S = perception.SEEN_COLUMNS;
  const B = metabolism.BODY_COLUMNS;
  const H = heat.HEAT_COLUMNS;
  const I = injury.INJURY_COLUMNS;
  const M = MEMORY_COLUMNS;
  const col = (name: string): RoArray => view.agents.column(name);

  function massOf(slot: number): { lean: number; fat: number } {
    const lean = col(B.leanKg.name)[slot];
    const fat = metabolism.fatKgOf(col(B.energy.name)[slot], col(B.gut.name)[slot], lean);
    return { lean, fat: fat > 0 ? fat : 0 };
  }

  function ageOf(slot: number): number {
    return (view.tick - col(B.born.name)[slot]) / perYear;
  }

  return {
    refresh() {
      feel.refresh();
    },

    who(slot) {
      const female = col(B.sex.name)[slot] === metabolism.Sex.FEMALE;
      const age = ageOf(slot);
      const word = age < 15 ? (female ? 'girl' : 'boy') : female ? 'woman' : 'man';
      return `${word}, ${Math.floor(age)}`;
    },

    doing(slot) {
      const kind = col(A.actKind.name)[slot];
      const c = col(A.actCue.name)[slot];
      const motion = col(S.seenMotion.name)[slot];
      const worked = col(S.seenAct.name)[slot];
      const moving = motion === Motion.WALKING || motion === Motion.RUNNING;
      const going = motion === Motion.RUNNING ? 'running' : 'walking';
      const what = theWords(c) || 'something';
      switch (kind) {
        case Act.CONSUME: {
          if (isFood(c)) return worked === Act.CONSUME || !moving ? `eating ${what}` : `${going} to ${what} to eat it`;
          const verb = isWater(c) ? 'drinking' : isMeat(c) ? 'eating meat from a carcass' : isUnderground(c) ? `digging up ${what}` : isPicked(c) ? `picking from ${what}` : `eating ${what}`;
          if (worked === Act.CONSUME) return isWater(c) ? `drinking ${what}` : verb;
          if (moving) return `${going} to ${what} to ${isWater(c) ? 'drink' : 'eat'}`;
          return verb;
        }
        case Act.APPROACH:
          // A walk to where a person was last seen (§5.18.4): it does not know where that person is now.
          if (col(A.actSource.name)[slot] === acts.PERSON_PLACE) return `${moving ? going : 'going'} back to where ${what} was last seen`;
          if (worked === Act.APPROACH) return `by ${what}`;
          return `${moving ? going : 'going'} to ${what}`;
        case Act.AVOID:
          return `${motion === Motion.RUNNING ? 'running from' : 'keeping away from'} ${what}`;
        case Act.EXPLORE:
          return 'wandering, looking around';
        case Act.REST:
          return 'resting';
        case Act.SLEEP:
          return motion === Motion.ASLEEP ? 'asleep' : 'lying down to sleep';
        case Act.PICK_UP: {
          // From a plant or a carcass, a portion of its food is gathered to hold (§5.9.2).
          const p = cues.cueKind(c) === CueKind.CLASS ? cues.classKind(cues.cuePayload(c)) : 0;
          if (p === ClassKind.PLANT || p === ClassKind.CARCASS) {
            const gathering = p === ClassKind.CARCASS ? 'cutting meat from a carcass to carry' : isUnderground(c) ? `digging up ${what} to carry` : `gathering from ${what} to carry`;
            return worked === Act.PICK_UP ? gathering : `${moving ? going : 'going'} to ${what} to gather food`;
          }
          return worked === Act.PICK_UP ? `picking up ${what}` : `${moving ? going : 'going'} to pick up ${what}`;
        }
        case Act.DROP:
          return 'putting down what it holds';
        case Act.STRIKE:
          return worked === Act.STRIKE ? `striking ${what}` : `${moving ? going : 'going'} to strike ${what}`;
        case Act.MANIPULATE:
          return `knocking or rubbing what it holds against ${what}`;
        case Act.GIVE:
          return worked === Act.GIVE ? `handing something to ${what}` : `${moving ? going : 'going'} to hand something to ${what}`;
        case Act.TAKE:
          return worked === Act.TAKE ? `pulling at what ${what} holds` : `${moving ? going : 'going'} to take what ${what} holds`;
        case Act.TOUCH:
          return worked === Act.TOUCH ? `pressed against ${what}` : `${moving ? going : 'going'} to ${what} to touch`;
        case Act.FOLLOW:
          return worked === Act.FOLLOW ? `keeping up with ${what}` : `${moving ? going : 'going'} after ${what}`;
        case Act.ATTEND:
          return `watching ${what}`;
        case Act.MATE:
          // Mutual (§5.13.3): beside the person, waiting for it to choose the same, or mating once it does.
          return worked === Act.MATE ? `beside ${what}, to mate` : `${moving ? going : 'going'} to ${what} to mate`;
        case Act.SIGNAL:
          // A bout of voice and gesture (§6.8.1), once within voice range of the person.
          return worked === Act.SIGNAL ? `calling and gesturing at ${what}` : `${moving ? going : 'going'} toward ${what} to call to it`;
        default:
          return 'nothing yet';
      }
    },

    holding(slot) {
      const held = col(perception.HELD_COLUMN);
      const objects = view.store(materials.OBJECT_STORE);
      const out: string[] = [];
      for (let h = 0; h < 2; h++) {
        const id = held[slot * 2 + h];
        if (!(id > 0)) continue;
        let o = -1;
        const ids = objects.column('id');
        const alive = objects.column('alive');
        for (let s = 0; s < objects.highWater; s++) {
          if (alive[s] === 1 && ids[s] === id) {
            o = s;
            break;
          }
        }
        if (o < 0) continue;
        const material = objects.column('material')[o];
        const length = objects.column('length')[o];
        const mass = objects.column('mass')[o];
        const c = perception.touchClass(material, objects.column('edge')[o], length);
        const name = c >= 0 ? classWords(c) : materials.MATERIALS.find((m) => m.id === material)?.name ?? 'a thing';
        const grams = mass * 1000;
        const size = length < 0.01 ? `${Math.max(1, Math.round(length * 1000))} mm` : length < 1 ? `${Math.round(length * 100)} cm` : `${length.toFixed(1)} m`;
        out.push(`${name} (${size}, ${grams < 1000 ? `${Math.max(1, Math.round(grams))} g` : `${mass.toFixed(1)} kg`})`);
      }
      return out;
    },

    drives(slot, out) {
      feel.read(slot, channels, 0);
      for (let c = 0; c < DRIVE_NAMES.length; c++) out[c] = channels[DRIVE_CHANNELS[c]];
    },

    body(slot) {
      const rows: Array<[string, string]> = [];
      const { lean, fat } = massOf(slot);
      const mass = lean + fat;
      rows.push(['Body', `${mass.toFixed(0)} kg, of it ${fat.toFixed(1)} kg fat (${Math.round((fat / mass) * 100)}%)`]);
      const core = col(H.coreC.name)[slot];
      if (core > 0) {
        const short = heat.fullWaterKg(lean) - col(H.water.name)[slot];
        rows.push(['Core', `${core.toFixed(1)} °C`]);
        // The shell, mean skin temperature (DESIGN.md §3.9.1), when the body has one.
        if (view.agents.hasColumn(heat.SHELL_COLUMN.name)) rows.push(['Skin', `${col(heat.SHELL_COLUMN.name)[slot].toFixed(1)} °C`]);
        rows.push(['Water', short > 0.05 ? `${short.toFixed(1)} kg short of full (${Math.round((short / mass) * 100)}% of its weight; ${Math.round(heat.HEAT.fatalDeficitShare * 100)}% kills)` : 'full']);
      }
      const stomach = col(GUT_COLUMNS.stomachKg.name)[slot];
      const gut = col(B.gut.name)[slot];
      rows.push(['Eaten, not yet absorbed', gut < 1 && stomach < 0.01 ? 'nothing' : `${Math.round(gut)} kcal${stomach >= 0.01 ? `, ${stomach.toFixed(2)} kg in the stomach` : ''}`]);
      const ills: string[] = [];
      const wound = col(I.woundCm2.name)[slot];
      const bleed = col(I.bleedMlMin.name)[slot];
      if (wound >= 0.5) ills.push(`open wounds ${wound.toFixed(0)} cm²${bleed >= 0.5 ? `, bleeding ${bleed.toFixed(0)} mL a minute` : ''}`);
      const burn = col(I.burnShare.name)[slot];
      if (burn >= 0.005) ills.push(`burns over ${Math.round(burn * 100)}% of the skin`);
      if (col(I.legBroken.name)[slot] > 0) ills.push('a broken leg');
      if (col(I.armBroken.name)[slot] > 0) ills.push('a broken arm');
      if (col(I.strain.name)[slot] >= 0.05) ills.push('a strain');
      if (col(I.woundInfection.name)[slot] >= 0.05) ills.push('an infected wound');
      if (col(I.gutInfection.name)[slot] >= 0.05) ills.push('a gut infection');
      const fever = col(I.feverC.name)[slot];
      if (fever >= 0.3) ills.push(`a fever of ${fever.toFixed(1)} °C`);
      if (col(GUT_COLUMNS.poisonActive.name)[slot] > 0.05) ills.push('poisoned by something it ate');
      rows.push(['Hurt or ill', ills.length > 0 ? ills.join(', ') : 'no']);
      const mobility = col(I.mobility.name)[slot];
      if (mobility > 0 && mobility < 0.95) rows.push(['Can move at', `${Math.round(mobility * 100)}% of its pace`]);
      const started = col(A.actStart.name)[slot];
      if (col(A.actKind.name)[slot] !== Act.NONE && started >= 0) {
        const minutes = (view.tick - started) * minutesPerTick;
        rows.push(['This act began', minutes < 60 ? `${Math.round(minutes)} minutes ago` : `${(minutes / 60).toFixed(1)} hours ago`]);
      }
      return rows;
    },

    learned(slot) {
      const associations = col(M.memCount.name)[slot];
      const nodes = col(M.nodeId.name);
      const nodeWidth = view.agents.columnWidth(M.nodeId.name);
      let held = 0;
      for (let n = 0; n < nodeWidth; n++) if (nodes[slot * nodeWidth + n] !== 0) held++;
      const places = col(M.placeId.name);
      const placeWidth = view.agents.columnWidth(M.placeId.name);
      let known = 0;
      for (let n = 0; n < placeWidth; n++) if (places[slot * placeWidth + n] !== 0) known++;
      const base = `${associations} things it expects after doing something; ${known} place${known === 1 ? '' : 's'} where something helped; ${held} hidden cause${held === 1 ? '' : 's'} set aside`;
      // Pulls toward what it saw others do while watching them (§5.14.4), as strong as they are now.
      const pAct = col(COPYING_COLUMNS.pullAct.name);
      const pOn = col(COPYING_COLUMNS.pullOn.name);
      const pS = col(COPYING_COLUMNS.pullS.name);
      const pAt = col(COPYING_COLUMNS.pullAt.name);
      const halfLife = COPYING.pullHalfLifeDays * sim.config.time.ticksPerDay;
      const pulls: Array<[string, number]> = [];
      for (let q = 0; q < COPYING.pulls; q++) {
        const i = slot * COPYING.pulls + q;
        if (!(pS[i] > 0)) continue;
        const now = pS[i] * Math.pow(0.5, (view.tick - pAt[i]) / halfLife);
        if (now >= 0.05) pulls.push([pullWords(pAct[i], pOn[i]), now]);
      }
      if (pulls.length === 0) return base;
      pulls.sort((a, b) => b[1] - a[1]);
      return `${base}; drawn to what it saw others do: ${pulls.map(([w, n]) => `${w} ${n.toFixed(2)}`).join(', ')}`;
    },

    known(slot) {
      const L = LEDGER.entries;
      const ids = col(LEDGER_COLUMNS.ledId.name);
      const seenH = col(LEDGER_COLUMNS.ledSeenH.name);
      const eatH = col(LEDGER_COLUMNS.ledEatH.name);
      const net = col(LEDGER_COLUMNS.ledNet.name);
      const netAt = col(LEDGER_COLUMNS.ledNetAt.name);
      const harm = col(LEDGER_COLUMNS.ledHarm.name);
      const entries: number[] = [];
      for (let e = slot * L; e < (slot + 1) * L; e++) if (ids[e] !== 0) entries.push(e);
      if (entries.length === 0) return 'no one yet';
      entries.sort((a, b) => seenH[b] - seenH[a] || ids[a] - ids[b]);
      const hours = (h: number) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${h.toFixed(h < 10 ? 1 : 0)} h`);
      const most = entries.slice(0, 3).map((e) => {
        const eating = seenH[e] > 0 ? Math.round((eatH[e] / seenH[e]) * 100) : 0;
        return `#${ids[e]} (seen ${hours(seenH[e])}${eating > 0 ? `, eating ${eating}% of it` : ''})`;
      });
      const parts = [`${entries.length} ${entries.length === 1 ? 'person' : 'people'} by sight; most seen ${most.join(', ')}`];
      const gives: string[] = [];
      for (const e of entries) {
        if (netAt[e] === 0) continue;
        const now = netGivesNow(net[e], netAt[e], view.tick, sim.config.time.ticksPerDay);
        if (Math.abs(now) >= 0.05) gives.push(`#${ids[e]} ${now > 0 ? '+' : '−'}${Math.abs(now).toFixed(1)}`);
      }
      if (gives.length > 0) parts.push(`things handed, received less given, fading: ${gives.slice(0, 4).join(', ')}`);
      const hurt = entries.filter((e) => harm[e] > 0).sort((a, b) => harm[b] - harm[a] || ids[a] - ids[b]);
      if (hurt.length > 0) parts.push(`struck by ${hurt.slice(0, 3).map((e) => `#${ids[e]} (pain ${harm[e].toFixed(2)})`).join(', ')}`);
      // Bonds as they stand now, fading over absence (§5.12.3), and the co-reared mark (§5.12.2).
      const bond = col(LEDGER_COLUMNS.ledBond.name);
      const seenAt = col(LEDGER_COLUMNS.ledSeenAt.name);
      const rearH = col(LEDGER_COLUMNS.ledRearH.name);
      const bonds = entries
        .map((e) => [e, bondAfter(bond[e], view.tick - seenAt[e], sim.config.time.ticksPerDay)] as const)
        .filter(([, b]) => b >= 0.05)
        .sort((a, b) => b[1] - a[1] || ids[a[0]] - ids[b[0]]);
      if (bonds.length > 0) parts.push(`bonds ${bonds.slice(0, 3).map(([e, b]) => `#${ids[e]} ${b.toFixed(2)}`).join(', ')}`);
      const reared = entries.filter((e) => rearH[e] >= LEDGER.coRearedHours);
      if (reared.length > 0) parts.push(`reared beside ${reared.slice(0, 4).map((e) => `#${ids[e]}`).join(', ')}`);
      return parts.join('; ');
    },

    words(slot) {
      const L = SIGNALS.lexicon;
      const tok = col(LEXICON_COLUMNS.lexTok.name);
      const ref = col(LEXICON_COLUMNS.lexRef.name);
      const w = col(LEXICON_COLUMNS.lexW.name);
      const base = slot * L;
      // Each token once, with what it means to this person (0: nothing yet) and the weight of that meaning.
      const tokens = new Map<number, [number, number]>();
      for (let e = base; e < base + L; e++) {
        const t = tok[e];
        if (t === 0) continue;
        if (!tokens.has(t)) tokens.set(t, [lexiconMeaning(tok, ref, w, base, t), 0]);
        const entry = tokens.get(t)!;
        if (entry[0] !== 0 && ref[e] === entry[0]) entry[1] = w[e];
      }
      if (tokens.size === 0) return 'none yet';
      const placeColumns = Math.ceil(worldWidthM(sim.config) / perception.PERCEPTION.placeM);
      const meaningWords = (c: number): string => {
        const kind = cues.cueKind(c);
        const payload = cues.cuePayload(c);
        if (kind === CueKind.PLACE) {
          const half = perception.PERCEPTION.placeM / 2;
          const x = ((payload % placeColumns) * perception.PERCEPTION.placeM + half) / 1000;
          const y = (Math.floor(payload / placeColumns) * perception.PERCEPTION.placeM + half) / 1000;
          return `the place around ${x.toFixed(1)} km, ${y.toFixed(1)} km`;
        }
        if (kind === CueKind.NODE) return 'a hidden cause it set aside';
        if (kind === CueKind.INDIVIDUAL && payload === view.agents.column('id')[slot]) return 'itself';
        return theWords(c) || 'something';
      };
      const meant = [...tokens].filter(([, [m]]) => m !== 0).sort((a, b) => b[1][1] - a[1][1] || a[0] - b[0]);
      const unread = tokens.size - meant.length;
      const parts = [`${tokens.size} token${tokens.size === 1 ? '' : 's'}`];
      if (meant.length > 0) parts.push(`“${meant.slice(0, 5).map(([t, [m]]) => `${tokenWords(t)}” for ${meaningWords(m)}`).join(', “')}${meant.length > 5 ? `, and ${meant.length - 5} more` : ''}`);
      if (unread > 0) parts.push(`${unread} heard without a meaning yet`);
      return parts.join('; ');
    },
  };
}
