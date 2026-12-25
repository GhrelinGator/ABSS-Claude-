# Preregistration: P4 last seen, 4.4l's memory of where a person was last perceived, described

- **Date written:** 2026-12-25, before any run of `lastseen.ts` or `newborns.ts` (unattended run, 4.4l, [F] on Opus).
- **Commit:** the branch `milestone-4.4l` at the commit that adds this file; `src/` as at that commit (the ledger's spots, "go there" for persons, the walk `PERSON_PLACE`, `lastSeen: false`).
- **Author/model:** Claude Opus 5.5.

## Question

4.4i (D-114) found that mothers away from their newborns did not have them among their candidates in 92% of decisions, because "go there" offered remembered things, never persons. The owner said yes to Q27 (D-125): 4.4l lets "go there" offer the spot where each of the three persons perceived most recently, not now in sight, was last perceived, as an approach on that person valued by the agent's own predictor, checked by the look on arrival, the spot forgotten if no one is there (`DESIGN.md` §5.18). How often are such walks offered, chosen and rewarded, in founders' lives and in mothers' first days, and does the faculty change who is alive? A description (D-113): nothing social is claimed and nothing is tuned (T4). The faculty is necessary for a mother to go back, not sufficient (since 4.4k newborns die of cold on their first night).

## Conditions

| Condition | What changes | Everything else |
|---|---|---|
| L | the pipeline as built in 4.4l | identical |
| L0 | `mindSystem(createMemory, { lastSeen: false })` (§5.18.6, the null) | identical |
| A | 4.4i's rearing script (`../P4-newborn-deaths/newborns.ts`, copied here with its instrument), arm A, on 4.4l | identical |
| A0 | the same with `lastSeen: false` | identical |

Founders (L, L0): seeds 11–26, 100 founders in a 3 km disc, Lake Eyasi's temperatures (D-068), 48 days, as 5.4's baseline (`../P5-transmission/logs/analysis.md`, T). Newborns (A, A0): seeds 11–18, 26 days, every founder woman of 19–35 delivering about 0.7 days in, as 4.4i and 4.4k (`../P4-infant-warmth/logs/analysis.md`, arm A). An experiment-only observer after the mind reads, and never writes, the walks begun.

## Measures

1. **L0 against 5.4's T, A0 against 4.4k's A** (checks that the null is the code before 4.4l): founders alive at day 48 per seed and deaths by cause; newborns alive at 24 days and deaths by cause.
2. (L) Spots offered (`PERSON_OFFERED`), as a share of decisions; walks begun (`PERSON_GONE`); walks found, missed and failed; by days 1–10, 11–24 and 25–48 where the tallies allow (read at day 10, 24 and 48).
3. (L) Of walks begun: the distance to the spot (median), the hours since the person was last perceived (median), whether the chooser's separation channel was above 0 as it chose, and whether it held a bond above 0.05 to the person.
4. (L, L0) Founders alive at day 48 and deaths by cause; an exact sign-flip test on the 16 seeds' differences.
5. (A, A0) A mother's decisions while her living newborn (under 24 days) is more than 0.4 m away and not carried by her: the share with the newborn among the candidates from sight (4.4i's `kinApproach` etc.), and from memory (a new category, `kinRecalled`: approach on the newborn's cue at its spot); the share won by each; newborns alive at 24 days, days lived and deaths by cause.

## Predictions (written before any run)

1. L0 reproduces 5.4's T exactly on all 16 seeds (264 alive at day 48; every cause of death equal), and A0 reproduces 4.4k's arm A exactly (0 of 394 alive at 24 days; hypothermia 373, blows 9, dehydration 8, starvation 2, animal 2). Anything else is a bug, fixed before reading the rest.
2. (L) A spot is offered at 30–80% of founders' decisions (they know 3–9 persons by day 20, §5.10.10, and most are out of sight at any choice); walks begun at 0.5–5% of decisions; found in 10–40% of walks done (spots are hours old, and persons move); failed under 5% of walks.
3. (L) Of walks begun, the median distance is 200–1,500 m; the chooser feels separation (above 0) in under a third (§5.12.8: separation felt little among founders) and holds a bond above 0.05 to the person in under a quarter.
4. (L, L0) Founders alive at day 48: L within 10% of L0, sign-flip p above 0.05 (no direction predicted: arms part at the first differing draw, D-124).
5. (A) A mother away from her living newborn has it among her candidates from memory in at least 80% of her decisions (against 8% from sight in 4.4i); a walk back to it wins at most 5% of those (in sight, approaching it won 2% in 4.4i, beaten by predicted fatigue and cold, its key predicting more separation); newborns alive at 24 days 0 in A and A0 (cold on the first night, 4.4k).

Evidence against the design: a walk found in under 5% of walks would say spots are too stale to be worth keeping; a mother's newborn offered from memory in under half of her decisions away would say the recency rule (three persons) leaves it out. Both would be reported, not tuned.

## Analysis plan

Sums over seeds; per-seed alive with above and below counts; exact sign-flip test (two-sided) on the 16 per-seed differences in founders alive at day 48. Shares as pooled counts. No threshold decides a claim: this is a description, read against these predictions in `results.md`.
