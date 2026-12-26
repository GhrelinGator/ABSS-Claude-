# Results: P4-water-near, water near founders read at the source (side item 33)

- **Date:** 2026-12-25, unattended run (Opus 5.5 on [O] side work), D-131.
- **Code:** `src/` as on `main` at `baa54ab`; nothing in `src/` changed, nothing tuned. `near.ts` reads the world as generated and the founders as placed at tick 0 on seeds 11–26 (side item 23's runs: 100 founders, a 3 km disc, the Hadza's temperatures); `analyse.ts` writes `logs/analysis.md` from `logs/near.txt`.
- **What it asked** (STATUS, from D-130): side item 23 found founders make 64% of their choices over 1 km from the nearest spring, river or lake, and thirsty founders with no drink offered stand a mean 2.3 km from it. Is that because the world's water, or where founders start, is out of line with the foragers they stand for? If so, fix it without waiting (D-034).
- Nothing social is measured or claimed.

## What was found

**Neither the world's permanent water nor where founders start is out of line with what the sources say; what the world lacks is water that comes with rain.** The map holds about 68 springs, 350 km of river and 38 km² of lake in 2,621 km² (its springs alone 20 times as dense as the Dobe area's ten waterholes in about 8,000 km², its 11 separate bodies of water 3.4 times), and founders start a mean 1.16 km from water, inside the 1.5–5 km radius foragers work around theirs. But every source on a forager's rainy season names water that the rain brings (pools, pans, tree hollows, streams that run), and the world has none, though it rains through its whole year. Counting the world's own small streams as water would bring founders from a mean 1.16 km to 0.57 km from it at the start (82% within 1 km rather than 50%). That is a missing mechanism of the world, not a number to move: **side item 34**.

## The world and the founders (`logs/analysis.md`; means over 16 seeds)

| distance to the nearest spring, river or lake | ≤150 m | ≤500 m | ≤1 km | ≤2 km | ≤5 km | mean |
|---|---|---|---|---|---|---|
| all land on the map | 6.0% | 16.3% | 31.1% | 54.8% | 93.8% | 2.15 km |
| land in the founding disc | 10.7% | 27.9% | 51.0% | 84.3% | 100% | 1.12 km |
| founders at tick 0 | 10.2% | 27.7% | 50.1% | 83.3% | 100% | 1.16 km (0.76–1.71 by seed) |
| *reading only:* founders, the world's small streams (≥0.5 km²) counted | 28.1% | 57.1% | 81.8% | 97.8% | 100% | 0.57 km |
| *reading only:* all land, the same | 20.7% | 45.9% | 69.5% | 89.9% | 99.1% | 0.88 km |

The water per map: 67.8 springs (2.58 per 100 km²), 3,510 river cells and 3,777 lake cells (100 m cells), 0.136 km of spring and river per km², in 11.1 separate bodies of water. Springs are only river heads (`DESIGN.md` §2.10 step 9). Founders' disc centres lie within 300 m of a river or spring, as designed (§4.9.6); a uniform 3 km disc around it puts half of them beyond 1 km.

Founders' choices over the 48 days (side item 23's A1) sit closer to water than the land does (11.5% of choices within 150 m against 6.0% of land; 35.8% within 1 km against 31.1%) and farther than where they started (50.1% within 1 km).

The world's climate rains all year: a wet day about 38% of days (a dry day followed by a wet one at 0.25, a wet by a wet at 0.6), 6 mm on a mean wet day where mean rainfall is 1, both ±25% by season and wettest just after the run starts, with storms of 5–25 mm on about a quarter of wet days at the Hadza's temperatures (`climate.ts` constants). Rain feeds soil moisture and the long-run flow that sets where rivers are; no rain ever stands as water a body can drink.

## What the sources say

