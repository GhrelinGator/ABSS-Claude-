## 1. Life table (founders, seeds pooled)

**A** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 119 | 36 | 22 | 17 |
| person-years at risk | 513.5 | 61.0 | 27.6 | 18.4 | 14.7 |
| deaths, all causes | 681 | 83 | 14 | 5 | 5 |
| deaths a person-year, all causes | 1.33 | 1.36 | 0.51 | 0.27 | 0.34 |
| share living through the year, of those who began it | 0.15 | 0.30 | 0.61 | 0.77 | 0.71 |
| starvation: deaths (a person-year) | 391 (0.761) | 41 (0.672) | 6 (0.218) | 1 (0.054) | 0 (0.000) |
| dehydration: deaths (a person-year) | 129 (0.251) | 17 (0.279) | 4 (0.145) | 3 (0.163) | 1 (0.068) |
| animal: deaths (a person-year) | 102 (0.199) | 18 (0.295) | 3 (0.109) | 1 (0.054) | 4 (0.272) |
| poisoning: deaths (a person-year) | 27 (0.053) | 6 (0.098) | 1 (0.036) | 0 (0.000) | 0 (0.000) |
| blows: deaths (a person-year) | 26 (0.051) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| infection: deaths (a person-year) | 2 (0.004) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hyperthermia: deaths (a person-year) | 2 (0.004) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| shock: deaths (a person-year) | 2 (0.004) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| old_age: deaths (a person-year) | 0 (0.000) | 1 (0.016) | 0 (0.000) | 0 (0.000) | 0 (0.000) |

Newborns in A: 1 born, 1 died (hypothermia 1).

## 2. Why those who pass the first year go on living

Survivors (alive at the end of day 48): 119 of 800.

| Dial | founders mean (sd) | survivors − first-year dead, sd units | p | Holm p |
|---|---|---|---|---|
| frameScale | 1.004 (0.108) | 0.20 | 0.0556 | 1.0000 |
| basalScale | 0.995 (0.072) | -0.16 | 0.0975 | 1.0000 |
| learningRate | 1.001 (0.205) | 0.04 | 0.7294 | 1.0000 |
| traceHalfLife | 1.381 (0.713) | 0.11 | 0.2989 | 1.0000 |
| curiosity | 0.297 (0.127) | 0.01 | 0.9282 | 1.0000 |
| explorationTemperature | 0.012 (0.005) | -0.04 | 0.6562 | 1.0000 |
| riskTolerance | -0.000 (0.216) | -0.04 | 0.7022 | 1.0000 |
| hiddenCauseBias | 0.014 (0.824) | -0.18 | 0.0754 | 1.0000 |
| gutTraceHalfLife | 6.108 (2.421) | 0.13 | 0.2073 | 1.0000 |
| needCuriosity | 1.009 (0.408) | 0.23 | 0.0202 | 0.4242 |
| restlessness | 0.254 (0.102) | 0.02 | 0.8580 | 1.0000 |
| successBias | -0.025 (0.405) | -0.11 | 0.2625 | 1.0000 |
| attendedModelBias | 0.011 (0.406) | -0.05 | 0.5903 | 1.0000 |
| conformityBias | 0.005 (0.409) | -0.10 | 0.2918 | 1.0000 |
| attachmentStrength | -0.054 (0.807) | 0.05 | 0.5831 | 1.0000 |
| separationSensitivity | 0.020 (0.799) | -0.21 | 0.0365 | 0.7299 |
| coRearedMateAversion | 0.003 (0.823) | -0.12 | 0.2164 | 1.0000 |
| imitationPull | -0.027 (0.814) | -0.11 | 0.2510 | 1.0000 |
| otherSexBias | 0.999 (0.411) | -0.13 | 0.1769 | 1.0000 |
| sucklingPull | 0.985 (0.410) | -0.09 | 0.3524 | 1.0000 |
| birthBondGain | 5.975 (2.448) | 0.03 | 0.7722 | 1.0000 |

Body and place (not dials; place tested as a family of 4, Holm):

