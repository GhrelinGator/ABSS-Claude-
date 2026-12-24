// 4.4g: the preregistered comparisons of persist.ts's runs, the fat spread on against off (preregistration.md, measures
// 1, 2 and 5, and the check of founding fat). Copied from experiments/P4-need-learning/compare.ts (4.4f), left as it was.
//
//   node experiments/P4-founder-fat/compare.ts <on directory> <off directory>
//
// Each directory holds persist.ts's A-<seed>.json for seeds 11–18 (240 days), written with ABSS_OUT (and, for off,
// ABSS_FAT_SPREAD=off). Prints markdown: founders alive at days 48, 96 and 240 by seed and pooled, the verdict of
// measure 1, eaten ÷ spent by ten-day windows (Σ kcal in ÷ Σ kcal out over the founder-days of founders alive that
// day, seeds pooled) with women and men apart, deaths by cause, founding fat by sex, and alive at day 48 by thirds of
// founding fat within each sex. Measure 3 (daughters) is analyse.ts's, run on each directory.

import { readFileSync, readdirSync } from 'node:fs';

type Founder = { sex: string; dials: number[]; fatKg: number; age: number; x: number; y: number; deathTick: number; cause: string; days: number[][] };
type Run = { seed: number; cond: string; days: number; perDay: number; row: string[]; dialNames: string[]; aliveByDay: number[]; founders: Founder[]; needGain?: string; fatSpread?: string };

function load(dir: string): Run[] {
  return readdirSync(dir)
    .filter((f) => /^A-\d+\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Run)
    .filter((r) => r.days === 240)
    .sort((a, b) => a.seed - b.seed);
}
const [onDir, offDir] = process.argv.slice(2);
if (!onDir || !offDir) throw new Error('usage: compare.ts <on dir> <off dir>');
const on = load(onDir);
const off = load(offDir);
if (on.length !== off.length || on.some((r, i) => r.seed !== off[i].seed)) throw new Error('the arms do not have the same seeds');
if (on.some((r) => r.fatSpread !== 'on' || r.needGain !== 'on') || off.some((r) => r.fatSpread !== 'off' || r.needGain !== 'on')) {
  throw new Error('an arm was run with the wrong setting');
}
// The same founders: sexes, ages and dials alike at founding; only fat differs. (Places are recorded after the first
// tick, when the first acts have moved some founders, so they are not compared here; tests/unit/founder-fat.test.ts
// shows the places drawn are the same.)
for (let i = 0; i < on.length; i++) {
  const a = on[i].founders;
  const b = off[i].founders;
  if (a.length !== b.length || a.some((F, k) => F.sex !== b[k].sex || F.age !== b[k].age || F.dials.some((v, d) => v !== b[k].dials[d]))) {
    throw new Error(`seed ${on[i].seed}: the arms' founders differ`);
  }
}

const say = (s = '') => console.log(s);
const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
const alive = (r: Run, day: number) => r.aliveByDay[day - 1];

say('## Founders alive (measure 1)');
say();
say('| Seed | on: day 48 / 96 / 240 | off: day 48 / 96 / 240 |');
say('|---|---|---|');
let on48 = 0;
let off48 = 0;
let seedsAhead = 0;
for (let i = 0; i < on.length; i++) {
  const a = on[i];
  const b = off[i];
  on48 += alive(a, 48);
  off48 += alive(b, 48);
  if (alive(a, 48) > alive(b, 48)) seedsAhead++;
  say(`| ${a.seed} | ${[48, 96, 240].map((d) => alive(a, d)).join(' / ')} | ${[48, 96, 240].map((d) => alive(b, d)).join(' / ')} |`);
}
const sum = (rs: Run[], d: number) => rs.reduce((s, r) => s + alive(r, d), 0);
say(`| all | ${[48, 96, 240].map((d) => sum(on, d)).join(' / ')} | ${[48, 96, 240].map((d) => sum(off, d)).join(' / ')} |`);
say();
const ratio = on48 / off48;
const met = ratio >= 1.2 && seedsAhead >= 6;
say(`Pooled at day 48: on ÷ off = ${on48} ÷ ${off48} = ${f(ratio, 3)}; on above off in ${seedsAhead} of ${on.length} seeds. **"The spread helps founders through the first year" (≥ 1.2 and ≥ 6 of 8): ${met ? 'met' : 'not met'}.** Predicted: not met, ratio 1.0–1.2: ${ratio >= 1.0 && ratio <= 1.2 ? 'as predicted' : 'outside the predicted band'}.`);
say();

