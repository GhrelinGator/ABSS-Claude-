// Heat and water: a body's temperature, what holding it costs in shivering and
// sweat, the body's water, and death by dehydration, heat, or cold
// (docs/DESIGN.md §3.2, §3.9).
//
// What the body is in (air, sky, sun, wind, rain, fire, hides, other bodies
// against it) arrives in the surroundings columns, written each tick by
// body.exposure (exposure.ts) or by a test fixture. This system only does the
// body's physics; it never reads the world.

import { ticksPerYear } from '../core/clock.ts';
import { exp, pow } from '../core/dmath.ts';
import { defineSystem } from '../core/registry.ts';
import type { SystemDef } from '../core/registry.ts';
import type { ColumnSpec } from '../core/store.ts';
import type { Sim, SimState } from '../sim.ts';
import { BODY_COLUMNS, DeathCause, Effort, METABOLISM, Sex, basalKcalPerDay, deathDoor, fatKgOf } from './metabolism.ts';
import { bodyYears, clockFactorOf } from './lifecourse.ts';

export const HEAT = {
  /** Core temperature a body starts at and returns to, °C. */
  coreC: 37,
  /** Heat capacity of the body, J per kg per °C. */
  heatCapacityJPerKgK: 3470,
  /** The body aims to undo a core temperature error over this long, s [estimate]. */
  restoreSeconds: 1800,
  /** Skin area = this × mass^(2/3), m² (Meeh's form, fitted to DuBois's formula for adults) [estimate]. */
  skinAreaPerKg23: 0.11,
  /** Convection: W/m²K per √(m/s) of air speed past the body; the slowest air counted, m/s. */
  convectionPerRootMs: 8.3,
  slowestAirMs: 0.2,
  /** Long-wave radiation between skin and surroundings, W/m²K. */
  radiationWPerM2K: 4.7,
  /** Share of the skin facing a source of sun or fire, and the shares of each it absorbs. */
  facingShare: 0.25,
  sunAbsorbed: 0.7,
  fireAbsorbed: 0.95,
  /** One clo of insulation, m²K/W. */
  cloM2KPerW: 0.155,
  /** Share of a hide's insulation lost when soaked, and the rain on the body that soaks it, mm/h [estimates]. */
  wetHideLoss: 0.5,
  soakingRainMmH: 1,
  /** Breath (ISO 7933): warming, W per W made per °C below 34; evaporation, per W made per kPa below 5.87. */
  breathWarming: 0.0014,
  breathWarmingC: 34,
  breathEvaporation: 0.0173,
  breathVapourKPa: 5.87,
  /** Water diffusing through dry skin, W/m² per kPa below 5.32 (Fanger's form, halved) [estimate]. */
  skinDiffusionWPerM2KPa: 1.7,
  skinDiffusionKPa: 5.32,
  /** Rain warmed to skin temperature on this share of the skin, °C. */
  rainWettedShare: 0.25,
  rainSkinC: 34,
  waterJPerKgK: 4186,
  /** Tissue insulation, m²K/W: open skin vessels; closed, base plus per unit of fat share [estimates]. */
  tissueOpen: 0.03,
  tissueClosed: 0.08,
  tissueClosedPerFatShare: 0.3,
  /** Most shivering, × the basal rate [estimate; peak about 4.9 × resting, Eyolfson et al. 2001]. */
  shiverMostBasal: 2.5,
  /**
   * A young body (DESIGN.md §3.9.2, T-043): under `youngUntilYears` its tissue insulation, open and closed, is ×
   * (mass ÷ `youngScaleKg`)^⅓, at most 1 [a shell's thickness grows with linear size; §3.13.2's young-body scale],
   * which gives a 3.3 kg newborn about the 0.046–0.048 m²K/W measured (Hey, Katz & O'Connell 1970; Hey & Katz 1970).
   * Its most heat made against cold is `newbornShiverMostBasal` × basal at birth (the most about 2½ times the minimum,
   * Hey 1969), rising in a line to `shiverMostBasal` at `shiverGrownAtYears` of body age [estimate].
   */
  youngUntilYears: 18,
  youngScaleKg: 50,
  newbornShiverMostBasal: 1.5,
  shiverGrownAtYears: 1,
  /** Vapour pressure at sweating skin, kPa; the Lewis relation, K/kPa; share of vapour hides pass (ISO 9920). */
  sweatingSkinKPa: 5.6,
  lewisKPerKPa: 16.5,
  hidePermeability: 0.38,
  /**
   * Most sweat, kg an hour, for sweatMostAtSkinM2 of skin, in proportion to skin area (T-012) [estimate],
   * and the share of it lost at the fatal water deficit [estimate].
   */
  sweatMostKgPerHour: 1,
  sweatMostAtSkinM2: 1.5,
  dehydratedSweatLoss: 0.5,
  /** Heat taken by evaporating a kg of water at skin temperature, J. */
  latentJPerKg: 2.43e6,
  /** Water in a kg of fat-free mass (Wang et al. 1999). */
  leanWaterShare: 0.73,
  /** Water made by burning fuel, kg per kcal spent [estimate]. */
  metabolicWaterKgPerKcal: 0.00012,
  /**
   * Urine: the least a day, kg, for a body whose basal rate is urineLeastAtBasalKcal a day, in proportion
   * to the basal rate (the solutes it carries come from food burned; T-012) [estimate]; a surplus passes
   * over this many s, at most this many kg an hour.
   */
  urineLeastKgPerDay: 0.5,
  urineLeastAtBasalKcal: 1500,
  surplusSeconds: 3600,
  urineMostKgPerHour: 1,
  /**
   * The shell (DESIGN.md §3.9.1): its share of the body's mass (Burton 1935's weighting of mean body temperature,
   * 0.64 core + 0.36 mean skin) and the mean skin temperature it starts at, °C (the neutral skin of Pierce's
   * two-node model, Doherty & Arens 1988).
   */
  shellShare: 0.36,
  shellStartC: 33.7,
  /** Death: water deficit as a share of body mass; core temperatures, °C [estimates, DESIGN.md §3.9]. */
  fatalDeficitShare: 0.15,
  hyperthermiaC: 42,
  hypothermiaC: 26,
} as const;
const H = HEAT;
const JOULES_PER_KCAL = 4184;

