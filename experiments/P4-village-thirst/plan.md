# Why villagers die of thirst on `water-0` (4.6g2): plan, written before any real run

`ROADMAP.md` 4.6g2, an [F] step run on Opus 5.5 (unattended, 2026-12-29, D-163). A measurement: nothing in `src/` changes and nothing is tuned. Committed and pushed before the runs are sent; the smoke tests below came first and are disclosed.

## Question

On the ladder's water rung (the net gives no water; everything else as in `whole`) 32 die of thirst in eight valleys over four years (`experiments/P4-ladder/logs/analysis-t056.md`). The roadmap's guess was that they are people who drank deep as children under E0's net. Who are they, and which link fails: how far water is, whether they saw or remembered it, what a drink was expected to bring, or whether what they learned was forgotten?

**What the rig makes of "how far".** In E0's valleys the only water people can see or drink is one pool, the home cell itself (100 m square, `E0.poolDepthM`), and on the ladder's rungs everyone farther than 40 m is brought home at dusk (`night: 'home'`). So anyone at home at dusk stands inside water's cell, within reach of it (§4.8 measures a cell from its nearest point). The distance asked about is the distance to that cell.

## Runs

`thirst.ts <seed>`: a valley raised exactly as `ladder.ts` raises it (25 years: five brought home every night, twenty three nights in four), saved, then `whole` and `water-0` for four years each, watched by `instrument.ts`.

- **Valleys 1001–1008**, the ladder's own: the raised hash and both rungs' must equal the ladder's after T-056 (`results/ladder`, 65b0ff0; `src/` is unchanged since). `thirst.ts` holds those hashes and prints whether each is equal.
- **Valleys 1147–1154**, fresh, to double the dead (one throw a valley tells little; 32 deaths are few).
- Sent to GitHub's machines as `compute/villagethirst` (`run.json`), 16 commands, two to a machine. Read next run as 4.6g2-read with `analyse.ts`.

**The instrument** (`instrument.ts`) is 4.6d's pass-through on the predictor: at every choice it recomputes every candidate's value and softmax weight exactly as `choose()` does, and the draw, and stops if a weight or the act begun differs. It records every spell of thirst (from a third of its range to under a third again, death, or the rung's end), every drink by thirst at its start and what it did by its end, per person the time at a thirst of a third and of 0.6 and what the net gave, and every death with its circumstances (`DEATH_F`).

**Smoke tests (disclosed).** Valley 1001 raised 3 years, then each rung 1 year, watched and not (`bare.ts`): the raised and both rungs' hashes equal; 43,789 and 42,051 choices recomputed exactly, every act checked. One death of thirst on `water-0`: a girl of 1.66 model years (80 real days), not carried, at home with her mother beside her, whose breast held 0.003 kg of milk; she had never drunk water and had no lesson (E0's script shows first drinks only after 2.5 model years). Predictions 1 and 4 below were written after seeing it.

## Predictions

1. **At least half of those dead of thirst on `water-0` (both sets of valleys) are under 2.5 model years** (120 real days), nursing babies whose mothers' milk does not carry their water; in `whole` the net holds them.
2. Of the dead of thirst aged 2.5 or more, at least half die within 400 m of the pool's cell (in sight of it by day).
3. Of the dead of thirst aged 2.5 or more, at least half still hold a key for drinking that predicts thirst to fall by 0.2 or more and remember the pool as a place to drink when their last spell begins: **they had not forgotten**.
4. The same people in `whole` (the same ids, from the same saved valley) spend a larger share of their time at a thirst of 0.6 or more than those who live through `water-0`: the net held them there.
5. In the last spells of the dead of thirst aged 2.5 or more, a drink offered had a mean chance under 0.1 at the softmax.

## Classification (`GUARDRAILS.md` §4), set before reading

- **Babies whose mothers' milk fails** (prediction 1 holds): the water rung's deaths are 4.6e's milk question again; read whether the milk is short for want of suckling, of the mother's energy, or of something out of line with a source (a number of bodies: fixed without waiting, D-034). Nothing in minds.
- **Older people who know water and do not drink it** (3 and 5 hold): read the value apart (by the drives, the bonus, innate terms) and what wins, as 4.6g §3 did. A mind's mechanism is piloted by script and asked with whatever else waits (D-113, D-153); nothing is built.
- **Forgotten** (3 fails): read why keys and places go (§4.10.4, the room a memory has), a mind's matter.
- **Out of sight** (2 fails): read where they die and why they are away from home in daylight.
- Anything that is none of these, or no bug and nothing out of line: (d), a negative result under these conditions.
