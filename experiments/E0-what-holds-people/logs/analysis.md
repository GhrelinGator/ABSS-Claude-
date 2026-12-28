# E0: what holds people together

Written by `analyse.ts`. Valleys raised: 32; read: 32 (seeds 1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010, 1011, 1012, 1013, 1014, 1015, 1016, 1017, 1018, 1019, 1020, 1021, 1022, 1023, 1024, 1025, 1026, 1027, 1028, 1029, 1030, 1031, 1032).

## 1. Checks

| valley | alive after 25 years | under 10 / 10 to 17 / 18 and over | the net’s share of water, years 20–25 | of food | |
|---|---|---|---|---|---|
| 1001 | 48 | 13 / 12 / 23 | 1% | 6% |  |
| 1002 | 43 | 12 / 10 / 21 | 7% | 15% |  |
| 1003 | 49 | 12 / 12 / 25 | 5% | 2% |  |
| 1004 | 48 | 11 / 12 / 25 | 11% | 15% |  |
| 1005 | 45 | 11 / 11 / 23 | 7% | 13% |  |
| 1006 | 47 | 11 / 12 / 24 | 1% | 1% |  |
| 1007 | 49 | 14 / 11 / 24 | 10% | 10% |  |
| 1008 | 46 | 9 / 12 / 25 | 2% | 2% |  |
| 1009 | 40 | 8 / 11 / 21 | 4% | 10% |  |
| 1010 | 45 | 10 / 12 / 23 | 7% | 13% |  |
| 1011 | 46 | 11 / 10 / 25 | 10% | 12% |  |
| 1012 | 47 | 12 / 10 / 25 | 1% | 3% |  |
| 1013 | 47 | 12 / 8 / 27 | 2% | 4% |  |
| 1014 | 42 | 10 / 10 / 22 | 5% | 5% |  |
| 1015 | 45 | 13 / 10 / 22 | 9% | 13% |  |
| 1016 | 50 | 13 / 12 / 25 | 5% | 4% |  |
| 1017 | 46 | 11 / 12 / 23 | 19% | 9% |  |
| 1018 | 47 | 11 / 13 / 23 | 5% | 4% |  |
| 1019 | 46 | 12 / 11 / 23 | 5% | 7% |  |
| 1020 | 44 | 10 / 12 / 22 | 9% | 9% |  |
| 1021 | 43 | 14 / 6 / 23 | 12% | 7% |  |
| 1022 | 44 | 10 / 10 / 24 | 6% | 15% |  |
| 1023 | 41 | 9 / 11 / 21 | 2% | 2% |  |
| 1024 | 41 | 6 / 9 / 26 | 6% | 13% |  |
| 1025 | 43 | 12 / 9 / 22 | 9% | 8% |  |
| 1026 | 47 | 12 / 12 / 23 | 11% | 7% |  |
| 1027 | 46 | 12 / 9 / 25 | 10% | 16% |  |
| 1028 | 45 | 12 / 10 / 23 | 3% | 3% |  |
| 1029 | 41 | 9 / 12 / 20 | 3% | 6% |  |
| 1030 | 44 | 10 / 12 / 22 | 8% | 9% |  |
| 1031 | 48 | 15 / 11 / 22 | 10% | 5% |  |
| 1032 | 42 | 12 / 9 / 21 | 10% | 2% |  |

1. **Raising:** 32 of 32 have 30 people or more, with five in each age group.
2. **The script is not the parent:** over the last six years of raising the net gave 7% of the water and 8% of the food of those 6 or older (a quarter at most).
3. **Danger was there:** 5.0 attacks by wolves or big cats landed a village-year (one at least), and 3.5 people were killed by them.
4. **The measures move when people are kept together** (each set down every dusk beside the one they were closest to, less the same village left alone): company as lived 0.298 (above 0 in 32 of 32); company beyond chance 0.280 (above 0 in 32 of 32); near the closest three 0.090 (above 0 in 31 of 32).
5. **The size of luck** (one village, one future, other dice; standard deviation): home at night 0.050; company as lived 0.039; company beyond chance 0.013; near the closest three 0.023.

