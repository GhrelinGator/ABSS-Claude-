# How often do animals kill a lone person? (step 4.6b) — results

Read 2026-12-28 against `preregistration.md` (committed at `6856294` before any run on its seeds), [O], D-151. The numbers are `logs/analysis.md`'s (seeds 1049–1064, throws 0–2, 48 runs an arm) and `logs/analysis-first-look.md`'s (seeds 123–138, throw 0, `main` as built), made by `analyse.ts` from `out/` with `count.ts`, which reads and draws nothing the sim uses (a run hashes as a bare one: seed 123, `121d27a8…` both ways). Nothing social is measured or claimed. Hunts run on real days (§2.13), so a sim day is a real day for every rate below.

## What kills founders (first look, `main` as built)

364 of 1,600 died of animals in 48 days: 0.0063 a founder-day, **2.3 a founder-year**. Founders are alone (no one of 20 kg lean within 50 m) in 97% of hours, by night and by day.
- **Big cats 210**, every one while hunting, by night and alone; men and women alike (106 and 104).
- **Wolves 151** (149 hunting, 2 answering a blow), by day and night; **every one of the 149 under 30 kg lean, 137 of them women.** Founder women start at 34 kg lean and men at 44; wolves take a lone person only if "small (lean under 30 kg) or lame" (§2.17), and the size read was the lean mass hunger leaves. A woman who had lost an eighth of hers was "small" for the rest of her hunger.
- **Aurochs 3**, goring persons who struck them. No deaths by deer.

## T-053 against `main` (fresh seeds)

| # | predicted | found | |
|---|---|---|---|
| 1 | deaths by hunting wolves ≥ 80% fewer (p < 0.05); in N only the lame | 2 against 454 (−99.6%, lower in 16 of 16 seeds, p < 0.001); both had 33.8 kg lean, so they were lame | **holds** |
| 2 | deaths by hunting cats within ±25% | 674 against 684 (−1.5%; p 0.71) | holds |
| 3 | starvation and thirst together rise by at least half of wolves' fall (≥ 226) | 1,754 against 1,675: +79 (thirst +58, p 0.033; starvation +21, p 0.19) | **does not hold** |
| 4 | alive at day 48 higher by less than wolves' fall (452) | 2,070 against 1,693: +377 (15 of 16 seeds, p < 0.001) | holds |

**By the rule, merged (1 holds).** Prediction 3 failed: most women the wolves no longer take were not about to starve. A woman reaches 30 kg lean an eighth of the way into her lean mass and dies of hunger only at two-thirds of it, so wolves were taking women who often ate again. Of the 452 spared, 377 more founders are alive at day 48, 79 more died of hunger and thirst. That is the world's number mended, not survival aimed at (T4): nothing about wolves moved but the column they read.

Founders now die of animals at 0.0039 a founder-day (1.4 a founder-year): cats 98% of it, 1.6 a year of nights spent alone.

## Big cats against sources

| | here (seeds 1049–1064, N) | source |
|---|---|---|
| prey a cat kills a year | deer 37.7, persons 7.6 near founders, plus hares | leopards about 40 (Londolozi), 50 (Kruger), 60 (Serengeti) (Hayward et al. 2006, *J. Zool.* 270: 298) |
| a strike that kills | 36% of strikes at persons land and 68% of landed ones kill | hunts ending in a kill 5% (Serengeti) to 38% (Kaudom) (Hayward et al.) |
| cats a km² | 0.013 (34.7 on 2,621 km²) | Taï 1 a km² (Boesch 1991, citing Myers 1976); at least 7 in 100 km² (Zuberbühler & Jenny 2002) |
| deaths a head a year | **1.4** (founders, cats alone; 1.6 a year of nights spent alone) | **0.055** in Taï's chimpanzees, where leopards are the first cause of death (39% of 43); attacks 0.30 a head a year (Boesch 1991, *Behaviour* 117: 220, pp. 229–230) |
| the primate in the cat's diet | persons about 17% of a near cat's kills | chimpanzees 1 of 200 Taï leopard scats; primates 64 of 229 prey events; 79% of prey items under 10 kg (Zuberbühler & Jenny 2002, *J. Hum. Evol.* 43: 873) |
| preferred prey | the nearer of a deer group (90 kg each) and a lone person (34–51 kg), whatever their mass | 10–40 kg, most preferred 25 kg; species outside it "generally avoided"; preferred prey live in small herds in dense cover and cost the hunter little risk (Hayward et al.); chimpanzees (34.5 kg) neutral, Jacobs' index 0.01 |

**Which number is out.** A founder dies of cats about 25 times as often as a Taï chimpanzee dies of leopards, where leopards are 5 to 75 times as dense: per cat, about 130 to 1,900 times as deadly. Each cat's own numbers are in line: it kills as many prey a year as a leopard and lands about as often. What differs is what it kills. Three things put persons on its menu, and only one is a number of the world:
1. **Exposure, not a world number.** Every population a source counts sleeps out of reach: chimpanzees nest in trees, foragers sleep by fires in camps, and "the essential nocturnal anti-predator adaptation was the use of trees or cliffs inaccessible to most large carnivores" (Treves & Palmqvist 2007, p. 371). Founders sleep where they stop, alone in 97% of hours, with no fire and nothing to climb. No source gives deaths a night spent so; a gap this size is what the sources would expect of such a primate.
2. **A preference by prey mass does not take adults off the menu.** Adult founders (43–51 kg) and the sim's deer (90 kg) both lie above leopards' preferred 10–40 kg; by mass a cat would prefer persons to deer, and children most of all. ROADMAP 4.6b expected this shape; read at the source, it would raise kills of persons, so it is not built here (no number for how much a 45 kg prey is preferred to a 90 kg one is given in the parts read).
3. **The world has no prey of a cat's size.** A cat here has hares (2.5 kg) and deer (90 kg); real leopards live on duikers, impala, bushbuck and monkeys, 10–40 kg, at tens a km². Persons, at 34–51 kg, are the nearest thing to a cat's preferred prey this world has, and each lone person counts as a target as a whole deer group does. **That is a missing mechanism in the world** (a prey kind), told and not asked (D-034); it is side item 40, [F], not built in this run, and it is to be set from the sources' densities and masses, never from how many persons live.

## Wolves after T-053

Wolves now take only the lame (2 deaths in 48 runs). Children, who are small by any reading, are not in founders' runs; in villages they are, and Linnell & Bjerke (2002, NINA Oppdragsmelding 722) put the victims of wolves' predatory attacks as "mainly children, and to a lesser extent adult women". The ladder is sent from `main` after the merge so the villages' table is read with it.

## Limits

- The founders' runs have no children, no fire and nobody at home: the cat's comparison is with populations that have all three.
- Boesch's leopard density is cited from Myers (1976); Zuberbühler & Jenny give only a floor. Hayward et al. and Treves & Palmqvist were read in their first halves verbatim and the rest through a summary; Gurven & Kaplan's causes of death (their Table 5) were not readable, so no forager rate of death by animals is given.
- `count.ts` attributes an animal death to the last bite within 6 hours; when two founders die of different causes in one tick they are taken in order (none were left unattributed).
