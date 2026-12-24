## 1. Life table (founders, seeds pooled)

**A** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 103 | 33 | 19 | 14 |
| person-years at risk | 496.5 | 52.1 | 24.0 | 15.9 | 11.7 |
| deaths, all causes | 697 | 70 | 14 | 5 | 5 |
| deaths a person-year, all causes | 1.40 | 1.34 | 0.58 | 0.31 | 0.43 |
| share living through the year, of those who began it | 0.13 | 0.32 | 0.58 | 0.74 | 0.64 |
| starvation: deaths (a person-year) | 390 (0.786) | 25 (0.480) | 2 (0.083) | 1 (0.063) | 0 (0.000) |
| dehydration: deaths (a person-year) | 159 (0.320) | 18 (0.345) | 3 (0.125) | 2 (0.126) | 3 (0.257) |
| animal: deaths (a person-year) | 97 (0.195) | 25 (0.480) | 7 (0.292) | 1 (0.063) | 2 (0.171) |
| poisoning: deaths (a person-year) | 29 (0.058) | 2 (0.038) | 1 (0.042) | 1 (0.063) | 0 (0.000) |
| blows: deaths (a person-year) | 19 (0.038) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| infection: deaths (a person-year) | 3 (0.006) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hypothermia: deaths (a person-year) | 0 (0.000) | 0 (0.000) | 1 (0.042) | 0 (0.000) | 0 (0.000) |

Newborns in A: 2 born, 2 died (hypothermia 2).

## 2. Why those who pass the first year go on living

Survivors (alive at the end of day 48): 103 of 800.

| Dial | founders mean (sd) | survivors − first-year dead, sd units | p | Holm p |
|---|---|---|---|---|
| frameScale | 1.004 (0.108) | 0.05 | 0.6193 | 1.0000 |
| basalScale | 0.995 (0.072) | -0.27 | 0.0125 | 0.2625 |
| learningRate | 1.001 (0.205) | -0.10 | 0.3356 | 1.0000 |
| traceHalfLife | 1.381 (0.713) | -0.18 | 0.0797 | 1.0000 |
| curiosity | 0.297 (0.127) | 0.02 | 0.8163 | 1.0000 |
| explorationTemperature | 0.012 (0.005) | -0.14 | 0.1809 | 1.0000 |
| riskTolerance | -0.000 (0.216) | -0.04 | 0.6749 | 1.0000 |
| hiddenCauseBias | 0.014 (0.824) | -0.16 | 0.1287 | 1.0000 |
| gutTraceHalfLife | 6.108 (2.421) | -0.11 | 0.3182 | 1.0000 |
| needCuriosity | 1.009 (0.408) | 0.13 | 0.2176 | 1.0000 |
| restlessness | 0.254 (0.102) | -0.24 | 0.0231 | 0.4620 |
| successBias | -0.025 (0.405) | 0.18 | 0.0903 | 1.0000 |
| attendedModelBias | 0.011 (0.406) | 0.02 | 0.8548 | 1.0000 |
| conformityBias | 0.005 (0.409) | 0.16 | 0.1276 | 1.0000 |
| attachmentStrength | -0.054 (0.807) | -0.06 | 0.6029 | 1.0000 |
| separationSensitivity | 0.020 (0.799) | -0.03 | 0.7780 | 1.0000 |
| coRearedMateAversion | 0.003 (0.823) | 0.18 | 0.0888 | 1.0000 |
| imitationPull | -0.027 (0.814) | 0.00 | 0.9827 | 1.0000 |
| otherSexBias | 0.999 (0.411) | 0.00 | 0.9956 | 1.0000 |
| sucklingPull | 0.985 (0.410) | -0.12 | 0.2741 | 1.0000 |
| birthBondGain | 5.975 (2.448) | -0.15 | 0.1668 | 1.0000 |

Body and place (not dials; place tested as a family of 4, Holm):

