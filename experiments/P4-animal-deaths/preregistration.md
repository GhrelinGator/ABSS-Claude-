# P4-animal-deaths: how often do animals kill a lone person? (4.6b) — preregistration

Written 2026-12-28 (US Central, night) by Opus 5.5, an unattended run ([O]; `ROADMAP.md` 4.6b), after one look at founders as built on seeds 123–138, throw 0 (`logs/analysis-first-look.md`, disclosed below), after T-053 was logged and built and its unit test passed, and **before any run on the seeds below**. Nothing social is measured or claimed; nothing is tuned (T4): the change moves no number, it reads size from the column §2.17 meant.

## What the first look found (seeds 123–138, throw 0, `main` as built)
364 of 1,600 founders died of animals in 48 days, 0.0063 a founder-day (2.3 a founder-year: hunts run on real days, §2.13). Big cats 210, all hunting, all by night, all alone; wolves 151 (149 hunting), **every one of the 149 under 30 kg lean, 137 of them women** shrunk from 34 kg by hunger; aurochs 3, answering blows. Founders are alone (no one of 20 kg lean within 50 m) in 97% of hours.

## Question
With wolves reading a person's size from the lean it has grown to (`leanBuiltKg`) rather than what hunger leaves (`leanKg`), T-053, what changes in founders' deaths?

## Arms
**Seeds 1049–1064** (never looked at), 100 founders in a 3 km disc, 48 days, the Hadza's temperatures (D-068), throws 0–2 (D-126), 48 runs an arm:
- **N**: `SIM_PIPELINE` as built on branch `milestone-4.6b` (T-053).
- **M**: the same script run from a checkout of `main` before T-053: the null model. Same land, weather, founders and dials.

## Measured (`count.ts`, read-only; `analyse.ts N M`)
Deaths by animals by killer (big cat, wolves, aurochs, deer), hunting or answering a blow, by night or day, alone or not, and the lean mass and sex of the dead; founder-hours alone by night and by day; cats' and wolves' strikes and kills of persons and of deer; deaths by starvation, thirst and blows; alive at day 48. Hashes of N and M part when wolves first choose differently and not before (not checked: a run's hash is at day 48 only).

## Predictions
p is an exact two-sided sign-flip over the 16 seeds, each seed's three throws summed.
1. **The change does what it is for:** deaths by hunting wolves are at least 80% fewer in N than in M (p < 0.05); in N none of the dead taken by hunting wolves has a grown lean of 30 kg or more and is not lame (checked by the unit test; here read as: wolf deaths in N are only of the lame).
2. Deaths by hunting cats are within ±25% of M's (cats read no size); not tested for p.
3. Most women spared by wolves are starving: deaths by starvation and thirst together rise in N by at least half of the fall in wolves' deaths.
4. Alive at day 48 is higher in N by less than the fall in wolves' deaths; not tested for p (D-107: arms differ by chance about as much).

## The rule
**Merged if 1 holds,** whatever 2–4 show: the change reads the column the design meant (a bug's fix, D-034), not a number moved toward survival. If 1 fails, it is diagnosed before anything is merged. No number of wolves, cats or persons is moved for any of them. After the merge the ladder (`experiments/P4-ladder/run.json`) is sent from `main` (STATUS: after a merge that changes the world).

## Cats (read, not changed in this run)
The first look's cats are compared with sources in `results.md`; whatever that comparison says, nothing about cats is changed in this run, and a change, if one is warranted, is its own step with its own preregistration.
