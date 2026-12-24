# 4.4i: why newborns die — pooled (seeds 11–18, 26 days, 100 founders, scripted births)

Made by `analyse.ts` from `newborns.ts`'s JSON. Newborns "through" are those born 24 or more days before the run's end. Milk a day is kcal taken in ÷ 670.

## 1. How much care is enough

| | A | stay | carry | feed | water |
|---|---|---|---|---|---|
| newborns through | 394 | 394 | 394 | 394 | 394 |
| **alive 24 days after birth** | **3** | **26** | **33** | **28** | **153** |
| alive at 24 days, by seed | 0, 0, 2, 0, 0, 1, 0, 0 | 0, 1, 4, 5, 6, 3, 2, 5 | 6, 1, 6, 2, 7, 3, 5, 3 | 0, 3, 7, 3, 4, 6, 0, 5 | 27, 21, 19, 23, 13, 22, 19, 9 |
| days lived (to 24), mean; seed means | 6.2; 2.2–9.0 | 9.8; 5.5–12.4 | 10.3; 6.4–12.7 | 10.3; 6.0–12.7 | 15.0; 7.6–17.5 |
| days lived, median | 6.1 | 10.1 | 10.3 | 10.8 | 20.1 |
| milk a day while alive, kg: mean (median) | 0.060 (0.021) | 0.345 (0.278) | 0.380 (0.279) | 0.499 (0.382) | 1.034 (1.127) |
| water in ÷ water out while alive (pooled) | 0.63 | 0.94 | 0.96 | 0.96 | 1.02 |
| kcal in ÷ kcal out while alive (pooled) | 0.12 | 0.62 | 0.69 | 0.84 | 1.57 |
| mothers delivered; alive at day 26 | 394; 224 | 394; 102 | 394; 109 | 394; 70 | 394; 168 |
| script: mothers put back; newborns lifted | 0; 0 | 70063; 0 | 0; 2292 | 0; 1911 | 0; 5522 |
| water (added after the first results): kg of water given mothers | – | – | – | – | 7603 |
| feed: kg got of kg asked; ticks the breast had less than asked | – | – | – | 2376 of 14353; 100% | 6940 of 31710; 100% |

Arm **water** was added after the first pooled results (not preregistered): as feed, with each mother's body water topped up to full at every tick's end.

Deaths before 24 days, by cause (exact, read at the death door):

| cause | A | stay | carry | feed | water |
|---|---|---|---|---|---|
| dehydration | 165 | 111 | 108 | 161 | 36 |
| hypothermia | 130 | 124 | 115 | 86 | 40 |
| starvation | 38 | 46 | 39 | 18 | 0 |
| blows | 18 | 59 | 84 | 77 | 133 |
| animal | 39 | 24 | 14 | 23 | 29 |
| hyperthermia | 1 | 3 | 0 | 0 | 0 |
| shock | 0 | 1 | 1 | 1 | 2 |

By whether its mother lived through its 24 days (added after the first pooled results):

| | A | stay | carry | feed | water |
|---|---|---|---|---|---|
| mother lived: newborns; alive at 24 days | 237; 2 | 159; 10 | 169; 16 | 142; 11 | 214; 86 |
| mother lived: deaths by cause | dehydration 101, hypothermia 75, animal 23, starvation 23, blows 12, hyperthermia 1 | hypothermia 56, dehydration 41, blows 24, starvation 17, animal 10, hyperthermia 1 | hypothermia 47, blows 46, dehydration 40, starvation 17, animal 3 | dehydration 45, blows 37, hypothermia 34, animal 8, starvation 7 | blows 66, hypothermia 27, dehydration 20, animal 14, congenital 1 |
| mother died first: newborns; alive at 24 days | 157; 1 | 235; 16 | 225; 17 | 252; 17 | 180; 67 |

## 2. A newborn's first days as a budget

**A** (per newborn-day alive; milk = kcal in ÷ 670; basal at its mass and body age)

| day of life | newborns alive | milk kg | kcal in | kcal out | basal kcal | water in kg | water out kg | alone | mother ≤0.4 m | carried | core °C | shivering | mother alive |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 355.0 | 0.100 | 67 | 430 | 141 | 0.143 | 0.209 | 58% | 40% | 2% | 36.0 | 84% | 99% |
| 1 | 324.3 | 0.046 | 31 | 430 | 138 | 0.091 | 0.162 | 82% | 11% | 2% | 35.8 | 88% | 99% |
| 2 | 308.4 | 0.055 | 37 | 425 | 135 | 0.107 | 0.176 | 83% | 8% | 2% | 36.1 | 86% | 99% |
| 3 | 290.9 | 0.068 | 46 | 421 | 132 | 0.116 | 0.182 | 84% | 7% | 2% | 35.9 | 83% | 99% |
| 4 | 266.4 | 0.072 | 49 | 413 | 129 | 0.116 | 0.182 | 84% | 7% | 2% | 35.8 | 84% | 99% |
| 5 | 228.8 | 0.084 | 56 | 401 | 125 | 0.124 | 0.172 | 83% | 6% | 1% | 35.9 | 88% | 98% |
| 6 | 180.6 | 0.071 | 47 | 391 | 121 | 0.117 | 0.166 | 88% | 5% | 1% | 36.0 | 88% | 96% |
| 8 | 91.8 | 0.091 | 61 | 404 | 117 | 0.136 | 0.191 | 87% | 7% | 1% | 35.6 | 84% | 92% |
| 10 | 54.0 | 0.149 | 100 | 401 | 120 | 0.179 | 0.223 | 81% | 10% | 2% | 35.5 | 85% | 89% |
| 13 | 17.1 | 0.272 | 182 | 439 | 135 | 0.298 | 0.325 | 72% | 19% | 12% | 35.3 | 93% | 77% |
| 16 | 6.6 | 0.024 | 16 | 444 | 143 | 0.073 | 0.169 | 99% | 1% | 0% | 35.3 | 89% | 80% |
| 20 | 3.0 | 0.766 | 513 | 448 | 161 | 0.722 | 0.673 | 33% | 67% | 0% | 36.8 | 84% | 100% |
| 23 | 3.0 | 0.045 | 30 | 491 | 167 | 0.097 | 0.216 | 94% | 6% | 0% | 34.9 | 95% | 100% |

