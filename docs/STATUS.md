# Status

What a session needs now, and nothing else. **Replace what is out of date; don't add to it, and keep this file under 20 KB** (D-099: it had grown to 184 KB, and every run paid to read it). What was here before 2026-12-23, and what 2026-12-28 replaced, is in `docs/HISTORY.md`, unchanged.

| For | Go to |
|---|---|
| where a thing is in the code | `docs/MAP.md` (grep it) |
| known risks and weak numbers | `docs/RISKS.md` (grep it) |
| what each run did | the last lines of `docs/RUNS.md` |
| judgment calls a Fable session should re-check | `docs/SECOND_LOOK.md` |
| old questions, side work, benchmarks, session log | `docs/HISTORY.md` |

## Where the project is

Phases 0–3 are done (Phase 1 exited with the fire criterion failed, D-037; Phase 3 with viability and three checks failed, D-066, D-068; accepted as known limits). Phases 4 and 5 closed with their emergence checks not met (D-118, D-123). **Nothing social has been shown to emerge, and no population lasts yet; nothing past Phase 5 is built until one does (D-113).** The one thread is that: `ROADMAP.md` 4.6, a village that stands by itself (D-146).

**What there is.** The world has land, water, weather, plants, animals, pathogens, materials and fire; rain stands in hollows and runs in small streams (§2.18), stone left lying sinks into the ground, a keen edge cuts a hide from a carcass (§2.15). Bodies burn food, get hurt, age, mate, bear young and pass on 27 heritable dials; skin and limbs cool apart from the core (§3.9.1), a meal leaves the stomach over about an hour (§3.8). Minds start blank, feel their drives, learn what acts do (more from an act that eased a strong drive, §4.19; hunger's and thirst's pressing levels apart, §4.20), remember places and where they last saw persons (§5.18), set aside hidden causes, bond, copy, give, take, strike, mate, suckle, carry and signal (§6.8). Inborn: a baby sucks at a body it lies against (§5.17); a dry throat takes the water within reach and an empty one the food in sight there (§4.21, 4.4n and 4.4p). **A mind misses the three persons it is closest to, not everyone** (§5.19, 4.4o).

