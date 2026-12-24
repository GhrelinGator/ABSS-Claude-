// 4.4d, two dispositions from the birth (2026-12-23, DESIGN.md §5.17, D-098, D-102): whether newborns live
// through the 24 days before they digest anything solid with a newborn's pull toward suckling and a mother's
// bonding window after a delivery, against each left out and both left out (`mindSystem(…, { sucklingPull:
// false, birthBond: false })`, §5.17.3). Copied from experiments/P4-suckle-carry/rearing.ts (4.4b), which is
// left as it was; suckling and carrying are on in every arm here. A description, not an experiment: no
// threshold was preregistered and nothing social is claimed (a mother's care for her own newborn is built in
// by these two dials, D-098, and Phase 4's checks count it as given).
//
//   node experiments/P4-birth-dispositions/rearing.ts [founders=100] [days=26] [seed=11] [--no-pull] [--no-window] [--no-need-gain] [--no-fat-spread]
//
// `--no-need-gain` (added in 4.4f, 2026-12-24, experiments/P4-need-learning/) builds the memory with need-weighted
// learning left out (`createMemory(sim, { needGain: false })`, DESIGN.md §4.19); without it, as before.
// `--no-fat-spread` (added in 4.4g, 2026-12-24, experiments/P4-founder-fat/) gives every founder of a sex the same fat,
// as before 4.4g (`config.founders.fatSpread: false`, DESIGN.md §4.9.6); without it, as `main` now places them.
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068). **A scripted start, not a
// real run:** founders conceive nothing in 48 days (D-088), so after tick 0 every founder woman of 19–35 is
// made pregnant through the door `mate` (with a founder man, drawn until she conceives) and her pregnancy is
// moved on to 0.98 of gestation, with no loss: in the next tick her fetus takes what it lacks of its curve
// from her body, all at once (about 9,000 kcal and 2 kg of water), and she gives birth about 0.7 days later.
// Both arms are scripted alike and identical until the first newborn.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { MIND_PARTS, mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { SEEN_COLUMNS } from '../../src/sim/mind/perception.ts';
import { LEDGER, LEDGER_COLUMNS } from '../../src/sim/mind/ledger.ts';
import { BirthEvent, REPRODUCTION, REPRODUCTION_COLUMNS, REPRODUCTION_PARTS, mate } from '../../src/sim/body/reproduction.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { GENETICS_COLUMNS } from '../../src/sim/body/genetics.ts';

const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 26);
const seed = Number(args[2] ?? 11);
const noPull = flags.includes('--no-pull');
const noWindow = flags.includes('--no-window');
const noNeedGain = flags.includes('--no-need-gain');
const noFatSpread = flags.includes('--no-fat-spread');
const arm =
  (noPull && noWindow ? 'both off' : noPull ? 'pull off' : noWindow ? 'window off' : 'both on') +
  (noNeedGain ? ', need gain off' : '') +
  (noFatSpread ? ', fat spread off' : '');

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
if (noFatSpread) raw.founders.fatSpread = false;
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const perHour = perDay / 24;
const perYear = ticksPerYear(config);
const gestationTicks = REPRODUCTION.gestationYears * perYear;
const WINDOW_DAYS = 24;

const pipeline = SIM_PIPELINE.map((d) =>
  d.name === 'mind' ? mindSystem((sm) => createMemory(sm, { needGain: !noNeedGain }), { sucklingPull: !noPull, birthBond: !noWindow }) : d,
);
const sim = createSim(config, pipeline);
const agents = sim.state.agents;
const tally = sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const births = sim.state.parts.find((p) => p.name === REPRODUCTION_PARTS.births)!.readings!() as Float64Array;
const f64 = (name: string) => agents.column<Float64Array>(name).data;
const u32 = (name: string) => agents.column<Uint32Array>(name).data;
const u8 = (name: string) => agents.column<Uint8Array>(name).data;
const age = (slot: number) => (sim.state.tick - f64(BODY_COLUMNS.born.name)[slot]) / perYear;
const massOf = (slot: number) => {
  const lean = f64(BODY_COLUMNS.leanKg.name)[slot];
  const fat = fatKgOf(f64(BODY_COLUMNS.energy.name)[slot], f64(BODY_COLUMNS.gut.name)[slot], lean);
  return { lean, fat, kg: lean + (fat > 0 ? fat : 0) };
};

