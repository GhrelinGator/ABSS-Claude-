// 4.4j: the gut's rates against measured gastric emptying (docs/TUNING_LOG.md T-042, results.md here).
// Scripted bodies in the real body.gut and body.metabolism, nothing else: a Hadza-like man (tests/fixtures)
// eats a meal in one tick, or grazes at a steady rate, and the script reads what his gut still holds.
// Written before src/ changed, so the same script measures main and the change:
//
//   node experiments/P4-gut-rates/check.ts            prints markdown; ABSS_JSON=<file> also writes the numbers
//
// Retention is the share of a meal still in the body's gut (energy, §3.8) and stomach (bulk, §4.9.2). The gut's
// half of felt hunger is §4.9.1's ½ × (1 − fill), fill the larger of gut kcal ÷ 1,080 and stomach kg ÷ 2 (an
// adult's; read from the exported constants so a change to them shows). Meals' mass, where the source gives none,
// is taken at 1,000 kcal a kg (a tuber's in the plant catalogue; Vasavid's meal is about 1 kcal a g).

import { writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { GUT, GUT_COLUMNS, gut, swallow } from '../../src/sim/body/gut.ts';
import { BODY_COLUMNS, METABOLISM, ingest, metabolism } from '../../src/sim/body/metabolism.ts';
import { INTEROCEPTION } from '../../src/sim/mind/interoception.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { REPRODUCTION } from '../../src/sim/body/reproduction.ts';
import { HADZA_MAN, HADZA_WOMAN, feedAsMilk, spawnWithBody } from '../../tests/fixtures/bodies.ts';

const FULL_GUT_KCAL = METABOLISM.absorbKcalPerMinute * 60 * INTEROCEPTION.fullGutHours;

function world(): Sim {
  const raw = JSON.parse(JSON.stringify(defaultConfig(5)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  return createSim(validateConfig(raw), [gut, metabolism]);
}
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const gutKcal = (sim: Sim, s: number) => f64(sim, BODY_COLUMNS.gut.name)[s];
const stomachKg = (sim: Sim, s: number) => f64(sim, GUT_COLUMNS.stomachKg.name)[s];
const gutHalf = (sim: Sim, s: number) => {
  const a = gutKcal(sim, s) / FULL_GUT_KCAL;
  const b = stomachKg(sim, s) / GUT.stomachMostKg;
  const fill = Math.min(1, Math.max(a, b));
  return 0.5 * (1 - fill);
};

/** A meal of `kcal` and `kg` eaten within one tick; the gut and stomach read every tick for `hours`. */
function meal(kcal: number, kg: number, hours: number, spec = HADZA_MAN): { minutes: number[]; energy: number[]; bulk: number[] } {
  const sim = world();
  const s = spawnWithBody(sim, 300, 300, spec);
  const tickMin = 1440 / sim.config.time.ticksPerDay;
  ingest(sim, s, kcal);
  swallow(sim, s, kg);
  const minutes = [0];
  const energy = [1];
  const bulk = [1];
  for (let t = 1; t * tickMin <= hours * 60; t++) {
    stepSim(sim, 1);
    minutes.push(t * tickMin);
    energy.push(gutKcal(sim, s) / kcal);
    bulk.push(kg > 0 ? stomachKg(sim, s) / kg : 0);
  }
  return { minutes, energy, bulk };
}
const at = (c: { minutes: number[] }, series: number[], min: number) => series[c.minutes.findIndex((m) => m >= min)];
const half = (c: { minutes: number[] }, series: number[]) => {
  const i = series.findIndex((y) => y <= 0.5);
  if (i <= 0) return i === 0 ? 0 : NaN;
  // Linear between the ticks either side of a half.
  const [m0, m1, y0, y1] = [c.minutes[i - 1], c.minutes[i], series[i - 1], series[i]];
  return m0 + ((y0 - 0.5) / (y0 - y1)) * (m1 - m0);
};

/** Grazing: `kcalPerHour` of food at `kcalPerKg` swallowed evenly over `hours`, then nothing for `afterHours`. */
function graze(kcalPerHour: number, kcalPerKg: number, hours: number, afterHours: number) {
  const sim = world();
  const s = spawnWithBody(sim, 300, 300, HADZA_MAN);
  const perHour = sim.config.time.ticksPerDay / 24;
  const startHalf = gutHalf(sim, s);
  for (let t = 0; t < hours * perHour; t++) {
    const kcal = kcalPerHour / perHour;
    ingest(sim, s, kcal);
    swallow(sim, s, kcal / kcalPerKg);
    stepSim(sim, 1);
  }
  const end = { gut: gutKcal(sim, s), stomach: stomachKg(sim, s), dHunger: gutHalf(sim, s) - startHalf };
  stepSim(sim, afterHours * perHour);
  const later = { gut: gutKcal(sim, s), stomach: stomachKg(sim, s), dHunger: gutHalf(sim, s) - startHalf };
  return { end, later };
}

const r3 = (x: number) => (Number.isFinite(x) ? x.toFixed(3) : '–');
const r0 = (x: number) => (Number.isFinite(x) ? x.toFixed(0) : '–');
const out: Record<string, unknown> = {};
const lines: string[] = [];

// 1. Vasavid et al. 2014: 267 kcal (100 g rice, an egg, 100 mL water), eaten within 10 minutes; 189 healthy
// adults, solid label (the egg); medians at 0.5, 1, 1.5, 2, 3 and 4 h.
const VASAVID: [number, number][] = [[30, 0.883], [60, 0.618], [90, 0.356], [120, 0.163], [180, 0.034], [240, 0.011]];
{
  const c = meal(267, 0.27, 5);
  lines.push('## 1. A 267 kcal meal of 0.27 kg (Vasavid et al. 2014: 189 adults, the solid label, medians)', '');
  lines.push('| hours | measured | energy in the gut | bulk in the stomach |', '|---|---|---|---|');
  let seE = 0;
  let seB = 0;
  for (const [min, y] of VASAVID) {
    const e = at(c, c.energy, min);
    const b = at(c, c.bulk, min);
    seE += (e - y) ** 2;
    seB += (b - y) ** 2;
    lines.push(`| ${min / 60} | ${y.toFixed(3)} | ${r3(e)} | ${r3(b)} |`);
  }
  const rmsE = Math.sqrt(seE / VASAVID.length);
  const rmsB = Math.sqrt(seB / VASAVID.length);
  lines.push(`| half-time, min | 68.7 (45.1–107.8) | ${r0(half(c, c.energy))} | ${r0(half(c, c.bulk))} |`);
  lines.push(`| root-mean-square error | | ${r3(rmsE)} | ${r3(rmsB)} |`, '');
  out.vasavid = { rmsEnergy: rmsE, rmsBulk: rmsB, halfEnergy: half(c, c.energy), halfBulk: half(c, c.bulk) };
}

// 2. Half-times by a meal's energy (fixed composition; J Nucl Med 1989;30:1106: 57, 70 and 95 min for 150, 300
// and 600 kcal) and other standard solid meals (238–378 kcal: Szarka 68, Maes 71, Ghoos 72, Perri 88 min;
// Nusynowitz & Benedetto's 350 kcal, 300 g meal; Siegel et al.'s egg 77.6 min).
{
  lines.push('## 2. Half-times by a meal\'s energy, minutes (mass at 1,000 kcal a kg unless given)', '');
  lines.push('| meal | measured | energy | bulk |', '|---|---|---|---|');
  const rows: [string, number, number, string][] = [
    ['150 kcal', 150, 0.15, '57'],
    ['238 kcal', 238, 0.238, '68 ± 15 (Szarka 2008)'],
    ['300 kcal', 300, 0.3, '70'],
    ['320 kcal', 320, 0.32, '72 ± 22 (Ghoos 1993)'],
    ['350 kcal, 0.30 kg', 350, 0.3, 'lag under 45 + 0.52–0.74% a minute (Nusynowitz & Benedetto 1994)'],
    ['378 kcal', 378, 0.378, '88 ± 29 (Perri 2010)'],
    ['600 kcal', 600, 0.6, '95'],
    ['1,000 kcal, 1 kg', 1000, 1, '(§4.9.2\'s estimate: a kilogram leaves in 3–4 hours)'],
  ];
  const halves: Record<string, [number, number]> = {};
  for (const [name, kcal, kg, measured] of rows) {
    const c = meal(kcal, kg, 10);
    halves[name] = [half(c, c.energy), half(c, c.bulk)];
    lines.push(`| ${name} | ${measured} | ${r0(halves[name][0])} | ${r0(halves[name][1])} |`);
  }
  {
    const c = meal(1000, 1, 10);
    const gone = (series: number[]) => c.minutes[series.findIndex((y) => y <= 0.1)] / 60;
    lines.push(`| 1,000 kcal, 1 kg: hours to 90% gone | 3–4 (estimate) | ${gone(c.energy).toFixed(1)} | ${gone(c.bulk).toFixed(1)} |`);
  }
  lines.push('');
  out.halves = halves;
}

// 3. Grazing: food swallowed evenly for 2 hours (the eat act's cap on work), then an hour of nothing.
{
  lines.push('## 3. Grazing for 2 hours, then an hour without food (the gut\'s half of felt hunger, from empty)', '');
  lines.push('| kcal an hour | food kcal a kg | gut kcal at 2 h | stomach kg | Δ hunger at 2 h | gut kcal at 3 h | Δ hunger at 3 h |', '|---|---|---|---|---|---|---|');
  const grazing: unknown[] = [];
  for (const [rate, density] of [[60, 1000], [120, 1000], [180, 1000], [300, 1000], [600, 1000], [120, 300], [300, 300], [120, 3000]] as const) {
    const g = graze(rate, density, 2, 1);
    grazing.push({ rate, density, ...g });
    lines.push(`| ${rate} | ${density} | ${r0(g.end.gut)} | ${g.end.stomach.toFixed(3)} | ${g.end.dHunger.toFixed(3)} | ${r0(g.later.gut)} | ${g.later.dHunger.toFixed(3)} |`);
  }
  lines.push('');
  out.grazing = grazing;
}

// 4. A woman: the same meal (the measured rates differ by sex; this body has none).
{
  const c = meal(267, 0.27, 5, HADZA_WOMAN);
  out.woman = { halfEnergy: half(c, c.energy), halfBulk: half(c, c.bulk) };
  lines.push(`A Hadza-like woman, the same 267 kcal meal: half-time ${r0(half(c, c.energy))} min (energy), ${r0(half(c, c.bulk))} min (bulk); the gut has no sex.`, '');
}

// 5. A newborn of 2.5 kg and a feed of 20 g a kg (50 g) of milk: half of expressed breast milk left newborns'
// stomachs (2.5 kg on average) in 47 minutes (16–86) (Van Den Driessche et al. 1999; §3.13.2's check).
{
  const sim = world();
  const s = spawnWithBody(sim, 300, 300, { sex: 2, ageYears: 0, leanKg: 2.15, fatKg: 0.35 });
  const kg = 0.05;
  const kcal = kg * REPRODUCTION.milkKcalPerKg;
  feedAsMilk(sim, s, kcal);
  swallow(sim, s, kg);
  const tickMin = 1440 / sim.config.time.ticksPerDay;
  const c = { minutes: [0], energy: [1], bulk: [1] };
  for (let t = 1; t * tickMin <= 240; t++) {
    stepSim(sim, 1);
    c.minutes.push(t * tickMin);
    c.energy.push(gutKcal(sim, s) / kcal);
    c.bulk.push(stomachKg(sim, s) / kg);
  }
  out.newborn = { halfEnergy: half(c, c.energy), halfBulk: half(c, c.bulk) };
  lines.push(`A newborn of 2.5 kg, a 50 g feed of milk: half-time ${r0(half(c, c.energy))} min (energy), ${r0(half(c, c.bulk))} min (bulk); measured 47 (16–86).`, '');
}

console.log(lines.join('\n'));
if (process.env.ABSS_JSON) writeFileSync(process.env.ABSS_JSON, JSON.stringify(out, null, 1));
