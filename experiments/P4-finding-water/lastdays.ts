// Run on 4.4o's branch before 4.4p, seeds 91–96 (docs/TUNING_LOG.md T-052).
// Side item 37's first look (exploratory, read-only): of founders who die of thirst, what happened from the time thirst
// pressed for good: did they see water, remember any, how far was it, and what did they do?
//
//   node experiments/P4-finding-water/lastdays.ts <seed> [die=0] [days=48]

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ACT_COLUMNS, Act } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { Channel } from '../../src/sim/mind/interoception.ts';
import { ClassKind, CueKind, classKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { BODY_COLUMNS, BODY_PARTS, Sex } from '../../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { POOL_LAYERS } from '../../src/sim/world/pools.ts';

const [seed, die, days] = [Number(process.argv[2]), Number(process.argv[3] ?? 0), Number(process.argv[4] ?? 48)];
const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const isWater = (c: number) => cueKind(c) === CueKind.CLASS && classKind(cuePayload(c)) === ClassKind.WATER;

interface Spell {
  /** Tick thirst last rose past a third, and the drive then. */
  from: number;
  /** Real distance to the nearest water anywhere, m, as it began. */
  real: number;
  /** Choices, those with water in the look and the nearest it was, those with remembered water offered and the nearest, and walks toward either. */
  n: number;
  seen: number;
  seenAt: number;
  recalled: number;
  recalledAt: number;
  toward: number;
  drinks: number;
  acts: Record<number, number>;
  x: number;
  y: number;
  far: number;
}
const spells = new Map<number, Spell>();
const everDeep = new Set<number>();
const everSeen = new Set<number>();
const open = new Map<number, Spell>();
const watch = (m: Memory): Memory => {
  const own = Object.create(m) as Memory;
  own.recall = (slot, look, cands, drives, offset) => {
    let near = Infinity;
    for (let i = 0; i < cands.n; i++) if (isWater(cands.cue[i]) && cands.dist[i] < near) near = cands.dist[i];
    m.recall!(slot, look, cands, drives, offset);
    const id = agents.id.data[slot];
    if (near < Infinity) everSeen.add(id);
    const t = drives[offset + Channel.THIRST];
    if (t < 1 / 3) {
      spells.delete(id);
      return;
    }
    let s = spells.get(id);
    if (!s) {
      const [x, y] = [px()[slot], py()[slot]];
      s = { from: sim.state.tick, real: nearestWater(x, y), n: 0, seen: 0, seenAt: Infinity, recalled: 0, recalledAt: Infinity, toward: 0, drinks: 0, acts: {}, x, y, far: 0 };
      spells.set(id, s);
    }
    s.n++;
    const d = Math.hypot(px()[slot] - s.x, py()[slot] - s.y);
    if (d > s.far) s.far = d;
    if (near < Infinity) {
      s.seen++;
      if (near < s.seenAt) s.seenAt = near;
    }
    let there = Infinity;
    for (let i = 0; i < cands.n; i++) if (cands.place[i] !== 0 && isWater(cands.cue[i]) && cands.dist[i] < there) there = cands.dist[i];
    if (there < Infinity) {
      s.recalled++;
      if (there < s.recalledAt) s.recalledAt = there;
    }
    open.set(slot, s);
  };
  return own;
};
const sim = createSim(validateConfig(raw), SIM_PIPELINE.map((s) => (s.name === 'mind' ? mindSystem((sm) => watch(createMemory(sm))) : s)));
const agents = sim.state.agents;
const px = () => agents.column<Float64Array>('x').data;
const py = () => agents.column<Float64Array>('y').data;
const { widthCells: W, heightCells: H, cellSizeM: CS } = sim.config.world;
const kind = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
const pool = sim.state.world.layer<Float32Array>(POOL_LAYERS.pool);
const running = sim.state.world.layer<Uint8Array>(POOL_LAYERS.running);
/** The real distance to the nearest cell with water to drink, m, by rings out to 12 km. */
function nearestWater(x: number, y: number): number {
  const ci = Math.floor(x / CS);
  const cj = Math.floor(y / CS);
  let best = Infinity;
  for (let r = 0; r <= 120; r++) {
    if (best < (r - 1) * CS) break;
    for (let j = cj - r; j <= cj + r; j++) {
      if (j < 0 || j >= H) continue;
      for (let i = ci - r; i <= ci + r; i += j === cj - r || j === cj + r ? 1 : 2 * r || 1) {
        if (i < 0 || i >= W) continue;
        const k = j * W + i;
        if (kind[k] === Water.DRY && !(pool[k] >= 0.05) && running[k] !== 1) continue;
        const dx = Math.max(i * CS - x, 0, x - (i + 1) * CS);
        const dy = Math.max(j * CS - y, 0, y - (j + 1) * CS);
        const d = Math.hypot(dx, dy);
        if (d < best) best = d;
      }
    }
  }
  return best;
}
const deaths = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
stepSim(sim, 1);
if (die > 0) {
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + die * 1000 + seed) >>> 0;
  for (const domain of Object.values(StreamDomain)) if (!keep.includes(domain)) seedStream(sim.state.streams, domain * STREAM_WORDS, s, domain, 0);
  const rng = agents.column<Uint32Array>('rng').data;
  for (let a = 0; a < agents.highWater; a++) if (agents.alive.data[a] === 1) seedStream(rng, a * STREAM_WORDS, s, 0x40000000 + agents.id.data[a], 0);
}
const ids = () => {
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const l = new Map<number, number>();
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) l.set(agents.id.data[s], s);
  return l;
};
let alive = ids();
const dead: Record<string, unknown>[] = [];
for (let t = 1; t < days * 144; t++) {
  open.clear();
  const before = deaths[2];
  const at = new Map([...alive].map(([id, s]) => [id, [px()[s], py()[s]]]));
  stepSim(sim, 1);
  const k = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const on = agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
  for (const [slot, s] of open) {
    if (agents.alive.data[slot] !== 1) continue;
    s.acts[k[slot]] = (s.acts[k[slot]] ?? 0) + 1;
    if (isWater(on[slot])) {
      if (k[slot] === Act.CONSUME) {
        s.drinks++;
        everDeep.add(agents.id.data[slot]);
      } else if (k[slot] === Act.APPROACH) s.toward++;
    }
  }
  const now = ids();
  const gone = [...alive.keys()].filter((id) => !now.has(id));
  // Of those gone this tick, as many as thirst took: those whose spell of thirst had lasted longest.
  const took = gone.map((id) => ({ id, s: spells.get(id) })).filter((g) => g.s !== undefined).sort((a, b) => a.s!.from - b.s!.from).slice(0, deaths[2] - before);
  for (const { id, s } of took) {
    const [x, y] = at.get(id)!;
    dead.push({ id, days: (sim.state.tick - s!.from) / 144, realThen: s!.real, realAtDeath: nearestWater(x, y), far: s!.far, choices: s!.n, seen: s!.seen, seenAt: s!.seenAt === Infinity ? null : s!.seenAt, recalled: s!.recalled, recalledAt: s!.recalledAt === Infinity ? null : s!.recalledAt, toward: s!.toward, drinks: s!.drinks, everDeep: everDeep.has(id), everSeen: everSeen.has(id), acts: s!.acts, tick: sim.state.tick });
  }
  alive = now;
}
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${seed}-${die}.json`, `${JSON.stringify({ seed, die, alive: alive.size, dead })}\n`);
console.log(seed, die, 'alive', alive.size, 'dead of thirst', dead.length);
