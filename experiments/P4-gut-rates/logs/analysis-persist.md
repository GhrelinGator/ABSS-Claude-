## 1. Life table (founders, seeds pooled)

**A** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 156 | 48 | 28 | 17 |
| person-years at risk | 515.3 | 86.9 | 38.5 | 20.3 | 14.5 |
| deaths, all causes | 644 | 108 | 20 | 11 | 3 |
| deaths a person-year, all causes | 1.25 | 1.24 | 0.52 | 0.54 | 0.21 |
| share living through the year, of those who began it | 0.19 | 0.31 | 0.58 | 0.61 | 0.82 |
| starvation: deaths (a person-year) | 350 (0.679) | 57 (0.656) | 4 (0.104) | 1 (0.049) | 0 (0.000) |
| animal: deaths (a person-year) | 121 (0.235) | 25 (0.288) | 7 (0.182) | 3 (0.148) | 1 (0.069) |
| dehydration: deaths (a person-year) | 118 (0.229) | 19 (0.219) | 7 (0.182) | 6 (0.296) | 2 (0.138) |
| blows: deaths (a person-year) | 28 (0.054) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| poisoning: deaths (a person-year) | 23 (0.045) | 2 (0.023) | 1 (0.026) | 0 (0.000) | 0 (0.000) |
| infection: deaths (a person-year) | 4 (0.008) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hypothermia: deaths (a person-year) | 0 (0.000) | 3 (0.035) | 1 (0.026) | 0 (0.000) | 0 (0.000) |
| shock: deaths (a person-year) | 0 (0.000) | 1 (0.012) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hyperthermia: deaths (a person-year) | 0 (0.000) | 1 (0.012) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| old_age: deaths (a person-year) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 1 (0.049) | 0 (0.000) |

Newborns in A: 2 born, 2 died (hypothermia 2).

## 2. Why those who pass the first year go on living

Survivors (alive at the end of day 48): 156 of 800.

| Dial | founders mean (sd) | survivors − first-year dead, sd units | p | Holm p |
|---|---|---|---|---|
| frameScale | 0.997 (0.110) | 0.05 | 0.6033 | 1.0000 |
| basalScale | 0.999 (0.071) | -0.20 | 0.0225 | 0.4725 |
| learningRate | 0.994 (0.212) | 0.08 | 0.3857 | 1.0000 |
| traceHalfLife | 1.326 (0.734) | -0.03 | 0.7180 | 1.0000 |
| curiosity | 0.296 (0.123) | 0.11 | 0.1961 | 1.0000 |
| explorationTemperature | 0.012 (0.005) | 0.08 | 0.3730 | 1.0000 |
| riskTolerance | 0.007 (0.206) | -0.00 | 0.9827 | 1.0000 |
| hiddenCauseBias | 0.001 (0.828) | -0.18 | 0.0503 | 1.0000 |
| gutTraceHalfLife | 5.995 (2.546) | 0.07 | 0.4540 | 1.0000 |
| needCuriosity | 1.004 (0.414) | 0.21 | 0.0197 | 0.4334 |
| restlessness | 0.255 (0.104) | 0.02 | 0.8382 | 1.0000 |
| successBias | -0.002 (0.399) | -0.03 | 0.7053 | 1.0000 |
| attendedModelBias | 0.007 (0.409) | 0.07 | 0.4434 | 1.0000 |
| conformityBias | 0.002 (0.413) | -0.08 | 0.3639 | 1.0000 |
| attachmentStrength | 0.043 (0.823) | -0.06 | 0.5159 | 1.0000 |
| separationSensitivity | 0.007 (0.813) | 0.10 | 0.2532 | 1.0000 |
| coRearedMateAversion | -0.005 (0.838) | 0.02 | 0.8181 | 1.0000 |
| imitationPull | -0.016 (0.843) | 0.16 | 0.0706 | 1.0000 |
| otherSexBias | 0.997 (0.405) | 0.07 | 0.4396 | 1.0000 |
| sucklingPull | 0.976 (0.425) | 0.04 | 0.6639 | 1.0000 |
| birthBondGain | 6.046 (2.383) | -0.02 | 0.7918 | 1.0000 |
| needGain | 1.978 (0.805) | 0.15 | 0.0924 | 1.0000 |

Body and place (not dials; place tested as a family of 4, Holm):

