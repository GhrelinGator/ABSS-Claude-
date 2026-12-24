## 1. Life table (founders, seeds pooled)

**A** (8 seeds, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| founders alive at its start | 800 | 97 | 24 | 10 | 9 |
| person-years at risk | 484.1 | 51.8 | 17.2 | 9.0 | 8.0 |
| deaths, all causes | 703 | 73 | 14 | 1 | 2 |
| deaths a person-year, all causes | 1.45 | 1.41 | 0.81 | 0.11 | 0.25 |
| share living through the year, of those who began it | 0.12 | 0.25 | 0.42 | 0.90 | 0.78 |
| starvation: deaths (a person-year) | 360 (0.744) | 29 (0.560) | 1 (0.058) | 0 (0.000) | 0 (0.000) |
| dehydration: deaths (a person-year) | 169 (0.349) | 16 (0.309) | 8 (0.464) | 0 (0.000) | 0 (0.000) |
| animal: deaths (a person-year) | 112 (0.231) | 20 (0.386) | 4 (0.232) | 1 (0.111) | 2 (0.249) |
| blows: deaths (a person-year) | 28 (0.058) | 1 (0.019) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| poisoning: deaths (a person-year) | 22 (0.045) | 6 (0.116) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| infection: deaths (a person-year) | 6 (0.012) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| shock: deaths (a person-year) | 4 (0.008) | 1 (0.019) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hyperthermia: deaths (a person-year) | 2 (0.004) | 0 (0.000) | 0 (0.000) | 0 (0.000) | 0 (0.000) |
| hypothermia: deaths (a person-year) | 0 (0.000) | 0 (0.000) | 1 (0.058) | 0 (0.000) | 0 (0.000) |

Newborns in A: 3 born, 3 died (animal 1, hypothermia 2).

## 2. Why those who pass the first year go on living

Survivors (alive at the end of day 48): 97 of 800.

| Dial | founders mean (sd) | survivors − first-year dead, sd units | p | Holm p |
|---|---|---|---|---|
| frameScale | 0.997 (0.110) | -0.01 | 0.8987 | 1.0000 |
| basalScale | 0.999 (0.071) | -0.24 | 0.0242 | 0.5323 |
| learningRate | 0.994 (0.212) | -0.02 | 0.8250 | 1.0000 |
| traceHalfLife | 1.326 (0.734) | -0.05 | 0.6562 | 1.0000 |
| curiosity | 0.296 (0.123) | -0.07 | 0.5519 | 1.0000 |
| explorationTemperature | 0.012 (0.005) | -0.00 | 0.9837 | 1.0000 |
| riskTolerance | 0.007 (0.206) | 0.09 | 0.3904 | 1.0000 |
| hiddenCauseBias | 0.001 (0.828) | 0.17 | 0.1171 | 1.0000 |
| gutTraceHalfLife | 5.995 (2.546) | -0.04 | 0.7165 | 1.0000 |
| needCuriosity | 1.004 (0.414) | -0.03 | 0.7665 | 1.0000 |
| restlessness | 0.255 (0.104) | -0.11 | 0.3066 | 1.0000 |
| successBias | -0.002 (0.399) | 0.09 | 0.4109 | 1.0000 |
| attendedModelBias | 0.007 (0.409) | -0.05 | 0.6251 | 1.0000 |
| conformityBias | 0.002 (0.413) | -0.19 | 0.0858 | 1.0000 |
| attachmentStrength | 0.043 (0.823) | 0.07 | 0.5202 | 1.0000 |
| separationSensitivity | 0.007 (0.813) | 0.11 | 0.3031 | 1.0000 |
| coRearedMateAversion | -0.005 (0.838) | -0.20 | 0.0584 | 1.0000 |
| imitationPull | -0.016 (0.843) | 0.04 | 0.7237 | 1.0000 |
| otherSexBias | 0.997 (0.405) | -0.16 | 0.1436 | 1.0000 |
| sucklingPull | 0.976 (0.425) | -0.09 | 0.3940 | 1.0000 |
| birthBondGain | 6.046 (2.383) | 0.01 | 0.8972 | 1.0000 |
| needGain | 1.978 (0.805) | -0.21 | 0.0488 | 1.0000 |

Body and place (not dials; place tested as a family of 4, Holm):

| Measure | survivors median | first-year dead median | survivors − dead (means, sd units) | p | Holm p |
|---|---|---|---|---|---|
| female (share) | 0.82 (mean) | 0.47 (mean) | 0.72 | <0.0001 | — |
| age at founding, years | 25.52 (mean) | 26.92 (mean) | -0.29 | 0.0082 | — |
| to the nearest river, spring or lake, m | 972.3 | 934.3 | 0.13 | 0.3208 | 0.9623 |
| digestible plant food within 400 m, thousand kcal | 14628.0 | 14332.4 | 0.05 | 0.6483 | 0.9623 |
| digestible plant food within 1.5 km, thousand kcal | 210838.8 | 205349.3 | 0.09 | 0.3923 | 0.9623 |
| a novice's best rate within 400 m, kcal an hour | 210.3 | 208.5 | 0.22 | 0.0495 | 0.1980 |

Founders alive, by condition and seed:

| Condition | day | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | all |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 48 | 18 | 9 | 12 | 16 | 15 | 12 | 8 | 7 | 97 |
| A | 96 | 4 | 1 | 4 | 2 | 3 | 5 | 3 | 2 | 24 |
| A | 240 | 2 | 0 | 1 | 1 | 0 | 2 | 1 | 0 | 7 |

## 3. The energy chain of starvation (A)

Groups: starvers (died of starvation in the first year) 360, livers (alive at day 48) 97, other first-year dead 343. Days 1–10 of each founder's life (full days only; a founder dead before day 10 gives the days it had).

| Measure, days 1–10 | starvers median | livers median | other dead median | starvers − livers, share of livers | p (medians, within seed) | differs? |
|---|---|---|---|---|---|---|
| L1 food in reach: best rate within 400 m by hand, kcal/h | 235.31 | 240.52 | 231.69 | -2% | 0.0582 | no |
| L1 (with a stick held, for dug food), kcal/h | 847.11 | 865.88 | 834.09 | -2% | 0.0582 | no |
| L2 eats when hungry: share of hunger > 0.5 hours with food going down | 0.08 | 0.11 | 0.03 | -33% | 0.3599 | no |
| L3 handling rate: kcal an hour food went down | 153.98 | 192.85 | 167.48 | -20% | 0.0132 | **yes** |
| L4 hours food went down a day | 2.57 | 3.42 | 1.56 | -25% | 0.0082 | **yes** |
| L5 eaten ÷ spent | 0.13 | 0.23 | 0.11 | -43% | 0.0002 | **yes** |
| kcal eaten a day | 401.08 | 643.17 | 282.47 | -38% | 0.0002 | (not a link) |
| kcal spent a day | 3217.12 | 2849.49 | 2707.00 | 13% | 0.0002 | (not a link) |
| hours asleep a day | 7.52 | 7.45 | 7.85 | 1% | 0.8330 | (not a link) |
| hours of hunger > 0.5 a day | 11.77 | 0.00 | 0.00 | —% | 0.0002 | (not a link) |
| hours of thirst > 0.5 a day | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| hours digging with a stick a day | 0.18 | 0.52 | 0.15 | -65% | 0.0002 | (not a link) |
| hours digging by hand a day | 0.55 | 0.75 | 0.41 | -27% | 0.0045 | (not a link) |
| share of kcal from seasonal plants | 0.10 | 0.06 | 0.05 | 64% | 0.0825 | (not a link) |
| share of kcal from dug plants | 0.73 | 0.85 | 0.77 | -14% | 0.0040 | (not a link) |
| share of kcal from meat | 0.00 | 0.00 | 0.00 | —% | 1.0000 | (not a link) |
| share of kcal from held portions | 0.09 | 0.05 | 0.08 | 76% | 0.0322 | (not a link) |

**The first link that differs (most upstream, by the preregistered rule): L3 handling rate: kcal an hour food went down.**

Day from which each link first differs (3-day windows, the same rule; founders alive through the window):

- L1 food in reach: best rate within 400 m by hand, kcal/h: day 42
- L1 (with a stick held, for dug food), kcal/h: never in days 1–48
- L2 eats when hungry: share of hunger > 0.5 hours with food going down: day 8
- L3 handling rate: kcal an hour food went down: day 1
- L4 hours food went down a day: day 2
- L5 eaten ÷ spent: day 1

Day by day (medians of founders alive that full day; s starvers, l livers):

| day | n s/l | eaten s / l | spent s / l | fat kg s / l | h eating s / l | kcal/h eating s / l | h asleep s / l | h stick s / l | h dig by hand s / l | in reach s / l |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 360/97 | 281.2 / 390.3 | 3597.8 / 3003.6 | 6.6 / 8.8 | 2.3 / 2.8 | 111.5 / 151.9 | 0.0 / 0.0 | 0.0 / 0.0 | 1.3 / 0.7 | 212.6 / 217.3 |
| 2 | 360/97 | 331.5 / 663.0 | 3367.3 / 2808.8 | 6.4 / 8.6 | 2.0 / 3.0 | 131.6 / 231.9 | 9.5 / 9.8 | 0.0 / 0.0 | 0.0 / 0.0 | 218.9 / 225.4 |
| 3 | 360/97 | 202.1 / 428.7 | 3368.6 / 2941.3 | 6.2 / 8.4 | 1.8 / 2.0 | 137.7 / 193.2 | 7.7 / 7.7 | 0.0 / 0.0 | 0.0 / 0.0 | 227.5 / 226.8 |
| 5 | 360/97 | 204.5 / 453.2 | 3186.7 / 2771.1 | 5.8 / 8.0 | 1.8 / 3.2 | 144.2 / 149.8 | 8.1 / 8.0 | 0.0 / 0.0 | 0.0 / 0.0 | 235.9 / 238.1 |
| 7 | 360/97 | 223.8 / 418.4 | 2962.8 / 2506.4 | 5.4 / 7.7 | 2.0 / 2.0 | 137.1 / 229.0 | 8.4 / 8.8 | 0.0 / 0.0 | 0.0 / 0.0 | 243.3 / 250.9 |
| 10 | 360/97 | 343.6 / 601.3 | 3204.2 / 2786.0 | 4.8 / 7.2 | 2.2 / 3.7 | 147.7 / 233.0 | 7.7 / 7.7 | 0.0 / 0.0 | 0.0 / 0.0 | 253.1 / 261.9 |
| 14 | 360/97 | 455.9 / 724.1 | 3105.5 / 2654.8 | 4.2 / 6.7 | 4.0 / 4.8 | 114.0 / 155.2 | 7.5 / 7.0 | 0.0 / 0.0 | 0.0 / 0.0 | 262.7 / 267.8 |
| 20 | 360/97 | 369.7 / 1017.5 | 2880.1 / 2650.1 | 3.3 / 6.0 | 4.8 / 8.7 | 75.0 / 167.2 | 7.3 / 7.0 | 0.0 / 0.0 | 0.0 / 0.0 | 278.3 / 287.7 |
| 30 | 197/97 | 1066.8 / 2446.8 | 3386.0 / 3181.5 | 3.0 / 4.8 | 8.0 / 11.8 | 197.2 / 218.0 | 6.3 / 6.7 | 0.0 / 0.0 | 0.0 / 1.5 | 364.2 / 376.1 |
| 40 | 44/97 | 1305.9 / 3200.7 | 3077.1 / 2993.3 | 3.2 / 4.5 | 6.6 / 10.5 | 217.5 / 317.7 | 6.8 / 7.3 | 0.0 / 0.0 | 2.4 / 2.2 | 423.9 / 523.3 |
| 47 | 2/97 | 2585.7 / 3000.0 | 2793.5 / 2833.2 | 3.1 / 4.5 | 14.3 / 9.3 | 178.3 / 318.7 | 6.2 / 5.8 | 0.0 / 0.0 | 13.0 / 1.0 | 333.4 / 557.0 |

Starvers' last full days before death (medians):

| days before death | n | eaten | spent | fat kg | h eating | kcal/h eating | h asleep | h stick | h dig by hand | in reach |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 360 | 313.9 | 3251.9 | 1.8 | 4.3 | 109.1 | 6.8 | 0.0 | 0.0 | 330.0 |
| 3 | 360 | 428.9 | 3267.8 | 2.1 | 5.1 | 131.3 | 6.7 | 0.0 | 0.0 | 315.1 |
| 5 | 360 | 473.4 | 3273.6 | 2.5 | 6.0 | 119.7 | 6.8 | 0.0 | 0.0 | 308.7 |
| 10 | 360 | 375.4 | 3200.8 | 3.3 | 4.8 | 103.9 | 7.3 | 0.0 | 0.0 | 284.0 |

Livers, days 1–10 → days 39–48 (medians, paired): eaten ÷ spent 0.23 → 0.98 (higher later for 93 of 97); handling rate 192.85 → 302.71 (higher later for 73 of 97); hours eating 3.42 → 10.07 (higher later for 90 of 97); hours digging with a stick 0.52 → 0.35 (higher later for 42 of 97); best rate in reach by hand 240.52 → 523.25 (higher later for 97 of 97).

## Not preregistered: by sex (added after section 2 showed the sex difference)

| Sex | founders | alive day 48 | day 96 | day 240 | starved in year 1 | eaten a day, days 1–10 (median) | spent a day, days 1–10 (median) | fat at day 1 end, kg (median) |
|---|---|---|---|---|---|---|---|---|
| women | 407 | 80 | 24 | 7 | 101 | 381 | 2567 | 8.8 |
| men | 393 | 17 | 0 | 0 | 259 | 358 | 3231 | 6.6 |

Hours a day at each act, days 1–10 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | drop | follow |
|---|---|---|---|---|---|---|---|---|---|---|
| women | 403 | 4.3 | 4.9 | 3.7 | 0.6 | 0.4 | 7.7 | 1.2 | 0.2 | 0.3 |
| men | 393 | 4.3 | 4.7 | 3.7 | 0.6 | 0.5 | 7.7 | 1.4 | 0.2 | 0.3 |
| starvers | 360 | 4.8 | 4.4 | 3.5 | 0.7 | 0.4 | 7.6 | 1.4 | 0.2 | 0.3 |
| livers | 97 | 5.5 | 4.5 | 3.3 | 0.4 | 0.4 | 7.5 | 1.3 | 0.2 | 0.3 |

Hours a day at each act, days 39–48 (means over founders alive those days; acts under 0.2 h in every group left out):

| Group | n | consume | approach | avoid | explore | rest | sleep | pick up | manipulate |
|---|---|---|---|---|---|---|---|---|---|
| women | 139 | 10.9 | 1.5 | 1.5 | 1.6 | 0.2 | 6.8 | 1.0 | 0.3 |
| men | 40 | 9.1 | 2.3 | 1.4 | 3.4 | 0.3 | 6.4 | 0.5 | 0.3 |
| starvers | 51 | 9.0 | 2.0 | 1.1 | 3.9 | 0.1 | 6.3 | 1.0 | 0.4 |
| livers | 97 | 11.3 | 1.4 | 1.5 | 1.2 | 0.2 | 6.9 | 0.9 | 0.2 |

## 4. What replacement would take (A)

| Year since founding | 1 | 2 | 3 | 4 | 5 | all |
|---|---|---|---|---|---|---|
| woman-years alive (18 or more) | 265.2 | 47.7 | 17.2 | 9.0 | 8.0 | 347.2 |
| share of woman-hours fertile (readiness > 0) | 10.1% | 76.4% | 82.0% | 80.1% | 74.6% | 26.1% |
| of fertile woman-hours, a fertile man within 150 m | 2.7% | 0.0% | 0.0% | 0.0% | 0.0% | 0.8% |
| of fertile woman-hours, a fertile man within 600 m | 18.2% | 0.0% | 0.0% | 0.0% | 0.0% | 5.4% |
| conceptions | 8 | 0 | 0 | 0 | 0 | 8 |

Women founders' share living through each year: 0.20, 0.30, 0.42, 0.90, 0.78 (years 1–5; from year 6 on taken at 0.78).

Births 3, conceptions 8 in 347.2 woman-years: 0.0086 births and 0.0230 conceptions a woman-year.

daughters = ½ × I (survival from birth to 18) × E (woman-years alive from 18 to 45) × b (births a woman-year)

| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | needed, the other two at the Hadza's |
|---|---|---|---|---|
| I, birth to 18 | 0.00 | 0.55 | 263.208 | 0.432 |
| E, woman-years from 18 | 0.88 | 20.8 (0.98 a year) | none would do | 16.364 |
| b, births a woman-year | 0.0086 | 0.222 (6 in 27 years) | none would do | 0.175 |
| daughters | 0.0000 | 1.27 | | |

With I at the Hadza's 0.55 and E and b at A's, daughters would be 0.0021; E at the Hadza's with I and b at A's (I = 0) is 0; I and E at the Hadza's with b at A's, 0.049.
