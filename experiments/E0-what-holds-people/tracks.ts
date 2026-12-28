// E0: where everyone of one village is each night at 21:00, in several of its futures: the data of a page that plays them
// side by side. It lives the same lives the experiment did (the futures are the same to the bit).
//
//   node experiments/E0-what-holds-people/tracks.ts <seed> <nights> <future>     (raise it first: valley.ts <seed> raised)
//
// Output, out/<seed>/tracks-<future>.json: who was there as the gates opened (age, sex, the three they were closest to),
// and a row a night, the opening first: metres from home east and south of each of them, null once dead.

import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { stepSim } from '../../src/sim/sim.ts';
import { FUTURES } from './futures.ts';
import { WATCH } from './watch.ts';
import { ageOf, open, persons, spot } from './lib.ts';
import type { Meta } from './lib.ts';

const seed = Number(process.argv[2]);
const nights = Number(process.argv[3]);
const name = process.argv[4];
const root = (process.env.E0_OUT ?? new URL('./out/', import.meta.url).pathname).replace(/\/$/, '');
const saved = { state: gunzipSync(readFileSync(`${root}/${seed}/raised.bin.gz`)), meta: JSON.parse(readFileSync(`${root}/${seed}/raised.meta.json`, 'utf8')) as Meta };
const v = open(saved, FUTURES[name].rules);
const { agents } = v.sim.state;
const perDay = v.sim.config.time.ticksPerDay;
const [hx, hy] = spot(v.sim, v.meta.home);
const people = persons(v.sim).map((s) => ({ id: agents.id.data[s], age: Math.floor(ageOf(v.sim, s)), sex: agents.column<Uint8Array>('sex').data[s], closest: v.meta.closest?.[agents.id.data[s]] ?? [] }));
const x = agents.column<Float64Array>('x');
const y = agents.column<Float64Array>('y');
const where = () =>
  people.flatMap(({ id }) => {
    const s = agents.slotOf(id);
    return s < 0 ? [null, null] : [Math.round(x.data[s] - hx), Math.round(y.data[s] - hy)];
  });
const rows = [where()];
const evening = Math.round(WATCH.nightAt * perDay);
stepSim(v.sim, (evening - (v.sim.state.tick % perDay) + perDay) % perDay || perDay);
for (let n = 0; n < nights; n++) {
  rows.push(where());
  if (n < nights - 1) stepSim(v.sim, perDay);
}
writeFileSync(`${root}/${seed}/tracks-${name}.json`, JSON.stringify({ seed, name, people, rows }));
console.log(seed, name, `${nights} nights, ${people.filter(({ id }) => agents.slotOf(id) >= 0).length} of ${people.length} alive`);
