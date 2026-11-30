// Milestone 4.2a, infancy on its own clock (DESIGN.md §3.13.1, T-032, D-086): what a nursed infant takes
// a day at each mass, against what real infants need at that mass (FAO/WHO/UNU 2004, Table 3.2), and what
// its mother pays to make the milk. A calibration measurement of bodies, not an experiment: nothing social.
//
//   node experiments/P4-infant-clock/energy.ts [clockFactor|-] [mothers=6] [seeds=1,2,3] [--sweep]
//
// With --sweep, every factor from 1 down to 0.2 in steps of 0.05, one line each, and the factor T-032's
// rule picks: the largest whose every body month of the first year inside the table's masses is within
// two individual SDs of the requirement.
//
// Bodies only, in mild scripted surroundings (26 °C, still; bodies under two body years held against a
// third of their skin), fed and nursed by the forager script of tests/fixtures/rearing.ts (nursed alone to
// half a body year, then solid food for a share rising to all of it at 2.5). With no clockFactor the
// config is the default one; on `main`, which has no infant clock, that is the old clock (factor 1).

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { aging, AGING_COLUMNS } from '../../src/sim/body/aging.ts';
import { fitness } from '../../src/sim/body/fitness.ts';
import { heat } from '../../src/sim/body/heat.ts';
import { injury } from '../../src/sim/body/injury.ts';
import * as L from '../../src/sim/body/lifecourse.ts';
import { BODY_COLUMNS, Sex, fatKgOf, metabolism } from '../../src/sim/body/metabolism.ts';
import { REPRODUCTION, REPRODUCTION_COLUMNS, mate, reproduction } from '../../src/sim/body/reproduction.ts';
import { HADZA_MAN, HADZA_WOMAN, spawnWithBody } from '../../tests/fixtures/bodies.ts';
import { fxSurroundings, still } from '../../tests/fixtures/surroundings.ts';
import { FORAGER_REARING, fxRearing } from '../../tests/fixtures/rearing.ts';

const flags = process.argv.slice(2).filter((x) => x.startsWith('--'));
const args = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const factorArg = args[0] !== undefined && args[0] !== '-' ? Number(args[0]) : undefined;
const MOTHERS = Number(args[1] ?? 6);
const SEEDS = (args[2] ?? '1,2,3').split(',').map(Number);
const SWEEP = flags.includes('--sweep');
const Lx = L as unknown as { bodyYears?: (ageYears: number, factor: number) => number; clockFactorOf?: (c: unknown) => number };

// FAO/WHO/UNU 2004, Table 3.2 (all infants): [weight kg, TEE kcal/d, energy deposition kcal/d, requirement kcal/d], months 0–1 … 11–12.
const FAO: Record<number, number[][]> = {
  [Sex.MALE]: [
    [4.58, 306, 211, 518], [5.5, 388, 183, 570], [6.28, 457, 139, 596], [6.94, 515, 53, 569], [7.48, 563, 45, 608], [7.93, 603, 36, 639],
    [8.3, 636, 17, 653], [8.62, 664, 16, 680], [8.89, 688, 14, 702], [9.13, 710, 21, 731], [9.37, 731, 21, 752], [9.62, 753, 22, 775],
  ],
  [Sex.FEMALE]: [
    [4.35, 286, 178, 464], [5.14, 356, 161, 517], [5.82, 416, 134, 550], [6.41, 469, 68, 537], [6.92, 514, 57, 571], [7.35, 552, 47, 599],
    [7.71, 584, 20, 604], [8.03, 612, 17, 629], [8.31, 637, 15, 652], [8.55, 658, 18, 676], [8.78, 679, 15, 694], [9.0, 698, 14, 712],
  ],
};
/** FAO's requirement and TEE at this weight, linear between the table's rows; null outside them. */
function fao(sex: number, kg: number): { req: number; tee: number } | null {
  const rows = FAO[sex];
  if (kg < rows[0][0] || kg > rows[rows.length - 1][0]) return null;
  for (let i = 1; i < rows.length; i++) {
    if (kg <= rows[i][0]) {
      const a = rows[i - 1];
      const b = rows[i];
      const u = (kg - a[0]) / (b[0] - a[0]);
      return { req: a[3] + u * (b[3] - a[3]), tee: a[1] + u * (b[1] - a[1]) };
    }
  }
  return null;
}
/** One individual SD of TEE at a given mass: 15% (TEE per kg, Butte et al. 2000b, via FAO/WHO/UNU 2004 §3.1). */
const SD_SHARE = 0.15;

