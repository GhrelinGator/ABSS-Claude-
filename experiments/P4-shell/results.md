# Side work 22: a shell that cools

A body mechanism (D-034: the owner is told, not asked), read at the source and measured (D-109, T-041, `DESIGN.md` §3.9.1). Nothing social is measured or claimed.

## The question

Side work 21 (D-104) found §3.9's one-node body in line with measured cold over a night, but 30–80% too costly in the first hours of cold (169–182 W/m² against about 100–125 measured, naked at 5 °C in a 1 m/s wind) and 8–19% over a night in a 2-clo bag (1.68–1.78 × basal against 1.50–1.55), because a body held at 37 °C throughout cannot pay from heat stored in its cooling skin and limbs. Item 22 asked for a core-and-shell body, written into §3.9 before any code, bounded at about one heat debt.

## Read at the source

| # | Source | What it gives |
|---|---|---|
| 1 | Burton 1935, "The average temperature of the tissues of the body", as reprinted in [*Cold Injury* (NAS), ch. "Calculation of the Heat Debt"](https://www.nap.edu/read/18651/chapter/3) (OCR) | mean body temperature "TA = 0.64 TR + 0.36 TB" (rectal and mean skin); the statistically best over 40 one-hour periods "TA = 0.7 TR + 0.3 TB", and "any value between 0.6 and 0.75 for the first coefficient gave satisfactory results"; cold-room clothing tests |
| 2 | Lenhardt & Sessler, "Estimation of mean body temperature from mean skin and core temperature" ([abstract](https://data.zhenzhi.com/details/1/872047358)) | Burton's "MBT = 0.64 · T(Core) + 0.36 · T(Skin)" against calorimetry from 18 to 36.5 °C: "MBT(measured) = 0.94 · MBT(estimated) + 2.15, r² = 0.98", mean difference −0.09 °C (spread 0.42) |
| 3 | *Am J Physiol Regul Integr Comp Physiol* 2010, 299:R387–94 ([abstract](https://pubmed.ncbi.nlm.nih.gov/20504906/)) | cycling at 24, 30 and 40 °C: of the weightings "0.66/0.34, 0.79/0.21, and 0.90/0.10", 0.66/0.34 described the calorimetric change in mean body temperature best (74–84% of its variation) |
| 4 | Doherty & Arens 1988, an evaluation of Pierce's two-node model ([pdf](https://escholarship.org/content/qt6pq3r5pr/qt6pq3r5pr.pdf)) | core-to-skin flow "(5.28 + 1.163·SKBF)(TCR − TSK)" W/m²; the skin compartment's mass share "α = .0417737 + .7451832/(SKBF + .585417)"; set points 36.8 °C core and 33.7 °C skin; shivering "MSHIV = 19.4[−CRSIG][−SKSIG]" W/m² |
| 5 | Tikuisis & Giesbrecht 1999, *Eur J Appl Physiol* 79:221–229 ([abstract](https://doi.org/10.1007/s004210050499)) | "M shiv (W·m⁻²) = [155.5·(37 − Tc) + 47.0·(33 − T̄s) − 1.57·(33 − T̄s)²] (%BF)^0.5" (an attenuation by fat; a later model prints it as a division), fitted to 14 men immersed in water as cold as 8 °C, core 35.9 ± 0.9 °C, mean skin 23.4 ± 8.9 °C |
| 6 | Gulati et al., a 3-D model of heat and cold stress ([DTIC AD1195473](https://apps.dtic.mil/sti/trecms/pdf/AD1195473.pdf)) | the same water equation divided by √BF; for air, shivering driven by mean skin temperature and its rate of fall, validated in 5–20 °C air with minimal clothing |

Taken: the shell's share from 1 (0.36; 2 found it within 0.1 °C of calorimetry on average, and 3 found the same split best in exercise in heat); the start at 33.7 °C from 4. Not taken: driving shivering from skin temperature (4, 5, 6), which would let the core settle lower in the cold (4 shivers only once the core is below 36.8 °C; 5 was fitted to cores of 33–37 °C in water), a larger change than item 22's; it is named for a second look.

## What was built

`DESIGN.md` §3.9.1: a shell of 0.36 of the body's mass at mean skin temperature, solved exactly each tick with the core held, between the core (through §3.9's tissue insulation, unchanged) and the surroundings (through hides and air). The core's regulator is §3.9's, with its loss now its flow to the shell. Breath, skin diffusion, rain and sweat stay on the core, so in steady conditions the cost is exactly the one-node body's. `heatSystem({ shell: false })` is the one-node body; the founders' runs below with it off match `experiments/P4-founder-fat/logs/persist-on-11.txt` and `-12.txt` line for line.

## Against the targets written before the run (`cold.ts`, `logs/cold.json`)

| Case | With the shell | Without (before) | Measured | Target |
|---|---|---|---|---|
| naked, still 90 min at 5 °C, 1 m/s wind | **141** (70 kg man), 137 (woman), **154** (Hadza-like man) W/m²; shell 17–18 °C at the end, core 36.8–37.0 | 157–182 | about 100–125 (Young et al. 1986) | 85–145: met for the 70 kg man (nearest the measured subjects) and the woman; **the Hadza-like man 6% over** |
| asleep 8 h in a 2-clo bag at 4 °C | **1.58** (Hadza-like man), **1.64** (70 kg man), 1.75 (woman) × basal; drawn from the store 37–46 kcal/m² | 1.68–1.88 | 1.50–1.55 (Scholander et al. 1958); heat debt up to 78 kcal/m² (Kreider & Iampietro 1959) | 1.40–1.65: **met** |
| naked, still 2 h at 5 °C, still air | 1.97–2.11 × resting | 2.50–2.67 | — | §3.9's 1.5–3.5: met |
| naked, lying still 2 h at 8 °C | 108–119 W/m² | 136–148 | 87 supine, 105 upright (Donaldson et al. 1996; clothing, duration unknown) | — |
| naked, asleep 8 h at 15 °C, radiant 5 °C, 1 m/s wind (a founder's night) | 3.12–3.27 × basal; drawn 93–112 kcal/m² | 3.25–3.41 | — | at most about one heat debt: 4% less |
| three days of 12 h at 28 °C in shade and 12 h of that night, the third day | 2.27–2.35 × basal; drawn 0 over the day | 2.28–2.36 | — | — |
| `heat.test.ts` (§3.9's targets) | all pass, two changed (below) | all pass | — | pass unchanged: **not quite** |

**The shell is a loan, not a gift.** Over a whole day whose warm half is still below the skin's temperature, what the shell gives up at night is repaid in the morning, and if the surroundings are colder than the skin only the body's own heat can repay it: the third day of the cycle costs what it did without the shell. Only where the day is warm enough to refill the shell for nothing does a night's saving last.

**Two heat tests changed** (`tests/unit/heat.test.ts`, D-109):
- **A naked sleeper alone on a clear 0 °C night** reaches the hypothermic limit (26 °C core) after about 10.5 hours with the shell, just after 12 without it (the old body was already at 26.3 °C at 12 hours). The test compared what fire, a hide and company save over 12 hours and required the sleeper to be alive at the end; it now compares 8 hours (alone 1,790 kcal; by a fire 1,618; in a hide 468, soaked 1,119; between two others 1,468), and every protection still cuts the cost. The core now holds 0.64 of the body's heat capacity, as measured (1), so once shivering is at its most it cools faster than a body that spread the loss over all of itself.
- **Dehydration in shade:** survival at a top of 21 °C (9.3 days) came within 1% of 27 °C (9.4 days; before, 9.3 and 9.0); the table (remembered, unverified) has 10 and 9. A day topping 27 °C refills the shell for nothing after each cool night; one topping 21 °C refills it by shivering. The test now asks survival to shorten as the heat rises from 27 °C up, and 21 °C to come within 5% of 27 °C: **loosened after the result**, and listed for a second look.

## Founders (seeds 11–18, five compressed years, 4.4e's `persist.ts` A; `logs/analysis-on.md` against `experiments/P4-founder-fat/logs/analysis-on.md`)

| | With the shell | Without (`main` before) |
|---|---|---|
| alive at day 48 / 96 / 240 | 107 / 27 / 8 | 111 / 30 / 6 |
| alive at day 48, women / men | 80 / 27 | 80 / 31 |
| year 1 deaths: starvation, dehydration, animals | 383, 151, 92 | 367, 161, 126 |
| year 1 deaths by cold / heat | 2 / 2 (and 2 by cold in year 2) | 0 / 0 |
| spent a day, days 1–10 (median), women / men | 2,572 / 3,218 | 2,560 / 3,236 |
| eaten a day, days 1–10 (median), women / men | 382 / 365 | 346 / 346 |

Founders' nights (`nights.ts`, seeds 11–14, 10 days, `logs/nights-*.json`): shivering 490–971 kcal per founder-day against 506–1,006 (3–5% less), total spending within 1%, the night's share of shivering 0.68–0.79 against 0.70–0.81. By hour, less shivering from 17:00 to 23:00 and more from 07:00 to 11:00: the evening's cooling paid from the shell and repaid in the morning.

**The deaths by heat and cold** (`deaths.ts`): the two by heat (seed 12, day 9.7, 15:30–17:00) were founders 13–14% of their mass short of water (15% kills), with sweating cut by thirst, at heavy effort in 37 °C air; their cores rose about 0.5–1 °C a tick. Without the shell one died of thirst a day later, and the other lived to starve at day 31. The first by cold (seed 14, day 31) was a founder down to 2.8 kg of fat, alone and naked through a night of 5–7 °C air in a 1 m/s wind, shivering at its most from dusk, its core falling from 36.3 °C at 18:30 to 26 °C at 05:30. Both are bodies at the edge, which the core's smaller share of the body's heat capacity tips over sooner; no number was moved toward or away from survival.

## What it comes to

- **Closer to measured cold, within the item's bound.** The first 90 minutes of cold cost 15–16% less (141 W/m² for the 70 kg man against 100–125 measured, from 169), a night in a bag 6–8% less (in the measured range for the men), a founder's open night 4% less. Over a day whose warm half is below skin temperature, nothing: the heat debt is repaid.
- **Founders spend the same.** Shivering falls 3–5% a day and moves from evening to morning; spending is within 1%. The first broken link of 4.4e (intake in the first weeks) is untouched. Alive at day 48, 107 against 111, is within chance (`RISKS.md`: arms differ by chance about as much as a small mechanism moves them).
- **New: a few deaths by heat and cold** (6 of 800 over five years), all at the margins, because a core that is 0.64 of the body's heat capacity changes faster when heat in or out is beyond what sweat or shivering can match. That is the measured partition (1–3), and in heat too (3).
- **Kept on `main`** as the measured body. Shivering driven by skin temperature, a shell that changes size with the skin's vessels, and evaporation from the skin rather than the core are named in §3.9.1's "Not in this version".
