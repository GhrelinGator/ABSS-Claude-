// Step 4.6d: reads warm.ts's JSON (out/village-<seed>.json, out/kept-<seed>.json) as preregistration.md says, and writes
// logs/analysis.md. Pooled over the valleys or seeds present; per valley where a sign over valleys is wanted.
//
//   node experiments/P4-warmth/analyse.ts [dir=experiments/P4-warmth/out] [ladder=experiments/P4-ladder/out]

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const dir = process.argv[2] ?? 'experiments/P4-warmth/out';
const ladderDir = process.argv[3] ?? 'experiments/P4-ladder/out';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const villages: Any[] = files.filter((f) => f.startsWith('village-')).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const kept: Any[] = files.filter((f) => f.startsWith('kept-')).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const RUNGS = ['whole', 'warmth-0'];
const CAUSES = ['?', 'starvation', 'dehydration', 'heat', 'cold', 'shock', 'infection', 'lightning', 'old age', 'congenital', 'poison', 'animals', 'blows'];
const COLD_CAUSE = 4;
const CH = ['hunger', 'thirst', 'cold', 'heat', 'pain', 'fatigue', 'mating', 'separation'];

const L: string[] = [];
const p = (s = '') => L.push(s);
const f = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '–');
const pc = (v: number, d = 0) => (Number.isFinite(v) ? `${(100 * v).toFixed(d)}%` : '–');
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const isNightHour = (h: number) => h >= 19 || h < 6;

/** A pooled aggregate: sum of `agg` arrays of the same shape. */
const pool = (runs: Any[], part: string): { fields: string[]; dims: number[]; agg: number[] } | null => {
  const xs = runs.map((r) => r[part]).filter(Boolean);
  if (!xs.length) return null;
  const agg = new Array(xs[0].agg.length).fill(0);
  for (const x of xs) for (let i = 0; i < agg.length; i++) agg[i] += x.agg[i];
  return { fields: xs[0].fields, dims: xs[0].dims, agg };
};
/** Value of field `k` at index `ix` of the dims. */
const at = (a: { fields: string[]; dims: number[]; agg: number[] }, ix: number[], k: string) => {
  let o = 0;
  for (let d = 0; d < a.dims.length; d++) o = o * a.dims[d] + ix[d];
  return a.agg[o * a.fields.length + a.fields.indexOf(k)];
};
const rungsOf = (name: string) => villages.map((v) => v[name]).filter(Boolean);
/**
 * Every death a run's instrument recorded. In the villages of 4.6d the instrument took its copy of the death tally
 * before the saved valley was loaded, so the first death of each run was filed under the last cause the raising
 * years had counted (found in 4.6d-read, D-154). The year log reads the same tally rightly: where the two disagree,
 * the first death takes the cause the instrument is short of.
 */
let mended = 0;
const deathsOf = (runs: Any[]) =>
  runs.flatMap((r) => {
    const n = r.deathFields.length;
    const out: Record<string, number>[] = [];
    for (let i = 0; i < r.deaths.length; i += n) out.push(Object.fromEntries(r.deathFields.map((k: string, j: number) => [k, r.deaths[i + j]])));
    if (r.years && out.length > 0) {
      const logged = new Array(CAUSES.length).fill(0);
      for (const y of r.years) for (let c = 0; c < CAUSES.length; c++) logged[c] += y.deaths[c] ?? 0;
      const first = out.reduce((a, d) => (d.tick < a.tick ? d : a), out[0]);
      const counted = (c: number) => out.filter((d) => d.cause === c).length;
      if (counted(first.cause) > logged[first.cause]) {
        const short = logged.findIndex((x, c) => c > 0 && x > counted(c));
        if (short > 0) {
          first.cause = short;
          mended++;
        }
      }
      for (let c = 1; c < CAUSES.length; c++) if (counted(c) !== logged[c]) throw new Error(`deaths by ${CAUSES[c]}: ${counted(c)} recorded, ${logged[c]} in the year log`);
    }
    return out;
  });

p('# 4.6d: what keeps a villager warm? — analysis');
p();
p(`Made by \`analyse.ts\` from \`warm.ts\`'s JSON: valleys ${villages.map((v) => v.seed).join(', ') || 'none'}; kept world seeds ${kept.map((k) => k.seed).join(', ') || 'none'}. Read \`preregistration.md\` first.`);
p();

