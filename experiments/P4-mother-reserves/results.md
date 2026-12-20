# Side work 17: a nursing mother's reserves and her fertility (2026-12-19)

A description of bodies under scripted feeding (`DESIGN.md` §3.13.3, T-035, D-097), not an experiment: nothing social is claimed, nothing in the simulation changed, and nothing here needs a null model.

**Run:** `node experiments/P4-infant-clock/costs.ts lifetime - 8 <seed> <regime>` for seeds 1 and 2 (`lifetime.txt`): eight mothers from 15 (on their frame curve) to 50, one man of 18, matings every two days, everyone spared old age, bodies only in mild scripted surroundings, infancy's clock at 0.6. New in this run: the fat share and averaged energy balance of each mother the tick a pregnancy begins, and her fat share the tick it ends; and the script's `milkFedShare`, the share of the milk's own energy fed back to her (the heat of making it, 0.2 of the cost, is fed in every regime).

| regime | share of milk's cost fed | births per woman (seeds 1, 2) | mean interval, years | mothers alive at 50 | fat at conception: range, medians | conceptions while still making milk |
|---|---|---|---|---|---|---|
| forager (D-046) | 0.2 | 2.63, 2.38 | 4.30, 3.78 | 0, 0 | 8.2–23.4%; 16.1, 19.0 | 12 of 24, 14 of 24 |
| Cambridge's rise in intake (`milkFedShare` 0.30) | 0.44 | 3.38, 4.25 | 2.80, 2.74 | 0, 0 | 8.5–23.4%; 15.2, 16.3 | 19 of 27, 31 of 41 |
| Butte & King's, well-nourished (0.66) | 0.725 | 11.63, 10.13 | 1.95, 1.67 | 3, 2 | 6.9–23.4%; 14.5, 17.1 | 109 of 119, 94 of 104 |
| fed for all they give | 1 | 16.25, 16.25 | 1.72, 1.48 | 8, 7 | 10.6–18.8%; 11.5, 11.3 | 149 of 162, 155 of 171 |

Hadza women measure 12.4–27.7% fat (Pontzer et al. 2012); the forager mean interval of §9 is 3.4 years.

**What it says.** Fertility follows the balance of the moment, as the metabolic-load model has it, so the better a nursing mother is fed, the sooner she conceives again, most often while still nursing; and short of being fed everything she gives, her fat falls child by child until she dies, at the intake measured in Cambridge by 31, and at well-nourished women's intake 11 of 16 before 50. Fed for all they give, mothers' fat at conception still drifts down to about 11% (costs the script does not feed; not traced). None of this is a target: in real runs a mother's intake is decided by her acts, and Phase 4's persistence check will show whether mothers starve after several children. If they do, a fat-store term in fertility (leptin) is the first thing to read for (T-035).

Audits: no problem in any run.
