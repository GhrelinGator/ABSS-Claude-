# Side item 35: founders die beside water they have never tried

2026-12-28, Opus 5.6 (the owner's chat session, [F]). It came out of E0's rehearsals (D-139), where half of those born in a village never once ate by themselves. **A description and a pilot; nothing in `src/` changed and nothing social is claimed.** The question and the measures were set on six worlds (seeds 43–48) and repeated on sixteen fresh ones (59–74), which are what is given here. 100 founders a world, 48 days, the Hadza's temperatures, `main` as built (D-138).

## What was found (`untried.ts`, `logs/analysis.md`)
- **185 of 1,600 founders died of thirst. 143 of them (77%) had water within 10 m while thirsty and never drank then; 140 had it within 1 m.** 40 never had water within reach while thirsty; 2 had drunk while thirsty.
- **A thirsty founder beside water it has never drunk from in need takes it 1.1% of the time** (10,298 choices; a median 8 such choices a founder, most 199). It expects a drink to change its thirst by −0.02 and to make its other feelings worse by 0.31 in all, since the untried is expected to go as things have usually gone. It walks toward or away from something, eats, sleeps or walks on.
- The few who have drunk in need expect −0.28 of it and still take it only 4.8% of the time: what came after that drink is blamed on it (−0.42 elsewhere).
- **Hunger is different:** the untried is taken 9.8% of the time, every founder that starved had eaten in need, and one that has eaten in need does so 30% of the time.

## Why this is a missing mechanism, and what the source says
A thirsty newborn here has an inborn pull to suck the body that touches it (`sucklingPull`, `DESIGN.md` §5.17.1). A thirsty adult has none to drink the water it stands in. In rats, dehydration makes pups two days old lick and swallow more of water that reaches their mouth, long before it makes them go to water; going to it is learned, by drinking while dehydrated (Myers & Hall 2001, *Dev. Psychobiol.* 38:145–53, doi 10.1002/dev.1008), and one pairing of water with dehydration can establish it (Hall, Arnold & Myers 2000, *Psychol. Sci.* 11:101–5, doi 10.1111/1467-9280.00223; both abstracts read on PubMed, 2026-12-28). **The learned half is built (4.4m); the inborn half is not.** By the nudge protocol this is (c), a mechanism missing in minds: the owner's to decide, **Q31**.

## A pilot by script (`reflex.ts`, `logs/reflex.md`; exploratory)
The term is `sucklingPull`'s own, need squared × 1, on consume within 0.4 m; no number was tried but that one.

| | alive at day 48, of 1,600 | hunger | thirst | poison | animals | kcal a founder-day |
|---|---|---|---|---|---|---|
| as built | 328 | 692 | 185 | 55 | 248 | 1,395 |
| water at hand, when thirsty | 326 | 782 | 76 | 77 | 259 | 1,392 |
| water and any food at hand, when thirsty or hungry | **527** (more in 13 of 16 worlds, fewer in 2; p 0.0003) | 509 | 112 | 117 | 288 | 1,830 |

- **Thirst alone is not what holds them back:** those it no longer kills starve instead.
- **With both, 200 more of 1,600 live,** and twice as many are poisoned: the pull says nothing of what is good to eat. Newborns also turn from bitter tastes (remembered, not read); that would be a question of its own.
- One throw of the dice a world and a number taken from another reflex: to be preregistered and measured properly if it is built.

## Run again
`node experiments/P4-untried/untried.ts <seed>` for 59–74, then `sum`; `node experiments/P4-untried/reflex.ts <seed> <A|W|WF>`, then `sum`. About 20 s a run.
