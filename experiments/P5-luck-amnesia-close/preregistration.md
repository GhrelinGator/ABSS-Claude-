# Preregistration: luck, amnesia, and starting close (2026-12-25)

- **Written:** before any run on seeds 11–26 with this script. It was tried on seed 3 only (an unused world), to see that it runs.
- **Code:** the pipeline on `main` at `5696deb` (Phase 5 as built, before 4.4l); `run.ts` here. Nothing in `src/` changes.
- **Author/model:** Opus 5.6, in claude.ai chat, on the owner's choice of three from a list of twelve ("I want you to do 2, 4, and 6", D-126).
- **Common to all:** 100 founders a world, the Hadza's temperatures, 48 days a compressed year. No social phenomenon is claimed whatever comes out.

## 1. Luck: how much of who lives is chance?

**Runs:** seeds 11–18, each founding group run 20 times to day 48. Throw 0 is the ordinary run. In throws 1–19 every random stream but the land's and the weather's is started afresh after the first tick, so the people, their genes, places, world and weather are the same and only the other dice differ.

**Measures:** (a) the standard deviation of the number alive at day 48 across throws, by group, and for the sum of eight groups; from it, the smallest difference between two arms of eight groups that chance alone gives less than 1 time in 20 (1.96 × √2 × that deviation). (b) The share of the variance in founders' fates (alive or dead at day 48) that belongs to the founder: the one-way ANOVA estimate of the intraclass correlation over 20 throws; the rest is luck. (c) How much of (b) is sex and starting fat.

**Predictions:** a group's deviation 3–5; the sum's 9–13, so arms must differ by about 25–36 of 800 to be told from chance; the founder's share 5–20%, so more than 80% luck; most of the founder's share is sex and fat.

**Then** past comparisons on eight groups are read against (a), as they stand in their results files.

## 2. Amnesia: did learning keep the survivors alive?

**Runs:** seeds 11–26 to day 48; everyone alive then goes on from the same saved moment for 48 more days in three arms, 3 throws each: **K** keeps everything; **M** has all memory wiped but keeps practised skill; **W** has everything learned wiped (every column marked learned, checked empty). Bodies, places, world and season are the same.

**Measure:** share alive 48 days later, by arm, summed over throws; a sign-flip test over the 16 worlds on K − W. Also eaten ÷ spent over the first ten days.

**Rule:** learning kept them alive if W ÷ K ≤ 0.67 and p < 0.05; it did not if W ÷ K ≥ 0.9; in between, partly or not settled.

**Predictions:** K about 0.33 (`P4-persistence`), W about half of it; M close to W, since practice is worth less than knowing what to eat; the wiped eat a third as much of what they spend in the first ten days.

## 3. Starting close: does it end the isolation?

**Runs:** seeds 11–18, founders placed in a disc of 3000, 1000, 300 or 100 m about the same centre; the plain world and a kept one (a floor under fat, lean and water by script, tighter than `P5-kept-world`'s); 48 days; 64 runs.

**Measures,** by 8-day stretch: the share of awake time a person has another within 60 m, and within 23 m (voice); signals begun and delivered; words understood alike by two living persons; gives, matings, conceptions; alive and causes of death.

**Rule:** starting close ends the isolation if, in the kept world, the 100 m start against the 3000 m start has at least twice the share of awake time within 60 m in days 41–48 **and** at least twice the signals delivered.

**Predictions:** company is high at first and drifts apart, under 0.2 by days 41–48 even from 100 m; deliveries rise less than twofold; blows kill more; in the plain world fewer live from 100 m, since food near the centre is used up. So: rule not met.

**Known limits:** founders placed together have no history together; a disc of 100 m is a start by script, never a setting to keep (`CLAUDE.md`, rule 4).
