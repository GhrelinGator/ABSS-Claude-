# 4.4m in founders' lives: seeds 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, throws 0, 1, 2, 100 founders, 48 days

Written by `analyse.ts` from `out/` (48 runs of N, 48 of N0). N: as built; N0: `needContext: false`. A share is pooled over a seed's throws, and p is an exact two-sided sign-flip over the seeds' differences.

## 1. A drink on offer at a thirst of 1/3 or more: is it taken?

| choices | N | N0 | N ÷ N0 | seeds higher in N | p |
|---|---|---|---|---|---|
| has drunk deep once, nearest drink under 500 m | 174 of 3577 = **4.86%** | 162 of 3349 = **4.84%** | 1.01 | 7 of 15 (1 seeds left out) | 0.8215 |
| has drunk deep once, nearest drink 500 m to 2 km | 42 of 1456 = **2.88%** | 36 of 1351 = **2.66%** | 1.08 | 8 of 13 (3 seeds left out) | 0.2700 |
| has drunk deep once, nearest drink 2 km and over | 136 of 11628 = **1.17%** | 117 of 13041 = **0.90%** | 1.30 | 6 of 16 | 0.5154 |
| never has, nearest drink under 500 m | 459 of 48311 = **0.95%** | 469 of 46371 = **1.01%** | 0.94 | 5 of 16 | 0.7623 |
| never has, nearest drink 500 m to 2 km | 13 of 1462 = **0.89%** | 15 of 976 = **1.54%** | 0.58 | 4 of 13 (3 seeds left out) | 0.3906 |
| never has, nearest drink 2 km and over | 48 of 14059 = **0.34%** | 39 of 13624 = **0.29%** | 1.19 | 6 of 16 | 0.9797 |
| has drunk deep once, any distance | 352 of 16661 = **2.11%** | 315 of 17741 = **1.78%** | 1.19 | 8 of 16 | 0.7092 |
| never has, any distance | 520 of 63832 = **0.81%** | 523 of 60971 = **0.86%** | 0.95 | 7 of 16 | 0.7758 |
| everyone, any distance | 872 of 80493 = **1.08%** | 838 of 78712 = **1.06%** | 1.02 | 6 of 16 | 0.9951 |

And food (a plant, a carcass or a portion) on offer at a hunger of 1/3 or more:

| choices | N | N0 | N ÷ N0 | seeds higher in N | p |
|---|---|---|---|---|---|
| has eaten well once when hungry, nearest food under 500 m | 1016615 of 3294266 = **30.86%** | 1002231 of 3274658 = **30.61%** | 1.01 | 9 of 16 | 0.4190 |
| has eaten well once when hungry, nearest food 500 m to 2 km | 39 of 255 = **15.29%** | 22 of 249 = **8.84%** | 1.73 | 9 of 16 | 0.2569 |
| has eaten well once when hungry, nearest food 2 km and over | 55 of 1205 = **4.56%** | 54 of 1261 = **4.28%** | 1.07 | 8 of 16 | 0.3656 |
| never has, nearest food under 500 m | 145575 of 519705 = **28.01%** | 147757 of 537511 = **27.49%** | 1.02 | 9 of 16 | 0.6203 |
| never has, nearest food 500 m to 2 km | 4 of 36 = **11.11%** | 3 of 44 = **6.82%** | 1.63 | 2 of 6 (10 seeds left out) | 0.7500 |
| never has, nearest food 2 km and over | 1 of 61 = **1.64%** | 1 of 61 = **1.64%** | 1.00 | 1 of 11 (5 seeds left out) | 1.0000 |
| everyone, any distance | 1162289 of 3815528 = **30.46%** | 1150068 of 3813784 = **30.16%** | 1.01 | 9 of 16 | 0.2342 |

## 2. Is a drink on offer?

| choices at a felt thirst of | N | N0 | N ÷ N0 | seeds higher in N | p |
|---|---|---|---|---|---|
| under 1/3 | 746032 of 4150471 = **17.97%** | 713990 of 4002879 = **17.84%** | 1.01 | 9 of 16 | 0.5305 |
| 1/3 to 2/3 | 63370 of 350877 = **18.06%** | 62293 of 353412 = **17.63%** | 1.02 | 10 of 16 | 0.5898 |
| 2/3 and over | 17123 of 102512 = **16.70%** | 16419 of 99633 = **16.48%** | 1.01 | 11 of 16 | 0.8175 |

## 3. Lives

| over all runs | N | N0 | N − N0 | p |
|---|---|---|---|---|
| alive at day 48 | 1032 | 853 | 179 | 0.000 |
| deaths of starvation | 2060 | 2391 | -331 | 0.000 |
| deaths of thirst | 519 | 497 | 22 | 0.282 |
| deaths of poison | 207 | 143 | 64 | 0.004 |
| killed by animals | 751 | 687 | 64 | 0.090 |
| killed by blows | 140 | 136 | 4 | 0.884 |
| drinks begun at a thirst of 1/3 or more | 871 | 838 | 33 | 0.627 |
| founders that ever finished one | 519 | 521 | -2 | 0.972 |
| founders that ever ate well when hungry | 4610 | 4595 | 15 | 0.154 |
| food eaten, thousand kcal | 218960 | 191465 | 27495 | 0.000 |
| alive at day 48, throw 0 | 327 | 274 | | |
| alive at day 48, throw 1 | 359 | 293 | | |
| alive at day 48, throw 2 | 346 | 286 | | |
| water drunk, kg a living founder-day | 0.051 | 0.053 | | |
| what a drink begun at 1/3 or more eased | 0.46 | 0.45 | | |

Deaths by cause, N / N0, in the order of `BODY_PARTS.deaths`:

0: 0 / 0; 1: 2060 / 2391; 2: 519 / 497; 3: 3 / 3; 4: 33 / 41; 5: 24 / 7; 6: 32 / 38; 7: 0 / 0; 8: 9 / 9; 9: 0 / 0; 10: 207 / 143; 11: 751 / 687; 12: 140 / 136

## 4. Memory at day 48

Keys a living mind: 377 in N, 378 in N0; compounds 3.2% of N's, 0 in N0.
