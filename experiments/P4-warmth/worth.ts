// Step 4.6d (preregistration.md, committed before this ran): what is a body alongside worth on a measured night? A
// measurement of the body alone, as side work 25's cover.ts: heat and metabolism as the pipeline runs them, scripted
// surroundings (tests/fixtures), no world, no mind. Nothing in src/ changes.
//
//   node experiments/P4-warmth/worth.ts > experiments/P4-warmth/logs/worth.txt
//   node experiments/P4-warmth/worth.ts village > experiments/P4-warmth/logs/worth-village.txt
//
// `village` (added in 4.6d-read, after the watched runs): the nights are the villages' own, the mean air, radiant
// temperature and wind at sleepers in `warmth-0` hour by hour (out/village-*.json, pooled over valleys 1001–1008 and the
// year), and the same for the coldest eighth of the year; a newborn of 3.3 kg (4.4k's) is added, and the cases are
// 0, 1, 2 and 3 bodies and 72% of the skin covered (side work 25's).
//
// Bodies asleep from 18:00 to 07:00 through side work 21's four measured nights (the founders' Lake Eyasi temperatures,
// which villages share; hour by hour, interpolated, humidity 0.8), with 0, 1, 2 or 3 bodies of their own size against
// them (§3.9, §3.9.2: 12% of the smaller skin each), and a grown woman with a small child against her.
// Children: lean = the frame curve (src/sim/body/lifecourse.ts) × the Hadza-like woman's lean, fat a fixed share [the
// script's choice, said in the results]. One line per body, night and case, then a table of the means over the nights.

import { readFileSync, readdirSync } from 'node:fs';
import { defaultConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { HEAT, HEAT_COLUMNS, heat, shiverMostBasalAt } from '../../src/sim/body/heat.ts';
import { EXPOSURE } from '../../src/sim/body/exposure.ts';
import { BODY_COLUMNS, Effort, Sex, basalKcalPerDay, metabolism } from '../../src/sim/body/metabolism.ts';
import type { BodySpec } from '../../src/sim/body/metabolism.ts';
import { frameShare } from '../../src/sim/body/lifecourse.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { HADZA_MAN, HADZA_WOMAN, spawnWithBody } from '../../tests/fixtures/bodies.ts';
import { fxSurroundings } from '../../tests/fixtures/surroundings.ts';
import type { Weather } from '../../tests/fixtures/surroundings.ts';

const TPD = 144;
const HOURS = 13; // 18:00 to 07:00
const col = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;

const asleep: SystemDef = defineSystem({
  name: 'fixture.asleep',
  create: (sim) => () => {
    const e = sim.state.agents.column<Uint8Array>(BODY_COLUMNS.effort.name).data;
    for (let slot = 0; slot < sim.state.agents.highWater; slot++) e[slot] = Effort.SLEEP;
  },
});

const child = (ageYears: number, fatShare: number): BodySpec => {
  const leanKg = frameShare(Sex.FEMALE, ageYears) * HADZA_WOMAN.leanKg;
  return { sex: Sex.FEMALE, ageYears, leanKg, fatKg: (fatShare / (1 - fatShare)) * leanKg };
};
const VILLAGE = process.argv[2] === 'village';
const BODIES: [string, BodySpec][] = [
  ...(VILLAGE ? ([['newborn3.3', { sex: Sex.FEMALE, ageYears: 0, leanKg: 2.838, fatKg: 0.462 }]] as [string, BodySpec][]) : []),
  ['man', HADZA_MAN],
  ['woman', HADZA_WOMAN],
  ['girl8', child(8, 0.15)],
  ['girl4', child(4, 0.15)],
  ['toddler1.5', child(1.5, 0.18)],
  ['baby0.5', child(0.5, 0.2)],
];

// ---- nights: air, radiant, wind by hour from 18:00
interface Night {
  name: string;
  at: (hour: number) => { air: number; radiant: number; wind: number };
}
const nights: Night[] = [];
if (VILLAGE) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const runs: any[] = readdirSync('experiments/P4-warmth/out').filter((f) => f.startsWith('village-')).map((f) => JSON.parse(readFileSync(`experiments/P4-warmth/out/${f}`, 'utf8'))['warmth-0'].air);
  const F = runs[0].fields as string[];
  const get = (part: number, h: number, k: string) => runs.reduce((a, r) => a + r.agg[(part * 24 + h) * F.length + F.indexOf(k)], 0);
  const meanNight = (parts: number[]) => {
    const by = Array.from({ length: 24 }, (_, h) => {
      const n = parts.reduce((a, q) => a + get(q, h, 'n'), 0);
      const m = (k: string) => parts.reduce((a, q) => a + get(q, h, k), 0) / n;
      return { air: m('air'), radiant: m('radiant'), wind: m('wind') };
    });
    return (h: number) => {
      const a = by[Math.floor(18 + h) % 24];
      const b = by[Math.floor(19 + h) % 24];
      const f = h - Math.floor(h);
      return { air: a.air + f * (b.air - a.air), radiant: a.radiant + f * (b.radiant - a.radiant), wind: a.wind + f * (b.wind - a.wind) };
    };
  };
  const all = [0, 1, 2, 3, 4, 5, 6, 7];
  const nightAir = (q: number) => [19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5].reduce((a, h) => a + get(q, h, 'air'), 0) / [19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5].reduce((a, h) => a + get(q, h, 'n'), 0);
  const coldest = all.reduce((c, q) => (nightAir(q) < nightAir(c) ? q : c), 0);
  nights.push({ name: 'villages', at: meanNight(all) }, { name: `villages, eighth ${coldest}`, at: meanNight([coldest]) });
}
for (const seed of VILLAGE ? [] : [11, 12, 13, 14]) {
  const rows = JSON.parse(readFileSync(`experiments/P4-founder-spending/logs/nights-${seed}.json`, 'utf8')).byHour as {
    hour: number;
    air: number;
    radiant: number;
    wind: number;
  }[];
  const byHour = new Map(rows.map((r) => [r.hour, r]));
  nights.push({
    name: `seed${seed}`,
    at: (h) => {
      const a = byHour.get(Math.floor(18 + h) % 24)!;
      const b = byHour.get(Math.floor(19 + h) % 24)!;
      const f = h - Math.floor(h);
      return { air: a.air + f * (b.air - a.air), radiant: a.radiant + f * (b.radiant - a.radiant), wind: a.wind + f * (b.wind - a.wind) };
    },
  });
}