**stay** (per newborn-day alive; milk = kcal in ÷ 670; basal at its mass and body age)

| day of life | newborns alive | milk kg | kcal in | kcal out | basal kcal | water in kg | water out kg | alone | mother ≤0.4 m | carried | core °C | shivering | mother alive |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 365.8 | 0.222 | 149 | 414 | 141 | 0.253 | 0.281 | 18% | 81% | 4% | 36.0 | 85% | 99% |
| 1 | 341.0 | 0.227 | 152 | 404 | 139 | 0.248 | 0.261 | 19% | 79% | 6% | 36.1 | 89% | 99% |
| 2 | 326.2 | 0.366 | 245 | 403 | 139 | 0.368 | 0.363 | 19% | 80% | 5% | 36.4 | 87% | 99% |
| 3 | 312.0 | 0.524 | 351 | 409 | 139 | 0.505 | 0.487 | 20% | 79% | 5% | 36.4 | 83% | 99% |
| 4 | 302.1 | 0.635 | 426 | 416 | 141 | 0.611 | 0.597 | 24% | 74% | 4% | 36.3 | 82% | 95% |
| 5 | 285.8 | 0.566 | 379 | 420 | 143 | 0.554 | 0.556 | 37% | 61% | 3% | 36.4 | 82% | 74% |
| 6 | 274.3 | 0.414 | 278 | 422 | 144 | 0.415 | 0.447 | 51% | 46% | 3% | 36.5 | 82% | 56% |
| 8 | 228.0 | 0.354 | 237 | 455 | 145 | 0.366 | 0.414 | 67% | 30% | 2% | 36.0 | 82% | 38% |
| 10 | 188.0 | 0.332 | 223 | 455 | 143 | 0.347 | 0.390 | 71% | 26% | 2% | 36.0 | 85% | 32% |
| 13 | 105.1 | 0.430 | 288 | 468 | 149 | 0.431 | 0.461 | 68% | 27% | 2% | 35.5 | 90% | 33% |
| 16 | 47.4 | 0.773 | 518 | 537 | 182 | 0.739 | 0.755 | 48% | 51% | 2% | 35.7 | 89% | 60% |
| 20 | 28.0 | 0.874 | 586 | 552 | 217 | 0.840 | 0.848 | 43% | 55% | 0% | 36.6 | 82% | 68% |
| 23 | 26.4 | 0.710 | 476 | 611 | 219 | 0.711 | 0.747 | 47% | 47% | 0% | 36.6 | 89% | 54% |

**carry** (per newborn-day alive; milk = kcal in ÷ 670; basal at its mass and body age)

| day of life | newborns alive | milk kg | kcal in | kcal out | basal kcal | water in kg | water out kg | alone | mother ≤0.4 m | carried | core °C | shivering | mother alive |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 365.8 | 0.231 | 155 | 406 | 141 | 0.254 | 0.278 | 1% | 99% | 98% | 36.1 | 83% | 99% |
| 1 | 338.5 | 0.249 | 167 | 394 | 139 | 0.266 | 0.272 | 1% | 99% | 99% | 36.1 | 86% | 99% |
| 2 | 327.8 | 0.388 | 260 | 393 | 138 | 0.392 | 0.383 | 1% | 99% | 98% | 36.5 | 85% | 99% |
| 3 | 315.9 | 0.549 | 368 | 401 | 140 | 0.532 | 0.507 | 0% | 100% | 99% | 36.5 | 80% | 100% |
| 4 | 303.5 | 0.631 | 423 | 410 | 142 | 0.608 | 0.594 | 6% | 93% | 93% | 36.4 | 79% | 93% |
| 5 | 287.9 | 0.519 | 348 | 416 | 144 | 0.517 | 0.528 | 27% | 71% | 71% | 36.5 | 79% | 71% |
| 6 | 275.1 | 0.405 | 271 | 416 | 145 | 0.407 | 0.429 | 42% | 55% | 55% | 36.5 | 80% | 55% |
| 8 | 235.8 | 0.349 | 234 | 437 | 143 | 0.371 | 0.419 | 57% | 40% | 40% | 36.1 | 83% | 40% |
| 10 | 190.2 | 0.375 | 251 | 443 | 142 | 0.385 | 0.415 | 56% | 38% | 39% | 36.0 | 85% | 38% |
| 13 | 107.2 | 0.601 | 403 | 465 | 154 | 0.584 | 0.600 | 41% | 53% | 53% | 35.9 | 85% | 53% |
| 16 | 57.1 | 0.984 | 660 | 518 | 190 | 0.930 | 0.913 | 22% | 78% | 78% | 36.4 | 81% | 78% |
| 20 | 45.7 | 0.887 | 594 | 549 | 209 | 0.843 | 0.861 | 33% | 67% | 67% | 36.5 | 79% | 67% |
| 23 | 34.1 | 0.737 | 494 | 615 | 225 | 0.761 | 0.793 | 42% | 58% | 58% | 36.7 | 84% | 58% |

