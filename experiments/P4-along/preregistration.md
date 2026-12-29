# 4.6f: what would make people go *along*? — preregistration

Written 2026-12-29 (about 5 am US Central), before any run of `village.ts` on the valleys below. Smoke tests ran first on seed 7 (a village of 16 founders raised 1 year, each future 1 year), to see that the script runs and recomputes the built drive exactly. **What they showed changed the design before this was final, and is stated here:** every look matched the ledger's built value (0 differences in 152,390 looks of the `along` and `reach` futures); and the three closest were almost never named at a distance. Over the three `along` futures (77,066 looks), the closest persons at looks were 46,348 within 0.9 m (lying or carried against), 1,464 at 0.9–10 m, 1,960 at 10–61 m, **75 at 61–150 m**, and 177,053 out of sight (the `reach` futures alike: 61,362; 2,157; 2,491; 0; 153,987). A person is told apart up to 150 m only in full light on open ground (§4.8); in the valleys' cover and at night much less. So `along` raised the drive at 62 of about 77,000 looks, and `reach` at 3–5%. The arm `soon` was added for that reason (below), and smoke-tested too: it raised the drive at 1–2% of looks, because a closest person out of sight has mostly been gone an hour or more already. A pilot by script (`ROADMAP.md` 4.6f, D-142): **nothing in `src/` changes, and nothing here is built.**

## Why

Missing someone starts an hour after they are out of sight (§5.12.4) and is felt only for the three one is closest to (§5.19). A closest person in sight, however far off, is not missed at all. So a mind can learn to go back to where someone was, never to keep up with someone walking away: in every village so far, people are a crowd at a place, not a group (E0, D-142; 4.4o, D-144: company beyond what sharing a place brings −0.000).

## What was read first

- **Anderson, J. W. (1972), "Attachment behaviour out of doors"**, in N. Blurton Jones (ed.), *Ethological studies of child behaviour*, ch. 8, pp. 199–215 (read through a reprint at psychology.psy.sunysb.edu, the first four fifths verbatim): 35 children "estimated to range from 15 to 30 months", mothers seated in London parks, about 15 minutes each. "The infants seemed to establish their own boundaries and with the exceptions noted below kept within a distance of approximately 200 feet from the mother without being recalled"; 24 of 35 "were never far enough away to warrant retrieval", 3 "were brought back when they wandered too far or remained out of their mother's sight". "Close to" means "some 3 feet ... a spot at which he could be reached by the mother without her leaving her position." **Against following:** "If the mother moved off unexpectedly, following did not occur among field cases whose ages at the time of observation went up to about 22 months": of 17, 12 froze, 2 approached briefly and stopped, 2 retreated, 1 played on. Mothers called 16 of 26 times; 2 children came.
- **Rheingold & Eckerman (1970), "The infant separates himself from his mother"**, *Science* 168: 78–83 ([doi](https://doi.org/10.1126/science.168.3927.78)): found through PubMed, no abstract there, not read. Its numbers are not used.
- Bowlby's proximity-keeping and lambs' distances from ewes (named in the roadmap) were not found at a source this run: nothing from them is used.

So one source states a distance: about **61 m (200 ft)**, the boundary toddlers kept from a seated mother, beyond which (or out of sight) a mother went to fetch them; and **0.9 m (3 ft)**, within her reach. It is about the young and their mothers; nothing read gives a distance for adults or mates.

## What the script does (`village.ts`)

For each of the three persons one is closest to (§5.19.1, unchanged), while the look names them (within 150 m, `PERCEPTION.individualM`), absence is felt by distance: 0 within `from`, 1 at `to`, linear between. Where they were last named is held, so losing sight of them never eases it: out of sight, absence is the larger of the built hour's ramp and the value held. Bonds, sensitivity (E0's 0.46 for everyone), distress seen and the combination (§5.12.4) are as built. The script recomputes the built value at every look and counts any difference (there must be none), then puts the arm's value into the drive and the channel, as E0's `loving` does.

**Arms.** `built` (the simulation's own mind); **`along`: from 61 m to 150 m** (the source's boundary, whole at the farthest a person is told apart); **`reach`: from 0.9 m to 61 m** (whole at the source's boundary). The two bracket how the one number can be read. **`soon`**: distance as built, but a closest person out of sight is missed whole at the first look that does not name them, not over an hour: Anderson's mothers fetched a child that "remained out of their mother's sight", and §5.12.4's hour is an estimate set beside "infants protest within minutes" (Ainsworth's separations last 3 minutes). Since sight of a person ends well inside 61 m in these valleys, `soon` is the nearest the script can come to the source's boundary as these minds see.

## Valleys and futures

Fresh valleys **1123–1130** (the roadmap named 1017–1024, but E0 raised and read those under older code, and STATUS takes fresh seeds above 1122 for a preregistered run). Each is raised 25 years by E0's script with the simulation's own mind (`RAISING` with `love: 'built'`, as the ladder and 4.6e raise them; brought home every night for five years, then three nights in four; nobody shown more than the first drinks and meals), saved, and copied into:

- `home-<arm>`: food and water felt, met only at home; nobody brought home; 5 years.
- `none-<arm>`: food and water not felt; nobody brought home; 5 years.
- `wells-<arm>`: home dry, eight oases 1 km off (E0's part 4); 1 year.
- `wells-strangers`: as `wells-built`, everyone a stranger to everyone each morning.

for each arm of `built`, `along`, `reach`, `soon`: 13 futures a valley, measured by E0's own watcher (`watch.ts`). On GitHub's machines (`run-villages.json`), read by the next run as 4.6f-read.

## Predictions

Years 3 to 5 of the 5-year futures, averaged over the two needs as 4.4o did; sign-flip tests over the 8 valleys (two-sided; the smallest p possible is 0.0078).

- **A1 (test 5's measure).** Company beyond chance (waking hours within 50 m of someone, less the same with others' tracks shifted 1–3 days): **`along` − `built` within ±0.01** (it all but never acts); **`reach` − `built` and `soon` − `built` each between +0.01 and +0.05, higher in at least 6 of 8 valleys, p ≤ 0.05.**
- **A2 (test 12's measure).** In the wells futures, the share of pairs who reach the same well within 30 minutes of each other: **higher with `soon` than with `built` in at least 6 of 8 valleys, p ≤ 0.05**, and with `reach` in at least 5 of 8; `along` within 0.01 of `built`; `built` within 0.01 of `wells-strangers` (as in E0, +0.003).
- **A3.** At home at night: every arm within ±0.05 of `built`.
- **A4 (what love costs when home runs dry).** Alive at the end of the wells year: every arm within ±10% of `built`, summed over valleys.
- **A5 (the instrument).** No look in any arm's future differs from the ledger's built value. The arm raises the drive at under 1% of looks in `home-along`, 2–10% in `home-reach`, and 1–5% in `home-soon` (a raised village has children and more people than the smoke tests' founders, so these are predicted anew, near what the smoke showed).

## What each answer leads to

If A1 and A2 both hold for `reach` or `soon`, the result is written as a question to the owner with its numbers, and with the data for and against (Anderson's boundary for, his non-following toddlers against; nothing for adults), since D-153 asks concrete data that an inborn pull occurs before one is asked. saying which reading it needs. If neither, the pilot is classified (d) for this mechanism: distance felt in sight does not make people go along, and the result says which link (whether walks toward the closest are chosen when they draw away, and whether those walks are learned to ease it) is where it stops. Nothing is tuned on these results, and nothing is built either way.
