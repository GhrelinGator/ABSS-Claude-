# 4.4m in founders' lives: seeds 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, throws 0, 1, 100 founders, 48 days

Written by `analyse.ts` from `out/` (32 runs of N, 32 of N0). N: as built; N0: `needContext: false`. A share is pooled over a seed's throws, and p is an exact two-sided sign-flip over the seeds' differences.

## 0. What was expected of a meal, and what it did to hunger

| meals begun at a hunger of | arm | meals | expected | felt | mean miss | correlation of the two | seeds where N is higher | p |
|---|---|---|---|---|---|---|---|---|
| **1/3 or more** | N | 696023 | -0.031 | -0.037 | 0.0376 | **0.670** | 16 of 16 | 0.0000 |
| **1/3 or more** | N0 | 697343 | -0.023 | -0.032 | 0.0378 | **0.581** |  |  |
| 1/3 to 2/3 | N | 602554 | -0.030 | -0.034 | 0.0362 | **0.673** | 16 of 16 | 0.0000 |
| 1/3 to 2/3 | N0 | 599113 | -0.024 | -0.031 | 0.0366 | **0.602** |  |  |
| 2/3 and over | N | 93469 | -0.040 | -0.053 | 0.0467 | **0.650** | 16 of 16 | 0.0000 |
| 2/3 and over | N0 | 98230 | -0.020 | -0.042 | 0.0451 | **0.467** |  |  |
| under 1/3 | N | 250950 | -0.008 | 0.000 | 0.0368 | **0.604** | 12 of 16 | 0.0277 |
| under 1/3 | N0 | 215286 | -0.017 | -0.001 | 0.0426 | **0.591** |  |  |

## 1. A drink on offer at a thirst of 1/3 or more: is it taken?

| choices | N | N0 | N ÷ N0 | seeds higher in N | p |
|---|---|---|---|---|---|
| has drunk deep once, nearest drink under 500 m | 154 of 3553 = **4.33%** | 181 of 5018 = **3.61%** | 1.20 | 10 of 15 (1 seeds left out) | 0.0457 |
| has drunk deep once, nearest drink 500 m to 2 km | 37 of 732 = **5.05%** | 29 of 1034 = **2.80%** | 1.80 | 9 of 14 (2 seeds left out) | 0.0146 |
| has drunk deep once, nearest drink 2 km and over | 114 of 10216 = **1.12%** | 133 of 13772 = **0.97%** | 1.16 | 10 of 16 | 0.0224 |
| never has, nearest drink under 500 m | 488 of 48325 = **1.01%** | 556 of 44179 = **1.26%** | 0.80 | 4 of 16 | 0.0237 |
| never has, nearest drink 500 m to 2 km | 10 of 806 = **1.24%** | 19 of 872 = **2.18%** | 0.57 | 3 of 13 (3 seeds left out) | 0.9395 |
| never has, nearest drink 2 km and over | 25 of 12101 = **0.21%** | 31 of 13537 = **0.23%** | 0.90 | 5 of 16 | 0.8225 |
| has drunk deep once, any distance | 305 of 14501 = **2.10%** | 343 of 19824 = **1.73%** | 1.22 | 12 of 16 | 0.0139 |
| never has, any distance | 523 of 61232 = **0.85%** | 606 of 58588 = **1.03%** | 0.83 | 5 of 16 | 0.0282 |
| everyone, any distance | 828 of 75733 = **1.09%** | 949 of 78412 = **1.21%** | 0.90 | 6 of 16 | 0.0973 |

And food (a plant, a carcass or a portion) on offer at a hunger of 1/3 or more:

| choices | N | N0 | N ÷ N0 | seeds higher in N | p |
|---|---|---|---|---|---|
| has eaten well once when hungry, nearest food under 500 m | 613408 of 2053765 = **29.87%** | 617668 of 2077422 = **29.73%** | 1.00 | 8 of 16 | 0.6716 |
| has eaten well once when hungry, nearest food 500 m to 2 km | 40 of 429 = **9.32%** | 36 of 701 = **5.14%** | 1.82 | 11 of 16 | 0.1312 |
| has eaten well once when hungry, nearest food 2 km and over | 52 of 1660 = **3.13%** | 47 of 1154 = **4.07%** | 0.77 | 9 of 16 | 0.8714 |
| never has, nearest food under 500 m | 83173 of 339042 = **24.53%** | 80199 of 329666 = **24.33%** | 1.01 | 9 of 16 | 0.8633 |
| never has, nearest food 500 m to 2 km | 0 of 6 = **0.00%** | 4 of 11 = **36.36%** | 0.00 | 0 of 1 (15 seeds left out) | 1.0000 |
| never has, nearest food 2 km and over | 0 of 231 = **0.00%** | 0 of 557 = **0.00%** | NaN | 0 of 4 (12 seeds left out) | 1.0000 |
| everyone, any distance | 696673 of 2395133 = **29.09%** | 697954 of 2409511 = **28.97%** | 1.00 | 8 of 16 | 0.6709 |

## 2. Is a drink on offer?

| choices at a felt thirst of | N | N0 | N ÷ N0 | seeds higher in N | p |
|---|---|---|---|---|---|
| under 1/3 | 505303 of 2472689 = **20.44%** | 505369 of 2438477 = **20.72%** | 0.99 | 7 of 16 | 0.3849 |
| 1/3 to 2/3 | 57662 of 262932 = **21.93%** | 60358 of 254755 = **23.69%** | 0.93 | 5 of 16 | 0.2005 |
| 2/3 and over | 18071 of 96452 = **18.74%** | 18054 of 88488 = **20.40%** | 0.92 | 4 of 16 | 0.2068 |

## 3. Lives

| over all runs | N | N0 | N − N0 | p |
|---|---|---|---|---|
| alive at day 48 | 633 | 515 | 118 | 0.000 |
| deaths of starvation | 1252 | 1437 | -185 | 0.000 |
| deaths of thirst | 553 | 530 | 23 | 0.431 |
| deaths of poison | 123 | 88 | 35 | 0.025 |
| killed by animals | 489 | 475 | 14 | 0.718 |
| killed by blows | 75 | 79 | -4 | 0.794 |
| drinks begun at a thirst of 1/3 or more | 828 | 946 | -118 | 0.018 |
| founders that ever finished one | 523 | 602 | -79 | 0.004 |
| founders that ever ate well when hungry | 3036 | 3040 | -4 | 0.804 |
| food eaten, thousand kcal | 127805 | 113410 | 14395 | 0.000 |
| food eaten, kcal a living founder-day | 1337 | 1201 | 136 | 0.0000 |
| alive at day 48, throw 0 | 327 | 273 | | |
| alive at day 48, throw 1 | 306 | 242 | | |
| water drunk, kg a living founder-day | 0.069 | 0.079 | | |
| what a drink begun at 1/3 or more eased | 0.48 | 0.47 | | |

Deaths by cause, N / N0, in the order of `BODY_PARTS.deaths`:

0: 0 / 0; 1: 1252 / 1437; 2: 553 / 530; 3: 2 / 4; 4: 57 / 62; 5: 1 / 1; 6: 20 / 17; 7: 0 / 0; 8: 3 / 3; 9: 0 / 0; 10: 123 / 88; 11: 489 / 475; 12: 75 / 79

## 4. Memory at day 48

Keys a living mind: 379 in N, 380 in N0; compounds 3.2% of N's, 0 in N0.
