# 4.4i: why newborns die (2026-12-24, D-114)

A measurement: nothing in `src/` changed and nothing social is claimed (a mother's care for her own newborn is given by D-098's dials, D-102). Predictions in `preregistration.md`, written and pushed before any instrumented or scripted run. Pooled tables in `logs/analysis.md` (made by `analyse.ts` from `newborns.ts`'s JSON in `out/`, not committed); run lines in `logs/runs.log`; the rearing baseline re-run on `main` in `logs/baseline-*.txt`.

**The run.** `newborns.ts <seed> <arm>`: the rearing script's scripted start (every founder woman of 19–35 made pregnant at tick 1 and moved on to 0.98 of gestation; 394 births over seeds 11–18, all in daylight about 0.7 days in), the real pipeline, the Hadza's temperatures, 100 founders, 26 days. Arms: **A** as on `main`; **stay** (a mother more than 0.4 m from her uncarried newborn put back where it lies at each tick's end; 70,063 times); **carry** (a newborn not carried put in its mother's arms at each tick's end, no hand needed); **feed** (carry, and milk through `nurse` up to its stomach's room and the suckling rate each tick). **water**, added after the first pooled results and not preregistered: feed, with the mother's body water topped up to full at each tick's end (7,603 kg in all), to tell the newborn's body apart from its mother's death. A pass-through wrapper on the mind's predictor recomputed all 1.81 million watched choices exactly (weights and the act begun); arm A instrumented and plain hash alike on seed 11 (`1cff36be…`). Each death's cause read at the death door.

## What happened

| | A | stay | carry | feed | water* |
|---|---|---|---|---|---|
| **newborns alive 24 days after birth** (of 394) | **3** | **26** | **33** | **28** | **153** |
| by seed | 0–2 | 0–6 | 1–7 | 0–7 | 9–27 |
| days lived (to 24), median | 6.1 | 10.1 | 10.3 | 10.8 | 20.1 |
| milk a day while alive, kg, mean | 0.06 | 0.35 | 0.38 | 0.50 | 1.03 |
| kcal in ÷ kcal out while alive | 0.12 | 0.62 | 0.69 | 0.84 | 1.57 |
| mothers dead within 24 days of delivering | 170 | 292 | 285 | 324 | 226 |
| of them of dehydration; median days after delivery | 69; 12.7 | 233; 6.8 | 226; 6.3 | 257; 5.6 | 13; 20.1 (starvation 150) |
| newborns: dehydration | 165 | 111 | 108 | 161 | 36 |
| hypothermia | 130 | 124 | 115 | 86 | 40 |
| blows | 18 | 59 | 84 | 77 | 133 |
| animals | 39 | 24 | 14 | 23 | 29 |
| starvation | 38 | 46 | 39 | 18 | 0 |
| strikes begun on a newborn by its mother; by others | 97; 275 | 457; 873 | 734; 452 | 693; 466 | 1,206; 952 |

\* not preregistered.

**Baseline** (`logs/baseline-*.txt`, `../P4-birth-dispositions/rearing.ts` unchanged): 3 of 394 alive at 24 days on `main` since 4.4j (none in 4.4d).

### 1. A newborn's budget (A)

Born at 2.90 kg (2.13–3.94) with 0.41 kg of fat and a basal rate of about 140 kcal a day. Per newborn-day alive in A: milk 0.10 kg on day 0, then 0.05–0.09 (measured infants take 0.5–1.4); kcal spent 390–440 a day, **about 3 times basal, shivering in 83–88% of its ticks**, core 35.5–36.1 °C; water in 0.09–0.14 kg a day against 0.16–0.21 lost; **alone (no body within 0.5 m) in 58% of its first day and 81–88% after**, its mother within 0.4 m in 40% of the first day and 5–11% after. It dies of dehydration (median day 6.9, 0.01 kg of milk a day, 93% alone), of cold (all at night, 89% alone, 45% within two days), to animals (all alone, 79% at night) and of starvation (day 11.8).

### 2. Mothers' choices (A, 67,056 decisions while a newborn under 24 days lived)

- **Away is where she is:** 87% of mother-days (2,036 of 2,348) more than 0.4 m from her newborn, mostly asleep (29%), eating (17%), avoiding (14%) and approaching food or other things (19%).
- **Out of sight, nothing leads back.** In 53,421 of her 58,083 decisions away (92%) the newborn is not among her candidates at all: a person is offered only when perceived, and "go there" keeps remembered cells and kinds of things, never a person (`DESIGN.md` §4.10.4, §5.15.1 item 6). She feels separation in 52% of those decisions, at a mean of 0.165.
- **In sight, approaching it loses to what walking costs.** Away and in sight (4,662 decisions), a caring act (approach, lift, touch, follow, attend) is always a candidate, is the best-valued in 2% and wins 2%; lost to chance in 1%. The winner against the best caring act: **fatigue +0.085 and cold +0.057** (her own predicted relief), separation +0.019 in the winner's favour: **approaching her newborn is predicted to raise separation by 0.011, not ease it**, since seeing it has already eased it. Lifting it is a candidate in 20% of these decisions (1.6% of all decisions away).
- **Near, she does not stay.** Within 0.4 m (9,973 decisions) a caring act is always a candidate and wins 4%; eating (28%), objects (16%), sleep (14%) and approaching food or things (16%) win, ahead by predicted cold (+0.078) and fatigue (+0.068); the bonus for the untried favours the caring acts (+0.04).

### 3. Newborns' choices (A)

Within 0.4 m of its mother, suckling at her is a candidate in 100% of a newborn's decisions and wins 73% (75% of those with hunger or thirst above 0.5), carried by the innate pull (+0.36). Away from her (116,000 decisions, 98% with hunger or thirst above 0.5) it explores, eats or acts on others; a newborn does not walk, so it cannot close the gap.

### 4. How much care is enough

- **Kept near (stay, carry), newborns suckle** (60% of their decisions carried) and take 0.23–0.63 kg of milk a day over days 0–4, as the breast's supply follows what is taken (§3.13: 1.5 × the last day's take, an onset floor of 0.3 kg a day fading over 5 days), and live about 4 days longer (median 10.1–10.3 against 6.1). But **their mothers die**: of dehydration, a median 6–7 days after delivering (A: 13 days, 69 of 170). Mothers who carry drink 0.82–0.88 kg a day in days 1–4 against 1.36–1.60 lost (A: 1.05 against 1.30); milk's water adds 0.3–1 kg a day to what a nursing mother loses; and the scripted start took about 2 kg of her water at once for the fetus's catch-up. Their orphans then die of dehydration.
- **Fed by script (feed), they take 0.50 kg a day; the breast held less than asked in every tick it was asked**, and mothers die sooner (median 5.6 days).
- **With the mother's water topped up (water*)**, milk reaches 1.37–1.49 kg a day from day 4 (the model's top is 1.5), kcal in is 1.6 times kcal spent, and **153 of 394 live 24 days**; mothers now die later, of starvation (150, median 20 days). What still kills newborns: **blows (133)**, all while carried, from 1,206 strikes begun by mothers on the newborns in their arms and 952 by others; **cold (40)**, 30 of them on the first night, 88% in their mothers' arms; dehydration (36), orphans after their mothers starved; animals (29).
- **Warmth, carried and fed:** in carry, feed and water alike a carried newborn shivers in 71–87% of its ticks, spends 390–640 kcal a day (2.5–2.9 times basal) and its core sits at 36.0–36.9 °C. A carried newborn counts its carrier as covering 12% of its skin, the same as any body within 0.5 m (`EXPOSURE.contactShare`, an unsourced estimate, §3.9), and nights at the Hadza's temperatures are 16–22 °C operative with 1–2 m/s of wind at the body (side work 21).
- **Blank minds try every act on a person in reach.** A mother's winning acts on the newborn she carries (carry): set it down 1,892, take from it 1,365, give 1,278, attend 814, touch 793, **strike 786**, follow 630. The bonus for the untried favours acts never tried on it; carried, it is always in reach.