// ---- 0. Checks
p('## 0. Checks');
p();
p('| run | hash | the ladder\'s | equal | choices recomputed | acts checked | seconds |');
p('|---|---|---|---|---|---|---|');
for (const v of villages) {
  const lp = `${ladderDir}/${v.seed}.json`;
  const lad = existsSync(lp) ? JSON.parse(readFileSync(lp, 'utf8')) : null;
  for (const r of RUNGS) {
    const x = v[r];
    const theirs = lad?.rungs?.[r]?.hash ?? '–';
    p(`| valley ${v.seed} ${r} | ${x.hash} | ${theirs} | ${theirs === '–' ? '–' : theirs === x.hash ? 'yes' : '**no**'} | ${x.check.choices} | ${x.check.acts} | ${v.seconds} |`);
  }
}
for (const k of kept) p(`| kept ${k.seed} | ${k.hash} | (= bare, checked in the run) | yes | ${k.check.choices} | ${k.check.acts} | ${k.seconds} |`);
p();

// ---- 1. Deaths
p('## 1. Who dies of cold');
p();
p('| | ' + RUNGS.join(' | ') + ' | kept world |');
p('|---|' + RUNGS.map(() => '---').join('|') + '|---|');
const deathRows: Record<string, Record<string, number>[]> = Object.fromEntries([...RUNGS.map((r) => [r, deathsOf(rungsOf(r))]), ['kept', deathsOf(kept)]]);
const keys = [...RUNGS, 'kept'];
for (let c = 1; c < CAUSES.length; c++) {
  const ns = keys.map((k) => deathRows[k].filter((d) => d.cause === c).length);
  if (sum(ns) > 0) p(`| ${CAUSES[c]} | ${ns.join(' | ')} |`);
}
p(`| all | ${keys.map((k) => deathRows[k].length).join(' | ')} |`);
p();
p(`The first death of ${mended} village runs was filed by the instrument under a cause the raising years had counted, and is mended from the year log (D-154); every count above equals the year log's.`);
p();
// The cooler half of the year: the four eighths with the lowest mean air at sleepers by night in warmth-0.
const air0 = pool(rungsOf('warmth-0'), 'air');
const partAir: number[] = [];
if (air0) {
  for (let part = 0; part < 8; part++) {
    let n = 0;
    let a = 0;
    for (let h = 0; h < 24; h++) {
      if (!isNightHour(h)) continue;
      n += at(air0, [part, h], 'n');
      a += at(air0, [part, h], 'air');
    }
    partAir.push(n > 0 ? a / n : NaN);
  }
}
const cooler = new Set([...partAir.keys()].sort((a, b) => partAir[a] - partAir[b]).slice(0, 4));
const partOfDay = (d: number) => Math.floor((d * 8) / 48);
for (const k of keys) {
  const cold = deathRows[k].filter((d) => d.cause === COLD_CAUSE);
  if (!cold.length) continue;
  const young = cold.filter((d) => d.age < 2.5);
  const older = cold.filter((d) => d.age >= 2.5);
  p(`**${k}: ${cold.length} dead of cold.** Under 1: ${cold.filter((d) => d.age < 1).length}; 1–2.5: ${cold.filter((d) => d.age >= 1 && d.age < 2.5).length}; 2.5–15: ${cold.filter((d) => d.age >= 2.5 && d.age < 15).length}; 15 and over: ${cold.filter((d) => d.age >= 15).length} (under 2.5: ${pc(young.length / cold.length)}).`);
  p(`- Between 19:00 and 07:00: ${pc(cold.filter((d) => d.hour >= 19 || d.hour < 7).length / cold.length)}; by hour: ${Array.from({ length: 24 }, (_, h) => cold.filter((d) => d.hour === h).length).join(' ')} (0 to 23 h).`);
  p(`- In the cooler half of the year (eighths ${[...cooler].sort().join(', ')} by night air at sleepers): ${pc(cold.filter((d) => cooler.has(partOfDay(d.dayOfYear))).length / cold.length)}; by eighth: ${Array.from({ length: 8 }, (_, q) => cold.filter((d) => partOfDay(d.dayOfYear) === q).length).join(' ')}.`);
  p(`- Asleep at death: ${pc(cold.filter((d) => d.asleep === 1).length / cold.length)}; median air ${f(median(cold.map((d) => d.airC)), 1)} °C, radiant ${f(median(cold.map((d) => d.radiantC)), 1)}, wind ${f(median(cold.map((d) => d.windMs)), 1)} m/s; rain over 0: ${pc(cold.filter((d) => d.rainMmH > 0).length / cold.length)}; median distance from home ${f(median(cold.map((d) => d.homeM)), 0)} m.`);
  if (young.length) {
    p(`- Under 2.5 (${young.length}): mother alive ${pc(young.filter((d) => d.motherAlive === 1).length / young.length)}, within 1 m of her ${pc(young.filter((d) => d.motherM >= 0 && d.motherM <= 1).length / young.length)}; contact over the 6 hours before, mean share ${f(sum(young.map((d) => Math.max(0, d.contactMean6h))) / young.length, 3)}, never in contact ${pc(young.filter((d) => d.contactAny6h <= 0).length / young.length)}; median lean ${f(median(young.map((d) => d.leanKg)), 1)} kg, fat ${f(median(young.map((d) => d.fatKg)), 2)} kg; median age ${f(median(young.map((d) => d.age)), 2)} years.`);
  }
  if (older.length) {
    p(`- 2.5 and over (${older.length}): no contact in the 6 hours before ${pc(older.filter((d) => d.contactAny6h <= 0).length / older.length)}; median nearest person ${f(median(older.map((d) => d.nearestM)), 0)} m; median fat ${f(median(older.map((d) => d.fatKg)), 2)} kg, lean ${f(median(older.map((d) => d.leanKg)), 1)} kg; median age ${f(median(older.map((d) => d.age)), 1)}.`);
  }
  p();
}
if (partAir.length) p(`Mean night air at sleepers in \`warmth-0\` by eighth of the year: ${partAir.map((a) => f(a, 1)).join(', ')} °C.`);
p();

