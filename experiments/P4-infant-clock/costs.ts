// Milestone 4.2a (DESIGN.md §3.13.1, D-086): what infancy's own clock costs, measured, not tuned.
//
//   node experiments/P4-infant-clock/costs.ts ibi [clockFactor|-] [years=16] [seed=1]
//   node experiments/P4-infant-clock/costs.ts lifetime [clockFactor|-] [mothers=8] [seed=1] [forager|fed|nosurplus|cambridge|wellnourished]
//
// ibi: D-046's scripted mothers re-run (tests/unit/reproduction.test.ts's `intervals`): eight Hadza-like
// mothers of 20 and one man, mated every two days, on three regimes of tests/fixtures/rearing.ts (the
// forager schedule; fed for all they give; no surplus), for `years` compressed years (D-046 ran 8): every
// interval between births, the mothers alive, births. Children are fed and nursed by their body age.
//
// lifetime: scripted forager mothers from 15 to 50 (on their frame curve at 15, adult frame 34 kg), mated
// every two days with one man of 18; their own births only (daughters are not mated); everyone spared old
// age: births per woman over a compressed lifetime, age at first and last birth, intervals, the share of
// time spent pregnant or making milk, and the mother's mean cost of milk a day while making it.
//
// Bodies only, in mild scripted surroundings (26 °C, still; bodies under two body years held against a
// third of their skin), as in the reproduction tests.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { auditConserved } from '../../src/sim/core/audit.ts';
import { aging, AGING_COLUMNS } from '../../src/sim/body/aging.ts';
import { fitness } from '../../src/sim/body/fitness.ts';
import { heat } from '../../src/sim/body/heat.ts';
import { injury } from '../../src/sim/body/injury.ts';
import { bodyYears, clockFactorOf, frameShare } from '../../src/sim/body/lifecourse.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex, fatKgOf, metabolism } from '../../src/sim/body/metabolism.ts';
import { REPRODUCTION, REPRODUCTION_COLUMNS, mate, reproduction } from '../../src/sim/body/reproduction.ts';
import { HADZA_MAN, HADZA_WOMAN, spawnWithBody } from '../../tests/fixtures/bodies.ts';
import { fxSurroundings, still } from '../../tests/fixtures/surroundings.ts';
import { FORAGER_REARING, fxRearing } from '../../tests/fixtures/rearing.ts';
import type { Rearing } from '../../tests/fixtures/rearing.ts';

const [mode, factorArg, nArg, seedArg, regimeArg] = process.argv.slice(2);
const factor = factorArg !== undefined && factorArg !== '-' ? Number(factorArg) : undefined;
const seed = Number(seedArg ?? 1);
const R = REPRODUCTION_COLUMNS;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN);

function configFor(s: number) {
  const raw = JSON.parse(JSON.stringify(defaultConfig(s)));
  if (factor !== undefined) raw.infancy = { clockFactor: factor };
  return validateConfig(raw);
}

function bodySim(s: number, first: SystemDef[]): Sim {
  const config = configFor(s);
  const TPY = ticksPerYear(config);
  const k = clockFactorOf(config);
  let ref: Sim | null = null;
  const mild = fxSurroundings((tick, slot) => {
    const born = f64(ref!, BODY_COLUMNS.born.name)[slot];
    return bodyYears((tick - born) / TPY, k) < 2 ? { ...still(26), contact: 0.3 } : still(26);
  });
  const sim = createSim(config, [...first, mild, injury, heat, reproduction, metabolism, fitness, aging]);
  ref = sim;
  return sim;
}

const spare = (sim: Sim) => {
  const a = sim.state.agents;
  for (let s = 0; s < a.highWater; s++) if (a.isAlive(s)) f64(sim, AGING_COLUMNS.oldAgeAtYears.name)[s] = 1000;
};

