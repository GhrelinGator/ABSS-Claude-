## 1. Life table (founders, seeds pooled)

**A** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 105 | 33 | 20 | 14 |
| person-years at risk | 508.9 | 54.4 | 26.9 | 15.6 | 13.7 |
| deaths, all causes | 695 | 72 | 13 | 6 | 1 |
| deaths a person-year, all causes | 1.37 | 1.32 | 0.48 | 0.39 | 0.07 |
| share living through the year, of those who began it | 0.13 | 0.31 | 0.61 | 0.70 | 0.93 |
| starvation: deaths (a person-year) | 403 (0.792) | 33 (0.606) | 3 (0.112) | 0 (0.000) | 0 (0.000) |
| animal: deaths (a person-year) | 115 (0.226) | 22 (0.404) | 4 (0.149) | 4 (0.257) | 1 (0.073) |
| dehydration: deaths (a person-year) | 116 (0.228) | 12 (0.220) | 6 (0.223) | 2 (0.129) | 0 (0.000) |
| poisoning: deaths (a person-year) | 25 (0.049) | 2 (0.037) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| blows: deaths (a person-year) | 24 (0.047) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| infection: deaths (a person-year) | 6 (0.012) | 1 (0.018) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hyperthermia: deaths (a person-year) | 4 (0.008) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| shock: deaths (a person-year) | 2 (0.004) | 1 (0.018) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| old_age: deaths (a person-year) | 0 (0.000) | 1 (0.018) | 0 (0.000) | 0 (0.000) | 0 (0.000) |

**B** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 8 | 0 | 0 | 0 |
| person-years at risk | 501.4 | 0.6 | 0.0 | 0.0 | 0.0 |
| deaths, all causes | 792 | 8 | 0 | 0 | 0 |
| deaths a person-year, all causes | 1.58 | 12.36 | — | — | — |
| share living through the year, of those who began it | 0.01 | 0.00 | — | — | — |

**C** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 136 | 45 | 18 | 11 |
| person-years at risk | 526.1 | 78.1 | 25.8 | 13.0 | 8.9 |
| deaths, all causes | 664 | 91 | 27 | 7 | 5 |
| deaths a person-year, all causes | 1.26 | 1.17 | 1.05 | 0.54 | 0.56 |
| share living through the year, of those who began it | 0.17 | 0.33 | 0.40 | 0.61 | 0.55 |

**C0** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 112 | 42 | 25 | 10 |
| person-years at risk | 511.3 | 63.2 | 33.9 | 15.2 | 8.6 |
| deaths, all causes | 688 | 70 | 17 | 15 | 3 |
| deaths a person-year, all causes | 1.35 | 1.11 | 0.50 | 0.99 | 0.35 |
| share living through the year, of those who began it | 0.14 | 0.38 | 0.60 | 0.40 | 0.70 |

Newborns in A: 2 born, 2 died (hypothermia 1, blows 1).

## 2. Why those who pass the first year go on living

Survivors (alive at the end of day 48): 105 of 800.

| Dial | founders mean (sd) | survivors − first-year dead, sd units | p | Holm p |
|---|---|---|---|---|
| frameScale | 0.991 (0.110) | 0.08 | 0.4316 | 1.0000 |
| basalScale | 0.999 (0.074) | -0.17 | 0.1135 | 1.0000 |
| learningRate | 0.999 (0.211) | -0.10 | 0.3363 | 1.0000 |
| traceHalfLife | 1.373 (0.751) | -0.22 | 0.0400 | 0.7409 |
| curiosity | 0.300 (0.131) | 0.09 | 0.4060 | 1.0000 |
| explorationTemperature | 0.011 (0.005) | -0.21 | 0.0390 | 0.7409 |
| riskTolerance | 0.000 (0.207) | 0.06 | 0.5878 | 1.0000 |
| hiddenCauseBias | -0.023 (0.829) | 0.01 | 0.9606 | 1.0000 |
| gutTraceHalfLife | 5.918 (2.416) | -0.06 | 0.5817 | 1.0000 |
| needCuriosity | 1.005 (0.406) | 0.09 | 0.4130 | 1.0000 |
| restlessness | 0.252 (0.105) | -0.11 | 0.3276 | 1.0000 |
| successBias | -0.009 (0.426) | 0.01 | 0.9650 | 1.0000 |
| attendedModelBias | -0.019 (0.410) | -0.05 | 0.5982 | 1.0000 |
| conformityBias | -0.024 (0.415) | 0.10 | 0.3299 | 1.0000 |
| attachmentStrength | -0.018 (0.810) | 0.01 | 0.9369 | 1.0000 |
| separationSensitivity | -0.002 (0.794) | 0.06 | 0.5893 | 1.0000 |
| coRearedMateAversion | 0.018 (0.826) | -0.01 | 0.8874 | 1.0000 |
| imitationPull | 0.010 (0.777) | 0.04 | 0.6912 | 1.0000 |
| otherSexBias | 0.992 (0.401) | 0.16 | 0.1203 | 1.0000 |

