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

Phases 0–3 are done. Phase 1 exited with the fire criterion failed (D-037), and Phase 3 with viability and three of its checks failed (D-066, D-068), all accepted by the owner as known limits. **Phase 4 (interaction) is built:** 4.1, 4.2, 4.2a, 4.3, 4.4, 4.4b, 4.4c and 4.4d are merged, and 4.4e has measured why no population lasts. 4.4f (D-107), the owner's answer to Q23, is merged and falls short: learning more from acts that eased a strong drive leaves what founders eat unchanged. 4.4g (D-108), his backup, is merged and falls short too: founders' fat drawn across its measured spread changes who outlasts the first weeks (the fattest third of each sex 3–4 times as likely as the leanest), not how many. **So nothing more is tuned for persistence, and Q24 is his** (D-106). Side work 20 (D-103) read the body's water losses at the source: all in line except breath, which now counts shivering (a bug), and faecal water, not modelled. Side work 21 (D-104) read founders' cold costs at the source: in line, nothing changed. Side work 19 (D-105) read nursing women's basal rates: lactation itself lowers nothing, only a shortage of food does, and the body already withholds at about the measured size through D-071's depletion ramp; nothing changed.

The world has land, water, weather, plants, animals, pathogens, materials and fire. Bodies burn food, get hurt, age, mate, bear young and pass on 22 heritable dials; since 4.4g founders start with fat drawn across the Hadza's measured spread (§4.9.6). Minds start blank, feel their drives, learn what acts do (since 4.4f, more from an act that eased a strong drive, §4.19), remember places and persons, set aside hidden causes, bond, copy, give, take, strike, mate, suckle and carry; since 4.4d a newborn is drawn to suckle at a body it lies against, and a mother bonds fast to infants she sees in the 4 hours after she delivers (D-098, D-102). No signals exist yet (Phase 5). **Nothing social has been shown to emerge, and no population lasts yet.**

