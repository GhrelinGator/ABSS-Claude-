// Phase 4's detectors (docs/DESIGN.md §8.4): each fires on a scripted positive control and stays quiet on
// its null (§8.3 item 2; GUARDRAILS.md §4 step 2). Every fixture here is scripted and never part of a run.
// Also the recorder, on a scripted view: a give with the persons the giver could have given to, a take,
// watching, first performances, positions and genomes.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  Pedigree,
  choicePermutation,
  compareSlopes,
  createRecorder,
  dialSeries,
  giveFlow,
  gini,
  PERSON_TARGET,
  seededUniform,
  sustainedDyads,
  techniqueDiffusion,
  techniqueOf,
} from '../../src/analysis/index.ts';
import type { Candidate, ChoiceEvent, Records, Transfer } from '../../src/analysis/index.ts';
import {
  ACT_COLUMNS,
  Act,
  ActEnd,
  CueKind,
  FoodMaterial,
  GENE_DIALS,
  GENETICS_COLUMNS,
  INJURY_COLUMNS,
  LEDGER,
  LEDGER_COLUMNS,
  Material,
  Motion,
  PerceptSource,
  SEEN_COLUMNS,
} from '../../src/sim/readonly.ts';
import { fakeView } from '../fixtures/view.ts';

const PER_DAY = 144;
const PER_HOUR = 6;

function emptyRecords(lastTick: number): Records {
  return { ticksPerDay: PER_DAY, daysPerYear: 48, sampleTicks: PER_HOUR, tick: lastTick, lives: new Map(), transfers: [], watches: [], firsts: [], positions: [], newcomers: [] };
}

function live(records: Records, ids: number[], first = 0, last = records.tick): void {
  for (const id of ids) records.lives.set(id, { id, sex: 1 + (id % 2), first, last });
}

function give(tick: number, from: number, to: number, candidates: Candidate[] = [{ id: to, bond: 0, injured: false }]): Transfer {
  return { tick, from, to, how: 'give', material: FoodMaterial.MEAT, kg: 0.5, food: true, candidates };
}

/** Gives among persons with random bonds and injuries; `pick` chooses the receiver's index among the candidates. */
function giveFixture(seed: number, events: number, pick: (cands: Candidate[], u: () => number) => number): Records {
  const u = seededUniform(seed);
  const records = emptyRecords(PER_DAY * 10);
  live(records, Array.from({ length: 20 }, (_, i) => i + 1));
  for (let e = 0; e < events; e++) {
    const from = 1 + Math.floor(u() * 20);
    const n = 2 + Math.floor(u() * 5);
    const cands: Candidate[] = [];
    while (cands.length < n) {
      const id = 1 + Math.floor(u() * 20);
      if (id === from || cands.some((c) => c.id === id)) continue;
      cands.push({ id, bond: u(), injured: u() < 0.25 });
    }
    const k = pick(cands, u);
    const chosen = cands[k];
    const ordered = [chosen, ...cands.filter((_, i) => i !== k)];
    records.transfers.push(give(e * 10, from, chosen.id, ordered));
  }
  return records;
}

const uniformPick = (cands: Candidate[], u: () => number): number => Math.floor(u() * cands.length);
const bondPick = (cands: Candidate[], u: () => number): number => {
  if (u() < 0.5) return uniformPick(cands, u);
  let best = 0;
  for (let i = 1; i < cands.length; i++) if (cands[i].bond > cands[best].bond) best = i;
  return best;
};
const injuredPick = (cands: Candidate[], u: () => number): number => {
  const hurt = cands.map((c, i) => (c.injured ? i : -1)).filter((i) => i >= 0);
  return hurt.length > 0 && u() < 0.6 ? hurt[Math.floor(u() * hurt.length)] : uniformPick(cands, u);
};

