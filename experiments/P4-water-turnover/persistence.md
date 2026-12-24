# 4.4e's measures before and after T-036 (side work 20, 2026-12-23)

`experiments/P4-persistence/persist.ts` condition A (the ordinary pipeline), seeds 11–18, 100 founders in a 3 km disc, 240 days (five compressed years), the Hadza's temperatures; `analyse.ts` on each set. **Before** is `main` at 750d314 (after 4.4d, whose two new dials redrew every founder after the first, so this is also the fresh baseline 4.4f asked for); **after** is this branch, where breath scales with the whole metabolic rate, shivering included (T-036). The full outputs are `analysis-before.md` and `analysis-after.md`; each run's line is in `logs/`.

| | Before | After |
|---|---|---|
| alive at day 48 / 96 / 240 | **119** / 36 / 12 | **103** / 33 / 9 |
| ... by seed at day 48 | 26, 7, 14, 11, 21, 15, 12, 13 | 20, 6, 15, 15, 13, 10, 13, 11 |
| women / men alive at day 48 | 97 / 22 | 86 / 17 |
| year 1: deaths a person-year | 1.33 | 1.40 |
| year 1: starvation | 391 (0.76) | 390 (0.79) |
| year 1: **dehydration** | **129 (0.25)** | **159 (0.32)** |
| year 1: animals | 102 (0.20) | 97 (0.20) |
| dehydration, all five years | 154 | 185 |
| founders' kcal spent a day, days 1–10 (median): women / men | 2,475 / 3,145 | 2,591 / 3,233 |
| conceptions / births | 4 / 1 | 5 / 2 |
| fertile woman-hours with a fertile man within 600 m, year 2 | 1.1% | 0.2% |

Against 4.4e's numbers (`experiments/P4-persistence/results.md`: 105 alive at day 48, 13 at day 240, 116 dead of thirst in year 1), the redrawn founders of `main` live a little longer (119) and die of thirst a little more (129).

**What the fix did.** Founders breathe out about 0.1–0.13 kg more water a day (men 0.26 → 0.39, women 0.21 → 0.31 in days 1–10, `logs/water-*.json`) and lose a few more watts on cold nights, so they shiver a little more (men 999 → 1,060 kcal a day). Deaths of dehydration rise from 154 to 185 (more on 6 of 8 seeds), and 16 fewer founders are alive at day 48 (fewer on 5 of 8). Seeds diverge chaotically after the first changed tick, so differences of a few on one seed mean little; the direction is the one an added loss predicts. Nothing else in 4.4e's picture moves: starvation still kills most in year 1, women still outlast men, and after year 1 no fertile man is near a fertile woman.

**For 4.4f:** `analysis-after.md` is the baseline as `main` stands after this merges. Re-run A only if `main` changes again before Q23's answer is built.
