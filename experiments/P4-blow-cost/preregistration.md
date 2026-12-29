# What would make a blow cost the striker? (step 4.6c2) — preregistration

Written and committed before any run below except a smoke test (said under "Seen before writing"); `docs/ROADMAP.md` 4.6c2, Q33, D-148. [F] on Opus (no Fable credits, D-034). **A pilot by script: nothing in `src/` changes, and nothing found here is built** without the owner's answer to Q33 (a mechanism in minds or between agents, `CLAUDE.md`).

## Why

Without the script's healing, blows are 50 of 77 deaths in the ladder's `healing-0` (valleys 1001–1008, four years each: births 38, deaths 77, growth −1.22 a village-year; D-147). Step 4.6c found why (D-148): a strike at a person is exploration. The bonus for uncertainty carries 79% of them, missing people triples that bonus, a strike is expected to bring no pain, and the person struck strikes back after 2% of strikes. Classified (c): a blow has no consequence for the one who strikes. Three changes to minds could give it one. This pilot tries each by script so that Q33 can be asked once with its numbers.

## The arms (`cost.ts`)

Every arm is the ladder's `healing-0` rung (no healing from the script, every other support kept, everyone brought home at dusk), four years after the same raising. 0.09 is the median bonus for uncertainty on a strike at a person in 4.6c's villages (`experiments/P4-why-blows/results.md`); a choosing temperature there is about 0.012.

| arm | what changes | strength | why that strength |
|---|---|---|---|
| `built` | nothing | | the reference; must end in the ladder's own hash |
| `answer-0.09`, `answer-0.18` | **(a) a struck body answers whoever struck it.** For an hour after a blow lands on a body and is felt as someone's (`ledger.struck`, §5.10.6: a sleeper only if the bruise wakes it), a strike at that person gains the strength on its innate term. A strike at a person is offered only to a hand that holds something, so "awake and holding something" is the candidate's own condition. | 0.09 and 0.18 | Read first (below): the sources say the reflex follows the pain at once and dependably, grows with its intensity and duration, and fades through the interval after it, but give no number this could take. So two strengths, as the step says: the bonus's own scale, and twice it, because the sources call the reflex consistent. |
| `reluctance-0.09`, `reluctance-0.045` | **(b) a reluctance to strike a person.** Every strike at a person (not one only heard of) loses the strength on its innate term. | 0.09 and 0.045 | The step's: the bonus's own scale and half of it. |
| `need-without-separation` | **(c) the unmet need without separation.** The unmet need that weighs the bonus (§4.15.1) is read over every drive but separation (§4.15.8 left whether it counts to Phase 4), done by taking the difference off each candidate's innate term at the choice. | | none needed |

**What the sources say (read for (a)).** Ulrich & Azrin 1962 (*J Exp Anal Behav* 5: 511–520, abstract; the full text could not be fetched): fighting between paired rats was "a reflex reaction to electric shock prior to any specific conditioning", "consistently elicited by shock regardless of the rat's sex, strain, previous familiarity", "a nonmonotonic function of the shock intensity", with no "appreciable decrease" over repeated shocks "until signs of physical debility appeared"; directed at other animals, not at objects, and at guinea pigs that did not fight back. Azrin, Ulrich, Hutchinson & Norman 1964 (*J Exp Anal Behav* 7: 9–11, abstract): fighting "a direct function of the duration of the shock". Hutchinson, Renfrew & Young 1971 (*J Exp Anal Behav* 15: 141–166, abstract): in squirrel monkeys "following shock, biting attack predominated", and "biting generally decreased throughout the intershock interval". None of these abstracts gives a probability, a latency in seconds or a duration. An hour (the step's) is kept, flat, not fading; the strength does not grow with the blow's pain. Both are simplifications of what the sources describe, said here so that the question carries them.

**Ecological alibis, as each would be written if built** (`CLAUDE.md`, the alibi rule): (a) a body that strikes back at what has just hurt it can drive off a predator or a rival over food; rats, hamsters and monkeys do it with no training. (b) Weaker: wounding another of one's kind risks a wound back and the kin one shares genes with; animals hold back from injuring their own kind. (c) Not a new drive: curiosity under need pays because trying the unknown can find what relieves the need; separation is relieved by going to someone known, which trying unknown acts does not find. If built, (a) and (b) would each be a heritable dial that evolution can turn to 0 (rule 2); (c) is a design choice, not a dial.

## What is measured

`pilot.ts` raises each valley as the ladder does, saves it, opens the save once for each arm and lives four years, watched by 4.6c's `instrument.ts` (every choice recomputed exactly, every weight equal to the choice's own and every act begun equal to the one drawn, or the run stops; each strike at a person taken apart) and by `cost.ts`, which also reads, at every choice that holds a strike at a person, the pain that strike was predicted to bring the striker. In arms (a) to (c) the instrument's "pull" holds the arm's own term on the innate side.

