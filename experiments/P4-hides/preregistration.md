# Side item 26: hides from carcasses, described in founders' lives — preregistration

Written 2026-12-25 by Opus 5.5 (unattended run, [O]) before any code changed and before any run. A description of a mechanism in the world (`DESIGN.md` §2.15, "Since side item 26"; D-128, T-046). Nothing social is claimed, nothing is tuned (T4).

## Question

With carcasses keeping their skin and an edge that cuts meat cutting it away as a hide (§2.15), how many hides come into being in the founders' first 48 days, what becomes of them (picked up, held, held at night), and does anything about the founders' lives change against the same runs without it?

## Arms

Seeds 11–26, 100 founders in a 3 km disc, 48 days, the Hadza's temperatures (D-068), the real pipeline:
- **H**: side item 26 as built.
- **H0**: `mindSystem(createMemory, { hides: false })`, its null model: no skin is cut; the layer is kept and read by nothing.

## Reported (by `hides.ts`, a read-only watcher after the mind)

Founders alive at day 48 and deaths by cause; the tallies `HIDES_CUT`, `HIDE_KG` and `MEAT_KG`; ticks in which a body took meat from a carcass, with and without a keen edge held; the skin on carcasses in the world (kg, and cells with at least 0.1 kg) at days 10, 24 and 48, and within 3 km of the founders' centre; for each hide cut: the day, its mass, whether anyone ever held it and for how many hours, by day and by night (18:00–07:00), and its age when it rotted away or the run ended.

## Predictions (written before any run)

1. **H0 matches 4.4l's L** (`experiments/P4-last-seen/logs/analysis.md`) on every seed: alive at day 48 (257 in all) and deaths by cause identical. If not, a bug, fixed before anything is read.
2. **Skin lies in the world:** thousands of kg of skin on carcasses across the map at day 24 (deer die at 10% a real year, and predators kill), some of it within 3 km of the founders.
3. **Few hides are cut:** founders draw almost no energy from meat (`experiments/P4-infant-warmth/logs/analysis-persist.md`: share of kcal from meat 0.00), so fewer than 10 hides are cut over all 16 seeds' 48 days, and on most seeds none.
4. **Fewer still are held at night:** of the hides cut, fewer than half are ever held, and none is held through a whole night.
5. **Nothing about the founders' lives moves beyond chance:** H against H0 differs by fewer than 43 of 1,600 alive at day 48 (D-126), and deaths of cold by fewer than 10.

If prediction 3 holds, the finding is that the world now makes hides and the founders as they are almost never come by one: the next link (whether minds that cut meat at all would) is in minds and is not built here.
