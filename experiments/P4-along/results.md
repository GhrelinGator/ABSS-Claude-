# 4.6f: what would make people go *along*? — results

Read `preregistration.md` first. `logs/analysis.md` is written by `analyse.ts` from `out/` (kept on the branch `results/along`, `compute/along` at 1351a6f, from 36cbfe1). Read 2026-12-29 in 4.6f-read (D-161), Opus 5.5, an unattended run.

## What ran

Valleys 1123–1130, all eight with a site and 20 or more people (47, 42, 44, 44, 43, 46, 49, 48 when the gates opened), each raised 25 years with the simulation's own mind and copied into 13 futures: `home-`, `none-` (5 years) and `wells-` (1 year) for `built`, `along`, `reach` and `soon`, and `wells-strangers`. Four machines, 19–37 minutes each. Smoke tests on seed 7 ran before the predictions were final and changed the design (the arm `soon` was added): stated in the preregistration.

## Against the predictions

| | predicted | found | held? |
|---|---|---|---|
| A1 `along` | company beyond chance within ±0.01 of `built` | +0.005 (4 up, 4 down) | yes |
| A1 `reach` | +0.01 to +0.05, 6 of 8 higher, p ≤ 0.05 | +0.003 (6 up, 2 down; p 0.66) | **no** |
| A1 `soon` | +0.01 to +0.05, 6 of 8 higher, p ≤ 0.05 | −0.008 (3 up, 5 down; p 0.32) | **no** |
| A2 `soon` | pairs at a well together higher in 6 of 8, p ≤ 0.05 | +0.002 (5 up, 2 down; p 0.81) | **no** |
| A2 `reach` | higher in 5 of 8 | −0.008 (2 up, 4 down) | **no** |
| A2 `along` | within 0.01 of `built` | −0.014 (1 up, 5 down; p 0.09) | **no**, by 0.004 |
| A2 `built` | within 0.01 of strangers | +0.008 (5 up, 2 down) | yes |
| A3 | at home at night within ±0.05 of `built`, every arm | −0.033, −0.024, +0.004 | yes |
| A4 | alive at the end of the wells year within ±10%, every arm | 372 against 372 in every arm | yes, and it tells nothing (below) |
| A5 | no look differs from the built value | 0 of about 33 million looks | yes |
| A5 | the arm raises the drive at under 1% (`home-along`), 2–10% (`home-reach`), 1–5% (`home-soon`) of looks | 0.96%, **12.5%**, 3.7% | `along` and `soon` yes; `reach` **no** (more often than predicted) |

**A1 and A2 fail for every arm.** Missing the three closest by distance while they are still in sight (`along`, `reach`), or at once when they pass out of sight (`soon`), does not raise company beyond chance or leaving together for a well. So nothing goes to the owner as a question (the preregistration's rule), and D-153's bar is not reached for.

Beside the predictions, not past chance: company as lived is lower with every arm (−0.025, −0.017, −0.021; 6, 5 and 6 valleys of 8 down; p 0.12, 0.23, 0.09), and home at night lower with `along` and `reach` (6 and 5 of 8 down). Pairs at a well together are few in every future (5–34 of 640–2,900 pairs, under 0.025), so A2 tells arms apart only by a few pairs. **A4 is empty:** every wells future of a valley ends with the same number alive, strangers included, and never fewer than at the gates, so the year lost nobody any arm could tell apart.

## Which link stops it

The preregistration said the result would name the link: whether the drive rises, whether walks toward the closest are chosen when they draw away, and whether those walks are learned to ease it. **The first link is where most of it stops, and the instrument measured only that one:**

- **The closest are touching or gone.** Of the three closest at each look, 33–50% were within 0.9 m (lying or carried against) and 44–64% out of sight, in every arm's futures; 0.9–61 m held 2–6%, 61–150 m under 1%. Distance in sight has little to act on.
- **The drive is already held up by those out of sight.** Absences combine as independent (§5.12.4: 1 − Π(1 − …)), so one closest person long out of sight keeps the drive near its level whatever the others do. The built drive at looks averages 0.47–0.57; the arms raise that mean by at most 0.014 (`home-reach`, raised at 12.5% of looks), and `along` and `soon` by 0.000–0.006.
- **Choices did change.** No arm's future ends in `built`'s hash in any valley, so the raised drive moved choices; it did not move company. Whether those choices were walks toward the one drawing away, and whether they eased it, this instrument does not count (side item 45, a measurement, if wanted).

## Classified

**(d), a genuine negative result for this mechanism** (`GUARDRAILS.md` §4): under these conditions, absence felt by distance in sight, or at once out of sight, does not make people go along. It changes nothing in `src/` and asks nothing. What the pilot does show is a fact about the rig: closest persons are seldom at a middle distance, so any pull that acts on distance in sight acts seldom. Nothing was tuned.

## Limits

One throw a valley; eight valleys. The arms are a script's reading of one source (Anderson 1972, toddlers and seated mothers in London parks), applied to everyone, adults too, with no source for adults or mates. `soon` replaces §5.12.4's hour with a single look, an estimate set beside the one used. Nothing social is claimed.
