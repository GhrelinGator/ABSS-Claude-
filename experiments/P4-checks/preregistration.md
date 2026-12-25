# Preregistration: 4.5, Phase 4's checks that fit within one lifetime

- **Date written:** 2026-12-24, 19:40 US Central, before any detector read a real run of 4.5. The only runs so far: `plumbing.ts` (side work 16, counts only) and a one-day run of `checks.ts` on seed 11 to see that the script runs (its line printed counts, no statistic; its output deleted unread).
- **Commit:** `7861c15` (`checks.ts`, `analyse.ts`; D10 returns its events for pooling). Any change to them before the real runs is logged at the end of this file.
- **Author/model:** Opus 5.5, unattended run (`session_01WNdpDEmktDH1jgqMqbzk5x`); [F] on Opus (D-034), so listed for a Fable second look.
- **Drafts:** `PREREGISTRATION-DRAFT.md` (2026-12-01, D-090), with the note added at 4.4d (D-102). Every definition and threshold fixed there holds here unchanged. What follows sets what the drafts left *at 4.5*, and the owner's scope (D-110): only what fits within one lifetime is run; what needs children who grow up is marked **not testable at this size**.

## Runs

- **Seeds 11–18, 240 days, 100 founders in a 3 km disc, the Hadza's temperatures** (`LAKE_EYASI_TEMPERATURE`, D-068), `main` at this commit: the setup of the founders' baseline (`experiments/P4-persistence/persist.ts` A; on `main` now `experiments/P4-infant-warmth/logs/analysis-persist.md`: 151 of 800 alive at day 48, 44 at day 96, 7 at day 240). 240 days spans nearly every founder's life.
- **Why this size:** it is the population the project has and the one every baseline uses. Founders are not placed closer together to make events more informative: that would be a pre-built camp (`CLAUDE.md` rule 4). So the sample is what the founders' lives give, and each check's minimum decides whether it is testable.
- The recorder (`createRecorder`, `DESIGN.md` §8.4) is read after every tick from tick 1; it leaves the state hash unchanged (`tests/guardrails/observer-isolation.test.ts`). Each run prints its hash.

## Conditions

| Condition | What changes | Used by |
|---|---|---|
| **T** | the real pipeline (`SIM_PIPELINE`) | every check |
| **G0** | `mindSystem(createMemory, { separation: false, sucklingPull: false, birthBond: false })`: the separation drive off (§5.12.6), and both of 4.4d's dispositions left out (§5.17.3), as the note of 4.4d binds | C4-gives |
| **F0** | `mindSystem(createMemory, { copying: false, vicarious: false, sucklingPull: false, birthBond: false })`: copying and vicarious learning off (§5.11.6, §5.14.7), persons still attend one another, and both dispositions left out | C4-social-foraging (a) |

Changing the mind changes what founders do from their first choice, so T, G0 and F0 share founders (bodies, places, dials) but not lives.

## The birth exclusion (the note of 4.4d), as operated

A give is **excluded** from C4-gives' tested statistics when it is from a woman who has delivered in the run (at or before the give's tick) to any body born in the run (at or before the give's tick). This takes the note's rule ("gives from a woman to an infant she saw within 4 hours of her own delivery") wide: every infant she could have seen in her window is among those bodies, so it can only remove more. Excluded gives are counted and reported apart. Bonds grown in the window are not removed from candidates' bond values (a mother's bond to her own newborn stays what the ledger holds); every birth is reported, with how long the newborn lived.

## C4-gives (D1): food along bonds and to the injured bonded

As the draft. Per statistic (bond; bond × injured), on T's kept gives:
- **Minimum:** the median over T's eight seeds of that statistic's informative gives (two or more candidates whose values of *that* statistic differ) is at least 20. Under it, that statistic is **not testable at this size**; its pooled statistic and p are printed as reported, not tested.
- **(1)** The pooled test over all eight seeds' kept gives in T (`choicePermutation`, 10,000 draws, seed 1 for bond, 3 for bond × injured): statistic above 0 and p < 0.05.
- **(2)** Per-seed effect sizes (statistic ÷ informative gives, **0 for a seed with none**) in T above G0's by `rankTest` (exact at 8 against 8), p < 0.05.
- **Present** only if (1) and (2) are both met. A result that is present is a claim: it is written up and held for the owner before it is merged as one (`CLAUDE.md`).
- Reported, not tested: to the injured alone, kin bias (the genealogy; founders have no kin but their own newborns), reciprocity, the Gini of gives received, candidates a give.

**Predictions.** Founders give seldom and alone: 1.07 candidates a give on seed 11 over 10 days (D-090). **I expect both statistics to fall short of the minimum** (not testable). If testable: §7.3's chain predicts T's bond effect above 0 and above G0's; against it, equal effects (bonds grow with hours near and gives need nearness: proximity, not the chain) or none.

## C4-social-foraging (a) (D10): first performances follow who watched

As the draft. A technique is consume, pick up, manipulate or strike on a class of thing (`FORAGING_ACTS`), never on a person; exposure from any time before.
- **Minimum:** median informative first performances a seed in T at least 20 (informative: at least one at risk exposed and one not).
- **(1)** pooled over T's eight seeds, statistic above 0, p < 0.05 (10,000 draws, seed 1); **(2)** per-seed effects (0 for a seed with none informative) in T above F0's by the rank test, p < 0.05. Present only if both.

**Predictions.** Watching while attending happens (531 watch ticks in 10 days on seed 11, D-090), so the minimum may be met. **I expect (1) to be met and (2) not:** a watcher stands near the one it watches and meets the same plants, so exposure predicts first performance in F0 as well. A T effect above F0's would be evidence that watching, through copying (§5.11) and the pulls of §5.14, moves who takes a technique up.

## C4-dyads (D2): sustained dyads and child cost

The draft's definitions (50 m, half a day's hourly samples, gives each way within 7 days, runs of consecutive days, shared care by a child of both under 4.17 compressed years within 50 m of both). Set at 4.5:
- **Ablation (cheap children):** `config.infancy.clockFactor` 1 (infancy 2.5 compressed years against 4.17, §3.13.1), the draft's candidate.
- **Statistic:** per seed, the mean duration over every run of every dyad (0 if none); claim if T's are above the cheap-children arm's by the rank test, p < 0.05.
- **Minimum, added at 4.5:** besides the draft's (sustained dyads in at least half the seeds of each condition), **a shared-care day in at least half of T's seeds.** Child cost can act on dyads only through children in care; without them the two arms run alike until a birth, and differ after it only by chance. **If T fails this precondition, the check is not testable at this size and the cheap-children arm is not run.** D2's description (dyads, runs, persons in one) is reported for T, G0 and F0 whatever the outcome.

**Predictions.** Births are few (3 in 240 days over eight seeds on `main`) and newborns die of cold on their first night (D-115). **I expect the precondition to fail** and sustained dyads, if any, to be few and short.

## Not testable at this size (D-110)

- **C4-social-foraging (b)**, offspring of skilled foragers against orphans: needs children who live past weaning.
- **C4-westermarck:** needs eight seeds each reaching generation 5.

## Analysis

`node experiments/P4-checks/analyse.ts` prints every run, then each check in the order above, its minimum first. Results are written to `results.md` with the per-seed spread (median, range), pooled tests, rank tests and the minimum counts. Nothing above is changed after a statistic is seen; a change would be logged below and applied to every run.

## Changes after this was written

(none yet)