| Measure | survivors median | first-year dead median | survivors − dead (means, sd units) | p | Holm p |
|---|---|---|---|---|---|
| female (share) | 0.71 (mean) | 0.46 (mean) | 0.50 | <0.0001 | — |
| age at founding, years | 25.71 (mean) | 27.00 (mean) | -0.26 | 0.0028 | — |
| to the nearest river, spring or lake, m | 905.6 | 947.2 | -0.02 | 0.8324 | 1.0000 |
| digestible plant food within 400 m, thousand kcal | 14293.8 | 14372.6 | -0.13 | 0.1959 | 0.7835 |
| digestible plant food within 1.5 km, thousand kcal | 205343.2 | 206247.4 | -0.10 | 0.3867 | 1.0000 |
| a novice's best rate within 400 m, kcal an hour | 208.8 | 208.9 | -0.07 | 0.4150 | 1.0000 |

Founders alive, by condition and seed:

| Condition | day | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | all |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 48 | 24 | 13 | 21 | 23 | 19 | 17 | 20 | 19 | 156 |
| A | 96 | 7 | 4 | 8 | 6 | 6 | 4 | 8 | 5 | 48 |
| A | 240 | 1 | 1 | 4 | 3 | 0 | 2 | 3 | 0 | 14 |

## 3. The energy chain of starvation (A)

Groups: starvers (died of starvation in the first year) 350, livers (alive at day 48) 156, other first-year dead 294. Days 1–10 of each founder's life (full days only; a founder dead before day 10 gives the days it had).

| Measure, days 1–10 | starvers median | livers median | other dead median | starvers − livers, share of livers | p (medians, within seed) | differs? |
|---|---|---|---|---|---|---|
| L1 food in reach: best rate within 400 m by hand, kcal/h | 235.47 | 245.11 | 231.51 | -4% | 0.0075 | no |
| L1 (with a stick held, for dug food), kcal/h | 847.70 | 882.38 | 833.45 | -4% | 0.0075 | no |
| L2 eats when hungry: share of hunger > 0.5 hours with food going down | 0.05 | 0.03 | 0.02 | 65% | 0.2074 | no |
| L3 handling rate: kcal an hour food went down | 156.78 | 193.18 | 148.84 | -19% | 0.0057 | no |
| L4 hours food went down a day | 2.81 | 3.65 | 2.27 | -23% | 0.0067 | **yes** |
| L5 eaten ÷ spent | 0.13 | 0.23 | 0.12 | -43% | 0.0002 | **yes** |
| kcal eaten a day | 401.28 | 695.41 | 313.90 | -42% | 0.0002 | (not a link) |
| kcal spent a day | 3169.81 | 2927.36 | 2716.02 | 8% | 0.0002 | (not a link) |
| hours asleep a day | 7.47 | 7.43 | 7.75 | 1% | 0.8355 | (not a link) |
| hours of hunger > 0.5 a day | 7.27 | 0.00 | 0.00 | —% | 0.0002 | (not a link) |
| hours of thirst > 0.5 a day | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| hours digging with a stick a day | 0.17 | 0.43 | 0.13 | -61% | 0.0002 | (not a link) |
| hours digging by hand a day | 0.57 | 0.92 | 0.53 | -38% | 0.0002 | (not a link) |
| share of kcal from seasonal plants | 0.10 | 0.07 | 0.07 | 38% | 0.1822 | (not a link) |
| share of kcal from dug plants | 0.73 | 0.84 | 0.77 | -13% | 0.0005 | (not a link) |
| share of kcal from meat | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| share of kcal from held portions | 0.09 | 0.06 | 0.08 | 53% | 0.0215 | (not a link) |

**The first link that differs (most upstream, by the preregistered rule): L4 hours food went down a day.**

Day from which each link first differs (3-day windows, the same rule; founders alive through the window):

- L1 food in reach: best rate within 400 m by hand, kcal/h: never in days 1–48
- L1 (with a stick held, for dug food), kcal/h: never in days 1–48
- L2 eats when hungry: share of hunger > 0.5 hours with food going down: never in days 1–48
- L3 handling rate: kcal an hour food went down: day 3
- L4 hours food went down a day: day 2
- L5 eaten ÷ spent: day 1

Day by day (medians of founders alive that full day; s starvers, l livers):

