## 1. Life table (founders, seeds pooled)

**A** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 116 | 37 | 18 | 11 |
| person-years at risk | 496.7 | 61.5 | 25.6 | 14.7 | 8.3 |
| deaths, all causes | 684 | 79 | 19 | 7 | 4 |
| deaths a person-year, all causes | 1.38 | 1.28 | 0.74 | 0.48 | 0.48 |
| share living through the year, of those who began it | 0.15 | 0.32 | 0.49 | 0.61 | 0.64 |
| starvation: deaths (a person-year) | 360 (0.725) | 41 (0.666) | 7 (0.274) | 0 (0.000) | 0 (0.000) |
| dehydration: deaths (a person-year) | 175 (0.352) | 14 (0.228) | 6 (0.235) | 2 (0.136) | 2 (0.241) |
| animal: deaths (a person-year) | 102 (0.205) | 21 (0.341) | 2 (0.078) | 5 (0.340) | 1 (0.121) |
| poisoning: deaths (a person-year) | 27 (0.054) | 1 (0.016) | 3 (0.117) | 0 (0.000) | 1 (0.121) |
| blows: deaths (a person-year) | 14 (0.028) | 1 (0.016) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| infection: deaths (a person-year) | 4 (0.008) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| shock: deaths (a person-year) | 2 (0.004) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hyperthermia: deaths (a person-year) | 0 (0.000) | 1 (0.016) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hypothermia: deaths (a person-year) | 0 (0.000) | 0 (0.000) | 1 (0.039) | 0 (0.000) | 0 (0.000) |

Newborns in A: 1 born, 1 died (hypothermia 1).

## 2. Why those who pass the first year go on living

Survivors (alive at the end of day 48): 116 of 800.

| Dial | founders mean (sd) | survivors − first-year dead, sd units | p | Holm p |
|---|---|---|---|---|
| frameScale | 0.997 (0.110) | -0.11 | 0.2902 | 1.0000 |
| basalScale | 0.999 (0.071) | -0.22 | 0.0290 | 0.6089 |
| learningRate | 0.994 (0.212) | -0.20 | 0.0503 | 0.9556 |
| traceHalfLife | 1.326 (0.734) | 0.01 | 0.9099 | 1.0000 |
| curiosity | 0.296 (0.123) | -0.04 | 0.6940 | 1.0000 |
| explorationTemperature | 0.012 (0.005) | 0.01 | 0.9023 | 1.0000 |
| riskTolerance | 0.007 (0.206) | -0.04 | 0.7037 | 1.0000 |
| hiddenCauseBias | 0.001 (0.828) | 0.12 | 0.2397 | 1.0000 |
| gutTraceHalfLife | 5.995 (2.546) | -0.10 | 0.2928 | 1.0000 |
| needCuriosity | 1.004 (0.414) | 0.19 | 0.0566 | 1.0000 |
| restlessness | 0.255 (0.104) | 0.02 | 0.8094 | 1.0000 |
| successBias | -0.002 (0.399) | 0.09 | 0.3655 | 1.0000 |
| attendedModelBias | 0.007 (0.409) | 0.06 | 0.5540 | 1.0000 |
| conformityBias | 0.002 (0.413) | -0.21 | 0.0371 | 0.7419 |
| attachmentStrength | 0.043 (0.823) | 0.30 | 0.0011 | 0.0242 |
| separationSensitivity | 0.007 (0.813) | 0.05 | 0.5980 | 1.0000 |
| coRearedMateAversion | -0.005 (0.838) | -0.07 | 0.4927 | 1.0000 |
| imitationPull | -0.016 (0.843) | 0.19 | 0.0599 | 1.0000 |
| otherSexBias | 0.997 (0.405) | 0.08 | 0.4272 | 1.0000 |
| sucklingPull | 0.976 (0.425) | -0.07 | 0.5099 | 1.0000 |
| birthBondGain | 6.046 (2.383) | 0.06 | 0.5639 | 1.0000 |
| needGain | 1.978 (0.805) | 0.01 | 0.9091 | 1.0000 |

Body and place (not dials; place tested as a family of 4, Holm):

