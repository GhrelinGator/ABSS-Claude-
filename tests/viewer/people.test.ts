// The people panel's readers (src/viewer/people.ts): each person's own cause of death is read from which
// count rose in the tick it disappeared, and what each living person is doing, holding and feeling is
// put into words, all without changing the run.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEXICON_COLUMNS, SIGNALS, climate, createStandardSim, cues, defaultConfig, hashSim, metabolism, stepSim, validateConfig, viewOf } from '../../src/sim/index.ts';
import type { Sim } from '../../src/sim/index.ts';
import { DRIVE_NAMES, PeopleWatch, causeWords, classWords, createPersonReader, cueWords, driveWords, tokenWords } from '../../src/viewer/people.ts';

function smallWorld(founders: number, warm: boolean): Sim {
  const raw = JSON.parse(JSON.stringify(defaultConfig(11)));
  raw.world.widthCells = 128;
  raw.world.heightCells = 128;
  raw.world.circumscription = 0.8;
  raw.founders = { count: founders, radiusM: 1500 };
  if (warm) raw.climate.temperature = { ...climate.LAKE_EYASI_TEMPERATURE };
  return createStandardSim(validateConfig(raw));
}

test('each death is recorded with its own cause, and deaths of different causes in one tick are marked as such', () => {
  const sim = smallWorld(6, true);
  const view = viewOf(sim);
  const watch = new PeopleWatch(view);
  stepSim(sim, 1);
  watch.observe();
  assert.equal(watch.people.size, 6);
  assert.equal(watch.living().length, 6);
  const die = metabolism.deathDoor(sim, 'test');
  const { DeathCause } = metabolism;
  const ids = watch.living().map(([, r]) => r.id);
  const slot = (id: number) => watch.slotOf(id);

  // One death in a tick: its cause exactly, where it stood.
  const [x0, y0] = [watch.people.get(ids[0])!.x, watch.people.get(ids[0])!.y];
  die(slot(ids[0]), DeathCause.DEHYDRATION);
  stepSim(sim, 1);
  watch.observe();
  const first = watch.people.get(ids[0])!;
  assert.deepEqual(first.causes, [DeathCause.DEHYDRATION]);
  assert.equal(first.diedAt, view.tick);
  assert.deepEqual([first.x, first.y], [x0, y0]);
  assert.equal(causeWords(first.causes), 'thirst');

  // Two of one cause in a tick: each known.
  die(slot(ids[1]), DeathCause.ANIMAL);
  die(slot(ids[2]), DeathCause.ANIMAL);
  watch.observe();
  assert.deepEqual(watch.people.get(ids[1])!.causes, [DeathCause.ANIMAL]);
  assert.deepEqual(watch.people.get(ids[2])!.causes, [DeathCause.ANIMAL]);

  // Two of different causes in a tick: the page cannot tell whose was whose, and says so.
  die(slot(ids[3]), DeathCause.STARVATION);
  die(slot(ids[4]), DeathCause.POISONING);
  watch.observe();
  for (const id of [ids[3], ids[4]]) {
    assert.deepEqual([...watch.people.get(id)!.causes].sort(), [DeathCause.STARVATION, DeathCause.POISONING].sort());
  }
  assert.equal(causeWords([DeathCause.STARVATION, DeathCause.POISONING]), 'hunger or poison');
  assert.equal(watch.living().length, 1);
  assert.equal(watch.living()[0][1].id, ids[5]);
  assert.equal(watch.people.get(ids[5])!.diedAt, -1);
});

test('in a real run, the deaths recorded match the deaths counted, cause by cause', () => {
  const sim = smallWorld(16, false);
  const view = viewOf(sim);
  const watch = new PeopleWatch(view);
  for (let t = 0; t < 144 * 26; t++) {
    stepSim(sim, 1);
    watch.observe();
  }
  const counted = view.readings(metabolism.BODY_PARTS.deaths)!;
  const recorded = new Float64Array(counted.length);
  let dead = 0;
  for (const r of watch.people.values()) {
    if (r.diedAt < 0) continue;
    dead++;
    assert.equal(r.causes.length, 1, `#${r.id} died of ${causeWords(r.causes)}`);
    recorded[r.causes[0]]++;
  }
  assert.deepEqual(Array.from(recorded), Array.from(counted));
  assert.equal(dead + view.agents.count, 16);
  assert.ok(dead >= 2, `only ${dead} died: the check needs deaths`);
});

