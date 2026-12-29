// 4.6g: read every out/reach-<seed>-<throw>.json that reach.ts wrote and print the tables of results.md.
//
//   node experiments/P4-finding-water/reach-analysis.ts

import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('./out/', import.meta.url).pathname;
const runs = readdirSync(dir).filter((f) => /^reach-\d+-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(dir + f, 'utf8')));
const q = (a: number[], p: number) => {
  const b = a.filter((v) => v !== null && Number.isFinite(v)).sort((x, y) => x - y);
  if (b.length === 0) return NaN;
  return b[Math.min(b.length - 1, Math.floor(p * b.length))];
};
const pct = (n: number, d: number) => (d === 0 ? '–' : `${((100 * n) / d).toFixed(0)}%`);
const r1 = (v: number) => (Number.isFinite(v) ? Math.round(v) : v);

let alive = 0;
let dead = 0;
const spells: any[] = [];
const drinks: any[] = [];
for (const r of runs) {
  alive += r.alive;
  dead += r.thirstDead;
  for (const s of r.spells) spells.push({ ...s, run: `${r.seed}-${r.die}` });
  for (const d of r.drinks) drinks.push(d);
}
console.log(`runs ${runs.length} (100 founders each, 48 days): alive at the end ${alive}, dead of thirst ${dead}`);

// 1. The last spell of every founder dead of thirst.
const last = spells.filter((s) => s.end === 'thirst');
const nl = last.length;
console.log(`\n## 1. The last spell of the ${nl} dead of thirst`);
console.log(`days from a third to death: median ${(q(last.map((s) => (s.to - s.from) / 144), 0.5)).toFixed(1)}`);
console.log(`real distance to water as it began, m: quartiles ${r1(q(last.map((s) => s.real), 0.25))} / ${r1(q(last.map((s) => s.real), 0.5))} / ${r1(q(last.map((s) => s.real), 0.75))}`);
console.log(`real water within 400 m at some choice: ${pct(last.filter((s) => s.within400 > 0).length, nl)}; within 1 km ${pct(last.filter((s) => s.within1k > 0).length, nl)}; within 2 km ${pct(last.filter((s) => s.within2k > 0).length, nl)}`);
const ch = last.reduce((a, s) => a + s.n, 0);
console.log(`choices ${ch}: in bright light ${pct(last.reduce((a, s) => a + s.bright, 0), ch)}; mean range factor ${(last.reduce((a, s) => a + s.rf, 0) / ch).toFixed(2)}`);
console.log(`choices with water within 400 m and none seen ${pct(last.reduce((a, s) => a + s.inRangeUnseen, 0), ch)}; within 400 m × the look's factor and none seen ${pct(last.reduce((a, s) => a + s.inFactorUnseen, 0), ch)}`);
console.log(`saw water at some choice: ${pct(last.filter((s) => s.seen > 0).length, nl)} (nearest seen, median ${r1(q(last.filter((s) => s.seen > 0).map((s) => s.seenAt), 0.5))} m)`);
console.log(`water seen beyond reach: in ${pct(last.filter((s) => s.far > 0).length, nl)} of spells, ${last.reduce((a, s) => a + s.far, 0)} times, chosen ${last.reduce((a, s) => a + s.farChosen, 0)}; consume on it predicted a thirst change of ${(last.reduce((a, s) => a + s.farPred, 0) / Math.max(1, last.reduce((a, s) => a + s.far, 0))).toFixed(3)} on average`);
console.log(`water at hand: ${pct(last.filter((s) => s.hand > 0).length, nl)} of spells, ${last.reduce((a, s) => a + s.hand, 0)} times, chosen ${last.reduce((a, s) => a + s.handChosen, 0)}`);
console.log(`remembered water offered: ${pct(last.filter((s) => s.recalled > 0).length, nl)} of spells (nearest median ${r1(q(last.filter((s) => s.recalled > 0).map((s) => s.recalledAt), 0.5))} m), chosen ${last.reduce((a, s) => a + s.recalledChosen, 0)} times`);
console.log(`had begun a drink at a third or more before this spell: ${pct(last.filter((s) => s.deepBefore).length, nl)}; this was the founder's first spell: ${pct(last.filter((s) => s.nth === 1).length, nl)}`);
console.log(`drinks begun in the spell: at hand ${last.reduce((a, s) => a + s.drinksHand, 0)}, seen ${last.reduce((a, s) => a + s.drinksSeen, 0)}, remembered ${last.reduce((a, s) => a + s.drinksMem, 0)}; walks toward water ${last.reduce((a, s) => a + s.toward, 0)}`);
const signSp = last.filter((s) => s.signNoWater > 0);
console.log(`a sign (reed or greens) seen with no water in sight: ${pct(signSp.length, nl)} of spells`);
const sAll = last.flatMap((s) => s.signToWater);
const fAll = last.flatMap((s) => s.selfToWater);
console.log(`  at those choices, the sign nearest water, to water, median ${r1(q(sAll, 0.5))} m (quartiles ${r1(q(sAll, 0.25))}–${r1(q(sAll, 0.75))}); the founder to water median ${r1(q(fAll, 0.5))} m; a sign more than a cell (100 m) nearer water than the founder at ${pct(last.reduce((a, s) => a + s.signToWater.filter((v: number, i: number) => v < s.selfToWater[i] - 100).length, 0), sAll.length)} of them`);

