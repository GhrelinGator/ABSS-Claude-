# Preregistration: P5 signal act, a description of 5.2's signals in founders' lives

- **Date written:** 2026-12-24, before any run of this script (unattended run, 5.2, [O] on Opus).
- **Commit:** the branch `milestone-5.2` at the commit that adds this file; `src/` as of the commit before it ("5.2: the signal act, its message, coining and taking in").
- **Author/model:** Claude Opus 5.5.

## Question

How often do founders signal, and how often does anyone take a message in, now that the act exists (`DESIGN.md` §6.8.1–§6.8.4)? A description, not a claim: nothing decodes in 5.2, so no message can change what a listener knows, and no social phenomenon is looked for. §6.8.13 names the risk this measures: too little contact to say anything.

## Conditions

| Condition | What changes | Everything else |
|---|---|---|
| S | the pipeline as built: signals offered when a speaker has something to say | identical |
| N | `mindSystem(createMemory, { signals: false })`: no signal offered, nothing taken in (the null model of §6.8.11) | identical (the coining dial is still drawn) |

## What is counted (no thresholds: nothing is claimed)

Per seed and condition, over the whole run and over days 1–48:
1. Signals begun, done (the addressee took the message in), failed; of failed, out of time and the rest.
2. Hours stood signalling within voice range (23 m); share of founders' awake hours.
3. Messages taken in, delivered (by the addressee), overheard (by others attending the speaker).
4. At each signal begun: the distance to the addressee (within 23 m, 23–100 m, beyond), and whether the addressee was then attending the speaker.
5. At each tick a body stood signalling: awake bodies within 23 m of it other than its addressee, and how many of all those were attending it.
6. Tokens made up; slots said, said by pointing, said by token; the share of messages with a slot that has a token and no pointing (an absent referent, D9's measure, §7.6); the act kinds mimed.
7. Founders whose `coiningPropensity` reads above 0; lexicon entries held at the end.
8. Founders alive at days 48, 96 and 240, and deaths by cause in days 1–48, for S beside N: the cost of the time spent signalling.

## Predictions (written before running)

- Signals are begun: founders' looks name a person in about a quarter to a third of noon choices (§5.10.10), and almost every founder has a record worth saying within its first day.
- Few are delivered: an addressee must choose to attend the speaker while it stands within 23 m, and founders seldom attend (§5.11.9). Expect delivered under 5% of begun, and overheard rarer still.
- Founders alive at day 48 in S within the spread between arms that chance alone gives (`RISKS.md`: arms differ by chance about as much as a small mechanism moves them), since a signal costs at most an hour standing.

## Runs

Seeds 11–18 (the founders' standard), 100 founders in a 3 km disc, Lake Eyasi's temperatures (D-068), 240 days (five compressed years), the same settings as the founders' baseline (`experiments/P4-infant-warmth/logs/analysis-persist.md`). Two conditions × eight seeds.

## Analysis plan

Sums and per-seed ranges, printed by `describe.ts summary` into `logs/analysis.md`. S beside N for founders alive; no test, since nothing is claimed.
