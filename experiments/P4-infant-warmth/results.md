# 4.4k: a held infant's warmth read at the source (2026-12-24, D-115, T-043)

A body calibration and a fix (D-034: the owner is told, not asked). Nothing social is claimed. Targets and predictions in `preregistration.md`, written after reading and after measuring `main` (`logs/check-before.txt`), before `src/` changed. Design in `DESIGN.md` §3.9.2.

**Code.** `check.ts`: scripted bodies (a 3.3 kg and a 2.9 kg newborn girl, 14% fat) in the real `body.heat` and `body.metabolism`, naked and asleep in still air (26–37 °C), in still air at 15 °C, and on the founders' open night held with 12–36% of the skin covered (`logs/check-before.txt`, `logs/check-after.txt`). Newborns: 4.4i's `newborns.ts` unchanged, arms A, carry and water, seeds 11–18 (`logs/runs.log`); `analyse.ts` is 4.4i's, copied to read the arms present and write `logs/analysis.md` here (its title still says 4.4i; the tables are this run's). Founders: 4.4e's `persist.ts` A, seeds 11–18, 240 days (`logs/persist-*.txt`, `logs/analysis-persist.md`).

## What was read

| source | what it says | read |
|---|---|---|
| Hey 1969, J Physiol 200:589 ([PMC1350515](https://pmc.ncbi.nlm.nih.gov/articles/PMC1350515)) | naked babies, air 4–5 cm/s; minimal O₂ "rose from 5 to 7 ml.O2/kg.min during the first 2 days of life" (over 2.5 kg); "The maximum O2 in infants over 2½ kg at birth and over 2 days old was about 2½ times the minimum O2"; the rise begins below 33 °C and "was seldom enough to prevent a fall in rectal temperature"; "visible muscular activity appears to account for only part of this increase" | abstract |
| Hey & Katz 1970, Arch Dis Child 45:328 ([PMC1647588](https://pmc.ncbi.nlm.nih.gov/articles/PMC1647588)) | for a naked baby of 3 kg the optimum "falls from about 34 °C. on the day of birth to between 32 and 33 °C. within a couple of days"; the optimum "probably approximates to the lower limit of the neutral range"; 4 kg or more about half a degree lower | full text (scanned) |
| Hey, Katz & O'Connell 1970, J Physiol 207:683 ([PMC1348735](https://pmc.ncbi.nlm.nih.gov/articles/PMC1348735)) | total insulation "averaged 0·201° C.m2.hr/kcal in the thirty-four babies who weighed over 3 kg" (0.173 m²K/W), a peak at 31 °C; "Tissue insulation accounted for … about 28% of the total in babies weighing over 3 kg"; "Approximately 10% of the total body surface area was in contact with the mattress" | abstract |
| Hey & Katz 1970, J Physiol 207:667 ([PMC1348734](https://pmc.ncbi.nlm.nih.gov/articles/PMC1348734)) | the ratio of external to tissue insulation of the whole body "averaged 2·7 but varied inversely with body weight" (babies at 25–31 °C); it "rose threefold" at 34–35 °C | abstract |
| Butte et al. 1990, Pediatr Res 28:631 ([PDF](https://www.nature.com/articles/pr1990630.pdf)) | breast-fed infants at 1 month: sleeping metabolic rate 49.2 (SD 4.0) kcal/kg/day, minimal 44.6; total energy expenditure by doubly labelled water 64 (SD 7) kcal/kg/day | full text, part |
| UNU, infants' energy expenditure by doubly labelled water ([page](https://archive.unu.edu/unupress/food2/UID09E/uid09e0d.htm)) | 270 kJ/kg/day (65 kcal) at a mean of 36 days | full text |
| Fransson, Karlsson & Nilsson 2005, Arch Dis Child Fetal Neonatal Ed 90:F500 ([PMC1721966](https://pmc.ncbi.nlm.nih.gov/articles/PMC1721966)) | a rectal–foot difference of 7–8 °C "indicates a heat loss close to the maximum for which a neonate can compensate (about 70 W/m2)"; with the mother the rectal–foot difference 1.5 °C, in a cot 7.5 °C, room about 23 °C | abstract |
| Karlsson 1996, Arch Dis Child Fetal Neonatal Ed 75:F130 ([PMC1061178](https://pmc.ncbi.nlm.nih.gov/articles/PMC1061178)) | nine newborns skin to skin on their mothers' chests: rectal temperature up 0.7 °C to 37.0 in an hour; "Minute heat losses occurred from covered areas; and heat was initially gained from areas in contact with the mother's skin"; 70 W/m² from the uncovered head | abstract |
| Delanaud et al. 2023, Appl Sci 13:4412 ([page](https://mdpi.com/2076-3417/13/7/4412)) | a neonatal manikin's surface: "trunk: 28%; head: 23%; lower limbs: 30%; upper limbs: 19%" | full text, part |
| Acta Paediatr 2007;96:655 ([PubMed 17462058](https://pubmed.ncbi.nlm.nih.gov/17462058/)) | mothers' breast skin rose 0.5 °C in the first 2 minutes of skin-to-skin contact | abstract |

Not reached: the full texts of Karlsson 1996 and Fransson 2005 (the publisher refused), and of Hey 1969 and the two J Physiol papers (abstracts only). **No source read states what share of a held infant's skin is against its carrier.**

## Against the model, before and after (`logs/check-before.txt`, `logs/check-after.txt`)

| | before | after | measured | target |
|---|---|---|---|---|
| basal, kcal/kg/day (3.3; 2.9 kg) | 48.9; 47.6 | same | about 49 (7 mL O₂/kg/min; Butte 49.2) | in line, kept |
| tissue insulation closed, m²K/W (3.3 kg) | 0.122 | **0.049** | about 0.046–0.048 | 0.035–0.060: **met** |
| tissue insulation open | 0.030 | **0.012** | about 0.015 | 0.008–0.020: **met** |
| lower critical temperature, naked, still air (3.3; 2.9 kg) | 31; 31.5 °C | **33; 33.5 °C** | about 34 on day 1, 32–33 after | 32–34.5, the 2.9 kg no lower: **met** |
| most heat made in cold, asleep, × basal (3.3; 2.9 kg) | 3.46; 3.48 | **2.49; 2.49** | about 2.5 × the minimum | 2.2–2.9: **met** |
| the same, W/m² | 111; 104 | **80; 74** | about 70 | 55–85: **met** |
| naked in still air at 15 °C: core at 26 °C after | over 48 h (core held at 37) | 6 h; 3.8 h | below 33 °C a fall is seldom prevented | predicted within 12 h: met |
| the founders' open night (air 18 °C, radiant 13, wind 1.5 m/s), held, 12% covered | 3.4 × basal, core 35.3–36.8 at 12 h | **dead of cold at 3.7 h (3.3 kg), 2.5 h (2.9 kg)** | — | predicted dead within the night: met |
| … 24% covered | 2.9–3.2 ×, 37 °C | 3.3 kg core 26.7 at 12 h; 2.9 kg dead at 6 h | — | — |
| … 36% covered | 2.5–2.7 ×, 37 °C | alive, core 27.6–28.7 at 12 h | — | — |
| a woman's 12 h on that night, 12% covered against none | 1,373 against 1,567 kcal | (a newborn now covers about 2% of her) | — | — |

Every test of §3.9's targets passes unchanged (all 440 tests).

**What the model's newborn spends** (measured 64–65 kcal/kg/day in total at about a month, by doubly labelled water, in clothed infants kept warm): the model's newborns in the open spent 390–640 kcal a day before (2.5–2.9 × basal, 4.4i) and about 400 now (2.8 × basal on day 0), at or near their most. That is what the open air at night asks of a naked newborn, not a number of the body out of line: kept warm, the model's newborn spends 0.99–1.05 × basal asleep (the neutral sweep).

**The held infant's covered share** stays at 12%: no source read states it, and what was read gives floors close to it (a naked baby on a mattress touches it with about 10% of its skin; the front of a neonate's trunk is about 14% of its skin). It now decides whether a held newborn lives through a night in the open: at 12% it dies within hours, at 36% it lives the night severely cold (core about 28 °C). Named in `RISKS.md`.

## Newborns (`newborns.ts`, seeds 11–18, 394 scripted births an arm; `logs/analysis.md` against 4.4i's `../P4-newborn-deaths/logs/analysis.md`)

| | A | carry | water* |
|---|---|---|---|
| **alive 24 days after birth** (4.4i) | **0** (3) | **2** (33) | **6** (153) |
| days lived, median (4.4i) | 0.3 (6.1) | 0.4 (10.3) | 0.3 (20.1) |
| deaths of cold (4.4i) | 373 (130) | 355 (115) | 352 (40) |
| of them: median days lived; at night; carried | 0.3; 100%; 2% | 0.3; 100%; 94% | 0.3; 100%; 95% |
| blows (4.4i) | 9 (18) | 27 (84) | 31 (133) |
| dehydration (4.4i) | 8 (165) | 9 (108) | 2 (36) |
| newborns' core on day 0, mean; shivering | 32.7 °C; 93% of ticks | 33.0; 92% | 32.9; 92% |
| mothers' kcal out on the day of delivery (4.4i) | 3,771 (3,666) | 3,739 (3,520) | 3,733 (3,511) |
| mothers alive at day 26 (of 394) | 243 | 229 | 251 |

\* as in 4.4i: carried and fed by script, the mother's water topped up (an experiment only).

Every birth in the rearing script is in daylight, about 0.7 days in; the newborns die on their first evening or night, in A mostly lying where they were born (58% alone), in carry and water in their mothers' arms. Seeds 15, 16 and 18 lose every newborn within a mean of 0.1 days (about 2.4 hours) of birth in every arm; only seed 12 keeps any alive in water (6 of 54). With almost no newborn living past day 1, blows and thirst kill fewer: there is less time for them.

## Founders (`persist.ts` A, seeds 11–18, 240 days; against `../P4-gut-rates/logs/analysis-persist.md`)

Only the contact fix reaches founders (all adults): a larger body touching a smaller one now counts less of its skin covered. Alive at day 48 **151 against 156** (prediction: within ±15%, met; by seed 27, 13, 13, 22, 21, 17, 22, 16), at day 96 44 against 48, at day 240 7 against 17; year 1 deaths by starvation 394 against 350, thirst 106 against 118, animals 108 against 121; women alive at day 48 110 (111), men 41 (45); eaten ÷ spent in days 1–10, livers' median 0.22 (0.23), rising to 0.94 by days 39–48 (0.93); 3 newborns born, all dead of cold (2 and 2). Read as arms that differ by chance about as much as a small mechanism moves them (`RISKS.md`, D-107): nothing here is a link that moved. Five-year counts are small (7 against 17 at day 240); no claim is made of them. `logs/analysis-persist.md` is the founders' baseline from now on.

## Reading

1. **Two numbers of the newborn's body were out of line and are now at their sources:** its tissue insulation (2.5 times the measured) and the most heat it could make against cold (about 40% over). Both made the model's newborn warmer than a real one: it held 37 °C naked in still air at 15 °C. Corrected, a naked newborn's lower critical temperature is 33 °C, as measured, and in still air at 15 °C it reaches 26 °C in 4–6 hours.
2. **A geometric error was fixed:** a mother counted a newborn as covering 12% of her skin, about four-fifths of the newborn's whole skin; two skins now touch over the smaller one's area. Bodies of one size are as before.
3. **So warmth, not a mother's staying, is now the first broken link for a newborn.** Held by script, fed, its mother watered, a newborn dies of cold on its first night in arms in all but 6 of 394 births. This is what measured newborn bodies would do naked in the open at night with an eighth of their skin against their carrier, a 1–2 m/s wind and air of 16–22 °C operative: real infants in such places are kept warm by things these newborns don't have, or don't use (wraps and slings, a carrier's hide, shelter, fire, a body curled round them).
4. **What decides it now is the share of a held infant's skin against its carrier,** which no source read states, and what else could cover it. Things in this world that could warm a newborn already exist: hides (a held hide insulates whoever holds it, §2.15), fire (§2.16) and shelter (§2.15). How much of them a newborn would need is a measurement, side item 25, and needs no answer from the owner. Nothing about who warms whom is built or scripted into a real run.
5. **Q27 is still necessary and no longer close to sufficient:** a mother who comes back to her newborn now finds it dead of cold by its first night unless something keeps it warm.