// 1. Founders are placed at tick 0; then the scripted pregnancies.
stepSim(sim, 1);
const women: number[] = [];
const men: number[] = [];
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1) continue;
  const a = age(s);
  if (u8(BODY_COLUMNS.sex.name)[s] === Sex.FEMALE && a >= 19 && a <= 35) women.push(s);
  if (u8(BODY_COLUMNS.sex.name)[s] === Sex.MALE && a >= 18) men.push(s);
}
const pregnant = u8(REPRODUCTION_COLUMNS.pregnant.name);
const motherIds = new Set<number>();
const mothers = new Map<number, { fat0: number; milkAtBirth: number; birthTick: number; dead: boolean }>();
for (let i = 0; i < women.length; i++) {
  const w = women[i];
  const m = men[i % men.length];
  for (let t = 0; t < 2000 && pregnant[w] !== 1; t++) mate(sim, w, m);
  if (pregnant[w] !== 1) continue;
  f64(REPRODUCTION_COLUMNS.conceivedAt.name)[w] = sim.state.tick - 0.98 * gestationTicks;
  f64(REPRODUCTION_COLUMNS.lossAt.name)[w] = 0;
  motherIds.add(agents.id.data[w]);
  mothers.set(agents.id.data[w], { fat0: massOf(w).fat, milkAtBirth: 0, birthTick: -1, dead: false });
}

// 2. Run, following each newborn tick by tick.
interface Newborn {
  born: number;
  mother: number;
  kcal0: number;
  kcal: number;
  ticks: number;
  carried: number;
  carriedByMother: number;
  byMother: number;
  suckling: number;
  /** Ticks of its first day its mother was within 50 m, and her bond to it as stored 4 hours after the birth and at the end of its first day (−1: none). */
  firstDayNear: number;
  bondAtWindow: number;
  bondAtDay: number;
  /** Its mother's dials: attachmentStrength, separationSensitivity, birthBondGain; its own sucklingPull. */
  momA: number;
  momS: number;
  momW: number;
  pull: number;
  /** Milk it took by suckling in its first day, kg. */
  firstDayKcal: number;
  alive: boolean;
  diedAt: number;
  cause: string;
}
const newborns = new Map<number, Newborn>();
const causeNames = Object.fromEntries(Object.entries(DeathCause).map(([k, v]) => [v, k.toLowerCase()]));
let lastDeaths = Float64Array.from(deaths);
const t0 = performance.now();
const end = DAYS * perDay;
while (sim.state.tick < end) {
  stepSim(sim, 1);
  const tick = sim.state.tick;
  const alive = agents.alive.data;
  const motherOf = u32(REPRODUCTION_COLUMNS.motherId.name);
  const carriedBy = u32(ACT_COLUMNS.carriedBy.name);
  const seenAct = u8(SEEN_COLUMNS.seenAct.name);
  const seenWho = u32(SEEN_COLUMNS.seenWho.name);
  const energyIn = f64(BODY_COLUMNS.energyIn.name);
  const x = f64('x');
  const y = f64('y');
  const seen = new Set<number>();
  for (let s = 0; s < agents.highWater; s++) {
    if (alive[s] !== 1) continue;
    const id = agents.id.data[s];
    const mom = motherOf[s];
    if (mom === 0 || !motherIds.has(mom)) continue;
    seen.add(id);
    let nb = newborns.get(id);
    if (!nb) {
      const ms = agents.slotOf(mom);
      const g = (name: string, slot: number) => (slot >= 0 ? f64(name)[slot] : NaN);
      nb = {
        born: tick, mother: mom, kcal0: energyIn[s], kcal: 0, ticks: 0, carried: 0, carriedByMother: 0, byMother: 0, suckling: 0,
        firstDayNear: 0, bondAtWindow: -1, bondAtDay: -1,
        momA: g(GENETICS_COLUMNS.attachmentStrength.name, ms), momS: g(GENETICS_COLUMNS.separationSensitivity.name, ms),
        momW: g(GENETICS_COLUMNS.birthBondGain.name, ms), pull: g(GENETICS_COLUMNS.sucklingPull.name, s), firstDayKcal: 0,
        alive: true, diedAt: -1, cause: '',
      };
      newborns.set(id, nb);
      const m = mothers.get(mom)!;
      if (ms >= 0) {
        m.birthTick = tick;
        m.milkAtBirth = f64(REPRODUCTION_COLUMNS.milkMadeKg.name)[ms];
      }
    }
    if (tick - nb.born > WINDOW_DAYS * perDay) continue;
    nb.ticks++;
    nb.kcal = energyIn[s] - nb.kcal0;
    if (carriedBy[s] !== 0) {
      nb.carried++;
      if (carriedBy[s] === mom) nb.carriedByMother++;
    }
    const ms = agents.slotOf(mom);
    const apart = ms >= 0 ? Math.hypot(x[s] - x[ms], y[s] - y[ms]) : Infinity;
    if (apart <= 0.4) nb.byMother++;
    if (tick - nb.born < perDay && apart <= 50) nb.firstDayNear++;
    if ((tick - nb.born === perDay || tick - nb.born === LEDGER.birthWindowHours * perHour) && ms >= 0) {
      // Her ledger's entry for it, as stored (§5.12.3): 0 if she bonded nothing, −1 if she never perceived it.
      const L = LEDGER.entries;
      const ledId = u32(LEDGER_COLUMNS.ledId.name);
      const bond = agents.column<Float32Array>(LEDGER_COLUMNS.ledBond.name).data;
      let b = -1;
      for (let e = 0; e < L; e++) if (ledId[ms * L + e] === id) b = bond[ms * L + e];
      if (tick - nb.born === perDay) nb.bondAtDay = b;
      else nb.bondAtWindow = b;
    }
    if (tick - nb.born <= perDay) nb.firstDayKcal = energyIn[s] - nb.kcal0;
    if (seenAct[s] === Act.CONSUME && seenWho[s] !== 0) nb.suckling++;
  }
  // Newborns that died this tick: the causes whose counts rose, when only one body died.
  let died = 0;
  let cause = '';
  for (let c = 0; c < deaths.length; c++) {
    const d = deaths[c] - lastDeaths[c];
    if (d > 0) {
      died += d;
      cause = causeNames[c] ?? `cause ${c}`;
    }
  }
  for (const [id, nb] of newborns) {
    if (nb.alive && !seen.has(id)) {
      nb.alive = false;
      nb.diedAt = tick;
      nb.cause = died === 1 ? cause : died > 1 ? `one of ${died} that tick` : '?';
    }
  }
  for (const [id, m] of mothers) if (!m.dead && agents.slotOf(id) < 0) m.dead = true;
  lastDeaths = Float64Array.from(deaths);
}
const sec = (performance.now() - t0) / 1000;