| Measure | survivors median | first-year dead median | survivors − dead (means, sd units) | p | Holm p |
|---|---|---|---|---|---|
| female (share) | 0.83 (mean) | 0.46 (mean) | 0.75 | <0.0001 | — |
| age at founding, years | 25.69 (mean) | 26.91 (mean) | -0.25 | 0.0204 | — |
| to the nearest river, spring or lake, m | 992.9 | 939.5 | -0.01 | 0.9170 | 1.0000 |
| digestible plant food within 400 m, thousand kcal | 13816.1 | 14406.1 | -0.13 | 0.2852 | 1.0000 |
| digestible plant food within 1.5 km, thousand kcal | 196558.8 | 206692.3 | -0.13 | 0.3015 | 1.0000 |
| a novice's best rate within 400 m, kcal an hour | 208.3 | 209.3 | -0.05 | 0.6016 | 1.0000 |

Founders alive, by condition and seed:

| Condition | day | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | all |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 48 | 20 | 6 | 15 | 15 | 13 | 10 | 13 | 11 | 103 |
| A | 96 | 3 | 4 | 7 | 7 | 3 | 4 | 3 | 2 | 33 |
| A | 240 | 0 | 0 | 2 | 5 | 1 | 0 | 0 | 1 | 9 |

## 3. The energy chain of starvation (A)

Groups: starvers (died of starvation in the first year) 390, livers (alive at day 48) 103, other first-year dead 307. Days 1–10 of each founder's life (full days only; a founder dead before day 10 gives the days it had).

| Measure, days 1–10 | starvers median | livers median | other dead median | starvers − livers, share of livers | p (medians, within seed) | differs? |
|---|---|---|---|---|---|---|
| L1 food in reach: best rate within 400 m by hand, kcal/h | 235.79 | 243.73 | 229.43 | -3% | 0.0167 | no |
| L1 (with a stick held, for dug food), kcal/h | 848.84 | 877.44 | 825.94 | -3% | 0.0167 | no |
| L2 eats when hungry: share of hunger > 0.5 hours with food going down | 0.07 | 0.04 | 0.04 | 72% | 0.3294 | no |
| L3 handling rate: kcal an hour food went down | 155.06 | 192.65 | 154.75 | -20% | 0.0025 | no |
| L4 hours food went down a day | 2.48 | 3.70 | 1.47 | -33% | 0.0002 | **yes** |
| L5 eaten ÷ spent | 0.11 | 0.26 | 0.09 | -57% | 0.0002 | **yes** |
| kcal eaten a day | 339.81 | 739.79 | 232.98 | -54% | 0.0002 | (not a link) |
| kcal spent a day | 3202.58 | 2701.92 | 2714.77 | 19% | 0.0002 | (not a link) |
| hours asleep a day | 7.60 | 7.47 | 8.07 | 2% | 0.5629 | (not a link) |
| hours of hunger > 0.5 a day | 10.58 | 0.00 | 0.00 | —% | 0.0002 | (not a link) |
| hours of thirst > 0.5 a day | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| hours digging with a stick a day | 0.18 | 0.47 | 0.00 | -61% | 0.0002 | (not a link) |
| hours digging by hand a day | 0.50 | 0.88 | 0.42 | -43% | 0.0002 | (not a link) |
| share of kcal from seasonal plants | 0.09 | 0.05 | 0.07 | 74% | 0.1080 | (not a link) |
| share of kcal from dug plants | 0.73 | 0.83 | 0.75 | -12% | 0.0142 | (not a link) |
| share of kcal from meat | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| share of kcal from held portions | 0.09 | 0.07 | 0.06 | 21% | 0.4136 | (not a link) |

**The first link that differs (most upstream, by the preregistered rule): L4 hours food went down a day.**

Day from which each link first differs (3-day windows, the same rule; founders alive through the window):

- L1 food in reach: best rate within 400 m by hand, kcal/h: day 39
- L1 (with a stick held, for dug food), kcal/h: day 38
- L2 eats when hungry: share of hunger > 0.5 hours with food going down: day 26
- L3 handling rate: kcal an hour food went down: day 5
- L4 hours food went down a day: day 1
- L5 eaten ÷ spent: day 1

Day by day (medians of founders alive that full day; s starvers, l livers):

