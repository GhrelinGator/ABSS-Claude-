# Water out of reach (4.6g, side item 37)

`ROADMAP.md` 4.6g, an [F] step run on Opus 5.5 (unattended, 2026-12-29, D-162). Read-only: nothing in `src/` changed and nothing was tuned. A measurement, so there is no preregistration; the first look (`lastdays.ts`, seeds 91–96, before 4.4p, T-052) is the comparison.

**Question.** Founders who die of thirst: how far was water, could the eye have seen it, what had drinks in passing taught them, and do founders who once drank deep go back? Weigh that founders are adults dropped into dry country while a village's children drink at home before building anything for founders alone.

**Run.** `main` at c3f5055 (after T-053–T-056), founders as everywhere (100, Hadza temperatures, 48 days), fresh seeds 1131–1146, throws 0 and 1 (32 runs, 3,200 founders). `reach.ts` watches the mind's doors (`recall`, `begin`, `predict`) and the act and memory columns; every run's state hash equals a plain run's (checked on seed 1131, and `athand.ts` printed the plain hash on four seeds). `reach-analysis.ts` prints `logs/reach.txt`; `athand.ts` (seeds 1131, 1132, 1134, 1140) rebuilds each value `choose()` gave at a thirsty choice with water within 2 m, from the same predictions, innate terms and dials, and `athand-analysis.ts` prints `logs/athand.txt`.

```
for d in 0 1; do for s in $(seq 1131 1146); do node experiments/P4-finding-water/reach.ts $s $d; done; done
node experiments/P4-finding-water/reach-analysis.ts
for s in 1131 1132 1134 1140; do node experiments/P4-finding-water/athand.ts $s; done
node experiments/P4-finding-water/athand-analysis.ts
```

## 1. What happened

1,440 of 3,200 alive at day 48; **605 dead of thirst** (19 a run; the first look had 18 a run). Thirst counts from a third of its range ("pressing", §4.20.2); a spell runs from the choice at which it got there to the one at which it was under a third again, or death.

**Their last spell** (median 5.7 days from a third to death):
- **61% died in their first spell of thirst; 90% had never begun a drink at a third or more** ("a deep drink").
- **59% saw water while thirsty, the nearest a median 18 m off** (25% within 2 m, 52% within 23 m). Water beyond 2 m was in the look 4,227 times and chosen **0** times; water within 2 m 419 times, chosen **0** times. Consume on water seen beyond reach predicted a fall in thirst of 0.021 on average.
- **41% never saw water** in the spell: a median 2,080 m from it as it began (quartiles 1,151–3,021); 34% of them had water within 400 m at some choice.
- Remembered water was offered in 13% of spells, a median 4,375 m off; chosen 59 times, in spells that still ended in death.
- Real distance as the spell began: quartiles 752 / 1,518 / 2,729 m (spells that ended eased: median 1,134 m).

**Every drink founders began** (13,336): 64% at a thirst under 0.1, 82% of those at hand (within 2 m); 16% at 0.1–⅓; 21% at ⅓ or more. A founder's first drink was a sip for 1,094 founders and deep for 685; 1,106 ever drank deep, after 1.7 sips on average. What a drink did from its start to the next look (about 20 minutes, the walk included): thirst −0.45 to −0.51 when begun deep, cold +0.001 by day and +0.074 by night (+0.024 begun deep).

## 2. How far the eye reaches (§4.8 against sources)

