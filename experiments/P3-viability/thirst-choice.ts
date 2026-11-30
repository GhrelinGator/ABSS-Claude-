// Side work 4, thirst in the warmth (2026-11-30, DESIGN.md §4.18): what a thirsty founder's mind is offered
// and how it values drinking, at every choice it makes while thirst is above 0.5. A diagnostic, not an
// experiment (docs/GUARDRAILS.md §4, step 4: measure each link).
//
//   node experiments/P3-viability/thirst-choice.ts [founders=100] [days=48] [seed=12] [--hadza]
//
// It runs the real pipeline with the real mind, whose predictor (createMemory) is wrapped in a watcher that
// passes every call through unchanged and keeps a copy of what it predicts for each candidate: the run is
// the same run (the deaths it prints match thirst.ts's). At each choice of a founder whose thirst is above
// 0.5 it replays choose()'s arithmetic (src/sim/mind/choice.ts: valueOf, the bonus for uncertainty weighed by
// the unmet need, restlessness on explore, softmax at the agent's temperature) to give each candidate its
// chance, and records whether drinking was among the candidates (water seen, or remembered elsewhere and
// offered by recall), what drinking was predicted to do to thirst, its chance, and what was valued highest.
// Founders are grouped by the cause body.metabolism counted when they died.

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { Act, ACT_COLUMNS } from '../../src/sim/mind/acts.ts';
import { mindSystem } from '../../src/sim/mind/mind.ts';
import { createMemory } from '../../src/sim/mind/memory.ts';
import type { Percepts } from '../../src/sim/mind/perception.ts';
import type { Candidates, ChoiceDials, Predictor } from '../../src/sim/mind/choice.ts';
import { CHOICE, valueOf } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel, createInteroception } from '../../src/sim/mind/interoception.ts';
import { CLASS, ClassKind, CueKind, classKind, cue, cueKind, cuePayload } from '../../src/sim/mind/cues.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';
import { BODY_PARTS, DeathCause } from '../../src/sim/body/metabolism.ts';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const hadza = process.argv.includes('--hadza');
const N = Number(args[0] ?? 100);
const DAYS = Number(args[1] ?? 48);
const seed = Number(args[2] ?? 12);
const THIRSTY = 0.5;

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: N, radiusM: 3000 };
if (hadza) raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);

const water = new Set([cue(CueKind.CLASS, CLASS.flowing), cue(CueKind.CLASS, CLASS.standing)]);
const P = CHANNELS + 2; // a prediction: the changes, v, σ²_pain

type Rec = {
  cause: string;
  decisions: number; // choices made while thirst > 0.5
  seen: number; // ... with drinking water in sight among the candidates
  remembered: number; // ... with drinking only at a remembered cell
  none: number; // ... with no drink among the candidates
  pSum: number; // the chance of a drink, summed over choices with one offered
  muSum: number; // drinking's predicted change in thirst (the best-valued drink), summed over the same
  thirstSum: number; // thirst, summed over the same
  untried: number; // ... of them with drinking's variance at the prior (never learned)
  gapSum: number; // the best candidate's value less the best drink's, summed
  bestKinds: Map<string, number>; // what was valued highest when a drink was offered and not best
  chosenDrinks: number; // drinks begun at those choices, as the run made them
  expected: number; // the same, expected from the replayed chances
};
const recs = new Map<number, Rec>();
function recOf(slot: number): Rec {
  let r = recs.get(slot);
  if (!r) {
    r = { cause: 'alive', decisions: 0, seen: 0, remembered: 0, none: 0, pSum: 0, muSum: 0, thirstSum: 0, untried: 0, gapSum: 0, bestKinds: new Map(), chosenDrinks: 0, expected: 0 };
    recs.set(slot, r);
  }
  return r;
}

// The choice being watched: filled by begin() and predict(), closed at the next begin() or after the tick.
let slotNow = -1;
let thirstNow = 0;
const drivesNow = new Float64Array(CHANNELS);
let dialsNow: ChoiceDials | null = null;
const preds: number[] = [];
const acts: number[] = [];
const cues: number[] = [];
const theres: number[] = [];
const pending: { slot: number; p: number }[] = []; // choices this tick with a drink offered, for the check below
let tickNow = 0;