**feed** (per newborn-day alive; milk = kcal in ÷ 670; basal at its mass and body age)

| day of life | newborns alive | milk kg | kcal in | kcal out | basal kcal | water in kg | water out kg | alone | mother ≤0.4 m | carried | core °C | shivering | mother alive |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 368.6 | 0.268 | 179 | 406 | 141 | 0.283 | 0.297 | 1% | 99% | 98% | 36.0 | 84% | 99% |
| 1 | 345.9 | 0.323 | 217 | 395 | 140 | 0.330 | 0.324 | 1% | 99% | 98% | 36.1 | 86% | 99% |
| 2 | 332.0 | 0.533 | 357 | 393 | 140 | 0.514 | 0.484 | 1% | 99% | 98% | 36.4 | 85% | 99% |
| 3 | 319.1 | 0.866 | 580 | 402 | 143 | 0.808 | 0.747 | 1% | 98% | 98% | 36.4 | 82% | 98% |
| 4 | 300.1 | 1.142 | 765 | 412 | 148 | 1.065 | 1.019 | 14% | 83% | 83% | 36.4 | 81% | 83% |
| 5 | 290.5 | 0.787 | 527 | 428 | 153 | 0.743 | 0.756 | 43% | 52% | 52% | 36.5 | 81% | 52% |
| 6 | 281.7 | 0.577 | 387 | 430 | 155 | 0.559 | 0.594 | 57% | 38% | 38% | 36.5 | 79% | 38% |
| 8 | 257.8 | 0.403 | 270 | 461 | 154 | 0.414 | 0.471 | 66% | 26% | 27% | 36.1 | 81% | 26% |
| 10 | 206.8 | 0.407 | 273 | 461 | 153 | 0.414 | 0.462 | 69% | 27% | 27% | 36.2 | 83% | 27% |
| 13 | 110.5 | 0.605 | 406 | 495 | 164 | 0.622 | 0.653 | 54% | 39% | 40% | 35.9 | 84% | 39% |
| 16 | 53.2 | 0.874 | 586 | 551 | 198 | 0.872 | 0.893 | 37% | 58% | 57% | 36.4 | 79% | 58% |
| 20 | 33.4 | 0.934 | 626 | 553 | 231 | 0.904 | 0.939 | 38% | 62% | 62% | 36.8 | 68% | 62% |
| 23 | 30.0 | 0.480 | 322 | 613 | 234 | 0.499 | 0.585 | 66% | 32% | 32% | 36.7 | 77% | 32% |

**water** (per newborn-day alive; milk = kcal in ÷ 670; basal at its mass and body age)

| day of life | newborns alive | milk kg | kcal in | kcal out | basal kcal | water in kg | water out kg | alone | mother ≤0.4 m | carried | core °C | shivering | mother alive |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 366.5 | 0.267 | 179 | 408 | 141 | 0.283 | 0.297 | 2% | 99% | 98% | 36.0 | 84% | 99% |
| 1 | 337.8 | 0.325 | 218 | 396 | 140 | 0.331 | 0.325 | 1% | 99% | 98% | 36.0 | 87% | 99% |
| 2 | 326.1 | 0.534 | 358 | 394 | 140 | 0.517 | 0.487 | 1% | 99% | 98% | 36.4 | 86% | 99% |
| 3 | 309.5 | 0.874 | 586 | 402 | 143 | 0.821 | 0.759 | 1% | 99% | 98% | 36.4 | 82% | 99% |
| 4 | 299.9 | 1.366 | 915 | 404 | 149 | 1.257 | 1.173 | 1% | 99% | 98% | 36.5 | 80% | 99% |
| 5 | 292.9 | 1.479 | 991 | 404 | 158 | 1.349 | 1.284 | 1% | 98% | 98% | 36.6 | 78% | 98% |
| 6 | 287.0 | 1.479 | 991 | 405 | 165 | 1.356 | 1.298 | 2% | 98% | 98% | 36.8 | 74% | 98% |
| 8 | 267.5 | 1.490 | 998 | 451 | 180 | 1.365 | 1.318 | 1% | 99% | 98% | 36.6 | 77% | 99% |
| 10 | 247.2 | 1.484 | 994 | 457 | 194 | 1.359 | 1.315 | 1% | 98% | 98% | 36.9 | 73% | 98% |
| 13 | 223.6 | 1.476 | 989 | 492 | 212 | 1.368 | 1.329 | 2% | 98% | 97% | 36.9 | 73% | 98% |
| 16 | 208.6 | 1.410 | 945 | 528 | 228 | 1.301 | 1.276 | 5% | 93% | 93% | 36.9 | 71% | 93% |
| 20 | 193.6 | 1.046 | 701 | 552 | 245 | 0.983 | 1.002 | 28% | 69% | 69% | 36.9 | 71% | 69% |
| 23 | 162.4 | 0.730 | 489 | 639 | 254 | 0.757 | 0.817 | 46% | 48% | 48% | 36.9 | 80% | 48% |

