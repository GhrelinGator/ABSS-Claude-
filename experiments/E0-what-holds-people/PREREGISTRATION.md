# E0: what holds people together — preregistration

Written 2026-12-27 by Opus 5.6 (the owner's chat session, [F]; D-136, D-139), after two rehearsals on throwaway valleys (seeds 901 and 902) and before any valley of the experiment has been raised. The owner said go the same evening. It is made from `PLAN.md`; where the two differ, this one binds. Everything scripted is experiment only and never a setting (`lib.ts`); nothing in `src/sim/` differs from `main`.

## Question
The owner's essay says society forms through love, through material need, and through outside danger. Raised to a second generation and then left alone, do people stay with one another for any of these, alone or together? Does it last when the reason is gone? When they must leave, do they leave together?

## Valleys and people
- **Seeds 1001 upward,** never looked at: the first 24 that have a site (dry land with no river, lake or spring within 2.5 km, 5 km from the map's edge, the one with most food standing within 1 km). Map 256 × 256 cells; the Hadza's temperatures.
- **Home** is an oasis: a pool, and nut trees in the nine cells around it that bear 600 kg each dawn. It is the only water people can find or see; the world's own rivers, lakes and rain pools are there for its plants and animals.
- **Eight women and eight men,** blank minds, founders' genes, arrive hungry and thirsty.
- **The net** (`E0` in `lib.ts`): fat held at 6.5% of body mass and lean at 92% of what the body built; water missing held at 10% of body mass (15% kills); everyone kept warm; bleeding, blood loss, a wound's infection and poison held short of killing; no wolves or big cats. It gives without teaching: what it changes in a felt drive is taken out of what the act under way is credited with. The first drink of a thirsty life is put to the lips, once.
- **Births** natural, at most one in 30 days; infants go with their mothers to age 2.5.
- **Everyone is brought home at dusk** for 25 years; from year 6 one in four, drawn afresh each dusk, is left to find their own way.
- **Love is on** while they are raised: bonds at full rate in everyone, and each misses the three they have spent most time with (touch and childhood counting more, `closestOf`), a bond *b* at 0.46 × *b*, instead of everyone they know (Q30).

## Futures
Each raised village is saved and opened 24 times, down to each memory (`futures.ts`). No one is brought home any more. The net, the spacing of births and the carrying of infants go on.

| | futures | years |
|---|---|---|
| gates open: need (none: kept fed and watered anywhere; met in many places: an oasis every 500 m; met only at home) × love (on; off: no bonds, nothing missed) × danger (none; the valley's own wolves and big cats, put back as they were on its first day) | 12 | 3 (many places: 5) |
| strangers (all they know of one another wiped as the gates open and every dusk), need met only at home, and no need | 2 | 3 |
| the reason gone: the five futures with home the only oasis, then oases in many places | 5 | 2 more |
| home runs dry and bare, eight oases 2.5 km off in eight directions: love, no love, strangers | 3 | 1 |
| the first future again with other dice (the size of luck) | 2 | 3 |

## Measures (`watch.ts`, `src/analysis/detectors/together.ts`, `pecking.ts`; each with a scripted positive control and a null in `tests/unit/`)
- **Company beyond chance** (people hold people): the share of waking hourly samples in which a person of 6 or older has someone (not a carried infant) within 50 m, less the same share when everyone else is put where they were at that hour one, two and three days before and after. A crowd that shares a place and its hours scores 0.
- **Home at night** (the place holds people): of everyone of 6 or older there when the gates opened, the share alive and within 400 m of home at 21:00. The dead count as gone.
- **Leaving together:** over each person's first arrival at a well in the first three days, the share of pairs who reach the same one within 30 minutes.
- **Giving along bonds:** the receiver's bond over what a choice blind to it would give, among those the giver could have given to (D1, `DESIGN.md` §8.4.2).
- **A pecking order:** of blows between those 14 or older, threes in line, and directions that last from one half-year to the next, each against a coin and against everyone keeping how much they gave and received.
- Reported, not tested: couples (D2), the same company more than 500 m from home, distance from home, drives, deaths, the net's share.

## Tests
One number a valley, a difference between copies of one village; two-sided sign-flip over valleys; **Holm over the ten at 5%** (`analyse.ts`). Years are the third after the gates open unless said.

1. Need met only at home holds people **in place**: home at night, only home − many places.
2. Need met only at home holds people **to each other**: company beyond chance, only home − many places.
3. **Love** holds people to each other: love − no love, over need and danger.
4. Love **against strangers**: with home the only oasis and with no need.
5. **Danger** holds people to each other: danger − none, over need and love.
6. **Love and home together** do more than each alone.
7. **It lasts when the reason is gone:** company in the fifth year, after three years of a reason and two without − never having had one.
8. **Leaving, they leave together:** love − strangers.
9. **Food goes along bonds,** over the futures with love (valleys with 20 informative gives or more; under 12 such valleys: not testable).
10. **There is a pecking order:** the lesser of the two signs over the greater of their two nulls (valleys with 10 threes and 10 pairs or more in a future; under 12: not testable).

## What I expect
PREDICTIONS

## What would count as what
- A test passes at Holm p < 0.05 in the direction named. "Not shown" is not "absent": the spread says how small an effect 24 valleys could have seen, and it is given.
- **3, 4, 7, 8, 9 or 10 passing is a claim about society.** It is shown to the owner with its null before it is called anything, and the write-up waits for him (`CLAUDE.md`). 1, 2, 5 and 6 are findings about reasons.
- What each answer changes next: the table in `PLAN.md`.

## Checks, before the tests are read
1. **Raising:** at least 20 of the 24 have 30 people or more at the end, five or more in each of under 10, 10 to 17, and grown. If not: stop, mend the net, new seeds. All 24 are analysed whatever their size, except one with fewer than 16 people, which the next seed replaces.
2. **The script is not the parent:** over the last six years of raising, a quarter or less of the food and of the water of those 6 or older comes from the net, as a mean over valleys. If not: say so first, and call the experiment weak.
3. **Danger was there:** wolves or cats landed at least one attack a village-year in the danger futures. If not: test 5 is "not tested".
4. Futures are bit-for-bit repeatable, and a village saved and opened under the same rules lives on exactly as it would have (`tests/unit/e0-script.test.ts`).

## Left out of this run
Learning from others (raising with watching off, founders taken out) and pulling the supports by degrees, both in `PLAN.md`: a second part, on these same villages.
