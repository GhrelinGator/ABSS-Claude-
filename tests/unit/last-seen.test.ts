// Where a person was last seen, as built in 4.4l (docs/DESIGN.md §5.18): a look writes where each person it names was,
// and a give or a blow where the other body was; a new entry knows no spot; "go there" offers the spots of the three
// persons perceived most recently that the look does not name and that lie farther than reach, ties to the earlier
// entry, as an approach on the person at its spot, valued in the spot's place; chosen, a walk there, done within reach,
// that does not follow the person; the next look finds the person or misses it, and a miss or a failed walk forgets the
// spot until the person is perceived again; what the walk brought is learned on (person, approach); in a running
// world spots are offered and walked to unless `lastSeen` is left out, and a lone body's run is the same either way.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { ACTS, ACT_COLUMNS, ACT_TALLY_PART, Act, ActEnd, ActTally, PERSON_PLACE, createActs, declareActs } from '../../src/sim/mind/acts.ts';
import { CHOICE, Candidates } from '../../src/sim/mind/choice.ts';
import { CHANNELS, Channel } from '../../src/sim/mind/interoception.ts';
import { CueKind, cue } from '../../src/sim/mind/cues.ts';
import { MIND_DIAL_DEFAULTS } from '../../src/sim/mind/dials.ts';
import { LEDGER, LEDGER_COLUMNS, createLedger } from '../../src/sim/mind/ledger.ts';
import { createMemory, keyOf } from '../../src/sim/mind/memory.ts';
import { SpotCheck, mindSystem, spotCandidates, spotCheck } from '../../src/sim/mind/mind.ts';
import { PerceptSource, Percepts, createPerception, declarePerception, placeColumnsOf, placeIndex } from '../../src/sim/mind/perception.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { createSim, hashSim, stepSim } from '../../src/sim/sim.ts';
import type { Sim } from '../../src/sim/sim.ts';
import { TERRAIN_LAYERS, Water } from '../../src/sim/world/terrain.ts';
import { spawnWithBody, withoutMinds } from '../fixtures/bodies.ts';

const u8 = (sim: Sim, name: string) => sim.state.agents.column<Uint8Array>(name).data;
const u32 = (sim: Sim, name: string) => sim.state.agents.column<Uint32Array>(name).data;
const f32 = (sim: Sim, name: string) => sim.state.agents.column<Float32Array>(name).data;
const f64 = (sim: Sim, name: string) => sim.state.agents.column<Float64Array>(name).data;
const idOf = (sim: Sim, slot: number) => sim.state.agents.id.data[slot];
const tallyOf = (sim: Sim) => sim.state.parts.find((p) => p.name === ACT_TALLY_PART)!.readings!() as Float64Array;
const person = (id: number) => cue(CueKind.INDIVIDUAL, id);

/** The real pipeline in a 48-cell world (4.8 km), two bodies at the toy's dials, a few ticks on. */
function minds(seed: number): { sim: Sim; a: number; b: number } {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  raw.founders = { count: 0, radiusM: 100 };
  const sim = createSim(validateConfig(raw), SIM_PIPELINE);
  const a = spawnWithBody(sim, 2000, 2000);
  const b = spawnWithBody(sim, 2005, 2000);
  for (const [name, v] of Object.entries(MIND_DIAL_DEFAULTS)) {
    f64(sim, name)[a] = v;
    f64(sim, name)[b] = v;
  }
  sim.state.tick += 5;
  return { sim, a, b };
}

/** A look naming each id at the position given. */
function lookAt(...seen: Array<[number, number, number]>): Percepts {
  const look = new Percepts();
  for (const [id, x, y] of seen) look.push(person(id), 10, x, y, id, PerceptSource.AGENT);
  return look;
}

test('a look writes where each person it names was; a give and a blow where the other body was; a new entry knows no spot', () => {
  const { sim, a, b } = minds(3);
  const ledger = createLedger(sim);
  ledger.refresh();
  const out = new Float64Array(2);
  ledger.look(a, lookAt([777, 2100.25, 1950.5]));
  const e = ledger.find(a, 777);
  assert.ok(e >= 0);
  assert.ok(ledger.spot(a, e, out));
  assert.deepEqual(Array.from(out), [Math.fround(2100.25), Math.fround(1950.5)]);
  // Seen again elsewhere: the spot moves with the tick.
  sim.state.tick += 3;
  ledger.look(a, lookAt([777, 2300, 2400]));
  ledger.spot(a, e, out);
  assert.deepEqual(Array.from(out), [2300, 2400]);
  assert.equal(u32(sim, LEDGER_COLUMNS.ledSeenAt.name)[a * LEDGER.entries + e], sim.state.tick);

  // A give: each knows where the other body was.
  f64(sim, 'x')[b] = 2003;
  ledger.gave(a, b);
  ledger.spot(b, ledger.find(b, idOf(sim, a)), out);
  assert.deepEqual(Array.from(out), [2000, 2000]);
  ledger.spot(a, ledger.find(a, idOf(sim, b)), out);
  assert.deepEqual(Array.from(out), [2003, 2000]);
  // A blow: the struck knows where the striker was.
  f64(sim, 'x')[b] = 2001.5;
  ledger.struck(b, a, 100, false);
  ledger.spot(a, ledger.find(a, idOf(sim, b)), out);
  assert.deepEqual(Array.from(out), [2001.5, 2000]);

  // An empty entry, and the columns as a new agent has them: no spot.
  assert.equal(ledger.spot(a, 63, out), false);
  const c = spawnWithBody(sim, 1000, 1000);
  for (let k = c * LEDGER.entries; k < (c + 1) * LEDGER.entries; k++) {
    assert.equal(f32(sim, LEDGER_COLUMNS.ledSeenX.name)[k], 0);
    assert.equal(u32(sim, LEDGER_COLUMNS.ledId.name)[k], 0);
  }
});

