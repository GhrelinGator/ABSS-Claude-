# If founders lived, would they come together? A pilot (2026-12-25)

A description, not an experiment: nothing was preregistered, nothing in `src/` changed, nothing social is claimed. Made while planning with the owner, who asked for miscellaneous testing for future work (D-125). Side item 29 does it properly.

**How:** `kept.ts`, seeds 11–18, 100 founders in a 3 km disc, the Hadza's temperatures, 96 days (two compressed years), with the scripted floor (kept) and without (plain). Outputs in `pilot/`. A first version left out bodies under 30 kg lean, so small women got nothing (301 alive); those runs were thrown away and are not here.

| Of 800 founders, 96 days | plain | kept |
|---|---|---|
| alive at day 96 | 34 | 350 |
| deaths: starvation / dehydration | 394 / 151 | 82 / 0 |
| deaths: animals | 147 | **249** |
| deaths: blows / poisoning / cold | 29 / 28 / 6 | 34 / 34 / 29 |
| signals begun / taken in by the one addressed | 1,084 / 57 | 1,536 / 65 |
| tokens heard; read | 10; 0 | 12; 0 |
| tokens understood by two living persons, days 24, 48, 72, 96 | 0 | 0 |
| gives done; matings done | 779; 236 | 1,093; 584 |
| conceptions; births | 5; 2 | 8; 2 |

- **Ten times as many alive, and hardly more between them.** Signals reach the person addressed as rarely (4% against 5%), no word is shared, and conceptions go from 5 to 8.
- **So keeping founders alive is necessary and not enough.** What keeps living agents apart, or keeps the one addressed from attending, is not measured here. Until now the plan assumed that the social checks fail because founders die (D-118, D-123).
- **Animals become the first killer** once hunger and thirst are held off.
- **Limits:** the floor leaks (82 starved; why was not looked at), it feeds without the act of eating, and it changes what drives press, so choices are not a plain founder's.

## Also run the same day

- **Two engines agree:** `tests/cross-engine/print-digests.ts` prints the same 23 lines under Node and Bun with Phase 5 in the pipeline.
- **Speed:** 500 founders with full minds and signals, 2 days in 2.7 s, about 19 µs an agent-tick (`bench/founders.ts`; D-072 and D-074 had 19–21), so Phase 5 did not slow runs. World and bodies alone 2.6 µs (`bench/budget.ts`).
