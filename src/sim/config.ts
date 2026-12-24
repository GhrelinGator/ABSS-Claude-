// Run configuration. Plain data: everything that distinguishes one run from
// another lives here, and its canonical JSON form is part of every snapshot
// and state hash. Unknown keys are rejected, so a typo cannot silently
// leave a setting at its default.

export interface SimConfig {
  /** Run seed: an unsigned 32-bit integer. */
  readonly seed: number;
  readonly time: {
    /** Ticks per simulated day. 144 means 10-minute ticks. */
    readonly ticksPerDay: number;
    /** Days per simulated year (calendar compression, docs/DESIGN.md §1.1). */
    readonly daysPerYear: number;
  };
  readonly world: {
    readonly widthCells: number;
    readonly heightCells: number;
    /** Side of one environment cell, in metres. */
    readonly cellSizeM: number;
    /**
     * How hemmed in the land is, from 0 (open country) to 1 (a river valley
     * walled by dry uplands). Experiment E3's independent variable; see
     * docs/DESIGN.md §2.10.
     */
    readonly circumscription: number;
  };
  readonly climate: {
    /**
     * Size of year-to-year swings in warmth and wetness (droughts, wet
     * spells, cold years), from 0 (every year alike) upward; 1 is the
     * default. Experiment E1's independent variable; see docs/DESIGN.md §2.11.
     */
    readonly variability: number;
    /**
     * The three temperature numbers of docs/DESIGN.md §2.11 (yearly mean, seasonal and daily swing,
     * °C), replacing 12, 9 and 5. Optional, and kept only when given, so a config without it is the
     * default world and encodes exactly as before. Added in 3.7e (§4.17, T-021): founders' runs take
     * the Hadza's temperatures.
     */
    readonly temperature?: {
      readonly meanC: number;
      readonly seasonalSwingC: number;
      readonly dailySwingC: number;
    };
  };
  readonly genetics: {
    /**
     * Whether genomes carry recessive lethal alleles (docs/DESIGN.md §3.14).
     * Off, founders carry none and none arise: the control of §7.5.
     * Optional in input; defaults to on.
     */
    readonly recessiveLoad: boolean;
  };
  /**
   * The founding population (docs/DESIGN.md §4.9.6), placed at tick 0: how many, and the radius of the
   * disc around a watered point they are spread over, metres. Optional: without it no agents are placed.
   */
  readonly founders?: {
    readonly count: number;
    readonly radiusM: number;
    /**
     * Founders' fat drawn across the spread measured in Hadza adults (docs/DESIGN.md §4.9.6, 4.4g, T-040). Optional, and
     * kept only when given: left out, the spread is on; false gives every founder of a sex the same fat, as before 4.4g.
     */
    readonly fatSpread?: boolean;
  };
  /**
   * The infant clock's factor (docs/DESIGN.md §3.13.1): body years a compressed year in infancy, from
   * 0.2 to 1 (1 is the calendar, the clock before 4.2a). Optional, and kept only when given: without it
   * the body's own constant applies. Added in 4.2a (D-086) for null models and experiments.
   */
  readonly infancy?: {
    readonly clockFactor: number;
  };
}

/** The defaults from docs/DESIGN.md §1.1 and §1.2. */
export function defaultConfig(seed = 1): SimConfig {
  return validateConfig({
    seed,
    time: { ticksPerDay: 144, daysPerYear: 48 },
    world: { widthCells: 512, heightCells: 512, cellSizeM: 100, circumscription: 0.5 },
    climate: { variability: 1 },
    genetics: { recessiveLoad: true },
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function section(where: string, value: unknown, keys: readonly string[], optional: readonly string[] = []): Record<string, unknown> {
  if (!isPlainObject(value)) throw new Error(`Config: "${where}" must be an object.`);
  for (const key of Object.keys(value)) {
    if (!keys.includes(key) && !optional.includes(key)) throw new Error(`Config: unknown key "${where}.${key}".`);
  }
  for (const key of keys) {
    if (!(key in value)) throw new Error(`Config: missing key "${where}.${key}".`);
  }
  return value;
}

function flag(where: string, value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error(`Config: "${where}" must be true or false, got ${String(value)}.`);
  return value;
}

function integer(where: string, value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new Error(`Config: "${where}" must be an integer in [${min}, ${max}], got ${String(value)}.`);
  }
  return value;
}

function fraction(where: string, value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error(`Config: "${where}" must be a number from 0 to 1, got ${String(value)}.`);
  }
  return value;
}

function between(where: string, value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(`Config: "${where}" must be a number from ${min} to ${max}, got ${String(value)}.`);
  }
  return value;
}

