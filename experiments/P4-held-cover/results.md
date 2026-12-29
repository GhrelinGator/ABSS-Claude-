# 4.6d2: how much of a held newborn is covered? — results

Read `preregistration.md` first. Opus on an [F] step (D-034); listed in `docs/SECOND_LOOK.md`. T-055, D-156.

## 1. Sources (read 2026-12-29, PubMed first)

The question: what share of a held or carried newborn's skin lies against its carrier. §3.9.2 gave 12% (each body within 0.5 m), with no source; 4.4k and side work 25 found none (`experiments/P4-infant-warmth/results.md`, `experiments/P4-infant-cover/results.md`).

| source | what it says | read |
|---|---|---|
| Delanaud, Gossart, Leclercq & Libert 2023, *Applied Sciences* 13(7):4412 ([MDPI](https://www.mdpi.com/2076-3417/13/7/4412)), "a novel mathematical model to assess the effectiveness of skin-to-skin care" | a 1.5 kg newborn manikin (0.150 m²; trunk 28%, head 23%, legs 30%, arms 19% of its skin) "placed prone in direct contact with a heating mattress … the shape of which matched that of a mother's belly", the mattress at 35.5 °C as "the simulated skin of the mother"; "the manikin–mattress contact area (0.195)" of its surface, a value "defined previously" for the manikin (Museux et al. 2008, *Med Phys*); the radiating area also leaves out segments that radiate to each other | Methods and Results, verbatim (the earlier run reached only its HAL copy, which refused) |
| Apedoh et al. 1999, *Biomed Instrum Technol* 33:446 (PubMed 10511915) | a term-newborn manikin "in a reclining position on a mattress": "the mannequin surface area in contact with the mattress was 10.4% of the total surface area"; "the radiating surface area was 78%" | abstract |
| Wheldon & Rutter 1982, *Phys Med Biol* 27:285 ([doi](https://doi.org/10.1088/0031-9155/27/2/009)) | the share of a newborn manikin's skin exchanging radiation "increased from 0.48 for a foetal posture to 0.76 for a spreadeagle posture"; *h*_r 3.1 to 4.9 and *h*_c 4.0 to 5.4 W/m²K | abstract |
| Elabbassi et al. 2001, *J Appl Physiol* 91:51 ([doi](https://doi.org/10.1152/jappl.2001.91.1.51)); Belghazi et al. 2006, *Med Phys* 33:637 ([doi](https://doi.org/10.1118/1.2163248)) | prone and supine on a mattress lose about the same dry heat | abstracts |
| Hey, Katz & O'Connell 1970 (as cited in §3.9.2) | a naked baby on a mattress touches it with about 10% of its skin | earlier run |
| Konner 2016, "Hunter-gatherer infancy and childhood" ([PDF](https://www.melvinkonner.com/wp-content/uploads/2009/02/Hunter-Gatherer-Childhood-2016.pdf)), quoting Konner 1972 and others | !Kung newborns "are carried in a sling which keeps them upright and pressed against the mother's side"; "No clothing separates the infant's skin from his mother's"; passive contact "about 70 percent in the first months" (with anyone near 90% at 10–20 weeks); every !Kung infant sleeps with its mother; Ache infants in contact over 90% of daylight hours, asleep "in their laps at night"; Aka "skin-to-skin contact most of the day" | first half verbatim |
| Eaton, Shostak & Konner 1988, "Closeness and dependency" ([page](https://www.naturalchild.org/guest/melvin_konner.html)) | young infants in physical contact "for at least 90 percent of the time during the first few months"; Inuit infants "in a hide sling on the mother's naked back", "naked except for their caps"; in 90 preindustrial societies no mother and infant slept in separate rooms | full |
| Hewlett 1992, Aka fathers ([PDF](https://anthro.vancouver.wsu.edu/documents/76/fa-infants_08__h2ftttj.pdf)) | fathers within arm's reach more than half the day; nothing on coverage | three-quarters |
| Bear & Mellor 2017 ([PMC6354629](https://pmc.ncbi.nlm.nih.gov/articles/PMC6354629)); kangaroo-care trials on PubMed (Ludington-Hoe 1994, 2000, 2004; Bauer 1996, 1997; Karlsson 2012; Heimann 2013; Hölzl 2027) | the infant "skin-to-skin and prone on the bare chest", warmer during the care; no share of skin, rooms at 20–28 °C, blankets over the back | abstracts |

Not reached: Museux et al. 2008 and Adams et al. 2000 (the contact area's own sources), Konner 1976 and Tronick, Morelli & Winn 1987 (not on PubMed). PubMed has no study of the area of contact between an infant and a carrier's body, nor of where forager infants lie at night beyond "with the mother".

**Read:** the one stated share for a newborn lying prone on a body-shaped surface is 0.195, from a rigid manikin; a soft body on a soft one conforms at least as closely, so it is a floor. On flat surfaces, 10%. So 12% is in line for a newborn lying beside someone and out of line for one held against a front: moved to 19.5% for a body small enough to lie on another's front (T-055, `DESIGN.md` §3.9.2 item 3). The ethnographies describe carrying pressed against the mother skin to skin, nearly all day and all night, but never a newborn naked in the open on a cold night: slings of hide, mats, fires and huts are around every one of them.

**By script before any run** (`worth.ts village` → `logs/worth-village.txt`, the villages' own nights from 4.6d; hours until death, the mean night and the coldest eighth):

| covered | 3.3 kg newborn | 2.9 kg newborn | baby of half a year |
|---|---|---|---|
| none | dead 3.0, 2.2 h | dead 2.7, 1.8 h | dead both |
| 12% (before) | dead 4.0, 3.0 h | dead 3.3, 2.5 h | lives one of two |
| 19.5% (on its carrier) | dead 4.7, 3.7 h | dead 4.0, 3.0 h | lives both, lowest 26.7 °C |
| 31.5% | dead 6.5, 5.0 h | dead 5.5, 4.3 h | lives both, 30.1 °C |
| 43.5% (the most now) | lives one of two | dead 8.5, 6.5 h | lives both, 34.7 °C |
| 72% | lives both, 37 °C | lives both, 37 °C | lives both, 37 °C |

## 2. Valleys 1091–1098 with and without the rule (read 2026-12-29, 4.6d2-read, D-157)

Sent to GitHub's machines as `compute/heldcover` (at ec5e402); fetched and read by the next run with `analyse.ts` → `logs/analysis.md`. All eight valleys have a site. **Checks:** in all 32 watched runs every choice was recomputed and every act begun was the one drawn (412,487 to 615,414 a run). The raised valleys differ between the arms, as they must once a baby is born (the first birth comes in year 1 in seven valleys and year 2 in one); hashes equal until then was shown on valley 1089 before the run, not here.

**A defect in `analyse.ts`, found while reading and mended:** ages are kept in the model's years, 48 real days each (`config.time.daysPerYear`; days are real, years compressed, `DESIGN.md` §1.1), but the age bins took a year as 365 days. So "under 30 days" held only the first 3.9 real days, "30 days–1" held 3.9 to 48 real days, and the newborns' "median age, hours" was 7.6 times too many. The preregistration's words follow the project's convention (30 days are 30 real days, a year a model year), so the predictions are **scored as the words say**; the bins as first coded are printed beside them and the scores they give are shown. The defect was in the reading only: the runs are untouched.

| `warmth-0`, 8 valleys × 4 years | with the rule (`built`) | without (`off`) |
|---|---|---|
| born / died | 25 / 45 | 30 / 48 |
| births less deaths a village-year | −0.63 (0 valleys at 0 or more) | −0.56 (1) |
| dead of cold | 39 | 40 |
| … under 30 days / 30 days–1 / 1–2.5 / 2.5–15 / 15 and over | 29 / 1 / 2 / 7 / 0 | 32 / 0 / 7 / 1 / 0 |
| … as first coded (under 3.9 days / 3.9 days–1 / …) | 19 / 11 / 2 / 7 / 0 | 23 / 9 / 7 / 1 / 0 |
| newborns (under 30 days) dead of cold: median age | 32 real hours (31.7) | 34 (33.9) |
| … share of skin covered, mean of their last 6 hours | 0.315 (0.327 for those under 3.9 days) | 0.279 (0.264) |
| other deaths | old age 6 | old age 5, heat 2, congenital 1 |
| `whole`: born / died, growth, dead of cold | 28 / 6, +0.69, 0 | 31 / 8, +0.72, 0 |
| the 25 years of raising (warmth given): born / died / people at the end | 268 / 18 / 378 | 264 / 20 / 372 |

### Against the predictions

| # | prediction | as the words say | as first coded | |
|---|---|---|---|---|
| 1 | newborns still die of cold: under 30 days with the rule ≥ 0.8 × without | 29 against 32 (0.91) | 19 against 23 (0.83) | **holds** |
| 2 | older babies gain: 30 days–1 year with the rule ≤ without | 1 against 0 | 11 against 9 | **does not hold** (the words' bin is all but empty) |
| 3 | cold the first cause in both arms, and under-30-days most of the dead of cold in both | cold first in both (39 of 45, 40 of 48); under 30 days 74% and 80% | 49% and 58% | **holds** (held in part as first coded) |
| 4 | growth with the rule within 0.3 of without | −0.63 against −0.56 | same | **holds** |
| 5 | `whole`: no death of cold in either arm | none | same | **holds** |
| 6 | the rule reaches them: newborns' covered share ≥ 0.05 higher | 0.315 against 0.279 (+0.036) | +0.063 | **does not hold** (held as first coded) |

So it went as the script said on the main count: with the source's share, newborns die of cold as they did (29 against 32 in their first 30 days, a median day and a third old), and growth is unchanged. The share reached them less than predicted: a third of their skin covered over their last 6 hours against 0.28, since the rule adds 7.5 points only while one lies on someone's front. Every one of them died with its mother alive and someone against it (none with no contact in its last 6 hours).

### Added after the predictions: how big the dead were (`logs/analysis.md`, last table)

Each death record holds the body's fat and lean, and the age in model years, so the dead can be weighed against the real days they lived:

| age (model years) | real days lived | dead of cold, with / without | kg, median (range) | covered, last 6 h | none against them |
|---|---|---|---|---|---|
| under 30 days | median 1.3 (0.1–30) | 29 / 32 | 2.9–3.0 (2.2–4.4) | 0.28–0.32 | 0 |
| 30 days to 2.5 years | 46–120 | 3 / 7 | 5.3, 7.6 / 6.7 (5.0–8.3) | 0.15–0.20 | 0 |
| 2.5–15 | 121–187 | **7 / 1** | 7.9 / 8.6 (7.2–9.3) | 0.00–0.03 | 5 of 7 / 1 of 1 |

The bodies grow on real days about as real babies do or a little faster (WHO's weight-for-age medians, as remembered and not read here: about 4.5–5 kg at 1.5 months, 6–7 kg at 3–4 months, 7.3–7.9 kg at 6 months), so none of them is small for the days it lived. **What the age in years hides:** E0's rig carries an infant with its mother until it is 2.5 model years old (`E0.carriedUntil`, `experiments/E0-what-holds-people/lib.ts`), which is 120 real days. The eight who died of cold at 2.5–3.9 model years were 4–6-month-sized babies (7–9 kg) set down by the script a day to two months before, and most slept with nobody against them, at 5–9 °C of air. That they are 7 with the rule and 1 without is read as chance between villages raised apart (the rule reaches only a body within 0.5 m of a larger one, and five of the seven had nobody against them). It is a number of the scaffold, not of the sim: the ladder's rungs all carry infants this way.

### Classification (nudge protocol, `GUARDRAILS.md` §4)

- **The share stays the source's** (T-055): it reached the newborns a little and did not save them. It is not moved toward how many live (T4).
- **What a newborn of normal weight still lacks on these nights** is a body that holds its heat better or something over it: (c) in bodies first, its own flexed posture (Wheldon & Rutter 1982: 0.48 of the skin radiating curled up against 0.76 spread out), side item 43, told and not asked (D-034); beyond bodies, a covering, a fire or a shelter, which would be acts in minds: not built and not asked (D-113: the route without an answer goes first).
- **The scaffold sets babies down at 120 real days** (added after; 7 of 39 dead of cold with the rule): recorded as a risk of the ladder (`RISKS.md`), not changed here, since every rung and every earlier ladder carries infants the same way and changing it would part this ladder from all before it. 4.6h, which takes the supports away together, has to say what it does with the script's carrying first.
- **Not a social measure**; nothing is claimed to have emerged.
