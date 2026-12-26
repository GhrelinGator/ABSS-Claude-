# Results: P4-rain-water, water that comes with rain (side item 34)

- **Date:** 2026-12-25, unattended run (Opus 5.5 on [F] side work, D-034), D-132.
- **Code:** `DESIGN.md` §2.18 written first, T-047 logged and `preregistration.md` committed (`1601a3a`) before any founders' run on seeds 11–26. `rain.ts` runs one seed and arm through a pass-through wrapper on the mind's predictor; `analyse.ts` writes `logs/analysis.md` from `out/` (not committed). Seeds 11–26, 100 founders in a 3 km disc, 48 days, the Hadza's temperatures, dice 0–4 (D-126's `rethrow`): 160 runs.
- **Arms:** R, side item 34 as built (`SIM_PIPELINE`); R0, the same pipeline without `world.pools` (the world before it, 4.4l's L).
- Nothing social is measured or claimed; nothing is tuned (T4).

## What was found

**The world now brings water with rain, founders drink it, and their deaths of thirst barely move.** Rain the soil cannot hold runs down the drains on about 15 of 48 days, small streams run on 14 of them (about 5,400 cells, 2% of the map, on those days) and standing water at least 5 cm deep lies in about 57 cells (0.02% of the map) on a mean day, in the lowest cells of the terrain's hollows. On days streams run, the founders' mean distance to drinkable water falls from 1.81 to 1.27 km; over all days from 1.87 to 1.68 km. A fifth of all drinks founders begin are on rain water (10,130 of 47,096 over 80 runs), and they drink 19% more water in all. But deaths of thirst fall only from 216.6 to 210.8 a throw (−2.7%, p = 0.25), and founders alive at day 48 rise from 261.8 to 276.6 of 1,600 (p = 0.11), inside the band chance makes with five throws. What keeps thirsty founders from drinking is still mostly in their minds (side item 23's link 3, Q29).

## Against the predictions

| # | prediction | result | |
|---|---|---|---|
| 1 | R0 at die 0 equals L | 257 alive and 246 deaths of thirst, every seed equal; thirsty choices 83,679 with drink offered at 16.8%, as side item 23 found | **met** |
| 2 | standing water ≥ 5 cm in under 500 cells; streams run on about a third of days or fewer | mean 57 cells a day, the most on any seed 364 (seed 15); streams ran on 14.4 of 48 days (30%) | **met** |
| 3 | on running days, distance to any water under half that to permanent water; over all days 10–40% less | 1,265 against 1,814 m on running days (70%); 1,679 against 1,874 m over all days (10.4% less) | **not met**; **met**, at its edge |
| 4 | drink offered at 20–30% of thirsty choices (L 16.8%) | 18.6% at die 0, 20.0% over all throws (R0: 15.9%) | **not met** at die 0, at its edge over all throws |
| 5 | drink still rarely wins where offered (about 1%) | not measured as written: the wrapper counted drinks begun, thirsty or not, not drinks won at thirsty choices | **not measured** |
| 6 | deaths of thirst fall 5–25%; alive at day 48 within 19 of 1,600 | thirst −2.7% (210.8 against 216.6 a throw; lower on 9 seeds, higher on 6, p = 0.25); alive +14.8 (276.6 against 261.8; above on 12 seeds, below on 4, p = 0.11) | **not met**; **met** |

## The world's rain water (`logs/analysis.md` §2; die 0, the same land and weather in every throw)

The terrain keeps a mean 20,945 cells (8% of the map) below its filled surface that are not under a lake: closed basins of a few cells to some km², most of them deep (11,483 cells at least 1 m below their rim), with catchments too small to keep a lake (§2.10 step 8). Rain reaches them as runoff and gathers in their lowest cells: a hollow's pool grows from its lowest point along its own shape, so a large basin holds one pool at its bottom, not a sheet over its floor. On a mean day about 57 cells hold water at least 5 cm deep (9–230 by seed), and those pools last between rains, their level falling about 5 mm a day. Runoff came on 14.9 days of 48 on average (11–21 by seed), almost always with streams running (14.4 days).

## Distance to drinkable water (`logs/analysis.md` §3; noon, living founders, all throws)

| | founder-days | to permanent water | to any drinkable water | any within 1 km | permanent within 1 km |
|---|---|---|---|---|---|
| R, all days | 245,427 | 1,874 m | 1,679 m | 41.4% | 36.3% |
| R, days streams run | 79,388 | 1,814 m | 1,265 m | 54.4% | 38.8% |
| R, other days | 166,039 | 1,903 m | 1,876 m | 35.1% | 35.0% |
| R0, all days | 243,992 | 1,875 m | — | — | 36.6% |

On days without running streams the pools change almost nothing near the founders (1,876 against 1,903 m): there are too few of them. The water that comes with rain is mostly the day's running streams.

## Founders (`logs/analysis.md` §4–§5)

| | R (mean a throw) | R0 (mean a throw) |
|---|---|---|
| alive at day 48 (of 1,600) | 276.6 | 261.8 |
| deaths of thirst | 210.8 | 216.6 |
| deaths of starvation | 749.0 | 760.8 |
| deaths by animals | 210.8 | 211.0 |
| drinks begun, permanent / rain water (all throws) | 36,966 / 10,130 | 41,292 / 0 |
| water drunk, kg, permanent / rain (all throws) | 10,964 / 3,106 | 11,808 / 0 |
| thirsty choices with a drink offered (all throws) | 20.0% (rain water in sight: 2.8%) | 15.9% |

Founders drink rain water where it passes them, a fifth of their drinks and a fifth of the water, partly in place of permanent water (36,966 against 41,292 drinks there). The rise in drinks does not reach the founders who die of thirst: drink is offered at a few more thirsty choices (20.0% against 15.9%), and side item 23 found it wins about 1% where offered, because a drink is predicted to ease only the little thirst it eased when taken barely thirsty (Q29).

## Classification (`GUARDRAILS.md` §4)

No bug (prediction 1). The mechanism is (c) in the world, built without waiting (D-034). For thirst: **(d) as built**: the world now offers water where and when rain brings it, near founders on a third of days, and founders drink it; deaths of thirst are not shown to fall. Q29 (a mind that learns an act's effect by the drive's level) is the next link and waits on the owner. Nothing more is moved toward survival (T4).

## Judgment calls for a Fable session

- Runoff as the rain's share of the bucket's overflow, not the water table's top-up (which would make every small stream run every day); routing instant, so streams run only on the day of runoff.
- Nothing soaking through a pool's floor (no rate found; the floors read are clayey and poorly drained; evaporation alone gives Lee's "few weeks" for an ankle-deep hollow).
- One level per hollow, its area growing along its sorted cells' elevations; 0.05 m to drink from and 1 litre a second for a stream, both estimates.
- Pools smaller than the map's cells (Lee's 15-foot depressions, water holes in stream beds) are not built; the world's hollows stand in only where the terrain has a closed basin, so pools are far rarer than the sources' "widespread".
- Prediction 5 was not measured as written.

