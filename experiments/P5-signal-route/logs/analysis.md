# P5 signal route: analysis

Written by `analyse.ts` from 32 runs of `route.ts`. Seeds 11–18 carry the rule; 19–26 are reported beside them.

- **Hashes at day 48 equal to 5.5's for the same condition and seed:** 32 of 32.
- **Choices recomputed exactly:** 2,872,070; acts checked against the act begun 2,872,070 (0 skipped: the chooser died in the tick; 0 walks to a thing heard of).

## Primary: the signal candidates' share of the softmax (S)

### Seeds 11–18 (the rule)

| | days 1–24 | days 25–48 |
|---|---|---|
| **eating lost at the share** (Σ ΔP(eat) ÷ Σ P(eat), all choices) | **0.059%** (95.3 of 162305) | **0.030%** (23.4 of 78429) |
| **drinking lost at the share** | **0.078%** (2.3 of 2949) | **0.122%** (1.1 of 883) |
| meals begun with the draw held: with → without signal candidates (all meals begun) | 8679 → 8759 (162375) | 1435 → 1453 (78513) |
| drinks begun with the draw held: with → without (all drinks begun) | 243 → 247 (2901) | 15 → 14 (859) |
| founders' choices | 499,861 | 206,824 |
| choices that held a signal candidate | 42,699 (8.5%) | 5,265 (2.5%) |
| signal candidates at such a choice (mean) | 1.16 | 1.06 |
| probability the signal candidates took (mean at such a choice) | 2.332% | 1.539% |
| … at a hungry one (hunger > 0.5; n) | 2.321% (14023) | 1.311% (2451) |
| … at a thirsty one (thirst > 0.5; n) | 2.694% (3774) | 2.934% (254) |
| signals chosen | 1004 | 79 |
| P(eat) at hungry such choices: with → without | 20.983% → 21.172% | 17.631% → 18.060% |
| P(drink) at thirsty such choices: with → without | 0.049% → 0.052% | 0.116% → 0.116% |
| such choices whose unmet need changed without them | 91 | 24 |
| such choices whose drawn act changed though no signal won | 3786 | 145 |

**By the rule written beforehand (seeds 11–18, days 1–24): the share route is negligible** (eating 0.059%, drinking 0.078%; material at 2% or more, negligible under 0.5% for both).

### Seeds 19–26 (beside it)

| | days 1–24 | days 25–48 |
|---|---|---|
| **eating lost at the share** (Σ ΔP(eat) ÷ Σ P(eat), all choices) | **0.072%** (120.1 of 167486) | **0.007%** (4.8 of 70175) |
| **drinking lost at the share** | **0.156%** (5.6 of 3562) | **0.006%** (0.1 of 974) |
| meals begun with the draw held: with → without signal candidates (all meals begun) | 14312 → 14436 (167566) | 1982 → 1985 (70203) |
| drinks begun with the draw held: with → without (all drinks begun) | 381 → 385 (3538) | 31 → 32 (977) |
| founders' choices | 530,946 | 184,120 |
| choices that held a signal candidate | 63,627 (12.0%) | 6,366 (3.5%) |
| signal candidates at such a choice (mean) | 1.27 | 1.09 |
| probability the signal candidates took (mean at such a choice) | 2.265% | 0.754% |
| … at a hungry one (hunger > 0.5; n) | 2.350% (19725) | 1.006% (2204) |
| … at a thirsty one (thirst > 0.5; n) | 2.712% (4104) | 0.927% (117) |
| signals chosen | 1449 | 48 |
| P(eat) at hungry such choices: with → without | 18.025% → 18.192% | 16.560% → 16.709% |
| P(drink) at thirsty such choices: with → without | 0.132% → 0.140% | 0.011% → 0.011% |
| such choices whose unmet need changed without them | 285 | 1 |
| such choices whose drawn act changed though no signal won | 3877 | 99 |

### Where the signal candidates' probability came from (S, seeds 11–18, days 1–24, choices that held one)