/** Skin area as §3.9 has it: 0.11 × W^(2/3) m². */
const skin = (b: BodySpec) => {
  const w = b.leanKg + b.fatKg;
  return 0.11 * Math.cbrt(w * w);
};
const CASES: [string, (b: BodySpec) => number][] = [
  ['alone', () => 0],
  ['one', () => EXPOSURE.contactShare],
  ['two', () => 2 * EXPOSURE.contactShare],
  ['three', () => 3 * EXPOSURE.contactShare],
  ...(VILLAGE ? ([['72%', () => 0.72]] as [string, (b: BodySpec) => number][]) : []),
  // A grown body with a 4-year-old against it: 12% of the child's skin, as a share of its own (§3.9.2).
  ['with girl4', (b) => Math.min(EXPOSURE.contactShare, (EXPOSURE.contactShare * skin(child(4, 0.15))) / skin(b))],
];

function run(spec: BodySpec, night: Night, contact: number) {
  const weather = (tick: number): Weather => {
    const h = Math.min((tick * 24) / TPD, HOURS);
    const n = night.at(h);
    return { airC: n.air, radiantC: n.radiant, humidity: 0.8, windMs: n.wind, contact };
  };
  const sim = createSim(defaultConfig(3), [asleep, fxSurroundings(weather), heat, metabolism]);
  const slot = spawnWithBody(sim, 100, 100, spec);
  stepSim(sim, 1);
  const total = (HOURS * TPD) / 24;
  const basalW = (basalKcalPerDay(spec.sex, spec.ageYears, spec.leanKg + spec.fatKg) * 4184) / 86400;
  const mostW = shiverMostBasalAt(spec.ageYears) * basalW;
  let shiverJ = 0;
  let shivering = 0;
  let shareSum = 0;
  let lowest = col(sim, HEAT_COLUMNS.coreC.name)[slot];
  let ticks = 0;
  for (; ticks < total; ticks++) {
    stepSim(sim, 1);
    if (!sim.state.agents.isAlive(slot)) break;
    const share = col(sim, HEAT_COLUMNS.shiverShare.name)[slot];
    shiverJ += share * mostW * 600;
    if (share > 0) shivering++;
    shareSum += share;
    const core = col(sim, HEAT_COLUMNS.coreC.name)[slot];
    if (core < lowest) lowest = core;
  }
  const lived = ticks === total;
  const mass = spec.leanKg + spec.fatKg;
  const coreDrop = HEAT.coreC - col(sim, HEAT_COLUMNS.coreC.name)[slot];
  const shellDrop = HEAT.shellStartC - col(sim, 'shellC')[slot];
  const drawnKcal = lived ? (HEAT.heatCapacityJPerKgK * mass * ((1 - HEAT.shellShare) * coreDrop + HEAT.shellShare * shellDrop)) / 4184 : NaN;
  return {
    lived,
    hours: (ticks * 24) / TPD,
    shiverKcal: shiverJ / 4184,
    costKcal: shiverJ / 4184 + drawnKcal,
    shiveringShare: shivering / Math.max(1, ticks),
    shiverShareMean: shareSum / Math.max(1, ticks),
    lowestCore: lowest,
    basalNightKcal: (basalW * HOURS * 3600) / 4184,
  };
}

const table: string[] = [];
table.push(`| body | kg | contact | cost of the night, kcal (mean of ${nights.length} nights) | saved against alone | share saved | shivering ÷ its most, mean | lowest core, °C | nights lived |`);
table.push('|---|---|---|---|---|---|---|---|---|');
for (const [bname, spec] of BODIES) {
  const alone = nights.map((n) => run(spec, n, 0));
  const aloneCost = alone.reduce((a, r) => a + r.costKcal, 0) / alone.length;
  for (const [cname, share] of CASES) {
    const c = share(spec);
    if (cname === 'with girl4' && spec.ageYears < 15) continue;
    if (cname === '72%' && spec.ageYears >= 2.5) continue;
    const rs = nights.map((n) => run(spec, n, c));
    for (let i = 0; i < rs.length; i++) console.log(JSON.stringify({ body: bname, night: nights[i].name, case: cname, contact: Number(c.toFixed(4)), ...rs[i] }));
    const m = (f: (r: (typeof rs)[number]) => number) => rs.reduce((a, r) => a + f(r), 0) / rs.length;
    const cost = m((r) => r.costKcal);
    table.push(
      `| ${bname} | ${(spec.leanKg + spec.fatKg).toFixed(1)} | ${cname} (${c.toFixed(3)}) | ${cost.toFixed(0)} | ${(aloneCost - cost).toFixed(0)} | ${(100 * (1 - cost / aloneCost)).toFixed(0)}% | ${m((r) => r.shiverShareMean).toFixed(3)} | ${Math.min(...rs.map((r) => r.lowestCore)).toFixed(2)} | ${rs.filter((r) => r.lived).length} of ${rs.length} |`,
    );
  }
}
console.log('');
for (const l of table) console.log(l);
