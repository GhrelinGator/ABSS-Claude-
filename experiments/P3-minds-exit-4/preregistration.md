# Preregistration: P3-minds-exit-4, Phase 3's four checks and the viability check after 3.7e

- **Date written:** 2026-11-30, US Central, after midnight, before any run of founders in the new setting on the seeds below.
- **Commit:** the commit that adds this file (with `run.ts` and `analyze.ts`); the results name the commit they ran.
- **Author/model:** Opus 5.5, unattended run, milestone 3.7e (an [F] milestone on Opus, D-034).
- **What changed since `experiments/P3-minds-exit-3/` (3.7d, D-067), and is named here as the reason for running again:** milestone 3.7e (`DESIGN.md` §4.17, D-066, T-021): **the cold eased.** Founders' runs take the Hadza's temperatures (`config.climate.temperature` = `LAKE_EYASI_TEMPERATURE`: yearly mean 21.2 °C, seasons ±1.7 °C, days ±5.9 °C; CRU TS 3.1 for the Lake Eyasi cell) instead of the default 12, ±9 and ±5. Nothing else changed: the minds, bodies, acts and every other part of the world are 3.7d's, and a run without the setting is 3.7d's run.
- **What was seen before writing it:** 3.7d's results on these seeds in the default temperatures (`experiments/P3-minds-exit-3/results.md`: 9 of 800 alive at day 48; checks 3a and 4 pass, 1, 2 and 3b fail). With this code: the unit test of the setting; the world without founders in both settings for 10 compressed years on development seeds 7 and 8 (`experiments/P3-cold-eased-world/description.txt`, `DESIGN.md` §4.17.4: the world holds, drier and burning more); and a smoke run of `run.ts` on development seed 7 (20 founders, 3 days, `learn` and `temperate`: 20 and 18 of 20 alive; spent about 3,470 against 4,790 kcal a founder-day; shivering 37% against 63% of the most). Seeds 11–18 have never been run in the new setting.

## Question
After 3.7e, do Phase 3's minds pass the four checks `ROADMAP.md` sets, and do founders pass the single-generation viability check (D-060)? And, as a description: what do the Hadza's temperatures change, against the same minds in the default temperatures? None of this is a social outcome.

## Conditions
As `experiments/P3-minds-exit-3/preregistration.md` (100 founders, 3 km disc, spring equinox, the full map), **all in the Hadza's temperatures**: `learn`, `blank`, `gut0`, `bias0`, `bias1` for 40 days, and `learn` for **48 days** for the viability check. 3.7d's `touch0` is dropped. Added: **`temperate`** for 48 days, the null model of 3.7e: `learn` without the temperature setting, everything else identical, which is 3.7d's `learn`. It is a description only: no threshold or check rests on it.

## Detectors and thresholds
**Checks 1–4: word for word as in `experiments/P3-minds-exit/preregistration.md`**, with the same thresholds, windows and statistics (the analysis script is a copy with its four checks unchanged).

**Viability (D-060, unchanged):** on each seed, (a) at least half of the founders alive at the end of day 48, and (b) women fertile (fertility factor above 0) on at least half of the living women's days. **Pass:** both on at least 5 of 8 seeds. Read from the `learn` runs of 48 days only.

**Descriptions of 3.7e (no thresholds):** `learn` against `temperate` at 48 days: the living at days 20, 30 and 48; deaths by cause (starvation, hypothermia, hyperthermia, animals, poisoning, other); kcal eaten and spent a founder-day; the mean share of the most shivering over living founder-ticks; decisions per awake agent-tick.

## Positive controls
- **`temperate` must reproduce 3.7d's `learn` exactly** at 48 days on every seed (`experiments/P3-minds-exit-3/results.md`: 9 of 800 alive at day 48; starvation 410, hypothermia 252, animals 72, poisoning 37, dehydration 12, shock 7, infection 1). If it does not, something besides the setting changed, and the results are not read until it is found.
- `bias0` must posit no node (as before).

## Predictions (written before running)
- **Check 1:** fail, as in 3.7c and 3.7d (learners start well on day 1, so their rise over the baseline is small); low confidence, since the setting changes what both learners and the baseline spend.
- **Check 2:** fail. Founders still starve, and starving bodies are not picky (D-056).
- **Check 3:** (a) pass; (b) fail.
- **Check 4:** pass, with a base rate between 20% and 80%.
- **Viability:** **fail on every seed, with under 25% of founders alive at day 48** (pooled). The cold's direct deaths go, but in the smoke run bodies still spent about 3,500 kcal a founder-day against some 1,300 eaten in 3.7d: naked bodies still shiver on 13–16 °C nights, and nothing about eating changed. Starvation stays the first cause of death.
- **Description:** against `temperate`, hypothermia deaths fall to at most a quarter of `temperate`'s, energy spent a founder-day falls by at least 15%, and more founders are alive at day 48.

If viability fails, the owner has decided what follows (D-066): Phase 3 exits with its failed checks as known limits, as Phase 1 exited with fire, and Phase 4 begins, which needs Q11 answered first.

## Runs
Seeds 11–18: `node experiments/P3-minds-exit-4/run.ts <condition> <seed> > experiments/P3-minds-exit-4/results/<condition>-<seed>.json` for the five 40-day conditions (40 runs), and `... run.ts <learn|temperate> <seed> 100 48 > experiments/P3-minds-exit-4/results-48/<condition>-<seed>.json` (16 runs).

## Analysis plan
`node experiments/P3-minds-exit-4/analyze.ts` prints every statistic of checks 1–4 with its threshold (unchanged from 3.7b), the viability table and verdict, and the 3.7e descriptions. Effect sizes per seed and their spread are reported for every check.