### At death, by cause (pooled over arms shown)

**A**

| cause | n | days lived, median | milk a day, kg (median) | water in ÷ out | water deficit share of mass (median) | fat at death kg (median; at birth) | core °C (median) | alone | at night (18–6 h) | carried | mother ≤0.4 m |
|---|---|---|---|---|---|---|---|---|---|---|---|
| dehydration | 165 | 6.9 | 0.010 | 0.50 | 0.150 | 0.17; 0.42 | 37.0 | 93% | 31% | 0% | 0% |
| hypothermia | 130 | 2.5 | 0.051 | 0.78 | 0.021 | 0.30; 0.39 | 25.9 | 89% | 100% | 2% | 9% |
| starvation | 38 | 11.8 | 0.051 | 0.74 | 0.060 | 0.06; 0.40 | 36.5 | 92% | 61% | 0% | 0% |
| blows | 18 | 2.8 | 0.052 | 0.63 | 0.010 | 0.30; 0.39 | 37.0 | 11% | 17% | 0% | 33% |
| animal | 39 | 3.2 | 0.022 | 0.35 | 0.121 | 0.26; 0.40 | 37.0 | 100% | 79% | 0% | 0% |
| hyperthermia | 1 | 4.7 | 0.124 | 0.67 | 0.103 | 0.29; 0.48 | 45.7 | 0% | 0% | 0% | 0% |

**stay**

| cause | n | days lived, median | milk a day, kg (median) | water in ÷ out | water deficit share of mass (median) | fat at death kg (median; at birth) | core °C (median) | alone | at night (18–6 h) | carried | mother ≤0.4 m |
|---|---|---|---|---|---|---|---|---|---|---|---|
| dehydration | 111 | 10.8 | 0.249 | 0.90 | 0.150 | 0.17; 0.42 | 37.0 | 81% | 29% | 1% | 15% |
| hypothermia | 124 | 7.4 | 0.289 | 0.94 | 0.018 | 0.25; 0.39 | 25.9 | 71% | 100% | 2% | 29% |
| starvation | 46 | 14.4 | 0.189 | 0.85 | 0.108 | 0.06; 0.41 | 37.0 | 80% | 63% | 4% | 15% |
| blows | 59 | 2.9 | 0.289 | 0.83 | -0.003 | 0.35; 0.40 | 37.0 | 2% | 34% | 5% | 90% |
| animal | 24 | 9.7 | 0.417 | 0.85 | 0.066 | 0.29; 0.40 | 37.0 | 100% | 79% | 0% | 0% |
| hyperthermia | 3 | 4.8 | 0.259 | 0.99 | 0.044 | 0.37; 0.48 | 44.2 | 0% | 33% | 0% | 100% |
| shock | 1 | 4.7 | 0.470 | 1.00 | 0.027 | 0.29; 0.34 | 37.0 | 100% | 0% | 0% | 0% |

**carry**

| cause | n | days lived, median | milk a day, kg (median) | water in ÷ out | water deficit share of mass (median) | fat at death kg (median; at birth) | core °C (median) | alone | at night (18–6 h) | carried | mother ≤0.4 m |
|---|---|---|---|---|---|---|---|---|---|---|---|
| dehydration | 108 | 10.7 | 0.251 | 0.90 | 0.150 | 0.16; 0.41 | 37.0 | 80% | 38% | 15% | 13% |
| hypothermia | 115 | 7.4 | 0.287 | 0.95 | 0.013 | 0.24; 0.39 | 25.9 | 50% | 100% | 50% | 50% |
| starvation | 39 | 15.0 | 0.211 | 0.88 | 0.067 | 0.06; 0.40 | 37.0 | 85% | 62% | 8% | 10% |
| blows | 84 | 4.0 | 0.311 | 0.93 | -0.002 | 0.35; 0.41 | 37.0 | 0% | 45% | 92% | 90% |
| animal | 14 | 10.6 | 0.423 | 0.88 | 0.089 | 0.31; 0.42 | 37.0 | 100% | 71% | 0% | 0% |
| shock | 1 | 20.8 | 0.546 | 0.98 | 0.101 | 0.06; 0.48 | 37.0 | 100% | 0% | 0% | 0% |

**feed**

| cause | n | days lived, median | milk a day, kg (median) | water in ÷ out | water deficit share of mass (median) | fat at death kg (median; at birth) | core °C (median) | alone | at night (18–6 h) | carried | mother ≤0.4 m |
|---|---|---|---|---|---|---|---|---|---|---|---|
| dehydration | 161 | 11.8 | 0.321 | 0.94 | 0.150 | 0.19; 0.41 | 37.0 | 93% | 35% | 0% | 0% |
| hypothermia | 86 | 6.9 | 0.291 | 0.95 | 0.029 | 0.30; 0.39 | 25.9 | 58% | 100% | 42% | 42% |
| starvation | 18 | 14.7 | 0.248 | 0.90 | 0.100 | 0.05; 0.46 | 37.0 | 89% | 44% | 0% | 0% |
| blows | 77 | 3.7 | 0.452 | 0.94 | -0.006 | 0.39; 0.43 | 37.0 | 0% | 36% | 88% | 88% |
| animal | 23 | 9.7 | 0.378 | 0.89 | 0.042 | 0.36; 0.39 | 37.0 | 100% | 61% | 0% | 0% |
| shock | 1 | 6.1 | 0.830 | 1.04 | 0.002 | 0.40; 0.34 | 37.0 | 100% | 100% | 0% | 0% |

