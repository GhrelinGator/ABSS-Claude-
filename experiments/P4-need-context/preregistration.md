# P4-need-context: what an act did to a pressing drive learned apart (4.4m), described in founders' lives — preregistration

Written 2026-12-27 by Opus 5.6 (the owner's chat session, [F]; D-136) after the mechanism was built (`DESIGN.md` §4.20, written first; T-048) and its unit tests passed, and before any run of founders longer than the tests' two days. Nothing social is measured or claimed; nothing is tuned (T4).

## Question
Where a drink is on offer, does a thirsty founder now take it, and does anything about founders' thirst or lives change against the same founders without the mechanism?

## Arms
Seeds 11–26, 100 founders in a 3 km disc, 48 days, the Hadza's temperatures (D-068), dice 0–2 (D-126's `rethrow`), 48 runs an arm:
- **N**: `SIM_PIPELINE` as built.
- **N0**: `createMemory(sim, { needContext: false })`, its null model. The same genomes (the dial is drawn, and read by nothing), land and weather.

Today's founders are not `main`'s before: a 26th dial shifts the draws. N0 is the comparison, not earlier tables.

## Reported (`need.ts`, read-only; `analyse.ts`)
1. **Choices by felt thirst** (under 1/3, 1/3 to 2/3, 2/3 and over): how many; the share with a drink among the candidates, after remembered things are added; where offered, the share in which the act begun was a drink.
2. **Drinks begun:** how many, the thirst they began at, and what they brought it down by.
3. **Founders:** alive at day 48; deaths by cause; water drunk a living founder-day.
4. **Memory:** keys in use at day 48 in the living, and how many are compounds.

