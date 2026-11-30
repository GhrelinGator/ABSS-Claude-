# Results: P3-minds-exit-4, Phase 3's checks and the viability check after 3.7e

- **Ran:** 2026-11-30, US Central, after midnight, at commit `c61b0b2` (the preregistration's). 56 runs on seeds 11–18 as preregistered; `analysis.txt` is `analyze.ts`'s output, unedited. One change to `analyze.ts` after the runs and before reading any result: its default results folder still named 3.7d's (`P3-minds-exit-3/results`), so the first analysis stopped with "no such directory"; the path was corrected, nothing else.
- **Author/model:** Opus 5.5, unattended run, milestone 3.7e.

## Verdicts (thresholds unchanged from 3.7b)
| Check | Result | Prediction |
|---|---|---|
| 1. Foraging efficiency rises against the random baseline | **fail**: above 1.25 on 5 of 8 seeds (needs 7), geometric mean 1.59 | fail |
| 2. Avoidance of delayed-toxic plants | **fail**: negative on 4 of 8, mean −1.0 pp (needs −5) | fail |
| 3a. Hidden-cause nodes form | **pass** | pass |
| 3b. Nodes reduce harm | **fail**: rate ratio 1.08, p = 0.72 | fail |
| 4. Spurious nodes have a measurable base rate | **pass**: 48.1% (46.1–50.2%) | pass, 20–80% |
| Viability (D-060) | **fail on every seed**: 114 of 800 founders alive at day 48 (7–20 a seed); women fertile on 4.8–13.2% of woman-days | fail, under 25% alive |

Every prediction held. **The positive control held: `temperate` reproduces 3.7d's `learn` exactly** (712 / 158 / 9 alive at days 20, 30 and 48; starvation 410, hypothermia 252, animals 72, poisoning 37, and 20 others; per seed 6, 0, 1, 0, 0, 0, 2, 0), so the setting is the only thing that changed.

## 3.7e against its null model (temperate, 48 days; descriptions, no thresholds)
| | Hadza's temperatures (`learn`) | default temperatures (`temperate`) |
|---|---|---|
| Alive at day 20 / 30 / 48, of 800 | 687 / 424 / 114 | 712 / 158 / 9 |
| Starved / cold / heat / animals / poisoning / other | 413 / 0 / 0 / 113 / 32 / 128 | 410 / 252 / 0 / 72 / 37 / 20 |
| Of the other: dehydration | 127 | 12 |
| kcal eaten / spent a founder-day | 1,080 / 3,048 | 1,278 / 3,754 |
| Mean shivering, share of the most | 27.7% | 43.1% |
| Decisions per awake agent-tick | 0.290 | 0.289 |

- **The cold's deaths went** (252 to 0), as predicted, and bodies spent 19% less a day (3,048 against 3,754 kcal). More than ten times as many founders were alive at day 48 (114 against 9), and almost three times as many at day 30.
- **Starvation is still the first cause** (413), at the same count; founders lived longer before starving. **They ate about 16% less a day** (1,080 against 1,278 kcal): bodies spending less are less hungry, as far as this shows; not separated.
- **Thirst kills again: 127 of 800 died of dehydration**, against 12 in the cold. It is concentrated on two worlds (seed 12: 43 in the 48-day run, mostly between days 10 and 15; seed 17: 33 in the 40-day run) and present on all eight. Not predicted. The Hadza's days are warmer (up to 29 °C) and the land drier (`DESIGN.md` §4.17.4), so bodies sweat and lose more water than in the cold, and §4.14.1's chain (a learner that has not drunk while thirsty does not search for water) shows again. Not diagnosed here.
- **Naked bodies still shiver** on the Hadza's 13–16 °C nights, at about two thirds of the cold's rate (27.7% of the most against 43.1%).
- More founders were killed by animals (113 against 72), as more were alive for longer.
- Women fertile on 4.8–13.2% of their days (0.1–3.0% in 3.7d): still far from half.

## What this means
By D-066, decided ahead by the owner: founders still cannot live a compressed year after the cold is eased, so **Phase 3 exits with its failed checks as known limits** (viability, 1, 2 and 3b), as Phase 1 exited with fire, and Phase 4 begins. Phase 4's own exit asks for a population that persists five generations (D-060), which needs founders to live and women to be fertile; that is now Phase 4's problem, with these numbers as its starting point. No social outcome is claimed.
