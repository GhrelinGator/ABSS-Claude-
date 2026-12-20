// Side work 18 (docs/DESIGN.md §3.13.2, T-034): a young body's stomach and full gut on its own scale,
// checked against what infants' stomachs hold and pass. A calibration measurement of bodies, not an
// experiment: nothing social is read or claimed.
//
//   node experiments/P4-young-gut/check.ts [days=3] [seed=11]
//
// Part 1 (arithmetic, from the body's own functions): at the masses of 4.2a's nursed infants
// (`experiments/P4-infant-clock/energy-0.60.txt`, body months 0–24), the stomach's most, how fast it
// passes on, the most it can pass in a day, and the milk those infants took a day; and the minutes a body
// of 2.5 kg takes to pass half of a feed of 20 g a kg (Van Den Driessche et al. 1999: 47, range 16–86).
//
// Part 2 (the real pipeline without minds, the Hadza's temperatures): a young body lies against a woman
// whose breast is kept at 0.3 kg (a breast that never runs dry, so what is measured is the young body's own
// limit), and suckles through the real act (§5.15.1) by one of two rules: to full whenever its stomach has
// emptied, or again whenever there is room. Milk taken a day, feeds a day, the mean feed; against Kent et
// al.'s 478–1,356 mL a day, 54–234 mL a feed and 4–13 feeds a day (via Medela, read 2026-12-19), and
// §3.13's 0.6–1.1 kg a day.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { GUT, GUT_COLUMNS, gutRateShare, gutVolumeShare } from '../../src/sim/body/gut.ts';
import { BODY_COLUMNS, Sex } from '../../src/sim/body/metabolism.ts';
import { REPRODUCTION_COLUMNS } from '../../src/sim/body/reproduction.ts';
import { ACT_COLUMNS, Act, ActEnd, ActTally, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import { CHANNELS } from '../../src/sim/mind/interoception.ts';
import { CueKind, cue } from '../../src/sim/mind/cues.ts';
import { declareLedger } from '../../src/sim/mind/ledger.ts';
import { PerceptSource, createPerception, declarePerception } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { ANIMAL_STORE } from '../../src/sim/world/animals.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { HADZA_WOMAN, spawnWithBody, withoutMinds } from '../../tests/fixtures/bodies.ts';

const DAYS = Number(process.argv[2] ?? 3);
const SEED = Number(process.argv[3] ?? 11);
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const fmt = (x: number, d = 2) => x.toFixed(d);

// 4.2a's nursed infants (energy-0.60.txt): body month, compressed years, mass kg, milk kg a day.
const INFANTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 0.07, 3.11, 0.64], [1, 0.21, 3.51, 0.65], [2, 0.35, 3.91, 0.71], [3, 0.48, 4.32, 0.76],
  [6, 0.90, 5.57, 0.91], [9, 1.31, 6.82, 1.01], [11, 1.60, 7.66, 1.03], [12, 1.73, 8.01, 0.94],
  [18, 2.56, 9.12, 0.65], [24, 3.40, 10.19, 0.30],
];

console.log('Part 1: the body\'s own scale at 4.2a\'s infants\' masses');
console.log('body month | mass kg | stomach most g | g a kg | passes g/h | most a day kg | 4.2a milk kg/d | most ÷ milk');
for (const [month, , mass, milk] of INFANTS) {
  const v = gutVolumeShare(0, mass);
  const r = gutRateShare(v);
  const most = GUT.stomachMostKg * v;
  const pass = GUT.stomachPassKgPerHour * r;
  console.log(`${String(month).padStart(2)} | ${fmt(mass)} | ${fmt(most * 1000, 0)} | ${fmt((most * 1000) / mass, 0)} | ${fmt(pass * 1000, 1)} | ${fmt(pass * 24)} | ${fmt(milk)} | ${fmt((pass * 24) / milk)}`);
}
{
  const mass = 2.5;
  const r = gutRateShare(gutVolumeShare(0, mass));
  const feed = 0.02 * mass;
  const minutes = ((feed / 2) / (GUT.stomachPassKgPerHour * r)) * 60;
  console.log(`a body of ${mass} kg passes half of a feed of ${fmt(feed * 1000, 0)} g (20 g a kg) in ${fmt(minutes, 0)} minutes (measured for breast milk: 47, range 16–86)`);
  const linear = ((feed / 2) / (GUT.stomachPassKgPerHour * (mass / GUT.scaleAtKg))) * 60;
  console.log(`with rates in proportion to mass instead: ${fmt(linear, 0)} minutes; at 3.11 kg the most a day ${fmt(GUT.stomachPassKgPerHour * (3.11 / GUT.scaleAtKg) * 24)} kg`);
}