function positive(where: string, value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Config: "${where}" must be a positive number, got ${String(value)}.`);
  }
  return value;
}

/** Check a config and return a frozen, normalised copy. Throws on anything unexpected. */
export function validateConfig(input: unknown): SimConfig {
  // "genetics" came in Phase 2.7; configs written before it get its default.
  const root = section('config', input, ['seed', 'time', 'world', 'climate'], ['genetics', 'founders', 'infancy']);
  const time = section('config.time', root.time, ['ticksPerDay', 'daysPerYear']);
  const world = section('config.world', root.world, ['widthCells', 'heightCells', 'cellSizeM', 'circumscription']);
  const climate = section('config.climate', root.climate, ['variability'], ['temperature']);
  // "climate.temperature" came in Phase 3.7e; it is kept only when given, so configs without it are unchanged.
  const temperature =
    climate.temperature === undefined
      ? undefined
      : (() => {
          const t = section('config.climate.temperature', climate.temperature, ['meanC', 'seasonalSwingC', 'dailySwingC']);
          return Object.freeze({
            meanC: between('config.climate.temperature.meanC', t.meanC, -30, 40),
            seasonalSwingC: between('config.climate.temperature.seasonalSwingC', t.seasonalSwingC, 0, 30),
            dailySwingC: between('config.climate.temperature.dailySwingC', t.dailySwingC, 0, 20),
          });
        })();
  const variability = between('config.climate.variability', climate.variability, 0, 5);
  const genetics = section('config.genetics', root.genetics ?? { recessiveLoad: true }, ['recessiveLoad']);
  // "founders" came in Phase 3.3; it is kept only when given, so configs without it are unchanged.
  const founders =
    root.founders === undefined
      ? undefined
      : (() => {
          const fo = section('config.founders', root.founders, ['count', 'radiusM'], ['fatSpread']);
          const kept = {
            count: integer('config.founders.count', fo.count, 0, 1_000_000),
            radiusM: positive('config.founders.radiusM', fo.radiusM),
          };
          // "fatSpread" came in 4.4g; it is kept only when given, so configs without it are unchanged.
          return Object.freeze(
            fo.fatSpread === undefined ? kept : { ...kept, fatSpread: flag('config.founders.fatSpread', fo.fatSpread) },
          );
        })();
  // "infancy" came in 4.2a; it is kept only when given, so configs without it are unchanged. Infancy must
  // end (body age 2.5) before childhood has caught up with the calendar (13), so the factor is at least 0.2.
  const infancy =
    root.infancy === undefined
      ? undefined
      : (() => {
          const inf = section('config.infancy', root.infancy, ['clockFactor']);
          return Object.freeze({ clockFactor: between('config.infancy.clockFactor', inf.clockFactor, 0.2, 1) });
        })();
  const base = {
    seed: integer('config.seed', root.seed, 0, 0xffffffff),
    time: Object.freeze({
      ticksPerDay: integer('config.time.ticksPerDay', time.ticksPerDay, 1, 86400),
      daysPerYear: integer('config.time.daysPerYear', time.daysPerYear, 1, 1000),
    }),
    world: Object.freeze({
      widthCells: integer('config.world.widthCells', world.widthCells, 1, 8192),
      heightCells: integer('config.world.heightCells', world.heightCells, 1, 8192),
      cellSizeM: positive('config.world.cellSizeM', world.cellSizeM),
      circumscription: fraction('config.world.circumscription', world.circumscription),
    }),
    climate: Object.freeze(temperature === undefined ? { variability } : { variability, temperature }),
    genetics: Object.freeze({
      recessiveLoad: flag('config.genetics.recessiveLoad', genetics.recessiveLoad),
    }),
  };
  const withFounders = founders === undefined ? base : { ...base, founders };
  return Object.freeze(infancy === undefined ? withFounders : { ...withFounders, infancy });
}

/** JSON with object keys in sorted order, so equal configs always produce equal text. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('canonicalJson: non-finite number.');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
  }
  throw new Error(`canonicalJson: unsupported value of type ${typeof value}.`);
}

/** Width of the world in metres. */
export function worldWidthM(config: SimConfig): number {
  return config.world.widthCells * config.world.cellSizeM;
}

/** Height of the world in metres. */
export function worldHeightM(config: SimConfig): number {
  return config.world.heightCells * config.world.cellSizeM;
}