**What stands in the way of Phase 4's exit** (4.4e, `experiments/P4-persistence/results.md`, D-101; seeds 11–18, five compressed years, nothing in `src/` changed):
- 105 of 800 founders live through the first year and 13 live five; starvation kills most in year 1 (403), then thirst (116) and animals (115).
- **The first broken link is founders' intake in their first weeks.** Every founder eats about a tenth of what it spends for three weeks, though food is in reach (a stand it could dig at about 850 kcal an hour with a stick); it is at approach or avoid 8–9 hours a day, mostly standing (D-104), and eats in 2. Letting those acts end when they are done does not help (D-106: 56 of 800 alive at day 48 against 103). Survivors learn: intake over spending 0.19 → 0.99 from days 1–10 to days 39–48.
- **Who outlasts that is decided mostly by sex,** not by dials (none differs; survivors' dials given to new founders: 1.21 times as many alive at day 48 as random dials, under the 1.5 bar) or place (no difference): women carry 9 kg of fat and spend about 2,500 kcal a day, men 6.9 kg and 3,100. 90 of 407 women and 15 of 393 men live a year.
- **So no one conceives after the first year:** women are fertile in 72–84% of their hours, but a fertile man is within 600 m in under 1% of those hours. A woman leaves no daughters, and no single factor at a forager's value fixes that alone.
- Blank minds throughout: 8 of 800 alive at day 48, none at 96.
- **4.4f, need speeds up learning (D-107, `experiments/P4-need-learning/results.md`):** built as the owner agreed (`DESIGN.md` §4.19: the outcome counts as 1 + `needGain` × the strongest eased drive times as reliable). Measured first, there was little room: by the 2nd–5th act on a food the mind already predicts 54–72% of what eating does, and all of it by the 6th; founders eat about once a day. On against off, same founders: alive at day 48 **116 against 97** (1.20, ahead in 5 of 8 seeds: the preregistered bar, 1.2 and 6 of 8, not met), **eaten ÷ spent the same in every ten-day window, starvation 360 in each, daughters 0 in both.** The extra survivors died less of animals and blows, not of hunger.
- **4.4g, founders' fat across its measured spread (D-108, `experiments/P4-founder-fat/results.md`):** each founder's fat share drawn about the Hadza's measured mean within the nearer measured extreme (men 13.5 ± 4.2%, women 20.9 ± 4.6%, Pontzer et al. 2012), lean unchanged, the mean unmoved. On against off, same founders: alive at day 48 **111 against 116** (not met), eaten ÷ spent the same in every window, starvation 367 against 360, **daughters 0 in both**. Within a sex fat decides much: alive at day 48, women's thirds 0.10, 0.20, 0.29, men's 0.04, 0.04, 0.16. So the spread moved survivors from women (80 against 98) to men (31 against 18). Off reproduces `main` before 4.4g line for line.
- **On `main` as it now stands** (`experiments/P4-founder-fat/logs/analysis-on.md`, the baseline for founders' runs since 4.4g): 111 of 800 alive at day 48, 6 at day 240; year 1 kills 367 by starvation and 161 by thirst. (Before 4.4g, `experiments/P4-need-learning/logs/analysis-on.md`: 116 and 7.) **Founders spend about 30% of their energy shivering** (500–1,060 kcal a day, 70–80% of it at night), and **that is in line with measured cold** (side work 21, D-104, `experiments/P4-founder-spending/results.md`): it is what a naked body pays to lie in the open in nights of 16–22 °C operative temperature with 1–2 m/s of wind at the body, with no fire, hide, shelter or company, awake for more than half of each night. Tissue insulation and a cold night's cost match measured people to within one heat debt (a one-node body cannot store it: side item 22). Founders walk only 0.6–1.2 hours a day; without shivering they spend less than the Hadza.
- **Newborns still die within a week** (4.4d, `experiments/P4-birth-dispositions/results.md`, D-102): with the suckling pull and the bonding window, newborns of scripted births suckle 25 to 40 times more and mothers bond at 0.5 within 4 hours, but mothers stay no nearer (within 50 m a third to a half of the first day, as with both off), so newborns take 0.03–0.10 kg of milk a day against 0.5–1.4 measured; none of 394 an arm lives 24 days. What keeps a mother near is learned from the separation her bond makes felt, by a blank adult mind in the week a newborn lives.

## Next action

The plan made with the owner on 2026-12-23 (D-100). Take the first item not done. Specs for the milestones are in `ROADMAP.md`, Phase 4. 4.4e (D-101), 4.4d (D-102), 4.4f (D-107) and 4.4g (D-108) are done.

1. **What follows 4.4g waits on Q24** (below): 4.5 without a lasting population, a diagnosis of newborn deaths first, or both. Nothing more is tuned for persistence meanwhile (D-106).
2. **The side work below,** in order, while Q24 waits (D-065). Next: item 22. Founders' runs measure against `experiments/P4-founder-fat/logs/analysis-on.md` (4.4e's `persist.ts` A on `main` after 4.4g, 240 days; rerun only if `src/` has changed since).
3. **4.5 [F], Phase 4's checks,** once the owner has answered Q24 with (a) or (c). Its preregistrations count a mother's care for her own newborn as given by 4.4d, not found (the binding note is in `experiments/P4-checks/PREREGISTRATION-DRAFT.md`). Without a lasting population, what needs births reads "not testable at this size".

**Runs:** 7 a week from the reset of Wednesday 2026-12-23 at 7:59 pm US Central (D-099, D-100); 4.4d was the first of the week ending Wednesday 2026-12-30, side work 20 the second, side work 21 the third, side work 19 the fourth, 4.4f the fifth, 4.4g the sixth.

**Blocked on:** Q24, for what follows 4.4g only; side work goes on meanwhile.

Standing facts for experiments: founders' runs take the Hadza's temperatures (`LAKE_EYASI_TEMPERATURE`, D-068) and seeds 11–18; 100 founders for 48 days take about 17 s, for 240 days about 45 s. Side work goes on a branch `side-<what>`, claimed like a milestone's.

## Decisions needed from the owner

**Q24 is due now:** 4.4g is done and fell short, so what comes next in Phase 4 is his to decide. Side work goes on meanwhile (D-065). Q1 to Q23 are answered, except the two at the bottom that wait on nothing (`HISTORY.md` has every question and answer).

| # | Question | Needed by |
|---|---|---|
| Q24 | **No population lasts, and neither of D-106's steps changed that** (4.4f: D-107; 4.4g: D-108, 111 founders alive at day 48 against 116, daughters 0). Daughters a woman leaves = ½ × a newborn's survival to 18 × woman-years × births a woman-year; every newborn of a real run has died, and of 394 scripted births an arm at most one lives its first 24 days (mothers stay within 50 m of a newborn for only a third to a half of its first day), so the product is 0. What next? **(a)** Go on to 4.5 without a lasting population: test what founders do among themselves within their own lives (gives along bonds, lasting pairs, a technique spreading, all already detectable, D-090), mark what needs births (the Westermarck check) not testable, and close Phase 4 with persistence as a known limit, as Phases 1 and 3 closed with theirs. **(b)** First diagnose why newborns die, as 4.4e did for founders (a measurement; any mind mechanism it points to comes back to you). **(c)** Both: (a) as the milestone, (b) as side work. **Recommended: (c).** | Now (4.4g is done) |
| Q8 | Does the page still keep up on his phone at "1 year per second" now that it has animals and people? | Whenever |
| Q1 | A player's role, if watching turns out not to be enough (D-011). | Phase 9 |

Q7 (his Windows PC for long batches: install Node, link the Claude desktop app, stop it sleeping) needs him, but not yet. It comes due when a population lasts: at D-072's 35 minutes a generation of 500, the Westermarck check (16 runs of five generations or more) is about 47 hours of one core.

## Work while a question waits

Take the first that doesn't depend on the answer (D-065); delete it from here when it is done (`RUNS.md` and `DECISIONS.md` keep the record). Add what a milestone leaves behind.

- **22. A shell that cools** [F] (D-104, T-037; `DESIGN.md` §3.9): §3.9's body is one node held at 37 °C within half an hour, so in the cold it shivers for what a measured body pays partly from heat stored in its cooling skin and limbs: 30–80% more heat in the first hours (Young et al. 1986: about 100–125 W/m² at 5 °C in a 1 m/s wind, the body 169–182), 8–19% more over a night in a 2-clo bag (Scholander et al. 1958), about one heat debt (up to 78 kcal/m², Kreider & Iampietro 1959). Read how measured models split core and shell and drive shivering from both (for example Stolwijk's, or Tikuisis & Giesbrecht 1999), write a core-and-shell body into §3.9 before any code, then re-run every heat test, `experiments/P4-founder-spending/cold.ts` against `results.md`'s table, and 4.4e's A against `experiments/P4-water-turnover/analysis-after.md`. A body mechanism (D-034: tell, don't wait); log in `TUNING_LOG.md` first. Bounded at about 10–20% of a cold night's cost: a target is the measured response, never survival.
- **15. Phase 5.1's design in writing** [F] (`ROADMAP.md` 5.1, `DESIGN.md` §6): Floor 1's signals, written into §6 before any code, as 3.1 did for learning: what `signal` is as a physical act (§5.5) and what a listener perceives of it (§5.7's ranges); deictic and coined tokens (what a token is in the state, how one is coined, the coining dial); the listener's cross-situational inference and each agent's lexicon; credibility weighed by the ledger (§5.10); §6.4's motives as consequences of learning, not drives; the cost against §4.7.12's budget; the checks of 5.5. Writing only. Any mechanism between agents not already in §6 goes to the owner as a question as soon as it is written, with options and a recommendation.
- **6. A death record in the state** [O], only when an analysis needs it (4.5 may; 4.4e read each death at the death door with a wrapper in its script instead): one record per death (id, tick, cause, age, place), like the genealogy, never read by bodies.

## Risks that bear on the work in hand

The rest are in `docs/RISKS.md`.

- **Arms differ by chance about as much as a small mechanism moves them** (D-107, `RISKS.md`): read link-level measures (eaten ÷ spent, deaths by cause) beside the count alive.
- **Tuning toward survival.** After 4.4f and 4.4g nothing more is tuned for persistence (D-106) until the owner answers Q24: "make them live" is an outcome. Only the nudge protocol (`GUARDRAILS.md` §4) moves anything: a number goes toward its source, never toward survival, and a missing mechanism in minds is the owner's.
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
