// A description for 3.7e (docs/DESIGN.md §4.17.4), not a check: the world without founders in the default
// temperatures and in the Hadza's. Reads runs/P3-cold-eased-world (spec.json in this folder) and prints, per
// run, yearly means of soil moisture, edible and ripe kcal per km², and animals per km², and fire.
//   node experiments/P3-cold-eased-world/describe.ts [runs/P3-cold-eased-world]

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? 'runs/P3-cold-eased-world';
type Row = Record<string, Record<string, number> | number>;
const get = (r: Row, o: string, k: string): number => (r[o] as Record<string, number>)[k];
const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const f = (x: number, d = 1): string => x.toFixed(d);

for (const condition of ['temperate', 'eyasi']) {
  for (const seed of [7, 8]) {
    const rows = readFileSync(join(root, condition, `seed-${seed}`, 'metrics.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row);
    console.log(`\n### ${condition}, seed ${seed}`);
    console.log('| years | soil moisture | edible Mcal/km² (min) | ripe Mcal/km² | deer /km² | aurochs | wolves | cats | hares | land burned a year | strikes a year |');
    console.log('|---|---|---|---|---|---|---|---|---|---|---|');
    // Four samples a year; rows 1..40 are years 1..10. Report years 1–2, 3–5, 6–10.
    for (const [a, b] of [[1, 2], [3, 5], [6, 10]]) {
      const span = rows.filter((r) => (r.tick as number) > (a - 1) * 6912 && (r.tick as number) <= b * 6912);
      const yearEnds = span.filter((r) => (r.tick as number) % 6912 === 0);
      const strikes = (get(span[span.length - 1], 'weather', 'strikesTotal') - get(rows.find((r) => (r.tick as number) === (a - 1) * 6912)!, 'weather', 'strikesTotal')) / (b - a + 1);
      console.log(
        `| ${a}–${b} | ${f(mean(span.map((r) => get(r, 'weather', 'meanSoilMoisture'))), 2)} | ${f(mean(span.map((r) => get(r, 'vegetation', 'edibleKcalPerKm2') / 1e6)), 1)} (${f(Math.min(...span.map((r) => get(r, 'vegetation', 'edibleKcalPerKm2') / 1e6)), 1)}) | ${f(mean(span.map((r) => get(r, 'vegetation', 'ripeKcalPerKm2') / 1e6)), 2)} | ${f(mean(span.map((r) => get(r, 'fauna', 'deer.perKm2'))), 2)} | ${f(mean(span.map((r) => get(r, 'fauna', 'aurochs.perKm2'))), 2)} | ${f(mean(span.map((r) => get(r, 'fauna', 'wolf.perKm2'))), 3)} | ${f(mean(span.map((r) => get(r, 'fauna', 'cat.perKm2'))), 3)} | ${f(mean(span.map((r) => get(r, 'fauna', 'hare.perKm2'))), 1)} | ${f(100 * mean(yearEnds.map((r) => get(r, 'fire', 'burnedLandShareLastYear'))), 2)}% (max ${f(100 * Math.max(...yearEnds.map((r) => get(r, 'fire', 'burnedLandShareLastYear'))), 2)}%) | ${f(strikes, 0)} |`,
      );
    }
    const last = rows[rows.length - 1];
    const cover = Object.entries(last.vegetation as Record<string, number>).filter(([k]) => k.startsWith('cover.')).map(([k, v]) => `${k.slice(6)} ${f(100 * v, 1)}%`);
    console.log(`Cover at year 10: ${cover.join(', ')}`);
  }
}
