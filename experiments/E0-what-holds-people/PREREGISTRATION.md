# E0: what holds people together — preregistration

Written 2026-12-27 by Opus 5.6 (the owner's chat session, [F]; D-136, D-139, D-140), after rehearsals on throwaway valleys (seeds 901–912) and **before any valley of the experiment has been raised**. It is made from `PLAN.md`, which the owner said go to; where the two differ, this one binds. Everything scripted is experiment only and never a setting (`lib.ts`); nothing in `src/sim/` differs from `main`.

## Question
The owner's essay says society forms through **love**, through **material need**, and through **outside danger**. Raised to a second generation and then left alone, do people stay with one another for any of these, alone or together? Does it last when the reason is gone? When they must leave, do they leave together?

## Valleys and people
- **32 valleys: seeds 1001 to 1032,** the first 32 from 1001 upward that have a site (dry land with no river, lake or spring within 2.5 km, 5 km from the map's edge, the one with most food standing within 1 km; `sites.ts`). Only the site was looked for; nobody has lived in them.
- **Home** is an oasis: a pool, and nut trees in the nine cells around it that bear 600 kg each dawn. It is the only water people can find or see; the world's own rivers, lakes and rain pools are there for its plants and animals. There are no wildfires: one kills a village whole and says nothing about what holds it together.
- **The eight youngest women and eight youngest men** of the 80 founders a valley draws, blank minds, arriving hungry and thirsty.
- **The net** (`E0` in `lib.ts`) holds people at an edge, short of dying: fat at 6.5% of body mass and lean at 92% of what the body built; water missing at 10% of body mass (15% kills); everyone kept warm; bleeding, blood loss, a wound's infection and poison short of killing, blows and gores included; no wolves or big cats. It gives without teaching: what it changes in a felt drive is taken out of what the act under way is credited with.
- **First meals are shown.** As a mother puts food to a weaned child's mouth, the first three deep drinks and three deep meals of a life after age 2.5 are put to the lips, beside a pool or a bearing nut tree.
- **Births** natural, at most one in 30 days; infants go with their mothers to age 2.5.
- **Everyone is brought home at dusk** for 25 years; from year 6 one in four, drawn afresh each dusk, is left to find their own way.
- **Love is on** while they are raised: bonds at full rate in everyone, and each misses their **closest three**, those they have spent most hours in contact with (touch, nursing, carrying), a bond *b* at 0.46 × *b*, instead of everyone they know (Q30).
- Each valley is raised a second time with no one learning by watching (part 1 of the plan; an estimate).

## Futures
Each raised village is saved and opened 29 times, down to each memory (`futures.ts`). No one is brought home any more. The net, the shown first meals, the spacing of births and the carrying of infants go on.

| | futures | years |
|---|---|---|
| gates open: need (not felt: kept fed and watered anywhere; met in many places: an oasis every 500 m; met only at home) × love (on; off: no bonds, nothing missed) × danger (none; the valley's own wolves and big cats, put back as they were on its first day, whose bites can kill) | 12 | 5 (many places: 8) |
| strangers (all they know of one another wiped as the gates open and every dusk), need met only at home, and not felt | 2 | 5 |
| who is missed: everyone known, as the simulation has it; and the three seen most, instead of the three most held; need met only at home, and not felt | 4 | 5 |
| the reason gone: the five futures with home the only oasis, then oases in many places | 5 | 3 more |
| home runs dry and bare, eight oases 1 km off in eight directions: love, no love, strangers | 3 | 1 |
| the control: no need, no love, and every dusk each is set down beside the one they were closest to | 1 | 5 |
| the first future again with other dice (the size of luck) | 2 | 5 |

And on the first eight valleys, everyone still brought home at dusk: each of six supports (food, water, warmth, healing, poison, no predators) giving 75, 50, 25 and 0% of what it would, one at a time (without the last, the valley's own predators come back), and all of them whole; 4 years.

In all 31 lives a valley and 185 village-years, 56 and 285 on the first eight: **1,192 village lives and 6,720 village-years,** about 300,000 years of lived life.

## Measures (`watch.ts`, `DESIGN.md` §8.6; each with a scripted positive control and a null in `tests/unit/`)
Read over the **third to fifth years** after the gates open (two years for the raising's habits to wear off), and over the second and third after the reason went.
- **Home at night** (the place holds people): of everyone of 6 or older there when the gates opened, the share alive and within 400 m of home at 21:00. The dead count as gone.
- **Company as lived:** the share of waking hourly samples in which a person of 6 or older has someone (not a carried infant) within 50 m.
- **Company beyond chance** (people hold people): the same, less what it would be if everyone else were where they were at that hour one, two and three days before and after. A crowd that shares a place and its hours scores 0.
- **Near their own:** of waking time, the share within 50 m of each of the three they were closest to as the gates opened, less the share within 50 m of each other person. 0 for a crowd, however full.
- **Leaving together:** over each person's first arrival at a well in the first ten days, the share of pairs who reach the same one within 30 minutes.
- **Giving along bonds:** the receiver's bond over what a choice blind to it would give, among those the giver could have given to (D1, `DESIGN.md` §8.4.2).
- **A pecking order:** of blows between those 14 or older, threes in line, and directions that last from one half-year to the next, each against a coin and against everyone keeping how much they gave and received.
- Reported, not tested: couples (D2), distance from home, drives, deaths, the net's share, how many live mostly off it.

## Tests
One number a valley, a difference between copies of one village; two-sided sign-flip over valleys; **Holm over the fourteen at 5%** (`analyse.ts`, tried on made-up valleys with known answers).

1. Need met only at home holds people **in place**: home at night, only home − many places, over love and danger.
2. ... **to each other**: company beyond chance, the same comparison.
3. **Love** holds people **in place**: home at night, love − none, over need and danger.
4. ... keeps them **in company**: company as lived.
5. ... **to each other, not only to a place**: company beyond chance.
6. ... **by their own**: near the closest three over near anyone else.
7. Love **against being strangers every morning**: company as lived, need met only at home and not felt.
8. Missing **the closest three, against missing everyone** as the simulation has it: company as lived, the same two needs.
9. **Love and home together** do more than each alone: company as lived, love − none with home the only oasis, less love − none with oases in many places.
10. **Danger** holds people to each other: company beyond chance of the same people, those alive to the end of the fifth year in both copies, danger − none. (Whoever is alive in each copy cannot be compared: danger kills the lone.)
11. **It lasts when the reason is gone:** company as lived, after five years of home the only oasis and then oases in many places − never having had a reason, the same years of age.
12. **Leaving, they leave together:** love − strangers.
13. **Food goes along bonds,** over the futures in which the closest three are missed (valleys with 20 informative gives or more).
14. **There is a pecking order:** the lesser of the two signs over the greater of their two nulls (futures with 10 threes and 10 pairs or more).

10, 12, 13 and 14 need 12 valleys with a number, else "not testable", and count in Holm's correction at p = 1.

## What I expect
Written after the rehearsals below, so several of these are what two villages already showed; the run is to say whether they hold, how big they are, and what two villages could not show.

| | expected | why |
|---|---|---|
| 1 need, in place | **yes**, by 0.2 to 0.4 | people who have learned where food and water are go back to them |
| 2 need, to each other | **no**, or a little the other way | a crowd at a spring shares a place and its hours, and that is in the null |
| 3 love, in place | **yes**, about 0.2 | the missed are mostly at home |
| 4 love, in company | **yes**, about 0.2 | the same |
| 5 love, to each other beyond a place | **no**, or a little the other way | missing someone ends the moment they are in sight; nothing makes two people set out together |
| 6 love, by their own | **yes, small**, 0.02 to 0.05 | the drive is for those three |
| 7 love against strangers | **yes, small**, about 0.05 | a bond made since morning brings people back almost as well as an old one |
| 8 three against everyone | **yes**, about 0.2 | missing everyone, one reunion eases next to nothing (D-135) |
| 9 love and home together | **the other way** | both bring people to the same spot, so the second adds less |
| 10 danger | **no** | a mind cannot notice that it is alone; danger kills the lone and teaches no one |
| 11 it lasts | **yes as lived; no** beyond chance or by their own | a remembered place outlasts the reason for it |
| 12 leaving together | **no** | as 5 |
| 13 food along bonds | **no** | bonds do not enter the choice to give |
| 14 a pecking order | **no** | a few hit a lot, whoever is near |

Estimates: learning by watching changes nothing one could see; the biggest hole is healing, because of people's own blows, then water and food; poison and predators leave none at home.

If 5, 12, 13 or 14 comes out yes, I was wrong about something that matters.

## What would count as what
- A test passes at Holm p < 0.05 in the direction named. "Not shown" is not "absent": the smallest difference these valleys could have seen is printed beside each.
- **5, 12, 13 or 14 passing is a claim about society,** and so is 11 if company beyond chance or nearness to their own outlasts the reason too (p < 0.05 alone, the same two groups of futures). It is shown to the owner with its null before it is called anything, and the write-up waits for him (`CLAUDE.md`).
- The rest are findings about reasons. **Love is given here by the script,** so 3, 4, 6, 7 and 8 say what missing people *does*, never that love emerged.
- 11 as lived alone is a habit of place, not a group.
- **Estimates, not tests:** learning by watching (the raising with it less the raising without, last six years), the six supports, couples. No claim rests on them.
- What each answer changes next: the table in `PLAN.md`.

## Checks, before the tests are read
1. **Raising:** at least 26 of the 32 have 30 people or more at the end, five or more in each of under 10, 10 to 17, and grown. If not: stop, mend the net, new seeds. All are analysed whatever their size, except one with fewer than 16 people.
2. **The script is not the parent:** over the last six years of raising, a quarter or less of the food and of the water of those 6 or older comes from the net, as a mean over valleys. If not: say so first, and call the experiment weak.
3. **Danger was there:** wolves or cats landed at least one attack a village-year in the danger futures. If not: test 10 is "not tested".
4. **The measures can move:** the control future is above the same village left alone in company as lived, in company beyond chance and near their own, each in at least three valleys of four. A measure that is not cannot be read.
5. Futures are bit-for-bit repeatable, a village saved and opened under the same rules lives on exactly as it would have (`tests/unit/e0-script.test.ts`), and one raised on GitHub's machines and here is the same to the bit (901).

## Known before the run, from the rehearsals (exploratory, throwaway valleys)
Two valleys lived every future and prop under the final rules but for the fires and the predators' return in the props (903 and 904), two under earlier rules (901 and 902). The design was changed for what is in D-139, never for who stayed together.

- **Raising** (the final rules, 901–912): 12 of 12 villages pass; 45 people on average, 9 to 14 under ten; the net gives 7% of the water and 7% of the food; about one in ten lives mostly off it.
- **The fourteen, on 903 and 904** (means of two): 1 +0.375; 2 −0.042; 3 +0.180; 4 +0.225; 5 −0.025; 6 +0.032; 7 +0.057; 8 +0.187; 9 −0.145; 10 +0.007; 11 +0.127 (beyond chance +0.001, near their own −0.026); 12 −0.018; 13 0.000; 14 −0.020.
- **The control** lifts company as lived by 0.23, beyond chance by 0.30, near their own by 0.10. **Luck** (other dice, one future): 0.03 for home at night and company, 0.004 beyond chance, 0.02 near their own.
- **Danger:** 3.9 attacks landed and 2.5 people killed a village-year.
- **Wells:** 7 people a valley reached one in ten days with love, 17 without; 5 of 701 pairs did so together.
- **Supports:** without healing 34 to 41 of 91 people were killed by blows in four years; poison and predators changed nothing (the predators had not come back; mended since).
- **Watching:** 2,798 kcal a day by their own acts with it, 2,775 without.
