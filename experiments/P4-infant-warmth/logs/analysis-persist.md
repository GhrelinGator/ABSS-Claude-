## 1. Life table (founders, seeds pooled)

**A** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 151 | 44 | 23 | 12 |
| person-years at risk | 537.5 | 78.0 | 33.7 | 16.5 | 8.1 |
| deaths, all causes | 649 | 107 | 21 | 11 | 5 |
| deaths a person-year, all causes | 1.21 | 1.37 | 0.62 | 0.67 | 0.61 |
| share living through the year, of those who began it | 0.19 | 0.29 | 0.52 | 0.52 | 0.58 |
| starvation: deaths (a person-year) | 394 (0.733) | 48 (0.615) | 5 (0.149) | 2 (0.121) | 1 (0.123) |
| animal: deaths (a person-year) | 108 (0.201) | 30 (0.385) | 8 (0.238) | 3 (0.182) | 2 (0.246) |
| dehydration: deaths (a person-year) | 106 (0.197) | 22 (0.282) | 7 (0.208) | 5 (0.303) | 1 (0.123) |
| poisoning: deaths (a person-year) | 18 (0.033) | 2 (0.026) | 1 (0.030) | 0 (0.000) | 1 (0.123) |
| blows: deaths (a person-year) | 18 (0.033) | 2 (0.026) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| infection: deaths (a person-year) | 3 (0.006) | 1 (0.013) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hypothermia: deaths (a person-year) | 1 (0.002) | 2 (0.026) | 0 (0.000) | 1 (0.061) | 0 (0.000) |
| hyperthermia: deaths (a person-year) | 1 (0.002) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |

Newborns in A: 3 born, 3 died (hypothermia 3).

## 2. Why those who pass the first year go on living

Survivors (alive at the end of day 48): 151 of 800.

| Dial | founders mean (sd) | survivors − first-year dead, sd units | p | Holm p |
|---|---|---|---|---|
| frameScale | 0.997 (0.110) | -0.06 | 0.5194 | 1.0000 |
| basalScale | 0.999 (0.071) | -0.22 | 0.0144 | 0.3168 |
| learningRate | 0.994 (0.212) | -0.21 | 0.0215 | 0.4515 |
| traceHalfLife | 1.326 (0.734) | 0.10 | 0.2478 | 1.0000 |
| curiosity | 0.296 (0.123) | -0.01 | 0.8865 | 1.0000 |
| explorationTemperature | 0.012 (0.005) | 0.09 | 0.3183 | 1.0000 |
| riskTolerance | 0.007 (0.206) | 0.01 | 0.9005 | 1.0000 |
| hiddenCauseBias | 0.001 (0.828) | -0.13 | 0.1568 | 1.0000 |
| gutTraceHalfLife | 5.995 (2.546) | 0.09 | 0.3479 | 1.0000 |
| needCuriosity | 1.004 (0.414) | 0.05 | 0.5621 | 1.0000 |
| restlessness | 0.255 (0.104) | -0.16 | 0.0829 | 1.0000 |
| successBias | -0.002 (0.399) | 0.06 | 0.5142 | 1.0000 |
| attendedModelBias | 0.007 (0.409) | -0.03 | 0.7876 | 1.0000 |
| conformityBias | 0.002 (0.413) | -0.15 | 0.1037 | 1.0000 |
| attachmentStrength | 0.043 (0.823) | -0.01 | 0.8868 | 1.0000 |
| separationSensitivity | 0.007 (0.813) | 0.03 | 0.7250 | 1.0000 |
| coRearedMateAversion | -0.005 (0.838) | 0.03 | 0.7523 | 1.0000 |
| imitationPull | -0.016 (0.843) | 0.17 | 0.0616 | 1.0000 |
| otherSexBias | 0.997 (0.405) | -0.10 | 0.2594 | 1.0000 |
| sucklingPull | 0.976 (0.425) | -0.10 | 0.2730 | 1.0000 |
| birthBondGain | 6.046 (2.383) | -0.01 | 0.8707 | 1.0000 |
| needGain | 1.978 (0.805) | -0.04 | 0.6324 | 1.0000 |

Body and place (not dials; place tested as a family of 4, Holm):

