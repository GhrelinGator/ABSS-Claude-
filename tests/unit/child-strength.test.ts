// A child's strength (docs/DESIGN.md §3.12 item 4; T-054, side item 39): before 20 a body is weaker than its
// frame alone makes it, by the share measured grip gives. Targets from Dodds et al. 2014 (PLoS One, Table 2,
// medians): boys 8 kg at 5, 17 at 10, 29 at 15, girls 8, 16, 24; men's peak 51 kg. Written before the code.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIFECOURSE, bodyYears, frameShare, strengthAtAge } from '../../src/sim/body/lifecourse.ts';
import { strength } from '../../src/sim/body/fitness.ts';
import { blowEnergyJ } from '../../src/sim/mind/acts.ts';
import { Material } from '../../src/sim/world/materials.ts';

/** A founding man's and woman's lean, kg (§3.8's fixtures; strength 0.92 and 0.77). */
const MAN_KG = 44;
const WOMAN_KG = 34;

/** Strength of a well-grown body of this sex (1 female, 2 male) at this calendar age, adult lean `adultKg`. */
function strengthAt(sex: number, age: number, adultKg: number): number {
  const lean = frameShare(sex, bodyYears(age, LIFECOURSE.infantClockFactor)) * adultKg;
  return strength(lean, 0) * strengthAtAge(age);
}

test('adults are as they were: × 1 from 20 to 40, the old-age losses unchanged', () => {
  for (const age of [20, 25, 30, 35, 40]) assert.equal(strengthAtAge(age), 1);
  assert.equal(strengthAtAge(80), 0.72);
  assert.equal(strengthAtAge(100), 0.58);
});

test('a boy is as strong, against a founding man, as measured grip says, within 5%', () => {
  const man = strengthAt(2, 30, MAN_KG);
  for (const [age, gripKg] of [[5, 8], [10, 17], [15, 29]] as const) {
    const share = strengthAt(2, age, MAN_KG) / man;
    const measured = gripKg / 51;
    assert.ok(Math.abs(share / measured - 1) < 0.05, `age ${age}: ${share.toFixed(3)} against ${measured.toFixed(3)}`);
  }
});

test('a girl comes within 0.8–1.15 of her measured grip from 3 to 15, on the same scale', () => {
  const man = strengthAt(2, 30, MAN_KG);
  for (const [age, gripKg] of [[3, 4.4], [5, 8], [10, 16], [15, 24]] as const) {
    const ratio = strengthAt(1, age, WOMAN_KG) / man / (gripKg / 51);
    assert.ok(ratio >= 0.8 && ratio <= 1.15, `age ${age}: ${ratio.toFixed(2)}`);
  }
});

test('strength rises with age through childhood, and nothing under 3 is weaker than at 3', () => {
  let last = 0;
  for (let age = 3; age <= 20; age += 0.5) {
    const f = strengthAtAge(age);
    assert.ok(f >= last, `age ${age}`);
    last = f;
  }
  for (const age of [0, 0.5, 1, 2, 2.9]) assert.equal(strengthAtAge(age), strengthAtAge(3));
});

test('a boy of 5 swinging a 2 m pole of 3 kg no longer lands what kills a newborn in one blow', () => {
  const pole = blowEnergyJ(3, 2, Material.WOOD, false);
  const boy = pole * strengthAt(2, 5, MAN_KG);
  // §5.8.4: a newborn of 3.5 kg bleeds to death from one landed blow of 21 + 8 × 3.5 = 49 J.
  assert.ok(boy < 49, `${boy.toFixed(1)} J`);
  assert.ok(boy > 21, `${boy.toFixed(1)} J: a pole still bruises past the threshold`);
  // Before T-054 the same boy landed 71 J (the frame alone).
  const before = pole * strength(frameShare(2, bodyYears(5, LIFECOURSE.infantClockFactor)) * MAN_KG, 0);
  assert.ok(before > 65 && before < 75, `${before.toFixed(1)} J`);
});
