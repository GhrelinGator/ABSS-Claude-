# Preregistration: P4-need-learning, need speeds up learning (milestone 4.4f, 2026-12-24)

Written before any run with the dial on, after the room was measured with `src/` as on `main` (`room.ts`, `logs/room.jsonl`; `DESIGN.md` §4.19.2). The mechanism is `DESIGN.md` §4.19, the owner's answer to Q23 (D-106), logged as T-039. Nothing social is measured or claimed. **A null or worse result is reported as it comes, and `needGain`'s numbers are not moved afterwards** (ROADMAP 4.4f).

## Arms

Seeds 11–18, 100 founders in a 3 km disc, the Hadza's temperatures (D-068), as 4.4e's condition A.
- **on:** the pipeline with `needGain` on the genome (founders' alleles uniform 0–4).
- **off:** the same pipeline and the same genome, so **the same founders**, with `createMemory(sim, { needGain: false })`: every update at *m* = 1. This is the null model. (Appending the dial redraws every founder, as 4.4c's and 4.4d's did, so 4.4e's baseline in `experiments/P4-water-turnover/analysis-after.md` is not the comparison; it is reported beside off as a check only.)

## Measures and predictions

1. **Founders alive at the end of day 48** (`experiments/P4-persistence/persist.ts`, 240 days, read by `analyse.ts`). **"Need helps founders through the first year"** if on ≥ 1.2 × off pooled over the eight seeds *and* on > off in at least 6 of 8 seeds. **Predicted: not met;** on within 0.9–1.1 × off pooled. Reason: on eating acts the lift of the own key's gain is 1.03–1.11 at the founders' usual *m* of 1–3 (§4.19.2), and the chain lacks eating more than learning.
2. **Eaten ÷ spent by ten-day windows** (days 1–10, 11–20, 21–30, 31–40, 41–48; Σ kcal eaten ÷ Σ kcal spent over the founder-days of founders alive that day, seeds pooled). **Predicted:** on − off within ±0.03 in each of days 1–10 and 11–20, and within ±0.10 later (fewer founders, noisier).
3. **Daughters a woman leaves** (4.4e's ½ × survival from birth to 18 × woman-years from 18 × births a woman-year, over five compressed years). **Predicted: fewer than one in both arms** (0 or near it), so **4.4g follows** (D-106's rule, fixed before either was built).
4. **Newborns alive at 24 days** (`experiments/P4-birth-dispositions/rearing.ts`, seeds 11–18, every woman of 19–35 placed late in pregnancy, both of 4.4d's dispositions on), on against off. **Predicted: none in either arm**, as 4.4d found (newborns take 0.03–0.10 kg of milk a day; the limit is the mother's distance, not learning).
5. **Learning itself, days 0–13** (`room.ts`, on and off): the median gain on the eating act's own key, and the signed error on eating keys, (outcome − held prediction) ÷ |outcome| on hunger (positive when the prediction promised more relief than came). **Predicted:** the own key's gain 1.02–1.10 times off's over all eating acts; the median signed error moves by less than 0.05 between arms (§4.19.4: a few percent too hopeful at most).

## What is not claimed

Whatever the result, this measures a mechanism in minds against its ablation on the same founders. It says nothing about any social outcome, and a population that lasted would only make Phase 4's checks (4.5) testable.
