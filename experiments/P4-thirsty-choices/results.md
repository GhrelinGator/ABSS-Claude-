# Results: P4-thirsty-choices, why thirsty founders and nursing mothers don't drink (side item 23)

- **Date:** 2026-12-25, unattended run (Opus 5.5 on [F] side work, D-034). Preregistered in `preregistration.md` (`1b7d224`) before any run on seeds 11–26 or of the mothers' arms; seed 7 was run for 2 and 8 days first, to check the instrument.
- **Code:** `src/` as on `main` at `dad976c`; nothing in `src/` changed. `drink.ts` (founders: the run, its instrument, the plain luck runs), `newborns.ts` (mothers: 4.4l's script with side work 25's hide and the refund), `analyse.ts` (`logs/analysis.md`). Run lines in `logs/runs.txt` and `logs/runs2.txt`.
- **The instrument:** 4.4h's pass-through wrapper on the predictor as side item 28 left it, with 4.4l's spots as their own category. It recomputed **2,817,985 founders' choices** exactly (every softmax weight equal to the choice's, every act drawn the act begun) and checked 25,254 winner and best-drink term sums against their values. Instrumented and plain runs hash alike (seed 7). **L and L0 reproduce 4.4l's tables on all 16 seeds:** alive at day 48 seed by seed, and 246 and 205 deaths of thirst.
- Nothing social is measured or claimed. Nothing is tuned.

## What was found

**Water is rarely among a thirsty founder's options, and when it is, the mind predicts that drinking will ease almost nothing.** At 70–90% of thirsty choices no drink is a candidate: the founder stands a mean 2.3 km from the nearest spring, river or lake, 93% of the time beyond 500 m and mostly out of sight, and remembered water is seldom offered. Where a drink is offered it wins about 1 time in 100, beaten mostly by the fatigue of the walk. A drink taken thirsty brings felt thirst down by 0.58–0.76, but the mind predicted 0.00–0.10, **because founders drink at a mean thirst of 0.03–0.08, as they pass water**, and the predictor learns the change an act made, whatever the drive's level then (§4.10.2): a drink at thirst 0.03 teaches a fall of 0.03. This is what side work 4 found in Phase 3 (D-073, §4.18), still in place on today's mind (4.4f's need gain and 4.4h–4.4l built since).

**4.4l's extra deaths of thirst were chance.** With the dice thrown again five times an arm, L had 1,040 and L0 1,029 (p = 0.82), and the spots take no measurable share from drinking.

**Nursing mothers die of thirst for the same reason, not because the script started them short.** Given back the fetal catch-up's water (1.85 kg each), they die of thirst as often (231 against 225 of 394) and take in 0.56 of the water they lose in days 1–6.

## The preregistered measures

### Part 1: founders' thirsty choices (L; L0 alike, `logs/analysis.md`)

| days | thirsty choices | drink offered (seen; remembered) | drink won where offered | its softmax share | winner best-valued | drink best-valued, lost the draw | best drink's predicted Δthirst |
|---|---|---|---|---|---|---|---|
| 1–10 | 18,243 | 10.5% (9.8%; 0.8%) | 1.1% | 0.9% | 67.9% | 0.4% | −0.001 |
| 11–20 | 41,758 | 14.8% (10.0%; 5.8%) | 0.6% | 0.7% | 77.7% | 0.3% | −0.040 |
| 21–30 | 10,990 | 20.5% (7.3%; 13.7%) | 0.8% | 0.8% | 80.5% | 0.1% | −0.047 |
| 31–40 | 9,484 | 29.4% (11.5%; 18.7%) | 0.7% | 0.7% | 87.5% | 0.2% | −0.049 |
| 41–48 | 3,204 | 28.6% (8.8%; 20.2%) | 1.7% | 1.6% | 85.3% | 0.4% | −0.082 |

1. **Offered.** Predicted drink among the candidates in at least 70% of thirsty choices in every window: **not met** (10.5–29.4%; L0 10.3–30.7%).
2. **Chosen.** Predicted drink wins at least 40% where offered from day 11: **not met** (0.6–1.7%). Winner best-valued in at least half: **met** (68–88%). Drink loses only to the draw in under 10%: **met** (0.1–0.4%). Term by term, the winner minus the best drink candidate (L): **fatigue +0.16 to +0.36** is the largest term in every window, then cold (+0.07 to +0.27) and heat (to +0.09); the thirst term favours drinking by only 0.005–0.074, and curiosity and the unmet need's curiosity by 0.05–0.11. What beat drink: sleep, explore, eating what was seen, acts on objects, avoiding.
3. **Felt.** Drinks won at thirsty choices took in water every time (1.7–4.0 kg, a mean 63–181 m away). Predicted that they bring felt thirst down by at least 0.3: **met** (−0.58 to −0.71 in L, to −0.76 in L0). Predicted the mind's prediction within 0.1 of the felt change from day 11: **not met** (predicted −0.07 to −0.10; mean error 0.57–0.62).
4. **Fates.** Predicted those who die of thirst have drink offered in at least 0.1 less of their last 2 days' thirsty choices than founders alive at day 48: **not met** (L 17.7% against 24.7%; L0 17.0% against 19.4%). The dying are hardly more cut off than those who live; both are mostly far from water.

**The first broken link is "offered"**, as in D-073; "chosen" and the prediction in "felt" break too, and the body's side of "felt" holds.

