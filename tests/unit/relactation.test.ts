// Milk that has stopped comes back to suckling (docs/DESIGN.md §3.13.5, 4.6e, T-056). A mother delivers, her
// newborn is never nursed, her milk ends as §3.13 has it; then a scripted mouth suckles at her through the door
// `nurse`, asking a set amount a day, and milk comes back after the days the relactation cohorts measured.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditConserved } from '../../src/sim/core/audit.ts';
import { defaultConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { aging, AGING_COLUMNS } from '../../src/sim/body/aging.ts';
import { fitness } from '../../src/sim/body/fitness.ts';
import { heat } from '../../src/sim/body/heat.ts';
import { injury } from '../../src/sim/body/injury.ts';
import { metabolism } from '../../src/sim/body/metabolism.ts';
import {
  RELACTATION_COLUMNS,
  REPRODUCTION,
  REPRODUCTION_COLUMNS,
  REPRODUCTION_PARTS,
  mate,
  nurse,
  reproductionSystem,
} from '../../src/sim/body/reproduction.ts';
import { HADZA_MAN, HADZA_WOMAN, fxKeeper, spawnWithBody } from '../fixtures/bodies.ts';
import { fxSurroundings, still } from '../fixtures/surroundings.ts';

const TPD = 144;
const R = REPRODUCTION_COLUMNS;
const END = REPRODUCTION.milkEndsBelowPerDay;
const FULL = REPRODUCTION.milkAskedFullPerDay;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;

interface Rig {
  sim: Sim;
  /** The woman suckled at, and the body the milk goes into. */
  woman: number;
  mouth: number;
  /** Milk asked a day while > 0; `all` asks for whatever the breast holds as well. */
  suckle: { perDay: number; all: boolean };
}

/**
 * A man and a woman of 24 in mild air, fed and watered by the keeper. With `deliver`, she conceives and delivers,
 * her newborn is never nursed, and the run goes on until her milk has ended and what was left was taken back.
 */
function rig(seed: number, deliver: boolean, relactation = true): Rig {
  const r: Rig = { sim: null as unknown as Sim, woman: -1, mouth: -1, suckle: { perDay: 0, all: false } };
  const mouthOf = defineSystem({
    name: 'fixture.mouth',
    create: (sim) => () => {
      if (!(r.suckle.perDay > 0)) return;
      const held = r.suckle.all ? f64(sim, R.milkKg.name)[r.woman] : 0;
      nurse(sim, r.woman, r.mouth, r.suckle.perDay / TPD + held);
    },
  });
  const sim = createSim(defaultConfig(seed), [fxKeeper, mouthOf, fxSurroundings(() => still(26)), injury, heat, reproductionSystem({ relactation }), metabolism, fitness, aging]);
  r.sim = sim;
  r.mouth = spawnWithBody(sim, 100, 100, HADZA_MAN);
  r.woman = spawnWithBody(sim, 100, 100, { ...HADZA_WOMAN, ageYears: 24 });
  stepSim(sim, 1);
  for (const slot of [r.mouth, r.woman]) f64(sim, AGING_COLUMNS.oldAgeAtYears.name)[slot] = 1000;
  if (deliver) {
    for (let t = 0; t < 3000 && u8(sim, R.pregnant.name)[r.woman] !== 1; t++) {
      mate(sim, r.woman, r.mouth);
      stepSim(sim, 1);
    }
    assert.equal(u8(sim, R.pregnant.name)[r.woman], 1, 'she conceived');
    while (u8(sim, R.pregnant.name)[r.woman] === 1) stepSim(sim, 1);
    assert.ok(f64(sim, R.deliveredAt.name)[r.woman] > 0, 'she delivered');
    const birth = sim.state.tick;
    stepSim(sim, 1);
    while ((f64(sim, R.milkRate.name)[r.woman] >= END || f64(sim, R.milkKg.name)[r.woman] > 1e-4) && sim.state.tick - birth < 40 * TPD) stepSim(sim, TPD / 4);
    assert.ok(f64(sim, R.milkRate.name)[r.woman] < END, 'her milk ended unnursed');
  }
  return r;
}

/** Suckle at her as `r.suckle` says until her breast makes milk again or `days` pass: the days it took, or null. */
function untilMilk(r: Rig, days: number): number | null {
  const from = r.sim.state.tick;
  while (r.sim.state.tick - from < days * TPD) {
    stepSim(r.sim, 1);
    if (f64(r.sim, R.milkRate.name)[r.woman] >= END) return (r.sim.state.tick - from) / TPD;
  }
  return null;
}

const relactationsOf = (sim: Sim) => sim.state.parts.find((p) => p.name === REPRODUCTION_PARTS.relactations)!.readings!()[0];

test('milk that has stopped comes back after about ten days of a nursing infant\'s suckling, and grows to a day\'s milk when all is taken', (t) => {
  const r = rig(21, true);
  // Unsuckled, nothing comes back.
  assert.equal(untilMilk(r, 20), null, 'unsuckled, her breast stays dry');
  assert.equal(relactationsOf(r.sim), 0);
  // Suckled as an infant suckles (twice what it takes, so suckling counts in full within hours), taking what comes.
  r.suckle = { perDay: 2 * FULL, all: true };
  const back = untilMilk(r, 40);
  t.diagnostic(`milk again after ${back?.toFixed(2)} days of suckling`);
  assert.ok(back !== null && back >= 9.5 && back <= 11.5, `milk came back after ${back} days`);
  assert.equal(relactationsOf(r.sim), 1);
  assert.equal(f64(r.sim, RELACTATION_COLUMNS.milkPrimed.name)[r.woman], 0, 'priming returns to 0 once milk is made');
  // All of it taken: a nursing infant's day within 30 days of the first suckling.
  const out0 = f64(r.sim, R.milkOutKg.name)[r.woman];
  let day = back;
  while (day < 30 && f64(r.sim, R.milkRate.name)[r.woman] < 0.6) {
    stepSim(r.sim, TPD / 24);
    day += 1 / 24;
  }
  const rate = f64(r.sim, R.milkRate.name)[r.woman];
  t.diagnostic(`0.6 kg a day after ${day.toFixed(1)} days of suckling; ${(f64(r.sim, R.milkOutKg.name)[r.woman] - out0).toFixed(2)} kg taken since it came back`);
  assert.ok(rate >= 0.6, `made ${rate.toFixed(3)} kg a day after 30 days`);
  assert.equal(relactationsOf(r.sim), 1, 'once');
  assert.deepEqual(auditConserved(r.sim.state.agents), []);
});

test('suckled less, milk comes back later or never; a woman who never delivered makes none; priming fades unsuckled', (t) => {
  // Half a nursing infant's suckling: 1 − e^(−t/42) × 0.5 = 0.212 at t = 23 days.
  const half = rig(22, true);
  half.suckle = { perDay: FULL / 2, all: true };
  const h = untilMilk(half, 60);
  t.diagnostic(`at half: milk again after ${h?.toFixed(1)} days`);
  assert.ok(h !== null && h >= 21.5 && h <= 26, `at half, ${h} days`);

  // A seventh of it never reaches 0.212.
  const little = rig(23, true);
  little.suckle = { perDay: 0.15 * FULL, all: true };
  assert.equal(untilMilk(little, 90), null, 'at 0.15 of it, no milk in 90 days');
  assert.equal(relactationsOf(little.sim), 0);

  // Never delivered: nothing is recorded, nothing primed, no milk.
  const maiden = rig(24, false);
  maiden.suckle = { perDay: 2 * FULL, all: true };
  assert.equal(untilMilk(maiden, 40), null, 'a woman who never delivered makes no milk');
  assert.equal(f64(maiden.sim, RELACTATION_COLUMNS.milkAskedAvg.name)[maiden.woman], 0);
  assert.equal(f64(maiden.sim, RELACTATION_COLUMNS.milkPrimed.name)[maiden.woman], 0);

  // Seven days at full, then thirty unsuckled: priming falls by e^(−30/42), plus what the day's average of the
  // milk asked still counts after the last suckling (under two days of full suckling, ×1/42, faded by 28 days).
  const faded = rig(25, true);
  faded.suckle = { perDay: 2 * FULL, all: true };
  assert.equal(untilMilk(faded, 7), null);
  const p7 = f64(faded.sim, RELACTATION_COLUMNS.milkPrimed.name)[faded.woman];
  faded.suckle = { perDay: 0, all: false };
  stepSim(faded.sim, 30 * TPD);
  const p37 = f64(faded.sim, RELACTATION_COLUMNS.milkPrimed.name)[faded.woman];
  t.diagnostic(`primed ${p7.toFixed(3)} after 7 days, ${p37.toFixed(3)} after 30 more unsuckled`);
  const floor = p7 * Math.exp(-30 / 42);
  assert.ok(p37 >= floor && p37 <= floor + (2 / 42) * Math.exp(-28 / 42), `faded to ${(p37 / p7).toFixed(3)} of itself`);
  for (const r of [half, little, maiden, faded]) assert.deepEqual(auditConserved(r.sim.state.agents), []);
});

test('relactation off is §3.13 as it was: no new column or tally, and a dry breast stays dry', () => {
  const off = rig(21, true, false);
  for (const spec of Object.values(RELACTATION_COLUMNS)) assert.equal(off.sim.state.agents.hasColumn(spec.name), false, spec.name);
  assert.equal(off.sim.state.parts.some((p) => p.name === REPRODUCTION_PARTS.relactations), false);
  off.suckle = { perDay: 2 * FULL, all: true };
  assert.equal(untilMilk(off, 30), null, 'no milk in 30 days of suckling');
  assert.deepEqual(auditConserved(off.sim.state.agents), []);
});
