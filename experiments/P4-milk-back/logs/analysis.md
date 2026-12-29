# 4.6e: milk that has stopped comes back to suckling

Written by `analyse.ts` from `out-founders/` and `out/`. Read `preregistration.md` first.

## Founders

Seeds 1107–1122, 48 runs an arm (throws 0, 1, 2), 48 days.

- **F1.** Runs with a relactation (`built`): 0 of 48; relactations in all: 0.
- **F2.** Runs with none whose living, positions and deaths by cause equal `off`'s exactly: 48 of 48.
- **F3.** Alive at day 48: 2063 (`built`) against 2063 (`off`), sign-flip p 1.000 over 16 seeds.
- Deaths by cause: starvation 1122 against 1122 (p 1.00); dehydration 813 against 813 (p 1.00); hyperthermia 1 against 1 (p 1.00); hypothermia 128 against 128 (p 1.00); shock 15 against 15 (p 1.00); infection 11 against 11 (p 1.00); old_age 9 against 9 (p 1.00); poisoning 39 against 39 (p 1.00); animal 557 against 557 (p 1.00); blows 45 against 45 (p 1.00).
- Births: 3 against 3.

## Villages

Valleys 1099, 1100, 1101, 1102, 1103, 1104, 1105, 1106, raised 25 years in each arm, then four years a rung. Growth: births less deaths a village-year. A model year is 48 real days; under 5 model years is of suckling age (suckling is offered under 4.17).

- **V1.** Relactations in the raising (`built`): 30, 11, 13, 3, 25, 29, 9, 18 (138 in all); `off` 0.
- **V2.** Of 263 breasts that started again (raising and rungs), 164 reached 0.1 kg a day within 30 days (240 followed 30 days or reaching it); median most a day 0.441 kg; milk taken from them in those days 1485.5 kg in all. With a child of her own under 5 alive: 129; median 224 days since she last delivered; ages 21–51 model years.
- **V3.** Deaths under 5 model years over food-0, water-0 and fed-0: 72 (`built`) against 52 (`off`), 38% more.
- Births in those three rungs: 115 against 87; under-5 dead a birth 0.63 against 0.60. By valley (built − off births in `whole`): +1, +0, −1, +2, +3, −3, +0, +3.
- Under-5 dead by real days of life (0–47, 48–95, 96–143, 144–191, 192–239): `built` 22, 17, 6, 22, 5; `off` 14, 12, 7, 16, 3.
- Breasts started again in each rung (`built`; reached 0.1 kg a day; milk taken in 30 days, kg; of a woman with a child of her own under 5 alive): whole 46 (22; 103; 18), food-0 23 (13; 86; 3), water-0 29 (14; 136; 6), fed-0 27 (16; 167; 1).

| phase | `built`: growth (valleys at 0 or more), under 5 dead, relactations | `off` | p (sign-flip, growth) |
|---|---|---|---|
| raising | **+1.11** (8 of 8), 1, 138 | **+1.11** (8 of 8), 1, 0 | 1.000 |
| whole | **+0.91** (8 of 8), 0, 46 | **+0.75** (8 of 8), 0, 0 | 0.523 |
| food-0 | **+0.50** (6 of 8), 14, 23 | **+0.31** (7 of 8), 12, 0 | 0.313 |
| water-0 | **−0.03** (5 of 8), 29, 29 | **+0.00** (5 of 8), 18, 0 | 1.000 |
| fed-0 | **−0.06** (5 of 8), 29, 27 | **−0.03** (5 of 8), 22, 0 | 1.000 |

- food-0, deaths by cause: `built` starvation 14, hyperthermia 1, old_age 7; `off` starvation 13, old_age 7.
- water-0, deaths by cause: `built` dehydration 34, old_age 7; `off` dehydration 21, old_age 7.
- fed-0, deaths by cause: `built` starvation 10, dehydration 21, hyperthermia 1, old_age 7; `off` starvation 14, dehydration 9, old_age 7.

