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

Phases 0–3 are done. Phase 1 exited with the fire criterion failed (D-037), and Phase 3 with viability and three of its checks failed (D-066, D-068), all accepted by the owner as known limits. **Phase 4 (interaction) is built:** 4.1, 4.2, 4.2a, 4.3, 4.4, 4.4b, 4.4c and 4.4d are merged, and 4.4e has measured why no population lasts. 4.4f (D-107), the owner's answer to Q23, is merged and falls short: learning more from acts that eased a strong drive leaves what founders eat unchanged. 4.4g (D-108), his backup, is merged and falls short too: founders' fat drawn across its measured spread changes who outlasts the first weeks (the fattest third of each sex 3–4 times as likely as the leanest), not how many. **So nothing more is tuned for persistence** (D-106), and the owner's answer to Q24 is to measure where founders' choices and newborns' lives go wrong, then run the checks that fit a lifetime (D-110). **4.4h (D-111) measured founders' choices: choice works as designed, and what breaks is what a meal is felt to do** (below); Q26 asks the owner about it. Side work 20 (D-103) read the body's water losses at the source: all in line except breath, which now counts shivering (a bug), and faecal water, not modelled. Side work 21 (D-104) read founders' cold costs at the source: in line, nothing changed. Side work 19 (D-105) read nursing women's basal rates: lactation itself lowers nothing, only a shortage of food does, and the body already withholds at about the measured size through D-071's depletion ramp; nothing changed. **Side work 22 (D-109) gave the body a shell that cools** (§3.9.1): the first hours of cold now cost about what measured people pay, founders shiver 3–5% less (moved from evening to morning) and spend the same, and 6 of 800 founders over five years now die of heat or cold, all at the margins.

The world has land, water, weather, plants, animals, pathogens, materials and fire. Bodies burn food, get hurt, age, mate, bear young and pass on 22 heritable dials; since 4.4g founders start with fat drawn across the Hadza's measured spread (§4.9.6), and since side work 22 a body's skin and limbs (a shell, 0.36 of its mass) cool apart from its core (§3.9.1). Minds start blank, feel their drives, learn what acts do (since 4.4f, more from an act that eased a strong drive, §4.19), remember places and persons, set aside hidden causes, bond, copy, give, take, strike, mate, suckle and carry; since 4.4d a newborn is drawn to suckle at a body it lies against, and a mother bonds fast to infants she sees in the 4 hours after she delivers (D-098, D-102). No signals exist yet (Phase 5). **Nothing social has been shown to emerge, and no population lasts yet.**

