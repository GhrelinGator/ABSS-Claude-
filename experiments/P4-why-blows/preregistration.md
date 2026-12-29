# Why do people hit each other? (step 4.6c) — preregistration

Written and committed before any run below; `docs/ROADMAP.md` 4.6c, side item 24, D-147. [F] on Opus (no Fable credits, D-034).

## Why

Without the script's healing, blows are 50 of 77 deaths in the ladder's `healing-0` (D-147); a village lands 3,100–3,700 blows a year, more than one a day for each person. Among founders, deaths by blows fell by two thirds with 4.4n (D-143), unexplained. Nothing has said why anyone strikes anyone.

**The suspicion to test first** (the roadmap's): a mind keys what an act brings by the thing acted on, and each named person is a thing of its own (`DESIGN.md` §5.8 item 1: the key is (the person's cue, the act)). So "strike this one" is untried again with every person met, and a tried one becomes untried again as its variance regrows (`MEMORY.regrowthPerHour`, about 11 days to the full prior). The bonus for the untried is (curiosity + needCuriosity × unmet need) × √variance (§4.15.1); at a curiosity of 0.3 and the prior variance 0.04 it is 0.06, six times a temperature of 0.01, so it can carry an act with nothing else to it.

## What is measured

A measurement: nothing in `src/` changes; nothing social is claimed. `instrument.ts` (run by `blows.ts`) wraps the predictor as `experiments/P5-signal-route/route.ts` does, recomputes **every choice** exactly (each weight must equal choose()'s, the drawn act the act begun, or the run stops), and **at every choice that holds a strike at a person**:
- the probability of striking a person, and the same choice at the same draw (a) without the bonus for the untried on those candidates, (b) without the pull of what was seen done (`imitationPull`, §5.14.4: the only innate term a strike at a person can carry), (c) without both;
- the state of each such candidate's key: **untried** (no key), **regrown** (tried, variance back at the prior), **recent** (tried, below it).

**At every strike begun at a person** (a row): who struck whom (ages, sexes, named or a shape, asleep or resting, what each held, the bond now, whether among the striker's three strongest bonds, §5.19); its value taken apart (expected change and gain for each of the eight drives, the risk term, the bonus, the pull), the best other candidate's value and what it was; what the striker's memory held of striking this person and everyone it knows; its dials; and at the striker's next choice what came of it (each drive's change over the act, the harm landed, whether the person struck was alive). Also every strike begun at an animal and every death with its cause.

Runs:
- **Villages:** valleys **1001, 1002, 1003** (the step's three: the first three of the ladder's, taken in order) and **1004, 1007** (added because the ladder's `healing-0` had its deaths by animals there: 7 and 4 of 11; chosen on that outcome, so only the animal question is read on them, and the rest as a replication). Raised exactly as the ladder raises them, then the rungs **`whole`** and **`healing-0`**, four years each. On GitHub's machines (D-140). **Check:** every rung's hash equals the ladder's (`results/ladder`; nothing in `src/` has changed since). Expected: 1001 `bd4a8738…` and `3bdf3302…`, 1002 `c8769868…` and `3df0866a…`, 1003 `0da4de39…` and `a1518b85…`.
- **Founders:** seeds **91–96**, 100 founders, 48 days, the Hadza's temperatures, the pipeline as built (arm P of `experiments/P4-swallowing`, die 0). Each run also bare: the hashes must be equal.

## Predictions

On valleys 1001–1003, both rungs pooled, then each valley and rung on its own (a prediction holds pooled and in at least four of the six):

1. **The bonus carries the blows.** At the same draws, taking the bonus for the untried off strikes at persons removes **at least half** of the strikes begun at persons.
2. **They are untried or forgotten.** At least half of the strikes begun at persons are at a key untried or regrown to the prior.
3. **Little is expected of them.** The strike's expected value without bonus and pull has a median within ±0.005 of 0, and it predicts a rise in the striker's pain under 0.01 in at least 90% of strikes.
4. **The pull is the smaller part.** Taking the pull off removes fewer strikes than taking the bonus off, and under 40%.
5. **Nobody is struck back much.** The person struck strikes the striker within a day after in under 10% of strikes; the striker's pain rises by more than 0.1 over the act in under 5%.
6. **Bonds do not spare anyone.** At least 30% of strikes are at one of the striker's three strongest bonds (not predicted against chance, which the rows cannot give; read as description).
7. **Founders strike far less.** Seeds 91–96: strikes at persons per living person-day at least five times fewer than in the villages' `whole`; prediction 1 holds there too, pooled.
8. **Deaths by animals with wolves and big cats kept off** (valleys 1004 and 1007, `healing-0`): at least two thirds of them follow a strike begun by the dead at an aurochs or a deer within 6 hours.

Nothing is tuned on these results (T4).

## What follows from it

The nudge protocol's classification (`GUARDRAILS.md` §4), written with the results:
- **If 1 holds:** strikes are exploration of a key per person, and what a strike brings is never generalised across persons. Read first whether anything a blow does is out of line with its source (what it costs the striker, how it hurts and how often it kills) — fixed without waiting if so (D-034). Anything in minds (what is learned across persons, an aversion to striking a person) is the owner's: piloted by script and asked once, with Q32 (D-113).
- **If 1 fails:** the parts that carry the strikes say where to look next; written up, not acted on in this run.
