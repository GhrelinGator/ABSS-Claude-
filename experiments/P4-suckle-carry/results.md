# 4.4b: suckling and carrying, described (2026-12-19)

A description, not an experiment: no threshold was preregistered and nothing social is claimed. `DESIGN.md` §5.15, D-091 (the owner's answer to Q21), D-094.

**Script:** `rearing.ts` (`node experiments/P4-suckle-carry/rearing.ts [founders] [days] [seed] [--off | --suckle-only]`). The real pipeline, 100 founders, the Hadza's temperatures (D-068), 26 days, seeds 11–18, three arms: **both on**, **suckling only** (Q21's (b)) and **both off** (Q21's (c), the null model). Outputs in `seeds/` (`on-`, `suckle-`, `off-`).

**A scripted start, not a real run.** Founders conceive nothing in 48 days (D-088), so after tick 0 every founder woman of 19–35 was made pregnant through the door `mate` (with a founder man, drawn until she conceived) and her pregnancy moved on to 0.98 of gestation with no loss. In the next tick each fetus took what it lacked of its curve from its mother at once (about 9,000 kcal and 2 kg of water), and every one was born about 0.7 days in. The three arms are scripted alike and identical until the first newborn.

## Before the description: one body correction (T-033)

The first run (seed 11, both on) found **24 of 52 newborns dead of poisoning**: a newborn lying in a plant's cell reached it without walking and ate roots and berries at an adult novice's rate, the plant's poison acting on a 3 kg body. §3.13 limited a young body's digestion and walking but not its eating. Since T-033 a young body eats and gathers solid food at the share of it that it digests (none before 0.3 body years, all from 2). Every figure below is after that change; founders' runs are unchanged by it (fingerprints match `main` on seeds 11 and 13).

## What happened

| | both on | suckling only | both off |
|---|---|---|---|
| births (8 seeds) | 394 | 394 | 394 |
| **newborns alive 24 days after birth** | **0** | **0** | **0** |
| days a newborn lived (mean of seed means) | 7.3 | 7.2 | 7.1 |
| milk taken by suckling, kg in all | 9.27 | 9.30 | 0 |
| milk a newborn took a day, mean by seed | 0.002–0.005 kg | 0.001–0.004 kg | 0 |
| persons lifted | 36 | — | — |
| share of newborn-ticks carried | 0.8–4.0% | — | — |
| share of newborn-ticks within 0.4 m of its mother | 4.5–15.3% | 3.2–15.1% | 3.4–15.3% |
| share of newborn-ticks suckling | 0.0–0.1% | 0.0–0.1% | — |
| mother within 50 m, share of the newborn's first day | 0.25–0.49 | 0.23–0.48 | 0.24–0.48 |
| mother's bond to it after one day (mean by seed) | 0.035–0.083 | 0.029–0.065 | 0.024–0.064 |
| mothers' milk cost a day since the birth | 11–12 kcal | 10–11 kcal | 10 kcal |
| mothers alive at day 26 | 249 of 394 | 261 | 243 |

Newborns' causes of death, both on (off): starvation 115 (107), dehydration 89 (82), cold 79 (72), animals 39 (50), blows 18 (25), heat 1 (1); 53 (57) died in a tick when another body died too and are not attributed.

## Reading

- **The acts work and are seldom done.** 36 lifts in 394 newborns' lives; about 9 kg of milk taken in all, against the 0.5–1.4 kg a day real exclusively breastfed infants take. A mother's milk is made at its onset rate and then stops for want of suckling (§3.13), so it costs her about 10 kcal a day: she pays almost nothing because almost nothing is taken.
- **Where the chain breaks.** A newborn is fed only within 0.4 m of a body with milk, and it cannot walk. Its mother stays within 50 m for about a third of its first day and is beside it 5–15% of the time; nothing in a mind values staying with or lifting a newborn before it has learned something about it, and in a day it learns almost nothing: her bond to it reaches 0.03–0.08 (§5.12.3's bond-hours run over about 100 hours), so the separation drive is a few hundredths when she walks away. When the newborn is beside her, it suckles in about one tick in a hundred of those: its blank mind chooses among some dozens of candidates, most of which fail because it cannot walk, and suckling is one of them.
- **Nothing changed for the newborns between the arms** beyond the 9 kg of milk: the days they lived are within a few tenths of a day of each other, and the causes match. Mothers' survival differs both ways by seed.
- This is what the acts the owner chose do in blank minds, and it is reported as found. Whether the minds of mothers and newborns should carry anything that makes them stay together from the birth (as every mammal's do) is a question for the owner: **Q22** in `docs/STATUS.md`.

Run time: 33–50 s a seed and arm (26 days with about 50 newborns).
