## 1. Life table (founders, seeds pooled)

**A** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 111 | 30 | 15 | 8 |
| person-years at risk | 484.2 | 55.9 | 20.7 | 9.8 | 7.3 |
| deaths, all causes | 689 | 81 | 15 | 7 | 2 |
| deaths a person-year, all causes | 1.42 | 1.45 | 0.73 | 0.72 | 0.28 |
| share living through the year, of those who began it | 0.14 | 0.27 | 0.50 | 0.53 | 0.75 |
| starvation: deaths (a person-year) | 367 (0.758) | 35 (0.626) | 3 (0.145) | 0 (0.000) | 0 (0.000) |
| dehydration: deaths (a person-year) | 161 (0.333) | 18 (0.322) | 6 (0.290) | 5 (0.513) | 1 (0.138) |
| animal: deaths (a person-year) | 126 (0.260) | 26 (0.465) | 5 (0.242) | 2 (0.205) | 1 (0.138) |
| poisoning: deaths (a person-year) | 18 (0.037) | 1 (0.018) | 1 (0.048) | 0 (0.000) | 0 (0.000) |
| blows: deaths (a person-year) | 14 (0.029) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| infection: deaths (a person-year) | 3 (0.006) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| shock: deaths (a person-year) | 0 (0.000) | 1 (0.018) | 0 (0.000) | 0 (0.000) | 0 (0.000) |

Newborns in A: 1 born, 1 died (starvation 1).

## 2. Why those who pass the first year go on living

Survivors (alive at the end of day 48): 111 of 800.

| Dial | founders mean (sd) | survivors − first-year dead, sd units | p | Holm p |
|---|---|---|---|---|
| frameScale | 0.997 (0.110) | 0.19 | 0.0640 | 1.0000 |
| basalScale | 0.999 (0.071) | -0.15 | 0.1274 | 1.0000 |
| learningRate | 0.994 (0.212) | 0.06 | 0.5351 | 1.0000 |
| traceHalfLife | 1.326 (0.734) | 0.00 | 0.9898 | 1.0000 |
| curiosity | 0.296 (0.123) | -0.06 | 0.5432 | 1.0000 |
| explorationTemperature | 0.012 (0.005) | 0.03 | 0.8042 | 1.0000 |
| riskTolerance | 0.007 (0.206) | 0.07 | 0.4657 | 1.0000 |
| hiddenCauseBias | 0.001 (0.828) | -0.14 | 0.1831 | 1.0000 |
| gutTraceHalfLife | 5.995 (2.546) | 0.12 | 0.2346 | 1.0000 |
| needCuriosity | 1.004 (0.414) | 0.11 | 0.2895 | 1.0000 |
| restlessness | 0.255 (0.104) | 0.05 | 0.6091 | 1.0000 |
| successBias | -0.002 (0.399) | 0.07 | 0.4862 | 1.0000 |
| attendedModelBias | 0.007 (0.409) | 0.06 | 0.5510 | 1.0000 |
| conformityBias | 0.002 (0.413) | 0.02 | 0.8858 | 1.0000 |
| attachmentStrength | 0.043 (0.823) | -0.12 | 0.2445 | 1.0000 |
| separationSensitivity | 0.007 (0.813) | -0.06 | 0.5586 | 1.0000 |
| coRearedMateAversion | -0.005 (0.838) | -0.04 | 0.6947 | 1.0000 |
| imitationPull | -0.016 (0.843) | 0.01 | 0.9192 | 1.0000 |
| otherSexBias | 0.997 (0.405) | 0.00 | 0.9869 | 1.0000 |
| sucklingPull | 0.976 (0.425) | -0.04 | 0.7130 | 1.0000 |
| birthBondGain | 6.046 (2.383) | -0.17 | 0.0830 | 1.0000 |
| needGain | 1.978 (0.805) | -0.06 | 0.5537 | 1.0000 |

Body and place (not dials; place tested as a family of 4, Holm):

