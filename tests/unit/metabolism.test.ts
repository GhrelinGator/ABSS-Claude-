// Metabolism (docs/DESIGN.md §3.8): the basal rate, what moving and working
// cost, absorption, Forbes's split between fat and lean, starvation, and the
// calibration targets of §9 hit by scripted bodies.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig } from '../../src/sim/config.ts';
import { auditConserved } from '../../src/sim/core/audit.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import {
  BODY_COLUMNS,
  BODY_PARTS,
  DeathCause,
  Effort,
  METABOLISM,
  Sex,
  basalKcalPerDay,
  fatKgOf,
  formBody,
  ingest,
  metabolism,
  motionKcal,
} from '../../src/sim/body/metabolism.ts';
import type { BodySpec } from '../../src/sim/body/metabolism.ts';
import { createSim, hashSim, loadSim, saveSim, spawnAgent, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { HADZA_MAN, HADZA_WOMAN, MAN_DAY, WOMAN_DAY, dayScript, fxBodyWork, repeat, spawnWithBody } from '../fixtures/bodies.ts';
import type { Step } from '../fixtures/bodies.ts';

const col = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;

function fatOf(sim: Sim, slot: number): number {
  return fatKgOf(col(sim, BODY_COLUMNS.energy.name)[slot], col(sim, BODY_COLUMNS.gut.name)[slot], col(sim, BODY_COLUMNS.leanKg.name)[slot]);
}

function massOf(sim: Sim, slot: number): number {
  return fatOf(sim, slot) + col(sim, BODY_COLUMNS.leanKg.name)[slot];
}

function deaths(sim: Sim): number {
  const part = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths);
  return part && part.readings ? part.readings()[DeathCause.STARVATION] : Number.NaN;
}

/** A day with water and no food: sleep, sitting, a little standing about. */
const FAST_DAY: Step[] = [
  ...repeat(54, { effort: Effort.SLEEP }),
  ...repeat(70, { effort: Effort.STILL }),
  ...repeat(20, { effort: Effort.LIGHT }),
];

function bodySim(plan: readonly Step[], spec: BodySpec): { sim: Sim; slot: number } {
  const sim = createSim(defaultConfig(3), [dayScript(plan), metabolism]);
  const slot = spawnWithBody(sim, 100, 100, spec);
  return { sim, slot };
}

