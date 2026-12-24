// Side work 21 (2026-12-23): what founders are in when they shiver, hour by hour, and how long they walk.
// A measurement: nothing in src/ changes. One run of the real pipeline in the Hadza's temperatures (D-068),
// 100 founders in a 3 km disc (as experiments/P4-water-turnover/water.ts), with one observer placed after
// body.heat that reads and never writes.
//
//   node experiments/P4-founder-spending/nights.ts <seed> [days=10]
//
// Prints one JSON line: for each hour of the day, the mean over living founders of air and radiant temperature
// at the body (°C), wind at the body (m/s), the operative temperature body.heat computes (°C, without sun or
// fire, at the body's own walking speed), skin against others (share), hides held (clo), fire's heat (W/m²),
// the share asleep, shivering (W) and core temperature; and per founder-day, kcal spent and shivered, the
// share of the shivering between 18:00 and 06:00, hours' worth of ticks spent moving and km walked.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { BODY_COLUMNS, Effort } from '../../src/sim/body/metabolism.ts';
import { HEAT, HEAT_COLUMNS, SURROUNDINGS, heatSystem } from '../../src/sim/body/heat.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2] ?? 11);
const DAYS = Number(process.argv[3] ?? 10);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const dt = 86_400 / perDay;
const H = HEAT;

// Per hour of day: [n, air, radiant, wind, operative, contact, hideClo, fire, asleep, shiverW, core]
const NF = 11;
const hours = Array.from({ length: 24 }, () => new Float64Array(NF));
let founderTicks = 0;
let kcalOut = 0;
let shiverJ = 0;
let shiverNightJ = 0;
let movingS = 0;
let movedM = 0;

const observe: SystemDef = defineSystem({
  name: 'observe.afterHeat',
  create(sim) {
    const agents = sim.state.agents;
    return () => {
      const f = (name: string) => agents.column<Float64Array>(name).data;
      const air = f(SURROUNDINGS.airC.name);
      const radiant = f(SURROUNDINGS.radiantC.name);
      const wind = f(SURROUNDINGS.windMs.name);
      const contact = f(SURROUNDINGS.contact.name);
      const hide = f(SURROUNDINGS.hideClo.name);
      const fire = f(SURROUNDINGS.fireWm2.name);
      const shiver = f(BODY_COLUMNS.shiverW.name);
      const core = f(HEAT_COLUMNS.coreC.name);
      const moved = f(BODY_COLUMNS.movedM.name);
      const moving = f(BODY_COLUMNS.movingS.name);
      const effort = agents.column<Uint8Array>(BODY_COLUMNS.effort.name).data;
      const hour = Math.floor(((sim.state.tick % perDay) * 24) / perDay);
      const night = hour >= 18 || hour < 6;
      const row = hours[hour];
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        const walk = moved[s] / dt;
        let speed = Math.sqrt(wind[s] * wind[s] + walk * walk);
        if (speed < H.slowestAirMs) speed = H.slowestAirMs;
        const hc = H.convectionPerRootMs * Math.sqrt(speed);
        const operative = (H.radiationWPerM2K * radiant[s] + hc * air[s]) / (hc + H.radiationWPerM2K);
        row[0] += 1;
        row[1] += air[s];
        row[2] += radiant[s];
        row[3] += wind[s];
        row[4] += operative;
        row[5] += contact[s];
        row[6] += hide[s];
        row[7] += fire[s];
        row[8] += effort[s] === Effort.SLEEP ? 1 : 0;
        row[9] += shiver[s];
        row[10] += core[s];
        founderTicks += 1;
        shiverJ += shiver[s] * dt;
        if (night) shiverNightJ += shiver[s] * dt;
        movingS += moving[s];
        movedM += moved[s];
      }
    };
  },
});

// Metabolism clears the body's columns after charging them, so the observer sits between heat and metabolism.
const pipeline: SystemDef[] = [];
// Added in side work 22 (2026-12-24, experiments/P4-shell/), changing nothing when unset: ABSS_SHELL=off runs the
// one-node body of DESIGN.md §3.9 before the shell (`heatSystem({ shell: false })`, §3.9.1).
const shellOff = process.env.ABSS_SHELL === 'off';
for (const s0 of SIM_PIPELINE) {
  const s = shellOff && s0.name === 'body.heat' ? heatSystem({ shell: false }) : s0;
  pipeline.push(s);
  if (s.name === 'body.heat') pipeline.push(observe);
}
const sim = createSim(config, pipeline);
stepSim(sim, 1);
while (sim.state.tick < DAYS * perDay) {
  const aliveBefore = new Map<number, number>();
  const agents = sim.state.agents;
  const out = agents.column<Float64Array>(BODY_COLUMNS.energyOut.name).data;
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1) aliveBefore.set(agents.id.data[s], out[s]);
  stepSim(sim, 1);
  const outAfter = agents.column<Float64Array>(BODY_COLUMNS.energyOut.name).data;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1) continue;
    const was = aliveBefore.get(agents.id.data[s]);
    if (was !== undefined) kcalOut += outAfter[s] - was;
  }
}

const r = (x: number, d = 2) => +x.toFixed(d);
const byHour = hours.map((h, hour) => {
  const n = h[0] || 1;
  return {
    hour,
    air: r(h[1] / n, 1),
    radiant: r(h[2] / n, 1),
    wind: r(h[3] / n),
    operative: r(h[4] / n, 1),
    contact: r(h[5] / n, 3),
    hideClo: r(h[6] / n, 3),
    fireWm2: r(h[7] / n, 1),
    asleep: r(h[8] / n),
    shiverW: r(h[9] / n, 1),
    core: r(h[10] / n),
  };
});
const fdays = founderTicks / perDay;
console.log(
  JSON.stringify({
    seed,
    days: DAYS,
    founderDays: r(fdays, 1),
    perFounderDay: {
      kcalOut: Math.round(kcalOut / fdays),
      shiverKcal: Math.round(shiverJ / 4184 / fdays),
      shiverAtNightShare: r(shiverNightJ / shiverJ),
      movingH: r(movingS / 3600 / fdays),
      walkedKm: r(movedM / 1000 / fdays),
    },
    byHour,
  }),
);
