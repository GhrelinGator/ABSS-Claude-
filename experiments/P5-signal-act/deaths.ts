// 5.2, added after describe.ts's results (not preregistered): S had fewer founders alive at day 48 than N (121
// against 152) and more deaths by animals (135 against 105). Do bodies die while, or soon after, signalling?
// A read-only observer after the mind system: for each body, the last tick its act was signal; for each death in
// days 1–48, its cause (when it is the tick's only death, read from body.deaths), and whether it had signalled in
// the 6 hours before. Also lexicons held at day 48.
//
//   node experiments/P5-signal-act/deaths.ts <seed>

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { LEXICON_COLUMNS, SIGNALS } from '../../src/sim/mind/signals.ts';
import { BODY_PARTS, DeathCause } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2] ?? 11);
const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const window = 6 * (perDay / 24);

let deaths = 0;
let afterSignal = 0;
let animal = 0;
let animalAfterSignal = 0;
let signalTicks = 0;
let livingTicks = 0;
const observer = defineSystem({
  name: 'experiment.signalDeaths',
  create: (sim) => {
    const agents = sim.state.agents;
    const lastSignal = new Map<number, number>();
    let prevIds = new Set<number>();
    let prevAnimal = 0;
    let prevAll = 0;
    return () => {
      const tick = sim.state.tick;
      const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
      const ids = new Set<number>();
      for (let s = 0; s < agents.highWater; s++) {
        if (agents.alive.data[s] !== 1) continue;
        const id = agents.id.data[s];
        ids.add(id);
        livingTicks++;
        if (kind[s] === Act.SIGNAL) {
          lastSignal.set(id, tick);
          signalTicks++;
        }
      }
      const tallies = Array.from(sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!());
      const all = tallies.reduce((a, b) => a + b, 0);
      const byAnimal = tallies[DeathCause.ANIMAL];
      const gone = [...prevIds].filter((id) => !ids.has(id));
      for (const id of gone) {
        deaths++;
        const t = lastSignal.get(id);
        const recent = t !== undefined && tick - t <= window;
        if (recent) afterSignal++;
        if (gone.length === 1 && all - prevAll === 1 && byAnimal - prevAnimal === 1) {
          animal++;
          if (recent) animalAfterSignal++;
        }
      }
      prevIds = ids;
      prevAll = all;
      prevAnimal = byAnimal;
    };
  },
});
const pipeline = SIM_PIPELINE.slice();
pipeline.splice(pipeline.findIndex((s) => s.name === 'mind') + 1, 0, observer);
const sim = createSim(config, pipeline);
stepSim(sim, 48 * perDay);
const agents = sim.state.agents;
const lexTok = agents.column<Uint32Array>(LEXICON_COLUMNS.lexTok.name).data;
let holders = 0;
let entries = 0;
let alive = 0;
for (let s = 0; s < agents.highWater; s++) {
  if (agents.alive.data[s] !== 1) continue;
  alive++;
  let n = 0;
  for (let e = 0; e < SIGNALS.lexicon; e++) if (lexTok[s * SIGNALS.lexicon + e] !== 0) n++;
  entries += n;
  if (n > 0) holders++;
}
console.log(
  JSON.stringify({ seed, deaths, afterSignal, animal, animalAfterSignal, signalShareOfLiving: signalTicks / livingTicks, aliveD48: alive, lexHolders: holders, lexEntries: entries }),
);
