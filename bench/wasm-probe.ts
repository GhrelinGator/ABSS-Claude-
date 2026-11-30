// Roadmap 7.0's groundwork (D-072, docs/DESIGN.md §1.9.4): what WebAssembly gains on the kernel under
// valuing, the association table's probe-and-add, against the same algorithm in TypeScript on V8.
//
//   node bench/wasm-probe.ts [founders=500] [warmDays=4] [seed=11] [reps=15]
//
// Warms founders as bench/mind-loops.ts does, takes every living mind's real table (keys and "now"
// predictions), and builds a stream of lookups in agent order: each key a mind holds, and the same cue
// with another act kind (mostly not held), the mix valuing meets. Then it times one pass over the stream
// in TypeScript (written like memory.ts: a closure over typed arrays), in WebAssembly compiled by clang
// from `bench/wasm-probe/table.c`, and natively from the same C, best of `reps` passes each, and checks
// that all three add up to the same bits.
//
// clang compiles C with LLVM, the back end Rust uses for wasm32, so the WebAssembly here stands in for
// what the port's Rust would compile to. It is one kernel, not the mind: §1.9 says how far it carries.
// Needs clang with the wasm32 target and wasm-ld; without them it says so and stops. Nothing in src/
// uses any of this.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defaultConfig, validateConfig } from '../src/sim/config.ts';
import { createSim, stepSim } from '../src/sim/sim.ts';
import { SIM_PIPELINE } from '../src/sim/pipeline.ts';
import { MEMORY, MEMORY_COLUMNS } from '../src/sim/mind/memory.ts';
import { CHANNELS } from '../src/sim/mind/interoception.ts';
import { BODY_COLUMNS, Sex } from '../src/sim/body/metabolism.ts';
import { LAKE_EYASI_TEMPERATURE } from '../src/sim/world/climate.ts';
import { getMachineInfo } from '../src/harness/manifest.ts';

const N = Number(process.argv[2] ?? 500);
const WARM_DAYS = Number(process.argv[3] ?? 4);
const seed = Number(process.argv[4] ?? 11);
const REPS = Math.max(1, Number(process.argv[5] ?? 15));
const S = MEMORY.slots;
const LOG2_S = 9;
const MASK = S - 1;
const SOURCE = new URL('./wasm-probe/table.c', import.meta.url).pathname;

