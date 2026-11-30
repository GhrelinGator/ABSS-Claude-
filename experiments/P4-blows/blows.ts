// Side work 9, how much light blows bleed (2026-11-30, DESIGN.md §5.8.4): every blow founders land on
// persons, and what it did to the body struck. A diagnostic, not an experiment (docs/GUARDRAILS.md §4,
// step 4: measure each link).
//
//   node experiments/P4-blows/blows.ts [founders=100] [days=20] [seed=11] [--default-temperatures]
//
// The real pipeline in the Hadza's temperatures (as founders' runs are, D-068), with the mind system
// wrapped: the wrapper runs the real mind unchanged and, after its acts and before body.injury's tick,
// reads each body's bruise column, which strikeBody raises by exactly each landed blow's effective energy
// E (§5.8.4), so E landed on each body in each tick is exact. Each striker's blow is recomputed as acts
// computes it (through acts' door `blowEnergyJ` where it exists, T-030; else ½ × kg × (8 m/s)², at most 300 J; × strength × strength at age, T-028), so blows landed
// in a tick are E ÷ the striker's E a blow when one striker struck that body. Nothing is written: the run
// is the same run as bench/founders.ts's with these settings. The bleeding a blow started is what
// strikeBody's formula gives for that body, read from INJURY and ENCOUNTER, so it follows the code: since
// T-029 only the part of each blow's E over INJURY.blowHarmFromJ bleeds (read as 0 where it is not defined,
// as on `main` before T-029, which is how before-11.txt and before-12.txt were made).
// Deaths are attributed by the tally body.metabolism keeps: a struck body gone in a tick in which the
// count of deaths by blows rose died of blows.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import * as ACTS_MODULE from '../../src/sim/mind/acts.ts';
import { ACT_COLUMNS, ACTS, Act, ActEnd } from '../../src/sim/mind/acts.ts';
import { HELD_COLUMN, PerceptSource } from '../../src/sim/mind/perception.ts';
import { INJURY, INJURY_COLUMNS, bloodVolumeL } from '../../src/sim/body/injury.ts';
import { ENCOUNTER } from '../../src/sim/world/animals.ts';
import { Material, OBJECT_STORE } from '../../src/sim/world/materials.ts';
import { strength } from '../../src/sim/body/fitness.ts';
import { strengthAtAge } from '../../src/sim/body/lifecourse.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { ticksPerYear } from '../../src/sim/core/clock.ts';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 20);
const seed = Number(args[2] ?? 11);
const warm = !process.argv.includes('--default-temperatures');

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
if (warm) raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perYear = ticksPerYear(config);
const perDay = config.time.ticksPerDay;
/** acts' own door where it exists (since T-030, side work 12); on `main` before it, 3.3's formula (T-028). */
const swingJ: (kg: number, lengthM: number, material: number, onHeld: boolean) => number =
  (ACTS_MODULE as unknown as Record<string, unknown>).blowEnergyJ !== undefined
    ? ((ACTS_MODULE as unknown as Record<string, unknown>).blowEnergyJ as (kg: number, l: number, m: number, h: boolean) => number)
    : (kg) => Math.min(0.5 * kg * ACTS.blowMs * ACTS.blowMs, ACTS.blowMostJ);
const harmFromJ = (INJURY as unknown as Record<string, number | undefined>).blowHarmFromJ ?? 0;

/** One tick's blows on one body. */
interface Hit {
  tick: number;
  victim: number;
  strikers: number[];
  e: number; // effective energy landed, J (exact)
  blows: number; // blows landed, estimated (one striker) or NaN
  eBlow: number; // effective energy a blow of the (first) striker, J
  jBlow: number; // the swing's energy before the edge, J
  kg: number;
  wood: boolean;
  edge: number;
  still: boolean; // asleep or lying
  massKg: number;
  bleedMl: number; // blood the blows will put out before clotting, by strikeBody's formula, mL
  fatalMl: number;
}
const hits: Hit[] = [];

