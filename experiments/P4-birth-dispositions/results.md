# 4.4d: two dispositions from the birth, described (2026-12-23)

A description, not an experiment: no threshold was preregistered and nothing social is claimed. What these two dials produce (a mother's bond to and care for the newborn she bore, a newborn's suckling at a body it lies against) is built in by D-098 and counted as given by Phase 4's checks. `DESIGN.md` §5.17, D-098 (the owner's answer to Q22), D-102.

**Script:** `rearing.ts` (`node experiments/P4-birth-dispositions/rearing.ts [founders] [days] [seed] [--no-pull] [--no-window]`), copied from `../P4-suckle-carry/rearing.ts` (left unchanged) with the two ablations and four measures added: each mother's bond to her newborn 4 hours after the birth, the milk a newborn took on its first day, and newborns' survival split by their mothers' dials (window gain and separation sensitivity both above 0, or not) and by their own pull (above 1, or not). The real pipeline, 100 founders, the Hadza's temperatures (D-068), 26 days, seeds 11–18, four arms: **both on**, **pull off** (`sucklingPull: false`), **window off** (`birthBond: false`) and **both off** (the null model). Suckling and carrying (§5.15) are on in every arm. Outputs in `seeds/` (`on-`, `nopull-`, `nowindow-`, `off-`).

**A scripted start, as 4.4b's:** after tick 0 every founder woman of 19–35 was made pregnant through the door `mate` and her pregnancy moved on to 0.98 of gestation with no loss; every one delivered about 0.7 days in. The four arms are scripted alike and identical until the first newborn. Founders are not 4.4b's: appending two dials redrew every founder's dials after the first.

## What happened

| | both on | pull off | window off | both off |
|---|---|---|---|---|
| births (8 seeds) | 394 | 394 | 394 | 394 |
| **newborns alive 24 days after birth** | **0** | **0** | **0** | **0** |
| days a newborn lived (mean of seed means; range) | 7.9 (4.2–10.9) | 7.4 (3.5–9.8) | 8.0 (4.1–10.4) | 7.0 (3.8–9.9) |
| milk taken by suckling, kg in all | 166.7 | 5.3 | 136.4 | 4.4 |
| milk a newborn took on its first day, kg (mean of seed means) | 0.102 | 0.004 | 0.099 | 0.004 |
| milk a newborn took a day while it lived, by seed | 0.029–0.096 | 0.001–0.003 | 0.026–0.094 | 0.001–0.003 |
| share of newborn-ticks suckling, by seed | 3.4–11.3% | 0–0.1% | 3.7–11.6% | 0–0.1% |
| **mother's bond to it 4 hours after the birth** (mean of seed means) | **0.50** | 0.26 | 0.04 | 0.015 |
| mothers with a bond of 0.5 or more at 4 hours | 186 of 394 | 36 | 0 | 0 |
| mother's bond to it after one day, by seed | 0.44–0.55 | 0.24–0.32 | 0.05–0.13 | 0.03–0.08 |
| mother within 50 m, share of its first day, by seed | 0.28–0.52 | 0.29–0.50 | 0.27–0.51 | 0.29–0.49 |
| share of newborn-ticks within 0.4 m of its mother, by seed | 5.1–22.6% | 4.4–27.0% | 5.3–22.0% | 4.2–27.4% |
| share of newborn-ticks carried, by seed | 0–3.8% | 0–4.7% | 0.4–4.3% | 0–5.6% |
| persons lifted | 33 | 25 | 29 | 30 |
| mothers alive at day 26 | 249 of 394 | 260 | 251 | 260 |
| mothers' milk cost a day since the birth, by seed | 15–39 kcal | 10–11 | 15–27 | 10–11 |

Newborns' deaths by cause, pooled (some deaths in a tick when another body also died are not attributed): starvation 117, 124, 131, 96; hypothermia 86, 66, 80, 68; dehydration 67, 72, 71, 75; animals 53, 20, 20, 48; blows 30, 32, 30, 31 (both on, pull off, window off, both off).

**By dials, both on (pooled):** newborns whose mothers have both the window and separation (both dials above 0) lived 8.0 days (184 newborns), the others 7.8 (210); newborns with a pull above 1 lived 8.2 days (191), the others 7.7 (203). Both off, split the same way (the dials there act on nothing): 7.3 and 6.7; 6.9 and 7.1.

## Reading

- **Each disposition does what it was built to do, and neither is enough for a newborn to live 24 days.** The pull raises the milk newborns take 25 to 40 times (0.10 kg on the first day against 0.004; 167 kg in all against 4.4) and the share of its ticks spent suckling from almost none to 3–11%. The window raises a mother's bond to her newborn at 4 hours from 0.015 to 0.26, and to 0.50 with the pull (suckling is contact, 4 bond-hours an hour, §5.12.1). Neither changed how near mothers stay: within 50 m for a third to a half of the newborn's first day, and beside it 5–25% of its ticks, in every arm alike.
- **Where the chain breaks now.** A newborn is fed only while its mother is within 0.4 m, and nothing in the arms moved how often she is. Milk taken is 0.03–0.10 kg a day against the 0.5–1.4 kg real exclusively breastfed infants take (`../P4-suckle-carry/results.md`'s source), so newborns starve, freeze and dry out in about a week, as in 4.4b. A bond is felt only through the separation drive, which about half of the mothers feel at all (184 of 394) (`separationSensitivity` above 0, §5.12.5), and only once she has been out of sight up to an hour; what relieves it (approaching, staying, lifting) is learned (§4.10), and a blank adult mind learns little in the week a newborn lives (4.4e found founders' intake reaches their spending only after five or six weeks). Newborns of mothers with both the window and separation lived 8.0 days against 7.8 for the rest; with both off the same split gives 7.3 and 6.7, so the dials account for none of it.
- **Days lived** rose by about a day with both on (7.9 against 7.0); each alone gave about half of that or less, within the range seeds span. Nothing is claimed of it.
- This is what the two dispositions the owner chose do in blank minds, reported as found; nothing was tuned. It bears on Q23 (`docs/STATUS.md`): a newborn's life now hangs on how fast its mother's mind learns what keeps the separation down, the same link (how fast a blank mind learns what eases a drive) that Q23's recommended (a) addresses for founders' eating.

Run time: 9–17 s a seed and arm (26 days with about 50 newborns), each arm alike; the pull scans a choice's candidates once, the window is one test at each look.
