# Side item 23 described: why thirsty founders and nursing mothers don't drink

Written by `analyse.ts` from `drink.ts` (seeds 11–26, 48 days, 100 founders; L as built, L0 `lastSeen: false`) and `newborns.ts` (seeds 11–18, 26 days). A thirsty choice is one made with felt thirst above 0.5. Runs read: L 16, L0 16.

## Checks

| seed | L | 4.4l L | L0 | 4.4l L0 |
|---|---|---|---|---|
| 11 | 21 | 21 | 23 | 23 |
| 12 | 15 | 15 | 13 | 13 |
| 13 | 13 | 13 | 15 | 15 |
| 14 | 15 | 15 | 15 | 15 |
| 15 | 24 | 24 | 24 | 24 |
| 16 | 18 | 18 | 11 | 11 |
| 17 | 17 | 17 | 21 | 21 |
| 18 | 16 | 16 | 19 | 19 |
| 19 | 12 | 12 | 12 | 12 |
| 20 | 12 | 12 | 15 | 15 |
| 21 | 16 | 16 | 21 | 21 |
| 22 | 17 | 17 | 12 | 12 |
| 23 | 11 | 11 | 4 | 4 |
| 24 | 14 | 14 | 16 | 16 |
| 25 | 15 | 15 | 25 | 25 |
| 26 | 21 | 21 | 18 | 18 |

- L: deaths of thirst 246 (4.4l: 246); 1396234 choices recomputed exactly, 1396234 acts checked, 13958 winner and best-drink term sums equal to their values.

- L0: deaths of thirst 205 (4.4l: 205); 1421751 choices recomputed exactly, 1421751 acts checked, 11296 winner and best-drink term sums equal to their values.
- Seeds where both arms match 4.4l alive at day 48: 16 of 16.

## 1–2. Thirsty choices, L

| days | all choices | thirsty | mean thirst | drink offered | seen | remembered | approach water seen / remembered | any water | spot | drink won (of thirsty) | drink won where offered | its softmax share | water won | winner best-valued | drink best-valued, lost the draw | best drink predicts relief | its mean Δthirst |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1–10 | 497662 | 18243 (3.7%) | 0.62 | 10.5% | 9.8% | 0.8% | 9.8% / 0.4% | 10.7% | 81.6% | 0.1% | 1.1% | 0.9% | 0.3% | 67.9% | 0.4% | 50.8% | -0.001 |
| 11–20 | 397127 | 41758 (10.5%) | 0.71 | 14.8% | 10.0% | 5.8% | 10.0% / 0.3% | 15.0% | 88.6% | 0.1% | 0.6% | 0.7% | 0.3% | 77.7% | 0.3% | 80.2% | -0.040 |
| 21–30 | 267259 | 10990 (4.1%) | 0.70 | 20.5% | 7.3% | 13.7% | 7.3% / 0.1% | 20.5% | 97.2% | 0.2% | 0.8% | 0.8% | 0.2% | 80.5% | 0.1% | 82.7% | -0.047 |
| 31–40 | 156626 | 9484 (6.1%) | 0.70 | 29.4% | 11.5% | 18.7% | 11.5% / 0.0% | 29.4% | 98.2% | 0.2% | 0.7% | 0.7% | 0.2% | 87.5% | 0.2% | 61.3% | -0.049 |
| 41–48 | 77560 | 3204 (4.1%) | 0.70 | 28.6% | 8.8% | 20.2% | 8.8% / 0.0% | 28.6% | 98.4% | 0.5% | 1.7% | 1.6% | 0.5% | 85.3% | 0.4% | 69.2% | -0.082 |

Term by term, the winner minus the best drink candidate, where drink was offered and lost (mean; positive favours the winner), L:

| days | n | hunger | thirst | cold | heat | pain | fatigue | mating | separation | painSpread | curiosity | needCuriosity | restlessness | innate | pull | total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1–10 | 1899 | -0.010 | -0.005 | 0.071 | 0.001 | 0.001 | 0.158 | 0.000 | 0.001 | -0.000 | -0.019 | -0.031 | 0.014 | 0.000 | 0.000 | 0.181 |
| 11–20 | 6156 | -0.007 | -0.044 | 0.075 | 0.048 | 0.002 | 0.324 | 0.000 | 0.001 | -0.000 | -0.024 | -0.051 | 0.032 | 0.000 | 0.000 | 0.355 |
| 21–30 | 2231 | 0.013 | -0.053 | 0.272 | 0.084 | 0.004 | 0.358 | 0.000 | 0.001 | -0.000 | -0.027 | -0.069 | 0.040 | 0.000 | 0.000 | 0.623 |
| 31–40 | 2773 | 0.069 | -0.053 | 0.240 | 0.038 | 0.011 | 0.288 | 0.001 | -0.000 | 0.001 | -0.038 | -0.049 | 0.022 | 0.003 | 0.000 | 0.534 |
| 41–48 | 899 | 0.066 | -0.074 | 0.206 | 0.091 | 0.009 | 0.310 | 0.005 | 0.000 | 0.002 | -0.035 | -0.079 | 0.048 | 0.000 | 0.000 | 0.549 |