const realMind = SIM_PIPELINE.find((s) => s.name === 'mind')!;
const watchedMind = defineSystem({
  name: realMind.name,
  every: realMind.every,
  declare: realMind.declare ?? undefined,
  init: realMind.init ?? undefined,
  create(sim) {
    const step = realMind.create(sim);
    const agents = sim.state.agents;
    const objects = sim.state.store(OBJECT_STORE);
    let before = new Float64Array(0);
    return () => {
      const bruise = agents.column<Float64Array>(INJURY_COLUMNS.bruiseJ.name).data;
      if (before.length < bruise.length) before = new Float64Array(bruise.length);
      before.set(bruise.subarray(0, before.length));
      step();
      const bruiseNow = agents.column<Float64Array>(INJURY_COLUMNS.bruiseJ.name).data;
      const ids = agents.id.data;
      const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      const end = agents.column<Uint8Array>(ACT_COLUMNS.actEnd.name).data;
      const source = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
      const ref = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
      const held = agents.column<Uint32Array>(HELD_COLUMN).data;
      const lean = agents.column<Float64Array>(BODY_COLUMNS.leanKg.name).data;
      const energy = agents.column<Float64Array>(BODY_COLUMNS.energy.name).data;
      const gut = agents.column<Float64Array>(BODY_COLUMNS.gut.name).data;
      const born = agents.column<Float64Array>(BODY_COLUMNS.born.name).data;
      const strain = agents.column<Float64Array>(INJURY_COLUMNS.strain.name).data;
      const mass = objects.column<Float32Array>('mass').data;
      const edges = objects.column<Float32Array>('edge').data;
      const lengths = objects.column<Float32Array>('length').data;
      const materials = objects.column<Uint8Array>('material').data;
      const tick = sim.state.tick;
      for (let v = 0; v < agents.highWater; v++) {
        if (!agents.isAlive(v)) continue;
        const e = bruiseNow[v] - (v < before.length ? before[v] : 0);
        if (!(e > 1e-9)) continue;
        const strikers: number[] = [];
        for (let s = 0; s < agents.highWater; s++) {
          if (agents.isAlive(s) && kind[s] === Act.STRIKE && source[s] === PerceptSource.AGENT && ref[s] === ids[v]) strikers.push(s);
        }
        let jBlow = NaN;
        let kg = NaN;
        let edge = NaN;
        let wood = false;
        if (strikers.length > 0) {
          const s = strikers[0];
          const o = objects.slotOf(held[s * ACTS.hands]);
          kg = o >= 0 ? mass[o] : NaN;
          edge = o >= 0 ? edges[o] : NaN;
          wood = o >= 0 && materials[o] === Material.WOOD;
          jBlow = (o >= 0 ? swingJ(kg, lengths[o], materials[o], false) : NaN) * strength(lean[s], strain[s]) * strengthAtAge((tick - born[s]) / perYear);
        }
        const eBlow = jBlow * (1 + ENCOUNTER.edgeGain * (edge > 1 ? 1 : edge < 0 ? 0 : edge));
        const n = strikers.length === 1 ? Math.round(e / eBlow) : 0;
        // The energy that bleeds: each blow's part over the threshold (one blow if the count is unknown).
        const bleedsJ = n > 0 ? n * Math.max(0, eBlow - harmFromJ) : Math.max(0, e - harmFromJ);
        const fat = fatKgOf(energy[v], gut[v], lean[v]);
        const bodyKg = lean[v] + (fat > 0 ? fat : 0);
        const fatalMl = INJURY.fatalVolumeShare * bloodVolumeL(lean[v]) * 1000;
        const still = (kind[v] === Act.SLEEP || kind[v] === Act.REST) && end[v] === ActEnd.GOING;
        hits.push({
          tick, victim: ids[v], strikers: strikers.map((s) => ids[s]), e,
          blows: strikers.length === 1 ? e / eBlow : NaN, eBlow, jBlow, kg, wood, edge, still, massKg: bodyKg,
          bleedMl: (bleedsJ * fatalMl) / (ENCOUNTER.lethalJPerKg * bodyKg), fatalMl,
        });
      }
    };
  },
});

const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? watchedMind : s));
const sim = createSim(config, pipeline);
const agents = sim.state.agents;
const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const lostCol = () => agents.column<Float64Array>(INJURY_COLUMNS.bloodLostL.name).data;
const leanCol = () => agents.column<Float64Array>(BODY_COLUMNS.leanKg.name).data;