**water**

| cause | n | days lived, median | milk a day, kg (median) | water in ÷ out | water deficit share of mass (median) | fat at death kg (median; at birth) | core °C (median) | alone | at night (18–6 h) | carried | mother ≤0.4 m |
|---|---|---|---|---|---|---|---|---|---|---|---|
| dehydration | 36 | 22.7 | 0.980 | 1.00 | 0.150 | 0.60; 0.43 | 37.0 | 100% | 36% | 0% | 0% |
| hypothermia | 40 | 0.4 | 0.289 | 0.96 | -0.002 | 0.35; 0.38 | 25.9 | 13% | 100% | 88% | 88% |
| blows | 133 | 6.8 | 0.905 | 1.01 | -0.012 | 0.49; 0.41 | 37.0 | 0% | 45% | 99% | 99% |
| animal | 29 | 13.3 | 1.072 | 0.94 | 0.058 | 0.66; 0.41 | 37.0 | 93% | 79% | 3% | 3% |
| shock | 2 | 22.5 | 1.245 | 1.02 | 0.064 | 1.24; 0.38 | 37.0 | 50% | 50% | 50% | 50% |

At birth (A): mass 2.90 kg median (2.13–3.94), fat 0.41 kg, basal 140 kcal a day; born at night (18–6 h) 0%.

## 3. Choices, arm A

**Mothers (choices while her newborn lives, under 24 days).** "kin" is the other of the pair; caring acts are approach, lift (pick up), touch, follow or attend on it and, for a newborn, suckling at her.

| where the other is | band | decisions | separation > 0 | separation drive mean | hunger or thirst > 0.5 | a caring act a candidate | lift a candidate | caring act won | of those offered: won | caring act best-valued | best but lost to chance | needy: offered, won | predicted separation change of the best caring act | what won (share of decisions) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| near | day0 | 3934 | 7% | 0.002 | 0% | 100% | 46.9% | 4% | 4% | 5% | 4% | 100%, 0% | -0.002 | eat 28%, sleep 14%, approachFood 11%, objects 10%, approachOther 10%, avoidOther 6% |
| near | days1to3 | 2752 | 13% | 0.002 | 5% | 100% | 34.3% | 4% | 4% | 4% | 1% | 100%, 4% | -0.011 | eat 32%, sleep 14%, objects 13%, kinOther 9%, approachFood 8%, approachOther 6% |
| near | days4on | 3287 | 30% | 0.021 | 25% | 100% | 32.2% | 4% | 4% | 4% | 1% | 100%, 4% | -0.023 | objects 27%, eat 25%, sleep 14%, approachOther 7%, kinOther 6%, approachFood 6% |
| near | all | 9973 | 16% | 0.008 | 10% | 100% | 38.6% | 4% | 4% | 4% | 2% | 100%, 4% | -0.012 | eat 28%, objects 16%, sleep 14%, approachFood 8%, approachOther 8%, kinOther 6% |
| awaySeen | day0 | 877 | 43% | 0.175 | 0% | 100% | 13.9% | 3% | 3% | 1% | 0% | 100%, 0% | 0.019 | sleep 36%, eat 16%, approachFood 10%, approachOther 9%, objects 7%, avoidOther 6% |
| awaySeen | days1to3 | 2077 | 47% | 0.173 | 6% | 100% | 23.4% | 2% | 2% | 1% | 1% | 100%, 1% | 0.012 | eat 30%, sleep 18%, approachFood 11%, gather 10%, objects 9%, approachOther 8% |
| awaySeen | days4on | 1708 | 50% | 0.183 | 20% | 100% | 18.1% | 3% | 3% | 3% | 1% | 100%, 4% | 0.007 | eat 25%, objects 22%, sleep 17%, approachFood 7%, approachOther 7%, gather 6% |
| awaySeen | all | 4662 | 47% | 0.177 | 10% | 100% | 19.7% | 2% | 2% | 2% | 1% | 100%, 3% | 0.011 | eat 25%, sleep 21%, objects 14%, approachFood 10%, approachOther 8%, gather 7% |
| awayUnseen | day0 | 4627 | 53% | 0.145 | 2% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 23%, avoidOther 16%, sleep 15%, objects 9%, approachFood 8%, gather 8% |
| awayUnseen | days1to3 | 21231 | 52% | 0.169 | 13% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 28%, avoidOther 13%, sleep 13%, objects 11%, approachFood 10%, approachOther 8% |
| awayUnseen | days4on | 27563 | 51% | 0.165 | 28% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 28%, objects 14%, sleep 14%, avoidOther 11%, gather 8%, approachFood 8% |
| awayUnseen | all | 53421 | 52% | 0.165 | 20% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 27%, sleep 14%, objects 12%, avoidOther 12%, approachFood 9%, gather 7% |

