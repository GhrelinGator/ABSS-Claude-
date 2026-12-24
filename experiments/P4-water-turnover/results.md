# Results: founders' water losses against measured losses and turnover (side work 20, 2026-12-23)

A body calibration read at the source (D-103, T-036; `RISKS.md`'s "water turnover not checked", D-073). Nothing social is measured or claimed. One bug was found and fixed in `src/sim/body/heat.ts`: breath scaled with the heat made apart from shivering. Everything else is kept.

## What was run

- **`water.ts`**: the real pipeline in the Hadza's temperatures (D-068), 100 founders in a 3 km disc, seeds 11–18, 20 days, with two observers around `body.heat` that read and never write. Before `body.heat` they recompute breath's evaporation and the skin's diffusion from the same columns (closed forms, the diffusion capped as `heat.ts` caps it); after it, sweat from `sweatShare`, urine as the rest of what `body.heat` let out, and the water made by burning fuel as what it added. Means are per living founder-day (founders alive all day). `--before` recomputes breath as `body.heat` did before T-036.
- **`scripted-day.ts`**: §3.8's Hadza-like man's and woman's days (scripted bodies from `tests/fixtures`), the outing in 700 W/m² of sun, water drunk back every hour so nothing surplus passes, in four airs: the heat test's (26 ± 6 °C, humidity 0.4), a Tsimane village's (27.7 ± 5 °C, 0.785), the founders' (21.2 ± 5.9 °C, 0.8) and the founders' at humidity 0.5.
- **`experiments/P4-persistence/persist.ts` A**, seeds 11–18, 240 days, on `main` before the fix and on this branch after it (`persistence.md`).

## What founders lose (`water.ts`, before the fix)

Living founder-days, kg a day; days 1–10 → 11–20.

| | Men | Women |
|---|---|---|
| founder-days | 3,478 → 3,457 | 3,536 → 3,540 |
| **water out** | **1.46 → 1.62** | **1.23 → 1.42** |
| breath | 0.26 → 0.27 | 0.21 → 0.22 |
| skin diffusion | 0.28 → 0.27 | 0.25 → 0.25 |
| sweat (hours sweating) | 0.17 → 0.12 (1.8 → 1.5) | 0.11 → 0.08 (1.5 → 1.2) |
| urine | 0.75 → 0.94 | 0.65 → 0.85 |
| water made by burning fuel (in) | 0.39 → 0.38 | 0.31 → 0.30 |
| water taken by mouth (drink, food, milk) | 0.65 → 0.91 | 0.63 → 0.93 |
| kcal spent | 3,230 → 3,170 | 2,590 → 2,620 |
| ... of it shivering | **999 → 910** | **782 → 706** |
| mL of water out a kcal spent | 0.45 → 0.51 | 0.47 → 0.54 |
| air at the body, °C; humidity | 21.3 → 20.6; 0.80 → 0.77 | 21.5 → 20.9; 0.80 → 0.77 |
| hours' worth of ticks the body moved; air then, °C; sun then, W/m² | 1.3 → 2.1; 20 → 18; 150 | 1.3 → 1.6; 20 → 18; 150 |

By seed, water out ranges 1.27–1.89 (men) and 1.02–1.60 (women) in days 1–10. **After the fix** (below): water out 1.59 → 1.73 (men) and 1.35 → 1.57 (women), breath 0.39–0.40 and 0.31–0.32, shivering 1,060 → 972 and 833 → 769 kcal a day, 0.48–0.59 mL a kcal; other routes as before (`logs/water-*.json`; before the fix, `logs/water-before-*.json`). The urine above the least (about 0.45 kg) is water drunk or eaten beyond the body's full water, passed within hours. Other outflows (diarrhoea, burns, blood) are 0.01–0.03 kg.

## What the same bodies lose on a forager's day (`scripted-day.ts`)

| Air | Man: water out (sweat), kg; kcal; mL a kcal | Woman |
|---|---|---|
| the heat test's, 26 ± 6 °C, 0.4 | 2.90 (1.72); 3,060; 0.95 | 2.25 (1.29); 2,408; 0.93 |
| a Tsimane village's, 27.7 ± 5 °C, 0.785 | 3.22 (2.30); 2,862; 1.12 | 2.43 (1.69); 2,245; 1.08 |
| the founders', 21.2 ± 5.9 °C, 0.8 | 2.19 (1.12); 3,401; 0.64 | 1.68 (0.83); 2,692; 0.62 |
| the founders', humidity 0.5 | 2.26 (1.06); 3,433; 0.66 | 1.74 (0.78); 2,725; 0.64 |

After the fix: 2.99, 3.26, 2.31, 2.40 kg (man) and 2.32, 2.46, 1.78, 1.87 (woman); 0.64–1.13 mL a kcal.

## What was read

- **Yamada et al. 2022**, *Science* 378:909–915 (author manuscript, [eScholarship](https://www.escholarship.org/content/qt9jm401kt/qt9jm401kt.pdf?t=rxfnw8)); 5,604 people by deuterium elimination. Turnover "higher in men (4.3 L/d) than women (3.4 L/d)"; "the low end for men and women is ~1–1.5 L/day while the upper end is around ~6 L/day". "The ratio of water turnover to total energy expenditure was 0.33 ± 0.09 L/MJ (1.4 ± 0.4 ml/kcal) for adults." "Metabolic water accounts for ~10% of WT"; respiratory and transcutaneous uptake each "2 to 3% of WT", so drink and food are about 85%. "Hunter-gatherers, mixed farmers, and subsistence agriculturalists all had higher water turnover than those in industrialized economies"; people in low-HDI countries about 200 mL more after the other terms. Table S6 (read only through a summary, unverified): hunter-gatherers 4.5 ± 0.6 L a day (men, n = 21) and 3.9 ± 0.6 (women, n = 19). Turnover grows with physical activity (about 1,000 mL a day for a PAL 1.0 higher), body mass, humidity, altitude and temperature (about 1,000 mL more at 30 °C than at 0–10 °C).
- **Swanson & Pontzer 2020**, *Am J Hum Biol* 32:e23365 ([DukeSpace](https://dukespace.lib.duke.edu/server/api/core/bitstreams/736e264a-c077-46dc-8e21-5256f586133f/content)): deuterium turnover "includes all sources of water gain and loss"; sweat "is a minor avenue of water loss for sedentary populations in temperate or climate-controlled settings" and "can be significant in hot climates and with high levels of physical activity". US adults 3.59 ± 0.96 (men) and 2.99 ± 0.72 (women) L a day; Aymara 3.52 and 2.93; Shuar men 9.37 ± 2.3.
- **Pontzer et al. 2021**, *Current Biology* 31:1804–1810, through [Duke's release](https://today.duke.edu/2021/03/humans-evolved-be-water-saving-ape) only (the paper refused the fetch): 309 people from farmers and hunter-gatherers to office workers turn over "some three liters" a day, 30–50% less than apes. Its Hadza numbers were not reached.
- **Rosinger & Tanner 2015**, *Public Health Nutr* ([PMC10271473](https://pmc.ncbi.nlm.nih.gov/articles/PMC10271473)): Tsimane adults by 24-hour recall in the dry season of 2012, metabolic water left out, men 4.95 (SD 1.74) and women 4.43 (1.32) L a day, about half from food. **Rosinger 2015's thesis** ([UGA](https://getd.libs.uga.edu/pdfs/rosinger_asher_y_201505_phd.pdf)): a year later, at a mean 27.7 °C (17–37.5), 50% of adults' urine averaged above 1.020 (concentrated); **Rosinger et al. 2021** ([PMC9177510](https://pmc.ncbi.nlm.nih.gov/articles/PMC9177510)): humidity 78.5%.
- **IOM 2005**, *Dietary Reference Intakes for Water* ([NAP, chapter 4](https://nap.edu/read/11537/chapter/15)): breath "about 200–350 mL/day for sedentary people and can increase to 500–600 mL/day for active people who live in temperate climates", activity having "a greater effect" than air temperature and humidity; insensible diffusion through the skin "approximately 450 mL/day"; urine "usually" 1–2 L a day; "Fecal water loss in healthy adults is approximately 100–200 mL/day", increased with fibre; sweat 0.3–1.2 L an hour at work in very hot climates; needs "can double in hot weather (86°F or 30°C)". **Brandis, *Fluid Physiology*** ([LibreTexts](https://med.libretexts.org/Bookshelves/Anatomy_and_Physiology/Fluid_Physiology_(Brandis)/03%3A_Water_Balance/3.01%3A_Water_Turnover)): the least urine is set by the solutes and the kidney's most concentration, 600 mOsm at 1,200 mOsm/kg needing 500 mL.
- **Rose et al. 2015**, *Crit Rev Environ Sci Technol* ([PMC4500995](https://pmc.ncbi.nlm.nih.gov/articles/PMC4500995)): faeces "composed of 74.6% water", median wet mass 128 g a day, "increased by a factor of 2 in low income countries (high fiber intakes)"; faecal water 0.1 L a day (0.053–0.265), read through a summary of its Table 10.

## Route by route

| Route | Model | Source | Verdict |
|---|---|---|---|
| Breath | ISO 7933: 0.0173 *M* (5.87 − *P*_a); 0.42 kg a day at 3,000 kcal, 20 °C, humidity 0.5; founders 0.21–0.27 | 200–350 mL sedentary, 500–600 active (IOM) | *M* left shivering out: **a bug** (below) |
| Skin diffusion | 0.45 kg a day at 20 °C and 0.5 (its calibration); founders 0.25–0.28 at humidity 0.8 | about 450 mL a day (IOM) | in line; lower in humid air by the vapour gradient |
| Least urine | 0.5 kg a day for a basal rate of 1,500 kcal | 500 mL for 600 mOsm (Brandis) | in line |
| Sweat | ISO 7933's balance, at most 1 kg an hour for 1.5 m² of skin; 0.8–2.3 kg on the scripted days | 0.3–1.2 L an hour at hot work (IOM) | in line |
| Faecal water | none | 100–200 mL (IOM), median 0.1 L (Rose) | **missing**; small while founders eat a tenth of what they spend |
| Metabolic water (in) | 0.12 kg per 1,000 kcal | about 10% of turnover (Yamada) | in line (0.30–0.39 kg of 1.2–1.6) |

**The bug.** ISO 7933's *M* is the whole metabolic rate: breath follows the oxygen taken in, and shivering takes it in like any work. `body.heat` read *M* as `heatW`, the heat made apart from shivering, so a shivering body breathed out the water of its resting rate. Founders shiver 700–1,000 kcal a day, so about 0.1 kg of water a day and a few watts of heat on a cold night were left out. Fixed: breath reads the heat made plus the shivering asked for in the last tick (`body.heat`'s own `shiverShare`, since metabolism clears the shivering column once charged).

## The totals

Founders lose 1.2–1.6 kg a day before the fix and 1.35–1.73 after, 0.45–0.59 mL a kcal, about a third of measured turnover per kcal (1.4 ± 0.4). That is not a sign the body loses too little:
- **Turnover is what passes through**, and counts water drunk beyond need and passed as urine (usually 1–2 L a day): it bounds what a body cannot avoid losing from above, not from below.
- **Founders live where little water is needed**: air of 21 °C on average at a humidity of 0.8, 18–20 °C while moving, 1.3–2.1 hours of moving a day, and 150 W/m² of sun then. The same bodies, on a forager's day with a sunny outing, lose 0.62–0.66 mL a kcal in the founders' own air and 0.93–1.12 in warmer air, with sweat 0.8–2.3 kg.
- **The Tsimane** take in 4.4–5.0 L a day by mouth, and in another season half their adults' urine was concentrated at 27.7 °C. The model's forager day in that air costs 2.4–3.3 kg. The studies differ in season and year and measured no energy spent, so this cannot place a number; if a later reading finds that hot, humid work costs foragers more than §3.9's sweat gives, that is where to look.

## What it changed (`persistence.md`)

4.4e's measures, seeds 11–18, 240 days, `main` before the fix against this branch after it: alive at day 48 119 → 103, at day 240 12 → 9; deaths of dehydration in year 1 129 → 159 (0.25 → 0.32 a person-year), starvation's unchanged (391 → 390); women still outlast men (97 → 86 against 22 → 17 at day 48), and after year 1 no fertile man is near a fertile woman. Seeds diverge after the first changed tick, so per-seed differences mean little; the direction is the one an added loss predicts. `analysis-after.md` is the baseline 4.4f asked for, as `main` stands after this merges.

## Found on the way, for side item 21

**Founders spend about 30% of their energy shivering**: 910–999 kcal a day (men) and 706–782 (women) in their first 20 days, against 3,170–3,230 and 2,590–2,620 spent in all (972–1,060 and 769–833 after the fix). Without it they would spend about 2,250 and 1,850, near the Hadza's measured 2,650 and 1,880 (Pontzer et al. 2012, as remembered). They sleep naked in nights of about 15 °C (no fire, hide or posture yet; §3.9 names posture as not built), and a naked sleeper in still shade at 20 °C shivers 1,144 kcal a day in `heat.test.ts` (1,273 after this fix). And founders moved in only 1.3–2.1 hours' worth of ticks a day, though 4.4e counted 8–9 hours a day at approach and avoid: much of those acts is spent standing.
