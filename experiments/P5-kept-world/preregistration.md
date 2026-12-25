# Preregistration: P5 kept world, what keeps living agents apart? (side item 29)

- **Date written:** 2026-12-25, before `apart.ts` was run on any of seeds 11–26 (unattended run, side item 29, [F] on Opus). Before it, the instrument and the floor were checked only on the development seeds 7 and 8 (below).
- **Commit:** the branch `side-kept-world` at the commit that adds this file; `src/` as on `main` after side item 26 (#101). Nothing in `src/` changes in this item.
- **Author/model:** Claude Opus 5.5. A Fable session should re-check the bars below (`SECOND_LOOK.md`).

## Question

The owner's pilot (`PILOT.md`, D-125) kept founders from starving and drying out by script: ten times as many lived two compressed years (350 of 800 against 34), yet signals reached the one addressed as rarely (4% against 5%), no word was understood by two persons, conceptions went from 5 to 8, and animals killed more (249 against 147). Until then the plan had assumed that the social checks fail because founders die (D-118, D-123). D-126 found that founders placed within 100 m of one another are as far apart by a year's end as those placed within 3 km. This item measures, in a world where founders are kept alive, **how often a living person has another near, who goes toward whom and what beats it, why the one addressed does not attend, and why animals kill more**, with 4.4l (where a person was last seen, D-127) on and off, and names the first broken link. A measurement, experiment only: nothing is tuned toward contact or survival (T4), and nothing social is looked for.

## The floor, and what the development seeds showed

The pilot's floor (30 kcal a tick into the gut while fat is under 3 kg; water never more than 5% short) leaked: 82 of 800 starved. On seeds 7 and 8 (96 days) it let 11 and 10 founders starve, every one a woman whose lean mass had fallen to 2/3 of built (§3.8's starvation line) with 3.0–4.6 kg of fat still on her: Forbes's rule takes lean as fat falls, so a small body reaches the line before its fat reaches 3 kg. **The floor here (`hold`) also feeds a body whose lean mass is under 0.8 of built**; on seeds 7 and 8 it let 1 and 0 starve. Bodies under 15 kg lean are left alone, as in the pilot (none is a founder). The floor feeds without the act of eating and lowers hunger and thirst, so choices are not a plain founder's (a limit, not a flaw: the question is what else keeps them apart).

The development runs also showed (seed 7, kept): another person within 150 m in 12% of living founder-hours in days 1–24 and about 2% in days 25–72; a calling speaker's addressee in an act begun before (no choice that tick) in 77% of the ticks it is signalled at; 31 of 46 founders killed by animals with lean under 30 kg (the wolves' bound, `ENCOUNTER.wolfPreyLeanKg`, §2.17). A **high floor (fat under 6 kg or lean under 0.95 of built)** on seed 7 left no founder-day under 30 kg lean and 18 deaths by animals against 46. So a fourth arm, KH, is added to test that route. **The predictions below were written after seeing these two seeds.**

## Conditions

| Arm | What changes | Everything else |
|---|---|---|
| KL | the pipeline as on `main` (4.4l on) + the floor `hold` | identical |
| KL0 | `mindSystem(createMemory, { lastSeen: false })` (§5.18.6's null) + the floor `hold` | identical |
| KH | as KL with the high floor (fat under 6 kg or lean under 0.95 of built) | identical |
| PL | the pipeline as on `main`, no floor (the plain world) | identical |

Seeds 11–26, 100 founders in a 3 km disc, Lake Eyasi's temperatures (D-068), **96 days** (two compressed years, as the pilot). The floor runs after every other system.

**The instrument** (`apart.ts`, experiment only): 4.4h's pass-through wrapper on the mind's predictor as side item 28 brought it up (`../P5-signal-route/route.ts`). At each choice of a founder it recomputes every candidate's value and softmax weight exactly as `choose()` does and the draw, splits each value into its terms (the eight drives, the pain spread, curiosity, the unmet need, restlessness, the innate term), and keeps what wins and the mass by category. A read-only system before the mind notes who is being called (a speaker in a signal act, going, within 23 m of its addressee as the tick begins). After every tick it reads founders' bodies, places and acts, the ticks a founder is stood signalled at, and each founder's death with its cause, its body and its nearest company (another person of 20 kg lean or more, `ENCOUNTER.companyLeanKg`) the tick before. Each hour it finds every living founder's nearest living person, and the same under two nulls: **scatter**, the same persons placed uniformly over the disc they occupy (radius √2 × their RMS distance from their centroid), and **lag**, every other person where it was 24–72 hours before (a lag drawn for each; from day 4). It draws nothing from the simulation's streams (the nulls use the script's own seeded stream). **Checks:** every recomputed weight equals the choice's own and every act drawn equals the act the body began, or the run stops; each run's state hash at day 96 equals that of the same arm and seed run bare (no instrument; a system of the watcher's name that does nothing, since the hash covers the pipeline's names), all 64 pairs, or nothing from that run is reported.

