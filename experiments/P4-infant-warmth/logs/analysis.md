# 4.4i: why newborns die — pooled (seeds 11–18, 26 days, 100 founders, scripted births)

Made by `analyse.ts` from `newborns.ts`'s JSON. Newborns "through" are those born 24 or more days before the run's end. Milk a day is kcal taken in ÷ 670.

## 1. How much care is enough

| | A | carry | water |
|---|---|---|---|
| newborns through | 394 | 394 | 394 |
| **alive 24 days after birth** | **0** | **2** | **6** |
| alive at 24 days, by seed | 0, 0, 0, 0, 0, 0, 0, 0 | 0, 2, 0, 0, 0, 0, 0, 0 | 0, 6, 0, 0, 0, 0, 0, 0 |
| days lived (to 24), mean; seed means | 1.0; 0.1–3.6 | 1.6; 0.1–7.2 | 2.3; 0.1–11.6 |
| days lived, median | 0.3 | 0.4 | 0.3 |
| milk a day while alive, kg: mean (median) | 0.078 (0.033) | 0.258 (0.230) | 0.496 (0.275) |
| water in ÷ water out while alive (pooled) | 0.62 | 0.94 | 1.01 |
| kcal in ÷ kcal out while alive (pooled) | 0.11 | 0.58 | 1.31 |
| mothers delivered; alive at day 26 | 394; 243 | 394; 229 | 394; 251 |
| script: mothers put back; newborns lifted | 0; 0 | 0; 725 | 0; 1326 |
| water (added after the first results): kg of water given mothers | – | – | 1506 |
| feed: kg got of kg asked; ticks the breast had less than asked | – | – | 835 of 5025; 100% |

Arm **water** was added after the first pooled results (not preregistered): as feed, with each mother's body water topped up to full at every tick's end.

Deaths before 24 days, by cause (exact, read at the death door):

| cause | A | carry | water |
|---|---|---|---|
| dehydration | 8 | 9 | 2 |
| hypothermia | 373 | 355 | 352 |
| starvation | 2 | 0 | 0 |
| blows | 9 | 27 | 31 |
| animal | 2 | 1 | 3 |

By whether its mother lived through its 24 days (added after the first pooled results):

| | A | carry | water |
|---|---|---|---|
| mother lived: newborns; alive at 24 days | 258; 0 | 233; 1 | 286; 4 |
| mother lived: deaths by cause | hypothermia 245, blows 7, dehydration 3, animal 2, starvation 1 | hypothermia 214, blows 13, dehydration 4, animal 1 | hypothermia 257, blows 21, dehydration 2, animal 2 |
| mother died first: newborns; alive at 24 days | 136; 0 | 161; 1 | 108; 2 |

## 2. A newborn's first days as a budget

**A** (per newborn-day alive; milk = kcal in ÷ 670; basal at its mass and body age)

| day of life | newborns alive | milk kg | kcal in | kcal out | basal kcal | water in kg | water out kg | alone | mother ≤0.4 m | carried | core °C | shivering | mother alive |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 184.6 | 0.109 | 73 | 412 | 143 | 0.147 | 0.199 | 53% | 44% | 2% | 32.7 | 93% | 99% |
| 1 | 78.0 | 0.039 | 26 | 406 | 141 | 0.082 | 0.151 | 81% | 8% | 5% | 33.7 | 88% | 99% |
| 2 | 38.7 | 0.047 | 31 | 402 | 136 | 0.088 | 0.150 | 84% | 3% | 2% | 33.8 | 90% | 100% |
| 3 | 29.2 | 0.051 | 34 | 425 | 133 | 0.093 | 0.150 | 86% | 0% | 0% | 33.8 | 89% | 99% |
| 4 | 18.7 | 0.033 | 22 | 450 | 132 | 0.081 | 0.128 | 86% | 0% | 0% | 33.5 | 90% | 97% |
| 5 | 13.0 | 0.000 | 0 | 409 | 127 | 0.047 | 0.119 | 83% | 0% | 0% | 34.3 | 85% | 100% |
| 6 | 12.4 | 0.000 | 0 | 383 | 123 | 0.044 | 0.112 | 76% | 0% | 0% | 34.8 | 86% | 100% |
| 8 | 1.2 | 0.000 | 0 | 477 | 82 | 0.056 | 0.104 | 100% | 0% | 0% | 33.5 | 92% | 100% |

