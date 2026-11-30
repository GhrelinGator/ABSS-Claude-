# Thirst in the warmth: outputs of the diagnosis (side work 4, 2026-11-30)

A diagnosis, not an experiment: nothing was predicted, no threshold is tested, and nothing in `src/` changed. The reading is in `docs/DESIGN.md` §4.18, the log in `docs/TUNING_LOG.md` T-026, the decision in `docs/DECISIONS.md` D-073.

- **Run at:** `main` at `37087b8` with the two scripts as committed beside this file; 100 founders in a 3 km disc, 48 days. Each run takes about 20 seconds.
- **Files** (each the script's output, unedited):

| File | Command |
|---|---|
| `thirst-hadza-12.txt` | `node experiments/P3-viability/thirst.ts 100 48 12 --hadza` |
| `thirst-hadza-17.txt` | `node experiments/P3-viability/thirst.ts 100 48 17 --hadza` |
| `thirst-hadza-18.txt` | `node experiments/P3-viability/thirst.ts 100 48 18 --hadza` |
| `thirst-temperate-12.txt` | `node experiments/P3-viability/thirst.ts 100 48 12` (default temperatures) |
| `thirst-temperate-17.txt` | `node experiments/P3-viability/thirst.ts 100 48 17` |
| `thirst-blank-hadza-12.txt` | `node experiments/P3-viability/thirst.ts 100 48 12 --hadza --blank` (minds that never learn) |
| `choice-hadza-12.txt` | `node experiments/P3-viability/thirst-choice.ts 100 48 12 --hadza` |
| `choice-hadza-17.txt` | `node experiments/P3-viability/thirst-choice.ts 100 48 17 --hadza` |

- **Checks on the scripts themselves:** `thirst-choice.ts` wraps the mind's predictor and must not change the run: its deaths match `thirst.ts`'s on both seeds (37 and 27 of dehydration). Its replayed chances of a drink match the drinks the run began (for example 16 begun against 16.2 expected for seed 17's living). Seed 12's dehydration deaths in the Hadza's temperatures (37) are close to 3.7e's 38 on that seed; the difference is D-071's adaptive thermogenesis, merged after 3.7e.
- **In the by-day table**, each row gives: founder-days; water a founder-day lost / taken in with food / drunk (kg); sweat as a share of its most; deaths of dehydration; mean hunger, thirst and cold; time spent eating; the most eating is learned to lower the cold drive (the mean of each founder's best key); kcal eaten; kg eaten a founder-day of each plant (grass, tuber, berry, nut, greens, bitter root, nightshade, reed) and meat; and the water share of the food eaten.