## Sources

- Lee, R. B. *The Dobe Ju/'hoansi*, 4th ed. (2013), pp. 27–28: [PDF](https://voidnetwork.gr/wp-content/uploads/2016/08/The-Dobe-Ju-hoansi-by-Richard-B.-Lee.pdf)
- O'Connell, J. F., Hawkes, K. & Blurton Jones, N. G. (2024). Hadza men's follows. *PaleoAnthropology* 2024(1): [PDF](https://paleoanthropology.org/ojs/index.php/paleo/article/download/1084/1085/4089)
- The ephemeral pans of Gras-Holpan, Mokala National Park. *Koedoe* 64(1), 2022: [link](https://www.scielo.org.za/j/koedoe/a/5BkKFqJzgg4Jf3NJ47DJmGx/?lang=en)
- Water flow behavior and storage potential of the semi-arid ephemeral river system in the Mara basin of Kenya. *Front. Environ. Sci.* 8:95 (2020): [PDF](https://www.frontiersin.org/journals/environmental-science/articles/10.3389/fenvs.2020.00095/pdf)
- Garmendia, A. & Pedrola-Monfort, J. (2010). Simulation model comparing the hydroperiod of temporary ponds. *Limnetica* 29(1) (shape, not area, sets a pond's hydroperiod): [PDF](https://ddd.uab.cat/pub/limnetica/02138409v29n1/02138409v29n1p145.pdf)
