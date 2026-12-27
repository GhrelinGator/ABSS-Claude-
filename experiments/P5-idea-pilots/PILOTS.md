# Experiment ideas and their pilots (2026-12-27, D-134)

The owner asked, in chat, for "some experiments to do on the current world" and for "something that ideally would be a landmark in understanding how to progress this simulation forward", and said other agents could be brought in. Four agents (a learning scientist, an ecologist, an artificial-life veteran, a skeptic) proposed experiments, the strongest were tried at small scale, and the four then attacked the results.

**Everything here is a pilot.** Nothing was preregistered, seeds 11–18 were looked at freely, several scripts were written after seeing earlier results, and nothing in `src/` changed. Scripted supports, scripted homecomings and copied minds are experiment-only and never become settings. No social phenomenon is claimed. A real version of any of these needs its own preregistration and fresh seeds.

## 1. A village with every support, then minus one

`village.ts`: 50 founders in one camp. By script they are fed, watered, kept at body temperature, healed, kept from wolves and cats, brought back to camp each dusk, their infants carried with their mothers, and each starts with a one-year survivor's knowledge. Then the same with one support missing. Five years, seeds 11 and 12, matings and births all natural.

| missing | people after 5 years | children alive, of those born | what killed |
|---|---|---|---|
| nothing | 102, 121 | 129 of 145 | |
| food | 17, 8 | 8 of 20 | starvation 94 |
| water | 14, 0 | 5 of 14 | thirst 100 |
| warmth | 49, 48 | **0 of 132** | cold 132, all infants |
| healing | 39, 28 | 17 of 89 | **blows from people 117** |
| safety from animals | 31, 22 | 42 of 65 | animals 111 (11 of 100 founders left) |
| coming home at dusk | 76, 65 | 46 of 48 | (a third as many births) |
| infants carried | 79, 113 | 95 of 141 | heat 38 (one seed) |
| a survivor's knowledge | 122, 127 | 150 of 155 | |

