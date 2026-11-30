# The strike curve: what founders swing, and what the curve changes (side work 12)

A description, not an experiment (D-079, T-030, `docs/DESIGN.md` §5.8.11). No number in the curve was set by anything below.

**Scripts.** `swung.ts` wraps the mind system and reads, for every body whose act is strike or manipulate, the seconds it worked in the tick and what its hands hold (material, mass, length); a blow's energy is read from acts' own door `blowEnergyJ` where it exists, 3.3's formula on `main`. `../P4-blows/blows.ts` (side work 9) reads each body's bruise column, which strikeBody raises by exactly each landed blow's energy, and now marks blows with wood.

**Runs.** 100 founders, 20 days, the Hadza's temperatures, seeds 11–18, on `main` (`seeds/main-*.txt`) and on the branch (`seeds/curve-*.txt`), each file holding both scripts' output.

## What is swung (`main`, seeds 11 and 12)

| | at persons | at animals | at lying things | knapping (in hand) |
|---|---|---|---|---|
| blows in 20 days | 780, 690 | 75, 31 | 3,700, 2,700 | 32,039, 12,950 |
| thing, median kg | 0.21, 0.89 | 0.15, 0.33 | 0.24, 0.19 | 0.19, 0.24 |
| blows with 2 kg or more | 125, 145 | 15, 7 | 250, 230 | 1,200, 1,400 |
| of them with wood | 100, 125 | 14, 6 | 215, 205 | 1,000, 1,250 |

The heavy things are wood poles 1.5–3.9 m long (stones are at most 3 kg). On `main` 56 of the 58 dead of blows whose striker was named took their heaviest tick of blows from wood.

## Against `main`, seeds 11–18

| | `main` | the curve |
|---|---|---|
| alive at day 20 (of 800) | 599 | 653 |
| dead of blows | 65 | 18 |
| of dehydration | 90 | 85 |
| killed by animals | 40 | 38 |
| infection, poisoning, shock | 3, 2, 1 | 3, 3, 0 |
| blows at persons, J a blow, 90th percentile by seed | 50–220 | 36–101 |
| the hardest blow at a person, by seed | 230–272 J | 121–195 J |
| the dead's heaviest tick struck from wood / other / striker not named | 56 / 2 / 7 | 11 / 1 / 6 |

Runs diverge from the first different draw, so per seed the counts move both ways; only the totals are read. A median blow at a person is 6–13 J in both (light stones and portions of food in the fist, unchanged by the curve). The dead now took their heaviest blows from sticks and poles of 0.8–7.4 kg at 66–225 J.

## What it does not say

Nothing here is a social measurement. Fewer deaths by blows follow from poles no longer swung at the 300 J bound by one end; sticks strike harder than before. What the arm carries into a blow, gravity's help on a body lying, and knapping's slower measured blow are not in this version (`DESIGN.md` §5.8.11 item 8; side item 14).

## A correction to the watcher (2026-11-30, side work 14, D-081)

`swung.ts` read the thing swung from the first hand only, so a strike with a thing in the second hand alone was missed. On seed 11 on `main` the corrected script counts 865 blows at persons against 835, 4,991 at things against 4,671, 40 at animals against 29. The script is corrected; the outputs in `seeds/` are as first recorded. The conclusions above stand: the blows added are like the rest (at persons the quartiles of mass and energy move by at most 0.02 kg and 0.1 J; the largest are the same), and the heavy things swung were wood.
