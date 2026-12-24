# Preregistration: P4-hungry-choices, why hungry founders don't eat (milestone 4.4h)

- **Date written:** 2026-12-24, before `choices.ts` was run on any of seeds 11–18. The instrument was checked only on the development seed 7 (two days: the state hash with and without it, and its recomputed values against the choice's own weights).
- **Commit:** `src/` as of `d2c50bc` (`main` after #83); nothing in `src/` changes in this milestone.
- **Author/model:** Opus 5.5, unattended run, on an [F] milestone (D-034). A Fable session should re-check the judgment calls marked below (`SECOND_LOOK.md`).

## Question

4.4e found that founders eat about a tenth of what they spend for three weeks, with food going down in about 5% of their hungry hours, though a stand they could dig at about 850 kcal an hour is within 400 m (D-101). 4.4f found that learning is not the slow part: the mind predicts what eating a food does by about its sixth act (D-107). So the open link is **choice**: at a decision of a hungry founder, was eating offered, and if it was, what beat it and by which term of the value? This measures that and nothing else (`ROADMAP.md` 4.4h, the owner's answer to Q24, D-110). **Nothing social is measured or claimed.** It is the nudge protocol's steps 3–4 (`GUARDRAILS.md` §4) applied to one link of founders' viability.

## Conditions

All: the pipeline at `d2c50bc`, 100 founders in a 3 km disc, the Hadza's temperatures (D-068), seeds 11–18, 48 days (one compressed year). Every arm has the same founders: places, sexes, ages, bodies and genomes come from the same draws; an ablation arm changes one dial of every founder (both alleles and the expressed value) at tick 0, before any mind runs, as 4.4e's condition C did.

| Arm | What changes | Everything else |
|---|---|---|
| **A** | nothing | identical |
| **cur0** | `curiosity` 0 (no bonus for the untried by itself) | identical |
| **need0** | `needCuriosity` 0 (no bonus weighed by the unmet need, §4.15.1) | identical |
| **rest0** | `restlessness` 0 (no worth added to explore, §4.15.2) | identical |
| **temp** | `explorationTemperature` 0.001, the dial's least (choice nearly always takes the best-valued candidate) | identical |

These are ablations, read once and never kept as settings.

**The instrument** (`choices.ts`), a pass-through wrapper on the mind's predictor, in the experiment only: it hands every call to the real memory unchanged and keeps a copy of what it was asked and what it answered. At each choice it sees the candidates as gathered (after "go there" is added), the drives, each candidate's prediction (the change in each of the eight channels, *v* and σ²_pain), the innate term before and after the pull of what was seen done (§5.14.4), and the chooser's random stream before the draw. From these it recomputes each candidate's value term by term as `choice.ts` does, the softmax weights, and the draw, and **checks them against the weights the choice itself left and the act the body began**; a mismatch stops the run. It draws nothing from the simulation's streams and writes nothing the simulation reads, so arm A must hash as `main` does (checked on seed 7). Causes of death are read as in 4.4e (a pass-through wrapper on the agents store's `remove`).

## Definitions

- **A hungry decision:** a choice (not a sleep the body could not refuse) by a founder whose hunger channel is above 0.5, as in 4.4e's hungry hours.
- **Eating:** consume on a plant, a carcass or a portion of food (not water, not a person). Its **source**: seen (in this look), remembered ("go there", §4.10.4), or held (a portion in hand, §5.9.3).
- **Windows:** days 1–10, 11–20, 21–30, 31–40, 41–48 since founding. **Fate:** alive at the end of day 48 ("live") or dead before it ("die").
- **Terms** of a candidate's value (§4.10.5, §4.15, §5.13–§5.17): the relief of each channel, *d*² − clamp(*d* + μ, 0, 1)², hunger, thirst, cold, heat, pain, fatigue, mating and separation; the pain spread, −(1 − `riskTolerance`) σ²_pain; the bonus for the untried, split into `curiosity` × √*v* and `needCuriosity` × *N* × √*v*; restlessness (explore only); the innate term (mate aversion, the other-sex dial, the suckling pull); the pull of what was seen done; and the **chance**, the softmax at `explorationTemperature`.
- **What beat eating:** at a hungry decision with eating among the candidates and something else chosen, each term of the winner's value minus the same term of the best-valued eating candidate's. Positive means the term favoured the winner.
- **A meal:** a consume act on food. Its **kilocalories** (energy taken in between the choice and the next one), length, hours of work, and **ending**: got nothing (failed), done with the stomach or gut full, done with the plant, carcass or portion spent, done at the 2-hour cap on work (`eatMostS`), stopped at the act's 3-hour limit, or interrupted (by which channel: a rise in pain, or a drive crossing 0.8; or a sleep that could not be refused).

## Measures and predictions

Predictions are pooled over seeds 11–18 unless said. Reasons are given so that a wrong prediction shows which belief was wrong.

1. **Was eating among the candidates?** The share of hungry decisions with eating among the candidates, by source, by window and fate; and for the rest, which step dropped it: food things in the look but none taken (the 24-percept or 149-candidate cap); none in the look with plant food standing in a cell whose centre is within 150 m of the body (cells are 100 m; not perceived: dark, cover, range); none in the look and none within 150 m.
   **Predicted:** eating is a candidate in **at least 90%** of hungry decisions in every window (a look holds about 13.5 classes, plants among the nearest; §4.10.7). The cap drops it in **under 1%**. Most of the rest are in the dark.
2. **If it was, what beat it and by which term?** The winner's kind (eating, gathering a portion, drinking, approach and avoid by what they were aimed at, explore, rest, sleep, acts on persons, on objects) by count and by hours, by window and fate; the mean of each term of what beat eating; the share of hungry decisions in which the winner was the best-valued candidate, in which eating was, and in which eating was best-valued but lost to the draw; and the softmax's own expected share for eating (the sum of eating candidates' weights).
   **Predicted:** (a) In days 1–10 eating wins **under a third** of hungry decisions with eating offered, and approach and avoid together win more often than eating. (b) **The bonus for the untried is the term that most favours what beat eating** in days 1–10, and of it the part weighed by the unmet need (`needCuriosity` × *N* × √*v*) more than `curiosity`'s; the hunger term favours eating (a negative mean in what beat eating). Reason: under hunger *N* stays near the hunger level, because a known meal is predicted to relieve less than the drive, and a key tried once keeps √*v* well under the prior's 0.2 for about two weeks (regrowth 1.2 × 10⁻⁴ an hour), so every untried act on every class and person seen outbids a known one. (c) **The winner is the best-valued candidate in at least half** of hungry decisions, and eating is best-valued but loses to the draw in under 10%: the chance in choice is not what keeps founders from eating. (d) Those who die and those who live differ by **under 0.05** in the share of hungry decisions won by eating in days 1–10 (4.4e: the same acts, the difference is the reserve).
3. **How long is a chosen meal, and why does it end?** Kilocalories, hours and work of meals begun hungry, by window and fate, and the share ending each way.
   **Predicted:** in days 1–10, **at least a third** of meals begun hungry get nothing; the median meal that gets something brings **under 300 kcal**; **under a quarter** end with the stomach or gut full. Reason: 4.4e's 151 kcal an hour while food went down, and the 2-hour cap on work.
4. **Which term matters causally?** Each ablation arm against A: the share of hungry hours with food going down (4.4e's L2), eaten ÷ spent by window (Σ kcal eaten ÷ Σ kcal spent over the founder-ticks of founders alive), the share of hungry decisions won by eating, founders alive at the end of day 48, and deaths by starvation. **A term "matters"** if its arm moves the share of hungry hours with food going down by a factor of at least 1.5 (up or down) *and* eaten ÷ spent in days 1–10 by at least 0.05, both pooled, with at least 6 of 8 seeds moving the same way on the first.
   **Predicted:** **need0 matters** (more eating), **cur0** moves the same way by less and does not pass both bars, **rest0** and **temp** do not matter. Alive at day 48 is reported for each arm with no bar: whatever it does, a term at zero is an ablation, not a setting (D-106: nothing is tuned for persistence).

## What would count against the hypothesis

If eating is seldom offered (measure 1), the broken link is earlier than choice (perception or memory). If eating is offered and usually best-valued but loses to the draw, the chance in choice is the link. If what beats eating does so mainly by a relief term (for example cold, fatigue or thirst predicted for approach or avoid), the link is what the mind predicts for those acts, not the bonus for the untried. If need0 does not move eating, the bonus is not the cause however large its mean.

## Ending

The nudge protocol's classification of the first broken link (`GUARDRAILS.md` §4): (a) a bug is fixed by the next run without waiting (D-034, D-110); (b) a number of the world or bodies out of line with its source likewise; **(c) a mechanism in minds goes to the owner as a question** with options and a recommendation, and runs go on down `STATUS.md`'s list; (d) a true result is written up. **Predicted: (c) or (d)**, a property of the choice rule as designed (§4.15.1's bonus under need), so a question for the owner.

## Runs

Seeds 11–18, 48 days, five arms: 40 runs of about 20–40 s each on two cores. Eight seeds is what 4.4e–4.4g used; arms differ by chance about as much as a small mechanism moves them (`RISKS.md`), so link-level measures (eaten ÷ spent, food going down in hungry hours) are read beside counts alive.
