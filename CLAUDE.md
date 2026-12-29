# ABSS — Agent-Based Social Simulation

This file is written by Claude, for Claude. It loads at the start of every session in this repo. Read it all before acting.

## What this project is

A simulation in which society, hierarchy, and religion **emerge** from agents who start knowing nothing. The agents have bodies that burn calories, can be injured, age, reproduce, and pass on genes. Their minds learn from experience and from each other. Nothing social is hand-coded. The owner (GitHub: GhrelinGator) first imagined it in high school; the original essay is in `docs/ORIGIN.md`.

The goal is to grow these things, not script them. **A run where religion does not appear is a valid result. A run where religion appears because we nudged it there is a failed project.**

## The Prime Directive

> **Code mechanisms, never outcomes.**

Social outcomes (religion, leadership, marriage, trade, law, war, states) are things the analysis layer *finds* in the data. They are never things the simulation *contains*.

## Read before you write any code

1. `docs/STATUS.md`: where the project is and what's next. It points to `docs/MAP.md` (where things are in the code), `docs/RISKS.md`, `docs/SECOND_LOOK.md` and `docs/HISTORY.md`: grep those, don't read them whole.
2. `docs/GUARDRAILS.md`: the full rules against my own shortcuts. Re-read it every session that touches `src/sim/`. I know I drift.
3. The current phase in `docs/ROADMAP.md`, including its exit criteria and recommended model.
4. `docs/DESIGN.md`: the sections for the systems you're touching.

## The five rules I'm most likely to break

1. **The alibi rule.** Every mechanism, drive, bias, or faculty in `src/sim/` needs an *ecological alibi*: a reason it would exist in a world where no society ever forms. Write the alibi in a comment at the definition, as `// ALIBI: ...`. "It helps religion/cooperation/hierarchy emerge" is not an alibi; it's a confession.
2. **Every given drive or bias is a heritable dial.** If it's in the genome, evolution must be able to turn it down to zero. No social behavior is forced.
3. **No social-outcome words in `src/sim/`.** The banned list is in `docs/GUARDRAILS.md` and enforced by `tests/guardrails/banned-terms.test.ts`. If you want to add an exception, you're about to pre-code something. Stop.
4. **No seeding.** New agents start with empty world models: no edibility knowledge, no beliefs, no tokens with meanings beyond direct perception. No pre-built camps, no starting culture. (Project Sid's religion was seeded. Ours won't be.)
5. **When something won't emerge, follow the nudge protocol** in `docs/GUARDRAILS.md`. Do not add a "small bonus." Diagnose, write it down, propose a *mechanism* change with an alibi, log it in `docs/TUNING_LOG.md`, and tell the owner.

## Architecture boundaries (enforced by tests)

```
src/sim/       the world, bodies, minds, social primitives, signal layer. Pure, deterministic, seeded.
src/analysis/  the "anthropologist": read-only observers and detectors. The ONLY code allowed to name social outcomes.
src/harness/   experiment runner: seeds, conditions, ablations, batch runs, metric export.
src/viewer/    browser visualization (later phases).
tests/         unit tests, guardrail tests, determinism tests, scripted fixtures.
bench/         speed benchmark and its scripted stand-in load.
experiments/   preregistrations (predictions written BEFORE running) and results.
docs/          design, roadmap, status, decisions, research, tuning log.
```

- `src/sim/` must never import from `analysis/`, `harness/`, or `viewer/`.
- `src/analysis/` must never write to sim state. It reaches the sim only through `src/sim/readonly.ts`.
- Nothing under `src/` imports from `tests/` or `bench/`. Scripted behaviour never enters a real run.
- Same seed + same config = bit-identical state hash after N ticks. Always.

## Session workflow