**Where lives stand** (2026-12-28, `main` with 4.4p and T-053):
- **Founders in the wild:** 2,070 of 4,800 alive at day 48 (seeds 1049–1064; 1,693 before T-053, D-151). They die of starvation (987), thirst (767), animals (687, of them 674 by big cats at night), cold (190), poison 51, infection 19, blows 17. Alone (no one within 50 m) in 97% of hours. **Animals** (4.6b, `experiments/P4-animal-deaths/results.md`): wolves took starving women as "small" until T-053 (454 → 2); cats kill as many prey a year as leopards but take founders at 1.4 a head a year, 25 times Taï chimpanzees' rate, because founders have no refuge at night and the world has no prey of a cat's size (side item 40). What was measured before (why they starve, thirst, never meet, bear no young that live) is in `HISTORY.md`, "STATUS as it stood on 2026-12-28".
- **Villages held up by script** (E0's rig): with nobody brought home, 59% are home at night in years 3–5, 39% if everyone is missed as before, 42% if no one is (sixteen villages, D-144). Need met only at home holds people too; danger only kills. **All of it is a crowd at a place, none of it a group** (D-142). Learning by watching shows no effect on lives.
- **Why people hit each other** (4.6c, D-148, `experiments/P4-why-blows/results.md`): exploration. Without the bonus for uncertainty 79% of strikes at persons would not be drawn (founders 94%); 88% are at someone struck minutes before; missing people triples the bonus; a strike is expected to bring nothing bad, and the struck strike back after 2%. Children make 71% of strikes; in `healing-0` single children kill most of the dead. Every death by animals with wolves and cats kept off followed strikes at an aurochs. **What would give a blow a cost** (4.6c2, D-150, `experiments/P4-blow-cost/results.md`, a pilot by script): a reluctance of 0.09 on striking a person takes deaths by blows in `healing-0` from 50 to 6 and growth from −1.22 to +0.25 (higher in 8 of 8 valleys); the struck answering their striker came after 5–16% of strikes, taught no cost and raised strikes; missing people left out of curiosity cut strikes 2.6%.
- **What a body alongside is worth** (4.6d, D-152, by script, `experiments/P4-warmth/results.md`): on the founders' measured nights one body against a sleeping adult saves 183–228 kcal of the night's cold (18–19%) and lowers the shivering part of the cold drive by about 0.12; a baby on its mother (as the script places infants) still falls to 28.5 °C on the coolest night. Who in a village lies by whom, and what minds expect of it, is sent (D-152).
- **What a village still needs from the script:** the ladder (`experiments/P4-ladder/results.md`, D-147), births less deaths a village-year over four years with one support gone, valleys 1001–1008. *Stands:* 0 or more on average and in five valleys of eight.

| support gone | E0's minds (D-142) | now (4.4p) | stands | what they die of |
|---|---|---|---|---|
| none | +0.63 | +0.94 | yes | |
| nobody brought home at dusk | – | +0.84 | **yes** | |
| nobody shown how to eat and drink | half never did | as many people | **yes** | |
| poison | +0.56 | +0.94 | **yes** | |
| food | −1.78 | +0.03 | no, 4 of 8 | hunger, over half of them babies |
| water | −2.84 | −0.09 | no, 4 of 8 | thirst, many of them babies |
| food and water | – | −0.53 | no | both; +0.09 in Q32's pilot |
| safety from animals | −2.19 | −0.50 | no | animals 42 |
| warmth | −1.59 | −0.63 | no | cold 43 |
| healing | −3.63 | **−1.22** | no, the worst | blows 50 of 77 |

## Next action

**First, two results from GitHub's machines** (each about 75 minutes; if one is not back, go on and try again next run): (1) **the ladder sent after 4.6b** (T-053 changed the world, D-151): `node scripts/compute.ts fetch ladder 1`, then `node experiments/P4-ladder/analyse.ts analysis-t053` and replace the table above with its numbers ("now (4.4p)" becomes "now (T-053)"), say in one line what moved; (2) **4.6d's watched villages and kept world** (D-152), as **4.6d-read** on a branch `milestone-4.6d-read`: `node scripts/compute.ts fetch warmth 1`, `node experiments/P4-warmth/analyse.ts`, check every hash against the ladder's (`experiments/P4-ladder/out/`), run `worth.ts` again on the villages' own nights (`logs/analysis.md` §6), and write `experiments/P4-warmth/results.md` §2 with the predictions met or not and the classification **by the reading the preregistration fixed**; a mechanism in minds is asked, not built (D-113). **Then `ROADMAP.md`, 4.6: the first of its steps that is not done and not claimed, in this order: e, f, g, h** (worst hole first; 4.6a, b, c and c2 are done, d is read in 4.6d-read), on a branch `milestone-4.6<letter>`. **If the owner has said yes to Q33's (b)**, build it first as 4.4r (a heritable dial with its alibi and off switch, preregistered on fresh valleys; the pilot's `cost.ts` shows the term; fix its years in the copy, D-150); **if yes to Q32**, 4.4q goes first. Each says what to do and what it ends with. In short: what keeps a villager warm; how milk dries up and comes back; a pilot of going *along*; water out of reach; then all supports away at once.
- **After a merge that changes bodies, minds or the world:** `node scripts/compute.ts send ladder experiments/P4-ladder/run.json` from `main`. No run waits for GitHub: it sends, commits, logs and ends, or takes the next step.
- If every step waits, the fillers below: 40, 39, 36, 30, 32.

A bug, or a number of the world or of bodies out of line with its source, is fixed by the next run without waiting (D-034), logged first, under the next free number. A mechanism in minds or between agents becomes a question for the owner only when no route without an answer serves (D-113); it is piloted by script and asked once, with whatever else waits, so that one word answers it.

**Runs:** 41 in the week ending Wednesday 2026-12-30 at 7:59 pm US Central (31 done by 2026-12-29; D-125, D-136), then 20 a week (D-110), **and from Thursday 2026-12-31 to Sunday 2027-01-03 at most 5 a day**, so that the work lasts the week he asked for (D-146). Count them in `RUNS.md`. The hourly wake-up is on again since 2026-12-28.