Body and place (not dials; place tested as a family of 4, Holm):

| Measure | survivors median | first-year dead median | survivors − dead (means, sd units) | p | Holm p |
|---|---|---|---|---|---|
| female (share) | 0.86 (mean) | 0.46 (mean) | 0.80 | <0.0001 | — |
| age at founding, years | 25.87 (mean) | 26.88 (mean) | -0.21 | 0.0536 | — |
| to the nearest river, spring or lake, m | 1038.2 | 939.0 | 0.09 | 0.4458 | 1.0000 |
| digestible plant food within 400 m, thousand kcal | 13871.9 | 14289.5 | -0.06 | 0.5043 | 1.0000 |
| digestible plant food within 1.5 km, thousand kcal | 203131.7 | 206364.5 | -0.03 | 0.7188 | 1.0000 |
| a novice's best rate within 400 m, kcal an hour | 208.4 | 209.1 | 0.09 | 0.3838 | 1.0000 |

Founders alive, by condition and seed:

| Condition | day | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | all |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 48 | 23 | 8 | 15 | 15 | 15 | 13 | 6 | 10 | 105 |
| A | 96 | 4 | 1 | 9 | 4 | 4 | 5 | 1 | 5 | 33 |
| A | 240 | 0 | 1 | 4 | 3 | 0 | 3 | 0 | 2 | 13 |
| B | 48 | 3 | 0 | 1 | 0 | 0 | 0 | 4 | 0 | 8 |
| B | 96 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| B | 240 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| C0 | 48 | 23 | 16 | 14 | 9 | 15 | 15 | 3 | 17 | 112 |
| C0 | 96 | 6 | 7 | 5 | 5 | 8 | 4 | 3 | 4 | 42 |
| C0 | 240 | 0 | 1 | 0 | 5 | 0 | 0 | 0 | 1 | 7 |
| C | 48 | 22 | 12 | 16 | 16 | 18 | 17 | 17 | 18 | 136 |
| C | 96 | 7 | 5 | 9 | 9 | 4 | 2 | 5 | 4 | 45 |
| C | 240 | 0 | 1 | 1 | 1 | 0 | 1 | 1 | 1 | 6 |

C against C0 at day 48: 136 against 112 (1.21 times), C ahead on 6 of 8 seeds: **dials matter a little** (the preregistered threshold: at least 1.5 times and ahead on 6 of 8).

## 3. The energy chain of starvation (A)

Groups: starvers (died of starvation in the first year) 403, livers (alive at day 48) 105, other first-year dead 292. Days 1–10 of each founder's life (full days only; a founder dead before day 10 gives the days it had).

| Measure, days 1–10 | starvers median | livers median | other dead median | starvers − livers, share of livers | p (medians, within seed) | differs? |
|---|---|---|---|---|---|---|
| L1 food in reach: best rate within 400 m by hand, kcal/h | 233.94 | 238.88 | 230.55 | -2% | 0.0905 | no |
| L1 (with a stick held, for dug food), kcal/h | 842.19 | 859.99 | 829.98 | -2% | 0.0905 | no |
| L2 eats when hungry: share of hunger > 0.5 hours with food going down | 0.05 | 0.06 | 0.04 | -14% | 0.7441 | no |
| L3 handling rate: kcal an hour food went down | 150.69 | 178.17 | 158.52 | -15% | 0.0192 | no |
| L4 hours food went down a day | 2.10 | 2.53 | 1.57 | -17% | 0.1337 | no |
| L5 eaten ÷ spent | 0.10 | 0.19 | 0.10 | -46% | 0.0002 | **yes** |
| kcal eaten a day | 310.88 | 474.17 | 258.03 | -34% | 0.0002 | (not a link) |
| kcal spent a day | 3039.00 | 2647.22 | 2625.36 | 15% | 0.0002 | (not a link) |
| hours asleep a day | 7.75 | 7.85 | 8.25 | -1% | 0.8878 | (not a link) |
| hours of hunger > 0.5 a day | 11.35 | 0.00 | 0.00 | —% | 0.0002 | (not a link) |
| hours of thirst > 0.5 a day | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| hours digging with a stick a day | 0.15 | 0.35 | 0.15 | -57% | 0.0002 | (not a link) |
| hours digging by hand a day | 0.50 | 0.73 | 0.43 | -32% | 0.0002 | (not a link) |
| share of kcal from seasonal plants | 0.10 | 0.07 | 0.06 | 31% | 0.2354 | (not a link) |
| share of kcal from dug plants | 0.71 | 0.79 | 0.79 | -10% | 0.0330 | (not a link) |
| share of kcal from meat | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| share of kcal from held portions | 0.11 | 0.10 | 0.07 | 4% | 0.9375 | (not a link) |