| Measure | survivors median | first-year dead median | survivors − dead (means, sd units) | p | Holm p |
|---|---|---|---|---|---|
| female (share) | 0.72 (mean) | 0.47 (mean) | 0.49 | <0.0001 | — |
| age at founding, years | 25.73 (mean) | 26.91 (mean) | -0.24 | 0.0178 | — |
| to the nearest river, spring or lake, m | 744.6 | 976.2 | -0.15 | 0.1542 | 0.6167 |
| digestible plant food within 400 m, thousand kcal | 14233.5 | 14370.9 | -0.02 | 0.8069 | 1.0000 |
| digestible plant food within 1.5 km, thousand kcal | 205337.2 | 206130.3 | -0.05 | 0.5464 | 1.0000 |
| a novice's best rate within 400 m, kcal an hour | 208.0 | 209.2 | -0.10 | 0.3057 | 0.9170 |

Founders alive, by condition and seed:

| Condition | day | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | all |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 48 | 21 | 9 | 17 | 15 | 16 | 15 | 6 | 12 | 111 |
| A | 96 | 9 | 0 | 6 | 1 | 5 | 3 | 0 | 6 | 30 |
| A | 240 | 1 | 0 | 1 | 1 | 0 | 2 | 0 | 1 | 6 |

## 3. The energy chain of starvation (A)

Groups: starvers (died of starvation in the first year) 367, livers (alive at day 48) 111, other first-year dead 322. Days 1–10 of each founder's life (full days only; a founder dead before day 10 gives the days it had).

| Measure, days 1–10 | starvers median | livers median | other dead median | starvers − livers, share of livers | p (medians, within seed) | differs? |
|---|---|---|---|---|---|---|
| L1 food in reach: best rate within 400 m by hand, kcal/h | 236.38 | 242.59 | 230.84 | -3% | 0.0657 | no |
| L1 (with a stick held, for dug food), kcal/h | 850.96 | 873.31 | 831.03 | -3% | 0.0657 | no |
| L2 eats when hungry: share of hunger > 0.5 hours with food going down | 0.07 | 0.04 | 0.03 | 76% | 0.3164 | no |
| L3 handling rate: kcal an hour food went down | 165.04 | 193.43 | 166.32 | -15% | 0.0167 | no |
| L4 hours food went down a day | 2.38 | 2.90 | 1.55 | -18% | 0.2127 | no |
| L5 eaten ÷ spent | 0.12 | 0.19 | 0.11 | -36% | 0.0002 | **yes** |
| kcal eaten a day | 371.37 | 571.04 | 266.81 | -35% | 0.0002 | (not a link) |
| kcal spent a day | 3202.19 | 2875.30 | 2702.70 | 11% | 0.0002 | (not a link) |
| hours asleep a day | 7.45 | 7.72 | 7.92 | -3% | 0.0472 | (not a link) |
| hours of hunger > 0.5 a day | 5.97 | 0.00 | 0.00 | —% | 0.0062 | (not a link) |
| hours of thirst > 0.5 a day | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| hours digging with a stick a day | 0.18 | 0.38 | 0.15 | -52% | 0.0050 | (not a link) |
| hours digging by hand a day | 0.53 | 0.70 | 0.40 | -24% | 0.0177 | (not a link) |
| share of kcal from seasonal plants | 0.08 | 0.05 | 0.07 | 61% | 0.0522 | (not a link) |
| share of kcal from dug plants | 0.76 | 0.85 | 0.79 | -10% | 0.0310 | (not a link) |
| share of kcal from meat | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| share of kcal from held portions | 0.08 | 0.08 | 0.08 | 1% | 0.9438 | (not a link) |

**The first link that differs (most upstream, by the preregistered rule): L5 eaten ÷ spent.**

Day from which each link first differs (3-day windows, the same rule; founders alive through the window):

- L1 food in reach: best rate within 400 m by hand, kcal/h: never in days 1–48
- L1 (with a stick held, for dug food), kcal/h: day 38
- L2 eats when hungry: share of hunger > 0.5 hours with food going down: day 2
- L3 handling rate: kcal an hour food went down: day 8
- L4 hours food went down a day: day 9
- L5 eaten ÷ spent: day 1

Day by day (medians of founders alive that full day; s starvers, l livers):

