// E0's scripted parts (experiments/E0-what-holds-people/lib.ts, PLAN.md): the net holds bodies at its edges and a growing
// child to its growing body, and hides what it gives from learning; people find only the experiment's water while the world
// keeps its own; dusk, births, strangers, love for the closest three, and the valley's own predators do what the plan says;
// and a saved village opened again lives on exactly as it would have.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fullWaterKg } from '../../src/sim/body/heat.ts';
import { METABOLISM, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { CueKind, cueKind } from '../../src/sim/mind/cues.ts';
import { cueOfKey } from '../../src/sim/mind/memory.ts';
import { AnimalKind, bitesOf } from '../../src/sim/world/animals.ts';
import { FIRE_LAYERS, FIRE_STORE, FireStage } from '../../src/sim/world/fire.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { hashSim, loadSim, spawnEntity, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { E0, RAISING, WHOLE, begin, closestEntries, closestOf, dice, open, persons, pipelineOf, save, spot } from '../../experiments/E0-what-holds-people/lib.ts';
import type { Rules, Village } from '../../experiments/E0-what-holds-people/lib.ts';

const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const DAY = 144;
const DUSK = Math.floor(E0.duskAt * DAY);
const village = begin(901)!;
const start = save(village);
const live = (rules: Partial<Rules>, ticks: number, each: (v: Village) => void = () => {}): Village => {
  const v = open(start, { ...RAISING, ...rules });
  for (let t = 0; t < ticks; t++) {
    stepSim(v.sim, 1);
    each(v);
  }
  return v;
};
const predators = (v: Village) => {
  const a = v.sim.state.store('animals');
  const kind = a.column<Uint8Array>('kind').data;
  let n = 0;
  for (let g = 0; g < a.highWater; g++) if (a.alive.data[g] === 1 && (kind[g] === AnimalKind.WOLF || kind[g] === AnimalKind.CAT)) n++;
  return n;
};

test('the site: dry land, no river, lake or spring within 2.5 km; the eight youngest women and men, thirsty, at home', () => {
  const { sim, meta } = village;
  const { widthCells: W, cellSizeM: cs } = sim.config.world;
  const kind = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  const [hx, hy] = spot(sim, meta.home);
  for (let k = 0; k < kind.length; k++) {
    if (kind[k] === Water.DRY) continue;
    const d = Math.hypot(((k % W) + 0.5) * cs - hx, (Math.floor(k / W) + 0.5) * cs - hy);
    assert.ok(d >= E0.dryWithinM, `water ${d.toFixed(0)} m from home`);
  }
  const l = persons(sim);
  assert.equal(l.length, E0.women + E0.men);
  assert.equal(l.filter((s) => sim.state.agents.column<Uint8Array>('sex').data[s] === 1).length, E0.women);
  for (const s of l) {
    assert.ok(Math.hypot(f64(sim, 'x')[s] - hx, f64(sim, 'y')[s] - hy) <= E0.homeM);
    const lean = f64(sim, 'leanKg')[s];
    const mass = lean + fatKgOf(f64(sim, 'energy')[s], f64(sim, 'gut')[s], lean);
    assert.ok(Math.abs((fullWaterKg(lean) - f64(sim, 'water')[s]) / mass - E0.waterDeficit) < 1e-9);
  }
  assert.equal(meta.wells.length, 8);
});

test('saved and opened again under the same rules, it lives on to the bit; the world keeps its own water', () => {
  const v = open(start, RAISING);
  const kind = v.sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind).slice();
  stepSim(v.sim, 3 * DAY);
  assert.deepEqual(v.sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind), kind, 'rivers and lakes are back after every tick');
  const mid = save(v);
  stepSim(v.sim, 2 * DAY);
  const again = open(mid, RAISING);
  stepSim(again.sim, 2 * DAY);
  assert.equal(hashSim(again.sim), hashSim(v.sim));
});