What won the thirsty choices, L:

- all thirsty, days 1–10 (18243): eatSeen 15.4%, sleep 13.6%, avoidOther 12.6%, objects 12.4%, approachFood 9.2%, approachOther 8.9%, explore 7.9%
- all thirsty, days 11–20 (41758): eatSeen 21.8%, explore 19.0%, sleep 12.7%, objects 12.5%, avoidOther 9.3%, approachFood 6.5%, approachOther 5.4%
- all thirsty, days 21–30 (10990): explore 25.5%, eatSeen 18.5%, sleep 13.3%, objects 13.2%, avoidOther 9.0%, approachFood 5.7%, approachOther 4.9%
- all thirsty, days 31–40 (9484): eatSeen 35.3%, explore 22.8%, objects 17.9%, sleep 6.1%, avoidOther 3.9%, approachFood 3.5%, gather 3.1%
- all thirsty, days 41–48 (3204): explore 29.9%, eatSeen 28.8%, avoidOther 9.7%, objects 9.1%, sleep 7.7%, approachFood 4.9%, approachOther 2.5%

What beat drink where it was offered, L:

- drink lost, days 1–10 (1899): sleep 16.5%, avoidOther 15.2%, objects 12.0%, approachFood 10.3%, approachOther 10.0%, eatSeen 9.4%, explore 8.9%
- drink lost, days 11–20 (6156): sleep 18.4%, explore 17.4%, eatSeen 17.1%, avoidOther 10.7%, objects 9.8%, approachFood 8.2%, approachOther 5.6%
- drink lost, days 21–30 (2231): explore 25.2%, eatSeen 20.8%, sleep 18.6%, objects 8.8%, avoidOther 7.0%, approachFood 4.8%, gather 4.7%
- drink lost, days 31–40 (2773): objects 30.9%, eatSeen 25.7%, explore 16.8%, sleep 7.2%, gather 4.5%, avoidOther 4.4%, approachFood 3.8%
- drink lost, days 41–48 (899): explore 31.0%, eatSeen 29.9%, objects 10.6%, avoidOther 7.9%, sleep 6.7%, approachFood 3.9%, approachOther 3.6%

## 1–2. Thirsty choices, L0

| days | all choices | thirsty | mean thirst | drink offered | seen | remembered | approach water seen / remembered | any water | spot | drink won (of thirsty) | drink won where offered | its softmax share | water won | winner best-valued | drink best-valued, lost the draw | best drink predicts relief | its mean Δthirst |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1–10 | 496903 | 16086 (3.2%) | 0.61 | 10.1% | 9.8% | 0.4% | 9.8% / 0.5% | 10.5% | 0.0% | 0.1% | 0.7% | 1.1% | 0.3% | 69.7% | 0.6% | 60.1% | -0.004 |
| 11–20 | 408191 | 40112 (9.8%) | 0.71 | 11.1% | 7.5% | 3.8% | 7.5% / 0.2% | 11.2% | 0.0% | 0.1% | 1.2% | 1.3% | 0.3% | 76.7% | 0.4% | 78.4% | -0.035 |
| 21–30 | 277226 | 10734 (3.9%) | 0.67 | 21.4% | 8.1% | 14.8% | 8.1% / 0.6% | 21.4% | 0.0% | 0.3% | 1.4% | 1.4% | 0.5% | 81.3% | 0.3% | 77.3% | -0.065 |
| 31–40 | 157309 | 9180 (5.8%) | 0.69 | 21.9% | 6.1% | 16.8% | 6.1% / 0.0% | 21.9% | 0.0% | 0.1% | 0.5% | 0.6% | 0.1% | 85.6% | 0.1% | 68.3% | -0.048 |
| 41–48 | 82122 | 4503 (5.5%) | 0.71 | 23.2% | 6.2% | 18.5% | 6.2% / 0.0% | 23.2% | 0.0% | 0.4% | 1.5% | 1.4% | 0.4% | 86.6% | 0.3% | 72.0% | -0.120 |

Term by term, the winner minus the best drink candidate, where drink was offered and lost (mean; positive favours the winner), L0:

| days | n | hunger | thirst | cold | heat | pain | fatigue | mating | separation | painSpread | curiosity | needCuriosity | restlessness | innate | pull | total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1–10 | 1617 | -0.016 | -0.009 | 0.059 | 0.004 | 0.002 | 0.158 | 0.000 | 0.002 | -0.000 | -0.017 | -0.035 | 0.017 | 0.000 | 0.000 | 0.164 |
| 11–20 | 4378 | -0.006 | -0.037 | 0.156 | 0.041 | 0.004 | 0.270 | 0.000 | 0.003 | -0.000 | -0.025 | -0.063 | 0.045 | 0.000 | -0.000 | 0.388 |
| 21–30 | 2269 | 0.018 | -0.055 | 0.108 | 0.064 | 0.029 | 0.334 | 0.000 | 0.002 | 0.003 | -0.028 | -0.061 | 0.047 | 0.000 | 0.000 | 0.461 |
| 31–40 | 2004 | 0.041 | -0.049 | 0.166 | 0.033 | 0.006 | 0.347 | 0.000 | 0.000 | 0.000 | -0.032 | -0.065 | 0.046 | 0.000 | 0.000 | 0.494 |
| 41–48 | 1028 | 0.133 | -0.099 | 0.117 | 0.068 | 0.001 | 0.316 | -0.000 | -0.000 | 0.000 | -0.035 | -0.096 | 0.059 | 0.000 | 0.000 | 0.464 |

What won the thirsty choices, L0:

- all thirsty, days 1–10 (16086): eatSeen 16.3%, sleep 14.2%, avoidOther 12.6%, objects 11.6%, explore 9.8%, approachFood 9.6%, approachOther 9.4%
- all thirsty, days 11–20 (40112): explore 20.8%, eatSeen 18.3%, objects 14.1%, sleep 11.5%, avoidOther 9.5%, approachFood 6.6%, approachOther 6.4%
- all thirsty, days 21–30 (10734): explore 26.5%, eatSeen 18.1%, sleep 15.3%, objects 11.5%, avoidOther 7.7%, approachFood 5.0%, approachOther 4.9%
- all thirsty, days 31–40 (9180): eatSeen 36.2%, explore 25.2%, objects 11.1%, sleep 7.8%, gather 5.5%, avoidOther 4.8%, approachOther 2.7%
- all thirsty, days 41–48 (4503): eatSeen 34.5%, explore 25.3%, objects 11.5%, sleep 9.7%, avoidOther 6.4%, eatRemembered 3.1%, gather 2.7%

What beat drink where it was offered, L0:

- drink lost, days 1–10 (1617): sleep 17.3%, avoidOther 15.0%, approachOther 11.6%, explore 10.4%, objects 10.2%, persons 9.3%, approachFood 9.3%
- drink lost, days 11–20 (4378): explore 22.1%, objects 18.2%, sleep 12.5%, avoidOther 10.9%, approachOther 8.2%, eatSeen 8.1%, approachFood 7.7%
- drink lost, days 21–30 (2269): explore 27.8%, sleep 21.2%, eatSeen 14.2%, avoidOther 10.0%, objects 9.9%, approachFood 5.5%, approachOther 4.4%
- drink lost, days 31–40 (2004): explore 29.5%, eatSeen 23.8%, sleep 12.3%, objects 9.1%, gather 7.2%, avoidOther 6.3%, approachOther 3.8%
- drink lost, days 41–48 (1028): explore 35.0%, eatSeen 24.3%, sleep 12.7%, objects 9.6%, avoidOther 6.8%, approachFood 5.1%, eatRemembered 2.7%

## 3. Drinks won at thirsty choices, to the next choice

| arm | days | kind | won | took in water | mean kg | felt Δthirst (took water) | predicted (took water) | mean abs. error | mean distance, m | within 2 m | died first | felt Δ (took none) | predicted (took none) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| L | 1–10 | seen | 22 | 100.0% | 3.20 | -0.576 | -0.000 | 0.576 | 79 | 45.5% | 0 | – | – |
| L | 11–20 | seen | 33 | 100.0% | 4.01 | -0.689 | -0.065 | 0.624 | 63 | 51.5% | 0 | – | – |
| L | 11–20 | remembered | 7 | 100.0% | 3.05 | -0.518 | -0.243 | 0.386 | 4722 | 0.0% | 0 | – | – |
| L | 21–30 | seen | 4 | 100.0% | 3.21 | -0.663 | -0.095 | 0.568 | 90 | 25.0% | 0 | – | – |
| L | 21–30 | remembered | 13 | 100.0% | 3.00 | -0.527 | -0.218 | 0.443 | 4945 | 0.0% | 0 | – | – |
| L | 31–40 | seen | 8 | 100.0% | 3.35 | -0.684 | -0.092 | 0.593 | 81 | 25.0% | 0 | – | – |
| L | 31–40 | remembered | 12 | 100.0% | 2.45 | -0.488 | -0.193 | 0.398 | 6680 | 0.0% | 0 | – | – |
| L | 41–48 | seen | 6 | 100.0% | 1.71 | -0.706 | -0.089 | 0.617 | 181 | 16.7% | 0 | – | – |
| L | 41–48 | remembered | 10 | 100.0% | 2.00 | -0.378 | -0.276 | 0.301 | 6963 | 0.0% | 0 | – | – |
| L0 | 1–10 | seen | 12 | 100.0% | 3.87 | -0.571 | -0.001 | 0.570 | 101 | 41.7% | 0 | – | – |
| L0 | 11–20 | seen | 49 | 100.0% | 3.83 | -0.689 | -0.066 | 0.623 | 116 | 26.5% | 0 | – | – |
| L0 | 11–20 | remembered | 6 | 100.0% | 2.31 | -0.378 | -0.264 | 0.325 | 5743 | 0.0% | 0 | – | – |
| L0 | 21–30 | seen | 19 | 100.0% | 2.69 | -0.626 | -0.090 | 0.537 | 69 | 26.3% | 0 | – | – |
| L0 | 21–30 | remembered | 14 | 100.0% | 1.51 | -0.261 | -0.333 | 0.295 | 4031 | 0.0% | 0 | – | – |
| L0 | 31–40 | seen | 6 | 100.0% | 4.05 | -0.761 | -0.045 | 0.716 | 129 | 16.7% | 0 | – | – |
| L0 | 31–40 | remembered | 5 | 100.0% | 2.27 | -0.417 | -0.185 | 0.283 | 7554 | 0.0% | 0 | – | – |
| L0 | 41–48 | seen | 5 | 100.0% | 3.09 | -0.737 | -0.023 | 0.714 | 164 | 0.0% | 0 | – | – |
| L0 | 41–48 | remembered | 11 | 100.0% | 2.44 | -0.451 | -0.425 | 0.339 | 6787 | 0.0% | 0 | – | – |