**carry** (per newborn-day alive; milk = kcal in ÷ 670; basal at its mass and body age)

| day of life | newborns alive | milk kg | kcal in | kcal out | basal kcal | water in kg | water out kg | alone | mother ≤0.4 m | carried | core °C | shivering | mother alive |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 210.9 | 0.229 | 153 | 399 | 143 | 0.253 | 0.271 | 1% | 100% | 98% | 33.0 | 92% | 100% |
| 1 | 105.7 | 0.202 | 135 | 386 | 142 | 0.226 | 0.249 | 1% | 99% | 99% | 33.8 | 88% | 99% |
| 2 | 59.9 | 0.406 | 272 | 395 | 140 | 0.421 | 0.400 | 2% | 98% | 98% | 34.2 | 88% | 98% |
| 3 | 46.5 | 0.585 | 392 | 395 | 139 | 0.565 | 0.536 | 2% | 98% | 97% | 34.3 | 90% | 98% |
| 4 | 36.8 | 0.610 | 409 | 422 | 144 | 0.585 | 0.575 | 9% | 91% | 90% | 34.0 | 91% | 91% |
| 5 | 31.7 | 0.450 | 301 | 413 | 146 | 0.441 | 0.465 | 41% | 58% | 58% | 34.5 | 82% | 58% |
| 6 | 30.0 | 0.250 | 168 | 395 | 146 | 0.271 | 0.311 | 65% | 34% | 34% | 34.8 | 82% | 34% |
| 8 | 16.3 | 0.455 | 305 | 372 | 152 | 0.442 | 0.525 | 51% | 42% | 42% | 35.8 | 64% | 42% |
| 10 | 9.0 | 0.825 | 553 | 410 | 169 | 0.781 | 0.765 | 33% | 66% | 66% | 35.1 | 66% | 66% |
| 13 | 7.0 | 0.901 | 603 | 463 | 185 | 0.843 | 0.786 | 24% | 71% | 71% | 35.9 | 78% | 71% |
| 16 | 3.0 | 1.446 | 969 | 529 | 208 | 1.328 | 1.294 | 0% | 100% | 99% | 36.1 | 65% | 100% |
| 20 | 2.0 | 1.366 | 915 | 585 | 237 | 1.265 | 1.218 | 0% | 100% | 100% | 36.1 | 75% | 100% |
| 23 | 2.0 | 0.304 | 204 | 740 | 238 | 0.353 | 0.451 | 0% | 50% | 50% | 35.6 | 78% | 50% |

**water** (per newborn-day alive; milk = kcal in ÷ 670; basal at its mass and body age)

| day of life | newborns alive | milk kg | kcal in | kcal out | basal kcal | water in kg | water out kg | alone | mother ≤0.4 m | carried | core °C | shivering | mother alive |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 212.7 | 0.270 | 181 | 397 | 143 | 0.284 | 0.293 | 2% | 100% | 98% | 32.9 | 92% | 100% |
| 1 | 108.3 | 0.314 | 211 | 390 | 145 | 0.323 | 0.315 | 1% | 99% | 98% | 33.7 | 88% | 99% |
| 2 | 60.3 | 0.531 | 356 | 395 | 143 | 0.512 | 0.481 | 1% | 99% | 99% | 34.1 | 88% | 99% |
| 3 | 49.5 | 0.876 | 587 | 400 | 143 | 0.815 | 0.753 | 0% | 100% | 100% | 34.4 | 89% | 100% |
| 4 | 43.6 | 1.376 | 922 | 422 | 149 | 1.253 | 1.175 | 0% | 100% | 100% | 34.0 | 89% | 100% |
| 5 | 39.7 | 1.507 | 1009 | 415 | 159 | 1.368 | 1.303 | 0% | 100% | 100% | 34.9 | 76% | 100% |
| 6 | 38.0 | 1.512 | 1013 | 406 | 167 | 1.372 | 1.313 | 0% | 100% | 99% | 35.6 | 73% | 100% |
| 8 | 31.2 | 1.478 | 990 | 402 | 180 | 1.354 | 1.318 | 3% | 97% | 96% | 36.2 | 63% | 97% |
| 10 | 29.0 | 1.456 | 976 | 438 | 191 | 1.343 | 1.294 | 3% | 97% | 96% | 35.5 | 64% | 97% |
| 13 | 22.9 | 1.511 | 1012 | 506 | 213 | 1.383 | 1.343 | 0% | 100% | 98% | 36.0 | 76% | 100% |
| 16 | 20.0 | 1.350 | 905 | 555 | 228 | 1.247 | 1.230 | 10% | 90% | 87% | 35.1 | 70% | 90% |
| 20 | 14.7 | 1.003 | 672 | 635 | 243 | 0.960 | 0.992 | 33% | 67% | 67% | 35.0 | 86% | 67% |
| 23 | 7.7 | 0.666 | 446 | 704 | 246 | 0.679 | 0.748 | 56% | 44% | 44% | 33.8 | 95% | 44% |

