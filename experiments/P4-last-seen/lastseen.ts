// 4.4l, where a person was last perceived, described in founders' lives (2026-12-25; preregistration.md written before
// this ran). A description: nothing social is claimed. One run of the real pipeline in the Hadza's temperatures (D-068),
// 100 founders in a 3 km disc, 48 days, with 4.4l as built (L) or with `lastSeen: false` (L0, §5.18.6).
//
//   node experiments/P4-last-seen/lastseen.ts <seed> [L|L0] [days=48]
//   node experiments/P4-last-seen/lastseen.ts summary      (reads out/, prints the markdown of logs/analysis.md)
//
// Writes experiments/P4-last-seen/out/<cond>-<seed>.json (not committed) and prints a line. At day 48: founders alive,
// deaths by cause, the acts' tallies (read also at days 10 and 24), and for each walk begun to a person's spot (seen by
// a read-only watcher after the mind; positions as the tick began kept by one before it): the distance to the spot,
// the hours since the person was last perceived, the chooser's separation as it chose and its bond to the person.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, ACT_TALLY_PART, Act, ActTally, PERSON_PLACE } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import { LEDGER, LEDGER_COLUMNS, bondAfter } from '../../src/sim/mind/ledger.ts';
import { Channel } from '../../src/sim/mind/interoception.ts';
import { BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const here = new URL('.', import.meta.url).pathname;
const out = `${here}out/`;
const CAUSES = ['', 'starvation', 'dehydration', 'hyperthermia', 'hypothermia', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poisoning', 'animal'];
const CONDS = ['L', 'L0'];
const KEYS = ['DECISIONS', 'PERSON_OFFERED', 'PERSON_GONE', 'PERSON_FOUND', 'PERSON_MISSED', 'PERSON_FAILED'] as const;

if (process.argv[2] === 'summary') {
  summary();
} else {
  run(Number(process.argv[2] ?? 11), process.argv[3] ?? 'L', Number(process.argv[4] ?? 48));
}

interface Walk {
  tick: number;
  distM: number;
  sinceH: number;
  sep: number;
  bond: number;
}

function run(seed: number, cond: string, DAYS: number): void {
  if (!CONDS.includes(cond)) throw new Error(`no condition ${cond}`);
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const config = validateConfig(raw);
  const perDay = config.time.ticksPerDay;
  const perHour = perDay / 24;

  // Read-only: positions as each tick began, and the walks to a person's spot begun in it.
  const walks: Walk[] = [];
  let x0 = new Float64Array(0);
  let y0 = new Float64Array(0);
  const before = defineSystem({
    name: 'experiment.positionsBefore',
    create: (sim) => () => {
      const a = sim.state.agents;
      if (x0.length < a.highWater) {
        x0 = new Float64Array(a.highWater * 2);
        y0 = new Float64Array(a.highWater * 2);
      }
      x0.set(a.column<Float64Array>('x').data.subarray(0, a.highWater));
      y0.set(a.column<Float64Array>('y').data.subarray(0, a.highWater));
    },
  });
  const after = defineSystem({
    name: 'experiment.walksBegun',
    create: (sim) => () => {
      const a = sim.state.agents;
      const tick = sim.state.tick;
      const kind = a.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      const src = a.column<Uint8Array>(ACT_COLUMNS.actSource.name).data;
      const start = a.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
      const ref = a.column<Float64Array>(ACT_COLUMNS.actRef.name).data;
      const gx = a.column<Float64Array>(ACT_COLUMNS.actX.name).data;
      const gy = a.column<Float64Array>(ACT_COLUMNS.actY.name).data;
      const drives = a.column<Float32Array>(ACT_COLUMNS.actDrives.name).data;
      const ids = a.column<Uint32Array>(LEDGER_COLUMNS.ledId.name).data;
      const seenAt = a.column<Uint32Array>(LEDGER_COLUMNS.ledSeenAt.name).data;
      const bond = a.column<Float32Array>(LEDGER_COLUMNS.ledBond.name).data;
      for (let s = 0; s < Math.min(a.highWater, x0.length); s++) {
        if (a.alive.data[s] !== 1 || kind[s] !== Act.APPROACH || src[s] !== PERSON_PLACE || start[s] !== tick) continue;
        let e = -1;
        for (let k = s * LEDGER.entries; k < (s + 1) * LEDGER.entries && e < 0; k++) if (ids[k] === ref[s]) e = k;
        walks.push({
          tick,
          distM: Math.hypot(gx[s] - x0[s], gy[s] - y0[s]),
          sinceH: e >= 0 ? (tick - seenAt[e]) / perHour : -1,
          sep: drives[s * 8 + Channel.SEPARATION],
          bond: e >= 0 ? bondAfter(bond[e], tick - seenAt[e], perDay) : 0,
        });
      }
    },
  });

  let pipeline = SIM_PIPELINE.slice();
  if (cond === 'L0') pipeline = pipeline.map((s) => (s.name === 'mind' ? mindSystem(createMemory, { lastSeen: false }) : s));
  const at = pipeline.findIndex((s) => s.name === 'mind');
  pipeline.splice(at + 1, 0, after);
  pipeline.splice(at, 0, before);
  const sim = createSim(config, pipeline);
  const agents = sim.state.agents;
  const tally = sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
  const r = {
    seed,
    cond,
    days: DAYS,
    alive48: 0,
    deaths48: [] as number[],
    tally: {} as Record<string, number>,
    byDay: {} as Record<string, Record<string, number>>,
    walks,
  };
  for (let day = 1; day <= DAYS; day++) {
    stepSim(sim, perDay);
    if (day === 10 || day === 24 || day === DAYS) r.byDay[day] = Object.fromEntries(KEYS.map((k) => [k, tally[ActTally[k]]]));
  }
  const alive = agents.alive.data;
  const sex = agents.column<Uint8Array>('sex').data;
  for (let s = 0; s < agents.highWater; s++) if (alive[s] === 1 && sex[s] !== Sex.NONE) r.alive48++;
  r.deaths48 = Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!());
  for (const [name, i] of Object.entries(ActTally)) if (name !== 'LENGTH' && i >= ActTally.SIGNAL_TICKS) r.tally[name] = tally[i];
  r.tally.DECISIONS = tally[ActTally.DECISIONS];
  r.tally.APPROACH_BEGUN = tally[ActTally.BEGUN + Act.APPROACH];
  r.tally.SIGNAL_BEGUN = tally[ActTally.BEGUN + Act.SIGNAL];
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}${cond}-${seed}.json`, JSON.stringify(r));
  const t = r.tally;
  console.log(
    `${cond} seed ${seed}: alive d48 ${r.alive48}; decisions ${t.DECISIONS}; spots offered ${t.PERSON_OFFERED}, gone ${t.PERSON_GONE}, ` +
      `found ${t.PERSON_FOUND}, missed ${t.PERSON_MISSED}, failed ${t.PERSON_FAILED}; signals begun ${t.SIGNAL_BEGUN}, decoded ${t.MESSAGES_DECODED}`,
  );
}

function summary(): void {
  const files = readdirSync(out).filter((f) => f.endsWith('.json'));
  const rows = files.map((f) => JSON.parse(readFileSync(`${out}${f}`, 'utf8')));
  const by = (c: string) => rows.filter((x) => x.cond === c).sort((a, b) => a.seed - b.seed);
  const L = by('L');
  const L0 = by('L0');
  const sum = (rs: any[], f: (x: any) => number) => rs.reduce((a, x) => a + f(x), 0);
  const lines: string[] = [];
  const p = (s = '') => lines.push(s);
  const pc = (x: number) => `${(100 * x).toFixed(1)}%`;
  const med = (xs: number[]) => {
    const s = xs.slice().sort((a, b) => a - b);
    return s.length === 0 ? NaN : s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  };
  p(`# 4.4l described: seeds ${L.map((x) => x.seed).join(', ')}, ${L[0]?.days} days, 100 founders`);
  p();
  p('Written by `lastseen.ts summary` from `out/`. L: 4.4l as built; L0: `{ lastSeen: false }`; T: 5.4 as built, from `../P5-transmission/logs/analysis.md` (the code before 4.4l).');
  p();
  p('## Founders alive at day 48');
  p();
  const T = [23, 13, 15, 15, 24, 11, 21, 19, 12, 15, 21, 12, 4, 16, 25, 18];
  p('| seed | L | L0 | T (5.4) |');
  p('|---|---|---|---|');
  let above = 0;
  let below = 0;
  const diffs: number[] = [];
  for (const x of L) {
    const y = L0.find((z) => z.seed === x.seed);
    const t = T[x.seed - 11];
    p(`| ${x.seed} | ${x.alive48} | ${y?.alive48 ?? '—'} | ${t ?? '—'} |`);
    if (y) {
      diffs.push(x.alive48 - y.alive48);
      if (x.alive48 > y.alive48) above++;
      if (x.alive48 < y.alive48) below++;
    }
  }
  const tl = sum(L, (x) => x.alive48);
  const t0 = sum(L0, (x) => x.alive48);
  p(`| **sum** | **${tl}** | **${t0}** | **${T.slice(0, L.length).reduce((a, b) => a + b, 0)}** |`);
  p();
  // Exact two-sided sign-flip test on the per-seed differences.
  const obs = Math.abs(diffs.reduce((a, b) => a + b, 0));
  let hits = 0;
  const n = diffs.length;
  for (let m = 0; m < 1 << n; m++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += m & (1 << i) ? -diffs[i] : diffs[i];
    if (Math.abs(s) >= obs) hits++;
  }
  p(`L against L0: ${t0 > 0 ? (((tl - t0) * 100) / t0).toFixed(1) : '—'}% (L above in ${above} seeds, below in ${below}); exact sign-flip p = ${(hits / (1 << n)).toFixed(3)}.`);
  p();
  p('## Deaths in days 1–48 by cause');
  p();
  p('| cause | L | L0 |');
  p('|---|---|---|');
  CAUSES.forEach((c, i) => {
    if (!c) return;
    const v = [L, L0].map((rs) => sum(rs, (x) => x.deaths48[i] ?? 0));
    if (v.some((k) => k > 0)) p(`| ${c} | ${v.join(' | ')} |`);
  });
  p();
  p('## Spots offered, walks begun and what they found (L; sums over seeds)');
  p();
  p('| days | decisions | spots offered | per decision | walks begun | per decision | found | missed | failed | found ÷ done |');
  p('|---|---|---|---|---|---|---|---|---|---|');
  const days = Object.keys(L[0].byDay).map(Number).sort((a, b) => a - b);
  let prev: Record<string, number> = Object.fromEntries(KEYS.map((k) => [k, 0]));
  let d0 = 1;
  for (const d of days) {
    const cur = Object.fromEntries(KEYS.map((k) => [k, sum(L, (x) => x.byDay[d][k])]));
    const dd = Object.fromEntries(KEYS.map((k) => [k, cur[k] - prev[k]]));
    const done = dd.PERSON_FOUND + dd.PERSON_MISSED;
    p(`| ${d0}–${d} | ${dd.DECISIONS} | ${dd.PERSON_OFFERED} | ${dd.PERSON_OFFERED / dd.DECISIONS > 0 ? (dd.PERSON_OFFERED / dd.DECISIONS).toFixed(2) : '0'} | ${dd.PERSON_GONE} | ${pc(dd.PERSON_GONE / dd.DECISIONS)} | ${dd.PERSON_FOUND} | ${dd.PERSON_MISSED} | ${dd.PERSON_FAILED} | ${done > 0 ? pc(dd.PERSON_FOUND / done) : '—'} |`);
    prev = cur;
    d0 = d + 1;
  }
  const tot = Object.fromEntries(KEYS.map((k) => [k, sum(L, (x) => x.tally[k])]));
  const done = tot.PERSON_FOUND + tot.PERSON_MISSED;
  p(`| **1–48** | ${tot.DECISIONS} | ${tot.PERSON_OFFERED} | ${(tot.PERSON_OFFERED / tot.DECISIONS).toFixed(2)} | ${tot.PERSON_GONE} | ${pc(tot.PERSON_GONE / tot.DECISIONS)} | ${tot.PERSON_FOUND} | ${tot.PERSON_MISSED} | ${tot.PERSON_FAILED} | ${done > 0 ? pc(tot.PERSON_FOUND / done) : '—'} |`);
  p();
  p('"Spots offered per decision" counts candidates (up to three a decision). L0 offers none: ' + `${sum(L0, (x) => x.tally.PERSON_OFFERED)} offered, ${sum(L0, (x) => x.tally.PERSON_GONE)} begun.`);
  p();
  const walks = L.flatMap((x) => x.walks as Walk[]);
  p('## Walks begun to a person\'s spot (L, all seeds)');
  p();
  if (walks.length > 0) {
    p(`- walks seen by the watcher: ${walks.length} (tally: ${tot.PERSON_GONE})`);
    p(`- distance to the spot, m: median ${med(walks.map((w) => w.distM)).toFixed(0)}, quartiles ${med(walks.filter((w) => w.distM <= med(walks.map((v) => v.distM))).map((w) => w.distM)).toFixed(0)}–${med(walks.filter((w) => w.distM >= med(walks.map((v) => v.distM))).map((w) => w.distM)).toFixed(0)}`);
    p(`- hours since the person was last perceived: median ${med(walks.map((w) => w.sinceH)).toFixed(1)}; within 6 h ${pc(walks.filter((w) => w.sinceH <= 6).length / walks.length)}`);
    p(`- the chooser's separation above 0 as it chose: ${pc(walks.filter((w) => w.sep > 0).length / walks.length)}; above 0.1: ${pc(walks.filter((w) => w.sep > 0.1).length / walks.length)}`);
    p(`- the chooser's bond to the person above 0.05: ${pc(walks.filter((w) => w.bond > 0.05).length / walks.length)}`);
    const perDay = defaultConfig(11).time.ticksPerDay;
    p(`- by days 1–10, 11–24, 25–48: ${[0, 10, 24].map((d, i) => walks.filter((w) => w.tick >= d * perDay && w.tick < [10, 24, 48][i] * perDay).length).join(', ')}`);
  } else p('No walk begun.');
  p();
  p('## Other tallies (sums over seeds)');
  p();
  p('| tally | L | L0 |');
  p('|---|---|---|');
  for (const k of ['APPROACH_BEGUN', 'SIGNAL_BEGUN', 'MESSAGES_DECODED', 'TOKENS_HEARD', 'HEARD_ENTERED']) p(`| ${k} | ${sum(L, (x) => x.tally[k] ?? 0)} | ${sum(L0, (x) => x.tally[k] ?? 0)} |`);
  console.log(lines.join('\n'));
}
