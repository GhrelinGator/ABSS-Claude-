// Exposure: what each body is in, read from the world at its position each
// tick (docs/DESIGN.md §3.9): air, sky, humidity, wind, rain, sun, fire's heat,
// the hides it holds, and other bodies against its skin. It writes only the
// body's surroundings columns, which body.heat reads.

import { dayFraction } from '../core/clock.ts';
import { cosTurn } from '../core/dmath.ts';
import { defineSystem } from '../core/registry.ts';
import type { SystemDef } from '../core/registry.ts';
import { NeighbourGrid } from '../core/spatial.ts';
import type { Sim, SimState } from '../sim.ts';
import { CLIMATE_CONSTANTS, CLIMATE_FIELDS, CLIMATE_PARTS, MOISTURE_LAYER, airTemperatureC } from '../world/climate.ts';
import { FIRE_CONSTANTS, FIRE_LAYERS, FireConditions, FireStage, airHumidity, createFireProbe } from '../world/fire.ts';
import { sunlight } from '../world/light.ts';
import { Material, OBJECT_STORE, createShelterProbe } from '../world/materials.ts';
import { TERRAIN_LAYERS } from '../world/terrain.ts';
import { BODY_COLUMNS, Sex, fatKgOf } from './metabolism.ts';
import { SURROUNDINGS, skinAreaM2 } from './heat.ts';

export const EXPOSURE = {
  /** Wind at body height as a share of the wind at 10 m (log profile over short grass) [estimate]. */
  bodyHeightWind: 0.65,
  /** How much colder than the air a clear sky makes the radiant surroundings of a body in the open, °C [estimate]. */
  clearSkyC: 10,
  /** Clearness of the sky on a wet day (1 on a dry day) [estimate]. */
  wetDayClearness: 0.2,
  /** Sunlight on a surface facing the sun at full noon sun, W/m², and the share cloud lets through on a wet day [estimates]. */
  fullSunWm2: 800,
  wetDaySun: 0.25,
  /** Insulation per kg of hide held, clo (DESIGN.md §2.15), and the most counted [estimate]. */
  hideCloPerKg: 0.8,
  hideMostClo: 4,
  /**
   * Another body within this distance covers this share of the smaller of the two skins, counted as a share of this
   * body's own (two skins touch over one area, DESIGN.md §3.9.2); at most this many shares in all [estimates].
   */
  contactM: 0.5,
  contactShare: 0.12,
  contactMost: 3,
  /**
   * A body whose skin is at most this share of another's can lie on that body's front: its own front, half its skin, no
   * larger than the other's front trunk, 13% of a body's skin at every age [estimate after Lund & Browder's chart, as
   * remembered] (§3.9.2, T-055).
   */
  lieOnSkinShare: 0.26,
  /**
   * The share of its skin a body lying on another's front has against it, in place of `contactShare`: a newborn manikin
   * prone on a surface shaped like a mother's belly, the model of skin-to-skin care (Delanaud et al. 2023, 0.195). It lies
   * on one body at most; the most counted for it rises by the difference.
   */
  lieOnShare: 0.195,
} as const;
const E = EXPOSURE;
const S = SURROUNDINGS;

/** Options of body.exposure: `lieOn: false` is §3.9.2 before 4.6d2 (T-055), every pair at `contactShare`. */
export interface ExposureOptions {
  readonly lieOn?: boolean;
}

