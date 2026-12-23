# Status

What a session needs now, and nothing else. **Replace what is out of date; don't add to it, and keep this file under 20 KB** (D-099: it had grown to 184 KB, and every run paid to read it). What was here before 2026-12-23 is in `docs/HISTORY.md`, unchanged.

| For | Go to |
|---|---|
| where a thing is in the code | `docs/MAP.md` (grep it) |
| known risks and weak numbers | `docs/RISKS.md` (grep it) |
| what each run did | the last lines of `docs/RUNS.md` |
| judgment calls a Fable session should re-check | `docs/SECOND_LOOK.md` |
| old questions, side work, benchmarks, session log | `docs/HISTORY.md` |

## Where the project is

Phases 0–3 are done. Phase 1 exited with the fire criterion failed (D-037), and Phase 3 with viability and three of its checks failed (D-066, D-068), all accepted by the owner as known limits. **Phase 4 (interaction) is nearly built:** 4.1, 4.2, 4.2a, 4.3, 4.4, 4.4b and 4.4c are merged.

The world has land, water, weather, plants, animals, pathogens, materials and fire. Bodies burn food, get hurt, age, mate, bear young and pass on 19 heritable dials. Minds start blank, feel their drives, learn what acts do, remember places and persons, set aside hidden causes, bond, copy, give, take, strike, mate, suckle and carry. No signals exist yet (Phase 5). **Nothing social has been shown to emerge, and no population lasts yet.**

**What stands in the way of Phase 4's exit** (`experiments/P4-persistence/PROBE.md`, 2026-12-23; a description, seeds 11–18, five compressed years):
- 105 of 800 founders live through the first year (48 days) and 13 of 800 live five. Starvation kills most (439), then animals (146) and thirst (136).
- Those who live through the first year do better each year after. Why is not known: learning, luckier dials or a better place.
- Crowding is not the cause: spread eleven times thinner, as many live and as many starve.
- Five conceptions and two births, all in the first year, and no newborn has lived (D-094). 4.4d is for that.

Phase 4's exit needs five generations, and infancy alone takes 4.17 compressed years. So 4.4d cannot be enough by itself, and three of 4.5's four checks (sustained dyads, the offspring of skilled foragers, Westermarck) need children who grow up.

## Next action

The plan made with the owner on 2026-12-23 (D-100). Take the first item not done. Specs for the milestones are in `ROADMAP.md`, Phase 4.

1. **4.4e [F], can a population last?** Branch `milestone-4.4e`. Measurement only; nothing in `src/` changes. It comes before 4.4d because it needs the least usage, loses nothing if a limit cuts it off, and puts Q23 to the owner early.
2. **4.4d [O], two dispositions from the birth** (D-098). Branch `milestone-4.4d`.
3. **What Q23's answer asks for** (milestone 4.4f), as soon as he has answered. Any part of 4.4e's diagnosis that is a bug, or a number of the world or of bodies out of line with its source, needs no answer (D-034): do it here without waiting.
4. **While Q23 waits:** the side work below, in order.
5. **4.5 [F], Phase 4's checks,** only once 4.4e's measures, run again, show a population that could last, or once the owner has decided to go on without one. Its preregistrations count a mother's care for her own newborn as given by 4.4d, not found. Run before that, its checks would mostly read "not testable at this size".

**Runs:** one more before the reset on Wednesday 2026-12-23 at 7:59 pm US Central (a cap of 5 for that week), then 7 a week (D-099, D-100).

**Blocked on:** nothing.

Standing facts for experiments: founders' runs take the Hadza's temperatures (`LAKE_EYASI_TEMPERATURE`, D-068) and seeds 11–18; 100 founders for 48 days take about 17 s, for 240 days about 45 s. Side work goes on a branch `side-<what>`, claimed like a milestone's.

## Decisions needed from the owner

Nothing is blocking. Q1 to Q22 are answered, except the two below that wait on nothing (`HISTORY.md` has every question and answer).

| # | Question | Needed by |
|---|---|---|
| Q23 | **Foreseen, to be asked by 4.4e with its numbers:** if blank founders cannot carry a population even with 4.4d, what then? The options to weigh there, and any better one it finds: (a) Q18's (b), learning what an act does by how strong the drive was, which D-084 says comes back to him if thirst is among the first causes of a population's failure (it is third now); (b) founding rounds: later founders take their dials, never anything learned, from those who lived through earlier runs, so selection does its work before the long runs start; worth asking only if 4.4e finds that dials decide who lives; (c) exit Phase 4 with persistence and Westermarck failed as known limits, which leaves Phase 7's experiments over generations with nothing to run on. | After 4.4e |
| Q8 | Does the page still keep up on his phone at "1 year per second" now that it has animals and people? | Whenever |
| Q1 | A player's role, if watching turns out not to be enough (D-011). | Phase 9 |

Q7 (his Windows PC for long batches: install Node, link the Claude desktop app, stop it sleeping) needs him, but not yet. It comes due when a population lasts: at D-072's 35 minutes a generation of 500, the Westermarck check (16 runs of five generations or more) is about 47 hours of one core.

## Work while a question waits

Take the first that doesn't depend on the answer (D-065); delete it from here when it is done (`RUNS.md` and `DECISIONS.md` keep the record). Add what a milestone leaves behind.

- **15. Phase 5.1's design in writing** [F] (`ROADMAP.md` 5.1, `DESIGN.md` §6): Floor 1's signals, written into §6 before any code, as 3.1 did for learning: what `signal` is as a physical act (§5.5) and what a listener perceives of it (§5.7's ranges); deictic and coined tokens (what a token is in the state, how one is coined, the coining dial); the listener's cross-situational inference and each agent's lexicon; credibility weighed by the ledger (§5.10); §6.4's motives as consequences of learning, not drives; the cost against §4.7.12's budget; the checks of 5.5. Writing only. Any mechanism between agents not already in §6 goes to the owner as a question as soon as it is written, with options and a recommendation.
- **20. Water turnover, read at the source** [O] (`RISKS.md`, D-073): founders lose 1.0–1.8 kg of water a day, never compared with foragers' measured turnover in warm climates. Thirst is the third cause of death, so the number matters whichever way it moves. A body calibration, no owner wait (D-034): read, log in `TUNING_LOG.md` before any change, and re-run `experiments/P4-persistence`'s measures after one.
- **19. Energy sparing while nursing** [F] (T-035, D-071; `DESIGN.md` §3.8, §3.13.3): D-071's adaptive thermogenesis reads the tissues' balance without milk, so a nursing mother spends her full basal rate however much milk draws on her fat. Read what happens to nursing women's basal rate and spending (Prentice & Prentice 1988; Butte & King 2005; the Gambian studies; Pontzer et al. 2012) and whether it answers milk's draw or only hunger. A body calibration, no owner wait. Re-run `experiments/P4-infant-clock/costs.ts lifetime` (every regime) after any change.
- **6. A death record in the state** [O], only when an analysis needs it (4.4e or 4.5 may): one record per death (id, tick, cause, age, place), like the genealogy, never read by bodies.

## Risks that bear on the work in hand

The rest are in `docs/RISKS.md`.

- **Tuning toward survival.** 4.4e and 4.4f are where a nudge is likeliest: "make them live" is an outcome. Only the nudge protocol (`GUARDRAILS.md` §4) moves anything: a number goes toward its source, never toward survival, and a missing mechanism in minds is the owner's.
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
