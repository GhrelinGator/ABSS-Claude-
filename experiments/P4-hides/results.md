# Side item 26: hides from carcasses, described in founders' lives — results

Run 2026-12-25 by Opus 5.5 (unattended, [O]) after `preregistration.md` was committed (`a7efd75`) and before any run. A description of a mechanism in the world (`DESIGN.md` §2.15, D-128, T-046); nothing social is claimed, nothing was tuned. Tables: `logs/analysis.md` (`hides.ts summary`); lines per run: `logs/runs.txt`.

## What was built

Deer, aurochs, wolves and big cats leave their skin on their meat where they die (4.6, 34, 4.8 and 7.2 kg: 5.1%, 4.8% and 12% of live mass, read at the source, §2.15), in a layer `animals.carcassHide`; it goes as the carcass goes; a body that takes meat from a carcass with a keen edge held cuts it away with the first meat, as one hide lying where it stands. Nothing in minds changed. Unit tests (`tests/unit/hides.test.ts`, and the struck aurochs in `encounters.test.ts`) show each step working: a flake held while eating or gathering meat cuts a 4.6 kg or 34 kg skin away as one hide, hands alone take none, a scrap under 0.1 kg stays on, `hides: false` cuts none, and the skin keeps its ratio to the meat through a day's vultures and rot and is gone with the meat.

## Results (seeds 11–26, 48 days, 100 founders, the Hadza's temperatures)

| | H (as built) | H0 (`hides: false`) | L (4.4l, before) |
|---|---|---|---|
| founders alive at day 48 | 257 | 257 | 257 |
| deaths by cause | identical to H0 and L on every cause | | |
| ticks a body took meat from a carcass | 20,296 | 20,296 | |
| … with a keen edge held | 26 | 26 | |
| … at a carcass still in its skin (0.1 kg or more; added after the first results) | 2,373 | 2,373 | |
| … at one in its skin with a keen edge held (added after) | 0 | 0 | |
| meat eaten, kg | 505 | 505 | |
| hides cut | **0** | 0 | |
| skin on carcasses at day 24, all 16 maps, kg (cells) | 4,721 (1,885) | 4,721 | |
| … within 3 km of the founders' centre, kg (cells); carcass meat there, kg | 70 (26); 2,471 | same | |

Against the predictions:
1. **H0 matches 4.4l's L on every seed**, alive and deaths by cause: **met**. `hides: false` is a true null model.
2. **"Thousands of kg of skin on carcasses across the map at day 24": missed** by a factor of about ten: about 300 kg a map (4,721 kg over sixteen), in about 120 cells a map holding 0.1 kg or more. **Some within 3 km of the founders: met** (70 kg in 26 cells over 16 seeds, 1 to 3 cells a seed).
3. **Fewer than 10 hides cut, none on most seeds: met.** None was cut on any seed.
4. **Fewer than half held, none through a night:** met trivially (none to hold).
5. **Nothing moves beyond chance: met.** H and H0 are the same run on every seed (H − H0 = 0).

Added after the first results, to say why none was cut though 26 ticks had an edge (marked in `hides.ts`): founders took meat at a carcass still in its skin in 2,373 of their 20,296 meat ticks (12%), every one of them by hand; the 26 ticks with a keen edge held were all at carcasses without skin. The carcass meat near the founders is mostly bare of skin (2,471 kg against 70 kg of skin at day 24); persons' bodies leave no skin (§2.15).

## What this says

- **The world now makes hides, and the founders as they are never come by one.** A hide comes off only where an edge cuts meat from a carcass still in its skin. Founders take meat by hand 99.9% of the time (an edge held in 26 of 20,296 ticks), and the few times they held one they were at carcasses that had none.
- So side work 25's finding ("the world makes no hides") is now a finding about bodies' acts, not about the world: the next link, whether a body holds a keen edge when it takes meat (and then whether anyone picks up, holds or wraps with a hide), is in minds and is not built (D-034, D-113). No mechanism in minds is proposed: holding an edge while eating is something a mind could learn from the meat rate it gives (2 kg an hour against 0.2), and nothing here suggests the learning is broken.
- Nothing social is claimed. The numbers that rest on few readings are in `docs/RISKS.md`.
