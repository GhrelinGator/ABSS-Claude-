// Side work 21 (2026-12-23): what the body spends in the cold, against measured cold exposures.
// A measurement of the body alone (heat and metabolism, scripted bodies from tests/fixtures); nothing in src/
// changes. Each case puts the Hadza-like man and woman of §3.8 (`HADZA_MAN`, `HADZA_WOMAN`) in the conditions
// of a measured exposure, holding one effort, and prints what the body spent over the measured span as a
// multiple of its Schofield basal rate (and of its resting rate, 1.4 × basal, for the awake cases), the
// shivering in it, and the core temperature at the end.
//
//   node experiments/P4-founder-spending/cold.ts
//
// Cases (sources in results.md):
//   bag4       asleep 8 h in a single blanket bag (about 2 clo) at 4 °C, still air: Scholander, Hammel,
//              Lange Andersen & Løyning 1958 (Norwegian students, nights at 3–5 °C; Leppaluoto & Hassi 1991 give
//              the bag as about 2 clo). Measured: acclimated, heat production at rest 50–55% above basal, with
//              frequent shivering in sleep; the unacclimated could not sleep for the cold.
//   wind5      naked, sitting still 90 min at 5 °C in a 1 m/s wind: Young et al. 1986 (as given by Young, Sawka &
//              Pandolf 1996): VO2 600–700 mL a minute, about 2.0–2.5 × a resting 0.28–0.30 L.
//   still5     naked, sitting still 2 h at 5 °C in still air: §3.9's target, 1.5–3.5 × resting.
//   nude20     naked, asleep 8 h at 20 °C in still shade (heat.test.ts's sleeper).
//   nude15     naked, asleep 8 h at 15 °C in still shade.
//   night15    naked, asleep 8 h at 15 °C under an open clear sky (radiant 10 °C below the air, §3.9) in a 1 m/s
//              wind at body height: a founder's night as body.exposure writes it.
//   still8     naked, lying still 2 h at 8 °C in still air: Donaldson et al. 1996 (abstract: metabolic rate in 8 °C
//              air 105 W/m² upright and 87 W/m² supine; clothing and duration not read). Printed as W/m² of skin.
// Each case runs on the Hadza-like man and woman and on a 70 kg man (heat.test.ts's MAN_70), nearer the size
// of the measured subjects.

import { defaultConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { HEAT_COLUMNS, heat, skinAreaM2 } from '../../src/sim/body/heat.ts';
import { BODY_COLUMNS, Effort, Sex, basalKcalPerDay, metabolism } from '../../src/sim/body/metabolism.ts';
import type { BodySpec } from '../../src/sim/body/metabolism.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { HADZA_MAN, HADZA_WOMAN, spawnWithBody } from '../../tests/fixtures/bodies.ts';
import { fxSurroundings } from '../../tests/fixtures/surroundings.ts';
import type { Weather } from '../../tests/fixtures/surroundings.ts';

const TPD = 144;
const col = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;

function hold(effort: number): SystemDef {
  return defineSystem({
    name: 'fixture.effort',
    create: (sim) => () => {
      const e = sim.state.agents.column<Uint8Array>(BODY_COLUMNS.effort.name).data;
      for (let slot = 0; slot < sim.state.agents.highWater; slot++) e[slot] = effort;
    },
  });
}

const shivered = new Float64Array(8);
const meter = defineSystem({
  name: 'fixture.shiverMeter',
  create: (sim) => () => {
    const shiver = col(sim, BODY_COLUMNS.shiverW.name);
    for (let slot = 0; slot < sim.state.agents.highWater; slot++) shivered[slot] += shiver[slot];
  },
});

interface Case {
  name: string;
  weather: Weather;
  effort: number;
  hours: number;
}
const cases: Case[] = [
  { name: 'bag4', weather: { airC: 4, radiantC: 4, humidity: 0.7, windMs: 0, hideClo: 2 }, effort: Effort.SLEEP, hours: 8 },
  { name: 'wind5', weather: { airC: 5, radiantC: 5, humidity: 0.5, windMs: 1 }, effort: Effort.STILL, hours: 1.5 },
  { name: 'still5', weather: { airC: 5, radiantC: 5, humidity: 0.5, windMs: 0 }, effort: Effort.STILL, hours: 2 },
  { name: 'nude20', weather: { airC: 20, radiantC: 20, humidity: 0.5, windMs: 0 }, effort: Effort.SLEEP, hours: 8 },
  { name: 'nude15', weather: { airC: 15, radiantC: 15, humidity: 0.8, windMs: 0 }, effort: Effort.SLEEP, hours: 8 },
  { name: 'night15', weather: { airC: 15, radiantC: 5, humidity: 0.8, windMs: 1 }, effort: Effort.SLEEP, hours: 8 },
  { name: 'still8', weather: { airC: 8, radiantC: 8, humidity: 0.5, windMs: 0 }, effort: Effort.STILL, hours: 2 },
];

const MAN_70: BodySpec = { sex: Sex.MALE, ageYears: 30, leanKg: 58, fatKg: 12 };
const out: Record<string, unknown>[] = [];
for (const c of cases) {
  for (const [who, spec] of [['man', HADZA_MAN], ['woman', HADZA_WOMAN], ['man70', MAN_70]] as [string, BodySpec][]) {
    shivered.fill(0);
    const sim = createSim(defaultConfig(3), [hold(c.effort), fxSurroundings(() => c.weather), heat, meter, metabolism]);
    const slot = spawnWithBody(sim, 100, 100, spec);
    stepSim(sim, 1);
    const before = col(sim, BODY_COLUMNS.energyOut.name)[slot];
    const shiverBefore = shivered[slot];
    const ticks = Math.round((c.hours * TPD) / 24);
    stepSim(sim, ticks);
    const kcal = col(sim, BODY_COLUMNS.energyOut.name)[slot] - before;
    const shiverKcal = ((shivered[slot] - shiverBefore) * (86_400 / TPD)) / 4184;
    const basal = (basalKcalPerDay(spec.sex, spec.ageYears, spec.leanKg + spec.fatKg) * c.hours) / 24;
    out.push({
      case: c.name,
      who,
      xBasal: +(kcal / basal).toFixed(2),
      xResting: +(kcal / (1.4 * basal)).toFixed(2),
      shiverXBasal: +(shiverKcal / basal).toFixed(2),
      kcal: Math.round(kcal),
      coreEnd: +col(sim, HEAT_COLUMNS.coreC.name)[slot].toFixed(2),
      wattsPerKg: +((kcal * 4184) / (c.hours * 3600) / (spec.leanKg + spec.fatKg)).toFixed(2),
      wattsPerM2: Math.round((kcal * 4184) / (c.hours * 3600) / skinAreaM2(spec.leanKg + spec.fatKg)),
    });
  }
}
for (const row of out) console.log(JSON.stringify(row));