| Measure | survivors median | first-year dead median | survivors − dead (means, sd units) | p | Holm p |
|---|---|---|---|---|---|
| female (share) | 0.73 (mean) | 0.46 (mean) | 0.54 | <0.0001 | — |
| age at founding, years | 26.08 (mean) | 26.91 (mean) | -0.17 | 0.0660 | — |
| to the nearest river, spring or lake, m | 928.8 | 939.5 | -0.10 | 0.2875 | 0.8624 |
| digestible plant food within 400 m, thousand kcal | 14404.4 | 14344.5 | -0.04 | 0.6026 | 0.8624 |
| digestible plant food within 1.5 km, thousand kcal | 202739.1 | 207087.4 | -0.11 | 0.1187 | 0.4748 |
| a novice's best rate within 400 m, kcal an hour | 208.3 | 209.1 | -0.06 | 0.4101 | 0.8624 |

Founders alive, by condition and seed:

| Condition | day | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | all |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 48 | 27 | 13 | 13 | 22 | 21 | 17 | 22 | 16 | 151 |
| A | 96 | 7 | 3 | 5 | 6 | 6 | 4 | 7 | 6 | 44 |
| A | 240 | 0 | 1 | 2 | 1 | 1 | 0 | 2 | 0 | 7 |

## 3. The energy chain of starvation (A)

Groups: starvers (died of starvation in the first year) 394, livers (alive at day 48) 151, other first-year dead 255. Days 1–10 of each founder's life (full days only; a founder dead before day 10 gives the days it had).

| Measure, days 1–10 | starvers median | livers median | other dead median | starvers − livers, share of livers | p (medians, within seed) | differs? |
|---|---|---|---|---|---|---|
| L1 food in reach: best rate within 400 m by hand, kcal/h | 236.47 | 240.70 | 231.48 | -2% | 0.1910 | no |
| L1 (with a stick held, for dug food), kcal/h | 851.30 | 866.54 | 833.32 | -2% | 0.1910 | no |
| L2 eats when hungry: share of hunger > 0.5 hours with food going down | 0.07 | 0.03 | 0.03 | 145% | 0.0792 | no |
| L3 handling rate: kcal an hour food went down | 150.05 | 190.49 | 163.06 | -21% | 0.0035 | **yes** |
| L4 hours food went down a day | 2.97 | 3.60 | 2.25 | -18% | 0.0305 | no |
| L5 eaten ÷ spent | 0.13 | 0.22 | 0.13 | -42% | 0.0002 | **yes** |
| kcal eaten a day | 402.12 | 623.01 | 337.74 | -35% | 0.0002 | (not a link) |
| kcal spent a day | 3137.36 | 2888.66 | 2723.50 | 9% | 0.0002 | (not a link) |
| hours asleep a day | 7.37 | 7.42 | 7.93 | -1% | 0.7973 | (not a link) |
| hours of hunger > 0.5 a day | 4.45 | 0.00 | 0.00 | —% | 0.0005 | (not a link) |
| hours of thirst > 0.5 a day | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| hours digging with a stick a day | 0.17 | 0.42 | 0.15 | -60% | 0.0002 | (not a link) |
| hours digging by hand a day | 0.59 | 0.77 | 0.53 | -23% | 0.0047 | (not a link) |
| share of kcal from seasonal plants | 0.12 | 0.06 | 0.06 | 93% | 0.0032 | (not a link) |
| share of kcal from dug plants | 0.74 | 0.82 | 0.75 | -9% | 0.0447 | (not a link) |
| share of kcal from meat | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| share of kcal from held portions | 0.08 | 0.08 | 0.08 | -0% | 0.9633 | (not a link) |

**The first link that differs (most upstream, by the preregistered rule): L3 handling rate: kcal an hour food went down.**

Day from which each link first differs (3-day windows, the same rule; founders alive through the window):

- L1 food in reach: best rate within 400 m by hand, kcal/h: day 42
- L1 (with a stick held, for dug food), kcal/h: never in days 1–48
- L2 eats when hungry: share of hunger > 0.5 hours with food going down: day 8
- L3 handling rate: kcal an hour food went down: day 2
- L4 hours food went down a day: day 1
- L5 eaten ÷ spent: day 1

Day by day (medians of founders alive that full day; s starvers, l livers):

