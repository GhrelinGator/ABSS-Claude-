// Side item 26, hides from carcasses, described in founders' lives (2026-12-25; preregistration.md written before this
// ran). A description: nothing social is claimed. One run of the real pipeline in the Hadza's temperatures (D-068),
// 100 founders in a 3 km disc, 48 days, with side item 26 as built (H) or with `hides: false` (H0, §2.15).
//
//   node experiments/P4-hides/hides.ts <seed> [H|H0] [days=48]
//   node experiments/P4-hides/hides.ts summary      (reads out/, prints the markdown of logs/analysis.md)
//
// Writes experiments/P4-hides/out/<cond>-<seed>.json (not committed) and prints a line. A read-only watcher after the
// mind counts, each tick: bodies that took meat from a carcass (their act's kg got rose), with and without a keen
// edge held; and every hide object (born, mass, ticks held by day and by night, 18:00–07:00, ticks alive). The skin on
// carcasses in the world, and within 3 km of the founders' centre, is read at days 10, 24 and 48.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, ACTS, ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { CLASS, CueKind, cue } from '../../src/sim/mind/cues.ts';
import { PerceptSource } from '../../src/sim/mind/perception.ts';
import { BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { CARCASS_HIDE_LAYER, CARCASS_LAYER } from '../../src/sim/world/animals.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { Material, OBJECT_STORE } from '../../src/sim/world/materials.ts';

const here = new URL('.', import.meta.url).pathname;
const out = `${here}out/`;
const CAUSES = ['', 'starvation', 'dehydration', 'hyperthermia', 'hypothermia', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poisoning', 'animal'];
const CONDS = ['H', 'H0'];

if (process.argv[2] === 'summary') {
  summary();
} else {
  run(Number(process.argv[2] ?? 11), process.argv[3] ?? 'H', Number(process.argv[4] ?? 48));
}

interface Hide {
  id: number;
  born: number;
  kg: number;
  heldDay: number;
  heldNight: number;
  holders: number[];
  last: number;
}

interface Skin {
  day: number;
  worldKg: number;
  worldCells: number;
  nearKg: number;
  nearCells: number;
  meatNearKg: number;
}

function run(seed: number, cond: string, DAYS: number): void {
  if (!CONDS.includes(cond)) throw new Error(`no condition ${cond}`);
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const config = validateConfig(raw);
  const perDay = config.time.ticksPerDay;
  const perHour = perDay / 24;
  const carcassCue = cue(CueKind.CLASS, CLASS.carcass);

  const hides = new Map<number, Hide>();
  // withSkin, edgedWithSkin: added after the first results (none cut though 26 ticks had an edge): the carcass's cell
  // held at least 0.1 kg of skin as the act ran (read after the mind, so an edge's cut has already taken it).
  const meat = { ticks: 0, edged: 0, byHand: 0, withSkin: 0, edgedWithSkin: 0 };
  let got = new Float64Array(0);
  let cx = NaN;
  let cy = NaN;
  const watcher = defineSystem({
    name: 'experiment.hidesWatch',
    create: (sim) => () => {
      const a = sim.state.agents;
      const tick = sim.state.tick;
      const hour = (tick % perDay) / perHour;
      const night = hour >= 18 || hour < 7;
      const objects = sim.state.store(OBJECT_STORE);
      const oid = objects.id.data;
      const material = objects.column<Uint8Array>('material').data;
      const holder = objects.column<Uint32Array>('holder').data;
      const mass = objects.column<Float32Array>('mass').data;
      const edge = objects.column<Float32Array>('edge').data;
      if (Number.isNaN(cx) && a.count > 0) {
        let sx = 0;
        let sy = 0;
        let n = 0;
        const x = a.column<Float64Array>('x').data;
        const y = a.column<Float64Array>('y').data;
        for (let s = 0; s < a.highWater; s++) if (a.alive.data[s] === 1) (sx += x[s]), (sy += y[s]), n++;
        cx = sx / n;
        cy = sy / n;
      }
      for (let o = 0; o < objects.highWater; o++) {
        if (objects.alive.data[o] !== 1 || material[o] !== Material.HIDE) continue;
        let h = hides.get(oid[o]);
        if (!h) {
          h = { id: oid[o], born: tick, kg: mass[o], heldDay: 0, heldNight: 0, holders: [], last: tick };
          hides.set(oid[o], h);
        }
        h.last = tick;
        if (holder[o] !== 0) {
          if (night) h.heldNight++;
          else h.heldDay++;
          if (!h.holders.includes(holder[o])) h.holders.push(holder[o]);
        }
      }
      // Bodies that took meat from a carcass this tick, with or without a keen edge held.
      const kind = a.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      const src = a.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
      const cueOf = a.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
      const gotOf = a.column<Float64Array>(ACT_COLUMNS.actGot.name).data;
      const start = a.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
      const held = a.column<Uint32Array>(ACT_COLUMNS.held.name).data;
      const ref = a.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
      const skin = sim.state.world.layer<Float32Array>(CARCASS_HIDE_LAYER);
      if (got.length < a.highWater) {
        const g = new Float64Array(a.highWater * 2);
        g.set(got);
        got = g;
      }
      for (let s = 0; s < a.highWater; s++) {
        if (a.alive.data[s] !== 1) continue;
        const onCarcass = (kind[s] === Act.CONSUME || kind[s] === Act.PICK_UP) && src[s] === PerceptSource.CELL && cueOf[s] === carcassCue;
        const before = start[s] === tick ? 0 : got[s];
        if (onCarcass && gotOf[s] > before + 1e-9) {
          meat.ticks++;
          let edged = false;
          for (let hd = 0; hd < ACTS.hands; hd++) {
            const o = objects.slotOf(held[s * ACTS.hands + hd]);
            if (o >= 0 && edge[o] >= ACTS.cuttingEdge) edged = true;
          }
          if (edged) meat.edged++;
          else meat.byHand++;
          const k = ref[s];
          if (k >= 0 && k < skin.length && skin[k] >= ACTS.leastHideKg) {
            meat.withSkin++;
            if (edged) meat.edgedWithSkin++;
          }
        }
        got[s] = gotOf[s];
      }
    },
  });

  let pipeline = SIM_PIPELINE.slice();
  if (cond === 'H0') pipeline = pipeline.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { hides: false }) : s));
  pipeline.splice(pipeline.findIndex((s) => s.name === 'mind') + 1, 0, watcher);
  const sim = createSim(config, pipeline);
  const agents = sim.state.agents;
  const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
  const W = config.world.widthCells;
  const cs = config.world.cellSizeM;
  const skinLayer = sim.state.world.layer<Float32Array>(CARCASS_HIDE_LAYER);
  const meatLayer = sim.state.world.layer<Float32Array>(CARCASS_LAYER);
  const skins: Skin[] = [];
  const r = {
    seed,
    cond,
    days: DAYS,
    alive48: 0,
    deaths48: [] as number[],
    tally: {} as Record<string, number>,
    meat,
    skins,
    hides: [] as Hide[],
  };
  for (let day = 1; day <= DAYS; day++) {
    stepSim(sim, perDay);
    if (day === 10 || day === 24 || day === DAYS) {
      const sk: Skin = { day, worldKg: 0, worldCells: 0, nearKg: 0, nearCells: 0, meatNearKg: 0 };
      for (let k = 0; k < skinLayer.length; k++) {
        const near = Math.hypot(((k % W) + 0.5) * cs - cx, (Math.floor(k / W) + 0.5) * cs - cy) <= 3000;
        if (near) sk.meatNearKg += meatLayer[k];
        if (!(skinLayer[k] > 0)) continue;
        sk.worldKg += skinLayer[k];
        if (skinLayer[k] >= ACTS.leastHideKg) sk.worldCells++;
        if (near) {
          sk.nearKg += skinLayer[k];
          if (skinLayer[k] >= ACTS.leastHideKg) sk.nearCells++;
        }
      }
      skins.push(sk);
    }
  }
  const alive = agents.alive.data;
  const sex = agents.column<Uint8Array>('sex').data;
  for (let s = 0; s < agents.highWater; s++) if (alive[s] === 1 && sex[s] !== Sex.NONE) r.alive48++;
  r.deaths48 = Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!());
  for (const k of ['HIDES_CUT', 'HIDE_KG', 'MEAT_KG', 'PORTIONS', 'DECISIONS'] as const) r.tally[k] = tally[ActTally[k]];
  r.tally.PICK_UP_DONE = tally[ActTally.DONE + Act.PICK_UP];
  r.hides = [...hides.values()];
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}${cond}-${seed}.json`, JSON.stringify(r));
  const s24 = skins.find((x) => x.day === 24);
  console.log(
    `${cond} seed ${seed}: alive d48 ${r.alive48}; meat ticks ${meat.ticks} (edged ${meat.edged}); meat kg ${r.tally.MEAT_KG.toFixed(1)}; ` +
      `hides cut ${r.tally.HIDES_CUT} (${r.tally.HIDE_KG.toFixed(1)} kg), held ${r.hides.filter((h) => h.holders.length > 0).length}; ` +
      `skin d24 world ${s24?.worldKg.toFixed(0)} kg in ${s24?.worldCells} cells, near ${s24?.nearKg.toFixed(1)} kg in ${s24?.nearCells}`,
  );
}

function summary(): void {
  const files = readdirSync(out).filter((f) => f.endsWith('.json'));
  const rows = files.map((f) => JSON.parse(readFileSync(`${out}${f}`, 'utf8')));
  const by = (c: string) => rows.filter((x) => x.cond === c).sort((a, b) => a.seed - b.seed);
  const H = by('H');
  const H0 = by('H0');
  const sum = (rs: any[], f: (x: any) => number) => rs.reduce((a, x) => a + f(x), 0);
  const lines: string[] = [];
  const p = (s = '') => lines.push(s);
  const perHour = defaultConfig(11).time.ticksPerDay / 24;
  p(`# Side item 26 described: seeds ${H.map((x) => x.seed).join(', ')}, ${H[0]?.days} days, 100 founders`);
  p();
  p('Written by `hides.ts summary` from `out/`. H: side item 26 as built; H0: `{ hides: false }`; L: 4.4l as built, from `../P4-last-seen/logs/analysis.md` (the code before side item 26).');
  p();
  p('## Founders alive at day 48');
  p();
  const L = [21, 15, 13, 15, 24, 18, 17, 16, 12, 12, 16, 17, 11, 14, 15, 21];
  p('| seed | H | H0 | L (4.4l) |');
  p('|---|---|---|---|');
  const diffs: number[] = [];
  let above = 0;
  let below = 0;
  for (const x of H) {
    const y = H0.find((z) => z.seed === x.seed);
    p(`| ${x.seed} | ${x.alive48} | ${y?.alive48 ?? '—'} | ${L[x.seed - 11] ?? '—'} |`);
    if (y) {
      diffs.push(x.alive48 - y.alive48);
      if (x.alive48 > y.alive48) above++;
      if (x.alive48 < y.alive48) below++;
    }
  }
  const th = sum(H, (x) => x.alive48);
  const t0 = sum(H0, (x) => x.alive48);
  p(`| **sum** | **${th}** | **${t0}** | **${L.slice(0, H.length).reduce((a, b) => a + b, 0)}** |`);
  p();
  const obs = Math.abs(diffs.reduce((a, b) => a + b, 0));
  let hits = 0;
  const n = diffs.length;
  for (let m = 0; m < 1 << n; m++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += m & (1 << i) ? -diffs[i] : diffs[i];
    if (Math.abs(s) >= obs) hits++;
  }
  p(`H against H0: ${th - t0} (H above in ${above} seeds, below in ${below}); exact sign-flip p = ${n > 0 ? (hits / (1 << n)).toFixed(3) : '—'}.`);
  p();
  p('## Deaths in days 1–48 by cause');
  p();
  p('| cause | H | H0 |');
  p('|---|---|---|');
  CAUSES.forEach((c, i) => {
    if (!c) return;
    const v = [H, H0].map((rs) => sum(rs, (x) => x.deaths48[i] ?? 0));
    if (v.some((k) => k > 0)) p(`| ${c} | ${v.join(' | ')} |`);
  });
  p();
  p('## Meat taken from carcasses, and skin on them (sums over seeds)');
  p();
  p('| | H | H0 |');
  p('|---|---|---|');
  p(`| ticks a body took meat from a carcass | ${sum(H, (x) => x.meat.ticks)} | ${sum(H0, (x) => x.meat.ticks)} |`);
  p(`| … with a keen edge held | ${sum(H, (x) => x.meat.edged)} | ${sum(H0, (x) => x.meat.edged)} |`);
  p(`| … by hand | ${sum(H, (x) => x.meat.byHand)} | ${sum(H0, (x) => x.meat.byHand)} |`);
  p(`| … at a carcass whose cell held 0.1 kg of skin or more (added after the first results) | ${sum(H, (x) => x.meat.withSkin ?? 0)} | ${sum(H0, (x) => x.meat.withSkin ?? 0)} |`);
  p(`| … of them with a keen edge held (added after) | ${sum(H, (x) => x.meat.edgedWithSkin ?? 0)} | ${sum(H0, (x) => x.meat.edgedWithSkin ?? 0)} |`);
  p(`| meat eaten, kg (\`MEAT_KG\`) | ${sum(H, (x) => x.tally.MEAT_KG).toFixed(1)} | ${sum(H0, (x) => x.tally.MEAT_KG).toFixed(1)} |`);
  p(`| hides cut (\`HIDES_CUT\`) | ${sum(H, (x) => x.tally.HIDES_CUT)} | ${sum(H0, (x) => x.tally.HIDES_CUT)} |`);
  p(`| their kg (\`HIDE_KG\`) | ${sum(H, (x) => x.tally.HIDE_KG).toFixed(1)} | ${sum(H0, (x) => x.tally.HIDE_KG).toFixed(1)} |`);
  for (const d of [10, 24, 48]) {
    const sk = (rs: any[], f: (s: Skin) => number) => sum(rs, (x) => f(x.skins.find((s: Skin) => s.day === d) ?? { day: d, worldKg: 0, worldCells: 0, nearKg: 0, nearCells: 0, meatNearKg: 0 }));
    p(`| day ${d}: skin on carcasses, whole map, kg (cells with 0.1 kg or more) | ${sk(H, (s) => s.worldKg).toFixed(0)} (${sk(H, (s) => s.worldCells)}) | ${sk(H0, (s) => s.worldKg).toFixed(0)} (${sk(H0, (s) => s.worldCells)}) |`);
    p(`| day ${d}: within 3 km of the founders' centre, kg (cells); carcass meat there, kg | ${sk(H, (s) => s.nearKg).toFixed(1)} (${sk(H, (s) => s.nearCells)}); ${sk(H, (s) => s.meatNearKg).toFixed(0)} | ${sk(H0, (s) => s.nearKg).toFixed(1)} (${sk(H0, (s) => s.nearCells)}); ${sk(H0, (s) => s.meatNearKg).toFixed(0)} |`);
  }
  p();
  p('## Each hide cut (H)');
  p();
  const all = H.flatMap((x) => (x.hides as Hide[]).map((h) => ({ ...h, seed: x.seed })));
  if (all.length === 0) p('No hide was cut on any seed.');
  else {
    p('| seed | day cut | kg | holders | hours held by day | by night | days it lay in the world |');
    p('|---|---|---|---|---|---|---|');
    for (const h of all) {
      p(`| ${h.seed} | ${(h.born / (24 * perHour)).toFixed(1)} | ${h.kg.toFixed(2)} | ${h.holders.length} | ${(h.heldDay / perHour).toFixed(1)} | ${(h.heldNight / perHour).toFixed(1)} | ${((h.last - h.born + 1) / (24 * perHour)).toFixed(1)} |`);
    }
  }
  console.log(lines.join('\n'));
}
