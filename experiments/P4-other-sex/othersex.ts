// 4.4c, the other-sex dial (2026-12-19, DESIGN.md §5.16, D-092): how often founders mate and with whom by sex,
// whom mate acts are begun on, and what comes of it (conceptions, births), against the same runs with the
// dial's term left out (`mindSystem(…, { otherSex: false })`, §5.16.3: the same founders, the same genomes).
// Built from experiments/P4-mate/mate.ts. A description, not an experiment: no threshold was preregistered and
// nothing social is claimed (§7.4's dyads are Phase 4's checks, preregistered when they are run).
//
//   node experiments/P4-other-sex/othersex.ts [founders=100] [days=48] [seed=11] [--off]
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068). A pass-through watcher on
// the mind system finds, after each tick's acts, the pairs whose mate acts ended done in that tick (both
// bodies are seen at mate on each other) and records their sexes, and every mate act begun in the tick, by
// whether its cue named the person and whether the person is of the chooser's sex. Each hour it samples, for every living
// founder of 18 or more, the mating channel and the readiness it rises toward.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act, ActEnd, ActTally } from '../../src/sim/mind/acts.ts';
import { MIND_PARTS, mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { SEEN_COLUMNS } from '../../src/sim/mind/perception.ts';
import { CueKind, cueKind } from '../../src/sim/mind/cues.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';
import { BirthEvent, REPRODUCTION, REPRODUCTION_COLUMNS, REPRODUCTION_PARTS, matingReadiness } from '../../src/sim/body/reproduction.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 48);
const seed = Number(args[2] ?? 11);
const otherSex = !flags.includes('--off');

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const perHour = perDay / 24;
const perYear = ticksPerYear(config);

// Pairs that mated, by sex: female–male, female–female, male–male; and how often each pair mated.
const bySex = { fm: 0, ff: 0, mm: 0 };
const pairCount = new Map<string, number>();
// Mate acts begun: on a named person of the other sex, of the chooser's own sex, and on a shape.
const begun = { other: 0, same: 0, shape: 0 };
const realMind = mindSystem(createMemory, { otherSex });
const watchedMind = defineSystem({
  name: realMind.name,
  every: realMind.every,
  declare: realMind.declare ?? undefined,
  init: realMind.init ?? undefined,
  create(sim) {
    const step = realMind.create(sim);
    const agents = sim.state.agents;
    return () => {
      step();
      const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      const end = agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data;
      const seenAct = agents.column<Uint8Array>(SEEN_COLUMNS.seenAct.name).data;
      const seenWho = agents.column<Uint32Array>(SEEN_COLUMNS.seenWho.name).data;
      const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
      const ids = agents.id.data;
      const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
      const cueOf = agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
      const refOf = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1 || kind[s] !== Act.MATE || start[s] !== sim.state.tick) continue;
        if (cueKind(cueOf[s]) !== CueKind.INDIVIDUAL) begun.shape++;
        else {
          const o = agents.slotOf(refOf[s]);
          if (o >= 0 && sex[o] === sex[s]) begun.same++;
          else begun.other++;
        }
      }
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1 || kind[s] !== Act.MATE || end[s] !== ActEnd.DONE || seenAct[s] !== Act.MATE) continue;
        const o = agents.slotOf(seenWho[s]);
        if (o < 0 || ids[s] > ids[o]) continue;
        if (kind[o] !== Act.MATE || end[o] !== ActEnd.DONE || seenWho[o] !== ids[s]) continue;
        if (sex[s] !== sex[o]) bySex.fm++;
        else if (sex[s] === Sex.FEMALE) bySex.ff++;
        else bySex.mm++;
        const key = `${ids[s]}-${ids[o]}`;
        pairCount.set(key, (pairCount.get(key) ?? 0) + 1);
      }
    };
  },
});
const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? watchedMind : s));
const sim = createSim(config, pipeline);
const tally = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const births = sim.state.parts.find((p) => p.name === REPRODUCTION_PARTS.births)!.readings!() as Float64Array;
const agents = sim.state.agents;

