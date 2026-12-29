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

## 2. Valleys 1091–1098 with and without the rule

Sent to GitHub's machines as `compute/heldcover`; read by the next run (`node scripts/compute.ts fetch heldcover`, then `node experiments/P4-held-cover/analyse.ts > experiments/P4-held-cover/logs/analysis.md`), against the predictions.
