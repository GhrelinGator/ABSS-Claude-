// 4.6b, how often do animals kill a lone person? Founders' deaths by animals counted at the source: which animal, by
// night or by day, hunting or answering a blow, against the hours founders spend alone. Read-only: nothing in src/
// changes here, and nothing social is claimed.
//
//   node experiments/P4-animal-deaths/count.ts <seed> <arm> [die=0] [days=48]
//
//   B    SIM_PIPELINE as built (on main before 4.6b: seeds 123–138, the first look)
//   N    SIM_PIPELINE as built on this branch: wolves read size from the lean a body has grown to (T-053)
//   M    SIM_PIPELINE as built on main before T-053: the same script run from a checkout of main (the null model)
//   die  0: as built; 1…: every die but the land's and the weather's thrown again once founders are placed (D-126)
//
// It listens by wrapping two systems: after world.animals it notes how many wounds the animals dealt while hunting
// (`animals.bites` is filled by the hunt in world.animals and by struck animals answering in the mind's acts); before
// body.injury deals them it reads them all. It draws nothing from the simulation's streams and writes nothing the
// simulation reads, so a run hashes as a bare one.

import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { STREAM_WORDS, StreamDomain, seedStream } from '../../src/sim/core/rng.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { ANIMAL_FIELDS, ANIMAL_PARTS, ANIMAL_STORE, AnimalKind, AnimalBites } from '../../src/sim/world/animals.ts';
import { BODY_COLUMNS, BODY_PARTS, DeathCause, Sex } from '../../src/sim/body/metabolism.ts';
import { sunlight } from '../../src/sim/world/light.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2]);
const arm = process.argv[3];
const die = Number(process.argv[4] ?? 0);
const DAYS = Number(process.argv[5] ?? 48);
const ARMS: Record<string, (cfg: Record<string, unknown>) => void> = {
  B: () => {},
  N: () => {},
  M: () => {},
};
if (!(arm in ARMS)) throw new Error(`no arm ${arm}`);

const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
ARMS[arm](raw);

/** Bites dealt by hunting this tick: the entries world.animals wrote, before the mind's acts add answers to blows. */
let hunted = 0;
interface Bite {
  tick: number;
  kind: number;
  hunt: boolean;
  night: boolean;
}
/** Each founder's last bite. */
const lastBite = new Map<number, Bite>();
/** Bites to founders: [kind][hunt 1 | answer 0]. */
const bitesBy: number[][] = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
let tick = 0;
let bitesPart: AnimalBites | null = null;
const isNight = (t: number) => sunlight(sim.config, t) < 0.02;

const wrap = (s: SystemDef, before: (() => void) | null, after: (() => void) | null): SystemDef => ({
  ...s,
  create: (sm) => {
    const run = s.create(sm);
    return () => {
      before?.();
      run();
      after?.();
    };
  },
});
const pipeline = SIM_PIPELINE.map((s) =>
  s.name === 'world.animals'
    ? wrap(s, null, () => {
        hunted = bitesPart!.n;
      })
    : s.name === 'body.injury'
      ? wrap(s, () => {
          const b = bitesPart!;
          const night = isNight(tick);
          for (let i = 0; i < b.n; i++) {
            const o = i * 7;
            const id = b.data[o];
            const kind = b.data[o + 6];
            const hunt = i < hunted;
            bitesBy[kind][hunt ? 1 : 0]++;
            lastBite.set(id, { tick, kind, hunt, night });
          }
        }, null)
      : s,
);
if (!pipeline.some((s) => s.name === 'world.animals') || !pipeline.some((s) => s.name === 'body.injury')) throw new Error('systems renamed');
const sim = createSim(validateConfig(raw), pipeline);
bitesPart = sim.state.parts.find((p) => p.name === ANIMAL_PARTS.bites) as AnimalBites;
const agents = sim.state.agents;
const part = (name: string) => sim.state.parts.find((p) => p.name === name)!.readings!() as Float64Array;
const deaths = part(BODY_PARTS.deaths);
const counts = part(ANIMAL_PARTS.counts);
const perDay = sim.config.time.ticksPerDay;
const animals = sim.state.store(ANIMAL_STORE);

const living = () => {
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const l: number[] = [];
  for (let s = 0; s < agents.highWater; s++) if (agents.alive.data[s] === 1 && sex[s] !== Sex.NONE) l.push(s);
  return l;
};

stepSim(sim, 1);
tick = 1;
if (die > 0) {
  const keep: number[] = [StreamDomain.WORLD_GEN, StreamDomain.CLIMATE, StreamDomain.WIND];
  const s = (0x10000000 + die * 1000 + seed) >>> 0;
  for (const domain of Object.values(StreamDomain)) if (!keep.includes(domain)) seedStream(sim.state.streams, domain * STREAM_WORDS, s, domain, 0);
  const rng = agents.column<Uint32Array>('rng').data;
  for (let a = 0; a < agents.highWater; a++) if (agents.alive.data[a] === 1) seedStream(rng, a * STREAM_WORDS, s, 0x40000000 + agents.id.data[a], 0);
}

