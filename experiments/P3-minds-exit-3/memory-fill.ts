// A description, not a check (3.7d): how full founders' association tables are, and how much of them touch
// keys take, with touch (learn) and without (touch0), on one seed.
//
//   node experiments/P3-minds-exit-3/memory-fill.ts <learn|touch0> <seed> [founders=100] [days=20]

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { MEMORY, MEMORY_COLUMNS, createMemory, cueOfKey } from '../../src/sim/mind/memory.ts';
import { CueKind, cueKind } from '../../src/sim/mind/cues.ts';

const [condition, seedArg, nArg, daysArg] = process.argv.slice(2);
const raw = JSON.parse(JSON.stringify(defaultConfig(Number(seedArg))));
raw.founders = { count: Number(nArg ?? 100), radiusM: 3000 };
const config = validateConfig(raw);
const numb = mindSystem((s) => createMemory(s, { touch: false }));
const sim = createSim(config, condition === 'touch0' ? SIM_PIPELINE.map((s) => (s.name === 'mind' ? numb : s)) : SIM_PIPELINE);
const agents = sim.state.agents;
const rows: string[] = [];
for (let day = 5; day <= Number(daysArg ?? 20); day += 5) {
  stepSim(sim, day === 5 ? 5 * config.time.ticksPerDay : 5 * config.time.ticksPerDay);
  const count = agents.column<Uint16Array>(MEMORY_COLUMNS.memCount.name).data;
  const key = agents.column<Uint32Array>(MEMORY_COLUMNS.memKey.name).data;
  let alive = 0;
  let held = 0;
  let full = 0;
  let touch = 0;
  let touchOn = 0;
  for (let s = 0; s < agents.highWater; s++) {
    if (!agents.isAlive(s)) continue;
    alive++;
    held += count[s];
    if (count[s] >= MEMORY.most) full++;
    for (let i = 0; i < MEMORY.slots; i++) {
      const k = key[s * MEMORY.slots + i];
      if (k === 0) continue;
      const kind = cueKind(cueOfKey(k));
      if (kind === CueKind.TOUCH) touch++;
      else if (kind === CueKind.TOUCH_ON) touchOn++;
    }
  }
  rows.push(`day ${day}: ${alive} alive; keys a founder ${(held / alive).toFixed(0)} of ${MEMORY.most}; at the limit ${full}; touch keys a founder ${(touch / alive).toFixed(1)}, compounds ${(touchOn / alive).toFixed(1)}`);
}
console.log(`${condition}, seed ${seedArg}\n${rows.join('\n')}`);