**The first link that differs (most upstream, by the preregistered rule): L5 eaten ÷ spent.**

Day from which each link first differs (3-day windows, the same rule; founders alive through the window):

- L1 food in reach: best rate within 400 m by hand, kcal/h: day 39
- L1 (with a stick held, for dug food), kcal/h: day 40
- L2 eats when hungry: share of hunger > 0.5 hours with food going down: day 4
- L3 handling rate: kcal an hour food went down: day 6
- L4 hours food went down a day: day 3
- L5 eaten ÷ spent: day 1

Day by day (medians of founders alive that full day; s starvers, l livers):

| day | n s/l | eaten s / l | spent s / l | fat kg s / l | h eating s / l | kcal/h eating s / l | h asleep s / l | h stick s / l | h dig by hand s / l | in reach s / l |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 403/105 | 271.3 / 406.0 | 3472.5 / 3011.7 | 6.7 / 8.8 | 2.2 / 2.5 | 116.4 / 143.3 | 0.0 / 0.2 | 0.0 / 0.0 | 1.2 / 1.5 | 212.6 / 215.1 |
| 2 | 403/105 | 263.3 / 277.2 | 3208.6 / 2700.6 | 6.5 / 8.6 | 2.0 / 2.0 | 166.0 / 155.0 | 9.7 / 10.0 | 0.0 / 0.0 | 0.0 / 0.0 | 219.7 / 223.2 |
| 3 | 403/105 | 149.9 / 290.0 | 3167.6 / 2766.1 | 6.2 / 8.4 | 1.7 / 1.8 | 152.0 / 217.7 | 7.5 / 8.2 | 0.0 / 0.0 | 0.0 / 0.0 | 226.1 / 226.3 |
| 5 | 403/105 | 156.2 / 266.5 | 2963.3 / 2676.8 | 5.8 / 8.1 | 1.7 / 2.0 | 130.0 / 136.9 | 8.2 / 8.2 | 0.0 / 0.0 | 0.0 / 0.0 | 234.4 / 241.2 |
| 7 | 403/105 | 175.3 / 233.2 | 2833.5 / 2381.6 | 5.4 / 7.7 | 1.8 / 2.0 | 132.7 / 198.7 | 8.8 / 9.0 | 0.0 / 0.0 | 0.0 / 0.0 | 240.1 / 255.6 |
| 10 | 403/105 | 185.7 / 402.2 | 3011.8 / 2579.8 | 4.9 / 7.3 | 1.8 / 2.5 | 121.0 / 224.2 | 8.2 / 7.8 | 0.0 / 0.0 | 0.0 / 0.0 | 248.7 / 256.2 |
| 14 | 403/105 | 249.3 / 669.9 | 2929.0 / 2644.6 | 4.2 / 6.7 | 2.0 / 4.0 | 105.7 / 156.4 | 8.0 / 7.2 | 0.0 / 0.0 | 0.0 / 0.0 | 258.0 / 265.1 |
| 20 | 403/105 | 308.1 / 723.7 | 2713.6 / 2573.9 | 3.4 / 6.0 | 5.7 / 7.3 | 65.7 / 107.5 | 7.7 / 7.5 | 0.0 / 0.0 | 0.0 / 0.0 | 268.8 / 285.6 |
| 30 | 230/105 | 862.4 / 2147.5 | 3200.6 / 3006.0 | 3.1 / 4.8 | 7.7 / 12.0 | 155.2 / 223.4 | 6.3 / 6.8 | 0.0 / 0.0 | 0.0 / 0.0 | 354.4 / 382.0 |
| 40 | 53/105 | 742.0 / 3399.1 | 2749.4 / 2856.8 | 3.3 / 4.5 | 5.7 / 10.8 | 221.1 / 297.0 | 6.5 / 6.0 | 0.0 / 0.0 | 0.0 / 1.7 | 432.4 / 555.6 |
| 47 | 3/105 | 0.0 / 3157.6 | 2379.3 / 2795.2 | 3.1 / 4.5 | 0.0 / 9.2 | 220.7 / 305.8 | 5.0 / 6.0 | 0.0 / 0.0 | 0.0 / 0.8 | 387.7 / 577.0 |

Starvers' last full days before death (medians):

| days before death | n | eaten | spent | fat kg | h eating | kcal/h eating | h asleep | h stick | h dig by hand | in reach |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 403 | 213.5 | 3154.0 | 1.9 | 4.0 | 105.0 | 6.7 | 0.0 | 0.0 | 334.1 |
| 3 | 403 | 305.4 | 3168.8 | 2.2 | 4.8 | 128.1 | 6.5 | 0.0 | 0.0 | 320.2 |
| 5 | 403 | 369.1 | 3088.6 | 2.5 | 5.8 | 111.6 | 6.8 | 0.0 | 0.0 | 300.5 |
| 10 | 403 | 318.2 | 3028.9 | 3.3 | 6.2 | 75.1 | 7.5 | 0.0 | 0.0 | 279.9 |