## 4. Fates: thirsty choices of founders who die of thirst, in their last 2 days, and of founders alive at day 48

| arm | group | founders | thirsty choices | drink offered | any water offered | drink won | water won | a spot walk begun (2-day windows) |
|---|---|---|---|---|---|---|---|---|
| L | died of thirst, last 2 days | 246 | 11150 | 17.7% | 17.7% | 0.1% | 0.2% | 12.2% |
| L | died otherwise, last 2 days | 1097 | 2561 | 18.4% | 18.4% | 0.2% | 0.2% | 5.3% |
| L | alive at day 48, days 1–48 | 257 | 6778 | 24.7% | 24.9% | 0.5% | 0.6% | 9.0% |
| L0 | died of thirst, last 2 days | 205 | 9522 | 17.0% | 17.0% | 0.0% | 0.1% | 0.0% |
| L0 | died otherwise, last 2 days | 1131 | 2915 | 23.6% | 23.6% | 0.2% | 0.5% | 0.0% |
| L0 | alive at day 48, days 1–48 | 264 | 9084 | 19.4% | 19.4% | 0.3% | 0.4% | 0.0% |

The last column: for the dying, the share who began a spot walk in their last 2 days; for those alive at day 48, the share of their 2-day windows with one (measure 7).

## 5. Choices of L that held a spot, recomputed without the spots

| days | choices with a spot | spots offered a choice | P(spot) | spot won | thirsty with a spot | thirsty P(spot) | P(drink) with | without | P(water) with | without | drawn act changed | to water | from water | unmet need changed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1–10 | 285336 | 1.94 | 0.33% | 0.32% | 14879 | 0.51% | 0.09% | 0.09% | 0.29% | 0.29% | 313 | 3 | 0 | 445 |
| 11–20 | 354684 | 2.47 | 0.32% | 0.32% | 37007 | 0.46% | 0.11% | 0.11% | 0.30% | 0.30% | 691 | 7 | 8 | 991 |
| 21–30 | 248111 | 2.60 | 0.25% | 0.25% | 10685 | 0.24% | 0.14% | 0.14% | 0.20% | 0.20% | 87 | 1 | 0 | 1403 |
| 31–40 | 147314 | 2.57 | 0.24% | 0.24% | 9311 | 0.23% | 0.19% | 0.19% | 0.20% | 0.20% | 57 | 1 | 0 | 495 |
| 41–48 | 72223 | 2.59 | 0.20% | 0.22% | 3153 | 0.16% | 0.44% | 0.44% | 0.45% | 0.45% | 26 | 0 | 0 | 262 |
| **1–48** | 1107668 | 2.38 | 0.29% | 0.28% | 75035 | 0.40% | 0.13% | 0.13% | 0.28% | 0.28% | 1174 | 12 | 8 | 3596 |

## 6. Luck: deaths of thirst in days 1–48, L·d against L0·d, d = 1…5 (plain runs)