function kindName(act: number, c: number): string {
  const a = Object.keys(Act)[act].toLowerCase();
  if (cueKind(c) !== CueKind.CLASS) return a;
  const k = classKind(cuePayload(c));
  const kn = Object.entries(ClassKind).find(([, v]) => v === k)?.[0].toLowerCase() ?? '?';
  return `${a} ${kn}`;
}

function close(): void {
  if (slotNow < 0 || dialsNow === null) return;
  const n = acts.length;
  const r = recOf(slotNow);
  r.decisions += 1;
  // choose()'s arithmetic, replayed.
  const base = new Float64Array(n);
  const spread = new Float64Array(n);
  const scratch = new Float64Array(P);
  let most = 0;
  for (let ch = 0; ch < CHANNELS; ch++) {
    let relief = 0;
    for (let i = 0; i < n; i++) relief = Math.max(relief, -preds[i * P + ch]);
    most = Math.max(most, drivesNow[ch] - Math.min(relief, drivesNow[ch]));
  }
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < P; k++) scratch[k] = preds[i * P + k];
    base[i] = valueOf(drivesNow, 0, scratch, 0, dialsNow.riskTolerance);
    spread[i] = Math.sqrt(Math.max(0, preds[i * P + CHANNELS]));
  }
  const weight = dialsNow.curiosity + (dialsNow.needCuriosity > 0 ? dialsNow.needCuriosity * most : 0);
  const h = drivesNow[Channel.HUNGER];
  const t = drivesNow[Channel.THIRST];
  const restless = dialsNow.restlessness * Math.max(h, t) * Math.max(h, t);
  const value = new Float64Array(n);
  let best = -Infinity;
  let bestI = 0;
  for (let i = 0; i < n; i++) {
    value[i] = base[i] + weight * spread[i] + (acts[i] === Act.EXPLORE ? restless : 0);
    if (value[i] > best) {
      best = value[i];
      bestI = i;
    }
  }
  let sum = 0;
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    w[i] = Math.exp((value[i] - best) / dialsNow.explorationTemperature);
    sum += w[i];
  }
  let pDrink = 0;
  let drinkI = -1;
  let anySeen = false;
  for (let i = 0; i < n; i++) {
    if (acts[i] !== Act.CONSUME || !water.has(cues[i])) continue;
    pDrink += w[i] / sum;
    if (theres[i] === 0) anySeen = true;
    if (drinkI < 0 || value[i] > value[drinkI]) drinkI = i;
  }
  if (drinkI < 0) {
    r.none += 1;
  } else {
    if (anySeen) r.seen += 1;
    else r.remembered += 1;
    r.pSum += pDrink;
    r.expected += pDrink;
    r.muSum += preds[drinkI * P + Channel.THIRST];
    r.thirstSum += thirstNow;
    if (preds[drinkI * P + CHANNELS] >= 0.999 * CHOICE.priorVariance) r.untried += 1;
    r.gapSum += best - value[drinkI];
    if (!(acts[bestI] === Act.CONSUME && water.has(cues[bestI]))) {
      const k = kindName(acts[bestI], cues[bestI]);
      r.bestKinds.set(k, (r.bestKinds.get(k) ?? 0) + 1);
    }
    pending.push({ slot: slotNow, p: pDrink });
  }
  slotNow = -1;
}

const watchedMind = mindSystem((sim: Sim): Predictor => {
  const inner = createMemory(sim);
  const intero = createInteroception(sim);
  return {
    refresh() {
      intero.refresh();
      inner.refresh();
    },
    learn(slot: number, look: Percepts, drives: Float64Array, offset: number, gutPain?: number) {
      inner.learn(slot, look, drives, offset, gutPain);
    },
    recall(slot: number, look: Percepts, cands: Candidates, drives: Float64Array, offset: number) {
      inner.recall(slot, look, cands, drives, offset);
    },
    begin(slot: number, look: Percepts) {
      close();
      inner.begin(slot, look);
      intero.read(slot, drivesNow, 0);
      thirstNow = drivesNow[Channel.THIRST];
      preds.length = 0;
      acts.length = 0;
      cues.length = 0;
      theres.length = 0;
      if (thirstNow > THIRSTY) {
        slotNow = slot;
        const d = inner.dials;
        dialsNow = { curiosity: d.curiosity, explorationTemperature: d.explorationTemperature, riskTolerance: d.riskTolerance, needCuriosity: d.needCuriosity, restlessness: d.restlessness };
      }
    },
    predict(c: number, act: number, distM: number, out: Float64Array, there?: number) {
      inner.predict(c, act, distM, out, there);
      if (slotNow < 0) return;
      for (let k = 0; k < P; k++) preds.push(out[k]);
      acts.push(act);
      cues.push(c);
      theres.push(there ?? 0);
    },
    get dials() {
      return inner.dials;
    },
  };
});

