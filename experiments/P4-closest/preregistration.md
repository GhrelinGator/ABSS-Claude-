# P4-closest: whom one misses (4.4o) — preregistration

Written 2026-12-28 by Opus 5.6 (the owner's chat session, [F]; D-143) after the change was built (`DESIGN.md` §5.19; T-051) and its unit tests passed, and before any run on the seeds below. While building it, one young village (seed 901, raised 4 years, opened 1) and one founders' world (seed 59, 24 days) were run, both seeds used before.

E0 tested, by script, missing one's three closest against missing everyone (D-142: company +0.227, nights at home 47% against 25%). The question here is whether **the simulation's own mind** now does what the script did, and whether anything is worse for it. Love is a drive minds are given; nothing here says that love, or a village, emerged.

## Part A: villages (`village.ts`)
**Seeds 1033–1048** (never looked at): each raised by E0's script to its second generation (25 years), then copied to the bit into seven futures of five years, with nobody brought home and no wolves or big cats:

| | food and water met only at home (`home-`) | neither felt (`free-`) |
|---|---|---|
| `built` | the three closest, as the mind now has it | same |
| `everyone` | `closest: false`, as it was | same |
| `none` | no bonds, no one missed | same |
| `script` | E0's three by hours in contact | – |

Bonds and the drive's strength are E0's in every copy (`attachmentStrength` 1, `separationSensitivity` 0.46). Read: years 3 to 5, each village's mean; a village counts if it has a site and at least 20 people when the gates open. *Company*: the share of waking hours with someone within E0's distance; *at home at night*; *beyond chance*: company less what sharing the same places on other days would bring (`E0-what-holds-people/watch.ts`).

**Tests** (exact two-sided sign-flip over villages; Holm over the three):
1. **Company, built less everyone, over the two needs: higher.** Expected +0.15 to +0.30.
2. **At home at night, built less everyone, home-: higher.** Expected +0.10 to +0.25.
3. Company, everyone less none, over the two needs: no difference (E0: +0.001).

**Estimates,** no test: built less script (expected within 0.05 either way); company beyond chance, built less everyone (expected within 0.03: a crowd at a place, not a group); alive after five years.

## Part B: founders (`founders.ts`)
**Seeds 107–122** (never looked at), throws 0–2, 100 founders, 48 days, the Hadza's temperatures: **C** as built, **C0** `closest: false`.
Expected: **no difference** in founders alive at day 48 (within luck, about 25 of 1,600 a throw; D-126), nor in company: founders are alone nearly all the time (within 150 m of anyone in 3% of hours in the rehearsal) and few hold more than three bonds.

## The rule
**Merged if tests 1 and 2 hold** and founders do not live fewer (p < 0.05). If 1 or 2 fails, the change does not do what the owner said yes to: diagnosed before anything is merged. No number (three, the drive's strength) is moved for any of it.
