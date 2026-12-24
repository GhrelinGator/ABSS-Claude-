// 4.4k (2026-12-24): a newborn's warmth against measured newborns (sources in results.md). A measurement of the body
// alone: heat and metabolism as the pipeline runs them, scripted surroundings (tests/fixtures), no world, no mind.
// Run on `main` before any change (logs/check-before.txt) and after (logs/check-after.txt).
//
//   node experiments/P4-infant-warmth/check.ts
//
// Bodies: a newborn girl of 3.3 kg (Hey's "over 3 kg") and one of 2.9 kg (the rearing script's mean birth weight),
// both with 14% fat (§3.13's newborn), age 0; the Hadza-like woman for comparison where it matters.
// Cases:
//   neutral  naked, asleep, still shaded air at 50% humidity, radiant = air, 26–37 °C in steps of 0.5: 8 hours, the
//            last 2 measured. The lowest air at which the body neither shivers (under 2% of its basal rate) nor lets
//            its core fall is its lower critical temperature (measured: about 34 °C on the day of birth, 32–33 °C
//            within a couple of days for a 3 kg baby, Hey & Katz 1970).
//   most     naked, asleep, still air at 15 °C: the second hour's heat made, as a multiple of the basal rate and in W
//            per m² of skin (measured: about 2.5 times the minimum, Hey 1969; about 70 W/m² the most a neonate can
//            compensate, Fransson et al. 2005), and the hours until the core reaches 26 °C.
//   arms     the founders' open night (air 18 °C, radiant 13 °C, 80% humidity, wind 1.5 m/s at the body, side work 21),
//            asleep, the carrier covering 12%, 24% or 36% of the skin: 12 hours or until death; what is spent, the
//            share of ticks shivering, the core at the end.
// Also printed: each body's basal rate per kg (measured about 49 kcal/kg/day: 7 mL O2/kg/min from day 2, Hey 1969;
// 49 at 1 month asleep, Butte et al. 1990), skin area and tissue insulation, closed and open, as heat computes them.

import { defaultConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { HEAT, HEAT_COLUMNS, heat, skinAreaM2 } from '../../src/sim/body/heat.ts';
import * as HEAT_MODULE from '../../src/sim/body/heat.ts';
import { BODY_COLUMNS, Effort, Sex, basalKcalPerDay, metabolism } from '../../src/sim/body/metabolism.ts';
import type { BodySpec } from '../../src/sim/body/metabolism.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { HADZA_WOMAN, spawnWithBody } from '../../tests/fixtures/bodies.ts';
import { fxSurroundings } from '../../tests/fixtures/surroundings.ts';
import type { Weather } from '../../tests/fixtures/surroundings.ts';

const TPD = 144;
const TICK_S = 86_400 / TPD;
const col = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;

const asleep: SystemDef = defineSystem({
  name: 'fixture.asleep',
  create: (sim) => () => {
    const e = sim.state.agents.column<Uint8Array>(BODY_COLUMNS.effort.name).data;
    for (let slot = 0; slot < sim.state.agents.highWater; slot++) e[slot] = Effort.SLEEP;
  },
});

const shivered = { w: 0, ticks: 0 };
const meter = defineSystem({
  name: 'fixture.shiverMeter',
  create: (sim) => () => {
    const w = col(sim, BODY_COLUMNS.shiverW.name)[0];
    shivered.w += w;
    if (w > 0) shivered.ticks++;
  },
});

const NEWBORN_33: BodySpec = { sex: Sex.FEMALE, ageYears: 0, leanKg: 2.838, fatKg: 0.462 };
const NEWBORN_29: BodySpec = { sex: Sex.FEMALE, ageYears: 0, leanKg: 2.494, fatKg: 0.406 };
const BODIES: [string, BodySpec][] = [['newborn3.3', NEWBORN_33], ['newborn2.9', NEWBORN_29]];

// The body's tissue insulation as heat computes it, if heat exports a helper for it (after 4.4k); else §3.9's formula.
type TissueFn = (ageYears: number, massKg: number, fatShare: number) => { closed: number; open: number };
const tissueOf: TissueFn =
  (HEAT_MODULE as unknown as { tissueInsulation?: TissueFn }).tissueInsulation ??
  ((_age, _mass, fatShare) => ({ closed: HEAT.tissueClosed + HEAT.tissueClosedPerFatShare * fatShare, open: HEAT.tissueOpen }));

interface Run {
  kcal: number;
  shiverKcal: number;
  shiverTicks: number;
  ticks: number;
  coreEnd: number;
  coreStart: number;
  diedHour: number | null;
}

/** Run one body in `weather`, asleep: `warm` hours unmeasured, then `hours` measured (or until it dies). */
function run(spec: BodySpec, weather: Weather, warm: number, hours: number): Run {
  const sim = createSim(defaultConfig(3), [asleep, fxSurroundings(() => weather), heat, meter, metabolism]);
  const slot = spawnWithBody(sim, 100, 100, spec);
  stepSim(sim, 1 + Math.round((warm * TPD) / 24));
  const before = col(sim, BODY_COLUMNS.energyOut.name)[slot];
  const coreStart = col(sim, HEAT_COLUMNS.coreC.name)[slot];
  shivered.w = 0;
  shivered.ticks = 0;
  let ticks = 0;
  let last = before;
  let core = coreStart;
  const total = Math.round((hours * TPD) / 24);
  for (; ticks < total; ticks++) {
    stepSim(sim, 1);
    if (!sim.state.agents.isAlive(slot)) break;
    last = col(sim, BODY_COLUMNS.energyOut.name)[slot];
    core = col(sim, HEAT_COLUMNS.coreC.name)[slot];
  }
  const died = ticks < total ? warm + ((ticks + 1) * 24) / TPD : null;
  return { kcal: last - before, shiverKcal: (shivered.w * TICK_S) / 4184, shiverTicks: shivered.ticks, ticks, coreEnd: core, coreStart, diedHour: died };
}

for (const [who, spec] of BODIES) {
  const mass = spec.leanKg + spec.fatKg;
  const basal = basalKcalPerDay(spec.sex, spec.ageYears, mass);
  const tissue = tissueOf(spec.ageYears, mass, spec.fatKg / mass);
  console.log(JSON.stringify({ who, massKg: mass, basalKcalPerDay: +basal.toFixed(1), basalPerKg: +(basal / mass).toFixed(1), skinM2: +skinAreaM2(mass).toFixed(3), tissueClosed: +tissue.closed.toFixed(4), tissueOpen: +tissue.open.toFixed(4) }));

  // neutral: the lower critical temperature.
  const sweep: string[] = [];
  let lowestNeutral: number | null = null;
  for (let air = 37; air >= 26; air -= 0.5) {
    const r = run(spec, { airC: air, radiantC: air, humidity: 0.5, windMs: 0 }, 6, 2);
    const shiverShareOfBasal = r.shiverKcal / ((basal * 2) / 24);
    const falling = r.coreEnd < r.coreStart - 0.05;
    const neutral = shiverShareOfBasal < 0.02 && !falling;
    if (neutral) lowestNeutral = air;
    sweep.push(`${air}:${(r.kcal / ((basal * 2) / 24)).toFixed(2)}x/${r.coreEnd.toFixed(2)}`);
    if (!neutral && lowestNeutral !== null) break;
  }
  console.log(JSON.stringify({ who, case: 'neutral', lowerCriticalC: lowestNeutral, sweep: sweep.join(' ') }));

  // most: the second hour at 15 °C, still, and the hours to 26 °C.
  {
    const r = run(spec, { airC: 15, radiantC: 15, humidity: 0.5, windMs: 0 }, 1, 1);
    const long = run(spec, { airC: 15, radiantC: 15, humidity: 0.5, windMs: 0 }, 0, 48);
    const w = (r.kcal * 4184) / 3600;
    console.log(JSON.stringify({ who, case: 'most', xBasal: +(r.kcal / (basal / 24)).toFixed(2), wattsPerM2: Math.round(w / skinAreaM2(mass)), coreAfter2h: +r.coreEnd.toFixed(2), hoursTo26: long.diedHour === null ? '>48' : +long.diedHour.toFixed(1) }));
  }

  // arms: the founders' open night, held, covered 12–36%.
  for (const contact of [0.12, 0.24, 0.36]) {
    const r = run(spec, { airC: 18, radiantC: 13, humidity: 0.8, windMs: 1.5, contact }, 0, 12);
    const hoursRun = (r.ticks * 24) / TPD;
    console.log(JSON.stringify({ who, case: 'arms', contact, xBasal: +(r.kcal / ((basal * Math.max(hoursRun, 1 / 6)) / 24)).toFixed(2), shiverShareOfTicks: +(r.shiverTicks / Math.max(r.ticks, 1)).toFixed(2), coreEnd: +r.coreEnd.toFixed(2), diedHour: r.diedHour === null ? null : +r.diedHour.toFixed(1) }));
  }
}

// The carrier's side: a woman covered by what a carried newborn's contact would be, for comparison (12% as now).
{
  const r = run(HADZA_WOMAN, { airC: 18, radiantC: 13, humidity: 0.8, windMs: 1.5, contact: 0.12 }, 0, 12);
  const r0 = run(HADZA_WOMAN, { airC: 18, radiantC: 13, humidity: 0.8, windMs: 1.5, contact: 0 }, 0, 12);
  console.log(JSON.stringify({ who: 'woman', case: 'arms-carrier', kcalCovered12: Math.round(r.kcal), kcalUncovered: Math.round(r0.kcal) }));
}