// ---- 2. Contact by night
p('## 2. Hours of contact by night (19:00–06:00)');
p();
p('| | group | night ticks | in contact | of them asleep | asleep, all | cold, mean |');
p('|---|---|---|---|---|---|---|');
const contactByNight = (a: ReturnType<typeof pool>, g: number) => {
  let ticks = 0;
  let touching = 0;
  let asleep = 0;
  let asleepTouching = 0;
  let cold = 0;
  for (let h = 0; h < 24; h++) {
    if (!isNightHour(h)) continue;
    for (let c = 0; c < 4; c++) {
      const t = at(a!, [g, h, c], 'ticks');
      ticks += t;
      asleep += at(a!, [g, h, c], 'asleep');
      cold += at(a!, [g, h, c], 'cold');
      if (c > 0) {
        touching += t;
        asleepTouching += at(a!, [g, h, c], 'asleep');
      }
    }
  }
  return { ticks, touching: touching / ticks, asleepTouching: asleepTouching / Math.max(1, touching), asleep: asleep / ticks, cold: cold / ticks };
};
const settings: [string, Any[]][] = [...RUNGS.map((r): [string, Any[]] => [r, rungsOf(r)]), ['kept', kept]];
for (const [name, runs] of settings) {
  const a = pool(runs, 'tick');
  if (!a) continue;
  for (let g = 0; g < 4; g++) {
    const c = contactByNight(a, g);
    if (c.ticks === 0) continue;
    p(`| ${name} | ${['<1', '1–2.5', '2.5–15', '15+'][g]} | ${c.ticks} | ${pc(c.touching, 1)} | ${pc(c.asleepTouching)} | ${pc(c.asleep)} | ${f(c.cold, 3)} |`);
  }
}
p();
p('Persons 2.5 and over, share of night ticks in contact, per valley (`whole` → `warmth-0`): ' +
  villages.map((v) => {
    const one = (r: string) => {
      const a = { ...v[r].tick };
      const x = [2, 3].map((g) => contactByNight(a, g)).filter((y) => y.ticks > 0);
      return sum(x.map((y) => y.touching * y.ticks)) / sum(x.map((y) => y.ticks));
    };
    return `${v.seed} ${pc(one('whole'), 1)} → ${pc(one('warmth-0'), 1)}`;
  }).join('; ') + '.');