### At death, by cause (pooled over arms shown)

**A**

| cause | n | days lived, median | milk a day, kg (median) | water in ÷ out | water deficit share of mass (median) | fat at death kg (median; at birth) | core °C (median) | alone | at night (18–6 h) | carried | mother ≤0.4 m |
|---|---|---|---|---|---|---|---|---|---|---|---|
| dehydration | 8 | 7.2 | 0.008 | 0.40 | 0.150 | 0.18; 0.47 | 35.7 | 88% | 38% | 0% | 0% |
| hypothermia | 373 | 0.3 | 0.052 | 0.69 | 0.002 | 0.38; 0.41 | 25.9 | 58% | 100% | 2% | 38% |
| starvation | 2 | 8.6 | 0.025 | 0.56 | 0.060 | 0.08; 0.38 | 34.0 | 100% | 0% | 0% | 0% |
| blows | 9 | 0.7 | 0.182 | 0.32 | -0.001 | 0.38; 0.41 | 37.0 | 0% | 44% | 22% | 89% |
| animal | 2 | 1.3 | 0.063 | 0.14 | 0.028 | 0.33; 0.36 | 32.0 | 100% | 100% | 0% | 0% |

**carry**

| cause | n | days lived, median | milk a day, kg (median) | water in ÷ out | water deficit share of mass (median) | fat at death kg (median; at birth) | core °C (median) | alone | at night (18–6 h) | carried | mother ≤0.4 m |
|---|---|---|---|---|---|---|---|---|---|---|---|
| dehydration | 9 | 9.8 | 0.327 | 0.87 | 0.150 | 0.21; 0.41 | 37.0 | 78% | 22% | 22% | 22% |
| hypothermia | 355 | 0.3 | 0.234 | 0.95 | -0.001 | 0.38; 0.41 | 25.9 | 5% | 100% | 94% | 95% |
| blows | 27 | 0.8 | 0.288 | 0.80 | -0.003 | 0.39; 0.41 | 35.1 | 0% | 48% | 96% | 96% |
| animal | 1 | 18.9 | 0.893 | 0.97 | 0.021 | 0.59; 0.36 | 37.0 | 100% | 0% | 0% | 0% |

**water**

| cause | n | days lived, median | milk a day, kg (median) | water in ÷ out | water deficit share of mass (median) | fat at death kg (median; at birth) | core °C (median) | alone | at night (18–6 h) | carried | mother ≤0.4 m |
|---|---|---|---|---|---|---|---|---|---|---|---|
| dehydration | 2 | 21.4 | 0.959 | 1.00 | 0.150 | 0.66; 0.43 | 37.0 | 100% | 0% | 0% | 0% |
| hypothermia | 352 | 0.3 | 0.288 | 1.03 | -0.002 | 0.39; 0.40 | 25.9 | 4% | 100% | 95% | 96% |
| blows | 31 | 2.1 | 0.642 | 0.99 | -0.005 | 0.44; 0.41 | 37.0 | 0% | 42% | 100% | 100% |
| animal | 3 | 2.3 | 0.259 | 0.89 | 0.001 | 0.38; 0.43 | 32.5 | 100% | 100% | 0% | 0% |

At birth (A): mass 2.90 kg median (2.13–3.94), fat 0.41 kg, basal 140 kcal a day; born at night (18–6 h) 0%.

