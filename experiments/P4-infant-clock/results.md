# 4.2a, infancy on its own clock: measurements (2026-11-30)

A calibration of bodies (`DESIGN.md` §3.13.1, T-032, D-086), not an experiment: nothing social is claimed, and nothing here has or needs a null model. The old clock (`config.infancy.clockFactor = 1`) reproduces `main` bit for bit and is the comparison throughout. Every run is bodies only, in mild scripted surroundings, with D-046's scripted feeding (`tests/fixtures/rearing.ts`), which now reads a child's body age.

## 1. A nursed infant's daily energy at its mass, and the factor (`energy.ts`)

Six mothers on each of seeds 1–3 (17 infants), nursed on demand on the forager schedule. Each infant's daily intake (milk and solid food) by body month, against FAO/WHO/UNU 2004 Table 3.2's requirement at the same mass for its sex; one individual SD is 15% of TEE at that mass (Butte et al. 2000b). Only the masses the table covers are compared (from 4.35 kg for girls, 4.58 for boys); the first three body months are below them.

The sweep (`node experiments/P4-infant-clock/energy.ts - 6 1,2,3 --sweep`), the first body year's worst months:

| factor | infancy (compressed years) | worst month above: SDs, ratio | worst month below: SDs, ratio | within ±2 SDs |
|---|---|---|---|---|
| 1.00 (old) | 2.50 | +3.91, 1.47 | +3.11, 1.32 | no |
| 0.80 | 3.13 | +2.66, 1.37 | +1.97, 1.20 | no |
| 0.65 | 3.85 | +2.07, 1.29 | +1.07, 1.11 | no |
| **0.60** | **4.17** | **+1.87, 1.27** | **+0.78, 1.08** | **yes** |
| 0.50 | 5.00 | +1.50, 1.21 | +0.12, 1.01 | yes |
| 0.40 | 6.25 | +1.13, 1.16 | −0.62, 0.94 | yes |
| 0.25 | 10.00 | +0.59, 1.08 | −1.73, 0.84 | yes |
| 0.20 | 12.50 | +0.40, 1.06 | −2.09, 0.81 | no |

T-032's rule (the largest factor at which every month is within two SDs) picks **0.60**. Full tables at both clocks: `energy-0.60.txt`, `energy-1.00.txt`.

At 0.60 every month of the first year is still above FAO's mean (1.08–1.27 times it): the frame curve grows lean mass evenly through the year, where real infants grow fastest early, so the sim's excess rises through the year (+0.8 SDs at body month 3, +1.9 at 10–11). A one-SD rule would have picked about 0.40 (infancy 6.25 compressed years). That choice is listed for a Fable second look.

## 2. What the clock costs

**How long infancy lasts** (pure functions, `tests/unit/infant-clock.test.ts`), compressed years, old → new: solid food begins to be digested 0.3 → 0.5; first steps 0.75 → 1.25; all solid food digested 2.0 → 3.33; weaning (the end of the infant clock) 2.5 → 4.17. From there childhood runs at 1.19 times the calendar until 13; its fastest growth is 0.048 of the adult frame a compressed year (girls, body ages 10–13), below the compressed curve's own adolescent spurt (girls 13–15, 0.085; boys 15–18, 0.073).

**A newborn given only solid food** now dies, on day 23.9, before the 24 days in which it can digest none (before: it outlived that window and grew to about 80% of its curve by half a year). Predicted; the fat lasted longer than the two weeks guessed.

**A mother's daily cost of nursing** (`energy.ts`, body months; the energy of the milk she makes ÷ 0.8):

| | exclusively nursed (body months 1–5) | peak | milk at the peak |
|---|---|---|---|
| old clock | 0.87–1.08 kg a day, 730–910 kcal | 990 kcal (month 10–11) | 1.18 kg |
| new clock | 0.65–0.86 kg a day, 546–720 kcal | 862 kcal (month 11) | 1.03 kg |

Butte & King (2005, §9): 749–807 g a day exclusively nursed. Over a whole lactation, a child now takes 4.17 compressed years of milk instead of 2.5, so the total cost of a child to its mother rises even though the daily cost falls.

**D-046's scripted mothers re-run** (`costs.ts ibi`; `ibi.txt`): eight mothers of 20.

| regime, years | old clock: interval, mothers alive | new clock: interval, mothers alive |
|---|---|---|
| forager, 8 years, seed 1 | 3.07 (15 intervals), 8 of 8 | 3.62 (9), 6 of 8 |
| forager, 16 years, seed 1 | 3.19 (29), 2 of 8 | 3.80 (14), 0 of 8 |
| forager, 16 years, seed 2 | 3.08 (27), 2 of 8 | 4.13 (15), 1 of 8 |
| fed for all they give, 16 years | 1.41 and 1.43, 8 of 8 | the same, to the tick |
| no surplus, 8–16 years | 3.56 / 3.23 (2–4), 0 of 8 | no second birth, 0 of 8 |

The forager mean of §9 is 3.4 years (Kaplan et al. 2000). The forager script gives a mother 300 kcal a day over her own upkeep and nothing for milk, so each child draws on her fat; on the old clock D-046's eight-year runs ended before that showed, and over 16 years six or seven of eight starve at either clock, sooner on the new one. **Fed for all they give, the clock changes nothing**: in this body a nursing mother's fertility reads only her energy balance (the metabolic-load model, §3.13), so a mother whose milk is paid for conceives as soon as before.

**Births per woman over a compressed lifetime** (`costs.ts lifetime`; `lifetime.txt`): eight mothers from 15 (on their curve) to 50, one man of 18, matings every two days, everyone spared old age, their own births only.

| regime | seed | old clock: births per woman; mothers' deaths | new clock |
|---|---|---|---|
| forager | 1 | 3.50; 7 of 8 starved by 26 | 2.63; 8 of 8 starved, 7 of them by 27 |
| forager | 2 | 3.50; 8 of 8 starved by 31 | 2.38; 7 starved and 1 bled to death at a birth, all by 29 |
| fed for all they give | 1, 2 | 16.25, 16.25 | 16.25, 16.25 |
| no surplus | 1, 2 | 1.00; all starved by 23 | 1.00; all starved by 22 |

Replacement for foragers is about 4 births per woman (2.05 ÷ survival to the mean age of childbearing, with survival to 15 of 0.57–0.60, §9). **On the forager script, births per woman fall from 3.5 to 2.4–2.6, below replacement; on the old clock they were already below it,** because the script starves every mother in her twenties. Fed, the clock costs nothing (16 births per woman, far above any forager). So what a woman bears in a lifetime is set by what she eats while nursing far more than by the clock; in real runs that will be decided by acts (who feeds whom, Phase 4), not by a script. This is a result to report, not a number to tune (D-082).

## 3. What did not change

Founders are 18 to 35, so their body age is their age: a founders' run in the real pipeline (40 founders, seed 11, the Hadza's temperatures) has `main`'s state hash on each of three days, and the cross-engine digests are identical. No run on the page or in Phase 3–4's experiments has a child, so none of them changes.