test('the choice permutation test holds its level under the null and finds a bias when there is one', () => {
  let falseAlarms = 0;
  let found = 0;
  const runs = 200;
  for (let seed = 1; seed <= runs; seed++) {
    const u = seededUniform(seed);
    const blind: ChoiceEvent[] = [];
    const biased: ChoiceEvent[] = [];
    for (let e = 0; e < 40; e++) {
      const values = Array.from({ length: 2 + Math.floor(u() * 4) }, () => u());
      blind.push({ chosen: Math.floor(u() * values.length), values });
      const top = values.indexOf(Math.max(...values));
      biased.push({ chosen: u() < 0.4 ? top : Math.floor(u() * values.length), values });
    }
    if (choicePermutation(blind, 999, seed).p < 0.05) falseAlarms++;
    if (choicePermutation(biased, 999, seed).p < 0.05) found++;
  }
  assert.ok(falseAlarms <= 0.09 * runs, `false alarms ${falseAlarms} of ${runs} at the 5% level`);
  // Power: 40 choices, 40% of them of the highest value, found in about 88% of runs (at least the usual 80%).
  assert.ok(found >= 0.8 * runs, `a 40% pull to the highest value found in ${found} of ${runs}`);
  // A choice with one candidate, or candidates alike, carries nothing.
  const flat = choicePermutation([{ chosen: 0, values: [1] }, { chosen: 1, values: [0.5, 0.5] }], 99);
  assert.equal(flat.informative, 0);
  assert.equal(flat.statistic, 0);
});

test('D1 finds gives that follow bonds, and the injured, against the shuffled ledger; and not when gives are blind', () => {
  const byBond = giveFlow(giveFixture(7, 60, bondPick), { draws: 2_000 });
  assert.equal(byBond.gives, 60);
  assert.ok(byBond.fires.bond, `bond: p ${byBond.bond.p}`);
  assert.ok(!byBond.fires.injured, `injury is independent of the choice here: p ${byBond.injured.p}`);
  const byInjury = giveFlow(giveFixture(8, 60, injuredPick), { draws: 2_000 });
  assert.ok(byInjury.fires.injured && byInjury.fires.bondInjured, `injured: p ${byInjury.injured.p}`);
  assert.ok(!byInjury.fires.bond, `bond: p ${byInjury.bond.p}`);
  const blind = giveFlow(giveFixture(9, 60, uniformPick), { draws: 2_000 });
  assert.ok(!blind.fires.bond && !blind.fires.injured && !blind.fires.bondInjured, `blind: ${blind.bond.p}, ${blind.injured.p}`);
  assert.equal(blind.kin, null, 'no pedigree, no kin bias');

  // Kin bias by the genealogy: 3 and 4 are the children of 1 and 2; 1 always gives to its child among unrelated candidates.
  const records = emptyRecords(PER_DAY);
  live(records, [1, 2, 3, 4, 5, 6, 7]);
  for (let e = 0; e < 12; e++) {
    const child = e % 2 === 0 ? 3 : 4;
    records.transfers.push(give(e, 1, child, [child, 5, 6, 7].map((id) => ({ id, bond: 0, injured: false }))));
  }
  const pedigree = new Pedigree([1, 0, 0, 1, 0, 0, 2, 0, 0, 2, 0, 0, 3, 1, 2, 1, 5, 0, 4, 1, 2, 2, 6, 0, 5, 0, 0, 1, 0, 0, 6, 0, 0, 2, 0, 0, 7, 0, 0, 1, 0, 0]);
  const kin = giveFlow(records, { pedigree, draws: 2_000 });
  assert.ok(kin.fires.kin, `kin: p ${kin.kin?.p}`);
  assert.ok(!kin.fires.bond);
});

test('D1 measures reciprocity and how concentrated gives received are', () => {
  const records = emptyRecords(PER_DAY);
  live(records, [1, 2, 3, 4]);
  records.transfers.push(give(1, 1, 2), give(2, 2, 1), give(3, 3, 2), give(4, 1, 2));
  // A take and a give of stone are not gives of food.
  records.transfers.push({ ...give(5, 4, 3), how: 'take' }, { ...give(6, 4, 3), material: Material.FLINT, food: false });
  const flow = giveFlow(records, { draws: 99 });
  assert.equal(flow.gives, 4);
  assert.equal(flow.reciprocity, 2 / 3, 'of the pairs 1>2, 2>1, 3>2, two are returned');
  assert.equal(flow.inflowGini, gini([1, 3, 0, 0]));
  assert.equal(giveFlow(records, { foodOnly: false, draws: 99 }).gives, 5);
  assert.equal(gini([2, 2, 2]), 0);
  assert.ok(Math.abs(gini([0, 0, 0, 9]) - 0.75) < 1e-12);
});