const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const R = REPRODUCTION_COLUMNS;

function run(seed: number, factor: number | undefined): { rows: number[][]; note: string } {
const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
if (factor !== undefined) raw.infancy = { clockFactor: factor };
const config = validateConfig(raw);
const TPD = config.time.ticksPerDay;
const TPY = ticksPerYear(config);
const k = Lx.clockFactorOf ? Lx.clockFactorOf(config) : 1;
const bodyYears = (c: number) => (Lx.bodyYears ? Lx.bodyYears(c, k) : c);
let simRef: Sim | null = null;
const mild: SystemDef = fxSurroundings((tick, slot) => {
  const born = f64(simRef!, BODY_COLUMNS.born.name)[slot];
  return bodyYears((tick - born) / TPY) < 2 ? { ...still(26), contact: 0.3 } : still(26);
});
const sim = createSim(config, [fxRearing({ ...FORAGER_REARING, mateEveryDays: 0 }), mild, injury, heat, reproduction, metabolism, fitness, aging]);
simRef = sim;
const a = sim.state.agents;
const man = spawnWithBody(sim, 100, 100, HADZA_MAN);
const mothers: number[] = [];
for (let i = 0; i < MOTHERS; i++) mothers.push(spawnWithBody(sim, 100 + 3 * i, 100, { ...HADZA_WOMAN, ageYears: 24 }));
stepSim(sim, 1);
const spare = () => {
  for (let s = 0; s < a.highWater; s++) if (a.isAlive(s)) f64(sim, AGING_COLUMNS.oldAgeAtYears.name)[s] = 1000;
};
spare();
// Mate every tick until each woman has conceived.
for (let t = 0; t < 4000 && mothers.some((m) => u8(sim, R.pregnant.name)[m] === 0); t++) {
  for (const m of mothers) if (u8(sim, R.pregnant.name)[m] === 0) mate(sim, m, man);
  stepSim(sim, 1);
}

interface Track { slot: number; mother: number; sex: number; inMark: number; madeMark: number }
const tracks: Track[] = [];
const seen = new Set<number>();
// rows: [sex, body months, mass kg, intake kcal/d, mother's milk cost kcal/d, milk kg/d]
const rows: number[][] = [];
const ENDS = SWEEP ? 1.05 : 2.6; // body years
let done = false;
for (let day = 0; day < 48 * 40 && !done; day++) {
  stepSim(sim, TPD);
  spare();
  const motherOf = a.column<Uint32Array>(R.motherId.name).data;
  for (let s = 0; s < a.highWater; s++) {
    if (!a.isAlive(s) || motherOf[s] === 0 || seen.has(a.id.data[s])) continue;
    seen.add(a.id.data[s]);
    const mother = a.slotOf(motherOf[s]);
    tracks.push({ slot: s, mother, sex: u8(sim, BODY_COLUMNS.sex.name)[s], inMark: f64(sim, BODY_COLUMNS.energyIn.name)[s], madeMark: f64(sim, R.milkMadeKg.name)[mother] });
  }
  done = tracks.length === MOTHERS;
  for (const tr of tracks) {
    if (!a.isAlive(tr.slot)) continue;
    const c = (sim.state.tick - f64(sim, BODY_COLUMNS.born.name)[tr.slot]) / TPY;
    const b = bodyYears(c);
    if (b < ENDS) done = false;
    const lean = f64(sim, BODY_COLUMNS.leanKg.name)[tr.slot];
    const mass = lean + fatKgOf(f64(sim, BODY_COLUMNS.energy.name)[tr.slot], f64(sim, BODY_COLUMNS.gut.name)[tr.slot], lean);
    const inNow = f64(sim, BODY_COLUMNS.energyIn.name)[tr.slot];
    const made = a.isAlive(tr.mother) ? f64(sim, R.milkMadeKg.name)[tr.mother] : tr.madeMark;
    if (b < ENDS && c > 1 / 48) rows.push([tr.sex, b * 12, mass, inNow - tr.inMark, ((made - tr.madeMark) * REPRODUCTION.milkKcalPerKg) / REPRODUCTION.milkEfficiency, made - tr.madeMark, c]);
    tr.inMark = inNow;
    tr.madeMark = made;
  }
}
const note = `seed ${seed}: ${tracks.length} infants (${tracks.filter((t) => t.sex === Sex.MALE).length} boys), ${tracks.filter((t) => a.isAlive(t.slot)).length} alive at the end; ${mothers.filter((m) => a.isAlive(m)).length} of ${MOTHERS} mothers alive`;
return { rows, note };
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((sum, x) => sum + x, 0) / xs.length : NaN);

