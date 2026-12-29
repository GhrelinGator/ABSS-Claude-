// Step 4.6e's read (preregistration.md): adds up out-founders/ and out/ into logs/analysis.md.
//
//   node experiments/P4-milk-back/analyse.ts

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { DeathCause } from '../../src/sim/body/metabolism.ts';

const here = new URL('.', import.meta.url).pathname;
const lines: string[] = ['# 4.6e: milk that has stopped comes back to suckling', '', 'Written by `analyse.ts` from `out-founders/` and `out/`. Read `preregistration.md` first.', ''];
const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN);
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
const signed = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`;
const causeName = Object.fromEntries(Object.entries(DeathCause).map(([k, v]) => [v as number, k.toLowerCase()]));
/** Exact two-sided sign-flip test of paired differences. */
function signFlip(d: number[]): number {
  const n = d.length;
  const obs = Math.abs(sum(d));
  let hits = 0;
  for (let m = 0; m < 1 << n; m++) {
    let t = 0;
    for (let i = 0; i < n; i++) t += m & (1 << i) ? -d[i] : d[i];
    if (Math.abs(t) >= obs - 1e-9) hits++;
  }
  return hits / (1 << n);
}

// Founders.
interface F {
  seed: number;
  arm: string;
  die: number;
  alive: number;
  deathsByCause: number[];
  births: number[];
  relactations: number;
  digest: string;
}
const fdir = `${here}out-founders/`;
if (existsSync(fdir)) {
  const all = readdirSync(fdir).map((f) => JSON.parse(readFileSync(fdir + f, 'utf8')) as F);
  const key = (o: F) => `${o.seed}-${o.die}`;
  const built = new Map(all.filter((o) => o.arm === 'built').map((o) => [key(o), o]));
  const off = new Map(all.filter((o) => o.arm === 'off').map((o) => [key(o), o]));
  const pairs = [...built.keys()].filter((k) => off.has(k)).sort();
  const seeds = [...new Set(pairs.map((k) => Number(k.split('-')[0])))].sort((a, b) => a - b);
  const withRel = pairs.filter((k) => built.get(k)!.relactations > 0);
  const same = pairs.filter((k) => built.get(k)!.relactations === 0 && built.get(k)!.digest === off.get(k)!.digest && built.get(k)!.deathsByCause.join() === off.get(k)!.deathsByCause.join());
  const bySeed = (m: Map<string, F>, f: (o: F) => number) => seeds.map((s) => sum(pairs.filter((k) => k.startsWith(`${s}-`)).map((k) => f(m.get(k)!))));
  const aliveD = bySeed(built, (o) => o.alive).map((b, i) => b - bySeed(off, (o) => o.alive)[i]);
  lines.push('## Founders', '', `Seeds ${seeds[0]}–${seeds.at(-1)}, ${pairs.length} runs an arm (throws ${[...new Set(pairs.map((k) => k.split('-')[1]))].join(', ')}), 48 days.`, '');
  lines.push(`- **F1.** Runs with a relactation (\`built\`): ${withRel.length} of ${pairs.length}; relactations in all: ${sum(pairs.map((k) => built.get(k)!.relactations))}.`);
  lines.push(`- **F2.** Runs with none whose living, positions and deaths by cause equal \`off\`'s exactly: ${same.length} of ${pairs.length - withRel.length}.`);
  lines.push(`- **F3.** Alive at day 48: ${sum(pairs.map((k) => built.get(k)!.alive))} (\`built\`) against ${sum(pairs.map((k) => off.get(k)!.alive))} (\`off\`), sign-flip p ${signFlip(aliveD).toFixed(3)} over ${seeds.length} seeds.`);
  const causes = built.get(pairs[0])!.deathsByCause.length;
  const parts: string[] = [];
  for (let c = 0; c < causes; c++) {
    const b = bySeed(built, (o) => o.deathsByCause[c]);
    const o = bySeed(off, (q) => q.deathsByCause[c]);
    if (sum(b) + sum(o) === 0) continue;
    parts.push(`${causeName[c] ?? c} ${sum(b)} against ${sum(o)} (p ${signFlip(b.map((x, i) => x - o[i])).toFixed(2)})`);
  }
  lines.push(`- Deaths by cause: ${parts.join('; ')}.`, `- Births: ${sum(pairs.map((k) => built.get(k)!.births[1]))} against ${sum(pairs.map((k) => off.get(k)!.births[1]))}.`, '');
}