## 2. The tests

Each is one number a valley, a difference between copies of the same village; p is a two-sided sign-flip over valleys, then Holm over all 14. "Could see": the true difference these valleys would have found four times in five at Holm's strictest step.

| | | what is compared | mean | 95% interval | valleys above 0 | p | p, Holm | could see | |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Need met only at home holds people in place | home at night, only home − many places | **0.151** | 0.088 to 0.214 | 31 of 32 | <0.0001 | <0.0001 | 0.116 | **yes** |
| 2 | Need met only at home holds people to each other | company beyond chance, only home − many places | **-0.007** | -0.017 to 0.003 | 18 of 32 | 0.1532 | 0.4595 | 0.019 | not shown |
| 3 | Love holds people in place | home at night, love − none | **0.226** | 0.192 to 0.261 | 32 of 32 | <0.0001 | <0.0001 | 0.063 | **yes** |
| 4 | Love keeps people in company | company as lived, love − none | **0.244** | 0.207 to 0.280 | 32 of 32 | <0.0001 | <0.0001 | 0.067 | **yes** |
| 5 | Love holds people to each other, not only to a place | company beyond chance, love − none | **-0.015** | -0.022 to -0.009 | 8 of 32 | 0.0001 | 0.0012 | 0.013 | **the other way** |
| 6 | Love keeps people by their own closest | near the closest three over near anyone else, love − none | **0.008** | -0.001 to 0.018 | 22 of 32 | 0.0810 | 0.4048 | 0.018 | not shown |
| 7 | Love, against being strangers every morning | company as lived, love − strangers | **0.161** | 0.118 to 0.204 | 30 of 32 | <0.0001 | <0.0001 | 0.080 | **yes** |
| 8 | Missing the closest three, against missing everyone | company as lived, three − everyone | **0.227** | 0.180 to 0.274 | 32 of 32 | <0.0001 | <0.0001 | 0.087 | **yes** |
| 9 | Love and home together do more than each alone | company as lived, (love − none) only home − (love − none) many places | **0.004** | -0.038 to 0.045 | 17 of 32 | 0.8653 | 0.8653 | 0.077 | not shown |
| 10 | Danger holds people to each other | company beyond chance of the same people, danger − safe | **-0.003** | -0.007 to 0.001 | 13 of 32 | 0.1081 | 0.4324 | 0.007 | not shown |
| 11 | It lasts when the reason is gone | company as lived, after a reason − never one, same age | **0.043** | 0.007 to 0.079 | 24 of 32 | 0.0143 | 0.1000 | 0.066 | not shown |
| 12 | Leaving, they leave together | pairs at the same well within 30 minutes, love − strangers | **0.003** | -0.004 to 0.010 | 15 of 31 | 0.3931 | 0.7862 | 0.013 | not shown |
| 13 | Food goes along bonds | the receiver’s bond over a blind choice’s, a give | **-0.006** | -0.011 to -0.000 | 13 of 32 | 0.0469 | 0.2812 | 0.010 | not shown |
| 14 | There is a pecking order | the lesser of its two signs over the greater of their nulls | **-0.010** | -0.013 to -0.008 | 0 of 32 | <0.0001 | <0.0001 | 0.004 | **the other way** |

The same comparisons on every measure (mean over valleys ± its standard error; not tests):