| seed | L·1 / L0·1 | L·2 / L0·2 | L·3 / L0·3 | L·4 / L0·4 | L·5 / L0·5 | Σ L | Σ L0 | Σ L − L0 | alive Σ L / L0 | die 0 (4.4l) L / L0 |
|---|---|---|---|---|---|---|---|---|---|---|
| 11 | 7 / 7 | 14 / 11 | 11 / 7 | 13 / 6 | 9 / 10 | 54 | 41 | 13 | 116 / 114 | 14 / 8 |
| 12 | 35 / 37 | 29 / 34 | 35 / 43 | 36 / 40 | 41 / 30 | 176 | 184 | -8 | 44 / 52 | 36 / 35 |
| 13 | 9 / 12 | 10 / 9 | 9 / 10 | 6 / 10 | 18 / 6 | 52 | 47 | 5 | 91 / 90 | 12 / 13 |
| 14 | 12 / 10 | 19 / 11 | 17 / 15 | 14 / 20 | 6 / 12 | 68 | 68 | 0 | 112 / 101 | 18 / 16 |
| 15 | 6 / 9 | 11 / 6 | 4 / 7 | 4 / 7 | 9 / 10 | 34 | 39 | -5 | 98 / 116 | 5 / 7 |
| 16 | 7 / 9 | 14 / 10 | 13 / 8 | 9 / 6 | 6 / 9 | 49 | 42 | 7 | 85 / 84 | 13 / 9 |
| 17 | 31 / 20 | 32 / 24 | 21 / 31 | 28 / 35 | 24 / 32 | 136 | 142 | -6 | 91 / 86 | 36 / 26 |
| 18 | 6 / 8 | 5 / 6 | 8 / 5 | 10 / 6 | 3 / 6 | 32 | 31 | 1 | 90 / 95 | 9 / 12 |
| 19 | 15 / 16 | 9 / 7 | 11 / 14 | 11 / 9 | 17 / 17 | 63 | 63 | 0 | 56 / 65 | 6 / 7 |
| 20 | 9 / 5 | 14 / 8 | 13 / 12 | 11 / 14 | 14 / 11 | 61 | 50 | 11 | 63 / 60 | 14 / 9 |
| 21 | 5 / 9 | 10 / 7 | 8 / 8 | 6 / 8 | 7 / 4 | 36 | 36 | 0 | 77 / 76 | 10 / 5 |
| 22 | 15 / 21 | 15 / 18 | 19 / 24 | 14 / 15 | 10 / 22 | 73 | 100 | -27 | 90 / 84 | 27 / 20 |
| 23 | 15 / 7 | 8 / 11 | 5 / 13 | 10 / 12 | 14 / 6 | 52 | 49 | 3 | 41 / 40 | 18 / 13 |
| 24 | 5 / 2 | 5 / 4 | 15 / 8 | 11 / 8 | 5 / 12 | 41 | 34 | 7 | 44 / 54 | 6 / 7 |
| 25 | 17 / 14 | 7 / 4 | 7 / 10 | 8 / 9 | 11 / 9 | 50 | 46 | 4 | 93 / 99 | 8 / 6 |
| 26 | 15 / 10 | 13 / 12 | 10 / 8 | 16 / 11 | 9 / 16 | 63 | 57 | 6 | 109 / 117 | 14 / 12 |
| **sum** | | | | | | **1040** | **1029** | **11** | 1300 / 1333 | |

L − L0 over dice 1–5: 11 (1040 against 1029; 1.1%); L above in 9 seeds, below in 4. **Exact two-sided sign-flip on the 16 seed sums: p = 0.8164.** On the 80 pairs, 200,000 random flips: p = 0.8239 (38 pairs up, 39 down).

**Preregistered:** holds if L − L0 > 0 and p < 0.05 on the 16 sums: **does not hold**.

## 7. Thirsty hours: what founders were at, and water in and out

- L, days 1–10: 89075 thirsty founder-ticks: sleep 33.1%, avoidOther 15.4%, approachFood 11.3%, approachOther 11.0%, persons 5.6%, eatSeen 5.6%; at a spot walk 0.14%
- L, days 11–20: 200150 thirsty founder-ticks: sleep 30.0%, eatSeen 15.5%, avoidOther 11.5%, explore 11.3%, approachFood 8.0%, approachOther 6.6%; at a spot walk 0.18%
- L, days 21–30: 58786 thirsty founder-ticks: sleep 26.4%, eatSeen 21.8%, explore 13.8%, avoidOther 10.0%, approachFood 6.3%, approachOther 5.5%; at a spot walk 0.16%
- L, days 31–40: 43535 thirsty founder-ticks: eatSeen 31.2%, sleep 20.9%, explore 14.3%, eatRemembered 6.9%, sleepForced 5.3%, avoidOther 4.9%; at a spot walk 0.20%
- L, days 41–48: 16638 thirsty founder-ticks: eatSeen 27.2%, sleep 21.6%, explore 16.5%, avoidOther 11.0%, approachFood 5.6%, eatRemembered 4.5%; at a spot walk 0.11%
- L0, days 1–10: 79779 thirsty founder-ticks: sleep 31.5%, avoidOther 15.2%, approachFood 11.6%, approachOther 11.3%, eatSeen 7.0%, explore 5.6%; at a spot walk 0.00%
- L0, days 11–20: 197559 thirsty founder-ticks: sleep 28.5%, eatSeen 14.6%, explore 12.1%, avoidOther 11.4%, approachFood 8.0%, approachOther 7.7%; at a spot walk 0.00%
- L0, days 21–30: 56578 thirsty founder-ticks: sleep 27.8%, eatSeen 20.7%, explore 14.3%, avoidOther 8.6%, approachFood 5.7%, approachOther 5.5%; at a spot walk 0.00%
- L0, days 31–40: 45463 thirsty founder-ticks: eatSeen 33.1%, sleep 22.3%, explore 14.5%, eatRemembered 6.4%, avoidOther 5.7%, sleepForced 4.6%; at a spot walk 0.00%
- L0, days 41–48: 20942 thirsty founder-ticks: eatSeen 28.0%, sleep 24.7%, explore 15.5%, avoidOther 8.0%, eatRemembered 7.5%, sleepForced 4.1%; at a spot walk 0.00%