| day | n s/l | eaten s / l | spent s / l | fat kg s / l | h eating s / l | kcal/h eating s / l | h asleep s / l | h stick s / l | h dig by hand s / l | in reach s / l |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 367/111 | 289.8 / 405.6 | 3645.3 / 3257.3 | 6.9 / 9.3 | 2.3 / 3.3 | 114.6 / 117.0 | 0.0 / 0.2 | 0.0 / 0.0 | 1.2 / 1.5 | 212.7 / 217.3 |
| 2 | 367/111 | 336.1 / 265.1 | 3380.0 / 2959.1 | 6.7 / 9.1 | 2.2 / 2.0 | 142.2 / 168.5 | 9.3 / 10.2 | 0.0 / 0.0 | 0.0 / 0.0 | 221.7 / 225.6 |
| 3 | 367/111 | 248.0 / 380.0 | 3331.4 / 2842.1 | 6.4 / 8.9 | 2.0 / 2.0 | 171.5 / 207.4 | 7.7 / 7.8 | 0.0 / 0.0 | 0.0 / 0.0 | 227.1 / 234.2 |
| 5 | 367/111 | 175.9 / 271.7 | 3152.8 / 2781.8 | 6.0 / 8.4 | 1.8 / 2.0 | 151.5 / 170.5 | 7.5 / 8.2 | 0.0 / 0.0 | 0.0 / 0.0 | 237.7 / 240.5 |
| 7 | 367/111 | 192.4 / 266.2 | 2949.5 / 2588.2 | 5.5 / 8.1 | 1.8 / 1.8 | 157.4 / 183.5 | 8.7 / 8.5 | 0.0 / 0.0 | 0.0 / 0.0 | 243.8 / 247.4 |
| 10 | 367/111 | 255.7 / 325.8 | 3115.3 / 2805.0 | 4.9 / 7.7 | 2.0 / 1.8 | 159.2 / 222.5 | 7.7 / 8.8 | 0.0 / 0.0 | 0.0 / 0.0 | 251.8 / 264.3 |
| 14 | 367/111 | 356.5 / 501.3 | 3051.6 / 2710.9 | 4.2 / 7.1 | 3.7 / 4.7 | 112.6 / 117.5 | 7.7 / 8.0 | 0.0 / 0.0 | 0.0 / 0.0 | 263.6 / 276.5 |
| 20 | 332/111 | 354.6 / 891.9 | 2791.3 / 2707.8 | 3.6 / 6.4 | 5.8 / 7.2 | 70.2 / 136.9 | 7.5 / 7.0 | 0.0 / 0.0 | 0.0 / 0.0 | 277.7 / 292.5 |
| 30 | 204/111 | 1230.0 / 2037.3 | 3361.0 / 3158.4 | 3.0 / 5.2 | 9.1 / 12.3 | 176.8 / 200.9 | 6.8 / 6.5 | 0.0 / 0.0 | 0.0 / 0.5 | 366.6 / 380.8 |
| 40 | 46/111 | 1213.7 / 3396.3 | 3166.0 / 3032.1 | 3.1 / 4.7 | 4.7 / 11.0 | 265.7 / 315.0 | 6.5 / 6.7 | 0.0 / 0.0 | 2.3 / 1.3 | 424.8 / 495.5 |
| 47 | 2/111 | 587.4 / 3149.3 | 3096.0 / 2781.1 | 1.7 / 4.5 | 1.3 / 9.2 | 440.0 / 301.3 | 6.3 / 6.0 | 0.0 / 0.0 | 1.3 / 0.2 | 517.3 / 552.6 |

Starvers' last full days before death (medians):

| days before death | n | eaten | spent | fat kg | h eating | kcal/h eating | h asleep | h stick | h dig by hand | in reach |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 367 | 287.6 | 3239.6 | 2.0 | 5.5 | 126.8 | 6.3 | 0.0 | 0.0 | 344.3 |
| 3 | 367 | 377.3 | 3208.8 | 2.3 | 5.5 | 108.7 | 6.7 | 0.0 | 0.0 | 328.4 |
| 5 | 367 | 385.9 | 3237.1 | 2.6 | 6.2 | 112.0 | 6.3 | 0.0 | 0.0 | 319.7 |
| 10 | 367 | 438.7 | 3169.9 | 3.3 | 6.0 | 106.6 | 7.2 | 0.0 | 0.0 | 284.6 |