function intervals(r: Rearing, years: number) {
  const sim = bodySim(seed, [fxRearing(r)]);
  const TPD = sim.config.time.ticksPerDay;
  const TPY = ticksPerYear(sim.config);
  spawnWithBody(sim, 100, 100, HADZA_MAN);
  const mothers: number[] = [];
  for (let i = 0; i < 8; i++) mothers.push(spawnWithBody(sim, 100 + 3 * i, 100, { ...HADZA_WOMAN, ageYears: 20 }));
  stepSim(sim, 1);
  spare(sim);
  const a = sim.state.agents;
  const ids = mothers.map((s) => a.id.data[s]);
  const births = new Map<number, number[]>(ids.map((id) => [id, []]));
  const seen = new Set<number>();
  for (let d = 0; d < sim.config.time.daysPerYear * years; d++) {
    stepSim(sim, TPD);
    spare(sim);
    const motherOf = a.column<Uint32Array>(R.motherId.name).data;
    for (let s = 0; s < a.highWater; s++) {
      if (!a.isAlive(s) || motherOf[s] === 0 || seen.has(a.id.data[s])) continue;
      seen.add(a.id.data[s]);
      births.get(motherOf[s])?.push(f64(sim, BODY_COLUMNS.born.name)[s] / TPY);
    }
  }
  const gaps: number[] = [];
  for (const b of births.values()) for (let i = 1; i < b.length; i++) gaps.push(b[i] - b[i - 1]);
  const deaths = (sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array);
  return { gaps, alive: ids.filter((id) => a.slotOf(id) >= 0).length, births: seen.size, audit: auditConserved(a).length, starved: deaths[DeathCause.STARVATION] };
}