Read for each arm, pooled over valleys and by valley:
- **growth**, births less deaths a village-year (the ladder's measure; *stands*: 0 or more pooled and in five valleys of eight); **deaths by blows** and by every cause; the ages of those killed by blows;
- **strikes at persons** begun a living person-day, and the share by children under 15;
- **answered**: the share of strikes at persons after which the person struck strikes the striker within an hour and within a day;
- **expected pain**: at choices holding a strike at a person, the mean pain those strikes were predicted to bring and the share predicted at 0.01 or more, year by year (does the striker come to expect pain?); and the striker's pain rising by more than 0.1 over a strike;
- the arm's own reach: (a) choices at which an answer was offered and strikes it carried; (b) candidates it touched; (c) choices at which the need fell, and how far.

**Valleys 1001–1008**, all eight of the ladder's (the step named 1001–1003, the first three; the ladder's verdict is on eight, and three valleys held 29 deaths by blows, too few to tell five arms apart, so all eight are run and 1001–1003 are also shown alone). One throw each. On GitHub's machines (D-140), one valley a machine. **Check:** `built` ends in the ladder's `healing-0` hash on every valley (`results/ladder` at `f0caf60`): 1001 `3bdf3302…`, 1002 `3df0866a…`, 1003 `a1518b85…`, 1004 `71bed404…`, 1005 `9df08bf2…`, 1006 `91a86aa7…`, 1007 `c6dfdc11…`, 1008 `f4e9f5c6…`.

## Seen before writing

A smoke test, valley 1001 raised one year (not 25) and one year after, once per arm, to see that the arms run and the instrument's checks hold in each: strikes at persons 231 (`built`), 330 and 316 (answers), 12 and 100 (reluctance 0.09 and 0.045), 195 (need without separation); one death by blows, in `need-without-separation`. Its village has 16 people and none of the ladder's raising; the predictions below were written after seeing it. Also checked: `built` with and without `cost.ts`, and with no watcher at all, end in one hash (valley 1002, one year). Then, to test `analyse.ts`, valleys 1001 and 1002 the same way (one year raised, one after): strikes answered within an hour 1.1% (`built`), 8.2% and 35.0% (answers 0.09 and 0.18), strikes at persons a person-day 0.385, 0.446, 0.758, 0.067, 0.182, 0.309 in the order of the table; mean pain predicted of a strike at a person between −0.005 and +0.003 in every arm, and the striker's pain rising by more than 0.1 over a strike in 0.5% or fewer. Predictions 1–3, 5 and 6 were written before this second test; 4 was reworded after it (said there).

## Predictions

Pooled over the eight valleys, against `built`; "holds" means pooled and in at least five of the eight valleys.

1. **The reluctance cuts the strikes.** Strikes at persons a living person-day fall by at least 80% at 0.09 and at least 40% at 0.045.
2. **And the deaths.** Deaths by blows fall by at least half at both strengths of (b), and growth at 0.09 is 0 or more (pooled; five valleys of eight). (Without the 50 deaths by blows, the ladder's own `healing-0` would have grown about +0.34 a year.)
3. **An answer is given, and strikes go on.** In both (a) arms, at least 30% of strikes at persons are answered within an hour (2% in 4.6c, within a day). Strikes at persons a person-day do not fall by more than 20% (answers are strikes too).
4. **Strikers come to expect pain only where answers come.** Of the strikes at persons offered at choices in the fourth year, the share predicted to bring the striker pain of 0.01 or more is at least 1.5 times `built`'s in both (a) arms, and within 0.75–1.33 times `built`'s in (b) and (c). *(Reworded after the second smoke test below, before any real run: as first written it compared mean predicted pain by ratio, and that mean sits near 0, on both sides of it.)*
5. **(a) does not save lives within four years.** Deaths by blows in both (a) arms are not fewer than half of `built`'s.
6. **Separation is part of it.** (c) cuts strikes at persons a person-day by 10–60%, and deaths by blows by less than `reluctance-0.09` does.

Nothing is tuned on these results (T4): no strength is searched for one that makes villages stand.

## What follows from it

Q33 is written with these numbers, beside Q32, so that one word answers both. The recommendation, fixed now: **(a) if it brings deaths by blows to half of `built`'s or fewer and growth to 0 or more** (the cost through bodies, left for minds to learn); otherwise **(c) if it does** (no new term in minds); otherwise **(b) at the weaker strength that does**; if none does, say so and recommend none, a finding, with what the arms showed about where the cost would have to come from. Each would be built only on the owner's yes, as its own milestone, with its own off switch, preregistered on fresh valleys.
