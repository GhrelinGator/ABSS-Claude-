# Results: P4-founder-fat, founders' fat across its measured spread (milestone 4.4g, 2026-12-24)

The change is `docs/DESIGN.md` §4.9.6's "Fat across its measured spread" (the owner's backup in his answer to Q23, D-106; T-040); the predictions were written in `preregistration.md` before the arm with the spread ran. On against off is the same pipeline with `config.founders.fatSpread` left out (on) or `false` (off), so the same founders' places, sexes, ages and genomes (`tests/unit/founder-fat.test.ts`; `compare.ts` checks sexes, ages and dials) with only their fat different. Seeds 11–18, 100 founders in a 3 km disc, the Hadza's temperatures. Nothing social is measured or claimed.

**Off is `main` before 4.4g, to the bit:** all eight `persist-off-*.txt` match 4.4f's `persist-on-*.txt` line for line, `analysis-off.md` matches 4.4f's `analysis-on.md` exactly, and all eight `rearing-off-*.txt` match 4.4f's `rearing-on-*.txt`. So the spread changes nothing but fat.

## In one paragraph

**By the preregistered rule, the measured spread of founders' fat does not help founders through the first year, and it leaves no daughters.** 111 founders were alive at day 48 with it and 116 without (0.96 times, ahead in 4 of 8 seeds; predicted not met, at 1.0–1.2, so a little below the band). Fat matters a great deal *within* a sex: the fattest third of women were 3.1 times as likely as the leanest third to be alive at day 48, the fattest third of men 4.2 times. But spread about a mean that does not move only changes *who* outlasts the first weeks, not how many: more men lived (31 against 18), fewer women (80 against 98), and starvation killed 367 against 360. Eaten ÷ spent is the same in every ten-day window. One newborn was born in five years and died; of 394 scripted births none lived 24 days (1 of 394 without the spread). **Both of D-106's steps have now fallen short, so nothing more is tuned for persistence and Q24 is the owner's.** The spread stays on `main`: it is the measured body.

## 1. Founders alive (measure 1)

| Seed | on: day 48 / 96 / 240 | off: day 48 / 96 / 240 |
|---|---|---|
| 11 | 21 / 9 / 1 | 21 / 8 / 1 |
| 12 | 9 / 0 / 0 | 13 / 3 / 2 |
| 13 | 17 / 6 / 1 | 10 / 3 / 1 |
| 14 | 15 / 1 / 1 | 14 / 1 / 0 |
| 15 | 16 / 5 / 0 | 21 / 8 / 2 |
| 16 | 15 / 3 / 2 | 11 / 2 / 0 |
| 17 | 6 / 0 / 0 | 15 / 6 / 1 |
| 18 | 12 / 6 / 1 | 11 / 6 / 0 |
| all | **111** / 30 / 6 | **116** / 37 / 7 |

- On ÷ off at day 48: 0.957, on ahead in 4 of 8 seeds. **"The spread helps founders through the first year" (≥ 1.2 and ≥ 6 of 8): not met**, as predicted; the ratio fell just below the predicted 1.0–1.2.
- Alive at day 48 by sex: **women 80 on, 98 off; men 31 on, 18 off** (of 407 women and 393 men). Not preregistered by sex; the preregistration's reason expected women's gains and losses to cancel and men's fattest to gain. Men gained. Women lost a little more than the even rise across their thirds (measure 5) accounts for: the middle third, whose fat is about off's 9.0 kg, lived at 0.20 against off's women at 0.24. The arms diverge from the first changed choice, and D-107 saw differences of this size from a mechanism with no path to their cause (`RISKS.md`), so nothing is read from it.

## 2. Eaten ÷ spent by ten-day windows (measure 2)

| Days | on | off | on − off (predicted band) | women on / off | men on / off |
|---|---|---|---|---|---|
| 1–10 | 0.178 | 0.180 | −0.003 (±0.03: within) | 0.200 / 0.202 | 0.159 / 0.162 |
| 11–20 | 0.283 | 0.287 | −0.004 (±0.03: within) | 0.317 / 0.315 | 0.254 / 0.263 |
| 21–30 | 0.383 | 0.408 | −0.025 (±0.10: within) | 0.398 / 0.456 | 0.367 / 0.358 |
| 31–40 | 0.657 | 0.695 | −0.038 (±0.10: within) | 0.683 / 0.734 | 0.618 / 0.599 |
| 41–48 | 0.837 | 0.859 | −0.023 (±0.10: within) | 0.855 / 0.913 | 0.801 / 0.661 |

**As predicted: no change.** Founders eat a fifth of what they spend in their first ten days with or without the spread.

First 48 days, founders' deaths by cause (on / off): starvation 367 / 360, dehydration 161 / 175, animals 126 / 102, poisoning 18 / 27, blows 14 / 14, infection 3 / 4, shock 0 / 2.

