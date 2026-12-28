# 4.4m in founders' lives: seeds 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, throws 0, 1, 2, 100 founders, 48 days

Written by `analyse.ts` from `out/` (48 runs of N, 48 of N0). N: as built; N0: `needContext: false`. A share is pooled over a seed's throws, and p is an exact two-sided sign-flip over the seeds' differences.

## 1. A drink on offer at a thirst of 1/3 or more: is it taken?

| choices | N | N0 | N ÷ N0 | seeds higher in N | p |
|---|---|---|---|---|---|
| has drunk deep once, nearest drink under 500 m | 216 of 2981 = **7.25%** | 251 of 4973 = **5.05%** | 1.44 | 12 of 16 | 0.0798 |
| has drunk deep once, nearest drink 500 m to 2 km | 46 of 966 = **4.76%** | 44 of 1592 = **2.76%** | 1.72 | 8 of 13 (3 seeds left out) | 0.0688 |
| has drunk deep once, nearest drink 2 km and over | 163 of 13745 = **1.19%** | 163 of 15890 = **1.03%** | 1.16 | 8 of 16 | 0.6262 |
| never has, nearest drink under 500 m | 506 of 57560 = **0.88%** | 541 of 50300 = **1.08%** | 0.82 | 2 of 16 | 0.0289 |
| never has, nearest drink 500 m to 2 km | 9 of 619 = **1.45%** | 14 of 1323 = **1.06%** | 1.37 | 3 of 12 (4 seeds left out) | 0.2344 |
| never has, nearest drink 2 km and over | 26 of 13483 = **0.19%** | 40 of 18632 = **0.21%** | 0.90 | 6 of 16 | 0.8731 |
| has drunk deep once, any distance | 425 of 17692 = **2.40%** | 458 of 22455 = **2.04%** | 1.18 | 9 of 16 | 0.5064 |
| never has, any distance | 541 of 71662 = **0.75%** | 595 of 70255 = **0.85%** | 0.89 | 3 of 16 | 0.1314 |
| everyone, any distance | 966 of 89354 = **1.08%** | 1053 of 92710 = **1.14%** | 0.95 | 7 of 16 | 0.3385 |

## 2. Is a drink on offer?

| choices at a felt thirst of | N | N0 | N ÷ N0 | seeds higher in N | p |
|---|---|---|---|---|---|
| under 1/3 | 596343 of 3548352 = **16.81%** | 679511 of 3825170 = **17.76%** | 0.95 | 5 of 16 | 0.0233 |
| 1/3 to 2/3 | 67707 of 358236 = **18.90%** | 73417 of 357053 = **20.56%** | 0.92 | 7 of 16 | 0.1461 |
| 2/3 and over | 21647 of 123764 = **17.49%** | 19293 of 108703 = **17.75%** | 0.99 | 5 of 16 | 0.5852 |

## 3. Lives

| over all runs | N | N0 | N − N0 | p |
|---|---|---|---|---|
| alive at day 48 | 706 | 778 | -72 | 0.067 |
| deaths of thirst | 733 | 608 | 125 | 0.004 |
| drinks begun at a thirst of 1/3 or more | 966 | 1051 | -85 | 0.203 |
| founders that ever finished one | 539 | 592 | -53 | 0.061 |
| alive at day 48, throw 0 | 231 | 250 | | |
| alive at day 48, throw 1 | 241 | 276 | | |
| alive at day 48, throw 2 | 234 | 252 | | |
| water drunk, kg a living founder-day | 0.048 | 0.058 | | |
| what a drink begun at 1/3 or more eased | 0.45 | 0.43 | | |

Deaths by cause, N / N0, in the order of `BODY_PARTS.deaths`:

0: 0 / 0; 1: 2277 / 2334; 2: 733 / 608; 3: 1 / 0; 4: 110 / 109; 5: 6 / 14; 6: 21 / 36; 7: 0 / 0; 8: 3 / 3; 9: 0 / 0; 10: 205 / 147; 11: 613 / 616; 12: 131 / 166

## 4. Memory at day 48

Keys a living mind: 379 in N, 380 in N0; compounds 14.8% of N's, 0 in N0.