**Baselines.** Founders on `main`: arm N of `experiments/P4-animal-deaths/logs/analysis.md` (seeds 1049–1064, throws 0–2; `count.ts` reads deaths by animals too). Villages: `experiments/P4-ladder/` (valleys 1001–1008) and `experiments/P4-closest/logs/analysis.md` (1033–1048). Older ones, each with its own ablation arm, are listed in `HISTORY.md`. Seeds used so far: 1–138, 901, 1001–1064; take fresh ones above them for a preregistered run.

**Standing facts.** Founders' runs take the Hadza's temperatures (`LAKE_EYASI_TEMPERATURE`, D-068), 100 founders, 48 days: about 15 s a run. Side work goes on a branch `side-<what>`, claimed like a milestone's. **Luck (D-126):** throw the dice again (`rethrow`, in `swallow.ts`): 16 seeds × 3 throws an arm tell about 100 of 4,800 apart.

**Blocked on:** nothing.

## Decisions needed from the owner

Nothing blocks: runs go on with 4.6d-read and 4.6e while these wait. **Q32 and Q33 are asked together: "yes to both" answers both** (Q32 yes; Q33 (b) at 0.09). Open besides: Q8 and Q1 (`HISTORY.md` has every question and answer).

| # | Question | Needed by |
|---|---|---|
| **Q32** | Babies suckle at whomever they lie against and starve while their mothers' milk dries up. Draw a baby only to someone who makes milk, as real newborns are drawn by the smell of a nursing breast? By script it lets villages feed and water themselves (D-146). A change to minds, with its own off switch. *Recommended:* yes. | Before any village can do without the script's food and water |
| **Q33** | People strike each other because a blow costs the striker nothing and a mind keeps trying whatever it is unsure of (D-148). Piloted by script in all eight valleys without the script's healing (D-150, `experiments/P4-blow-cost/results.md`): **(b) an inborn reluctance to strike a person**, at 0.09, takes deaths by blows from 50 to 6 and growth from −1.22 to +0.25 a village-year (higher in all 8 valleys; at half that strength, +0.06 but only 4 valleys of 8); (a) the struck answering their striker (as animals do when hurt) struck back after 5–16% of strikes, taught no cost and raised strikes; (c) missing people no longer raising curiosity cut strikes 3%. (b) would be a heritable dial evolution can turn to 0, with its own off switch; its alibi (animals hold back from wounding their own kind) is the weakest of the three and it is the closest to building in the outcome. *Recommended, by the rule fixed before the runs:* (b) at 0.09. "None" is an answer too: villages keep the script's healing. | Before villages can do without the script's healing |
| Q8 | Does the page still keep up on his phone at "1 year per second" now that it has animals and people? | Whenever |
| Q1 | A player's role, if watching turns out not to be enough (D-011). | Phase 9 |

Q7 (his Windows PC for long batches) is not needed while GitHub's machines do them (D-140).

## Work while a question waits

Take the first that doesn't depend on the answer (D-065); delete it from here when it is done (`RUNS.md` and `DECISIONS.md` keep the record). Add what a step leaves behind. (24, 31 and 37 are steps of 4.6; their old texts are in `HISTORY.md`.)

- **40. Prey of a big cat's size** [F] (D-151): a cat here has hares (2.5 kg) and deer (90 kg); leopards live on 10–40 kg prey (duikers, impala, bushbuck, monkeys; Hayward et al. 2006, preferred 25 kg) at tens a km², and persons (34–51 kg) are the nearest thing to it this world has. A missing mechanism in the world (a prey kind), told and not asked (D-034): `DESIGN.md` §2.13 first, its mass, density, group size, food and breeding read at sources (and what wolves take of it), never set by how many persons live; founders with and without on fresh seeds, then the ladder.
- **39. How much blunt energy kills a small body?** [O] (D-148): blows kill children, babies and sleepers in `healing-0`; 8 J a kg of landed energy past 21 J kills (`DESIGN.md` §5.8.4), an estimate borrowed from animals (§2.17). Read it at a source (paediatric and forensic blunt head and body injury; impact energies of falls and blows by body mass); a number of bodies, mended without waiting if out of line (D-034).
- **36. How does watching teach?** [F] (D-142): villages raised with and without it live alike. In those villages and among founders: how many watches taught anything, what, whether the watcher knew it already, and whether it ever moved a choice. A measurement; read §5.11 first.
- **30. A long run's health** [O] (D-125; before Phase 7; the stone chips are done, D-138): 500 founders in the kept world for 240 days: time an agent-tick and memory by month, what grows without end (objects struck, records of the dead), save and load midway to the same hash, Node and Bun alike. Fix only what is a bug or bit-identical and faster.
- **32. D5 on the well-kept world** [F] (D-129): KH's floor, seeds 11–26 and fresh ones, 96 days, S against `signals: false` and `coining: false`, D5 as 5.5 preregistered it (its minimum of 20 pairs on 16 seeds; say first whether more seeds or days are needed to reach it). A present result is a claim, held for the owner (`CLAUDE.md`). Experiment only.
- **6. A death record in the state** [O], only when an analysis needs it (none has: scripts read deaths at the death door): one record per death (id, tick, cause, age, place), never read by bodies.