// Part 2.
const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.youngGutCheckDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
    declareLedger(state);
  },
  create: () => () => {},
});

function patch(): { sim: Sim; x: number; y: number } {
  const raw = JSON.parse(JSON.stringify(defaultConfig(SEED)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const pipeline = withoutMinds(SIM_PIPELINE);
  pipeline.splice(pipeline.findIndex((d) => d.name === 'body.exposure'), 0, fxDeclare);
  const sim = createSim(validateConfig(raw), pipeline);
  const W = sim.config.world.widthCells;
  const cs = sim.config.world.cellSizeM;
  const water = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  let k = -1;
  for (let ring = 0; ring < W / 2 - 2 && k < 0; ring++) {
    for (let j = W / 2 - ring; j <= W / 2 + ring && k < 0; j++) {
      for (let i = W / 2 - ring; i <= W / 2 + ring && k < 0; i++) {
        let dry = true;
        for (let dj = -2; dj <= 2 && dry; dj++) for (let di = -2; di <= 2 && dry; di++) dry = water[(j + dj) * W + i + di] === Water.DRY;
        if (dry) k = j * W + i;
      }
    }
  }
  if (k < 0) throw new Error('no dry place');
  stepSim(sim, 72);
  const animals = sim.state.store(ANIMAL_STORE);
  for (let s = 0; s < animals.highWater; s++) if (animals.alive.data[s] === 1) animals.remove(s);
  return { sim, x: ((k % W) + 0.5) * cs, y: (Math.floor(k / W) + 0.5) * cs };
}

const NO_DRIVES = new Float64Array(CHANNELS);

function suckleRun(month: number, ageYears: number, massKg: number, rule: 'empty' | 'room'): string {
  const { sim, x, y } = patch();
  const mother = spawnWithBody(sim, x, y, HADZA_WOMAN);
  const young = spawnWithBody(sim, x + 0.2, y, { sex: Sex.MALE, ageYears, leanKg: 0.86 * massKg, fatKg: 0.14 * massKg });
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  const ids = sim.state.agents.id.data;
  const end = sim.state.agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data;
  const stomach = () => f64(sim, GUT_COLUMNS.stomachKg.name)[young];
  const ticks = DAYS * sim.config.time.ticksPerDay;
  let feeds = 0;
  let going = false;
  for (let t = 0; t < ticks; t++) {
    if (!sim.state.agents.isAlive(young)) break;
    // A breast that never runs dry, counted as made so the audit balances.
    const milk = f64(sim, REPRODUCTION_COLUMNS.milkKg.name);
    const top = 0.3 - milk[mother];
    if (top > 0) {
      milk[mother] += top;
      f64(sim, REPRODUCTION_COLUMNS.milkMadeKg.name)[mother] += top;
    }
    acts.refresh();
    if (going && end[young] !== ActEnd.GOING) going = false;
    if (!going && (rule === 'room' || stomach() <= 1e-9)) {
      acts.begin(young, Act.CONSUME, cue(CueKind.INDIVIDUAL, ids[mother]), PerceptSource.AGENT, ids[mother], x, y, NO_DRIVES, 0);
      going = true;
      feeds += 1;
    }
    if (going) acts.run(young);
    stepSim(sim, 1);
  }
  const alive = sim.state.agents.isAlive(young);
  const kgDay = tally[ActTally.MILK_KG] / DAYS;
  const days = (sim.state.tick - f64(sim, BODY_COLUMNS.born.name)[young]) / sim.config.time.ticksPerDay;
  return `${String(month).padStart(2)} | ${fmt(massKg)} | ${rule === 'empty' ? 'to full when empty' : 'whenever there is room'} | ${fmt(kgDay)} | ${rule === 'empty' ? fmt(feeds / DAYS, 1) : '–'} | ${rule === 'empty' ? fmt((tally[ActTally.MILK_KG] / feeds) * 1000, 0) : '–'} | ${alive ? 'alive' : `died after ${fmt(days, 1)} days`}`;
}

console.log('');
console.log(`Part 2: suckling from a breast that never runs dry, ${DAYS} days, seed ${SEED}`);
console.log('body month | mass kg | rule | milk kg a day | feeds a day | mean feed g | the young body');
for (const [month, age, mass] of [[0, 0.07, 3.11], [6, 0.9, 5.57], [12, 1.73, 8.01]] as const) {
  for (const rule of ['empty', 'room'] as const) console.log(suckleRun(month, age, mass, rule));
}
