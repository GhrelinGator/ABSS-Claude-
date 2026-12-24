# Side work 25: what would keep a newborn warm through a night in the open (preregistration)

Written 2026-12-24 after reading and before any run of this experiment's scripts. A measurement: nothing in `src/` changes unless a source states the share of a held infant's skin against its carrier (D-034), and none read does (`results.md`). Nothing social is claimed: every protection below is put on the newborn by script, in the experiment only. Who covers whom, or a carrier choosing to warm, is in minds and not built.

## Question

4.4k (D-115) gave a newborn its measured warmth: on the founders' open night, held with 12% of its skin against its carrier, it dies of cold within 2.5–3.7 hours. Which of what the world already has (skin against another body, hides, fire, rock shelter, a lower wind near the ground), and how much of it, keeps a newborn's core at or above 35 °C through the founders' nights?

## Code

- `cover.ts`: 4.4k's `check.ts` bodies (newborn girls of 3.3 and 2.9 kg, 14% fat, asleep) in the real `body.heat` and `body.metabolism`, through **the founders' four measured nights**: side work 21's hour-by-hour means of air, radiant temperature and wind at living founders' bodies (`../P4-founder-spending/logs/nights-11..14.json`, seeds 11–14), 18:00 to 07:00 (13 hours), interpolated between hours, humidity 0.8; plus 4.4k's constant night (air 18, radiant 13, wind 1.5 m/s) for continuity. Each case: whether it lives, the lowest core, the hours below 35 °C, and what it spends as a multiple of basal.
- Cases (each with the 12% a held newborn has now, unless contact is the thing varied):
  - **skin against the carrier**: 12, 24, 36, 48, 60, 72%;
  - **a hide wrapped round it**: 0.5, 1, 2, 3 kg (0.4, 0.8, 1.6, 2.4 clo; §2.15's 0.8 clo a kg; the heat test's hide is 3 kg);
  - **a fire**: 5, 10 and 20 kW at 1.5 m, and 20 kW at 1 m (radiant flux 0.3 × heat ÷ 4π d², §2.16; the heat test's fire is 20 kW at 1.5 m);
  - **rock shelter** (§2.15's shares): an overhang (wind × 0.5, 60% of the sky hidden) and a cave (wind × 0.05, all the sky hidden); the cave's own air (a cave keeps the year's mean) is not modelled and not scripted;
  - **lying down**: wind × 0.5 [estimate: §3.9's logarithmic profile, roughness 3 cm, at about 0.2 m against 1.2 m gives 0.51]; posture's smaller radiating area is not scripted;
  - **combinations**: lying down with 36% contact; a 1 kg hide with 36% contact; a cave with 36% contact; a 10 kW fire at 1.5 m with a 1 kg hide.
- `newborns.ts`: 4.4i's script copied (that file left as it is), with one addition: an option `ABSS_COVER` that, between 18:00 and 07:00, sets a living newborn's surroundings after `body.exposure` and before `body.heat` (contact while carried; hide clo; fire's flux and shelter's or lying's wind and sky for the newborn and its mother alike). Arm `water` with no cover must reproduce 4.4k's water arm exactly (6 of 394 alive at 24 days).

## Predictions (from the physics, before any run)

A 3.3 kg newborn has 0.244 m² of skin and can make at most about 19.5 W (2.5 × basal); on a typical founders' night (operative about 16 °C, 1.6 m/s) its closed tissue (0.049) and still air (0.066) lose about 180 W/m² of exposed skin.

1. **Contact alone** needs about 55–60% of its skin covered to hold 35 °C on a typical night; at 36% it dies before morning on every night but the mildest-windless, and 72% holds every night.
2. **A hide**: 1 kg (0.8 clo) holds a typical night near its most heat; 2 kg (1.6 clo) holds all four nights, the 2.9 kg newborn included; 0.5 kg does not.
3. **A fire at 1.5 m** does not keep it alive (it raises the operative temperature by about 0.8, 1.6 and 3.3 °C at 5, 10 and 20 kW); 20 kW at 1 m (about 7.5 °C) helps but alone does not hold 35 °C on the coldest night.
4. **Shelter**: an overhang does not; a cave alone does not; a cave with 36% contact about holds.
5. **Lying down** alone does not; with 36% contact it does not hold 35 °C on the coldest night.
6. The 2.9 kg newborn needs a little more than the 3.3 kg in every case.

## Then, in the rearing script

The arms run in `newborns.ts` (seeds 11–18, 26 days, the `water` arm's carrying, feeding and mother's water) are chosen by a rule fixed now: **for each kind (contact, hide, fire, shelter, lying), the least amount in `cover.ts` that keeps the 2.9 kg newborn's core at or above 35 °C through all four founders' nights**, if any does; plus the `water` arm with no cover. Kinds with none that hold are not run. Reported: alive at 24 days, deaths by cause (cold, heat, blows, dehydration, starvation), deaths by heat in the day (a wrap is scripted only at night), against 4.4k's water arm (6 of 394; cold 352).

**What would change `src/`:** only a source stating the share of a held or carried infant's skin against its carrier (then `EXPOSURE.contactShare` for a carried body, told, not asked, D-034). A body in its carrier's lee, or posture, would be body mechanisms, built only with a source; none is planned here.