**Where foragers' camps are.** "They are always located near permanent water sources" (Ju/'hoansi dry-season camps; Lee 2013, p. 35); rainy-season camps "located near major seasonal water and food sources" (p. 35), "widely distributed at seasonal waterpoints in the hinterland" (p. 32). "Usually food is far away from camps, which are near water" (!Kung; Blurton Jones, Hawkes & Draper 1994). Hadza: "In the late dry, local groups are concentrated around a limited number of reliable water sources"; "in the wet/early dry, when water is more widely available, people are usually found in smaller, more widely distributed camps" (Hawkes, O'Connell & Blurton Jones 2014); in the dry season "concentrated around a relatively small number of permanent water sources" (O'Connell, Hawkes & Blurton Jones 1988). **No source read gives a camp-to-water distance in metres;** Hadza residents at Ilomo said they chose the site for water, which the authors found "inconsistent with our own observations" (the water there "small and unreliably intermittent", others "within 30 minutes' walk of the berry patch"; Hawkes, O'Connell & Blurton Jones 1995, n. 11).

**How dense permanent water is.** The Dobe area: "a cluster of 10 waterholes" (Lee 2013, p. 14) in "about 8000 square kilometers" (p. 15), 5–28 km apart (pp. 17–18). Hadza country: "Water sources are more numerous and near to food sources" than the !Kung's (Blurton Jones et al. 1994); "Natural springs and seasonal rivers intersperse their range" (MPI-EVA Hadza project page). No count of Hadza water sources was found.

**Water that comes with rain.** "The Ju rely on a hierarchy of water sources", including "the seasonal waters that exist for one to six months a year": "small depressions 15 feet in diameter and ankle deep, holding water for a few weeks after heavy rains", "great ponds up to 300 feet long, holding water for months", rain trapped in tree hollows, and water-bearing roots dug in emergencies (Lee 2013, pp. 27–28). Hadza: "Water sources were widespread during the wet season but more restricted in the dry, especially in its later stages" (O'Connell, Hawkes & Blurton Jones 2024); both Hadza and !Kung "depended on standing surface water in the rainy season, and both faced reduced numbers of watering places in the dry season" (Blurton Jones et al. 1994).

**How far foragers go from camp in a day.** Ju/'hoansi foraging "within a 1.5-kilometer (one-mile) radius the first week of occupation", three km the second, five km the third; daily round trips of 9–14 km, later 19 km (Lee 2013, p. 51). Hadza: in the dry season women and men foraged "within about an hour's walk from camp", in the wet "often up to two hours or more" (O'Connell et al. 1988); men's late-dry follows a mean 4.1 km out, wet and early dry 8.1 km, 16 of 40 beyond 10 km (O'Connell et al. 2024, estimated from walking time at 5 km/h); berry patches 5–7 km from camp, trips just under ten hours (Hawkes et al. 1995).

## Classification (`GUARDRAILS.md` §4)

1. **The world's permanent water: not out of line.** Its density is far above the one forager landscape with a count (the Dobe's), and the Hadza sources say only that theirs is denser than the !Kung's. Nothing to fix.
2. **Where founders start: not shown out of line.** Sources say camps are "near" water and give no distance; founders start a mean 1.2 km from it, inside the radius foragers work around their water. Moving them nearer would need a number no source gives, and would be a move toward survival (T4). Left as built.
3. **Where founders are later:** foragers range 1.5–10 km from water by day and come back to it; founders range as far and do not come back. That is what minds choose (side item 23's links "offered", "chosen" and the prediction, and Q29), not a world number.
4. **Water that comes with rain: missing, (c) in the world.** Every source on a rainy season names it, the world rains all year, and the world has none: water to drink exists only where at least 7 km² of runoff-weighted catchment drains (a river or its head) or in a lake, a threshold chosen for what shows as open water on 100 m cells (§2.10 step 9), not read from where a body can drink. A mechanism in the world needs no wait (D-034); the owner is told. Lowering the river threshold was set aside: it would make every small stream permanent open water in every season, which the sources contradict (Hadza water "more restricted in the dry"). Written as **side item 34** [F]: `DESIGN.md` first (pools and runnels filled by rain and emptied by evaporation and soaking in, read at the source; standing water's pathogens, §2.2, apply to them), with an ablation, measured against L and side item 23's A1.

## Sources

- Lee, R. B. *The Dobe Ju/'hoansi*, 4th ed. (2013): [PDF](https://voidnetwork.gr/wp-content/uploads/2016/08/The-Dobe-Ju-hoansi-by-Richard-B.-Lee.pdf)
- Blurton Jones, N., Hawkes, K. & Draper, P. (1994). Foraging returns of !Kung adults and children: why didn't !Kung children forage? *J. Anthropol. Res.* 50: [PDF](https://content.csbs.utah.edu/~hawkes/BlurtonJonesHawkesDraper94why!KungKidsDidntForage.pdf)
- Hawkes, K., O'Connell, J. F. & Blurton Jones, N. G. (2014). More lessons from the Hadza about men's work. *Human Nature*: [PDF](https://content.csbs.utah.edu/~hawkes/HawkesOConnellBLurtonJones14moreLessonsHadzaHunters.pdf)
- O'Connell, J. F., Hawkes, K. & Blurton Jones, N. G. (1988). Hadza scavenging. *Current Anthropology* 29: [PDF](https://collections.lib.utah.edu/dl_files/c2/95/c295fc2ac3b73b839262160aca23954ebbf4b929.pdf)
- Hawkes, K., O'Connell, J. F. & Blurton Jones, N. G. (1995). Hadza children's foraging. *Current Anthropology* 36: [PDF](https://collections.lib.utah.edu/dl_files/4c/69/4c69d0da033316d1bfd4b5b891776138376c3961.pdf)
- O'Connell, J. F., Hawkes, K. & Blurton Jones, N. G. (2024). Hadza men's follows, 1985–1986. *PaleoAnthropology* 2024(1): [PDF](https://paleoanthropology.org/ojs/index.php/paleo/article/download/1084/1085/4089)
- Max Planck Institute for Evolutionary Anthropology, Hadza Foragers project page: [link](https://www.eva.mpg.de/ecology/fieldwork/hadza-foragers/)
- Brown, C. T., Liebovitch, L. S. & Glendon, R. (2007). Lévy flights in Dobe Ju/'hoansi foraging patterns. *Human Ecology* 35 (dry-season camps at permanent water; "water is the most important determinant of settlement location"): [PDF](https://wise.fau.edu/~ctbrown/Levy%20Flights%20as%20published.pdf)