| day | n s/l | eaten s / l | spent s / l | fat kg s / l | h eating s / l | kcal/h eating s / l | h asleep s / l | h stick s / l | h dig by hand s / l | in reach s / l |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 350/156 | 356.3 / 414.3 | 3561.7 / 3179.4 | 6.7 / 9.1 | 2.9 / 3.5 | 120.7 / 112.0 | 0.0 / 0.0 | 0.0 / 0.0 | 1.3 / 1.3 | 215.7 / 214.4 |
| 2 | 350/156 | 417.0 / 437.3 | 3323.1 / 2944.1 | 6.5 / 8.9 | 2.2 / 3.5 | 161.1 / 172.2 | 9.5 / 9.3 | 0.0 / 0.0 | 0.0 / 0.0 | 224.2 / 224.3 |
| 3 | 350/156 | 262.5 / 435.6 | 3305.0 / 2967.6 | 6.3 / 8.7 | 2.0 / 2.0 | 138.7 / 186.6 | 7.7 / 7.8 | 0.0 / 0.0 | 0.0 / 0.0 | 228.0 / 230.8 |
| 5 | 350/156 | 280.8 / 536.7 | 3092.5 / 2834.5 | 5.9 / 8.3 | 2.0 / 2.7 | 156.0 / 211.5 | 8.0 / 7.7 | 0.0 / 0.0 | 0.0 / 0.0 | 237.4 / 244.4 |
| 7 | 350/156 | 218.5 / 420.7 | 2948.8 / 2641.8 | 5.5 / 8.0 | 1.8 / 2.0 | 141.0 / 226.8 | 8.4 / 8.2 | 0.0 / 0.0 | 0.0 / 0.0 | 247.3 / 255.2 |
| 10 | 350/156 | 275.2 / 717.3 | 3164.2 / 2812.8 | 4.9 / 7.5 | 2.2 / 3.8 | 149.0 / 191.7 | 7.7 / 7.2 | 0.0 / 0.0 | 0.0 / 0.0 | 253.8 / 266.1 |
| 14 | 350/156 | 485.3 / 870.1 | 3030.9 / 2756.0 | 4.3 / 7.1 | 4.3 / 5.1 | 133.2 / 175.3 | 7.7 / 7.8 | 0.0 / 0.0 | 0.0 / 0.0 | 265.5 / 283.5 |
| 20 | 333/156 | 426.0 / 814.5 | 2812.7 / 2664.8 | 3.4 / 6.4 | 6.0 / 6.3 | 75.4 / 129.6 | 7.2 / 7.7 | 0.0 / 0.0 | 0.0 / 0.0 | 287.9 / 299.7 |
| 30 | 184/156 | 1294.1 / 2192.2 | 3425.4 / 3295.3 | 3.0 / 5.4 | 8.0 / 11.7 | 196.7 / 214.7 | 6.5 / 7.3 | 0.0 / 0.0 | 0.0 / 0.0 | 350.6 / 388.7 |
| 40 | 43/156 | 1259.1 / 3510.6 | 3191.3 / 3146.1 | 2.6 / 4.7 | 5.7 / 10.5 | 291.1 / 300.0 | 7.0 / 6.5 | 0.0 / 0.0 | 0.0 / 1.7 | 430.5 / 506.1 |
| 47 | 6/156 | 1030.2 / 2905.6 | 2727.4 / 2953.0 | 2.5 / 4.7 | 1.9 / 8.8 | 392.8 / 334.1 | 10.4 / 5.7 | 0.0 / 0.0 | 0.9 / 0.3 | 482.6 / 542.5 |

Starvers' last full days before death (medians):

| days before death | n | eaten | spent | fat kg | h eating | kcal/h eating | h asleep | h stick | h dig by hand | in reach |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 350 | 299.0 | 3238.4 | 1.9 | 3.8 | 160.5 | 6.5 | 0.0 | 0.0 | 343.1 |
| 3 | 350 | 549.4 | 3335.0 | 2.2 | 4.8 | 177.5 | 6.5 | 0.0 | 0.0 | 335.5 |
| 5 | 350 | 481.6 | 3248.6 | 2.4 | 5.2 | 151.2 | 6.5 | 0.0 | 0.0 | 320.5 |
| 10 | 350 | 449.6 | 3149.4 | 3.2 | 6.0 | 109.5 | 6.6 | 0.0 | 0.0 | 290.9 |