Value terms, mean over decisions where a caring act was a candidate: winner minus the best caring act (positive: the winner predicted more of that), and the best caring act's own terms.

| where the other is | decisions with a caring candidate | winner − best caring act | best caring act |
|---|---|---|---|
| near | 9973 | cold +0.078, fatigue +0.068, needCuriosity -0.021, curiosity -0.018, hunger +0.003, thirst +0.003 | needCuriosity +0.086, cold -0.065, fatigue -0.065, curiosity +0.056, thirst -0.003, pain -0.003 |
| awaySeen | 4662 | fatigue +0.085, cold +0.057, needCuriosity -0.027, separation +0.019, curiosity -0.017, thirst +0.005 | needCuriosity +0.091, fatigue -0.070, curiosity +0.053, cold -0.044, separation -0.018, thirst -0.006 |

**Newborns.** "kin" is the other of the pair; caring acts are approach, lift (pick up), touch, follow or attend on it and, for a newborn, suckling at her.

| where the other is | band | decisions | separation > 0 | separation drive mean | hunger or thirst > 0.5 | a caring act a candidate | lift a candidate | caring act won | of those offered: won | caring act best-valued | best but lost to chance | needy: offered, won | predicted separation change of the best caring act | what won (share of decisions) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| near | day0 | 17087 | 4% | 0.001 | 99% | 100% | 0.0% | 81% | 81% | 85% | 5% | 100%, 82% | -0.002 | kinSuckle 80%, persons 5%, explore 5%, eat 4%, objects 2%, gather 1% |
| near | days1to3 | 5640 | 7% | 0.005 | 81% | 100% | 0.0% | 63% | 63% | 64% | 3% | 100%, 66% | 0.000 | kinSuckle 62%, eat 10%, persons 9%, explore 5%, objects 4%, gather 2% |
| near | days4on | 8471 | 17% | 0.029 | 60% | 100% | 22.0% | 65% | 65% | 67% | 3% | 100%, 62% | 0.001 | kinSuckle 65%, persons 15%, eat 8%, objects 4%, gather 2%, explore 2% |
| near | all | 31198 | 8% | 0.009 | 85% | 100% | 6.0% | 73% | 73% | 76% | 4% | 100%, 75% | -0.000 | kinSuckle 73%, persons 8%, eat 6%, explore 4%, objects 3%, gather 2% |
| awaySeen | day0 | 1984 | 28% | 0.033 | 99% | 100% | 0.0% | 5% | 5% | 4% | 2% | 100%, 5% | 0.001 | explore 29%, persons 20%, avoidOther 10%, objects 7%, eat 6%, approachFood 6% |
| awaySeen | days1to3 | 3435 | 25% | 0.026 | 96% | 100% | 0.0% | 7% | 7% | 6% | 2% | 100%, 7% | -0.001 | explore 24%, persons 17%, eat 12%, objects 9%, avoidOther 8%, gather 7% |
| awaySeen | days4on | 3714 | 22% | 0.083 | 98% | 100% | 15.0% | 7% | 7% | 7% | 2% | 100%, 7% | 0.013 | explore 26%, eat 19%, objects 10%, persons 9%, gather 8%, kinOther 7% |
| awaySeen | all | 9133 | 24% | 0.050 | 98% | 100% | 6.1% | 6% | 6% | 6% | 2% | 100%, 6% | 0.005 | explore 26%, persons 15%, eat 14%, objects 9%, avoidOther 7%, gather 7% |
| awayUnseen | day0 | 10480 | 23% | 0.019 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 24%, eat 14%, gather 13%, avoidOther 11%, objects 10%, persons 10% |
| awayUnseen | days1to3 | 39234 | 25% | 0.038 | 99% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 23%, eat 17%, persons 15%, objects 14%, gather 9%, avoidOther 8% |
| awayUnseen | days4on | 57053 | 22% | 0.052 | 98% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 40%, persons 14%, eat 13%, objects 10%, gather 6%, avoidOther 5% |
| awayUnseen | all | 106767 | 23% | 0.044 | 98% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 32%, eat 14%, persons 14%, objects 12%, gather 8%, avoidOther 7% |
| orphan | day0 | 122 | 16% | 0.001 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 30%, avoidOther 17%, objects 11%, explore 11%, gather 8%, approachFood 7% |
| orphan | days1to3 | 537 | 0% | 0.000 | 98% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 51%, eat 11%, objects 10%, avoidOther 7%, approachFood 5%, persons 4% |
| orphan | days4on | 3696 | 5% | 0.013 | 97% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 43%, eat 12%, objects 10%, persons 9%, avoidOther 7%, approachOther 4% |
| orphan | all | 4355 | 5% | 0.011 | 98% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 43%, eat 12%, objects 10%, persons 8%, avoidOther 8%, approachOther 4% |

Value terms, mean over decisions where a caring act was a candidate: winner minus the best caring act (positive: the winner predicted more of that), and the best caring act's own terms.

