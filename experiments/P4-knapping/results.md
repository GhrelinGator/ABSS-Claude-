# Knapping's blow and flaking, fitted together (side work 14): a description

2026-11-30. D-081, T-031, `docs/DESIGN.md` §2.15 and §5.8.11 item 5. **A description, not an experiment:** no social phenomenon is claimed, and no number below was set by these runs.

`knap.ts` runs founders in the Hadza's temperatures (100 founders, 20 days, as in D-077 to D-080) with the mind system wrapped: it reads every knapping blow (manipulate with two things held, not wood on wood) and its energy from acts' own door, every piece a blow broke off (an object new in the step, lying, not food), full swings at a lying thing where the pair throws hot sparks (iron sulfide and stone as hard), and which of the two was going on in a tick in which acts lit a fire. It writes nothing. `seeds/main-*.txt` were run on `main` (3dd1d77) with the same script, `seeds/knap-*.txt` on this branch.

## Before the change (`main`, seeds 11 and 12, the measurement in T-031)

Founders knap a great deal (17,000–25,000 blows a seed in 20 days), mostly with light things: the thing struck with a median 0.16 and 0.31 kg, a blow a median 4.2 and 8.4 J at 3.3's 8 m/s. Under §2.15's old rule (a floor of 3 J for flint and 10 J for quartzite reaching the piece, then 2 g a joule) light hammers never flaked flint, and no quartzite flake under 20 g could form. No blow of a sparking pair was struck in either seed.

## Seeds 11–18, 20 days, against `main`

| | `main` | knapping fitted |
|---|---|---|
| knapping blows | 373,250 | 375,300 |
| a knapping blow, J (median by seed) | 4.2–8.4 | 0.6–2.7 |
| pieces broken off (tally) | 16,215 | 21,757 |
| flint flakes (median g by seed) | 4,848 (9–16) | 6,832 (4–10) |
| quartzite pieces (median g by seed) | 4,825 (23–27) | 10,418 (2–5) |
| keen pieces (edge ≥ 0.5) | 8,333 | 15,564 |
| wood broken | 5,665 | 3,897 |
| blows of a sparking pair: knapping, full swings | 100, 160 | 200, 90 |
| fires lit by acts | 1 (seed 16, knapping) | 8 (seed 16: 4 knapping, 4 full swings) |
| alive at day 20 | 657 | 684 |
| deaths: thirst, animals, blows | 79, 40, 17 | 62, 31, 16 |
| meat eaten, kg | 65 | 46 |

What changed for certain is the knapping itself: blows a quarter as hard, about a third more pieces, flakes about half the mass for flint and a tenth for quartzite (the old rule could not make small quartzite flakes), nearly twice as many keen edges, less wood snapped. The fires (8 against 1, all on one seed, from about the same number of sparking blows) and the differences in the living and the dead are within what different random draws give: every draw after the first knapping blow differs between the two versions, so no seed-by-seed difference is attributable to the change.

## Not measured

Whether keen flakes are used: meat cut with an edge is not tallied apart from meat eaten by hand. What becomes of fires lit by acts (they burn as any fire does, §2.16).
