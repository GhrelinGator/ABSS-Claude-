// 4.6b: summarise experiments/P4-animal-deaths/out/ for one or two arms.
//
//   node experiments/P4-animal-deaths/analyse.ts <arm> [other arm] [> logs/analysis-<what>.md]
//
// p: an exact two-sided sign-flip over the seeds, each seed's throws pooled (as experiments/P4-swallowing/analyse.ts).

import { readFileSync, readdirSync } from 'node:fs';

interface Dead {
  kind: number;
  hunt: boolean;
  night: boolean;
  lean: number;
  sex: number;
  day: number;
  alone: boolean;
}
interface Run {
  seed: number;
  arm: string;
  die: number;
  alives: number[];
  founderDays: number;
  ticksBy: number[][];
  wolfPrey: number[];
  dead: Dead[];
  bitesBy: number[][];
  predatorDays: { cat: number; catNear: number; wolf: number; wolfNear: number };
  deathsByCause: number[];
  cats: { strikesPerson: number; landsPerson: number; strikesDeer: number; killsDeer: number; killsHare: number; deaths: number; births: number };
  wolves: { attacksPerson: number; killsDeer: number; killsAurochs: number; chases: number };
  holds: number;
  hash: string;
}
const dir = new URL('./out/', import.meta.url).pathname;
const arms = process.argv.slice(2);
const runs = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(dir + f, 'utf8')) as Run)
  .filter((r) => arms.includes(r.arm));
const of = (a: string) => runs.filter((r) => r.arm === a);
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const KIND = ['?', 'deer', 'aurochs', 'wolves', 'big cat'];
const TICKS_PER_HOUR = 6;

function signFlip(diffs: number[]): number {
  const n = diffs.length;
  const obs = Math.abs(sum(diffs));
  let hits = 0;
  for (let m = 0; m < 1 << n; m++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += m & (1 << i) ? -diffs[i] : diffs[i];
    if (Math.abs(s) >= obs - 1e-9) hits++;
  }
  return hits / (1 << n);
}

