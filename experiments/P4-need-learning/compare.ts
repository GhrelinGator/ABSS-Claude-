// 4.4f: the preregistered comparisons of persist.ts's runs, on against off (preregistration.md, measures 1 and 2).
//
//   node experiments/P4-need-learning/compare.ts <on directory> <off directory>
//
// Each directory holds persist.ts's A-<seed>.json for seeds 11–18 (240 days), written with ABSS_OUT (and, for off,
// ABSS_NEED_GAIN=off). Prints markdown: founders alive at days 48, 96 and 240 by seed and pooled, the verdict of
// measure 1, and eaten ÷ spent by ten-day windows (Σ kcal in ÷ Σ kcal out over the founder-days of founders alive
// that day, seeds pooled), with women and men apart. Measure 3 (daughters) is analyse.ts's, run on each directory.

import { readFileSync, readdirSync } from 'node:fs';

type Founder = { sex: string; dials: number[]; deathTick: number; cause: string; days: number[][] };
type Run = { seed: number; cond: string; days: number; perDay: number; row: string[]; dialNames: string[]; aliveByDay: number[]; founders: Founder[]; needGain?: string };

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
if (on.some((r) => r.needGain !== 'on') || off.some((r) => r.needGain !== 'off')) throw new Error('an arm was run with the wrong setting');
// The same founders: sexes and dials alike at founding.
for (let i = 0; i < on.length; i++) {
  const a = on[i].founders;
  const b = off[i].founders;
  if (a.length !== b.length || a.some((F, k) => F.sex !== b[k].sex || F.dials.some((v, d) => v !== b[k].dials[d]))) {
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
say(`Pooled at day 48: on ÷ off = ${on48} ÷ ${off48} = ${f(ratio, 3)}; on above off in ${seedsAhead} of ${on.length} seeds. **"Need helps founders through the first year" (≥ 1.2 and ≥ 6 of 8): ${met ? 'met' : 'not met'}.** Predicted: not met, ratio 0.9–1.1: ${ratio >= 0.9 && ratio <= 1.1 ? 'as predicted' : 'outside the predicted band'}.`);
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
