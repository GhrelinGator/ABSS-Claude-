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

**What there is.** The world has land, water, weather, plants, animals, pathogens, materials and fire; rain stands in hollows and runs in small streams (§2.18), stone left lying sinks into the ground, a keen edge cuts a hide from a carcass (§2.15). Bodies burn food, get hurt, age, mate, bear young and pass on 27 heritable dials; skin and limbs cool apart from the core (§3.9.1), a meal leaves the stomach over about an hour (§3.8). Minds start blank, feel their drives, learn what acts do (more from an act that eased a strong drive, §4.19; hunger's and thirst's pressing levels apart, §4.20), remember places and where they last saw persons (§5.18), set aside hidden causes, bond, copy, give, take, strike, mate, suckle, carry and signal (§6.8). A child is as strong as measured grip says for its age, far weaker than its size alone would make it (§3.12 item 4, T-054). A body small enough to lie on another's front has a fifth of its skin against it (19.5%, a source's; others 12%: §3.9.2, T-055). **Milk that has stopped comes back after about ten days of being suckled, in a body that has delivered** (§3.13.5, T-056, 4.6e; before, it never came back). Inborn: a baby sucks at a body it lies against (§5.17); a dry throat takes the water within reach and an empty one the food in sight there (§4.21, 4.4n and 4.4p). **A mind misses the three persons it is closest to, not everyone** (§5.19, 4.4o).

