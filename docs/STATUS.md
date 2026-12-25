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

Phases 0–3 are done. Phase 1 exited with the fire criterion failed (D-037), and Phase 3 with viability and three of its checks failed (D-066, D-068), all accepted by the owner as known limits. **Phase 4 (interaction) closed on 2026-12-24 with its exit not met** (4.5, D-118, `experiments/P4-checks/results.md`): gives along bonds, sustained pairs and what needs children who grow up not testable at this size; techniques spreading by watching not present (co-location, not copying). **Phase 5 (signals) closed on 2026-12-25 with its emergence checks not met** (5.5, D-123, `experiments/P5-checks/results.md`, below). Nothing is claimed. No population lasts: 4.4e–4.4k and side work 19–25 measured why (below), and nothing more is tuned for persistence (D-106). By the owner's answers to Q24 and Q25 (D-110, D-113), **Phase 5 goes on lightly**: side item 15 wrote its design (`DESIGN.md` §6.8, D-117), **5.2 built the signal act** (D-119, below), side item 27 found that signals as built cost founders' lives (D-120; on today's founders not shown, and not through the softmax share, side item 28, D-124), 5.3 built decoding and lexicons (D-121), 5.4 built transmission and credibility (D-122) and **5.5 ran Phase 5's checks** (D-123). **Nothing past Phase 5 is built until a population lasts (D-113)**: the runs take the side items under "Work while a question waits". Q27 waits on the owner (remembering where a person was last seen); nothing in line depends on it.

The world has land, water, weather, plants, animals, pathogens, materials and fire. Bodies burn food, get hurt, age, mate, bear young and pass on 25 heritable dials; since 4.4g founders start with fat drawn across the Hadza's measured spread (§4.9.6), and since side work 22 a body's skin and limbs (a shell, 0.36 of its mass) cool apart from its core (§3.9.1), and since 4.4j a meal leaves the stomach over about an hour, its bulk with its energy (§3.8); since 4.4k a young body has a thinner shell and less heat to spare against cold, as measured newborns do, and two skins touch over the smaller one's area (§3.9.2). Minds start blank, feel their drives, learn what acts do (since 4.4f, more from an act that eased a strong drive, §4.19), remember places and persons, set aside hidden causes, bond, copy, give, take, strike, mate, suckle and carry; since 4.4d a newborn is drawn to suckle at a body it lies against, and a mother bonds fast to infants she sees in the 4 hours after she delivers (D-098, D-102). Since 5.2 (D-119, `DESIGN.md` §6.8.1–§6.8.5) a body with something to say (its most worth-laden act of about the last day) can signal at a person it names: it walks to within 23 m (a raised voice's range, read at the source) and calls and gestures for up to an hour, the act mimed, present things pointed at, absent ones named by tokens it makes up at its `coiningPropensity` (the 23rd dial); whoever attends it within 23 m takes the message in. Since 5.3 (D-121, §6.8.5–§6.8.6) the listener decodes it at its next look: what was pointed at and mimed is read from what it sees, and each token is learned from by cross-situational counting and read to what it means. Since 5.4 (D-122, §6.8.7–§6.8.9) a decoding that names a place other than the listener's, a class and an act enters its place memory as a thing heard of, credited by the teller's checked record (`reliabilityBias`, the 24th dial) and checked on arrival; a signal at a person watching the speaker gains by `disclosureTendency` (the 25th) × the bond. **Nothing social has been shown to emerge, and no population lasts yet.**

