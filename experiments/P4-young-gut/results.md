# A young body's gut on its own scale (side work 18, T-034, D-096)

2026-12-19, unattended, [O]. A calibration measurement of bodies, not an experiment: nothing social is read or claimed, and no threshold was preregistered beyond T-034's plausibility targets, written before the code. Design: `docs/DESIGN.md` §3.13.2.

**The change.** Under 18, a body's stomach holds 2 kg × *v* and passes on 0.3 kg an hour × *r*, and its full gut is 1,080 kcal × *r*, where *v* = mass ÷ 50 kg (at most 1) and *r* = *v*^0.75; milk suckled is swallowed into the stomach. From 18 every body is as it was.

**How to reproduce.** `node experiments/P4-young-gut/check.ts [days=3] [seed=11]` (about 2 seconds); its output on seed 11 is `check.txt`.

## Part 1: the scale at 4.2a's infants' masses

From the body's own functions, at the masses of the nursed infants of `experiments/P4-infant-clock/energy-0.60.txt`:

| body month | mass kg | stomach most g | passes g/h | most a day kg | 4.2a's milk kg/d | most ÷ milk |
|---|---|---|---|---|---|---|
| 0 | 3.11 | 124 | 37.4 | 0.90 | 0.64 | 1.40 |
| 1 | 3.51 | 140 | 40.9 | 0.98 | 0.65 | 1.51 |
| 3 | 4.32 | 173 | 47.8 | 1.15 | 0.76 | 1.51 |
| 6 | 5.57 | 223 | 57.8 | 1.39 | 0.91 | 1.53 |
| 11 | 7.66 | 306 | 73.5 | 1.76 | 1.03 | 1.71 |
| 12 | 8.01 | 320 | 76.0 | 1.82 | 0.94 | 1.94 |
| 24 | 10.19 | 408 | 91.0 | 2.18 | 0.30 | 7.28 |

- **Target (ii), met:** at every mass the stomach can pass more in a day than those infants took (1.40 times at birth, the least).
- **Target (i), met:** a body of 2.5 kg passes half of a feed of 50 g (20 g a kg) in **47 minutes**; measured for expressed breast milk in newborns of 2.5 kg on average, 47 (16–86) (Van Den Driessche et al. 1999). The exponent 0.75 was taken from allometry before this was computed, not fitted to it; with rates in proportion to mass instead the same half would take 100 minutes, and a body of 3.11 kg could pass at most 0.45 kg a day, less than the 0.64 kg it needs.

## Part 2: suckling from a breast that never runs dry

The real pipeline without minds in the Hadza's temperatures; a young body lying against a woman whose breast is kept at 0.3 kg, suckling through the real act (§5.15.1) either to full whenever its stomach has emptied, or again whenever there is room. Three days.

| body month | mass kg | rule | milk kg a day (seed 11; 12) | feeds a day | mean feed g |
|---|---|---|---|---|---|
| 0 | 3.11 | to full when empty | 0.88; 0.89 | 6.0 | 147; 148 |
| 0 | 3.11 | whenever there is room | 0.96; 0.97 | – | – |
| 6 | 5.57 | to full when empty | 1.39; 1.39 | 4.7 | 297; 298 |
| 6 | 5.57 | whenever there is room | 1.49; 1.50 | – | – |
| 12 | 8.01 | to full when empty | 1.88; 1.88 | 4.0 | 469; 470 |
| 12 | 8.01 | whenever there is room | 1.96; 1.97 | – | – |

Every young body lived the three days. Measured in exclusively breastfed infants of 1–6 months (Kent et al. 2006 and 2013, via Medela's summary, read 2026-12-19): 478–1,356 mL a day, constant over those months; 4–13 feeds a day (means 7.6 to 6.6 at 1–3 months); 54–234 mL a feed (means 106–126 mL at 1–3 months). §3.13's milk: 0.6–1.1 kg a day.

- **Target (iii), met at the newborn's mass:** at 3.11 kg, 0.88 kg a day in 6 feeds of 147 g, within every measured range and §3.13's.
- **Target (iii), missed at heavier masses:** at 5.57 kg the day is at the top of the measured range (1.39 kg, about 1.35 L) and the feeds above the largest measured (297 g against 234 mL); at 8.01 kg the day is above it (1.88 kg) in feeds of 469 g. These are the most a body can take, feeding to full every time its stomach empties; real infants' daily intake stays the same from 1 to 6 months while they nearly double in mass, set by what they need rather than by what their stomachs could hold. In a run, how often a young body suckles is its own choice, driven by hunger, which also reads its fat (§4.9.1), and a breast makes at most 1.5 kg a day (§3.13). **Reported, not tuned:** a feed longer than measured (297 g at 4 g a minute is 74 minutes, against 12–67) points at the stomach's steady passing during a feed, or a stomach a little large for heavier infants; a Fable look can decide (`STATUS.md`, Known risks).

## Part 3: adults as they were

Founders' runs (100 founders, the Hadza's temperatures, the real pipeline) were hashed at the end of every day for 48 days on seeds 11–18, on `main` and on this branch.

| seed | same state hash as `main` |
|---|---|
| 11 | days 1–36; differs from day 37 |
| 12–18 | every day, 1–48 |

- **Target (iv), met.** Seed 11 parts from `main` in the tick a body under 18 first has anything in its stomach or gut (tick 5,322, day 36.96: the newborn of the birth 4.4c's description found on that seed); before that, no one under 18 has eaten, a young body's empty stomach and gut read the same on either scale, and every body of 18 or more is exactly as it was. Seed 13's newborn (4.4c) took nothing, and its run is the same throughout. Seeds 11, 12 and 13 were also checked for 10 days with the code's first commit.

## What was not measured

A young body choosing to suckle by its own hunger in a real run: that needs Q22's answer (newborns who stay beside a body with milk); 4.4b's description is unchanged in kind (every newborn dies within days, for want of a mother nearby), and was not re-run.
