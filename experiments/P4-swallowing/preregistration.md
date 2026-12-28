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