## 3. Choices, arm A

**Mothers (choices while her newborn lives, under 24 days).** "kin" is the other of the pair; caring acts are approach, lift (pick up), touch, follow or attend on it and, for a newborn, suckling at her.

| where the other is | band | decisions | separation > 0 | separation drive mean | hunger or thirst > 0.5 | a caring act a candidate | lift a candidate | caring act won | of those offered: won | caring act best-valued | best but lost to chance | needy: offered, won | predicted separation change of the best caring act | what won (share of decisions) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| near | day0 | 2283 | 9% | 0.003 | 0% | 100% | 48.5% | 4% | 4% | 7% | 6% | 100%, 0% | -0.000 | eat 30%, approachFood 12%, sleep 10%, approachOther 10%, objects 10%, avoidOther 7% |
| near | days1to3 | 188 | 11% | 0.002 | 0% | 100% | 21.8% | 2% | 2% | 4% | 3% | –, – | -0.006 | sleep 27%, approachFood 16%, eat 14%, approachOther 10%, avoidOther 10%, objects 8% |
| near | all | 2471 | 9% | 0.003 | 0% | 100% | 46.5% | 4% | 4% | 7% | 6% | 100%, 0% | -0.001 | eat 29%, approachFood 12%, sleep 11%, approachOther 10%, objects 10%, avoidOther 8% |
| awaySeen | day0 | 276 | 50% | 0.186 | 0% | 100% | 5.8% | 1% | 1% | 0% | 0% | 100%, 0% | 0.023 | sleep 38%, eat 13%, approachFood 13%, approachOther 8%, avoidOther 8%, objects 5% |
| awaySeen | days1to3 | 83 | 55% | 0.190 | 0% | 100% | 12.0% | 1% | 1% | 2% | 2% | –, – | 0.008 | sleep 22%, objects 20%, approachFood 19%, approachOther 8%, eat 7%, gather 6% |
| awaySeen | all | 359 | 51% | 0.187 | 0% | 100% | 7.2% | 1% | 1% | 1% | 1% | 100%, 0% | 0.019 | sleep 35%, approachFood 14%, eat 12%, objects 9%, approachOther 8%, avoidOther 7% |
| awayUnseen | day0 | 2462 | 54% | 0.147 | 1% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 24%, avoidOther 18%, sleep 12%, objects 11%, approachFood 9%, approachOther 8% |
| awayUnseen | days1to3 | 2952 | 48% | 0.154 | 23% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | avoidOther 20%, eat 20%, sleep 18%, approachFood 12%, approachOther 11%, objects 8% |
| awayUnseen | days4on | 1339 | 35% | 0.061 | 35% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 20%, sleep 19%, objects 18%, avoidOther 13%, approachOther 12%, approachFood 7% |
| awayUnseen | all | 6753 | 48% | 0.133 | 17% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 21%, avoidOther 18%, sleep 16%, objects 11%, approachOther 10%, approachFood 10% |

Value terms, mean over decisions where a caring act was a candidate: winner minus the best caring act (positive: the winner predicted more of that), and the best caring act's own terms.

| where the other is | decisions with a caring candidate | winner − best caring act | best caring act |
|---|---|---|---|
| near | 2470 | fatigue +0.054, cold +0.034, needCuriosity -0.017, curiosity -0.011, innate +0.002, thirst +0.002 | needCuriosity +0.107, fatigue -0.063, curiosity +0.060, cold -0.031, mating -0.004, thirst -0.003 |
| awaySeen | 359 | fatigue +0.084, needCuriosity -0.018, separation +0.013, curiosity -0.009, cold +0.008, thirst +0.005 | needCuriosity +0.103, fatigue -0.061, curiosity +0.056, separation -0.017, thirst -0.007, cold -0.007 |

**Newborns.** "kin" is the other of the pair; caring acts are approach, lift (pick up), touch, follow or attend on it and, for a newborn, suckling at her.

