// Side work 22 (2026-12-24): the body with and without its shell (DESIGN.md §3.9.1), against measured cold.
// A measurement of the body alone (heat and metabolism, scripted bodies from tests/fixtures). Side work 21's cases
// (experiments/P4-founder-spending/cold.ts, sources in its results.md), each run twice: with the shell (`heatSystem()`,
// the pipeline's) and without it (`heatSystem({ shell: false })`, the one-node body before side work 22). Prints what
// the body spent over the span as a multiple of its Schofield basal rate (and of 1.4 × basal for the awake cases), the
// shivering in it, W per m² of skin, the core and the shell (mean skin) at the end, and the heat drawn from the
// body's store over the span (kcal per m² of skin; a measured night's heat debt is up to 78, Kreider & Iampietro 1959).
//
//   node experiments/P4-shell/cold.ts
//
// Cases: side work 21's seven, and
//   cycle      three days of 12 h awake and still in shade at 28 °C (the Hadza's afternoons) and 12 h asleep in
//              night15's open night (15 °C air, radiant 5 °C, wind 1 m/s at the body); the third day is printed, so
//              what a night's cooling saves is set against what the day's warming takes back.

import { defaultConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { HEAT, HEAT_COLUMNS, SHELL_COLUMN, heatSystem, skinAreaM2 } from '../../src/sim/body/heat.ts';
import { BODY_COLUMNS, Effort, Sex, basalKcalPerDay, metabolism } from '../../src/sim/body/metabolism.ts';
import type { BodySpec } from '../../src/sim/body/metabolism.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { HADZA_MAN, HADZA_WOMAN, spawnWithBody } from '../../tests/fixtures/bodies.ts';
import { fxSurroundings } from '../../tests/fixtures/surroundings.ts';
import type { Weather } from '../../tests/fixtures/surroundings.ts';

const TPD = 144;
const col = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;

function hold(effort: (tick: number) => number): SystemDef {
  return defineSystem({
    name: 'fixture.effort',
    create: (sim) => () => {
      const e = sim.state.agents.column<Uint8Array>(BODY_COLUMNS.effort.name).data;
      for (let slot = 0; slot < sim.state.agents.highWater; slot++) e[slot] = effort(sim.state.tick);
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
  weather: (tick: number) => Weather;
  effort: (tick: number) => number;
  /** Hours run before the span measured, and the span. */
  before: number;
  hours: number;
}
const night15: Weather = { airC: 15, radiantC: 5, humidity: 0.8, windMs: 1 };
const shade28: Weather = { airC: 28, radiantC: 28, humidity: 0.5, windMs: 1 };
const day = (tick: number) => (tick % TPD) / TPD < 0.5; // the first 12 hours of each day
const fixed = (w: Weather, e: number, hours: number, name: string): Case => ({ name, weather: () => w, effort: () => e, before: 0, hours });
const cases: Case[] = [
  fixed({ airC: 4, radiantC: 4, humidity: 0.7, windMs: 0, hideClo: 2 }, Effort.SLEEP, 8, 'bag4'),
  fixed({ airC: 5, radiantC: 5, humidity: 0.5, windMs: 1 }, Effort.STILL, 1.5, 'wind5'),
  fixed({ airC: 5, radiantC: 5, humidity: 0.5, windMs: 0 }, Effort.STILL, 2, 'still5'),
  fixed({ airC: 20, radiantC: 20, humidity: 0.5, windMs: 0 }, Effort.SLEEP, 8, 'nude20'),
  fixed({ airC: 15, radiantC: 15, humidity: 0.8, windMs: 0 }, Effort.SLEEP, 8, 'nude15'),
  fixed(night15, Effort.SLEEP, 8, 'night15'),
  fixed({ airC: 8, radiantC: 8, humidity: 0.5, windMs: 0 }, Effort.STILL, 2, 'still8'),
  {
    name: 'cycle',
    weather: (tick) => (day(tick) ? shade28 : night15),
    effort: (tick) => (day(tick) ? Effort.STILL : Effort.SLEEP),
    before: 48,
    hours: 24,
  },
];

const MAN_70: BodySpec = { sex: Sex.MALE, ageYears: 30, leanKg: 58, fatKg: 12 };
for (const c of cases) {
  for (const [who, spec] of [['man', HADZA_MAN], ['woman', HADZA_WOMAN], ['man70', MAN_70]] as [string, BodySpec][]) {
    const row: Record<string, unknown> = { case: c.name, who };
    for (const shell of [true, false]) {
      shivered.fill(0);
      const sim = createSim(defaultConfig(3), [hold(c.effort), fxSurroundings((tick) => c.weather(tick)), heatSystem({ shell }), meter, metabolism]);
      const slot = spawnWithBody(sim, 100, 100, spec);
      stepSim(sim, 1 + Math.round((c.before * TPD) / 24));
      const mass = spec.leanKg + spec.fatKg;
      const area = skinAreaM2(mass);
      const store = () => {
        const cap = HEAT.heatCapacityJPerKgK * mass;
        const core = col(sim, HEAT_COLUMNS.coreC.name)[slot];
        return shell ? cap * ((1 - HEAT.shellShare) * core + HEAT.shellShare * col(sim, SHELL_COLUMN.name)[slot]) : cap * core;
      };
      const before = col(sim, BODY_COLUMNS.energyOut.name)[slot];
      const shiverBefore = shivered[slot];
      const storeBefore = store();
      stepSim(sim, Math.round((c.hours * TPD) / 24));
      const kcal = col(sim, BODY_COLUMNS.energyOut.name)[slot] - before;
      const shiverKcal = ((shivered[slot] - shiverBefore) * (86_400 / TPD)) / 4184;
      const basal = (basalKcalPerDay(spec.sex, spec.ageYears, mass) * c.hours) / 24;
      const tag = shell ? '' : 'Off';
      row[`xBasal${tag}`] = +(kcal / basal).toFixed(2);
      row[`xResting${tag}`] = +(kcal / (1.4 * basal)).toFixed(2);
      row[`shiverXBasal${tag}`] = +(shiverKcal / basal).toFixed(2);
      row[`kcal${tag}`] = Math.round(kcal);
      row[`wattsPerM2${tag}`] = Math.round((kcal * 4184) / (c.hours * 3600) / area);
      row[`coreEnd${tag}`] = +col(sim, HEAT_COLUMNS.coreC.name)[slot].toFixed(2);
      if (shell) row.shellEnd = +col(sim, SHELL_COLUMN.name)[slot].toFixed(1);
      row[`drawnKcalPerM2${tag}`] = Math.round((storeBefore - store()) / 4184 / area);
    }
    console.log(JSON.stringify(row));
  }
}