| where the other is | decisions with a caring candidate | winner − best caring act | best caring act |
|---|---|---|---|
| near | 31198 | cold +0.028, innate -0.023, hunger +0.008, restlessness +0.005, needCuriosity +0.004, curiosity +0.002 | innate +0.363, needCuriosity +0.041, cold -0.031, curiosity +0.018, hunger -0.014, fatigue -0.007 |
| awaySeen | 9133 | cold +0.078, innate +0.064, restlessness +0.046, needCuriosity -0.039, curiosity -0.015, fatigue +0.003 | needCuriosity +0.129, cold -0.055, curiosity +0.047, separation -0.003, fatigue -0.002 |

Mothers' time away (more than 0.4 m, not carrying it): 2036 mother-days; at sleep 29%, eat 17%, avoidOther 14%, approachFood 10%, approachOther 9%, sleepForced 5%, gather 4%, persons 3%, objects 2%.

Mothers' time near or carrying it: 312 mother-days; at sleep 26%, eat 20%, approachFood 11%, approachOther 10%, sleepForced 8%, kinStay 7%, unknown 4%, objects 4%, gather 4%.

## 3. Choices, arm carry

**Mothers (choices while her newborn lives, under 24 days).** "kin" is the other of the pair; caring acts are approach, lift (pick up), touch, follow or attend on it and, for a newborn, suckling at her.

| where the other is | band | decisions | separation > 0 | separation drive mean | hunger or thirst > 0.5 | a caring act a candidate | lift a candidate | caring act won | of those offered: won | caring act best-valued | best but lost to chance | needy: offered, won | predicted separation change of the best caring act | what won (share of decisions) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| near | day0 | 9412 | 7% | 0.002 | 1% | 100% | 0.0% | 4% | 4% | 5% | 4% | 100%, 4% | -0.001 | eat 23%, sleep 17%, avoidOther 12%, approachFood 9%, approachOther 8%, objects 7% |
| near | days1to3 | 24973 | 16% | 0.016 | 25% | 100% | 0.0% | 4% | 4% | 4% | 2% | 100%, 3% | -0.000 | eat 19%, sleep 16%, avoidOther 13%, approachFood 10%, kinOther 9%, objects 8% |
| near | days4on | 39546 | 26% | 0.034 | 47% | 100% | 0.0% | 2% | 2% | 2% | 1% | 99%, 2% | 0.000 | eat 26%, sleep 16%, objects 11%, avoidOther 10%, approachFood 7%, kinOther 7% |
| near | all | 73931 | 20% | 0.024 | 34% | 100% | 0.0% | 3% | 3% | 3% | 2% | 99%, 2% | 0.000 | eat 23%, sleep 16%, avoidOther 11%, objects 10%, approachFood 8%, kinOther 7% |

Value terms, mean over decisions where a caring act was a candidate: winner minus the best caring act (positive: the winner predicted more of that), and the best caring act's own terms.

| where the other is | decisions with a caring candidate | winner − best caring act | best caring act |
|---|---|---|---|
| near | 73769 | fatigue +0.066, cold +0.058, needCuriosity -0.019, curiosity -0.011, restlessness +0.004, thirst +0.004 | needCuriosity +0.093, fatigue -0.061, cold -0.049, curiosity +0.048, thirst -0.006, hunger -0.004 |

**Newborns.** "kin" is the other of the pair; caring acts are approach, lift (pick up), touch, follow or attend on it and, for a newborn, suckling at her.

| where the other is | band | decisions | separation > 0 | separation drive mean | hunger or thirst > 0.5 | a caring act a candidate | lift a candidate | caring act won | of those offered: won | caring act best-valued | best but lost to chance | needy: offered, won | predicted separation change of the best caring act | what won (share of decisions) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| near | day0 | 43349 | 4% | 0.002 | 99% | 100% | 0.0% | 82% | 82% | 85% | 4% | 100%, 82% | -0.006 | kinSuckle 81%, persons 5%, eat 4%, explore 3%, objects 2%, gather 1% |
| near | days1to3 | 76226 | 11% | 0.013 | 81% | 100% | 0.0% | 67% | 67% | 69% | 3% | 100%, 68% | -0.002 | kinSuckle 66%, persons 9%, eat 8%, objects 4%, explore 4%, gather 2% |
| near | days4on | 129013 | 19% | 0.031 | 42% | 100% | 0.0% | 51% | 51% | 53% | 3% | 100%, 29% | -0.000 | kinSuckle 50%, persons 13%, eat 10%, explore 7%, objects 6%, gather 5% |
| near | all | 248588 | 14% | 0.021 | 64% | 100% | 0.0% | 61% | 61% | 63% | 3% | 100%, 59% | -0.002 | kinSuckle 60%, persons 11%, eat 8%, explore 5%, objects 5%, gather 4% |
| orphan | day0 | 133 | 60% | 0.034 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 29%, objects 17%, avoidOther 14%, gather 12%, explore 8%, approachFood 7% |
| orphan | days1to3 | 275 | 4% | 0.003 | 99% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 38%, objects 14%, avoidOther 13%, eat 10%, approachFood 7%, gather 6% |
| orphan | days4on | 71317 | 24% | 0.118 | 98% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 36%, eat 14%, persons 13%, objects 11%, gather 8%, avoidOther 6% |
| orphan | all | 71725 | 24% | 0.118 | 98% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 36%, eat 14%, persons 13%, objects 11%, gather 8%, avoidOther 6% |

