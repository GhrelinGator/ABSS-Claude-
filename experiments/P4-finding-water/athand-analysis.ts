// 4.6g: read out/athand-<seed>.json (athand.ts) and print what made water at hand lose in thirst.
//
//   node experiments/P4-finding-water/athand-analysis.ts

import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('./out/', import.meta.url).pathname;
const files = readdirSync(dir).filter((f) => /^athand-\d+\.json$/.test(f));
const rows: any[] = [];
for (const f of files) rows.push(...JSON.parse(readFileSync(dir + f, 'utf8')).rows);
const q = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.floor(p * a.length)];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const CH = ['hunger', 'thirst', 'cold', 'heat', 'pain', 'fatigue', 'mating', 'separation'];
console.log(`seeds ${files.map((f) => f.slice(7, -5)).join(', ')}: ${rows.length} choices at a thirst of a third or more with water within 2 m`);
console.log(`the drink's chance at the softmax: mean ${mean(rows.map((r) => r.water.chance)).toFixed(3)}; under 1% at ${rows.filter((r) => r.water.chance < 0.01).length}, over half at ${rows.filter((r) => r.water.chance > 0.5).length}`);
const lo = rows.filter((r) => r.water.chance < 0.01);
console.log(`\nunder 1% (${lo.length}): thirst median ${q(lo.map((r) => r.thirst), 0.5).toFixed(2)}`);
console.log(`  the drink: value by the drives ${q(lo.map((r) => r.water.value), 0.5).toFixed(3)}, bonus ${q(lo.map((r) => r.water.bonus), 0.5).toFixed(3)}, swallowing pull ${q(lo.map((r) => r.water.innate), 0.5).toFixed(3)}, in all ${q(lo.map((r) => r.water.total), 0.5).toFixed(3)} (medians)`);
console.log(`  the winner: value ${q(lo.map((r) => r.best.value), 0.5).toFixed(3)}, bonus ${q(lo.map((r) => r.best.bonus), 0.5).toFixed(3)}, innate ${q(lo.map((r) => r.best.innate), 0.5).toFixed(3)}, in all ${q(lo.map((r) => r.best.total), 0.5).toFixed(3)}`);
console.log(`  the drink's prediction, mean: ${CH.map((c, i) => `${c} ${mean(lo.map((r) => r.water.p[i])).toFixed(3)}`).join(', ')}`);
console.log(`  the drives, mean: ${CH.map((c, i) => `${c} ${mean(lo.map((r) => r.water.d[i])).toFixed(2)}`).join(', ')}`);
const k = lo.filter((r) => r.key);
console.log(`  the key (this water's class, consume) held in ${k.length}: now cold ${mean(k.map((r) => r.key.nowCold)).toFixed(3)}, later cold ${mean(k.map((r) => r.key.laterCold)).toFixed(3)}, now thirst ${mean(k.map((r) => r.key.nowThirst)).toFixed(3)}, later thirst ${mean(k.map((r) => r.key.laterThirst)).toFixed(3)}; the whole prediction there: cold ${mean(k.map((r) => r.water.p[2])).toFixed(3)}, thirst ${mean(k.map((r) => r.water.p[1])).toFixed(3)}`);
const nk = lo.filter((r) => !r.key);
console.log(`  no key held (${nk.length}): the whole prediction cold ${mean(nk.map((r) => r.water.p[2])).toFixed(3)}, thirst ${mean(nk.map((r) => r.water.p[1])).toFixed(3)}`);
const c: Record<string, number> = {};
for (const r of lo) c[`${r.best.act} ${r.best.on}`] = (c[`${r.best.act} ${r.best.on}`] ?? 0) + 1;
console.log(`  winners: ${Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, v]) => `${n} ${v}`).join('; ')}`);
const hi = rows.filter((r) => r.water.chance >= 0.01);
console.log(`\n1% or more (${hi.length}): the drink's prediction, mean: cold ${mean(hi.map((r) => r.water.p[2])).toFixed(3)}, thirst ${mean(hi.map((r) => r.water.p[1])).toFixed(3)}; drives cold ${mean(hi.map((r) => r.water.d[2])).toFixed(2)}, thirst ${mean(hi.map((r) => r.water.d[1])).toFixed(2)}`);