## Risks that bear on the work in hand

The rest are in `docs/RISKS.md`.

- **Any act that brings next to nothing is tried for good** (D-148): the bonus for uncertainty (about 0.09 in villages) is seven to nine choosing temperatures, a key's uncertainty falls slowly when context keys share its lessons and regrows within days, and the unmet need multiplies it. Read any frequent act's value apart before taking it for a preference.

- **Arms drift apart** (D-120, D-122, D-124): signals cost 5.2's founders 17.5% at day 48, but today's founders 5.0%, reversed on seeds 19–26 (p 0.51), with no route in intake or budgets; arms part on day 1, so a gap of about 15 of 140 on 8 seeds is within drift. Measure signals against N and the same branch's baseline (`experiments/P5-transmission/logs/analysis.md`).
- **Too few messages, and none about absent places** (D-121–D-123): about 150 messages taken in and no token shared in 16 seeds' first 48 days; no message names a place the listener is not in; D5 and recruiting not testable (5.5). Not tuned toward contact (T4). No person kills large prey or lights a fire (D-123). The meaning rule was corrected in 5.3 (T-045), listed for a Fable look.
- **Newborns die of cold on their first night** (D-115): every scripted birth is in daylight about 0.7 days in, so newborns' runs now end mostly on day 0–1; read blows, thirst and mothers' choices with that in mind, and compare newborns' runs with 4.4k's `logs/analysis.md`, not 4.4i's.
- **Scripted births start mothers short of energy** (D-114, D-130): the rearing script's fetal catch-up takes about 9,000 kcal from a mother at once; its 2 kg of water is not why mothers die of thirst (given back, as many die).
- **Arms differ by chance about as much as a small mechanism moves them** (D-107, `RISKS.md`): read link-level measures (eaten ÷ spent, deaths by cause) beside the count alive.
- **Tuning toward survival.** 4.4h, 4.4i and 4.4k are where a nudge is likeliest: "make them live" is an outcome. They measure. Only the nudge protocol (`GUARDRAILS.md` §4) moves anything after them: a number goes toward its source, never toward survival, and a missing mechanism in minds is the owner's (D-106, D-110).
- **Runs are slow** (D-072, D-074): about 19–21 µs per agent-tick at 500 founders. 7.0's port waits until the mind stops changing (D-085).
- **Earlier experiment scripts may not run unchanged** (since 4.1, perception declares columns on agents): copy and fix, leave the archived one.
- **Claude can't watch.** The owner can, on the page; ask him what looks odd.

## Ideas parked (not in scope until a phase claims them)

- A patchier woodland (closed groves that stay damp and calm, open glades between), for when the plants are next revisited; it would also bound fire on the open plains (D-037).
- Conquest for territory and self-sacrifice for the group (needs a higher language floor).
- Writing emerging from marks on objects ("learning from books").
- Containers (hide + fiber), which would change storage dynamics.
- LLM narration of detected events in the viewer, display-only (`GUARDRAILS.md` T12).
- God mode (`DESIGN.md` §10), if the owner wants it.
- Running the decide phase of a tick in parallel (`DESIGN.md` §1.6 leaves room for it).
- A guardrail that scans commit messages for "encourage", "boost", and similar words (`GUARDRAILS.md` §6).
