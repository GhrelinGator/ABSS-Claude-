# Preregistration: P4-founder-fat, founders' fat across its measured spread (milestone 4.4g, 2026-12-24)

Written before any run with the spread on. The change is `DESIGN.md` §4.9.6's "Fat across its measured spread", the owner's backup in his answer to Q23 (D-106), logged as T-040: each founder's fat share drawn about the Hadza's measured mean for its sex within the nearer measured extreme (Pontzer et al. 2012, Table 1: men 13.5 ± 4.2%, women 20.9 ± 4.6%), lean mass unchanged, so the mean does not move. Nothing social is measured or claimed. **A null or worse result is reported as it comes, the spread's numbers are not moved afterwards, and nothing more is tuned: Q24 goes to the owner** (D-106, D-107).

## Arms

Seeds 11–18, 100 founders in a 3 km disc, the Hadza's temperatures (D-068), as 4.4e's condition A (`experiments/P4-persistence/persist.ts`, 240 days).
- **on:** `main` with the spread (`config.founders.fatSpread` left out).
- **off:** the same pipeline with `fatSpread: false` (`ABSS_FAT_SPREAD=off`): every founder of a sex at the fixed fat, as before 4.4g. Places, sexes, ages and genomes are drawn as before, so the arms have **the same founders except for their fat** (checked by `compare.ts`). This is the null model, and it is `main` before 4.4g: its runs must match 4.4f's on arm (`experiments/P4-need-learning/logs/persist-on-*.txt`, `analysis-on.md`) line for line, a check of the claim that the spread changes nothing else.

## Measures and predictions

1. **Founders alive at the end of day 48.** **"The spread helps founders through the first year"** if on ≥ 1.2 × off pooled over the eight seeds *and* on > off in at least 6 of 8 seeds (4.4f's rule). **Predicted: not met;** on within 1.0–1.2 × off pooled. Reason: about the mean, as many founders start leaner as fatter; women (24% alive at day 48) sit near the middle of whatever curve links fat to outlasting the first weeks, so their gains and losses roughly cancel; men (5% alive) sit low on it, so their fattest third gains, but with 1.8 kg of spread against 3,100 kcal a day even a man at 10.7 kg holds about as many days of spending as a woman at the mean.
2. **Eaten ÷ spent by ten-day windows** (days 1–10, 11–20, 21–30, 31–40, 41–48; Σ kcal eaten ÷ Σ kcal spent over the founder-days of founders alive that day, seeds pooled). **Predicted:** on − off within ±0.03 in each of days 1–10 and 11–20, and within ±0.10 later. Fat changes no act's outcome; hunger reads fat (half of it is fat's depletion, §4.9), so leaner founders are hungrier and fatter ones less so, which should roughly cancel in the pooled ratio.
3. **Daughters a woman leaves** (4.4e's ½ × survival from birth to 18 × woman-years from 18 × births a woman-year, over five compressed years, `analyse.ts`). **Predicted: fewer than one in both arms** (0 or near it): no newborn of a real run has lived, and the spread touches only founders.
4. **Newborns of scripted births alive at 24 days** (`experiments/P4-birth-dispositions/rearing.ts`, seeds 11–18, every woman of 19–35 placed late in pregnancy, both of 4.4d's dispositions on; `--no-fat-spread` for off). **Predicted: at most 1 of about 394 in either arm**: the limit is how near mothers stay (4.4d), not what they carry.
5. **Within the on arm, alive at day 48 by thirds of founding fat within each sex** (seeds pooled; founding fat read after the first tick). **Predicted:** for women, the fattest third has at least twice the leanest third's share alive at day 48; for men, the fattest third has more alive than the leanest third (too few men live for a ratio). If fat does not separate who outlasts the first weeks within a sex, D-101's reading (sex decides, through the fat carried for the spending) is wrong and is reported as such.

**Check, not a prediction:** founding fat by sex in the on arm (mean, SD, least, most) against §4.9.6 (men about 6.93 ± 1.8 kg within 3.5–10.7, women about 9.06 ± 1.85 within 5.6–13.0, less one tick's spending).

## What follows, fixed now

By D-106's rule (fewer than one daughter a woman), if measure 3 is under one in the on arm, nothing more is tuned for persistence and Q24 (already asked) is what the owner decides next. The spread stays on `main` whatever the result: it is the measured body, not a tune toward survival.

## What is not claimed

Whatever the result, this measures founders' bodies against their own ablation on the same founders. It says nothing about any social outcome, and a population that lasted would only make Phase 4's checks (4.5) testable.
