# Side item 34: water that comes with rain, described in founders' lives — preregistration

Written 2026-12-25 by Opus 5.5 (unattended run, side item 34, [F] on Opus, D-034) after the mechanism was built (`DESIGN.md` §2.18, written first; T-047; D-132) and before any run of founders on seeds 11–26 was read. Seen first, to check the instrument and the code: seed 11's world alone (terrain, climate, pools; no founders) for 48 days (standing water in 16–345 cells, at least 5 cm deep in 3–161; small streams running on days with runoff, up to about 11,000 cells), and seed 11 with founders for 8 days for its state hash only (the pipeline without `world.pools` hashes as `main` before side item 34). No founder outcome was read. Nothing social is claimed; nothing is tuned (T4).

## Question

With rain that the soil cannot hold now standing in the terrain's hollows and running in small streams on the day it flows (§2.18), how much drinkable water does the world hold near the founders, and does anything about their thirst or their lives change against the same runs without it?

## Arms

Seeds 11–26, 100 founders in a 3 km disc, 48 days, the Hadza's temperatures (D-068), the real pipeline:
- **R**: side item 34 as built (`SIM_PIPELINE`).
- **R0**: `SIM_PIPELINE` without `world.pools`, its null model: the world before side item 34, which is 4.4l's L.

Each arm at die 0 (as built) and dice thrown again four more times (D-126's `rethrow` after the founders are placed, dice 1–4): 80 runs an arm. Land and weather are the same in every throw.

## Reported (by `rain.ts`, read-only; `analyse.ts` writes `logs/analysis.md`)

1. **The world**, per seed: cells inside the terrain's hollows (below the filled surface, dry) and how deep (≥ 0.05 m, ≥ 0.3 m, ≥ 1 m); each day, cells with standing water at least 0.05 m deep and cells running; days with any runoff.
2. **Distance to drinkable water** at noon each day, from each living founder's cell: to permanent water (spring, river, lake) and to any drinkable water (permanent, standing ≥ 0.05 m or running), a chamfer distance over 100 m cells, as side item 23's A1; mean and share within 150 m, 500 m and 1 km, by 10-day window, on days with and without running water.
3. **Founders**: alive at day 48 and deaths by cause, per arm and throw; the mean over five throws per seed and a sign-flip test on the 16 per-seed differences.
4. **Thirsty choices** (felt thirst above 0.5, at the mind's recall, before choosing): how many, the share with a drink among the candidates (any, and on a cell of rain water), and drinks begun (on permanent water and on rain water), from die 0 and all throws.

## Predictions (written before any run)

1. **R0 at die 0 matches 4.4l's L** (`experiments/P4-last-seen/logs/analysis.md`) on every seed: 257 alive at day 48, 246 deaths of thirst. If not, a bug, fixed before anything is read.
2. **The world's rain water is sparse when it is not running:** fewer than 500 cells with standing water at least 0.05 m deep on every seed on most days (under 0.2% of the map); small streams run on about a third of days or fewer.
3. **Water comes nearer on the days streams run:** averaged over living founders, the distance to any drinkable water is under half the distance to permanent water on days with running water; over all days the mean falls by 10–40%.
4. **Drink is offered at more thirsty choices:** above L's 16.8% (14,073 of 83,679 thirsty choices with drink offered, `experiments/P4-thirsty-choices/logs/analysis.md`), predicted 20–30% in R at die 0.
5. **Drink still rarely wins where offered** (about 1%, as in L; link 3, Q29, is untouched).
6. **Deaths of thirst fall by 5–25%** (mean over five throws, R against R0), and **alive at day 48 does not move beyond chance** (the means over five throws differ by fewer than 19 of 1,600, D-126's band for five throws on 16 seeds).

If prediction 6 holds, the finding is that the world now brings water with rain and founders drink a little more of it, but what keeps thirsty founders from drinking is still in their minds (Q29).
