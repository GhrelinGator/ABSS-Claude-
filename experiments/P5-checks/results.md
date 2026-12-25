# Results: 5.5, Phase 5's checks within founders' lives

- **Date:** 2026-12-25 (US Central), Opus 5.5, unattended run, [F] on Opus (D-034).
- **Preregistration:** `preregistration.md` (commit `0a72ca7`), written before any real run; the detectors and scripts are those of `30ecfde`, unchanged. Nothing was changed after a statistic was seen.
- **Runs:** seeds 11–26, 48 days, 100 founders in a 3 km disc, the Hadza's temperatures; S (the real pipeline, 5.4 as built), N (`signals: false`), C0 (`coining: false`), L0 (no darkness penalty to sight). Logs: `logs/runs.txt` (one line a run, with its hash), `logs/analysis.md` (every table). `node experiments/P5-checks/checks.ts <seed> <S|N|C0|L0>`, then `node experiments/P5-checks/analyse.ts`.
- **Nothing in `src/sim/` changed.** S is 5.4's T seed by seed (264 alive at day 48), N is 5.4's N (278); what `checks.ts` recorded matches the tallies exactly (2,580 signals begun, 148 messages taken in).

## Summary

| Check | Outcome |
|---|---|
| D5, lexicon convergence | **Not testable at this size**: no token understood by two living persons at day 48 on any seed (needs 20 pairs, 4 seeds), nor on any day of the 48 |
| Dialects | **Not run**, as preregistered: founders start in one disc, and no token is shared |
| D9, absent referents at night | Testable (304 messages at night, 2,276 by day, 402 absent). **Not present:** (1) and (2) not met; the absent share is lower at night (0.128) than by day (0.159) |
| D9, near a fire | **Not testable at this size**: no message near a fire (no fire was lit in any run) |
| Recruiting | **Not testable at this size**: 1 of 148 messages taken in was followed within 6 hours by the listener's strike on a deer or aurochs (needs 20); no deer or aurochs was killed by a person in any arm |

**No social phenomenon is claimed.** Predictions held for D5, near-fire and recruiting; **D9's did not**: more messages were said at night than predicted (304, against fewer than 20), and the dark did not raise their absent share, in S or without the darkness penalty.

## D5, lexicon convergence

S's living held 32 readings at day 48 (a token they understand, summed over persons; 8–38 a seed on the day with most), every one a token no other living person understands. So there is no pair to compare and the shuffled-token null has nothing to act on (p 1, reported). C0 holds no token, as built; L0 46 readings, N none. As 5.3 and 5.4 found: 148 messages taken in over 16 seeds' 48 days, 437 slots carrying a token in 2,580 messages, and a token reaches a second mind's meaning rarely and not one that lives to day 48.

## D9, absent referents by light

| arm | by day (absent / n) | at night, away from fire | at night, near fire | absent share by day | at night |
|---|---|---|---|---|---|
| S | 363 / 2,276 | 39 / 304 | 0 / 0 | 0.159 | 0.128 |
| C0 | 0 / 2,439 | 0 / 300 | 0 / 0 | 0 | 0 |
| L0 | 302 / 1,902 | 36 / 296 | 0 / 0 | 0.159 | 0.122 |

- **Minimum met:** 304 messages at night, 2,276 by day, 402 absent (C0's absent share is 0 by construction: an absent referent is said only by a token).
- **(1) not met:** 39 absent messages at night against 47.1 expected when which messages were said at night is shuffled within each run, p 0.93.
- **(2) not met:** per-seed night − day absent shares, S median −0.05 (−0.19 to 0.31), L0 −0.04 (−0.14 to 0.36); U 118, p 0.65.
- **Near a fire: not testable.** No message was said near a fire's light; no fire was lit by anyone in any run (`FIRES_LIT` 0 in every arm).

The prediction was that the dark, by shortening sight, would leave more recalled things unseen and so said by token. It did not: messages at night point at slightly more referents than by day. **Described after the results** (not preregistered): in S a message by day has 2.62 slots, 1.45 pointed at, 0.17 tokens; at night 2.70, 1.57 and 0.13 (L0: 2.65, 1.48, 0.18 by day; 2.65, 1.52, 0.13 at night). At night a speaker names its addressee only within about 7.5 m, and what it recalls (its most worth-laden act of the last day) is then as often present as by day; why was not measured. So §7.6's chain is broken at its first link under Floor 1 as built: a message's content is recall, not chosen by the hour, and nobody is near a fire at night.

## Recruiting

| arm | strikes begun on deer or aurochs | on wolves or cats | deer killed by persons | aurochs killed | wolves and cats killed |
|---|---|---|---|---|---|
| S | 1,049 | 88 | 0 | 0 | 0 |
| N | 918 | 54 | 0 | 0 | 0 |
| C0 | 1,016 | 59 | 0 | 0 | 0 |
| L0 | 1,331 | 98 | 0 | 0 | 0 |

- **Minimum not met:** 1 of 148 messages taken in was followed within 6 hours by the listener beginning a strike on a deer or aurochs group (needs 20).
- Reported, not tested: (1) 0.0068 (1/148) after a message in S against 0.0056 (17/3,034) after attending a person within 23 m in N, p 0.57; in S after such attending 0.0030 (8/2,627). (2) no deer or aurochs was killed by a person on any seed of any arm (p 1).
- Founders strike grazers about 60–80 times a seed in 48 days and land blows on animals (1,335 in S), but **no strike kills one**, with or without signals. Recruiting cannot raise large-prey success while none is ever had; under Floor 1 a message about things in view moves only words (§6.8.12), and learning had too few messages to work on.

## What this says about Floor 1 at this size

As 4.5 found for Phase 4, the founders' contact is too thin for the checks that need many messages between the same persons: no token is shared, a message seldom precedes anything, and nobody tends a fire. The one check that was testable, D9, came out against §7.6's prediction for a reason the design already states (content is the speaker's recall, §6.8.12), so it is a finding about Floor 1 as built rather than a missing link to fill. Phase 5 closes with its emergence checks not met; nothing past Phase 5 is built until a population lasts (D-113).
