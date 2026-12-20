# The other-sex dial: founders with its term on and off (4.4c, D-095)

A description, not an experiment: no threshold was preregistered and nothing social is claimed. `othersex.ts`
(built from `../P4-mate/mate.ts`) runs the real pipeline with 100 founders in the Hadza's temperatures (D-068)
for 48 days, one compressed year. The null model is the same branch with the dial's term left out
(`mindSystem(…, { otherSex: false })`, `DESIGN.md` §5.16.3): the same founders with the same genomes, so the
arms differ only by the term. Outputs are in `seeds/` (`on-<seed>.txt`, `off-<seed>.txt`).

    node experiments/P4-other-sex/othersex.ts 100 48 <seed> [--off]

Founders' `otherSexBias` (expressed, per seed): mean 0.94–1.05, from 0.01–0.24 up to 1.77–2.02.

## What came out (seeds 11–18, 800 founders each way)

| | term on | term off |
|---|---|---|
| mate acts begun | 2,924 | 2,176 |
| of them on a named person of the other sex / of the same sex / on a shape | 1,442 / 798 / 684 | 770 / 708 / 698 |
| matings (pairs) | 121 | 26 |
| of them female–male / female–female / male–male | 98 / 11 / 12 | 15 / 5 / 5 (one not classified) |
| share of matings of one sex | 19% (23 of 121) | 40% (10 of 25) |
| different pairs; of them mating twice or more | 115; 4 | 25; 0 |
| conceptions, births | 5, 2 | 0, 0 |
| alive at day 48 | 105 | 106 |
| deaths: starvation / thirst / animals / blows / poisoning | 403 / 116 / 115 / 25 / 25 | 399 / 120 / 125 / 18 / 31 |
| mating channel, hourly mean among the living of 18 or more (by seed) | 0.048–0.106 | 0.049–0.086 |

Matings per seed (female–male / female–female / male–male), on: 10 (10/0/0), 16 (12/2/2), 16 (13/2/1),
17 (12/0/5), 12 (10/2/0), 8 (7/0/1), 25 (18/5/2), 17 (16/0/1); off: 2 (1/0/1), 2 (0/2/0), 3 (2/0/1),
3 (2/0/1), 2 (0/1/1), 3 (2/0/1), 5 (5/0/0), 6 (3/2/0). Runs took 16–20 s in each arm.

One mating of the 26 with the term off was counted by the tally but not by the watcher, which classes a pair
only when both acts are seen done on each other at the tick's end; the same watcher missed none with it on.

## Reading

- **The term does what D-092 asked, and no more.** Of the mate acts begun on named persons, 64% were on the
  other sex with the term (1,442 of 2,240) against 52% without it (770 of 1,478), and the share of matings of
  one sex fell from 40% to 19%. It did not fall to 0: the term is the dial × the mating channel², and the
  channel averages 0.05–0.1 in founders (their bodies are seldom ready, as in 4.3's description), so at most
  choices the term is a few hundredths or less against an exploration temperature of 0.003–0.03; same-sex
  mate is still tried for curiosity's bonus, and once tried it is learned to end the channel as any mating
  does.
- **Matings rose about four- to fivefold** (121 against 26), more than mate acts did (2,924 against 2,176). A
  mating needs both bodies to choose mate on each other within the same hour, and the term raises that choice
  in both at once when they are of opposite sexes, so the share of mate acts that met another ended in a
  mating rose from about 2% to about 8%.
- **Five conceptions and two births** (seeds 11, 13, 15, 16 and 18 conceived; 11 and 13 gave birth), against
  none without the term, here or in 4.3's description. Both newborns died, as 4.4b found every newborn does
  (Q22).
- **Behaviour otherwise about the same:** alive at day 48, 105 against 106, every cause of death within a few
  (blows 25 against 18, by seed both ways).
- **The off arm is not 4.3's description.** Appending the dial to the genome redrew every founder's dials, so
  these founders are not 4.3's: there, with mate on and no term, 47 matings and 26 of one sex; here 26 and 10.
  Only the comparison within this branch says what the term does.

Nothing was tuned. The dial's founders' range and the term's scale were written into `DESIGN.md` §5.16 before
any run.