| Measure | survivors median | first-year dead median | survivors − dead (means, sd units) | p | Holm p |
|---|---|---|---|---|---|
| female (share) | 0.84 (mean) | 0.45 (mean) | 0.79 | <0.0001 | — |
| age at founding, years | 25.97 (mean) | 26.88 (mean) | -0.19 | 0.0590 | — |
| to the nearest river, spring or lake, m | 920.6 | 940.8 | 0.05 | 0.6654 | 0.6654 |
| digestible plant food within 400 m, thousand kcal | 14627.9 | 14287.1 | 0.16 | 0.0965 | 0.1930 |
| digestible plant food within 1.5 km, thousand kcal | 210781.6 | 205314.5 | 0.20 | 0.0440 | 0.1320 |
| a novice's best rate within 400 m, kcal an hour | 210.4 | 208.4 | 0.21 | 0.0317 | 0.1268 |

Founders alive, by condition and seed:

| Condition | day | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | all |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 48 | 21 | 13 | 10 | 14 | 21 | 11 | 15 | 11 | 116 |
| A | 96 | 8 | 3 | 3 | 1 | 8 | 2 | 6 | 6 | 37 |
| A | 240 | 1 | 2 | 1 | 0 | 2 | 0 | 1 | 0 | 7 |

## 3. The energy chain of starvation (A)

Groups: starvers (died of starvation in the first year) 360, livers (alive at day 48) 116, other first-year dead 324. Days 1–10 of each founder's life (full days only; a founder dead before day 10 gives the days it had).

| Measure, days 1–10 | starvers median | livers median | other dead median | starvers − livers, share of livers | p (medians, within seed) | differs? |
|---|---|---|---|---|---|---|
| L1 food in reach: best rate within 400 m by hand, kcal/h | 235.96 | 239.26 | 232.62 | -1% | 0.3634 | no |
| L1 (with a stick held, for dug food), kcal/h | 849.47 | 861.33 | 837.44 | -1% | 0.3632 | no |
| L2 eats when hungry: share of hunger > 0.5 hours with food going down | 0.08 | 0.09 | 0.03 | -8% | 0.7648 | no |
| L3 handling rate: kcal an hour food went down | 152.31 | 189.05 | 170.74 | -19% | 0.0075 | no |
| L4 hours food went down a day | 2.58 | 3.27 | 1.40 | -21% | 0.0560 | no |
| L5 eaten ÷ spent | 0.12 | 0.21 | 0.10 | -40% | 0.0002 | **yes** |
| kcal eaten a day | 396.09 | 539.89 | 276.99 | -27% | 0.0035 | (not a link) |
| kcal spent a day | 3176.04 | 2781.67 | 2751.52 | 14% | 0.0002 | (not a link) |
| hours asleep a day | 7.47 | 7.45 | 8.03 | 0% | 0.9515 | (not a link) |
| hours of hunger > 0.5 a day | 10.64 | 0.00 | 0.00 | —% | 0.0002 | (not a link) |
| hours of thirst > 0.5 a day | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| hours digging with a stick a day | 0.18 | 0.33 | 0.15 | -44% | 0.0025 | (not a link) |
| hours digging by hand a day | 0.53 | 0.68 | 0.45 | -22% | 0.0012 | (not a link) |
| share of kcal from seasonal plants | 0.09 | 0.06 | 0.06 | 46% | 0.1552 | (not a link) |
| share of kcal from dug plants | 0.72 | 0.81 | 0.79 | -10% | 0.0210 | (not a link) |
| share of kcal from meat | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| share of kcal from held portions | 0.10 | 0.06 | 0.07 | 72% | 0.0277 | (not a link) |

**The first link that differs (most upstream, by the preregistered rule): L5 eaten ÷ spent.**

Day from which each link first differs (3-day windows, the same rule; founders alive through the window):

- L1 food in reach: best rate within 400 m by hand, kcal/h: day 43
- L1 (with a stick held, for dug food), kcal/h: never in days 1–48
- L2 eats when hungry: share of hunger > 0.5 hours with food going down: day 20
- L3 handling rate: kcal an hour food went down: day 3
- L4 hours food went down a day: day 7
- L5 eaten ÷ spent: day 1

Day by day (medians of founders alive that full day; s starvers, l livers):