| day | n s/l | eaten s / l | spent s / l | fat kg s / l | h eating s / l | kcal/h eating s / l | h asleep s / l | h stick s / l | h dig by hand s / l | in reach s / l |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 394/151 | 339.2 / 430.0 | 3514.7 / 3225.4 | 6.9 / 9.2 | 3.0 / 3.3 | 114.6 / 117.1 | 0.0 / 0.0 | 0.0 / 0.0 | 1.5 / 1.5 | 215.0 / 215.4 |
| 2 | 394/151 | 353.6 / 490.6 | 3267.7 / 2944.7 | 6.7 / 9.0 | 2.0 / 3.2 | 142.9 / 189.9 | 9.7 / 9.7 | 0.0 / 0.0 | 0.0 / 0.0 | 222.4 / 224.6 |
| 3 | 394/151 | 233.6 / 326.7 | 3228.4 / 2893.1 | 6.5 / 8.8 | 2.0 / 2.5 | 134.3 / 202.1 | 7.8 / 7.2 | 0.0 / 0.0 | 0.0 / 0.0 | 228.1 / 229.1 |
| 5 | 394/151 | 249.9 / 428.8 | 3150.6 / 2726.1 | 6.0 / 8.4 | 2.0 / 2.2 | 139.6 / 176.6 | 7.7 / 7.8 | 0.0 / 0.0 | 0.0 / 0.0 | 237.0 / 239.2 |
| 7 | 394/151 | 246.1 / 333.6 | 2947.6 / 2583.9 | 5.6 / 8.1 | 2.0 / 2.3 | 133.6 / 162.9 | 8.3 / 8.7 | 0.0 / 0.0 | 0.0 / 0.0 | 244.7 / 246.4 |
| 10 | 394/151 | 341.2 / 561.3 | 3109.6 / 2792.1 | 5.0 / 7.6 | 2.5 / 4.0 | 137.7 / 183.5 | 7.7 / 7.5 | 0.0 / 0.0 | 0.0 / 0.0 | 253.8 / 259.2 |
| 14 | 394/151 | 540.5 / 678.4 | 3042.4 / 2698.8 | 4.3 / 7.1 | 4.2 / 4.8 | 113.5 / 148.2 | 7.7 / 8.3 | 0.0 / 0.0 | 0.0 / 0.0 | 266.3 / 274.4 |
| 20 | 377/151 | 359.1 / 781.6 | 2755.9 / 2719.8 | 3.6 / 6.3 | 6.0 / 8.0 | 65.0 / 96.6 | 7.2 / 7.3 | 0.0 / 0.0 | 0.0 / 0.0 | 284.5 / 296.7 |
| 30 | 230/151 | 781.0 / 2474.8 | 3418.1 / 3176.7 | 2.9 / 5.2 | 7.7 / 13.3 | 163.2 / 201.4 | 6.3 / 6.0 | 0.0 / 0.0 | 0.0 / 0.0 | 356.3 / 377.2 |
| 40 | 47/151 | 1274.9 / 3263.4 | 3018.6 / 3007.7 | 2.9 / 4.8 | 5.0 / 10.3 | 241.2 / 298.2 | 6.5 / 6.5 | 0.0 / 0.0 | 1.0 / 0.5 | 423.4 / 487.0 |
| 47 | 2/151 | 2505.2 / 3212.9 | 3195.8 / 2797.5 | 3.6 / 4.7 | 4.8 / 9.3 | 592.5 / 317.4 | 8.3 / 6.3 | 4.7 / 0.0 | 0.0 / 0.0 | 390.1 / 544.3 |

Starvers' last full days before death (medians):

| days before death | n | eaten | spent | fat kg | h eating | kcal/h eating | h asleep | h stick | h dig by hand | in reach |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 394 | 328.8 | 3238.9 | 2.0 | 4.0 | 152.8 | 6.4 | 0.0 | 0.0 | 341.9 |
| 3 | 394 | 309.3 | 3233.1 | 2.2 | 4.5 | 135.6 | 6.5 | 0.0 | 0.0 | 332.3 |
| 5 | 394 | 425.2 | 3232.6 | 2.5 | 5.1 | 132.3 | 7.2 | 0.0 | 0.0 | 320.8 |
| 10 | 394 | 582.5 | 3180.8 | 3.3 | 6.3 | 115.8 | 6.3 | 0.0 | 0.0 | 293.7 |

