# 5.3 decoding described: seeds 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 48 days, 100 founders

Written by `decode.ts summary` from `out/`. D: signals and decoding as built in 5.3; S: 5.2 as built and N: `{ signals: false }`, both from `experiments/P5-signal-cost/logs/analysis.md`; N re-run here on the seeds marked.

## Founders alive at day 48

| seed | D | S (5.2) | N | N re-run |
|---|---|---|---|---|
| 11 | 22 | 22 | 28 | 28 |
| 12 | 8 | 8 | 11 | 11 |
| 13 | 17 | 17 | 24 |  |
| 14 | 15 | 15 | 12 |  |
| 15 | 11 | 11 | 18 |  |
| 16 | 12 | 12 | 22 |  |
| 17 | 12 | 12 | 14 |  |
| 18 | 24 | 24 | 23 |  |
| 19 | 12 | 12 | 16 |  |
| 20 | 14 | 14 | 18 |  |
| 21 | 22 | 22 | 18 |  |
| 22 | 13 | 13 | 18 |  |
| 23 | 13 | 13 | 12 |  |
| 24 | 10 | 10 | 13 |  |
| 25 | 15 | 15 | 16 |  |
| 26 | 11 | 11 | 17 |  |
| **sum** | **231** | **231** | **280** | |

D against S: 0.0% (D above S in 0 seeds, below in 0). D against N: -17.5%.

Deaths in days 1–48 (D): starvation 770, dehydration 195, hyperthermia 3, hypothermia 40, shock 4, infection 5, old age 1, poisoning 60, animal 240.

## Decoding (D, all seeds)

| Measure | Sum | Day (06–18) | Night |
|---|---|---|---|
| messages taken in | 174 | 118 | 56 |
| messages decoded | 174 | 114 | 60 |
| pointings heard | 254 | 162 | 92 |
| pointings decoded | 244 | 155 | 89 |
| mimes heard | 174 | 114 | 60 |
| mimes decoded (the speaker named) | 165 | 107 | 58 |
| tokens heard | 31 | 20 | 11 |
| tokens grounded (heard with their pointing decoded) | 3 | 0 | 3 |
| tokens read to a meaning | 2 | 0 | 2 |

Ticks from taking in to decoding (messages not followed at once by another): median 2, 157 of 157 within two ticks, longest 2; 17 were decoded or overwritten in a tick that brought the listener another. Messages lost with their listener: 0; waiting at the end: 0; so overwritten before a look: 0.
Pointings decoded of heard: 96% (day 96%, night 97%). Mimes decoded of heard: 95%.

## Saying and lexicons (D)

Signals begun: 2626; delivered: 121; tokens made up: 311; slots said by token: 497; of them a token first said by someone else: 2, by 1 speakers.

At day 48, the `lexicons` observer (sums over seeds):

| living minds | holding any entry | entries | tokens | understood | understood by 2+ | such pairs | pairs alike |
|---|---|---|---|---|---|---|---|
| 231 | 34 | 64 | 54 | 50 | 0 | 0 | 0 |

Tokens understood at day 48 whose first sayer was someone else (learned by hearing): 0.