| | home at night | company as lived | company beyond chance | near the closest three |
|---|---|---|---|---|
| need only at home − in many places | 0.151 ± 0.031 | 0.076 ± 0.021 | -0.007 ± 0.005 | 0.001 ± 0.004 |
| need in many places − not felt | -0.080 ± 0.035 | 0.006 ± 0.024 | 0.025 ± 0.004 | -0.006 ± 0.006 |
| love − none | 0.226 ± 0.017 | 0.244 ± 0.018 | -0.015 ± 0.003 | 0.008 ± 0.005 |
| … need not felt | 0.257 ± 0.019 | 0.259 ± 0.019 | -0.009 ± 0.004 | 0.007 ± 0.010 |
| … need met in many places | 0.190 ± 0.019 | 0.234 ± 0.020 | -0.018 ± 0.005 | 0.008 ± 0.005 |
| … need met only at home | 0.231 ± 0.024 | 0.238 ± 0.024 | -0.020 ± 0.004 | 0.010 ± 0.005 |
| love − strangers every morning | 0.162 ± 0.023 | 0.161 ± 0.021 | -0.019 ± 0.004 | 0.011 ± 0.006 |
| the closest three missed − everyone missed | 0.246 ± 0.024 | 0.227 ± 0.023 | -0.009 ± 0.004 | 0.012 ± 0.007 |
| the three most held − the three most seen | -0.032 ± 0.012 | -0.024 ± 0.009 | 0.008 ± 0.002 | -0.012 ± 0.006 |
| danger − safe (whoever is alive: it kills the lone) | -0.050 ± 0.011 | 0.056 ± 0.009 | 0.003 ± 0.002 | 0.002 ± 0.002 |
| after a reason − never one, same age | 0.103 ± 0.019 | 0.043 ± 0.018 | -0.002 ± 0.004 | -0.004 ± 0.004 |
| … with love | 0.139 ± 0.024 | 0.077 ± 0.021 | -0.001 ± 0.005 | -0.007 ± 0.006 |
| … without | 0.067 ± 0.017 | 0.009 ± 0.019 | -0.002 ± 0.006 | -0.002 ± 0.005 |

## 3. Every future (means over valleys)

