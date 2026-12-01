// 4.2's rest, co-rearing, attachment and the separation drive (2026-12-01, DESIGN.md §5.12): how strong the
// bonds founders form grow, how much separation they feel, and what changes against the same runs with the
// drive off (§5.12.6, the null model: every bond kept, nothing felt). A description, not an experiment: no
// threshold was preregistered and nothing social is claimed (§7.3's gives along bonds and §7.4's dyads are
// Phase 4's checks, preregistered when they are run).
//
//   node experiments/P4-attachment/attachment.ts [founders=100] [days=20] [seed=11] [--off]
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068), with the mind system built
// with separation on or off. Each hour it samples, for every living founder, the separation it feels, its
// strongest bond as it stands now, and whether that person is alive and within 50 m. At the end it prints
// the act tallies for acts on persons, deaths by cause, who is alive, food and water, and the bonds held.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { Act, ActTally } from '../../src/sim/mind/acts.ts';
import { MIND_PARTS, mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { LEDGER, LEDGER_COLUMNS, bondAfter } from '../../src/sim/mind/ledger.ts';
import { SEPARATION_COLUMN } from '../../src/sim/mind/interoception.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 20);
const seed = Number(args[2] ?? 11);
const separation = !flags.includes('--off');

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const perHour = perDay / 24;
const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { separation }) : s));
const sim = createSim(config, pipeline);
const tally = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const agents = sim.state.agents;
const L = LEDGER.entries;
const NEAR_M = 50;

/** The strongest bond agent `slot` holds now, as its entry index (global) or −1, and its value. */
function strongest(slot: number): [number, number] {
  const ids = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
  const bond = agents.column<Float32Array>(LEDGER_COLUMNS.ledBond.name).data;
  const seenAt = agents.column<Uint32Array>(LEDGER_COLUMNS.ledSeenAt.name).data;
  let best = -1;
  let top = 0;
  for (let e = slot * L; e < (slot + 1) * L; e++) {
    if (ids[e] === 0 || !(bond[e] > 0)) continue;
    const b = bondAfter(bond[e], sim.state.tick - seenAt[e], perDay);
    if (b > top) {
      top = b;
      best = e;
    }
  }
  return [best, top];
}

// The dials as founders drew them (counted after the first hour, once founders are placed at tick 0): the
// share able to bond, to feel separation, and both.
let bonders = 0;
let feelers = 0;
let both = 0;
function countDials(): void {
  const formed = agents.column<Uint8Array>(GENETICS_COLUMNS.genomeFormed.name).data;
  const attach = agents.column<Float64Array>(GENETICS_COLUMNS.attachmentStrength.name).data;
  const sens = agents.column<Float64Array>(GENETICS_COLUMNS.separationSensitivity.name).data;
  for (let s = 0; s < agents.highWater; s++) {
    if (agents.alive.data[s] !== 1 || formed[s] !== 1) continue;
    if (attach[s] > 0) bonders++;
    if (sens[s] > 0) feelers++;
    if (attach[s] > 0 && sens[s] > 0) both++;
  }
}

// Hourly samples over the living: separation felt, strongest bond, and whether that person is near.
let samples = 0;
let sepSum = 0;
let sepHigh = 0;
let bondedSamples = 0;
let bondSum = 0;
let nearSamples = 0;
const sepByDay: number[] = [];
const t0 = performance.now();
const alive: number[] = [];
for (let d = 1; d <= DAYS; d++) {
  let daySum = 0;
  let dayN = 0;
  for (let h = 0; h < 24; h++) {
    stepSim(sim, perHour);
    if (d === 1 && h === 0) countDials();
    const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
    const felt = agents.column<Float32Array>(SEPARATION_COLUMN.name).data;
    const ids = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
    const x = agents.column<Float64Array>('x').data;
    const y = agents.column<Float64Array>('y').data;
    for (let s = 0; s < agents.highWater; s++) {
      if (agents.alive.data[s] !== 1 || sex[s] === Sex.NONE) continue;
      samples++;
      sepSum += felt[s];
      daySum += felt[s];
      dayN++;
      if (felt[s] >= 0.5) sepHigh++;
      const [e, b] = strongest(s);
      if (e < 0 || b < 0.3) continue;
      bondedSamples++;
      bondSum += b;
      const o = agents.slotOf(ids[e]);
      if (o >= 0 && agents.alive.data[o] === 1 && Math.hypot(x[o] - x[s], y[o] - y[s]) <= NEAR_M) nearSamples++;
    }
  }
  sepByDay.push(dayN > 0 ? daySum / dayN : 0);
  if (d % 5 === 0) alive.push(agents.count);
}
const sec = (performance.now() - t0) / 1000;

