// Side item 35, a pilot (exploratory, script only; nothing in src/ changes): what if a thirsty body were born drinking the
// water that touches it, as a newborn here is born sucking the body that touches it? The term is sucklingPull's own
// (DESIGN.md §5.17.1): P × need², on consume within 0.4 m, with P = 1, the middle of what founders draw for that dial.
//
//   node experiments/P4-untried/reflex.ts <seed> <A|W|WF> [days=48]
//   node experiments/P4-untried/reflex.ts sum                          adds up out-reflex/*.json into logs/reflex.md
//
//   A    as built      W    thirst, on water at hand      WF    the same, and hunger on any food at hand, poison and all

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_TALLY_PART, Act, ActTally } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const here = new URL('.', import.meta.url).pathname;
const TOUCH_M = 0.4;
const PULL = 1;
const CAUSES = ['', 'hunger', 'thirst', 'heat', 'cold', 'blood loss', 'infection', 'lightning', 'old age', 'birth defects', 'poison', 'animals', 'blows'];
const ARMS = ['A', 'W', 'WF'] as const;
interface Out {
  seed: number;
  arm: string;
  /** Alive at the end of each day. */
  alive: number[];
  deaths: number[];
  kcal: number;
  waterKg: number;
  days: number;
}

if (process.argv[2] === 'sum') sum();
else {
  const [seed, arm, days] = [Number(process.argv[2]), process.argv[3], Number(process.argv[4] ?? 48)];
  if (!(ARMS as readonly string[]).includes(arm)) throw new Error(`no arm ${arm}`);
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const is = (c: number, ...kinds: number[]) => cueKind(c) === CueKind.CLASS && kinds.includes(classKind(cuePayload(c)));
  const born = (m: Memory): Memory => {
    const own = Object.create(m) as Memory;
    own.recall = (slot, look, cands, drives, offset) => {
      m.recall!(slot, look, cands, drives, offset);
      if (arm === 'A') return;
      const thirst = PULL * drives[offset + Channel.THIRST] ** 2;
      const hunger = PULL * drives[offset + Channel.HUNGER] ** 2;
      for (let i = 0; i < cands.n; i++) {
        if (cands.act[i] !== Act.CONSUME || cands.dist[i] > TOUCH_M) continue;
        if (is(cands.cue[i], ClassKind.WATER)) cands.innate[i] += thirst;
        else if (arm === 'WF' && is(cands.cue[i], ClassKind.PLANT, ClassKind.CARCASS, ClassKind.FOOD)) cands.innate[i] += hunger;
      }
    };
    return own;
  };
  const sim = createSim(validateConfig(raw), SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((sm) => born(createMemory(sm))) : s)));
  const { agents, parts } = sim.state;
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const deaths = parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
  const tally = parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
  const alive: number[] = [];
  let personDays = 0;
  for (let d = 0; d < days; d++) {
    stepSim(sim, sim.config.time.ticksPerDay);
    let n = 0;
    for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) n++;
    alive.push(n);
    personDays += n;
  }
  mkdirSync(`${here}out-reflex`, { recursive: true });
  const out: Out = { seed, arm, alive, deaths: [...deaths], kcal: tally[ActTally.KCAL], waterKg: tally[ActTally.WATER_KG], days: personDays };
  writeFileSync(`${here}out-reflex/${seed}-${arm}.json`, `${JSON.stringify(out)}\n`);
}

function sum(): void {
  const all = readdirSync(`${here}out-reflex`).map((f) => JSON.parse(readFileSync(`${here}out-reflex/${f}`, 'utf8')) as Out);
  const seeds = [...new Set(all.map((o) => o.seed))].sort((a, b) => a - b).filter((s) => ARMS.every((a) => all.some((o) => o.seed === s && o.arm === a)));
  const of = (a: string) => seeds.map((s) => all.find((o) => o.seed === s && o.arm === a)!);
  const total = (l: Out[], f: (o: Out) => number) => l.reduce((x, o) => x + f(o), 0);
  const lines = ['# Side item 35, the pilot: a body born drinking the water that touches it', '', `Exploratory; written by \`reflex.ts sum\`. Seeds ${seeds.join(', ')}; 100 founders each, 48 days, the Hadza's temperatures.`, ''];
  lines.push(`| arm | alive at day 10 | 20 | 30 | 48 | worlds with more alive than A at 48 | ${[1, 2, 10, 11, 12, 4].map((c) => `died of ${CAUSES[c]}`).join(' | ')} | kcal a founder-day | water drunk, kg |`, `|---|---|---|---|---|---|${'---|'.repeat(8)}`);
  for (const a of ARMS) {
    const l = of(a);
    const more = l.filter((o, i) => o.alive.at(-1)! > of('A')[i].alive.at(-1)!).length;
    lines.push(`| ${a} | ${[10, 20, 30, 48].map((d) => total(l, (o) => o.alive[d - 1])).join(' | ')} | ${a === 'A' ? '' : `${more} of ${seeds.length}`} | ${[1, 2, 10, 11, 12, 4].map((c) => total(l, (o) => o.deaths[c])).join(' | ')} | ${(total(l, (o) => o.kcal) / total(l, (o) => o.days)).toFixed(0)} | ${(total(l, (o) => o.waterKg) / total(l, (o) => o.days)).toFixed(2)} |`);
  }
  mkdirSync(`${here}logs`, { recursive: true });
  writeFileSync(`${here}logs/reflex.md`, `${lines.join('\n')}\n`);
  console.log(lines.join('\n'));
}
