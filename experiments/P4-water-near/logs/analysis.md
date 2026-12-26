# Side item 33: water near founders (`near.ts`, seeds 11–26, tick 0)

16 seeds, 100 founders in a 3 km disc each, the Hadza's temperatures. Distances are chamfer distances over the 100 m cells to the nearest spring, river or lake cell, from the cell a point lies in. Shares are means over seeds; the last column is the mean over seeds (least and most seed).

## Distance to drinkable water as built

| what | ≤150 m | ≤500 m | ≤1 km | ≤2 km | ≤5 km | mean (range of seeds) |
|---|---|---|---|---|---|---|
| all land on the map | 6.0% | 16.3% | 31.1% | 54.8% | 93.8% | 2.15 km (1.86 km–2.37 km) |
| land in the founding disc | 10.7% | 27.9% | 51.0% | 84.3% | 100.0% | 1.12 km (0.72 km–1.52 km) |
| founders at tick 0 | 10.2% | 27.7% | 50.1% | 83.3% | 100.0% | 1.16 km (0.76 km–1.71 km) |

The disc's centre (estimated by the founders' mean position): a mean 255 m from water (it is drawn within 300 m; the estimate errs by about 0.2 km).

## The water

Per map of 2621 km² (means over seeds): 67.8 springs (2.58 per 100 km²), 3510 river cells, 3777 lake cells; 0.136 km of spring and river cells per km²; 11.1 separate bodies of water (8-connected wet cells), 6.8 of them without a lake.

## For the reading only: the world's own small streams counted as water

Nothing in the simulation drinks from these cells; they are where at least the given runoff-weighted catchment drains past (`water.flow`), the world's small streams at 0.5 km² (`streamMinFlowKm2`, DESIGN.md §2.10 step 11).

| what | ≤150 m | ≤500 m | ≤1 km | ≤2 km | ≤5 km | mean (range of seeds) |
|---|---|---|---|---|---|---|
| all land, streams from 0.5 km² | 20.7% | 45.9% | 69.5% | 89.9% | 99.1% | 0.88 km (0.74 km–1.03 km) |
| founders, streams from 0.5 km² | 28.1% | 57.1% | 81.8% | 97.8% | 100.0% | 0.57 km (0.33 km–0.87 km) |
| all land, streams from 2 km² | 11.1% | 28.1% | 48.9% | 75.6% | 98.4% | 1.37 km (1.25 km–1.50 km) |
| founders, streams from 2 km² | 16.1% | 40.5% | 63.4% | 91.9% | 100.0% | 0.88 km (0.54 km–1.19 km) |

## Seed by seed (founders at tick 0, as built)

| seed | mean | ≤500 m | ≤1 km | ≤2 km | springs | bodies of water |
|---|---|---|---|---|---|---|
| 11 | 1.25 km | 17.0% | 44.0% | 82.0% | 68 | 9 |
| 12 | 1.24 km | 22.0% | 39.0% | 82.0% | 70 | 14 |
| 13 | 0.86 km | 39.0% | 66.0% | 93.0% | 75 | 15 |
| 14 | 1.32 km | 17.0% | 41.0% | 79.0% | 74 | 13 |
| 15 | 1.42 km | 23.0% | 37.0% | 72.0% | 68 | 9 |
| 16 | 0.82 km | 33.0% | 64.0% | 99.0% | 66 | 9 |
| 17 | 0.90 km | 29.0% | 57.0% | 95.0% | 72 | 13 |
| 18 | 0.76 km | 56.0% | 74.0% | 92.0% | 65 | 9 |
| 19 | 1.10 km | 28.0% | 52.0% | 87.0% | 75 | 13 |
| 20 | 1.20 km | 25.0% | 48.0% | 84.0% | 63 | 10 |
| 21 | 1.33 km | 25.0% | 46.0% | 72.0% | 56 | 7 |
| 22 | 0.87 km | 40.0% | 63.0% | 89.0% | 73 | 17 |
| 23 | 1.28 km | 23.0% | 44.0% | 76.0% | 64 | 9 |
| 24 | 1.30 km | 23.0% | 47.0% | 80.0% | 62 | 11 |
| 25 | 1.71 km | 15.0% | 24.0% | 65.0% | 65 | 9 |
| 26 | 1.13 km | 28.0% | 56.0% | 86.0% | 68 | 11 |
