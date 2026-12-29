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

## 3. Villages (arm B), read 2026-12-29 (4.6d2-read, D-157)

The ladder sent from `main` after the merge (`compute/ladder` at 3955b94), fetched and read with `experiments/P4-ladder/analyse.ts` → `experiments/P4-ladder/logs/analysis-t054.md`, against the ladder after T-053 (`logs/analysis-t053.md`). T-054 changes the 25 years of raising too, so **the rungs start from different villages** (51, 42, 48, 46, 45, 48, 48, 46 people when copied, against 48, 46, 52, 50, 43, 47, 48, 45), and one throw a valley tells rungs about 0.5 apart (`experiments/P4-ladder/results.md`).

| rung | after T-053 | after T-054 | change | prediction | |
|---|---|---|---|---|---|
| healing-0 | −1.22; blows 50 | −0.97; blows **40** | +0.25; −10 | 2: blows ≤ 25 and growth above −1.22 | **growth holds, blows do not** |
| whole | +0.94 | +1.06 | +0.12 | 3: within 0.3 | holds |
| food-0 | +0.03 | +0.09 | +0.06 | 3: −0.5 to +0.3 | holds |
| food-50 | +0.34 | +0.66 | +0.32 | 3: −0.5 to +0.3 | **misses by 0.02** |
| water-0 | −0.09 | +0.03 | +0.12 | 3: −0.5 to +0.3 | holds |
| water-50 | +0.31 | +0.09 | −0.22 | 3: −0.5 to +0.3 | holds |
| warmth-0 | −0.63 | −0.50 | +0.13 | 3: within 0.3 | holds |
| warmth-50 | −0.34 | −0.38 | −0.04 | 3: within 0.3 | holds |
| healing-50 | +0.59 | +0.72 | +0.13 | 3: within 0.3 | holds |
| poison-0 / -50 | +0.94 / +0.94 | +1.00 / +1.03 | +0.06 / +0.09 | 3: within 0.3 | hold |
| safety-0 | −0.88; animals 53 | −0.84; animals 63 | +0.04 | 3: −0.5 to +0.3 | holds |
| safety-50 | −0.44; animals 41 | +0.41; animals 22 | **+0.85** | 3: −0.5 to +0.3 | **does not hold** |
| fed-0 / fed-poison-0 | −0.53 | −0.06 | **+0.47** | 3: within 0.3 | **do not hold** |
| gates | +0.84 | +1.06 | +0.22 | 3: within 0.3 | holds |

**Prediction 2 fails on its main part:** deaths by blows in `healing-0` fell from 50 to 40, not to 25 or fewer, though growth rose (−1.22 → −0.97, 3 valleys of 8 at 0 or more). Blows on persons are many on every rung, 4,000–6,000 a village-year (about a hundred a person-year), and kill nobody where the script holds bleeding and infection back; in `healing-0` it does not, so every wound bleeds as the body says. Why a blow of half the force kills four-fifths as often is not read here: the ladder after T-053 kept no count of blows to compare (its `out/` was overwritten by this one, since `results/ladder` keeps only the last run; `analyse.ts` now writes blows on persons into its log). A guess, not measured: with a hundred blows a person-year, deaths follow how often blows open skin more than how hard they land.

**Prediction 3 holds on 11 rungs of 15 and misses on 4, all upward:** safety-50 (+0.85, animals 41 → 22) beyond what one throw a valley moves; fed-0 (+0.47) and food-50 (+0.32) about at it. T-054 does not touch how animals choose prey, but it could reach how children's strikes at an aurochs end (4.6c: every death by animals with wolves and cats kept off followed strikes at an aurochs), and `healing-0`'s deaths by animals went the other way (11 → 19); not read here. Taken as chance between differently raised villages until a second throw says otherwise.

**Read:** T-054 stays (a number brought to its source, merged whatever these showed, as the preregistration said). The worst rung is still `healing-0` (−0.97), still killed mostly by blows (40 of 72 deaths), and 4.6c2's reluctance (Q33) is held to D-153's bar. Nothing changed after reading.