/** Saturation vapour pressure of water over a flat surface at `temperatureC`, kPa (Tetens). */
export function saturationKPa(temperatureC: number): number {
  return 0.6108 * exp((17.27 * temperatureC) / (temperatureC + 237.3));
}

/** Skin area of a body of `massKg`, m². */
export function skinAreaM2(massKg: number): number {
  return H.skinAreaPerKg23 * pow(massKg, 2 / 3);
}

/**
 * What a body is in, written each tick by body.exposure or a test fixture. Nobody writing them
 * leaves 0: 0 °C, still, dry, dark air.
 */
export const SURROUNDINGS = {
  /** Air temperature, °C. */
  airC: { name: 'airC', dtype: 'f64', category: 'body' },
  /** Mean radiant temperature from sky and ground, °C (sun and fire apart). */
  radiantC: { name: 'radiantC', dtype: 'f64', category: 'body' },
  /** Relative humidity, 0 to 1. */
  humidity: { name: 'humidity', dtype: 'f64', category: 'body' },
  /** Wind at body height, m/s. */
  windMs: { name: 'windMs', dtype: 'f64', category: 'body' },
  /** Rain reaching the body, mm an hour. */
  rainMmH: { name: 'rainMmH', dtype: 'f64', category: 'body' },
  /** Sunlight reaching the body, W/m². */
  sunWm2: { name: 'sunWm2', dtype: 'f64', category: 'body' },
  /** Radiant heat from fires, W/m². */
  fireWm2: { name: 'fireWm2', dtype: 'f64', category: 'body' },
  /** Insulation of hides the body holds, clo. */
  hideClo: { name: 'hideClo', dtype: 'f64', category: 'body' },
  /** Share of the skin against other bodies, 0 to 1. */
  contact: { name: 'contact', dtype: 'f64', category: 'body' },
  /** 1 if the body stands in a flaming cell (fire all round it), else 0: read by body.injury for burns. */
  inFire: { name: 'inFire', dtype: 'f64', category: 'body' },
} as const satisfies Record<string, ColumnSpec>;
const S = SURROUNDINGS;

