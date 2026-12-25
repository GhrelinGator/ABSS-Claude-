// Side item 27, do 5.2's signals cost founders' lives? (2026-12-24; preregistration.md written before this ran.)
// A measurement: nothing in src/ changes and nothing social is claimed. One run of the real pipeline in the Hadza's
// temperatures (D-068), 100 founders in a 3 km disc, 48 days, with signals (S) or with them left out (N, §6.8.11).
//
//   node experiments/P5-signal-cost/cost.ts <seed> <S|N>
//   node experiments/P5-signal-cost/cost.ts summary      (reads out/, prints the markdown of logs/analysis.md)
//
// A read-only observer right after world.animals sees positions and bites as the animals saw them, and the acts as
// the last tick's mind left them. It keeps, per body, the last 24 hours of company (another body of 20 kg lean or
// more within 50 m), signal acts, being named by someone's signal act, and attending; at each bite it snapshots
// those, and when a bitten founder vanishes it reads the cause from the deaths tally's change (exact when one body
// died that tick, else by a bite within §2.17's 6 hours). It draws nothing, so the run is the same run as without it.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex } from '../../src/sim/body/metabolism.ts';
import { ANIMAL_CONSTANTS, ANIMAL_FIELDS, ANIMAL_PARTS, AnimalKind, ENCOUNTER, MOVED_TICK_COLUMN, bitesOf } from '../../src/sim/world/animals.ts';
import { sunlight } from '../../src/sim/world/light.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const here = new URL('.', import.meta.url).pathname;
const out = `${here}out/`;
const ACT_NAMES = ['none', 'consume', 'approach', 'avoid', 'explore', 'rest', 'sleep', 'pick up', 'drop', 'strike', 'manipulate', 'give', 'take', 'touch', 'follow', 'attend', 'mate', 'signal'];
const KIND_NAMES = ['', 'deer', 'aurochs', 'wolf', 'cat'];
const CAUSES = ['', 'starvation', 'dehydration', 'hyperthermia', 'hypothermia', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poisoning', 'animal', 'blows'];
const DAYS = 48;

interface Bite {
  tick: number;
  kind: number;
  night: boolean;
  nearestM: number;
  alone: boolean;
  moving: boolean;
  act: number;
  company24h: number;
  signal24h: number;
  named24h: number;
  attend24h: number;
  everSignalled: boolean;
  // Added after the first results (not preregistered): lean mass and mobility at the bite.
  leanKg: number;
  mobility: number;
}

if (process.argv[2] === 'summary') summary();
else run(Number(process.argv[2] ?? 11), process.argv[3] ?? 'S');

function run(seed: number, cond: string): void {
  if (!['S', 'N'].includes(cond)) throw new Error(`no condition ${cond}`);
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const config = validateConfig(raw);
  const perDay = config.time.ticksPerDay;
  const window = Math.round((6 * perDay) / 24);

  const r = {
    seed,
    cond,
    alive48: 0,
    deaths48: [] as number[],
    animalDeaths: [] as Bite[],
    animalByTally: 0,
    attributedByBite: 0,
    nightTicks: 0,
    nightAlone: 0,
    dayTicks: 0,
    dayAlone: 0,
    goredAttacks: 0,
    counts: {} as Record<string, number>,
    ticksBeforeFirstSignal: 0,
    ticksAfterFirstSignal: 0,
    animalBeforeFirstSignal: 0,
    animalAfterFirstSignal: 0,
    perDay,
    // Added after the first results (not preregistered): founders alive at the end of each day.
    aliveByDay: [] as number[],
  };

  const founders = new Set<number>();
  const firstSignal = new Map<number, number>();
  // Last 24 hours, one byte a tick per body, by id: bit 1 company within 50 m, 2 a signal act, 4 named by one, 8 attending.
  const rings = new Map<number, Uint8Array>();
  const lastBite = new Map<number, Bite>();

  const observer = defineSystem({
    name: 'experiment.signalCost',
    create: (sim) => {
      const agents = sim.state.agents;
      let prevIds = new Set<number>();
      let prevTally: number[] | null = null;
      const tallyOf = () => Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!());
      return () => {
        const tick = sim.state.tick;
        const hw = agents.highWater;
        const tally = tallyOf();
        const alive = agents.alive.data;
        const ids = agents.id.data;
        // Who vanished since the last call died in the last tick, after world.animals.
        const nowIds = new Set<number>();
        for (let s = 0; s < hw; s++) if (alive[s] === 1) nowIds.add(ids[s]);
        if (prevTally !== null) {
          const delta = tally.map((v, i) => v - prevTally![i]);
          const gone = [...prevIds].filter((id) => !nowIds.has(id));
          const n = delta.reduce((a, b) => a + b, 0);
          const nAnimal = delta[DeathCause.ANIMAL];
          if (tick <= DAYS * perDay) r.animalByTally += nAnimal;
          for (const id of gone) {
            const b = lastBite.get(id);
            let animal = false;
            if (n === 1 && gone.length === 1) animal = nAnimal === 1;
            else if (nAnimal > 0 && b !== undefined && tick - b.tick <= window + 1) {
              animal = true;
              r.attributedByBite++;
            }
            if (animal && founders.has(id) && b !== undefined && tick <= DAYS * perDay) {
              r.animalDeaths.push(b);
              if (firstSignal.has(id)) r.animalAfterFirstSignal++;
              else r.animalBeforeFirstSignal++;
            }
            rings.delete(id);
            lastBite.delete(id);
          }
        }
        prevTally = tally;
        prevIds = nowIds;
        if (hw === 0 || tick >= DAYS * perDay) return;
        if (tick === 1) for (const id of nowIds) founders.add(id);

        const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
        const source = agents.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
        const ref = agents.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
        const x = agents.column<Float64Array>('x').data;
        const y = agents.column<Float64Array>('y').data;
        const lean = agents.column<Float64Array>(BODY_COLUMNS.leanKg.name).data;
        const moved = agents.column<Float64Array>(MOVED_TICK_COLUMN).data;
        const mobility = agents.hasColumn('mobility') ? agents.column<Float64Array>('mobility').data : null;
        const night = sunlight(config, tick) < ANIMAL_CONSTANTS.nightBelowSunlight;
        const at = tick % perDay;

        // Nearest other body of company's lean mass, and who is named by a signal act.
        const nearest = new Float64Array(hw).fill(Infinity);
        const named = new Uint8Array(hw);
        for (let s = 0; s < hw; s++) {
          if (alive[s] !== 1) continue;
          if (kind[s] === Act.SIGNAL) {
            const t = agents.slotOf(ref[s]);
            if (t >= 0) named[t] = 1;
          }
          for (let b = s + 1; b < hw; b++) {
            if (alive[b] !== 1) continue;
            const d = Math.hypot(x[b] - x[s], y[b] - y[s]);
            if (lean[b] >= ENCOUNTER.companyLeanKg && d < nearest[s]) nearest[s] = d;
            if (lean[s] >= ENCOUNTER.companyLeanKg && d < nearest[b]) nearest[b] = d;
          }
        }
        const slotOfId = new Map<number, number>();
        for (let s = 0; s < hw; s++) {
          if (alive[s] !== 1) continue;
          const id = ids[s];
          slotOfId.set(id, s);
          let ring = rings.get(id);
          if (ring === undefined) {
            ring = new Uint8Array(perDay);
            rings.set(id, ring);
          }
          const company = nearest[s] <= ENCOUNTER.catAloneM;
          const signalling = kind[s] === Act.SIGNAL;
          const attending = kind[s] === Act.ATTEND && source[s] === PerceptSource.AGENT;
          ring[at] = (company ? 1 : 0) | (signalling ? 2 : 0) | (named[s] ? 4 : 0) | (attending ? 8 : 0);
          if (signalling && !firstSignal.has(id)) firstSignal.set(id, tick);
          if (!founders.has(id) || tick === 0) continue;
          if (night) {
            r.nightTicks++;
            if (!company) r.nightAlone++;
          } else {
            r.dayTicks++;
            if (!company) r.dayAlone++;
          }
          if (firstSignal.has(id)) r.ticksAfterFirstSignal++;
          else r.ticksBeforeFirstSignal++;
        }

        // This tick's bites: the last one before a death is the one kept.
        const bites = bitesOf(sim.state);
        if (bites === null) return;
        const entry = new Float64Array(6);
        const seenThisTick = new Set<number>();
        for (let i = 0; i < bites.n; i++) {
          const id = bites.entry(i, entry);
          const animalKind = entry[5];
          const s = slotOfId.get(id);
          if (s === undefined) continue;
          if (seenThisTick.has(id)) continue;
          seenThisTick.add(id);
          if (animalKind === AnimalKind.AUROCHS) r.goredAttacks++;
          const ring = rings.get(id)!;
          let company24h = 0;
          let signal24h = 0;
          let named24h = 0;
          let attend24h = 0;
          for (let q = 0; q < perDay; q++) {
            if (ring[q] & 1) company24h++;
            if (ring[q] & 2) signal24h++;
            if (ring[q] & 4) named24h++;
            if (ring[q] & 8) attend24h++;
          }
          const aloneM = animalKind === AnimalKind.WOLF ? ENCOUNTER.wolfAloneM : ENCOUNTER.catAloneM;
          lastBite.set(id, {
            tick,
            kind: animalKind,
            night,
            nearestM: Number.isFinite(nearest[s]) ? Math.round(nearest[s]) : -1,
            alone: nearest[s] > aloneM,
            moving: moved[s] > ENCOUNTER.movingFromM,
            act: kind[s],
            company24h,
            signal24h,
            named24h,
            attend24h,
            everSignalled: firstSignal.has(id),
            leanKg: Math.round(lean[s] * 10) / 10,
            mobility: mobility === null ? -1 : Math.round(mobility[s] * 100) / 100,
          });
        }
      };
    },
  });

  let pipeline = SIM_PIPELINE.slice();
  if (cond === 'N') pipeline = pipeline.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { signals: false }) : s));
  pipeline.splice(pipeline.findIndex((s) => s.name === 'world.animals') + 1, 0, observer);
  const sim = createSim(config, pipeline);
  // One tick past day 48, so deaths in day 48's last tick are seen by the observer; counts are read at day 48.
  const agents = sim.state.agents;
  const living = () => {
    let n = 0;
    for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && agents.column<Uint8Array>('sex').data[s] !== Sex.NONE) n++;
    return n;
  };
  for (let day = 1; day <= DAYS; day++) {
    stepSim(sim, perDay);
    r.aliveByDay.push(living());
  }
  r.alive48 = living();
  r.deaths48 = Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!());
  const counts = sim.state.parts.find((p) => p.name === ANIMAL_PARTS.counts)!.readings!() as Float64Array;
  for (const name of ['catStrikesPerson', 'catLandsPerson', 'wolfAttacksPerson', 'holdsPerson', 'bitesToPersons', 'blowsByPersons'] as const) r.counts[name] = counts[ANIMAL_FIELDS[name]];
  stepSim(sim, 1);
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}${cond}-${seed}.json`, JSON.stringify(r));
  console.log(`${cond} seed ${seed}: alive d48 ${r.alive48}; animal deaths ${r.deaths48[DeathCause.ANIMAL]} (followed ${r.animalDeaths.length}, by bite ${r.attributedByBite}); night alone ${(r.nightAlone / r.nightTicks).toFixed(3)}`);
}

function summary(): void {
  const rows = readdirSync(out)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(`${out}${f}`, 'utf8')));
  const by = (c: string) => rows.filter((x) => x.cond === c).sort((a, b) => a.seed - b.seed);
  const S = by('S');
  const N = by('N');
  const seeds = S.map((x) => x.seed).filter((s) => N.some((n) => n.seed === s));
  const get = (rs: any[], seed: number) => rs.find((x) => x.seed === seed);
  const lines: string[] = [];
  const p = (s = '') => lines.push(s);
  const pct = (a: number, b: number) => (b > 0 ? `${((100 * a) / b).toFixed(1)}%` : '—');
  const sum = (a: number[]) => a.reduce((u, v) => u + v, 0);
  const animal = (x: any) => x.deaths48[DeathCause.ANIMAL] ?? 0;

  // Exact two-sided paired sign-flip test on per-seed differences.
  const signFlip = (d: number[]) => {
    const obs = Math.abs(sum(d));
    let hit = 0;
    const n = d.length;
    for (let m = 0; m < 1 << n; m++) {
      let t = 0;
      for (let i = 0; i < n; i++) t += m & (1 << i) ? -d[i] : d[i];
      if (Math.abs(t) >= obs - 1e-9) hit++;
    }
    return hit / (1 << n);
  };

  p(`# Side item 27: do signals cost founders' lives? Seeds ${seeds[0]}–${seeds[seeds.length - 1]}, ${DAYS} days, 100 founders`);
  p();
  p('Written by `cost.ts summary` from `out/`. S: signals as built; N: `{ signals: false }`.');
  p();
  p('## Founders alive at day 48 and deaths by animals in days 1–48, per seed');
  p();
  p('| seed | alive S | alive N | N − S | animals S | animals N |');
  p('|---|---|---|---|---|---|');
  for (const s of seeds) {
    const a = get(S, s);
    const b = get(N, s);
    p(`| ${s} | ${a.alive48} | ${b.alive48} | ${b.alive48 - a.alive48} | ${animal(a)} | ${animal(b)} |`);
  }
  const rule = (lo: number, hi: number) => {
    const ss = seeds.filter((s) => s >= lo && s <= hi);
    const aS = sum(ss.map((s) => get(S, s).alive48));
    const aN = sum(ss.map((s) => get(N, s).alive48));
    const below = ss.filter((s) => get(S, s).alive48 < get(N, s).alive48).length;
    const mS = sum(ss.map((s) => animal(get(S, s))));
    const mN = sum(ss.map((s) => animal(get(N, s))));
    const above = ss.filter((s) => animal(get(S, s)) > animal(get(N, s))).length;
    return { n: ss.length, aS, aN, below, mS, mN, above };
  };
  p();
  for (const [name, lo, hi] of [['seeds 11–18 (5.2)', 11, 18], ['seeds 19–26 (fresh)', 19, 26]] as const) {
    const q = rule(lo, hi);
    if (q.n === 0) continue;
    p(`- **${name}:** alive S ${q.aS} against N ${q.aN} (S ${pct(q.aN - q.aS, q.aN)} below N), S below N in ${q.below} of ${q.n}; animals S ${q.mS} against N ${q.mN}, S above N in ${q.above} of ${q.n}.`);
  }
  const fresh = rule(19, 26);
  if (fresh.n === 8) {
    const holds = fresh.aS <= 0.9 * fresh.aN && fresh.below >= 6;
    const holdsA = fresh.mS >= 1.1 * fresh.mN && fresh.above >= 6;
    p(`- **Rule part 1 (fresh seeds):** the alive gap ${holds ? 'holds' : 'does not hold'}; the animals gap ${holdsA ? 'holds' : 'does not hold'}.`);
  }
  const dAlive = seeds.map((s) => get(N, s).alive48 - get(S, s).alive48);
  const dAnimal = seeds.map((s) => animal(get(S, s)) - animal(get(N, s)));
  p(`- **Rule part 2 (all ${seeds.length} seeds, exact two-sided sign-flip):** alive N − S, sum ${sum(dAlive)}, p = ${signFlip(dAlive).toFixed(4)}; deaths by animals S − N, sum ${sum(dAnimal)}, p = ${signFlip(dAnimal).toFixed(4)}.`);
  p();
  p('## Deaths in days 1–48 by cause, all seeds');
  p();
  p('| cause | S | N |');
  p('|---|---|---|');
  for (let c = 1; c < CAUSES.length; c++) {
    const a = sum(S.map((x) => x.deaths48[c] ?? 0));
    const b = sum(N.map((x) => x.deaths48[c] ?? 0));
    if (a + b > 0) p(`| ${CAUSES[c]} | ${a} | ${b} |`);
  }
  p();
  p('## Each founder death by animals, followed back (all seeds)');
  p();
  const followed = (rs: any[]) => rs.flatMap((x) => x.animalDeaths as Bite[]);
  const fS = followed(S);
  const fN = followed(N);
  const tallyS = sum(S.map((x) => x.animalByTally));
  const tallyN = sum(N.map((x) => x.animalByTally));
  p(`Followed: S ${fS.length} of ${tallyS} deaths by animals in the tally (${sum(S.map((x) => x.attributedByBite))} by a bite, the rest exact); N ${fN.length} of ${tallyN} (${sum(N.map((x) => x.attributedByBite))} by a bite). The tally counts every body, founders or not.`);
  p();
  p('| at the last bite | S | N |');
  p('|---|---|---|');
  const share = (f: Bite[], test: (b: Bite) => boolean) => `${f.filter(test).length} (${pct(f.filter(test).length, f.length)})`;
  for (const k of [AnimalKind.CAT, AnimalKind.WOLF, AnimalKind.AUROCHS]) p(`| by a ${KIND_NAMES[k]} | ${share(fS, (b) => b.kind === k)} | ${share(fN, (b) => b.kind === k)} |`);
  p(`| at night | ${share(fS, (b) => b.night)} | ${share(fN, (b) => b.night)} |`);
  p(`| alone by the animal's rule | ${share(fS, (b) => b.alone)} | ${share(fN, (b) => b.alone)} |`);
  p(`| moving | ${share(fS, (b) => b.moving)} | ${share(fN, (b) => b.moving)} |`);
  const med = (v: number[]) => {
    if (v.length === 0) return '—';
    const w = v.slice().sort((a, b) => a - b);
    return String(w[Math.floor(w.length / 2)]);
  };
  p(`| nearest body of 20 kg lean, median m | ${med(fS.map((b) => b.nearestM))} | ${med(fN.map((b) => b.nearestM))} |`);
  p(`| had ever signalled | ${share(fS, (b) => b.everSignalled)} | — |`);
  p(`| signalled in the 24 h before | ${share(fS, (b) => b.signal24h > 0)} | — |`);
  p(`| named by a signal in the 24 h before | ${share(fS, (b) => b.named24h > 0)} | — |`);
  p(`| attended a person in the 24 h before | ${share(fS, (b) => b.attend24h > 0)} | ${share(fN, (b) => b.attend24h > 0)} |`);
  const hours = (f: Bite[], k: 'company24h' | 'signal24h' | 'named24h' | 'attend24h') => (f.length > 0 ? (sum(f.map((b) => b[k])) / f.length / (S[0].perDay / 24)).toFixed(2) : '—');
  p(`| hours with company within 50 m in the 24 h before, mean | ${hours(fS, 'company24h')} | ${hours(fN, 'company24h')} |`);
  p(`| hours in a signal act in the 24 h before, mean | ${hours(fS, 'signal24h')} | — |`);
  p();
  const acts = (f: Bite[]) =>
    ACT_NAMES.map((n, i) => [n, f.filter((b) => b.act === i).length] as [string, number])
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([n, v]) => `${n} ${v}`)
      .join(', ');
  p(`Acts at the last bite. S: ${acts(fS)}. N: ${acts(fN)}.`);
  p();
  const lame = (b: Bite) => b.mobility > 0 && b.mobility < ENCOUNTER.lameBelow;
  const small = (b: Bite) => b.leanKg < ENCOUNTER.wolfPreyLeanKg;
  for (const [name, f] of [['S', fS], ['N', fN]] as const) {
    const w = f.filter((b) => b.kind === AnimalKind.WOLF);
    const c = f.filter((b) => b.kind === AnimalKind.CAT);
    p(`Added after the results (not preregistered), ${name}: of ${w.length} killed by wolves, ${w.filter(small).length} under ${ENCOUNTER.wolfPreyLeanKg} kg lean and ${w.filter(lame).length} lame (mobility under ${ENCOUNTER.lameBelow}); median lean ${med(w.map((b) => b.leanKg))} kg. Of ${c.length} killed by cats, ${c.filter(small).length} under ${ENCOUNTER.wolfPreyLeanKg} kg lean, ${c.filter(lame).length} lame; median lean ${med(c.map((b) => b.leanKg))} kg.`);
    p();
  }
  if (S.every((x) => x.aliveByDay?.length === DAYS) && N.every((x) => x.aliveByDay?.length === DAYS)) {
    p('**Where the gap opens** (added after the results, not preregistered): founders alive at the end of the day, all seeds; and the seeds with S below N.');
    p();
    p('| day | S | N | N − S | seeds S below N | seeds S above N |');
    p('|---|---|---|---|---|---|');
    for (const d of [2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48]) {
      const a = sum(seeds.map((s) => get(S, s).aliveByDay[d - 1]));
      const b = sum(seeds.map((s) => get(N, s).aliveByDay[d - 1]));
      const lo = seeds.filter((s) => get(S, s).aliveByDay[d - 1] < get(N, s).aliveByDay[d - 1]).length;
      const hi = seeds.filter((s) => get(S, s).aliveByDay[d - 1] > get(N, s).aliveByDay[d - 1]).length;
      p(`| ${d} | ${a} | ${b} | ${b - a} | ${lo} | ${hi} |`);
    }
    p();
  }
  p('## Exposure, all living founder-ticks of days 1–48 (all seeds)');
  p();
  p('| | S | N |');
  p('|---|---|---|');
  const tot = (rs: any[], k: string) => sum(rs.map((x) => x[k]));
  p(`| night ticks alone (no body of 20 kg lean within 50 m) | ${pct(tot(S, 'nightAlone'), tot(S, 'nightTicks'))} of ${tot(S, 'nightTicks')} | ${pct(tot(N, 'nightAlone'), tot(N, 'nightTicks'))} of ${tot(N, 'nightTicks')} |`);
  p(`| day ticks alone | ${pct(tot(S, 'dayAlone'), tot(S, 'dayTicks'))} of ${tot(S, 'dayTicks')} | ${pct(tot(N, 'dayAlone'), tot(N, 'dayTicks'))} of ${tot(N, 'dayTicks')} |`);
  for (const k of ['catStrikesPerson', 'catLandsPerson', 'wolfAttacksPerson', 'holdsPerson', 'bitesToPersons', 'blowsByPersons']) p(`| ${k} (the animals' count) | ${sum(S.map((x) => x.counts[k]))} | ${sum(N.map((x) => x.counts[k]))} |`);
  p(`| ticks with an aurochs' goring | ${tot(S, 'goredAttacks')} | ${tot(N, 'goredAttacks')} |`);
  const nightDeaths = (rs: any[]) => rs.flatMap((x) => x.animalDeaths as Bite[]).filter((b) => b.night && b.kind === AnimalKind.CAT).length;
  p(`| cat deaths at night per 1,000 founder-nights alone (a night: 1 day of night ticks) | ${((1000 * nightDeaths(S)) / (tot(S, 'nightAlone') / S[0].perDay)).toFixed(2)} | ${((1000 * nightDeaths(N)) / (tot(N, 'nightAlone') / N[0].perDay)).toFixed(2)} |`);
  p();
  const bd = tot(S, 'ticksBeforeFirstSignal') / S[0].perDay;
  const ad = tot(S, 'ticksAfterFirstSignal') / S[0].perDay;
  p(`**Within S:** deaths by animals per 1,000 founder-days before a founder's first signal ${((1000 * tot(S, 'animalBeforeFirstSignal')) / bd).toFixed(2)} (${tot(S, 'animalBeforeFirstSignal')} in ${bd.toFixed(0)} days), after it ${((1000 * tot(S, 'animalAfterFirstSignal')) / ad).toFixed(2)} (${tot(S, 'animalAfterFirstSignal')} in ${ad.toFixed(0)} days).`);
  console.log(lines.join('\n'));
}
