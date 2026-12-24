# Results: P4-need-learning, need speeds up learning (milestone 4.4f, 2026-12-24)

The mechanism is `docs/DESIGN.md` §4.19 (the owner's answer to Q23, D-106; T-039); the predictions were written in `preregistration.md` before any arm with the dial on ran. On against off is the same pipeline and the same genome, so the same founders (checked by `compare.ts`), with `createMemory(sim, { needGain: false })` in off. Seeds 11–18, 100 founders in a 3 km disc, the Hadza's temperatures. Nothing social is measured or claimed.

## In one paragraph

**By the preregistered rule, need-weighted learning does not help founders through the first year, and it leaves no daughters.** 116 founders were alive at day 48 with it and 97 without (1.20 times, just short of the 1.2 bar, and ahead in only 5 of 8 seeds; the prediction was 0.9–1.1, so the difference was larger than predicted). But it did not come through eating: eaten ÷ spent is the same in every ten-day window, and starvation killed 360 founders in each arm. As measured before building, there is little room: the eating act's own key learns 1.06 times as much per act, the unabsorbed share of the error halves (0.097 → 0.053), and the prediction is no more hopeful. Daughters a woman leaves: 0 in both arms, so by D-106's rule, fixed before either was built, **4.4g (founders' fat across its measured range) is next.**

## 1. Founders alive (measure 1)

| Seed | on: day 48 / 96 / 240 | off: day 48 / 96 / 240 |
|---|---|---|
| 11 | 21 / 8 / 1 | 18 / 4 / 2 |
| 12 | 13 / 3 / 2 | 9 / 1 / 0 |
| 13 | 10 / 3 / 1 | 12 / 4 / 1 |
| 14 | 14 / 1 / 0 | 16 / 2 / 1 |
| 15 | 21 / 8 / 2 | 15 / 3 / 0 |
| 16 | 11 / 2 / 0 | 12 / 5 / 2 |
| 17 | 15 / 6 / 1 | 8 / 3 / 1 |
| 18 | 11 / 6 / 0 | 7 / 2 / 0 |
| all | **116** / 37 / 7 | **97** / 24 / 7 |

- On ÷ off at day 48: 1.196, on ahead in 5 of 8 seeds. **"Need helps founders through the first year" (≥ 1.2 and ≥ 6 of 8): not met.** Predicted not met, with a ratio of 0.9–1.1: the ratio fell outside the predicted band, above it.
- Not preregistered, for scale: a sign-flip test of the eight seed differences (+3, +4, −2, −2, +6, −1, +7, +4) gives p = 0.125 two-sided. Arms that differ in any way diverge from the first changed choice, and a small change elsewhere has moved this count as much (D-103's breath term: 119 → 103 at day 48).
- Alive at day 48 by sex: women 98 on, 80 off; men 18 on, 17 off (of 407 women and 393 men). As in 4.4e, survival is mostly women's.
- Off against 4.4e's baseline on `main` (`experiments/P4-water-turnover/analysis-after.md`: 103 at day 48, 9 at day 240), with founders redrawn by the new dial: 97 and 7.

## 2. Eaten ÷ spent by ten-day windows (measure 2)

| Days | on | off | on − off (predicted band) | women on / off | men on / off |
|---|---|---|---|---|---|
| 1–10 | 0.180 | 0.185 | −0.005 (±0.03: within) | 0.202 / 0.221 | 0.162 / 0.156 |
| 11–20 | 0.287 | 0.291 | −0.004 (±0.03: within) | 0.315 / 0.331 | 0.263 / 0.259 |
| 21–30 | 0.408 | 0.387 | +0.021 (±0.10: within) | 0.456 / 0.411 | 0.358 / 0.364 |
| 31–40 | 0.695 | 0.681 | +0.013 (±0.10: within) | 0.734 / 0.725 | 0.599 / 0.584 |
| 41–48 | 0.859 | 0.899 | −0.039 (±0.10: within) | 0.913 / 0.952 | 0.661 / 0.722 |

**As predicted: no change.** Founders still eat about a fifth of what they spend in their first ten days, and catch up only around days 40–48.

First 48 days, founders' deaths by cause (on / off): starvation 360 / 360, dehydration 175 / 169, animals 102 / 112, blows 14 / 28, poisoning 27 / 22, infection 4 / 6, shock 2 / 4, hyperthermia 0 / 2. The extra founders alive with the dial on are not the starved: fewer died of animals and blows, causes the dial has no direct path to.

## 3. Daughters a woman leaves (measure 3)

`analyse.ts` on each arm (`logs/analysis-on.md`, `logs/analysis-off.md`):

| | on | off |
|---|---|---|
| founders alive at the start of years 1–5 | 800, 116, 37, 18, 11 | 800, 97, 24, 10, 9 |
| starvation deaths in year 1 | 360 | 360 |
| women's share living through years 1–5 | 0.24, 0.34, 0.52, 0.59, 0.60 | 0.20, 0.30, 0.42, 0.90, 0.78 |
| woman-years; conceptions; births | 375.4; 5; 1 | 347.2; 8; 3 |
| newborns | 1 born, 1 died (hypothermia) | 3 born, 3 died |
| **daughters a woman leaves** | **0** | **0** |

**As predicted: fewer than one in both arms.** No newborn lived, so survival from birth to 18 is 0 and so is the product. By D-106's rule, **4.4g follows.**

## 4. Newborns of scripted births (measure 4)

`experiments/P4-birth-dispositions/rearing.ts` (both of 4.4d's dispositions on in both arms; `--no-need-gain` for off), seeds 11–18, 394 births an arm:

| | on | off |
|---|---|---|
| alive at 24 days | **1 of 394** (seed 14) | **0 of 394** |
| days lived to 24, mean by seed | 2.7–8.0 | 2.3–7.7 |
| milk a newborn a day, kg, mean by seed | 0.029–0.170 | 0.032–0.145 |
| first day, share with the mother within 50 m, by seed | 0.31–0.60 | 0.28–0.49 |

Predicted none in either arm; one newborn lived 24 days with the dial on, a departure too small to read anything from. Newborns still take a tenth or less of the 0.5–1.4 kg of milk a day measured in infants (4.4d), and mothers stay within 50 m for a third to a half of the first day, as before.

## 5. Learning itself, days 0–13 (measure 5)

`room.ts on` and `off` (`logs/room-on.jsonl`, `logs/room-off.jsonl`), medians of the eight seeds' medians:

| Eating acts (hunger fell) | acts on / off | own key's gain on / off | ratio | left unabsorbed on / off | held prediction ÷ outcome on / off | signed error on / off |
|---|---|---|---|---|---|---|
| all | 10,424 / 10,193 | 0.200 / 0.189 | **1.06** | 0.053 / 0.097 | 0.55 / 0.55 | −0.450 / −0.447 |
| first on the key | 2,493 / 2,557 | 0.257 / 0.252 | 1.02 | 0.037 / 0.069 | 0.01 / 0.01 | −0.99 / −0.99 |
| 2nd–5th | 2,832 / 2,920 | 0.229 / 0.216 | 1.06 | 0.042 / 0.082 | 0.64 / 0.64 | −0.36 / −0.36 |
| 6th–20th | 3,253 / 3,260 | 0.135 / 0.132 | 1.02 | 0.074 / 0.131 | 1.00 / 1.02 | −0.005 / +0.02 |

Drinking: own key's gain 1.02 times (0.218 against 0.214); signed error −0.451 against −0.464. Per seed, the hunger ratio runs 0.94–1.13 (the runs diverge, so the acts compared are not the same acts).

- **As predicted:** the own key's gain 1.06 times off's (predicted 1.02–1.10); the signed error moved by 0.003 (predicted under 0.05). The share left unabsorbed halved, which is the dial at founders' usual weight of about 2 doing what §4.19.1 says; it had only that share to work with.
- **Not too hopeful** (`DESIGN.md` §4.19.4): the signed error is negative, the prediction promising less relief than came, by the same amount in both arms. By the 6th to 20th act on a key the held prediction matches the outcome in both.

## Classification (`GUARDRAILS.md` §4, step 5)

**(d) for this mechanism: under these conditions, learning more from acts that eased a strong drive does not change how much founders eat in their first weeks.** It cannot: by the second to fifth act on a food the mind already predicts 54–72% of what eating does, and by the sixth all of it (§4.19.2); what is missing is eating, about once a day, not learning per act. The rule built is the one the owner agreed to, built as specified; its dial is not moved after this result (ROADMAP 4.4f).

## Departures from the preregistration

- Measure 1's ratio, 1.196, fell above the predicted 0.9–1.1 band, while the verdict (not met) is as predicted.
- Measure 4: one newborn of 394 lived 24 days with the dial on, against a prediction of none.
- `compare.ts` also prints first-year deaths by cause and alive by sex; neither was preregistered and nothing is concluded from them beyond what is said above.