test('the net: at its edges and no further, a child to its growing body; half a net lets go half as fast; what it gives is not learned from', () => {
  // No food and no water anywhere: the oasis is 2.5 km off and the bodies are put to the edge.
  const worst = { fat: 1, lean: 1, water: 0, core: 99 };
  live({ oases: 'wells' }, 6 * DAY, (v) => {
    for (const s of persons(v.sim)) {
      const lean = f64(v.sim, 'leanKg')[s];
      const fat = fatKgOf(f64(v.sim, 'energy')[s], f64(v.sim, 'gut')[s], lean);
      worst.fat = Math.min(worst.fat, fat / (lean + fat));
      worst.lean = Math.min(worst.lean, lean / f64(v.sim, 'leanBuiltKg')[s]);
      worst.water = Math.max(worst.water, (fullWaterKg(lean) - f64(v.sim, 'water')[s]) / (lean + fat));
      worst.core = Math.min(worst.core, f64(v.sim, 'coreC')[s]);
    }
  });
  assert.ok(worst.water > E0.waterDeficit - 0.002 && worst.water < E0.waterDeficit + 0.006, `water missing, at most: ${worst.water.toFixed(4)}`);
  assert.ok(worst.core > E0.coreFrom - 0.3, `coldest ${worst.core.toFixed(2)}`);
  // A body whose built lean jumps by a tenth is lifted after it.
  const v = open(start, RAISING);
  stepSim(v.sim, 1);
  const s = persons(v.sim)[0];
  f64(v.sim, 'leanBuiltKg')[s] *= 1.2;
  f64(v.sim, 'energy')[s] = f64(v.sim, 'gut')[s] + METABOLISM.leanKcalPerKg * f64(v.sim, 'leanKg')[s] + 0.01 * METABOLISM.fatKcalPerKg;
  stepSim(v.sim, 1);
  assert.ok(f64(v.sim, 'leanKg')[s] >= 0.919 * f64(v.sim, 'leanBuiltKg')[s], 'lean follows what the body built');
  const lean = f64(v.sim, 'leanKg')[s];
  const fat = fatKgOf(f64(v.sim, 'energy')[s], f64(v.sim, 'gut')[s], lean);
  assert.ok(fat / (fat + lean) > 0.06, `and fat is held: ${(fat / (fat + lean)).toFixed(3)}`);
  // Water, half given: the gap beyond the edge grows, but by less than with none.
  const gap = (water: number) => {
    let most = 0;
    live({ oases: 'wells', share: { ...WHOLE, water } }, DAY, (q) => {
      for (const p of persons(q.sim)) {
        const l = f64(q.sim, 'leanKg')[p];
        const m = l + fatKgOf(f64(q.sim, 'energy')[p], f64(q.sim, 'gut')[p], l);
        most = Math.max(most, (fullWaterKg(l) - f64(q.sim, 'water')[p]) / m - E0.waterDeficit);
      }
    });
    return most;
  };
  const [whole, half, none] = [gap(1), gap(0.5), gap(0)];
  assert.ok(whole < 0.004 && half > 2 * whole && none > 1.5 * half, `beyond the edge after a day: ${[whole, half, none].map((x) => x.toFixed(4)).join(' ')}`);
});

test('dusk brings everyone home, or three in four, or no one; strangers know no one after it', () => {
  const homeAt = (night: Rules['night']) => {
    let near = 0;
    let all = 0;
    live({ night }, 6 * DAY, (v) => {
      if ((v.sim.state.tick - 1) % DAY !== DUSK) return;
      const [hx, hy] = spot(v.sim, v.meta.home);
      for (const s of persons(v.sim)) {
        all++;
        if (Math.hypot(f64(v.sim, 'x')[s] - hx, f64(v.sim, 'y')[s] - hy) <= E0.homeM) near++;
      }
    });
    return near / all;
  };
  assert.equal(homeAt('home'), 1);
  const [mostly, free] = [homeAt('mostly'), homeAt('free')];
  assert.ok(mostly > 0.6 && mostly < 1 && free < mostly, `mostly ${mostly.toFixed(2)}, free ${free.toFixed(2)}`);
  const knew = live({}, 20);
  assert.ok(knew.sim.state.agents.column<Uint32Array>('ledId').data.some((x) => x !== 0));
  const opened = open(save(knew), { ...RAISING, strangers: true });
  assert.ok(opened.sim.state.agents.column<Uint32Array>('ledId').data.every((x) => x === 0), 'strangers as the gates open');
  const v = live({ strangers: true }, DUSK);
  const { agents } = v.sim.state;
  assert.ok(agents.column<Uint32Array>('ledId').data.every((x) => x === 0));
  assert.ok(agents.column<Uint32Array>('memKey').data.every((k) => k === 0 || cueKind(cueOfKey(k)) !== CueKind.INDIVIDUAL));
  assert.ok(agents.column<Uint32Array>('memKey').data.some((k) => k !== 0), 'what else they know stays');
});

test('the first deep drinks and meals of a life are shown, and counted, up to three; then the mind is left to itself', () => {
  const v = live({}, 6 * DAY);
  const l = persons(v.sim);
  const had = l.map((s) => v.meta.lessons[v.sim.state.agents.id.data[s]] ?? [0, 0]);
  assert.ok(had.every(([d, m]) => d <= E0.lessons && m <= E0.lessons));
  assert.ok(had.filter(([d, m]) => d >= 1 && m >= 1).length >= 14, `${had.filter(([d, m]) => d >= 1 && m >= 1).length} of 16 have drunk and eaten deeply`);
  // By then they feed themselves: the net gives hardly anything in a day.
  const day = open(save(v), RAISING);
  stepSim(day.sim, DAY);
  assert.ok(day.given.netKcal / 16 < 400 && day.given.netWaterKg / 16 < 0.5, `${(day.given.netKcal / 16).toFixed(0)} kcal and ${(day.given.netWaterKg / 16).toFixed(2)} kg each`);
  let sum = 0;
  for (const [kcal] of day.given.each.values()) sum += kcal;
  assert.ok(Math.abs(sum - day.given.netKcal) < 1e-6, 'what each was given adds up to the whole');
});