| future | home at night, by year | company as lived, by year | by chance | beyond chance | near the closest three over anyone else | median km from home, last year | alive, of those there |
|---|---|---|---|---|---|---|---|
| open-none-love-safe | 0.66 / 0.57 / 0.52 / 0.50 / 0.48 | 0.69 / 0.59 / 0.54 / 0.52 / 0.49 | 0.48 | 0.035 | 0.025 | 1.1 | 48 of 39 |
| open-none-love-danger | 0.67 / 0.56 / 0.51 / 0.48 / 0.45 | 0.71 / 0.64 / 0.62 / 0.61 / 0.61 | 0.58 | 0.037 | 0.030 | 0.7 | 33 of 39 |
| open-none-none-safe | 0.44 / 0.31 / 0.27 / 0.24 / 0.22 | 0.49 / 0.35 / 0.30 / 0.27 / 0.25 | 0.23 | 0.042 | 0.017 | 6.1 | 48 of 39 |
| open-none-none-danger | 0.44 / 0.30 / 0.26 / 0.22 / 0.20 | 0.51 / 0.39 / 0.36 / 0.34 / 0.33 | 0.29 | 0.047 | 0.023 | 6.0 | 27 of 39 |
| open-many-love-safe | 0.63 / 0.50 / 0.44 / 0.40 / 0.37 / 0.36 / 0.34 / 0.34 | 0.68 / 0.60 / 0.56 / 0.53 / 0.49 / 0.47 / 0.46 / 0.45 | 0.47 | 0.057 | 0.024 | 1.6 | 50 of 39 |
| open-many-love-danger | 0.62 / 0.47 / 0.38 / 0.35 / 0.31 / 0.28 / 0.25 / 0.23 | 0.70 / 0.63 / 0.59 / 0.60 / 0.57 / 0.56 / 0.54 / 0.51 | 0.53 | 0.056 | 0.020 | 4.4 | 26 of 39 |
| open-many-none-safe | 0.40 / 0.28 / 0.24 / 0.21 / 0.19 / 0.18 / 0.17 / 0.17 | 0.51 / 0.38 / 0.34 / 0.32 / 0.30 / 0.29 / 0.27 / 0.26 | 0.24 | 0.072 | 0.011 | 17.2 | 51 of 39 |
| open-many-none-danger | 0.40 / 0.24 / 0.18 / 0.15 / 0.13 / 0.12 / 0.11 / 0.09 | 0.52 / 0.40 / 0.36 / 0.33 / 0.31 / 0.31 / 0.28 / 0.26 | 0.26 | 0.077 | 0.017 | 14.3 | 20 of 39 |
| open-home-love-safe | 0.70 / 0.64 / 0.61 / 0.57 / 0.56 | 0.72 / 0.66 / 0.63 / 0.59 / 0.58 | 0.55 | 0.048 | 0.023 | 0.5 | 48 of 39 |
| open-home-love-danger | 0.68 / 0.59 / 0.55 / 0.52 / 0.49 | 0.73 / 0.70 / 0.68 / 0.67 / 0.67 | 0.63 | 0.048 | 0.024 | 0.9 | 31 of 39 |
| open-home-none-safe | 0.55 / 0.45 / 0.39 / 0.36 / 0.34 | 0.58 / 0.47 / 0.41 / 0.38 / 0.37 | 0.32 | 0.066 | 0.015 | 8.5 | 48 of 39 |
| open-home-none-danger | 0.52 / 0.38 / 0.31 / 0.26 / 0.24 | 0.59 / 0.50 / 0.44 / 0.40 / 0.38 | 0.34 | 0.071 | 0.011 | 8.6 | 26 of 39 |
| open-home-strangers-safe | 0.61 / 0.55 / 0.51 / 0.47 / 0.44 | 0.64 / 0.56 / 0.52 / 0.49 / 0.46 | 0.42 | 0.072 | 0.018 | 4.9 | 49 of 39 |
| open-none-strangers-safe | 0.49 / 0.37 / 0.31 / 0.27 / 0.25 | 0.53 / 0.40 / 0.33 / 0.30 / 0.27 | 0.25 | 0.049 | 0.008 | 6.7 | 49 of 39 |
| open-home-all-safe | 0.51 / 0.41 / 0.38 / 0.35 / 0.33 | 0.55 / 0.45 / 0.42 / 0.38 / 0.38 | 0.33 | 0.063 | 0.014 | 7.6 | 48 of 39 |
| open-none-all-safe | 0.41 / 0.28 / 0.25 / 0.22 / 0.22 | 0.47 / 0.33 / 0.29 / 0.26 / 0.26 | 0.23 | 0.039 | 0.010 | 6.2 | 48 of 39 |
| open-home-sight-safe | 0.69 / 0.65 / 0.61 / 0.61 / 0.60 | 0.72 / 0.66 / 0.63 / 0.63 / 0.62 | 0.59 | 0.038 | 0.042 | 0.3 | 48 of 39 |
| open-none-sight-safe | 0.67 / 0.58 / 0.56 / 0.53 / 0.51 | 0.69 / 0.60 / 0.57 / 0.54 / 0.51 | 0.51 | 0.030 | 0.030 | 1.1 | 48 of 39 |
| open-none-leash-safe | 0.40 / 0.23 / 0.20 / 0.18 / 0.15 | 0.62 / 0.57 / 0.56 / 0.57 / 0.57 | 0.25 | 0.322 | 0.107 | 6.1 | 49 of 39 |
| gone-home-love-safe | 0.47 / 0.40 / 0.38 | 0.54 / 0.51 / 0.49 | 0.45 | 0.052 | 0.015 | 2.0 | 51 of 43 |
| gone-home-love-danger | 0.60 / 0.50 / 0.44 | 0.65 / 0.64 / 0.63 | 0.59 | 0.047 | 0.011 | 0.8 | 25 of 28 |
| gone-home-none-safe | 0.25 / 0.22 / 0.20 | 0.32 / 0.29 / 0.28 | 0.23 | 0.056 | 0.014 | 16.7 | 51 of 43 |
| gone-home-none-danger | 0.26 / 0.20 / 0.18 | 0.31 / 0.28 / 0.27 | 0.23 | 0.050 | 0.012 | 16.6 | 15 of 23 |
| gone-home-strangers-safe | 0.33 / 0.29 / 0.26 | 0.39 / 0.35 / 0.33 | 0.27 | 0.073 | 0.012 | 12.7 | 52 of 44 |
| wells-love | 0.40 | 0.49 | 0.39 | 0.098 | 0.026 | 0.7 | 46 of 39 |
| wells-none | 0.25 | 0.40 | 0.28 | 0.119 | 0.016 | 1.1 | 46 of 39 |
| wells-strangers | 0.30 | 0.42 | 0.29 | 0.130 | 0.019 | 1.1 | 46 of 39 |
| luck-1 | 0.70 / 0.64 / 0.61 / 0.59 / 0.58 | 0.72 / 0.67 / 0.64 / 0.61 / 0.60 | 0.57 | 0.045 | 0.030 | 0.5 | 48 of 39 |
| luck-2 | 0.70 / 0.64 / 0.61 / 0.59 / 0.57 | 0.72 / 0.66 / 0.63 / 0.61 / 0.59 | 0.56 | 0.044 | 0.033 | 0.8 | 48 of 39 |