test('every person is put into words, and watching and reading leave the run unchanged', () => {
  // 30: this desert valley's heat kills a good part of its founders in two days whatever their minds do, and of 10 too few
  // were left to describe once 4.4n changed the run's path.
  const watched = smallWorld(30, true);
  const plain = smallWorld(30, true);
  const view = viewOf(watched);
  const watch = new PeopleWatch(view);
  const reader = createPersonReader(watched, view);
  const drives = new Float64Array(DRIVE_NAMES.length);
  let described = 0;
  for (let t = 0; t < 300; t++) {
    stepSim(watched, 1);
    watch.observe();
    if (t % 25 !== 0) continue;
    reader.refresh();
    for (const [slot] of watch.living()) {
      const words = [reader.who(slot), reader.doing(slot), ...reader.holding(slot), reader.learned(slot), reader.known(slot), reader.words(slot), ...reader.body(slot).flat()];
      for (const w of words) assert.ok(w.length > 0 && !/undefined|NaN/.test(w), w);
      reader.drives(slot, drives);
      for (const d of drives) assert.ok(d >= 0 && d <= 1);
      assert.doesNotMatch(driveWords(drives), /undefined/);
      described++;
    }
  }
  assert.ok(described > 50);
  stepSim(plain, 300);
  assert.equal(hashSim(watched), hashSim(plain));
});

test('every perceived class has a plain name', () => {
  for (let c = 0; c < cues.PERCEIVED_CLASSES.length; c++) {
    const words = classWords(c);
    assert.ok(words.length > 0 && !/undefined|NaN/.test(words), `class ${c}: ${words}`);
    assert.equal(cueWords(cues.cue(cues.CueKind.CLASS, c)), words);
  }
  assert.equal(cueWords(cues.cue(cues.CueKind.INDIVIDUAL, 7)), 'person #7');
  assert.equal(cueWords(cues.SELF_CUE), '');
});

test('a person’s words: tokens spelt as syllables, with what those it understands mean to it, and how many it holds without a meaning', () => {
  const sim = smallWorld(3, true);
  stepSim(sim, 1);
  const view = viewOf(sim);
  const reader = createPersonReader(sim, view);
  reader.refresh();
  const agents = sim.state.agents;
  let slot = -1;
  for (let k = 0; k < agents.highWater && slot < 0; k++) if (agents.alive.data[k] === 1) slot = k;
  assert.equal(reader.words(slot), 'none yet');
  const L = SIGNALS.lexicon;
  const tok = agents.column<Uint32Array>(LEXICON_COLUMNS.lexTok.name).data;
  const ref = agents.column<Uint32Array>(LEXICON_COLUMNS.lexRef.name).data;
  const w = agents.column<Float32Array>(LEXICON_COLUMNS.lexW.name).data;
  const put = (e: number, t: number, r: number, wt: number) => {
    tok[slot * L + e] = t;
    ref[slot * L + e] = r;
    w[slot * L + e] = wt;
  };
  put(0, 123456, cues.cue(cues.CueKind.INDIVIDUAL, 7), 2);
  put(1, 999, cues.cue(cues.CueKind.INDIVIDUAL, agents.id.data[slot]), 1);
  put(2, 31, cues.cue(cues.CueKind.CLASS, 1), 0.3);
  const words = reader.words(slot);
  assert.equal(words, `3 tokens; “${tokenWords(123456)}” for person #7, “${tokenWords(999)}” for itself; 1 heard without a meaning yet`);
  assert.match(tokenWords(123456), /^([bdfgklmnprstvz][aeiou]){3}$/);
  assert.notEqual(tokenWords(123456), tokenWords(123457));
});
