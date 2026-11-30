# Results: P3-minds-exit-3, Phase 3's checks and the viability check after 3.7d

- **Ran:** 2026-11-30, US Central night, at commit `ca6a3b8` (the preregistration's; no code changed after it). 56 runs on seeds 11–18 as preregistered; `analysis.txt` is `analyze.ts`'s output, unedited. `memory-fill.ts` (added after, a description) ran on seed 11 only.
- **Author/model:** Opus 5.5, unattended run, milestone 3.7d.

## Verdicts (thresholds unchanged from 3.7b)
| Check | Result | Prediction |
|---|---|---|
| 1. Foraging efficiency rises against the random baseline | **fail**: above 1.25 on 6 of 8 seeds (needs 7), geometric mean 1.65 | fail |
| 2. Avoidance of delayed-toxic plants | **fail**: negative on 5 of 8, mean −2.6 pp (needs −5) | fail |
| 3a. Hidden-cause nodes form | **pass** | pass |
| 3b. Nodes reduce harm | **fail**: rate ratio 0.95, p = 0.39 | fail |
| 4. Spurious nodes have a measurable base rate | **pass**: 52.6% (50.6–54.5%) | pass, 20–80% |
| Viability (D-060) | **fail on every seed**: 9 of 800 founders alive at day 48; women fertile on 0.1–3.0% of woman-days | fail, under 5% alive |

Every prediction held. Deaths by day 48 (learn, all seeds): starvation 410, hypothermia 252, animals 72, poisoning 37, dehydration 12, shock 7, infection 1.

## 3.7d against its null model (touch0, 48 days; descriptions, no thresholds)
| | learn (touch) | touch0 |
|---|---|---|
| Alive at day 20 / 30 / 48, of 800 | 712 / 158 / 9 | 719 / 172 / 6 |
| Starved / cold / animals / poisoning | 410 / 252 / 72 / 37 | 360 / 284 / 99 / 36 |
| kcal eaten a founder-day | 1,278 | 1,442 |
| Awake with a stick of digging length in hand, days 1–5 / 16–20 | 35.2% / 31.6% | 32.8% / 29.9% |
| Share of dug kg dug with a stick, by day 5 / 20 | 57.9% / 55.8% | 56.3% / 54.3% |
| Decisions per awake agent-tick | 0.289 | 0.282 |

- **touch0 is exactly 3.7c.** Its 48-day runs give 6 of 800 alive and the same deaths by cause as 3.7c's `learn` (starvation 360, hypothermia 284, animals 99, poisoning 36): the ablation removes exactly what 3.7d added, and nothing else changed.
- **Feeling what is held did not make founders keep or use sticks more.** Holding a digging-length stick fell slightly from the first days to days 16–20 in both conditions, and the share of digging done with a stick rose by 1.5 points, within the preregistered 10. Within the preregistered bounds on the living (9 against 6, within 10).
- **It made them eat about 11% less, and 50 more starved** (fewer died of cold and animals, as fewer lived into the winter and nights). A likely reason, measured on seed 11 (`memory-fill.ts`, 100 founders): touch keys fill the association table. At day 20 a founder held 346 keys of the 384 kept (touch keys about 36 and compounds about 90 of them) against 245 without touch, and 47 founders were at the limit, forgetting the least recently used association to learn a new one, against 3. Spreading each surprise over more keys while something is held may add to it; that was not separated.
- Why sticks are not kept: with one step of lookahead, a stick's worth to digging is counted only while it is in hand (`DESIGN.md` §4.16.4). The share of digging done with a stick (about 55%) is about what chance gives, since founders hold sticks about a third of their waking time and dig most where sticks lie.
- The share of dug kg with a stick "by day 48" is missing: the run's daily readings end at day 47 (as 3.7b's and 3.7c's day-40 counts end at 35).

## What this means
By D-062 the viability failure is a true result: the owner's chosen mechanism is in, and founders still cannot live a compressed year. By D-066, decided ahead by the owner, the next milestone is **3.7e: ease the cold**, measured again with these checks; if founders still cannot live a year after it, Phase 3 exits with its failed checks as known limits and Phase 4 begins. No social outcome is claimed.
