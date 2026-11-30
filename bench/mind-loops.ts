// Roadmap 7.0's groundwork (Q13, D-057, D-072): the mind's hot loops alone, measured on the real pipeline,
// so the WebAssembly port has a before to be measured against (docs/DESIGN.md §1.9).
//
//   node bench/mind-loops.ts [founders=500] [warmDays=4] [seed=11] [rounds=2] [radiusM=5000]
//
// Founders are placed in the Hadza's temperatures, as founders' runs are (D-068), and the whole pipeline
// runs `warmDays` days so the association tables, place memory and hidden-cause nodes hold what a few days
// of living puts in them. The state is then saved, and the next simulated day is run from that snapshot
// `rounds` times with every system timed, and once more under V8's sampling profiler. Every pass runs the
// same day from the same state, so each must end on the same state hash (it is checked), and a port
// measured with the same arguments runs exactly this workload: a port that is bit-identical prints the
// same hash.
//
// The profile splits the mind system's time among its doors: the look (`perceive`), learning from the act
// that ended (`learn`), recalling remembered things (`recall`), valuing and choosing (`begin` and `choose`,
// which calls `predict` once a candidate), gathering candidates, reading the drives, and the acts' own
// physics (`run`). V8's profiler gives an inlined function's time to its caller, so `find` (the table's
// probe) shows up inside `predict`, `update` and the rest; run with `node --no-turbo-inlining` to see the
// helpers separately (slower, and the shares shift, so it is for locating, not for the before).
//
// No simulation code is changed or wrapped: the profiler samples from outside.

import { Session } from 'node:inspector/promises';
import type { Profiler } from 'node:inspector';
import { defaultConfig, validateConfig } from '../src/sim/config.ts';
import { createSim, hashSim, loadSim, saveSim, stepSim } from '../src/sim/sim.ts';
import type { Sim, StepProbe } from '../src/sim/sim.ts';
import { SIM_PIPELINE } from '../src/sim/pipeline.ts';
import { ActTally } from '../src/sim/mind/acts.ts';
import { MIND_PARTS } from '../src/sim/mind/mind.ts';
import { MEMORY_COLUMNS } from '../src/sim/mind/memory.ts';
import { BODY_COLUMNS, Sex } from '../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../src/sim/world/climate.ts';
import { getMachineInfo } from '../src/harness/manifest.ts';

const N = Number(process.argv[2] ?? 500);
const WARM_DAYS = Number(process.argv[3] ?? 4);
const seed = Number(process.argv[4] ?? 11);
const ROUNDS = Math.max(1, Number(process.argv[5] ?? 2));
const radiusM = Number(process.argv[6] ?? 5000);
const BUDGET_US = 6.94; // DESIGN.md §1.7
const SAMPLE_US = 100;

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;

const t0 = performance.now();
const warm = createSim(config, SIM_PIPELINE);
stepSim(warm, WARM_DAYS * perDay);
const warmS = (performance.now() - t0) / 1000;
const snapshot = saveSim(warm);

function tallyOf(sim: Sim): Float64Array {
  return sim.state.parts.find((p) => p.name === MIND_PARTS.acts)!.readings!() as Float64Array;
}

/** What the minds hold at the start of the measured day. */
function holdings(sim: Sim): { alive: number; keys: number; full: number; nodes: number } {
  const agents = sim.state.agents;
  const alive = agents.alive.data;
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const count = agents.column<Uint16Array>(MEMORY_COLUMNS.memCount.name).data;
  const nodeId = agents.column<Uint32Array>(MEMORY_COLUMNS.nodeId.name).data;
  const width = MEMORY_COLUMNS.nodeId.width;
  let n = 0;
  let keys = 0;
  let full = 0;
  let nodes = 0;
  for (let a = 0; a < agents.highWater; a++) {
    if (alive[a] !== 1 || sex[a] === Sex.NONE) continue;
    n++;
    keys += count[a];
    if (count[a] >= 384) full++;
    for (let j = 0; j < width; j++) if (nodeId[a * width + j] !== 0) nodes++;
  }
  return { alive: n, keys: n ? keys / n : 0, full, nodes: n ? nodes / n : 0 };
}

interface Pass {
  ms: number[];
  agentTicks: number;
  decisions: number;
  awake: number;
  hash: string;
}

