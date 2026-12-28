# P4-swallowing: what is at the mouth is swallowed in need (4.4n), described in founders' lives — preregistration

Written 2026-12-28 by Opus 5.6 (the owner's chat session, [F]; D-143) after the mechanism was built (`DESIGN.md` §4.21; T-050), its unit tests passed, and five worlds already used (seeds 59–62, throw 0) had been run while building it; before any run on the seeds below. Nothing social is measured or claimed; nothing is tuned (T4).

## Question
Does a thirsty founder with water at hand now drink, and what does that, with the same pull toward food, change in founders' lives?

## Arms
**Seeds 75–90** (never looked at), 100 founders in a 3 km disc, 48 days, the Hadza's temperatures (D-068), throws 0–2 (D-126's `rethrow`), 48 runs an arm, 4,800 founders each:
- **P**: `SIM_PIPELINE` as built.
- **P0**: `mindSystem(createMemory, { swallowingPull: false })`, its null model: the same founders with the same dials (this one drawn, and read by nothing), the same land and weather.

## Measured (`swallow.ts`, read-only; `analyse.ts`)
"In need" is a felt thirst (hunger) of 1/3 or more; "at hand" is within 0.4 m, where the pull reaches.
1. Choices in thirst with water at hand, and how many began a drink; before a founder's first drink in thirst and after. The same for food in hunger.
2. The dead by cause; of those, how many had ever had water at hand while thirsty, and of those how many never drank then.
3. Alive at days 10, 20, 30 and 48; food eaten and water drunk a living founder-day; the share of meals begun in need that were of a poisonous plant.

## Predictions
p is an exact two-sided sign-flip over the 16 seeds, each seed's three throws summed.
1. **The mechanism does what it is for:** of thirsty choices with water at hand before a founder's first drink in thirst, P takes at least five times the share P0 does (in the rehearsal P took 17 of 76, 22%, and P0 15 of 589, 2.5%: founders with little of the dial, and those hungrier than thirsty, still pass water by), p < 0.05.
2. **Founders dead of thirst that had had water at hand in need and never drank:** at most a quarter as many in P as in P0.
3. Deaths of thirst are fewer in P (p < 0.05), by a quarter to a half. The rest die far from water, which the pull does nothing about.
4. Deaths of starvation are fewer (p < 0.05); food eaten a founder-day is higher (p < 0.05).
5. **Deaths of poison are more** (p < 0.05), about twice as many: the pull says nothing of what is good to eat.
6. More founders are alive at day 48 (p < 0.05), by a quarter to two thirds. The pilot by script had 60% more.

## The rule
**Merged if 1 and 2 hold,** whatever 3–6 show: it was approved for what animals are born doing, not for what it does to survival. If fewer founders live in P (p < 0.05), it is held and the owner is told first. If 1 or 2 fails, it is diagnosed before anything is merged. No number of the dial or the term is moved for any of them.

---

## Amendment (2026-12-28, evening, before the second batch)

**What happened.** The first batch ran whole and passed its rule (`logs/analysis-first.md`): the first drink beside water 11.6 times as often, 46 against 247 dead of thirst having passed water by, 1,766 against 1,044 alive. **It is not merged on that.** Two old unit tests failed, and `meals.ts` (seed 60) showed why: with the pull on every plant at hand, about two in three of hungry founders' meals were bites at plants with nothing on them, and most of the rest dug roots. Food has to be in sight to be at the mouth, and `DESIGN.md` §4.8 says of tuber, bitter root and reed that "they must be learned by digging".

**What is changed.** On food, the pull falls on what shows food: a plant bearing, a carcass, a portion (`DESIGN.md` §4.21.2, T-050). Water as before. No number is touched.

**What is run.** Fresh worlds, never looked at: **seeds 91–106**, throws 0–2, 48 runs an arm: **P** as built, **P0** the ablation, and **W**, the first batch's version by script, so that what the correction costs is known. Seeds 59–62 (used before) were run once in each arm while building it: 136, 98 and 142 of 400 alive.

**Predictions** (P against P0, unless said):
1. Of thirsty choices with water at hand before a founder's first drink in thirst, P takes at least five times the share P0 does (p < 0.05).
2. Founders dead of thirst that had had water at hand in need and never drank: at most half as many in P (p < 0.05). (14 against 34 in the rehearsal; a quarter was asked before, when the wide pull also kept founders wetter, plants being mostly water.)
3. **Deaths of thirst in all are not fewer,** and may be more: founders live longer, and the pull does nothing far from water.
4. Fewer starve (p < 0.05). Meals begun in hunger that are over in one tick with nothing eaten: at most half P0's share, and far below W's.
5. Deaths of poison are not more: the one poisonous plant whose food is in sight, nightshade, bears for a few weeks a year, and less bitter root is dug.
6. More founders are alive at day 48 than in P0 (p < 0.05), by a tenth to a half; fewer than in W, or as many.

**Merged if 1 and 2 hold,** as before, and held for the owner if fewer founders live than without it (p < 0.05).

---

## Second amendment (2026-12-28, evening, before the third batch): 4.4p, how far the pull reaches

**What happened.** 4.4n was merged on the second batch. A first look at who still dies of thirst (`../P4-finding-water/lastdays.ts`, seeds 91–96) found that three in ten had had water within about a metre while thirsty and did not drink. The pull reached 0.4 m, the distance of two bodies touching, borrowed from `sucklingPull`; a *thing* counts as reached here within 2 m (`DESIGN.md` §4.9.3).

**What is changed.** The term's reach for water and food in sight: 0.4 m → 2 m, the simulation's own number (T-052). Nothing else. Since 4.4o is on this branch too, every arm misses the three closest; that made no difference to founders (`../P4-closest/`).

**What is run.** Fresh worlds: **seeds 123–138**, throws 0–2, 48 runs an arm: **P** as built, **T** the 0.4 m version by script (it reproduces 4.4n to the bit), **P0** `swallowingPull: false`. "At hand" now counts what is within 2 m, in every arm. Seeds 59–62 were run once in P and T while building it: 162 and 141 of 400 alive; the drink taken in 17.5% and 9.7% of such choices; 16 and 23 dead of thirst having had water within 2 m in need and never drunk, 46 and 51 who never had it.

**Predictions** (P against T, unless said):
1. Of thirsty choices with water within 2 m before a founder's first drink in thirst, P takes a larger share, by at least 1.4 times (p < 0.05).
2. Fewer die of thirst having had water within 2 m in need and never drunk (p < 0.05).
3. Deaths of thirst in all: fewer, by a tenth or so, which 48 runs an arm may not tell from luck. Two in three of those who die of it never have water within 2 m at all.
4. Alive at day 48: not fewer; a little more, perhaps not told from luck. Against P0: more (p < 0.05), as in the second batch.

**Merged if 1 holds** and founders do not live fewer (p < 0.05).