- **Five separate things are each enough to end a village:** food, water, warmth for infants, animals, and people hitting each other. Mending one while the other four stand shows nothing, which is the pattern of the past month's single repairs (D-126's table).
- Fed and near each other, 50 adults mate 500–900 times a year and bear about 15 children; the plain world's founders bear almost none.
- **Weak points** (the critics'): gifts arriving at random teach superstitions (repeat strikes were remembered as easing hunger); the script, not a carer, warmed and fed the infants; "alive of born" counts last week's newborn as a success; two seeds.

## 2. Open the gates

`gates.ts`: 30 founders in the same village, supports now hidden from learning (what a gift changes is taken out of what the act under way is credited with), births held back after year 5 (a few came later), on to year 19. **The first children with minds to grow up in this world:** 61 of those born there were 14 or older when the gates opened (28 and 33). Then only the return at dusk stops; everything else goes on, so nobody has to leave for food or water. Null: the same people with their ledgers and all they learned about persons wiped.

| half of them are farther from camp than (km), day 1 / 7 / 14 / 48 | seed 11 | seed 12 |
|---|---|---|
| born there | 0.7 / 1.2 / 1.9 / 3.1 | 2.1 / 2.6 / 5.6 / 11.3 |
| founders | 1.6 / 1.6 / 3.2 / 12.7 | 1.3 / 4.3 / 8.8 / 13.1 |
| born there, faces wiped | 0.3 / 1.8 / 1.5 / 7.1 | 1.7 / 5.0 / 5.3 / 9.5 |
| founders, faces wiped | 2.4 / 2.8 / 3.8 / 9.5 | 1.5 / 6.5 / 10.8 / 24.3 |

- **They drift apart within days**, after 19 years together or a whole childhood. Those born there go more slowly on both seeds; knowing one another or not makes no clear difference. So the trouble is not only that company never starts: nothing holds it.
- `miss.ts`: the three in ten with both attachment dials above 0 **miss someone strongly the whole time** (felt separation a mean 0.58 and 0.49 on 0–1; 0 in the rest) and yet spend 9.5% and 1.2% of waking hours near the person they are most bonded to. **Why (`ache.ts`, read from the same two villages):** missing adds up over everyone one has any bond to, a median of 64 people, so it stood at a median 0.90 and 0.74 in the middle of the village, and finding the person one is closest to would have eased it by 0.006 and 0.012. As built, going back to someone brings almost nothing (Q30).
- `lessons.ts`: taking each of them back to that person once a day for three days, as an act of their own, did not teach them to go (near that person 1.1% and 0.5% of days 4–24; 8.1% and 0.0% untaught; 2.7% and 0.5% with the same trips credited to whatever they were doing).

## 3. The exam: one ability at a time, in a box

`box.ts`, `grouplook.ts`, `leicester.ts`, `faces.ts`: the sim's own memory and choice code with 100 founders' dials, and nothing else of the world. Four sets of minds unless said.

- **Cause and effect:** learned at once (44 meals per 100 turns).
- **A first step whose only reward is that it makes the second possible: never kept.** A lever that unlocks the food lever is pressed 16% of the time over the first 50 turns, then 9.7%, against 10.2% for a pointless lever. Cause, read in `memory.ts` (`learn`, `credit`): an earlier act is credited with the later act's *surprise* only, so once the second step is expected the first is worth nothing. `DESIGN.md` §4.16.4 foresaw this for sticks.
- **Two minds that can only feed or hurt each other,** neither told the other exists: feeding settles at 36–38% of turns against 16–21% when gifts go to a stranger. In circles of three hardly, of four and more not at all (two sets).
- **The same experiment has been run on people** (Colman, Pulford, Omtzigt & al-Nowaihi 2010, *Cognitive Psychology*, experiment 1; read through a fetched copy): kind choices in the last 50 of 200 rounds .67 in pairs, .51, .50 and .56 in groups of 3, 4 and 6. These minds, eight sets, first payoff tried: .58, .48, .50, .52. Same pattern, weaker in pairs. Above pairs both sit near chance, so the match is one point.
- **Food that falls at random** makes each mind settle on its own pointless act (34–36% of choices, the same favourite a hundred turns later 43% of the time) against 16% and 13% when the same food comes evenly.
- **Choosing whom to feed, and seeing faces,** did not carry kindness past pairs in one set of minds.

**Rules tried in a scratch copy** (`rules.patch`; a change to minds, so the owner's to approve; none proposed yet):

| rule | the exam | the whole world (alive at day 48) |
|---|---|---|
| 1, credit all that followed | passes chains; simple lever 38 meals for 44 | 279 of 1,600 against 326 |
| 2, credit what the next act brought and leads to | passes chains; simple lever 39; undoes the pairs' kindness | 254 of 1,600 against 326 |
| 3, only what the next act's own target is known to bring | passes chains; simple lever 29; superstitions for life | not run |
| **4, credit the change in the best thing on offer** (the learning scientist's) | **passes everything, harms nothing** (chain 40% against 5%) | **614 of 3,200 against 607** |

Rule 4 changed nothing in the plain world: food, sticks, company and words the same over 32 worlds. An ability the minds lack can be given to them and make no difference while the five walls of §1 stand.

## 4. How many can live together?

`camps.ts`: 48 adults, every support, hidden from learning, in camps of a given size, one year, three seeds; the same people each dusk, or new faces. Per 100 waking person-hours with someone within 60 m:

| camp of | gifts, same faces | blows, same faces | blows, new faces every dusk |
|---|---|---|---|
| 2 | 1.9 | 2.5 | 6.2 |
| 4 | 2.7 | 5.4 | 8.1 |
| 8 | 3.6 | 10.6 | 13.0 |
| 16 | 4.6 | 15.4 | 15.0 |
| 48 | 5.3 | 18.3 | 18.3 |

- `brawl.ts` (no healing, supports hidden): learning minds strike people **about four times as often as minds that choose at random** (12.9 and 14.8 blows per 100 such hours against 3.3 and 3.4); both kinds kill (42 and 35 dead of blows in 2.5 years, 30 and 27).
- `why.ts` (one seed): **mostly curiosity.** What a strike at a person was remembered to bring was worth 0.017, its newness 0.051, and 48% were the first at that person. Every person is new, and nothing learned from hitting one carries to the next. This bears on side item 24.

## 5. The perfect teacher (a friend of the owner's asked whether survivors teach each other)

`harvest.ts`, `teach.ts`: founders in unfamiliar valleys given, at the start, the general knowledge of survivors from other worlds (kinds of things, light, warmth, self, what is in hand; no places or persons). Alive at day 48, of 100:

| nothing | one-year survivors' knowledge | their skill | both | five-year veterans' knowledge and skill |
|---|---|---|---|---|
| 20 | 33 | 27 | 41 | **62** |

16 worlds an arm; every veteran-taught world beat its blank twin. The veterans are 29 different people from 15 worlds. With the same veterans' memories shuffled among their keys (skill kept, 8 worlds) 23, with their skill alone 32. This is the most that handing knowledge on could bring; nothing here shows that it can be handed on (4.5 found no technique spreading, D-118).

## Candidates for real experiments, best first

The owner has not chosen. Each needs its preregistration.

1. **The propped-up village.** §1 done properly, then used as the project's yardstick: five props hold it up; each real mechanism must replace one with the village still standing. Changes the critics asked for: supports hidden from learning; infants warmed and fed only through a carer's body; blows split from other harm; children scored at weaning and at 18, daughters per founding woman; eight seeds. Null: the same supports with faces reshuffled between camps every dusk; what survives that is husbandry, not society. Trap: tuning until it stands.
2. **Open the gates,** eight seeds, children to 18, faces wiped as the null; then what would hold them (needing each other for something, fewer bonds each).
3. **The exam as a standing veto** before anything is added to minds: failing is decisive, passing is not. Boxes: a lever whose meals wear off among many untried ones; random food, then one lever that works; the unlocking chain; two faces, one of whom repays; a circle of four choosing whom; a relay whose members are replaced one by one.
4. **How many can live together,** with blows and gifts an hour, same faces against new.
5. **One fire** everyone can come to, against the same people each alone by it, then put out (do places hold people, or people?).
6. **The settlement that never dies out,** or the rat test (Galef's food habits): does any habit outlive the people who started it? The agents expect not, since watching never teaches that a food is good.

## Scripts

Run from this folder with Node 22; output goes to `out/` (not committed). `harvest.ts` first, for `teach.ts` and any village with M. `gates.ts` first, for `miss.ts` and `lessons.ts`. For `rule.ts`, copy `src/` somewhere, apply `rules.patch` there and set `PATCHED` to that folder and `RULE` to 0–4; the box scripts take the folder as their first argument and `RULE` likewise.