## Predictions

| | | result |
|---|---|---|
| P1 | pooled milk under 0.15 kg a day | **met** (0.060) |
| | water in under a third of water lost | **not met** (0.63: losses at low intake are small) |
| | most dehydration and starvation deaths under 0.1 kg of milk a day | **met** (medians 0.010, 0.051) |
| | most hypothermia deaths in the first two days, at night, alone | **not met** on the first two days (45%); at night 100%, alone 89% |
| P2 | away, the newborn a candidate in under half of her decisions | **met** (8%) |
| | when it is: an act on it wins under 20%, best-valued under 30% | **met** (2%, 2%) |
| | beaten by her own predicted relief (summed, more than separation), not chance | **met** (fatigue +0.085, cold +0.057; separation favoured the winner; chance 1%) |
| | lift a candidate in under 5% of decisions away | **met** (1.6%) |
| P3 | near: suckling a candidate in over 90% of decisions, winning over half of the needy | **met** (100%, 75%) |
| P4 | feed keeps at least half alive 24 days | **not met** (28 of 394) |
| | carry and stay under half, more than A; stay fewer than carry | **met** (33, 26 against 3) |

By the reading written beforehand, feed keeping fewer than half alive means "a body fed as fully as it will take still dies", and feed's budget names what: **its mother's death** (252 of 394 newborns' mothers died within their 24 days, mostly of dehydration), then **cold** at night in her arms, then **blows**. The water arm (not preregistered) shows the newborn's body can mostly live when fed by a mother who lives: 153 of 394, and 153 of the 261 not killed by blows.

## Reading: the first broken link

1. **A mother does not stay near her newborn, and once it is out of her sight nothing in her mind leads back to it.** It is out of sight in 92% of her decisions away; "go there" keeps cells and kinds of things, not persons (§4.10.4), so no act is aimed at it; and in sight, approaching it is predicted to cost fatigue and cold and ease no separation, because the seeing itself eased it, so nothing teaches her that going back pays. **Classified (c), a missing mechanism in minds** (memory of where a person was), or (d) a genuine negative result of blank minds with D-098's two dispositions: **the owner's (Q27, one word).** Without it, no scripted care short of carrying makes a difference, and carrying is a script.
2. **Behind it, a nursing mother's water.** Mothers who keep their newborns near and nurse them die of dehydration within a week. This is founders' known short drinking (thirst kills 118 founders in year 1 on `main`) with milk's water on top, made worse by the script's fetal catch-up (about 2 kg of water at once). Not a number out of line found here; a measurement of why thirsty founders and mothers don't drink (as 4.4h did for hunger) is added as side item 23, with the script's catch-up made gradual first.
3. **Behind that, warmth in arms.** A carried, fed newborn spends 2.5–2.9 times its basal rate shivering and 30 of 394 die of cold on their first night in their mothers' arms, with the carrier covering 12% of its skin, an estimate never read for a held infant. **Classified (b) candidate, a number of bodies:** 4.4k reads at the source how much of a held infant's skin is covered and what skin-to-skin contact does to its heat loss, and a newborn's cold response, and changes only what is out of line (D-034: the owner is told, not asked).
4. **Behind that, blows.** Mothers strike the newborns they carry, as blank minds try every act on a person in reach; blows are the largest killer once mothers are kept watered (133). A mind matter. Under the owner's rule to work around questions (D-113), the route that needs no answer comes first: **side item 24** measures whether a mother who struck her newborn once strikes it again; an aversion to striking infants would be a new disposition, his to approve, and is not built.

Nothing was tuned. No number in `src/` changed.
