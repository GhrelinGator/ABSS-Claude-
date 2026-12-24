# Side work 25: what would keep a newborn warm through a night in the open (2026-12-24, D-116, T-044)

A measurement. **Nothing in `src/` changed**, and nothing social is claimed: every covering below is put on the newborn by script, in the experiment only. Predictions and the rule for choosing the rearing arms in `preregistration.md`, written before any run.

**Code.** `cover.ts`: 4.4k's scripted newborn girls (3.3 and 2.9 kg, 14% fat, asleep) in the real `body.heat` and `body.metabolism`, 18:00 to 07:00, through the founders' four measured nights (side work 21's hour-by-hour means at living founders, seeds 11–14: air falling from 24–29 °C at 18:00 to 14–20 °C before dawn, wind at the body 0.8–3.0 m/s) and 4.4k's constant night (`logs/cover.txt`). `newborns.ts`: 4.4i's rearing script, copied, with a covering put on each living newborn by script after `body.exposure` (the `water` arm's carrying, feeding and mother's water topped up; seeds 11–18, 394 scripted births an arm; `logs/runs.log`, pooled by `analyse.ts` into `logs/analysis.md`). The `water` arm with no covering reproduced 4.4k's line for line (6 of 394 alive at 24 days).

## What was read

| source | what it says | read |
|---|---|---|
| Filingeri et al. 2020, Physiol Rep ([PMC7202982](https://pmc.ncbi.nlm.nih.gov/articles/PMC7202982)) | babies of about 7 months carried in a sling at 23 °C: the abdomen and arm were "the only ones in direct contact with the mother"; the sling gives "three additional layers over the babies' back"; mean skin up 0.7 °C in 15 minutes, tympanic unchanged | two-thirds of the full text |
| Chiu, Anderson & Burkhammer 2005, Birth 32:2 ([PDF](https://acp.it/assets/media/Skin_to_skin-2005.pdf)) | in skin-to-skin care "if the ambient temperature is cool, a blanket can be placed across the infant's back, never between the infant and mother"; a small nappy "to maximize the ventral area available for skin-to-skin contact"; temporal-artery temperatures 36.5–37.6 °C; room temperature not given | full text |
| Canadian Paediatric Society 2024 ([page](https://cps.ca/en/documents/position/skin-to-skin-care)) | "placed prone on the birthing parent's bare abdomen or chest"; "Cover the infant to shoulder or neck level with a blanket" and a hat | full text |
| Baddock et al. 2004, Arch Dis Child 89:1111 ([PMC1719737](https://pmc.ncbi.nlm.nih.gov/articles/PMC1719737)) | bed-sharing against cot at home, 5–27 weeks: rectal 36.79 against 36.75 °C two hours after sleep onset; shin 35.43 against 34.60 | abstract |
| Bach & Libert 2022, Front Pediatr ([PMC9051231](https://pmc.ncbi.nlm.nih.gov/articles/PMC9051231)) | infants' bedding insulation in tog and clo (2.7 tog, 1.74 clo among sudden infant deaths; more than 10 tog when heavily wrapped); the head "accounting for over 25% of the body's surface area" | first 40% verbatim |
| Kang & Tamura 2001, J Human-Environment System 5:25 ([abstract](https://www.jstage.jst.go.jp/article/jhes/5/1/5_25/_article/-char/en)) | a two-year-old manikin's garments covering about 10, 30, 65 and 83% of its surface | abstract |
| Kuklane et al. 2003 ([abstract](https://lup.lub.lu.se/search/publication/b2dd568d-9c6a-41e7-a247-1298f41674cd)) | baby and adult manikins: "No significant differences in heat transfer from manikins depending on body size" | abstract |
| Kenaley et al. 2020 ([PMC7223435](https://pmc.ncbi.nlm.nih.gov/articles/PMC7223435)), Boundy et al. 2016 ([PMC4702019](https://pmc.ncbi.nlm.nih.gov/articles/PMC4702019)), a kangaroo-care review ([PMC5683265](https://pmc.ncbi.nlm.nih.gov/articles/PMC5683265)) | positions and outcomes of kangaroo care (less hypothermia, slightly higher temperatures); no share of skin, no room temperature | full texts, part |

Not reached: Delanaud et al. 2023's HAL copy (refused), Mosko et al. 1994 beyond its abstract, Fanfoni & Dobson 2015's tables (a simulation in a room at 20 °C, not of contact). **Again no source read states what share of a held or carried infant's skin is against its carrier**: they describe the front of the trunk and an arm against the carrier, and the back covered by a blanket or sling. So `EXPOSURE.contactShare` stays 12% (D-034: changed only with a source).

## Scripted newborns on the founders' nights (`logs/cover.txt`)

Lowest core over the 13 hours (°C; † dead of cold, hour from 18:00), the four founders' nights, for the 2.9 kg newborn (the 3.3 kg needs a little less in every case):

| what covers it | seed 11 | 12 | 13 | 14 | holds 35 °C on all four |
|---|---|---|---|---|---|
| 12% against its carrier (as now) | †6.3 h | 28.2 | †7.0 h | †4.5 h | no |
| 36% | 27.1 | 32.1 | 27.9 | †7.7 h | no |
| 60% | 34.4 | 37.0 | 35.4 | 32.2 | no |
| **72%** | 37.0 | 37.0 | 37.0 | 37.0 | **yes** |
| a hide of 1 kg (0.8 clo) | 33.0 | 36.9 | 33.7 | 30.6 | no |
| **a hide of 2 kg (1.6 clo)** | 37.0 | 37.0 | 37.0 | 37.0 | **yes** (3 kg too) |
| a fire of 20 kW at 1.5 m | 27.0 | 32.2 | 27.9 | †7.2 h | no |
| a fire of 20 kW at 1 m | 31.1 | 37.0 | 32.2 | 28.9 | no |
| an overhang (wind × 0.5, 60% of the sky hidden) | †8.3 h | 30.0 | 26.3 | †6.2 h | no |
| a cave (wind × 0.05, the sky hidden) | 28.7 | 31.9 | 29.4 | 26.4 | no |
| lying down (wind × 0.5) | †7.5 h | 29.4 | †8.3 h | †5.3 h | no |
| a hide of 1 kg and 36% against its carrier | 37.0 | 37.0 | 37.0 | 36.7 | yes (not by the rule: a combination) |
| a cave and 36% | 33.7 | 36.5 | 34.3 | 31.5 | no (the 3.3 kg: 3 of 4) |

Against the predictions: contact alone needed 72% (predicted about 55–60% for a typical night: 60% holds the mild nights only); at 36% the newborn lives the 13 hours on three of the four nights, severely cold (core 27–32 °C), where it was predicted to die (**missed**); a 2 kg hide holds every night and 0.5 kg none (**met**); 1 kg about holds a typical night (the 3.3 kg holds two of the four nights, the 2.9 kg one: **partly**); a fire at 1.5 m does not, and 20 kW at 1 m holds only the mildest night (**met**); an overhang, a cave alone and lying down hold none (**met**); a cave with 36% about holds (the 3.3 kg on three nights, the 2.9 kg on one: **partly**); the lighter newborn needs more in every case (**met**). A fire's heat reaches a quarter of the skin, so at 1.5 m it raises the operative temperature by 0.8–3.3 °C; the wind is the larger loss, and nothing that leaves the newborn's skin open to it holds.

## In the rearing script (`logs/analysis.md`, seeds 11–18, 394 scripted births an arm)

By the preregistered rule, the two arms are 72% contact while carried and a 2 kg hide, 18:00 to 07:00. Three more were added after the first results and are marked: the combination, and the hide kept on until 10:00 or all day (the first results showed the night-only hide's cold deaths all at 07:00–09:00, just after the script takes it off).

| | water (no cover) | contact 72% | hide 2 kg | hide 1 kg + 36%* | hide 2 kg, 18–10 h* | hide 2 kg, all day* |
|---|---|---|---|---|---|---|
| **alive at 24 days** | **6** | **84** | **115** | **109** | **151** | **92** |
| days lived, median | 0.3 | 10.2 | 9.0 | 9.2 | 19.3 | 10.7 |
| deaths of cold (when) | 352 (19:00–03:00) | 182 (half 07–08 h; 41% not carried) | 99 (07–09 h) | 108 (07–09 h) | 16 | 3 |
| deaths of heat (when) | 0 | 4 | 24 (19–23 h) | 6 | 28 (18–21 h, 9 h) | **79 (mostly 12–15 h)** |
| blows | 31 | 108 | 109 | 114 | **129** | **143** |
| dehydration (mostly alone, the mother dead) | 2 | 5 | 30 | 28 | 46 | 63 |
| animals | 3 | 10 | 15 | 26 | 23 | 14 |
| mothers dead within 26 days of delivering; of starvation | 143; 37 | 226; 141 | 209; 118 | 215; 128 | 239; **157** | 214; 126 |

\* added after the first results, not by the preregistered rule.

- **Warmth is the first broken link, and a covering of the size the world allows fixes most of it.** A 2 kg hide wrapped round the newborn from evening to mid-morning takes deaths of cold from 352 to 16 and those alive at 24 days from 6 to 151 of 394 (all eight seeds 14–24).
- **A fixed covering kills at the other end.** The same hide left on through the day kills 79 by heat at midday; on at night only, 24 on warm evenings (the founders' 18:00 is 24–29 °C). Taken off at 07:00 on a cold morning (seeds 14–18), it leaves 99 to die of cold by 09:00. What would keep a newborn in range is a covering that changes with the air; a newborn cannot change its own, and who would change it is in minds (not built).
- **Kept warm, newborns die next of their mothers' blows** (129–143 of 394; mothers began 1,751–1,935 strikes on the newborns in their arms) **and of their mothers' deaths**: 209–239 of 394 mothers die within 26 days of delivering, most of starvation (118–157, a median 19–20 days after delivering): a nursing, carrying mother spends about 2,900–3,200 kcal a day and takes in 380–850. Their newborns, left alone, die of thirst (30–63) and animals. These are items 24 (blows) and 4.4e's intake, unchanged here.

## What exists in the world

**No hide ever comes into being in a run.** Hides are a material (§2.15: 0.8 clo a kg held, shed rain, rot) and the heat physics reads them, but nothing makes one: "cutting hides from carcasses" is in §2.15's "Not in this version" (no act or process spawns a hide object). So the one covering of the size that works is absent from the founders' world, and `STATUS.md`'s "hides, fire and shelter exist in the world" was half wrong. Fire (lightning, sparks, friction, burning sticks) and rock shelters do exist; neither alone keeps a newborn warm at 1.5 m or under an overhang.

**Side item 26** (added): hides from carcasses, a mechanism in the world (§2.15 anticipated it: "or (later) when a body cuts something from a carcass"), told, not asked (D-034): what a carcass's skin is as a material when cut with an edge (mass by species, read at the source), as meat already is. Whether anyone cuts one, holds it or wraps anything in it is in minds and stays unbuilt.

## Reading

Nothing in the body or the world is shown out of line with a source; the covered share stays 12% for want of one (named again in `RISKS.md`). A newborn with measured warmth, naked in the founders' open nights, needs either most of its skin against a carrier (72%, about five times the front of its trunk) or about 2 kg of hide round it, and then a covering taken off by day. The world has no hides. With warmth given by script, the next broken links are mothers' blows and mothers' own starvation while nursing, both already in line (items 24 and 4.4e's).
