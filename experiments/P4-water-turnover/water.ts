// Side work 20 (2026-12-23): founders' water losses, route by route, against measured water turnover.
// A measurement: nothing in src/ changes. One run of the real pipeline in the Hadza's temperatures (D-068),
// 100 founders in a 3 km disc, with two observers placed around body.heat that read and never write.
//
//   node experiments/P4-water-turnover/water.ts <seed> [days=20] [--before]
//
// --before: recompute breath as body.heat did before T-036 (from the heat made apart from shivering), for
// measuring a checkout of `main` from before that change.
//
// Before body.heat each tick, the observer recomputes the two losses body.heat computes in closed form from
// the same columns (breath's evaporation and the skin's diffusion, src/sim/body/heat.ts steps 1–2, the
// diffusion capped by what the air takes as heat.ts caps it) and notes the water columns; after it, sweat is
// read from `sweatShare` (its share of the most, × the most for the body's skin) and urine is what body.heat
// let out less breath, skin and sweat. The water made by burning fuel is what body.heat added to `waterIn`.
// Water taken by mouth (drink, food, milk) is the rest of `waterIn`'s rise in the tick; other outflows
// (diarrhoea, burns, blood) the rest of `waterOut`'s.
//
// Prints one JSON line: per sex and for days 1–10 and 11–20, the mean per living founder-day of every route
// (kg), kcal spent, hours moving, mean air temperature and humidity at the body, air and sun while moving,
// hours sweating, and kcal spent shivering (body.heat's ask, which metabolism charges in the same tick).

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { BODY_COLUMNS, Sex, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { HEAT, HEAT_COLUMNS, SURROUNDINGS, saturationKPa, skinAreaM2 } from '../../src/sim/body/heat.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2] ?? 11);
const DAYS = Number(process.argv[3] ?? 20);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const dt = 86_400 / perDay;
const tickH = dt / 3600;
const H = HEAT;
const sweatMostPerM2 = H.sweatMostKgPerHour / (3600 * H.sweatMostAtSkinM2);

// Per agent id: [breathKg, skinKg, sweatKg, urineKg, fuelKg, mouthKg, otherOutKg, kcalOut, movingH, airSum, humSum, ticks, airMovingSum, sunMovingSum, sweatingH, shiverKcal]
const F = 16;
const today = new Map<number, Float64Array>();
const founderSex = new Map<number, number>();
/** Shivering body.heat asked for in the last tick, W, by agent id. */
const lastShiverW = new Map<number, number>();
/** Whether the src/ being run has T-036's breath (pass --before to measure `main` before it). */
const BREATH_WITH_SHIVER = !process.argv.includes('--before');
// Pre-heat readings for the tick, by slot.
let preBreath = new Float64Array(0);
let preSkin = new Float64Array(0);
let preIn = new Float64Array(0);
let preOut = new Float64Array(0);

function rowOf(id: number): Float64Array {
  let r = today.get(id);
  if (!r) {
    r = new Float64Array(F);
    today.set(id, r);
  }
  return r;
}

const before: SystemDef = defineSystem({
  name: 'observe.beforeHeat',
  create(sim) {
    const agents = sim.state.agents;
    return () => {
      const n = agents.highWater;
      if (preBreath.length < n) {
        preBreath = new Float64Array(n * 2);
        preSkin = new Float64Array(n * 2);
        preIn = new Float64Array(n * 2);
        preOut = new Float64Array(n * 2);
      }
      const f = (name: string) => agents.column<Float64Array>(name).data;
      const lean = f(BODY_COLUMNS.leanKg.name);
      const energy = f(BODY_COLUMNS.energy.name);
      const gut = f(BODY_COLUMNS.gut.name);
      const made = f(BODY_COLUMNS.heatW.name);
      const moved = f(BODY_COLUMNS.movedM.name);
      const air = f(SURROUNDINGS.airC.name);
      const hum = f(SURROUNDINGS.humidity.name);
      const wind = f(SURROUNDINGS.windMs.name);
      const hide = f(SURROUNDINGS.hideClo.name);
      const rain = f(SURROUNDINGS.rainMmH.name);
      const contact = f(SURROUNDINGS.contact.name);
      const sun = f(SURROUNDINGS.sunWm2.name);
      for (let s = 0; s < n; s++) {
        preBreath[s] = 0;
        preSkin[s] = 0;
        if (agents.alive.data[s] !== 1) continue;
        preIn[s] = f(HEAT_COLUMNS.waterIn.name)[s];
        preOut[s] = f(HEAT_COLUMNS.waterOut.name)[s];
        if (!founderSex.has(agents.id.data[s])) continue;
        const mass = lean[s] + fatKgOf(energy[s], gut[s], lean[s]);
        const area = skinAreaM2(mass);
        const exposed = area * (1 - contact[s]);
        const walk = moved[s] / dt;
        let speed = Math.sqrt(wind[s] * wind[s] + walk * walk);
        if (speed < H.slowestAirMs) speed = H.slowestAirMs;
        const hc = H.convectionPerRootMs * Math.sqrt(speed);
        const soaked = rain[s] >= H.soakingRainMmH ? 1 : rain[s] / H.soakingRainMmH;
        const rHide = H.cloM2KPerW * hide[s] * (1 - H.wetHideLoss * soaked);
        const vapour = hum[s] * saturationKPa(air[s]);
        // Since T-036 breath scales with the heat made plus the last tick's shivering (noted after body.heat).
        const breathing = made[s] + (lastShiverW.get(agents.id.data[s]) ?? 0);
        let breathWet = H.breathEvaporation * (BREATH_WITH_SHIVER ? breathing : made[s]) * (H.breathVapourKPa - vapour);
        if (breathWet < 0) breathWet = 0;
        const gradient = H.sweatingSkinKPa - vapour;
        const evapMost = gradient > 0 ? (exposed * gradient) / (1 / (H.lewisKPerKPa * hc) + rHide / (H.hidePermeability * H.lewisKPerKPa)) : 0;
        let diffusion = H.skinDiffusionWPerM2KPa * (H.skinDiffusionKPa - vapour) * exposed;
        if (diffusion < 0) diffusion = 0;
        if (diffusion > evapMost) diffusion = evapMost;
        preBreath[s] = (breathWet / H.latentJPerKg) * dt;
        preSkin[s] = (diffusion / H.latentJPerKg) * dt;
        // Moving this tick (body.metabolism clears movedM after heat, so it is read here).
        if (moved[s] > 0.5) {
          const r = rowOf(agents.id.data[s]);
          r[8] += tickH;
          r[12] += air[s] * tickH;
          r[13] += sun[s] * tickH;
        }
      }
    };
  },
});

const after: SystemDef = defineSystem({
  name: 'observe.afterHeat',
  create(sim) {
    const agents = sim.state.agents;
    return () => {
      const f = (name: string) => agents.column<Float64Array>(name).data;
      const lean = f(BODY_COLUMNS.leanKg.name);
      const energy = f(BODY_COLUMNS.energy.name);
      const gut = f(BODY_COLUMNS.gut.name);
      const sweatShare = f(HEAT_COLUMNS.sweatShare.name);
      const shiver = f(BODY_COLUMNS.shiverW.name);
      const wIn = f(HEAT_COLUMNS.waterIn.name);
      const wOut = f(HEAT_COLUMNS.waterOut.name);
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        const id = agents.id.data[s];
        if (!founderSex.has(id)) continue;
        const r = rowOf(id);
        const mass = lean[s] + fatKgOf(energy[s], gut[s], lean[s]);
        const sweat = sweatShare[s] * sweatMostPerM2 * skinAreaM2(mass) * dt;
        const heatOut = wOut[s] - preOut[s];
        r[0] += preBreath[s];
        r[1] += preSkin[s];
        r[2] += sweat;
        r[3] += heatOut - preBreath[s] - preSkin[s] - sweat;
        r[4] += wIn[s] - preIn[s];
        if (sweatShare[s] > 0.01) r[14] += tickH;
        r[15] += (shiver[s] * dt) / 4184;
        lastShiverW.set(id, shiver[s]);
      }
    };
  },
});

