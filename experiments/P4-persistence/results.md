# Results: P4-persistence, can a population last? (milestone 4.4e, 2026-12-23)

A measurement against `preregistration.md` (written and pushed before any run). Nothing in `src/` changed, and nothing social is claimed. Every number below is in `analysis.md`, printed by `node experiments/P4-persistence/analyse.ts` from `persist.ts`'s runs (one line each in `logs/`; the raw `out/*.json` is not committed: re-run `persist.ts` to get it, about 50 s a seed). Condition A matched `PROBE.md` exactly (105 alive at day 48, 13 at day 240; seed 11's deaths cause by cause), so watching did not change the run.

## In one paragraph

Founders are adults with blank minds. For their first three weeks every one of them eats about a tenth of what it spends, though food is in reach, and those who live through the first compressed year are the ones whose reserves last until they have learned to eat enough, around days 30–40. That is decided mostly by sex, not by dials or place: women carry 9 kg of fat and spend about 2,500 kcal a day, men 6.9 kg and about 3,100, and 90 of 407 women but 15 of 393 men are alive at day 48. So after the first year almost no men are left: women are fertile in 72–84% of their hours, but a fertile man is within 600 m in under 1% of those hours, and no one conceives again. A woman leaves no daughters; no single factor brought back to a forager's value can fix that while the others stay where they are.

## 1. The life table (A, 800 founders)

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| alive at its start | 800 | 105 | 33 | 20 | 14 |
| deaths a person-year, all causes | 1.37 | 1.32 | 0.48 | 0.39 | 0.07 |
| living through the year | 13% | 31% | 61% | 70% | 93% |
| starvation, deaths (a person-year) | 403 (0.79) | 33 (0.61) | 3 (0.11) | 0 | 0 |
| animals | 115 (0.23) | 22 (0.40) | 4 (0.15) | 4 (0.26) | 1 (0.07) |
| dehydration | 116 (0.23) | 12 (0.22) | 6 (0.22) | 2 (0.13) | 0 |
| poisoning, blows, infection, heat, shock, old age | 61 | 5 | 0 | 0 | 0 |

- **Against the predictions:** year 1's all-cause rate 1.37, not above 1.5 (missed). Starvation's rate falls by far more than half by year 3 (as predicted). Animals' rate stays within a factor of 2 across years (as predicted) but is the largest cause only from year 4 (year 3's is thirst). Thirst's rate does not fall like starvation's: it stays near 0.22 a person-year through year 3 (missed).
- Two newborns, both dead (hypothermia, blows). B (blank minds throughout): 8 of 800 alive at day 48, none at day 96.

## 2. Why those who pass the first year go on living