| where the other is | band | decisions | separation > 0 | separation drive mean | hunger or thirst > 0.5 | a caring act a candidate | lift a candidate | caring act won | of those offered: won | caring act best-valued | best but lost to chance | needy: offered, won | predicted separation change of the best caring act | what won (share of decisions) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| near | day0 | 9720 | 5% | 0.001 | 99% | 100% | 0.0% | 80% | 80% | 84% | 6% | 100%, 81% | -0.002 | kinSuckle 79%, persons 6%, explore 6%, eat 3%, gather 1%, objects 1% |
| near | days1to3 | 493 | 0% | 0.000 | 88% | 100% | 0.0% | 52% | 52% | 53% | 3% | 100%, 55% | -0.008 | kinSuckle 50%, explore 17%, persons 8%, eat 7%, gather 5%, objects 4% |
| near | all | 10213 | 5% | 0.001 | 99% | 100% | 0.0% | 79% | 79% | 83% | 6% | 100%, 79% | -0.002 | kinSuckle 78%, explore 6%, persons 6%, eat 3%, gather 1%, objects 1% |
| awaySeen | day0 | 573 | 19% | 0.031 | 98% | 100% | 0.0% | 4% | 4% | 1% | 1% | 100%, 4% | -0.003 | explore 34%, persons 18%, avoidOther 13%, approachOther 7%, approachFood 7%, eat 6% |
| awaySeen | days1to3 | 316 | 49% | 0.098 | 100% | 100% | 0.0% | 5% | 5% | 2% | 0% | 100%, 5% | -0.003 | persons 37%, explore 23%, eat 9%, objects 8%, kinStay 5%, avoidOther 4% |
| awaySeen | days4on | 4 | 100% | 0.143 | 100% | 100% | 0.0% | 0% | 0% | 0% | 0% | 100%, 0% | -0.011 | explore 50%, eat 25%, persons 25% |
| awaySeen | all | 893 | 30% | 0.055 | 99% | 100% | 0.0% | 4% | 4% | 1% | 1% | 100%, 4% | -0.003 | explore 30%, persons 25%, avoidOther 10%, eat 7%, objects 5%, approachFood 5% |
| awayUnseen | day0 | 5225 | 21% | 0.017 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 30%, persons 15%, avoidOther 12%, eat 9%, objects 8%, gather 8% |
| awayUnseen | days1to3 | 5777 | 18% | 0.032 | 98% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 25%, persons 16%, objects 13%, eat 11%, avoidOther 10%, gather 9% |
| awayUnseen | days4on | 2709 | 21% | 0.043 | 99% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 36%, persons 23%, objects 10%, eat 7%, avoidOther 6%, approachOther 6% |
| awayUnseen | all | 13711 | 20% | 0.028 | 99% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 29%, persons 17%, objects 11%, avoidOther 10%, eat 9%, gather 7% |
| orphan | day0 | 44 | 23% | 0.011 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 25%, approachFood 23%, avoidOther 14%, objects 11%, approachOther 7%, persons 7% |
| orphan | days1to3 | 17 | 76% | 0.177 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 47%, approachFood 18%, objects 12%, approachOther 6%, avoidPerson 6%, rest 6% |
| orphan | days4on | 16 | 100% | 0.228 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 44%, eat 13%, gather 13%, objects 13%, approachOther 6%, avoidOther 6% |
| orphan | all | 77 | 51% | 0.093 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 34%, approachFood 17%, objects 12%, avoidOther 9%, approachOther 6%, eat 5% |

Value terms, mean over decisions where a caring act was a candidate: winner minus the best caring act (positive: the winner predicted more of that), and the best caring act's own terms.

| where the other is | decisions with a caring candidate | winner − best caring act | best caring act |
|---|---|---|---|
| near | 10213 | innate -0.028, cold +0.014, restlessness +0.009, needCuriosity +0.009, curiosity +0.003, fatigue +0.001 | innate +0.386, needCuriosity +0.070, curiosity +0.023, cold -0.018, fatigue -0.005, hunger +0.003 |
| awaySeen | 893 | innate +0.098, restlessness +0.046, needCuriosity -0.036, cold +0.032, curiosity -0.016, hunger +0.002 | needCuriosity +0.141, curiosity +0.053, cold -0.009, hunger -0.005, fatigue +0.002, thirst -0.001 |

Mothers' time away (more than 0.4 m, not carrying it): 291 mother-days; at sleep 31%, avoidOther 19%, eat 11%, approachOther 10%, approachFood 10%, sleepForced 6%, gather 4%, persons 3%, objects 2%.

