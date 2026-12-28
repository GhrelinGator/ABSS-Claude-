// A pilot by script (exploratory; nothing in src/ changes; docs/DECISIONS.md D-146, Q32): babies suckle at whomever they lie
// against, their mothers' milk dries up for want of taking, and they starve at the breast. What if a baby were drawn only to
// someone who makes milk, as newborns are to the smell of a nursing breast?
//
//   node experiments/P4-ladder/milk.ts <seed> <any|milk> [years to raise=25] [years after=4]
//   node experiments/P4-ladder/milk.ts sum                adds up out-milk/*.json into logs/milk.md
//
//   any    as built (§5.17.1)      milk   sucklingPull only toward a person who makes or holds milk

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { RAISING, WHOLE, ageOf, begin, open, persons, save } from '../E0-what-holds-people/lib.ts';
import type { Rules, Shares, Village } from '../E0-what-holds-people/lib.ts';
import { live } from '../E0-what-holds-people/watch.ts';
import { BODY_PARTS } from '../../src/sim/body/metabolism.ts';

const here = new URL('.', import.meta.url).pathname;
const RUNGS: Record<string, Partial<Shares>> = { whole: {}, 'food-0': { food: 0 }, 'water-0': { water: 0 }, 'fed-0': { food: 0, water: 0 } };
interface Out {
  seed: number;
  arm: string;
  raised: { people: number; young: number; born: number; infantDeaths: number };
  rungs: Record<string, { born: number; died: number; infantDeaths: number; years: number; alive: number }>;
}
if (process.argv[2] === 'sum') sum();
else {
  const [seed, arm] = [Number(process.argv[2]), process.argv[3]];
  const RAISE = Number(process.argv[4] ?? 25);
  const AFTER = Number(process.argv[5] ?? 4);
  if (arm !== 'any' && arm !== 'milk') throw new Error(`no arm ${arm}`);
  const UP: Rules = { ...RAISING, love: 'built', milkOnly: arm === 'milk' };
  // Deaths under two years of age, from the bodies' own count by age.
  const infants = (v: Village) => {
    const ages = v.sim.state.parts.find((p) => p.name === BODY_PARTS.deathAges)!.readings!();
    return ages[0] + ages[1];
  };
  const v = begin(seed, UP);
  if (v === null) throw new Error(`${seed} has no site`);
  live(v, Math.min(5, RAISE));
  if (RAISE > 5) {
    v.rules = { ...v.rules, night: 'mostly' };
    live(v, RAISE - 5);
  }
  const there = persons(v.sim);
  const out: Out = { seed, arm, raised: { people: there.length, young: there.filter((s) => ageOf(v.sim, s) < 10).length, born: v.meta.born.length, infantDeaths: infants(v) }, rungs: {} };
  const saved = save(v);
  for (const [name, share] of Object.entries(RUNGS)) {
    const c = open(structuredClone(saved), { ...UP, share: { ...WHOLE, ...share } });
    const was = infants(c);
    const { seen } = live(c, AFTER);
    out.rungs[name] = {
      born: seen.years.reduce((a, y) => a + y.born, 0),
      died: seen.years.reduce((a, y) => a + y.deaths.reduce((p, q) => p + q, 0), 0),
      infantDeaths: infants(c) - was,
      years: AFTER,
      alive: seen.years.at(-1)!.alive,
    };
    console.log(seed, arm, name, JSON.stringify(out.rungs[name]));
  }
  mkdirSync(`${here}out-milk`, { recursive: true });
  writeFileSync(`${here}out-milk/${arm}-${seed}.json`, `${JSON.stringify(out)}\n`);
}

function sum(): void {
  const all = readdirSync(`${here}out-milk`).map((f) => JSON.parse(readFileSync(`${here}out-milk/${f}`, 'utf8')) as Out);
  const seeds = [...new Set(all.map((o) => o.seed))].sort((a, b) => a - b).filter((s) => ['any', 'milk'].every((a) => all.some((o) => o.seed === s && o.arm === a)));
  const of = (a: string) => seeds.map((s) => all.find((o) => o.seed === s && o.arm === a)!);
  const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
  const signed = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`;
  const lines = ['# A pilot: babies drawn only to someone who makes milk', '', `Exploratory; written by \`milk.ts sum\`. Valleys ${seeds.join(', ')}, raised 25 years in each arm, then four years with a support gone. Growth: births less deaths a village-year.`, ''];
  lines.push('| | drawn to anyone it lies against (as built) | only to someone who makes milk |', '|---|---|---|');
  lines.push(`| people after 25 years | ${mean(of('any').map((o) => o.raised.people)).toFixed(1)} | ${mean(of('milk').map((o) => o.raised.people)).toFixed(1)} |`);
  for (const r of Object.keys(RUNGS)) {
    const g = (a: string) => of(a).map((o) => (o.rungs[r].born - o.rungs[r].died) / o.rungs[r].years);
    const cell = (a: string) => `growth **${signed(mean(g(a)))}** (0 or more in ${g(a).filter((x) => x >= 0).length} of ${seeds.length}); under two: ${of(a).reduce((q, o) => q + o.rungs[r].infantDeaths, 0)} died, of ${of(a).reduce((q, o) => q + o.rungs[r].died, 0)} in all; ${of(a).reduce((q, o) => q + o.rungs[r].born, 0)} born |`;
    lines.push(`| ${r} | ${cell('any')} ${cell('milk')}`);
  }
  mkdirSync(`${here}logs`, { recursive: true });
  writeFileSync(`${here}logs/milk.md`, `${lines.join('\n')}\n`);
  console.log(lines.join('\n'));
}