- **Dials: none differs.** No dial's survivors-against-first-year-dead difference survives Holm's correction over 19 (smallest p 0.039, `explorationTemperature` 0.21 sd lower in survivors, and 0.040, `traceHalfLife` 0.22 sd lower; Holm p 0.74). Predicted: at most 3, `basalScale` likeliest (it was −0.17 sd, p 0.11). 
- **Dials, causally: a little.** Founders given survivors' dials (C) against random founders' dials (C0), same bodies and places: 136 against 112 alive at day 48, 1.21 times, ahead on 6 of 8 seeds. By the preregistered threshold (1.5 times and 6 of 8): **dials matter a little**, not "decide who lives". Predicted: 1.0–1.4 times (right).
- **Place: nothing.** Distance to water (survivors' median 1,038 m against 939), food standing within 400 m and 1.5 km, a novice's best rate within 400 m: no difference (Holm p 1.0 for all four). As predicted.
- **Sex: most of it** (reported beside the dials, not a dial): 86% of survivors are women against 46% of the first-year dead (p < 0.0001). Women 90 of 407 alive at day 48, 30 at day 96, 13 at day 240; men 15 of 393, 3, 0. Age at founding: survivors a year younger (p 0.054).
- **Learning: needed, and it happens.** B keeps 8 of 800 to day 48 and none to day 96 (predicted: fewer than 20, right), so B cannot say whether survival would rise after year 1 without learning. But in A every survivor got better: from days 1–10 to days 39–48 their intake over spending went from 0.19 to 0.99 (higher for 103 of 105), the kcal an hour while food went down from 178 to 308 (89 of 105), hours food went down a day from 2.5 to 10.4 (100 of 105). So the rise after year 1 is selection (by sex, mostly) and individuals learning, both.

## 3. The energy chain of starvation

Groups: 403 starvers (starved in year 1), 105 livers (alive at day 48), 292 other first-year dead. Days 1–10:

| Link | starvers | livers | differs? (≥ 20% and p < 0.05) |
|---|---|---|---|
| L1 food in reach, best rate within 400 m at own skill, by hand / with a stick for dug food, kcal/h | 234 / 842 | 239 / 860 | no (−2%) |
| L2 share of hungry hours (> 0.5) with food going down | 0.05 | 0.06 | no |
| L3 kcal an hour while food went down | 151 | 178 | no (−15%, p 0.019) |
| L4 hours food went down a day | 2.1 | 2.5 | no (−17%) |
| L5 eaten ÷ spent | 0.10 | 0.19 | **yes (−46%)** |
| (kcal eaten a day / spent a day) | 311 / 3,039 | 474 / 2,647 | |

- **By the preregistered rule, the first link that differs is L5, eaten against spent.** Predicted: L3 (it fell just short of the 20% bar). In 3-day windows L5 differs from day 1, L4 from day 3, L2 from day 4, L3 from day 6, L1 only from day 39.
- **What the rule hides: the chain is broken for everyone, not only for those who die.** In days 1–10 a founder, starver or liver, has a stand within 400 m it could dig at about 850 kcal an hour with a stick (240 by hand), yet eats about 300–470 kcal a day against 2,600–3,000 spent, at consume about 4 hours a day with food going down in 2, and in only 5% of its hungry hours. The rest of its waking day is walking: 5 hours at approach and 3.7 at avoid, the same for women and men, starvers and livers. Founders dig with a stick 0.15–0.35 hours a day.
- **What separates the groups is the reserve against the spending.** Starvers spend 15% more and start with 2 kg less fat (they are mostly men: men 3,132 kcal a day, women 2,500, the same acts, so the difference is body size, not behaviour). Livers' intake catches up with their spending around day 30–40 (day 30: 2,148 eaten against 3,006 spent; day 40: 3,399 against 2,857); half the starvers are dead between days 30 and 40, at about 2 kg of fat.
- **Spending is high because founders walk most of the day,** not, as far as this shows, because a cost is out of line: founders spend about 18% (men) and 33% (women) more than the Hadza's measured daily spending as remembered (Pontzer et al. 2012: about 2,650 and 1,880 kcal), with 8–9 hours a day of approach and avoid. Not read at the source here; a check, not a finding.

## 4. What replacement would take

| Year since founding | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| woman-years alive | 279 | 48 | 26 | 16 | 14 |
| woman-hours fertile (readiness > 0) | 9% | 72% | 80% | 84% | 65% |
| of those, a fertile man within 150 m | 2.6% | 0% | 0% | 0% | 0% |
| within 600 m | 17% | 0.8% | 0% | 0% | 0% |
| conceptions | 5 | 0 | 0 | 0 | 0 |

- 2 births and 5 conceptions in 382 woman-years: 0.005 births and 0.013 conceptions a woman-year. Women live through years 1–5 at 0.22, 0.33, 0.67, 0.70, 0.93, so a woman alive at 18 can expect 1.24 woman-years to 45. No newborn has lived.
- **Daughters a woman leaves: 0** (½ × survival from birth to 18 × woman-years × births a woman-year).

| Factor | A | Hadza, as remembered | needed for 1 daughter, the other two at A | the other two at the Hadza's |
|---|---|---|---|---|
| survival, birth to 18 | 0 | 0.55 | 308 (impossible) | 0.43 |
| woman-years from 18 | 1.24 | 20.8 | none would do | 16.4 |
| births a woman-year | 0.005 | 0.22 | none would do | 0.175 |

- With newborns surviving as the Hadza's do and women living as long, A's births a woman-year give 0.03 daughters. **No single factor can bring it to 1** (as predicted). Predicted fertile share 20–35% of woman-hours: 27% overall (right), but it is 9% in year 1 and 72–84% after: fertility is lost to the first year's hunger, then to the absence of men.

## Classification (`GUARDRAILS.md` §4, step 5)

**The first broken link is founders' intake in their first weeks:** blank minds in adult bodies take 30–40 days to learn to eat what they spend, and only bodies with large reserves for their spending (mostly women's) outlast that. Everything after follows: few men, no mates near, no conceptions.

- **(a) A bug:** none found. Watching reproduced the probe exactly; deaths per cause per founder were read at the death door.
- **(b) A number out of line with its source:** none shown. Founders' fat and lean are the Hadza's as remembered (Pontzer et al. 2012); the spending is high because of hours walking, the same for both sexes. One check remains (walking's and digging's costs against measured ones), cheap and not owner-bound.
- **(c) A missing mechanism in minds:** possible: how fast a blank mind learns to eat what it spends is the link that fails, and Q18's (b) (learning what an act does in proportion to how strong the drive was, D-084) is aimed at exactly that.
- **(d) A genuine negative result:** under blank adult founders and nothing else, a population does not last.

Between (c) and (d) the choice is the owner's: **Q23**, in `docs/STATUS.md`.

## Departures from the preregistration

- The by-sex table and the hours at each act were added after section 2 showed the sex difference (marked "not preregistered" in `analysis.md`). A was re-run once to record the hours at each act; every other number was the same.
- "Food in reach" was measured by hand (as preregistered) and also with a stick held, for dug food, since founders dig.
- The 3-day-window "day of first difference" stops when fewer than 10 starvers are alive in a window.