| Measure | survivors median | first-year dead median | survivors − dead (means, sd units) | p | Holm p |
|---|---|---|---|---|---|
| female (share) | 0.82 (mean) | 0.46 (mean) | 0.72 | <0.0001 | — |
| age at founding, years | 25.95 (mean) | 26.89 (mean) | -0.19 | 0.0530 | — |
| to the nearest river, spring or lake, m | 1005.8 | 939.5 | 0.06 | 0.5321 | 1.0000 |
| digestible plant food within 400 m, thousand kcal | 13838.6 | 14474.0 | -0.15 | 0.1020 | 0.4080 |
| digestible plant food within 1.5 km, thousand kcal | 200707.6 | 206981.3 | -0.06 | 0.4743 | 1.0000 |
| a novice's best rate within 400 m, kcal an hour | 208.4 | 209.1 | 0.00 | 0.9879 | 1.0000 |

Founders alive, by condition and seed:

| Condition | day | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | all |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 48 | 26 | 7 | 14 | 11 | 21 | 15 | 12 | 13 | 119 |
| A | 96 | 5 | 1 | 5 | 6 | 6 | 4 | 5 | 4 | 36 |
| A | 240 | 0 | 1 | 2 | 5 | 3 | 0 | 0 | 1 | 12 |

## 3. The energy chain of starvation (A)

Groups: starvers (died of starvation in the first year) 391, livers (alive at day 48) 119, other first-year dead 290. Days 1–10 of each founder's life (full days only; a founder dead before day 10 gives the days it had).

| Measure, days 1–10 | starvers median | livers median | other dead median | starvers − livers, share of livers | p (medians, within seed) | differs? |
|---|---|---|---|---|---|---|
| L1 food in reach: best rate within 400 m by hand, kcal/h | 234.16 | 240.82 | 229.45 | -3% | 0.0042 | no |
| L1 (with a stick held, for dug food), kcal/h | 842.96 | 866.95 | 826.03 | -3% | 0.0042 | no |
| L2 eats when hungry: share of hunger > 0.5 hours with food going down | 0.06 | 0.05 | 0.03 | 36% | 0.4619 | no |
| L3 handling rate: kcal an hour food went down | 149.27 | 208.56 | 161.02 | -28% | 0.0002 | **yes** |
| L4 hours food went down a day | 2.27 | 3.25 | 1.33 | -30% | 0.0005 | **yes** |
| L5 eaten ÷ spent | 0.11 | 0.19 | 0.10 | -41% | 0.0002 | **yes** |
| kcal eaten a day | 334.07 | 543.86 | 247.93 | -39% | 0.0002 | (not a link) |
| kcal spent a day | 3106.14 | 2765.90 | 2554.07 | 12% | 0.0002 | (not a link) |
| hours asleep a day | 7.75 | 7.62 | 8.30 | 2% | 0.7633 | (not a link) |
| hours of hunger > 0.5 a day | 11.37 | 0.00 | 0.00 | —% | 0.0002 | (not a link) |
| hours of thirst > 0.5 a day | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| hours digging with a stick a day | 0.15 | 0.37 | 0.13 | -59% | 0.0002 | (not a link) |
| hours digging by hand a day | 0.52 | 0.73 | 0.47 | -29% | 0.0002 | (not a link) |
| share of kcal from seasonal plants | 0.10 | 0.05 | 0.06 | 95% | 0.0145 | (not a link) |
| share of kcal from dug plants | 0.72 | 0.85 | 0.79 | -15% | 0.0002 | (not a link) |
| share of kcal from meat | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| share of kcal from held portions | 0.11 | 0.07 | 0.06 | 55% | 0.0655 | (not a link) |

**The first link that differs (most upstream, by the preregistered rule): L3 handling rate: kcal an hour food went down.**

Day from which each link first differs (3-day windows, the same rule; founders alive through the window):

- L1 food in reach: best rate within 400 m by hand, kcal/h: never in days 1–48
- L1 (with a stick held, for dug food), kcal/h: never in days 1–48
- L2 eats when hungry: share of hunger > 0.5 hours with food going down: day 11
- L3 handling rate: kcal an hour food went down: day 1
- L4 hours food went down a day: day 1
- L5 eaten ÷ spent: day 1

Day by day (medians of founders alive that full day; s starvers, l livers):

