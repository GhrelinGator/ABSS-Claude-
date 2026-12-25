# Preregistration: P5 decoding, 5.3's decoding and lexicons described in founders' lives

- **Date written:** 2026-12-24, before any run of `decode.ts` (unattended run, 5.3, [O] on Opus).
- **Commit:** the branch `milestone-5.3` at the commit that adds this file; `src/` as at `7f555ba` (decoding, the lexicon rule as corrected by T-045, the lexicons observer).
- **Author/model:** Claude Opus 5.5.

## Question

5.3 decodes the messages 5.2 lets founders take in (`DESIGN.md` §6.8.5–§6.8.6). In 5.2, 58 messages reached anyone in 8 seeds' first 48 days. How many messages are decoded, how much of each, does any token come to mean anything to anyone, and does anyone come to say a token it heard? A description within founders' lives (D-113): nothing social is claimed and nothing is tuned (T4). Lexicon convergence (D5) is 5.5's check, not this one.

## Conditions

| Condition | What changes | Everything else |
|---|---|---|
| D | the pipeline as built in 5.3 (signals on, decoding) | identical |
| N | `mindSystem(createMemory, { signals: false })` (§6.8.11's null) | identical |
| S | 5.2 as built (`main` before 5.3): not re-run; its numbers are read from `experiments/P5-signal-cost/logs/analysis.md` | |

Seeds 11–26, 100 founders in a 3 km disc, Lake Eyasi's temperatures (D-068), 48 days (all but 2 of 5.2's 1,016 signals fell in days 1–48). D runs on all 16 seeds. N runs on seeds 11 and 12 only, to confirm that `signals: false` is unchanged by 5.3: it must give 28 and 11 alive at day 48 as in `P5-signal-cost`, or the script or the switch is wrong. A read-only observer after the mind system records what is listed below and draws nothing.

## Measures (D)

1. Messages taken in; messages decoded; ticks from taking in to decoding (median); messages lost (the listener died or the message was overwritten before a look).
2. Pointings heard and decoded; mimes heard and decoded (a mime is decoded only when the look names the speaker); each split by day (06:00–18:00) and night.
3. Tokens heard, grounded (heard with their slot's pointing decoded), and read to a meaning.
4. Slots said with a token whose first sayer in the run was someone else (production from a heard token).
5. At day 48, the `lexicons` observer: living minds holding any entry, entries, tokens, tokens understood, tokens understood by two or more of the living, and how many such pairs read them alike.
6. Founders alive at day 48 and deaths by cause in days 1–48, D beside S and N (S and N from `P5-signal-cost` for all 16 seeds; N re-run on 11 and 12).

## Predictions (written before any run)

1. Messages decoded are at least 90% of those taken in, about 100–140 over 16 seeds, most within two ticks of taking in.
2. At least 70% of pointings heard are decoded (most point at the speaker itself or its place, named within 23 m); fewer at night, when a look tells who only within 7.5 m.
3. Tokens heard: under 40 over 16 seeds; grounded: under 5; read to a meaning: under 10. Most tokens are coined for absent referents and heard with nothing pointed at, so a single hearing among several candidates gives no meaning (§6.8.5 as corrected).
4. Slots said with a token first said by someone else: 0–2.
5. At day 48, tokens understood by two or more of the living: 0–2. Lexicons cannot converge at this contact; nothing about convergence can be said.
6. Founders alive at day 48: D within about 15% of S's 231 on the same 16 seeds (decoding changes behaviour only through the tokens said, which change coining draws), and below N's 280.

No threshold decides anything here: this is a description, read against these predictions in `results.md`.
