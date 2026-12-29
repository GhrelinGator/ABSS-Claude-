# 4.6f: what would make people go along? A pilot by script

Written by `analyse.ts` from `out/`. 8 of 8 villages (seeds 1123–1130; the others had no site or fewer than 20 people), 47, 42, 44, 44, 43, 46, 49, 48 people when the gates opened. Read `preregistration.md` first.

## Every future (means over villages; the 5-year ones over years 3 to 5)

| future | company | beyond chance | at home at night | alive at the end | pairs at a well together |
|---|---|---|---|---|---|
| home-built | 0.773 | 0.038 | 0.779 | 49.0 |  |
| none-built | 0.604 | 0.045 | 0.562 | 48.5 |  |
| wells-built | 0.637 | 0.096 | 0.508 | 46.5 | 12 of 643 (0.019) |
| home-along | 0.717 | 0.050 | 0.709 | 48.8 |  |
| none-along | 0.610 | 0.043 | 0.567 | 49.0 |  |
| wells-along | 0.644 | 0.092 | 0.531 | 46.5 | 5 of 710 (0.005) |
| home-reach | 0.762 | 0.040 | 0.757 | 48.6 |  |
| none-reach | 0.582 | 0.050 | 0.537 | 49.1 |  |
| wells-reach | 0.645 | 0.097 | 0.517 | 46.5 | 9 of 682 (0.011) |
| home-soon | 0.761 | 0.033 | 0.768 | 48.8 |  |
| none-soon | 0.574 | 0.034 | 0.580 | 48.5 |  |
| wells-soon | 0.615 | 0.090 | 0.502 | 46.5 | 24 of 1049 (0.021) |
| wells-strangers | 0.554 | 0.143 | 0.335 | 46.5 | 34 of 2898 (0.011) |

## The predictions

| measure | arm − built | valleys | p (sign-flip) |
|---|---|---|---|
| A1. company beyond chance, `along`, over the two needs | +0.005 | 4 up, 4 down | 0.5313 |
| A1. company beyond chance, `reach`, over the two needs | +0.003 | 6 up, 2 down | 0.6641 |
| A1. company beyond chance, `soon`, over the two needs | −0.008 | 3 up, 5 down | 0.3203 |
| A2. pairs at a well together, `along` | −0.014 | 1 up, 5 down | 0.0938 |
| A2. pairs at a well together, `reach` | −0.008 | 2 up, 4 down | 0.2188 |
| A2. pairs at a well together, `soon` | +0.002 | 5 up, 2 down | 0.8125 |
| A2. pairs at a well together, `built` − strangers | +0.008 | 5 up, 2 down | 0.3438 |
| A3. at home at night, `along`, over the two needs | −0.033 | 2 up, 6 down | 0.2734 |
| A3. at home at night, `reach`, over the two needs | −0.024 | 3 up, 5 down | 0.4063 |
| A3. at home at night, `soon`, over the two needs | +0.004 | 4 up, 4 down | 0.8828 |
| company as lived, `along`, over the two needs | −0.025 | 2 up, 6 down | 0.1172 |
| company as lived, `reach`, over the two needs | −0.017 | 3 up, 5 down | 0.2344 |
| company as lived, `soon`, over the two needs | −0.021 | 2 up, 6 down | 0.0938 |

- A4. Alive at the end of the wells year, `along` against `built`: 372 against 372 (+0.0%).
- A4. Alive at the end of the wells year, `reach` against `built`: 372 against 372 (+0.0%).
- A4. Alive at the end of the wells year, `soon` against `built`: 372 against 372 (+0.0%).

## A5, the instrument (summed over villages)

| future | looks | differ from built | raised by the arm | mean drive, built → arm | closest named ≤0.9 / 0.9–10 / 10–61 / 61–150 m, out of sight |
|---|---|---|---|---|---|
| home-along | 4273874 | 0 (largest 0.0e+0) | 41196 (1.0%) | 0.569 → 0.569 | 5938322 / 519601 / 217320 / 72092, 6071431 |
| none-along | 5823377 | 0 (largest 0.0e+0) | 44386 (0.8%) | 0.486 → 0.487 | 7044466 / 501157 / 257700 / 72413, 9592352 |
| wells-along | 789467 | 0 (largest 0.0e+0) | 5724 (0.7%) | 0.531 → 0.531 | 844230 / 47906 / 33417 / 7133, 1431116 |
| home-reach | 4370391 | 0 (largest 0.0e+0) | 544128 (12.5%) | 0.539 → 0.553 | 6273398 / 462189 / 347303 / 69597, 5955933 |
| none-reach | 5763270 | 0 (largest 0.0e+0) | 462751 (8.0%) | 0.483 → 0.490 | 6706334 / 425731 / 273069 / 56380, 9820475 |
| wells-reach | 773186 | 0 (largest 0.0e+0) | 43081 (5.6%) | 0.532 → 0.537 | 830823 / 42678 / 22463 / 9814, 1413174 |
| home-soon | 4316238 | 0 (largest 0.0e+0) | 159334 (3.7%) | 0.505 → 0.511 | 6429247 / 479485 / 249426 / 101055, 5685666 |
| none-soon | 5613139 | 0 (largest 0.0e+0) | 200702 (3.6%) | 0.470 → 0.475 | 6733633 / 393916 / 203472 / 122741, 9377179 |
| wells-soon | 771571 | 0 (largest 0.0e+0) | 21865 (2.8%) | 0.510 → 0.513 | 770238 / 33089 / 28350 / 6473, 1475027 |

Futures whose hash equals `built`'s in every village (the arm never changed a choice): none.
