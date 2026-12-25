# Results: P5 signal route, by what route do signals cost founders' lives?

- **Run:** 2026-12-25, unattended (side item 28, [F] on Opus), after `preregistration.md` was committed. `src/` as on `main` after 5.5 (#96); nothing in `src/` changed.
- **Script:** `route.ts` (seeds 11–26, S and N, 48 days), `analyse.ts`. Two lines were added after the results had been read, and are marked so.
- **Logs:** `logs/runs.txt` (one line a run), `logs/analysis.md` (every table).
- **Checks:** all 32 runs' state hashes at day 48 equal 5.5's for the same condition and seed, so the instrument changed nothing; 2,872,070 founder choices recomputed with every softmax weight equal to the choice's own and every act drawn equal to the act begun.

## By the rule written beforehand: the share route is negligible

At every choice in S that held a signal candidate, the choice was recomputed without the signal candidates (the same predictions, innate terms and dials, the unmet need over the candidates left, the same draw).

| S, seeds 11–18 | days 1–24 | days 25–48 |
|---|---|---|
| **eating's probability lost at those choices**, as a share of all of S's eating probability | **0.059%** | 0.030% |
| **drinking's** | **0.078%** | 0.122% |
| meals begun, the draw held: with → without the signal candidates (all meals begun) | 8,679 → 8,759 (162,375) | 1,435 → 1,453 (78,513) |
| choices that held a signal candidate | 8.5% of 499,861 | 2.5% of 206,824 |
| probability the signal candidates took there (mean) | 2.3% | 1.5% |
| signals chosen | 1,004 | 79 |

- Both shares are under 0.5%, so **the softmax share is not the route** (prediction 1 held). Seeds 19–26 agree (eating 0.072%, drinking 0.156% in days 1–24).
- The signal candidates take about 2% of the probability where they appear (1.16 of them a choice). Most of it comes from acts on persons and objects. Eating gives up 95 of the 996 and drinking 2 (S, seeds 11–18, days 1–24). Removing them would have begun 80 more meals in 24 days across 8 seeds, against 162,375 begun.

## The two arms' days (secondary, described)

| eaten ÷ spent, S · N | days 1–10 | 11–20 | 21–30 | 31–40 | 41–48 |
|---|---|---|---|---|---|
| seeds 11–18 | 0.201 · 0.202 | 0.319 · 0.320 | 0.413 · 0.421 | 0.664 · 0.694 | 0.837 · 0.878 |
| seeds 19–26 | 0.220 · 0.220 | 0.350 · 0.351 | 0.440 · 0.451 | 0.650 · 0.646 | 0.813 · 0.785 |

- **Intake is level through day 20** in both seed groups (within 0.3%) and 2% lower in S in days 21–30 in both. After that it is lower in S on seeds 11–18 (4–5%) and higher on seeds 19–26 (1–4%). Prediction 2 ("below N in days 11–30 by a few percent") does not hold for days 11–20 and holds weakly for days 21–30. Water in ÷ out stays within 1.2% throughout.
- **The day's budgets differ by under an hour in every category** (prediction 3 held): the largest gaps are 0.4–0.6 hours, late, when few are alive (explore in days 41–48 on seeds 11–18; eating seen on seeds 19–26). Signalling takes 4–6 minutes a founder-day in days 1–10 and almost none after day 30. Hungry choices won by eating are within 2.5 points between arms in every window but the last on seeds 19–26 (20.3% against 15.9%), S above N in 7 of the 10.
- **Deaths by cause at day 48** are level on seeds 11–18 (starvation 348 · 341, dehydration 126 · 123, animals 119 · 119). On seeds 19–26 S has more hypothermia (41 · 25) and less starvation and dehydration.

## Added after the results (not preregistered)

- **On these founders the cost is not shown.** 5.4's two dials drew new founders, so the founders of item 27 (D-120) are no longer on `main`. On today's founders: alive at day 48, S 264 against N 278 on seeds 11–26. Seeds 11–18 give 141 against 161, but seeds 19–26 go the other way, 123 against 117. An exact two-sided sign-flip over the 16 seeds gives **p = 0.506** (item 27's 16 seeds: p = 0.0094).
- **The arms part on day 1.** In days 1–24, 0.98% of S's founder choices drew a different act than the same draw would have without the signal candidates. That counts the signals themselves and also other acts reached because the signal candidates moved the cumulative weights. Every run had its first such choice on day 1. From then on positions, encounters and every later draw differ, so S and N are two histories of the same founders, not one history with signals added.

## What it means

The route item 27 named, the signal candidate's share of each choice, moves under 0.1% of eating and drinking. It is not how signals could cost lives. The two arms' days are alike: intake level through day 20, budgets within an hour, deaths by cause level on the seeds that raised the question. On today's founders the gap at day 48 is 5% and reverses on the fresh seeds (p 0.51). So the cost D-120 showed is not shown on today's founders, and no route for it shows in this measure.

Two readings remain, and nothing here tells them apart. (a) A real cost on item 27's founders that today's founders do not show. (b) Most of item 27's p = 0.0094 coming from how far two histories of 100 founders drift apart once they part on day 1; item 27's fresh seeds alone gave p = 0.14. Not measured, as the preregistration said: what memory learns from signal acts, and bonds built near persons. Neither left a mark on intake, budgets or causes here.

Nothing is tuned (T4). Founders' runs keep measuring signals against N, with the arms' drift in mind: a gap of about 15 of 140 at day 48 on 8 seeds is within it.
