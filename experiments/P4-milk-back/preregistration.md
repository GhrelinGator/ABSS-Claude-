# 4.6e: milk that has stopped comes back to suckling — preregistration

Written 2026-12-29 (about 3:40 am US Central), before any run of the scripts here. T-056, `DESIGN.md` §3.13.5, D-158. A mechanism in bodies, told and not asked (D-034); nothing in minds changes.

**What changed.** A body that has delivered at term records the milk asked of it at `nurse`; while its breast makes under 0.01 kg a day, priming follows the suckling (the milk asked a day ÷ 0.78 kg, at most 1) with a 42-day time constant, and at 0.212 (10 days of a nursing infant's suckling, the relactation cohorts' mean) the breast starts again at 0.02 kg a day; from there §3.13's rule (1.5 × what is taken) carries it. `reproductionSystem({ relactation: false })` is `main` before 4.6e, exactly.

**Arms.** `built`: `main` with T-056. `off`: `relactation: false`. Both arms hold from the first tick.

## Founders (`founders.ts`)

Fresh seeds **1107–1122**, throws 0, 1 and 2 (D-126: every die but the land's and the weather's thrown again once founders are placed), 100 founders, 48 days, the Hadza's temperatures: 96 runs.

- **F1.** No founder has delivered at the start, so only a woman who delivers in the run and whose milk then stops can be primed, and the babies founders bear die within days (4.4i). **Relactations: none in at least 46 of 48 `built` runs.**
- **F2.** In every `built` run with no relactation, the living at day 48, their positions and the deaths by cause equal `off`'s exactly (the new columns change no number anything else reads).
- **F3.** Alive at day 48, summed over throws, within chance (sign-flip test over the 16 seeds, two-sided p > 0.05), as are deaths of each cause.

## Villages (`villages.ts`)

Fresh valleys **1099–1106**, raised as the ladder raises them (E0's script; everyone shown their first drinks and meals; brought home every night for five years, then three nights in four; `love: 'built'`), 25 years in each arm, then four years each of `whole`, `food-0`, `water-0` and `fed-0` (food and water both gone), everyone still brought home three nights in four. On GitHub's machines (D-140), read by the next run as 4.6e-read.

Measured in each phase: births, deaths by cause and by age in model years (a model year is 48 real days), growth (births less deaths a village-year), relactations, and for each breast that starts again: the woman's age, days since she last delivered, whether a child of hers under 5 model years (still of suckling age: suckling is offered under 2.5 body years, 4.17 model years) is alive, and the most milk a day she makes and the milk taken from her in the 30 days after.

- **V1.** Babies lie against their mothers and others and suckle at whoever they lie against much of the day (the milk pilot, `experiments/P4-ladder/results.md`), and villages hold many women who have delivered. **Relactations happen: at least one in the raising of every valley, at least 50 over the eight raisings.**
- **V2.** **Of the breasts that start again, at least half reach 0.1 kg a day within 30 days** (the baby who primed them goes on suckling and takes what comes).
- **V3.** **Deaths under 5 model years over `food-0`, `water-0` and `fed-0`, summed over valleys, are 10–50% fewer with `built` than with `off`.** (Drawing babies only to someone with milk cut them by two thirds in the pilot; coming back takes ten days, so less.)
- **V4.** **Growth is higher with `built` in at least two of `food-0`, `water-0` and `fed-0`**, and `whole` is within one throw's 0.5 of `off`.

**Reading.** The raising differs between arms from the first relactation, so the rungs start from other villages; one throw a valley tells rungs about 0.5 apart. A gain is classified by link (milk made and taken, deaths of babies by cause), not by the count alive (D-107). Nothing is tuned on these results: if babies still starve, the numbers stay the sources' (T4).

**Then** the ladder from `main` (`node scripts/compute.ts send ladder experiments/P4-ladder/run.json`).