**Where lives stand** (2026-12-29, `main` with 4.4p and T-053–T-056):
- **Founders in the wild:** 2,070 of 4,800 alive at day 48 (seeds 1049–1064; 1,693 before T-053, D-151); on seeds 1073–1088 2,308 with children's strength as measured (T-054) against 2,330 without (D-155). They die of starvation (987), thirst (767), animals (687, of them 674 by big cats at night), cold (190), poison 51, infection 19, blows 17. Alone (no one within 50 m) in 97% of hours. **Animals** (4.6b, `experiments/P4-animal-deaths/results.md`): wolves took starving women as "small" until T-053 (454 → 2); cats kill as many prey a year as leopards but take founders at 1.4 a head a year, 25 times Taï chimpanzees' rate, because founders have no refuge at night and the world has no prey of a cat's size (side item 40).
- **Villages held up by script** (E0's rig): with nobody brought home, 59% are home at night in years 3–5, 39% if everyone is missed as before, 42% if no one is (sixteen villages, D-144). Need met only at home holds people too; danger only kills. **All of it is a crowd at a place, none of it a group** (D-142). Learning by watching shows no effect on lives. **Missing the closest by distance in sight, or at once out of sight, does not make people go along** (4.6f, D-161, `experiments/P4-along/results.md`, a pilot by script, (d)): company beyond chance and leaving together for a well unmoved in every arm; the closest are touching or out of sight at 94–98% of looks.
- **Why people hit each other** (4.6c, D-148, `experiments/P4-why-blows/results.md`): exploration. Without the bonus for uncertainty 79% of strikes at persons would not be drawn (founders 94%); 88% are at someone struck minutes before; missing people triples the bonus; the struck strike back after 2%; children make 71% of strikes. Children's strength follows measured grip since T-054 (D-155); what kills a small body stays an estimate. **What would give a blow a cost** (4.6c2, D-150, `experiments/P4-blow-cost/results.md`, a pilot by script): a reluctance of 0.09 on striking a person takes deaths by blows in `healing-0` from 50 to 6 and growth from −1.22 to +0.25 (higher in 8 of 8 valleys); the struck answering their striker came after 5–16% of strikes, taught no cost and raised strikes; missing people left out of curiosity cut strikes 2.6%.
- **What keeps a villager warm** (4.6d, 4.6d2, D-152–D-157, `experiments/P4-warmth/results.md`, `experiments/P4-held-cover/results.md`): company, and minds know it. Grown villagers lie against someone in 77–81% of night ticks; one body lowers a sleeper's cold drive by 0.087. Nobody grown dies of cold; the dead are newborns a median 1.3 real days old on their mothers, and the source's 19.5% (T-055) saves none (29 against 32). **E0's script sets infants down at 2.5 model years, 120 real days** (`E0.carriedUntil`): 8 of 79 dead of cold were babies just set down (`RISKS.md`). Founders alone die of cold for want of company.
- **Milk** (4.6e, T-056, D-158, `experiments/P4-milk-back/`): babies suckle much of the day at whoever they lie against, and their mothers' milk falls for want of taking. Once stopped it now comes back to suckling in about 10 days, as relactation cohorts measured (4.6e-read, D-159): founders never relactate (their babies die first); in villages 138 breasts started again in eight raisings and two thirds reached 0.1 kg a day, on the rungs nearly all primed by other women's babies, **and they save none**: under-5 deaths a birth 0.63 against 0.60 on the food and water rungs. 38 of those 124 dead babies died 3–10 weeks after E0's script set them down at 120 real days (side item 44).
- **What a village still needs from the script:** the ladder (`experiments/P4-ladder/results.md`, D-147; again after T-053–T-056, `logs/analysis-t056.md`), births less deaths a village-year over four years with one support gone, valleys 1001–1008. *Stands:* 0 or more on average and in five valleys of eight. Each change to bodies changes the raising; one throw a valley tells rungs about 0.5 apart. Blows on persons (3,300–5,500 a village-year) kill only where the script stops holding bleeding back. Warmth, healing and safety have not stood on any of three throws.

| support gone | E0's minds (D-142) | after T-055 | now (T-056) | stands | what they die of (now) |
|---|---|---|---|---|---|
| none | +0.63 | +1.00 | +1.06 | yes | |
| nobody brought home at dusk | – | +0.91 | +1.13 | **yes** | |
| nobody shown how to eat and drink | half never did | as many | as many | **yes** | |
| poison | +0.56 | +0.97 | +1.06 | **yes** | |
| food | −1.78 | +0.06 | +0.34 | **yes, 5 of 8** | hunger 21 |
| water | −2.84 | +0.06 | +0.03 | no, 4 of 8 (by one valley) | thirst 32 |
| food and water | – | −0.22 | +0.03 | no, 4 of 8 | thirst 19, hunger 13 |
| safety from animals | −2.19 | −0.94 | −0.81 | no, 4 of 8 | animals 58 (half the support: +0.38, 7 of 8, animals 24; third throw near +0.4) |
| warmth | −1.59 | −0.38 | −0.31 | no, 3 of 8 | cold 44, nearly all newborns on their mothers |
| healing | −3.63 | −0.66 | −0.13 | no, 4 of 8 | blows 18, animals 16, infection 7 |

## Next action

**`ROADMAP.md`, 4.6: the first of its steps that is not done and not claimed, in this order: g, h** (4.6a–f are done; f read in 4.6f-read, D-161, (d)). **4.6g [F], water out of reach**, is next: repeat `experiments/P4-finding-water/lastdays.ts` on fresh seeds (above 1130) on `main`, with how far water, reeds and green ground can be seen (§4.8) against sources, what a sip in passing teaches, and who goes back after a deep drink; weigh that founders are adults dropped into dry country while a village's children drink at home before building anything for founders alone. **Build neither Q32's mechanism nor Q33's** (D-153: the owner wants concrete data that an inborn behaviour occurs); if he has said yes to Q34, 4.4q goes first. Then 4.6h, all supports away at once.
- **After a merge that changes bodies, minds or the world:** `node scripts/compute.ts send ladder experiments/P4-ladder/run.json` from `main`, unless a ladder is still running (then the next run sends it after reading that one). No run waits for GitHub: it sends, commits, logs and ends, or takes the next step.
- If every step waits, the fillers below: 44, 43, 40, 41, 36, 30, 32, 42, 45 (44, the script's carrying age, is a third of the food and water rungs' dead babies; 43, a newborn's posture, is the next link of the warmth rung).

A bug, or a number of the world or of bodies out of line with its source, is fixed by the next run without waiting (D-034), logged first, under the next free number. A mechanism in minds or between agents becomes a question for the owner only when no route without an answer serves (D-113); it is piloted by script and asked once, with whatever else waits, so that one word answers it.

**Runs:** 41 in the week ending Wednesday 2026-12-30 at 7:59 pm US Central (39 done by 2026-12-29 05:11; D-125, D-136), then 20 a week (D-110), **and from Thursday 2026-12-31 to Sunday 2027-01-03 at most 5 a day**, so that the work lasts the week he asked for (D-146). Count them in `RUNS.md`. The hourly wake-up is on again since 2026-12-28.

**Baselines.** Founders on `main`: arm N of `experiments/P4-child-strength/logs/analysis.md` (seeds 1073–1088, throws 0–2, run with `experiments/P4-animal-deaths/count.ts`, which reads deaths by animals too). Villages: `experiments/P4-ladder/` (valleys 1001–1008) and `experiments/P4-closest/logs/analysis.md` (1033–1048). Older ones, each with its own ablation arm, are listed in `HISTORY.md`. Seeds used so far: 1–138, 901, 1001–1130; take fresh ones above them for a preregistered run.

**Standing facts.** Founders' runs take the Hadza's temperatures (`LAKE_EYASI_TEMPERATURE`, D-068), 100 founders, 48 days: about 15 s a run. Side work goes on a branch `side-<what>`, claimed like a milestone's. **Luck (D-126):** throw the dice again (`rethrow`, in `swallow.ts`): 16 seeds × 3 throws an arm tell about 100 of 4,800 apart.

**Blocked on:** nothing.

## Decisions needed from the owner

Nothing blocks. **Q32 was answered on 2026-12-29: no, "unless there's concrete data that that occurs"** (D-153). Q33 is held to the same bar and not asked; don't bring either up again without data that meets it. **Q34 was put to him the same night.** Open besides: Q8 and Q1 (`HISTORY.md` has every question and answer).

| # | Question | Needed by |
|---|---|---|
| **Q34** | What the data on newborns do support (`RESEARCH.md`, "Whom do newborns suck at?"): keep a baby's pull to suck at any body it lies against, but make it stronger toward someone who makes milk (a third as strong toward anyone else, from the one number there is). Not "only", which the data contradict. A change to minds, with its own off switch; not piloted. | Nothing waits on it; the food and water rungs may stand sooner |
| Q8 | Does the page still keep up on his phone at "1 year per second" now that it has animals and people? | Whenever |
| Q1 | A player's role, if watching turns out not to be enough (D-011). | Phase 9 |

Q7 (his Windows PC for long batches) is not needed while GitHub's machines do them (D-140).

## Work while a question waits

Take the first that doesn't depend on the answer (D-065); delete it from here when it is done (`RUNS.md` and `DECISIONS.md` keep the record). Add what a step leaves behind. (24, 31 and 37 are steps of 4.6; their old texts are in `HISTORY.md`.)

- **40. Prey of a big cat's size** [F] (D-151): a cat here has hares (2.5 kg) and deer (90 kg); leopards live on 10–40 kg prey (duikers, impala, bushbuck, monkeys; Hayward et al. 2006, preferred 25 kg) at tens a km², and persons (34–51 kg) are the nearest thing to it this world has. A missing mechanism in the world (a prey kind), told and not asked (D-034): `DESIGN.md` §2.13 first, its mass, density, group size, food and breeding read at sources (and what wolves take of it), never set by how many persons live; founders with and without on fresh seeds, then the ladder.
- **41. Which inborn pulls have concrete data?** [F] (D-153): each inborn pull, bias and drive in `src/sim/mind/` and each of the 27 dials in one table in `RESEARCH.md`: the study that tests that very behaviour, for and against, in whom, how large; those with none listed plainly for the owner. A reading; change nothing.
- **36. How does watching teach?** [F] (D-142): villages raised with and without it live alike. In those villages and among founders: how many watches taught anything, what, whether the watcher knew it already, and whether it ever moved a choice. A measurement; read §5.11 first.
- **30. A long run's health** [O] (D-125; before Phase 7; the stone chips are done, D-138): 500 founders in the kept world for 240 days: time an agent-tick and memory by month, what grows without end (objects struck, records of the dead), save and load midway to the same hash, Node and Bun alike. Fix only what is a bug or bit-identical and faster.
- **32. D5 on the well-kept world** [F] (D-129): KH's floor, seeds 11–26 and fresh ones, 96 days, S against `signals: false` and `coining: false`, D5 as 5.5 preregistered it (its minimum of 20 pairs on 16 seeds; say first whether more seeds or days are needed to reach it). A present result is a claim, held for the owner (`CLAUDE.md`). Experiment only.
- **42. Strength in young adults and women** [O] (T-054, D-155): Dodds et al. 2014 put men of 20 at 78% and of 25 at 94% of their peak grip and women at 0.61 of men; the model gives 20-year-olds full strength and women 0.77 of men. Read other norms (Mathiowetz et al. 1985 and later) at a source, and mend toward them if out of line (D-034); scale the grip that holds a pole up by its end (82 N·m) by strength in the same step if the sources support it.
- **44. How long is a forager baby carried?** [O] (D-159, `RISKS.md`): E0's script carries an infant with its mother until 2.5 model years, 120 real days (`E0.carriedUntil`), and on 4.6e's food and water rungs 38 of 124 dead under 5 died 3–10 weeks after. The script is scaffolding, standing in for care a village does not yet give: read at sources how long forager infants are carried or held, by real age (Konner on the !Kung, Hewlett on the Aka, Tronick, Morelli & Winn on the Efe: read, not remembered), and propose the script's age in real days of body age, with what it does to the ladder's baselines. A choice about the rig, not the simulation: decide it (D-025), record it, and change it in 4.6h's preparation or sooner if the ladder is re-baselined anyway.
- **43. A newborn's posture** [O] (D-156): a newborn lies flexed, hiding skin from the air: Wheldon & Rutter 1982 measured 0.48 of a newborn manikin's skin exchanging radiation curled up against 0.76 spread out, and convection 4.0 against 5.4 W/m²K; §3.9's coefficients are a spread body's. A body mechanism (D-034: told, not asked): read the full paper and Adams et al. 2000 or Museux et al. 2008 at a source, decide how long after birth a body keeps the flexed posture (a source, not a guess), `DESIGN.md` §3.9.2 first, logged, tested, founders unchanged, then `worth.ts village` and the ladder.
- **45. Which link stops going along?** [F] (D-161): 4.6f's arms changed choices, not company; only the drive was counted. On one valley's `home-reach` future, count whether a closest person named at 0.9–61 m and drawing away draws a walk toward them, and what its key learns. A measurement; low worth (the drive moved ≤ 0.014).
- **6. A death record in the state** [O], only when an analysis needs it (none has yet): one per death, never read by bodies.

## Risks that bear on the work in hand

The rest are in `docs/RISKS.md`.

- **Any act that brings next to nothing is tried for good** (D-148): the bonus for uncertainty (about 0.09 in villages) is seven to nine choosing temperatures, a key's uncertainty falls slowly when context keys share its lessons and regrows within days, and the unmet need multiplies it. Read any frequent act's value apart before taking it for a preference.

- **Arms drift apart** (D-120, D-122, D-124): arms part on day 1, so a gap of about 15 of 140 on 8 seeds is within drift. Measure signals against N and the same branch's baseline (`experiments/P5-transmission/logs/analysis.md`).
- **Too few messages, and none about absent places** (D-121–D-123): about 150 messages taken in and no token shared in 16 seeds' first 48 days; no message names a place the listener is not in; D5 and recruiting not testable (5.5). Not tuned toward contact (T4). No person kills large prey or lights a fire (D-123). The meaning rule was corrected in 5.3 (T-045), listed for a Fable look.
- **Newborns die of cold on their first night** (D-115, D-157): every scripted birth is in daylight about 0.7 days in, so newborns' runs end mostly on day 0–1; in villages without warmth, too (a median 1.3 real days). **Ages are kept in model years of 48 real days**: multiply by 48 before reading a body's size against its age (4.6d2's analysis first took a year as 365 days). E0's script sets infants down at 2.5 model years, 120 real days.
- **Milk comes back to any baby's suckling** (T-056): a woman who has delivered and is suckled ten days as a nursing infant suckles makes milk again, whoever suckles; the cohorts' mothers were suckled by their own or adopted infants with help, and how much suckling a day none measured (full at a nursing infant's 0.78 kg asked). Read restarts by whose child (`villages.ts` records it).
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