Livers, days 1–10 → days 39–48 (medians, paired): eaten ÷ spent 0.19 → 0.94 (higher later for 109 of 111); handling rate 193.43 → 298.35 (higher later for 80 of 111); hours eating 2.90 → 9.97 (higher later for 103 of 111); hours digging with a stick 0.38 → 0.58 (higher later for 58 of 111); best rate in reach by hand 242.59 → 536.61 (higher later for 111 of 111).

## Not preregistered: by sex (added after section 2 showed the sex difference)

| Sex | founders | alive day 48 | day 96 | day 240 | starved in year 1 | eaten a day, days 1–10 (median) | spent a day, days 1–10 (median) | fat at day 1 end, kg (median) |
|---|---|---|---|---|---|---|---|---|
| women | 407 | 80 | 26 | 5 | 116 | 346 | 2560 | 8.8 |
| men | 393 | 31 | 4 | 1 | 251 | 346 | 3236 | 6.7 |

Hours a day at each act, days 1–10 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | drop | follow |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 405 | 4.3 | 4.8 | 3.7 | 0.5 | 0.4 | 7.8 | 1.3 | 0.2 | 0.3 |
| men | 392 | 4.1 | 5.0 | 3.6 | 0.8 | 0.4 | 7.6 | 1.3 | 0.2 | 0.3 |
| starvers | 367 | 4.5 | 4.6 | 3.5 | 0.8 | 0.4 | 7.5 | 1.4 | 0.2 | 0.3 |
| livers | 111 | 4.9 | 4.6 | 3.5 | 0.3 | 0.3 | 7.8 | 1.4 | 0.2 | 0.3 |

Hours a day at each act, days 39–48 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | sleep | pick up | manipulate |
|---|---|---|---|---|---|---|---|---|
| women | 131 | 10.4 | 1.8 | 1.3 | 1.6 | 6.9 | 1.1 | 0.4 |
| men | 61 | 10.3 | 1.6 | 1.4 | 3.1 | 6.4 | 0.6 | 0.2 |
| starvers | 54 | 8.2 | 1.7 | 1.5 | 3.8 | 6.7 | 1.1 | 0.5 |
| livers | 111 | 11.2 | 1.7 | 1.3 | 1.1 | 6.9 | 1.0 | 0.3 |

## 4. What replacement would take (A)

| Year since founding | 1 | 2 | 3 | 4 | 5 | all |
|---|---|---|---|---|---|---|
| woman-years alive (18 or more) | 262.7 | 42.5 | 18.4 | 8.8 | 6.3 | 338.6 |
| share of woman-hours fertile (readiness > 0) | 7.7% | 71.6% | 77.9% | 70.5% | 78.1% | 22.5% |
| of fertile woman-hours, a fertile man within 150 m | 3.5% | 0.7% | 0.0% | 0.0% | 0.0% | 1.2% |
| of fertile woman-hours, a fertile man within 600 m | 22.9% | 1.8% | 0.0% | 0.0% | 0.0% | 6.9% |
| conceptions | 7 | 0 | 0 | 0 | 0 | 7 |

Women founders' share living through each year: 0.20, 0.33, 0.54, 0.50, 0.71 (years 1–5; from year 6 on taken at 0.71).

Births 1, conceptions 7 in 338.6 woman-years: 0.0030 births and 0.0207 conceptions a woman-year.

daughters = ½ × I (survival from birth to 18) × E (woman-years alive from 18 to 45) × b (births a woman-year)

| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | needed, the other two at the Hadza's |
|---|---|---|---|---|
| I, birth to 18 | 0.00 | 0.55 | 791.974 | 0.432 |
| E, woman-years from 18 | 0.86 | 20.8 (0.98 a year) | none would do | 16.364 |
| b, births a woman-year | 0.0030 | 0.222 (6 in 27 years) | none would do | 0.175 |
| daughters | 0.0000 | 1.27 | | |

With I at the Hadza's 0.55 and E and b at A's, daughters would be 0.0007; E at the Hadza's with I and b at A's (I = 0) is 0; I and E at the Hadza's with b at A's, 0.017.
