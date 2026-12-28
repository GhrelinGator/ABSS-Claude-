// E0: where everyone of one village is, every hour, in several of its futures: the data of a page that plays them side by
// side. It lives the same lives the experiment did (the futures are the same to the bit) and writes nothing but positions.
//
//   node experiments/E0-what-holds-people/tracks.ts <seed> <days> <future> [<future> …]     (raise it first: valley.ts <seed> raised)
//
// Output, out/<seed>/tracks.json: the wells, and per future one row an hour and person: metres from home / 10, east and
// south, or null once dead; who each person was closest to as the gates opened; ages and sexes.

import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { stepSim } from '../../src/sim/sim.ts';
import { FUTURES } from './futures.ts';
import { ageOf, open, persons, spot } from './lib.ts';
import type { Meta } from './lib.ts';

const seed = Number(process.argv[2]);
const days = Number(process.argv[3]);
const names = process.argv.slice(4);
const root = (process.env.E0_OUT ?? new URL('./out/', import.meta.url).pathname).replace(/\/$/, '');
const saved = { state: gunzipSync(readFileSync(`${root}/${seed}/raised.bin.gz`)), meta: JSON.parse(readFileSync(`${root}/${seed}/raised.meta.json`, 'utf8')) as Meta };
const futures: Record<string, (number | null)[][]> = {};
let people: { id: number; age: number; sex: number; closest: number[] }[] = [];
let wells: number[][] = [];
for (const name of names) {
  const v = open(saved, FUTURES[name].rules);
  const { agents } = v.sim.state;
  const [hx, hy] = spot(v.sim, v.meta.home);
  if (people.length === 0) {
    people = persons(v.sim).map((s) => ({ id: agents.id.data[s], age: Math.floor(ageOf(v.sim, s)), sex: agents.column<Uint8Array>('sex').data[s], closest: v.meta.closest?.[agents.id.data[s]] ?? [] }));
    wells = v.meta.wells.map((k) => spot(v.sim, k)).map(([x, y]) => [Math.round((x - hx) / 10), Math.round((y - hy) / 10)]);
  }
  const rows: (number | null)[][] = [];
  const [x, y] = [agents.column<Float64Array>('x').data, agents.column<Float64Array>('y').data];
  for (let h = 0; h < days * 24; h++) {
    rows.push(
      people.flatMap(({ id }) => {
        const s = agents.slotOf(id);
        return s < 0 ? [null, null] : [Math.round((x[s] - hx) / 10), Math.round((y[s] - hy) / 10)];
      }),
    );
    stepSim(v.sim, v.sim.config.time.ticksPerDay / 24);
  }
  futures[name] = rows;
  console.log(seed, name, 'done');
}
writeFileSync(`${root}/${seed}/tracks.json`, JSON.stringify({ seed, days, startsAtHour: 0, people, wells, futures }));