function tool(name: string, args: string[]): boolean {
  try {
    execFileSync(name, args, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}
if (!tool('clang', ['--version']) || !tool('wasm-ld', ['--version'])) {
  console.log('bench/wasm-probe: needs clang (with the wasm32 target) and wasm-ld on the PATH; not found, so nothing was measured.');
  process.exit(0);
}

// ---- real tables

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 5000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const sim = createSim(validateConfig(raw), SIM_PIPELINE);
stepSim(sim, WARM_DAYS * sim.config.time.ticksPerDay);
const agents = sim.state.agents;
const alive = agents.alive.data;
const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
const keys = agents.column<Uint32Array>(MEMORY_COLUMNS.memKey.name).data.slice(0, agents.highWater * S);
const nowCol = agents.column<Float32Array>(MEMORY_COLUMNS.memNow.name).data.slice(0, agents.highWater * S * CHANNELS);

// Each held key, then the same cue with another act kind; agent by agent, in slot order.
const pairs: number[] = [];
let minds = 0;
for (let a = 0; a < agents.highWater; a++) {
  if (alive[a] !== 1 || sex[a] === Sex.NONE) continue;
  minds++;
  for (let i = 0; i < S; i++) {
    const k = keys[a * S + i];
    if (k === 0) continue;
    pairs.push(a, k);
    pairs.push(a, ((k & ~0xf) | (((k & 0xf) + 7) & 0xf)) >>> 0);
  }
}
const stream = Uint32Array.from(pairs);
const lookups = stream.length / 2;

// ---- TypeScript, written as memory.ts writes it

function makeLookup() {
  let key: Uint32Array = keys;
  let now: Float32Array = nowCol;
  function probeStart(k: number): number {
    return Math.imul(k, 0x9e3779b1) >>> (32 - LOG2_S);
  }
  function find(a: number, k: number): number {
    const base = a * S;
    let i = probeStart(k);
    for (;;) {
      const kk = key[base + i];
      if (kk === k) return base + i;
      if (kk === 0) return -1;
      i = (i + 1) & MASK;
    }
  }
  function addNow(a: number, k: number, out: Float64Array, o: number): boolean {
    const s = find(a, k);
    if (s < 0) return false;
    const f = s * CHANNELS;
    for (let ch = 0; ch < CHANNELS; ch++) out[o + ch] += now[f + ch];
    return true;
  }
  return function lookup(st: Uint32Array, n: number, out: Float64Array): number {
    key = keys;
    now = nowCol;
    let hits = 0;
    for (let q = 0; q < n; q++) if (addNow(st[2 * q], st[2 * q + 1], out, 0)) hits++;
    return hits;
  };
}

function best(run: () => void): number {
  let ms = Infinity;
  for (let r = 0; r < REPS; r++) {
    const t = performance.now();
    run();
    const d = performance.now() - t;
    if (d < ms) ms = d;
  }
  return ms;
}

const lookupTs = makeLookup();
const outTs = new Float64Array(CHANNELS);
let hitsTs = 0;
const tsMs = best(() => {
  outTs.fill(0);
  hitsTs = lookupTs(stream, lookups, outTs);
});

// ---- WebAssembly and native, from the same C

// The WebAssembly global's types live in TypeScript's DOM library, which this project's type check
// leaves out (lib es2023, D-013), so the little used here is declared here.
interface WasmMemory {
  readonly buffer: ArrayBuffer;
  grow(pages: number): number;
}
interface WasmGlobal {
  readonly value: unknown;
}
interface WasmApi {
  instantiate(bytes: Uint8Array, imports: object): Promise<{ instance: { exports: Record<string, unknown> } }>;
}
const wasm = (globalThis as unknown as { WebAssembly: WasmApi }).WebAssembly;

const dir = mkdtempSync(join(tmpdir(), 'abss-wasm-probe-'));
try {
  const wasmPath = join(dir, 'table.wasm');
  execFileSync('clang', [
    '--target=wasm32', '-O3', '-nostdlib', '-ffp-contract=off',
    '-Wl,--no-entry', '-Wl,--export=lookup', '-Wl,--export=__heap_base',
    '-o', wasmPath, SOURCE,
  ]);
  const wasmBytes = readFileSync(wasmPath);
  const { instance } = await wasm.instantiate(wasmBytes, {});
  const memory = instance.exports.memory as WasmMemory;
  const lookupWasm = instance.exports.lookup as (key: number, now: number, stream: number, n: number, out: number) => number;
  const heapBase = (instance.exports.__heap_base as WasmGlobal).value as number;
  const align = (x: number) => (x + 15) & ~15;
  const keyAt = align(heapBase);
  const nowAt = align(keyAt + keys.byteLength);
  const streamAt = align(nowAt + nowCol.byteLength);
  const outAt = align(streamAt + stream.byteLength);
  const need = outAt + CHANNELS * 8;
  if (need > memory.buffer.byteLength) memory.grow(Math.ceil((need - memory.buffer.byteLength) / 65536));
  new Uint32Array(memory.buffer, keyAt, keys.length).set(keys);
  new Float32Array(memory.buffer, nowAt, nowCol.length).set(nowCol);
  new Uint32Array(memory.buffer, streamAt, stream.length).set(stream);
  const outWasm = new Float64Array(memory.buffer, outAt, CHANNELS);
  let hitsWasm = 0;
  const wasmMs = best(() => {
    outWasm.fill(0);
    hitsWasm = lookupWasm(keyAt, nowAt, streamAt, lookups, outAt);
  });

  const nativePath = join(dir, 'table');
  execFileSync('clang', ['-O3', '-ffp-contract=off', '-DNATIVE_MAIN', '-o', nativePath, SOURCE]);
  writeFileSync(join(dir, 'key.bin'), keys);
  writeFileSync(join(dir, 'now.bin'), nowCol);
  writeFileSync(join(dir, 'stream.bin'), stream);
  const printed = execFileSync(nativePath, [join(dir, 'key.bin'), join(dir, 'now.bin'), join(dir, 'stream.bin'), String(REPS)]).toString().trim().split(' ');
  const nativeMs = Number(printed[0]);
  const hitsNative = Number(printed[1]);
  const outNative = new Float64Array(new BigUint64Array(printed.slice(2).map((h) => BigInt(`0x${h}`))).buffer);

  const same = (a: Float64Array, b: Float64Array) => a.every((v, i) => Object.is(v, b[i]));
  const identical = hitsTs === hitsWasm && hitsTs === hitsNative && same(outTs, outWasm) && same(outTs, outNative);
  if (!identical) console.log(`  sums: TypeScript ${[...outTs].join(' ')}; WebAssembly ${[...outWasm].join(' ')}; native ${[...outNative].join(' ')}`);
  const machine = getMachineInfo();
  const ns = (ms: number) => ((ms * 1e6) / lookups).toFixed(1);
  console.log(`bench/wasm-probe: ${minds} minds after ${WARM_DAYS} days (${N} founders, seed ${seed}, the Hadza's temperatures); ${lookups} lookups, ${((100 * hitsTs) / lookups).toFixed(0)}% held; best of ${REPS}`);
  console.log(`machine: ${machine.cpu} (${machine.cores} cores), Node ${machine.node}; ${execFileSync('clang', ['--version']).toString().split('\n')[0]}`);
  console.log(`  TypeScript on V8   ${tsMs.toFixed(2).padStart(7)} ms  ${ns(tsMs).padStart(5)} ns a lookup`);
  console.log(`  WebAssembly        ${wasmMs.toFixed(2).padStart(7)} ms  ${ns(wasmMs).padStart(5)} ns a lookup  ×${(tsMs / wasmMs).toFixed(2)} against TypeScript`);
  console.log(`  native (x86-64)    ${nativeMs.toFixed(2).padStart(7)} ms  ${ns(nativeMs).padStart(5)} ns a lookup  ×${(tsMs / nativeMs).toFixed(2)}`);
  console.log(`  the same bits from all three: ${identical ? 'yes' : 'NO'} (hits ${hitsTs}, ${hitsWasm}, ${hitsNative})`);
  if (!identical) process.exitCode = 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