| arm | days | founder-days | water in, kg a day | water out, kg a day | in ÷ out | hours thirsty a day | mean thirst | kcal in ÷ out |
|---|---|---|---|---|---|---|---|---|
| L | 1–10 | 15630 | 1.20 | 1.57 | 0.77 | 0.9 | 0.12 | 0.21 |
| L | 11–20 | 13880 | 1.57 | 1.83 | 0.86 | 2.4 | 0.14 | 0.34 |
| L | 21–30 | 10306 | 1.71 | 1.99 | 0.86 | 1.0 | 0.08 | 0.43 |
| L | 31–40 | 5621 | 1.88 | 2.09 | 0.90 | 1.3 | 0.10 | 0.66 |
| L | 41–48 | 2558 | 1.91 | 2.02 | 0.95 | 1.1 | 0.09 | 0.80 |
| L0 | 1–10 | 15611 | 1.20 | 1.56 | 0.77 | 0.9 | 0.12 | 0.21 |
| L0 | 11–20 | 14118 | 1.57 | 1.82 | 0.86 | 2.3 | 0.14 | 0.34 |
| L0 | 21–30 | 10573 | 1.72 | 2.01 | 0.86 | 0.9 | 0.08 | 0.43 |
| L0 | 31–40 | 5687 | 1.82 | 2.03 | 0.90 | 1.3 | 0.10 | 0.66 |
| L0 | 41–48 | 2628 | 1.93 | 2.05 | 0.94 | 1.3 | 0.10 | 0.83 |

## Added after the first results (not preregistered)

### A1. How far from water the founders were when they chose

Distance from the cell a founder stood in to the nearest spring, river or lake cell (a chamfer distance over 100 m cells; 0 means a wet cell). Sight reaches 60–600 m by what is looked at, in full light on open ground.

| arm | days | choices | ≤150 m | 150–500 m | 0.5–1 km | 1–2 km | 2–5 km | >5 km | mean, m |
|---|---|---|---|---|---|---|---|---|---|
| L (16 seeds) | thirsty, drink offered, 1–48 | 14073 | 40.3% | 20.3% | 5.7% | 12.0% | 18.7% | 3.0% | 1137 |
| L (16 seeds) | thirsty, drink offered, 1–10 | 1921 | 59.1% | 34.0% | 0.7% | 2.4% | 3.1% | 0.8% | 347 |
| L (16 seeds) | thirsty, drink offered, 11–20 | 6196 | 44.8% | 25.6% | 4.5% | 7.6% | 16.1% | 1.5% | 893 |
| L (16 seeds) | thirsty, drink offered, 21–30 | 2248 | 25.6% | 13.8% | 6.2% | 24.9% | 23.1% | 6.4% | 1661 |
| L (16 seeds) | thirsty, drink offered, 31–40 | 2793 | 34.4% | 8.0% | 10.5% | 16.4% | 24.8% | 5.9% | 1590 |
| L (16 seeds) | thirsty, drink offered, 41–48 | 915 | 24.7% | 8.7% | 9.4% | 16.7% | 39.0% | 1.4% | 1770 |
| L (16 seeds) | thirsty, none offered, 1–48 | 69606 | 1.0% | 5.9% | 16.3% | 29.6% | 40.9% | 6.4% | 2290 |
| L (16 seeds) | thirsty, none offered, 1–10 | 16322 | 1.3% | 7.8% | 19.2% | 29.9% | 37.8% | 4.0% | 2046 |
| L (16 seeds) | thirsty, none offered, 11–20 | 35562 | 0.7% | 4.7% | 13.0% | 29.0% | 46.0% | 6.6% | 2432 |
| L (16 seeds) | thirsty, none offered, 21–30 | 8742 | 1.2% | 6.6% | 16.7% | 33.9% | 35.6% | 6.1% | 2184 |
| L (16 seeds) | thirsty, none offered, 31–40 | 6691 | 1.5% | 6.7% | 24.1% | 28.3% | 28.9% | 10.5% | 2245 |
| L (16 seeds) | thirsty, none offered, 41–48 | 2289 | 1.7% | 5.1% | 21.9% | 23.1% | 39.2% | 9.0% | 2365 |
| L (16 seeds) | all choices, 1–48 | 1396234 | 11.5% | 9.6% | 14.7% | 24.3% | 34.9% | 5.0% | 1923 |
| L0 (16 seeds) | thirsty, drink offered, 1–48 | 11423 | 38.6% | 18.9% | 7.2% | 11.9% | 21.9% | 1.5% | 1104 |
| L0 (16 seeds) | thirsty, drink offered, 1–10 | 1629 | 70.5% | 26.0% | 0.7% | 1.4% | 1.5% | 0.0% | 214 |
| L0 (16 seeds) | thirsty, drink offered, 11–20 | 4433 | 47.0% | 21.5% | 7.9% | 8.7% | 14.5% | 0.4% | 773 |
| L0 (16 seeds) | thirsty, drink offered, 21–30 | 2302 | 25.6% | 16.2% | 5.5% | 12.7% | 36.7% | 3.4% | 1693 |
| L0 (16 seeds) | thirsty, drink offered, 31–40 | 2015 | 20.0% | 13.3% | 7.2% | 17.4% | 38.6% | 3.5% | 1797 |
| L0 (16 seeds) | thirsty, drink offered, 41–48 | 1044 | 17.7% | 14.1% | 17.9% | 29.3% | 21.0% | 0.0% | 1257 |
| L0 (16 seeds) | thirsty, none offered, 1–48 | 69192 | 1.3% | 5.3% | 14.4% | 25.1% | 44.7% | 9.1% | 2547 |
| L0 (16 seeds) | thirsty, none offered, 1–10 | 14457 | 1.4% | 4.5% | 17.9% | 27.9% | 42.3% | 6.0% | 2249 |
| L0 (16 seeds) | thirsty, none offered, 11–20 | 35679 | 0.8% | 5.7% | 13.6% | 24.6% | 45.4% | 9.9% | 2661 |
| L0 (16 seeds) | thirsty, none offered, 21–30 | 8432 | 1.4% | 4.9% | 12.9% | 22.6% | 46.3% | 11.9% | 2828 |
| L0 (16 seeds) | thirsty, none offered, 31–40 | 7165 | 3.3% | 5.6% | 13.4% | 26.5% | 45.0% | 6.1% | 2252 |
| L0 (16 seeds) | thirsty, none offered, 41–48 | 3459 | 1.0% | 4.9% | 13.8% | 22.6% | 44.4% | 13.4% | 2545 |
| L0 (16 seeds) | all choices, 1–48 | 1421751 | 11.2% | 9.4% | 14.6% | 23.4% | 35.9% | 5.6% | 1979 |