test('the basal rate follows the Schofield equations (FAO/WHO/UNU 2004, Table 5.2)', () => {
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} against ${b}`);
  near(basalKcalPerDay(Sex.MALE, 25, 60), 15.057 * 60 + 692.2);
  near(basalKcalPerDay(Sex.MALE, 45, 60), 11.472 * 60 + 873.1);
  near(basalKcalPerDay(Sex.MALE, 70, 60), 11.711 * 60 + 587.7);
  near(basalKcalPerDay(Sex.FEMALE, 25, 50), 14.818 * 50 + 486.6);
  near(basalKcalPerDay(Sex.FEMALE, 45, 50), 8.126 * 50 + 845.6);
  near(basalKcalPerDay(Sex.FEMALE, 12, 35), 13.384 * 35 + 692.6);
  near(basalKcalPerDay(Sex.MALE, 1, 10), 59.512 * 10 - 30.4);
  near(basalKcalPerDay(Sex.FEMALE, 5, 18), 20.315 * 18 + 485.9);
  assert.throws(() => basalKcalPerDay(0, 25, 60), /no such sex/);
});

test('moving costs what walking, running, climbing and carrying cost', () => {
  // Level walking at 1.25 m/s: net about half a kcal per kg per km.
  const walk = motionKcal(70, 0, 1000, 800, 0) / 70;
  assert.ok(walk > 0.4 && walk < 0.7, `walking ${walk} kcal/kg/km`);
  // Running: about 1 kcal per kg per km, whatever the speed.
  assert.ok(Math.abs(motionKcal(70, 0, 1000, 300, 0) / 70 - 1) < 1e-9);
  assert.ok(Math.abs(motionKcal(70, 0, 1000, 200, 0) / 70 - 1) < 1e-9);
  // Climbing: about 25% efficient lifting (9.81 J per kg per metre of useful work).
  const climb = (motionKcal(70, 0, 0, 0, 100) * 4184) / (70 * 100);
  assert.ok(9.81 / climb > 0.2 && 9.81 / climb < 0.3, `climbing ${climb} J/kg/m`);
  // A load makes the same walk dearer.
  assert.ok(motionKcal(60, 15, 1000, 800, 0) > motionKcal(60, 0, 1000, 800, 0) * 1.2);
  // Walking at 1.25 m/s costs about 3.2 × the basal rate in all (FAO's "walking at varying paces").
  const basalPerSecond = basalKcalPerDay(Sex.MALE, 25, 60) / 86_400;
  const ratio = (METABOLISM.movingRatio * basalPerSecond * 600 + motionKcal(60, 0, 750, 600, 0)) / (basalPerSecond * 600);
  assert.ok(ratio > 2.7 && ratio < 3.7, `walking ${ratio} × basal`);
});

test("a Hadza-like day costs about what Hadza adults spend (§9: ~2,600 kcal men, ~1,900 women)", (t) => {
  for (const [label, plan, spec, target] of [
    ['man', MAN_DAY, HADZA_MAN, 2600],
    ['woman', WOMAN_DAY, HADZA_WOMAN, 1900],
  ] as const) {
    const { sim, slot } = bodySim(plan, spec);
    stepSim(sim, 144 * 2);
    const before = col(sim, BODY_COLUMNS.energyOut.name)[slot];
    stepSim(sim, 144);
    const spent = col(sim, BODY_COLUMNS.energyOut.name)[slot] - before;
    // Pontzer et al. (2012) give PAL against BMR from Henry's (2005) equations, 18–30 years (from
    // memory: men 0.0669 W + 2.28 MJ, women 0.0546 W + 2.33 MJ). Reported beside their 2.26 ± 0.48
    // (men) and 1.78 ± 0.30 (women), not asserted (T-014).
    const mass = spec.leanKg + spec.fatKg;
    const henry = ((label === 'man' ? 0.0669 * mass + 2.28 : 0.0546 * mass + 2.33) * 1000) / 4.184;
    t.diagnostic(`${label}: ${spent.toFixed(0)} kcal a day; PAL ${(spent / henry).toFixed(2)} against a Henry BMR of ${henry.toFixed(0)}`);
    assert.ok(Math.abs(spent / target - 1) < 0.15, `${label}: ${spent.toFixed(0)} kcal a day against ${target}`);
    assert.deepEqual(auditConserved(sim.state.agents), []);
  }
});

test('a lean adult with no food dies of starvation in 30–80 days, having lost 30–50% of body mass', (t) => {
  for (const spec of [HADZA_MAN, HADZA_WOMAN]) {
    const { sim, slot } = bodySim(FAST_DAY, spec);
    const startMass = spec.leanKg + spec.fatKg;
    let lastMass = startMass;
    let lastFat = spec.fatKg;
    let day = 0;
    while (sim.state.agents.isAlive(slot) && day < 200) {
      lastMass = massOf(sim, slot);
      lastFat = fatOf(sim, slot);
      stepSim(sim, 144);
      day++;
    }
    const lost = 1 - lastMass / startMass;
    t.diagnostic(`sex ${spec.sex}: died on day ${day}, ${(lost * 100).toFixed(0)}% of body mass lost, ${lastFat.toFixed(2)} kg of fat left`);
    assert.ok(day >= 30 && day <= 80, `died on day ${day}`);
    assert.ok(lost > 0.3 && lost < 0.5, `lost ${(lost * 100).toFixed(0)}% of body mass`);
    assert.ok(lastFat > 0 && lastFat < 0.5 * spec.fatKg, `fat at death ${lastFat.toFixed(2)} kg`);
    assert.equal(deaths(sim), 1);
    assert.equal(sim.state.agents.count, 0);
  }
});

const withheldOf = (sim: Sim, slot: number) => col(sim, BODY_COLUMNS.basalWithheld.name)[slot];

/**
 * A body on FAST_DAY's efforts that eats, every six hours, `share` of what it spent since its last meal
 * (0: nothing). `share` can be changed while the run goes on.
 */
function rationSim(spec: BodySpec): { sim: Sim; slot: number; feed: (share: number) => void } {
  let share = 0;
  let mark = 0;
  const ration = defineSystem({
    name: 'fixture.ration',
    create: (sim) => {
      const rest = dayScript(FAST_DAY).create(sim);
      const out = col(sim, BODY_COLUMNS.energyOut.name);
      return () => {
        rest();
        if (sim.state.tick % 36 !== 0) return;
        for (let slot = 0; slot < sim.state.agents.highWater; slot++) {
          if (!sim.state.agents.isAlive(slot)) continue;
          const spent = out[slot] - mark;
          if (share > 0 && spent > 0) ingest(sim, slot, share * spent);
          mark = out[slot];
        }
      };
    },
  });
  const sim = createSim(defaultConfig(3), [ration, metabolism]);
  const slot = spawnWithBody(sim, 100, 100, spec);
  mark = col(sim, BODY_COLUMNS.energyOut.name)[slot];
  return { sim, slot, feed: (s: number) => { share = s; } };
}

test('a starving body withholds part of its basal rate, as Keys, Grande and Müller measured (T-025)', (t) => {
  // Fasting, with water: early, and about 15% by three weeks (UNU 9.1 on Keys et al. 1950 and Grande).
  const fast = rationSim(HADZA_MAN);
  stepSim(fast.sim, 144 * 3);
  const day3 = withheldOf(fast.sim, fast.slot);
  stepSim(fast.sim, 144 * 18);
  const day21 = withheldOf(fast.sim, fast.slot);
  t.diagnostic(`fasting: ${day3.toFixed(3)} withheld at day 3, ${day21.toFixed(3)} at day 21`);
  assert.ok(day3 > 0.02, `day 3: ${day3}`);
  assert.ok(day21 >= 0.12 && day21 <= 0.18, `day 21: ${day21}`);

  // Half of what it spends, three weeks (Müller et al. 2015: 108 kcal a day at −50% of needs).
  const half = rationSim(HADZA_MAN);
  half.feed(0.5);
  stepSim(half.sim, 144 * 21);
  const halfFed = withheldOf(half.sim, half.slot);
  t.diagnostic(`half fed: ${halfFed.toFixed(3)} withheld at day 21`);
  assert.ok(halfFed >= 0.03 && halfFed <= 0.09, `half fed: ${halfFed}`);

  // Starved to a quarter of its mass lost, then fed what it spends: it keeps withholding while depleted
  // (Keys's 13.8% at day 168; Dulloo & Jacquet 1998).
  const keys = rationSim(HADZA_MAN);
  const start = HADZA_MAN.leanKg + HADZA_MAN.fatKg;
  let days = 0;
  while (massOf(keys.sim, keys.slot) > 0.75 * start && days < 100) {
    stepSim(keys.sim, 144);
    days++;
  }
  keys.feed(1);
  stepSim(keys.sim, 144 * 21);
  const depleted = withheldOf(keys.sim, keys.slot);
  t.diagnostic(`a quarter of mass lost in ${days} days, then fed what it spends for 21: ${depleted.toFixed(3)} withheld`);
  assert.ok(keys.sim.state.agents.isAlive(keys.slot), 'the depleted body should live');
  assert.ok(depleted >= 0.12 && depleted <= 0.18, `depleted: ${depleted}`);

  // Refed until its fat is back, then two weeks fed what it spends: it withholds almost nothing.
  keys.feed(2.5);
  let refed = 0;
  while (fatOf(keys.sim, keys.slot) < HADZA_MAN.fatKg && refed < 200) {
    stepSim(keys.sim, 144);
    refed++;
  }
  const atFat = withheldOf(keys.sim, keys.slot);
  keys.feed(1);
  stepSim(keys.sim, 144 * 14);
  const after = withheldOf(keys.sim, keys.slot);
  t.diagnostic(`refed for ${refed} days: ${atFat.toFixed(3)} withheld with fat back, ${after.toFixed(3)} two weeks later`);
  assert.ok(after < 0.02, `refed: ${after}`);
  assert.deepEqual(auditConserved(keys.sim.state.agents), []);

  // Fed bodies withhold nothing.
  for (const [plan, spec] of [[MAN_DAY, HADZA_MAN], [WOMAN_DAY, HADZA_WOMAN]] as const) {
    const fed = bodySim(plan, spec);
    stepSim(fed.sim, 144 * 10);
    assert.ok(withheldOf(fed.sim, fed.slot) < 0.005, `fed: ${withheldOf(fed.sim, fed.slot)}`);
  }
});

test("Forbes's rule: a lean body loses more of a deficit from lean tissue than a fat one", () => {
  const leanShare = (spec: BodySpec): number => {
    const { sim, slot } = bodySim(FAST_DAY, spec);
    stepSim(sim, 144 * 10);
    const lostLean = spec.leanKg - col(sim, BODY_COLUMNS.leanKg.name)[slot];
    const lostFat = spec.fatKg - fatOf(sim, slot);
    return lostLean / (lostLean + lostFat);
  };
  const thin = leanShare({ sex: Sex.MALE, ageYears: 30, leanKg: 50, fatKg: 5 });
  const fat = leanShare({ sex: Sex.MALE, ageYears: 30, leanKg: 50, fatKg: 30 });
  assert.ok(thin > 0.5 && fat < 0.35 && thin > fat * 2, `lean share of loss ${thin} (thin) against ${fat} (fat)`);
});

test('refeeding after a famine restores the lean mass it took', () => {
  const famine = repeat(144, { effort: Effort.STILL });
  const feast = repeat(144, { effort: Effort.STILL });
  for (let k = 0; k < 144; k += 6) feast[k].meal = 180; // 4,320 kcal a day, as fast as the gut absorbs
  let fasting = true;
  const switcher = defineSystem({
    name: 'fixture.switch',
    create: (sim) => {
      const fast = dayScript(famine).create(sim);
      const eat = dayScript(feast).create(sim);
      return () => (fasting ? fast() : eat());
    },
  });
  const sim = createSim(defaultConfig(3), [switcher, metabolism]);
  const slot = spawnWithBody(sim, 100, 100, HADZA_MAN);
  stepSim(sim, 144 * 20);
  const thinLean = col(sim, BODY_COLUMNS.leanKg.name)[slot];
  assert.ok(thinLean < HADZA_MAN.leanKg - 3, `the famine should take lean mass (${thinLean})`);
  fasting = false;
  let days = 0;
  while (fatOf(sim, slot) < HADZA_MAN.fatKg && days < 200) {
    stepSim(sim, 144);
    days++;
  }
  // The body travels back along Forbes's curve, L − C ln F = constant (stepping a day at a time overshoots a little).
  const lean = col(sim, BODY_COLUMNS.leanKg.name)[slot];
  const curve = (l: number, f: number) => l - METABOLISM.forbesKg * Math.log(f);
  assert.ok(Math.abs(curve(lean, fatOf(sim, slot)) - curve(HADZA_MAN.leanKg, HADZA_MAN.fatKg)) < 0.01, 'off the curve');
  assert.ok(days < 60 && Math.abs(lean - HADZA_MAN.leanKg) < 0.5, `lean ${lean} after ${days} days of food`);
  assert.deepEqual(auditConserved(sim.state.agents), []);
});

test('food is absorbed over hours in two stages, and absorbing it costs nothing beyond the activity ratios (T-014, T-042)', () => {
  const sim = createSim(defaultConfig(3), [metabolism]);
  const fed = spawnWithBody(sim, 100, 100);
  const unfed = spawnWithBody(sim, 200, 100);
  ingest(sim, fed, 1500);
  const gut = col(sim, BODY_COLUMNS.gut.name);
  // §3.8 (T-042): food is ground, then chyme passes on, each stage first-order with 40 minutes, at most 3 kcal a
  // minute (30 a tick). The same arithmetic written out here, tick by tick, for the stages solved exactly.
  const x = 600 / (METABOLISM.emptyingMinutes * 60);
  let unground = 1500;
  let ground = 0;
  const expected: number[] = [];
  for (let t = 0; t < 144; t++) {
    const u = unground * Math.exp(-x);
    let passed = unground + ground - u - (ground * Math.exp(-x) + unground * x * Math.exp(-x));
    if (passed > 30) passed = 30;
    ground = unground + ground - passed - u;
    unground = u;
    expected.push(unground + ground);
  }
  stepSim(sim, 10);
  assert.ok(Math.abs(gut[fed] - expected[9]) < 1e-6, `gut ${gut[fed]} after 100 minutes, against ${expected[9]}`);
  assert.ok(Math.abs(gut[fed] - (1500 - 10 * 30)) < 1e-6, 'a large meal passes at the most from the first tick');
  stepSim(sim, 50);
  assert.ok(Math.abs(gut[fed] - expected[59]) < 1e-6, `gut ${gut[fed]} after 10 hours, against ${expected[59]}`);
  assert.ok(gut[fed] > 1, 'and more slowly once little is left to grind: a tail where a gut at its most would be empty');
  stepSim(sim, 84);
  assert.ok(gut[fed] < 0.001, `all but a trace absorbed in a day (${gut[fed]} kcal left)`);
  const out = col(sim, BODY_COLUMNS.energyOut.name);
  // Same body, same day: FAO's activity ratios carry the response to food, so the only difference is
  // the slightly heavier body's basal share (a few kcal).
  const extra = out[fed] - out[unfed];
  assert.ok(extra > 0 && extra < 10, `absorbing 1,500 kcal cost ${extra}`);
});

test('the doors refuse a missing or second body, and odd inputs stop the run', () => {
  const sim = createSim(defaultConfig(3), [metabolism]);
  const bare = spawnAgent(sim, 10, 10);
  assert.throws(() => ingest(sim, bare, 100), /has no body/);
  assert.throws(() => stepSim(sim, 1), /has no body/);

  const other = createSim(defaultConfig(3), [metabolism]);
  const slot = spawnWithBody(other, 10, 10);
  assert.throws(() => formBody(other, slot, HADZA_WOMAN), /already has a body/);
  assert.throws(() => ingest(other, slot, -5), RangeError);
  assert.throws(() => formBody(other, spawnAgent(other, 20, 20), { ...HADZA_MAN, fatKg: 0 }), RangeError);
  col(other, BODY_COLUMNS.movedM.name)[slot] = 50;
  assert.throws(() => stepSim(other, 1), /in no time/);
});

test('bodies at work run identically after a save and load', () => {
  const sim = createSim(defaultConfig(5), [fxBodyWork, metabolism]);
  for (let i = 0; i < 30; i++) spawnWithBody(sim, 100 + i, 100, i % 2 ? HADZA_WOMAN : HADZA_MAN);
  stepSim(sim, 1000);
  const resumed = loadSim(saveSim(sim), [fxBodyWork, metabolism]);
  assert.equal(hashSim(resumed), hashSim(sim));
  stepSim(sim, 3000);
  stepSim(resumed, 3000);
  assert.equal(hashSim(resumed), hashSim(sim));
  assert.deepEqual(auditConserved(sim.state.agents), []);
  assert.ok(deaths(sim) > 0, 'the underfed agents should have starved by day 28');
  assert.equal(deaths(resumed), deaths(sim));
});
