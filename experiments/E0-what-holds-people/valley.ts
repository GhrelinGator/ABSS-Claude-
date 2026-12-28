// E0: raise one valley, or live one of its futures. Each step writes its result and is skipped if it is there already, so a
// run cut off carries on where it was.
//
//   node experiments/E0-what-holds-people/valley.ts <seed> raised          (or alone: the raising with no one learning by watching)
//   node experiments/E0-what-holds-people/valley.ts <seed> <future>        (futures.ts; the save it opens first)
//   node experiments/E0-what-holds-people/valley.ts <seed> all[:4]         both raisings and every future, 4 side by side, then pack
//   node experiments/E0-what-holds-people/valley.ts <seed> all+props[:4]   the same, and the props pulled one at a time
//   node experiments/E0-what-holds-people/valley.ts <seed> pack            every result of the valley into data/<seed>.json.gz
//
// The whole experiment on GitHub: node scripts/compute.ts send e0 experiments/E0-what-holds-people/run.json (D-140).
//
// Raising is the same to the bit every time, so a saved village need not be kept: raise it again.
//
// E0_OUT is where results and saved villages go (default out/ beside this file); E0_YEARS=raise,open,gone,wells,props shortens a rehearsal.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { gunzipSync, gzipSync } from 'node:zlib';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import { hashSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { FUTURES, PROPS, RAISINGS, YEARS } from './futures.ts';
import { ageOf, begin, open, persons, save } from './lib.ts';
import type { Meta, Village } from './lib.ts';
import { live } from './watch.ts';
import type { Year } from './watch.ts';

const seed = Number(process.argv[2]);
const steps = process.argv.slice(3);
const root = process.env.E0_OUT ?? new URL('./out/', import.meta.url).pathname;
const dir = `${root.replace(/\/$/, '')}/${seed}`;
mkdirSync(dir, { recursive: true });
const short = (process.env.E0_YEARS ?? '').split(',').map(Number);
// A rehearsal's years stand in the order raise,open,gone,wells,props.
const years = (part: keyof typeof YEARS): number => short[(['raise', 'open', 'gone', 'wells', 'props'] as const).indexOf(part)] || YEARS[part];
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

function raise(name: string): void {
  if (existsSync(`${dir}/${name}.json`)) return;
  const v = begin(seed, RAISINGS[name]);
  if (v === null) {
    put(`${name}.json`, JSON.stringify({ seed, site: false }));
    console.log(seed, 'has no site');
    return;
  }
  const ownWayFrom = 5;
  const all = years('raise');
  const log: unknown[] = [];
  const line = (offset: number) => (y: Year) => {
    log.push({ ...y, year: y.year + offset });
    const n = y.year + offset;
    if (n % 5 === 0 || n === all) console.log(`${seed} ${name}, year ${n}: ${y.alive} alive, ${y.children} under 10, ${y.grown} grown, home at night ${(100 * y.home).toFixed(0)}%, the net's share of water ${(100 * y.netWaterShare).toFixed(0)}% and of food ${((100 * y.netKcal) / (y.netKcal + y.eatenKcal)).toFixed(0)}%; living mostly off it: ${y.leaning[1]} for water, ${y.leaning[0]} for food, of ${y.leaning[2]}; ${secs()} s`);
  };
  live(v, Math.min(all, ownWayFrom), line(0));
  let result: Record<string, unknown> = {};
  if (all > ownWayFrom) {
    v.rules = { ...v.rules, night: 'mostly' };
    result = live(v, all - ownWayFrom, line(ownWayFrom)).result;
  }
  const ages = persons(v.sim).map((s) => Number(ageOf(v.sim, s).toFixed(1))).sort((a, b) => a - b);
  if (name === 'raised') keep(name, v);
  put(`${name}.json`, JSON.stringify({ seed, site: true, home: v.meta.home, years: all, ages, born: v.meta.born.length, log, last: result, hash: hashSim(v.sim), seconds: Number(secs()) }));
}

