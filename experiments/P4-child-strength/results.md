# P4-child-strength: how hard does a child hit? (side item 39) — results

Run 2026-12-29 (US Central, after midnight) by Opus 5.5, an unattended run ([O]), after `preregistration.md` was pushed (commit 673c54c). Nothing social is measured or claimed; nothing is tuned toward survival.

## 1. What was read, and the one number changed (T-054, D-155)
- **How hard a child hits.** A blow is a full swing × the striker's strength (`DESIGN.md` §5.8.4, §5.8.11), and strength was (lean ÷ 50 kg)^(2/3) with no loss before adulthood. Measured grip (Dodds et al. 2014, 60,803 grips in twelve British studies, Table 2 medians): boys and girls 8 kg at 5, boys 17 at 10 and 29 at 15, men 51 at their peak. Through the model's own frame curve (infant clock 0.6) a boy was 0.46 of a founding man's strength at 5 (measured 0.16), 0.56 at 10 (0.33), 0.73 at 15 (0.57): **2.9, 1.7 and 1.3 times too strong.** `strengthByAge` now carries the measured share for each year from 3 to 15 (0.24 at 3, 0.38 at 5, 0.61 at 10, 0.78 at 15), joined linearly to 1 at 20; under 3, 0.24 (nothing read under 3).
- **What it does to a blow** (a boy on the frame curve; J a blow, before → after): a 1 kg stone in the fist at 5, 12 → 5; a 2 m pole of 3 kg at 5, 71 → 27; at 7, 81 → 39; at 10, 93 → 57; at 15, 123 → 96. A newborn of 3.5 kg dies of one landed blow of 49 J (§5.8.4); before, a boy of 5 with that pole dealt it, now no boy under about 9 does with it. Every blow under 21 J only bruises: a boy of 9 lands 9 J with a 1 kg stone in the fist and 26 J with a 3 kg one (the heaviest stone).
- **What kills a small body.** No measurement of lethal blunt energy was found. Falls under 1.5 m kill fewer than 0.48 young children a million a year (Chadwick et al. 2008), though an infant's 0.9 m fall head first onto concrete fractures the skull with probability 0.86–1.00 (Hajiaghamemar et al. 2019) and 99% of 1,910 infants admitted after home falls were fully or nearly awake (Claudet et al. 2013). Read as a landed blow, a fall's whole energy would kill a 12 kg toddler from 1.5 m by §5.8.4's rule; the head's share would not. The sources do not say which, so **8 J a kg is left as it was**, still an estimate (`RISKS.md`).
- **What share of full strength a blow at a person carries.** Nothing found that measures it; a strike stays a full swing (choosing how hard would be a mind mechanism, §5.8.11 item 3).

## 2. Founders (arm A), seeds 1073–1088, three throws, 48 days (`logs/analysis.md`)
| measure | branch (N) | `main` (M) | seeds higher in N | p |
|---|---|---|---|---|
| alive at day 48 | 2,308 | 2,330 | 4 of 16 | 0.43 |
| deaths by blows | 30 | 20 | 5 of 16 (4 lower) | 0.31 |
| starvation | 978 | 953 | 9 of 16 | 0.24 |
| thirst | 749 | 791 | 7 of 16 | 0.32 |
| deaths by animals | 600 | 578 | 10 of 16 | 0.33 |
| founder-days | 179,029 | 180,271 | 4 of 16 (12 lower) | 0.010 |

- **Prediction 1 met:** alive at day 48 within 100 (−22); deaths by blows within ±10 (+10, at its edge); every one of the 48 hashes differs.
- **Added after, not predicted:** founder-days lived are 0.7% fewer on the branch, lower on 12 of 16 seeds (p 0.010, one of ten measures, uncorrected). Only founders under 20 (about an eighth, 4–9% weaker) and any child born are touched, so a real effect would be small; what route it takes (a smaller load held, weaker blows on deer, less heat from rubbing wood) was not measured. Reported, not acted on: the change is a number brought to its source, not one moved for survival either way.

## 3. Villages (arm B)
The ladder is sent from `main` after the merge and read by the next run against the ladder after T-053: predictions 2 (`healing-0`: deaths by blows 25 or fewer of the 50, births less deaths above −1.22) and 3 (other rungs within 0.3, food, water and safety falling by at most 0.5). Written here as §3 when it is read.