Mothers' time near or carrying it: 89 mother-days; at sleep 22%, eat 16%, unknown 14%, approachFood 13%, approachOther 10%, sleepForced 7%, kinStay 6%, gather 4%, persons 3%.

## 3. Choices, arm carry

**Mothers (choices while her newborn lives, under 24 days).** "kin" is the other of the pair; caring acts are approach, lift (pick up), touch, follow or attend on it and, for a newborn, suckling at her.

| where the other is | band | decisions | separation > 0 | separation drive mean | hunger or thirst > 0.5 | a caring act a candidate | lift a candidate | caring act won | of those offered: won | caring act best-valued | best but lost to chance | needy: offered, won | predicted separation change of the best caring act | what won (share of decisions) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| near | day0 | 5511 | 10% | 0.011 | 1% | 100% | 0.0% | 5% | 5% | 6% | 5% | 100%, 3% | -0.000 | eat 23%, sleep 14%, avoidOther 13%, approachFood 10%, approachOther 9%, objects 8% |
| near | days1to3 | 4966 | 20% | 0.015 | 25% | 100% | 0.0% | 5% | 5% | 5% | 3% | 100%, 4% | -0.001 | sleep 20%, eat 15%, avoidOther 14%, approachFood 11%, objects 10%, approachOther 10% |
| near | days4on | 2578 | 31% | 0.013 | 64% | 100% | 0.0% | 2% | 2% | 2% | 1% | 100%, 2% | -0.001 | eat 24%, sleep 19%, avoidOther 15%, approachFood 10%, approachOther 8%, objects 5% |
| near | all | 13055 | 18% | 0.013 | 22% | 100% | 0.0% | 4% | 4% | 5% | 3% | 100%, 3% | -0.001 | eat 20%, sleep 17%, avoidOther 13%, approachFood 10%, approachOther 9%, objects 8% |

Value terms, mean over decisions where a caring act was a candidate: winner minus the best caring act (positive: the winner predicted more of that), and the best caring act's own terms.

| where the other is | decisions with a caring candidate | winner − best caring act | best caring act |
|---|---|---|---|
| near | 13050 | fatigue +0.062, cold +0.024, needCuriosity -0.017, curiosity -0.010, thirst +0.004, restlessness +0.002 | needCuriosity +0.100, fatigue -0.060, curiosity +0.054, cold -0.020, thirst -0.005, pain -0.001 |

**Newborns.** "kin" is the other of the pair; caring acts are approach, lift (pick up), touch, follow or attend on it and, for a newborn, suckling at her.

| where the other is | band | decisions | separation > 0 | separation drive mean | hunger or thirst > 0.5 | a caring act a candidate | lift a candidate | caring act won | of those offered: won | caring act best-valued | best but lost to chance | needy: offered, won | predicted separation change of the best caring act | what won (share of decisions) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| near | day0 | 24118 | 6% | 0.004 | 99% | 100% | 0.0% | 80% | 80% | 83% | 5% | 100%, 80% | -0.007 | kinSuckle 79%, persons 5%, explore 5%, eat 3%, gather 1%, avoidOther 1% |
| near | days1to3 | 14905 | 10% | 0.018 | 82% | 100% | 0.0% | 65% | 65% | 68% | 4% | 100%, 68% | -0.004 | kinSuckle 64%, explore 7%, persons 7%, eat 6%, objects 5%, gather 3% |
| near | days4on | 10463 | 5% | 0.007 | 33% | 100% | 0.0% | 53% | 53% | 55% | 4% | 100%, 16% | -0.001 | kinSuckle 52%, explore 12%, persons 8%, eat 8%, gather 7%, objects 7% |
| near | all | 49486 | 7% | 0.009 | 80% | 100% | 0.0% | 70% | 70% | 73% | 4% | 100%, 71% | -0.005 | kinSuckle 69%, explore 7%, persons 6%, eat 5%, objects 3%, gather 3% |
| orphan | day0 | 6 | 17% | 0.000 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | explore 67%, approachFood 17%, avoidOther 17% |
| orphan | days1to3 | 114 | 0% | 0.000 | 100% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 37%, objects 20%, avoidOther 16%, explore 6%, gather 5%, approachFood 5% |
| orphan | days4on | 4079 | 12% | 0.033 | 98% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 19%, objects 18%, persons 13%, explore 12%, avoidOther 12%, gather 9% |
| orphan | all | 4199 | 12% | 0.032 | 98% | 0% | 0.0% | 0% | – | – | – | 0%, – | – | eat 19%, objects 18%, persons 12%, explore 12%, avoidOther 12%, gather 9% |

