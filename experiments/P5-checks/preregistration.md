# Preregistration: 5.5, Phase 5's checks within founders' lives

- **Date written:** 2026-12-25, about 00:50 US Central, before any real run of 5.5. The only runs so far: a one-day run of `checks.ts` on seed 11 (S) to see that the script runs and that reading after every tick leaves the hash unchanged (with and without: `356943a2a8df…`), and a one-day `plain` run of L0; their output was deleted unread, and `analyse.ts` has read nothing.
- **Commit:** `30ecfde` (`src/analysis/detectors/lexicon-convergence.ts`, `night-content.ts`, `recruiting.ts`, their positive controls in `tests/unit/signal-checks.test.ts`, and `checks.ts`, `analyse.ts`). Any change to them before or after the real runs is logged at the end of this file and applied to every run.
- **Author/model:** Opus 5.5, unattended run (`session_01WNdpDFC95H5cfo95FdPNhr`); [F] on Opus (D-034), so listed for a Fable second look.
- **What it checks:** `DESIGN.md` §6.8.13 and `ROADMAP.md` 5.5: D5 lexicon convergence against a shuffled-token null and `coining: false`; dialects only if founders can start in separate regions; D9, absent referents by light and near fire against a no-darkness ablation (§7.6); recruiting, strikes on large animals by listeners after a message against `signals: false` (§7.10). Within founders' lives (D-113).

## Runs

- **Seeds 11–26, 48 days, 100 founders in a 3 km disc, the Hadza's temperatures** (`LAKE_EYASI_TEMPERATURE`, D-068): 5.4's setup (`experiments/P5-transmission/`), so S is 5.4's T. 48 days is where the founders' runs have measured since 4.4; 264 of 1,600 are alive at day 48 in T.
- **Why this size:** the population every baseline uses. Founders are not placed closer together to make messages more frequent (a pre-built camp, `CLAUDE.md` rule 4), and nothing is tuned toward contact (T4). Each check's minimum decides whether it is testable.
- What the checks need is read after every tick by `checks.ts` (it only reads: the hash is the same with and without it). Each run prints its hash.

## Conditions