| day | n s/l | eaten s / l | spent s / l | fat kg s / l | h eating s / l | kcal/h eating s / l | h asleep s / l | h stick s / l | h dig by hand s / l | in reach s / l |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 391/119 | 333.9 / 370.0 | 3477.3 / 3184.3 | 6.7 / 8.8 | 2.2 / 2.7 | 117.1 / 117.7 | 0.0 / 0.0 | 0.0 / 0.0 | 1.3 / 1.0 | 213.4 / 215.1 |
| 2 | 391/119 | 250.4 / 532.4 | 3229.7 / 2918.1 | 6.4 / 8.6 | 2.0 / 3.0 | 142.6 / 183.4 | 9.5 / 9.3 | 0.0 / 0.0 | 0.0 / 1.2 | 222.3 / 224.5 |
| 3 | 391/119 | 213.6 / 379.1 | 3259.1 / 2773.7 | 6.2 / 8.4 | 1.8 / 2.0 | 145.8 / 168.9 | 7.8 / 7.7 | 0.0 / 0.0 | 0.0 / 0.0 | 227.2 / 234.6 |
| 5 | 391/119 | 90.1 / 277.0 | 3032.0 / 2765.9 | 5.8 / 8.1 | 1.2 / 2.0 | 134.0 / 175.0 | 8.3 / 7.7 | 0.0 / 0.0 | 0.0 / 0.0 | 235.0 / 245.9 |
| 7 | 391/119 | 206.6 / 261.2 | 2886.0 / 2448.0 | 5.4 / 7.7 | 1.8 / 2.0 | 153.1 / 204.8 | 8.8 / 8.8 | 0.0 / 0.0 | 0.0 / 0.0 | 241.3 / 252.9 |
| 10 | 391/119 | 197.0 / 597.6 | 3074.1 / 2636.4 | 4.8 / 7.3 | 1.8 / 2.3 | 150.4 / 222.6 | 8.3 / 7.8 | 0.0 / 0.0 | 0.0 / 0.0 | 249.5 / 262.3 |
| 14 | 391/119 | 284.5 / 834.9 | 2937.2 / 2604.7 | 4.2 / 6.8 | 2.3 / 5.2 | 102.5 / 158.6 | 8.2 / 7.2 | 0.0 / 0.0 | 0.0 / 0.0 | 257.4 / 275.0 |
| 20 | 391/119 | 247.3 / 782.4 | 2794.1 / 2662.1 | 3.3 / 6.0 | 5.0 / 7.8 | 63.2 / 112.5 | 7.7 / 6.7 | 0.0 / 0.0 | 0.0 / 0.0 | 272.6 / 291.1 |
| 30 | 218/119 | 1167.9 / 3028.6 | 3225.3 / 2999.7 | 3.3 / 4.9 | 8.5 / 12.5 | 173.2 / 256.6 | 6.3 / 6.8 | 0.0 / 0.0 | 0.0 / 0.0 | 355.8 / 404.8 |
| 40 | 55/119 | 2084.8 / 3260.0 | 2995.1 / 3010.7 | 3.3 / 4.6 | 7.5 / 11.2 | 276.9 / 296.9 | 6.2 / 5.7 | 0.0 / 0.0 | 3.2 / 1.8 | 435.0 / 485.1 |
| 47 | 8/119 | 1517.3 / 3043.1 | 3041.9 / 2779.6 | 2.4 / 4.5 | 9.8 / 8.3 | 220.9 / 316.0 | 4.8 / 5.8 | 0.0 / 0.0 | 2.4 / 0.5 | 467.6 / 567.5 |

Starvers' last full days before death (medians):

| days before death | n | eaten | spent | fat kg | h eating | kcal/h eating | h asleep | h stick | h dig by hand | in reach |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 391 | 304.4 | 3201.1 | 1.9 | 4.2 | 125.0 | 6.8 | 0.0 | 0.0 | 328.3 |
| 3 | 391 | 307.0 | 3153.9 | 2.1 | 5.0 | 121.0 | 6.5 | 0.0 | 0.0 | 313.9 |
| 5 | 391 | 381.4 | 3156.6 | 2.4 | 5.8 | 108.7 | 6.8 | 0.0 | 0.0 | 299.8 |
| 10 | 391 | 388.7 | 3123.9 | 3.3 | 6.0 | 81.5 | 7.3 | 0.0 | 0.0 | 278.8 |

