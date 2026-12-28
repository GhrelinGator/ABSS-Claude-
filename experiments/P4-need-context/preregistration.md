# P4-need-context: what an act did to a pressing drive learned apart (4.4m), described in founders' lives — preregistration

Written 2026-12-27 by Opus 5.6 (the owner's chat session, [F]; D-136) after the mechanism was built (`DESIGN.md` §4.20, written first; T-048) and its unit tests passed, and before any run of founders longer than the tests' two days. Nothing social is measured or claimed; nothing is tuned (T4).

## Question
Where a drink is on offer, does a thirsty founder now take it, and does anything about founders' thirst or lives change against the same founders without the mechanism?

## Arms
Seeds 11–26, 100 founders in a 3 km disc, 48 days, the Hadza's temperatures (D-068), dice 0–2 (D-126's `rethrow`), 48 runs an arm:
- **N**: `SIM_PIPELINE` as built.
- **N0**: `createMemory(sim, { needContext: false })`, its null model. The same genomes (the dial is drawn, and read by nothing), land and weather.

Today's founders are not `main`'s before: a 26th dial shifts the draws. N0 is the comparison, not earlier tables.

## Reported (`need.ts`, read-only; `analyse.ts`)
1. **Choices by felt thirst** (under 1/3, 1/3 to 2/3, 2/3 and over): how many; the share with a drink among the candidates, after remembered things are added; where offered, the share in which the act begun was a drink.
2. **Drinks begun:** how many, the thirst they began at, and what they brought it down by.
3. **Founders:** alive at day 48; deaths by cause; water drunk a living founder-day.
4. **Memory:** keys in use at day 48 in the living, and how many are compounds.

## Predictions
1. **Where a drink is offered at a thirst of 1/3 or more, N takes it at least twice as often as N0** (sign-flip over the 16 seeds' pooled shares, p < 0.05).
2. **A drink is offered more often at a thirst of 2/3 or more** in N than in N0, because "go there" now ranks remembered water by what a drink does when parched (by at least 1 percentage point; p < 0.05).
3. **Deaths of thirst are lower in N, but by under a quarter:** most thirsty founders are kilometres from water, and a founder has to drink deep once before it knows.
4. **Alive at day 48 within the band of luck** (three throws an arm on sixteen seeds: about 25 of 1,600 a throw).
5. Compounds are under a fifth of the keys in use, and the table no fuller than N0's by more than a tenth.

If 1 fails, the mechanism does not do what it was approved for: diagnose before merging. If 3 or 4 fail in either direction, say so; nothing is moved.