Livers, days 1–10 → days 39–48 (medians, paired): eaten ÷ spent 0.23 → 0.93 (higher later for 148 of 156); handling rate 193.18 → 302.86 (higher later for 116 of 156); hours eating 3.65 → 10.01 (higher later for 148 of 156); hours digging with a stick 0.43 → 0.32 (higher later for 75 of 156); best rate in reach by hand 245.11 → 525.17 (higher later for 156 of 156).

## Not preregistered: by sex (added after section 2 showed the sex difference)

| Sex | founders | alive day 48 | day 96 | day 240 | starved in year 1 | eaten a day, days 1–10 (median) | spent a day, days 1–10 (median) | fat at day 1 end, kg (median) |
|---|---|---|---|---|---|---|---|---|
| women | 407 | 111 | 37 | 13 | 93 | 420 | 2564 | 8.9 |
| men | 393 | 45 | 11 | 1 | 257 | 401 | 3263 | 6.7 |

Hours a day at each act, days 1–10 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | drop | follow |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 406 | 4.7 | 4.5 | 3.7 | 0.6 | 0.4 | 7.6 | 1.3 | 0.2 | 0.3 |
| men | 393 | 4.4 | 4.6 | 3.6 | 0.7 | 0.4 | 7.6 | 1.3 | 0.2 | 0.3 |
| starvers | 350 | 4.6 | 4.2 | 3.5 | 1.0 | 0.4 | 7.6 | 1.4 | 0.2 | 0.3 |
| livers | 156 | 5.3 | 4.5 | 3.7 | 0.3 | 0.3 | 7.4 | 1.2 | 0.2 | 0.3 |

Hours a day at each act, days 39–48 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | drop | manipulate |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 161 | 9.9 | 1.6 | 1.5 | 2.0 | 0.2 | 6.9 | 1.3 | 0.2 | 0.2 |
| men | 75 | 9.4 | 2.3 | 1.2 | 3.1 | 0.1 | 6.7 | 0.6 | 0.1 | 0.2 |
| starvers | 53 | 6.8 | 2.1 | 1.2 | 5.1 | 0.1 | 7.3 | 0.9 | 0.2 | 0.2 |
| livers | 156 | 10.8 | 1.8 | 1.6 | 1.3 | 0.2 | 6.7 | 1.1 | 0.2 | 0.2 |

## 4. What replacement would take (A)

| Year since founding | 1 | 2 | 3 | 4 | 5 | all |
|---|---|---|---|---|---|---|
| woman-years alive (18 or more) | 279.9 | 61.4 | 30.5 | 18.3 | 13.5 | 403.5 |
| share of woman-hours fertile (readiness > 0) | 9.8% | 62.1% | 71.8% | 81.4% | 79.8% | 28.0% |
| of fertile woman-hours, a fertile man within 150 m | 3.0% | 0.6% | 0.0% | 0.0% | 0.0% | 0.9% |
| of fertile woman-hours, a fertile man within 600 m | 17.4% | 2.2% | 0.1% | 0.0% | 0.0% | 5.0% |
| conceptions | 5 | 0 | 0 | 0 | 0 | 5 |

Women founders' share living through each year: 0.27, 0.33, 0.65, 0.67, 0.81 (years 1–5; from year 6 on taken at 0.81).

Births 2, conceptions 5 in 403.5 woman-years: 0.0050 births and 0.0124 conceptions a woman-year.

daughters = ½ × I (survival from birth to 18) × E (woman-years alive from 18 to 45) × b (births a woman-year)

| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | needed, the other two at the Hadza's |
|---|---|---|---|---|
| I, birth to 18 | 0.00 | 0.55 | 356.907 | 0.432 |
| E, woman-years from 18 | 1.13 | 20.8 (0.98 a year) | none would do | 16.364 |
| b, births a woman-year | 0.0050 | 0.222 (6 in 27 years) | none would do | 0.175 |
| daughters | 0.0000 | 1.27 | | |

With I at the Hadza's 0.55 and E and b at A's, daughters would be 0.0015; E at the Hadza's with I and b at A's (I = 0) is 0; I and E at the Hadza's with b at A's, 0.028.