Livers, days 1–10 → days 39–48 (medians, paired): eaten ÷ spent 0.19 → 0.97 (higher later for 111 of 119); handling rate 208.56 → 304.49 (higher later for 91 of 119); hours eating 3.25 → 9.43 (higher later for 106 of 119); hours digging with a stick 0.37 → 0.00 (higher later for 48 of 119); best rate in reach by hand 240.82 → 520.17 (higher later for 119 of 119).

## Not preregistered: by sex (added after section 2 showed the sex difference)

| Sex | founders | alive day 48 | day 96 | day 240 | starved in year 1 | eaten a day, days 1–10 (median) | spent a day, days 1–10 (median) | fat at day 1 end, kg (median) |
|---|---|---|---|---|---|---|---|---|
| women | 407 | 97 | 32 | 12 | 110 | 338 | 2475 | 8.8 |
| men | 393 | 22 | 4 | 0 | 281 | 313 | 3145 | 6.6 |

Hours a day at each act, days 1–10 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | drop | follow |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 403 | 3.8 | 4.9 | 3.9 | 0.6 | 0.4 | 7.9 | 1.2 | 0.2 | 0.3 |
| men | 393 | 3.8 | 5.2 | 3.7 | 0.6 | 0.4 | 8.0 | 1.3 | 0.2 | 0.3 |
| starvers | 391 | 4.1 | 4.9 | 3.6 | 0.7 | 0.4 | 7.8 | 1.3 | 0.2 | 0.3 |
| livers | 119 | 4.8 | 4.5 | 3.6 | 0.4 | 0.4 | 7.7 | 1.3 | 0.2 | 0.3 |

Hours a day at each act, days 39–48 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | strike | manipulate |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 170 | 9.7 | 1.6 | 1.8 | 2.3 | 0.2 | 6.8 | 0.8 | 0.1 | 0.4 |
| men | 45 | 8.7 | 2.3 | 1.2 | 3.4 | 0.3 | 6.4 | 0.6 | 0.3 | 0.6 |
| starvers | 66 | 7.6 | 1.6 | 1.5 | 4.1 | 0.3 | 6.7 | 0.8 | 0.1 | 1.0 |
| livers | 119 | 10.4 | 1.8 | 1.8 | 1.6 | 0.2 | 6.7 | 0.7 | 0.1 | 0.3 |

## 4. What replacement would take (A)

| Year since founding | 1 | 2 | 3 | 4 | 5 | all |
|---|---|---|---|---|---|---|
| woman-years alive (18 or more) | 285.0 | 51.7 | 25.1 | 18.0 | 14.7 | 394.6 |
| share of woman-hours fertile (readiness > 0) | 9.6% | 68.1% | 74.1% | 77.5% | 75.2% | 26.9% |
| of fertile woman-hours, a fertile man within 150 m | 3.1% | 0.6% | 0.0% | 0.0% | 0.0% | 1.0% |
| of fertile woman-hours, a fertile man within 600 m | 18.4% | 1.1% | 0.0% | 0.0% | 0.0% | 5.1% |
| conceptions | 4 | 0 | 0 | 0 | 0 | 4 |

Women founders' share living through each year: 0.24, 0.33, 0.66, 0.81, 0.71 (years 1–5; from year 6 on taken at 0.71).

Births 1, conceptions 4 in 394.6 woman-years: 0.0025 births and 0.0101 conceptions a woman-year.

daughters = ½ × I (survival from birth to 18) × E (woman-years alive from 18 to 45) × b (births a woman-year)

| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | needed, the other two at the Hadza's |
|---|---|---|---|---|
| I, birth to 18 | 0.00 | 0.55 | 780.963 | 0.432 |
| E, woman-years from 18 | 1.01 | 20.8 (0.98 a year) | none would do | 16.364 |
| b, births a woman-year | 0.0025 | 0.222 (6 in 27 years) | none would do | 0.175 |
| daughters | 0.0000 | 1.27 | | |

With I at the Hadza's 0.55 and E and b at A's, daughters would be 0.0007; E at the Hadza's with I and b at A's (I = 0) is 0; I and E at the Hadza's with b at A's, 0.015.