// Bonds held at the end, by the living.
const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
const ids = agents.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
const bond = agents.column<Float32Array>(LEDGER_COLUMNS.ledBond.name).data;
const seenAt = agents.column<Uint32Array>(LEDGER_COLUMNS.ledSeenAt.name).data;
const rearH = agents.column<Float32Array>(LEDGER_COLUMNS.ledRearH.name).data;
const touchH = agents.column<Float32Array>(LEDGER_COLUMNS.ledTouchH.name).data;
let living = 0;
let known = 0;
let over01 = 0;
let over05 = 0;
let withBond05 = 0;
let topSum = 0;
let coReared = 0;
let touchHours = 0;
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1 || sex[s] === Sex.NONE) continue;
  living++;
  let any05 = false;
  let top = 0;
  for (let e = s * L; e < (s + 1) * L; e++) {
    if (ids[e] === 0) continue;
    known++;
    touchHours += touchH[e];
    if (rearH[e] >= LEDGER.coRearedHours) coReared++;
    const b = bondAfter(bond[e], sim.state.tick - seenAt[e], perDay);
    if (b >= 0.1) over01++;
    if (b >= 0.5) {
      over05++;
      any05 = true;
    }
    if (b > top) top = b;
  }
  if (any05) withBond05++;
  topSum += top;
}

const causes = Object.entries(DeathCause)
  .filter(([, v]) => deaths[v] > 0)
  .map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`)
  .join(', ');
const r = (v: number, p = 0) => v.toFixed(p);
const begun = (a: number) => tally[ActTally.BEGUN + a];
let plantKg = 0;
for (let i = 0; i < 8; i++) plantKg += tally[ActTally.PLANT_KG + i];
console.log(`seed ${seed}, ${N} founders, ${DAYS} days, the Hadza's temperatures, separation ${separation ? 'on' : 'off'} (${r(sec, 1)} s)`);
console.log(`founders able to bond (attachmentStrength > 0) ${bonders}, to feel separation ${feelers}, both ${both}`);
console.log(`alive by 5 days: ${alive.join(' / ')}; deaths ${causes}`);
console.log(
  `acts begun on persons: touch ${begun(Act.TOUCH)}, follow ${begun(Act.FOLLOW)}, attend ${begun(Act.ATTEND)}, give ${begun(Act.GIVE)} (given ${tally[ActTally.GIVEN]}), take ${begun(Act.TAKE)}; blows on persons ${tally[ActTally.BLOWS_ON_PERSONS]}`,
);
console.log(`decisions ${tally[ActTally.DECISIONS]}, interrupts ${tally[ActTally.INTERRUPTS]}; eaten ${r(tally[ActTally.KCAL] / 1000)} thousand kcal; plants ${r(plantKg)} kg, meat ${r(tally[ActTally.MEAT_KG])} kg, water ${r(tally[ActTally.WATER_KG])} kg`);
console.log(
  `separation felt (hourly, the living): mean ${r(samples ? sepSum / samples : 0, 3)}, at 0.5 or more ${r(samples ? (100 * sepHigh) / samples : 0, 1)}% of hours; by day ${sepByDay.map((v) => r(v, 2)).join(' ')}`,
);
console.log(
  `hours with a strongest bond of 0.3 or more ${r(samples ? (100 * bondedSamples) / samples : 0, 1)}% (mean bond ${r(bondedSamples ? bondSum / bondedSamples : 0, 2)}), of them with that person alive within ${NEAR_M} m ${r(bondedSamples ? (100 * nearSamples) / bondedSamples : 0, 1)}%`,
);
console.log(
  `at day ${DAYS}, ${living} alive: entries ${known}, bond ≥ 0.1 ${over01}, ≥ 0.5 ${over05}; living with a bond ≥ 0.5 ${withBond05}; mean strongest bond ${r(living ? topSum / living : 0, 3)}; contact hours ${r(touchHours, 1)}; co-reared marks ${coReared}`,
);
