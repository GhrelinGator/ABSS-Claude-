# Watching teaches injuries seen and choices seen (4.4's rest)

2026-12-01, unattended run, `DESIGN.md` §5.14, D-083 (the owner's answer to Q19), D-089. **A description, not an experiment**: no threshold was preregistered, and nothing social is claimed. §7.2's emergence check (offspring of skilled foragers outperform orphans) needs births that live, which wait for Q21.

`vicarious.ts`: 100 founders on a 3 km disc, 20 days, the Hadza's temperatures (D-068), the real pipeline, with the mind built with `vicarious` on and off (`mindSystem(createMemory, { vicarious: false })`, the null model of §5.14.7). Both runs carry the new dial `imitationPull`, so they start from the same founders; `main` does not (its founders' genomes are drawn differently from the second founder on), so `main` is not the comparison. Outputs in `seeds/` (`on-<seed>.txt`, `off-<seed>.txt`).

| Seed | Attends begun, on / off | Injuries seen to appear | Pulls set | Living holding a pull ≥ 0.1 at day 20 | Alive at day 20, on / off | Deaths of thirst, on / off | By animals, on / off | By blows, on / off |
|---|---|---|---|---|---|---|---|---|
| 11 | 140 / 147 | 0 | 31 | 3 | 84 / 81 | 5 / 3 | 10 / 12 | 1 / 2 |
| 12 | 163 / 172 | 0 | 29 | 0 | 53 / 58 | 40 / 34 | 6 / 7 | 1 / 0 |
| 13 | 167 / 224 | 0 | 33 | 3 | 89 / 87 | 3 / 4 | 7 / 6 | 0 / 2 |
| 14 | 359 / 294 | 0 | 77 | 11 | 89 / 88 | 6 / 6 | 4 / 5 | 1 / 1 |
| 15 | 240 / 262 | 0 | 42 | 7 | 87 / 93 | 3 / 2 | 6 / 4 | 3 / 1 |
| 16 | 191 / 203 | 0 | 61 | 2 | 91 / 93 | 1 / 2 | 4 / 2 | 0 / 1 |
| 17 | 330 / 404 | 0 | 74 | 10 | 65 / 65 | 25 / 24 | 5 / 5 | 5 / 4 |
| 18 | 166 / 212 | 0 | 42 | 3 | 84 / 87 | 2 / 5 | 4 / 3 | 10 / 5 |
| **All** | **1,756 / 1,918** | **0** | **389** | **39 of 642** | **642 / 652** | **85 / 80** | **46 / 44** | **21 / 16** |

- **No injury was seen to appear** on anyone attended, on any seed. The record it needs is kept: sampling every hour of one run (seed 14), 273 of 352 attends under way had begun on a person the look named, 261 near enough for wounds to show, and 26 on a person already visibly hurt, which (a) rightly ignores. An injury has to appear on the person within the hour of one attend, and founders seldom attend (about one attend a founder every nine days) and are seldom hurt: (a) is built and tested (`tests/unit/vicarious.test.ts`), and among adult founders it almost never has anything to learn from.
- **Pulls are set, and few last.** 389 pulls were set, about one for every four or five attends begun (the rest end with the person out of naming range, walking, or its hands at nothing made out), and only by the half of founders whose `imitationPull` is above 0 (336 of 642 living at day 20). A pull halves over 2 days, so at day 20 39 of the 642 living hold one of 0.1 or more, 47 pulls in all: going to things (14), eating (11), following people (7), watching people (5), mating with people (4), touching people (2), and one each of striking people, taking up, putting down and working a thing. Acts on persons are 19 of the 47: the person watched is often seen at an act on someone else.
- **So behaviour changes little.** Alive at day 20, 642 against 652; deaths of thirst 85 against 80, by animals 46 against 44, by blows 21 against 16. Every random draw after the first pull differs, so the runs diverge from there and the seed-by-seed differences (−6 to +3 alive) go both ways: nothing here is attributable. Attends begun were fewer with it on (1,756 against 1,918, six seeds of eight), which may be chance or the pulls drawing some founders to other acts; with these numbers it cannot be told.
- **Why so little:** the same as for the skill boost (`../P4-copying/results.md`): founders spread over a 3 km disc rarely meet and seldom attend; attend predicts little by itself. Each of these is the mechanism as designed, not a number set by this result: nothing was tuned (`GUARDRAILS.md` T4). Children growing up near their mothers (once Q21's answer lets newborns live) are where watching has the most to see.
- **Cost:** runs took about the same time on and off (6.3–8.0 s against 6.1–7.5 s for 20 days, on a 2-core sandbox).