test('the three perceived most recently, not named by the look and beyond reach, ties to the earlier entry; a forgotten spot until seen again', () => {
  const { sim, a } = minds(4);
  const ledger = createLedger(sim);
  ledger.refresh();
  const x = 2000;
  const y = 2000;
  const t0 = sim.state.tick;
  const seen: Array<[number, number]> = [[101, 0], [102, 1], [103, 2], [104, 3], [105, 3]];
  for (const [id, dt] of seen) {
    sim.state.tick = t0 + dt;
    ledger.look(a, lookAt([id, x + 100 * (id - 100), y]));
  }
  const out = new Float64Array(3 * LEDGER.recalled);
  const ids = (look: Percepts, reach = ACTS.reachM, at = x) => {
    const n = ledger.recent(a, look, at, y, reach, out);
    return Array.from({ length: n }, (_, q) => out[q * 3]);
  };
  assert.equal(LEDGER.recalled, 3);
  assert.deepEqual(ids(new Percepts()), [104, 105, 103], 'most recent first, the earlier entry first on a tie');
  assert.deepEqual([out[1], out[2]], [x + 400, y], 'with the spot');
  assert.deepEqual(ids(lookAt([104, 0, 0])), [105, 103, 102], 'a person the look names is in sight, not offered');
  // A shape is no one to the look: offered from memory.
  const shape = new Percepts();
  shape.push(cue(CueKind.CLASS, 1), 400, 0, 0, 104, PerceptSource.AGENT);
  assert.deepEqual(ids(shape), [104, 105, 103]);
  // A spot within reach is where the agent already stands.
  assert.deepEqual(ids(new Percepts(), ACTS.reachM, x + 401), [105, 103, 102]);
  // Forgotten, not offered; seen again, offered again.
  ledger.forgetSpot(a, 105);
  assert.deepEqual(ids(new Percepts()), [104, 103, 102]);
  assert.equal(ledger.spot(a, ledger.find(a, 105), out), false);
  sim.state.tick = t0 + 9;
  ledger.look(a, lookAt([105, x + 900, y]));
  assert.deepEqual(ids(new Percepts()), [105, 104, 103]);
  ledger.forgetSpot(a, 999);
  assert.equal(ledger.find(a, 999), -1, 'forgetting a person not held does nothing');
});

test('"go there" for persons: an approach on the person at its spot, valued in the spot’s place; room for three more', () => {
  const { sim, a } = minds(5);
  const ledger = createLedger(sim);
  ledger.refresh();
  ledger.look(a, lookAt([201, 2600, 2900]));
  const cands = new Candidates();
  const spots = new Float64Array(3 * LEDGER.recalled);
  const columns = placeColumnsOf(sim.config);
  assert.equal(spotCandidates(ledger, a, new Percepts(), 2000, 2000, columns, cands, spots), 1);
  assert.deepEqual(
    [cands.act[0], cands.cue[0], cands.source[0], cands.ref[0], cands.x[0], cands.y[0], cands.place[0], cands.heard[0]],
    [Act.APPROACH, person(201), PERSON_PLACE, 201, 2600, 2900, cue(CueKind.PLACE, placeIndex(2600, 2900, columns)), 0],
  );
  assert.ok(Math.abs(cands.dist[0] - Math.hypot(600, 900)) < 1e-9);
  assert.notEqual(cands.place[0], cue(CueKind.PLACE, placeIndex(2000, 2000, columns)), 'another place than the agent’s');
  assert.equal(spotCandidates(ledger, a, lookAt([201, 2600, 2900]), 2000, 2000, columns, cands, spots), 0, 'in sight: none');
  assert.equal(CHOICE.most, 156);

  // Valued as an approach on that person there: the predictor's own value for (person, approach), and the trip.
  const mem = createMemory(sim);
  mem.refresh();
  const keys = new Uint32Array([keyOf(person(201), Act.APPROACH)]);
  const o = new Float64Array(CHANNELS);
  o[Channel.SEPARATION] = -0.4;
  for (let i = 0; i < 6; i++) mem.update(a, keys, 1, o, sim.state.tick + i);
  const here = new Percepts();
  here.place = cue(CueKind.PLACE, placeIndex(2000, 2000, columns));
  mem.begin(a, here);
  const p = new Float64Array(CHANNELS + 2);
  mem.predict(cands.cue[0], cands.act[0], cands.dist[0], p, cands.place[0], cands.cred[0]);
  assert.ok(p[Channel.SEPARATION] < -0.3, `separation eased by going back (${p[Channel.SEPARATION].toFixed(3)})`);
});