**What stands in the way of Phase 4's exit** (4.4e, `experiments/P4-persistence/results.md`, D-101; seeds 11–18, five compressed years, nothing in `src/` changed):
- 105 of 800 founders live through the first year and 13 live five; starvation kills most in year 1 (403), then thirst (116) and animals (115).
- **The first broken link is founders' intake in their first weeks.** Every founder eats about a tenth of what it spends for three weeks, though food is in reach (a stand it could dig at about 850 kcal an hour with a stick); it is at approach or avoid 8–9 hours a day, mostly standing (D-104), and eats in 2. Letting those acts end when they are done does not help (D-106: 56 of 800 alive at day 48 against 103). Survivors learn: intake over spending 0.19 → 0.99 from days 1–10 to days 39–48.
- **Who outlasts that is decided mostly by sex,** not by dials (none differs; survivors' dials given to new founders: 1.21 times as many alive at day 48 as random dials, under the 1.5 bar) or place (no difference): women carry 9 kg of fat and spend about 2,500 kcal a day, men 6.9 kg and 3,100. 90 of 407 women and 15 of 393 men live a year.
- **So no one conceives after the first year:** women are fertile in 72–84% of their hours, but a fertile man is within 600 m in under 1% of those hours. A woman leaves no daughters, and no single factor at a forager's value fixes that alone.
- Blank minds throughout: 8 of 800 alive at day 48, none at 96.
- **4.4f, need speeds up learning (D-107):** on against off, alive at day 48 116 against 97 (bar not met), eaten ÷ spent and starvation unchanged, daughters 0 in both. **4.4g, founders' fat across its measured spread (D-108):** 111 against 116 (not met), eaten ÷ spent unchanged, daughters 0; within a sex the fattest third is 3–4 times as likely to live as the leanest.
- **4.4h, why hungry founders don't eat (D-111, `experiments/P4-hungry-choices/results.md`):** an instrument recomputed all 3.68 million choices of seeds 11–18's 48 days exactly. **Eating is offered at every hungry decision** and wins about a third of them; the choice takes the best-valued candidate 72–90% of the time and loses eating to chance in at most 5%; the bonus for the untried favours eating; no choosing dial at zero (`curiosity`, `needCuriosity`, `restlessness`, the least temperature) passes the preregistered bars. **What beats eating is mostly the fatigue it is predicted to bring** (winner minus best eating, days 1–10: fatigue +0.12, hunger only −0.013), and the mind predicts almost no hunger relief from eating **because it feels almost none: a meal eaten more slowly than the gut absorbs (3 kcal a minute, 180 an hour) never fills the gut, so felt hunger does not fall** (meals under 180 kcal an hour of work: +0.004; 300–600: −0.10; 600+: −0.24), while digging raises fatigue 0.04–0.26. Founders' meals that get food run at a median 66–159 kcal an hour of work in their first 20 days, and **80% of the meals hungry founders choose in days 1–10 get nothing** (plants in leaf or bare that bear nothing), which feels the same as a slow meal. Classified (b) or (c): the gut's 3 kcal a minute is an unsourced estimate (4.4j reads it), and how hunger is felt is the owner's (Q26).
- **On `main` as it now stands** (`experiments/P4-shell/logs/analysis-on.md`, the baseline for founders' runs since side work 22): 107 of 800 alive at day 48, 8 at day 240; year 1 kills 383 by starvation, 151 by thirst, 2 by cold and 2 by heat. (Before the shell, `experiments/P4-founder-fat/logs/analysis-on.md`: 111 and 6.) **Founders spend about 30% of their energy shivering** (500–1,060 kcal a day, 70–80% of it at night), and **that is in line with measured cold** (side work 21, D-104, `experiments/P4-founder-spending/results.md`): it is what a naked body pays to lie in the open in nights of 16–22 °C operative temperature with 1–2 m/s of wind at the body, with no fire, hide, shelter or company, awake for more than half of each night. Tissue insulation and a cold night's cost match measured people to within one heat debt; since side work 22 the shell stores that debt, which saves a founder 3–5% of its shivering and moves it from evening to morning, because a day below skin temperature repays it (`experiments/P4-shell/results.md`). Founders walk only 0.6–1.2 hours a day; without shivering they spend less than the Hadza.
- **Newborns still die within a week** (4.4d, `experiments/P4-birth-dispositions/results.md`, D-102): with the suckling pull and the bonding window, newborns of scripted births suckle 25 to 40 times more and mothers bond at 0.5 within 4 hours, but mothers stay no nearer (within 50 m a third to a half of the first day, as with both off), so newborns take 0.03–0.10 kg of milk a day against 0.5–1.4 measured; none of 394 an arm lives 24 days. What keeps a mother near is learned from the separation her bond makes felt, by a blank adult mind in the week a newborn lives.

## Next action

The plan made with the owner on 2026-12-23 (D-100). Take the first item not done. Specs for the milestones are in `ROADMAP.md`, Phase 4. 4.4e (D-101), 4.4d (D-102), 4.4f (D-107), 4.4g (D-108) and 4.4h (D-111) are done.

1. **4.4j [O], the gut's rates read at the source** (4.4h's finding, D-111). Branch `milestone-4.4j`. The gut's 3 kcal a minute (unsourced), the stomach's 0.3 kg an hour, and whether solids wait in the stomach before they pass on; fix what is out of line without waiting (D-034), logged first in `TUNING_LOG.md`, measured with `persist.ts` A and `experiments/P4-hungry-choices/choices.ts` A against their baselines. It does not wait on Q26.
2. **4.4i [F], why newborns die.** Branch `milestone-4.4i`. A measurement; nothing in `src/` changes. `choices.ts`'s instrument (a pass-through predictor) can be copied for the mothers' choices.
3. **Side item 15 [F], Phase 5.1's design in writing** (below; branch `side-signals-design`). Before 4.5, because its questions for the owner should reach him early (D-065).
4. **4.5 [F], Phase 4's checks that fit within one lifetime** (`ROADMAP.md`). Branch `milestone-4.5`. Its preregistrations count a mother's care for her own newborn as given by 4.4d, not found (the binding note is in `experiments/P4-checks/PREREGISTRATION-DRAFT.md`).
5. **Then** ask Q25 with 4.5's results, and take what is left of the side work. If the owner answers Q26 with (a), its design and build come before 4.5.

**What 4.4h and 4.4i find comes first in line.** A bug, or a number of the world or of bodies out of line with its source, is fixed by the next run without waiting (D-034), logged first and measured against the baseline, under the next free number (4.4j on). A mechanism in minds or between agents becomes a question for the owner at once, and the runs go on down the list. Founders' runs measure against `experiments/P4-shell/logs/analysis-on.md` (`persist.ts` A, 240 days; rerun only if `src/` has changed since).

**Runs:** 20 a week (D-110). In the week ending Wednesday 2026-12-30 at 7:59 pm US Central, 8 are done (4.4d, side work 20, 21 and 19, 4.4f, 4.4g, side work 22, 4.4h), so 12 are left; count them in `RUNS.md`.

**Blocked on:** nothing. Q26 waits on the owner; nothing in line depends on it.

Standing facts for experiments: founders' runs take the Hadza's temperatures (`LAKE_EYASI_TEMPERATURE`, D-068) and seeds 11–18; 100 founders for 48 days take about 17 s, for 240 days about 45 s. Side work goes on a branch `side-<what>`, claimed like a milestone's.

## Decisions needed from the owner

Nothing is blocking. Q24 was answered on 2026-12-24 (D-110): both, with a look at founders' choices first. Q1 to Q24 are answered, except Q8 and Q1 below, which wait on nothing (`HISTORY.md` has every question and answer). Q26 was asked by 4.4h (D-111).

| # | Question | Needed by |
|---|---|---|
| Q26 | **Should a hungry body feel food as it swallows it?** 4.4h (D-111, `experiments/P4-hungry-choices/results.md`) found that felt hunger reads only the food energy waiting unabsorbed in the gut and the stomach's bulk, so a meal eaten more slowly than the gut absorbs (3 kcal a minute, 180 kcal an hour) is felt as nothing. Founders' first meals run at 66–159 kcal an hour of work, so the mind learns, correctly by what it feels, that eating does nothing for hunger and tires it (digging), and a meal that got nothing (80% of them in the first ten days) feels the same as one that got food. Options: **(a)** a body also feels what it has swallowed in the last while, fading as it passes on (satiation during a meal, before absorption; in animals the stomach's stretch and signals from the gut, as remembered: read at the source before anything is built), written into `DESIGN.md` first with its alibi and its own ablation; a change to how minds feel the body, so his to approve; **(b)** leave it: that grazing slower than the gut absorbs does not sate may be true, and survivors are those who reach fast food (bearing greens, dug roots); **(c)** something else. 4.4j reads the gut's numbers at the source first (body numbers, no wait): that can move the 180 kcal an hour, not remove it. **Recommended: (a),** because as it stands a blank mind cannot tell food from a plant that bears nothing by how hungry it feels, and real animals do feel a meal as they eat it. | Before founders' persistence is measured again; nothing in line waits on it |
| Q25 | **Foreseen, to be asked again with 4.5's results:** may the project go on to Phase 5 (signals) if still no population lasts? Phase 4's exit criterion would then stand failed, as a known limit. **Recommended: yes.** Signals can be built and tested within founders' lives, but Phase 7 needs generations, so persistence stays an open problem to solve before it. | When 4.5 is done |
| Q8 | Does the page still keep up on his phone at "1 year per second" now that it has animals and people? | Whenever |
| Q1 | A player's role, if watching turns out not to be enough (D-011). | Phase 9 |

Q7 (his Windows PC for long batches: install Node, link the Claude desktop app, stop it sleeping) needs him, but not yet. It comes due when a population lasts: at D-072's 35 minutes a generation of 500, the Westermarck check (16 runs of five generations or more) is about 47 hours of one core.

## Work while a question waits

Take the first that doesn't depend on the answer (D-065); delete it from here when it is done (`RUNS.md` and `DECISIONS.md` keep the record). Add what a milestone leaves behind.

- **15. Phase 5.1's design in writing** [F] (`ROADMAP.md` 5.1, `DESIGN.md` §6): Floor 1's signals, written into §6 before any code, as 3.1 did for learning: what `signal` is as a physical act (§5.5) and what a listener perceives of it (§5.7's ranges); deictic and coined tokens (what a token is in the state, how one is coined, the coining dial); the listener's cross-situational inference and each agent's lexicon; credibility weighed by the ledger (§5.10); §6.4's motives as consequences of learning, not drives; the cost against §4.7.12's budget; the checks of 5.5. Writing only. Any mechanism between agents not already in §6 goes to the owner as a question as soon as it is written, with options and a recommendation.
- **6. A death record in the state** [O], only when an analysis needs it (4.5 may; 4.4e read each death at the death door with a wrapper in its script instead): one record per death (id, tick, cause, age, place), like the genealogy, never read by bodies.

## Risks that bear on the work in hand

The rest are in `docs/RISKS.md`.

- **Arms differ by chance about as much as a small mechanism moves them** (D-107, `RISKS.md`): read link-level measures (eaten ÷ spent, deaths by cause) beside the count alive.
- **Tuning toward survival.** 4.4h and 4.4i are where a nudge is likeliest: "make them live" is an outcome. They measure. Only the nudge protocol (`GUARDRAILS.md` §4) moves anything after them: a number goes toward its source, never toward survival, and a missing mechanism in minds is the owner's (D-106, D-110).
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
