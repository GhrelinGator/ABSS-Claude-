// Infancy's own clock (docs/DESIGN.md §3.13.1, 4.2a, D-086, T-032): a body age that runs at a factor of
// the calendar from birth to weaning (2.5 body years), catches up by 13, and is the calendar from then
// on; the frame curve, solid food's digestion, walking and the basal band read it. The rule that chose
// the factor (FAO/WHO/UNU 2004, within two individual SDs at each mass) is measured in
// experiments/P4-infant-clock/energy.ts; the scripted mothers are in reproduction.test.ts.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonicalJson, defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { aging } from '../../src/sim/body/aging.ts';
import { heat } from '../../src/sim/body/heat.ts';
import { injury, mobilityOf } from '../../src/sim/body/injury.ts';
import { LIFECOURSE, bodyYears, clockFactorOf, frameShare, solidsAtAge, walkingAtAge } from '../../src/sim/body/lifecourse.ts';
import { Sex, ingest, metabolism } from '../../src/sim/body/metabolism.ts';
import { spawnWithBody } from '../fixtures/bodies.ts';

const K = LIFECOURSE;

test('the body age: the calendar at factor 1, the factor × the age in infancy, a catch-up by 13, the calendar after', () => {
  const ages = [0, 1e-9, 0.1, 0.3, 1, 2.5, 3.7, 4.17, 6, 10, 12.999, 13, 18, 25, 80, 1 / 3, 0.1 + 0.2];
  for (const a of ages) assert.equal(bodyYears(a, 1), a, `factor 1 at ${a}`);
  const k = K.infantClockFactor;
  assert.equal(k, 0.6, 'T-032 picked 0.6');
  assert.ok(k > K.infantClockEndsYears / K.catchUpEndsYears, 'infancy ends before childhood has caught up');
  const endsAt = K.infantClockEndsYears / k;
  for (const a of [0, 0.5, 1, 2, 4]) assert.ok(Math.abs(bodyYears(a, k) - k * a) < 1e-12, `infancy at ${a}`);
  assert.ok(Math.abs(bodyYears(endsAt, k) - 2.5) < 1e-12, 'infancy ends at 2.5 body years');
  for (const a of [13, 13.5, 20, 35, 70]) assert.equal(bodyYears(a, k), a, `the calendar at ${a}`);
  // Continuous and rising everywhere.
  let last = -1;
  for (let a = 0; a <= 20; a += 0.001) {
    const b = bodyYears(a, k);
    assert.ok(b > last || a === 0, `rising at ${a.toFixed(3)}`);
    if (a > 0) assert.ok(b - last < 0.0021, `no jump at ${a.toFixed(3)}`);
    last = b;
  }
  // The smallest factor the config allows still ends infancy before 13.
  assert.ok(bodyYears(12.6, 0.2) > 2.5 && bodyYears(13, 0.2) === 13);
});

test('the factor comes from the config when it gives one, which is kept only when given', () => {
  const plain = defaultConfig(3);
  assert.equal(clockFactorOf(plain), K.infantClockFactor);
  assert.ok(!canonicalJson(plain).includes('infancy'), 'a config without it encodes as before');
  const old = validateConfig({ ...defaultConfig(3), infancy: { clockFactor: 1 } });
  assert.equal(clockFactorOf(old), 1);
  assert.equal(clockFactorOf(validateConfig({ ...defaultConfig(3), infancy: { clockFactor: 0.2 } })), 0.2);
  for (const bad of [0.1, 0, 1.2, -1, Number.NaN, '0.6']) {
    assert.throws(() => validateConfig({ ...defaultConfig(3), infancy: { clockFactor: bad } }), /infancy.clockFactor/);
  }
  assert.throws(() => validateConfig({ ...defaultConfig(3), infancy: {} }), /clockFactor/);
  assert.throws(() => validateConfig({ ...defaultConfig(3), infancy: { clockFactor: 0.6, other: 1 } }));
});

test('the catch-up asks no child to grow faster than the compressed curve\'s own adolescents do (§3.13.1)', (t) => {
  const k = K.infantClockFactor;
  const step = 0.01;
  for (const sex of [Sex.FEMALE, Sex.MALE]) {
    let fastestChild = 0;
    let fastestAdolescent = 0;
    for (let a = 0; a < 22; a += step) {
      const now = (frameShare(sex, bodyYears(a + step, k)) - frameShare(sex, bodyYears(a, k))) / step;
      const before = (frameShare(sex, a + step) - frameShare(sex, a)) / step;
      if (a >= K.infantClockEndsYears / k && a + step <= K.catchUpEndsYears) fastestChild = Math.max(fastestChild, now);
      if (a >= K.catchUpEndsYears && a < 20) fastestAdolescent = Math.max(fastestAdolescent, before);
    }
    t.diagnostic(`${sex === Sex.FEMALE ? 'girls' : 'boys'}: fastest growth in the catch-up ${fastestChild.toFixed(3)} of the adult frame a compressed year, adolescents' ${fastestAdolescent.toFixed(3)}`);
    assert.ok(fastestChild < fastestAdolescent, 'slower than the same sex\'s spurt');
    assert.ok(fastestChild <= 0.05, 'about 0.048 at the default factor (girls 10–13 body years)');
  }
  t.diagnostic(
    `at ${k}: weaning at ${(2.5 / k).toFixed(2)} compressed years, first steps at ${(0.75 / k).toFixed(2)}, ` +
      `all solid food at ${(2 / k).toFixed(2)}, the catch-up ${((13 - 2.5) / (13 - 2.5 / k)).toFixed(2)} times the calendar`,
  );
});

test('digestion, walking and the frame read the body age; a factor of 1 reads the calendar', () => {
  const run = (clock: number | undefined) => {
    const config = clock === undefined ? defaultConfig(4) : validateConfig({ ...defaultConfig(4), infancy: { clockFactor: clock } });
    const sim = createSim(config, [injury, heat, metabolism, aging]);
    // A girl a compressed year old, on her curve at that body age.
    const b = bodyYears(1, clockFactorOf(config));
    const lean = frameShare(Sex.FEMALE, b) * 34;
    const slot = spawnWithBody(sim, 100, 100, { sex: Sex.FEMALE, ageYears: 1, leanKg: lean, fatKg: 0.2 * lean, adultFrameKg: 34 });
    stepSim(sim, 1);
    return { digested: ingest(sim, slot, 100) / 100, walks: mobilityOf(sim, slot), b };
  };
  const now = run(undefined);
  const old = run(1);
  assert.ok(Math.abs(now.b - 0.6) < 1e-12);
  assert.ok(Math.abs(now.digested - solidsAtAge(0.6)) < 1e-3, `digests ${now.digested}`); // a tick older than 1
  assert.ok(Math.abs(old.digested - solidsAtAge(1)) < 1e-3);
  assert.ok(now.digested < old.digested);
    assert.equal(now.walks, 0, 'a compressed year old does not yet walk');
  assert.ok(Math.abs(old.walks - walkingAtAge(1)) < 1e-3 && old.walks > 0);
});
