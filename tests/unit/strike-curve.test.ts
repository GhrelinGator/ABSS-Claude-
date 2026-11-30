// The strike curve (docs/DESIGN.md §5.8.4, §4.9.3; T-030): a full swing turns the arm about the shoulder,
// so a thing held in the fist strikes as before (½ × kg × (8 m/s)²), wood gripped at one end strikes harder
// by its lever, and a long heavy thing whose weight the grip cannot hold up strikes less, or not at all; a
// swing. A blow on a thing held in the other hand (knapping) is left as 3.3 set it until it is fitted with
// §2.15's flaking (side item 14). The targets were written before the first run (T-030).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { FITNESS_COLUMNS, strength as strengthFrom } from '../../src/sim/body/fitness.ts';
import { INJURY_COLUMNS } from '../../src/sim/body/injury.ts';
import { BODY_COLUMNS } from '../../src/sim/body/metabolism.ts';
import { ACTS, ACT_COLUMNS, Act, ActTally, blowEnergyJ, createActs } from '../../src/sim/mind/acts.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CueKind, cue, materialClass } from '../../src/sim/mind/cues.ts';
import { PerceptSource, createPerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { Material, OBJECT_STORE, spawnObject } from '../../src/sim/world/materials.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody } from '../fixtures/bodies.ts';

const NO_DRIVES = new Float64Array(CHANNELS);
const STONES = [Material.FLINT, Material.QUARTZITE, Material.GRANITE, Material.LIMESTONE, Material.SANDSTONE, Material.PYRITE];

/** The swing a 1 m thing gives with its mass at 0.875 m beyond the grip (Sprenger et al. 2016's optimum shape), J. */
function farQuarter(kg: number): number {
  const r = ACTS.swingArmM;
  const d = 0.875;
  const j = kg * (r + d) * (r + d);
  const bySpeed = 0.5 * j * (ACTS.blowMs / r) ** 2;
  const hold = 1 - (kg * 9.81 * d) / ACTS.gripMostNm;
  const byWork = hold > 0 ? (ACTS.blowMostJ * hold * j) / (ACTS.swingArmKgM2 + j) : 0;
  return Math.min(bySpeed, byWork);
}

test('anything not wood, up to 3 kg, strikes exactly as before: ½ × kg × (8 m/s)²', () => {
  for (const m of STONES) {
    for (const kg of [0.002, 0.02, 0.15, 0.37, 1, 2.2, 3]) {
      assert.equal(blowEnergyJ(kg, 0.1, m, false), 0.5 * kg * ACTS.blowMs * ACTS.blowMs, `${m} ${kg} kg`);
    }
  }
  assert.equal(blowEnergyJ(0.4, 0.2, Material.HIDE, false), 0.5 * 0.4 * 64);
  assert.equal(blowEnergyJ(0, 1, Material.WOOD, false), 0);
});

test('wood is a lever: a 1 m stick of 0.35 kg strikes at least three times as hard as a stone of its mass', () => {
  const stick = blowEnergyJ(0.35, 1, Material.WOOD, false);
  const stone = blowEnergyJ(0.35, 0.05, Material.FLINT, false);
  assert.ok(stick >= 3 * stone, `stick ${stick} J, stone ${stone} J`);
  // A light thing with its mass at 0.9 m (a golf club): 60–110 J at a founding man's strength (measured 93.5 J
  // for men, which also carries the arm behind the club; Siegenthaler et al. 2018).
  const r = ACTS.swingArmM;
  const club = Math.min(0.5 * 0.4 * (r + 0.9) ** 2 * (ACTS.blowMs / r) ** 2, Infinity) * 0.92;
  assert.ok(club > 60 && club < 110, `club ${club} J`);
});

test('1 m things with their mass in the far quarter strike hardest at about 1.3 kg (Sprenger et al. 2016)', () => {
  const best = farQuarter(1.3);
  assert.ok(best > farQuarter(0.8) && best > farQuarter(2), `0.8 ${farQuarter(0.8)}, 1.3 ${best}, 2 ${farQuarter(2)}`);
  assert.ok(best <= ACTS.blowMostJ);
});

test('long heavy wood: a 3 m pole of 10 kg lands nothing; a 2 m pole of 3 kg less than the bound', () => {
  assert.equal(blowEnergyJ(10, 3, Material.WOOD, false), 0);
    const pole = blowEnergyJ(3, 2, Material.WOOD, false);
  assert.ok(pole > 0 && pole < ACTS.blowMostJ, `pole ${pole} J`);
  // Heavier at the same length strikes less once the grip's load bites.
  assert.ok(blowEnergyJ(5, 2, Material.WOOD, false) < pole);
});

test('a blow on a thing held in the other hand (knapping) is left as 3.3 set it: ½ × kg × (8 m/s)², at most 300 J, no lever', () => {
  for (const [kg, L, m] of [[0.3, 0.06, Material.FLINT], [0.6, 0.08, Material.QUARTZITE], [2, 1.5, Material.WOOD], [10, 3, Material.WOOD], [20, 4, Material.WOOD]] as const) {
    const e = 0.5 * kg * ACTS.blowMs * ACTS.blowMs;
    assert.equal(blowEnergyJ(kg, L, m, true), e < ACTS.blowMostJ ? e : ACTS.blowMostJ, `${kg} kg ${L} m`);
  }
});