## 3. Daughters a woman leaves (measure 3)

`analyse.ts` on each arm (`logs/analysis-on.md`, `logs/analysis-off.md`):

| | on | off |
|---|---|---|
| founders alive at the start of years 1–5 | 800, 111, 30, 15, 8 | 800, 116, 37, 18, 11 |
| starvation deaths in year 1 | 367 | 360 |
| women's share living through years 1–5 | 0.20, 0.33, 0.54, 0.50, 0.71 | 0.24, 0.34, 0.52, 0.59, 0.60 |
| woman-years; conceptions; births | 338.6; 7; 1 | 375.4; 5; 1 |
| of fertile woman-hours in year 2, a fertile man within 600 m | 1.8% | 0.2% |
| newborns | 1 born, 1 died (starvation) | 1 born, 1 died (hypothermia) |
| **daughters a woman leaves** | **0** | **0** |

**As predicted: fewer than one in both arms.** More men alive put a fertile man within 600 m in 1.8% of fertile woman-hours in year 2 against 0.2%, still too seldom for anyone to conceive after year 1. No newborn lived, so survival from birth to 18 is 0 and so is the product.

## 4. Newborns of scripted births (measure 4)

`experiments/P4-birth-dispositions/rearing.ts` (both of 4.4d's dispositions on in both arms; `--no-fat-spread` for off), seeds 11–18, 394 births an arm:

| | on | off |
|---|---|---|
| alive at 24 days | **0 of 394** | **1 of 394** (seed 14) |
| days lived to 24, mean by seed | 1.7–8.7 | 2.7–8.0 |
| milk a newborn a day, kg, mean by seed | 0.026–0.109 | 0.029–0.170 |
| first day, share with the mother within 50 m, by seed | 0.27–0.57 | 0.31–0.60 |
| mothers alive at the end | 219 of 394 | 227 of 394 |

**As predicted: at most 1 of 394 in either arm.** What a mother carries does not change how near she stays.

## 5. Alive at day 48 by founding fat, within each sex (measure 5)

On arm, seeds pooled, founding fat read after the first tick:

| Sex | third | founding fat, kg | founders | alive at day 48 | share | starved by day 48 |
|---|---|---|---|---|---|---|
| women | leanest | 5.58–8.15 | 135 | 13 | 0.096 | 53 |
| women | middle | 8.18–9.95 | 136 | 27 | 0.199 | 45 |
| women | fattest | 9.95–13.02 | 136 | 40 | 0.294 | 18 |
| men | leanest | 3.54–6.03 | 131 | 5 | 0.038 | 98 |
| men | middle | 6.04–7.80 | 131 | 5 | 0.038 | 93 |
| men | fattest | 7.81–10.71 | 131 | 21 | 0.160 | 60 |

**As predicted:** the fattest third of women 3.05 times the leanest third's share (predicted at least 2), and of men 4.2 times (predicted more). So D-101's reading holds: within a sex, the fat carried for the spending decides much of who outlasts the first weeks. For women the share rises about evenly across the thirds (0.10, 0.20, 0.29), so spreading fat about the mean gains as many as it loses; for men only the fattest third gains (0.04, 0.04, 0.16), so the spread adds men.

**The check** (founding fat by sex, on arm): women 9.12 ± 1.81 kg (5.58–13.02), men 6.96 ± 1.78 kg (3.54–10.71), against §4.9.6's 9.06 ± 1.85 (5.6–13.0) and 6.93 ± 1.8 (3.5–10.7); the means differ from §4.9.6's by about half their standard error (0.09 kg). Off: every woman 9.00 kg, every man 6.90.

## Classification (`GUARDRAILS.md` §4, step 5)

**(d) for this change: under these conditions, founders' fat spread across its measured range about the measured mean does not change how many founders outlast their first weeks, and leaves no daughters.** Fat does decide who outlasts them within a sex, but with the mean fixed the spread moves survivors from women to men rather than adding them, and the first broken link, founders eating a fifth of what they spend for ten days, is unchanged. Nothing is moved after this result: the numbers are the table's (T-040), and by D-106 no more is tuned for persistence. Q24 goes to the owner.

## Departures from the preregistration

- Measure 1's ratio, 0.957, fell just below the predicted 1.0–1.2 band, while the verdict (not met) is as predicted.
- `compare.ts` compares places in neither arm: places are recorded after the first tick, when acts have moved two founders of seed 11 differently; `tests/unit/founder-fat.test.ts` shows the places drawn are identical. Written into `compare.ts` after its first run stopped on it, before any measure was read.
- Alive by sex, first-48-day deaths by cause, starvation by third, mothers alive in the scripted births and year 2's fertile-man share were not preregistered; nothing is concluded from them beyond what is said above.