/** All of a finished valley's results in one small file, the one that is committed. */
function pack(): void {
  const have = (n: string) => existsSync(`${dir}/${n}.json`);
  if (!have('raised')) return;
  const read = (n: string) => JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8')) as Record<string, unknown>;
  const all = { raised: read('raised'), alone: have('alone') ? read('alone') : null, futures: {} as Record<string, unknown>, props: {} as Record<string, unknown> };
  if (all.raised.site !== false && !Object.keys(FUTURES).every(have)) return;
  for (const n of Object.keys(FUTURES).filter(have)) all.futures[n] = read(n);
  for (const n of Object.keys(PROPS).filter(have)) all.props[n] = read(n);
  // What was kept of the last twenty years of raising is in its log, year by year.
  delete all.raised.last;
  if (all.alone !== null) delete all.alone.last;
  const data = process.env.E0_DATA ?? new URL('./data/', import.meta.url).pathname;
  mkdirSync(data, { recursive: true });
  writeFileSync(`${data.replace(/\/$/, '')}/${seed}.json.gz`, gzipSync(JSON.stringify(all), { level: 9 }));
}

function future(name: string): void {
  const f = FUTURES[name] ?? PROPS[name];
  if (f === undefined) throw new Error(`No future ${name}: ${[...Object.keys(FUTURES), ...Object.keys(PROPS)].join(' ')}`);
  if (existsSync(`${dir}/${name}.json`)) return;
  if (!existsSync(`${dir}/${f.from}.bin.gz`)) {
    console.log(seed, name, `waits for ${f.from}`);
    return;
  }
  const v = open(saved(f.from), f.rules);
  if (f.throw !== undefined) rethrow(v.sim, f.throw);
  const part = name.split('-')[0];
  const { result } = live(v, part === 'gone' ? years('gone') : part === 'wells' ? years('wells') : part === 'prop' ? years('props') : years('open') + (name.startsWith('open-many') ? years('gone') : 0));
  if (f.keep) keep(name, v);
  put(`${name}.json`, JSON.stringify({ name, ...result, hash: hashSim(v.sim), seconds: Number(secs()) }));
  const g = (l: unknown) => (l as number[]).map((q) => q.toFixed(2)).join('/');
  console.log(`${seed} ${name}: alive ${(result.alive as number[]).join('/')} of ${result.there} | company ${g(result.real)}, beyond chance ${g(result.excess)}, the closest over others ${g(result.closest)} | home at night ${g(result.home)} | median km ${(result.median as number[]).map((m) => (m / 1000).toFixed(1)).join('/')}${result.wells ? ` | wells ${JSON.stringify((({ people, pairs, together }) => ({ people, pairs, together }))(result.wells as { people: number; pairs: number; together: number }))}` : ''} | ${secs()} s`);
}

/** Both raisings and every future (and the props pulled), `n` side by side, each in a process of its own; one that opens another's end waits for it. */
async function together(n: number, props: boolean): Promise<void> {
  const futures = { ...FUTURES, ...(props ? PROPS : {}) };
  // Those that others wait for first, then the longest first, so the machine is not left with one long one at the end.
  const order = Object.keys(futures).sort((a, b) => Number(futures[b].keep ?? false) - Number(futures[a].keep ?? false) || futures[b].years - futures[a].years);
  const left = new Set([...Object.keys(RAISINGS), ...order]);
  const ready = (x: string): boolean => {
    const f = futures[x];
    return f === undefined || (existsSync(`${dir}/${f.from}.bin.gz`) && existsSync(`${dir}/${f.from}.json`));
  };
  let failed = 0;
  let busy = 0;
  const worker = async (): Promise<void> => {
    while (left.size > 0) {
      const name = [...left].find(ready);
      if (name === undefined) {
        // Only futures that wait for another are left: look again in a while, unless nothing under way can bring it.
        if (busy === 0) return;
        await new Promise((r) => setTimeout(r, 2000));
        continue;
      }
      left.delete(name);
      busy++;
      const code = await new Promise<number>((done) => spawn(process.execPath, ['--no-warnings', process.argv[1], String(seed), name], { stdio: 'inherit' }).on('close', (c) => done(c ?? 1)));
      busy--;
      if (code !== 0) {
        failed++;
        console.log(`${seed} ${name} failed`);
      }
    }
  };
  await Promise.all(Array.from({ length: n }, worker));
  if (failed > 0) process.exitCode = 1;
}

for (const step of steps) {
  const all = /^all(\+props)?(?::(\d+))?$/.exec(step);
  if (all) await together(Number(all[2] ?? 1), all[1] !== undefined);
  else if (step in RAISINGS) raise(step);
  else if (step !== 'pack') future(step);
  if (all || step === 'pack') pack();
}
