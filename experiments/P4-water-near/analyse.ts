// Side item 33: reads logs/near.txt (one line a seed from near.ts) and prints logs/analysis.md's tables.
//   node experiments/P4-water-near/analyse.ts > experiments/P4-water-near/logs/analysis.md

import { readFileSync } from 'node:fs';

type Show = { n: number; meanM: number; within: number[] };
type Row = {
  seed: number; radiusM: number; map: Show; disc: Show; founders: Show; centreToWaterM: number;
  water: { springs: number; riverCells: number; lakeCells: number; bodies: number; bodiesNoLake: number; areaKm2: number; springsPer100Km2: number; riverKmPerKm2: number };
  streamsKm2: number[]; mapStream: Show[]; foundersStream: Show[];
};
const rows: Row[] = readFileSync(new URL('./logs/near.txt', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const mean = (f: (r: Row) => number) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const km = (m: number) => `${(m / 1000).toFixed(2)} km`;
const line = (label: string, f: (r: Row) => Show) => {
  const lo = Math.min(...rows.map((r) => f(r).meanM));
  const hi = Math.max(...rows.map((r) => f(r).meanM));
  return `| ${label} | ${[0, 1, 2, 3, 4].map((b) => pct(mean((r) => f(r).within[b]))).join(' | ')} | ${km(mean((r) => f(r).meanM))} (${km(lo)}–${km(hi)}) |`;
};

const out: string[] = [];
out.push('# Side item 33: water near founders (`near.ts`, seeds 11–26, tick 0)', '');
out.push(`${rows.length} seeds, 100 founders in a ${rows[0].radiusM / 1000} km disc each, the Hadza's temperatures. Distances are chamfer distances over the 100 m cells to the nearest spring, river or lake cell, from the cell a point lies in. Shares are means over seeds; the last column is the mean over seeds (least and most seed).`, '');
out.push('## Distance to drinkable water as built', '');
out.push('| what | ≤150 m | ≤500 m | ≤1 km | ≤2 km | ≤5 km | mean (range of seeds) |', '|---|---|---|---|---|---|---|');
out.push(line('all land on the map', (r) => r.map));
out.push(line('land in the founding disc', (r) => r.disc));
out.push(line('founders at tick 0', (r) => r.founders));
out.push('', `The disc's centre (estimated by the founders' mean position): a mean ${Math.round(mean((r) => r.centreToWaterM))} m from water (it is drawn within 300 m; the estimate errs by about 0.2 km).`, '');
out.push('## The water', '');
out.push(`Per map of ${rows[0].water.areaKm2.toFixed(0)} km² (means over seeds): ${mean((r) => r.water.springs).toFixed(1)} springs (${mean((r) => r.water.springsPer100Km2).toFixed(2)} per 100 km²), ${mean((r) => r.water.riverCells).toFixed(0)} river cells, ${mean((r) => r.water.lakeCells).toFixed(0)} lake cells; ${mean((r) => r.water.riverKmPerKm2).toFixed(3)} km of spring and river cells per km²; ${mean((r) => r.water.bodies).toFixed(1)} separate bodies of water (8-connected wet cells), ${mean((r) => r.water.bodiesNoLake).toFixed(1)} of them without a lake.`, '');
out.push('## For the reading only: the world\'s own small streams counted as water', '');
out.push('Nothing in the simulation drinks from these cells; they are where at least the given runoff-weighted catchment drains past (`water.flow`), the world\'s small streams at 0.5 km² (`streamMinFlowKm2`, DESIGN.md §2.10 step 11).', '');
out.push('| what | ≤150 m | ≤500 m | ≤1 km | ≤2 km | ≤5 km | mean (range of seeds) |', '|---|---|---|---|---|---|---|');
rows[0].streamsKm2.forEach((a, i) => {
  out.push(line(`all land, streams from ${a} km²`, (r) => r.mapStream[i]));
  out.push(line(`founders, streams from ${a} km²`, (r) => r.foundersStream[i]));
});
out.push('', '## Seed by seed (founders at tick 0, as built)', '');
out.push('| seed | mean | ≤500 m | ≤1 km | ≤2 km | springs | bodies of water |', '|---|---|---|---|---|---|---|');
for (const r of rows) out.push(`| ${r.seed} | ${km(r.founders.meanM)} | ${pct(r.founders.within[1])} | ${pct(r.founders.within[2])} | ${pct(r.founders.within[3])} | ${r.water.springs} | ${r.water.bodies} |`);
console.log(out.join('\n'));