/** One measured day from the snapshot, every system timed; with `profile`, under the sampling profiler too. */
async function pass(session: Session | null): Promise<{ pass: Pass; profile: Profiler.Profile | null; wallMs: number }> {
  const sim = loadSim(snapshot, SIM_PIPELINE);
  const tally = tallyOf(sim);
  const decisions0 = tally[ActTally.DECISIONS];
  const awake0 = tally[ActTally.AWAKE_TICKS];
  const ms = new Array<number>(sim.pipeline.length).fill(0);
  let entered = 0;
  const probe: StepProbe = {
    enter() {
      entered = performance.now();
    },
    exit(i) {
      ms[i] += performance.now() - entered;
    },
  };
  let agentTicks = 0;
  if (session) await session.post('Profiler.start');
  const start = performance.now();
  for (let t = 0; t < perDay; t++) {
    agentTicks += sim.state.agents.count;
    stepSim(sim, 1, session ? undefined : probe);
  }
  const wallMs = performance.now() - start;
  const profile = session ? (await session.post('Profiler.stop')).profile : null;
  return {
    pass: {
      ms,
      agentTicks,
      decisions: tally[ActTally.DECISIONS] - decisions0,
      awake: tally[ActTally.AWAKE_TICKS] - awake0,
      hash: hashSim(sim),
    },
    profile,
    wallMs,
  };
}

// ---- the profile, read

/** The mind's doors, by function name and file (see the header). The first found from the root wins. */
const DOORS: ReadonlyArray<[string, string, string]> = [
  ['look', 'perceive', '/mind/perception.ts'],
  ['learn', 'learn', '/mind/memory.ts'],
  ['recall', 'recall', '/mind/memory.ts'],
  ['value and choose', 'begin', '/mind/memory.ts'],
  ['value and choose', 'choose', '/mind/choice.ts'],
  ['gather candidates', 'gatherCandidates', '/mind/choice.ts'],
  ['drives', 'read', '/mind/interoception.ts'],
  ['drives', 'refresh', '/mind/interoception.ts'],
  ['acts (physics)', 'runAct', '/mind/acts.ts'],
  ['acts (physics)', 'run', '/mind/acts.ts'],
  ['acts (physics)', 'refresh', '/mind/acts.ts'],
];
const ROWS = ['look', 'learn', 'recall', 'value and choose', 'gather candidates', 'drives', 'acts (physics)', 'the loop itself'];

function fileOf(url: string): string {
  const i = url.indexOf('/src/');
  if (i >= 0) return url.slice(i + 5);
  const j = url.lastIndexOf('/');
  return j >= 0 ? url.slice(j + 1) : url || '(native)';
}

interface Read {
  total: number;
  mind: number;
  doors: Map<string, number>;
  files: Map<string, number>;
  leaves: Map<string, number>;
  /** Self time of what runs in "the loop itself", by function. */
  loop: Map<string, number>;
}

function readProfile(profile: Profiler.Profile): Read {
  const byId = new Map<number, Profiler.ProfileNode>();
  const parent = new Map<number, number>();
  for (const node of profile.nodes) {
    byId.set(node.id, node);
    for (const c of node.children ?? []) parent.set(c, node.id);
  }
  // Time a sample stands for: the delta to the next sample (the last takes the mean).
  const samples = profile.samples ?? [];
  const deltas = profile.timeDeltas ?? [];
  const meanDelta = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : SAMPLE_US;
  const out: Read = { total: 0, mind: 0, doors: new Map(), files: new Map(), leaves: new Map(), loop: new Map() };
  const stack: Profiler.ProfileNode[] = [];
  for (let s = 0; s < samples.length; s++) {
    const us = s + 1 < deltas.length ? deltas[s + 1] : meanDelta;
    out.total += us;
    stack.length = 0;
    for (let id: number | undefined = samples[s]; id !== undefined; id = parent.get(id)) stack.push(byId.get(id)!);
    stack.reverse();
    const inMind = stack.findIndex((n) => n.callFrame.url.endsWith('/src/sim/mind/mind.ts'));
    if (inMind < 0) continue;
    out.mind += us;
    let door = 'the loop itself';
    for (let k = inMind; k < stack.length && door === 'the loop itself'; k++) {
      const f = stack[k].callFrame;
      for (const [row, name, file] of DOORS) {
        if (f.functionName === name && f.url.endsWith(file)) {
          door = row;
          break;
        }
      }
    }
    out.doors.set(door, (out.doors.get(door) ?? 0) + us);
    const leaf = stack[stack.length - 1].callFrame;
    const file = leaf.url ? fileOf(leaf.url) : leaf.functionName || '(native)';
    out.files.set(file, (out.files.get(file) ?? 0) + us);
    const name = `${leaf.functionName || '(anonymous)'} ${leaf.url ? `${fileOf(leaf.url)}:${leaf.lineNumber + 1}` : ''}`;
    out.leaves.set(name, (out.leaves.get(name) ?? 0) + us);
    if (door === 'the loop itself') out.loop.set(name, (out.loop.get(name) ?? 0) + us);
  }
  return out;
}

// ---- run

const before = holdings(loadSim(snapshot, SIM_PIPELINE));
const passes: Pass[] = [];
for (let r = 0; r < ROUNDS; r++) passes.push((await pass(null)).pass);
const session = new Session();
session.connect();
await session.post('Profiler.enable');
await session.post('Profiler.setSamplingInterval', { interval: SAMPLE_US });
const profiled = await pass(session);
session.disconnect();
const hashes = new Set([...passes.map((p) => p.hash), profiled.pass.hash]);
if (hashes.size !== 1) throw new Error(`bench/mind-loops: passes from one snapshot ended on different states (${[...hashes].join(', ')}).`);

