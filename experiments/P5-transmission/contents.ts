// Added after the first results (5.4, 2026-12-25): no thing heard of was entered on any of 16 seeds, so this reads what
// the messages decoded in T held, to say which of §6.8.7's three parts was missing. Read-only: an observer before the
// mind system keeps each waiting message and the listener's place; one after it sees which were decoded this tick.
//
//   node experiments/P5-transmission/contents.ts <seed> [days=48]
//   node experiments/P5-transmission/contents.ts summary
//
// Writes out/contents-<seed>.json (not committed). The run is T's (the pipeline as built), and its hash is unchanged by
// the observers. A message's parts: a mime; a pointing at a class (a cell, object or group the speaker saw); a pointing
// at the speaker's place, and whether that place is the listener's own as it decodes; tokens. A class or a place said by
// token can enter only if the token is read, which the tallies count.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig, worldWidthM } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { CueKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { HEARD_COLUMNS, MESSAGE_SLOTS, POINT_PLACE } from '../../src/sim/mind/message.ts';
import { PERCEPTION } from '../../src/sim/mind/perception.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const here = new URL('.', import.meta.url).pathname;
const out = `${here}out/`;
const KEYS = ['decoded', 'mime', 'classPointed', 'placePointed', 'placeElsewhere', 'withToken', 'classAndElsewhere', 'allThree'] as const;

if (process.argv[2] === 'summary') summary();
else run(Number(process.argv[2] ?? 11), Number(process.argv[3] ?? 48));

function run(seed: number, DAYS: number): void {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.founders = { count: 100, radiusM: 3000 };
  raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
  const config = validateConfig(raw);
  const placeColumns = Math.ceil(worldWidthM(config) / PERCEPTION.placeM);
  const r = Object.fromEntries(KEYS.map((k) => [k, 0])) as Record<string, number>;
  type Pending = { id: number; mime: boolean; cls: boolean; place: number; tok: boolean };
  let pending = new Map<number, Pending>();
  const before = defineSystem({
    name: 'experiment.contentsBefore',
    create: (sim) => () => {
      const a = sim.state.agents;
      const H = HEARD_COLUMNS;
      const n = a.column<Uint8Array>(H.heardN.name).data;
      const src = a.column<Uint8Array>(H.heardPtSrc.name).data;
      const pc = a.column<Uint32Array>(H.heardPtCue.name).data;
      const tok = a.column<Uint32Array>(H.heardTok.name).data;
      const mime = a.column<Uint8Array>(H.heardMime.name).data;
      pending = new Map();
      for (let s = 0; s < a.highWater; s++) {
        if (a.alive.data[s] !== 1 || n[s] === 0) continue;
        const p: Pending = { id: a.id.data[s], mime: false, cls: false, place: -1, tok: false };
        for (let q = 0; q < n[s]; q++) {
          const j = s * MESSAGE_SLOTS + q;
          if (mime[j] !== 0) p.mime = true;
          if (tok[j] !== 0) p.tok = true;
          if (src[j] === POINT_PLACE) p.place = cuePayload(pc[j]);
          else if (src[j] !== 0 && cueKind(pc[j]) === CueKind.CLASS) p.cls = true;
        }
        pending.set(s, p);
      }
    },
  });
  const after = defineSystem({
    name: 'experiment.contentsAfter',
    create: (sim) => () => {
      const a = sim.state.agents;
      const n = a.column<Uint8Array>(HEARD_COLUMNS.heardN.name).data;
      for (const [s, p] of pending) {
        if (a.id.data[s] !== p.id || n[s] !== 0) continue;
        // Decoded this tick, at the place where the listener stood as the tick began (no one moves before the look).
        r.decoded++;
        if (p.mime) r.mime++;
        if (p.cls) r.classPointed++;
        if (p.tok) r.withToken++;
        if (p.place >= 0) {
          r.placePointed++;
          const mine = Math.floor(lastY.get(s)! / PERCEPTION.placeM) * placeColumns + Math.floor(lastX.get(s)! / PERCEPTION.placeM);
          if (p.place !== mine) {
            r.placeElsewhere++;
            if (p.cls) r.classAndElsewhere++;
            if (p.cls && p.mime) r.allThree++;
          }
        }
      }
    },
  });
  const lastX = new Map<number, number>();
  const lastY = new Map<number, number>();
  const where = defineSystem({
    name: 'experiment.contentsWhere',
    create: (sim) => () => {
      const a = sim.state.agents;
      const x = a.column<Float64Array>('x').data;
      const y = a.column<Float64Array>('y').data;
      lastX.clear();
      lastY.clear();
      for (const s of pending.keys()) {
        lastX.set(s, x[s]);
        lastY.set(s, y[s]);
      }
    },
  });
  const pipeline = SIM_PIPELINE.slice();
  const m = pipeline.findIndex((s) => s.name === 'mind');
  pipeline.splice(m, 0, before, where);
  pipeline.splice(m + 3, 0, after);
  const sim = createSim(config, pipeline);
  stepSim(sim, DAYS * config.time.ticksPerDay);
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}contents-${seed}.json`, JSON.stringify({ seed, ...r }));
  console.log(`contents seed ${seed}: ${KEYS.map((k) => `${k} ${r[k]}`).join(', ')}`);
}

function summary(): void {
  const rows = readdirSync(out)
    .filter((f) => f.startsWith('contents-'))
    .map((f) => JSON.parse(readFileSync(`${out}${f}`, 'utf8')));
  const sum = (k: string) => rows.reduce((a, x) => a + x[k], 0);
  console.log(`Messages decoded in T on ${rows.length} seeds, by what they held (added after the first results, \`contents.ts\`):\n`);
  console.log('| decoded | a mime | a class pointed at | the speaker\'s place pointed at | of them not the listener\'s | and a class | and a mime too | a token |');
  console.log('|---|---|---|---|---|---|---|---|');
  console.log(`| ${['decoded', 'mime', 'classPointed', 'placePointed', 'placeElsewhere', 'classAndElsewhere', 'allThree', 'withToken'].map(sum).join(' | ')} |`);
}