| day | n s/l | eaten s / l | spent s / l | fat kg s / l | h eating s / l | kcal/h eating s / l | h asleep s / l | h stick s / l | h dig by hand s / l | in reach s / l |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 390/103 | 257.1 / 360.8 | 3618.0 / 3012.1 | 6.7 / 8.8 | 2.2 / 3.2 | 114.8 / 112.9 | 0.0 / 0.8 | 0.0 / 0.0 | 1.3 / 1.3 | 212.1 / 214.3 |
| 2 | 390/103 | 278.3 / 629.5 | 3403.5 / 2759.8 | 6.4 / 8.6 | 2.0 / 3.2 | 149.0 / 223.5 | 9.8 / 9.2 | 0.0 / 0.0 | 0.0 / 0.0 | 220.6 / 220.2 |
| 3 | 390/103 | 168.3 / 487.6 | 3285.2 / 2806.4 | 6.2 / 8.4 | 1.8 / 2.3 | 127.9 / 152.1 | 7.4 / 7.8 | 0.0 / 0.0 | 0.0 / 0.0 | 227.5 / 229.3 |
| 5 | 390/103 | 165.4 / 575.3 | 3150.8 / 2760.6 | 5.8 / 8.0 | 2.0 / 3.7 | 148.2 / 154.1 | 8.2 / 7.7 | 0.0 / 0.0 | 0.0 / 0.0 | 235.0 / 237.6 |
| 7 | 390/103 | 195.8 / 298.6 | 2967.1 / 2488.6 | 5.4 / 7.7 | 1.8 / 2.3 | 145.6 / 189.3 | 8.5 / 8.3 | 0.0 / 0.0 | 0.0 / 0.0 | 242.2 / 250.8 |
| 10 | 390/103 | 240.6 / 890.4 | 3157.7 / 2758.3 | 4.8 / 7.3 | 2.0 / 4.0 | 151.1 / 225.8 | 8.0 / 7.3 | 0.0 / 0.0 | 0.0 / 0.0 | 250.0 / 268.2 |
| 14 | 390/103 | 353.5 / 931.7 | 3053.3 / 2655.6 | 4.2 / 6.7 | 4.0 / 5.2 | 91.6 / 213.4 | 7.5 / 7.0 | 0.0 / 0.0 | 0.0 / 0.0 | 258.3 / 270.5 |
| 20 | 390/103 | 304.8 / 708.3 | 2853.1 / 2654.8 | 3.3 / 6.0 | 6.0 / 7.8 | 61.2 / 119.6 | 7.3 / 8.2 | 0.0 / 0.0 | 0.0 / 0.0 | 269.9 / 294.8 |
| 30 | 205/103 | 1097.0 / 2613.3 | 3295.4 / 3139.2 | 3.3 / 5.0 | 8.0 / 12.5 | 177.7 / 232.5 | 6.5 / 6.5 | 0.0 / 0.0 | 0.0 / 1.8 | 367.4 / 381.4 |
| 40 | 47/103 | 1666.9 / 3373.1 | 3181.6 / 3035.1 | 3.4 / 4.7 | 7.5 / 10.8 | 308.0 / 291.0 | 7.2 / 6.3 | 0.0 / 0.0 | 3.3 / 2.8 | 433.1 / 547.7 |
| 47 | 5/103 | 560.4 / 3399.7 | 3361.7 / 2819.4 | 3.1 / 4.7 | 1.3 / 10.8 | 462.6 / 327.6 | 5.8 / 5.5 | 0.0 / 0.0 | 0.0 / 0.7 | 428.7 / 562.1 |

Starvers' last full days before death (medians):

| days before death | n | eaten | spent | fat kg | h eating | kcal/h eating | h asleep | h stick | h dig by hand | in reach |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 390 | 274.8 | 3198.6 | 1.9 | 5.2 | 104.3 | 6.7 | 0.0 | 0.0 | 330.4 |
| 3 | 390 | 383.2 | 3137.7 | 2.1 | 6.5 | 75.0 | 6.7 | 0.0 | 0.0 | 314.2 |
| 5 | 390 | 426.5 | 3186.5 | 2.5 | 7.4 | 95.0 | 6.7 | 0.0 | 0.0 | 301.9 |
| 10 | 390 | 447.3 | 3205.5 | 3.3 | 6.0 | 86.8 | 7.2 | 0.0 | 0.0 | 274.8 |