### A2. Every drink won, thirsty or not, to the founder's next choice

| arm | days | drinks won | mean thirst at the choice | predicted Δthirst | took in water | mean kg | felt Δthirst (took water) | predicted (took water) | thirst at the choice (took water) |
|---|---|---|---|---|---|---|---|---|---|
| L | 1–10 | 3224 | 0.027 | -0.056 | 100.0% | 0.25 | -0.024 | -0.056 | 0.027 |
| L | 11–20 | 2275 | 0.039 | -0.107 | 100.0% | 0.31 | -0.038 | -0.107 | 0.039 |
| L | 21–30 | 1551 | 0.027 | -0.088 | 100.0% | 0.21 | -0.023 | -0.088 | 0.027 |
| L | 31–40 | 754 | 0.044 | -0.142 | 100.0% | 0.25 | -0.037 | -0.142 | 0.044 |
| L | 41–48 | 321 | 0.076 | -0.121 | 100.0% | 0.32 | -0.062 | -0.121 | 0.076 |
| L0 | 1–10 | 2960 | 0.026 | -0.052 | 100.0% | 0.26 | -0.026 | -0.052 | 0.026 |
| L0 | 11–20 | 2718 | 0.039 | -0.158 | 100.0% | 0.31 | -0.037 | -0.158 | 0.039 |
| L0 | 21–30 | 1743 | 0.030 | -0.168 | 100.0% | 0.22 | -0.026 | -0.168 | 0.030 |
| L0 | 31–40 | 553 | 0.046 | -0.102 | 100.0% | 0.27 | -0.039 | -0.102 | 0.046 |
| L0 | 41–48 | 301 | 0.068 | -0.143 | 100.0% | 0.32 | -0.058 | -0.143 | 0.068 |

## 8. Nursing mothers: water, and deaths of thirst (M: `feed+hide2kg+h18-10`; MR: `+refund`)

| arm | runs | mothers | delivered | water given back, kg a mother | died within 24 days of delivering | of thirst | median days to death of thirst | other causes | newborns alive at 24 days |
|---|---|---|---|---|---|---|---|---|---|
| M | 8 | 394 | 394 | 0 | 296 | 225 | 5.2 | starvation 36, animal 23, shock 3, blows 6, hyperthermia 1, poisoning 2 | 30 of 394 |
| MR | 8 | 394 | 394 | 1.85 | 296 | 231 | 5.8 | poisoning 3, starvation 32, blows 4, animal 22, shock 4 | 37 of 394 |

Mothers' water by day since delivering (per mother-day alive):

