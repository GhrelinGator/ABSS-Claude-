// Hides from carcasses (docs/DESIGN.md §2.15, side item 26): deer, aurochs, wolves and big cats leave their skin on
// their meat, at a mass by species read at the source; the skin goes as the carcass goes (the share of its meat that
// vultures and rotting take each day, all of it when the meat is gone); and a body that takes meat from a carcass
// with a keen edge held cuts the skin away as one hide lying where it stands, held by no one. Hands alone take no
// skin, and `hides` false (the null model) cuts none. (An aurochs killed by persons' blows leaves its skin: the struck
// animals test in encounters.test.ts.)

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { ACT_COLUMNS, ACTS, Act, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import type { Acts } from '../../src/sim/mind/acts.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CLASS, CueKind, cue } from '../../src/sim/mind/cues.ts';
import { PerceptSource, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE, CARCASS_HIDE_LAYER, CARCASS_LAYER, GROUP_KINDS } from '../../src/sim/world/animals.ts';
import { Material, OBJECT_STORE, materialById, spawnObject } from '../../src/sim/world/materials.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const NO_DRIVES = new Float64Array(CHANNELS);

const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.hidesDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
  },
  create: () => () => {},
});

/** A small world at noon on the first day, with a dry cell in a dry square: its index and centre. */
function patch(seed: number): { sim: Sim; k: number; x: number; y: number } {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  const pipeline = withoutMinds(SIM_PIPELINE);
  pipeline.splice(pipeline.findIndex((d) => d.name === 'body.exposure'), 0, fxDeclare);
  const sim = createSim(validateConfig(raw), pipeline);
  const W = sim.config.world.widthCells;
  const cs = sim.config.world.cellSizeM;
  const water = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  const r = 4;
  let k = -1;
  for (let ring = 0; ring < W / 2 - r && k < 0; ring++) {
    for (let j = W / 2 - ring; j <= W / 2 + ring && k < 0; j++) {
      for (let i = W / 2 - ring; i <= W / 2 + ring && k < 0; i++) {
        let dry = true;
        for (let dj = -r; dj <= r && dry; dj++) for (let di = -r; di <= r && dry; di++) dry = water[(j + dj) * W + i + di] === Water.DRY;
        if (dry) k = j * W + i;
      }
    }
  }
  assert.ok(k >= 0, 'a dry square');
  stepSim(sim, 72);
  const animals = sim.state.store(ANIMAL_STORE);
  for (let s = 0; s < animals.highWater; s++) if (animals.alive.data[s] === 1) animals.remove(s);
  return { sim, k, x: ((k % W) + 0.5) * cs, y: (Math.floor(k / W) + 0.5) * cs };
}

function handOn(sim: Sim, hides = true): { acts: Acts; tally: Float64Array } {
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally, null, hides);
  acts.refresh();
  return { acts, tally };
}

/** Put object slot `o` into agent `slot`'s hand `hand`. */
function putIn(sim: Sim, slot: number, hand: number, o: number): void {
  const objects = sim.state.store(OBJECT_STORE);
  objects.column<Uint32Array>('holder').data[o] = sim.state.agents.id.data[slot];
  objects.column<Float64Array>('x').data[o] = sim.state.agents.column<Float64Array>('x').data[slot];
  objects.column<Float64Array>('y').data[o] = sim.state.agents.column<Float64Array>('y').data[slot];
  sim.state.agents.column<Uint32Array>(ACT_COLUMNS.held.name).data[slot * 2 + hand] = objects.id.data[o];
}

/** Hide objects in the world: slot, mass, holder, position. */
function hidesIn(sim: Sim): { o: number; kg: number; holder: number; x: number; y: number; length: number }[] {
  const objects = sim.state.store(OBJECT_STORE);
  const material = objects.column<Uint8Array>('material').data;
  const out = [];
  for (let o = 0; o < objects.highWater; o++) {
    if (objects.alive.data[o] !== 1 || material[o] !== Material.HIDE) continue;
    out.push({
      o,
      kg: objects.column<Float32Array>('mass').data[o],
      holder: objects.column<Uint32Array>('holder').data[o],
      x: objects.column<Float64Array>('x').data[o],
      y: objects.column<Float64Array>('y').data[o],
      length: objects.column<Float32Array>('length').data[o],
    });
  }
  return out;
}

test('skins by species are the shares read at the source: deer 5.1%, aurochs 4.8%, wolf and cat 12% of live mass', () => {
  const share: Record<string, number> = { deer: 0.051, aurochs: 0.048, wolf: 0.12, cat: 0.12 };
  for (const g of GROUP_KINDS) {
    assert.ok(g.name in share, g.name);
    assert.ok(Math.abs(g.hideKg - share[g.name] * g.massKg) <= 0.05 * g.hideKg, `${g.name}: ${g.hideKg} kg`);
  }
});

