# Results: luck, amnesia, and starting close (2026-12-25, D-126)

Predictions and rules are in `preregistration.md`, committed (`5b75294`) before any of these runs. Numbers in full: `logs/analysis.md`. The ordinary run of every group reproduces 5.4's founders exactly (23, 13, 15, 15, 24, 11, 21, 19 alive at day 48). Nothing in `src/` changed and nothing social is claimed.

## In short

1. **Luck decides most of who lives.** 84.5% of the variance in founders' fates is luck, 15.5% the founder's own. Two arms of eight groups must differ by about **31 of 800** alive at day 48 to be told from chance. Several past comparisons did not.
2. **Learning is what keeps survivors alive.** With everything learned wiped after a year, 11.6% live another year, against 33.2% (0.35 times, p = 0.0001). The rule for "learning kept them alive" is met.
3. **Starting close does not end the isolation.** Placed within 100 m or within 3 km, founders are equally far apart by the end of the year. The rule is not met.

## 1. Luck

| | predicted | found |
|---|---|---|
| sd of a group's number alive | 3–5 | 2.8–5.2 |
| sd of eight groups' sum | 9–13 | 11.0 (mean 148) |
| difference two arms need | 25–36 | 31 |
| the founder's share | 5–20% | 15.5% |
| of it, sex and fat | most | 66% (sex alone 39%) |

The same 100 people in the same place and weather end the year as 18 or as 39 alive (group 11). No founder of 800 lived in all 20 throws, and 162 lived in none.

**Past comparisons on eight groups, read against 31** (alive at day 48; one comparison at a time, and "chance" means not told from it, not shown to be nothing):

| comparison | alive | difference | |
|---|---|---|---|
| 4.4j, the gut's measured rates (D-112) | 156 against 107 | 49 | holds |
| approach and avoid ending early (D-106) | 56 against 103 | 47 | holds |
| restlessness at 0 (D-111; one of four arms) | 149 against 107 | 42 | above it, weaker for being picked from four |
| 5.2, signals on (D-119) | 121 against 152 | 31 | on the line |
| survivors' dials (D-101) | 136 against 112 | 24 | chance |
| 4.4f, need speeds up learning (D-107) | 116 against 97 | 19 | chance |
| breath counts shivering (D-103) | 103 against 119 | 16 | chance |
| 4.4g, fat's spread (D-108) | 111 against 116 | 5 | chance |
| the shell (D-109) | 107 against 111 | 4 | chance |

On sixteen groups the line is about 43: signals' cost on 5.2's founders (231 against 280, D-120) is just over it, and on today's founders (264 against 278, D-124) well under. None of the preregistered verdicts changes; what changes is how much weight a difference of 10 to 30 can bear.

**For later experiments:** throwing the dice again is cheap (`rethrow` in `run.ts`). With five throws an arm the line falls to about 14.

## 2. Amnesia

| | kept all | memory wiped, skill kept | all wiped |
|---|---|---|---|
| alive 48 days later (264 people, 3 throws) | 33.2% | 18.7% | 11.6% |
| eaten ÷ spent, first ten days | 1.00 | 0.73 | 0.52 |
| deaths of starvation / thirst | 293 / 72 | 340 / 152 | 413 / 162 |

- Same bodies, same places, same moment: only what they had learned differs. So those who live through the first year are not just the lucky or the fat; they have learned to live.
- Thirst doubles once memory goes, with skill or without.
- **Predictions:** kept 0.33 (right); wiped about half of it (it was a third); memory alone close to everything (wrong: practised skill is worth about as much again, 0.35 against 0.56 of the kept); the wiped eating a third as much of their need (it was half).

## 3. Starting close

In the kept world, 100 m against 3000 m: awake time with someone within 60 m in days 41–48 **0.13 against 0.13** (needed twice), signals delivered **107 against 74** (1.4 times; needed twice). Not met, as predicted.

- **They scatter at once.** Started within 100 m, the nearest other person is already a median 305 m off over the first eight days, and 1.1 km by the last, as from any start.
- No word is understood alike by two living persons at any of six readings, from any start.
- **Predictions wrong:** company was not high even at first (0.24 of awake time in the first eight days), blows did not clearly rise (36, 41, 47, 44), and starting close did not cost lives beyond chance in the plain world (131 against 141).
- **What it means for side item 29:** where people start is ruled out. Being near others is not held on to, so what a mind gets from company, and what draws it off, is the thing to measure.

## Limits

The kept world feeds without eating. The amnesia arms start from bodies already a year in, so 11.6% is not a founder's first-year chance (18%). Luck was measured at day 48 on the pipeline before 4.4l; a change that shifts survival a lot shifts the line with it.