| category | Σ P with | Σ P without | without − with |
|---|---|---|---|
| persons | 9540.4 | 10016.6 | 476.1 |
| objects | 5541.4 | 5654.3 | 112.9 |
| avoidOther | 3013.9 | 3099.5 | 85.6 |
| eatSeen | 8073.2 | 8157.5 | 84.3 |
| approachFood | 2455.6 | 2515.1 | 59.5 |
| approachOther | 2172.3 | 2217.6 | 45.3 |
| sleep | 6173.0 | 6206.2 | 33.2 |
| gather | 1959.1 | 1990.4 | 31.3 |
| approachPerson | 262.4 | 278.6 | 16.2 |
| avoidPerson | 220.5 | 233.0 | 12.5 |
| rest | 656.4 | 668.0 | 11.6 |
| eatHeld | 291.8 | 300.0 | 8.1 |
| explore | 560.8 | 568.1 | 7.3 |
| avoidAnimal | 166.7 | 171.5 | 4.8 |
| eatRemembered | 281.6 | 284.4 | 2.8 |
| drink | 258.2 | 260.5 | 2.3 |
| approachWater | 76.0 | 77.7 | 1.7 |
| signal | 995.6 | 0.0 | -995.6 |

## Secondary: the two arms' days (S · N)

### Seeds 11–18

| | days 1–10 | days 11–20 | days 21–30 | days 31–40 | days 41–48 |
|---|---|---|---|---|---|
| eaten ÷ spent (S · N) | 0.201 · 0.202 | 0.319 · 0.320 | 0.413 · 0.421 | 0.664 · 0.694 | 0.837 · 0.878 |
| water in ÷ out | 0.760 · 0.757 | 0.857 · 0.859 | 0.861 · 0.867 | 0.884 · 0.895 | 0.940 · 0.945 |
| kcal in a founder-day | 607 · 609 | 939 · 945 | 1291 · 1334 | 2243 · 2356 | 2638 · 2739 |
| kcal out a founder-day | 3020 · 3017 | 2941 · 2954 | 3125 · 3167 | 3378 · 3393 | 3152 · 3120 |
| founder-days | 7823 · 7852 | 6932 · 6960 | 5383 · 5550 | 3074 · 3269 | 1355 · 1513 |
| hours hungry a founder-day | 5.8 · 5.8 | 9.7 · 9.5 | 12.1 · 12.0 | 9.5 · 8.8 | 6.8 · 5.9 |
| hungry choices won by eating | 30.4% · 28.3% | 27.8% · 28.6% | 27.0% · 25.4% | 21.0% · 23.4% | 21.5% · 21.1% |
| thirsty choices won by drinking | 0.1% · 0.1% | 0.1% · 0.1% | 0.2% · 0.3% | 0.2% · 0.2% | 0.5% · 0.2% |
| choices a founder-day | 30.6 · 31.0 | 28.6 · 27.9 | 26.1 · 25.8 | 28.3 · 28.7 | 31.1 · 32.1 |

Hours a founder-day by what the body is at (S · N):

| | days 1–10 | days 11–20 | days 21–30 | days 31–40 | days 41–48 |
|---|---|---|---|---|---|
| eatSeen | 4.22 · 4.17 | 6.82 · 6.98 | 7.88 · 8.02 | 8.42 · 8.62 | 7.96 · 8.25 |
| eatRemembered | 0.37 · 0.37 | 0.72 · 0.74 | 1.17 · 1.13 | 1.56 · 1.75 | 1.74 · 1.66 |
| eatHeld | 0.07 · 0.07 | 0.06 · 0.05 | 0.05 · 0.05 | 0.04 · 0.03 | 0.05 · 0.03 |
| gather | 1.08 · 1.13 | 1.05 · 1.03 | 1.09 · 1.04 | 0.98 · 0.91 | 0.94 · 0.97 |
| drink | 0.03 · 0.02 | 0.03 · 0.03 | 0.03 · 0.02 | 0.03 · 0.03 | 0.04 · 0.05 |
| approachFood | 2.39 · 2.43 | 1.43 · 1.54 | 1.16 · 1.12 | 0.81 · 0.79 | 0.79 · 0.95 |
| approachWater | 0.06 · 0.07 | 0.04 · 0.05 | 0.03 · 0.03 | 0.02 · 0.01 | 0.03 · 0.01 |
| approachPerson | 0.03 · 0.02 | 0.02 · 0.01 | 0.00 · 0.01 | 0.00 · 0.00 | 0.00 · 0.00 |
| approachOther | 2.03 · 2.10 | 1.20 · 1.23 | 0.96 · 0.87 | 0.73 · 0.68 | 0.83 · 0.76 |
| avoidAnimal | 0.21 · 0.21 | 0.11 · 0.13 | 0.09 · 0.10 | 0.08 · 0.08 | 0.08 · 0.06 |
| avoidPerson | 0.02 · 0.02 | 0.02 · 0.01 | 0.00 · 0.00 | 0.00 · 0.00 | 0.00 · 0.00 |
| avoidOther | 3.35 · 3.31 | 2.16 · 2.06 | 1.67 · 1.64 | 1.49 · 1.36 | 1.75 · 1.50 |
| explore | 0.62 · 0.58 | 1.34 · 1.22 | 1.87 · 2.02 | 2.07 · 1.91 | 1.92 · 1.48 |
| rest | 0.42 · 0.43 | 0.24 · 0.24 | 0.25 · 0.18 | 0.24 · 0.22 | 0.22 · 0.18 |
| sleep | 6.37 · 6.33 | 6.39 · 6.33 | 5.65 · 5.42 | 5.07 · 5.10 | 5.31 · 5.62 |
| persons | 0.78 · 0.77 | 0.53 · 0.55 | 0.18 · 0.30 | 0.09 · 0.12 | 0.12 · 0.12 |
| objects | 0.56 · 0.60 | 0.62 · 0.61 | 0.53 · 0.55 | 0.66 · 0.72 | 0.63 · 0.74 |
| sleepForced | 1.33 · 1.36 | 1.18 · 1.20 | 1.38 · 1.48 | 1.70 · 1.67 | 1.58 · 1.63 |
| signal | 0.07 · 0.00 | 0.05 · 0.00 | 0.02 · 0.00 | 0.01 · 0.00 | 0.00 · 0.00 |

