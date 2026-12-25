# Results: P5 decoding, 5.3's decoding and lexicons described in founders' lives

- **Run:** 2026-12-24, unattended (5.3, [O] on Opus), after `preregistration.md`. `src/sim/` as at `7f555ba` on `milestone-5.3`.
- **Script:** `decode.ts` (D on seeds 11–26 and N on 11–12, 48 days; S and N for all 16 seeds read from `experiments/P5-signal-cost/logs/analysis.md`).
- **Logs:** `logs/runs.txt` (one line a run), `logs/analysis.md` (the summary).
- **Nothing is claimed.** Lexicon convergence (D5) is 5.5's preregistered check; this is a description.

## What happened

1. **Every message taken in is decoded, at once.** 174 messages were taken in on 16 seeds (58 on seeds 11–18, as in 5.2) and all 174 were decoded at the listener's next look, two ticks after taking in (the attend ends at the next act step, and the look follows); none was lost with its listener or overwritten before a look.
2. **Pointings and mimes are read.** 244 of 254 pointings were decoded (96%; day 96%, night 97%: messages are taken in within 23 m, and most point at the speaker itself or the place it stands in), and 165 of 174 mimes (95%): the listener's look named the speaker in almost every case.
3. **Tokens are heard too seldom to mean anything.** 31 tokens were heard in 174 messages; 3 with their pointing decoded (grounded), and 2 of those read to a meaning. The other 28 were heard with nothing pointed at and shared among several candidates, so none reached a meaning from its one hearing (§6.8.5 as corrected, T-045).
4. **Almost no one says a heard token.** Of 497 slots said by token, 2 (one speaker, seed 23) carried a token first said by someone else.
5. **Lexicons at day 48:** 34 of the 231 living minds hold any entry (64 entries, 54 tokens, 50 understood: their own coinages, each bound at weight 1); no token means something to two living minds; none of the tokens understood was learned by hearing.
6. **Founders alive at day 48: D equals S on every one of the 16 seeds** (231 and 231; deaths by cause identical, starvation 770 and animals 240 in both); N re-run on seeds 11 and 12 gives 28 and 11, as in `P5-signal-cost`, so `signals: false` is unchanged. Decoding draws nothing and changes only lexicons and which tokens are said, so through day 48 it changed no death. D-120's cost (S 17.5% below N) is carried unchanged by D.

## Against the predictions

1. At least 90% decoded: 100%. The count, 174, is above the predicted 100–140 (seed 23 alone took in 47); most within two ticks: all.
2. At least 70% of pointings decoded: 96%. **Fewer at night: not so** (97% against 96%), since a listener taking a message in is already within 23 m and nearly always within the 7.5 m at which a dark look tells who, or the pointing is at the listener itself.
3. Tokens heard under 40 (31), grounded under 5 (3), read under 10 (2): as predicted.
4. Tokens said from another 0–2: 2.
5. Tokens understood by two or more of the living 0–2: 0.
6. D within about 15% of S and below N: identical to S, 17.5% below N.

## What it means for 5.4 and 5.5

Decoding works as designed on what reaches it, but at the founders' density and contact Floor 1 carries about 11 messages a seed in 48 days, and 2 tokens. Lexicons cannot converge on that: 5.5's D5 is likely to be not testable at this size, as Phase 4's checks were (D-118). 5.4 builds transmission and credibility as designed and measures again; nothing is tuned toward contact or meaning (T4). The meaning rule was corrected before any run (T-045): as 5.1 wrote it, no token heard without a pointing could ever mean anything.
