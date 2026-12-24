// Founders' fat across its measured spread (docs/DESIGN.md §4.9.6, 4.4g, T-040): each founder's fat share drawn about
// the Hadza's measured mean for its sex, within the nearer measured extreme, lean mass unchanged; and its ablation,
// `config.founders.fatSpread: false`, which gives every founder of a sex the fixed fat with the same places, sexes,
// ages and genomes.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonicalJson, defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { BODY_COLUMNS, Sex, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { GENETICS_COLUMNS, GENE_DIALS } from '../../src/sim/body/genetics.ts';
import { FOUNDERS, placeFounders } from '../../src/sim/mind/founders.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';

function config(seed: number, founders: Record<string, unknown>) {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = 64;
  raw.world.heightCells = 64;
  raw.world.circumscription = 0.2;
  raw.founders = founders;
  return validateConfig(raw);
}

type Placed = { x: number; y: number; sex: number; born: number; lean: number; fat: number; alleles: number[] };

function place(seed: number, count: number, fatSpread?: boolean): Placed[] {
  const sim: Sim = createSim(config(seed, fatSpread === undefined ? { count, radiusM: 1500 } : { count, radiusM: 1500, fatSpread }), SIM_PIPELINE);
  const slots = placeFounders(sim);
  const agents = sim.state.agents;
  const f64 = (name: string) => agents.column<Float64Array>(name).data;
  const alleles = f64(GENETICS_COLUMNS.alleles.name);
  const per = 2 * GENE_DIALS.length;
  return slots.map((s) => ({
    x: f64('x')[s],
    y: f64('y')[s],
    sex: agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data[s],
    born: f64(BODY_COLUMNS.born.name)[s],
    lean: f64(BODY_COLUMNS.leanKg.name)[s],
    fat: fatKgOf(f64(BODY_COLUMNS.energy.name)[s], f64(BODY_COLUMNS.gut.name)[s], f64(BODY_COLUMNS.leanKg.name)[s]),
    alleles: Array.from(alleles.subarray(s * per, (s + 1) * per)),
  }));
}

test('founders: fat drawn about the measured mean within the measured range, by sex; lean mass unchanged', () => {
  const on = place(21, 700);
  for (const [sex, size, fat] of [
    [Sex.MALE, FOUNDERS.man, FOUNDERS.manFat],
    [Sex.FEMALE, FOUNDERS.woman, FOUNDERS.womanFat],
  ] as const) {
    const bodies = on.filter((b) => b.sex === sex);
    assert.ok(bodies.length > 300, `${bodies.length} of one sex`);
    const shares = bodies.map((b) => b.fat / (b.lean + b.fat));
    const bound = Math.min(fat.mean - fat.least, fat.most - fat.mean);
    for (const b of bodies) assert.equal(b.lean, size.leanKg, 'lean mass is not drawn');
    for (const p of shares) {
      assert.ok(p >= fat.mean - bound - 1e-9 && p <= fat.mean + bound + 1e-9, `share ${p} outside the measured range`);
      assert.ok(p >= fat.least - 1e-9 && p <= fat.most + 1e-9);
    }
    const mean = shares.reduce((a, b) => a + b, 0) / shares.length;
    const sd = Math.sqrt(shares.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (shares.length - 1));
    // The mean does not move (its standard error here is about 0.0017); truncation at about 1.45–1.48 SD leaves 0.73 of the SD.
    assert.ok(Math.abs(mean - fat.mean) < 0.006, `mean share ${mean} against ${fat.mean}`);
    assert.ok(sd > 0.62 * fat.sd && sd < 0.84 * fat.sd, `SD ${sd} against ${fat.sd}`);
    const leaner = shares.filter((p) => p < fat.mean).length;
    assert.ok(Math.abs(leaner / shares.length - 0.5) < 0.1, `${leaner} of ${shares.length} leaner than the mean`);
  }
});

test('founders: fatSpread false gives every founder of a sex the fixed fat, with the same places, sexes, ages and genomes', () => {
  const on = place(22, 120);
  const off = place(22, 120, false);
  const left = place(22, 120, true);
  assert.equal(on.length, off.length);
  assert.deepEqual(left, on, 'fatSpread: true is the default');
  let differ = 0;
  for (let k = 0; k < on.length; k++) {
    const a = on[k];
    const b = off[k];
    assert.equal(a.x, b.x);
    assert.equal(a.y, b.y);
    assert.equal(a.sex, b.sex);
    assert.equal(a.born, b.born);
    assert.ok(a.alleles.length === 2 * GENE_DIALS.length && a.alleles.some((v) => v !== 0));
    assert.deepEqual(a.alleles, b.alleles, 'the same genome');
    const fixed = b.sex === Sex.FEMALE ? FOUNDERS.woman.fatKg : FOUNDERS.man.fatKg;
    assert.ok(Math.abs(b.fat - fixed) < 1e-9, `off: ${b.fat} kg against ${fixed}`);
    if (Math.abs(a.fat - b.fat) > 1e-6) differ++;
  }
  assert.ok(differ > 0.95 * on.length, `${differ} of ${on.length} founders' fat drawn`);
});

test('config: fatSpread is kept only when given, and must be true or false', () => {
  assert.equal(canonicalJson(config(23, { count: 4, radiusM: 100 })).includes('fatSpread'), false);
  assert.equal(config(23, { count: 4, radiusM: 100, fatSpread: false }).founders?.fatSpread, false);
  assert.throws(() => config(23, { count: 4, radiusM: 100, fatSpread: 'no' }));
  assert.throws(() => config(23, { count: 4, radiusM: 100, fatSpread: 1 }));
});