| day | n s/l | eaten s / l | spent s / l | fat kg s / l | h eating s / l | kcal/h eating s / l | h asleep s / l | h stick s / l | h dig by hand s / l | in reach s / l |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 360/116 | 363.0 / 380.6 | 3611.4 / 3190.1 | 6.7 / 8.8 | 3.0 / 3.7 | 116.2 / 113.2 | 0.0 / 0.0 | 0.0 / 0.0 | 1.3 / 0.8 | 212.3 / 216.1 |
| 2 | 360/116 | 404.4 / 467.7 | 3365.6 / 2906.8 | 6.5 / 8.6 | 2.0 / 2.8 | 165.3 / 195.1 | 9.3 / 9.7 | 0.0 / 0.0 | 0.0 / 0.0 | 222.9 / 223.6 |
| 3 | 360/116 | 251.0 / 383.4 | 3300.9 / 2855.9 | 6.2 / 8.4 | 2.0 / 2.0 | 142.7 / 182.5 | 7.3 / 7.0 | 0.0 / 0.0 | 0.0 / 0.0 | 228.8 / 230.3 |
| 5 | 360/116 | 247.9 / 447.8 | 3146.0 / 2696.5 | 5.8 / 8.1 | 2.0 / 2.0 | 142.7 / 211.2 | 8.2 / 7.6 | 0.0 / 0.0 | 0.0 / 0.0 | 236.8 / 239.0 |
| 7 | 360/116 | 136.0 / 345.5 | 2930.9 / 2401.1 | 5.4 / 7.7 | 1.8 / 2.0 | 116.6 / 207.8 | 8.6 / 8.3 | 0.0 / 0.0 | 0.0 / 0.0 | 245.1 / 247.4 |
| 10 | 360/116 | 267.3 / 565.4 | 3085.0 / 2733.3 | 4.8 / 7.3 | 2.3 / 3.6 | 123.2 / 180.6 | 7.8 / 8.1 | 0.0 / 0.0 | 0.0 / 0.0 | 254.2 / 251.5 |
| 14 | 360/116 | 442.2 / 731.3 | 3063.0 / 2555.6 | 4.2 / 6.7 | 4.3 / 4.8 | 104.2 / 165.9 | 7.8 / 7.7 | 0.0 / 0.0 | 0.0 / 0.0 | 264.1 / 263.5 |
| 20 | 359/116 | 358.6 / 585.8 | 2832.2 / 2601.5 | 3.3 / 5.8 | 5.8 / 8.2 | 64.5 / 88.5 | 7.5 / 7.2 | 0.0 / 0.0 | 0.0 / 0.0 | 275.5 / 283.0 |
| 30 | 201/116 | 973.1 / 2577.3 | 3340.3 / 3108.6 | 3.3 / 4.7 | 8.5 / 13.0 | 186.2 / 237.8 | 6.7 / 6.5 | 0.0 / 0.0 | 0.0 / 0.8 | 353.6 / 381.5 |
| 40 | 46/116 | 1667.0 / 3386.6 | 3084.5 / 3024.6 | 3.2 / 4.5 | 6.2 / 11.0 | 287.3 / 302.2 | 5.6 / 6.2 | 0.0 / 0.0 | 1.9 / 0.2 | 433.6 / 480.5 |
| 47 | 5/116 | 227.4 / 3350.6 | 2658.2 / 2721.3 | 3.0 / 4.3 | 6.8 / 10.2 | 125.9 / 301.4 | 6.0 / 6.3 | 0.0 / 0.0 | 0.5 / 0.8 | 458.7 / 545.1 |

Starvers' last full days before death (medians):

| days before death | n | eaten | spent | fat kg | h eating | kcal/h eating | h asleep | h stick | h dig by hand | in reach |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 360 | 273.4 | 3321.6 | 1.9 | 5.1 | 97.6 | 6.7 | 0.0 | 0.0 | 334.6 |
| 3 | 360 | 478.4 | 3266.2 | 2.2 | 6.2 | 142.2 | 6.9 | 0.0 | 0.0 | 320.5 |
| 5 | 360 | 375.6 | 3235.4 | 2.5 | 5.8 | 81.7 | 7.1 | 0.0 | 0.0 | 308.3 |
| 10 | 360 | 415.8 | 3239.6 | 3.3 | 6.3 | 91.1 | 7.2 | 0.0 | 0.0 | 283.1 |