const slotById = new Map<number, number>();
const peakShare = new Map<number, number>(); // victim id → most circulating volume missing ÷ fatal, after a blow
const diedOfBlows = new Map<number, number>(); // victim id → tick of death
const diedOther = new Map<number, number>();
const t0 = performance.now();
for (let t = 0; t < DAYS * perDay; t++) {
  const blowsBefore = deaths[DeathCause.BLOWS];
  slotById.clear();
  for (let s = 0; s < agents.highWater; s++) if (agents.isAlive(s)) slotById.set(agents.id.data[s], s);
  const tickNow = sim.state.tick;
  stepSim(sim, 1);
  // Bodies struck in the last 6 hours, this tick's blows included (a body can die in the tick it is struck).
  const struckBefore = new Set(hits.filter((h) => h.tick > tickNow - perDay / 4).map((h) => h.victim));
  const rose = deaths[DeathCause.BLOWS] - blowsBefore;
  let gone = 0;
  for (const id of struckBefore) {
    const s = slotById.get(id)!;
    if (s === undefined) continue;
    if (!agents.isAlive(s) || agents.id.data[s] !== id) {
      if (rose > 0 && gone < rose) {
        diedOfBlows.set(id, sim.state.tick);
        gone++;
      }
      else diedOther.set(id, sim.state.tick);
    }
    else {
      const share = lostCol()[s] / (INJURY.fatalVolumeShare * bloodVolumeL(leanCol()[s]));
      if (share > (peakShare.get(id) ?? 0)) peakShare.set(id, share);
    }
  }
}
const seconds = (performance.now() - t0) / 1000;

// ---- Report.
const q = (xs: number[], p: number): number => {
  const a = xs.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  if (a.length === 0) return NaN;
  return a[Math.min(a.length - 1, Math.floor(p * a.length))];
};
const f = (x: number, d = 1): string => (Number.isFinite(x) ? x.toFixed(d) : '–');
const quart = (xs: number[], d = 1): string => `${f(q(xs, 0.1), d)} / ${f(q(xs, 0.25), d)} / ${f(q(xs, 0.5), d)} / ${f(q(xs, 0.75), d)} / ${f(q(xs, 0.9), d)} (max ${f(q(xs, 1), d)}, n ${xs.filter(Number.isFinite).length})`;