const pipeline: SystemDef[] = [];
for (const s of SIM_PIPELINE) {
  if (s.name === 'body.heat') pipeline.push(before, s, after);
  else pipeline.push(s);
}
const sim = createSim(config, pipeline);
const agents = sim.state.agents;
const f64 = (name: string) => agents.column<Float64Array>(name).data;

stepSim(sim, 1);
const lastIn = new Map<number, number>();
const lastOut = new Map<number, number>();
const lastKcal = new Map<number, number>();
{
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    const id = agents.id.data[s];
    founderSex.set(id, sex[s]);
    lastIn.set(id, f64(HEAT_COLUMNS.waterIn.name)[s]);
    lastOut.set(id, f64(HEAT_COLUMNS.waterOut.name)[s]);
    lastKcal.set(id, f64(BODY_COLUMNS.energyOut.name)[s]);
  }
}

// Sums over living founder-days: [sex 0 = M, 1 = F][period 0 = days 1–10, 1 = days 11–20][field], and founder-days.
const sums = [0, 1].map(() => [0, 1].map(() => new Float64Array(F)));
const fdays = [0, 1].map(() => new Float64Array(2));
const t0 = performance.now();
while (sim.state.tick < DAYS * perDay) {
  stepSim(sim, 1);
  const wIn = f64(HEAT_COLUMNS.waterIn.name);
  const wOut = f64(HEAT_COLUMNS.waterOut.name);
  const kOut = f64(BODY_COLUMNS.energyOut.name);
  const air = f64(SURROUNDINGS.airC.name);
  const hum = f64(SURROUNDINGS.humidity.name);
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    const id = agents.id.data[s];
    if (!founderSex.has(id)) continue;
    const r = rowOf(id);
    // r[4] holds body.heat's own inflow (fuel) so far today; mouth and other outflows are the rest.
    const dIn = wIn[s] - (lastIn.get(id) ?? wIn[s]);
    const dOut = wOut[s] - (lastOut.get(id) ?? wOut[s]);
    lastIn.set(id, wIn[s]);
    lastOut.set(id, wOut[s]);
    r[5] += dIn;
    r[6] += dOut;
    const k = kOut[s] - (lastKcal.get(id) ?? kOut[s]);
    lastKcal.set(id, kOut[s]);
    r[7] += k;
    r[9] += air[s];
    r[10] += hum[s];
    r[11] += 1;
  }
  if (sim.state.tick % perDay === 0) {
    const d = sim.state.tick / perDay; // days done
    const period = d <= 10 ? 0 : 1;
    for (const [id, r] of today) {
      if (r[11] < perDay) continue; // only founders alive the whole day
      // mouth = all water in less fuel; other out = all water out less body.heat's outflows.
      const heatOut = r[0] + r[1] + r[2] + r[3];
      const mouth = r[5] - r[4];
      const other = r[6] - heatOut;
      const sx = founderSex.get(id) === Sex.FEMALE ? 1 : 0;
      const acc = sums[sx][period];
      acc[0] += r[0];
      acc[1] += r[1];
      acc[2] += r[2];
      acc[3] += r[3];
      acc[4] += r[4];
      acc[5] += mouth;
      acc[6] += other;
      acc[7] += r[7];
      acc[8] += r[8];
      acc[9] += r[9] / r[11];
      acc[10] += r[10] / r[11];
      acc[11] += 1;
      acc[12] += r[8] > 0 ? r[12] / r[8] : 0;
      acc[13] += r[8] > 0 ? r[13] / r[8] : 0;
      acc[14] += r[14];
      acc[15] += r[15];
      fdays[sx][period] += 1;
    }
    today.clear();
  }
}
const names = ['breath', 'skin', 'sweat', 'urine', 'fuel', 'mouth', 'otherOut', 'kcalOut', 'movingH', 'airC', 'humidity', 'n', 'airMovingC', 'sunMovingWm2', 'sweatingH', 'shiverKcal'];
const out: Record<string, unknown> = { seed, days: DAYS, seconds: Math.round((performance.now() - t0) / 1000) };
for (const [sx, label] of [[0, 'M'], [1, 'F']] as const) {
  for (const p of [0, 1]) {
    const acc = sums[sx][p];
    const m: Record<string, number> = {};
    names.forEach((nm, i) => {
      m[nm] = nm === 'n' ? acc[i] : acc[11] > 0 ? Number((acc[i] / acc[11]).toFixed(3)) : 0;
    });
    out[`${label}${p === 0 ? '1-10' : '11-20'}`] = m;
  }
}
console.log(JSON.stringify(out));
