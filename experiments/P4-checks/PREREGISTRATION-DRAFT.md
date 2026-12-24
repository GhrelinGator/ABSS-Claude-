# Preregistration drafts: Phase 4's emergence checks (4.5)

- **Date written:** 2026-12-01 (US Central, the night of 2026-11-30), side work 16, before any detector read a real run. The only real run so far is `plumbing.ts`, which prints counts of events recorded beside the simulation's own tallies, never a detector's statistic.
- **Commit:** filled in when 4.5 runs (the code that will be run is not finished: newborns cannot feed or be carried until Q21 is answered and built).
- **Author/model:** Opus 5.5, unattended run (`session_01WNdpDFsBb9CM1XoNBgNxbn`); the checks are [F], so a Fable session should re-read this before 4.5 (`docs/STATUS.md`, "For a Fable second look").
- **Status:** drafts. The detector definitions and thresholds below are fixed now (`GUARDRAILS.md` T10): 4.5 may add what births make possible (marked *at 4.5*), and must log any other change here, with its reason, before running. Seeds, run lengths and populations are set at 4.5 against what births then allow.

The detectors are built in `src/analysis/detectors/` (`DESIGN.md` §8.4) and each fires on a scripted positive control and stays quiet on its null in `tests/unit/detectors.test.ts`. They read a recorder (`createRecorder`) that looks at the simulation after every tick through `src/sim/readonly.ts`; `tests/guardrails/observer-isolation.test.ts` checks it leaves the state hash unchanged, and `plumbing.ts` that it records every give and take the acts' tallies count (seed 11, 100 founders, 10 days: 30 gives and 26 takes, against 30 and 26).

Common to all four: the real pipeline, founders' runs in the Hadza's temperatures (`LAKE_EYASI_TEMPERATURE`, D-068), the recorder attached from tick 1, the permutation tests with their default draws and seeds (10,000 draws, seed 1; rank tests exact where the splits number at most 200,000, else 20,000 draws), one-sided, α = 0.05. A check whose data fall short of its minimum is reported as **not testable at this size**, never as passed or failed.

**Added at 4.4d (2026-12-23, D-098, D-102), before any check ran; binding on all four.** Two dispositions are built in from the birth: `sucklingPull` (a body under weaning age is drawn to suckle at a body within 0.4 m, `DESIGN.md` §5.17.1) and `birthBondGain` (for 4 hours after a delivery, bonds to persons seen as infants grow at `attachmentStrength` + the dial, §5.17.2). **What they produce is counted as given, not found:** a mother's bond to, nearness to, carrying of and gives to the newborn she bore (or any infant she saw in her window), and a newborn's suckling at a body it lies against. In C4-gives, gives from a woman to an infant she saw within 4 hours of her own delivery are reported apart and left out of the tested statistic; in every check, the null models run with both dials' terms left out as well (`mindSystem(createMemory, { sucklingPull: false, birthBond: false, … })`), so that what the check finds is care beyond these two (to others' young, to kin past the window, from others to mothers). 4.5 states how many gives and bonds each exclusion removed.

---

## C4-gives: food flows along bonds and to the injured (§7.3; D1)

**Question.** Do gives of food go to persons the giver is bonded to, and to bonded persons who show an injury, more than a choice blind to the giver's ledger would? (`DESIGN.md` §7.3; `ROADMAP.md` 4.5: "versus a shuffled-ledger null".)