export const HEAT_COLUMNS = {
  /** Core temperature, °C; 0 until body.heat first sees the body. */
  coreC: { name: 'coreC', dtype: 'f64', category: 'body' },
  /** Total body water, kg: the conserved stock. */
  /**
   * Shivering and sweat in the last tick, each as a share of its most (§4.9.1): what the body felt of
   * keeping its temperature, read by interoception.
   */
  shiverShare: { name: 'shiverShare', dtype: 'f64', category: 'body' },
  sweatShare: { name: 'sweatShare', dtype: 'f64', category: 'body' },
  water: { name: 'water', dtype: 'f64', category: 'body', conserved: { quantity: 'water', role: 'stock' } },
  waterIn: { name: 'waterIn', dtype: 'f64', category: 'body', conserved: { quantity: 'water', role: 'inflow' } },
  waterOut: { name: 'waterOut', dtype: 'f64', category: 'body', conserved: { quantity: 'water', role: 'outflow' } },
} as const satisfies Record<string, ColumnSpec>;
const C = HEAT_COLUMNS;
const B = BODY_COLUMNS;
/** body.injury's fever column (§3.10), named here so heat need not import injury. */
const FEVER_COLUMN = 'feverC';

/** The share of §3.9's tissue insulation a body of this body age and mass has (DESIGN.md §3.9.2): 1 for an adult. */
export function tissueScale(ageYears: number, massKg: number): number {
  if (ageYears >= H.youngUntilYears || massKg >= H.youngScaleKg) return 1;
  return massKg > 0 ? pow(massKg / H.youngScaleKg, 1 / 3) : 0;
}

/** A body's tissue insulation, closed and open, m²K/W (DESIGN.md §3.9, §3.9.2). */
export function tissueInsulation(ageYears: number, massKg: number, fatShare: number): { closed: number; open: number } {
  const scale = tissueScale(ageYears, massKg);
  return { closed: (H.tissueClosed + H.tissueClosedPerFatShare * fatShare) * scale, open: H.tissueOpen * scale };
}

/** The most a body of this body age shivers, × its basal rate (DESIGN.md §3.9.2): `shiverMostBasal` from one year. */
export function shiverMostBasalAt(ageYears: number): number {
  if (ageYears >= H.shiverGrownAtYears) return H.shiverMostBasal;
  const grown = ageYears > 0 ? ageYears / H.shiverGrownAtYears : 0;
  return H.newbornShiverMostBasal + (H.shiverMostBasal - H.newbornShiverMostBasal) * grown;
}

/** Water a body of this lean mass holds when neither short nor in surplus, kg. */
export function fullWaterKg(leanKg: number): number {
  return H.leanWaterShare * leanKg;
}

/**
 * The shell's mean skin temperature, °C (DESIGN.md §3.9.1); 0 until body.heat first sees the body. Declared only
 * by a body with a shell, so the one-node body (`heatSystem({ shell: false })`) keeps the state it had before.
 */
export const SHELL_COLUMN = { name: 'shellC', dtype: 'f64', category: 'body' } as const satisfies ColumnSpec;

function declareHeat(state: SimState): void {
  for (const spec of Object.values(SURROUNDINGS)) state.agents.ensureColumn(spec);
  for (const spec of Object.values(HEAT_COLUMNS)) state.agents.ensureColumn(spec);
}

