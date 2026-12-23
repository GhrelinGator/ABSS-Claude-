# Preregistration: P4-persistence, can a population last? (milestone 4.4e)

- **Date written:** 2026-12-23, before any run of `persist.ts` (the only numbers seen are `PROBE.md`'s).
- **Commit:** `src/` as of `e2a98d4` (`main` after #73); nothing in `src/` changes in this milestone.
- **Author/model:** Opus 5.5, unattended run, on an [F] milestone (D-034). A Fable session should re-check the judgment calls marked below (`SECOND_LOOK.md`).

## Question

`PROBE.md` found that 105 of 800 founders live one compressed year (48 days), 13 live five, starvation kills most, crowding is not why, and five conceptions are all there were. Phase 4's exit needs five generations (`ROADMAP.md`, Phase 4). This measures, without changing anything, where the chain from a founder's first day to a granddaughter breaks first, so that the owner can answer Q23 with numbers. **Nothing social is claimed or tested.** It is the nudge protocol's steps 2–4 (`GUARDRAILS.md` §4) applied to persistence, which T4 allows as viability.

## Conditions

All: the pipeline at `e2a98d4`, 100 founders in a 3 km disc, the Hadza's temperatures (D-068), seeds 11–18, 240 days (five compressed years). Founders always start with blank minds; "learners" below are the ordinary mind.

| Condition | What changes | Everything else |
|---|---|---|
| **A, ordinary** | nothing | identical |
| **B, blank minds throughout** | the mind system is `blankMind` (a random policy that learns nothing) | identical |
| **C, survivors' dials** | right after the founders are placed (tick 0, before any mind runs), each founder's 19 dials (both alleles and the expressed value) are replaced by those of a founder alive at day 48 in A, drawn uniformly from the other seven seeds' survivors (leave one seed out, so no founder gets dials that lived in its own place) | same bodies, sexes, ages and places as A |
| **C0, random founders' dials** | as C, but drawn from all founders of the other seven seeds | as C; the control for C, since moving dials between bodies is itself a change |

Each founder's cause of death is read exactly: a pass-through wrapper on the agents store's `remove` reads which cause the death door has just counted. Nothing the simulation reads is touched in A or B; C and C0 change only dial columns at tick 0.

## Measures and predictions

### 1. A life table

Founders' deaths by cause per person-year at risk, by compressed year since founding (1–5), pooled over seeds, for A (and all-cause for B, C, C0).

- **Predicted:** all-cause year-1 rate above 1.5 deaths a person-year; starvation's rate falls by more than half from year 1 to year 3 and beyond; animals' rate per person-year changes by less than a factor of 2 across years, so it becomes the largest cause after year 2; thirst's rate falls like starvation's.

### 2. Why those who pass the first year go on living

"Survivors" are founders alive at the end of day 48.

- **Dials.** For each of the 19 dials, survivors' expressed values at founding against those of the founders who died in the first year: difference in means in units of the dial's founders' sd, a two-sided permutation test (10,000 shuffles of the survivor label within seed), Holm's correction over the 19. The same for body and place (not dials, reported beside them): sex, age, fat at founding.
  - **Predicted:** at most 3 dials differ after correction. `basalScale` (lower in survivors) is the likeliest; then `explorationTemperature` or `restlessness`.
- **Dials, causally.** Day-48 survival in C against C0, by seed.
  - **Threshold, written now:** *dials decide who lives* if C's day-48 survivors exceed C0's by at least 50% (pooled) **and** C exceeds C0 on at least 6 of the 8 seeds. *Dials matter a little* if C exceeds C0 pooled but not by both. *Not shown* otherwise.
  - **Predicted:** *not shown* or *a little*: C within 1.0–1.4 times C0.
- **Learning.** B against A: founders alive at days 48, 96 and 240, and the chance of living through years 2–5 for those who began them.
  - **Predicted:** B has fewer than 20 of 800 alive at day 48 (a random policy overspends, D-048), so B cannot answer whether survival rises after year 1 without learning. Then the learning question falls to measure 3: in A, survivors' daily intake over spending rises from the first ten days to days 39–48 (individuals get better), which would be learning or skill, not only selection.
  - If B instead keeps 50 or more alive at day 48 and its later years' survival rises as A's does, selection on bodies, dials or places explains the rise and learning does not.
- **Place.** Distance at founding to the nearest river, spring or lake cell; digestible plant food standing within 400 m and within 1.5 km (kcal); the best rate a novice could eat at within 400 m. Survivors against first-year dead, the same test (4 measures, Holm).
  - **Predicted:** no place measure differs after correction (the disc is 3 km and its centre within 300 m of flowing water).

### 3. The energy chain of starvation, day by day

For every founder in A, each day alive: kcal eaten and spent; fat at the day's end; hours food went down; kcal an hour while it did (the handling rate); hours asleep; hours of hunger above 0.5 and the share of them in which food went down; hours spent at consume on a dug species with a held stick and without one; kcal by what was eaten (seasonal plants, dug plants, meat, held portions, milk, other); the best rate at its own skill, rested, within 400 m, sampled each hour (food in reach). Groups: first-year starvation deaths ("starvers") and founders alive at day 48 ("livers"); also the other first-year dead.

The chain, upstream first (as `experiments/P3-viability/starvation.ts`, `DESIGN.md` §4.14.4): **(L1) food in reach → (L2) eats when hungry (share of hungry hours with food going down) → (L3) handling rate → (L4) hours eating a day → (L5) eaten against spent.**

- **Rule, written now:** a link *differs* if, over each founder's days 1–10, the groups' medians differ by at least 20% and a permutation test (10,000 shuffles, within seed) gives p < 0.05. **The first broken link is the most upstream link that differs.** Its day of first difference is the first day from which a 3-day window of the same test differs.
- **Predicted:** L1 does not differ (within 20%). The first link that differs is L3, the handling rate (starvers eat low-yield food: greens, grass, handfuls, few dug roots and fewer sticks), with L4 also differing; survivors' intake rises toward their spending over the first 48 days.

### 4. What replacement would take

Over A's founders: woman-hours fertile (matingReadiness above 0, §5.13.2); of those, the share with a fertile man within 150 m (a person named, §4.8) and within 600 m (a figure seen), without lines of sight; conceptions and births per woman-year alive; and from these, daughters a woman leaves:

daughters = ½ × (survival from birth to 18) × (expected woman-years alive from 18, from the life table's yearly survival; years past 5 taken at year 5's rate, capped at age 45) × (births a woman-year).

Then, holding the other two at A's values and then at a forager reference remembered from the literature (Hadza: about 0.55 surviving to 15, about 6 births a woman's life, adult yearly survival about 0.98; *as remembered*, marked so), the value each factor would need for daughters to reach 1.

- **Predicted:** fertile on 20–35% of woman-hours; a fertile man within 150 m in under half of those hours; conceptions under 0.05 a woman-year; daughters near 0 because no newborn has lived (D-094); no single factor can bring daughters to 1 at A's values of the other two.

## The end of the milestone

The first broken link, classified by the nudge protocol (`GUARDRAILS.md` §4, step 5: bug, miscalibration against a source, missing mechanism, or a negative result), and **Q23 put to the owner** with these numbers, its options, and a recommendation. A bug, or a number of the world or of bodies out of line with its source, is done next without waiting (D-034). A missing mechanism in minds waits for him.

- **Predicted classification:** ambiguous between (c) a missing mechanism in minds (Q23's (a), D-084) and (d) a genuine negative result under blank founders; not a bug.

## Runs and their size

8 seeds × 100 founders × 240 days per condition (32 runs, about 45 s each unwatched). 800 founders give about 100 survivors at day 48, enough to see a half-sd difference in a dial at about 80% power before correction; smaller differences will not be seen and that is reported as such. Fewer than 20 founders alive at year 5 means the later years' rates are reported with their counts, not tested.
