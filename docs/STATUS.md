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

Phases 0–3 are done. Phase 1 exited with the fire criterion failed (D-037), and Phase 3 with viability and three of its checks failed (D-066, D-068), all accepted by the owner as known limits. **Phase 4 (interaction) is built:** 4.1, 4.2, 4.2a, 4.3, 4.4, 4.4b, 4.4c and 4.4d are merged, and 4.4e has measured why no population lasts. Side work 20 (D-103) read the body's water losses at the source: all in line except breath, which now counts shivering (a bug), and faecal water, not modelled. Side work 21 (D-104) read founders' cold costs at the source: in line, nothing changed.

The world has land, water, weather, plants, animals, pathogens, materials and fire. Bodies burn food, get hurt, age, mate, bear young and pass on 21 heritable dials. Minds start blank, feel their drives, learn what acts do, remember places and persons, set aside hidden causes, bond, copy, give, take, strike, mate, suckle and carry; since 4.4d a newborn is drawn to suckle at a body it lies against, and a mother bonds fast to infants she sees in the 4 hours after she delivers (D-098, D-102). No signals exist yet (Phase 5). **Nothing social has been shown to emerge, and no population lasts yet.**

**What stands in the way of Phase 4's exit** (4.4e, `experiments/P4-persistence/results.md`, D-101; seeds 11–18, five compressed years, nothing in `src/` changed):
- 105 of 800 founders live through the first year and 13 live five; starvation kills most in year 1 (403), then thirst (116) and animals (115).
- **The first broken link is founders' intake in their first weeks.** Every founder eats about a tenth of what it spends for three weeks, though food is in reach (a stand it could dig at about 850 kcal an hour with a stick); it walks 8–9 hours a day and eats in 2. Survivors learn: intake over spending 0.19 → 0.99 from days 1–10 to days 39–48.
- **Who outlasts that is decided mostly by sex,** not by dials (none differs; survivors' dials given to new founders: 1.21 times as many alive at day 48 as random dials, under the 1.5 bar) or place (no difference): women carry 9 kg of fat and spend about 2,500 kcal a day, men 6.9 kg and 3,100. 90 of 407 women and 15 of 393 men live a year.
- **So no one conceives after the first year:** women are fertile in 72–84% of their hours, but a fertile man is within 600 m in under 1% of those hours. A woman leaves no daughters, and no single factor at a forager's value fixes that alone.
- Blank minds throughout: 8 of 800 alive at day 48, none at 96.
- **On `main` as it now stands** (4.4d redrew the founders; D-103's breath adds about 0.1 kg of water lost a day; `experiments/P4-water-turnover/persistence.md`): 103 of 800 alive at day 48, 9 at day 240; year 1 kills 390 by starvation and 159 by thirst (129 before D-103). **Founders spend about 30% of their energy shivering** (500–1,060 kcal a day, 70–80% of it at night), and **that is in line with measured cold** (side work 21, D-104, `experiments/P4-founder-spending/results.md`): it is what a naked body pays to lie in the open in nights of 16–22 °C operative temperature with 1–2 m/s of wind at the body, with no fire, hide, shelter or company, awake for more than half of each night. Tissue insulation and a cold night's cost match measured people to within one heat debt (a one-node body cannot store it: side item 22). Founders walk only 0.6–1.2 hours a day; without shivering they spend less than the Hadza.
- **Newborns still die within a week** (4.4d, `experiments/P4-birth-dispositions/results.md`, D-102): with the suckling pull and the bonding window, newborns of scripted births suckle 25 to 40 times more and mothers bond at 0.5 within 4 hours, but mothers stay no nearer (within 50 m a third to a half of the first day, as with both off), so newborns take 0.03–0.10 kg of milk a day against 0.5–1.4 measured; none of 394 an arm lives 24 days. What keeps a mother near is learned from the separation her bond makes felt, by a blank adult mind in the week a newborn lives.

## Next action

The plan made with the owner on 2026-12-23 (D-100). Take the first item not done. Specs for the milestones are in `ROADMAP.md`, Phase 4. 4.4e (D-101) and 4.4d (D-102) are done; Q23 is asked.

1. **What Q23's answer asks for** (milestone 4.4f), as soon as he has answered. **The baseline is `experiments/P4-water-turnover/analysis-after.md`** (4.4e's `persist.ts` A on `main` after 4.4d and D-103); re-run A first only if `main` has changed in `src/` since D-103. Then build, re-run A (and B, C, C0 if the answer touches them) and `analyse.ts`, against that baseline; and re-run `experiments/P4-birth-dispositions/rearing.ts` (both on) to see whether newborns now live.
2. **While Q23 waits:** the side work below, in order. Next: item 19.
3. **4.5 [F], Phase 4's checks,** only once 4.4e's measures, run again, show a population that could last, or once the owner has decided to go on without one. Its preregistrations count a mother's care for her own newborn as given by 4.4d, not found (the binding note is in `experiments/P4-checks/PREREGISTRATION-DRAFT.md`). Run before that, its checks would mostly read "not testable at this size".

**Runs:** 7 a week from the reset of Wednesday 2026-12-23 at 7:59 pm US Central (D-099, D-100); 4.4d was the first of the week ending Wednesday 2026-12-30, side work 20 the second, side work 21 the third.

**Blocked on:** nothing.

Standing facts for experiments: founders' runs take the Hadza's temperatures (`LAKE_EYASI_TEMPERATURE`, D-068) and seeds 11–18; 100 founders for 48 days take about 17 s, for 240 days about 45 s. Side work goes on a branch `side-<what>`, claimed like a milestone's.

## Decisions needed from the owner

Q23 holds only 4.4f; the side work goes on (D-065). Q1 to Q22 are answered, except the two below that wait on nothing (`HISTORY.md` has every question and answer).

| # | Question | Needed by |
|---|---|---|
| Q23 | **Asked 2026-12-23 by 4.4e (D-101).** *Since D-104: about 30% of what founders spend is shivering at night, and side work 21 found it in line with measured cold: the physics of sleeping naked in the open, which real foragers cut with fire, covers and company. Those are in the world for founders to learn, so the cold adds to what (a) has to carry and to the time (d) would buy; it is not a body error.* Blank founders cannot carry a population: every founder eats about a tenth of what it spends for its first three weeks, those who outlast that are mostly women (90 of 407 against 15 of 393 men alive at one year), and after the first year no fertile man is near a fertile woman, so no one conceives. Dials and place hardly matter. Which do you want? **(a)** Q18's (b): a mind learns more from what an act did the stronger the drive it eased (hungry animals learn about food faster), aimed at the link that fails, how long a blank mind takes to eat what it spends; D-084 said this comes back to you if thirst is among the first causes, and it is (116 deaths in year 1, with animals' 115, after starvation's 403). A mechanism in minds. **(b)** Founding rounds (later founders take survivors' dials): not supported, since survivors' dials raise one-year survival only 1.21 times. **(c)** Exit Phase 4 with persistence and Westermarck failed as known limits (Phase 7 then has nothing to run on). **(d)** Founders only: draw founders' fat across the measured forager range instead of at its mean (Hadza women 12.4–27.7%, D-097; men's range to read), a viability choice for the first generation alone that seeds no knowledge; it buys founders time to learn, and children born later learn while nursed. **Recommended: (a), measured with 4.4e's scripts; then (d) if (a) is not enough.** *Since 4.4d (D-102): newborns now hang on the same link, how fast a blank mind learns what eases a drive (a mother bonds to her newborn within hours, but has to learn what keeps her separation down, and no newborn lives 24 days), so (a) would be measured on them too.* | Now (holds 4.4f only) |
| Q8 | Does the page still keep up on his phone at "1 year per second" now that it has animals and people? | Whenever |
| Q1 | A player's role, if watching turns out not to be enough (D-011). | Phase 9 |

Q7 (his Windows PC for long batches: install Node, link the Claude desktop app, stop it sleeping) needs him, but not yet. It comes due when a population lasts: at D-072's 35 minutes a generation of 500, the Westermarck check (16 runs of five generations or more) is about 47 hours of one core.

## Work while a question waits

Take the first that doesn't depend on the answer (D-065); delete it from here when it is done (`RUNS.md` and `DECISIONS.md` keep the record). Add what a milestone leaves behind.

- **19. Energy sparing while nursing** [F] (T-035, D-071; `DESIGN.md` §3.8, §3.13.3): D-071's adaptive thermogenesis reads the tissues' balance without milk, so a nursing mother spends her full basal rate however much milk draws on her fat. Read what happens to nursing women's basal rate and spending (Prentice & Prentice 1988; Butte & King 2005; the Gambian studies; Pontzer et al. 2012) and whether it answers milk's draw or only hunger. A body calibration, no owner wait. Re-run `experiments/P4-infant-clock/costs.ts lifetime` (every regime) after any change.
- **22. A shell that cools** [F] (D-104, T-037; `DESIGN.md` §3.9): §3.9's body is one node held at 37 °C within half an hour, so in the cold it shivers for what a measured body pays partly from heat stored in its cooling skin and limbs: 30–80% more heat in the first hours (Young et al. 1986: about 100–125 W/m² at 5 °C in a 1 m/s wind, the body 169–182), 8–19% more over a night in a 2-clo bag (Scholander et al. 1958), about one heat debt (up to 78 kcal/m², Kreider & Iampietro 1959). Read how measured models split core and shell and drive shivering from both (for example Stolwijk's, or Tikuisis & Giesbrecht 1999), write a core-and-shell body into §3.9 before any code, then re-run every heat test, `experiments/P4-founder-spending/cold.ts` against `results.md`'s table, and 4.4e's A against `experiments/P4-water-turnover/analysis-after.md`. A body mechanism (D-034: tell, don't wait); log in `TUNING_LOG.md` first. Bounded at about 10–20% of a cold night's cost: a target is the measured response, never survival.
- **15. Phase 5.1's design in writing** [F] (`ROADMAP.md` 5.1, `DESIGN.md` §6): Floor 1's signals, written into §6 before any code, as 3.1 did for learning: what `signal` is as a physical act (§5.5) and what a listener perceives of it (§5.7's ranges); deictic and coined tokens (what a token is in the state, how one is coined, the coining dial); the listener's cross-situational inference and each agent's lexicon; credibility weighed by the ledger (§5.10); §6.4's motives as consequences of learning, not drives; the cost against §4.7.12's budget; the checks of 5.5. Writing only. Any mechanism between agents not already in §6 goes to the owner as a question as soon as it is written, with options and a recommendation.
- **6. A death record in the state** [O], only when an analysis needs it (4.5 may; 4.4e read each death at the death door with a wrapper in its script instead): one record per death (id, tick, cause, age, place), like the genealogy, never read by bodies.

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
