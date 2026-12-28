# 4.4n: what is at the mouth is swallowed in need — results

2026-12-28, Opus 5.6 (the owner's chat session, [F]; D-143). Preregistered before any of these worlds was run (`preregistration.md`); run on GitHub's machines (D-140) from the commit that holds it; the analysis is the one written there. Seeds 75–90, throws 0–2, 100 founders, 48 days, 48 runs an arm. All numbers: `logs/analysis.md`. Nothing social is measured or claimed.

**P**: as built. **P0**: the same founders without the pull (`swallowingPull: false`).

| | expected | P | P0 | p | |
|---|---|---|---|---|---|
| 1. thirsty, water at hand, never yet drunk in thirst: takes it | 5 times as often | 331 of 2,463, **13.4%** | 69 of 5,950, **1.2%** | <0.0001 (16 of 16 seeds) | **holds**, 11.6 times |
| 2. dead of thirst that had had water at hand in need and never drank | a quarter at most | **46** | **247** | <0.0001 (16 of 16) | **holds**, 0.19 |
| 3. deaths of thirst | fewer, by a quarter to a half | 428 | 459 | 0.57 | **I was wrong** |
| 4. starved; food eaten a founder-day | fewer; more | 1,452; 1,893 kcal | 2,153; 1,503 kcal | 0.0001; <0.0001 | holds |
| 5. poisoned | more, about twice | 346 | 242 | 0.007 | holds, 1.4 times |
| 6. alive at day 48, of 4,800 | a quarter to two thirds more | **1,766** | **1,044** | <0.0001 (16 of 16) | holds, 69% more |

**Merged by its rule** (1 and 2 hold).

## Reading it
- **The first swallow happens.** Of founders that were ever thirsty with water at hand, 67% drank then at some time, against 7%. Hungry founders with food at hand eat in 88% of choices, against 30%.
- **Thirst kills as many as before, elsewhere.** Those the pull reaches it saves; those who die of it now mostly never had water at hand in need (369 against 207, p 0.002). They live longer, and so get to be thirsty far from water. Finding water is learned, and most have nothing to learn it from yet. That is the next hole in founders' thirst.
- **More eat poison** and more die of it, though a smaller share of meals is poisonous (21% against 26%): what a food did is learned from as before, over many more meals.
- **They drink less water a day** (0.02 kg against 0.04): plants are mostly water, and they eat more of them.
- **Not predicted: deaths by blows fell from 130 to 35** (p 0.002). Why people hit each other is side item 24's question; a reading, not tested, is that hungry founders beside food now eat where they did something else.
- **Not told by this:** whether a child born here now learns to eat by itself (half of E0's never did, D-139). E0's rig can say.

## What changed on the way
As first built, the pull was choosy about nothing, and thirsty founders ate the plants beside the water. It was a misreading of the sources, put right before anything was measured (T-050, `DESIGN.md` §4.21.2).

## Run again
`node experiments/P4-swallowing/swallow.ts <seed> <P|P0> <throw>` for 75–90 and 0–2 (15 s each; `run.json` sends all of them to GitHub's machines), then `analyse.ts`.