// Villages.
interface Restart {
  tick: number;
  id: number;
  ageYears: number;
  daysSinceDelivered: number;
  ownYoung: boolean;
  mostPerDay: number;
  takenKg: number;
  days: number;
}
interface Phase {
  years: number;
  born: number;
  died: number;
  alive: number;
  deathsByCause: number[];
  deathsByAge: number[];
  relactations: number;
  restarts: Restart[];
  hash: string;
}
const vdir = `${here}out/`;
if (existsSync(vdir)) {
  const all = readdirSync(vdir).map((f) => JSON.parse(readFileSync(vdir + f, 'utf8')) as { seed: number; arm: string; site: boolean } & Record<string, Phase>);
  const seeds = [...new Set(all.filter((o) => o.site).map((o) => o.seed))].sort((a, b) => a - b).filter((s) => ['built', 'off'].every((a) => all.some((o) => o.seed === s && o.arm === a && o.site)));
  const of = (a: string) => seeds.map((s) => all.find((o) => o.seed === s && o.arm === a)!);
  const RUNGS = ['whole', 'food-0', 'water-0', 'fed-0'];
  const under5 = (p: Phase) => sum(p.deathsByAge.slice(0, 5));
  lines.push('## Villages', '', `Valleys ${seeds.join(', ')}, raised 25 years in each arm, then four years a rung. Growth: births less deaths a village-year. A model year is 48 real days; under 5 model years is of suckling age (suckling is offered under 4.17).`, '');
  const rel = (a: string, ph: string) => of(a).map((o) => o[ph].relactations);
  lines.push(`- **V1.** Relactations in the raising (\`built\`): ${rel('built', 'raising').join(', ')} (${sum(rel('built', 'raising'))} in all); \`off\` ${sum(rel('off', 'raising'))}.`);
  const rs = of('built').flatMap((o) => ['raising', ...RUNGS].flatMap((ph) => o[ph].restarts));
  const followed = rs.filter((r) => r.days >= 29 || r.mostPerDay >= 0.1);
  lines.push(`- **V2.** Of ${rs.length} breasts that started again (raising and rungs), ${rs.filter((r) => r.mostPerDay >= 0.1).length} reached 0.1 kg a day within 30 days (${followed.length} followed 30 days or reaching it); median most a day ${[...rs.map((r) => r.mostPerDay)].sort((a, b) => a - b)[Math.floor(rs.length / 2)]?.toFixed(3) ?? '–'} kg; milk taken from them in those days ${sum(rs.map((r) => r.takenKg)).toFixed(1)} kg in all. With a child of her own under 5 alive: ${rs.filter((r) => r.ownYoung).length}; median ${[...rs.map((r) => r.daysSinceDelivered)].sort((a, b) => a - b)[Math.floor(rs.length / 2)]?.toFixed(0) ?? '–'} days since she last delivered; ages ${rs.length ? `${Math.min(...rs.map((r) => r.ageYears)).toFixed(0)}–${Math.max(...rs.map((r) => r.ageYears)).toFixed(0)}` : '–'} model years.`);
  const gone = ['food-0', 'water-0', 'fed-0'];
  const u5 = (a: string) => sum(of(a).flatMap((o) => gone.map((g) => under5(o[g]))));
  const change = 100 * (1 - u5('built') / u5('off'));
  lines.push(`- **V3.** Deaths under 5 model years over food-0, water-0 and fed-0: ${u5('built')} (\`built\`) against ${u5('off')} (\`off\`), ${Math.abs(change).toFixed(0)}% ${change >= 0 ? 'fewer' : 'more'}.`);
  // Added in 4.6e-read, after the first results: the rungs start from the raising's end, whose queue of waiting
  // pregnancies differs by arm (E0 lets one birth through every 30 days), so babies at risk differ. Weighed per birth,
  // and the ages of the dead read in real days (a model year is 48 real days).
  const born = (a: string) => sum(of(a).flatMap((o) => gone.map((g) => o[g].born)));
  lines.push(`- Births in those three rungs: ${born('built')} against ${born('off')}; under-5 dead a birth ${(u5('built') / born('built')).toFixed(2)} against ${(u5('off') / born('off')).toFixed(2)}. By valley (built − off births in \`whole\`): ${of('built').map((o, i) => `${o.whole.born - of("off")[i].whole.born >= 0 ? "+" : "−"}${Math.abs(o.whole.born - of("off")[i].whole.born)}`).join(', ')}.`);
  const bins = (a: string) => [0, 1, 2, 3, 4].map((b) => sum(of(a).flatMap((o) => gone.map((g) => o[g].deathsByAge[b] ?? 0))));
  lines.push(`- Under-5 dead by real days of life (0–47, 48–95, 96–143, 144–191, 192–239): \`built\` ${bins('built').join(', ')}; \`off\` ${bins('off').join(', ')}.`);
  const byPhase = (ph: string) => of('built').flatMap((o) => o[ph].restarts);
  lines.push(`- Breasts started again in each rung (\`built\`; reached 0.1 kg a day; milk taken in 30 days, kg; of a woman with a child of her own under 5 alive): ${RUNGS.map((ph) => `${ph} ${byPhase(ph).length} (${byPhase(ph).filter((r) => r.mostPerDay >= 0.1).length}; ${sum(byPhase(ph).map((r) => r.takenKg)).toFixed(0)}; ${byPhase(ph).filter((r) => r.ownYoung).length})`).join(', ')}.`, '');
  lines.push('| phase | `built`: growth (valleys at 0 or more), under 5 dead, relactations | `off` | p (sign-flip, growth) |', '|---|---|---|---|');
  for (const ph of ['raising', ...RUNGS]) {
    const g = (a: string) => of(a).map((o) => (o[ph].born - o[ph].died) / o[ph].years);
    const cell = (a: string) => `**${signed(mean(g(a)))}** (${g(a).filter((x) => x >= 0).length} of ${seeds.length}), ${sum(of(a).map((o) => under5(o[ph])))}, ${sum(of(a).map((o) => o[ph].relactations))}`;
    lines.push(`| ${ph} | ${cell('built')} | ${cell('off')} | ${signFlip(g('built').map((x, i) => x - g('off')[i])).toFixed(3)} |`);
  }
  lines.push('');
  for (const ph of gone) {
    const by = (a: string) => {
      const t = of(a).reduce((acc, o) => acc.map((x, i) => x + (o[ph].deathsByCause[i] ?? 0)), new Array(of(a)[0][ph].deathsByCause.length).fill(0) as number[]);
      return t.map((n, i) => (n > 0 ? `${causeName[i] ?? i} ${n}` : '')).filter(Boolean).join(', ');
    };
    lines.push(`- ${ph}, deaths by cause: \`built\` ${by('built')}; \`off\` ${by('off')}.`);
  }
  lines.push('');
}
mkdirSync(`${here}logs`, { recursive: true });
writeFileSync(`${here}logs/analysis.md`, `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
