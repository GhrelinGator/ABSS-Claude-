// E0: raise one valley, or live one of its futures. Each step writes its result and is skipped if it is there already, so a
// run cut off carries on where it was.
//
//   node experiments/E0-what-holds-people/valley.ts <seed> raise
//   node experiments/E0-what-holds-people/valley.ts <seed> <future>        (futures.ts; raise first)
//   node experiments/E0-what-holds-people/valley.ts <seed> all             raise, then every future, then pack
//   node experiments/E0-what-holds-people/valley.ts <seed> pack            every result of the valley into data/<seed>.json.gz
//
// Raising is the same to the bit every time, so a saved village need not be kept: raise it again.
//
// E0_OUT is where results and saved villages go (default out/ beside this file); E0_YEARS=raise,open,gone,wells shortens a rehearsal.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { FUTURES, RAISED, YEARS } from './futures.ts';
import { ageOf, begin, open, perYear, persons, save } from './lib.ts';
import type { Meta, Village } from './lib.ts';
import { live } from './watch.ts';

const seed = Number(process.argv[2]);
const steps = process.argv.slice(3);
const root = process.env.E0_OUT ?? new URL('./out/', import.meta.url).pathname;
const dir = `${root.replace(/\/$/, '')}/${seed}`;
mkdirSync(dir, { recursive: true });
const short = (process.env.E0_YEARS ?? '').split(',').map(Number);
// A rehearsal's years stand in the order raise,open,gone,wells.
const years = (part: keyof typeof YEARS): number => (short[(['raise', 'open', 'gone', 'wells'] as const).indexOf(part)] || YEARS[part]);
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0);

function put(name: string, data: string | Uint8Array): void {
  writeFileSync(`${dir}/${name}.part`, data);
  renameSync(`${dir}/${name}.part`, `${dir}/${name}`);
}
function keep(name: string, v: Village): void {
  const s = save(v);
  put(`${name}.bin.gz`, gzipSync(s.state, { level: 1 }));
  put(`${name}.meta.json`, JSON.stringify(s.meta));
}
function saved(name: string): { state: Uint8Array; meta: Meta } {
  return { state: gunzipSync(readFileSync(`${dir}/${name}.bin.gz`)), meta: JSON.parse(readFileSync(`${dir}/${name}.meta.json`, 'utf8')) as Meta };
}

/** Every die but the land's and the weather's thrown again (D-126). */
function rethrow(sim: Sim, n: number): void {
  const land: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + n * 1000 + sim.config.seed) >>> 0;
  for (const domain of Object.values(StreamDomain)) if (!land.includes(domain)) seedStream(sim.state.streams, domain * STREAM_WORDS, s, domain, 0);
  const { agents } = sim.state;
  const rng = agents.column<Uint32Array>('rng').data;
  for (const a of persons(sim)) seedStream(rng, a * STREAM_WORDS, s, StreamDomain.AGENT, agents.id.data[a]);
}

function raise(): void {
  if (existsSync(`${dir}/raised.json`)) return;
  const v = begin(seed, RAISED);
  if (v === null) {
    put('raised.json', JSON.stringify({ seed, site: false }));
    console.log(seed, 'has no site');
    return;
  }
  const ownWayFrom = 5;
  const all = years('raise');
  const log: unknown[] = [];
  const line = (offset: number) => (y: { year: number; alive: number; grown: number; children: number; born: number; home: number; netWaterShare: number; netKcal: number; eatenKcal: number }) => {
    log.push({ ...y, year: y.year + offset });
    const n = y.year + offset;
    if (n % 5 === 0 || n === all) console.log(`${seed} year ${n}: ${y.alive} alive, ${y.children} under 10, ${y.grown} grown, home at night ${(100 * y.home).toFixed(0)}%, the net's share of water ${(100 * y.netWaterShare).toFixed(0)}% and of food ${((100 * y.netKcal) / (y.netKcal + y.eatenKcal)).toFixed(0)}%, ${secs()} s`);
  };
  live(v, Math.min(all, ownWayFrom), line(0));
  let result: Record<string, unknown> = {};
  if (all > ownWayFrom) {
    v.rules = { ...v.rules, night: 'mostly' };
    result = live(v, all - ownWayFrom, line(ownWayFrom)).result;
  }
  const ages = persons(v.sim).map((s) => Number(ageOf(v.sim, s).toFixed(1))).sort((a, b) => a - b);
  keep('raised', v);
  put('raised.json', JSON.stringify({ seed, site: true, home: v.meta.home, years: all, ages, born: v.meta.born.length, log, last: result, hash: hashSim(v.sim), seconds: Number(secs()) }));
}

/** All of a finished valley's results in one small file, the one that is committed. */
function pack(): void {
  const names = Object.keys(FUTURES).filter((n) => existsSync(`${dir}/${n}.json`));
  if (!existsSync(`${dir}/raised.json`)) return;
  const read = (n: string) => JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8')) as Record<string, unknown>;
  const r = read('raised');
  if (r.site !== false && names.length < Object.keys(FUTURES).length) return;
  const data = process.env.E0_DATA ?? new URL('./data/', import.meta.url).pathname;
  mkdirSync(data, { recursive: true });
  // What was kept of the last twenty years of raising is in its log, year by year.
  delete r.last;
  writeFileSync(`${data.replace(/\/$/, '')}/${seed}.json.gz`, gzipSync(JSON.stringify({ raised: r, futures: Object.fromEntries(names.map((n) => [n, read(n)])) }), { level: 9 }));
}

function future(name: string): void {
  const f = FUTURES[name];
  if (f === undefined) throw new Error(`No future ${name}: ${Object.keys(FUTURES).join(' ')}`);
  if (existsSync(`${dir}/${name}.json`)) return;
  if (!existsSync(`${dir}/${f.from}.bin.gz`)) {
    console.log(seed, name, `waits for ${f.from}`);
    return;
  }
  const v = open(saved(f.from), f.rules);
  if (f.throw !== undefined) rethrow(v.sim, f.throw);
  const part = name.split('-')[0];
  const { result } = live(v, part === 'gone' ? years('gone') : part === 'wells' ? years('wells') : years('open') + (name.startsWith('open-many') ? years('gone') : 0));
  if (f.keep) keep(name, v);
  put(`${name}.json`, JSON.stringify({ name, ...result, hash: hashSim(v.sim), seconds: Number(secs()) }));
  const g = (l: unknown) => (l as number[]).map((q) => q.toFixed(2)).join('/');
  console.log(`${seed} ${name}: alive ${(result.alive as number[]).join('/')} of ${result.there} | company beyond chance ${g(result.excess)} (away ${g(result.awayExcess)}) | home at night ${g(result.home)} | median km ${(result.median as number[]).map((m) => (m / 1000).toFixed(1)).join('/')}${result.wells ? ` | wells ${JSON.stringify((({ people, pairs, together }) => ({ people, pairs, together }))(result.wells as { people: number; pairs: number; together: number }))}` : ''} | ${secs()} s`);
}

for (const step of steps) {
  if (step === 'raise' || step === 'all') raise();
  if (step === 'all') for (const name of Object.keys(FUTURES)) future(name);
  else if (step !== 'raise' && step !== 'pack') future(step);
  if (step === 'all' || step === 'pack') pack();
}
void perYear;
void stepSim;