## Measures (pooled over the 16 seeds, by 24-day windows; the primary window is days 49–96)

1. **Company:** the share of living founder-hours with another living person within 150 m (the range at which a person is told apart in daylight, `PERCEPTION.individualM`) and within 23 m (voice range), observed, scatter and lag; day and night. At choices: the share of looks that name another person, and one within 23 m.
2. **Toward:** at choices that hold a walk toward a person in sight (approach, follow): its share of the softmax, how often it wins, what wins instead, and the winner's terms less the best such candidate's, averaged over the choices it lost. The same for a walk to a person's last spot (KL, KH). Who goes toward whom: the chooser's sex by the target's.
3. **The one addressed:** signals at founders begun, those that reach voice range, those delivered; each tick a founder is stood signalled at, by its state (delivered, asleep, chose this tick and not attend on the speaker, attending, in an act begun before, and that act's category); at the choices it makes while called, whether the speaker is named in its look and attend on the speaker is a candidate, that candidate's share, what wins, and the terms it lost by.
4. **Animals:** founders' deaths by animals per 1,000 living founder-days; founder-days with lean under 30 kg; victims' lean, sex and nearest company. KL, KH and PL side by side.
5. **Reported:** alive by day, deaths by cause, matings done and conceptions, tokens understood by two living persons at days 48 and 96, the floor's kcal and water, hours a founder-day in each category.

## Decision rules

**The floor holds** in an arm if starvation and dehydration together kill at most 16 of its 1,600 founders (1%) in 96 days. If it does not hold, that is reported and the measures stand (they are of the living).

**The first broken link** (KL, days 49–96, pooled), the first of these whose bar is not met [each bar an estimate, for a Fable look]:
1. **Company:** another living person within 150 m in at least **25%** of living founder-hours. (A forager band sleeps in one camp every night and spreads by day; 25% is far below that, a bar for being near others at all.)
2. **Going toward:** at choices whose look names a person and that hold a walk toward one, the walk wins at least **5%**.
3. **Attention:** at least **25%** of signals at founders that reach voice range are delivered.
4. **Words:** at least one token understood by two living persons at day 96, on any seed.

**Animals, the route:** wasting is shown to be the route of the kept world's extra deaths by animals if both (a) KL's founder deaths by animals per 1,000 living founder-days, days 1–96, are at least 1.5 times KH's and (b) at least half of KL's founders killed by animals had lean under 30 kg. Otherwise not shown.

**4.4l on and off** (KL against KL0): company and alive at day 96 reported side by side; differences in the count alive are read against D-126's chance (about 43 of 1,600 on sixteen groups at day 48), with no rule.

## Predictions (written after seeing seeds 7 and 8, before seeds 11–26)

1. **The floor holds** in KL, KL0 and KH (at most 16 of 1,600 each).
2. **Company is the first broken link:** another person within 150 m in under 5% of living founder-hours in days 49–96 (seed 7: about 2%), more often than the scatter places them, about as often as the lag null.
3. At choices with a walk toward a person, the walk wins under 5%, losing mostly to eating, and the winner's largest term over it is cold or fatigue relief (seed 7: cold +0.32, fatigue +0.09).
4. The one addressed is in an act begun before in most ticks it is signalled at, so it seldom chooses then; when it chooses, attend on the speaker is a candidate and loses (under 10%).
5. **Wasting is shown to be the route** of deaths by animals: KL's rate at least 1.5 times KH's, and most of KL's victims under 30 kg lean.
6. KL and KL0 within chance of each other in the count alive at day 96; spot walks win under 0.5% of choices that hold one.
7. No token understood by two living persons at day 96 in any arm.

## What this does not measure

Why founders scatter in their first days from where they start (D-126 ruled out the start itself), what a mind learns from company, and anything past 96 days. If company is the first broken link, the terms that beat going toward a person name where the next look goes; that next step is named in `results.md`, not built here.