test('the closest are those most time was spent in contact with; by sight, those seen most', () => {
  const v = live({}, 6 * DAY);
  const { agents } = v.sim.state;
  const id = agents.column<Uint32Array>('ledId').data;
  const touch = agents.column<Float32Array>('ledTouchH').data;
  const seen = agents.column<Float32Array>('ledSeenH').data;
  const s = persons(v.sim).find((q) => closestOf(v.sim, q) === E0.closest)!;
  const mine = Array.from(closestEntries.subarray(0, E0.closest));
  const far = [...Array(64).keys()].map((k) => s * 64 + k).find((e) => id[e] !== 0 && !mine.includes(e) && seen[e] < Math.min(...mine.map((m) => seen[m])))!;
  agents.column<Float32Array>('ledBond').data[far] = 0.5;
  touch[far] = 50;
  closestOf(v.sim, s);
  assert.equal(closestEntries[0], far, 'fifty hours in contact outweigh any number in sight');
  touch[far] = 0;
  closestOf(v.sim, s, true);
  assert.notEqual(closestEntries[0], far);
});

test('love: the closest three at most, missed at up to 0.46 each; or everyone known, as the simulation has it; or no one, and no bond kept', () => {
  const most = 1 - (1 - E0.missedAt) ** E0.closest;
  let felt = 0;
  const v = live({}, 3 * DAY, (q) => {
    for (const s of persons(q.sim)) felt = Math.max(felt, q.sim.state.agents.column<Float32Array>('sepFelt').data[s]);
  });
  assert.ok(felt > 0 && felt <= most, `missed at most ${felt.toFixed(2)}`);
  for (const s of persons(v.sim)) assert.ok(closestOf(v.sim, s) <= E0.closest);
  // Everyone missed: the simulation's own drive (§5.12.4), over every bond, so it can pass what three can bring.
  let all = 0;
  live({ love: 'all' }, 3 * DAY, (q) => {
    for (const s of persons(q.sim)) all = Math.max(all, q.sim.state.agents.column<Float32Array>('sepFelt').data[s]);
  });
  assert.ok(all > 0 && all <= 1, `everyone missed, at most ${all.toFixed(2)}`);
  const none = live({ love: 'none' }, 2 * DAY, (q) => {
    for (const s of persons(q.sim)) assert.equal(q.sim.state.agents.column<Float32Array>('sepFelt').data[s], 0);
  });
  assert.ok(none.sim.state.agents.column<Float32Array>('ledBond').data.every((b) => b === 0));
  assert.ok(none.sim.state.agents.column<Uint32Array>('ledId').data.some((x) => x !== 0), 'they still know one another');
});

test('as the gates open, whom each was closest to is written down, before strangers forget; on the leash each is set beside that one at dusk', () => {
  const knew = live({}, 6 * DAY);
  assert.equal(knew.meta.closest, undefined, 'not while dusk still brings everyone home');
  const v = open(save(knew), { ...RAISING, night: 'closest' });
  const closest = v.meta.closest!;
  assert.ok(Object.keys(closest).length >= 12 && Object.values(closest).every((l) => l.length >= 1 && l.length <= E0.closest));
  while ((v.sim.state.tick - 1) % DAY !== DUSK) stepSim(v.sim, 1);
  const { agents } = v.sim.state;
  const l = persons(v.sim);
  // Set down one after another, so the last of the list is surely beside its closest.
  const s = l.filter((q) => closest[agents.id.data[q]] !== undefined).at(-1)!;
  const c = agents.slotOf(closest[agents.id.data[s]].find((id) => agents.slotOf(id) >= 0)!);
  assert.ok(Math.hypot(f64(v.sim, 'x')[s] - f64(v.sim, 'x')[c], f64(v.sim, 'y')[s] - f64(v.sim, 'y')[c]) <= 8);
  const strangers = open(save(knew), { ...RAISING, night: 'free', strangers: true });
  assert.deepEqual(strangers.meta.closest, closest, 'the same three, though they have forgotten them');
});