Value terms, mean over decisions where a caring act was a candidate: winner minus the best caring act (positive: the winner predicted more of that), and the best caring act's own terms.

| where the other is | decisions with a caring candidate | winner − best caring act | best caring act |
|---|---|---|---|
| near | 248469 | cold +0.052, innate -0.029, hunger +0.016, restlessness +0.009, fatigue +0.006, curiosity +0.001 | innate +0.257, cold -0.044, needCuriosity +0.037, hunger -0.025, curiosity +0.017, fatigue -0.010 |

Mothers' time away (more than 0.4 m, not carrying it): 0 mother-days; at .

Mothers' time near or carrying it: 2886 mother-days; at sleep 32%, eat 18%, avoidOther 12%, approachFood 9%, approachOther 8%, sleepForced 5%, kinStay 5%, persons 3%, gather 2%.

## 4. Blows, acts on the other, and mothers (added after the first pooled results; not preregistered)

| | A | stay | carry | feed | water |
|---|---|---|---|---|---|
| strikes begun on a living newborn under 24 days: by its mother (while carried) | 97 (6) | 457 (44) | 734 (734) | 693 (693) | 1206 (1206) |
| by another (while carried) | 275 (4) | 873 (63) | 452 (336) | 466 (373) | 952 (882) |
| by itself | 13 | 2 | 0 | 1 | 0 |
| mothers' winning acts on her newborn, by kind | give 483, touch 190, attend 188, follow 104, take 103, strike 101, avoid 26, approach 17, mate 11, pick up 10, drop 7 | give 1537, take 893, attend 734, touch 730, strike 480, follow 456, approach 44, avoid 42, pick up 40, drop 26 | drop 1892, take 1365, give 1278, attend 814, touch 793, strike 786, follow 630, avoid 48, approach 42 | take 1663, drop 1508, give 1093, strike 744, attend 721, touch 712, follow 495, approach 40, avoid 37 | drop 4932, take 3453, give 2346, touch 1478, attend 1376, strike 1284, follow 808, approach 68, avoid 57 |
| newborns' winning acts on its mother, by kind | consume 22766, give 344, touch 246, attend 234, follow 214, take 186, strike 165, approach 19, avoid 14 | consume 139967, take 1545, give 1391, touch 748, attend 654, follow 624, strike 593, pick up 48, avoid 36, approach 30 | consume 150069, take 1443, give 1410, strike 1178, attend 720, touch 620, follow 562, avoid 34, approach 33 | consume 93064, strike 1277, give 1267, take 975, touch 779, attend 731, follow 495, avoid 34, approach 26 | consume 124011, give 4823, take 2569, strike 1801, touch 1691, attend 1551, follow 961, approach 67, avoid 53 |
| mothers who died after delivering (of delivered) | 170 of 394 | 292 of 394 | 285 of 394 | 324 of 394 | 226 of 394 |
| their causes | dehydration 69, animal 59, starvation 19, blows 11, poisoning 7, shock 3, infection 2 | dehydration 233, animal 30, starvation 20, shock 5, blows 2, hyperthermia 1, poisoning 1 | dehydration 226, starvation 25, animal 20, blows 7, poisoning 4, shock 2, infection 1 | dehydration 257, starvation 29, animal 25, blows 6, poisoning 4, shock 3 | starvation 150, animal 42, blows 13, dehydration 13, shock 4, poisoning 3, infection 1 |
| days after delivery, median | 12.7 | 6.8 | 6.3 | 5.6 | 20.1 |

Mothers' energy and water a day since delivering (per mother-day alive): kcal in, kcal out, water in kg, water out kg.

| days since delivery | A | stay | carry | feed | water |
|---|---|---|---|---|---|
| 0–0 | 630, 3666, 1.01, 1.69 | 571, 3620, 0.92, 1.68 | 599, 3520, 0.94, 1.67 | 582, 3515, 0.94, 1.66 | 554, 3511, 2.65, 1.93 |
| 1–2 | 628, 2724, 1.05, 1.30 | 435, 2720, 0.83, 1.36 | 415, 2654, 0.82, 1.36 | 397, 2702, 0.84, 1.44 | 363, 2697, 1.35, 1.58 |
| 3–4 | 521, 2570, 1.06, 1.33 | 402, 2802, 0.86, 1.60 | 353, 2725, 0.88, 1.58 | 355, 3009, 0.96, 1.90 | 296, 2961, 1.75, 2.03 |
| 5–7 | 598, 2511, 1.16, 1.30 | 625, 2834, 1.23, 1.60 | 539, 2730, 1.20, 1.59 | 589, 3082, 1.46, 1.94 | 313, 3060, 1.89, 2.17 |
| 8–13 | 835, 2575, 1.43, 1.59 | 1019, 2943, 1.68, 1.90 | 934, 2882, 1.73, 1.92 | 961, 3053, 1.82, 2.07 | 444, 2984, 1.83, 2.13 |
| 14–23 | 1032, 2676, 1.60, 1.77 | 1181, 2839, 1.86, 2.06 | 1047, 2857, 1.79, 2.02 | 1048, 2888, 1.77, 1.98 | 552, 2888, 1.77, 2.07 |

Checks: every watched choice recomputed exactly (weights and the act begun), by arm: A 219509 choices, stay 374262 choices, carry 394244 choices, feed 327114 choices, water 497649 choices.