/** body.exposure, with or without a small body lying on a larger one's front (DESIGN.md §3.9.2). */
export function exposureSystem(options: ExposureOptions = {}): SystemDef {
  const lieOn = options.lieOn !== false;
  // ALIBI: air, sky, sun, wind, rain and fire are what they are at a spot whoever stands there; a
  // hide wrapped round a body insulates it, and a warm body pressed against another covers skin, the
  // same area of each, so a small body covers less of a large one than the large one covers of it,
  // and a body small enough to lie on another's front is covered over its own front.
  return defineSystem({
    name: 'body.exposure',
    declare(state: SimState) {
      for (const spec of Object.values(SURROUNDINGS)) state.agents.ensureColumn(spec);
    },
    create(sim: Sim) {
      const { config, state } = sim;
      const agents = state.agents;
      const { widthCells: W, heightCells: Hc, cellSizeM: cs } = config.world;
      const weatherPart = state.parts.find((p) => p.name === CLIMATE_PARTS.weather);
      if (!weatherPart || !weatherPart.readings) throw new Error('body.exposure needs world.climate.');
      const weather = weatherPart.readings();
      const elevation = state.world.layer<Float32Array>(TERRAIN_LAYERS.elevation);
      const moisture = state.world.layer<Float32Array>(MOISTURE_LAYER);
      const objects = state.store(OBJECT_STORE);
      const conditions = new FireConditions(sim);
      const shelter = createShelterProbe(sim);
      const fires = createFireProbe(sim);
      const stage = state.world.layerNames().includes(FIRE_LAYERS.stage) ? state.world.layer<Uint8Array>(FIRE_LAYERS.stage) : null;
      const grid = new NeighbourGrid(W * cs, Hc * cs, 200);
      const share = new Float64Array(3);
      const fireOut = new Float64Array(2);
      let hides = new Float64Array(64);
      let skin = new Float64Array(64);

      return () => {
        const tick = state.tick;
        const n = agents.highWater;
        const alive = agents.alive.data;
        const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
        const x = agents.column<Float64Array>('x').data;
        const y = agents.column<Float64Array>('y').data;
        const airC = agents.column<Float64Array>(S.airC.name).data;
        const radiantC = agents.column<Float64Array>(S.radiantC.name).data;
        const humidity = agents.column<Float64Array>(S.humidity.name).data;
        const windMs = agents.column<Float64Array>(S.windMs.name).data;
        const rainMmH = agents.column<Float64Array>(S.rainMmH.name).data;
        const sunWm2 = agents.column<Float64Array>(S.sunWm2.name).data;
        const fireWm2 = agents.column<Float64Array>(S.fireWm2.name).data;
        const hideClo = agents.column<Float64Array>(S.hideClo.name).data;
        const contact = agents.column<Float64Array>(S.contact.name).data;
        const lean = agents.column<Float64Array>(BODY_COLUMNS.leanKg.name).data;
        const energy = agents.column<Float64Array>(BODY_COLUMNS.energy.name).data;
        const gut = agents.column<Float64Array>(BODY_COLUMNS.gut.name).data;
        const inFire = agents.column<Float64Array>(S.inFire.name).data;

        // The weather now, the same for the whole map apart from height and storms.
        conditions.refresh(tick);
        const ref = CLIMATE_CONSTANTS.referenceElevationM;
        const airRef = airTemperatureC(config, tick, weather, ref);
        const wet = weather[CLIMATE_FIELDS.wetToday] === 1;
        const hourCos = cosTurn(dayFraction(config, tick) - FIRE_CONSTANTS.driestHour / 24);
        const clearness = wet ? E.wetDayClearness : 1;
        const sun = E.fullSunWm2 * sunlight(config, tick) * (wet ? E.wetDaySun : 1);
        const wind = (E.bodyHeightWind * conditions.windKmh) / 3.6;

        // Hides held, by the holding agent's slot.
        if (hides.length < n) hides = new Float64Array(Math.max(n, 2 * hides.length));
        hides.fill(0, 0, n);
        if (objects.count > 0) {
          const holder = objects.column<Uint32Array>('holder').data;
          const material = objects.column<Uint8Array>('material').data;
          const mass = objects.column<Float32Array>('mass').data;
          const live = objects.alive.data;
          for (let o = 0; o < objects.highWater; o++) {
            if (live[o] !== 1 || holder[o] === 0 || material[o] !== Material.HIDE) continue;
            const slot = agents.slotOf(holder[o]);
            if (slot >= 0) hides[slot] += mass[o];
          }
        }

        // Each body's skin area, for contact between bodies of different size (§3.9.2).
        if (skin.length < n) skin = new Float64Array(Math.max(n, 2 * skin.length));
        let bodies = 0;
        for (let slot = 0; slot < n; slot++) {
          if (alive[slot] !== 1 || sex[slot] === Sex.NONE) continue;
          bodies++;
          skin[slot] = skinAreaM2(lean[slot] + fatKgOf(energy[slot], gut[slot], lean[slot]));
        }
        if (bodies > 1) grid.build(x, y, n, (slot) => alive[slot] === 1 && sex[slot] !== Sex.NONE);

        for (let slot = 0; slot < n; slot++) {
          if (alive[slot] !== 1 || sex[slot] === Sex.NONE) continue;
          const px = x[slot];
          const py = y[slot];
          let i = Math.floor(px / cs);
          let j = Math.floor(py / cs);
          if (i >= W) i = W - 1;
          if (j >= Hc) j = Hc - 1;
          const k = j * W + i;
          shelter.at(px, py, share);
          const open = 1 - share[2];
          const air = airRef - CLIMATE_CONSTANTS.lapseRatePerM * (elevation[k] - ref);
          airC[slot] = air;
          radiantC[slot] = air - E.clearSkyC * open * clearness;
          humidity[slot] = airHumidity(moisture[k], wet, hourCos);
          windMs[slot] = wind * (1 - share[0]);
          rainMmH[slot] = (conditions.stormRateNow(k) + conditions.dayRainOn(k) / 24) * (1 - share[1]);
          sunWm2[slot] = sun * open;
          fires.at(px, py, fireOut);
          fireWm2[slot] = fireOut[1];
          inFire[slot] = stage !== null && stage[k] === FireStage.FLAMING ? 1 : 0;
          const clo = E.hideCloPerKg * hides[slot];
          hideClo[slot] = clo < E.hideMostClo ? clo : E.hideMostClo;
          let covered = 0;
          let lies = false;
          if (bodies > 1) {
            const own = skin[slot];
            const found = grid.query(px, py, E.contactM);
            for (let q = 0; q < found; q++) {
              const other = grid.result[q];
              if (other === slot) continue;
              const o = skin[other];
              if (o < own) {
                // The smaller one lies on this body's front if it fits there; the area is the same on both skins.
                covered += ((lieOn && o <= E.lieOnSkinShare * own ? E.lieOnShare : E.contactShare) * o) / own;
              } else {
                covered += E.contactShare;
                if (lieOn && own <= E.lieOnSkinShare * o) lies = true;
              }
            }
          }
          // Lying on one of them: that one counts lieOnShare in place of contactShare, and so does the most counted.
          const extra = lies ? E.lieOnShare - E.contactShare : 0;
          covered += extra;
          const mostCovered = E.contactShare * E.contactMost + extra;
          contact[slot] = covered < mostCovered ? covered : mostCovered;
        }
      };
    },
  });
}

export const exposure: SystemDef = exposureSystem();
