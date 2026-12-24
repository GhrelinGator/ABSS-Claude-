# Results: P4-hungry-choices, why hungry founders don't eat (milestone 4.4h)

- **Date:** 2026-12-24, unattended run (Opus 5.5 on an [F] milestone, D-034). Preregistered in `preregistration.md` before any run on seeds 11–18.
- **Code:** `src/` as on `main` at `d2c50bc`; nothing in `src/` changed. `choices.ts` (the run and its instrument), `analyse.ts` (the preregistered measures, `logs/analysis.md`), `addenda.ts` (two questions asked after the first results, `logs/addenda.md`; not preregistered). Run lines in `logs/runs.log` and `logs/runs-A-rows.log` (arm A again with each meal's row: same founders, same results).
- **Runs:** seeds 11–18, 100 founders in a 3 km disc, the Hadza's temperatures, 48 days; five arms with the same founders. Arm A has 107 of 800 founders alive at day 48, as `experiments/P4-shell/logs/analysis-on.md` (the baseline) has.
- **The instrument:** a pass-through wrapper on the mind's predictor recomputed every one of **3,675,312 choices** term by term, and every softmax weight equalled the one the choice itself made, and every act drawn was the act the body began. With it, seed 7's state hash after two days is the plain pipeline's. Nothing social is measured or claimed.

## What was found

**Choice works as designed; what a meal is felt to do is where the chain breaks.** Eating is offered at every hungry decision and chosen at about a third of them, and the choice takes the best-valued candidate three times in four. But the mind values eating at almost nothing for hunger, and it is right to by what it feels: **at the rates founders reach in their first weeks, a meal is absorbed as fast as it is eaten**, so the gut's fill, half of felt hunger, never rises. Meals that bring under 180 kcal an hour of work (the gut passes 3 kcal a minute) leave felt hunger where it was (+0.004 on average) while digging tires the body (fatigue +0.04 to +0.26). A meal that got nothing feels nearly the same (+0.001), and 80% of the meals hungry founders choose in their first ten days get nothing, aimed at plants in leaf or bare that bear nothing. So hunger cannot teach a blank mind which plants are food until it eats fast enough to feel it.

## The preregistered measures

### 1. Eating was offered

Eating was among the candidates in **100.0% of 260,209 hungry decisions** (37 without it, 22 of them in the dark; none dropped by the candidate cap). The food seen was always among them; "go there" to remembered food in 39% of hungry decisions in days 1–10, rising to 98% in days 41–48; a held portion in about a third.
**Predicted** at least 90% in every window, the cap under 1%, most of the rest in the dark: **met.**

### 2. What beat eating

Hungry decisions with eating offered (`logs/analysis.md`, §2):

| days | eating won | softmax's own share for eating | winner best-valued | eating best-valued but lost the draw | best eating predicts any hunger relief |
|---|---|---|---|---|---|
| 1–10 | 30.4% (live 42.2%, die 29.9%) | 30.4% | 72.3% | 3.3% | 25% |
| 11–20 | 25.4% | 25.3% | 78.5% | 2.2% | 28% |
| 21–30 | 24.9% | 24.8% | 83.9% | 1.8% | 29% |
| 31–40 | 22.7% | 22.7% | 89.0% | 1.2% | 42% (live 58%) |
| 41–48 | 22.5% | 22.6% | 89.9% | 1.3% | 52% (live 62%) |

What won instead, days 1–10 (those who die): sleep 11.7%, acts on objects 11.9%, avoid a thing 11.2%, approach a plant 8.0%, gathering a portion 7.0%, approach another thing 6.8%, explore 6.0% (explore rises to 26–33% of the hungry decisions of those who die after day 20).

**Term by term, winner minus the best eating candidate, days 1–10 (mean over 43,602 decisions): fatigue +0.120, cold +0.032, restlessness +0.011, pain +0.003; hunger −0.013, `needCuriosity` × N × √v −0.017, `curiosity` × √v −0.008; total +0.127.** Fatigue is the largest term in every window and for every kind of winner but explore, where restlessness is larger (+0.152 against +0.101); it runs from +0.09 to +0.35, sleep the most. The bonus for the untried favours eating, not what beat it: the best eating candidate's bonus was 0.147 against the winner's 0.122. The hunger relief the best eating candidate was predicted to bring was worth 0.012 on average (μ hunger −0.010).

- (a) Eating wins under a third in days 1–10: **met** (30.4%). Approach and avoid together win more than eating: **not met** (27% against 30%).
- (b) The bonus for the untried is the term most favouring what beat eating: **not met; wrong in sign.** Fatigue is. The hunger term favours eating: met, but it is small.
- (c) The winner is best-valued in at least half, and eating loses only to the draw under 10%: **met** (72–90%; 1–5%).
- (d) Those who die and those who live differ by under 0.05 in eating's share in days 1–10: **not met** (0.42 against 0.30; those who live were hungry in only 2,127 decisions in those days).

### 3. Meals

Meals begun hungry, days 1–10: **18,997, of which 80% got nothing; of those that got something, the median brought 126 kcal; 1% ended with the stomach or gut full.** Later: 56% got nothing in days 11–20, 30–37% in days 21–30, 11–34% after. Of all kilocalories from meals begun hungry, 47% came from meals stopped at the 2-hour cap on work, 26% from meals interrupted by a drive crossing 0.8 (fatigue in 6,774 of 7,375 such interruptions), 18% from meals that filled the gut or stomach.
**Predicted** at least a third got nothing, a median under 300 kcal, under a quarter full: **met.**

### 4. Which term matters causally

| arm | alive at day 48 | starvation | hungry hours with food going down | × A | seeds | eaten ÷ spent, days 1–10 | eating won |
|---|---|---|---|---|---|---|---|
| A | 107 | 383 | 20.8% | – | – | 0.188 | 26.0% |
| cur0 | 108 | 353 | 22.1% | 1.06 | 5 of 8 | 0.170 | 29.7% |
| need0 | 105 | 315 | 21.9% | 1.05 | 5 of 8 | 0.161 | 34.9% |
| rest0 | 149 | 356 | 22.4% | 1.08 | 7 of 8 | 0.184 | 27.1% |
| temp | 127 | 320 | 24.9% | 1.20 | 8 of 8 | 0.167 | 30.7% |

**No term passes both bars** (×1.5 on food going down in hungry hours and 0.05 on eaten ÷ spent in days 1–10). Every ablation lowered eaten ÷ spent in days 1–10. need0 had founders choose eating more (34.9% against 26.0%) without more food going down; fewer starved (315 against 383) and more died of thirst (228 against 151). Without restlessness 149 were alive at day 48 against 107 (6 of 8 seeds higher), with explore's share of hungry hours halved; with choice at its least chance 127. These are ablations, not settings, and arms differ by chance about as much as a small mechanism moves them (`RISKS.md`); nothing is tuned for persistence (D-106).
**Predicted** need0 matters, cur0 less, rest0 and temp not: **need0 not met;** the rest met by the bars.

## Two questions asked after the results (not preregistered; `addenda.ts`, `logs/addenda.md`)

**What were the failed meals aimed at?** In days 1–10, 79% of meals begun hungry were aimed at plants in leaf and 11% at bare plants; 87% and 100% of those got nothing. Grass, nightshade, berry and nut in leaf or bare got nothing every time (15,140 meals among the looks with at least 100); greens bearing, and bitter root, tuber and reed in leaf (roots dug), never failed. Consume is offered on any plant seen (physics allows it), and a blank mind learns from trying; that is as designed.

**What does a meal do to what the body feels?** Change from the meal's choice to the next choice, meals begun hungry:

| days 1–10 | meals | mean kcal | Δ hunger | Δ fatigue | Δ cold | gut kcal at the end |
|---|---|---|---|---|---|---|
| got nothing | 15,163 | 0 | +0.001 | +0.003 | −0.017 | 6 |
| under 100 kcal an hour of work | 1,393 | 80 | +0.004 | +0.040 | −0.119 | 1 |
| 100–180 | 642 | 187 | +0.004 | +0.256 | −0.405 | 9 |
| 180–300 | 501 | 346 | −0.035 | +0.230 | −0.394 | 99 |
| 300–600 | 655 | 341 | −0.097 | +0.179 | −0.262 | 208 |
| 600 or more | 643 | 648 | −0.237 | +0.135 | −0.121 | 544 |

The median rate of meals that got food was 159 kcal an hour of work in days 1–10, 66 in days 11–20 and 177 after. Below 180 kcal an hour the gut stays empty (1–10 kcal at the end) and so does the stomach (0.01 kg), so nothing is felt; above it, relief grows with the rate. Over all meals that got food, those who lived felt −0.025 of hunger a 100 kcal, those who died −0.018. **What the mind predicted at the choice matched what it then felt** (days 1–10: Δ hunger −0.008 predicted, −0.011 felt; fatigue +0.028 and +0.031): the mind learns what it feels, and what it feels of a slow meal is its cost.

## Classification (`GUARDRAILS.md` §4)

**The first broken link is what a meal is felt to do.** Not perception (eating is always offered), not chance (at most 5% of eating's losses), not the bonus for the untried (it favours eating), not the candidate cap (never), and no choosing dial at its zero moves food going down by half again. **No bug was found:** every choice was recomputed exactly.

The cause is **ambiguous between (b) and (c)**, so it goes to the owner (step 7):
- **(b), numbers of the body.** The gut's rate, 3 kcal a minute, is marked in `DESIGN.md` §3.8 as an estimate, "gastric emptying remembered as 1–4 kcal a minute, unsourced"; the stomach's 0.3 kg an hour is an estimate; solids here leave the stomach with no lag. These are body numbers: read at the source, and fixed without waiting if out of line (D-034). That is milestone 4.4j. A slower rate would let slower meals be felt; it would not change that grazing below the gut's rate is felt as nothing.
- **(c), a mechanism in minds.** Felt hunger reads only the food energy waiting unabsorbed in the gut, and the stomach's bulk. In animals, as remembered and not read here, a meal is also felt as it is swallowed (the stomach's stretch and signals from the gut before absorption), so eating slowly still sates somewhat. Changing how hunger is felt is perception in minds: **Q26 to the owner.**

The fatigue a meal costs is the largest term against eating; it comes from digging, which the body charges as moderate work (§4.15.4, read against Bernard's notes in 3.7c). It is a cost of eating that real foragers also pay, and it is not proposed for change.

**Predicted:** (c) or (d), through the bonus for the untried. **The classification is (b) or (c), through felt hunger; the predicted mechanism was wrong.**