test('the next look checks the walk: found when it names the person; missed or failed forgets the spot; still going keeps it', () => {
  const { sim, a } = minds(6);
  const ledger = createLedger(sim);
  ledger.refresh();
  const out = new Float64Array(2);
  const known = () => ledger.spot(a, ledger.find(a, 301), out);
  ledger.look(a, lookAt([301, 2500, 2000]));
  assert.equal(spotCheck(ledger, a, lookAt([301, 2501, 2000]), ActEnd.DONE, 301), SpotCheck.FOUND);
  assert.ok(known());
  assert.equal(spotCheck(ledger, a, lookAt([302, 2501, 2000]), ActEnd.GOING, 301), SpotCheck.NONE);
  assert.ok(known(), 'out of time or interrupted: kept');
  assert.equal(spotCheck(ledger, a, lookAt([302, 2501, 2000]), ActEnd.DONE, 301), SpotCheck.MISSED);
  assert.equal(known(), false, 'no one there: forgotten');
  ledger.look(a, lookAt([301, 2700, 2000]));
  assert.ok(known());
  assert.equal(spotCheck(ledger, a, lookAt([301, 2700, 2000]), ActEnd.FAILED, 301), SpotCheck.FAILED);
  assert.equal(known(), false, 'a failed walk forgets it too');
});

const fxDeclare: SystemDef = defineSystem({
  name: 'fixture.lastSeenDeclare',
  declare(state) {
    declarePerception(state);
    declareActs(state);
  },
  create: () => () => {},
});

test('the walk goes to the spot, is done within reach of it, and does not follow the person', () => {
  const raw = JSON.parse(JSON.stringify(defaultConfig(8)));
  raw.world.widthCells = 48;
  raw.world.heightCells = 48;
  raw.world.circumscription = 0.2;
  const pipeline = withoutMinds(SIM_PIPELINE);
  pipeline.splice(pipeline.findIndex((d) => d.name === 'body.exposure'), 0, fxDeclare);
  const sim = createSim(validateConfig(raw), pipeline);
  const W = sim.config.world.widthCells;
  const cs = sim.config.world.cellSizeM;
  const water = sim.state.world.layer<Uint8Array>(TERRAIN_LAYERS.waterKind);
  let start = -1;
  for (let k = W * 4; k < W * (W - 4) && start < 0; k++) {
    const i = k % W;
    if (i < 4 || i > W - 12) continue;
    let dry = true;
    for (let d = 0; d < 8 && dry; d++) dry = water[k + d] === Water.DRY;
    if (dry) start = k;
  }
  assert.ok(start >= 0);
  const x = ((start % W) + 0.5) * cs;
  const y = (Math.floor(start / W) + 0.5) * cs;
  const a = spawnWithBody(sim, x, y);
  // The person is no longer at its spot: it stands 300 m on.
  const b = spawnWithBody(sim, x + 600, y);
  sim.state.tick += 72;
  const tally = new Float64Array(ActTally.LENGTH);
  const acts = createActs(sim, createPerception(sim), tally);
  acts.refresh();
  const drives = new Float64Array(CHANNELS);
  const sx = x + 300;
  acts.begin(a, Act.APPROACH, person(idOf(sim, b)), PERSON_PLACE, idOf(sim, b), sx, y, drives, 0);
  const end = u8(sim, ACT_COLUMNS.actEnd.name);
  for (let t = 0; t < 6 && end[a] === ActEnd.GOING; t++) {
    acts.refresh();
    acts.run(a);
    sim.state.tick += 1;
  }
  assert.equal(end[a], ActEnd.DONE);
  const ax = f64(sim, 'x')[a];
  const ay = f64(sim, 'y')[a];
  assert.ok(Math.hypot(sx - ax, y - ay) <= ACTS.reachM, `within reach of the spot (${(sx - ax).toFixed(2)} m)`);
  assert.ok(f64(sim, 'x')[b] - ax > 250, 'not by the person');
  assert.equal(u32(sim, 'seenWho')[a], 0, 'seen at no act on anyone');
});