/** Persons 1..6 over 12 days: 1 and 2 near each other (and giving each way) from day 2 to 11; 3 gives to 4 daily, near, never back. */
function dyadFixture(apart: boolean): Records {
  const records = emptyRecords(12 * PER_DAY - 1);
  live(records, [1, 2, 3, 4, 5, 6]);
  for (let t = 0; t < 12 * PER_DAY; t += PER_HOUR) {
    const day = Math.floor(t / PER_DAY);
    const together = day >= 2 && !apart;
    const ids = Uint32Array.from([1, 2, 3, 4, 5, 6]);
    const x = Float64Array.from([1000, together ? 1003 : 3000, 500, 520, 2000 + 10 * day, 2500]);
    const y = Float64Array.from([1000, 1000, 500, 500, 2000, 2500 - 10 * day]);
    records.positions.push({ tick: t, ids, x, y });
  }
  for (const d of [2, 5, 8]) records.transfers.push(give(d * PER_DAY + 30, 1, 2));
  for (const d of [3, 6, 9]) records.transfers.push(give(d * PER_DAY + 40, 2, 1));
  for (let d = 0; d < 12; d++) records.transfers.push(give(d * PER_DAY + 50, 3, 4));
  return records;
}

test('D2 finds a dyad that keeps near and gives each way, for as long as it does, and nothing else', () => {
  const found = sustainedDyads(dyadFixture(false));
  assert.ok(found.fires);
  assert.equal(found.dyads.length, 1, 'one-way giving is not a sustained dyad');
  const [d] = found.dyads;
  assert.deepEqual([d.a, d.b], [1, 2]);
  // From day 3 (the first give back) to day 11 (gives each way within the last 7 days).
  assert.deepEqual(d.durations, [9]);
  assert.equal(found.maxDuration, 9);
  assert.equal(d.careDays, 0);
  const apart = sustainedDyads(dyadFixture(true));
  assert.ok(!apart.fires && apart.dyads.length === 0, 'giving each way from 2 km apart is not a dyad');
  // A window of 2 days breaks the run where gives each way are more than 2 days apart.
  assert.ok(sustainedDyads(dyadFixture(false), { giveWindowDays: 2 }).maxDuration < 9);
});

test('D2 counts shared care when a child of both is near both', () => {
  const records = dyadFixture(false);
  // A child 7 of 2 (mother) and 1 (father), born on day 4, kept beside them.
  records.lives.set(7, { id: 7, sex: 1, first: 4 * PER_DAY, last: records.tick });
  for (let i = 0; i < records.positions.length; i++) {
    const p = records.positions[i];
    if (p.tick < 4 * PER_DAY) continue;
    records.positions[i] = { tick: p.tick, ids: Uint32Array.from([...p.ids, 7]), x: Float64Array.from([...p.x, 1001]), y: Float64Array.from([...p.y, 1001]) };
  }
  const pedigree = new Pedigree([1, 0, 0, 2, 0, 0, 2, 0, 0, 1, 0, 0, 7, 2, 1, 1, 4 * PER_DAY, 0]);
  const found = sustainedDyads(records, { pedigree });
  assert.equal(found.dyads[0].careDays, 8, 'days 4 to 11');
  assert.equal(found.careDays, 8);
});

const ROOT = techniqueOf(Act.PICK_UP, (CueKind.CLASS << 24) | 12, 0);
const NUT = techniqueOf(Act.CONSUME, (CueKind.CLASS << 24) | 13, 0);

