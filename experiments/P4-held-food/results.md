# Food that can be held: what founders did with it (side work 10, 2026-11-30)

A description, not an experiment: nothing here has a null model or a preregistered threshold, and nothing social is claimed. `DESIGN.md` §5.9 is the mechanism; D-077 the decision.

**Run.** `node experiments/P4-held-food/held.ts 100 20 <seed>` for seeds 11–18: 100 founders in a 3 km disc, 20 days, the Hadza's temperatures (D-068), the real pipeline; the same script on `main` (11629d8) in a worktree. The script wraps the mind system and reads, around its acts, which body holds each food object, so a portion that passed from one hand to another in a tick is counted (as taken if the receiver's act was take, as given otherwise). It writes nothing: `main`'s 628 alive at day 20 are D-076's 628 exactly. Outputs per seed are in `seeds/`.

| seeds 11–18, 800 founders | `main` | with held food |
|---|---|---|
| alive at day 20 | 628 | 599 |
| deaths: thirst | 54 | 90 |
| deaths: blows | 81 | 65 |
| deaths: animals | 33 | 40 |
| deaths: poisoning, infection, shock | 1, 3, 0 | 2, 3, 1 |
| kcal eaten | 9.23 M | 8.76 M |
| water drunk, kg | 1,014 | 828 |
| portions made | — | 7,111 |
| kg gathered into portions | — | 2,127 |
| kg eaten from portions | — | 920 (43%) |
| portions held, summed over ticks (a seed) | — | about 105,000 |
| portions passed hand to hand: given, taken | — | 447 (47 kg), 131 |
| gives done, takes won (anything) | 1,066, 612 | 704, 476 |

Per seed, alive at day 20 (`main` / held food): 85/80, 55/48, 83/76, 71/82, 85/88, 90/89, 68/55, 91/81. Runs diverge from the first different draw, so a seed's count moves either way; the eight together are the description.

**What it most likely is** (not measured further). Gathering is a new option every plant and carcass offers, and novices try what they have not tried (§4.7.10's bonus for the untried, §4.15.1's unmet need). Gathering works at eating's rate, so an hour spent gathering is an hour not spent eating or drinking, and a portion's food and water reach the body only if it is eaten later: 43% of what was gathered was, the rest spoiled, was dropped, or was still in hand at day 20. Digging roots into a portion is moderate work for up to two hours, which a full stomach does not stop, and work in the warmth costs water. Founders ate about 5% less and drank about 18% less, and more died of thirst. Hands holding food hold fewer stones, and every death by blows needs a thing swung: deaths by blows fell from 81 to 65. Of the gathering acts that failed (about half), nearly all were on plants in leaf with no ripe food, as eating's failures are (a classification of 10 days on seed 11: grass, nightshade, nuts and berries in leaf or bare, none with food).

**Gives now move food.** Founders gave portions 447 times (47 kg in all, about 0.1 kg a give: mostly handfuls) and took them 131 times in 20 days; before this, a give could move only stones, wood and hides. Nothing here says why or to whom: that is for §7.3's check, with its null model, in Phase 4.

**Not changed for this:** the fall in the living and the rise in thirst are a true result of the mechanism as designed and of the mind as built (`GUARDRAILS.md` T4: nothing is tuned toward viability without the nudge protocol). Phase 3 exited with viability a known limit (D-066, D-068); Phase 4's persistence check is where it is decided.