const machine = getMachineInfo();
const mindIndex = SIM_PIPELINE.findIndex((d) => d.name === 'mind');
const p0 = passes[0];
const ticks = perDay;
const perAgent = (ms: number) => (ms * 1000) / p0.agentTicks;
console.log(`bench/mind-loops: ${N} founders in a ${radiusM} m disc, seed ${seed}, the Hadza's temperatures; ${WARM_DAYS} days to warm (${warmS.toFixed(0)} s), then day ${WARM_DAYS + 1} from a snapshot, ${ROUNDS} timed passes and one profiled`);
console.log(`machine: ${machine.cpu} (${machine.cores} cores), Node ${machine.node}`);
console.log(`at the snapshot: ${before.alive} alive; association keys held ${before.keys.toFixed(0)} a mind (of 512 slots; ${before.full} at the 384 where forgetting starts); hidden-cause nodes ${before.nodes.toFixed(1)} a mind`);
console.log(`the day: ${(p0.agentTicks / ticks).toFixed(1)} agents alive on average, ${p0.decisions} decisions, ${(p0.decisions / p0.awake).toFixed(3)} per awake agent-tick; state hash after it ${p0.hash} (same in every pass)`);
console.log('');
console.log('Timed passes, µs per agent-tick:');
const world = (p: Pass) => p.ms.reduce((a, ms, i) => (SIM_PIPELINE[i].name.startsWith('body.') || i === mindIndex || SIM_PIPELINE[i].name === 'founders' ? a : a + ms), 0);
const bodies = (p: Pass) => p.ms.reduce((a, ms, i) => (SIM_PIPELINE[i].name.startsWith('body.') ? a + ms : a), 0);
for (const [r, p] of passes.entries()) {
  const all = p.ms.reduce((a, b) => a + b, 0);
  console.log(
    `  pass ${r + 1}: mind ${perAgent(p.ms[mindIndex]).toFixed(2)} (${((p.ms[mindIndex] * 1000) / p.decisions).toFixed(1)} µs a decision), world ${perAgent(world(p)).toFixed(2)}, bodies ${perAgent(bodies(p)).toFixed(2)}, all ${perAgent(all).toFixed(2)} against ${BUDGET_US} (§1.7)`,
  );
}
const fastest = passes.reduce((a, p) => (p.ms.reduce((x, y) => x + y, 0) < a.ms.reduce((x, y) => x + y, 0) ? p : a));
console.log(
  `  by system (fastest pass): ${SIM_PIPELINE.map((d, i) => [d.name, perAgent(fastest.ms[i])] as const)
    .filter(([, us]) => us >= 0.05)
    .sort((a, b) => b[1] - a[1])
    .map(([name, us]) => `${name} ${us.toFixed(2)}`)
    .join(', ')}`,
);
const mindMs = Math.min(...passes.map((p) => p.ms[mindIndex]));
const read = readProfile(profiled.profile!);
console.log('');
console.log(`Profiled pass (sampling every ${SAMPLE_US} µs; ${(profiled.wallMs / 1000).toFixed(1)} s, the mind ${((100 * read.mind) / read.total).toFixed(0)}% of samples). The mind's time by door, scaled to the fastest timed pass:`);
console.log(`  ${'door'.padEnd(20)} ${'share'.padStart(6)} ${'µs/agent-tick'.padStart(14)} ${'µs/decision'.padStart(12)}`);
for (const row of ROWS) {
  const us = read.doors.get(row) ?? 0;
  const share = us / read.mind;
  console.log(
    `  ${row.padEnd(20)} ${(100 * share).toFixed(1).padStart(5)}% ${perAgent(share * mindMs).toFixed(2).padStart(14)} ${((share * mindMs * 1000) / p0.decisions).toFixed(1).padStart(12)}`,
  );
}
const loopTop = [...read.loop].sort((a, b) => b[1] - a[1]).slice(0, 4);
console.log(`  (the loop itself, mostly: ${loopTop.map(([n, us]) => `${n} ${((100 * us) / read.mind).toFixed(1)}%`).join('; ')})`);
console.log('');
console.log("The mind's time by the file the processor was in (self time):");
for (const [file, us] of [...read.files].sort((a, b) => b[1] - a[1]).slice(0, 14)) {
  console.log(`  ${(100 * us / read.mind).toFixed(1).padStart(5)}%  ${file}`);
}
console.log('');
console.log("The mind's busiest functions (self time; inlined helpers count in their callers):");
for (const [name, us] of [...read.leaves].sort((a, b) => b[1] - a[1]).slice(0, 18)) {
  console.log(`  ${(100 * us / read.mind).toFixed(1).padStart(5)}%  ${name}`);
}
