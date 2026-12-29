# 4.6e: milk that has stopped comes back to suckling — results

Read `preregistration.md` first. `logs/analysis.md` is written by `analyse.ts`.

## 1. Founders (2026-12-29, read in the same run as the build)

`compute/milkfounders`, seeds 1107–1122, throws 0–2, 48 days, 96 runs.

- **F1 held:** no relactation in any of 48 `built` runs. Founders bore 3 children in all (3 in `off`): pregnancy takes 36 of the 48 days, and no newborn lived to be suckled ten days at a dry woman who had delivered.
- **F2 held:** in all 48 pairs the living, their positions to the millimetre and the deaths by cause are `off`'s exactly; the new columns change nothing anything else reads.
- **F3 held:** alive at day 48 2,063 against 2,063 (p 1.00), every cause of death equal (starvation 1,122, thirst 813, animals 557, cold 128, blows 45, poison 39, shock 15, infection 11, old age 9, heat 1).

So for founders T-056 is a mechanism that has nothing to act on. The villages (`compute/milkback`, valleys 1099–1106) are read next as 4.6e-read.

## 2. Villages (4.6e-read, 2026-12-29, about 4:30 am US Central)

`compute/milkback`, valleys 1099–1106, each raised 25 years in `built` and in `off`, then four years each of `whole`, `food-0`, `water-0` and `fed-0`; 16 runs, all came back. `logs/analysis.md` is `analyse.ts`'s output. Three lines were added to the analysis after the first results were seen, and are marked so in it: births and under-5 deaths a birth, under-5 deaths by real days of life (a model year is 48 real days, as `STATUS.md` asked), and breasts started again by rung. The first output also printed V3's change as "−38% fewer"; it now says "38% more".

- **V1 held.** Breasts started again in the raising of every valley (3 to 30; 138 in all; none in `off`).
- **V2 held.** Of 263 breasts that started again (raising and rungs), 164 reached 0.1 kg a day within 30 days; the median most a day was 0.44 kg, and 1,486 kg of milk was taken from them in those 30-day windows. In the raising half were women with a child of their own under 5 model years alive (129 of 263 overall); in the rungs nearly none were (food-0 3 of 23, water-0 6 of 29, fed-0 1 of 27): **the breasts that start again on the rungs are primed by other women's babies**.
- **V3 failed, the other way.** Deaths under 5 model years over `food-0`, `water-0` and `fed-0`: **72 with relactation against 52 without, 38% more**. But the rungs start from the raising's end, and E0's script lets one waiting pregnancy through every 30 days, so the queue at the save sets births: 115 against 87 in those three rungs, nearly the same count in every rung of a valley's arm. **A birth, the dead under 5 are 0.63 against 0.60: relactation neither saves babies nor costs them.**
- **V4 failed.** Growth with relactation is higher in `food-0` only (+0.50 against +0.31, p 0.31), lower in `water-0` (−0.03 against +0.00) and `fed-0` (−0.06 against −0.03), all within chance; `whole` +0.91 against +0.75 (within 0.5, that part held). The raising: +1.11 in both arms (251 born, 28 dead against 254 and 31).

**By link.** Milk made: yes, and taken, by babies who are not the women's own. Babies' deaths: in `water-0` dehydration 34 against 21 and in `fed-0` 21 against 9, with starvation 10 against 14, which is the extra births and nothing per birth. **When the dead died, in real days of life** (both arms, three rungs): 36 of 124 in their first 47 days, on their mothers; **38 in days 144–191**, 3 to 10 weeks after E0's script set them down at 120 real days (2.5 model years, `E0.carriedUntil`; `RISKS.md`, D-157); 13 in days 96–143, 29 in days 48–95, 8 in 192–239. A breast that needs 10 days of suckling does not reach a newborn dying in its first days, and the babies set down at four months die whether or not a woman near them makes milk again.

**Classified.** T-056 is a body number to its sources and stays as built; it does not move any rung, and nothing is tuned toward survival (T4). What the rungs' babies die of is two things already named: newborns on their mothers in their first weeks (the warmth and milk links, Q34 waiting), and the script's carrying age, which on the food and water rungs is now 31% of the deaths under 5 (38 of 124). Side item 44 is added to read the carrying age at its sources before 4.6h.
