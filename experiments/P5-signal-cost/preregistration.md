# Preregistration: P5 signal cost, do 5.2's signals cost founders' lives?

- **Date written:** 2026-12-24, before any run of `cost.ts` and before any run on seeds 19–26 (unattended run, side item 27, [F] on Opus).
- **Commit:** the branch `side-signal-deaths` at the commit that adds this file; `src/` as on `main` after 5.2 (#92). Nothing in `src/` changes in this item.
- **Author/model:** Claude Opus 5.5.

## Question

In 5.2 (`experiments/P5-signal-act/results.md`, seeds 11–18, 240 days) 121 founders were alive at day 48 with signals (S) against 152 without (N, `mindSystem(createMemory, { signals: false })`), lower in 6 of 8 seeds, and animals killed 135 against 105; yet no death by animals came within 6 hours after a signal. Two readings: (a) chance between arms, which diverge from tick 0 because every choice with something to say holds one more candidate per person named, so every later draw differs; (b) a real, indirect cost of the act. This item asks whether the gap holds on fresh seeds, and follows each death by animals back over its last day in both arms. A measurement: nothing is tuned toward survival (T4), and nothing social is looked for.

## Conditions

| Condition | What changes | Everything else |
|---|---|---|
| S | the pipeline as built | identical |
| N | `mindSystem(createMemory, { signals: false })` (§6.8.11's null) | identical |

Seeds 11–26 (11–18 as in 5.2; 19–26 fresh), 100 founders in a 3 km disc, Lake Eyasi's temperatures (D-068), 48 days: the question is about day 48, so the 240-day runs of `describe.ts` are not repeated. A read-only observer after `animals` (positions and bites as the animals saw them) records what is listed below; it draws nothing, so S and N on seeds 11–18 must reproduce 5.2's alive at day 48 (121 and 152) exactly, or the script is wrong.

## Primary measure and decision rule

**Founders alive at day 48**, S against N.
1. **On the fresh seeds 19–26:** the gap *holds* if S's sum is at least 10% below N's **and** S is below N in at least 6 of the 8 seeds.
2. **On all 16 seeds:** an exact two-sided paired sign-flip test of the per-seed differences N − S (all 2^16 assignments), at 0.05.
- Both met: signals as built cost founders' lives by day 48; the follow-back below is read for the route, and 5.3 measures against N with that named.
- Otherwise: a cost is not shown; the 5.2 gap is read as chance between arms, and 5.3 measures against N with the arms' spread in mind.

**Secondary, same rule:** founders' deaths by animals in days 1–48, S against N (the gap holds if S's sum is at least 10% above N's and above in at least 6 of 8 fresh seeds; the same 16-seed test).

## Follow-back (described, no threshold)

For each founder's death by animals in days 1–48, in both arms and all 16 seeds, at the last bite before death:
1. the animal's kind (cat, wolf, aurochs);
2. night or day by the animals' own rule (sunlight under `nightBelowSunlight`);
3. alone by the animal's rule (no other body of 20 kg lean or more within 50 m for a cat, 100 m for wolves), and the distance to the nearest such body;
4. moving (walked more than 1 m in its last tick) and its act;
5. over the 24 hours before the bite: hours within 50 m of another body; hours in a signal act; hours named by someone else's signal act; hours attending a person; whether it had ever signalled.

The death's cause is read from the deaths tally's change in the tick it vanished (exact when one body died that tick; otherwise by an animal's bite in its last 6 hours, §2.17's window); the number so found is checked against the tally.

Arm-level, over all living founder-ticks of days 1–48: the share of night ticks and of day ticks alone within 50 m; persons struck at and landed on by cats, attacked by wolves, held, gored (aurochs bites), and blows by persons at animals (the animals' own counts). Within S: deaths by animals per 1,000 founder-days before a founder's first signal and after it.

## Predictions (written before running)

- The gap does not hold on fresh seeds: the deaths in S are not at signals, and arms differed by chance about as much before (D-107). Expect S within 10% of N on 19–26, and the 16-seed test above 0.05.
- Deaths by animals are almost all by cats at night, of bodies alone, mostly still (asleep or resting), in both arms alike; few of the dead had signalled in their last day.
- The share of night ticks alone is about the same in S and N.

## Analysis plan

`node experiments/P5-signal-cost/cost.ts <seed> <S|N>` writes `out/<cond>-<seed>.json`; `cost.ts summary` prints `logs/analysis.md`: the per-seed table, the rule's two parts and the test, the follow-back in both arms, and the arm-level exposure.
