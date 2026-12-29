# 4.6d2: how much of a held newborn is covered? — preregistration

Written 2026-12-29, before any run counted here. Opus on an [F] step (D-034); listed in `docs/SECOND_LOOK.md` when it merges.

**What changed** (T-055, `DESIGN.md` §3.9.2 item 3): two bodies within 0.5 m cover 12% of the smaller skin, as before, except where the smaller can lie on the larger's front (smaller skin ≤ 0.26 × larger): then 19.5% (Delanaud et al. 2023's newborn manikin prone in skin-to-skin care), once, with the most counted 43.5%. `exposureSystem({ lieOn: false })` computes exactly what `main` did before (tested: a run with no body that small hashes the same on and off). The sources read are in `results.md` §1.

**Already seen, so not counted:** `worth.ts village` (by script, the villages' own nights: a 3.3 kg newborn dies at 12% after 4.0 and 3.0 hours, at 19.5% after 4.7 and 3.7; lives one night of two at 43.5%; a 2.9 kg newborn dies at every share up to 43.5%; a baby of half a year lives one night of two at 12% and both at 19.5%). Smoke tests of `held.ts`: valley 1089 for one year (no birth, both arms' hashes equal) and valley 1090 for two years and a third of a year after (both arms; seen). So 1089 and 1090 are not used.

## The run

`held.ts <seed> <built|off>` for valleys **1091–1098** (fresh: 1–138, 901, 1001–1090 used before), on GitHub's machines (`run.json`). Each valley is raised as the ladder raises it (E0's script, 25 years, warmth given) under its arm from the first tick, then runs the ladder's `whole` and `warmth-0` for four years each, watched by 4.6d's instrument. A valley without a site is reported and left out (as the ladder does). `analyse.ts` → `logs/analysis.md`.

## Checks

- In every watched run, every choice recomputed and the act begun equal to the one drawn (the instrument's check).
- The two arms' hashes are equal until the first birth in a valley (shown on 1089 for a year without births).

## Predictions (pooled over the valleys with a site, `warmth-0`, unless said)

1. **Newborns still die of cold:** deaths of cold under 30 days with the rule at least 0.8 × those without (by script the share gains a newborn about 40 minutes and no night).
2. **Older babies gain:** deaths of cold from 30 days to 1 year with the rule no more than without.
3. **Cold stays the first cause** of death in `warmth-0` in both arms, and those under 30 days are most of the dead of cold in both.
4. **Growth** (births less deaths a village-year) with the rule within 0.3 of without.
5. **`whole`:** no death of cold in either arm.
6. **The rule reaches them:** the mean share of skin covered over their last 6 hours of newborns dead of cold at least 0.05 higher with the rule than without.

A miss on 1 (newborns living through nights the script says kill them) would mean the villages' nights or contact differ from what `worth.ts` was given: read why before anything else. Nothing here is a social measure; survival is read, not tuned (T4), and nothing moves toward it: the share is the source's, whatever these runs show.

## After

Write `results.md` §2 and classify what is left by the nudge protocol (`GUARDRAILS.md` §4). If newborns still die with the source's share, the next broken link is what a naked newborn in the open needs that the world or minds don't give (a covering, a fire, its own posture), not this number. Then the ladder from `main`.
