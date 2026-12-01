// What the living know of one another at the moment of sampling (docs/DESIGN.md §5.10): how many persons a
// mind holds in its ledger, the hours it has seen them, the share of those hours it saw them eating, and how
// many entries record a give either way or harm received; since 4.2's rest also bond strength as it stands
// now (§5.12.3), the co-reared mark (§5.12.2) and the separation the living feel (§5.12.4). A description, not
// a detector: an entry is what one agent perceived of another, and a bond what its own dials made of that,
// not evidence of any tie between them.

import type { Measurements, Observer } from '../observer.ts';
import { LEDGER, LEDGER_COLUMNS, SEPARATION_COLUMN, bondAfter } from '../../sim/readonly.ts';

export const ledgers: Observer = {
  name: 'ledgers',
  observe(view): Measurements {
    const agents = view.agents;
    if (!agents.hasColumn(LEDGER_COLUMNS.ledId.name)) return {};
    const alive = agents.column('alive');
    const sex = agents.column('sex');
    const ids = agents.column(LEDGER_COLUMNS.ledId.name);
    const seenH = agents.column(LEDGER_COLUMNS.ledSeenH.name);
    const eatH = agents.column(LEDGER_COLUMNS.ledEatH.name);
    const netAt = agents.column(LEDGER_COLUMNS.ledNetAt.name);
    const harm = agents.column(LEDGER_COLUMNS.ledHarm.name);
    const hasBonds = agents.hasColumn(LEDGER_COLUMNS.ledBond.name);
    const bond = hasBonds ? agents.column(LEDGER_COLUMNS.ledBond.name) : null;
    const seenAt = agents.column(LEDGER_COLUMNS.ledSeenAt.name);
    const rearH = hasBonds ? agents.column(LEDGER_COLUMNS.ledRearH.name) : null;
    const felt = agents.hasColumn(SEPARATION_COLUMN.name) ? agents.column(SEPARATION_COLUMN.name) : null;
    const perDay = view.config.time.ticksPerDay;
    const L = LEDGER.entries;
    let minds = 0;
    let known = 0;
    let withAny = 0;
    let hours = 0;
    let eating = 0;
    let gives = 0;
    let harmed = 0;
    let harmSum = 0;
    let bonded = 0;
    let strongestSum = 0;
    let coReared = 0;
    let sepSum = 0;
    let sepHigh = 0;
    for (let slot = 0; slot < agents.highWater; slot++) {
      if (alive[slot] !== 1 || sex[slot] === 0) continue;
      minds += 1;
      let held = 0;
      let strongest = 0;
      for (let e = slot * L; e < (slot + 1) * L; e++) {
        if (ids[e] === 0) continue;
        held += 1;
        if (bond !== null && bond[e] > 0) {
          const b = bondAfter(bond[e], view.tick - seenAt[e], perDay);
          if (b >= 0.5) bonded += 1;
          if (b > strongest) strongest = b;
        }
        if (rearH !== null && rearH[e] >= LEDGER.coRearedHours) coReared += 1;
        hours += seenH[e];
        eating += eatH[e];
        if (netAt[e] > 0) gives += 1;
        if (harm[e] > 0) {
          harmed += 1;
          harmSum += harm[e];
        }
      }
      known += held;
      if (held > 0) withAny += 1;
      strongestSum += strongest;
      if (felt !== null) {
        sepSum += felt[slot];
        if (felt[slot] >= 0.5) sepHigh += 1;
      }
    }
    const out: Measurements = { minds };
    if (minds > 0) {
      out.meanKnown = known / minds;
      out.shareKnowingAny = withAny / minds;
      out.entriesWithGives = gives;
      out.entriesWithHarm = harmed;
      if (known > 0) out.meanHoursSeen = hours / known;
      if (hours > 0) out.shareSeenEating = eating / hours;
      if (harmed > 0) out.meanHarm = harmSum / harmed;
      if (bond !== null) {
        out.entriesBonded = bonded;
        out.meanStrongestBond = strongestSum / minds;
        out.coRearedMarks = coReared;
      }
      if (felt !== null) {
        out.meanSeparation = sepSum / minds;
        out.shareSeparationHigh = sepHigh / minds;
      }
    }
    return out;
  },
};