say('## Eaten ÷ spent by ten-day windows (measure 2)');
say();
const windows: [number, number][] = [[1, 10], [11, 20], [21, 30], [31, 40], [41, 48]];
function ratioIn(rs: Run[], from: number, to: number, sex?: string): { r: number; n: number } {
  let kin = 0;
  let kout = 0;
  let n = 0;
  for (const run of rs) {
    const iIn = run.row.indexOf('kcalIn');
    const iOut = run.row.indexOf('kcalOut');
    for (const F of run.founders) {
      if (sex && F.sex !== sex) continue;
      for (let d = from; d <= to; d++) {
        const row = F.days[d - 1];
        if (!row) continue;
        kin += row[iIn];
        kout += row[iOut];
        n++;
      }
    }
  }
  return { r: kin / kout, n };
}
say('| Days | on | off | on − off | founder-days on / off | women on / off | men on / off |');
say('|---|---|---|---|---|---|---|');
for (const [a, b] of windows) {
  const x = ratioIn(on, a, b);
  const y = ratioIn(off, a, b);
  const xw = ratioIn(on, a, b, 'F');
  const yw = ratioIn(off, a, b, 'F');
  const xm = ratioIn(on, a, b, 'M');
  const ym = ratioIn(off, a, b, 'M');
  const band = a <= 11 ? 0.03 : 0.1;
  const within = Math.abs(x.r - y.r) <= band;
  say(`| ${a}–${b} | ${f(x.r, 3)} | ${f(y.r, 3)} | ${f(x.r - y.r, 3)} (${within ? 'within' : 'outside'} ±${band}) | ${x.n} / ${y.n} | ${f(xw.r, 3)} / ${f(yw.r, 3)} | ${f(xm.r, 3)} / ${f(ym.r, 3)} |`);
}
say();

say('## Deaths of founders in the first 48 days, by cause');
say();
const causes = (rs: Run[]) => {
  const m = new Map<string, number>();
  for (const r of rs) for (const F of r.founders) if (F.deathTick >= 0 && F.deathTick <= 48 * r.perDay) m.set(F.cause, (m.get(F.cause) ?? 0) + 1);
  return m;
};
const ca = causes(on);
const cb = causes(off);
const names = [...new Set([...ca.keys(), ...cb.keys()])].sort((p, q) => (cb.get(q) ?? 0) - (cb.get(p) ?? 0));
say(`| Cause | on | off |`);
say('|---|---|---|');
for (const c of names) say(`| ${c} | ${ca.get(c) ?? 0} | ${cb.get(c) ?? 0} |`);
say();
const bySex = (rs: Run[], sex: string) => rs.reduce((s, r) => s + r.founders.filter((F) => F.sex === sex && (F.deathTick < 0 || F.deathTick > 48 * r.perDay)).length, 0);
say(`Alive at day 48 by sex: women ${bySex(on, 'F')} on, ${bySex(off, 'F')} off; men ${bySex(on, 'M')} on, ${bySex(off, 'M')} off (of ${on.reduce((s, r) => s + r.founders.filter((F) => F.sex === 'F').length, 0)} women and ${on.reduce((s, r) => s + r.founders.filter((F) => F.sex === 'M').length, 0)} men).`);
say();

say('## Founding fat by sex (the check)');
say();
say('| Arm | Sex | n | mean kg | SD kg | least | most |');
say('|---|---|---|---|---|---|---|');
for (const [arm, rs] of [['on', on], ['off', off]] as const) {
  for (const sex of ['F', 'M']) {
    const xs = rs.flatMap((r) => r.founders.filter((F) => F.sex === sex).map((F) => F.fatKg));
    const m = xs.reduce((s, x) => s + x, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - m) * (x - m), 0) / (xs.length - 1));
    say(`| ${arm} | ${sex === 'F' ? 'women' : 'men'} | ${xs.length} | ${f(m, 3)} | ${f(sd, 2)} | ${f(Math.min(...xs), 2)} | ${f(Math.max(...xs), 2)} |`);
  }
}
say();

say('## Alive at day 48 by thirds of founding fat, within each sex, on arm (measure 5)');
say();
say('| Sex | third | founding fat, kg | founders | alive at day 48 | share | starved by day 48 |');
say('|---|---|---|---|---|---|---|');
for (const sex of ['F', 'M']) {
  const all = on.flatMap((r) => r.founders.filter((F) => F.sex === sex).map((F) => ({ F, perDay: r.perDay })));
  all.sort((p, q) => p.F.fatKg - q.F.fatKg);
  const shares: number[] = [];
  const counts: number[] = [];
  for (let t = 0; t < 3; t++) {
    const part = all.slice(Math.floor((t * all.length) / 3), Math.floor(((t + 1) * all.length) / 3));
    const lives = part.filter(({ F, perDay }) => F.deathTick < 0 || F.deathTick > 48 * perDay).length;
    const starved = part.filter(({ F, perDay }) => F.deathTick >= 0 && F.deathTick <= 48 * perDay && F.cause === 'starvation').length;
    shares.push(lives / part.length);
    counts.push(lives);
    say(`| ${sex === 'F' ? 'women' : 'men'} | ${['leanest', 'middle', 'fattest'][t]} | ${f(part[0].F.fatKg, 2)}–${f(part[part.length - 1].F.fatKg, 2)} | ${part.length} | ${lives} | ${f(lives / part.length, 3)} | ${starved} |`);
  }
  const verdict = sex === 'F' ? shares[2] >= 2 * shares[0] : counts[2] > counts[0];
  say(`| ${sex === 'F' ? 'women' : 'men'}: predicted ${sex === 'F' ? 'fattest ≥ 2 × leanest share' : 'fattest > leanest'} | | | | | **${verdict ? 'as predicted' : 'not as predicted'}** (${f(shares[2] / shares[0], 2)}×) | |`);
}
