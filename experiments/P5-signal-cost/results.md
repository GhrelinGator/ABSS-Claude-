# Results: P5 signal cost, do 5.2's signals cost founders' lives?

- **Run:** 2026-12-24, unattended (side item 27, [F] on Opus), after `preregistration.md`. `src/` as on `main` after 5.2 (#92); nothing in `src/` changed.
- **Script:** `cost.ts` (seeds 11–26, S and N, 48 days). Two measures were added after the preregistered results had been read, and are marked so: founders alive at the end of each day, and each victim's lean mass and mobility at the fatal bite. The rerun with them reproduced every preregistered number exactly.
- **Logs:** `logs/runs.txt` (one line a run), `logs/analysis.md` (the summary).
- **Check:** S and N on seeds 11–18 reproduce 5.2's founders alive at day 48 (121 and 152) seed by seed, so the observer changed nothing.

## By the rule written beforehand: a cost is shown

| | S (signals) | N (none) | S below N |
|---|---|---|---|
| alive at day 48, seeds 11–18 (5.2) | 121 | 152 | 20.4%, 6 of 8 seeds |
| alive at day 48, seeds 19–26 (fresh) | 110 | 128 | 14.1%, 6 of 8 seeds |
| all 16 seeds | 231 | 280 | 17.5% |

- **Part 1 (fresh seeds):** S at least 10% below N and below in at least 6 of 8: met (14.1%, 6 of 8).
- **Part 2 (16 seeds, exact two-sided sign-flip on N − S):** p = 0.0094: met.
- So, as preregistered: **signals as built cost founders' lives by day 48**, about one in six of those who would be alive. Reported for openness, not part of the rule: the fresh seeds' test by themselves gives p = 0.14 (differences 4, 4, −4, 5, −1, 3, 1, 6), so the 16-seed result leans on seeds 11–18, the seeds that raised the question.
- **Secondary, deaths by animals:** S 105 against N 101 on the fresh seeds (above in 5 of 8): the gap does not hold; 240 against 206 on all 16 (p = 0.11).

Deaths in days 1–48, all 16 seeds, S against N: starvation 770 and 770, animals 240 and 206, dehydration 195 and 187, hypothermia 40 and 30, poisoning 60 and 59, blows 53 and 57, infection 5 and 10, hyperthermia 3 and 0, shock 4 and 0. The 51 extra deaths are spread over several causes, none of them starvation.

## The follow-back: the route is not at signals

Of 233 deaths by animals followed in S (of 240 in the tally) and 201 in N (of 206):
- **Every victim was alone by the animal's rule** (no body of 20 kg lean within 50 m of a cat's victim, 100 m of a wolves'), in both arms; the nearest body was a median 1,127 m off in S and 1,080 m in N. 4% were moving. 70% (S) and 77% (N) were taken at night; at the bite most were eating (S 97, N 81) or asleep (70, 72). Cats killed 121 and 114, wolves 112 and 87, aurochs none.
- **The dead had not been signalling:** 3 of 233 had been in a signal act in their last 24 hours, and 4 had been signalled at; 114 (48.9%) had ever signalled, about the share of all founders who ever do (396 of 800 in 5.2).
- **Neither arm is more alone:** founders had no one within 50 m in 90.9% of night ticks in both arms, and 88.5% (S) against 88.6% (N) of day ticks. Per 1,000 founder-nights alone, cats killed 6.49 in S and 5.95 in N.
- Within S, deaths by animals per 1,000 founder-days: 4.16 before a founder's first signal, 5.77 after it. Not a cause: later days hold more wasted bodies, and those who signal are those who live longer.

## Added after the results (not preregistered)

- **Wolves kill wasted bodies:** 109 of S's 112 killed by wolves and 85 of N's 87 had under 30 kg lean (median 27.3 and 27.5 kg), the size §2.17 lets wolves take (Linnell et al. 2002); 4 and 2 were lame. Cats' victims a median 31.9 and 32.9 kg.
- **The gap opens late:** founders alive on all 16 seeds were level through day 24 (S 1,137, N 1,138) and split in days 24–40, the starvation die-off: 52 fewer in S by day 32, 62 by day 40, 49 by day 48 (S below N in 9, 13 and 12 seeds). All but 2 of 5.2's signals were begun in days 1–48; when within them was not measured.

## What it means

The cost is real by the rule, about 17% of founders alive at day 48, and is not paid at signals: the dead were alone, not signalling, and the arms spend the same share of time alone. What stands out is when it shows (the die-off after day 24) and who pays (bodies wasted under 30 kg lean, taken by wolves and cold before starvation takes them, with starvation itself level). That fits S's founders being slightly worse fed going into the die-off, so that more of them cross into wasting. The time spent signalling (0.2% of awake ticks) seems too small to do that alone. A softmax that holds one more candidate per person in view whenever a body has something to say (`choice.ts`, §6.8.1) takes a share from every other act at each such decision. That share is a way it could. Neither is measured here; side item 28 measures it with 4.4h's instrument.

Nothing is tuned (T4): a cost of a mechanism is a finding about the mechanism, not something to correct toward survival. 5.3 measures founders against N with this cost named, and reports S beside it.