/** 30 persons; one technique spreads in order of index. Exposed: each one watched an earlier performer just before. */
function diffusionFixture(seed: number, social: boolean): Records {
  const u = seededUniform(seed);
  const records = emptyRecords(20 * PER_DAY);
  const ids = Array.from({ length: 30 }, (_, i) => i + 1);
  live(records, ids);
  const order = ids.slice().sort(() => u() - 0.5);
  for (let k = 0; k < 20; k++) {
    const tick = 100 + k * 120;
    const id = order[k];
    records.firsts.push({ tick, id, technique: ROOT });
    // Some watching of the technique at random, by anyone, at any time.
    const watcher = ids[Math.floor(u() * 30)];
    const watched = ids[Math.floor(u() * 30)];
    if (watcher !== watched) records.watches.push({ tick: Math.floor(u() * 20 * PER_DAY), watcher, watched, technique: ROOT });
    if (social && k > 0) records.watches.push({ tick: tick - 5, watcher: id, watched: order[k - 1], technique: ROOT });
  }
  // A second technique nobody watched, and watching of something else.
  records.firsts.push({ tick: 50, id: 3, technique: NUT }, { tick: 60, id: 4, technique: NUT });
  records.watches.push({ tick: 10, watcher: 5, watched: 6, technique: 0 });
  return records;
}

test('D10 finds a technique spreading along who watched whom, and not when watching is unrelated to who takes it up', () => {
  const social = techniqueDiffusion(diffusionFixture(3, true), { draws: 2_000 });
  assert.equal(social.techniques, 2);
  assert.equal(social.firsts, 22);
  assert.ok(social.exposedFirsts >= 19);
  assert.ok(social.fires, `p ${social.test.p}`);
  const spread = social.spread.get(ROOT) as readonly number[];
  assert.equal(spread[0], 1);
  assert.equal(spread[spread.length - 1], 20);
  let alarms = 0;
  for (let seed = 1; seed <= 40; seed++) if (techniqueDiffusion(diffusionFixture(seed, false), { draws: 999 }).fires) alarms++;
  assert.ok(alarms <= 5, `unrelated watching fired in ${alarms} of 40`);
  // Acts that are not work on things do not count, nor do acts on persons unless asked.
  const records = emptyRecords(PER_DAY);
  live(records, [1, 2]);
  records.firsts.push({ tick: 1, id: 1, technique: techniqueOf(Act.APPROACH, (CueKind.CLASS << 24) | 12, 0) });
  records.firsts.push({ tick: 2, id: 2, technique: techniqueOf(Act.STRIKE, 0, 1) });
  assert.equal(techniqueDiffusion(records).techniques, 0);
  assert.equal(techniqueDiffusion(records, { onPersons: true }).techniques, 1);
});

test('the Westermarck detector reads a dial by generation and compares slopes across seeds', () => {
  const records = emptyRecords(PER_DAY);
  const dial = 16;
  const value = (v: number): Float64Array => {
    const g = new Float64Array(GENE_DIALS.length);
    g[dial] = v;
    return g;
  };
  // Founders 1, 2 (generation 0), their children 3, 4 (1), and 5, a child of 3 and 4 (2).
  [
    [1, -1],
    [2, 1],
    [3, 0.5],
    [4, 0.5],
    [5, 1],
  ].forEach(([id, v]) => records.newcomers.push({ id, tick: 0, genetic: value(v) }));
  const pedigree = new Pedigree([1, 0, 0, 1, 0, 0, 2, 0, 0, 2, 0, 0, 3, 1, 2, 1, 9, 0, 4, 1, 2, 2, 9, 0, 5, 3, 4, 1, 20, 0]);
  const series = dialSeries(records, pedigree, dial);
  assert.equal(series.generations, 2);
  assert.deepEqual(series.meanByGeneration, [0, 0.5, 1]);
  assert.ok(Math.abs(series.slope - 0.5) < 1e-12);
  const up = [0.1, 0.08, 0.12, 0.09, 0.11, 0.07, 0.13, 0.1];
  const drift = [0.01, -0.02, 0.03, 0, -0.01, 0.02, -0.03, 0.01];
  assert.ok(compareSlopes(up, drift).fires);
  assert.ok(!compareSlopes(drift, up).fires);
  assert.ok(!compareSlopes(drift, [0.02, -0.01, 0, 0.01, -0.02, 0.03, -0.01, 0]).fires, 'drift against drift');
  assert.ok(!compareSlopes([-0.05, -0.04, -0.06], [-0.2, -0.3, -0.25]).fires, 'a smaller fall is not a rise');
});