test('no wolf or big cat where it is safe; the valley’s own where it is not', () => {
  assert.equal(predators(live({}, DAY + 1)), 0);
  const danger = open(start, { ...RAISING, danger: true });
  const n = predators(danger);
  assert.ok(n >= 3, `${n} groups`);
  stepSim(danger.sim, 1);
  assert.ok(predators(danger) >= n - 1);
  // A village raised without them: with that support pulled they come back, all of them or a share.
  const raised = save(live({}, DAY + 1));
  const left = (safety: number) => {
    const v = open(raised, { ...RAISING, share: { ...WHOLE, safety } });
    stepSim(v.sim, DAY);
    return predators(v);
  };
  assert.equal(left(1), 0);
  assert.ok(left(0) >= n - 1, 'all of them');
  assert.ok(left(0.5) > 0 && left(0.5) < n, 'a share of them');
});

test('a wound that would bleed anyone dry in minutes kills no one, however small', () => {
  const v = open(start, RAISING);
  const { agents } = v.sim.state;
  const small = persons(v.sim)[0];
  // As small as a child of one: a sixth of an adult's lean mass, and what it built.
  for (const c of ['leanKg', 'leanBuiltKg', 'water', 'energy']) f64(v.sim, c)[small] /= 6;
  const id = agents.id.data[small];
  for (let t = 0; t < DAY; t++) {
    for (const s of persons(v.sim)) f64(v.sim, 'bleedMlMin')[s] = 500;
    stepSim(v.sim, 1);
  }
  assert.equal(persons(v.sim).length, 16);
  assert.ok(agents.slotOf(id) >= 0);
});

test('no wildfire burns: one set all round home is out within a step, and no one is hurt', () => {
  const v = open(start, RAISING);
  const { world } = v.sim.state;
  const { widthCells: W } = v.sim.config.world;
  const fires = v.sim.state.store(FIRE_STORE);
  const stage = world.layer<Uint8Array>(FIRE_LAYERS.stage);
  for (let j = -4; j <= 4; j++) {
    for (let i = -4; i <= 4; i++) {
      const k = v.meta.home + j * W + i;
      const f = spawnEntity(v.sim.state, fires);
      fires.column<Int32Array>('cell').data[f] = k;
      stage[k] = FireStage.FLAMING;
    }
  }
  stepSim(v.sim, 2);
  assert.equal(fires.count, 0);
  assert.ok(stage.every((s) => s === FireStage.NONE));
  assert.equal(persons(v.sim).length, 16);
});

test('a gore kills no one; a big cat’s grip kills where danger is on, and only there', () => {
  // Everyone wounded once, after the minds and before the net, as a struck aurochs or a hunting cat would.
  const wounded = (kind: number, danger: boolean) => {
    const v = open(start, { ...RAISING, danger });
    const pipeline = pipelineOf(v);
    let done = false;
    const at = pipeline.findIndex((s) => s.name === 'e0.net');
    const net = pipeline[at];
    pipeline[at] = defineSystem({
      name: 'e0.net',
      create: (sim: Sim) => {
        const catches = net.create(sim);
        return () => {
          if (!done) for (const s of persons(sim)) bitesOf(sim.state)!.push(sim.state.agents.id.data[s], { openCm2: 20, bleedMlMin: 1200, dirt: 1, breakChance: 0, breakShare: 0, leg: false }, 0, 0, kind);
          done = true;
          catches();
        };
      },
    });
    v.sim = loadSim(start.state, pipeline);
    stepSim(v.sim, 6);
    return persons(v.sim).length;
  };
  assert.equal(wounded(AnimalKind.AUROCHS, false), 16);
  assert.equal(wounded(AnimalKind.AUROCHS, true), 16);
  assert.equal(wounded(AnimalKind.CAT, false), 16);
  assert.equal(wounded(AnimalKind.CAT, true), 0);
});

test('births are at least 30 days apart: pregnancies beyond that wait at their first day', () => {
  const v = open(start, RAISING);
  const { agents } = v.sim.state;
  const women = persons(v.sim).filter((s) => agents.column<Uint8Array>('sex').data[s] === 1);
  for (const s of women) {
    agents.column<Uint8Array>('pregnant').data[s] = 1;
    f64(v.sim, 'conceivedAt')[s] = v.sim.state.tick;
    agents.column<Uint8Array>('fetusSex').data[s] = 1;
  }
  stepSim(v.sim, 2 * DAY);
  const tick = v.sim.state.tick;
  const begun = women.filter((s) => tick - f64(v.sim, 'conceivedAt')[s] > 2).length;
  assert.equal(begun, 1, 'one goes on, the rest wait');
  assert.equal(v.meta.nextBirthAt - start.meta.nextBirthAt > 0, true);
});

test('the script’s dice are even and the same every time', () => {
  let sum = 0;
  for (let i = 0; i < 4000; i++) sum += dice(i, 7, 3);
  assert.ok(Math.abs(sum / 4000 - 0.5) < 0.02);
  assert.equal(dice(1, 2, 3), dice(1, 2, 3));
  assert.notEqual(dice(1, 2, 3), dice(1, 2, 4));
});
