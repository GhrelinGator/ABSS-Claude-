# 4.6d: what keeps a villager warm? — preregistration

Written and committed 2026-12-29 before any of this step's runs (`docs/ROADMAP.md` 4.6d, side item 31 widened; D-152). A measurement: nothing in `src/` changes, nothing social is claimed. Opus on an [F] step (D-034), listed for a Fable look.

## Why

On the ladder (`experiments/P4-ladder/`, 2026-12-28) a village without the script's warmth (`warmth-0`) loses 0.63 a village-year, cold 43 of its deaths, and half the warmth does not hold it (−0.34). In the kept world cold was the term that most often beat a walk toward a person (+0.22), and a body within 0.5 m covers 12% of another's skin (`DESIGN.md` §3.9, §3.9.2). Nobody has measured whether lying by someone warms a body enough to matter, whether villagers do it, or what their minds expect of it.

## What is run

1. **`worth.ts`, by script** (bodies alone, no world, no mind; `experiments/P4-infant-cover/cover.ts`'s rig): bodies asleep from 18:00 to 07:00 through side work 21's four measured nights (`../P4-founder-spending/logs/nights-1[1-4].json`, the founders' Lake Eyasi temperatures, which villages share) with 0, 1, 2 and 3 bodies of their own size against them (contact 0, 0.12, 0.24, 0.36), and a grown woman with a small child against her. Bodies: the Hadza-like man and woman of `tests/fixtures/bodies.ts`, children of 8 and 4 years, a toddler of 1.5 years and a baby of half a year (masses from §3.13.2's growth at the founders' build, written in the script). Read: the night's cost (heat made by shivering plus heat drawn from the body's store, kcal), the share of the night shivering, the mean of the cold drive's shivering part (shivering ÷ its most), the lowest core, alive or not.
2. **`warm.ts village <seed>`, valleys 1001–1008** on GitHub's machines: each raised exactly as the ladder raises it (`experiments/P4-ladder/ladder.ts`), then the ladder's rungs `whole` and `warmth-0` for four years each, watched by `instrument.ts`. The watched hashes must equal the ladder's for the same rungs on the same `main` (the ladder sent after 4.6b, `results/ladder`); the instrument draws from no stream of the simulation and writes nothing it reads.
3. **`warm.ts kept <seed>`, seeds 1065–1072** (fresh), the kept world's `KL` (`experiments/P5-kept-world/apart.ts`: the pipeline as on `main`, 100 founders in a 3 km disc, the `hold` floor copied unchanged), 96 days, run bare and watched; the hashes must be equal.

**What the instrument reads**, each tick after the mind (so the body as the last tick left it), for every person, by age (under 1, 1–2.5, 2.5–15, 15 and over), hour and contact (none; a small body against a big one, under 0.06; one body, 0.06–0.18; two or more): ticks, asleep, shivering kcal, the cold drive, core under 35 °C; by part of the year (eighths) and night; and at sleepers, the air, radiant temperature and wind by hour and part of the year. **Every death** with its cause, age, hour, day of the year, contact now and over the 6 hours before, the nearest living person, the mother and how far, asleep or not, fat, lean, core and the air. **At every choice** it recomputes each candidate's weight and the draw as `choose()` does (after 4.6c's instrument) and stops if any differs, then: (a) at each **sleep or rest drawn**, what the act was predicted to do to cold, what the keys of the persons within 0.5 m and of the nearest person in sight hold for that act on cold (their context keys, `DESIGN.md` §4.7.3), and the self key's; then what the act did to cold by its end and over the 6 hours from its start, and the contact during it; (b) at each **walk toward a person drawn** (approach and follow in sight; touch apart), every drive's prediction against what came by the act's end and over the 6 hours from its start, and the contact in those hours; (c) at choices that **held a walk toward a person and drew something else**, the winner's predictions and the best walk's, and for one in eight of them what came over 6 hours.

**Night** is 19:00 to 06:00. "In contact" is a contact share of 0.005 or more.

## Predictions (before any run)

1. **What a body alongside is worth** (`worth.ts`): one body of its own size against a sleeping adult saves **100–300 kcal** of a measured night's cost, 10–25% of it; two and three about two and three times that. For the children, a similar share. The baby with 12% of its skin against someone still loses core below 35 °C on the coolest night (side work 25 needed 72%).
2. **Who dies of cold in `warmth-0`** (pooled over the valleys): over half are under 2.5 years (placed on their mothers by the script, so in contact at 12% of their skin, or orphaned and alone at home); 80% or more die between 19:00 and 07:00; more in the cooler half of the year than the warmer. Of those 2.5 years or older, three quarters or more had no contact in the 6 hours before.
3. **Hours of contact by night**, persons 2.5 years and older: under 10% of night ticks in `warmth-0`, and within 3 points of `whole` (cold does not bring them together).
4. **Does contact lower the cold felt?** Sleepers 15 and over at night: the mean cold drive with one body against is lower than with none by **0.05 or more**, at the same hours (a mean over hours weighted by the ticks with contact).
5. **What minds expect:** at sleeps drawn with a person within 0.5 m, the keys of those persons on that act hold a cold change within ±0.02 of 0 on average, a quarter or less of what the act with contact brings over the act against without it.
6. **Walks toward a person** (item 31; villages at night and the kept world): predicted to bring cold no lower than the acts that beat them; over the 6 hours from their start, contact in under 15% of the ticks; what they bring to cold over 6 hours is no better than what the winners bring, by more than 0.02.

## How it is read (fixed before the runs)

- **Company warms** if prediction 4 holds (0.05 or more). Then: **minds learn it** if the persons' keys on sleep hold at least half the difference contact makes to what a sleep brings; otherwise **they do not**, and why is read from the instrument and the code (how often a sleep has a person within 0.5 m, a context key's share of the prior, 0.1, and what the self key takes), classified by `GUARDRAILS.md` §4: a bug is mended; a number of minds out of line with a source is the owner's to hear about (a missing mechanism in minds is asked, not built, D-113).
- **Company does not warm enough to matter** if the difference is under 0.02: then §3.9.2's 12% a body is the number to read against its source (huddling in Gilbert et al. 2010; skin-to-skin contact in people), a number of bodies, mended without waiting if out of line (D-034).
- Between 0.02 and 0.05: reported as small; both readings above are written and neither is acted on alone.
- Deaths of babies placed on their mothers are read against side work 25 (12% of a newborn's skin is not enough on these nights); that number is named in `RISKS.md` already and is not changed by this step.

## Limits, said before

Contact as built counts bodies within 0.5 m, and persons are points, so "against someone" is "at the same spot". The script places infants under 2.5 on their mothers each tick and sets everyone down at dusk at random within 40 m of home. One throw of the dice a valley. Lessons a sleep teaches are shared out among the keys present by their variances; the instrument reads keys, not why a key holds what it holds.

*Amended 2026-12-29, before any village or kept-world result was read (the first send was cancelled while queued):* the per-tick grid also sums the cold drive and shivering over sleepers alone, since prediction 4 is about sleepers and those awake at night are walking and mostly alone. Nothing else changed.
