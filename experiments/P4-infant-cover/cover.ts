// Side work 25 (2026-12-24): what would keep a newborn warm through a night in the open (preregistration.md).
// A measurement of the body alone: heat and metabolism as the pipeline runs them, scripted surroundings
// (tests/fixtures), no world, no mind. Nothing in src/ changes.
//
//   node experiments/P4-infant-cover/cover.ts > experiments/P4-infant-cover/logs/cover.txt
//
// Bodies: 4.4k's newborn girls of 3.3 and 2.9 kg, 14% fat, age 0, asleep.
// Nights: side work 21's hour-by-hour means at living founders' bodies (../P4-founder-spending/logs/nights-<seed>.json,
// seeds 11–14), 18:00 to 07:00, interpolated between hours, humidity 0.8; and 4.4k's constant night (air 18 °C,
// radiant 13, wind 1.5 m/s).
// Cases: what the world has, put on the newborn by script (preregistration.md lists them and their sources).
// One JSON line per body, night and case: lived, the hour it died (from 18:00), the lowest core, hours with the core
// below 35 °C, kcal spent as a multiple of basal over the hours it lived, the share of ticks shivering.

import { readFileSync } from 'node:fs';
import { defaultConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { HEAT_COLUMNS, heat } from '../../src/sim/body/heat.ts';
import { EXPOSURE } from '../../src/sim/body/exposure.ts';
import { BODY_COLUMNS, Effort, Sex, basalKcalPerDay, metabolism } from '../../src/sim/body/metabolism.ts';
import type { BodySpec } from '../../src/sim/body/metabolism.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { spawnWithBody } from '../../tests/fixtures/bodies.ts';
import { fxSurroundings } from '../../tests/fixtures/surroundings.ts';
import type { Weather } from '../../tests/fixtures/surroundings.ts';

const TPD = 144;
const HOURS = 13; // 18:00 to 07:00
const col = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;

const asleep: SystemDef = defineSystem({
  name: 'fixture.asleep',
  create: (sim) => () => {
    const e = sim.state.agents.column<Uint8Array>(BODY_COLUMNS.effort.name).data;
    for (let slot = 0; slot < sim.state.agents.highWater; slot++) e[slot] = Effort.SLEEP;
  },
});

const shivered = { ticks: 0 };
const meter = defineSystem({
  name: 'fixture.shiverMeter',
  create: (sim) => () => {
    if (col(sim, BODY_COLUMNS.shiverW.name)[0] > 0) shivered.ticks++;
  },
});

const BODIES: [string, BodySpec][] = [
  ['newborn3.3', { sex: Sex.FEMALE, ageYears: 0, leanKg: 2.838, fatKg: 0.462 }],
  ['newborn2.9', { sex: Sex.FEMALE, ageYears: 0, leanKg: 2.494, fatKg: 0.406 }],
];

// ---- nights: air, radiant, wind by hour from 18:00
interface Night {
  name: string;
  at: (hour: number) => { air: number; radiant: number; wind: number };
}
const nights: Night[] = [];
for (const seed of [11, 12, 13, 14]) {
  const rows = JSON.parse(readFileSync(`experiments/P4-founder-spending/logs/nights-${seed}.json`, 'utf8')).byHour as {
    hour: number;
    air: number;
    radiant: number;
    wind: number;
  }[];
  const byHour = new Map(rows.map((r) => [r.hour, r]));
  nights.push({
    name: `seed${seed}`,
    at: (h) => {
      const a = byHour.get(Math.floor(18 + h) % 24)!;
      const b = byHour.get(Math.floor(19 + h) % 24)!;
      const f = h - Math.floor(h);
      return { air: a.air + f * (b.air - a.air), radiant: a.radiant + f * (b.radiant - a.radiant), wind: a.wind + f * (b.wind - a.wind) };
    },
  });
}
nights.push({ name: 'const4.4k', at: () => ({ air: 18, radiant: 13, wind: 1.5 }) });

// ---- cases
interface Cover {
  contact?: number;
  hideKg?: number;
  fireKw?: number;
  fireM?: number;
  windShare?: number; // wind let through
  skyHidden?: number; // share of the sky hidden
}
const fluxAt = (kw: number, m: number) => (0.3 * kw * 1000) / (4 * Math.PI * m * m);
const CASES: [string, Cover][] = [
  ...[0.12, 0.24, 0.36, 0.48, 0.6, 0.72].map((c): [string, Cover] => [`contact${Math.round(c * 100)}`, { contact: c }]),
  ...[0.5, 1, 2, 3].map((kg): [string, Cover] => [`hide${kg}kg`, { hideKg: kg }]),
  ...[5, 10, 20].map((kw): [string, Cover] => [`fire${kw}kW@1.5m`, { fireKw: kw, fireM: 1.5 }]),
  ['fire20kW@1m', { fireKw: 20, fireM: 1 }],
  ['overhang', { windShare: 0.5, skyHidden: 0.6 }],
  ['cave', { windShare: 0.05, skyHidden: 1 }],
  ['lying', { windShare: 0.5 }],
  ['lying+contact36', { windShare: 0.5, contact: 0.36 }],
  ['hide1kg+contact36', { hideKg: 1, contact: 0.36 }],
  ['cave+contact36', { windShare: 0.05, skyHidden: 1, contact: 0.36 }],
  ['fire10kW@1.5m+hide1kg', { fireKw: 10, fireM: 1.5, hideKg: 1 }],
];

function weatherOf(night: Night, cover: Cover): (tick: number) => Weather {
  return (tick) => {
    const h = Math.min((tick * 24) / TPD, HOURS);
    const n = night.at(h);
    const open = 1 - (cover.skyHidden ?? 0);
    return {
      airC: n.air,
      radiantC: n.air - (n.air - n.radiant) * open,
      humidity: 0.8,
      windMs: n.wind * (cover.windShare ?? 1),
      contact: cover.contact ?? EXPOSURE.contactShare,
      hideClo: EXPOSURE.hideCloPerKg * (cover.hideKg ?? 0),
      fireWm2: cover.fireKw ? fluxAt(cover.fireKw, cover.fireM ?? 1.5) : 0,
    };
  };
}

function run(spec: BodySpec, night: Night, cover: Cover) {
  const sim = createSim(defaultConfig(3), [asleep, fxSurroundings(weatherOf(night, cover)), heat, meter, metabolism]);
  const slot = spawnWithBody(sim, 100, 100, spec);
  stepSim(sim, 1);
  const before = col(sim, BODY_COLUMNS.energyOut.name)[slot];
  shivered.ticks = 0;
  const total = (HOURS * TPD) / 24;
  let last = before;
  let lowest = col(sim, HEAT_COLUMNS.coreC.name)[slot];
  let below35 = 0;
  let ticks = 0;
  for (; ticks < total; ticks++) {
    stepSim(sim, 1);
    if (!sim.state.agents.isAlive(slot)) break;
    last = col(sim, BODY_COLUMNS.energyOut.name)[slot];
    const core = col(sim, HEAT_COLUMNS.coreC.name)[slot];
    if (core < lowest) lowest = core;
    if (core < 35) below35++;
  }
  const lived = ticks === total;
  const hoursRun = (ticks * 24) / TPD;
  const mass = spec.leanKg + spec.fatKg;
  const basalPerHour = basalKcalPerDay(spec.sex, spec.ageYears, mass) / 24;
  return {
    lived,
    diedHour: lived ? null : +(((ticks + 1) * 24) / TPD).toFixed(1),
    lowestCore: +lowest.toFixed(2),
    hoursBelow35: +((below35 * 24) / TPD).toFixed(1),
    xBasal: +((last - before) / (basalPerHour * Math.max(hoursRun, 1 / 6))).toFixed(2),
    shiverShare: +(shivered.ticks / Math.max(ticks, 1)).toFixed(2),
  };
}

for (const [who, spec] of BODIES) {
  for (const [name, cover] of CASES) {
    for (const night of nights) {
      console.log(JSON.stringify({ who, case: name, night: night.name, ...run(spec, night, cover) }));
    }
  }
}
