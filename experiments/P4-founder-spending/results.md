# Side work 21: what founders spend in the cold, read at the source

A body calibration read at the source (D-104, T-037). Nothing social is measured or claimed. **Nothing in `src/` changed.**

## The question

4.4e (D-101) found founders spending about 3,200 (men) and 2,600 (women) kcal a day in their first ten days, above the Hadza's measured spending (Pontzer et al. 2012, as remembered: about 2,650 and 1,880), and side work 20 (D-103) found 700–1,060 kcal a day of it is shivering. Item 21 asked three things: is that shivering in line with measured cold-induced heat production of naked or lightly covered people, is §3.9's tissue insulation in line with measured maximal insulation, and how long do founders really walk?

## What was run

- **`cold.ts`**: scripted bodies (heat and metabolism only, from `tests/fixtures`) put in the conditions of measured cold exposures: the Hadza-like man (50.9 kg, 13.6% fat) and woman (43 kg, 21%) of §3.8, and a 70 kg man nearer the size of the measured subjects. Prints spending over the span as a multiple of the Schofield basal rate, shivering, core temperature at the end, and W per m² of skin. Output: `logs/cold.json`.
- **`nights.ts`**: the real pipeline (seeds 11–14, 100 founders, days 1–10, the Hadza's temperatures), with one observer after `body.heat` that reads and never writes. For each hour of the day it prints the air, radiant temperature, wind and operative temperature at the body, hides, fire, skin against others, the share asleep, shivering and core temperature. For each founder-day it prints kcal spent and shivered, the night's share of the shivering, and the seconds actually walked and the distance. Output: `logs/nights-*.json`.

## Read at the source

Mostly abstracts; where the full text was not read, the table says what the abstract leaves out.

| # | Source | Conditions | Measured |
|---|---|---|---|
| 1 | Scholander, Hammel, Lange Andersen & Løyning 1958, *J Appl Physiol* 12:1–8 ([abstract](https://scilit.com/publications/0a55f698226087e95dbb9825048910a2)) | 8 men, 6 weeks of nights at 3–5 °C; "at night they undressed and slept in a single blanket bag with a hydrophobic cover" (about 2 clo, [Leppaluoto & Hassi 1991](https://journalhosting.ucalgary.ca/index.php/arctic/article/download/64584/48498/183975)) | after acclimation, "during rest their heat production remained on an average 50–55% higher than the basal rate"; "shivering … occurred frequently during sleep"; controls "were unable to rest and sleep" |
| 2 | Scholander et al. 1958, *J Appl Physiol* 13:211–218 ([abstract](https://scilit.com/publications/7d227c6c98b95d2ccc8576f747819cc7)) | Aborigines and whites, naked in a single-blanket bag, air "frequently dropped to 0 °C"; also naked between fires | Aborigines slept "with normal resting heat production", feet at 12–15 °C; whites "shivered and thrashed about all night, with a corresponding elevation of metabolism" (no number in the abstract); fires "could readily supply enough heat to keep both … in heat balance" |
| 3 | Young et al. 1986, as given by Young, Sawka & Pandolf 1996 ([IOM, *Nutritional Needs in Cold and in High-Altitude Environments*](https://www.nap.edu/read/5197/chapter/12)) | young men resting 90 min in 5 °C air with a 1 m/s wind (clothing not given there) | VO2 600–700 mL a minute, about 100–125 W/m² for 1.9–2.0 m² of skin; the same chapter: shivering raises metabolism 2–5 times; Vallerand & Jacobs 1989, about 2.5 × resting after 2 h of cold air |
| 4 | Donaldson et al. 1996, *Eur J Appl Physiol* 73:326–331 ([abstract](https://link.springer.com/article/10.1007/BF02425494)) | 8 young men in 8 °C air, upright and supine; clothing and duration not given | metabolic rate 105 W/m² upright, 87 supine |
| 5 | Kreider & Iampietro 1959, *J Appl Physiol* 14:765–767 ([abstract](https://scilit.com/publications/7330883290bf2ccc57bccaf8a2a84798)) | 6 soldiers asleep at 25.5–26, 15–18.5 and −32 to −34.5 °C; covering not given | "Vo2 during sleep in the cold did not differ from values recorded during sleep at 25.5 °C"; in the coldest, rectal 35.5 °C, skin 30.5 °C, **body heat debt 78 kcal/m²** |
| 6 | Dauncey 1981 ([abstract](https://pubmed.ncbi.nlm.nih.gov/7213581/)) | 9 women, 30 h in a calorimeter in standard clothing, 22 against 28 °C | 24-hour heat production 7.0 ± 1.1% higher (2–12%) |
| 7 | *Physiol Behav* 2004, 82:545–553 ([abstract](https://pubmed.ncbi.nlm.nih.gov/15276821/)) | 20 adults, 3 h at 15 °C after 1 h at 22 °C; clothing not given | metabolic rise 11.5% (winter), 7.0% (summer) |
| 8 | Wyndham & Morrison 1958 ([abstract](https://scilit.com/publications/563cc25d6ce97f99cc6a638bf38cbc97)); Palca, Walker & Berger 1986 ([abstract](https://scilit.com/publications/3cfce1f642e420059bb3a56362563480)); Haskell et al. 1981 ([abstract](https://pubmed.ncbi.nlm.nih.gov/6165549/)) | Bushmen naked at 12 °C for 2.5 h, and asleep "under a cloak beside his fire" at 12–13 °C; naked men asleep at 21 °C | core and skin fall; at 21 °C rectal temperature falls more than at 29 °C and sleep is the most disturbed; no metabolic numbers in the abstracts |
| 9 | Kingma et al. 2014, *Temperature* 1:142–149 ([PMC4977175](https://pmc.ncbi.nlm.nih.gov/articles/PMC4977175)) | tissue insulation | "in case of total skin vasoconstriction, tissue insulation provided by muscle and fat is about … 0.124 m²°C/W for a man with 4 mm subcutaneous fat"; full vasodilation about 0.031; Hardy and DuBois's volunteers about 0.093 |
| 10 | Veicsteinas, Ferretti & Rennie 1982, *J Appl Physiol* 52:1557–1564 ([abstract](https://scilit.com/publications/aabcc2ade8b5ef1c36c30643696dc744)) | superficial shell, in water | 0.0048 *d* − 0.0052 m²K/W (*d* mm of fat and skin), "only 10–15% of overall" maximal tissue insulation at rest |
| 11 | de Dear et al. 1997, *Int J Biometeorol* 40:141–156 ([pdf](https://escholarship.org/content/qt9hn3s947/qt9hn3s947.pdf)) | thermal manikin | whole-body radiative coefficient 4.5 W/m²K seated and standing; natural convection 3.4 standing, 3.3 seated |
| 12 | Bedford 1935 ([pdf](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/D0C888641AF13981456A25959970C60A/S0022172400032319a.pdf/effective_radiating_surface_of_the_human_body.pdf)); Horikoshi 2005 ([abstract](https://www.jstage.jst.go.jp/article/aije/70/598/70_KJ00004359361/_article/-char/en)); Kurazumi et al. 2003 ([abstract](https://www.jstage.jst.go.jp/article/seikisho/40/1/40_1_3/_article/-char/en)) | posture | crouched nude: effective radiating surface 8% and 19% less than standing nude (Bedford); radiative area factor standing 0.773, supine 0.708, lateral 0.712, seated with knees up 0.609 (Horikoshi); convective area factor standing 0.92, lateral 0.87, supine 0.86, knees drawn up 0.89 (Kurazumi) |

## The body against them (`cold.ts`)

| Case | The body | Measured |
|---|---|---|
| asleep 8 h in a 2-clo bag at 4 °C, still air | **1.68** (the Hadza-like man), **1.78** (70 kg man), 1.88 (woman) × basal; core held at 37 °C | acclimated men **1.50–1.55** × basal (1); the unacclimated could not sleep (1), whites shivered all night (2) |
| naked, still 90 min at 5 °C in a 1 m/s wind | **169–182 W/m²**, shivering at its most (2.5 × basal) and core down 0.5 °C | **about 100–125 W/m²** (3) |
| naked, lying still 2 h at 8 °C, still air | 136–148 W/m² | 87 supine, 105 upright (4; clothing and duration unknown) |
| naked, still 2 h at 5 °C, still air | 2.50–2.67 × resting | §3.9's target 1.5–3.5 × resting |
| naked, asleep 8 h at 20 °C, still shade | 1.85–1.99 × basal | no number found for naked sleep; at 21 °C naked sleepers sleep badly and cool (8) |
| naked, asleep 8 h at 15 °C, radiant 5 °C, wind 1 m/s | 3.25–3.41 × basal, shivering at its most | none: nobody measured sleeps like that |

## What founders are in (`nights.ts`)

- **Nights (18:00–06:00), by seed:** air 18–23 °C, radiant temperature 2–4 °C below the air, wind at the body 1.1–2.0 m/s, operative temperature 16–22 °C. No hides, no fire, skin against others 1–2% of the skin. Founders are **asleep in only 28–47% of night hours**; the rest of the night they are awake.
- **Shivering:** 507–1,042 kcal per founder-day (the sexes together), **69–81% of it between 18:00 and 06:00**, against 2,340–3,135 spent in all. Without the shivering they would spend 1,830–2,090, under the Hadza's measured mean.
- **Walking:** founders actually walk **0.6–1.2 hours a day, 2.8–4.4 km** (the Hadza: about 11.4 km for men and 5.8 for women, Pontzer et al. 2012, as remembered). Side work 20's "1.3–2.4 hours' worth of ticks" counted every 10-minute tick in which a body moved at all. 4.4e's 8–9 hours a day at approach and avoid are mostly standing: approach stays by the thing until the act's hour is out, and avoid stands still once it is 300 m off. Walking costs these bodies about 100 kcal a day, so it does not explain the spending.

## What it comes to

- **Tissue insulation is in line.** §3.9's closed value, 0.08 + 0.3 × fat share, is 0.121 m²K/W for the Hadza-like man and 0.143 for the woman, against 0.124 measured for a man with 4 mm of subcutaneous fat (9). The open value, 0.03, matches the measured 0.031.
- **The exchange coefficients are close.** Radiation is 4.7 W/m²K against de Dear's 4.5 (4% high). Convection in still air is 8.3 √0.2 = 3.7 against 3.4 (9% high).
- **Over a whole cold night the body is in line, give or take a night's heat debt.** In a 2-clo bag at 4 °C the men spend 8–19% more than acclimated men measured, about 60–160 kcal over 8 hours. A measured sleeper in the cold builds up a heat debt in its cooling skin and limbs: up to 78 kcal/m², about 120–150 kcal for these bodies (5). §3.9's body is one node held at 37 °C, so it has nowhere to store that debt.
- **In the first hours of cold the body makes 30–80% more heat than measured people** (3: 169–182 W/m² against about 100–125; 4, more weakly). A measured body lets its skin and shell cool and pays partly in stored heat. The one-node body can store heat only by letting its core fall, and it undoes any fall within half an hour, shivering up to its most. Over a night most of that stored heat is a debt paid once (5), so it changes a night's cost by about 10–20%. It does not change its size.
- **So founders' shivering is mostly what a naked body pays to lie in the open at those operative temperatures.** The people measured in such air sleep in a blanket bag (whites still shivered all night, 2), under a cloak beside a fire (8), or naked between fires (2). Founders have none of these: no fire, no hide, no shelter sought, almost no sleeping against one another. And they are awake for more than half of every night.
- **Posture is small.** A curled body loses 8–20% less by radiation (12) and hardly less by convection (Kurazumi: knees drawn up 0.89 against lateral 0.87). At founders' night wind that is about 3–7% of dry heat loss. Not built: the effect is small, and when a body curls up is behaviour.
- **Lying in slower air is not modelled either.** §3.9 takes the wind at 1.2 m for every body, but a sleeper lies where the log profile gives about half that wind. Lying also presses skin against the ground, which conducts heat away, and that is not modelled either. The two pull in opposite directions; both are named, neither is built.

## Classification (`GUARDRAILS.md` §4)

- **No bug, and no number shown out of line with its source.** Insulation and the exchange coefficients are in line, and so is the cost of a cold night, to within the heat debt a one-node body cannot store. **Read and kept.**
- **(c), named:** a shell that cools (a core-and-shell body), a mechanism in bodies (D-034: tell, don't wait). It is bounded at about 10–20% of a cold night's cost (one heat debt, 120–150 kcal for these bodies) and 30–80% of the first hours'. It is not built here, because it rewrites §3.9's regulation and every heat test. It is added as side item 22.
- **For Q23:** founders' cold cost is real physics. What cuts it for real foragers (fire, hides, shelter, sleeping together) are things and acts already in the world, which founders would have to learn. So the cold bears on how fast a blank mind learns (Q23's (a)), not on the body.
