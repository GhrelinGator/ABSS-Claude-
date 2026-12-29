// 4.6g: why water at hand goes undrunk in thirst. Read-only (the hash at the end is a plain run's): for every choice of a founder at a thirst of a third or
// more with water within reach (2 m), the value choose() gives each candidate, rebuilt from the same predictions,
// innate terms and dials, and the chance the drink had. Prints a summary and the five commonest winners.
//
//   node experiments/P4-finding-water/athand.ts <seed> [days=48]

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { Act } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { ENTRY_LENGTH, createMemory, keyOf } from '../../src/sim/mind/memory.ts';
import type { Memory } from '../../src/sim/mind/memory.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { Candidates, restlessWorth, unmetNeed, valueOf } from '../../src/sim/mind/choice.ts';
import { ClassKind, CueKind, PERCEIVED_CLASSES, classKind, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { writeFileSync, mkdirSync } from 'node:fs';

const [seed, days] = [Number(process.argv[2]), Number(process.argv[3] ?? 48)];
const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const isWater = (c: number) => cueKind(c) === CueKind.CLASS && classKind(cuePayload(c)) === ClassKind.WATER;
const ACT_NAMES = Object.fromEntries(Object.entries(Act).map(([k, v]) => [v, k]));
const nameOf = (c: number) => (cueKind(c) === CueKind.CLASS ? PERCEIVED_CLASSES[cuePayload(c)].name : `kind ${cueKind(c)}`);

let cands: Candidates | null = null;
const d = new Float64Array(CHANNELS);
let slotNow = -1;
let thirsty = false;
let i = 0;
let pred = new Float64Array(0);
let spread = new Float64Array(0);
let memory: Memory;
const rows: Record<string, unknown>[] = [];
const sim = createSim(
  validateConfig(raw),
  SIM_PIPELINE.map((s) =>
    s.name === 'mind'
      ? mindSystem((sm) => {
          const m = createMemory(sm);
          memory = m;
          const own = Object.create(m) as Memory;
          own.recall = (slot, look, c, drives, offset) => {
            m.recall(slot, look, c, drives, offset);
            cands = c;
            for (let ch = 0; ch < CHANNELS; ch++) d[ch] = drives[offset + ch];
            thirsty = d[Channel.THIRST] >= 1 / 3;
            slotNow = slot;
          };
          own.begin = (slot, look) => {
            m.begin(slot, look);
            i = 0;
          };
          own.predict = (c, act, distM, out, there, cred) => {
            m.predict(c, act, distM, out, there, cred);
            if (!thirsty || cands === null) return;
            const n = cands.n;
            if (i === 0) {
              pred = new Float64Array(n * (CHANNELS + 2));
              spread = new Float64Array(n);
            }
            pred.set(out.subarray(0, CHANNELS + 2), i * (CHANNELS + 2));
            i++;
            if (i < n) return;
            let w = -1;
            for (let k = 0; k < n; k++) if (cands.act[k] === Act.CONSUME && isWater(cands.cue[k]) && cands.place[k] === 0 && cands.dist[k] <= 2) w = k;
            if (w < 0) return;
            const dials = memory.dials;
            const predicted = new Float64Array(n * CHANNELS);
            const v = new Float64Array(n);
            for (let k = 0; k < n; k++) {
              const p = pred.subarray(k * (CHANNELS + 2), (k + 1) * (CHANNELS + 2));
              v[k] = valueOf(d, 0, p, 0, dials.riskTolerance);
              spread[k] = Math.sqrt(Math.max(0, p[CHANNELS]));
              for (let ch = 0; ch < CHANNELS; ch++) predicted[k * CHANNELS + ch] = p[ch];
            }
            const weight = dials.curiosity + (dials.needCuriosity > 0 ? dials.needCuriosity * unmetNeed(d, 0, predicted, n) : 0);
            const restless = dials.restlessness > 0 ? restlessWorth(d, 0, dials.restlessness) : 0;
            let best = -Infinity;
            let bi = -1;
            const tot = new Float64Array(n);
            for (let k = 0; k < n; k++) {
              tot[k] = v[k] + weight * spread[k] + cands.innate[k] + (cands.act[k] === Act.EXPLORE ? restless : 0);
              if (tot[k] > best) {
                best = tot[k];
                bi = k;
              }
            }
            let sum = 0;
            for (let k = 0; k < n; k++) sum += Math.exp((tot[k] - best) / dials.explorationTemperature);
            const pw = Math.exp((tot[w] - best) / dials.explorationTemperature) / sum;
            const pw0 = pred.subarray(w * (CHANNELS + 2), (w + 1) * (CHANNELS + 2));
            const e = new Float64Array(ENTRY_LENGTH);
            const held = memory.entry(slotNow, keyOf(cands.cue[w], Act.CONSUME), e);
            const key = held ? { nowCold: e[Channel.COLD], laterCold: e[CHANNELS + Channel.COLD], nowThirst: e[Channel.THIRST], laterThirst: e[CHANNELS + Channel.THIRST], v: e[2 * CHANNELS] } : null;
            rows.push({
              key,
              slot: slotNow, tick: sim.state.tick, thirst: d[Channel.THIRST], T: dials.explorationTemperature,
              water: { p: Array.from(pw0).map((x) => Math.round(x * 1000) / 1000), d: Array.from(d).map((x) => Math.round(x * 100) / 100), value: v[w], predThirst: pw0[Channel.THIRST], pain: pw0[CHANNELS + 1], bonus: weight * spread[w], innate: cands.innate[w], total: tot[w], chance: pw },
              best: { act: ACT_NAMES[cands.act[bi]], on: nameOf(cands.cue[bi]), value: v[bi], bonus: weight * spread[bi], innate: cands.innate[bi], total: tot[bi], dist: cands.dist[bi] },
            });
          };
          return own;
        })
      : s,
  ),
);
stepSim(sim, days * 144);
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}athand-${seed}.json`, `${JSON.stringify({ seed, hash: hashSim(sim), rows })}\n`);
console.log(seed, 'choices thirsty with water at hand', rows.length, 'hash', hashSim(sim));
