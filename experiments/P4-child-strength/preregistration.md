# P4-child-strength: how hard does a child hit? (side item 39) — preregistration

Written 2026-12-29 (US Central, after midnight) by Opus 5.5, an unattended run ([O]; `STATUS.md` side item 39, D-153: the worst rung by a route that needs no answer), after the sources were read, T-054 was logged and built and its unit test passed, and **before any run below**. Nothing social is measured or claimed; nothing is tuned toward survival (T4): T-054 moves a number of bodies toward measured grip strength.

## What was read (`docs/RESEARCH.md`, "Blows, children's strength and small bodies")
- **Children's strength:** Dodds et al. 2014 (twelve British studies, 60,803 grips): boys' medians 8 kg at 5, 17 at 10, 29 at 15; men's peak 51; girls alike until adolescence. Through the model's frame curve a boy of 5 was 0.46 as strong as a founding man; measured, 0.16. T-054 gives every year from 3 to 15 the measured share (0.24 at 3, 0.38 at 5, 0.61 at 10, 0.78 at 15), joined to adults at 20.
- **What kills a small body:** no measurement of lethal blunt energy found; falls bound it only under a reading of how much of a fall's energy a body takes as a blow would land it (Chadwick et al. 2008; Claudet et al. 2013; Hajiaghamemar et al. 2019). §5.8.4's 8 J a kg is left as it is.
- **What share of full strength a blow at a person carries:** nothing found in PubMed that measures it; a strike stays a full swing (§5.8.11 item 3: choosing how hard to strike would be a mind mechanism).

## Arms
**A. Founders**, seeds **1073–1088** (never run; 1065–1072 were 4.6d's kept world), 100 founders in a 3 km disc, 48 days, the Hadza's temperatures (D-068), throws 0–2 (D-126), 48 runs an arm, with `experiments/P4-animal-deaths/count.ts` (read-only):
- **C**: `SIM_PIPELINE` on branch `side-blow-energy` (T-054).
- **M**: the same script from a checkout of `main` (the null model). Same land, weather, founders and dials.

Founders are 18–35, so T-054 reaches only those under 20 (about an eighth, 4–9% weaker) and any child born.

**B. Villages**, after the merge: the ladder (`experiments/P4-ladder/run.json`, valleys 1001–1008, four years, every rung) sent from `main` to GitHub's machines and read by the next run against the ladder after T-053 (2026-12-29).

## Predictions
p is an exact two-sided sign-flip over the 16 seeds, each seed's three throws summed.
1. **Founders barely move:** alive at day 48 in C within 100 of M's (of 4,800; D-126's measure of luck), and deaths by blows within ±10 of M's. Hashes of C and M differ on most seeds (an 18- or 19-year-old's strength is read in the first hour).
2. **Villages, `healing-0`:** deaths by blows at most half the 50 of the ladder after T-053 (25 or fewer), and births less deaths a village-year above its −1.22.
3. **Villages, other rungs:** every rung's births less deaths within 0.3 a village-year of the ladder after T-053, but safety's, food's and water's, where children now hold less (25 kg × strength) and gather smaller portions: these may fall, by at most 0.5.

## The rule
**Merged if the unit tests pass,** whatever 1–3 show: T-054 is a number of bodies brought to its source (D-034), not a number moved toward survival. If prediction 1 fails (founders move by more than chance), it is diagnosed before anything else is built on it, and reported; it is not reverted for moving survival either way. Prediction 2 and 3 are read by the next run from the ladder; nothing is changed after seeing them unless a further number is out of line with a source, under its own log entry.
