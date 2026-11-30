# The per-individual ledger without co-rearing: what founders' ledgers hold (side work 11, 2026-11-30)

A description, not an experiment: no null model, no preregistered threshold, nothing social claimed. An entry is what one agent perceived of another (`DESIGN.md` §5.10), not a tie between them.

**Setup.** `node experiments/P4-ledger/ledger.ts 100 20 <seed>`: 100 founders in a 3 km disc, 20 days, the Hadza's temperatures (D-068), seeds 11–18, on this branch and on `main` (`seeds/ledger-<seed>.txt`, `seeds/main-<seed>.txt`).

## Behaviour is unchanged

On every seed the fingerprint printed by both versions is the same to the last digit: who is alive at day 20, deaths by cause, a digest of every act tally, and a digest of every living founder's id and position (599 of 800 alive, as in D-077). Nothing reads the ledger, and it draws no random numbers.

## What the ledgers hold at day 20

| Seed | Alive | Persons known a mind | Minds knowing anyone | Hours seen an entry | Share of it seen eating | Gives done (all 20 days) | Entries with a give | Blows on persons | Entries with harm (mean harm) |
|---|---|---|---|---|---|---|---|---|---|
| 11 | 80 | 3.3 | 0.94 | 5.7 | 0.10 | 40 | 56 | 249 | 46 (0.24) |
| 12 | 48 | 3.9 | 0.96 | 6.6 | 0.10 | 63 | 46 | 219 | 38 (0.44) |
| 13 | 76 | 4.1 | 0.93 | 5.4 | 0.10 | 46 | 62 | 185 | 44 (0.26) |
| 14 | 82 | 8.9 | 0.91 | 11.5 | 0.11 | 139 | 194 | 620 | 166 (0.24) |
| 15 | 88 | 4.7 | 0.90 | 10.5 | 0.14 | 87 | 108 | 281 | 72 (0.27) |
| 16 | 89 | 5.0 | 0.88 | 11.5 | 0.20 | 72 | 82 | 684 | 85 (0.38) |
| 17 | 55 | 8.9 | 0.96 | 10.0 | 0.10 | 147 | 135 | 525 | 79 (0.26) |
| 18 | 81 | 3.5 | 0.86 | 10.4 | 0.19 | 110 | 81 | 339 | 58 (0.20) |

Entries are counted among the living only; a give writes two entries (giver and receiver) and repeated gives between the same two write none new.

**Read plainly:** founders scattered over a 3 km disc meet few others. At day 20 a founder knows 3–9 persons and has seen each for 5–12 hours in all, against some 300 hours awake. A look at noon names 0.25–0.32 persons on average (`bench/ledger-look.ts`, seed 14 on days 2 and 10, seed 17 on day 19). Persons are seen eating about a tenth to a fifth of the time they are seen. On average a ledger fills 3–9 of its 64 places. Whatever later reads them (attachment, copying, credibility) will read thin records unless founders come to spend more time near one another, which nothing makes them do.

## Cost

`bench/ledger-look.ts`: crediting a look with 16 persons named among 64 held (the most a look names, a full ledger) costs about 0.8 µs. At founders' 0.25–0.32 persons named a look, the cost is under the noise of a look (about 1.5–4 µs on the 2-core sandbox). Whole 20-day runs could not resolve it: seed 14 took 8.2 and 7.8 s with the ledger against 7.5 and 8.2 on `main`, alternated.