const sawNone = last.filter((s) => s.seen === 0);
const saw = last.filter((s) => s.seen > 0);
console.log(`never saw water in it: ${sawNone.length}, real distance as it began median ${r1(q(sawNone.map((s) => s.real), 0.5))} m, quartiles ${r1(q(sawNone.map((s) => s.real), 0.25))}–${r1(q(sawNone.map((s) => s.real), 0.75))}; water within 400 m at some choice ${pct(sawNone.filter((s) => s.within400 > 0).length, sawNone.length)}`);
console.log(`saw water: ${saw.length}, nearest seen median ${r1(q(saw.map((s) => s.seenAt), 0.5))} m, within 2 m ${pct(saw.filter((s) => s.seenAt <= 2).length, saw.length)}, within 23 m ${pct(saw.filter((s) => s.seenAt <= 23).length, saw.length)}`);
const w4 = last.reduce((a, s) => a + s.within400, 0);
console.log(`of choices with real water within 400 m, none seen at ${pct(last.reduce((a, s) => a + s.inRangeUnseen, 0), w4)}`);
const dialOf = (a: any[], k: string) => `median ${q(a.map((s) => s[k]), 0.5).toFixed(2)} (quartiles ${q(a.map((s) => s[k]), 0.25).toFixed(2)}–${q(a.map((s) => s[k]), 0.75).toFixed(2)})`;
const handDead = last.filter((s) => s.hand > 0);
const eased1 = spells.filter((s) => s.end === 'eased' && s.drinksHand > 0);
console.log(`swallowingPull: dead with water at hand ${dialOf(handDead, 'pull')} (n ${handDead.length}); spells eased by a drink at hand ${dialOf(eased1, 'pull')}; all dead of thirst ${dialOf(last, 'pull')}; all spells eased ${dialOf(spells.filter((s) => s.end === 'eased'), 'pull')}`);
console.log(`needContext: dead of thirst ${dialOf(last, 'needContext')}; spells eased ${dialOf(spells.filter((s) => s.end === 'eased'), 'needContext')}`);

// 2. Every spell, by how it ended.
console.log('\n## 2. Every spell of thirst (founders, from a third)');
for (const end of ['eased', 'thirst', 'other', 'end']) {
  const a = spells.filter((s) => s.end === end);
  console.log(`${end}: ${a.length}, real distance as it began median ${r1(q(a.map((s) => s.real), 0.5))} m; saw water ${pct(a.filter((s) => s.seen > 0).length, a.length)}; remembered offered ${pct(a.filter((s) => s.recalled > 0).length, a.length)}`);
}
const eased = spells.filter((s) => s.end === 'eased');
console.log(`eased spells, the drink that ended them: at hand ${pct(eased.filter((s) => s.drinksHand > 0).length, eased.length)}, seen beyond reach ${pct(eased.filter((s) => s.drinksSeen > 0).length, eased.length)}, remembered ${pct(eased.filter((s) => s.drinksMem > 0).length, eased.length)}, none (eased by food or water in food) ${pct(eased.filter((s) => s.drinksHand + s.drinksSeen + s.drinksMem === 0).length, eased.length)}`);