p();

// ---- 3. Contact and the cold felt, sleepers at night
p('## 3. Does contact lower the cold felt? Sleepers by night');
p();
p('The mean cold drive of sleepers with contact less that of sleepers without, hour by hour (19:00–06:00), weighted by the sleeper-ticks with contact; and the shivering kcal a sleeper-hour.');
p();
p('| | group | with a small body | with one | with two or more | kcal an hour saved with one | sleeper-ticks with one |');
p('|---|---|---|---|---|---|---|');
const diff = (a: ReturnType<typeof pool>, g: number, c: number, field: string) => {
  let w = 0;
  let d = 0;
  for (let h = 0; h < 24; h++) {
    if (!isNightHour(h)) continue;
    const n0 = at(a!, [g, h, 0], 'asleep');
    const n1 = at(a!, [g, h, c], 'asleep');
    if (n0 < 1 || n1 < 1) continue;
    d += n1 * (at(a!, [g, h, c], field) / n1 - at(a!, [g, h, 0], field) / n0);
    w += n1;
  }
  return { d: w > 0 ? d / w : NaN, w };
};
const perHour = (runs: Any[]) => (runs[0]?.perDay ?? 144) / 24;
for (const [name, runs] of settings) {
  const a = pool(runs, 'tick');
  if (!a || !a.fields.includes('coldAsleep')) continue;
  for (let g = 0; g < 4; g++) {
    const s = diff(a, g, 1, 'coldAsleep');
    const o = diff(a, g, 2, 'coldAsleep');
    const t = diff(a, g, 3, 'coldAsleep');
    const k = diff(a, g, 2, 'shiverKcalAsleep');
    if (o.w === 0 && t.w === 0 && s.w === 0) continue;
    p(`| ${name} | ${['<1', '1–2.5', '2.5–15', '15+'][g]} | ${f(s.d, 3)} | ${f(o.d, 3)} | ${f(t.d, 3)} | ${f(-k.d * perHour(runs), 1)} | ${o.w} |`);
  }
}
p();
p('Prediction 4 per valley (`warmth-0`, 15 and over, with one against none): ' +
  villages.map((v) => `${v.seed} ${f(diff(v['warmth-0'].tick, 3, 2, 'coldAsleep').d, 3)}`).join('; ') + '.');
p();

// ---- 4. What minds expect of lying by someone
p('## 4. What minds expect of lying down by someone');
p();
p('Sleeps (and rests) drawn, by contact as they began: what the act was predicted to bring to cold, what the keys of the persons within 0.5 m hold for that act on cold (a mean over persons whose key exists), the nearest person in sight\'s, the self key\'s; then what the act brought to cold by its end (as memory sees it), its length, and the mean cold over the 6 hours from its start.');
p();
p('| | group | act | night | contact | n | cold at start | predicted | persons\' keys (keys a sleep) | nearest\'s key | self key | brought by its end | hours | contact during | cold over 6 h |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [name, runs] of settings) {
  const a = pool(runs, 'rest');
  if (!a) continue;
  for (let g = 0; g < 4; g++) {
    for (const act of [1, 0]) {
      for (const night of [1, 0]) {
        for (let c = 0; c < 4; c++) {
          const v = (k: string) => at(a, [g, night, c, act], k);
          const n = v('n');
          if (n < 20) continue;
          p(`| ${name} | ${['<1', '1–2.5', '2.5–15', '15+'][g]} | ${act ? 'sleep' : 'rest'} | ${night ? 'night' : 'day'} | ${['none', 'small', 'one', 'two+'][c]} | ${n} | ${f(v('coldStart') / n, 3)} | ${f(v('predCold') / n, 3)} | ${f(v('personKey') / v('personKeyN'), 3)} (${f(v('personKeyN') / n, 2)}) | ${f(v('nearKey') / v('nearKeyN'), 3)} | ${f(v('selfKey') / v('selfKeyN'), 3)} | ${f(v('actCold') / v('outN'), 3)} | ${f(v('actTicks') / v('outN') / perHour(runs), 1)} | ${f(v('actContact') / v('outN'), 3)} | ${f(v('sixColdMean') / v('sixN'), 3)} |`);
        }
      }
    }
  }
}
p();

