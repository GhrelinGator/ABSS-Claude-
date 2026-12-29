# Why do people hit each other? (step 4.6c) — results

Read `preregistration.md` first (committed at `4f2bcb5`, before any run). The full tables are `logs/analysis.md` (`analyse.ts`). [F] on Opus.

## 2026-12-28: `main` after 4.6a

**Checks.** Every choice in every run was recomputed exactly (5.8 million in all) and every act begun matched the one drawn. The ten village rungs end in the ladder's own hashes (`results/ladder`), and each founders' run in its bare run's: the instrument changed nothing.

### Against the predictions

Valleys 1001–1003, rungs `whole` and `healing-0`; a prediction holds pooled and in four of the six.

| | Predicted | Found (pooled; the six; replication 1004 and 1007; founders) | Held? |
|---|---|---|---|
| 1 | without the bonus for the untried, at least half the strikes at persons go | **79%** go (65–87%; 74%; founders 94%) | **yes** |
| 2 | at least half are at a key untried or regrown | **12%** (6–15%; 13%; founders 39%) | **no** |
| 3 | expected value without bonus and pull within ±0.005 of 0; pain predicted under 0.01 in 90% | value **+0.017** (−0.003 to +0.051; +0.033); pain under 0.01 in 93% (5 of 6) | **half**: no pain is expected, but a little good is |
| 4 | without the pull fewer go than without the bonus, under 40% | **0%** go (no strike carries a pull worth a choice) | yes |
| 5 | struck back within a day under 10%; striker's pain up 0.1 over the act under 5% | **2%**; **0%** | yes |
| 6 | at least 30% at one of the striker's three closest (description) | 16% (8–39%) | no |
| 7 | founders at least five times fewer a living person-day, and 1 holds there | **53 times** fewer (0.017 against 0.92); 94% | yes |
| 8 | at least two thirds of deaths by animals with wolves and cats kept off follow a strike at an aurochs or deer within 6 h | **11 of 11**, all at an aurochs; 10 died mid-strike | yes |

### What a strike at a person is

- **Exploration.** Its value is the bonus for uncertainty, (curiosity + needCuriosity × unmet need) × √variance: a median 0.091 against a choosing temperature of about 0.012. Without it the strike beats the best other candidate in 20% of strikes; with it, in 77%.
- **Not untried persons; the same person again.** The suspicion written into the step was wrong for villages: 88% of strikes are at someone the striker struck minutes before (97% are repeats of a pair, a median 20 minutes apart), on a key last used that day. The bonus outlives the trials: a key shares each lesson with the context's keys (place, light, what is in hand, active nodes), so its variance falls slowly (spread 0.10 at the strike, a quarter of the prior's variance) and regrows within days.
- **Missing people triples it.** The weight on the bonus is 0.95 at a median strike, curiosity's own 0.32 and the rest the unmet need (0.57). In villages the drive behind that need is separation (the strongest drive at 64% of strikes, median 0.60, §5.19); among founders it is hunger and tiredness.
- **What it is expected to bring.** No pain (median −0.0006), a little hunger and tiredness, and relief: on the struck person's own key, separation −0.10; on the whole prediction, separation −0.03 and cold −0.07. A strike walks the striker to the person, and being near someone it is bonded to eases separation (§5.19), so the act is credited with what going to someone brings.
- **It costs the striker nothing.** The person struck strikes back within a day after 2% of strikes; the striker's pain never rose by 0.1 over a strike; nothing in choice reads who struck whom (`DESIGN.md` §5.8 item 1: "Nothing reads a ledger").
- **Watching others strike adds nothing** (the pull, §5.14.4: 0% of strikes would go without it).
- **Who.** Children under 15 make 71% of strikes in 38% of the person-time; a tenth of the strikers make half (they differ little in dials). Everyone struck is bonded to the striker (bond median 0.57); 24% are under 15, 29% asleep; struck with sticks (62%) and stones (27%).
- **Who dies of them** (`healing-0`, 29 in valleys 1001–1003): mostly by one child each (in 1002 a child of 7–10 dealt the last blow in 7 of 8 deaths; in 1003 a man of 21 in 5 of 18 and a child of 7 in 5 more), and the dead are small children, babies and adults asleep.
- **Deaths by animals with wolves and big cats kept off** (step 4.6a's 11 of 77): every one followed strikes at an aurochs, 8 of them by children of 6–14; the healing net is what held gores before (E0's script holds them only where healing is given).

### Classification (`GUARDRAILS.md` §4)

- **(a) Bug:** none found.
- **(b) A number out of line with its source:** none among what was measured. What a strike costs the striker (moderate effort for a minute) is ordinary. How much energy kills a small body (8 J a kg, `DESIGN.md` §5.8.4) is an estimate never read at a source; reading it is set as work that needs no answer.
- **(c) A missing mechanism between agents or in minds:** a blow has no consequence for the one who strikes. Exploration keeps any act that brings next to nothing (striking stones and sticks are the next best candidates), and for persons alone that act hurts someone else, who does nothing back. What could change that is a mind or between agents, so the owner's: a struck body answering whoever struck it, a reluctance to strike a person, or the unmet need left without separation (`DESIGN.md` §4.15.8 left that to Phase 4). **Piloted by script next (4.6c2) and asked once, with Q32 (Q33).**
- Nothing tuned (T4); nothing in `src/` changed; nothing social claimed.

*Limits:* five valleys, one throw each; the rungs are four years after a 25-year raising under the script; founders six seeds of 48 days. "Expected" means what the striker's predictor said at the choice.
