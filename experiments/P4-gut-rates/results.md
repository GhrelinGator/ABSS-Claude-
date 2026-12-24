# Results: P4-gut-rates, the gut's rates read at the source (milestone 4.4j)

- **Date:** 2026-12-24, unattended run (Opus 5.5 on an [O] milestone). A body calibration (D-034): the owner is told, not asked. Logged first as T-042; decision D-112.
- **Why:** 4.4h (D-111) found that a meal eaten more slowly than the gut passes food on (3 kcal a minute, an unsourced estimate) is felt as nothing, so a blank mind learns eating as worthless for hunger. The gut's rate, the stomach's 0.3 kg an hour (an estimate) and the absence of any lag before solids leave were to be read at the source and fixed where out of line, toward the measured value, never toward eating more.
- **Code:** `check.ts` (scripted bodies in the real `body.gut` and `body.metabolism`: a meal in one tick, grazing at a steady rate, a newborn's feed), written and run on `main` before `src/` changed (`logs/check-main.md`), then on the change (`logs/check-4.4j.md`). `young.ts`, side work 18's suckling check copied with its first part (the stomach's fixed rate) dropped and "empty" read as under 2% of the stomach's most (`logs/young.txt`). Founders: 4.4e's `persist.ts` A and 4.4h's `choices.ts` A with `addenda.ts`, unchanged, seeds 11–18 (`logs/`).
- **Nothing social is measured or claimed.**

## What was read

| Source | What it measured | Used for |
|---|---|---|
| [Vasavid et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4102158), J Neurogastroenterol Motil 20:371 | 189 healthy adults, 7 centres; 100 g steamed rice, a 65–70 g egg with 5 mL oil, 100 mL water, "267 kcal"; the egg labelled. Medians (5th–95th): left at 0.5 h 88.3%, 1 h 61.8% (33.2–86.3), 1.5 h 35.6%, 2 h 16.3% (2.7–49.8), 3 h 3.4%, 4 h 1.1% (0.2–8.8); lag 18.6 min (0.5–39.1); half-time 68.7 min (45.1–107.8); men 63.1, women 74.0 | the curve the time constant is fitted to |
| J Nucl Med 1989;30(6):1106, "The effect of meal energy content on gastric emptying" ([PubMed 2738691](https://pubmed.ncbi.nlm.nih.gov/2738691/)) | 12 healthy men; a solid meal of fixed composition (40% carbohydrate, 40% protein, 20% fat): "T1/2 = 57', 70', and 95' for 150 kcal, 300 kcal and 600 kcal" | half-times by a meal's energy; the 600 kcal meal's first half at 3.2 kcal a minute |
| [Siegel et al. 1988](https://pmc.ncbi.nlm.nih.gov/articles/PMC1433265), Gut 29:85 | 24 volunteers, egg or chicken liver with a liquid: lag 31 ± 8 and 62 ± 16 min, half-times 77.6 ± 11.2 and 94.1 ± 14.2; "the initial lag in emptying of solid food is due to the processing of food into particles small enough to pass the pylorus"; after it, solids empty at the liquids' rate | that the lag is the grinding |
| [Nusynowitz & Benedetto 1994](https://jnm.snmjournals.org/content/jnumed/35/6/1023.full.pdf), J Nucl Med 35:1023 | "a standard 300-g (350 kcal) meal" of eggs and toast: after a lag (starting index under 45 min) 0.74 ± 0.19% a minute in 10 men ("2.2 g min-1"), 0.52 ± 0.05 in 10 women; "liquid meals do not show a lag phase, since trituration is unnecessary" | rates after the lag; liquids |
| [Lee et al. 2000](https://pmc.ncbi.nlm.nih.gov/articles/PMC1756454), Gut 46:768 | egg meal by scintigraphy: lag 43 (SD 12) min, half-time 100 (20) | spread of lags and half-times |
| A 2014 review's Table 2 ([gou068-T2](https://pmc.ncbi.nlm.nih.gov/articles/PMC4324868/table/gou068-T2)) | breath tests, solid meals: Szarka 2008 238 kcal 68 ± 15 min; Maes 1994 250 kcal 71 ± 27; Ghoos 1993 320 kcal 72 ± 22; Perri 2010 378 kcal 88 ± 29 | half-times of standard meals |
| [Marathe et al. 2017](https://drmc.library.adelaide.edu.au/dspace/bitstream/2440/105008/2/hdl_105008.pdf), Physiol Rep 5:e13122 | 39 healthy adults, 75 g glucose in 350 mL: "the mean gastric emptying was ~1.5 kcal/min and no subject had an emptying rate ≥3 kcal/min"; emptying "exhibits a wide interindividual variation of between 1 and 4 kcal/min in healthy subjects" (citing Brener et al. 1983, Lin et al. 1989, Jones et al. 2001; not read) | the most the gut passes |
| [Moore et al. 1984](https://www.osti.gov/biblio/6540230), Dig Dis Sci 29:513 | 50, 300 and 900 g meals: "absolute emptying rates increased directly and significantly with meal weight"; more energy slowed solids | a heavier meal leaves faster in grams a minute |
| [Calbet & MacLean 1997](https://pmc.ncbi.nlm.nih.gov/articles/PMC1159224), J Physiol 498:553 | 600 mL liquids of 0.1–0.7 kcal/mL: half-times 9.4 to 26.4 min, "linearly related" to energy density | a dilute meal leaves faster |
| [Collins et al. 1983](https://gut.bmj.com/content/24/12/1117), Gut 24:1117; [Schirra et al. 1996](https://www.jci.org/articles/view/118411), J Clin Invest 97:92; [Hunt & Stubbs 1975](https://pmc.ncbi.nlm.nih.gov/articles/PMC1330851), J Physiol 245:209 | solids: "a delay (lag period) which was followed by linear emptying", the lag "prolonged as the calorie content increased"; glucose "a power exponential pattern with a short initial lag"; the denser a meal, the less volume leaves in 30 min (abstracts) | the shape |

Only abstracts were read for Collins, Schirra, Hunt & Stubbs, Moore, Calbet & MacLean and the 1989 paper; Vasavid, Siegel, Nusynowitz & Benedetto and Lee in full or in their results.

## What was out of line on `main`

`logs/check-main.md`, a Hadza-like man:

| | measured | `main` |
|---|---|---|
| a 267 kcal meal: left at 0.5 / 1 / 1.5 / 2 h | 0.88 / 0.62 / 0.36 / 0.16 | energy 0.66 / 0.33 / 0 / 0; bulk 0.44 / 0 / 0 / 0 |
| its half-time | 68.7 min (45.1–107.8) | 45 (energy), 27 (bulk) |
| half-times, 150 / 300 / 600 kcal | 57 / 70 / 95 | 25 / 50 / 100 (energy); bulk 15 / 30 / 60 |
| grazing at 60–180 kcal an hour for 2 h | – | gut and stomach empty; felt hunger unchanged |

Three things, all out of line: anything under 3 kcal a minute passed within the 10-minute tick, where measured meals of any size take about an hour to half leave and wait 20–40 minutes before they start; the stomach passed a fixed 0.3 kg an hour, so a 300 g meal left within an hour; and bulk and energy left apart (a 267 kcal, 0.27 kg meal's bulk was gone in 54 minutes, its energy in 90). **The most the gut passes, 3 kcal a minute, is in line** (healthy people 1–4; the 600 kcal meal's first half at 3.2), so it was kept, and with it a full gut of 1,080 kcal (§4.9.1).

## The change (T-042, `DESIGN.md` §3.8, §4.9.2)

The gut's food passes into the tissues in **two first-order stages of 40 minutes each**: it is ground into chyme (a new body column, a share of the gut), and chyme passes on, at most 3 kcal a minute; the stages are solved exactly over each tick. **The stomach's bulk passes in the share of the gut's energy that passed**, so a meal leaves as one; bulk with no energy waiting passes at the second stage's share. The stomach's fixed 0.3 kg an hour is removed, and with it a young body's own stomach rate (§3.13.2). Nothing in minds changed.

Two equal stages give the measured shape, a slow start and then a faster fall, without a separate lag. 40 minutes was fitted to Vasavid's curve before the code (root-mean-square error 0.040; 0.038 at 42 minutes, which fits the 150–600 kcal half-times less well).

## Against the targets written before the first run (T-042)

`logs/check-4.4j.md`:

| Target | Result | |
|---|---|---|
| Vasavid's curve within 0.06 (root-mean-square), energy and bulk | 0.039 and 0.039 (0.83 / 0.56 / 0.34 / 0.20 / 0.06 / 0.02 at 0.5 / 1 / 1.5 / 2 / 3 / 4 h) | met |
| its half-time within 45–108 min | 67 | met |
| 150, 300, 600 kcal within a quarter of 57, 70, 95 | 67, 67, 105 | met |
| 238, 320, 378 kcal within the measured mean ± SD | 67 (68 ± 15), 67 (72 ± 22), 72 (88 ± 29) | met |
| a 1 kg, 1,000 kcal meal 90% gone in 3–6 h | 5.2 h | met |
| a newborn's 50 g feed of milk half gone in 16–86 min | 67 | met |

The model's curve is a little fast in the first hour and slow after two (Vasavid's medians fall more steeply between 1 and 3 hours); a small meal's half-time does not shorten with its size as the 1989 paper's 150 kcal meal did (67 against 57), because only the most, 3 kcal a minute, depends on how much is waiting.

## What it does to grazing

Food at 1,000 kcal a kg, swallowed evenly for 2 hours from an empty gut (`check.ts` §3; the gut's half of felt hunger):

| kcal an hour | `main`: gut at 2 h | Δ hunger | 4.4j: gut at 2 h | stomach | Δ hunger | an hour later |
|---|---|---|---|---|---|---|
| 60 | 0 | 0 | 66 kcal | 0.07 kg | −0.031 | −0.012 |
| 120 | 0 | 0 | 132 | 0.13 | −0.061 | −0.024 |
| 180 | 0 | 0 | 198 | 0.20 | −0.092 | −0.036 |
| 300 | 240 | −0.111 | 357 | 0.36 | −0.165 | −0.082 |
| 600 | 840 | −0.389 | 905 | 0.91 | −0.419 | −0.335 |

A slow meal is now held for about an hour after it is swallowed, and hunger reads it; a meal that brought nothing is still felt as nothing.

## Founders (seeds 11–18, same founders; against `main`)

**4.4h's instrument** (`choices.ts` A, 48 days, `logs/analysis-choices.md` and `logs/addenda-choices.md`, against `experiments/P4-hungry-choices/logs/`); the instrument recomputed all 712,456 choices of arm A and matched each one and the act begun (`logs/choices-runs.log`):

| Meals begun hungry, days 1–10: Δ hunger to the next choice | `main` | 4.4j |
|---|---|---|
| got nothing | +0.001 (15,163) | +0.001 (14,232) |
| under 100 kcal an hour of work | +0.004 | −0.026 |
| 100–180 | +0.004 | −0.037 |
| 180–300 | −0.035 | −0.077 |
| 300–600 | −0.097 | −0.125 |
| 600 or more | −0.237 | −0.255 |

| Hungry decisions with eating offered, days 1–10 | `main` | 4.4j |
|---|---|---|
| eating won | 30.4% | 30.0% |
| best eating predicts any hunger relief | 25% | 42% |
| winner − best eating: hunger term | −0.013 | −0.024 |
| winner − best eating: fatigue term | +0.120 | +0.123 |

| Eaten ÷ spent (pooled) | days 1–10 | 11–20 | 21–30 | 31–40 | 41–48 |
|---|---|---|---|---|---|
| `main` | 0.188 | 0.281 | 0.401 | 0.635 | 0.788 |
| 4.4j | 0.196 | 0.315 | 0.421 | 0.692 | 0.846 |

**Five years** (`persist.ts` A, 240 days, `logs/analysis-persist.md` against `experiments/P4-shell/logs/analysis-on.md`): **alive at day 48 156 against 107** (higher on 7 of 8 seeds: 24/16, 13/10, 21/11, 23/15, 19/20, 17/12, 20/14, 19/9), at day 96 48 against 27, at day 240 17 against 8; year 1 deaths by starvation 350 against 383, thirst 118 against 151, animals 121 against 92; women 111 alive at day 48 (80), men 45 (27); kcal eaten a day in days 1–10 (median) women 420 (382), men 401 (365); 2 newborns born, both dead of cold.

**What this says.** The slow meals that 4.4h found unfelt are now felt (−0.026 to −0.037 under 180 kcal an hour, against +0.004), and the mind's predictions follow: eating is predicted to relieve hunger in 42% of hungry decisions in the first ten days, against 25%. Eating still wins no more of those decisions (30%): what beats it is still the fatigue digging brings (+0.12), which this change did not touch. Founders eat a little more in every window (eaten ÷ spent 4–10% higher) and half as many again live to day 48. This was a calibration toward measured gastric emptying with its targets written before the run; survival was not a target and is reported, not tuned for (D-106). Arms differ by chance (`RISKS.md`), but the change is in the link measured and moves it in every window, and the count alive moved on 7 of 8 seeds.

## A newborn's gut (`young.ts`, `logs/young.txt`, seed 11, 3 days)

| body month, mass | rule | milk kg a day, side work 18 | 4.4j | feeds a day | mean feed g |
|---|---|---|---|---|---|
| 0, 3.11 kg | to full when (nearly) empty | 0.88 | 0.77 | 5.7 (6.0) | 137 (147) |
| 6, 5.57 kg | to full when (nearly) empty | 1.39 | 1.51 | 5.3 (4.7) | 284 (297) |
| 12, 8.01 kg | to full when (nearly) empty | 1.88 | 2.24 | 4.7 (4.0) | 480 (469) |
| 0, 3.11 kg | whenever there is room | 0.96 | 2.36 | – | – |

At a newborn's mass, feeding when the stomach has nearly emptied stays inside the measured 478–1,356 mL a day and 4–13 feeds. But the most a young body can pass is no longer on its own slower scale: a 3.1 kg body suckling whenever it has room could take 2.4 kg a day, against 1.36 at most measured. What bounds it is the breast (at most 1.5 kg a day, §3.13) and its own choice; the measured newborn half-time (47 min) is faster than the model's 67, so a stomach on the newborn's own clock would pass more, not less. Named in `RISKS.md` for 4.4i.

## Not in this version

A lag that lengthens with a meal's energy or its density (Collins; Siegel's liver); liquids without the grinding stage (Nusynowitz); a dilute meal's bulk leaving ahead of its energy (Calbet & MacLean; here they leave together); sex differences (men faster in Nusynowitz and Vasavid); the young's gut on their own clock (§3.13.2's "Not in this version"); a small meal's half-time shortening with its size.