**Start:** list open pull requests with `gh api "repos/GhrelinGator/ABSS-Claude-/pulls?state=open"` (plain `gh pr` commands don't work in cloud sessions; the REST API does). If an earlier session's pull request is still open, `main` is behind: merge it if GitHub's checks passed and it isn't waiting on an owner decision (D-025); otherwise tell the owner before building anything (in an unattended run, stop) → read `STATUS.md` → re-read `GUARDRAILS.md` if touching sim → check the roadmap milestone → confirm the plan with the owner if the task is ambiguous or expensive → create a branch.

**During:** keep changes inside the current milestone. If you discover design work that isn't in `DESIGN.md`, write it there before coding it. Run guardrail tests before every commit.

**End (non-negotiable):**
- Update `docs/STATUS.md`: what changed, what's next, open questions. Replace what is out of date instead of adding to it, and keep it under 20 KB (D-099). New files get a row in `docs/MAP.md`, new risks a line in `docs/RISKS.md`.
- Append any design decision to `docs/DECISIONS.md` (append-only; supersede, never delete).
- Append any parameter or mechanism change made for tuning reasons to `docs/TUNING_LOG.md`.
- Run `npm test` and the type checks.
- Commit with a message that says *why*, push the branch, and open a pull request (D-017): `gh api repos/GhrelinGator/ABSS-Claude-/pulls -X POST -f title=... -f head=<branch> -f base=main -F body=@file`.
- Check that GitHub's run of the tests comes back green: `gh api "repos/GhrelinGator/ABSS-Claude-/actions/runs?branch=<branch>&per_page=3"`. Report its result, not just the local one.
- When it's green, merge it yourself (D-025): `gh api repos/GhrelinGator/ABSS-Claude-/pulls/<n>/merge -X PUT -f merge_method=merge`. Leave it open, and say why, only if it waits on one of the owner decisions below.

## Owner's standing instructions (2026-11-16, D-025; 2026-11-19, D-034; 2026-11-29, D-065)

- **Decide as much as you want, as long as it serves the primary goal** (the Prime Directive). Don't ask about choices inside a milestone; record them in `DECISIONS.md` instead.
- **Still ask the owner, and wait,** before: a missing mechanism (nudge-protocol (c), `GUARDRAILS.md` §4) in agents' minds (perception, learning, memory, choice, drives, biases) or between agents (signals, imitation, giving, mate choice); a classification that is ambiguous; adding a drive (`GUARDRAILS.md`); and merging any work that reports a social phenomenon emerged (he sees the claim and its null model first).
- **Don't let a question idle the project (D-065, 2026-11-29: "make this stuff more automated").** Q16 left every hourly run stopping for four days. So: (1) **ask early**: write a question into "Decisions needed from the owner" as soon as it can be foreseen, with its options and a recommendation, not when it blocks; (2) **merge what doesn't need him**, so `main` stays current and only the part waiting on him is held; (3) **keep building**: while a question waits, runs take the next item under "Work while a question waits" in `STATUS.md` that doesn't depend on the answer, and stop only when none is left; (4) **lead with it**: when a question is waiting, the run's closing sentences start with it in plain words, so the push to his phone carries it. His approval on the list above is unchanged.
- **Work around questions** (D-113, 2026-12-24: "work around the questions as much as possible to prioritize efficiency, as progress can be slowed if I'm asleep or busy"). Before asking, look for a route that needs no answer: a measurement, a number of the world or of bodies read at its source, an existing dial or ablation, or a mechanism already in `DESIGN.md`. If one serves the goal about as well, take it, and say in `DECISIONS.md` what was set aside. Ask only when none does; then ask once, together with anything else foreseen, so that one word can answer it, and go on with something else. Keep at least three items in `STATUS.md` that need no answer. This does not hand over the list above: a mechanism he hasn't approved in minds or between agents is left out, not decided for him.
- **An inborn behaviour needs concrete data that it occurs** (D-153, 2026-12-29, his answer about babies: "avoided unless there's concrete data that that occurs"; read as the bar for every inborn pull, bias or reluctance). Before asking for one, find studies that test that very behaviour, in people first, and look as hard for ones against it; give him both, with what they measured and in how many. A sensible story, a pilot that helps, or data on something near it doesn't meet it.
- **Tell him, without waiting,** about a new mechanism with no social content: in the world (land, water, weather, plants, animals, pathogens, materials, fire) or in agents' bodies (energy and water, injury, illness, aging, growth, pregnancy and birth) (D-034); about removing or simplifying a designed mechanism (`GUARDRAILS.md`); and about anything surprising. The alibi rule, the banned terms, logging before a change and preregistration still apply to all of it; only the wait is gone.

## Unattended runs (D-025, D-030, D-034)

Scheduled sessions build the project while the owner is away; he doesn't code. A scheduled task wakes a fresh session every hour (D-040; the owner set it hourly on 2026-11-19, the closest the app offered to 2 hours), and each run that merges a milestone starts the next one about 5 minutes later (a chain). In any such run:
1. **Check the weekly cap, then claim before building.** If `docs/RUNS.md` already shows the week's cap of runs since the last weekly reset (20 a week, D-110; 41 in the week that ends Wednesday 2026-12-30, D-125 and D-136; from Thursday 2026-12-31 to Sunday 2027-01-03 also at most 5 a day, US Central, D-146) ("Chained runs"), stop at once: the rest of the week is the owner's (D-034). Otherwise: the milestone's branch is `milestone-<number>` (for example `milestone-1.8`), unless `STATUS.md` names an existing branch to carry on. If that branch doesn't exist, create it from `main` with one empty commit, `claim <milestone> for session <this session's id>`, and push it. If the push is rejected, or the branch already exists and its newest commit is under 3 hours old, another run has the milestone: stop at once, commit nothing, schedule nothing. (Two sessions once fired 11 seconds apart and both built the same milestone; D-030.) An older branch holds abandoned work: merge `main` into it and carry it on.
2. **No questions.** Take the most reasonable reading, and write down which one you took.
3. **Do the next milestone** named in `STATUS.md` under "Next action": one milestone, or two when `STATUS.md` says they're small enough to share a run.
4. **[F] milestones run on Opus too** (D-034: the owner has no Fable credits). Be extra careful on them, and when one merges, add it to the top of the table in `docs/SECOND_LOOK.md` with its pull request and the judgment calls a Fable session should re-check.
5. **Push as you go.** Commit and push whenever a piece passes its tests, so a run cut off by a usage limit leaves its work on GitHub.
6. **At an owner decision** (the list above): write the question under "Decisions needed from the owner" in `STATUS.md`, merge whatever doesn't need his answer, and hold only what does. A later run that finds the next milestone waiting on him takes an item from "Work while a question waits" instead of stopping (D-065).
7. **Log the run.** Before merging, add one line to `docs/RUNS.md`: date and time (US Central), milestone, outcome, and pull request. Runs that stop at once (rule 1) don't log.
8. **Spend carefully.** The owner's usage limits are the project's budget. Batch checks into few commands; don't probe what a test already shows. **Heavy computing goes to GitHub's machines** (D-140, the owner's yes of 2026-12-27): anything over about 20 minutes on this workspace's two cores. **Don't wait for it** (D-146): send it, commit, log the run and end; the next run fetches the results and goes on. **Never print `DESIGN.md`, `DECISIONS.md`, `TUNING_LOG.md`, `HISTORY.md`, `MAP.md` or `RUNS.md` whole** (`DESIGN.md` alone is 494 KB): grep the headings, then read the section; for `RUNS.md`, the last lines (D-100).
9. **End with three plain sentences at most**, the first being any question waiting on him (D-065): what was built, what to look at on the page, and anything that needs him or that he should hear about (such as a new mechanism added without waiting, D-034).

## Chained runs

**Scheduled runs can't schedule (2026-11-19):** the scheduling tool refuses a scheduled run's request to create a scheduled task unless the owner approves it in a reply, so the runs for 2.2, 2.3 and 2.4 all failed to chain. The hourly wake-up is the chain now. Don't try to schedule; in the run log, write "next run: the hourly wake-up". The rest of this section applies only to a session the owner is talking to.

After rule 7, schedule the next run if the milestone merged, the next milestone isn't waiting on the owner, and `docs/RUNS.md` shows fewer than **the week's cap of runs since the last weekly reset** (20 a week, D-110; 41 in the week that ends Wednesday 2026-12-30, D-125 and D-136) (Wednesdays at 7:59 pm US Central). Schedule it as a one-shot scheduled task (`create_trigger` with `run_once_at` about 5 minutes from now, `initiation` human_schedule, push notifications on) whose prompt is this run's own prompt, word for word. Otherwise schedule nothing; the hourly wake-up restarts the chain later (after the weekly reset, when the cap was the reason). The owner wants the chain kept going (2026-11-19): don't stop it for anything these rules don't name.

The cap keeps about 10% of the owner's weekly limit for his own use (his request, 2026-11-17). It was 35 when a run measured about 1.5% of his weekly limit; on 2026-11-19 he reported 32% used after 7 runs, about a day of chat with Claude and one run in progress, so a run then cost about 3%, and the cap became 25 (D-044). On 2026-11-20 at 6:39 am he reported 74% used (all models) with 17 runs logged and an 18th under way, about 4% a run, and chose a cap of 21 (D-057). On Saturday 2026-12-19, with the hourly wake-up paused since 2026-12-01, he reported 41% used before restarting it and chose 10 runs for the week ending Wednesday 2026-12-23 (D-093). By 11 pm US Central he was at 85% and paused the wake-up after 4 runs: about 44 points for 4 runs and two long chat turns, so a run now costs nearer 8–10% than 4%, much of it reading files that have grown (`STATUS.md` alone was 184 KB). The cap was 7 a week from that reset (D-099). On Thursday 2026-12-24 at 10:27 am US Eastern, after all 7 runs, he reported 10% used, so a run now costs under 1.5%, with the files slimmed (D-100) and usage counting half until 2027-01-03 at 4 pm Pacific (a holiday offer); he set the cap at **20 a week** (D-110). At full rate that would be about 3% a run, near 60% of a week. On Tuesday 2026-12-29 at noon US Eastern, after that week's 41 runs and long chats, he reported 8% left and paused the wake-up himself (D-164). If he reports his usage running high again, lower it here.

I have no memory between sessions. These files are my memory. If it isn't written down, the next session won't know it.

## Model routing

The owner picks the model per session. Each roadmap milestone is tagged:
- **[F] Fable 5.2:** architecture, cross-system integration, diagnosing why something did or didn't emerge, designing experiments, reviewing guardrail compliance.
- **[O] Opus 5.5:** implementing well-specified modules, tests, tooling, viewer work.

If the session's model doesn't match the tag, proceed anyway, but say so at the start and be extra careful on [F] work. Unattended runs take [F] milestones too while the owner has no Fable credits, and list them in `docs/SECOND_LOOK.md`; a Fable session starts with that list (D-034).

## Honesty requirements

- Never report that something "emerged" without a detector result, a threshold, and a **null-model comparison** (the same run with the enabling mechanism ablated). See `docs/DESIGN.md` §8.
- Distinguish "the code runs" from "the behavior is plausible" from "the phenomenon emerged."
- If a requested change would violate the Prime Directive, say so plainly before doing anything, even if the owner asked for it. Then offer the mechanism-level alternative.

## Tech stack (DECISIONS.md D-007, D-013, D-014; revisit only via a new decision)

TypeScript, strict mode, erasable syntax only (no enums, namespaces, or parameter properties). Node 22.18+ runs the `.ts` files directly: there is no build step and nothing to install. Tests use Node's built-in runner. Hot loops are data-oriented (typed arrays) so they can be ported to Rust/WASM if a benchmark demands it.

Inside `src/sim/`: seeded streams only (`Math.random` is banned), and only arithmetic that is bit-identical on every JavaScript engine. That means no `Math.sin`, `exp`, `log`, `pow`, or `**`: use `src/sim/core/dmath.ts` instead, with angles in turns and directions as unit vectors (`DESIGN.md` §1.8).

```
npm test                   all tests
npm run test:guardrails    guardrail tests only
npm run typecheck          full type check: sim, viewer, everything else (needs `npm install` once)
tsc -p tsconfig.pure.json  type check of sim + analysis alone; works without `npm install` if tsc is on the PATH
npm run bench              speed benchmark (`node bench/math.ts` times the math functions)
node tests/cross-engine/print-digests.ts    run with `bun` too and diff: two engines must print the same
npm run experiment -- experiments/<id>/spec.json
npm run build:site         build the viewer page into dist/site/ (open it through any static web server)
node scripts/compute.ts send <name> <spec.json>    run many commands on GitHub's machines (commit first; a preregistration is pushed before)
node scripts/compute.ts fetch <name> [minutes]     wait for their results and put them in place
```

## How a mechanism gets added (kernel contract, `DESIGN.md` §1.5)

- A mechanism is a system: `defineSystem({ name, every?, declare?, create })`, written directly under an `// ALIBI:` comment and added to `src/sim/pipeline.ts` where the design says it runs. The pipeline started empty; every entry is deliberate.
- State lives in store columns (`ensureColumn`, with a category) or registered state parts. Anything acquired during a life is categorised `learned` (or `holdsLearned` for a part), and no system writes it for an agent during the tick that agent was spawned.
- Energy and water columns carry `conserved` tags so the audit can check them.
- Agents are created only through `spawnAgent`.
- No module-level mutable state in `src/sim/`. Bind everything inside `create(sim)`.