Founders alive (S · N) at the end of day 10: 756 · 763; 20: 627 · 637; 24: 567 · 583; 30: 419 · 440; 40: 216 · 228; 48: 141 · 161 (by seed at 48: S 23, 13, 15, 15, 24, 11, 21, 19; N 29, 12, 18, 20, 26, 17, 25, 14).

Deaths by day 24 (S · N): dehydration 84 · 81; animal 56 · 61; starvation 55 · 40; blows 27 · 23; poisoning 5 · 8; infection 5 · 4; hyperthermia 1 · 0.

Deaths by day 48 (S · N): starvation 348 · 341; dehydration 126 · 123; animal 119 · 119; blows 29 · 28; poisoning 22 · 22; hypothermia 5 · 5; infection 5 · 5; shock 6 · 0; hyperthermia 1 · 0.

### Seeds 19–26

| | days 1–10 | days 11–20 | days 21–30 | days 31–40 | days 41–48 |
|---|---|---|---|---|---|
| eaten ÷ spent (S · N) | 0.220 · 0.220 | 0.350 · 0.351 | 0.440 · 0.451 | 0.650 · 0.646 | 0.813 · 0.785 |
| water in ÷ out | 0.777 · 0.776 | 0.868 · 0.864 | 0.857 · 0.860 | 0.910 · 0.904 | 0.948 · 0.936 |
| kcal in a founder-day | 726 · 722 | 1156 · 1160 | 1551 · 1596 | 2327 · 2384 | 2690 · 2604 |
| kcal out a founder-day | 3294 · 3286 | 3303 · 3308 | 3524 · 3540 | 3580 · 3692 | 3309 · 3317 |
| founder-days | 7788 · 7829 | 7186 · 7147 | 5189 · 5212 | 2613 · 2685 | 1273 · 1177 |
| hours hungry a founder-day | 5.8 · 5.8 | 9.7 · 10.0 | 11.4 · 11.5 | 8.4 · 8.8 | 6.6 · 6.0 |
| hungry choices won by eating | 29.8% · 28.6% | 25.2% · 25.0% | 22.0% · 22.4% | 22.5% · 21.8% | 20.3% · 15.9% |
| thirsty choices won by drinking | 0.1% · 0.1% | 0.2% · 0.2% | 0.4% · 0.2% | 0.0% · 0.2% | 0.1% · 0.2% |
| choices a founder-day | 33.1 · 33.0 | 29.2 · 29.4 | 26.4 · 27.5 | 26.9 · 28.3 | 31.4 · 33.2 |

Hours a founder-day by what the body is at (S · N):