// ---- 5. Walks toward a person, and what beats them
p('## 5. Walks toward a person: predicted and brought');
p();
p('Each drive: predicted change → change by the act\'s end (as memory sees it) → change over 6 hours from its start. Contact: share of the 6 hours in contact; at the act\'s end.');
p();
for (const [name, runs] of settings) {
  const a = pool(runs, 'walk');
  const lost = pool(runs, 'lost');
  const ch = pool(runs, 'choice');
  if (!a || !lost || !ch) continue;
  for (let g = 2; g < 4; g++) {
    for (const night of [1, 0]) {
      const choices = at(ch, [g, night], 'choices');
      const withWalk = at(ch, [g, night], 'withWalk');
      if (withWalk < 50) continue;
      p(`**${name}, ${['<1', '1–2.5', '2.5–15', '15+'][g]}, ${night ? 'night' : 'day'}:** ${choices} choices, ${pc(withWalk / choices)} hold a walk toward a person; walks take ${pc(at(ch, [g, night], 'pWalk') / withWalk, 1)} of the softmax there and are drawn ${pc(at(ch, [g, night], 'drawnWalk') / withWalk, 1)}.`);
      p();
      p('| | n | ' + CH.join(' | ') + ' | contact over 6 h | at its end | died within 6 h |');
      p('|---|---|' + CH.map(() => '---').join('|') + '|---|---|---|');
      for (let k = 0; k < 3; k++) {
        const v = (x: string) => at(a, [g, night, k], x);
        const n = v('n');
        if (n < 10) continue;
        const cells = CH.map((_, c) => `${f(v(`pred${c}`) / n, 3)} → ${f(v(`act${c}`) / v('outN'), 3)} → ${f(v(`six${c}`) / v('sixN'), 3)}`);
        p(`| ${['approach', 'follow', 'touch'][k]} | ${n} | ${cells.join(' | ')} | ${pc(v('sixContact') / v('sixN'))} | ${pc(v('endContact') / v('outN'))} | ${v('sixDied')} |`);
      }
      for (let wn = 0; wn < 5; wn++) {
        const v = (x: string) => at(lost, [g, night, wn], x);
        const n = v('n');
        if (n < 10) continue;
        const cells = CH.map((_, c) => `${f(v(`win${c}`) / n, 3)} (walk ${f(v(`walk${c}`) / n, 3)}) → ${f(v(`six${c}`) / v('sixN'), 3)}`);
        p(`| beaten by ${['sleep/rest', 'consume', 'on persons', 'objects', 'other'][wn]} | ${n} | ${cells.join(' | ')} | ${pc(v('sixContact') / v('sixN'))} | – | ${v('sixDied')} |`);
      }
      p();
    }
  }
}

// ---- 6. Night air at sleepers
p('## 6. Night air at sleepers in `warmth-0`, by eighth of the year');
p();
p('For running `worth.ts` on the villages\' own nights. Means at sleepers, 19:00–06:00.');
p();
if (air0) {
  p('| eighth | sleeper-ticks | air °C | radiant °C | wind m/s | rain mm/h |');
  p('|---|---|---|---|---|---|');
  for (let part = 0; part < 8; part++) {
    let n = 0;
    const s = { air: 0, radiant: 0, wind: 0, rain: 0 };
    for (let h = 0; h < 24; h++) {
      if (!isNightHour(h)) continue;
      n += at(air0, [part, h], 'n');
      for (const k of Object.keys(s) as (keyof typeof s)[]) s[k] += at(air0, [part, h], k);
    }
    p(`| ${part} | ${n} | ${f(s.air / n, 1)} | ${f(s.radiant / n, 1)} | ${f(s.wind / n, 2)} | ${f(s.rain / n, 2)} |`);
  }
}
p();

writeFileSync('experiments/P4-warmth/logs/analysis.md', L.join('\n') + '\n');
console.log(`wrote experiments/P4-warmth/logs/analysis.md (${L.length} lines)`);