### Part 2: 4.4l's thirst

5. **Share.** At 75,035 thirsty choices of L that held a spot, drink's softmax share was 0.13% with the spots and 0.13% without; any water 0.28% both. The drawn act changed to water at 12 and from water at 8. Predicted under 0.01: **met.**
6. **Luck.** Deaths of thirst over dice 1–5: **L 1,040, L0 1,029**, L above in 9 seeds and below in 4; exact sign-flip on the 16 seed sums **p = 0.82** (80 pairs: p = 0.82, 38 up and 39 down). Predicted not told from chance: **met.** It does not hold: 4.4l's 246 against 205 was a throw of the dice. Alive at day 48 over the 80 throws: 1,300 against 1,333.
7. **Where walks lead** (not decisive, since 6 does not hold): founders were walking to a spot in 0.06–0.24% of their thirsty ticks; 12.2% of those who died of thirst in L had begun one in their last 2 days, against 9.0% of the 2-day windows of founders alive at day 48.

### Part 3: nursing mothers (M: `feed+hide2kg+h18-10`; MR: with the refund; seeds 11–18, 394 mothers an arm)

8. **Water.** MR took in 0.56 of the water it lost over days 1–6 after delivering (M 0.62); water in 0.9–1.5 kg a day (food and drinks) against 1.4–2.1 kg lost. Of 394 mothers, **225 (M) and 231 (MR) died of thirst within 24 days of delivering**, a median 5.2 and 5.8 days after; starvation 36 and 32, animals 23 and 22. Predicted MR under 0.8 and deaths of thirst down by under half: **met** (not down at all). The refund returned 1.85 kg a mother, as D-114 estimated.
9. **Thirsty mothers' choices** (newborn in her arms every time, by the script): drink offered 15–23%, won 0.7–2.8% where offered, its best candidate predicting +0.006 to −0.105; fatigue the largest term for the winner (+0.20 to +0.36). Predicted drink wins less than for founders: **not met** (about the same). Fatigue largest: **met.**

Newborns alive at 24 days: 30 (M) and 37 (MR) of 394, most of the rest dead of dehydration, their mothers' breasts giving about a fifth of what the script asked.

## Added after the first results (not preregistered; `logs/analysis.md` A1–A2)

**How far from water founders were.** The distance from the cell a founder stood in to the nearest wet cell, at each choice (L; L0 alike):

| choices | ≤150 m | 150–500 m | 0.5–1 km | 1–2 km | 2–5 km | >5 km | mean |
|---|---|---|---|---|---|---|---|
| thirsty, drink offered (14,073) | 40.3% | 20.3% | 5.7% | 12.0% | 18.7% | 3.0% | 1.1 km |
| thirsty, none offered (69,606) | 1.0% | 5.9% | 16.3% | 29.6% | 40.9% | 6.4% | 2.3 km |
| all choices (1,396,234) | 11.5% | 9.6% | 14.7% | 24.3% | 34.9% | 5.0% | 1.9 km |

Founders spend 64% of their choices more than 1 km from water. Sight reaches 60–600 m by what is looked at.

**What drinks teach.** Over every drink won, thirsty or not (L, 8,125 drinks in 48 days on 1,600 founders, about five each): **thirst at the drink 0.027–0.076, water taken 0.21–0.32 kg, felt fall 0.023–0.062.** So the (water, consume) key learns from falls of about 0.03, and a thirsty founder's mind predicts about that.

## Classification (`GUARDRAILS.md` §4)

**No bug:** every choice recomputed exactly, and the body's side works (a drink fills the deficit at 1 kg a minute and thirst falls by 0.6–0.8).

1. **Offered** (the first broken link): founders live mostly 1–5 km from water, beyond sight, and "go there" scores remembered water by the relief recorded when it was drunk (§4.10.4), about 0.03, so food outscores it for the three places. Founders' places and the world's water: **(d)** as built, unless the founders' distance from water is out of line with the foragers it stands for, which no run has read. That is a number of the world (water near where people live), read at its source and fixed without waiting if out of line (D-034): **side item 33.**
2. **Chosen and the prediction in felt:** the mind predicts what drinking did at a thirst of 0.03 when the body is at 0.7, so the walk's fatigue beats it. This is §4.18.4's link 3, classified then as **ambiguous, a mind mechanism: Q18's (b)**, whether a mind learns what an act does by the state it was in. The owner kept it as a known limit (D-084) and said it comes back to him if Phase 4's persistence check failed with thirst among its first causes. It did (4.4e, D-101): thirst is the second cause of founders' deaths in days 1–48 (246 of 1,343 in L) and the first of nursing mothers'. Q23's (a) borrowed Q18's (b)'s name, but 4.4f built need-weighted learning, which `DESIGN.md` §4.19 says is not Q18's (b). **No route without an answer serves this link** (D-113): no world or body number is out of line with its source here; the need gain is built and was on in every run; no dial makes a prediction depend on the drive's level; nearer water would likely bring more drinks taken barely thirsty, which teach the same small fall. So it goes to him once, as **Q29**, answerable in one word, and the runs go on with side items that do not depend on it.
3. **Mothers:** the same two links. The script's catch-up was not the cause (MR dies as M does). The risk that scripted births start mothers short is measured and can be read as small for thirst.
4. **4.4l's thirst:** chance (measure 6), and no route through drinking's share (measure 5). Closed.