| arm | day | mother-days | water in (food and drinks), kg | lost, kg | in ÷ lost | kcal in | kcal out |
|---|---|---|---|---|---|---|---|
| M | 0 | 389 | 0.95 | 1.71 | 0.55 | 562 | 3717 |
| M | 1 | 387 | 0.87 | 1.37 | 0.63 | 420 | 2881 |
| M | 2 | 386 | 0.91 | 1.53 | 0.59 | 362 | 2868 |
| M | 3 | 384 | 1.02 | 1.79 | 0.57 | 398 | 3030 |
| M | 4 | 344 | 1.14 | 2.08 | 0.55 | 438 | 3288 |
| M | 5 | 258 | 1.29 | 1.97 | 0.66 | 482 | 3192 |
| M | 6 | 222 | 1.53 | 1.92 | 0.80 | 558 | 3099 |
| MR | 0 | 389 | 0.91 | 1.80 | 0.50 | 576 | 3714 |
| MR | 1 | 387 | 0.89 | 1.47 | 0.61 | 486 | 2919 |
| MR | 2 | 387 | 0.91 | 1.60 | 0.57 | 435 | 2894 |
| MR | 3 | 387 | 0.92 | 1.84 | 0.50 | 387 | 3049 |
| MR | 4 | 384 | 0.99 | 2.14 | 0.46 | 394 | 3265 |
| MR | 5 | 313 | 1.21 | 2.06 | 0.59 | 461 | 3274 |
| MR | 6 | 229 | 1.45 | 1.95 | 0.74 | 579 | 3141 |

- M: water in ÷ lost over days 1–6, 0.62.
- MR: water in ÷ lost over days 1–6, 0.56.

## 9. Watched mothers' thirsty choices

**M:**

| newborn's age | thirsty choices | mean thirst | with the newborn near | drink offered | any water | drink won where offered | its softmax share | water won | winner best-valued | drink best-valued, lost | best drink predicts relief | its mean Δthirst |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| day0 | 0 | – | – | – | – | – | – | – | – | – | – | – |
| days1to3 | 6111 | 0.64 | 100.0% | 15.3% | 16.0% | 0.8% | 0.7% | 0.4% | 64.9% | 0.0% | 35.8% | 0.006 |
| days4on | 12239 | 0.75 | 100.0% | 23.0% | 24.0% | 1.9% | 1.9% | 0.7% | 73.1% | 0.5% | 57.3% | -0.023 |

| newborn's age | n (drink lost) | hunger | thirst | cold | heat | pain | fatigue | mating | separation | painSpread | curiosity | needCuriosity | restlessness | innate | pull | total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| day0 | 0 | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – |
| days1to3 | 926 | -0.019 | 0.000 | 0.021 | 0.004 | 0.000 | 0.221 | 0.000 | -0.000 | -0.000 | -0.015 | -0.032 | 0.006 | 0.000 | 0.000 | 0.187 |
| days4on | 2761 | -0.006 | -0.012 | 0.069 | 0.023 | 0.007 | 0.364 | 0.000 | 0.000 | -0.000 | -0.017 | -0.046 | 0.023 | 0.000 | 0.000 | 0.404 |

What won mothers' thirsty choices (18350): eat 19.8%, sleep 14.8%, avoidOther 10.9%, objects 10.5%, approachFood 8.4%, explore 7.4%, kinOther 6.9%, approachOther 6.7%.

**MR:**

| newborn's age | thirsty choices | mean thirst | with the newborn near | drink offered | any water | drink won where offered | its softmax share | water won | winner best-valued | drink best-valued, lost | best drink predicts relief | its mean Δthirst |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| day0 | 0 | – | – | – | – | – | – | – | – | – | – | – |
| days1to3 | 1514 | 0.57 | 100.0% | 20.2% | 20.2% | 0.7% | 0.5% | 0.3% | 61.4% | 0.0% | 34.0% | 0.004 |
| days4on | 15938 | 0.73 | 100.0% | 17.4% | 17.7% | 2.8% | 2.8% | 0.7% | 72.7% | 0.3% | 79.5% | -0.105 |

| newborn's age | n (drink lost) | hunger | thirst | cold | heat | pain | fatigue | mating | separation | painSpread | curiosity | needCuriosity | restlessness | innate | pull | total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| day0 | 0 | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – |
| days1to3 | 304 | -0.022 | -0.008 | 0.012 | 0.004 | 0.002 | 0.203 | 0.000 | -0.000 | -0.000 | -0.011 | -0.020 | 0.002 | 0.000 | 0.000 | 0.162 |
| days4on | 2691 | -0.008 | -0.092 | 0.057 | 0.011 | 0.023 | 0.307 | 0.000 | 0.000 | 0.002 | -0.017 | -0.039 | 0.028 | 0.000 | 0.000 | 0.272 |

What won mothers' thirsty choices (17452): eat 23.1%, sleep 14.9%, avoidOther 9.7%, objects 9.1%, explore 8.5%, kinOther 8.1%, approachFood 7.4%, approachOther 5.9%.

