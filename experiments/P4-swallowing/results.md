# 4.4n and 4.4p: what is at the mouth is swallowed in need — results

2026-12-28, Opus 5.6 (the owner's chat session, [F]; D-143, D-145). Three batches, each preregistered before its worlds were run (`preregistration.md` and its two amendments) and run on GitHub's machines (D-140). 4.4n was merged on the second; 4.4p, on the third, lengthened its reach. 100 founders a world, 48 days, throws 0–2, 48 runs an arm. Nothing social is measured or claimed.

**P**: as built when the batch ran. **P0**: the same founders without the pull (`swallowingPull: false`). **T**: the pull within 0.4 m, by script. **W**: the first batch's version, by script.

## The third batch (4.4p): how far the pull reaches; seeds 123–138 (`logs/analysis-reach.md`, `logs/analysis-reach-none.md`)

A first look at who still died of thirst (`../P4-finding-water/lastdays.ts`, seeds 91–96: 106 dead) found that 64 had seen water while thirsty, half of them within 1.3 m, for a median of 8 choices, and three drank. The reach, 0.4 m, was that of two bodies touching; a thing is reached here within 2 m (T-052).

| P (2 m) against T (0.4 m) | expected | P | T | p | |
|---|---|---|---|---|---|
| 1. thirsty, water within 2 m, never yet drunk in thirst: takes it | 1.4 times as often | 1,298 of 5,498, **23.6%** | 1,113 of 9,268, **12.0%** | <0.0001 (16 of 16 seeds) | **holds**, 2.0 times |
| 2. dead of thirst that had had water within 2 m in need and never drank | fewer | **125** | **227** | 0.0001 | **holds** |
| 3. deaths of thirst in all | fewer, by a tenth | 674 | 775 | 0.0004 | holds, 13% fewer |
| 4. alive at day 48, of 4,800 | not fewer | 2,086 | 1,995 | 0.21 | holds; not told from luck |
| ... against no pull at all (P0) | more | **2,086** | **1,124** | <0.0001 (16 of 16) | holds, 86% more |

**Merged by its rule** (1 holds, no fewer live). 484 of the 674 who still die of thirst never had water within 2 m in need: that is what is left (side item 37).

## The second batch (4.4n): seeds 91–106 (`logs/analysis.md`, `logs/analysis-wide.md`)

At hand meant within 0.4 m here.

| | expected | P | P0 | p | |
|---|---|---|---|---|---|
| 1. thirsty, water at hand, never yet drunk in thirst: takes it | 5 times as often | 878 of 2,239, **39%** | 102 of 8,187, **1.2%** | <0.0001 (16 of 16 seeds) | **holds**, 31 times |
| 2. dead of thirst that had had water at hand in need and never drank | half at most | **117** | **362** | 0.0001 | **holds**, 0.32 |
| 3. deaths of thirst in all | not fewer | 843 | 697 | 0.09 | holds |
| 4. starved | fewer | 930 | 1,894 | <0.0001 (16 of 16) | holds |
| meals begun in hunger over in one tick with nothing eaten | half the share at most | 15% | 53% | <0.0001 | holds (W 78%) |
| 5. poisoned | not more | 39 | 197 | 0.0001 | holds: a fifth |
| 6. alive at day 48, of 4,800 | a tenth to a half more | **1,771** | **891** | <0.0001 (16 of 16) | holds, **twice as many: more than I expected** |
| ... and against W | fewer, or as many | 1,771 | W 1,476 | 0.018 | **I was wrong:** more |

**Merged by its rule** (1 and 2 hold).

## Reading it
- **The first swallow happens.** Three in four founders who are ever thirsty with water at hand drink then, against one in twelve. They eat what is in sight when hungry in 49% of choices, against 7%.
- **Thirst is now the hole.** Those the pull reaches, it saves; but 684 founders died of thirst who never once had water at hand in need, against 327 without the pull: they live longer, and so get to be thirsty far from water. Thirst (843), animals (986) and starvation (930) now kill about equally. Finding water has to be learned, and most have nothing to learn it from.
- **Fewer eat poison, not more.** Bitter root is dug, and nothing inborn makes anyone dig.
- **They decide less often** (18% of waking ticks against 28%), since a meal of something lasts; runs are quicker for it.
- **Not predicted: deaths by blows fell** (43 against 123, p 0.004; 35 against 130 in the first batch). Why people hit each other is side item 24's question.
- **More are killed by animals** (986 against 780, p 0.006): more people are alive to be.
- **Not told by this:** whether a child born here now learns to eat by itself (half of E0's never did, D-139). E0's rig can say.

## The first batch: seeds 75–90 (`logs/analysis-first.md`), not what is built
The pull fell on every plant at hand, as in the pilot (D-141). It passed its rule (1,766 against 1,044 alive), and was not merged: two old unit tests failed, and `meals.ts` showed that about two in three of hungry founders' meals were bites at plants with nothing on them, and most of the rest were roots dug by what is meant to be a reflex of the throat. Food has to be in sight to be at the mouth (`DESIGN.md` §4.21.2; T-050). Before that, a version choosy about nothing had failed in rehearsal.

I expected the correction to cost lives. It saved more: a hungry founder that no longer chews at bare trees goes on to find food.

## Run again
`node experiments/P4-swallowing/swallow.ts <seed> <P|P0|T|W> <throw>` (15 s each; `run-reach.json` sends the third batch to GitHub's machines), then `analyse.ts analysis-reach T` and `analyse.ts analysis-reach-none P0`. The second batch's P is today's T, but for 4.4o. `meals.ts <seed> <P|P0>` shows what the meals are.
