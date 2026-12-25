# 5.5 checks: seeds 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 48 days, 100 founders

Written by `analyse.ts` from `out/`. S: the real pipeline (5.4 as built); N: `{ signals: false }`; C0: `{ coining: false }`; L0: no darkness penalty to sight.

## Runs

| seed | S alive d48 | N | C0 | L0 | S hash |
|---|---|---|---|---|---|
| 11 | 23 | 29 | 21 | 24 | `1afc1a6c03bc` |
| 12 | 13 | 12 | 8 | 9 | `14030249403c` |
| 13 | 15 | 18 | 19 | 22 | `5fae81234b9f` |
| 14 | 15 | 20 | 18 | 18 | `cbf57922621e` |
| 15 | 24 | 26 | 25 | 18 | `6aa2b34e88b2` |
| 16 | 11 | 17 | 14 | 18 | `f54f8dcb6ba3` |
| 17 | 21 | 25 | 20 | 15 | `60c59031d95c` |
| 18 | 19 | 14 | 19 | 13 | `b2d96014e459` |
| 19 | 12 | 15 | 16 | 8 | `66e67e00ffb0` |
| 20 | 15 | 13 | 10 | 12 | `a41e8a11023d` |
| 21 | 21 | 18 | 17 | 19 | `c99eb6e8db3b` |
| 22 | 12 | 17 | 25 | 13 | `459cf9ff8bd1` |
| 23 | 4 | 9 | 7 | 7 | `041df76c5482` |
| 24 | 16 | 14 | 14 | 11 | `53d4bb56887b` |
| 25 | 25 | 14 | 16 | 15 | `d54aa5836c93` |
| 26 | 18 | 17 | 18 | 16 | `f08d385a80be` |
| **sum** | **264** | **278** | **267** | **238** | |

Recorded against the tallies (S, all seeds): signals begun 2580 against 2580; messages taken in 148 against 148.

Deaths in days 1–48 by cause:

| cause | S | N | C0 | L0 |
|---|---|---|---|---|
| starvation | 753 | 757 | 764 | 783 |
| dehydration | 205 | 210 | 226 | 207 |
| hyperthermia | 1 | 0 | 0 | 1 |
| hypothermia | 46 | 30 | 33 | 34 |
| shock | 8 | 0 | 10 | 1 |
| infection | 11 | 7 | 8 | 15 |
| old age | 1 | 1 | 1 | 1 |
| poisoning | 45 | 50 | 60 | 43 |
| animal | 220 | 222 | 189 | 242 |

## D5, lexicon convergence

Minimum (pooled pairs of living minds understanding the same token at day 48 at least 20, and a shared token in at least 4 of S's seeds): pairs 0, seeds with a shared token 0. **Not met: not testable at this size.**

S at day 48: 32 readings (tokens understood, summed over minds), 0 tokens understood by two or more, 0 pairs, 0 alike; expected under the shuffled-token null 0.00, p 1.0000 (reported, not tested).
(2) per-seed alike − expected, S against C0: S 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00; C0 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00; U 128, p 1.0000 (reported, not tested).
C0 at day 48: 0 readings (no token exists with nothing coined). L0: 46. N: 0.
Described, any day of 48 (S, per seed): the most tokens understood by two or more living minds median 0, 0–0; the most pairs median 0, 0–0; the most readings median 15.5, 8–38.

## Dialects

Not run, as preregistered: the harness starts founders in one disc, and dialects presuppose tokens shared within a region (D5).

## D9, absent referents by light

Minimum (pooled over S: at least 20 messages begun at night, 20 by day and 20 with an absent referent): night 304, day 2276, absent 402. **Met.**

| arm | by day (absent / n) | night, away from fire | night, near fire | absent share by day | at night |
|---|---|---|---|---|---|
| S | 363 / 2276 | 39 / 304 | 0 / 0 | 0.159 | 0.128 |
| C0 | 0 / 2439 | 0 / 300 | 0 / 0 | 0.000 | 0.000 |
| L0 | 302 / 1902 | 36 / 296 | 0 / 0 | 0.159 | 0.122 |

(1) S, absent messages at night 39 against 47.13 expected under the shuffled-night null, p 0.9315.
(2) per-seed night − day absent share, S against L0: S -0.11, 0.31, 0.02, -0.11, 0.03, -0.15, -0.05, -0.19, -0.11, 0.22, -0.16, -0.07, -0.01, -0.04, 0.07, -0.01; L0 -0.14, 0.10, 0.08, 0.01, -0.11, -0.11, -0.08, -0.05, 0.02, 0.26, -0.09, -0.03, -0.06, -0.05, -0.11, 0.36; U 118, p 0.6489.
Near fire: 0 messages at night near a fire in S (minimum 20): **not testable at this size**.
Described (S): 2580 messages, 6772 slots, 3765 pointed at, 437 with a token.

## Recruiting

Minimum (pooled over S: at least 20 messages taken in followed within 6 hours by the listener beginning a strike on a deer or aurochs group): 1 of 148. **Not met: not testable at this size.**

(1) share followed by such a strike: S after a message taken in 0.0068 (1/148); N after attending a person within 23 m 0.0056 (17/3034); p 0.5748 (reported, not tested).
Described: S after attending a person within 23 m 0.0030 (8/2627).
(2) deer and aurochs killed by persons a seed, S against N: S 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0; N 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0; U 128, p 1.0000 (reported, not tested).

| arm | strikes begun on deer or aurochs | on wolves or cats | deer killed | aurochs killed | wolves and cats killed |
|---|---|---|---|---|---|
| S | 1049 | 88 | 0 | 0 | 0 |
| N | 918 | 54 | 0 | 0 | 0 |
| C0 | 1016 | 59 | 0 | 0 | 0 |
| L0 | 1331 | 98 | 0 | 0 | 0 |