const lines: string[] = [];
const say = (s = '') => lines.push(s);
const seeds = [...new Set(runs.map((r) => r.seed))].sort((a, b) => a - b);
const dice = [...new Set(runs.map((r) => r.die))].sort((a, b) => a - b);
say(`# 4.6b, deaths by animals in founders' lives: arms ${arms.join(', ')}; seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}), throws ${dice.join(', ')}; 100 founders, 48 days`);
say();
say('Written by `analyse.ts` from `out/`. A founder is *alone* to a cat with no other person of 20 kg lean or more within 50 m (the rule cats use, `DESIGN.md` §2.17). Night: sunlight under 0.02. *Hunting*: wounds dealt by a predator taking a person in world.animals; *answering*: wounds dealt by a struck animal in the acts. Hours and days are the sim\'s, and hunts run on real days (§2.13).');
say();
for (const a of arms) {
  const rs = of(a);
  const fd = sum(rs.map((r) => r.founderDays));
  const t = [0, 1].map((n) => [0, 1].map((al) => sum(rs.map((r) => r.ticksBy[n][al]))));
  const dead = rs.flatMap((r) => r.dead);
  say(`## Arm ${a}: ${rs.length} runs, ${fd} founder-days`);
  say();
  const alive = sum(rs.map((r) => r.alives.at(-1)!));
  say(`Alive at day 48: ${alive} of ${rs.length * 100}. Deaths by animals: ${dead.length} (${(dead.length / fd).toFixed(4)} a founder-day, ${((dead.length / fd) * 365).toFixed(2)} a founder-year of real days).`);
  say();
  say('| killer | hunting | answering a blow | by night | by day | alone (50 m) | mean lean of the dead, kg | men |');
  say('|---|---|---|---|---|---|---|---|');
  for (const k of [4, 3, 2, 1, 0]) {
    const d = dead.filter((x) => x.kind === k);
    if (d.length === 0) continue;
    const lean = sum(d.map((x) => x.lean)) / d.length;
    say(`| ${KIND[k]} | ${d.filter((x) => x.hunt).length} | ${d.filter((x) => !x.hunt).length} | ${d.filter((x) => x.night).length} | ${d.filter((x) => !x.night).length} | ${d.filter((x) => x.alone).length} | ${lean.toFixed(1)} | ${d.filter((x) => x.sex === 2).length} |`);
  }
  say();
  const hours = (n: number, al: number) => t[n][al] / TICKS_PER_HOUR;
  const catNight = dead.filter((x) => x.kind === 4 && x.hunt && x.night).length;
  const nightAloneH = hours(1, 1);
  say(`Founder-hours by night: ${(hours(1, 0) + hours(1, 1)).toFixed(0)}, alone ${nightAloneH.toFixed(0)} (${((100 * hours(1, 1)) / (hours(1, 0) + hours(1, 1))).toFixed(1)}%); by day ${(hours(0, 0) + hours(0, 1)).toFixed(0)}, alone ${hours(0, 1).toFixed(0)} (${((100 * hours(0, 1)) / (hours(0, 0) + hours(0, 1))).toFixed(1)}%).`);
  say(`Deaths by a hunting cat: ${catNight} by night, ${(catNight / (nightAloneH / 12)).toFixed(4)} per founder-night of 12 hours spent alone (${((catNight / (nightAloneH / 12)) * 365).toFixed(2)} a year of such nights).`);
  const wolfHunt = dead.filter((x) => x.kind === 3 && x.hunt);
  const wp = sum(rs.map((r) => r.wolfPrey[0] + r.wolfPrey[1])) / TICKS_PER_HOUR;
  say(`Deaths by hunting wolves: ${wolfHunt.length}, of them ${wolfHunt.filter((x) => x.lean < 30).length} under 30 kg lean (founders start at 30 kg or more: shrunk by hunger); founder-hours small or lame and alone to wolves (100 m): ${wp.toFixed(0)}, ${(wolfHunt.length / (wp / 24)).toFixed(3)} deaths a day so spent.`);
  const cats = (f: keyof Run['cats']) => sum(rs.map((r) => r.cats[f]));
  const pd = (f: keyof Run['predatorDays']) => sum(rs.map((r) => r.predatorDays[f]));
  say(`Cats: ${(pd('cat') / rs.length / 48).toFixed(1)} on the map a day, ${(pd('catNear') / rs.length / 48).toFixed(1)} within 5 km of a founder; strikes at persons ${cats('strikesPerson')} (landed ${cats('landsPerson')}), at deer ${cats('strikesDeer')}, deer killed ${cats('killsDeer')}, hares ${cats('killsHare').toFixed(0)}. Persons killed by cats a cat-year near founders: ${((dead.filter((x) => x.kind === 4 && x.hunt).length / pd('catNear')) * 365).toFixed(1)}; deer killed a cat-year on the whole map: ${((cats('killsDeer') / pd('cat')) * 365).toFixed(1)}.`);
  const wolves = (f: keyof Run['wolves']) => sum(rs.map((r) => r.wolves[f]));
  say(`Wolf packs: ${(pd('wolf') / rs.length / 48).toFixed(1)} on the map a day, ${(pd('wolfNear') / rs.length / 48).toFixed(1)} within 5 km of a founder; attacks on persons ${wolves('attacksPerson')}, deer killed ${wolves('killsDeer')}, aurochs ${wolves('killsAurochs')}.`);
  const byDay = Array.from({ length: 5 }, () => 0);
  for (const d of dead) byDay[Math.min(4, Math.floor(d.day / 10))]++;
  say(`Deaths by animals in ten-day windows: ${byDay.join(', ')}.`);
  say();
}
if (arms.length === 2) {
  const [a, b] = arms;
  say(`## ${a} against ${b}, per seed (throws pooled)`);
  say();
  say(`| measure | ${a} | ${b} | seeds higher in ${a} | p |`);
  say('|---|---|---|---|---|');
  const row = (name: string, f: (r: Run) => number) => {
    const per = seeds.map((s) => [of(a), of(b)].map((rs) => sum(rs.filter((r) => r.seed === s).map(f))));
    const diffs = per.map(([x, y]) => x - y);
    say(`| ${name} | ${sum(per.map((p) => p[0]))} | ${sum(per.map((p) => p[1]))} | ${diffs.filter((d) => d > 0).length} of ${seeds.length} (${diffs.filter((d) => d < 0).length} lower) | ${signFlip(diffs).toFixed(3)} |`);
  };
  row('alive at day 48', (r) => r.alives.at(-1)!);
  row('deaths by animals', (r) => r.dead.length);
  row('by hunting cats', (r) => r.dead.filter((d) => d.kind === 4 && d.hunt).length);
  row('by hunting wolves', (r) => r.dead.filter((d) => d.kind === 3 && d.hunt).length);
  row('cats\' strikes at persons', (r) => r.cats.strikesPerson);
  row('deer killed by cats', (r) => r.cats.killsDeer);
  row('starvation', (r) => r.deathsByCause[1]);
  row('thirst', (r) => r.deathsByCause[2]);
  row('blows', (r) => r.deathsByCause[12]);
  row('founder-days', (r) => r.founderDays);
  say();
}
console.log(lines.join('\n'));