Livers, days 1–10 → days 39–48 (medians, paired): eaten ÷ spent 0.19 → 0.99 (higher later for 103 of 105); handling rate 178.17 → 308.32 (higher later for 89 of 105); hours eating 2.53 → 10.42 (higher later for 100 of 105); hours digging with a stick 0.35 → 0.20 (higher later for 42 of 105); best rate in reach by hand 238.88 → 577.36 (higher later for 105 of 105).

## Not preregistered: by sex (added after section 2 showed the sex difference)

| Sex | founders | alive day 48 | day 96 | day 240 | starved in year 1 | eaten a day, days 1–10 (median) | spent a day, days 1–10 (median) | fat at day 1 end, kg (median) |
|---|---|---|---|---|---|---|---|---|
| women | 407 | 90 | 30 | 13 | 120 | 322 | 2500 | 8.8 |
| men | 393 | 15 | 3 | 0 | 283 | 304 | 3132 | 6.6 |

Hours a day at each act, days 1–10 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | drop | follow | mate |
|---|---|---|---|---|---|---|---|---|---|---|---|
| women | 405 | 4.0 | 5.0 | 3.8 | 0.6 | 0.3 | 7.9 | 1.2 | 0.2 | 0.3 | 0.2 |
| men | 392 | 3.8 | 5.0 | 3.7 | 0.6 | 0.4 | 8.0 | 1.3 | 0.2 | 0.3 | 0.2 |
| starvers | 403 | 4.1 | 4.8 | 3.5 | 0.7 | 0.3 | 7.9 | 1.3 | 0.2 | 0.3 | 0.2 |
| livers | 105 | 5.0 | 4.6 | 3.5 | 0.5 | 0.4 | 7.8 | 1.2 | 0.2 | 0.3 | 0.2 |

Hours a day at each act, days 39–48 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | manipulate | touch |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 159 | 10.2 | 1.7 | 1.4 | 2.1 | 0.2 | 6.8 | 0.9 | 0.3 | 0.1 |
| men | 37 | 9.3 | 1.2 | 1.3 | 3.7 | 0.3 | 6.9 | 0.7 | 0.3 | 0.0 |
| starvers | 61 | 6.9 | 1.8 | 1.7 | 4.9 | 0.2 | 6.8 | 0.7 | 0.4 | 0.3 |
| livers | 105 | 11.2 | 1.6 | 1.4 | 1.3 | 0.2 | 6.8 | 0.9 | 0.3 | 0.0 |

B: alive at day 48, women 8 of 407, men 0 of 393.

C: alive at day 48, women 107 of 407, men 29 of 393.

C0: alive at day 48, women 89 of 407, men 23 of 393.

## 4. What replacement would take (A)

| Year since founding | 1 | 2 | 3 | 4 | 5 | all |
|---|---|---|---|---|---|---|
| woman-years alive (18 or more) | 279.0 | 47.9 | 25.8 | 15.6 | 13.7 | 381.9 |
| share of woman-hours fertile (readiness > 0) | 9.3% | 72.3% | 80.4% | 83.7% | 64.9% | 27.1% |
| of fertile woman-hours, a fertile man within 150 m | 2.6% | 0.0% | 0.0% | 0.0% | 0.0% | 0.7% |
| of fertile woman-hours, a fertile man within 600 m | 17.1% | 0.8% | 0.0% | 0.0% | 0.0% | 4.6% |
| conceptions | 5 | 0 | 0 | 0 | 0 | 5 |

Women founders' share living through each year: 0.22, 0.33, 0.67, 0.70, 0.93 (years 1–5; from year 6 on taken at 0.93).

Births 2, conceptions 5 in 381.9 woman-years: 0.0052 births and 0.0131 conceptions a woman-year.

daughters = ½ × I (survival from birth to 18) × E (woman-years alive from 18 to 45) × b (births a woman-year)

| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | needed, the other two at the Hadza's |
|---|---|---|---|---|
| I, birth to 18 | 0.00 | 0.55 | 307.725 | 0.432 |
| E, woman-years from 18 | 1.24 | 20.8 (0.98 a year) | none would do | 16.364 |
| b, births a woman-year | 0.0052 | 0.222 (6 in 27 years) | none would do | 0.175 |
| daughters | 0.0000 | 1.27 | | |

With I at the Hadza's 0.55 and E and b at A's, daughters would be 0.0018; E at the Hadza's with I and b at A's (I = 0) is 0; I and E at the Hadza's with b at A's, 0.030.
