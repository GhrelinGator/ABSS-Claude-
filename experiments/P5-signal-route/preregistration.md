# Preregistration: P5 signal route, by what route do signals cost founders' lives?

- **Date written:** 2026-12-25, before `route.ts` was run on any of seeds 11–26 (unattended run, side item 28, [F] on Opus). The instrument is checked first only on the development seed 7 (two days: its recomputed weights against the choice's own, the act drawn against the act begun).
- **Commit:** the branch `side-signal-route` at the commit that adds this file; `src/` as on `main` after 5.5 (#96). Nothing in `src/` changes in this item.
- **Author/model:** Claude Opus 5.5. A Fable session should re-check the thresholds below (`SECOND_LOOK.md`).

## Question

Side item 27 (D-120) showed that signals as built cost founders' lives: 231 alive at day 48 with signals (S) against 280 without (N) on seeds 11–26, p = 0.0094; 5.4's founders (the two new dials drew new ones) 264 against 278, and on seeds 11–18 alone 141 against 161 (5.5's logs). The arms are level to day 24 and split in the die-off of days 24–40; the extra dead are wasted bodies taken by wolves and cold, not killed at signals. Its results named one possible route: **a choice made while the body has something to say holds one more candidate for each person named in view, and that candidate takes a share of the softmax from every other act, eating and drinking among them.** This item measures that route at its source, and lays the two arms' days side by side to show where else they differ. A measurement: nothing is tuned toward survival (T4), and nothing social is looked for.

## Conditions

| Condition | What changes | Everything else |
|---|---|---|
| S | the pipeline as built (5.5's S, 5.4's T) | identical |
| N | `mindSystem(createMemory, { signals: false })` (§6.8.11's null) | identical |

Seeds 11–18 (the item's seeds; the rule below is read on them) and 19–26 (reported beside them, no rule), 100 founders in a 3 km disc, Lake Eyasi's temperatures (D-068), 48 days.

**The instrument** (`route.ts`, experiment only): 4.4h's pass-through wrapper on the mind's predictor (`experiments/P4-hungry-choices/choices.ts`), brought up to the predictor as it now is (every method handed to the real memory unchanged). At each choice of a founder it keeps the drives, each candidate's prediction, the innate terms, the chooser's dials and a copy of its random stream before the draw; once the choice is made it recomputes every candidate's value and softmax weight exactly as `choose()` does, and the draw. **Checks:** every recomputed weight equals the choice's own and every act drawn equals the act the body began, or the run stops; each run's state hash at day 48 equals 5.5's for the same condition and seed (`experiments/P5-checks/logs/runs.txt`), or the instrument changed something and nothing is reported.

**The counterfactual.** At each choice in S that held at least one signal candidate, the choice is recomputed **without** the signal candidates: the same predictions, innate terms and dials, the unmet need (§4.15.1) worked out again over the candidates left, the same uniform draw. That gives each act's probability with and without the signal candidates, and the act the same draw would have taken.

## Primary measure and decision rule (S, seeds 11–18, days 1–24)

**Eating lost at the share:** Σ over choices with a signal candidate of [P(eat) without − P(eat) with], as a share of Σ P(eat) over all of S's founders' choices in days 1–24 (eat = eating a thing seen, remembered or held, the categories of 4.4h). The same for **drinking**.
- **Material** if either share is at least 2%: the share route moves enough eating or drinking to be a route of the cost, to be weighed against the 17.5% (D-120).
- **Negligible** if both are under 0.5%: the softmax share is not the route.
- **Small** between.

Reported beside it: the same with the draw held (meals and drinks the same uniform draw would have begun without the signal candidates, against those it did), the share of choices that held a signal candidate, how many such candidates, the probability mass they took (all, hungry, thirsty), and the same in days 25–48.

## Secondary (described, no threshold)

S against N, seeds 11–18 and 19–26, in ten-day windows (days 1–10, 11–20, 21–30, 31–40, 41–48):
1. **Eaten ÷ spent** (energy into the body ÷ energy out, summed over living founders) and **water in ÷ water out**;
2. **the day's budget:** hours a founder-day in each category of act (eating, drinking, gathering, approaching food, water, persons or other, avoiding, exploring, resting, sleeping, sleep it could not refuse, acts on persons, signalling, objects);
3. hungry choices (hunger above 0.5) won by eating and thirsty choices (thirst above 0.5) won by drinking;
4. founders alive at the end of each day and deaths by cause at days 24 and 48.

## Predictions (written before any run)

1. **The share route is negligible.** 5.2 counted about 1,000 signals begun on seeds 11–18 in about 3.7 million choices, so the signal candidates' share of the softmax should be small; removing them should return under 0.5% of eating and drinking.
2. **S's eaten ÷ spent is below N's in days 11–30 by a few percent,** since item 27 read the cost as S's founders entering the die-off worse fed; if it is not, the cost is not paid at intake.
3. The budgets differ by under an hour a founder-day in every category but signalling.

## What this does not measure

What memory learns from signal acts and messages (a signal's outcomes entering the association table, episodic records displaced), the bonds and separation that time near a person builds, and chance between arms whose draws differ from the first signal candidate on. If the share route is negligible, those remain, and the next step is named in `results.md`, not built here.