## Predictions
1. **Where a drink is offered at a thirst of 1/3 or more, N takes it at least twice as often as N0** (sign-flip over the 16 seeds' pooled shares, p < 0.05).
2. **A drink is offered more often at a thirst of 2/3 or more** in N than in N0, because "go there" now ranks remembered water by what a drink does when parched (by at least 1 percentage point; p < 0.05).
3. **Deaths of thirst are lower in N, but by under a quarter:** most thirsty founders are kilometres from water, and a founder has to drink deep once before it knows.
4. **Alive at day 48 within the band of luck** (three throws an arm on sixteen seeds: about 25 of 1,600 a throw).
5. Compounds are under a fifth of the keys in use, and the table no fuller than N0's by more than a tenth.

If 1 fails, the mechanism does not do what it was approved for: diagnose before merging. If 3 or 4 fail in either direction, say so; nothing is moved.

---

## Amendment (2026-12-27, before the second batch)

**What happened.** The first batch was stopped after 28 of its 96 runs (seeds 11–24, throw 0, both arms) because prediction 1 was failing: 0.97% of drinks on offer at a thirst of 1/3 or more were taken in N, 1.00% in N0. The two levels had been built as separate lessons, so what a founder learned at a thirst of 0.4 was unknown to it at 0.7. The higher level now holds the lower (`DESIGN.md` §4.20.2; T-048). While diagnosing, three N runs of the changed mechanism were watched (seeds 12, 17, 23, throw 0): there, founders that already knew what a deep drink does took 4–8% of the drinks on offer, and 9–46% of those within 500 m at a thirst of 1/3 to 1/2; those that did not know took about 1%.

**What is run.** All 96 runs again: the same arms, seeds and throws. Nothing else in `src/` is changed first, and nothing is changed after.

**A measure added,** because prediction 1 mixes in every founder that has never drunk deep, whom the mechanism cannot help, and every drink kilometres away: choices at a thirst of 1/3 or more with a drink on offer, split by **whether the founder has already finished a drink begun at a thirst of 1/3 or more** (told from its acts, so the same in both arms), and by how far the nearest drink on offer is: under 500 m, 500 m to 2 km, 2 km and over.

**Predictions for the second batch,** in place of the five above:
1. **Founders that have once drunk deep, offered a drink within 500 m at a thirst of 1/3 or more, take it at least 1.5 times as often in N as in N0** (sign-flip over the 16 seeds' pooled shares, p < 0.05). This is what the mechanism is for. If it fails, it is not merged as it is.
2. Over all founders and distances, N takes a drink on offer at a thirst of 1/3 or more more often than N0, but by less than twice.
3. Founders that have never drunk deep: no difference between the arms beyond luck (p > 0.05).
4. Deaths of thirst: lower in N by under a tenth, which 48 runs an arm may not tell from luck.
5. Alive at day 48 within the band of luck (about 25 of 1,600 a throw).
6. Compounds are under a fifth of the keys in use.

---

## Second amendment (2026-12-27, before the third batch)

**What happened.** The second batch ran whole (96 runs, `logs/analysis-second.md`). By its own rule the mechanism is **not merged as it was**:
- Prediction 1 failed: founders that had once drunk deep, offered a drink within 500 m, took it in 7.2% of choices with the mechanism and 5.0% without, 1.44 times as often (1.5 was asked), p 0.080.
- Predictions 4 and 5 failed the wrong way: **733 deaths of thirst against 608 (p 0.004)**, and 706 alive at day 48 against 778 (p 0.067).
- *Why* (`logs/diagnosis.md`): built for every drive alike, it taught founders something true and costly. Walking about does ease cold (by 0.26 over an exploring act begun at a cold of 1/3 to 2/3), so when cold they set out more, and lost the water they were near. In a scratch copy with single drives left out (the same 48 worlds an arm), leaving out **cold** took most of the extra deaths of thirst away (647), and keeping **hunger and thirst alone** left 626, with **977 alive against 778** and 2,036 starved against 2,334.

**What is changed.** Only hunger and thirst are learned apart (`DESIGN.md` §4.20.2; T-048). The reason is the source, not the count: both papers read (Changizi et al. 2002; Balleine 1992) deprived animals of water or food and nothing else, and stretching the finding to cold, tiredness and pain was mine. `restlessness` was kept to the same two drives for the same reason (§4.15.2). But the count is how it was noticed, on worlds already used, so it proves nothing until it holds on others.

**What is run.** Fresh worlds, never looked at: **seeds 27–42**, throws 0–2, N and N0, 48 runs an arm. Nothing in `src/` is changed after.

**A measure added,** the same as for drinks, for food (a plant, a carcass or a portion) on offer at a hunger of 1/3 or more, a founder having "met" it once a meal begun there eased hunger by 0.1 or more.

**Predictions for the third batch:**
1. **Founders that have once eaten well when hungry, with food within 500 m at a hunger of 1/3 or more, take it more often in N than in N0** (sign-flip over the 16 seeds, p < 0.05). This is what the mechanism is for, where founders meet it most.
2. **Deaths of thirst are not higher in N** (no difference at p < 0.05).
3. Deaths of starvation are lower in N (p < 0.05).
4. More founders are alive at day 48 in N (p < 0.05): by 10–25%, less than the 26% seen while looking back.
5. Drinks: no difference near water. The diagnostic showed none (5.0% against 5.0%), so **this does not mend what Q29 was asked about**, thirsty founders passing water by.

**Merged only if 1 and 2 hold.** 3 and 4 are reported and decide nothing (T4: survival is read, never tuned toward).

---

## Third amendment (2026-12-27, before the fourth batch)

**What happened.** The third batch ran whole on seeds 27–42 (96 runs, `logs/analysis-third.md`):
- **Prediction 1 failed:** with food within 500 m at a hunger of 1/3 or more, founders took it in 30.9% of choices with the mechanism and 30.6% without (p 0.42). **By the rule written before it, it is not merged on that batch.**
- Prediction 2 held: 519 deaths of thirst against 497 (p 0.28).
- Prediction 3 held: 2,060 starved against 2,391 (p < 0.001).
- Prediction 4 held: **1,032 alive against 853** (p < 0.001; 327, 359 and 346 a throw against 274, 293 and 286), 21% more.
- Prediction 5 held: no difference in drinks near water (4.86% and 4.84%). It does not mend thirst.

**What prediction 1 got wrong.** It asked how *often* a hungry founder takes food. The mechanism is about what a mind *expects* of an act in need. Looked at afterwards on six of those seeds (27–32, throw 0; exploratory): of meals begun at a hunger of 1/3 to 2/3, expectation and outcome correlate 0.68 with the mechanism and 0.59 without; at 2/3 and over, 0.66 and 0.45; and founders with it dig more tubers (0.95 against 0.76 kg a founder-day) and eat 1,538 kcal a founder-day against 1,371. They do not eat more often; they tell a good meal from a poor one.

**What is run.** The same code (nothing in `src/` has changed since the third batch), fresh worlds again: **seeds 43–58**, throws 0 and 1, N and N0, 32 runs an arm. `need.ts` now also keeps, for every meal begun, what was expected of it for hunger as it was chosen and what hunger did by its end.

**Predictions:**
1. **Of meals begun at a hunger of 1/3 or more, expectation and outcome correlate more strongly in N than in N0** (per seed, pooled over its throws; sign-flip over the 16 seeds, p < 0.05). This is what the owner agreed to: a mind learns what an act does by the level of the drive it was in.
2. **Deaths of thirst are not higher in N** at p < 0.05, on this batch or on the third and this one together (a sign-flip over all 32 seeds, each seed's sum).
3. Food eaten a living founder-day is higher in N (p < 0.05).
4. More founders alive at day 48 in N (p < 0.05).

**Merged only if 1 and 2 hold,** and on nothing else. This is the last batch: if 1 fails, 4.4m goes to the owner as it stands, unmerged.