- **No source states how far a person sees standing water.** §4.8 gives water 400 m in full light on open ground [estimate], × the light (dark 0.05, dim 0.3) and vegetation at the eye. In the dying founders' last spells, of choices with real water within 400 m, **62% saw none, and every one of them because of light or vegetation**: with water within 400 m × the look's own factor, none went unseen, so terrain hid nothing. 66% of those choices were in dim or dark light (mean factor 0.34).
- **Night.** Shlaer 1937 (J Gen Physiol 21: 165, [doi](https://doi.org/10.1085/jgp.21.2.165), full text through PubMed, Table I): acuity with the C test object falls from about 2.4 (log 0.38–0.40, at 4–5 log photons) to 0.095 at −1.41 log photons and 0.044 at −2.43, a ratio of 0.04 and 0.02. Starlight's retinal illuminance near −1.4 log photons (trolands) is as remembered, not read. If the range at which a thing is seen scales with acuity, the dark factor 0.05 is in line; the dim factor 0.3 is generous for moonlight (about 0.09 by the same table) and fair for twilight. Nothing is changed: the factors stay estimates.
- **By day,** the eye's height (1.6 m, §4.8) and geometry alone: a surface at ground level 2 km off is seen along a line that runs within 0.5 m of the ground for its last 625 m, so grass of half a metre anywhere in that stretch hides it. §4.8's terrain test lifts every target to 1 m, which is generous to water at ground level. The 400 m range is not short against anything read; if anything it is long.
- **Reeds and greens are no lead here.** Reeds and greens need ground at least 0.3 moist; one or the other was seen in 99% of the dying spells with no water in sight, and the sign of them nearest water was never more than a cell (100 m) nearer water than the founder (median 1,840 m both). By construction: reeds are seen at 150 m and water at 400 m, so a sign cannot lead farther than water would be seen itself. In the real world tall reed beds and green trees along a watercourse show from farther than a water surface does (not read at a source; not built).

## 3. What a sip in passing teaches

- 64% of founders' drinks are sips at a thirst under 0.1, mostly water at hand: the common key learns that a drink brings about a sip's relief, and the cell is remembered after 70% of sips (87–98% of fuller drinks).
- **At a thirsty choice with water at hand** (`logs/athand.txt`, 583 choices on four seeds), the drink had a mean chance of 0.23 at the softmax, under 1% at 410 of them. In those 410 (thirst median 0.41), the drink's value by the drives was −0.38 (median), raised by the swallowing pull (0.167) and the bonus for uncertainty (0.161) to −0.02, against the winner's 0.23. **The drink's thirst relief was predicted at −0.196 on average where a deep drink brings −0.45 to −0.51**, and at −0.003 where the mind held no key for that water's class (158 of 410: it had drunk only from the other of the two water looks, flowing or standing, or never). The other channels made it worse: the drink was predicted to bring +0.145 cold, +0.146 hunger and +0.075 fatigue on average, where a deep drink brings +0.024 cold by night. Little of that is the water's own key (it holds −0.003 cold now and +0.062 passed back later by delayed credit, §4.10.3); the rest comes from terms every consume shares in that context (§4.10.5: light, warmth, day length and salient things with the act), which meals of an hour teach as much as drinks of a minute. Which term holds how much was not split further. **Half the winners were eating nuts bearing at hand** (210 of 410), the rest mostly walking off (66), mating (29), sleeping (18). The founders with water at hand and none taken carry a lower `swallowingPull` (median 0.74) than those whose spells a drink at hand eased (1.06).
- **This is §4.20.8's known limit, measured where it kills:** a mind whose drinks were all sips has filed water as doing almost nothing, `needContext`'s compound is made only by a drink begun in need, and the first such drink is as unlikely as before (D-130, D-137).

## 4. Who goes back after a deep drink

| spells | n | remembered water offered | at a deep drink's place | chosen | drank there again | ended eased | dead of thirst |
|---|---|---|---|---|---|---|---|
| after the founder's first deep drink | 1,857 | 80% | 79% | 47% | 48% | 87% | **3%** |
| later spells, never a deep drink | 1,642 | 8% | 1% | 2% | 0% | 84% | 11% |
| first spells | 2,137 | 8% | 0% | 3% | 0% | 79% | **17%** |

**Once a founder has drunk deep, it goes back:** place memory and `needContext` together offer the water again in four spells of five and take the founder there in about half; thirst kills in 3% of those spells, against 17% of first spells. The link that fails is before it: the first deep drink.

## 5. Weighing founders against villages, and the classification

- **Founders** are adults dropped knowing nothing into country where water is a median 1.1–1.5 km off. The first deep drink decides it: 90% of the dead never had one, and those who had one seldom die of thirst. In E0's villages the net holds thirst at a 6% deficit until a person drinks (`experiments/E0-what-holds-people/PLAN.md`), so every child raised there drinks deep at home before any rung is pulled; D-139's rehearsal found that villagers given one deep drink know water afterwards.
- **Nothing is built for founders alone.** What would mend them is an inborn pull toward water seen beyond reach, or a change in how a sip and a deep drink are learned. The first is a mind's mechanism that needs concrete data that it occurs (D-153), and Q31 (D-143) covered water at hand only; the second is a change to §4.10 and §4.20 for founders' sake. Neither has a route without the owner, and founders are not the thread (D-146): the village is.
- **Classified (d)** for founders under these conditions (`GUARDRAILS.md` §4): a genuine negative result, nothing out of line with a source, no bug found (the instrument's own checks: every run's hash is a plain run's; the at-hand values rebuilt from `choose()`'s inputs). The eye's ranges stay estimates; dark's factor is in line with Shlaer 1937.
- **For the village thread:** on the ladder's `water-0` rung 32 die of thirst (`STATUS.md`), people who all drank deep as children. Why they die is not known: distance to water from home once the net stops, what a drink at night is expected to bring (the context keys shared with meals, §3 above), or forgetting. That is measured next (4.6g2), before anything is asked.

## 6. Since the first look

| | first look (seeds 91–96, before 4.4p) | now (seeds 1131–1146, two throws) |
|---|---|---|
| dead of thirst a run | 17.7 | 18.9 |
| saw water in the last spell | 60% | 59% |
| remembered any | 6% | 13% offered |
| water's real distance, median | 1.6 km | 1.5 km |
