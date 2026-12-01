# Co-rearing, attachment and the separation drive among founders (4.2's rest)

2026-12-01, unattended run, `DESIGN.md` §5.12, D-087. **A description, not an experiment**: no threshold was preregistered, and nothing social is claimed. §7.3's gives along bonds and §7.4's sustained dyads are Phase 4's checks, preregistered when they are run; the co-reared mark needs births, which need `mate`.

`attachment.ts`: 100 founders on a 3 km disc, 20 days, the Hadza's temperatures (D-068), the real pipeline, with the separation drive on and with the same mind built with it off (`mindSystem(createMemory, { separation: false })`, the null model of §5.12.6: every bond kept, nothing felt). Both runs carry the two new dials, so they start from the same founders; `main` does not (appending dials to the genome changes every founder's draws after the first), so `main` is not the comparison. Each hour the script samples, for every living founder, the separation it feels, its strongest bond as it stands now, and whether that person is alive and within 50 m. Outputs in `seeds/` (`on-<seed>.txt`, `off-<seed>.txt`).

**The dials as drawn:** of 800 founders, 425 can bond (`attachmentStrength` above 0), 392 can feel separation (`separationSensitivity` above 0), and 205 both, as §5.12.5 expected of two liabilities centred on 0.

| Seed | Alive at day 20, on / off | Separation felt, hourly mean (on) | Hours at 0.5 or more (on) | Hours with a strongest bond of 0.3+, on / off | …that person within 50 m, on / off | Living with a bond of 0.5+ at day 20, on / off |
|---|---|---|---|---|---|---|
| 11 | 84 / 85 | 0.014 | 0.3% | 0.6% / 1.3% | 18% / 11% | 0 / 0 |
| 12 | 51 / 49 | 0.010 | 0.0% | 0.1% / 0.3% | 41% / 10% | 0 / 0 |
| 13 | 92 / 89 | 0.014 | 0.0% | 1.0% / 1.4% | 10% / 22% | 0 / 1 |
| 14 | 83 / 83 | 0.019 | 0.3% | 3.1% / 3.3% | 24% / 25% | 1 / 1 |
| 15 | 90 / 96 | 0.018 | 0.9% | 6.1% / 3.4% | 33% / 36% | 3 / 2 |
| 16 | 87 / 91 | 0.010 | 0.0% | 2.7% / 2.4% | 19% / 35% | 2 / 2 |
| 17 | 77 / 70 | 0.022 | 0.4% | 2.0% / 2.6% | 24% / 24% | 1 / 1 |
| 18 | 92 / 97 | 0.018 | 0.2% | 2.0% / 1.8% | 10% / 11% | 0 / 0 |
| **All** | **656 / 660** | 0.010–0.022 | 0–0.9% | | | **7 / 7** |

Across the eight seeds, on against off: deaths of thirst 71 against 79, by animals 44 against 36, by blows 20 against 18; touch begun 2,010 against 2,096, follow 1,415 against 1,438, attend 1,857 against 1,794, things given 801 against 762; contact hours 2,765 against 2,985; entries with a bond of 0.1 or more at day 20, 243 against 232; food eaten 9.48 million kcal against 9.82, water drunk 1,015 kg against 884. No co-reared mark anywhere: founders are adults among adults, and none is under 10 kg.

- **Founders seldom bond.** A bond grows with hours together (100 bond-hours make 0.63 at `attachmentStrength` 1, §5.12.3), and founders on a 3 km disc spend few hours near one another (§5.10.10: 3–9 persons known at day 20, seen 5–12 hours each). The mean strongest bond among the living at day 20 is 0.03–0.08; about one founder in a hundred holds a bond of 0.5 or more (7 of 656 living, and 7 of 660 with the drive off).
- **So separation is felt little.** An hourly mean of 0.010–0.022 among the living, at 0.5 or more in under 1% of hours on any seed. By §5.12.4 most of it should be absence (few are seen wounded): a founder that spent some hours near someone and walked on feels that bond, fading over 14 days; this run did not split it by cause.
- **Behaviour is about the same, and differs both ways by chance.** The runs with the drive on and off diverge from the first choice that valued it, and on no measure here do they differ in a consistent direction across seeds: alive at day 20, 656 against 660; time spent within 50 m of the strongest bonded person higher on two seeds, lower on three, about the same on three. A mind feels separation and must learn what relieves it like any drive (§5.12.4); with so little felt, there is little to learn from.
- **Cost:** whole runs took the same time with the drive on and off (5.5–7.2 s against 5.6–7.3 s for 20 days); the drive's work is a pass over at most 64 ledger entries at each look.
- **What would change it:** people living closer together. Infants and the mothers who nurse them are the case the drive was designed for (§4.2's alibi), and they need births, which need `mate` (4.3's last act). Nothing was tuned (`GUARDRAILS.md` T4).