By chance, beyond it and near the closest are over the years the tests read.

## 4. Wells: who reached one in the first ten days

| future | people who did, a valley | pairs | at the same one within 30 minutes |
|---|---|---|---|
| wells-love | 14.7 | 4038 | 50 (0.012) |
| wells-none | 23.1 | 9471 | 85 (0.009) |
| wells-strangers | 20.8 | 7995 | 75 (0.009) |

## 5. Gives, couples, blows (a village-year)

| future | gives of food | couples’ longest run, days | days of shared care | blows between those 14 or older | threes in line (coin, totals) | lasting (coin, totals) |
|---|---|---|---|---|---|---|
| open-none-love-safe | 69 | 6.2 | 0.0 | 1351 | 0.98 (0.75, 0.99) | 0.95 (0.50, 0.94) |
| open-none-love-danger | 86 | 6.1 | 0.1 | 1107 | 0.98 (0.75, 0.99) | 0.94 (0.50, 0.94) |
| open-none-none-safe | 108 | 6.7 | 0.0 | 927 | 0.97 (0.75, 0.99) | 0.91 (0.50, 0.90) |
| open-none-none-danger | 84 | 4.9 | 0.0 | 871 | 0.98 (0.75, 0.99) | 0.92 (0.50, 0.92) |
| open-many-love-safe | 58 | 4.3 | 0.0 | 510 | 0.98 (0.75, 0.99) | 0.94 (0.50, 0.94) |
| open-many-love-danger | 39 | 3.8 | 0.1 | 413 | 0.98 (0.75, 0.99) | 0.94 (0.50, 0.94) |
| open-many-none-safe | 39 | 2.4 | 0.0 | 278 | 0.97 (0.75, 0.98) | 0.91 (0.50, 0.91) |
| open-many-none-danger | 29 | 2.3 | 0.0 | 205 | 0.98 (0.75, 0.99) | 0.92 (0.50, 0.92) |
| open-home-love-safe | 68 | 3.3 | 0.0 | 773 | 0.98 (0.75, 0.99) | 0.94 (0.50, 0.94) |
| open-home-love-danger | 55 | 3.5 | 0.0 | 708 | 0.98 (0.75, 0.99) | 0.95 (0.50, 0.94) |
| open-home-none-safe | 74 | 3.6 | 0.0 | 585 | 0.98 (0.75, 0.99) | 0.92 (0.50, 0.92) |
| open-home-none-danger | 56 | 2.9 | 0.0 | 480 | 0.98 (0.75, 0.99) | 0.90 (0.50, 0.91) |
| open-home-strangers-safe | 134 | 8.5 | 0.0 | 1927 | 0.99 (0.75, 0.99) | 0.94 (0.50, 0.95) |
| open-none-strangers-safe | 128 | 17.2 | 0.2 | 2598 | 0.98 (0.75, 0.99) | 0.94 (0.50, 0.93) |
| open-home-all-safe | 91 | 3.1 | 0.0 | 579 | 0.98 (0.75, 0.99) | 0.91 (0.50, 0.91) |
| open-none-all-safe | 106 | 5.4 | 0.0 | 869 | 0.97 (0.75, 0.98) | 0.90 (0.50, 0.89) |
| open-home-sight-safe | 58 | 3.1 | 0.2 | 854 | 0.99 (0.75, 0.99) | 0.95 (0.50, 0.95) |
| open-none-sight-safe | 87 | 7.4 | 0.1 | 1261 | 0.98 (0.75, 0.99) | 0.95 (0.50, 0.95) |
| open-none-leash-safe | 369 | 7.6 | 0.7 | 2037 | 0.96 (0.75, 0.98) | 0.85 (0.50, 0.84) |
| gone-home-love-safe | 45 | 2.6 | 0.0 | 674 | 0.98 (0.75, 1.00) | 0.95 (0.50, 0.95) |
| gone-home-love-danger | 26 | 1.7 | 0.0 | 550 | 0.99 (0.75, 0.99) | 0.95 (0.50, 0.95) |
| gone-home-none-safe | 29 | 1.9 | 0.0 | 223 | 0.94 (0.75, 0.97) | 0.90 (0.50, 0.86) |
| gone-home-none-danger | 11 | 0.5 | 0.0 | 111 | 0.98 (0.75, 0.97) | 0.76 (0.50, 0.80) |
| gone-home-strangers-safe | 53 | 6.1 | 0.0 | 1062 | 0.98 (0.75, 0.99) | 0.94 (0.50, 0.95) |
| wells-love | 48 | 0.5 | 0.0 | 583 | 0.98 (0.75, 0.99) | 0.92 (0.50, 0.86) |
| wells-none | 72 | 1.1 | 0.0 | 601 | 0.98 (0.75, 0.99) | 0.92 (0.50, 0.91) |
| wells-strangers | 88 | 3.5 | 0.0 | 1102 | 0.99 (0.75, 0.99) | 0.90 (0.50, 0.93) |
| luck-1 | 58 | 3.9 | 0.0 | 762 | 0.99 (0.75, 0.99) | 0.95 (0.50, 0.94) |
| luck-2 | 58 | 3.2 | 0.0 | 758 | 0.98 (0.75, 0.99) | 0.94 (0.50, 0.94) |