// 3. Drinks by thirst at their start.
console.log('\n## 3. Drinks begun by founders, by thirst at the choice');
const bands: [string, (t: number) => boolean][] = [
  ['under 0.1', (t) => t < 0.1],
  ['0.1 to a third', (t) => t >= 0.1 && t < 1 / 3],
  ['a third to two', (t) => t >= 1 / 3 && t < 2 / 3],
  ['two thirds up', (t) => t >= 2 / 3],
];
for (const [name, f] of bands) {
  const a = drinks.filter((d) => f(d.t));
  const k = a.filter((d) => d.kept >= 0);
  console.log(`${name}: ${a.length} (${pct(a.length, drinks.length)}); at hand ${pct(a.filter((d) => d.src === 0).length, a.length)}, seen ${pct(a.filter((d) => d.src === 1).length, a.length)}, remembered ${pct(a.filter((d) => d.src === 2).length, a.length)}; the cell remembered after ${pct(k.filter((d) => d.kept === 1).length, k.length)}`);
}
for (const [name, f] of [['in daylight', (d: any) => d.dark === 0], ['dim or dark', (d: any) => d.dark === 1]] as [string, (d: any) => boolean][]) {
  const a = drinks.filter((d) => f(d) && d.ticks >= 0);
  const deep = a.filter((d) => d.t >= 1 / 3);
  const mean = (x: number[]) => x.reduce((p, v) => p + v, 0) / Math.max(1, x.length);
  console.log(`drinks ${name}: ${a.length}; to the next look ${mean(a.map((d) => d.ticks)).toFixed(1)} ticks; cold ${mean(a.map((d) => d.dCold)).toFixed(3)} (begun deep: ${mean(deep.map((d) => d.dCold)).toFixed(3)}), thirst ${mean(a.map((d) => d.dThirst)).toFixed(3)} (begun deep: ${mean(deep.map((d) => d.dThirst)).toFixed(3)}, n ${deep.length})`);
}
const byFounder = new Map<string, any[]>();
for (const r of runs) for (const d of r.drinks) {
  const key = `${r.seed}-${r.die}-${d.id}`;
  (byFounder.get(key) ?? byFounder.set(key, []).get(key)!).push(d);
}
let sipFirst = 0;
let deepFirst = 0;
let sipsBeforeDeep = 0;
let deepers = 0;
for (const a of byFounder.values()) {
  a.sort((x, y) => x.tick - y.tick);
  if (a[0].t < 1 / 3) sipFirst++;
  else deepFirst++;
  const i = a.findIndex((d) => d.t >= 1 / 3);
  if (i >= 0) {
    deepers++;
    sipsBeforeDeep += i;
  }
}
console.log(`founders who drank: ${byFounder.size}; first drink a sip ${sipFirst}, deep ${deepFirst}; ever deep ${deepers} (sips before the first deep, mean ${(sipsBeforeDeep / Math.max(1, deepers)).toFixed(1)})`);

// 4. After a deep drink: the next spells.
console.log('\n## 4. Spells after the founder had begun a drink at a third or more');
for (const [name, f] of [['after a deep drink', (s: any) => s.deepBefore], ['never a deep drink before', (s: any) => !s.deepBefore && s.nth > 1], ['first spells', (s: any) => s.nth === 1]] as [string, (s: any) => boolean][]) {
  const a = spells.filter(f);
  console.log(`${name}: ${a.length} spells; remembered water offered ${pct(a.filter((s) => s.recalled > 0).length, a.length)}, at a deep drink's place ${pct(a.filter((s) => s.recalledDeep > 0).length, a.length)}; chosen ${pct(a.filter((s) => s.recalledChosen > 0).length, a.length)}; drank there again ${pct(a.filter((s) => s.drinksDeepPlace > 0).length, a.length)}; ended eased ${pct(a.filter((s) => s.end === 'eased').length, a.length)}, dead of thirst ${pct(a.filter((s) => s.end === 'thirst').length, a.length)}`);
}
