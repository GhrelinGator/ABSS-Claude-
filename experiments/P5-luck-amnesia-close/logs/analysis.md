# Luck, amnesia, starting close: the numbers

Written by `analyse.ts` from `out/`.

## 1. Luck

| group | throws | alive at day 48: ordinary run | mean | least–most | sd | sd if every founder had the same chance |
|---|---|---|---|---|---|---|
| 11 | 20 | 23 | 26.1 | 18–39 | 5.2 | 4.4 |
| 12 | 20 | 13 | 11.2 | 7–18 | 2.8 | 3.1 |
| 13 | 20 | 15 | 18.8 | 13–24 | 3.7 | 3.9 |
| 14 | 20 | 15 | 20.0 | 14–27 | 4.2 | 4.0 |
| 15 | 20 | 24 | 20.1 | 13–26 | 3.8 | 4.0 |
| 16 | 20 | 11 | 15.9 | 10–23 | 4.3 | 3.7 |
| 17 | 20 | 21 | 16.4 | 9–23 | 3.7 | 3.7 |
| 18 | 20 | 19 | 19.8 | 14–24 | 3.0 | 4.0 |

Eight groups together: mean 148 of 800 alive, sd 11.0. Two arms of eight groups differ by more than **31** by chance less than 1 time in 20.

Of the variance in founders' fates, **15.5%** is the founder's (with its place and group), 84.5% luck.
Of the founder's part, sex takes 39%, sex and fat fifths together 66%.

| chance of living a year, by fat at the start (leanest fifth to fattest) | 1 | 2 | 3 | 4 | 5 | all |
|---|---|---|---|---|---|---|
| sex 1 | 0.15 | 0.23 | 0.29 | 0.35 | 0.39 | 0.28 |
| sex 2 | 0.02 | 0.03 | 0.07 | 0.11 | 0.21 | 0.09 |

Founders who never lived a year in 20 throws: 162 of 800; who lived in at least half: 59; in every one: 0; best 0.80.

## 2. Amnesia

| world | alive at day 48 | 48 days later, mean of throws: kept all | memory wiped, skill kept | all wiped |
|---|---|---|---|---|
| 11 | 23 | 9.0 | 2.7 | 4.7 |
| 12 | 13 | 3.3 | 1.3 | 0.3 |
| 13 | 15 | 6.0 | 3.7 | 1.7 |
| 14 | 15 | 4.3 | 2.0 | 1.3 |
| 15 | 24 | 4.0 | 1.7 | 1.7 |
| 16 | 11 | 2.0 | 1.0 | 0.7 |
| 17 | 21 | 7.3 | 5.0 | 1.3 |
| 18 | 19 | 7.7 | 3.0 | 2.0 |
| 19 | 12 | 3.7 | 2.3 | 1.0 |
| 20 | 15 | 3.0 | 2.0 | 1.7 |
| 21 | 21 | 11.7 | 8.0 | 4.7 |
| 22 | 12 | 3.7 | 2.3 | 1.3 |
| 23 | 4 | 0.0 | 0.3 | 0.0 |
| 24 | 16 | 6.0 | 2.7 | 1.0 |
| 25 | 25 | 10.3 | 6.0 | 3.3 |
| 26 | 18 | 5.7 | 5.3 | 4.0 |

Share alive 48 days later: kept 0.332, memory wiped 0.187, all wiped 0.116. **W ÷ K 0.35**, M ÷ K 0.56; sign-flip over 16 worlds p = 0.0001.
Eaten ÷ spent, first ten days (those who lived them): kept 1.00, memory wiped 0.73, all wiped 0.52.

| share alive after | 8 | 16 | 24 | 32 | 40 | 48 days |
|---|---|---|---|---|---|---|
| K | 0.73 | 0.56 | 0.47 | 0.42 | 0.38 | 0.33 |
| M | 0.63 | 0.41 | 0.31 | 0.24 | 0.21 | 0.19 |
| W | 0.61 | 0.35 | 0.24 | 0.17 | 0.14 | 0.12 |

| deaths | kept | memory wiped | all wiped |
|---|---|---|---|
| starvation | 293 | 340 | 413 |
| dehydration | 72 | 152 | 162 |
| cold | 6 | 5 | 1 |
| shock | 4 | 4 | 0 |
| infection | 0 | 2 | 0 |
| poisoning | 30 | 17 | 17 |
| animals | 125 | 124 | 107 |
| blows | 2 | 1 | 0 |

## 3. Starting close

### The kept world (8 groups of 100 a row)

| start within | alive day 24 / 48 | awake time with someone within 60 m, by 8-day stretch | within 23 m, first / last stretch | nearest person, median m, first / last | signals begun / delivered | words two share | gives / matings / conceptions | starved / thirst / animals / blows |
|---|---|---|---|---|---|---|---|---|
| 3000 m | 722 / 634 | 0.15, 0.21, 0.15, 0.11, 0.13, 0.13 | 0.144 / 0.127 | 538 / 1103 | 2049 / 74 | 0, 0, 0, 0, 0, 0 | 1168 / 1116 / 13 | 0 / 0 / 100 / 36 |
| 1000 m | 716 / 616 | 0.19, 0.22, 0.15, 0.11, 0.13, 0.13 | 0.183 / 0.128 | 366 / 1164 | 2354 / 92 | 0, 0, 0, 0, 0, 0 | 1390 / 1244 / 15 | 0 / 0 / 131 / 41 |
| 300 m | 711 / 601 | 0.23, 0.22, 0.15, 0.11, 0.10, 0.12 | 0.213 / 0.113 | 306 / 1213 | 2122 / 74 | 0, 0, 0, 0, 0, 0 | 1439 / 1054 / 20 | 0 / 0 / 129 / 47 |
| 100 m | 710 / 619 | 0.24, 0.21, 0.16, 0.11, 0.11, 0.13 | 0.221 / 0.124 | 305 / 1118 | 2147 / 107 | 0, 0, 0, 0, 0, 0 | 1529 / 1252 / 20 | 0 / 0 / 121 / 44 |

### The plain world (8 groups of 100 a row)

| start within | alive day 24 / 48 | awake time with someone within 60 m, by 8-day stretch | within 23 m, first / last stretch | nearest person, median m, first / last | signals begun / delivered | words two share | gives / matings / conceptions | starved / thirst / animals / blows |
|---|---|---|---|---|---|---|---|---|
| 3000 m | 567 / 141 | 0.13, 0.14, 0.06, 0.04, 0.02, 0.04 | 0.122 / 0.036 | 507 / 2217 | 1083 / 57 | 0, 0, 0, 0, 0, 0 | 776 / 226 / 5 | 348 / 126 / 119 / 29 |
| 1000 m | 541 / 131 | 0.17, 0.15, 0.08, 0.04, 0.02, 0.01 | 0.161 / 0.007 | 376 / 1827 | 1205 / 42 | 0, 0, 0, 0, 0, 0 | 882 / 306 / 7 | 338 / 139 / 112 / 37 |
| 300 m | 553 / 116 | 0.20, 0.17, 0.08, 0.05, 0.03, 0.02 | 0.189 / 0.015 | 351 / 1859 | 1253 / 46 | 0, 0, 0, 0, 0, 0 | 906 / 402 / 10 | 369 / 142 / 101 / 35 |
| 100 m | 557 / 131 | 0.20, 0.16, 0.08, 0.04, 0.02, 0.02 | 0.188 / 0.022 | 339 / 2010 | 1311 / 58 | 0, 0, 0, 0, 0, 0 | 935 / 376 / 8 | 344 / 128 / 122 / 32 |