Livers, days 1–10 → days 39–48 (medians, paired): eaten ÷ spent 0.21 → 0.96 (higher later for 111 of 116); handling rate 189.05 → 302.09 (higher later for 92 of 116); hours eating 3.27 → 10.05 (higher later for 107 of 116); hours digging with a stick 0.33 → 0.13 (higher later for 53 of 116); best rate in reach by hand 239.26 → 534.83 (higher later for 115 of 116).

## Not preregistered: by sex (added after section 2 showed the sex difference)

| Sex | founders | alive day 48 | day 96 | day 240 | starved in year 1 | eaten a day, days 1–10 (median) | spent a day, days 1–10 (median) | fat at day 1 end, kg (median) |
|---|---|---|---|---|---|---|---|---|
| women | 407 | 98 | 33 | 6 | 107 | 342 | 2531 | 8.8 |
| men | 393 | 18 | 4 | 1 | 253 | 374 | 3246 | 6.6 |

Hours a day at each act, days 1–10 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | drop | follow |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 405 | 4.2 | 4.7 | 3.9 | 0.5 | 0.4 | 7.8 | 1.3 | 0.2 | 0.3 |
| men | 392 | 4.2 | 4.6 | 3.6 | 0.7 | 0.4 | 7.7 | 1.4 | 0.2 | 0.3 |
| starvers | 360 | 4.6 | 4.4 | 3.6 | 0.7 | 0.4 | 7.6 | 1.4 | 0.2 | 0.3 |
| livers | 116 | 5.0 | 4.5 | 3.6 | 0.3 | 0.5 | 7.5 | 1.3 | 0.2 | 0.3 |

Hours a day at each act, days 39–48 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | manipulate |
|---|---|---|---|---|---|---|---|---|---|
| women | 154 | 10.4 | 1.6 | 1.5 | 1.6 | 0.2 | 6.8 | 1.1 | 0.5 |
| men | 41 | 8.8 | 1.8 | 1.3 | 4.0 | 0.5 | 6.5 | 0.5 | 0.3 |
| starvers | 57 | 8.2 | 1.5 | 1.8 | 3.9 | 0.2 | 6.4 | 0.9 | 0.8 |
| livers | 116 | 10.9 | 1.6 | 1.3 | 1.3 | 0.3 | 6.8 | 1.1 | 0.3 |

## 4. What replacement would take (A)

| Year since founding | 1 | 2 | 3 | 4 | 5 | all |
|---|---|---|---|---|---|---|
| woman-years alive (18 or more) | 277.1 | 54.4 | 23.0 | 13.7 | 7.3 | 375.4 |
| share of woman-hours fertile (readiness > 0) | 9.5% | 71.1% | 74.2% | 73.6% | 59.9% | 25.7% |
| of fertile woman-hours, a fertile man within 150 m | 2.6% | 0.0% | 0.1% | 0.0% | 0.0% | 0.7% |
| of fertile woman-hours, a fertile man within 600 m | 18.2% | 0.2% | 0.3% | 0.0% | 0.0% | 5.1% |
| conceptions | 5 | 0 | 0 | 0 | 0 | 5 |

Women founders' share living through each year: 0.24, 0.34, 0.52, 0.59, 0.60 (years 1–5; from year 6 on taken at 0.60).

Births 1, conceptions 5 in 375.4 woman-years: 0.0027 births and 0.0133 conceptions a woman-year.

daughters = ½ × I (survival from birth to 18) × E (woman-years alive from 18 to 45) × b (births a woman-year)

| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | needed, the other two at the Hadza's |
|---|---|---|---|---|
| I, birth to 18 | 0.00 | 0.55 | 811.656 | 0.432 |
| E, woman-years from 18 | 0.93 | 20.8 (0.98 a year) | none would do | 16.364 |
| b, births a woman-year | 0.0027 | 0.222 (6 in 27 years) | none would do | 0.175 |
| daughters | 0.0000 | 1.27 | | |

With I at the Hadza's 0.55 and E and b at A's, daughters would be 0.0007; E at the Hadza's with I and b at A's (I = 0) is 0; I and E at the Hadza's with b at A's, 0.015.
