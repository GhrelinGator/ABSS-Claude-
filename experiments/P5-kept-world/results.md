# Results: P5 kept world, what keeps living agents apart? (side item 29)

- **Run:** 2026-12-25, unattended, [F] on Opus (D-129). `preregistration.md` committed (`3c697d1`) before any of seeds 11–26 ran. Tables: `logs/analysis.md` (from `analyse.ts`); every run's line: `logs/runs.txt`.
- **Checks:** all 64 runs' state hashes at day 96 equal their bare runs'; 12,752,922 founder choices recomputed with every weight equal to the choice's own and every act drawn equal to the act begun.
- Nothing in `src/` changed; nothing tuned; **nothing social is claimed**.

## The floor holds

Starvation and dehydration together killed 15 of KL's 1,600 founders (bar 16), 4 of KL0's and none of KH's; the plain world lost 1,116 to them. The `hold` floor's leak is now men (14 of KL's 15), most late in the second year (10 in days 87–94), fed by the floor and still starving: the floor puts food in the gut, and the gut passes at most 3 kcal a minute (§3.8) whatever it holds, so a body that spends more than about 4,300 kcal a day loses lean anyway. KL's founders were fed by the floor in 36–47% of their ticks after day 24, about 1,600–2,000 kcal a living founder-day.

| Of 1,600 founders | KL | KL0 | KH | PL |
|---|---|---|---|---|
| alive at day 48 / 96 | 1,116 / 828 | 1,155 / 831 | 1,325 / 1,131 | 257 / 83 |
| deaths by animals | 476 | 455 | 291 | 254 |
| matings done / conceptions / births | 1,506 / 34 / 15 | 1,486 / 32 / 13 | 14,154 / 269 / 160 | 540 / 11 / 6 |

## The first broken link: company

| Link (KL, days 49–96) | KL | bar | met |
|---|---|---|---|
| 1. Another living person within 150 m | 6.7% of living founder-hours | ≥ 25% | **no** |
| 2. A walk toward a person wins, at choices that hold one | 1.1% | ≥ 5% | no |
| 3. Signals at founders delivered, of those that reach voice range | 1.7% (8 of 484) | ≥ 25% | no |
| 4. A token understood by two living persons at day 96 | 1 seed | ≥ 1 seed | yes |

**Company is the first broken link, as predicted.** A living founder in the kept world has another person within 150 m in 6.7% of its hours in days 49–96 (5.2% within 23 m), against a bar of 25% set far below a forager band; it falls window by window, 17.3%, 9.5%, 8.4%, 4.6%, as the disc the living occupy widens from about 10 km to 20 km in radius. KH's well-fed founders 11.5%, the plain world 1.3%. By night as by day (6.0% and 6.9%).

- **Most of what company there is, is two persons at one point.** 4.8 of the 6.7 points are within 2 m, and 90% of those founder-hours are at the same point exactly (persons have no extent: a walk to a person ends where it stands); they are asleep (23%), at acts on persons (20%) or eating (18%).
- **Nearer than a scatter, little nearer than yesterday's places.** A uniform scatter of the same persons over the disc they occupy puts another within 150 m in 0.4% of hours (17 times fewer); the lag null, every other person where it was 24–72 hours before, in 4.5% (1.5 times fewer). Founders stay where others also stay, and are together at the same time only a little more than that alone gives. Predicted: under 5% and about as often as the lag null (missed: 6.7%, 1.5 times).

## Going toward a person, and what beats it

At choices that hold a walk toward a person in sight (approach, follow; 100,282 in KL's days 49–96), the walk takes 1.0% of the softmax and wins 1.1% (1.9% in days 1–24). What wins instead: eating 25%, acts on persons (touching, mating, giving, taking, striking) 24%, acts on objects 15%, sleep 14%. **The winner's terms over the walk's, averaged over the choices it lost:** cold **+0.22**, the innate term **+0.11** (the pull of mating on a person seen as the other sex, §5.16.2, and the like), fatigue **+0.10**, hunger +0.03; separation +0.002; the bonus for uncertainty favours the walk (curiosity −0.03, unmet need −0.06). So a walk toward a person is predicted to relieve nothing that presses: **separation hardly presses a grown founder** (a mean of 0.03 at choices, above 0.5 in 1%), while cold (0.28, 23%), fatigue (0.62, 66%), mating (0.68, 73%) and hunger (0.39, 35%) do, and other acts are predicted to relieve them. The same in every arm (KH: cold +0.17, fatigue +0.11, innate +0.05). Who goes toward whom is even across the sexes (KL: F→F 1,842, F→M 1,311, M→F 1,735, M→M 1,647). Predicted: under 5%, mostly to eating, cold or fatigue the largest term (met).

**4.4l on and off.** A walk to a person's last spot is offered at 1.4 million of KL's choices in days 49–96 and wins 0.3% (predicted under 0.5%), losing to eating, exploring and objects by cold +0.37 and fatigue +0.18. KL and KL0 are within chance: 828 against 831 alive at day 96 (8 seeds up, 7 down, sign-flip p 0.96), company 6.7% against 6.1%.

## Why the one addressed does not attend

Signals at founders reach voice range 98% of the time and are delivered in 3.7% (days 1–96; 1.7% in days 49–96). **In 74% of the ticks a founder is stood signalled at, it is in an act begun before** (acts on persons 21%, eating 20%, a walk toward a person 15%, avoiding 14%) and makes no choice; it is asleep in under 1%. In the 25% of ticks it chooses, the speaker is named in its look and attend on it is a candidate in 99.7% of those choices, and attend wins 1.7% of them in days 1–24 and 0.3% in days 49–96, beaten by acts on persons (27–36%), eating and objects, by cold +0.27 and the innate term +0.17. Predicted: busy in most ticks, attend a candidate and losing under 10% (met).

## Why animals kill more in the kept world

**Wasting is shown to be the route (the rule met).** KL's founders die by animals at 4.24 per 1,000 living founder-days against KH's 2.26 (1.88 times; bar 1.5), and 61% of KL's 476 victims had lean under 30 kg (bar 50%), the size below which wolves take a lone person (`ENCOUNTER.wolfPreyLeanKg`, Linnell et al. 2002; §2.17). The `hold` floor keeps a body above 0.8 of its built lean, which for a small woman is under 30 kg: KL's founders lived 30% of their days under 30 kg (44% in days 25–48), KH's none, and KH's victims (1% under 30 kg, 59% women) are bodies wolves take only if lame, or the big cats', which take any lone person (the kind of animal was not recorded). The plain world's rate is 4.63, so the kept world's extra dead are more founder-days lived wasted, not a higher rate. Victims are alone, as the animals' rule requires: company within 100 m for 1% of them. Predicted (met).

## Reported

- **Tokens understood by two living persons** (against the prediction of none): one at day 96 on one seed in KL (seed 24) and KL0 (seed 21), seven on three seeds in KH (five on seed 23). Read after the runs (`apart.ts … bare lexicon`, `logs/lexicon.txt`; each probe's hash equal to its bare run's): **in KL and KL0 the one pair reads its token alike**, the first tokens two living persons read alike in any run (5.3–5.5 found none). In KH the seven are 7 pairs, 2 alike, both between persons 62 and 74 of seed 23, who share five tokens. **By 5.5's rule for D5 this is not testable at this size** (its minimum is 20 pairs pooled over 16 seeds and a shared token on 4 seeds; KH has 8 pairs at day 48 on 4 seeds, 7 at day 96 on 3), so nothing is tested and nothing claimed; the shuffled-token null's p over KH's 16 runs would be 0.0016, carried by one pair of persons. These are scripted worlds; the run that could make it a claim is D5 preregistered on them, against `signals: false` and `coining: false` (side item 32, added).
- **KH, the well-kept world:** with no founder-day under 30 kg lean and hunger above 0.5 at 1% of choices, matings are 9.4 times KL's and conceptions 8 times (269 against 34), signals 1.7 times; company 11.5% and walks toward a person 1.1%: being fed doubles company and multiplies matings, and leaves the first broken link where it is.
- Budgets, KL days 49–96, hours a founder-day: eating 6.6, sleep 6.1 (and 1.2 that could not be refused), exploring 3.6, avoiding 1.8, approaching food 1.1, gathering 1.0, acts on persons 0.4.

## Classification and the next step

What keeps living agents apart in these lives is **(d) the mind as built**: nothing a grown founder feels is predicted to be relieved by going to another person except mating, and mating is mostly done where persons already are. Two things in the world do reward company and no mind takes them in. **Warmth:** a body within 0.5 m covers 12% of another's skin (§3.9.2), and cold is the term that most often beats going toward a person; whether lying together warms enough to be learned, and whether minds that do it learn it, is not measured. **Safety:** animals take only the lone (§2.17), but the dead learn nothing, and a mind predicts what acts bring, not what being near others spares it.

**Next (side items 31 and 32, added to `STATUS.md`):** a measurement that needs no answer: what a walk toward a person actually brought, drive by drive, over the act and the hours after (cold at night with contact above all), against what the mind predicted for it. If it brings warmth that minds do not predict, that is learning ((b) or (d) read at the source); if it brings nothing, then nothing in a grown founder's life rewards company but mating, and a reason to seek others would be a new mechanism in minds, the owner's to approve, not proposed here. Side item 32 runs D5 in the well-kept world, preregistered, with its nulls.

## Limits

The floor feeds without the act of eating and lowers hunger and thirst, so choices are not a plain founder's. Seeds 7 and 8 were seen before the predictions were written (stated in the preregistration). 96 days; the plain world has few alive after day 48 (157,000 founder-hours in days 49–96). The bars of the chain are estimates, for a Fable look.