| | days 1–10 | days 11–20 | days 21–30 | days 31–40 | days 41–48 |
|---|---|---|---|---|---|
| eatSeen | 4.64 · 4.59 | 6.80 · 6.72 | 7.69 · 7.63 | 8.81 · 8.49 | 8.38 · 7.78 |
| eatRemembered | 0.44 · 0.47 | 0.92 · 0.91 | 1.31 · 1.28 | 1.70 · 1.74 | 1.70 · 1.79 |
| eatHeld | 0.08 · 0.08 | 0.06 · 0.06 | 0.05 · 0.05 | 0.04 · 0.05 | 0.05 · 0.04 |
| gather | 1.23 · 1.20 | 0.98 · 1.00 | 0.97 · 0.95 | 0.94 · 1.03 | 0.93 · 1.18 |
| drink | 0.04 · 0.03 | 0.04 · 0.04 | 0.04 · 0.04 | 0.02 · 0.03 | 0.01 · 0.03 |
| approachFood | 2.01 · 2.03 | 1.21 · 1.16 | 0.97 · 0.93 | 0.76 · 0.64 | 0.86 · 0.74 |
| approachWater | 0.05 · 0.06 | 0.03 · 0.04 | 0.03 · 0.03 | 0.01 · 0.02 | 0.01 · 0.01 |
| approachPerson | 0.03 · 0.03 | 0.02 · 0.01 | 0.00 · 0.00 | 0.00 · 0.00 | 0.00 · 0.00 |
| approachOther | 1.88 · 1.83 | 1.15 · 1.12 | 0.90 · 0.87 | 0.76 · 0.62 | 0.71 · 0.71 |
| avoidAnimal | 0.17 · 0.18 | 0.09 · 0.10 | 0.07 · 0.08 | 0.08 · 0.09 | 0.08 · 0.08 |
| avoidPerson | 0.03 · 0.03 | 0.01 · 0.02 | 0.00 · 0.00 | 0.00 · 0.00 | 0.00 · 0.00 |
| avoidOther | 3.04 · 3.12 | 1.83 · 1.89 | 1.42 · 1.47 | 1.09 · 1.16 | 1.19 · 1.08 |
| explore | 0.92 · 0.91 | 1.97 · 2.08 | 2.25 · 2.32 | 1.93 · 2.09 | 1.94 · 2.14 |
| rest | 0.48 · 0.45 | 0.27 · 0.28 | 0.23 · 0.23 | 0.22 · 0.22 | 0.18 · 0.30 |
| sleep | 5.19 · 5.23 | 5.42 · 5.35 | 5.19 · 5.25 | 4.88 · 4.97 | 5.01 · 5.13 |
| persons | 1.12 · 1.22 | 0.73 · 0.78 | 0.26 · 0.27 | 0.10 · 0.13 | 0.19 · 0.13 |
| objects | 0.76 · 0.78 | 0.74 · 0.74 | 0.69 · 0.73 | 0.67 · 0.76 | 0.74 · 1.00 |
| sleepForced | 1.80 · 1.78 | 1.67 · 1.70 | 1.91 · 1.88 | 2.00 · 1.96 | 2.02 · 1.87 |
| signal | 0.10 · 0.00 | 0.06 · 0.00 | 0.02 · 0.00 | 0.00 · 0.00 | 0.00 · 0.00 |

Founders alive (S · N) at the end of day 10: 759 · 765; 20: 643 · 638; 24: 564 · 553; 30: 366 · 388; 40: 187 · 188; 48: 123 · 117 (by seed at 48: S 12, 15, 21, 12, 4, 16, 25, 18; N 15, 13, 18, 17, 9, 14, 14, 17).

Deaths by day 24 (S · N): starvation 88 · 96; animal 58 · 55; dehydration 48 · 60; blows 20 · 19; poisoning 6 · 8; hypothermia 7 · 6; infection 6 · 2; shock 2 · 0; old_age 1 · 1.

Deaths by day 48 (S · N): starvation 405 · 416; animal 101 · 103; dehydration 79 · 87; hypothermia 41 · 25; poisoning 23 · 28; blows 20 · 21; infection 6 · 2; shock 2 · 0; old_age 1 · 1.

## Added after the results (not preregistered)

- **The cost on these founders** (5.4's dials drew new founders, so item 27's founders are no longer on `main`): alive at day 48, S 264 against N 278 on seeds 11–26 (11–18: 141 against 161; 19–26: 123 against 117); per-seed N − S 6, -1, 3, 5, 2, 6, 4, -5, 3, -2, -3, 5, 5, -2, -11, -1; exact two-sided sign-flip over all 2^16 assignments p = 0.506.
- **How soon the arms part:** in days 1–24 on seeds 11–26, 10,116 of S's 1,030,807 founder choices (0.98%) drew a different act than the same draw would have without the signal candidates (a signal, or another act moved along the cumulative weights); the first choice with a signal candidate came on day 1 of every run. From then on positions, encounters and every later draw differ, so S and N are different histories of the same founders, not the same history with signals added.

