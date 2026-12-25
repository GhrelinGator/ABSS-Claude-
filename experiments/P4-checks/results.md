# Results: 4.5, Phase 4's checks that fit within one lifetime

- **Date:** 2026-12-24 (US Central), Opus 5.5, unattended run, [F] on Opus (D-034).
- **Preregistration:** `preregistration.md` (commit `567186b`), written before any detector read a real run; the scripts are those of `7861c15`, unchanged. Nothing was changed after a statistic was seen.
- **Runs:** seeds 11–18, 240 days, 100 founders in a 3 km disc, the Hadza's temperatures; conditions T (the real pipeline), G0 (separation off, 4.4d's two dispositions left out), F0 (copying and vicarious learning off, the two dispositions left out). Logs: `logs/runs.txt` (one line a run, with its hash), `logs/analysis.md` (every table). `node experiments/P4-checks/checks.ts <seed> <T|G0|F0>`, then `node experiments/P4-checks/analyse.ts`.
- **Nothing in `src/sim/` changed.** T's founders live exactly as on `main`: 151 of 800 alive at day 48, as in `experiments/P4-infant-warmth/logs/analysis-persist.md`, seed by seed.

## Summary

| Check | Outcome |
|---|---|
| C4-gives, along bonds | **Not testable at this size**: a median of 0 informative gives a seed (needs 20) |
| C4-gives, to the injured bonded | **Not testable at this size**: median 0 |
| C4-social-foraging (a), techniques spread by watching | Testable (median 377 informative first performances a seed). **Not present:** (1) met, (2) not met |
| C4-dyads, duration with child cost | **Not testable at this size**: no seed of T has a shared-care day or a sustained dyad (each needs 4 of 8); the cheap-children arm was not run |
| C4-social-foraging (b), offspring of skilled foragers | **Not testable at this size** (D-110): no child grows up |
| C4-westermarck | **Not testable at this size** (D-110): no seed reaches generation 2 |

**No social phenomenon is claimed.** Every prediction written beforehand held.

## C4-gives (D1)

Over eight seeds T made 206 gives of food (G0 212), between 135 givers and 148 receivers; **185 of the 206 had the receiver as the only candidate** (1.00–1.41 candidates a give by seed): when a founder gave, no other person it had perceived in the hour before was alive, awake and with a free hand. So only 9 gives in all of T carry information about bonds (0–4 a seed) and 2 about bond × injured. Reported, not tested: pooled over T, bond statistic 0.040 (p 0.34); G0 −0.032 (p 0.61). Reciprocity 0–0.17 by seed; the Gini of gives received 0.76–0.94 (most persons receive nothing). No give was removed by the birth exclusion (3 births in T, one newborn living past its first day; no give to an infant).

The check cannot be run until persons who give are near others they could have given to. That is the founders' spacing (100 in a 3 km disc) and their short lives, not a detector at fault; the founders are not placed closer (no pre-built camps).

## C4-social-foraging (a) (D10)

About 90 techniques a seed (an act at the hands on a class of thing), 3,500–4,000 first performances a seed, nearly all in the first days. A first performance is informative when, among the 60 persons at risk on average, some had watched it done and some had not; 106–651 a seed in T.

- **(1) met:** pooled over T, the one who first did a technique had watched it done in 116 first performances against 82.2 expected were the choice blind to watching (1.41 times), statistic 33.8, p 0.0002.
- **(2) not met:** per-seed effects in T (median 0.012, range 0.002–0.029) are not above F0's (median 0.013, range −0.000–0.055); U 29 of 64, p 0.64.
- **F0, with copying and vicarious learning off, shows the same association:** 117 against 80.8 expected (1.45 times), p 0.0002. (G0: 1.14 times.)

So watching predicts who takes a technique up about equally whether or not watching can teach anything: a watcher stands near the one it watches and meets the same plants and stones (the draft's reason for (2)). What copying adds (§5.11's practice, §5.14's pulls) is not seen in who first does a technique. Note how rarely watching precedes a first performance at all: 116 of 29,721 in T.

## C4-dyads (D2)

T: 3 dyads with any sustained day over eight seeds, the longest run 2 days, no run of 3 (none "present"); G0 and F0 each one present dyad of 3 days. No shared-care day in any run (3 births in T, newborns dying in their first days). The precondition fails, so the check is not testable and the cheap-children arm was not run, as preregistered.

## What this means for Phase 4

Phase 4's exit asks the checks to pass against their nulls and a population to last five generations. Neither holds: three checks cannot be tested at this size, one ran and is not present, and no population lasts (4.4e). By the owner's answers to Q24 and Q25 (D-110, D-113), the project goes on to Phase 5 lightly; these checks are re-run when persons live near one another long enough, or when children grow up.

## Judgment calls (for a Fable second look)

1. **240 days** at the founders' baseline setup, not a denser or larger population: the population the project has; a denser placement would be a pre-built camp.
2. **The birth exclusion taken wide** (any give from a woman who has delivered to any body born in the run); it removed nothing.
3. **C4-dyads' added precondition** (a shared-care day in half of T's seeds), set before the run: child cost can act on dyads only through children in care.
4. **A seed with no informative events counts an effect of 0** in the rank tests (did not arise for D10; D1 was not testable).