test('what the walk brought is learned on (person, approach): found, the separation it eased', () => {
  const { sim, a } = minds(9);
  const mem = createMemory(sim);
  mem.refresh();
  const perception = createPerception(sim);
  const who = 401;
  u8(sim, ACT_COLUMNS.actKind.name)[a] = Act.APPROACH;
  u8(sim, ACT_COLUMNS.actSource.name)[a] = PERSON_PLACE;
  u32(sim, ACT_COLUMNS.actCue.name)[a] = person(who);
  f64(sim, ACT_COLUMNS.actRef.name)[a] = who;
  u8(sim, ACT_COLUMNS.actEnd.name)[a] = ActEnd.DONE;
  f64(sim, ACT_COLUMNS.actStart.name)[a] = sim.state.tick - 2;
  f32(sim, ACT_COLUMNS.actDrives.name)[a * CHANNELS + Channel.SEPARATION] = 0.5;
  const seen = new Percepts();
  perception.perceive(a, seen);
  seen.n = 0;
  seen.push(person(who), 1, 0, 0, who, PerceptSource.AGENT);
  const drives = new Float64Array(CHANNELS);
  mem.learn(a, seen, drives, 0);
  const entry = new Float64Array(2 * CHANNELS + 4);
  assert.ok(mem.entry(a, keyOf(person(who), Act.APPROACH), entry), 'the key (person, approach)');
  assert.ok(entry[Channel.SEPARATION] < -0.1, `separation eased (${entry[Channel.SEPARATION].toFixed(3)})`);
  assert.equal(mem.heardCheck[0], -1, 'not a walk to a thing heard of');
});

test('in a running world spots are offered and walked to, unless lastSeen is left out; a lone body’s run is the same either way', () => {
  const run = (lastSeen: boolean, count: number) => {
    const raw = JSON.parse(JSON.stringify(defaultConfig(13)));
    raw.world.widthCells = 48;
    raw.world.heightCells = 48;
    raw.world.circumscription = 0.2;
    raw.founders = { count: 0, radiusM: 100 };
    const pipeline = SIM_PIPELINE.map((d) => (d.name === 'mind' ? mindSystem(createMemory, { lastSeen }) : d));
    const sim = createSim(validateConfig(raw), pipeline);
    // Side by side for a few ticks, so their looks name each other, then 300–700 m apart.
    const slots: number[] = [];
    for (let k = 0; k < count; k++) slots.push(spawnWithBody(sim, 2000 + 3 * k, 2000));
    for (const s of slots) for (const [name, v] of Object.entries(MIND_DIAL_DEFAULTS)) f64(sim, name)[s] = v;
    stepSim(sim, 6);
    slots.forEach((s, k) => {
      if (k === 0) return;
      f64(sim, 'x')[s] = 2000 + 100 * (k + 2) * (k % 2 === 0 ? 1 : -1);
      f64(sim, 'y')[s] = 2000 + 50 * k;
    });
    stepSim(sim, 144);
    return { sim, tally: tallyOf(sim) };
  };
  const on = run(true, 6);
  assert.ok(on.tally[ActTally.PERSON_OFFERED] > 0, `offered ${on.tally[ActTally.PERSON_OFFERED]}`);
  assert.ok(on.tally[ActTally.PERSON_GONE] > 0, `walks begun ${on.tally[ActTally.PERSON_GONE]}`);
  assert.ok(on.tally[ActTally.PERSON_GONE] <= on.tally[ActTally.PERSON_OFFERED]);
  const checked = on.tally[ActTally.PERSON_FOUND] + on.tally[ActTally.PERSON_MISSED] + on.tally[ActTally.PERSON_FAILED];
  assert.ok(checked > 0 && checked <= on.tally[ActTally.PERSON_GONE], `checked ${checked}`);
  // Every spot held is inside the world, or forgotten.
  const agents = on.sim.state.agents;
  const sx = f32(on.sim, LEDGER_COLUMNS.ledSeenX.name);
  const ids = u32(on.sim, LEDGER_COLUMNS.ledId.name);
  let held = 0;
  for (let k = 0; k < agents.highWater * LEDGER.entries; k++) {
    if (ids[k] === 0) continue;
    held++;
    assert.ok(sx[k] === -1 || sx[k] > 0, `spot ${sx[k]}`);
  }
  assert.ok(held > 0);

  const off = run(false, 6);
  assert.equal(off.tally[ActTally.PERSON_OFFERED], 0);
  assert.equal(off.tally[ActTally.PERSON_GONE], 0);
  assert.notEqual(hashSim(on.sim), hashSim(off.sim));

  // A lone body perceives no one, so nothing is offered: on and off are the same run.
  assert.equal(hashSim(run(true, 1).sim), hashSim(run(false, 1).sim));
});