Livers, days 1–10 → days 39–48 (medians, paired): eaten ÷ spent 0.22 → 0.94 (higher later for 145 of 151); handling rate 190.49 → 308.30 (higher later for 116 of 151); hours eating 3.60 → 9.99 (higher later for 139 of 151); hours digging with a stick 0.42 → 0.40 (higher later for 72 of 151); best rate in reach by hand 240.70 → 524.50 (higher later for 151 of 151).

## Not preregistered: by sex (added after section 2 showed the sex difference)

| Sex | founders | alive day 48 | day 96 | day 240 | starved in year 1 | eaten a day, days 1–10 (median) | spent a day, days 1–10 (median) | fat at day 1 end, kg (median) |
|---|---|---|---|---|---|---|---|---|
| women | 407 | 110 | 36 | 6 | 124 | 405 | 2568 | 8.9 |
| men | 393 | 41 | 8 | 1 | 270 | 413 | 3247 | 6.7 |

Hours a day at each act, days 1–10 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | drop | follow |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 405 | 4.8 | 4.5 | 3.6 | 0.6 | 0.4 | 7.6 | 1.3 | 0.2 | 0.3 |
| men | 393 | 4.8 | 4.5 | 3.5 | 0.7 | 0.4 | 7.6 | 1.3 | 0.2 | 0.3 |
| starvers | 394 | 5.0 | 4.4 | 3.4 | 0.8 | 0.4 | 7.5 | 1.3 | 0.2 | 0.3 |
| livers | 151 | 5.4 | 4.4 | 3.5 | 0.4 | 0.4 | 7.5 | 1.2 | 0.2 | 0.3 |

Hours a day at each act, days 39–48 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | manipulate |
|---|---|---|---|---|---|---|---|---|---|
| women | 181 | 9.5 | 1.5 | 1.6 | 2.5 | 0.2 | 7.1 | 0.9 | 0.3 |
| men | 75 | 8.8 | 1.9 | 1.4 | 3.3 | 0.2 | 6.6 | 1.1 | 0.2 |
| starvers | 64 | 6.7 | 1.8 | 1.2 | 5.3 | 0.2 | 7.1 | 0.9 | 0.5 |
| livers | 151 | 10.6 | 1.6 | 1.6 | 1.4 | 0.2 | 7.0 | 0.9 | 0.2 |

## 4. What replacement would take (A)

| Year since founding | 1 | 2 | 3 | 4 | 5 | all |
|---|---|---|---|---|---|---|
| woman-years alive (18 or more) | 294.6 | 60.4 | 26.2 | 13.4 | 6.9 | 401.5 |
| share of woman-hours fertile (readiness > 0) | 9.2% | 69.4% | 71.8% | 62.4% | 70.1% | 25.1% |
| of fertile woman-hours, a fertile man within 150 m | 3.6% | 0.5% | 0.7% | 0.2% | 0.3% | 1.3% |
| of fertile woman-hours, a fertile man within 600 m | 19.1% | 1.6% | 2.3% | 0.9% | 2.3% | 6.4% |
| conceptions | 5 | 0 | 0 | 0 | 0 | 5 |

Women founders' share living through each year: 0.27, 0.33, 0.50, 0.56, 0.60 (years 1–5; from year 6 on taken at 0.60).

Births 3, conceptions 5 in 401.5 woman-years: 0.0075 births and 0.0125 conceptions a woman-year.

daughters = ½ × I (survival from birth to 18) × E (woman-years alive from 18 to 45) × b (births a woman-year)

| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | needed, the other two at the Hadza's |
|---|---|---|---|---|
| I, birth to 18 | 0.00 | 0.55 | 277.529 | 0.432 |
| E, woman-years from 18 | 0.96 | 20.8 (0.98 a year) | none would do | 16.364 |
| b, births a woman-year | 0.0075 | 0.222 (6 in 27 years) | none would do | 0.175 |
| daughters | 0.0000 | 1.27 | | |

With I at the Hadza's 0.55 and E and b at A's, daughters would be 0.0020; E at the Hadza's with I and b at A's (I = 0) is 0; I and E at the Hadza's with b at A's, 0.043.