Livers, days 1–10 → days 39–48 (medians, paired): eaten ÷ spent 0.26 → 1.06 (higher later for 95 of 103); handling rate 192.65 → 306.66 (higher later for 69 of 103); hours eating 3.70 → 10.30 (higher later for 91 of 103); hours digging with a stick 0.47 → 0.07 (higher later for 37 of 103); best rate in reach by hand 243.73 → 548.26 (higher later for 103 of 103).

## Not preregistered: by sex (added after section 2 showed the sex difference)

| Sex | founders | alive day 48 | day 96 | day 240 | starved in year 1 | eaten a day, days 1–10 (median) | spent a day, days 1–10 (median) | fat at day 1 end, kg (median) |
|---|---|---|---|---|---|---|---|---|
| women | 407 | 86 | 32 | 9 | 119 | 365 | 2591 | 8.8 |
| men | 393 | 17 | 1 | 0 | 271 | 301 | 3233 | 6.6 |

Hours a day at each act, days 1–10 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | drop | follow |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 407 | 4.2 | 5.0 | 3.6 | 0.6 | 0.4 | 7.6 | 1.3 | 0.2 | 0.3 |
| men | 393 | 4.0 | 4.9 | 3.8 | 0.7 | 0.3 | 7.8 | 1.3 | 0.2 | 0.3 |
| starvers | 390 | 4.5 | 4.6 | 3.5 | 0.8 | 0.4 | 7.6 | 1.4 | 0.2 | 0.3 |
| livers | 103 | 5.5 | 4.5 | 3.3 | 0.3 | 0.4 | 7.4 | 1.2 | 0.2 | 0.3 |

Hours a day at each act, days 39–48 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | strike | manipulate |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 149 | 10.4 | 1.6 | 1.7 | 1.7 | 0.3 | 7.0 | 0.9 | 0.1 | 0.3 |
| men | 38 | 9.2 | 1.7 | 1.3 | 3.1 | 0.5 | 6.7 | 0.9 | 0.3 | 0.2 |
| starvers | 57 | 8.1 | 1.5 | 1.8 | 3.5 | 0.3 | 7.1 | 1.1 | 0.2 | 0.3 |
| livers | 103 | 11.1 | 1.8 | 1.5 | 1.2 | 0.4 | 6.8 | 0.8 | 0.1 | 0.2 |

## 4. What replacement would take (A)

| Year since founding | 1 | 2 | 3 | 4 | 5 | all |
|---|---|---|---|---|---|---|
| woman-years alive (18 or more) | 275.8 | 46.8 | 23.0 | 15.6 | 11.7 | 372.9 |
| share of woman-hours fertile (readiness > 0) | 9.7% | 80.2% | 78.4% | 85.5% | 74.8% | 28.0% |
| of fertile woman-hours, a fertile man within 150 m | 2.3% | 0.0% | 0.0% | 0.0% | 0.0% | 0.6% |
| of fertile woman-hours, a fertile man within 600 m | 16.0% | 0.2% | 0.0% | 0.0% | 0.0% | 4.2% |
| conceptions | 5 | 0 | 0 | 0 | 0 | 5 |

Women founders' share living through each year: 0.21, 0.37, 0.56, 0.78, 0.64 (years 1–5; from year 6 on taken at 0.64).

Births 2, conceptions 5 in 372.9 woman-years: 0.0054 births and 0.0134 conceptions a woman-year.

daughters = ½ × I (survival from birth to 18) × E (woman-years alive from 18 to 45) × b (births a woman-year)

| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | needed, the other two at the Hadza's |
|---|---|---|---|---|
| I, birth to 18 | 0.00 | 0.55 | 400.740 | 0.432 |
| E, woman-years from 18 | 0.93 | 20.8 (0.98 a year) | none would do | 16.364 |
| b, births a woman-year | 0.0054 | 0.222 (6 in 27 years) | none would do | 0.175 |
| daughters | 0.0000 | 1.27 | | |

With I at the Hadza's 0.55 and E and b at A's, daughters would be 0.0014; E at the Hadza's with I and b at A's (I = 0) is 0; I and E at the Hadza's with b at A's, 0.031.