**Conditions.**
| Condition | What changes | Everything else |
|---|---|---|
| Treatment | the real pipeline | identical |
| Ablation | the separation drive off: `mindSystem(createMemory, { separation: false })` (§5.12.6), the mechanism §7.3 names (a bonded other's absence or distress is felt, and giving may relieve it) | identical |

**Detector (D1, `giveFlow`).**
- A **give** is a transfer the recorder saw: an object alive in both ticks, with the same id, held by one living body at the end of one tick and by another at the end of the next, while the first body's act was give, ended done, aimed at the second. Only food (`isFoodMaterial`). Takes are not gives.
- Its **candidates** are the receiver and every other person in the giver's ledger who was perceived within the hour before the give act began, is alive, and could have received it then: awake (not seen asleep) with a free hand (§5.8.2).
- Each candidate's **bond** is the giver's ledger bond to it, decayed to the give's tick (`bondAfter`); **injured** is whether an injury shows by §5.7.1's thresholds (a wound of 5 cm², bleeding of 1 mL a minute, burns over 2% of the skin, mobility or arm use under 0.75), read from the body, not from the giver's look.
- Three statistics, each the sum over gives of the receiver's value minus the mean of its candidates' values: **bond**, **injured** (0/1), and **bond × injured**. The null is the **shuffled ledger**: within each give, the receiver is redrawn uniformly among its candidates, which is the same as shuffling bond and injury labels among the persons the giver could have given to (`choicePermutation`).
- **Effect size per seed:** the statistic ÷ informative gives (a give is informative when it has two or more candidates whose values differ).
- Also reported, not tested: reciprocity, kin bias by the genealogy (the same test on kinship), and the Gini coefficient of gives received.

**Thresholds.** Gives flow along bonds if, in the treatment, (1) the test pooled over every seed's gives has p < 0.05 with the statistic above 0, and (2) the per-seed effect sizes are higher than the ablation's by the rank test, p < 0.05. Likewise for bond × injured ("to injured bonded individuals"). **Minimum:** a median of 20 informative gives a seed in the treatment; under it, not testable. (Founders now: 1.07 candidates a give on seed 11 over 10 days, so almost no give is informative; the minimum may not be met until persons live near one another.)

**Positive control.** "D1 finds gives that follow bonds, and the injured, against the shuffled ledger; and not when gives are blind" (half of gives to the most bonded candidate: fires; a 60% pull to the injured: fires on injured and bond × injured, not on bond; blind: quiet). The level of the test: "the choice permutation test holds its level" (blind choices fire in at most 9% of 200 fixtures at 5%).

**Predictions.** If §7.3's chain holds: treatment effect on bond > 0 and above the ablation's. Against it: no difference from the ablation, or gives that follow bonds equally with the drive off (bonds grow with hours near, and gives need nearness, so a bond effect present in both conditions is proximity, not §7.3's chain). Both outcomes are reported.

**Analysis plan.** Effect sizes per seed with their spread (median, range); the pooled p; the rank test across seeds; the number of informative gives a seed.

---

## C4-dyads: sustained dyads last longer when children cost more (§7.4; D2)

**Question.** Does the duration of sustained dyads rise with what children cost? *Waits for Q21*: no child lives yet.

**Conditions.**
| Condition | What changes | Everything else |
|---|---|---|
| Treatment | the real pipeline | identical |
| Ablation | **cheap children**, *at 4.5*: designed then and recorded in `DECISIONS.md` before the run (a candidate: `config.infancy.clockFactor` 1, so infancy lasts 2.5 compressed years against 4.17; others to weigh then) | identical |

**Detector (D2, `sustainedDyads`).**
- Positions sampled every hour. A pair is **close** on a day when the two were within **50 m** in at least **half** of that day's samples in which both lived.
- A dyad-day is **sustained** when the pair was close that day and each gave the other food at least once within the last **7 days** (that day included).
- A dyad's **durations** are its runs of consecutive sustained days. A sustained day is one of **shared care** when a child of both (by the genealogy), younger than 4.17 compressed years, was within 50 m of both at one sample of it.

**Thresholds.** *At 4.5*: per seed, the mean duration over every run of every dyad (0 if none) and the share of adults in a sustained dyad; claim if the treatment's mean durations are higher than the ablation's by the rank test, p < 0.05. **Minimum:** sustained dyads in at least half the seeds of each condition.

**Positive control.** "D2 finds a dyad that keeps near and gives each way, for as long as it does, and nothing else" (a pair together 10 days and giving each way: one dyad, 9 days; one-way giving from 20 m: none; the same gives from 2 km: none), and "D2 counts shared care when a child of both is near both".

**Predictions.** If §7.4's chain holds, longer runs with costly children than with cheap ones. Against it: no difference, or longer runs with cheap children.

---

## C4-social-foraging: socially learned foraging, techniques spread (§7.2; D10)

**Question.** (a) Does the order in which persons first do a foraging technique follow who watched it done, beyond what watching does without copying? (b) *Waits for Q21*: do offspring of skilled foragers outforage orphans?

**Conditions.**
| Condition | What changes | Everything else |
|---|---|---|
| Treatment | the real pipeline | identical |
| Ablation | copying and vicarious learning off: `mindSystem(createMemory, { copying: false, vicarious: false })` (§5.11.6, §5.14.7); persons still attend one another | identical |

**Detector (D10, `techniqueDiffusion`), part (a).**
- A **technique** is an act on a kind of thing as another body could see it done (§5.7.2): the act its hands worked at (consume, pick up, manipulate, strike) and the class of what it worked on, never a person.
- A **first performance** is the first tick a body is seen doing a technique. At each, the **at-risk set** is every body alive then that had not done it before (the one who did it included). A body is **exposed** if, at some tick before, it stood at attend on another while that one was doing the technique.
- The statistic is the sum over first performances of the performer's exposure minus the at-risk set's mean (an order-of-acquisition diffusion analysis, after Hoppitt & Laland's NBDA); the null redraws the performer uniformly from the at-risk set.
- **Effect size per seed:** the statistic ÷ informative first performances. Also reported: each technique's spread by day.

**Thresholds.** Techniques spread by watching if, in the treatment, (1) the test pooled over seeds has p < 0.05 with the statistic above 0, and (2) the per-seed effect sizes are higher than the ablation's by the rank test, p < 0.05. Condition (2) is not optional: a watcher stands near the one it watches and so meets the same plants, so exposure can predict first performance with no copying at all. **Minimum:** a median of 20 informative first performances a seed.

**Part (b),** *at 4.5*: a foraging return per child (energy eaten per hour of eating and gathering at body ages to be set then), children whose mother was in the top half of her cohort's return and lived past their weaning against children whose mother died before it; the recorder will need a per-person intake record, added then.

**Positive control.** "D10 finds a technique spreading along who watched whom, and not when watching is unrelated to who takes it up" (each taker watched an earlier one just before: fires; unrelated watching: fires in at most 5 of 40 fixtures).

**Predictions.** If §7.2's chain holds, a positive effect above the ablation's. Against it: equal effects (co-location alone) or none.

---

## C4-westermarck: the co-reared aversion evolves upward under inbreeding depression (§7.5)

**Question.** With inbreeding depression on, does `coRearedMateAversion` evolve upward, where with it off it only drifts? The project's first full emergence test. *Waits for Q21* (births that live) and Phase 4's five generations; Q20 bears on how many births there are.

**Conditions.**
| Condition | What changes | Everything else |
|---|---|---|
| Treatment | `config.genetics.recessiveLoad` true (the default) | identical |
| Control | `config.genetics.recessiveLoad` false: no recessive lethal loci act (§3.14), so nothing selects on the dial through kin matings | identical |

**Detector (`dialSeries`, `compareSlopes`).**
- Each body's **genetic value** of the dial (`DialIndex.CO_REARED_MATE_AVERSION`, 16): the mean of its two alleles, read by the recorder the first tick its genome is formed, without developmental noise.
- Its **generation**: 0 for a founder, else one more than the later parent's (the genealogy).
- Per seed, the **least-squares slope** of genetic value on generation over every body the run made.

**Thresholds.** The aversion evolves upward if the treatment's slopes are higher than the control's by the rank test, p < 0.05, and the treatment's mean slope is above 0. **Minimum:** 8 seeds a condition, each reaching generation 5.

**Positive control.** "the Westermarck detector reads a dial by generation and compares slopes across seeds" (a rise against drift: fires; drift against a rise, drift against drift, and a smaller fall: quiet).

**Predictions.** If §7.5's chain holds, positive treatment slopes above the control's. Against it: no difference (selection too weak at this size or depth, or co-reared persons seldom meet as adults), reported as such.