/** Per body month: mean of the rows; and the first year's worst months above and below. */
function summarise(rows: number[][], print: boolean): { high: number; low: number; ratioHigh: number; ratioLow: number } {
  if (print) console.log('body month | compressed years | mass kg | intake kcal/d | FAO at that mass | ratio | z (SD 15% of TEE) | mother pays kcal/d | milk kg/d');
  let high = -Infinity;
  let low = Infinity;
  let ratioHigh = -Infinity;
  let ratioLow = Infinity;
  for (let m = 0; m < 31; m++) {
    const rs = rows.filter((r) => r[1] >= m && r[1] < m + 1);
    if (!rs.length) continue;
    const ratios: number[] = [];
    const zs: number[] = [];
    const reqs: number[] = [];
    for (const r of rs) {
      const f = fao(r[0], r[2]);
      if (!f) continue;
      ratios.push(r[3] / f.req);
      zs.push((r[3] - f.req) / (SD_SHARE * f.tee));
      reqs.push(f.req);
    }
    if (zs.length && m < 12) {
      high = Math.max(high, mean(zs));
      low = Math.min(low, mean(zs));
      ratioHigh = Math.max(ratioHigh, mean(ratios));
      ratioLow = Math.min(ratioLow, mean(ratios));
    }
    if (print) {
      console.log(
        `${String(m).padStart(2)} | ${mean(rs.map((r) => r[6])).toFixed(2)} | ${mean(rs.map((r) => r[2])).toFixed(2)} | ${mean(rs.map((r) => r[3])).toFixed(0)} | ` +
          `${reqs.length ? mean(reqs).toFixed(0) : '–'} | ${ratios.length ? mean(ratios).toFixed(2) : '–'} | ${zs.length ? mean(zs).toFixed(2) : '–'} | ` +
          `${mean(rs.map((r) => r[4])).toFixed(0)} | ${mean(rs.map((r) => r[5])).toFixed(2)}`,
      );
    }
  }
  return { high, low, ratioHigh, ratioLow };
}

if (SWEEP) {
  console.log(`seeds ${SEEDS.join(', ')}, ${MOTHERS} mothers each: the first body year's worst months against FAO/WHO/UNU 2004 at the same mass`);
  console.log('factor | infancy, compressed years | worst month above: z, ratio | worst month below: z, ratio | within ±2 SD');
  let picked: number | null = null;
  let best = { k: 1, worst: Infinity };
  for (let i = 0; i <= 16; i++) {
    const k = Math.round((1 - 0.05 * i) * 100) / 100;
    const rows = SEEDS.flatMap((seed) => run(seed, k).rows);
    const w = summarise(rows, false);
    const inside = w.high <= 2 && w.low >= -2;
    if (inside && picked === null) picked = k;
    const worst = Math.max(w.high, -w.low);
    if (worst < best.worst) best = { k, worst };
    console.log(`${k.toFixed(2)} | ${(2.5 / k).toFixed(2)} | ${w.high.toFixed(2)}, ${w.ratioHigh.toFixed(2)} | ${w.low.toFixed(2)}, ${w.ratioLow.toFixed(2)} | ${inside ? 'yes' : 'no'}`);
  }
  console.log(picked !== null ? `T-032's rule picks ${picked.toFixed(2)}` : `no factor meets the rule; the smallest worst month is at ${best.k.toFixed(2)} (${best.worst.toFixed(2)} SDs)`);
} else {
  const runs = SEEDS.map((seed) => run(seed, factorArg));
  const cfg = validateConfig(factorArg === undefined ? defaultConfig(1) : { ...JSON.parse(JSON.stringify(defaultConfig(1))), infancy: { clockFactor: factorArg } });
  console.log(`infant clock factor ${Lx.clockFactorOf ? Lx.clockFactorOf(cfg) : 1}; seeds ${SEEDS.join(', ')}`);
  for (const r of runs) console.log(r.note);
  const w = summarise(runs.flatMap((r) => r.rows), true);
  console.log(`first body year, inside the table's masses: worst month above ${w.high.toFixed(2)} SDs (ratio ${w.ratioHigh.toFixed(2)}), below ${w.low.toFixed(2)} SDs (ratio ${w.ratioLow.toFixed(2)})`);
}
