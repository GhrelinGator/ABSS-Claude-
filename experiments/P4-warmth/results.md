# 4.6d: what keeps a villager warm? — results

Read `preregistration.md` first. Opus on an [F] step (D-034); listed in `docs/SECOND_LOOK.md`.

## 1. What a body alongside is worth, by script (2026-12-29, D-152)

`worth.ts` → `logs/worth.txt`. Bodies asleep from 18:00 to 07:00 through the founders' four measured Lake Eyasi nights (air 16.5–26 °C, radiant about 3 °C under it, wind 1.5–3 m/s at the body), naked, as §3.9 and §3.9.2 have them. The cost of the night is shivering plus heat drawn from the body's store; the means are over the four nights. Children's lean is the frame curve × the Hadza-like woman's lean, so the 8-year-old is 15.4 kg and the 4-year-old 11.7 kg; fat 15% (children), 18% (toddler), 20% (baby), the script's choice.

| body | alone, kcal | one body against | two | three | shivering ÷ its most: alone → one | lowest core alone → one |
|---|---|---|---|---|---|---|
| man, 50.9 kg | 1,204 | **−228 (19%)** | −453 (38%) | −671 (56%) | 0.54 → 0.43 | 37.0 → 37.0 |
| woman, 43.0 kg | 1,009 | **−183 (18%)** | −365 (36%) | −542 (54%) | 0.59 → 0.46 | 37.0 → 37.0 |
| girl of 8, 15.4 kg | 640 | −126 (20%) | −252 (39%) | −374 (58%) | 0.56 → 0.45 | 37.0 → 37.0 |
| girl of 4, 11.7 kg | 649 | −125 (19%) | −248 (38%) | −370 (57%) | 0.64 → 0.51 | 37.0 → 37.0 |
| toddler of 1.5, 8.9 kg | 533 | −84 (16%) | −182 (34%) | −279 (52%) | 0.78 → 0.65 | 34.2 → 36.8 |
| baby of 0.5, 5.6 kg | 345 | −17 (5%) | −47 (14%) | −94 (27%) | 0.97 → 0.94 | **26.5 → 28.5** |

A grown body with the 4-year-old against it (5% of its skin): −77 to −86 kcal (7–8%).

- **Prediction 1, met:** one body of its own size saves a sleeping adult 183–228 kcal of a measured night, 18–19% of it (predicted 100–300, 10–25%); two and three about two and three times that; the children about the same share.
- **In the drive:** one body lowers the shivering part of the cold drive by about 0.12 all night for every body that has room to shiver less; the baby is at its most against cold all night, so what contact saves goes to its core, not its shivering.
- **A baby on its mother is not kept warm:** alone the baby of half a year reaches 26.5 °C on the coolest of the four nights (26 kills); with one body against it, as the script places every infant under 2.5 on its mother, 28.5 °C; with three, 34.5. Side work 25 found the same for newborns (72% of the skin needed). Met (predicted: below 35 °C).
- **Villages' nights are colder than these:** at sleepers in `warmth-0`, 12.3–15.5 °C by eighth of the year with the radiant temperature 6 °C under the air, against the founders' 16.5–26 (§2 below).

**On the villages' own nights** (`worth.ts village` → `logs/worth-village.txt`, added after the watched runs: the mean night at sleepers in `warmth-0`, hour by hour, pooled over the year and for its coldest eighth): one body saves a sleeping adult 225–295 kcal (15–16%) and lowers its cold drive's shivering part from 0.82–0.86 to 0.67–0.72. **A newborn of 3.3 kg dies on both nights with 0, 1, 2 or 3 bodies against it** (lowest core 26.0–26.3 °C); only 72% of its skin covered keeps it at 37 °C. A baby of half a year dies alone, on one night of two with one body, and lives with two (27.9 °C at the lowest); a toddler reaches 34.3 °C with one.

## 2. Villages and the kept world (read 2026-12-29 in 4.6d-read, D-154)

`warm.ts village 1001–1008` (`whole` and `warmth-0`, watched) and `warm.ts kept 1065–1072` (KL, 96 days, bare and watched), on GitHub's machines (`compute/warmth`); `logs/analysis.md`. **Checks:** every choice of all 16 runs recomputed exactly and the act begun equal to the one drawn (about 8.5 million choices); the kept world's watched hashes equal its bare ones, and **all 16 watched villages end in the ladder's own hashes** (the ladder sent after 4.6b). **A flaw found and mended:** the instrument (like 4.6c's, which it copies) took its copy of the death tally before the saved valley was loaded, so the first death of each village run was filed under the last cause the raising years had counted; 10 such first deaths (6 of them babies dead of cold, cores under 26 °C) are mended from the year log, and every count by cause now equals the ladder's. Fixed in `instrument.ts` for later runs (D-154).

### Who dies of cold, and who lies by whom

| | `whole` | `warmth-0` | kept world (KL) |
|---|---|---|---|
| dead of cold | 0 | **43 of 50** | 40 of 278 (animals 202) |
| under 1 / 1–2.5 / 2.5–15 / 15 and over | – | **34 / 6 / 3 / 0** | 4 / 0 / 0 / 36 |
| between 19:00 and 07:00 | – | 98% | 98% |
| night ticks in contact, persons 15 and over | 80.5% | **76.5%** | 3.7% |
| night ticks in contact, 2.5–15 | 60.2% | 57.8% | – |
| sleepers 15+: cold drive with one body against, less with none (hour by hour) | −0.005 | **−0.087** (every valley, −0.050 to −0.124) | −0.105 |
| the same, two or more against | −0.007 | −0.267 | −0.170 |
| shivering saved a sleeper-hour with one against, 15+ | 1 kcal | 20.5 kcal | 15.2 kcal |