function declareHeatWithShell(state: SimState): void {
  declareHeat(state);
  state.agents.ensureColumn(SHELL_COLUMN);
}

export interface HeatOptions {
  /**
   * Whether the body has a shell that cools apart from its core (DESIGN.md §3.9.1, side work 22); false is the
   * one-node body of §3.9 before it, the shell's ablation. Default true.
   */
  shell?: boolean;
}

/**
 * Put water into an agent's body: `kg` drunk, which the world has already given up. The pipeline
 * must hold body.heat.
 */
export function drink(sim: Sim, slot: number, kg: number): void {
  const agents = sim.state.agents;
  if (!agents.isAlive(slot)) throw new Error(`drink: slot ${slot} holds no agent.`);
  if (!agents.hasColumn(C.water.name)) throw new Error('drink: the pipeline has no body.heat.');
  if (agents.column<Uint8Array>(B.sex.name).data[slot] === Sex.NONE) {
    throw new Error(`drink: agent id ${agents.id.data[slot]} has no body.`);
  }
  if (!(kg >= 0 && Number.isFinite(kg))) throw new RangeError(`drink: ${kg} kg.`);
  agents.column<Float64Array>(C.water.name).data[slot] += kg;
  agents.column<Float64Array>(C.waterIn.name).data[slot] += kg;
}