/** Founder-ticks: [night 1 | day 0][alone to a cat (none of 20 kg lean within 50 m) 1 | not 0]. */
const ticksBy = [
  [0, 0],
  [0, 0],
];
/** Founder-ticks alone to wolves (none within 100 m) and small or lame: [day, night]. */
const wolfPrey = [0, 0];
/** Deaths by animals: by kind, hunt or answer, night or day; and their lean mass and sex. */
const dead: { kind: number; hunt: boolean; night: boolean; lean: number; sex: number; day: number; alone: boolean }[] = [];
/** Cats and wolf packs alive, and of them within 5 km of a living founder, summed over days. */
const predatorDays = { cat: 0, catNear: 0, wolf: 0, wolfNear: 0 };
let founderDays = 0;
let prevIds = new Map<number, { lean: number; sex: number; alone: boolean }>();
let was = deaths.slice();
const alives: number[] = [];

for (let t = 1; t < DAYS * perDay; t++) {
  tick = t;
  stepSim(sim, 1);
  const night = isNight(t) ? 1 : 0;
  const ls = living();
  const x = agents.column<Float64Array>('x').data;
  const y = agents.column<Float64Array>('y').data;
  const lean = agents.column<Float64Array>('leanKg').data;
  const mob = agents.hasColumn('mobility') ? agents.column<Float64Array>('mobility').data : null;
  const sex = agents.column<Uint8Array>(BODY_COLUMNS.sex.name).data;
  const now = new Map<number, { lean: number; sex: number; alone: boolean }>();
  for (const p of ls) {
    let near50 = false;
    let near100 = false;
    for (const q of ls) {
      if (q === p || lean[q] < 20) continue;
      const dx = x[q] - x[p];
      const dy = y[q] - y[p];
      const d2 = dx * dx + dy * dy;
      if (d2 <= 100 * 100) near100 = true;
      if (d2 <= 50 * 50) {
        near50 = true;
        break;
      }
    }
    ticksBy[night][near50 ? 0 : 1]++;
    if (!near100 && (lean[p] < 30 || (mob !== null && mob[p] > 0 && mob[p] < 0.5))) wolfPrey[night]++;
    now.set(agents.id.data[p], { lean: lean[p], sex: sex[p], alone: !near50 });
  }
  // The dead: an animal death is a founder gone this tick whose last bite was within 6 hours.
  let animalDeaths = deaths[DeathCause.ANIMAL] - was[DeathCause.ANIMAL];
  if (animalDeaths > 0) {
    for (const [id, info] of prevIds) {
      if (now.has(id) || animalDeaths === 0) continue;
      const b = lastBite.get(id);
      if (b === undefined || t - b.tick > 6 * (perDay / 24)) continue;
      dead.push({ kind: b.kind, hunt: b.hunt, night: b.night, lean: info.lean, sex: info.sex, day: Math.floor(t / perDay), alone: info.alone });
      animalDeaths--;
    }
    if (animalDeaths > 0) dead.push({ kind: 0, hunt: false, night: false, lean: 0, sex: 0, day: Math.floor(t / perDay), alone: false });
  }
  was = deaths.slice();
  prevIds = now;
  if (t % perDay === 0) {
    alives.push(ls.length);
    founderDays += ls.length;
    const kindCol = animals.column<Uint8Array>('kind').data;
    const ax = animals.column<Float32Array>('x').data;
    const ay = animals.column<Float32Array>('y').data;
    for (let g = 0; g < animals.highWater; g++) {
      if (animals.alive.data[g] !== 1) continue;
      const k = kindCol[g];
      if (k !== AnimalKind.CAT && k !== AnimalKind.WOLF) continue;
      let near = false;
      for (const p of ls) {
        const dx = x[p] - ax[g];
        const dy = y[p] - ay[g];
        if (dx * dx + dy * dy < 5000 * 5000) {
          near = true;
          break;
        }
      }
      if (k === AnimalKind.CAT) {
        predatorDays.cat++;
        if (near) predatorDays.catNear++;
      } else {
        predatorDays.wolf++;
        if (near) predatorDays.wolfNear++;
      }
    }
  }
}
alives.push(living().length);
const F = ANIMAL_FIELDS;
const out = {
  seed, arm, die, days: DAYS, alives, founderDays, ticksBy, wolfPrey, dead, bitesBy, predatorDays,
  deathsByCause: [...deaths],
  cats: {
    strikesPerson: counts[F.catStrikesPerson], landsPerson: counts[F.catLandsPerson], strikesDeer: counts[F.catStrikes],
    killsDeer: counts[F.catKillsDeer], killsHare: counts[F.catKillsHare], deaths: counts[F.deathsCat], births: counts[F.birthsCat],
  },
  wolves: { attacksPerson: counts[F.wolfAttacksPerson], killsDeer: counts[F.wolfKillsDeer], killsAurochs: counts[F.wolfKillsAurochs], chases: counts[F.wolfChases] },
  holds: counts[F.holdsPerson], bitesToPersons: counts[F.bitesToPersons],
  hash: hashSim(sim),
};
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${arm}-${seed}-${die}.json`, `${JSON.stringify(out)}\n`);
const byKind = [0, 0, 0, 0, 0];
for (const d of dead) byKind[d.kind]++;
console.log(arm, seed, die, 'alive', alives.at(-1), 'animal deaths', deaths[DeathCause.ANIMAL], 'by kind (?,deer,aurochs,wolf,cat)', byKind.join(','), 'hunts', dead.filter((d) => d.hunt).length, 'cat strikes person/deer', out.cats.strikesPerson, out.cats.strikesDeer, out.hash);