const AGENT_COLUMNS: Record<string, number> = {
  sex: 1,
  x: 1,
  y: 1,
  [ACT_COLUMNS.actKind.name]: 1,
  [ACT_COLUMNS.actEnd.name]: 1,
  [ACT_COLUMNS.actSource.name]: 1,
  [ACT_COLUMNS.actRef.name]: 1,
  [ACT_COLUMNS.actStart.name]: 1,
  [SEEN_COLUMNS.seenMotion.name]: 1,
  [SEEN_COLUMNS.seenAct.name]: 1,
  [SEEN_COLUMNS.seenCue.name]: 1,
  [SEEN_COLUMNS.seenWho.name]: 1,
  held: 2,
  [LEDGER_COLUMNS.ledId.name]: LEDGER.entries,
  [LEDGER_COLUMNS.ledSeenAt.name]: LEDGER.entries,
  [LEDGER_COLUMNS.ledBond.name]: LEDGER.entries,
  [INJURY_COLUMNS.woundCm2.name]: 1,
  [INJURY_COLUMNS.bleedMlMin.name]: 1,
  [INJURY_COLUMNS.burnShare.name]: 1,
  [INJURY_COLUMNS.mobility.name]: 1,
  [INJURY_COLUMNS.armUse.name]: 1,
  [GENETICS_COLUMNS.genomeFormed.name]: 1,
  [GENETICS_COLUMNS.alleles.name]: 2 * GENE_DIALS.length,
};

