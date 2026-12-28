# 4.4o: whom one misses — results

2026-12-28, Opus 5.6 (the owner's chat session, [F]; D-144). Preregistered before any of these worlds was run (`preregistration.md`); run on GitHub's machines (D-140) from the commit that holds it; the analysis is the one written there. All numbers: `logs/analysis.md`.

**Built:** the absence of the three persons one is closest to is felt, not of everyone one has any bond to (`DESIGN.md` §5.19). Love is a drive these minds are given. Nothing here says that love, or a village, emerged; what is measured is what the given drive does.

## Part A: sixteen villages (seeds 1033–1048), each copied into seven futures with nobody brought home; years 3 to 5

| who is missed | in company, waking | at home at night | ... and where hunger and thirst are not felt: company | at home at night |
|---|---|---|---|---|
| **the three closest, as built** | **61%** | **59%** | **46%** | **40%** |
| everyone, as before | 45% | 39% | 31% | 27% |
| no one | 47% | 42% | 26% | 24% |
| the three closest by E0's script | 66% | 63% | | |

| test | expected | found | 95% | villages | p, Holm |
|---|---|---|---|---|---|
| 1. company, built less everyone | +0.15 to +0.30 | **+0.156** | 0.113 to 0.199 | 16 of 16 | 0.0001 |
| 2. at home at night, built less everyone | +0.10 to +0.25 | **+0.206** | 0.147 to 0.266 | 16 of 16 | 0.0001 |
| 3. company, everyone less no one | none | +0.010 | −0.043 to 0.063 | 9 of 16 | 0.71 |

- **It does what the owner said yes to.** Missing everyone was again as good as missing no one; missing the closest three brings people home, in every village.
- **A little weaker than E0's script** (company −0.050, −0.092 to −0.008), which chose the three by hours in contact and not by the bond as it stands. The bond is mostly hours in sight, so in a crowd the closest are partly whoever is always there (D-139).
- **Still a crowd at a place, not a group:** company beyond what sharing a place brings does not move (−0.000, −0.012 to 0.011).
- As many live either way (47.9 and 47.9 people after five years).

## Part B: founders (seeds 107–122, 48 runs an arm)
No difference, as expected: 1,953 against 1,920 of 4,800 alive at day 48 (p 0.53); within 150 m of anyone in 5.5% of hours in both. Founders in the wild seldom hold more than three bonds (13% of the hours of those who can feel any).

**Merged by its rule:** tests 1 and 2 hold, and founders do not live fewer.

## Run again
`node experiments/P4-closest/village.ts <seed>` (25 to 40 minutes), `node experiments/P4-closest/founders.ts <seed> <C|C0> <throw>` (15 s); `run-villages.json` and `run-founders.json` send them to GitHub's machines; then `analyse.ts`.