const pipeline = SIM_PIPELINE.map((s) => (s.name === 'mind' ? watchedMind : s));
const sim = createSim(config, pipeline);
const perDay = config.time.ticksPerDay;
const agents = sim.state.agents;
const deathTally = sim.state.parts.find((p) => p.name === BODY_PARTS.deaths)!.readings!() as Float64Array;
const prevTally = Float64Array.from(deathTally);
const causeName = new Map<number, string>(Object.entries(DeathCause).map(([k, i]) => [i, k.toLowerCase()]));

stepSim(sim, 1);
close();
pending.length = 0;
const n = agents.highWater;
for (let s = 0; s < n; s++) recOf(s);
const dead = new Uint8Array(n);
for (let tick = 1; tick < DAYS * perDay; tick++) {
  tickNow = sim.state.tick;
  stepSim(sim, 1);
  close();
  // The drinks the run began at the watched choices.
  const kind = agents.column<Uint8Array>(ACT_COLUMNS.actKind.name).data;
  const cueOf = agents.column<Uint32Array>(ACT_COLUMNS.actCue.name).data;
  const start = agents.column<Float64Array>(ACT_COLUMNS.actStart.name).data;
  for (const { slot } of pending) {
    if (start[slot] === tickNow && kind[slot] === Act.CONSUME && water.has(cueOf[slot])) recOf(slot).chosenDrinks += 1;
  }
  pending.length = 0;
  const rose: number[] = [];
  for (let c = 0; c < deathTally.length; c++) if (deathTally[c] > prevTally[c]) rose.push(c);
  prevTally.set(deathTally);
  for (let s = 0; s < n; s++) {
    if (dead[s] === 1 || agents.alive.data[s] === 1) continue;
    dead[s] = 1;
    recOf(s).cause = rose.length === 1 ? (causeName.get(rose[0]) ?? '?') : 'two causes in a tick';
  }
}

const groups = new Map<string, Rec[]>();
for (let s = 0; s < n; s++) {
  const r = recOf(s);
  if (!groups.has(r.cause)) groups.set(r.cause, []);
  groups.get(r.cause)!.push(r);
}
const f = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '—');
const pct = (a: number, b: number) => (b > 0 ? `${((100 * a) / b).toFixed(0)}%` : '—');
console.log(`thirsty choices: ${N} founders, ${DAYS} days, seed ${seed}, ${hadza ? "the Hadza's temperatures" : 'default temperatures'}; choices made with thirst > ${THIRSTY}`);
for (const [g, rs] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
  const tot = (k: keyof Rec) => rs.reduce((a, r) => a + (r[k] as number), 0);
  const offered = tot('seen') + tot('remembered');
  const kinds = new Map<string, number>();
  for (const r of rs) for (const [k, v] of r.bestKinds) kinds.set(k, (kinds.get(k) ?? 0) + v);
  const top = [...kinds].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${pct(v, offered)}`).join(', ');
  console.log(`\n[${g}] ${rs.length} founders, ${tot('decisions')} thirsty choices (${rs.filter((r) => r.decisions > 0).length} founders made any)`);
  console.log(`  a drink among the candidates: water in sight ${pct(tot('seen'), tot('decisions'))}, only remembered water ${pct(tot('remembered'), tot('decisions'))}, none ${pct(tot('none'), tot('decisions'))}`);
  if (offered > 0) {
    console.log(`  when offered: thirst ${f(tot('thirstSum') / offered)}; drinking predicted to change thirst by ${f(tot('muSum') / offered, 3)}; never learned (variance at the prior) ${pct(tot('untried'), offered)}; chance of a drink ${pct(tot('pSum'), offered)}; best value less the drink's ${f(tot('gapSum') / offered, 3)}`);
    console.log(`  valued highest instead: ${top || '—'}`);
    console.log(`  drinks begun at these choices: ${tot('chosenDrinks')} (replayed chances expect ${f(tot('expected'), 1)})`);
  }
}