## 6. Learning by watching: the raising with it, less the raising without (an estimate, not a test)

32 valleys, the last six years of 25; people of 6 or older.

| | with | without | difference ± standard error | p, alone |
|---|---|---|---|---|
| alive at the end | 45.2 | 44.6 | 0.6 ± 0.6 | 0.3160 |
| kcal a day a person gets by its own acts | 2777 | 2773 | 3 ± 57 | 0.9529 |
| the net’s share of food, % | 7.7 | 6.6 | 1.1 ± 0.9 | 0.2369 |
| the net’s share of water, % | 6.8 | 6.8 | 0.0 ± 0.8 | 0.9664 |
| births a year | 1.05 | 1.04 | 0.01 ± 0.05 | 1.0000 |
| deaths a year | 0.16 | 0.15 | 0.02 ± 0.03 | 0.7423 |

## 7. The supports, pulled one at a time (estimates)

8 valleys, 4 years, everyone still brought home at dusk. Growth is births less deaths a village-year. The hole a support leaves is the share of it a village cannot do without: the least at which births keep up with deaths.

| support | the net gives | alive at the end, of those there | births a year | deaths a year | growth ± standard error | what they died of |
|---|---|---|---|---|---|---|
| all of them | 100% | 49.4 of 46.9 | 0.81 | 0.19 | 0.63 ± 0.09 | old age 4, heat 1, poison 1 |
| food | 75% | 43.4 of 46.9 | 0.91 | 1.78 | -0.88 ± 0.41 | hunger 52, old age 4, heat 1 |
| food | 50% | 41.8 of 46.9 | 0.78 | 2.06 | -1.28 ± 0.45 | hunger 59, old age 4, poison 2, heat 1 |
| food | 25% | 40.1 of 46.9 | 0.84 | 2.53 | -1.69 ± 0.46 | hunger 77, old age 4 |
| food | 0% | 39.8 of 46.9 | 0.88 | 2.66 | -1.78 ± 0.49 | hunger 78, old age 4, poison 3 |
| water | 75% | 40.0 of 46.9 | 0.75 | 2.47 | -1.72 ± 0.40 | thirst 74, old age 4, poison 1 |
| water | 50% | 37.6 of 46.9 | 0.91 | 3.22 | -2.31 ± 0.37 | thirst 99, old age 4 |
| water | 25% | 36.6 of 46.9 | 0.84 | 3.41 | -2.56 ± 0.40 | thirst 104, old age 4, poison 1 |
| water | 0% | 35.5 of 46.9 | 0.88 | 3.72 | -2.84 ± 0.43 | thirst 115, old age 4 |
| warmth | 75% | 44.9 of 46.9 | 0.84 | 1.34 | -0.50 ± 0.09 | cold 36, old age 4, heat 2, poison 1 |
| warmth | 50% | 42.9 of 46.9 | 0.81 | 1.81 | -1.00 ± 0.25 | cold 50, old age 4, heat 2, poison 2 |
| warmth | 25% | 41.0 of 46.9 | 0.81 | 2.28 | -1.47 ± 0.32 | cold 65, old age 4, heat 2, poison 2 |
| warmth | 0% | 40.5 of 46.9 | 0.75 | 2.34 | -1.59 ± 0.45 | cold 67, old age 4, heat 2, poison 2 |
| healing | 75% | 48.1 of 46.9 | 0.84 | 0.53 | 0.31 ± 0.18 | infection 10, old age 4, heat 1, poison 1 |
| healing | 50% | 45.3 of 46.9 | 0.78 | 1.19 | -0.41 ± 0.24 | infection 19, blows 12, old age 4, lightning 2 |
| healing | 25% | 40.8 of 46.9 | 0.69 | 2.22 | -1.53 ± 0.47 | blows 57, infection 10, old age 3, poison 1 |
| healing | 0% | 32.4 of 46.9 | 0.66 | 4.28 | -3.63 ± 0.65 | blows 109, animals 19, infection 5, old age 4 |
| poison | 75% | 49.3 of 46.9 | 0.81 | 0.22 | 0.59 ± 0.09 | old age 4, poison 2, heat 1 |
| poison | 50% | 49.3 of 46.9 | 0.81 | 0.22 | 0.59 ± 0.09 | old age 4, poison 2, heat 1 |
| poison | 25% | 48.8 of 46.9 | 0.78 | 0.31 | 0.47 ± 0.10 | poison 5, old age 4, heat 1 |
| poison | 0% | 49.1 of 46.9 | 0.78 | 0.22 | 0.56 ± 0.09 | old age 4, poison 2, heat 1 |
| safety | 75% | 44.4 of 46.9 | 0.72 | 1.34 | -0.63 ± 0.56 | animals 37, old age 4, heat 1, poison 1 |
| safety | 50% | 45.4 of 46.9 | 0.84 | 1.22 | -0.38 ± 0.46 | animals 35, old age 4 |
| safety | 25% | 38.9 of 46.9 | 0.78 | 2.78 | -2.00 ± 0.68 | animals 84, old age 4, poison 1 |
| safety | 0% | 38.1 of 46.9 | 0.78 | 2.97 | -2.19 ± 0.75 | animals 90, old age 4, poison 1 |
