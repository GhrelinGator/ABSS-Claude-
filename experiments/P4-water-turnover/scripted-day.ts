// Side work 20 (2026-12-23): the water a scripted forager's day costs the body, in three climates.
// A measurement of the body alone (heat and metabolism, scripted bodies from tests/fixtures); nothing in src/
// changes. The day is §3.8's Hadza-like day (`MAN_DAY`, `WOMAN_DAY`); the outing (ticks 42–75) is in the sun,
// the rest in shade; every hour the body drinks back what it is short, so what leaves is what the day costs
// (no surplus passed), as in tests/unit/heat.test.ts's "a Hadza-like day in warm weather".
//
//   node experiments/P4-water-turnover/scripted-day.ts
//
// Climates (air = mean + swing × cos(hour − 15 h); radiant = air; wind 1 m/s; sun 700 W/m² on the outing):
//   test        26 ± 6 °C, humidity 0.4 (the heat test's)
//   tsimane     27.7 ± 5 °C, humidity 0.785 (Tsimane villages when hydration was measured: mean 27.7 °C,
//               range 17–37.5, Rosinger 2015's thesis; humidity 78.5%, Rosinger et al. 2021)
//   founders    21.2 ± 5.9 °C, humidity 0.8 (LAKE_EYASI_TEMPERATURE; humidity at founders' bodies, water.ts)
//   founders50  as founders, humidity 0.5
// Prints, per body and climate, water out a day (kg) split into sweat and the rest, and kcal spent.

import { defaultConfig } from '../../src/sim/config.ts';
import { cosTurn } from '../../src/sim/core/dmath.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { HEAT, HEAT_COLUMNS, drink, fullWaterKg, heat, skinAreaM2 } from '../../src/sim/body/heat.ts';
import { BODY_COLUMNS, fatKgOf, metabolism } from '../../src/sim/body/metabolism.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { HADZA_MAN, HADZA_WOMAN, MAN_DAY, WOMAN_DAY, dayScript, spawnWithBody } from '../../tests/fixtures/bodies.ts';
import { fxSurroundings } from '../../tests/fixtures/surroundings.ts';
import type { Weather } from '../../tests/fixtures/surroundings.ts';

const TPD = 144;
const dt = 86_400 / TPD;
const col = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const climates: Record<string, { mean: number; swing: number; humidity: number }> = {
  test: { mean: 26, swing: 6, humidity: 0.4 },
  tsimane: { mean: 27.7, swing: 5, humidity: 0.785 },
  founders: { mean: 21.2, swing: 5.9, humidity: 0.8 },
  founders50: { mean: 21.2, swing: 5.9, humidity: 0.5 },
};

const topUp = defineSystem({
  name: 'fixture.topUp',
  create: (sim) => () => {
    if (sim.state.tick % 6 !== 0) return;
    for (let slot = 0; slot < sim.state.agents.highWater; slot++) {
      if (!sim.state.agents.isAlive(slot)) continue;
      const short = fullWaterKg(col(sim, BODY_COLUMNS.leanKg.name)[slot]) - col(sim, HEAT_COLUMNS.water.name)[slot];
      if (short > 0) drink(sim, slot, short);
    }
  },
});

for (const [who, spec, plan] of [['man', HADZA_MAN, MAN_DAY], ['woman', HADZA_WOMAN, WOMAN_DAY]] as const) {
  for (const [name, c] of Object.entries(climates)) {
    const weather = (tick: number): Weather => {
      const of = tick % TPD;
      const air = c.mean + c.swing * cosTurn(of / TPD - 15 / 24);
      return { airC: air, radiantC: air, humidity: c.humidity, windMs: 1, sunWm2: of >= 42 && of < 76 ? 700 : 0 };
    };
    const sim = createSim(defaultConfig(3), [dayScript(plan), fxSurroundings(weather), heat, topUp, metabolism]);
    const slot = spawnWithBody(sim, 100, 100, spec);
    stepSim(sim, TPD * 2);
    const out0 = col(sim, HEAT_COLUMNS.waterOut.name)[slot];
    const kcal0 = col(sim, BODY_COLUMNS.energyOut.name)[slot];
    let sweat = 0;
    for (let n = 0; n < TPD; n++) {
      stepSim(sim, 1);
      const lean = col(sim, BODY_COLUMNS.leanKg.name)[slot];
      const mass = lean + fatKgOf(col(sim, BODY_COLUMNS.energy.name)[slot], col(sim, BODY_COLUMNS.gut.name)[slot], lean);
      sweat += col(sim, HEAT_COLUMNS.sweatShare.name)[slot] * (HEAT.sweatMostKgPerHour / (3600 * HEAT.sweatMostAtSkinM2)) * skinAreaM2(mass) * dt;
    }
    const out = col(sim, HEAT_COLUMNS.waterOut.name)[slot] - out0;
    const kcal = col(sim, BODY_COLUMNS.energyOut.name)[slot] - kcal0;
    console.log(`${who.padEnd(6)} ${name.padEnd(11)} water out ${out.toFixed(2)} kg a day (sweat ${sweat.toFixed(2)}, the rest ${(out - sweat).toFixed(2)}); ${kcal.toFixed(0)} kcal; ${((1000 * out) / kcal).toFixed(2)} mL a kcal`);
  }
}
