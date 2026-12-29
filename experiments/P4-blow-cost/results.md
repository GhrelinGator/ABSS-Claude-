# What would make a blow cost the striker? (step 4.6c2) — results

Read 2026-12-28 against `preregistration.md` (committed at `d6df404` before any real run), [F] on Opus (D-034), D-150. The numbers are `logs/analysis.md`'s, made by `analyse.ts` from `out/` (GitHub's machines, `results/blowcost`). **A pilot by script: nothing in `src/` changed, and nothing found here is built** without the owner's answer to Q33. Nothing was tuned (T4): no strength was searched for.

## Checks

- `built` ends in the ladder's `healing-0` hash on all eight valleys (`3bdf3302`, `3df0866a`, `a1518b85`, `71bed404`, `9df08bf2`, `91a86aa7`, `c6dfdc11`, `f4e9f5c6`).
- In every arm of every valley, every choice was recomputed exactly and every act begun was the one drawn (420,000 to 620,000 choices a run; the instrument stops a run otherwise).
- **A defect, found while reading, in the watchers' years.** `cost.ts` and 4.6c's instrument start their years at the tick their sim is made, and `open()` makes the sim before the save's tick is loaded, so every one of their per-year counts fell into the fourth year's bin. Totals are unaffected (every measure above prediction 4 is a total). Prediction 4 named the fourth year; it is read here over the four years together, and, added after, by year among the strikes *begun* (their rows carry their own ticks and are binned rightly by `pilot.ts`). `cost.ts` is left as it ran; `analyse.ts` says so where it reads it. (4.6c summed its bins, so its results are not touched.)

## Against the predictions

Pooled over valleys 1001–1008, one throw each; "holds" is pooled and in at least five of eight valleys.

| # | predicted | found | |
|---|---|---|---|
| 1 | reluctance cuts strikes at persons a person-day ≥ 80% at 0.09, ≥ 40% at 0.045 | 94.3% (8 of 8); 67.1% (8 of 8) | **holds** |
| 2 | deaths by blows at most half at both strengths; growth at 0.09 ≥ 0 | 6 and 15 against 50 (8 and 5 of 8); +0.25 (6 of 8) | **holds** |
| 3 | answers: ≥ 30% of strikes answered within an hour; strikes not down by more than 20% | answered 4.7% and 15.8% (0 of 8 each); strikes *rose* 13.2% and 28.5% | **does not hold** (first part) |
| 4 | strikes offered expected to hurt (≥ 0.01): ≥ 1.5 times `built`'s with answers; 0.75–1.33 times in (b) and (c) | four years together: answers × 1.03 and × 1.05; reluctance × 0.62 and × 0.77; (c) × 0.93 | **does not hold** for answers and reluctance-0.09; holds for reluctance-0.045 and (c); read over four years, not the fourth (above) |
| 5 | answers do not halve deaths by blows | 41 and 58 against 50 | **holds** |
| 6 | (c) cuts strikes at persons 10–60%, and deaths by blows less than reluctance-0.09 | 2.6% (4 of 8 valleys in range); 39 against 6 | **does not hold** (first part) |

## What the arms showed

| arm | growth a village-year (valleys ≥ 0) | higher than `built` in | deaths by blows / all | strikes at persons a person-day |
|---|---|---|---|---|
| built | −1.22 (2 of 8) | | 50 / 77 | 0.808 |
| (a) answer 0.09 | −1.13 (1 of 8) | 3 valleys, lower in 4 | 41 / 70 | 0.914 |
| (a) answer 0.18 | −1.63 (1 of 8) | 2, lower in 4 | 58 / 90 | 1.038 |
| (b) reluctance 0.09 | **+0.25 (6 of 8)** | **8 of 8** (exact sign test p = 0.008) | **6 / 26** | 0.046 |
| (b) reluctance 0.045 | +0.06 (4 of 8) | 7, 1 level (p = 0.016) | 15 / 31 | 0.266 |
| (c) need without separation | −0.94 (2 of 8) | 4, lower in 2 | 39 / 61 | 0.787 |

**(a) The answer brings no cost a mind can learn.** It was offered at 31,064 and 36,313 choices and carried 3,234 and 12,412 strikes (about 10% and 34% of its offers). The struck struck back within an hour after 4.7% and 15.8% of strikes. The striker's pain rose by more than 0.1 between beginning a strike and its next choice (the stretch the mind learns the strike from) after 0.1% and 0.4% of strikes, and strikes offered were expected to hurt as often as in `built` (33.4% and 34.2% against 32.6%). Among strikes begun, the share expected to hurt in the fourth year was 8.0% and 13.4% against 3.7%, but `built`'s own years run 9.1%, 7.2%, 9.2%, 3.7%, so that is not read as learning. An answer is a strike too, so there were more strikes, and at 0.18 more deaths by blows (58) and the worst growth of any arm, within what one throw a valley can tell apart.

**(b) A reluctance stops it by force.** At 0.09, strikes at persons fall 94%, deaths by blows from 50 to 6 and all deaths from 77 to 26 (infection 9 to 2, animals 11 to 11), and growth rises in every valley. At 0.045, deaths by blows fall to 15 and growth to +0.06, but only four valleys of eight grow. Strikes begun come to be expected to hurt less often (0.9% in the fourth year at 0.09), since only the few strikes still tried are drawn.

**(c) Missing people is not what keeps strikes going.** Without separation the unmet need fell at 59.5% of choices, by 0.344 on average, and separation was the strongest drive at 50.6% of choices; yet strikes at persons fell 2.6% and deaths by blows from 50 to 39 (fewer in six valleys, more in two). 4.6c found that separation triples the bonus; a third of 0.09 is still about two and a half choosing temperatures (about 0.012 in villages), which may be why (a reading, not measured here).

**Where a cost would have to come from.** Not from the struck alone, as piloted: answers come seldom and rarely within the strike the striker learns from. The pilot leaves one source that works (b), and a deeper one untouched: 4.6c's finding that any act bringing next to nothing is tried for good (`docs/RISKS.md`).

## Q33, by the rule fixed in the preregistration

(a) does not halve deaths by blows (41, 58 against 50) or bring growth to 0. (c) does not (39; −0.94). **(b) at the weaker strength that does: 0.09.** 0.045 halves deaths by blows (15, five valleys of eight) and grows +0.06 pooled, but in four valleys of eight; "growth 0 or more" was read as the ladder's *stands* (pooled and in five valleys of eight), as the preregistration's own predictions read it. Read on the pooled figure alone, the rule would give 0.045.

Said with the question: (b) has the weakest alibi of the three (an inborn holding back from wounding one's own kind, which animals show but no source here measured) and is the closest of the three to building in the outcome; if built it would be a heritable dial evolution can turn to 0 (rule 2), with its own off switch, preregistered on fresh valleys. "None" is also an answer: villages then keep the script's healing, and blows stay a known limit.