Value terms, mean over decisions where a caring act was a candidate: winner minus the best caring act (positive: the winner predicted more of that), and the best caring act's own terms.

| where the other is | decisions with a caring candidate | winner − best caring act | best caring act |
|---|---|---|---|
| near | 49486 | innate -0.038, cold +0.033, restlessness +0.014, hunger +0.008, needCuriosity +0.007, fatigue +0.002 | innate +0.318, needCuriosity +0.046, curiosity +0.018, cold -0.017, hunger -0.011, fatigue -0.007 |

Mothers' time away (more than 0.4 m, not carrying it): 0 mother-days; at .

Mothers' time near or carrying it: 548 mother-days; at sleep 31%, avoidOther 13%, eat 13%, approachFood 10%, approachOther 9%, sleepForced 6%, kinStay 6%, unknown 2%, gather 2%.

## 4. Blows, acts on the other, and mothers (added after the first pooled results; not preregistered)

| | A | carry | water |
|---|---|---|---|
| strikes begun on a living newborn under 24 days: by its mother (while carried) | 32 (3) | 104 (104) | 176 (176) |
| by another (while carried) | 59 (1) | 36 (26) | 83 (82) |
| by itself | 1 | 0 | 0 |
| mothers' winning acts on her newborn, by kind | give 56, strike 37, follow 35, touch 29, attend 23, avoid 12, pick up 9, approach 8, take 7, mate 6, drop 3 | drop 334, attend 233, give 185, touch 182, strike 131, follow 127, take 114, approach 14, avoid 13 | drop 936, take 348, give 285, touch 269, attend 264, follow 204, strike 203, approach 23, avoid 20 |
| newborns' winning acts on its mother, by kind | consume 7957, touch 40, attend 39, follow 32, give 27, take 22, strike 15, avoid 4, approach 3 | consume 34075, give 162, take 150, touch 138, follow 137, strike 131, attend 114, approach 11, avoid 8 | consume 32439, give 285, touch 240, follow 213, attend 182, take 173, strike 167, approach 21, avoid 6 |
| mothers who died after delivering (of delivered) | 151 of 394 | 165 of 394 | 143 of 394 |
| their causes | dehydration 69, animal 39, starvation 20, blows 11, poisoning 5, shock 4, infection 3 | dehydration 76, animal 45, starvation 18, blows 13, poisoning 6, shock 4, infection 2, hyperthermia 1 | animal 51, starvation 37, dehydration 36, poisoning 8, blows 6, infection 3, shock 2 |
| days after delivery, median | 10.6 | 11.1 | 16.7 |

Mothers' energy and water a day since delivering (per mother-day alive): kcal in, kcal out, water in kg, water out kg.

| days since delivery | A | carry | water |
|---|---|---|---|
| 0–0 | 690, 3771, 1.04, 1.73 | 615, 3739, 0.98, 1.68 | 591, 3733, 2.44, 1.89 |
| 1–2 | 624, 2719, 1.01, 1.27 | 636, 2764, 1.04, 1.34 | 562, 2774, 1.09, 1.45 |
| 3–4 | 603, 2583, 1.13, 1.37 | 569, 2606, 1.09, 1.41 | 525, 2647, 1.13, 1.49 |
| 5–7 | 588, 2506, 1.18, 1.33 | 669, 2556, 1.24, 1.35 | 593, 2621, 1.28, 1.50 |
| 8–13 | 836, 2531, 1.38, 1.53 | 935, 2633, 1.48, 1.62 | 838, 2637, 1.44, 1.64 |
| 14–23 | 1016, 2624, 1.56, 1.72 | 1112, 2688, 1.66, 1.82 | 974, 2675, 1.58, 1.77 |

Checks: every watched choice recomputed exactly (weights and the act begun), by arm: A 34477 choices, carry 66740 choices, water 78677 choices.
