# Preregistration: side item 23, why thirsty founders and nursing mothers don't drink, and whether 4.4l's thirst deaths hold

- **Date written:** 2026-12-25, before any run on seeds 11–26 (founders) or 11–18 (mothers). Development: seed 7 for 2 days only, to check that the instrument recomputes every choice and leaves the hash alone.
- **Code:** `src/` as on `main` at `dad976c`; nothing in `src/` changes. Scripts: `drink.ts` (founders, parts 1–2), `newborns.ts` (mothers, part 3, copied from `../P4-last-seen/newborns.ts` with side work 25's cover ported from `../P4-infant-cover/newborns.ts`), `analyse.ts`.
- **Author/model:** Opus 5.5, unattended run, side item 23 ([F] on Opus, D-034).

## Question

Thirst killed 246 of the founders who died in days 1–48 under 4.4l (205 with `lastSeen: false`), and in 4.4i nursing mothers kept with their newborns died of dehydration a median 6–7 days after delivering, drinking 0.8–0.9 kg a day against 1.4–1.6 lost (D-114). Which link of drinking breaks first, as 4.4h asked of eating (D-111): water not among the candidates (perception and memory), not chosen when offered (choice, and which term beats it), or drinking not felt or not predicted as relief? And do 4.4l's walks to where a person was last seen raise deaths of thirst beyond chance, and if so, by taking drinking's share of choices or by where they lead?

Nothing social is measured or claimed. This is a measurement; nothing is tuned for survival (D-106).

## Conditions

| Part | Condition | What changes | Everything else |
|---|---|---|---|
| 1, 2 | **L** | `main` as built (4.4l's L) | 100 founders, 3 km disc, the Hadza's temperatures (D-068), 48 days |
| 1, 2 | **L0** | `mindSystem(createMemory, { lastSeen: false })` (§5.18.6) | identical |
| 2 | **L·d**, **L0·d**, d = 1…5 | as L and L0, every die but the land's and weather's thrown again after the founders are placed (D-126's `rethrow`, copied) | identical; plain pipeline, no instrument |
| 3 | **M** | 4.4i's rearing script (every founder woman of 19–35 at 0.98 of gestation at tick 1), arm `feed` (newborn in a sling, fed through `nurse`), with side work 25's cover `hide2kg+h18-10` so newborns live to nurse | 100 founders, 26 days, seeds 11–18 |
| 3 | **MR** | as M, and after the tick in which the fetus catches up, each mother is given back her fetus's water through `drink` | identical |

**Reading taken for "the fetal catch-up made gradual"** (no one to ask; recorded in `DECISIONS.md`): a mother who carried to term would have drawn the fetus's water over months and replaced it by drinking, so MR starts her where she would stand: the fetus's water (about 2 kg) is returned once, as water drunk, right after the catch-up. Its energy (about 9,000 kcal) is left drawn: the only way to return it, `ingest`, passes through the gut, and 9,000 kcal in the gut would quiet felt hunger for days, a larger distortion than the one removed. Spreading the catch-up over days instead would move delivery past the founders' worst weeks and select the mothers who outlast them.

## The instrument

4.4h's pass-through wrapper on the mind's predictor (`../P4-hungry-choices/choices.ts`) as side item 28 brought it up to 5.4 (`../P5-signal-route/route.ts`), with 4.4l's spots (target kind `PERSON_PLACE`) kept as their own category. At every choice of a founder it recomputes every candidate's value term by term, the softmax weights and the draw, and stops the run if a weight differs from the choice's or the act drawn from the act the body began. It draws nothing from the simulation's streams and writes nothing the simulation reads. **Checks:** on seed 7, the instrumented and plain runs hash alike after 2 days; L and L0 at die 0 reproduce 4.4l's L and L0 (`../P4-last-seen/logs/analysis.md`) on all 16 seeds, alive at day 48 and deaths by cause, or the difference is reported and explained before anything else is read.

**A thirsty choice** is a choice made with felt thirst above 0.5 (felt thirst is the water deficit over the deficit that kills, so half of it). Candidates are kept as: **drink** (consume on water, seen, or remembered through "go there"), **approach water** (seen or remembered), the rest as in 4.4h and side item 28, and **spot** (approach on a person at its last-seen spot, 4.4l). "Water offered" is any drink or approach-water candidate. Windows: days 1–10, 11–20, 21–30, 31–40, 41–48.

## Measures and predictions

### Part 1: founders' thirsty choices (L and L0, seeds 11–26)

1. **Offered.** Share of thirsty choices with drink among the candidates (seen; remembered), and with any water.
   **Predicted:** drink among the candidates in at least 70% of thirsty choices in every window.
2. **Chosen.** Drink's wins and softmax share where offered; the winner best-valued; drink best-valued but lost the draw; whether the best drink candidate predicts thirst relief, and its mean predicted change; term by term, the winner minus the best drink candidate where drink was offered and lost (8 drives, pain spread, curiosity, the unmet need's curiosity, restlessness, innate terms); what won instead.
   **Predicted:** where offered, drink wins at least 40% of thirsty choices from day 11 (eating won 23–25% of hungry choices in 4.4h), because a drink fills the body at 1 kg a minute and is felt at once; the winner best-valued in at least half; drink loses only to the draw in under 10%.
3. **Felt.** Each drink won at a thirsty choice: water taken in and felt thirst at the founder's next choice, against what the mind predicted at the choice; the target's distance.
   **Predicted:** drinks that take in water bring felt thirst down by at least 0.3 on average by the next choice, and from day 11 the mind's predicted change is within 0.1 of the felt one.
4. **Fates.** Thirsty choices in the last 2 days of founders who die of thirst, against the thirsty choices of founders alive at day 48.
   **Predicted:** the dying have drink offered in at least 0.1 less of those choices (water lost track of, not refused).

**The first broken link** is the first of offered (1), chosen (2), felt (3) to miss its bar; it is classified by `GUARDRAILS.md` §4.

### Part 2: 4.4l's thirst

5. **Share.** At thirsty choices of L that hold a spot, the same choice recomputed without the spots (the same predictions, innate terms, dials and uniform draw; the unmet need over the candidates left, as side item 28 did for signals): the softmax share of drink and of any water with and without, and how often the drawn act changes to or from water.
   **Predicted:** drink's share without spots exceeds its share with them by under 0.01 (absolute).
6. **Luck.** Deaths of thirst in days 1–48, L·d against L0·d, d = 1…5, seeds 11–26 (80 pairs). Test: exact two-sided sign-flip on the 16 seeds' sums over the five dice (2^16 assignments); the 80 pairs by 200,000 seeded random flips, reported beside it. The die-0 pair (4.4l's, which raised the question) is reported and not tested.
   **Predicted:** not told from chance (p ≥ 0.05). **It holds** if L − L0 > 0 and p < 0.05 on the 16 sums.
7. **Where walks lead** (read in either case, decisive only if 6 holds): founders' thirsty ticks spent walking to a spot; for founders who die of thirst in L, the share who began a spot walk in their last 48 hours, against founders alive at day 48 over days 1–48.

### Part 3: nursing mothers (M and MR, seeds 11–18)

8. **Water.** Mothers' water drunk and lost per day since delivery, days 0–6, pooled; mothers' deaths of dehydration in the 24 days after delivering, and median days to death.
   **Predicted:** in MR mothers still drink under 0.8 of what they lose in days 1–6, and deaths of dehydration fall by under half from M to MR.
9. **Thirsty mothers' choices**, while their newborn lives and is under 24 days old: as measures 1–2.
   **Predicted:** drink wins a smaller share where offered than it does for founders (measure 2), and fatigue is the largest term favouring the winner over the best drink candidate.

## Runs

Part 1: 2 arms × 16 seeds, 48 days, instrumented (about 25 s each). Part 2: 2 arms × 5 dice × 16 seeds, plain (about 17 s each); 16 seeds because D-126 puts chance at about 43 of 1,600 alive on sixteen groups, and five throws an arm bring it near 14. Part 3: 2 arms × 8 seeds, 26 days (4.4i's seeds and length).

## Analysis plan

Pooled over seeds with the spread across seeds where it matters; the sign-flip test in measure 6 only. Everything else is description against the bars above. A bug, or a number of the world or of bodies out of line with its source, found on the way is fixed by the next run (D-034), not this one. A missing mechanism in minds is the owner's (D-113): it would be said, not built. Anything added after the first results is marked as such.