// 3. Report.
const all = [...newborns.values()];
const through = all.filter((n) => end - n.born >= WINDOW_DAYS * perDay);
const lived = through.filter((n) => n.alive || n.diedAt - n.born > WINDOW_DAYS * perDay);
const causes = new Map<string, number>();
for (const n of through) if (!(n.alive || n.diedAt - n.born > WINDOW_DAYS * perDay)) causes.set(n.cause, (causes.get(n.cause) ?? 0) + 1);
const daysLived = through.map((n) => ((n.alive ? Math.min(end, n.born + WINDOW_DAYS * perDay) : Math.min(n.diedAt, n.born + WINDOW_DAYS * perDay)) - n.born) / perDay);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const milkKgDay = through.filter((n) => n.ticks > perDay).map((n) => n.kcal / REPRODUCTION.milkKcalPerKg / (n.ticks / perDay));
const share = (f: (n: Newborn) => number) => {
  const t = through.reduce((a, n) => a + n.ticks, 0);
  return t ? through.reduce((a, n) => a + f(n), 0) / t : NaN;
};
// Mothers' cost of milk: what was made since the birth, × 670 kcal ÷ 0.8 efficiency, a day.
const costs: number[] = [];
let mothersAlive = 0;
let mothersDelivered = 0;
for (const [id, m] of mothers) {
  if (!m.dead) mothersAlive++;
  if (m.birthTick < 0) continue;
  mothersDelivered++;
  const s = agents.slotOf(id);
  if (s < 0) continue;
  const days = (end - m.birthTick) / perDay;
  if (days < 1) continue;
  const made = f64(REPRODUCTION_COLUMNS.milkMadeKg.name)[s] - m.milkAtBirth;
  costs.push((made * REPRODUCTION.milkKcalPerKg) / REPRODUCTION.milkEfficiency / days);
}
const f = (v: number, p = 2) => (Number.isFinite(v) ? v.toFixed(p) : '-');
console.log(`seed ${seed}, ${N} founders, ${DAYS} days, the Hadza's temperatures, ${arm} (${sec.toFixed(1)} s)`);
console.log(`scripted: ${women.length} women of 19–35, ${mothers.size} made pregnant at 0.98 of gestation`);
console.log(`births ${births[BirthEvent.BIRTH]}, stillbirths ${births[BirthEvent.STILLBIRTH]}, lost ${births[BirthEvent.LOST]}; newborns followed ${all.length}, ${through.length} born ${WINDOW_DAYS}+ days before the end`);
console.log(`newborns alive at ${WINDOW_DAYS} days: ${lived.length} of ${through.length}; days lived (to ${WINDOW_DAYS}): mean ${f(mean(daysLived), 1)}, median ${f(median(daysLived), 1)}`);
console.log(`newborn deaths by cause: ${[...causes].map(([c, n]) => `${c} ${n}`).join(', ') || 'none'}`);
console.log(`milk taken a newborn a day, kg (over the days it lived, to ${WINDOW_DAYS}): mean ${f(mean(milkKgDay), 3)}, median ${f(median(milkKgDay), 3)}, most ${f((milkKgDay.length ? Math.max(...milkKgDay) : NaN), 3)}`);
console.log(`share of newborn-ticks: carried ${f(share((n) => n.carried), 3)} (by its mother ${f(share((n) => n.carriedByMother), 3)}), within 0.4 m of its mother ${f(share((n) => n.byMother), 3)}, suckling ${f(share((n) => n.suckling), 3)}`);
const firstDay = all.filter((n) => end - n.born > perDay);
const bonds = firstDay.filter((n) => n.bondAtDay >= 0).map((n) => n.bondAtDay);
console.log(`first day: mother within 50 m ${f(mean(firstDay.map((n) => n.firstDayNear / perDay)), 3)} of it (mean); at its end her bond to it, where she knew it (${bonds.length} of ${firstDay.length}): mean ${f(mean(bonds), 3)}, most ${f((bonds.length ? Math.max(...bonds) : NaN), 3)}`);
const atWindow = firstDay.filter((n) => n.bondAtWindow >= 0).map((n) => n.bondAtWindow);
console.log(`at 4 hours her bond to it, where she knew it (${atWindow.length} of ${firstDay.length}): mean ${f(mean(atWindow), 3)}, median ${f(median(atWindow), 3)}, at 0.5 or more ${atWindow.filter((b) => b >= 0.5).length}`);
const feels = firstDay.filter((n) => n.momS > 0);
const feltBonds = feels.filter((n) => n.bondAtDay >= 0).map((n) => n.bondAtDay);
console.log(`mothers who feel separation (sensitivity > 0): ${feels.length} of ${firstDay.length}; their bond to it at day 1: mean ${f(mean(feltBonds), 3)}`);
const lives = (n: Newborn) => n.alive || n.diedAt - n.born > WINDOW_DAYS * perDay;
const split = (pick: (n: Newborn) => boolean) => {
  const a = through.filter(pick);
  return `${a.filter(lives).length} of ${a.length} alive, ${f(mean(a.map((n) => (Math.min(n.alive ? end : n.diedAt, n.born + WINDOW_DAYS * perDay) - n.born) / perDay)), 1)} days`;
};
console.log(`by the mother's dials: window and feeling both > 0 (${split((n) => n.momW > 0 && n.momS > 0)}); either at 0 (${split((n) => !(n.momW > 0 && n.momS > 0))})`);
console.log(`by its own pull: above 1 (${split((n) => n.pull > 1)}); 1 or below (${split((n) => !(n.pull > 1))})`);
const day1Milk = firstDay.map((n) => n.firstDayKcal / REPRODUCTION.milkKcalPerKg);
console.log(`milk taken in its first day, kg: mean ${f(mean(day1Milk), 3)}, median ${f(median(day1Milk), 3)}, most ${f(day1Milk.length ? Math.max(...day1Milk) : NaN, 3)}`);
console.log(`mothers: ${mothersDelivered} delivered, ${mothersAlive} of ${mothers.size} alive at the end; milk's cost a day since the birth, kcal (living mothers): mean ${f(mean(costs), 0)}, median ${f(median(costs), 0)}`);
console.log(`acts: suckling begun ${tally[ActTally.BEGUN + Act.CONSUME]} consume in all, milk by suckling ${f(tally[ActTally.MILK_KG], 2)} kg, persons lifted ${tally[ActTally.PERSONS_LIFTED]}, set down ${tally[ActTally.PERSONS_SET_DOWN]}`);
const allCauses = Object.entries(DeathCause)
  .filter(([, v]) => deaths[v] > 0)
  .map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`)
  .join(', ');
console.log(`all deaths: ${allCauses}; alive at the end ${agents.count}`);