- **In villages nobody grown dies of cold, and the dead are newborns on their mothers.** Of `warmth-0`'s 43, 40 are under 2.5, the median a day old (0.02 years), every one with its mother alive and 88% within a metre of her, with 24% of its skin against others on average over its last 6 hours; 98% at night, at a median 10.9 °C. Three are children of about 3.7 years, a median 321 m from anyone. In the kept world it is the other way round: 36 of 40 are grown founders, every one with no contact in its last 6 hours, a median 2.3 km from anyone, asleep, at a median 4.3 °C in the coldest eighths.
- **Villagers lie together most of the night whether or not they are kept warm:** 76.5% of a grown villager's night ticks are against someone in `warmth-0` and 80.5% in `whole` (2.5 and over: 73% and 70%; by valley 0.1 to 7.6 points lower without warmth, within 3 points in three valleys of eight). Most of it is two or more against one: a sleep at night among two or more begins with 6.4 persons within half a metre whose keys the sleeper holds (persons are points: lying by someone is lying at one spot).

### What minds expect of lying down by someone

Sleeps at night, persons 15 and over, `warmth-0`, by contact as they began:

| contact | sleeps | cold at start | predicted for cold | the lying-by persons' keys | brought by its end | mean cold over 6 h |
|---|---|---|---|---|---|---|
| none | 11,695 | 0.130 | +0.142 | – | +0.212 | 0.346 |
| one | 3,511 | 0.084 | +0.082 | −0.023 a key | +0.173 | 0.276 |
| two or more | 28,361 | 0.020 | +0.036 | −0.019 a key (6.4 keys a sleep) | +0.097 | 0.123 |

- A sleep against one body is predicted to bring 0.060 less cold than one alone and brings 0.039 less; against two or more, predicted 0.106 less and brings 0.115 less. **Minds expect lying among others to warm, about as much as it does.** The persons' own keys hold −0.023, 59% of what one body changes (by the rule, learned); for two or more, the two keys a prediction reads hold about a third of the difference, and the rest comes through other keys (the cold a sleep begins with is lower among others).

### Walks toward a person (item 31)

At night in `warmth-0` (grown villagers; 1.15 million choices, 89% with a walk toward a person among them, walks drawn 1.5%): **approach is predicted to relieve cold (−0.090), about as the acts that beat it are (eating −0.081, acts on persons −0.053)**, ends in contact 99% of the time, and brings +0.086 of cold over 6 hours against +0.067 to +0.098 for the winners. In the kept world 3% of night choices hold a walk toward a person (founders are alone; `P5-kept-world`'s finding), and walks are predicted to raise cold (+0.10 to +0.15).

*Noticed, not explained, for 4.6f:* at village choices a walk toward a person lost, the best walk was predicted to raise separation by +0.69 to +0.90 where eating, acts on persons or objects won (approach drawn: −0.136).

### Against the predictions

| | Predicted | Found | Held? |
|---|---|---|---|
| 1 | one body saves 100–300 kcal (10–25%); a baby on one body below 35 °C | 183–228 kcal (18–19%); 28.5 °C | yes |
| 2 | over half the cold dead under 2.5; 80% or more at night; more in the cooler half; three quarters of those 2.5+ with no contact | 93%; 98%; **33%** (the eighths differ by 3 °C); **2 of 3** | two of four |
| 3 | contact under 10% of night ticks (2.5+), within 3 points of `whole` | **70%** (73% in `whole`) | **no** |
| 4 | one body lowers sleepers' cold by 0.05 or more | 0.087, every valley | yes |
| 5 | the persons' keys within ±0.02, a quarter or less of what contact does | −0.023, 59% | **no** |
| 6 | walks predicted no better on cold than winners; contact under 15% of 6 h; no better by 0.02 over 6 h | predicted −0.090 against −0.081; **95%**; +0.086 against +0.067–0.098 | one of three |

### Classification (the reading fixed before the runs)

**Company warms (0.087 of the cold drive for one body, every valley) and minds learn it** (the persons' keys hold 59% of what one body does; predictions track the difference). For anyone grown in a village there is no broken link here: they lie together most of the night, warmth or none, and none of them dies of cold. **What the warmth rung loses is newborns**, on their mothers on their first night, and the scripted night says why: on the villages' nights a newborn dies with up to three bodies against it, because a body covers 12% of a held newborn's skin, the number §3.9.2 kept with no source (`RISKS.md`). It is **a number of bodies to be read at sources** (how much of a newborn a carrier covers: skin-to-skin care, slings, how infants are held), mended without waiting if out of line (D-034), moved toward the source and never toward survival (T4): step **4.6d2**. Nothing in minds is asked. (Founders alone in the kept world die of cold for want of company, `P5-kept-world`'s first broken link, unchanged.)

*Limits:* one throw of the dice a valley; persons are points, so "against someone" is "at one spot", and a pile of six counts as three; the infants' places are the script's (on their mothers every tick). Opus on an [F] step: `docs/SECOND_LOOK.md`.
