# Preregistration: P3-minds-exit-3, Phase 3's four checks and the viability check after 3.7d

- **Date written:** 2026-11-30, US Central night, before any run of this code on the seeds below.
- **Commit:** the commit that adds this file (with `run.ts` and `analyze.ts`); the results name the commit they ran.
- **Author/model:** Opus 5.5, unattended run, milestone 3.7d (an [F] milestone on Opus, D-034).
- **What changed since `experiments/P3-minds-exit-2/` (3.7c, D-063), and is named here as the reason for running again:** milestone 3.7d (`DESIGN.md` §4.16, D-064, T-020): **a mind feels what it holds.** Touch reports each held thing's class as sight would class it; what was held as an act began is recorded; learning and valuing add the touch cue as context and the compound of touch and the thing acted on as a thing. Nothing else in the simulation changed: the genome, the world, the bodies and the acts' physics are 3.7c's.
- **What was seen before writing it:** 3.7c's results on these same seeds with the code before 3.7d (`experiments/P3-minds-exit-2/results.md`: 6 of 800 alive at day 48; checks 3a and 4 pass, 1, 2 and 3b fail). With this code: the unit tests (`tests/unit/touch.test.ts`); `bench/acts.ts` (500 founders, seed 1, 2 days: decisions per awake agent-tick 0.320 against `main`'s 0.319); and a smoke run of `run.ts` on development seed 7 (20 founders, 3 days, `learn` and `touch0`: 18 of 20 alive in both).

## Question
After 3.7d, do Phase 3's minds pass the four checks `ROADMAP.md` sets, and do founders pass the single-generation viability check (D-060)? And, as a description: what does feeling what is held change, against the same minds with touch left out? None of this is a social outcome.

## Conditions
As `experiments/P3-minds-exit-2/preregistration.md` (100 founders, 3 km disc, spring equinox, the full map): `learn`, `blank`, `gut0`, `bias0`, `bias1` for 40 days, and `learn` for **48 days** for the viability check. 3.7c's descriptive conditions (`need0`, `rest0`, `q14off`) are dropped. Added: **`touch0`** for 48 days, the null model of 3.7d: the mind built with `createMemory(sim, { touch: false })` (`DESIGN.md` §4.16.5), everything else identical. It is a description only: no threshold or check rests on it.

## Detectors and thresholds
**Checks 1–4: word for word as in `experiments/P3-minds-exit/preregistration.md`**, with the same thresholds, windows and statistics (the analysis script is a copy with its four checks unchanged).

**Viability (D-060, unchanged):** on each seed, (a) at least half of the founders alive at the end of day 48, and (b) women fertile (fertility factor above 0) on at least half of the living women's days. **Pass:** both on at least 5 of 8 seeds. Read from the `learn` runs of 48 days only.

**Descriptions of 3.7d (no thresholds):** `learn` against `touch0` at 48 days: the living at days 20, 30 and 48; deaths by cause; kcal eaten a founder-day; the share of awake founder-ticks with wood at least 0.5 m long in hand, in days 1–5 and days 16–20 (does holding a digging-length stick rise with experience?); and the share of dug kg dug with a stick by days 5, 20 and 48.

## Positive controls
As in 3.7c: `bias0` must posit no node. `run.ts` is 3.7c's with `touch0` and the stick descriptions added; a smoke run (seed 7, 20 founders, 3 days) of `learn` and `touch0` ran before this file.

## Predictions (written before running)
- **Check 1:** fail, as in 3.7c (learners start well on day 1, so their rise over the baseline is small).
- **Check 2:** fail. Founders still starve, and starving bodies are not picky (D-056).
- **Check 3:** (a) pass; (b) fail.
- **Check 4:** pass, with a base rate between 20% and 80%.
- **Viability:** fail on every seed, with under 5% of founders alive at day 48. A mind that feels what it holds can learn that digging with a stick in hand pays and dig more while it holds one, but with one step of lookahead it does not value fetching or keeping a stick (`DESIGN.md` §4.16.4), and the energy gap in 3.7c was about 2,800 kcal a day.
- **Description:** against `touch0`, the living at day 48 within 10 of 800, and the share of dug kg dug with a stick within 10 percentage points; the share of awake time with a stick in hand not rising from days 1–5 to days 16–20 by more than 5 points beyond `touch0`'s change.
If viability fails, the owner has decided what follows (D-066): milestone 3.7e, ease the cold, measured again with these checks.

## Runs
Seeds 11–18: `node experiments/P3-minds-exit-3/run.ts <condition> <seed> > experiments/P3-minds-exit-3/results/<condition>-<seed>.json` for the five 40-day conditions (40 runs), and `... run.ts <learn|touch0> <seed> 100 48 > experiments/P3-minds-exit-3/results-48/<condition>-<seed>.json` (16 runs).

## Analysis plan
`node experiments/P3-minds-exit-3/analyze.ts` prints every statistic of checks 1–4 with its threshold (unchanged from 3.7b), the viability table and verdict, and the 3.7d descriptions. Effect sizes per seed and their spread are reported for every check.