// Hourly samples over the living of 18 or more: the mating channel, the readiness it rises toward, and for
// women whether conception could happen at all (readiness > 0 is her age, balance and nourishment factors).
let samples = 0;
let pSum = 0;
let pHigh = 0;
let readySum = 0;
let womanHours = 0;
let womanReady = 0;
const t0 = performance.now();
const alive: number[] = [];
const founders = new Set<number>();
let dialSum = 0;
let dialMin = Infinity;
let dialMax = -Infinity;
for (let d = 1; d <= DAYS; d++) {
  for (let h = 0; h < 24; h++) {
    stepSim(sim, perHour);
    if (d === 1 && h === 0) {
      const dial = agents.column<Float64Array>(GENETICS_COLUMNS.otherSexBias.name).data;
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        founders.add(agents.id.data[s]);
        dialSum += dial[s];
        if (dial[s] > dialMax) dialMax = dial[s];
        if (dial[s] < dialMin) dialMin = dial[s];
      }
    }
    const f = (name: string) => agents.column<Float64Array>(name).data;
    const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
    const p = f(REPRODUCTION_COLUMNS.matingPressure.name);
    const born = f(BODY_COLUMNS.born.name);
    const balance = f(REPRODUCTION_COLUMNS.balancePerDay.name);
    const lean = f(BODY_COLUMNS.leanKg.name);
    const energy = f(BODY_COLUMNS.energy.name);
    const gut = f(BODY_COLUMNS.gut.name);
    for (let s = 0; s < agents.highWater; s++) {
      if (agents.alive.data[s] !== 1 || sex[s] === Sex.NONE) continue;
      const age = (sim.state.tick - born[s]) / perYear;
      if (age < REPRODUCTION.matingFromYears) continue;
      const fat = fatKgOf(energy[s], gut[s], lean[s]);
      const ready = matingReadiness(sex[s], age, balance[s], fat, lean[s] + fat);
      samples++;
      pSum += p[s];
      readySum += ready;
      if (p[s] >= 0.5) pHigh++;
      if (sex[s] === Sex.FEMALE) {
        womanHours++;
        if (ready > 0) womanReady++;
      }
    }
  }
  if (d % 8 === 0) alive.push(agents.count);
}
const sec = (performance.now() - t0) / 1000;

// Newborns: every body not a founder, alive or not.
let bornAlive = 0;
let oldestDays = 0;
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1 || founders.has(agents.id.data[s])) continue;
  bornAlive++;
  const days = (sim.state.tick - agents.column<Float64Array>(BODY_COLUMNS.born.name).data[s]) / perDay;
  if (days > oldestDays) oldestDays = days;
}
let pregnantNow = 0;
const preg = agents.column<Uint8Array>(REPRODUCTION_COLUMNS.pregnant.name).data;
for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && preg[s] === 1) pregnantNow++;

const causes = Object.entries(DeathCause)
  .filter(([, v]) => deaths[v] > 0)
  .map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`)
  .join(', ');
const r = (v: number, p = 0) => v.toFixed(p);
let repeated = 0;
let most = 0;
for (const n of pairCount.values()) {
  if (n >= 2) repeated++;
  if (n > most) most = n;
}
let plantKg = 0;
for (let i = 0; i < 8; i++) plantKg += tally[ActTally.PLANT_KG + i];
console.log(`seed ${seed}, ${N} founders, ${DAYS} days, the Hadza's temperatures, the other-sex term ${otherSex ? 'on' : 'off'} (${r(sec, 1)} s)`);
console.log(`founders' otherSexBias: mean ${r(dialSum / founders.size, 2)}, ${r(dialMin, 2)} to ${r(dialMax, 2)}`);
console.log(`mate acts begun on a named person of the other sex ${begun.other}, of the same sex ${begun.same}, on a shape ${begun.shape}`);
console.log(`alive by 8 days: ${alive.join(' / ')}; deaths ${causes}`);
console.log(
  `mate begun ${tally[ActTally.BEGUN + Act.MATE]}, done ${tally[ActTally.DONE + Act.MATE]}, failed ${tally[ActTally.FAILED + Act.MATE]}; matings ${tally[ActTally.MATINGS]} (female–male ${bySex.fm}, female–female ${bySex.ff}, male–male ${bySex.mm}); pairs ${pairCount.size}, of them mating twice or more ${repeated}, most by one pair ${most}`,
);
console.log(
  `conceptions ${births[BirthEvent.CONCEPTION]}, births ${births[BirthEvent.BIRTH]}, stillbirths ${births[BirthEvent.STILLBIRTH]}, lost ${births[BirthEvent.LOST]}; pregnant at the end ${pregnantNow}; born and alive at the end ${bornAlive} (oldest ${r(oldestDays, 1)} days)`,
);
console.log(
  `mating channel (hourly, the living of 18 or more): mean ${r(samples ? pSum / samples : 0, 3)}, at 0.5 or more ${r(samples ? (100 * pHigh) / samples : 0, 1)}% of hours; mean readiness ${r(samples ? readySum / samples : 0, 3)}; woman-hours ready (age, balance and nourishment all above 0) ${r(womanHours ? (100 * womanReady) / womanHours : 0, 1)}%`,
);
console.log(
  `decisions ${tally[ActTally.DECISIONS]}, interrupts ${tally[ActTally.INTERRUPTS]}; acts begun on persons: touch ${tally[ActTally.BEGUN + Act.TOUCH]}, follow ${tally[ActTally.BEGUN + Act.FOLLOW]}, attend ${tally[ActTally.BEGUN + Act.ATTEND]}, give ${tally[ActTally.BEGUN + Act.GIVE]}, take ${tally[ActTally.BEGUN + Act.TAKE]}; blows on persons ${tally[ActTally.BLOWS_ON_PERSONS]}`,
);
console.log(`eaten ${r(tally[ActTally.KCAL] / 1000)} thousand kcal; plants ${r(plantKg)} kg, meat ${r(tally[ActTally.MEAT_KG])} kg, water ${r(tally[ActTally.WATER_KG])} kg`);