**Phase 5 so far, described within founders' lives** (each preregistered; seeds 11–26 unless said): **5.2** (`experiments/P5-signal-act/`): about 1,000 signals begun on seeds 11–18, 98% at a person already within 23 m, only 5% delivered (the addressee seldom attends). **Side item 27** (D-120, `experiments/P5-signal-cost/`): signals cost 5.2's founders 17.5% of those alive at day 48 (231 against 280 without, p = 0.0094), not at signals. **Side item 28** (D-124, `experiments/P5-signal-route/`): the signal candidates' share of a choice moves under 0.1% of eating and drinking; intake level to day 20, budgets within an hour; on today's founders 264 against 278, reversed on seeds 19–26 (p 0.51): S and N part on day 1 and drift as two histories. **5.3** (D-121, `experiments/P5-decoding/`): all 174 messages taken in decoded, 96% of pointings and 95% of mimes read, 31 tokens heard, 2 read, none shared at day 48. **5.4** (D-122, `experiments/P5-transmission/`): 148 messages decoded, 24 tokens heard, none read, and **no thing heard of on any seed**: of 63 messages pointing at the speaker's own place, none was a place other than the listener's (both within 23 m of each other), so transmission and credibility have nothing to act on; disclosure's term reached 854 signal candidates and changed no count of the living (264 alive at day 48 with it and without); signals' cost on these founders 5.0% (264 against 278: the two new dials drew new founders). **5.5** (D-123, `experiments/P5-checks/`, S = 5.4's T): D5 not testable (no token understood by two living persons on any day); dialects not run (one disc); **D9 testable and not present**: 304 messages at night, absent share 0.128 against 0.159 by day (p 0.93), the same without the darkness penalty (p 0.65): content is recall, and at night it points at as much as by day; near a fire not testable (no fire lit by anyone); recruiting not testable (1 of 148 messages followed by a strike on large prey) and **no deer or aurochs killed by a person in any arm**, though about 1,000 strikes are begun on them in 48 days.

**What stands in the way of a lasting population** (4.4e, `experiments/P4-persistence/results.md`, D-101; seeds 11–18, five compressed years, nothing in `src/` changed):
- 105 of 800 founders live through the first year and 13 live five; starvation kills most in year 1 (403), then thirst (116) and animals (115).
- **The first broken link is founders' intake in their first weeks.** Every founder eats about a tenth of what it spends for three weeks, though food is in reach (a stand it could dig at about 850 kcal an hour with a stick); it is at approach or avoid 8–9 hours a day, mostly standing (D-104), and eats in 2. Letting those acts end when they are done does not help (D-106: 56 of 800 alive at day 48 against 103). Survivors learn: intake over spending 0.19 → 0.99 from days 1–10 to days 39–48.
- **Who outlasts that is decided mostly by sex,** not by dials (none differs; survivors' dials given to new founders: 1.21 times as many alive at day 48 as random dials, under the 1.5 bar) or place (no difference): women carry 9 kg of fat and spend about 2,500 kcal a day, men 6.9 kg and 3,100. 90 of 407 women and 15 of 393 men live a year.
- **So no one conceives after the first year:** women are fertile in 72–84% of their hours, but a fertile man is within 600 m in under 1% of those hours. A woman leaves no daughters, and no single factor at a forager's value fixes that alone.
- Blank minds throughout: 8 of 800 alive at day 48, none at 96.
- **4.4f (D-107) and 4.4g (D-108)** moved neither eaten ÷ spent nor daughters; within a sex the fattest third is 3–4 times as likely to live.
- **4.4h (D-111) and 4.4j (D-112), why hungry founders don't eat:** eating is offered at every hungry decision and wins about a third, beaten mostly by the fatigue it is predicted to bring; with the gut's measured rates (4.4j) it still wins 30%.
- **On `main` as it now stands** (`experiments/P4-infant-warmth/logs/analysis-persist.md`, before signals): 151 of 800 alive at day 48 (women 110, men 41), 44 at day 96, 7 at day 240; year 1 kills 394 by starvation, 106 by thirst, 108 by animals; livers' eaten ÷ spent 0.22 in days 1–10, 0.94 by days 39–48; 3 newborns born, all dead of cold. **Founders spend about 30% of their energy shivering** (500–1,060 kcal a day, 70–80% at night), **in line with measured cold** (side work 21, D-104): what a naked body pays to lie in the open on these nights, with no fire, hide, shelter or company. Founders walk only 0.6–1.2 hours a day.
- **4.4i, why newborns die (D-114, `experiments/P4-newborn-deaths/results.md`):** on the rearing script's 394 scripted births, **mothers are away 87% of the time; away, the newborn is not among her candidates in 92% of her decisions** ("go there" keeps cells and kinds of things, §4.10.4); in sight, approaching it wins 2%. **Scripted care** (experiment only): mothers who keep newborns near die of dehydration a median 6–7 days after delivering; **with their water topped up (153 of 394 alive at 24 days)**, **blows** (133), **cold** and orphanhood kill. Classified: (c) or (d) in minds (Q27); warmth (b), read by 4.4k; blows and mothers' drinking, side items 24 and 23.
- **Side work 25, what would keep a newborn warm (D-116, `experiments/P4-infant-cover/results.md`):** 72% skin contact or a 2 kg hide (1.6 clo) holds a scripted newborn at 35 °C on all four measured nights; less contact, a 1 kg hide, fire, an overhang or a cave do not. A hide kept on until 10:00 saves most (151 of 394 alive at 24 days). Kept warm, newborns die next of their mothers' blows and their mothers' starvation. **Nothing makes a hide** (§2.15; side item 26).
- **4.4k, a newborn's warmth (D-115, `experiments/P4-infant-warmth/results.md`):** the newborn's insulation and most heat against cold corrected to measured newborns (Hey 1969 and after); a naked newborn's lower critical temperature is now 33 °C; held on the founders' open night it dies of cold within 2.5–3.7 hours (4.4i's arms at 24 days: A 0, carry 2, water 6).

## Next action

Phase 5 closed with its checks not met, and **nothing past it is built until a population lasts** (D-113). The owner said yes to Q27 and to six more runs this week, for survival and for tests that prepare later work (D-125). In this order; specs below or in `ROADMAP.md`:

1. **4.4l [F], a mind remembers where it last saw a person** (`ROADMAP.md`, Phase 4). Branch `milestone-4.4l`.
2. **Side item 26 [O],** hides from carcasses.
3. **Side item 29 [F],** the kept world: what keeps living agents apart.
4. **Side item 23 [F],** why thirsty founders and nursing mothers don't drink.
5. **Side item 24 [F],** whether mothers who strike their newborns strike again.
6. **Side item 30 [O],** a long run's health.

**What 4.4h, 4.4i and 4.4k find comes first in line.** A bug, or a number of the world or of bodies out of line with its source, is fixed by the next run without waiting (D-034), logged first and measured against the baseline, under the next free number (4.4j on). A mechanism in minds or between agents becomes a question for the owner only when no route without an answer serves (D-113), asked once so one word answers it, and the runs go on down the list. Founders' runs measure against T in `experiments/P5-transmission/logs/analysis.md` (5.4 as built, 16 seeds at day 48, alive and deaths by cause, with X, D0 and N; the same founders' S, N, C0 and L0 in `experiments/P5-checks/logs/analysis.md`; older baselines drew other founders; link-level measures, eaten ÷ spent, in `experiments/P4-infant-warmth/logs/analysis-persist.md`, from before signals; rerun only if `src/` has changed since); newborns' runs against `experiments/P4-infant-warmth/logs/analysis.md` (arms A, carry, water; covers by script in `experiments/P4-infant-cover/logs/analysis.md`).

**Runs:** 20 a week (D-110); 26 in the week ending Wednesday 2026-12-30 at 7:59 pm US Central (D-125), of which 20 are done, so 6 are left; count them in `RUNS.md`.

**Blocked on:** nothing. **Work around questions** (D-113): choose routes that need no answer from the owner, and keep at least three such items in this list.

Standing facts for experiments: founders' runs take the Hadza's temperatures (`LAKE_EYASI_TEMPERATURE`, D-068) and seeds 11–18; 100 founders for 48 days take about 17 s, for 240 days about 45 s. Side work goes on a branch `side-<what>`, claimed like a milestone's. **Luck (D-126):** arms of eight groups differing by under about 31 of 800 alive at day 48 are not told from chance (43 on sixteen groups); throw the dice again instead (`rethrow`, `experiments/P5-luck-amnesia-close/run.ts`): five throws an arm bring it to about 14.

## Decisions needed from the owner

Nothing is waiting. Q27 was answered on 2026-12-25: yes (D-125). All are answered except Q8 and Q1 below, which wait on nothing (`HISTORY.md` has every question and answer).

| # | Question | Needed by |
|---|---|---|
| Q8 | Does the page still keep up on his phone at "1 year per second" now that it has animals and people? | Whenever |
| Q1 | A player's role, if watching turns out not to be enough (D-011). | Phase 9 |

Q7 (his Windows PC for long batches: install Node, link the Claude desktop app, stop it sleeping) needs him, but not yet. It comes due when a population lasts: at D-072's 35 minutes a generation of 500, the Westermarck check (16 runs of five generations or more) is about 47 hours of one core.

## Work while a question waits

Take the first that doesn't depend on the answer (D-065); delete it from here when it is done (`RUNS.md` and `DECISIONS.md` keep the record). Add what a milestone leaves behind.

- **24. Do mothers who strike their newborns once strike them again?** [F] (4.4i, D-114; the route that needs no answer, D-113): in 4.4i's carry and water arms mothers began 734 and 1,206 strikes on the newborns in their arms, the largest killer once mothers are kept watered. With `newborns.ts`, follow each mother's strikes on her newborn: repeats, the separation and pain she felt after, and what her mind then predicts of striking it. A measurement; an aversion to striking infants would be a new disposition, his to approve, not built.
- **23. Why thirsty founders and nursing mothers don't drink** [F] (4.4i, D-114): mothers kept near their newborns die of dehydration a median 6–7 days after delivering, drinking 0.8–0.9 kg a day against 1.4–1.6 lost; thirst kills about 120 founders in year 1. A measurement as 4.4h's for hunger (`choices.ts`'s instrument, thirst above 0.5), with the rearing script's fetal catch-up (about 2 kg of water and 9,000 kcal taken at once) made gradual first in a copy.
- **26. Hides from carcasses** [O] (side work 25, D-116): a mechanism in the world (§2.15 anticipated it; told, not asked, D-034): what a carcass's skin becomes as a material when cut with an edge, as meat already does (§5.9): a hide object, its mass by species read at the source, rotting as §2.15 says. Write it into §2.15 first, with its alibi and an ablation. Whether anyone cuts, holds or wraps one is in minds and stays as it is; a carrier's held hide covering the body she carries is body physics, built only with a source.
- **29. The kept world: what keeps living agents apart?** [F] (D-125; `experiments/P5-kept-world/PILOT.md`): kept from starving and drying out by script, ten times as many founders live two years, yet signals reach the one addressed as rarely, no word is shared and conceptions go from 5 to 8. Preregister, make the floor hold (82 of 800 still starved), then measure over days: how often a living person has another in sight; who goes toward whom and what beats it, by value term (4.4h's instrument); why the one addressed does not attend; why animals kill more. 4.4l on and off. Then name the first broken link. A measurement, experiment only. Where they start is ruled out (D-126): from 100 m they scatter within days.
- **30. A long run's health** [O] (D-125; before Phase 7): 500 founders in the kept world for 240 days: time an agent-tick and memory by month, what grows without end (objects struck, records of the dead), save and load midway to the same hash, Node and Bun alike. Fix only what is a bug or bit-identical and faster.
- **6. A death record in the state** [O], only when an analysis needs it (none has: scripts read deaths at the death door): one record per death (id, tick, cause, age, place), never read by bodies.

## Risks that bear on the work in hand

The rest are in `docs/RISKS.md`.

- **Arms drift apart** (D-120, D-122, D-124): signals cost 5.2's founders 17.5% at day 48, but today's founders 5.0%, reversed on seeds 19–26 (p 0.51), with no route in intake or budgets; arms part on day 1, so a gap of about 15 of 140 on 8 seeds is within drift. Measure signals against N and the same branch's baseline (`experiments/P5-transmission/logs/analysis.md`).
- **Too few messages, and none about absent places** (D-121–D-123): about 150 messages taken in and no token shared in 16 seeds' first 48 days; no message names a place the listener is not in; D5 and recruiting not testable (5.5). Not tuned toward contact (T4). No person kills large prey or lights a fire (D-123). The meaning rule was corrected in 5.3 (T-045), listed for a Fable look.

- **Newborns die of cold on their first night** (D-115): every scripted birth is in daylight about 0.7 days in, so newborns' runs now end mostly on day 0–1; read blows, thirst and mothers' choices with that in mind, and compare newborns' runs with 4.4k's `logs/analysis.md`, not 4.4i's.
- **Scripted births start mothers short** (D-114): the rearing script's fetal catch-up takes about 2 kg of water and 9,000 kcal from a mother at once, so its mothers die of thirst sooner than mothers who carried to term would. Read mothers' deaths in those runs with that in mind.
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