if (mode === 'ibi') {
  const years = Number(nArg ?? 16);
  const k = clockFactorOf(configFor(seed));
  console.log(`interbirth intervals, eight mothers of 20 for ${years} compressed years, infant clock ${k}, seed ${seed}`);
  for (const [name, r] of [
    ['forager', FORAGER_REARING],
    ['fed for all they give', { ...FORAGER_REARING, extraPerDay: 0, refeedYoung: true }],
    ['no surplus', { ...FORAGER_REARING, extraPerDay: 0 }],
  ] as Array<[string, Rearing]>) {
    const x = intervals(r, years);
    const sorted = [...x.gaps].sort((p, q) => p - q);
    console.log(
      `${name}: mean interval ${mean(x.gaps).toFixed(2)} years (${x.gaps.length} intervals, ${sorted.length ? `${sorted[0].toFixed(2)}–${sorted[sorted.length - 1].toFixed(2)}` : '–'}), ` +
        `${x.births} births, ${x.alive} of 8 mothers alive, ${x.starved} starved, audit problems ${x.audit}`,
    );
  }
} else if (mode === 'lifetime') {
  const N = Number(nArg ?? 8);
  const regimes: Record<string, Rearing> = {
    forager: FORAGER_REARING,
    fed: { ...FORAGER_REARING, extraPerDay: 0, refeedYoung: true },
    nosurplus: { ...FORAGER_REARING, extraPerDay: 0 },
    // Side work 17 (D-097): the forager schedule with a nursing mother also fed a share of her milk's energy.
    cambridge: { ...FORAGER_REARING, milkFedShare: 0.3 },
    wellnourished: { ...FORAGER_REARING, milkFedShare: 0.66 },
  };
  const regime = regimeArg ?? 'forager';
  const sim = bodySim(seed, [fxRearing({ ...regimes[regime], mateEveryDays: 0 })]);
  const TPD = sim.config.time.ticksPerDay;
  const TPY = ticksPerYear(sim.config);
  const k = clockFactorOf(sim.config);
  const deathAt = new Map<number, number>();
  const man = spawnWithBody(sim, 100, 100, { ...HADZA_MAN, ageYears: 18 });
  const mothers: number[] = [];
  const at15 = frameShare(Sex.FEMALE, 15);
  for (let i = 0; i < N; i++) {
    mothers.push(spawnWithBody(sim, 100 + 3 * i, 100, { ...HADZA_WOMAN, ageYears: 15, leanKg: 34 * at15, fatKg: 9 * at15, adultFrameKg: 34 }));
  }
  stepSim(sim, 1);
  spare(sim);
  const a = sim.state.agents;
  const ids = mothers.map((s) => a.id.data[s]);
  const manId = a.id.data[man];
  const births = new Map<number, number[]>(ids.map((id) => [id, []]));
  const seen = new Set<number>();
  const pregDays = new Map<number, number>(ids.map((id) => [id, 0]));
  const milkDays = new Map<number, number>(ids.map((id) => [id, 0]));
  const madeMark = new Map<number, number>(ids.map((id) => [id, 0]));
  let madeKg = 0;
  // Side work 17 (D-097): each mother's fat share and averaged energy balance at every conception, and
  // her fat share at every birth, read the tick the pregnancy began or ended.
  const wasPregnant = new Map<number, number>(ids.map((id) => [id, 0]));
  const atConception: Array<{ fat: number; balance: number; nursing: boolean }> = [];
  const fatAtBirth: number[] = [];
  // Side work 19 (D-105): the share of her basal rate each mother withholds (§3.8) and her tissues' whole
  // balance (fertility's, §3.13), read once a day, on days she makes milk and on days she is neither
  // pregnant nor making milk.
  const withheldNursing: number[] = [];
  const balanceNursing: number[] = [];
  const withheldOther: number[] = [];
  // ...and in weeks 4–12 after a pregnancy ends while she makes milk (real days: milk keeps real days,
  // §3.13), when Butte & King's studies measured basal rates: her first lactation, and later ones.
  const endedOn = new Map<number, number>(ids.map((id) => [id, -1]));
  const endings = new Map<number, number>(ids.map((id) => [id, 0]));
  const earlyFirst: number[] = [];
  const earlyLater: number[] = [];
  const earlyFirstFat: number[] = [];
  const earlyLaterFat: number[] = [];
  const fatShare = (w: number) => {
    const lean = f64(sim, BODY_COLUMNS.leanKg.name)[w];
    const fat = fatKgOf(f64(sim, BODY_COLUMNS.energy.name)[w], f64(sim, BODY_COLUMNS.gut.name)[w], lean);
    return fat / (lean + fat);
  };
  for (let d = 0; d < 35 * sim.config.time.daysPerYear; d++) {
    for (let t = 0; t < TPD; t++) {
      if (t === TPD / 2 && d % 2 === 0) {
        const m = a.slotOf(manId);
        if (m >= 0) for (const id of ids) {
          const w = a.slotOf(id);
          if (w >= 0) mate(sim, w, m);
        }
      }
      stepSim(sim, 1);
      for (const id of ids) {
        const w = a.slotOf(id);
        if (w < 0) continue;
        const p = u8(sim, R.pregnant.name)[w];
        if (p === 1 && wasPregnant.get(id) === 0) {
          atConception.push({ fat: fatShare(w), balance: f64(sim, R.balancePerDay.name)[w], nursing: f64(sim, R.milkRate.name)[w] >= REPRODUCTION.milkEndsBelowPerDay });
        } else if (p === 0 && wasPregnant.get(id) === 1) {
          fatAtBirth.push(fatShare(w));
          endedOn.set(id, d);
          endings.set(id, endings.get(id)! + 1);
        }
        wasPregnant.set(id, p);
      }
    }
    spare(sim);
    for (const id of ids) {
      const w = a.slotOf(id);
      if (w < 0) {
        if (!deathAt.has(id)) deathAt.set(id, 15 + d / sim.config.time.daysPerYear);
        continue;
      }
      if (u8(sim, R.pregnant.name)[w] === 1) pregDays.set(id, pregDays.get(id)! + 1);
      const nursingToday = f64(sim, R.milkRate.name)[w] >= REPRODUCTION.milkEndsBelowPerDay;
      if (nursingToday) milkDays.set(id, milkDays.get(id)! + 1);
      const kept = f64(sim, BODY_COLUMNS.basalWithheld.name)[w];
      if (nursingToday) {
        withheldNursing.push(kept);
        balanceNursing.push(f64(sim, R.balancePerDay.name)[w]);
        const since = d - endedOn.get(id)!;
        if (endedOn.get(id)! >= 0 && since >= 28 && since <= 84 && u8(sim, R.pregnant.name)[w] === 0) {
          (endings.get(id) === 1 ? earlyFirst : earlyLater).push(kept);
          (endings.get(id) === 1 ? earlyFirstFat : earlyLaterFat).push(fatShare(w));
        }
      } else if (u8(sim, R.pregnant.name)[w] === 0) withheldOther.push(kept);
      const made = f64(sim, R.milkMadeKg.name)[w];
      madeKg += made - madeMark.get(id)!;
      madeMark.set(id, made);
    }
    const motherOf = a.column<Uint32Array>(R.motherId.name).data;
    for (let s = 0; s < a.highWater; s++) {
      if (!a.isAlive(s) || motherOf[s] === 0 || seen.has(a.id.data[s])) continue;
      seen.add(a.id.data[s]);
      births.get(motherOf[s])?.push(f64(sim, BODY_COLUMNS.born.name)[s] / TPY);
    }
  }
  const perWoman = [...births.values()].map((b) => b.length);
  const gaps: number[] = [];
  const first: number[] = [];
  const last: number[] = [];
  for (const [id, b] of births) {
    const bornAt = -15; // every mother was 15 at tick 0
    if (b.length) {
      first.push(b[0] - bornAt);
      last.push(b[b.length - 1] - bornAt);
    }
    for (let i = 1; i < b.length; i++) gaps.push(b[i] - b[i - 1]);
    void id;
  }
  const alive = ids.filter((id) => a.slotOf(id) >= 0).length;
  const milkDayTotal = [...milkDays.values()].reduce((s, x) => s + x, 0);
  const days = 35 * sim.config.time.daysPerYear;
  const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
  console.log(`a compressed lifetime, ${N} mothers from 15 to 50 on the ${regime} regime, infant clock ${k}, seed ${seed}`);
  console.log(`mothers' ages at death: ${[...deathAt.values()].map((x) => x.toFixed(1)).join(', ') || 'none died'}`);
  console.log(`births per woman ${mean(perWoman).toFixed(2)} (${perWoman.join(', ')}); ${alive} of ${N} mothers alive at 50; deaths of anyone by starvation ${deaths[DeathCause.STARVATION]}, shock ${deaths[DeathCause.SHOCK]}`);
  console.log(`age at first birth ${mean(first).toFixed(1)}, at last ${mean(last).toFixed(1)}; mean interval ${mean(gaps).toFixed(2)} years (${gaps.length})`);
  console.log(`share of 15–50 pregnant ${(mean([...pregDays.values()]) / days).toFixed(2)}, making milk ${(mean([...milkDays.values()]) / days).toFixed(2)}; mean cost of milk on a day making it ${((madeKg * REPRODUCTION.milkKcalPerKg) / REPRODUCTION.milkEfficiency / milkDayTotal).toFixed(0)} kcal, ${(madeKg / milkDayTotal).toFixed(2)} kg`);
  const pct = (xs: number[]) => {
    const q = [...xs].sort((p, r) => p - r);
    return q.length ? `${(100 * q[0]).toFixed(1)}–${(100 * q[q.length - 1]).toFixed(1)}%, median ${(100 * q[Math.floor(q.length / 2)]).toFixed(1)}%` : '–';
  };
  console.log(
    `fat at conception ${pct(atConception.map((c) => c.fat))} (${atConception.length}; ${atConception.filter((c) => c.nursing).length} while still making milk; ` +
      `balance ${Math.min(...atConception.map((c) => c.balance)).toFixed(0)} to ${Math.max(...atConception.map((c) => c.balance)).toFixed(0)} kcal a day); ` +
      `fat at the end of a pregnancy ${pct(fatAtBirth)} (${fatAtBirth.length})`,
  );
  const tail = (xs: number[], q: number) => {
    const sorted = [...xs].sort((p, r) => p - r);
    return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : 0;
  };
  console.log(
    `basal withheld on days making milk: mean ${(100 * mean(withheldNursing)).toFixed(1)}%, 90th percentile ${(100 * tail(withheldNursing, 0.9)).toFixed(1)}%, ` +
      `most ${(100 * tail(withheldNursing, 1)).toFixed(1)}% (${withheldNursing.length} mother-days; whole balance mean ${mean(balanceNursing).toFixed(0)}, ` +
      `10th percentile ${tail(balanceNursing, 0.1).toFixed(0)} kcal a day); on days neither pregnant nor making milk: mean ${(100 * mean(withheldOther)).toFixed(1)}% (${withheldOther.length})`,
  );
  console.log(
    `weeks 4–12 after a pregnancy ends, making milk: first lactation withheld mean ${(100 * mean(earlyFirst)).toFixed(1)}%, most ${(100 * tail(earlyFirst, 1)).toFixed(1)}%, ` +
      `fat ${(100 * mean(earlyFirstFat)).toFixed(1)}% (${earlyFirst.length} mother-days); later lactations withheld mean ${(100 * mean(earlyLater)).toFixed(1)}%, ` +
      `most ${(100 * tail(earlyLater, 1)).toFixed(1)}%, fat ${(100 * mean(earlyLaterFat)).toFixed(1)}% (${earlyLater.length})`,
  );
  console.log(`audit problems ${auditConserved(a).length}`);
} else {
  console.log('usage: costs.ts ibi|lifetime [clockFactor|-] [years|mothers] [seed]');
}