test('the recorder keeps gives with the persons the giver could have chosen, takes, watching, firsts, places and genomes', () => {
  const view = fakeView(AGENT_COLUMNS, { holder: 1, material: 1, mass: 1 });
  const a = view.agents;
  const o = view.objects!;
  // Six persons, ids 11..16, in slots 0..5; all awake and well, with one free hand.
  for (let s = 0; s < 6; s++) {
    a.set('alive', s, 1);
    a.set('id', s, 11 + s);
    a.set('sex', s, 1 + (s % 2));
    a.set('x', s, 100 * s);
    a.set(SEEN_COLUMNS.seenMotion.name, s, Motion.STILL);
    a.set(INJURY_COLUMNS.mobility.name, s, 1);
    a.set(INJURY_COLUMNS.armUse.name, s, 1);
    a.set(GENETICS_COLUMNS.alleles.name, s, s, 2 * 16);
    a.set(GENETICS_COLUMNS.alleles.name, s, s + 1, 2 * 16 + 1);
  }
  a.set(GENETICS_COLUMNS.genomeFormed.name, 0, 1);
  // A portion of meat in 11's hand.
  o.set('alive', 0, 1);
  o.set('id', 0, 900);
  o.set('holder', 0, 11);
  o.set('material', 0, FoodMaterial.MEAT);
  o.set('mass', 0, 2);
  const recorder = createRecorder();
  view.tick = 61;
  recorder.afterTick(view);

  // Tick 62: 11 gives it to 12. 11's ledger: 12 (bond 0.8), 13 (0.1, injured), 14 (asleep), 15 (hands full), 16 (seen long ago).
  const ledger = [
    [12, 0.8],
    [13, 0.1],
    [14, 0.5],
    [15, 0.5],
    [16, 0.5],
  ];
  ledger.forEach(([id, bond], e) => {
    a.set(LEDGER_COLUMNS.ledId.name, 0, id, e);
    a.set(LEDGER_COLUMNS.ledBond.name, 0, bond, e);
    a.set(LEDGER_COLUMNS.ledSeenAt.name, 0, id === 16 ? 10 : 62, e);
  });
  a.set(INJURY_COLUMNS.mobility.name, 2, 0.5);
  a.set(SEEN_COLUMNS.seenMotion.name, 3, Motion.ASLEEP);
  a.set('held', 4, 901, 0);
  a.set('held', 4, 902, 1);
  a.set(ACT_COLUMNS.actKind.name, 0, Act.GIVE);
  a.set(ACT_COLUMNS.actEnd.name, 0, ActEnd.DONE);
  a.set(ACT_COLUMNS.actSource.name, 0, PerceptSource.AGENT);
  a.set(ACT_COLUMNS.actRef.name, 0, 12);
  a.set(ACT_COLUMNS.actStart.name, 0, 60);
  o.set('holder', 0, 12);
  // 13 watches 12, who is seen eating a class of thing; 12's first performance of it.
  a.set(ACT_COLUMNS.actKind.name, 2, Act.ATTEND);
  a.set(ACT_COLUMNS.actSource.name, 2, PerceptSource.AGENT);
  a.set(ACT_COLUMNS.actRef.name, 2, 12);
  const meat = (CueKind.CLASS << 24) | 5;
  a.set(SEEN_COLUMNS.seenAct.name, 1, Act.CONSUME);
  a.set(SEEN_COLUMNS.seenCue.name, 1, meat);
  view.tick = 62;
  recorder.afterTick(view);
  // Tick 63: 13 takes it from 12.
  a.set(ACT_COLUMNS.actKind.name, 0, Act.REST);
  a.set(ACT_COLUMNS.actKind.name, 2, Act.TAKE);
  a.set(ACT_COLUMNS.actEnd.name, 2, ActEnd.DONE);
  a.set(ACT_COLUMNS.actRef.name, 2, 12);
  o.set('holder', 0, 13);
  view.tick = 63;
  recorder.afterTick(view);
  // Tick 64: the slot is reused by another object held by 14: not a transfer.
  o.set('id', 0, 950);
  o.set('holder', 0, 14);
  view.tick = 64;
  recorder.afterTick(view);
  const r = recorder.records;

  assert.equal(r.transfers.length, 2);
  const [g, t] = r.transfers;
  assert.deepEqual([g.how, g.from, g.to, g.tick, g.food, g.kg], ['give', 11, 12, 62, true, 2]);
  // Candidates: the receiver first, then 13; 14 asleep, 15's hands full and 16 not seen within the hour are left out.
  assert.deepEqual(
    g.candidates.map((c) => [c.id, c.bond, c.injured]),
    [
      [12, 0.8, false],
      [13, 0.1, true],
    ],
  );
  assert.deepEqual([t.how, t.from, t.to, t.candidates.length], ['take', 12, 13, 0]);
  assert.deepEqual(r.watches, [{ tick: 62, watcher: 13, watched: 12, technique: techniqueOf(Act.CONSUME, meat, 0) }]);
  assert.deepEqual(r.firsts, [{ tick: 62, id: 12, technique: techniqueOf(Act.CONSUME, meat, 0) }]);
  assert.equal(r.lives.size, 6);
  assert.deepEqual([r.lives.get(11)?.first, r.lives.get(11)?.last], [61, 64]);
  assert.equal(r.newcomers.length, 1, 'only one genome formed');
  assert.equal(r.newcomers[0].genetic[16], 0.5);
  assert.equal(r.positions.length, 0, 'no sample tick yet (every 6)');
  a.set(GENETICS_COLUMNS.genomeFormed.name, 1, 1);
  view.tick = 65;
  recorder.afterTick(view);
  view.tick = 66;
  recorder.afterTick(view);
  assert.equal(r.newcomers.length, 2);
  assert.equal(r.positions.length, 1);
  assert.deepEqual([...r.positions[0].x], [0, 100, 200, 300, 400, 500]);
  view.tick = 68;
  assert.throws(() => recorder.afterTick(view), /skipped/);
  assert.equal(techniqueOf(Act.STRIKE, (CueKind.INDIVIDUAL << 24) | 7, 0) % 0x10000000, PERSON_TARGET);
});