| Condition | What changes | Used by |
|---|---|---|
| **S** | the real pipeline (`SIM_PIPELINE`, 5.4 as built) | every check |
| **N** | `mindSystem(createMemory, { signals: false })` (§6.8.11: the null for every Phase 5 description) | recruiting |
| **C0** | `mindSystem(createMemory, { coining: false })`: no token is ever made up, so none exists | D5 |
| **L0** | no darkness penalty to sight (§7.6's ablation): perception's range factors for dark and dim held at 1 (`PERCEPTION.darkFactor`, `dimFactor`, in the run's process only, as 5.4's D0 held a dial); the light a look carries as a cue is unchanged. Darkness acts on nothing else in the sim (only perception reads light) | D9 |

Changing the mind or sight changes what founders do from their first choice, so the arms share founders (bodies, places, dials) but not lives.

## D5, lexicon convergence

- **Readings** (`lexiconReadings`): at day 48, for each living person, each token in its lexicon that it understands by the rule minds use (`lexiconMeaning`, §6.8.5: the strongest referent once its weight reaches 1), with that meaning.
- **Statistic:** over every pair of living persons who understand the same token, the number of pairs who give it the same meaning ("alike"), pooled over seeds.
- **Shuffled-token null** (`lexiconConvergence`, 10,000 draws, seed 1): within each run, the meanings of all its readings shuffled among them, keeping who understands which tokens and how often each meaning is read; agreement above it is carried by the token, not by what minds commonly mean by anything.
- **Minimum:** at least 20 pairs pooled over S's 16 seeds, and a token understood by two or more living persons in at least 4 seeds. Under it: **not testable at this size**; the numbers are reported, not tested.
- **(1)** pooled over S, alike above the null, p < 0.05. **(2)** per-seed alike − expected (each seed shuffled alone, 10,000 draws, the seed as the shuffle's seed; 0 for a seed with no pair) in S above C0's by `rankTest`, p < 0.05. C0 holds no token, so its effects are 0: (2) asks that the effect be consistent across seeds, not carried by one.
- **Present** only if the minimum, (1) and (2) are met. A present result is a claim: written up and held for the owner before it is merged as one (`CLAUDE.md`).
- Described, not tested: the most tokens understood by two or more living persons, pairs and readings on any day of the 48.

**Prediction.** 5.3 found no token understood by two living minds at day 48 (2 of 31 tokens heard were read), and 5.4 none read of 24 heard. **I expect the minimum not to be met** (fewer than 5 pairs, a shared token in at most 2 seeds).

## Dialects

**Not run.** The harness starts every founder in one disc (`config.founders` has a count and a radius only), and dialects (§7.14) presuppose tokens shared within a region, which is D5. Founders in separate regions would be a new harness option; it waits until D5's minimum is met.

## D9, absent referents by light

- **A message** is a signal begun (its content is fixed when the act begins, §6.8.1), read after the tick it began.
- **Absent:** a slot says a referent by token with nothing pointed at (§6.8.3); a hidden-cause node is never present, so its token counts.
- **Light at the speaker's eye**, as perception works it out (`perception.ts`), at the speaker's position at the end of the tick and the act's start tick: the sky's light, `ambientLight` × (1 − the share of sky hidden there, `createShelterProbe`); a fire's light, `createFireProbe`. **Night:** the sky's light below sight's dark threshold (`PERCEPTION.darkBelow`, 0.01 of full sun). **Near a fire:** the fire's light alone at least that threshold. Three classes: by day, at night away from a fire, at night near one.
- **Minimum:** pooled over S, at least 20 messages begun at night, 20 by day, and 20 with an absent referent. Under it: not testable at this size.
- **(1)** (`contentByLight`, 10,000 draws, seed 1): absent messages said at night pooled over S above their expectation when which messages were said at night is shuffled within each run, p < 0.05. **(2)** per-seed night − day absent share (`nightEffect`, 0 for a seed with no message at night or none by day) in S above L0's by `rankTest`, p < 0.05. **Present** only if the minimum, (1) and (2) are met.
- **Near a fire:** tested only if S has at least 20 messages at night near a fire: their absent share above that of messages at night away from one (`shareTest`, 10,000 draws, seed 1), p < 0.05; else not testable at this size.

**Predictions.** In 5.2 15.7% of messages had an absent referent; a person is named at night only within about 7.5 m on open ground (§4.8), and founders sleep through most of the night. **I expect fewer than 20 messages at night (not testable), and none near a fire.** If testable: under Floor 1 as built a referent is absent when the speaker does not perceive it, and the dark shortens what it perceives, so **I expect (1) met and (2) met through sight alone**: a present result would say darkness makes what is recalled unseen, not that speakers turn to absent things at night (§7.6's idle talk). That reading would be written beside any claim.

## Recruiting

- **Large prey:** a group of deer or aurochs (§2.17's grazers; wolves and cats are reported apart).
- **Trigger in S:** a message taken in (listener, tick). **Comparison in N:** a body beginning to attend a person within voice range (23 m) at the end of the tick it began: where a message would have been taken in had signals been on. **Outcome:** the same body begins a strike on a large-prey group in the 6 hours after (ticks t + 1 to t + 36) (`followedWithin`). 6 hours is about a half-day's foraging bout [estimate, fixed here].
- **Minimum:** pooled over S, at least 20 messages taken in followed by the listener's strike on large prey. Under it: not testable at this size.
- **(1)** the share of S's messages so followed above the share of N's attend bouts so followed (`shareTest`, 10,000 draws, seed 1), p < 0.05. **(2)** deer and aurochs killed by persons a seed (`killedByPersons`, the animals' own counts) in S above N by `rankTest`, p < 0.05. **Present** only if the minimum, (1) and (2) are met.
- Described: in S, the share after attend bouts within 23 m; strikes begun on large prey and on predators, and kills, by arm.

**Prediction.** About 150 messages are taken in over 16 seeds (5.4) and founders seldom strike grazers; under Floor 1 a message about things in view moves only words (§6.8.12), so recruiting could come only from listeners' own learning. **I expect the minimum not to be met** (fewer than 5 messages followed by such a strike) **and kills not to differ between S and N.**

## Also predicted

- S reproduces 5.4's T seed by seed (264 alive at day 48), and N its N (278). C0 and L0 are reported, not predicted.

## Analysis

`node experiments/P5-checks/checks.ts <seed> <S|N|C0|L0>` for seeds 11–26, then `node experiments/P5-checks/analyse.ts`, written to `logs/analysis.md`; one line a run with its hash to `logs/runs.txt`. Results go to `results.md`, each check's minimum first. Nothing above is changed after a statistic is seen; a change would be logged below and applied to every run.

## Changes after this was written

(none yet)