test('an edge that cuts meat from a carcass cuts its skin away as one hide lying where the body stands; hands alone do not', () => {
  const { sim, k, x, y } = patch(42);
  const { acts, tally } = handOn(sim);
  const meat = sim.state.world.layer<Float32Array>(CARCASS_LAYER);
  const skin = sim.state.world.layer<Float32Array>(CARCASS_HIDE_LAYER);
  meat[k] = 55;
  skin[k] = 4.6;
  const byHand = spawnWithBody(sim, x, y);
  acts.refresh();
  // By hand: meat torn, no skin taken.
  acts.begin(byHand, Act.CONSUME, cue(CueKind.CLASS, CLASS.carcass), PerceptSource.CELL, k, x, y, NO_DRIVES, 0);
  acts.run(byHand);
  assert.ok(meat[k] < 55, 'meat torn by hand');
  assert.equal(skin[k], Math.fround(4.6));
  assert.equal(hidesIn(sim).length, 0);
  // With a keen flint flake held, eating there: the skin comes away with the first meat.
  const withEdge = spawnWithBody(sim, x + 1, y);
  acts.refresh();
  putIn(sim, withEdge, 0, spawnObject(sim, Material.FLINT, x + 1, y, 0.05, 0.06, 0.9));
  acts.begin(withEdge, Act.CONSUME, cue(CueKind.CLASS, CLASS.carcass), PerceptSource.CELL, k, x, y, NO_DRIVES, 0);
  acts.run(withEdge);
  const h = hidesIn(sim);
  assert.equal(h.length, 1);
  assert.ok(Math.abs(h[0].kg - 4.6) < 1e-5, `${h[0].kg}`);
  assert.equal(h[0].holder, 0, 'held by no one');
  const ax = sim.state.agents.column<Float64Array>('x').data[withEdge];
  const ay = sim.state.agents.column<Float64Array>('y').data[withEdge];
  assert.ok(Math.hypot(h[0].x - ax, h[0].y - ay) < 1e-9, 'lying where the body stands');
  // A sheet 3 mm thick, half again as long as wide: about 1.4 m for a deer's skin.
  const area = 4.6 / (materialById(Material.HIDE).densityKgM3 * ACTS.hideThicknessM);
  assert.ok(Math.abs(h[0].length - Math.sqrt(ACTS.hideAspect * area)) < 1e-5, `${h[0].length}`);
  assert.ok(h[0].length > 1.2 && h[0].length < 1.6);
  assert.equal(skin[k], 0);
  assert.equal(tally[ActTally.HIDES_CUT], 1);
  assert.ok(Math.abs(tally[ActTally.HIDE_KG] - 4.6) < 1e-5);
  // The next tick cuts meat and finds no skin left: still one hide.
  acts.run(withEdge);
  assert.equal(hidesIn(sim).length, 1);
  assert.equal(tally[ActTally.HIDES_CUT], 1);
});

test('gathering meat with an edge cuts the skin away too; a scrap under 0.1 kg stays on; the null model cuts none', () => {
  for (const [hides, kgOnCarcass, expectHide] of [
    [true, 34, true],
    [true, 0.05, false],
    [false, 34, false],
  ] as const) {
    const { sim, k, x, y } = patch(7);
    const { acts, tally } = handOn(sim, hides);
    const meat = sim.state.world.layer<Float32Array>(CARCASS_LAYER);
    const skin = sim.state.world.layer<Float32Array>(CARCASS_HIDE_LAYER);
    meat[k] = 350;
    skin[k] = kgOnCarcass;
    const who = spawnWithBody(sim, x, y);
    acts.refresh();
    putIn(sim, who, 0, spawnObject(sim, Material.FLINT, x, y, 0.05, 0.06, 0.9));
    acts.begin(who, Act.PICK_UP, cue(CueKind.CLASS, CLASS.carcass), PerceptSource.CELL, k, x, y, NO_DRIVES, 0);
    acts.run(who);
    assert.ok(meat[k] < 350, 'meat gathered');
    const h = hidesIn(sim);
    assert.equal(h.length, expectHide ? 1 : 0, `hides ${hides}, ${kgOnCarcass} kg`);
    assert.equal(tally[ActTally.HIDES_CUT], expectHide ? 1 : 0);
    if (expectHide) {
      assert.ok(Math.abs(h[0].kg - 34) < 1e-4);
      assert.equal(skin[k], 0);
    } else assert.equal(skin[k], Math.fround(kgOnCarcass));
  }
});

test('the skin goes as the carcass goes: the share of the meat that vultures and rotting take, all of it with the meat', () => {
  const { sim, k } = patch(42);
  const meat = sim.state.world.layer<Float32Array>(CARCASS_LAYER);
  const skin = sim.state.world.layer<Float32Array>(CARCASS_HIDE_LAYER);
  meat.fill(0);
  skin.fill(0);
  meat[k] = 55;
  skin[k] = 4.6;
  skin[k + 1] = 3; // skin with no meat left
  stepSim(sim, 80); // across the day's carcass pass
  assert.ok(meat[k] > 0 && meat[k] < 55, `${meat[k]}`);
  assert.ok(Math.abs(skin[k] / meat[k] - 4.6 / 55) < 1e-5, `${skin[k] / meat[k]}`);
  assert.equal(skin[k + 1], 0);
});
