# Results: P4 last seen, 4.4l's memory of where a person was last perceived, described

- **Run:** 2026-12-25, unattended, 4.4l ([F] on Opus 5.5). Preregistration (`preregistration.md`) committed before any run, at `c2c4fcb`.
- **What was built** (`DESIGN.md` §5.18, D-127): the ledger keeps where each person was when last perceived; "go there" offers the spots of the three persons perceived most recently that the look does not name, as an approach on that person valued like any remembered thing; a walk there is done on arrival and checked by the next look, a miss forgetting the spot; what it brought is learned on (person, approach). `mindSystem(…, { lastSeen: false })` is the null.
- **Code:** `lastseen.ts` (founders, L and L0, seeds 11–26, 48 days; `logs/runs.txt`, `logs/analysis.md`); `newborns.ts` and `analyse.ts` copied from `../P4-newborn-deaths/` with arm A0 and the category `kinRecalled` (seeds 11–18, 26 days; `logs/newborns-runs.txt`, `logs/analysis-newborns.md`); `recalled.ts` (a mother's decisions while her newborn is away; `logs/recalled.md`).
- **Nothing social is claimed and nothing was tuned.** A mother's care for the newborn she bore is counted as given (D-102).

## Against the predictions

| # | prediction | result | |
|---|---|---|---|
| 1 | L0 = 5.4's T on all 16 seeds | 264 alive, every seed and every cause of death equal | **met** |
| 1 | A0 = 4.4k's arm A | 0 of 394 alive in both, but causes differ (hypothermia 368 against 373, blows 13 against 9, animal 5 against 2) | **not met as written**: 4.4k's table predates Phase 5, which changed the sim (signals, three dials). Added after: 4.4i's unchanged script run on today's `main` gives the same newborns as A0, newborn by newborn (days lived and cause), with the same mothers alive and the same decisions on all 8 seeds. The reference was wrong, not the null. |
| 2 | spots offered at 30–80% of decisions | 1.89 spot candidates a decision (at most 3), so at least 63% of decisions offered one; the share itself was not counted | met at least at its bound |
| 2 | walks begun at 0.5–5% of decisions | **0.23%** (3,154 of 1,396,285) | **not met** (fewer) |
| 2 | found in 10–40% of walks done | 13.3% (310 of 2,338): 16.6% in days 1–10, 13.7% in 11–24, **5.6% in 25–48** | met, falling |
| 2 | failed under 5% of walks | 3.8% (119 of 3,154) | met |
| 3 | median distance 200–1,500 m | 887 m (quartiles 300–2,601) | met |
| 3 | separation above 0 in under a third | 29.3% (above 0.1 in 14.1%) | met |
| 3 | bond above 0.05 in under a quarter | 14.2% | met |
| 4 | L within 10% of L0, p above 0.05 | 257 against 264 (−2.7%; above in 5 seeds, below in 8), p = 0.75 | met |
| 5 | a mother away has the newborn offered from memory in at least 80% of decisions | **94.9%** (from sight 6.1%) | met |
| 5 | a walk back wins at most 5% of those | 0.2% | met |
| 5 | newborns alive at 24 days 0 in A and A0 | 0 and 0 | met |

Not predicted: 697 walks (22%) ended neither done nor failed (out of approach's hour, or interrupted), so their spots were kept. A spot walked to was a median **66.5 hours** old (within 6 hours for 12.5%): founders meet seldom, so the three most recently perceived are mostly days old.

## Founders (`logs/analysis.md`)

- **Deaths of thirst rose** (added after the runs, not preregistered): 246 with 4.4l against 205 without (+20%), more in 11 seeds and fewer in 5, exact sign-flip p = **0.016**. It was one of four causes looked at after the runs (starvation p 1.00, animals 0.66, cold 0.72), so ×4 it is 0.064. The count alive did not move (p 0.75). No route was measured: walks back are 0.23% of decisions, too few by themselves to cost 41 lives in water, so if it is real it more likely comes through the 1.89 extra candidates a decision changing what else is chosen (their share of the softmax, or the unmet need that weights curiosity, §4.15.1), as side item 28 asked of signals. Left to side item 23 (thirst), which now compares L with L0.
- **Against chance (D-126, the owner's luck tests, merged while this ran):** throwing every die again for the same founders moves sixteen groups' number alive at day 48 by about 43 of 1,600, so L's 7 fewer than L0 is well inside chance, and the 41 more deaths of thirst are of the size chance gives a count. The per-seed sign-flip pairs the same founders, places and weather, so p 0.016 is not nothing, but two arms part at their first differing draw (D-124) and are two histories after it. **It is a lead, not a finding:** side item 23 reads it with several throws an arm (`rethrow`, `../P5-luck-amnesia-close/run.ts`) before any route is sought.
- Walks are rare and stay rare: 0.18%, 0.28% and 0.21% of decisions in days 1–10, 11–24 and 25–48. Being found less often later (16.6% → 5.6%) did not make them rarer.
- Other tallies moved little: approach begun 143,296 against 140,701; signals begun 2,569 against 2,580.

## Mothers and newborns (`logs/recalled.md`, `logs/analysis-newborns.md`)

| role | arm | decisions away | the other offered from sight | from memory | a walk back won |
|---|---|---|---|---|---|
| mother | A | 6,568 | 6.1% | 94.9% | 0.2% |
| mother | A0 | 7,135 | 6.6% | 0.0% | 0.0% |
| newborn | A | 13,046 | 9.0% | 10.2% | 0.0% |
| newborn | A0 | 14,261 | 6.7% | 0.0% | 0.0% |

- **The candidate is there now; the choice still goes elsewhere.** 4.4i's first broken link (a mother away has nothing leading back, 92% of her decisions) is closed: the newborn is among her candidates in 95% of them. A walk back to it wins 0.2% of those decisions, about as rarely as approaching it in sight did in 4.4i (2% there, beaten by predicted fatigue and cold, its key predicting more separation). The walk shares that key, (newborn, approach), with an approach in sight (§5.18.7), so what she learned in sight values the walk.
- Mothers were within 0.4 m of their newborn in 16% of its ticks on its second day (10% in A0) and 9% on its third (0%); milk on the second day 0.043 kg against 0.026. The newborns alive that long are few (78 and 38 newborn-days), and **every newborn still dies before 24 days**, 371 of 394 of cold, a median 0.3 days after birth (4.4k: a naked newborn on the founders' open night), so whether a mother would learn that going back eases her separation cannot be read in these lives.
- Newborns cannot walk before 0.75 body years (§3.13); a walk to the mother's spot was offered in 10.2% of a newborn's decisions away and never won.

## What this means for the chain (4.4i, D-114)

Classified as the nudge protocol asks (`GUARDRAILS.md` §4), with 4.4l built:
- **The first broken link moves from the candidates to the value.** What keeps a mother away is now what her mind predicts of going back, learned from approaching the newborn in sight; that is the mind as built (d, for these lives), not a missing faculty. Nothing in it is tuned.
- **Cold on the first night is still the link that ends every newborn's life** (4.4k; side work 25: a 2 kg hide or 72% skin contact would hold one at 35 °C, and nothing makes a hide yet: side item 26).
- Founders' walks are rare, mostly to spots days old, and found one time in seven; the faculty did not change how many founders live, and may raise deaths of thirst (above).
