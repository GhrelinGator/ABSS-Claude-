# 4.4k: a held infant's warmth read at the source — targets and predictions

Written 2026-12-24 after reading the sources and running `check.ts` on `main` (`logs/check-before.txt`), before any change to `src/` and before any run of `newborns.ts` on the change. A body calibration (D-034: the owner is told, not asked). Logged as T-043.

## What was read (details and quotes in `results.md`)

- **Hey 1969** (J Physiol 200:589, abstract): naked babies, air 4–5 cm/s; minimal O₂ "rose from 5 to 7 ml.O2/kg.min during the first 2 days of life" (over 2.5 kg); "The maximum O2 in infants over 2½ kg at birth and over 2 days old was about 2½ times the minimum O2"; the rise begins below 33 °C and "was seldom enough to prevent a fall in rectal temperature".
- **Hey & Katz 1970** (Arch Dis Child 45:328, full text): the optimum (≈ the lower limit of the neutral range) for a naked 3 kg baby "falls from about 34 °C. on the day of birth to between 32 and 33 °C. within a couple of days".
- **Hey, Katz & O'Connell 1970** (J Physiol 207:683, abstract): total insulation of naked babies over 3 kg 0.201 °C·m²·h/kcal (0.173 m²K/W) at 31 °C, its peak; tissue "about 28%" of it.
- **Hey & Katz 1970** (J Physiol 207:667, abstract): external ÷ tissue insulation of the whole body "averaged 2·7 but varied inversely with body weight"; the ratio "rose threefold" at 34–35 °C (vessels open).
- **Butte et al. 1990** (Pediatr Res 28:631): sleeping metabolic rate 49.2 kcal/kg/day in breast-fed infants at 1 month; total energy expenditure 64 kcal/kg/day (doubly labelled water).
- **Fransson, Karlsson & Nilsson 2005** (abstract): "about 70 W/m2" is close to "the maximum for which a neonate can compensate".
- **Karlsson 1996** (abstract): in skin-to-skin care "minute heat losses occurred from covered areas; and heat was initially gained from areas in contact with the mother's skin".
- **The share of a held infant's skin against its carrier:** not found stated in anything read. Floors from what was read: a naked baby lying on a mattress touches it with about 10% of its surface (Hey, Katz & O'Connell 1970); the trunk is 28% of a neonate's surface (Delanaud et al. 2023's segment weights), so the front of the trunk alone is about 14%.

## Read against the model (`logs/check-before.txt`)

| | model | measured | |
|---|---|---|---|
| basal, kcal/kg/day (3.3 kg; 2.9 kg) | 48.9; 47.6 | 7 mL O₂/kg/min ≈ 49 (Hey 1969, day 2 on); 49.2 (Butte 1990, asleep, 1 month) | in line |
| skin area, 3.3 kg | 0.244 m² | not read this run | — |
| tissue insulation, closed | 0.122 m²K/W | about 0.046–0.048 (0.28 × 0.173; 0.125 ÷ 2.7) | **2.5–2.7 times too high** |
| tissue insulation, open | 0.030 | about 0.015 (closed ÷ 3) | 2 times too high |
| external (air) insulation, still air | 0.119 (1 ÷ (8.3√0.2 + 4.7)) | about 0.125 (0.72 × 0.173) | in line |
| lower critical temperature, naked, still air | 31 °C (3.3 kg), 31.5 (2.9) | about 34 on day 1, 32–33 within days (3 kg) | 1–3 °C low |
| most heat made in cold, × basal | 3.46–3.48 | about 2.5 × the minimum | **about 40% too high** |
| most heat made in cold, W/m² of skin | 104–111 | about 70 | about 50% too high |
| naked, still air at 15 °C | holds 37 °C for over 48 h | below 33 °C the rise "seldom enough to prevent a fall" | not possible |
| covered skin and skin against the mother | lose nothing | "minute" losses; heat gained at first | in line |
| a held infant's skin against its carrier | 12% (any body within 0.5 m) | not stated; floors 10–14% | not shown out of line; kept |

Also found: **contact is counted as a share of each body's own skin, whatever the other's size**, so a carrier counts a 3 kg newborn as covering 12% of her skin (0.19 m² of a woman's 1.6 m²), about four-fifths of the newborn's whole skin (0.24 m²). Two skins in contact touch over the same area. A geometric error (a bug), fixed with the rest.

## The changes (T-043, `DESIGN.md` §3.9.2)

1. **A young body's tissue insulation** (under 18): §3.9's open and closed values × (mass ÷ 50 kg)^⅓, at most 1 [heat crosses a shell whose thickness grows with the body's linear size; 50 kg is §3.13.2's young-body scale, not fitted here]. A 3.3 kg newborn with 14% fat: closed 0.049, open 0.012.
2. **A young body's most heat made against cold:** 1.5 × its basal rate added at birth (2.5 × the minimum in all, Hey 1969), rising in a line to §3.9's 2.5 at one year of body age [estimate: the sources measured the first weeks; how the most grows after them was not read].
3. **Contact pairs share an area:** each other body within 0.5 m covers 12% of the smaller of the two skins, as a share of this body's own; at most 3 × 12% of a body's skin in all, as before. Equal bodies are unchanged.

Adults: (1) and (2) change nothing for a body of 18 or more. (3) changes adults of unequal size a little (a 1.55 m² woman against a 1.75 m² man: the man 10.6% instead of 12%), so founders' runs change once two bodies touch.

## Targets (`check.ts` after the change)

- Tissue insulation of the 3.3 kg newborn, closed 0.035–0.060 m²K/W and open 0.008–0.020.
- Lower critical temperature of the naked 3.3 kg newborn in still air: 32–34.5 °C; the 2.9 kg one no lower.
- Most heat made in cold, asleep: 2.2–2.9 × basal and 55–85 W/m².
- Every test of §3.9's targets passing unchanged (they are adults').

## Predictions (written before any run; reported, not targets)

- `check.ts`: naked in still air at 15 °C, the newborn's core reaches 26 °C within 12 hours; on the founders' open night in arms (contact 12%) it dies of cold within the night, and at 36% it still shivers in most ticks.
- `newborns.ts` (seeds 11–18, arms A, carry and water, against 4.4i's `logs/analysis.md`): newborns' deaths of cold rise in every arm; in carry and water most newborns die of cold, most on their first night; alive at 24 days in water falls well below 153 (fewer than 50); carrying mothers spend more at night than in 4.4i, since a newborn now covers about 2% of a mother's skin, not 12%.
- Founders' runs (`persist.ts` A, seeds 11–18, 240 days, against `experiments/P4-gut-rates/logs/analysis-persist.md`): within the arms' noise (alive at day 48 within ±15% of 156); nothing to read beyond that.

If the newborn dies on its first night in arms, the reading is not a target missed: it is what measured newborn bodies would do naked in the open at night with a carrier covering an eighth of their skin. What real infants have that these don't (wraps, slings, shelter, fire, being held closer) is the next question, and none of it is built here.
