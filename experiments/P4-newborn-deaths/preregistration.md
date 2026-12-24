# 4.4i: why newborns die — preregistration (written 2026-12-24, before any instrumented or scripted run)

A measurement, as 4.4h's: nothing in `src/` changes and nothing social is claimed. A mother's care for the newborn she bore is built in by D-098's two dials and counted as given (D-102). `ROADMAP.md` 4.4i; the owner's answer to Q24 (D-110).

## What is already known (before this file)

`logs/baseline-<seed>.txt`: `../P4-birth-dispositions/rearing.ts` re-run unchanged on `main` after 4.4j (seeds 11–18, 100 founders, 26 days, both dispositions on). 3 of 394 newborns alive 24 days after birth (2 on seed 13, 1 on seed 16; none in 4.4d). Days lived, seed means 2.2–9.0. Milk taken a newborn a day 0.030–0.170 kg (seed means) against 0.5–1.4 kg measured in exclusively breastfed infants. Within 0.4 m of the mother 5–38% of newborn-ticks, carried 0–5.5%. Deaths by cause (that script's attribution, inexact when two bodies die in a tick): dehydration the largest on six seeds, hypothermia on two (seed 18: median 0.4 days lived), then animals, starvation, blows.

## The run

`newborns.ts <seed> <arm>`: the rearing script's scripted start (every founder woman of 19–35 made pregnant at tick 1 and moved on to 0.98 of gestation, delivering about 0.7 days in), the real pipeline, the Hadza's temperatures, 100 founders, 26 days, seeds 11–18. Each death's cause read exactly at the death door (as 4.4e and 4.4h). Arms:

- **A**: as on `main`, with the instrument: a pass-through wrapper on the mind's predictor (copied from `../P4-hungry-choices/choices.ts`) that sees every choice of a mother whose newborn lives and is under 24 days old, and every choice of such a newborn, recomputes each candidate's value term by term and the draw, and stops the run if a weight or the act begun differs from the simulation's. It writes nothing the simulation reads; arm A must hash as the plain pipeline does.
- **stay**: at the end of every tick in which a newborn lives, is not carried, and its living mother is more than 0.4 m from it, she is put back where it lies (with what she holds). She chooses freely; she cannot get further than one tick's walk from it.
- **carry**: at the end of every tick, a living newborn not carried whose living mother carries no one is lifted into her arms (the columns the act `pick up` sets; it is put where she stands; no free hand is required: a sling). She chooses freely and bears its mass; if she sets it down, it is lifted again at the tick's end.
- **feed**: as carry, and at the end of every tick the newborn also takes milk from her through the door `nurse`, swallowed, up to its stomach's and gut's room and the suckling rate for the tick (the sums `suckle` makes, §5.15.1). Its own choices still run.

The scripts live in the experiment only (`GUARDRAILS.md` T8: scripted external pressure never enters `src/`).

## Measures

1. **A newborn's budget** (every arm), each day of its life: kcal taken in and spent (shivering apart), water in and out, core temperature at its lowest, ticks with no body within exposure's 0.5 m (alone), and at its death the cause, days lived, its fat, water and core temperature, and whether it was alone and in the dark.
2. **Mothers' choices** (arm A), split by where the newborn is: within 0.4 m (near); further and the newborn among her candidates (away, in sight); further and not a candidate (away, out of sight). For each: what wins (by category, with approaching, lifting and staying by — touch, follow, attend — the newborn apart), whether an act on the newborn was a candidate, whether it was the best-valued, and the winner's and the best newborn-directed candidate's values split into §4.10.5's terms as 4.4h split them. Also, tick by tick, what she was at in the hours she was away.
3. **Newborns' choices** (arm A): whether suckling at the mother (`consume` on her) was a candidate, whether it won, and what beat it, split by near and away and by hunger or thirst above 0.5.
4. **How much care is enough:** newborns alive 24 days after birth, days lived, milk taken a day and deaths by cause, by arm; mothers alive and what milk their breasts held when asked.

## Predictions

- **P1 (budget):** in A, newborns take under a fifth of the milk measured infants take (pooled mean under 0.15 kg a day) and get under a third of the water they lose; most who die of dehydration or starvation have taken under 0.1 kg of milk a day; most hypothermia deaths fall in the first two days, at night, alone.
- **P2 (mothers):** away from the newborn, it is a candidate in under half of her decisions; when it is, an act on it wins under 20% of them, it is the best-valued under 30% of them, and what beats it is the predicted relief of her own hunger, thirst, cold or fatigue (summed, larger than the separation term) rather than chance. `pick up` on it is a candidate in under 5% of decisions away (lifting needs reach).
- **P3 (newborns):** within 0.4 m of the mother, suckling at her is a candidate in over 90% of the newborn's decisions and wins over half of those with hunger or thirst above 0.5.
- **P4 (care):** at least half of newborns live 24 days in **feed**; fewer than half in **carry** and in **stay**, but more than in A in each; **stay** fewer than carry, because she is away for part of each tick.

**How this is read** (written now): if **feed** keeps at least half alive 24 days, the body can live and what fails is care or the newborn's own suckling; carry against feed then separates the newborn's choosing from the mother's staying. If **feed** keeps fewer than half alive, a body fed as fully as it will take still dies, and its budget in feed names what: a number of bodies or the world (warmth, water, milk supply) to be read at the source by the next run (D-034, logged first), or a mechanism (the owner's). The ending is the nudge protocol's classification (`GUARDRAILS.md` §4) of the first broken link; a mechanism in minds becomes a question to the owner. No number is changed in this run.