/** body.heat, with or without the shell (DESIGN.md §3.9.1). */
export function heatSystem(options: HeatOptions = {}): SystemDef {
  const withShell = options.shell !== false;
  // ALIBI: a warm body loses heat to cold air, wind, rain and a clear sky and gains it from sun and
  // fire; its skin and limbs cool before its core and spend their stored heat first, and a small,
  // young body has a thinner shell and less heat to spare against cold than a grown one; it shivers,
  // sweats, loses water by breath, skin and urine, and dies when it overheats, chills, or dries out,
  // whether or not any other body is near it.
  return defineSystem({
    name: 'body.heat',
    declare: withShell ? declareHeatWithShell : declareHeat,
    create(sim: Sim) {
      const { config, state } = sim;
      const agents = state.agents;
      const dt = 86_400 / config.time.ticksPerDay;
      const perYear = ticksPerYear(config);
      const infantClock = clockFactorOf(config);
      const dies = deathDoor(sim, 'body.heat');
      const restingRatio = METABOLISM.effortRatio[Effort.STILL];
      const urineLeastPerBasalW = (H.urineLeastKgPerDay * dt) / (H.urineLeastAtBasalKcal * JOULES_PER_KCAL);
      const urineMost = (H.urineMostKgPerHour / 3600) * dt;
      const sweatMostPerM2 = H.sweatMostKgPerHour / (3600 * H.sweatMostAtSkinM2);
      const fevered = agents.hasColumn(FEVER_COLUMN);
      // The shell over one tick, the core held (DESIGN.md §3.9.1): `step` sets the shell's mean over the tick
      // (`shellMean`) and its end (`shellEnd`) for a core-to-shell conductance k and a shell-to-surroundings one ko,
      // both W/K; `stepFixed` does the same with the core's flow to the shell fixed at f W.
      let shellMean = 0;
      let shellEnd = 0;
      const step = (start: number, coreT: number, operativeT: number, k: number, ko: number, shellCap: number): void => {
        const g = k + ko;
        const eq = (k * coreT + ko * operativeT) / g;
        const x = (dt * g) / shellCap;
        const decay = exp(-x);
        shellMean = eq + ((start - eq) * (1 - decay)) / x;
        shellEnd = eq + (start - eq) * decay;
      };
      const stepFixed = (start: number, operativeT: number, f: number, ko: number, shellCap: number): void => {
        const eq = operativeT + f / ko;
        const x = (dt * ko) / shellCap;
        const decay = exp(-x);
        shellMean = eq + ((start - eq) * (1 - decay)) / x;
        shellEnd = eq + (start - eq) * decay;
      };

      return () => {
        const tick = state.tick;
        const alive = agents.alive.data;
        const ids = agents.id.data;
        const sex = agents.column<Uint8Array>(B.sex.name).data;
        const born = agents.column<Float64Array>(B.born.name).data;
        const lean = agents.column<Float64Array>(B.leanKg.name).data;
        const gut = agents.column<Float64Array>(B.gut.name).data;
        const energy = agents.column<Float64Array>(B.energy.name).data;
        const moved = agents.column<Float64Array>(B.movedM.name).data;
        const shiver = agents.column<Float64Array>(B.shiverW.name).data;
        const made = agents.column<Float64Array>(B.heatW.name).data;
        const core = agents.column<Float64Array>(C.coreC.name).data;
        const shiverShare = agents.column<Float64Array>(C.shiverShare.name).data;
        const sweatShare = agents.column<Float64Array>(C.sweatShare.name).data;
        const water = agents.column<Float64Array>(C.water.name).data;
        const waterIn = agents.column<Float64Array>(C.waterIn.name).data;
        const waterOut = agents.column<Float64Array>(C.waterOut.name).data;
        const airC = agents.column<Float64Array>(S.airC.name).data;
        const radiantC = agents.column<Float64Array>(S.radiantC.name).data;
        const humidity = agents.column<Float64Array>(S.humidity.name).data;
        const windMs = agents.column<Float64Array>(S.windMs.name).data;
        const rainMmH = agents.column<Float64Array>(S.rainMmH.name).data;
        const sunWm2 = agents.column<Float64Array>(S.sunWm2.name).data;
        const fireWm2 = agents.column<Float64Array>(S.fireWm2.name).data;
        const hideClo = agents.column<Float64Array>(S.hideClo.name).data;
        const contact = agents.column<Float64Array>(S.contact.name).data;
        // A fever raises the temperature the body regulates toward (body.injury, §3.10).
        const fever = fevered ? agents.column<Float64Array>(FEVER_COLUMN).data : null;
        const shell = withShell ? agents.column<Float64Array>(SHELL_COLUMN.name).data : null;

        for (let slot = 0; slot < agents.highWater; slot++) {
          if (alive[slot] !== 1) continue;
          const s = sex[slot];
          if (s === Sex.NONE) {
            throw new Error(`body.heat: agent id ${ids[slot]} has no body; call formBody right after spawnAgent.`);
          }
          const leanKg = lean[slot];
          const fatKg = fatKgOf(energy[slot], gut[slot], leanKg);
          const mass = leanKg + fatKg;
          const years = bodyYears((tick - born[slot]) / perYear, infantClock);
          const basalW = (basalKcalPerDay(s, years, mass) * JOULES_PER_KCAL) / 86_400;
          // A young body's thinner shell and smaller most against cold (§3.9.2); 1 and shiverMostBasal for an adult.
          const scale = tissueScale(years, mass);
          const mostBasal = shiverMostBasalAt(years);
          if (core[slot] === 0) {
            // The first tick this system sees the body: it is at 37 °C and holds its full water.
            core[slot] = H.coreC;
            const full = fullWaterKg(leanKg);
            water[slot] += full;
            waterIn[slot] += full;
            if (made[slot] === 0) made[slot] = restingRatio * basalW;
          }
          // A body's shell starts at the neutral skin temperature, whichever door made the body (§3.9.1).
          if (shell !== null && shell[slot] === 0) shell[slot] = H.shellStartC;
          const t = core[slot];
          const madeW = made[slot];
          const air = airC[slot];
          const rain = rainMmH[slot];
          const touching = contact[slot];
          if (!(touching >= 0 && touching < 1 && rain >= 0 && hideClo[slot] >= 0 && humidity[slot] >= 0)) {
            throw new RangeError(`body.heat: agent id ${ids[slot]} has impossible surroundings.`);
          }

          // 1. Exchange with the air.
          const area = skinAreaM2(mass);
          const exposed = area * (1 - touching);
          const walk = moved[slot] / dt;
          const wind = windMs[slot];
          let airSpeed = Math.sqrt(wind * wind + walk * walk);
          if (airSpeed < H.slowestAirMs) airSpeed = H.slowestAirMs;
          const hc = H.convectionPerRootMs * Math.sqrt(airSpeed);
          const h = hc + H.radiationWPerM2K;
          const absorbed = H.facingShare * area * (H.sunAbsorbed * sunWm2[slot] + H.fireAbsorbed * fireWm2[slot]);
          const operative = (H.radiationWPerM2K * radiantC[slot] + hc * air) / h + absorbed / (area * h);
          const rAir = 1 / h;
          const soaked = rain >= H.soakingRainMmH ? 1 : rain / H.soakingRainMmH;
          const rHide = H.cloM2KPerW * hideClo[slot] * (1 - H.wetHideLoss * soaked);

          // 2. Fixed losses: breath, skin diffusion, rain. Breath scales with the whole metabolic rate
          // (ISO 7933's M), shivering included: the shivering asked for in the last tick, read from this
          // system's own share (metabolism clears the shivering column once it has charged it; T-036).
          const breathingW = madeW + shiverShare[slot] * mostBasal * basalW;
          const vapour = humidity[slot] * saturationKPa(air);
          let breathWet = H.breathEvaporation * breathingW * (H.breathVapourKPa - vapour);
          if (breathWet < 0) breathWet = 0;
          const breathDry = H.breathWarming * breathingW * (H.breathWarmingC - air);
          const gradient = H.sweatingSkinKPa - vapour;
          const evapMost = gradient > 0 ? (exposed * gradient) / (1 / (H.lewisKPerKPa * hc) + rHide / (H.hidePermeability * H.lewisKPerKPa)) : 0;
          let diffusion = H.skinDiffusionWPerM2KPa * (H.skinDiffusionKPa - vapour) * exposed;
          if (diffusion < 0) diffusion = 0;
          if (diffusion > evapMost) diffusion = evapMost;
          let rainCool = (rain / 3600) * H.rainWettedShare * area * H.waterJPerKgK * (H.rainSkinC - air);
          if (rainCool < 0) rainCool = 0;
          const spare = madeW - breathDry - breathWet - diffusion - rainCool;

          // 3. Regulation: insulation first, then shivering or sweat. With a shell (§3.9.1) the core's dry loss
          // is its flow to the shell over the tick, the shell solved exactly with the core held.
          const capacity = mass * H.heatCapacityJPerKgK;
          const shellCap = capacity * H.shellShare;
          const coreCap = shell !== null ? capacity - shellCap : capacity;
          const target = fever ? H.coreC + fever[slot] : H.coreC;
          const want = (coreCap * (target - t)) / H.restoreSeconds;
          const closed = (H.tissueClosed + H.tissueClosedPerFatShare * (fatKg / mass)) * scale;
          const open = H.tissueOpen * scale;
          const shellStart = shell !== null ? shell[slot] : 0;
          const ko = exposed / (rHide + rAir);
          let shellAfter = 0;
          let lossClosed: number;
          if (shell !== null) {
            const k = exposed / closed;
            step(shellStart, t, operative, k, ko, shellCap);
            lossClosed = k * (t - shellMean);
            shellAfter = shellEnd;
          } else {
            lossClosed = (exposed * (t - operative)) / (closed + rHide + rAir);
          }
          const netClosed = spare - lossClosed;
          let shiverW = 0;
          let sweatKgS = 0;
          let stored: number;
          if (netClosed < want) {
            shiverW = want - netClosed;
            const most = mostBasal * basalW;
            if (shiverW > most) shiverW = most;
            stored = netClosed + shiverW;
          } else {
            let netLoose: number;
            if (shell !== null) {
              // Opening the skin's vessels helps only while it carries more heat to the shell than closed ones do.
              const k = exposed / open;
              const closedAfter = shellAfter;
              step(shellStart, t, operative, k, ko, shellCap);
              const lossOpen = k * (t - shellMean);
              if (lossOpen > lossClosed) {
                netLoose = spare - lossOpen;
                shellAfter = shellEnd;
              } else {
                netLoose = netClosed;
                shellAfter = closedAfter;
              }
            } else {
              // Opening the skin's vessels helps only while the surroundings are cooler than the body.
              const loose = operative < t ? open : closed;
              netLoose = spare - (exposed * (t - operative)) / (loose + rHide + rAir);
            }
            if (netLoose > want) {
              const needed = netLoose - want;
              // Sweat that cannot evaporate drips (ISO 7933's efficiency of sweating).
              const wetted = evapMost > 0 ? (needed + diffusion) / evapMost : Infinity;
              let efficiency = wetted <= 1 ? 1 - (wetted * wetted) / 2 : wetted < 2 ? ((2 - wetted) * (2 - wetted)) / 2 : 0;
              if (efficiency < 0.05) efficiency = 0.05;
              const deficitShare = (fullWaterKg(leanKg) - water[slot]) / (H.fatalDeficitShare * mass);
              const cut = deficitShare <= 0 ? 0 : deficitShare >= 1 ? H.dehydratedSweatLoss : H.dehydratedSweatLoss * deficitShare;
              sweatKgS = needed / (H.latentJPerKg * efficiency);
              const sweatMost = sweatMostPerM2 * area;
              if (sweatKgS > sweatMost * (1 - cut)) sweatKgS = sweatMost * (1 - cut);
              let evaporated = sweatKgS * H.latentJPerKg * efficiency;
              const room = evapMost - diffusion;
              if (evaporated > room) evaporated = room > 0 ? room : 0;
              stored = netLoose - evaporated;
            } else {
              stored = want;
              if (shell !== null) {
                // Vessels set between open and closed: the shell takes whatever the core does not keep.
                stepFixed(shellStart, operative, spare - want, ko, shellCap);
                shellAfter = shellEnd;
              }
            }
          }
          const newCore = t + (stored * dt) / coreCap;
          core[slot] = newCore;
          if (shell !== null) shell[slot] = shellAfter;
          shiver[slot] = shiverW;
          shiverShare[slot] = shiverW > 0 ? shiverW / (mostBasal * basalW) : 0;
          sweatShare[slot] = sweatKgS > 0 ? sweatKgS / (sweatMostPerM2 * area) : 0;

          // 4. Water.
          const fuel = (((madeW + shiverW) * dt) / JOULES_PER_KCAL) * H.metabolicWaterKgPerKcal;
          const full = fullWaterKg(leanKg);
          const surplus = water[slot] - full;
          let urine = urineLeastPerBasalW * basalW;
          if (surplus > 0) {
            const pass = (surplus * dt) / H.surplusSeconds;
            urine += pass < urineMost ? pass : urineMost;
          }
          const lost = ((breathWet + diffusion) / H.latentJPerKg + sweatKgS) * dt + urine;
          water[slot] += fuel - lost;
          waterIn[slot] += fuel;
          waterOut[slot] += lost;

          // 5. Death.
          let cause = 0;
          if (full - water[slot] >= H.fatalDeficitShare * mass) cause = DeathCause.DEHYDRATION;
          else if (newCore >= H.hyperthermiaC) cause = DeathCause.HYPERTHERMIA;
          else if (newCore <= H.hypothermiaC) cause = DeathCause.HYPOTHERMIA;
          if (cause !== 0) dies(slot, cause);
        }
      };
    },
  });
}

/** body.heat as the pipeline runs it: core and shell (DESIGN.md §3.9, §3.9.1). */
export const heat: SystemDef = heatSystem();