const victims = new Set(hits.map((h) => h.victim));
const single = hits.filter((h) => Number.isFinite(h.blows));
const blowE: number[] = [];
const blowJ: number[] = [];
const blowKg: number[] = [];
const blowEdge: number[] = [];
const blowMl: number[] = [];
for (const h of single) {
  const n = Math.round(h.blows);
  for (let i = 0; i < n; i++) {
    blowE.push(h.eBlow);
    blowJ.push(h.jBlow);
    blowKg.push(h.kg);
    blowEdge.push(h.edge);
    blowMl.push(h.bleedMl / Math.max(1, n));
  }
}
console.log(`blows on persons: ${N} founders, ${DAYS} days, seed ${seed}, ${warm ? "the Hadza's temperatures" : 'default temperatures'} (${seconds.toFixed(0)} s)`);
console.log(`alive at day ${DAYS}: ${N - [...deaths].reduce((a, b) => a + b, 0)} of ${N}`);
console.log(`deaths by cause: ${Object.entries(DeathCause).filter(([, v]) => deaths[v] > 0).map(([k, v]) => `${k.toLowerCase()} ${deaths[v]}`).join(', ')}`);
console.log(`bodies struck: ${victims.size}; ticks with blows landed on a body: ${hits.length} (${single.length} by one striker); of them asleep or lying: ${hits.filter((h) => h.still).length}`);
console.log(`dead of blows: ${diedOfBlows.size}; struck within 6 h of another death: ${diedOther.size}`);
console.log('');
console.log('a blow landed (ticks with one striker; 10th / 25th / median / 75th / 90th percentile):');
console.log(`  thing swung, kg:            ${quart(blowKg, 2)}`);
console.log(`  its edge (0–1):             ${quart(blowEdge, 2)}`);
console.log(`  swing energy J (no edge):   ${quart(blowJ)}`);
console.log(`  effective energy E, J:      ${quart(blowE)}`);
console.log(`  blood put out, mL:          ${quart(blowMl, 0)}`);
console.log(`  share edged (edge ≥ 0.5):   ${f((100 * blowEdge.filter((x) => x >= 0.5).length) / Math.max(1, blowEdge.length))}%; E from edged things: ${f((100 * single.filter((h) => h.edge >= 0.5).reduce((a, h) => a + h.e, 0)) / Math.max(1e-9, single.reduce((a, h) => a + h.e, 0)))}%`);
console.log('');
const per = (ids: Iterable<number>) => [...ids].map((id) => {
  const hs = hits.filter((h) => h.victim === id);
  const e = hs.reduce((a, h) => a + h.e, 0);
  const ml = hs.reduce((a, h) => a + h.bleedMl, 0);
  const still = hs.filter((h) => h.still).reduce((a, h) => a + h.e, 0);
  const edged = hs.filter((h) => h.edge >= 0.5).reduce((a, h) => a + h.e, 0);
  const strikers = new Set(hs.flatMap((h) => h.strikers));
  const blows = hs.reduce((a, h) => a + (Number.isFinite(h.blows) ? Math.round(h.blows) : 0), 0);
  return { id, e, ml, fatal: hs[0].fatalMl, ticks: hs.length, still: still / e, edged: edged / e, strikers: strikers.size, blows, first: hs[0].tick, last: hs[hs.length - 1].tick, peak: peakShare.get(id) ?? NaN };
});
const dead = per(diedOfBlows.keys());
const lived = per([...victims].filter((id) => !diedOfBlows.has(id)));
console.log('each body dead of blows: E landed in all (J), blood the blows put out (mL) against the fatal loss, ticks struck, blows (one striker), strikers, share of E landed asleep or lying, share from edged things, hours from first blow to death');
for (const d of dead.sort((a, b) => b.e - a.e)) {
  console.log(`  #${d.id}: ${f(d.e, 0)} J, ${f(d.ml, 0)} of ${f(d.fatal, 0)} mL, ${d.ticks} ticks, ${d.blows} blows, ${d.strikers} striker${d.strikers === 1 ? '' : 's'}, still ${f(100 * d.still, 0)}%, edged ${f(100 * d.edged, 0)}%, ${f(((diedOfBlows.get(d.id)! - d.first) * 24) / perDay)} h`);
}
console.log('');
console.log(`struck and not dead of blows (${lived.length}): E landed in all, J ${quart(lived.map((l) => l.e), 0)}`);
console.log(`  most circulating volume missing ÷ fatal: ${quart(lived.map((l) => l.peak), 2)}`);
console.log(`  ticks struck: ${quart(lived.map((l) => l.ticks), 0)}`);
console.log(`dead of blows (${dead.length}): E landed in all, J ${quart(dead.map((l) => l.e), 0)}; ticks struck ${quart(dead.map((l) => l.ticks), 0)}`);
console.log('');
console.log('things swung at the bodies dead of blows, per tick struck (kg swung, E a blow, blows, E landed, still):');
for (const d of dead.sort((a, b) => b.e - a.e)) {
  const hs = hits.filter((h) => h.victim === d.id);
  console.log(`  #${d.id}: ${hs.map((h) => `${f(h.kg, 1)} kg${h.wood ? ' wood' : ''} ${f(h.eBlow, 0)} J ×${Number.isFinite(h.blows) ? f(h.blows, 1) : '?'} = ${f(h.e, 0)}${h.still ? ' s' : ''}`).join('; ')}`);
}
const heavy = single.filter((h) => h.kg >= 2);
console.log(`E landed with things of 2 kg or more: ${f((100 * hits.filter((h) => h.kg >= 2).reduce((a, h) => a + h.e, 0)) / hits.reduce((a, h) => a + h.e, 0))}% of all E; blows with them ${heavy.reduce((a, h) => a + Math.round(h.blows), 0)} of ${blowE.length}`);
// Side work 12: what the dead took their heaviest tick of blows from (by E landed in the tick).
const heaviest = dead.map((d) => hits.filter((h) => h.victim === d.id).reduce((a, h) => (h.e > a.e ? h : a)));
console.log(`dead of blows, their heaviest tick struck: with wood ${heaviest.filter((h) => h.wood).length}, with other things ${heaviest.filter((h) => !h.wood && Number.isFinite(h.kg)).length}, striker not named ${heaviest.filter((h) => !Number.isFinite(h.kg)).length}`);
