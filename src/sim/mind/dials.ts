// The mind's heritable dials (docs/DESIGN.md §4.7, §4.10.6): parameters of the faculties that learn and
// choose, carried on the genome like the body's dials (body/genetics.ts, D-047). Each can be taken by
// evolution to the value at which it does nothing. None is a drive. Those that weigh what is done with or to
// another agent (§5.11–§5.16) are each one disposition with its own alibi, and say nothing of whom.

import { defineDial } from '../core/registry.ts';
import type { DialDef } from '../core/registry.ts';

// ALIBI: how far one experience moves what an animal expects is a property of its nervous system; a mind
// that moves too far chases noise and one that moves too little misses change, whether or not any
// other animal exists. Multiplies the prior variance and its regrowth (§4.7.6).
export const LEARNING_RATE: DialDef = defineDial({ name: 'learningRate', min: 0, max: 4, neutral: 0 });

// ALIBI: what eating a plant or standing in a place brings can arrive hours later (plant poisons, §2.7)
// in a world with no one else in it; a longer memory of what was done catches slower consequences and
// more coincidences. Half-life of eligibility, hours (§4.7.7).
export const TRACE_HALF_LIFE: DialDef = defineDial({ name: 'traceHalfLife', min: 0, max: 12, neutral: 0 });

// ALIBI: an animal that tries what it has not tried finds food and water it would otherwise never find,
// and pays for it in time and harm, with or without any other animal (§4.2). Weight of the bonus for
// uncertainty (§4.7.10).
export const CURIOSITY: DialDef = defineDial({ name: 'curiosity', min: 0, max: 2, neutral: 0 });

// ALIBI: an animal that always does what it expects to be best never learns that it was wrong, and one
// that ignores what it expects wastes what it learned; how much chance enters a choice matters in any
// changing world. Softmax temperature (§4.7.10); at its top, choice almost ignores value.
export const EXPLORATION_TEMPERATURE: DialDef = defineDial({ name: 'explorationTemperature', min: 0.001, max: 1, neutral: 1 });

// ALIBI: the same mean harm can come as a steady small cost or a rare large one, and how much the spread
// counts weighs survival against gain whether or not any group ever forms. At 0 the spread of pain is
// counted exactly as the quadratic drive cost expects it (§4.10.2).
export const RISK_TOLERANCE: DialDef = defineDial({ name: 'riskTolerance', min: -1, max: 1, neutral: 0 });

// ALIBI: harm and relief can come from causes no sense picks up (a cat in tall cover at night, a poison
// felt hours after eating, sickness from water, §2.7) in a world with no one else in it. A mind that sets
// aside what its known causes could not explain, tied to where, in what light and in what season it
// happened, can expect it again there; one that does so too readily expects what never comes. The dial
// is a liability (§4.11.6): the mind reads max(0, value), so every value at or below 0 sets nothing aside
// and leaves the mind of 3.4, and mutation moves it up and down alike.
export const HIDDEN_CAUSE_BIAS: DialDef = defineDial({ name: 'hiddenCauseBias', min: -4, max: 4, neutral: 0 });

// ALIBI: plants defend themselves with poisons that act hours after they are eaten (§2.7), and water and
// carcasses carry microbes that sicken the gut (§2.14), in a world where no one else exists; a mind that
// links its gut's illness to what it last swallowed, over the hours a gut takes, eats less of what
// poisons it. Half-life, hours, of a second eligibility kernel that reaches back only to acts of eating
// and drinking, and only with the part of pain the gut adds (§4.13). At 0, or at any value no longer than
// `traceHalfLife`, it adds nothing.
export const GUT_TRACE_HALF_LIFE: DialDef = defineDial({ name: 'gutTraceHalfLife', min: 0, max: 24, neutral: 0 });

// ALIBI: for any lone forager, trying an option whose outcome is unknown can only pay where the best
// known outcome leaves a need unmet, so information about the untried is worth more the less the known
// options meet a pressing need, whether or not anyone else exists. Weight on the unmet need, added to
// curiosity's weight on the bonus for uncertainty (§4.15.1). At 0 it adds nothing.
export const NEED_CURIOSITY: DialDef = defineDial({ name: 'needCuriosity', min: 0, max: 4, neutral: 0 });

// ALIBI: an animal short of food or water that moves on meets new places, and new food and water, more
// often than one that stays (food- and water-deprived animals move more, measured in rats), whether or not
// anyone else exists; one that moves too much spends what it lacks. Share of the more pressing intake
// drive's whole cost that a walk on a heading is worth (§4.15.2). At 0 it adds nothing.
export const RESTLESSNESS: DialDef = defineDial({ name: 'restlessness', min: 0, max: 2, neutral: 0 });

// Whom to copy (§5.6, §5.11): heuristics weighing what is watched while attending another person, each
// allowed with an alibi as a cheap way to pick what to learn from (GUARDRAILS.md T3). Each is neutral at 0,
// where every model and every behaviour watched counts alike, and evolution can move it either way.

// ALIBI: an animal foraging within sight of others of its kind learns what is worth eating sooner, and at
// less risk, from those it has seen at food more often; it pays among foragers that never meet again.
// Exponent on the model's seen-eating share against everyone known (§5.11.4).
export const SUCCESS_BIAS: DialDef = defineDial({ name: 'successBias', min: -2, max: 2, neutral: 0 });

// ALIBI: where what makes another worth watching is hard to see, that others of its kind keep their eyes
// on it is a cheap sign that something worth seeing is there (animals follow others' gaze toward food and
// danger); it needs no lasting ties. Exponent on the hours others were seen watching the model (§5.11.4).
export const ATTENDED_MODEL_BIAS: DialDef = defineDial({ name: 'attendedModelBias', min: -2, max: 2, neutral: 0 });

// ALIBI: what many of one's kind are seen doing has been tried by many, so it is more often worth doing than
// what one alone does (fish choose the patch most others feed at); any loose aggregation offers it.
// Exponent on one plus the others seen doing what the model does (§5.11.4).
export const CONFORMITY_BIAS: DialDef = defineDial({ name: 'conformityBias', min: -2, max: 2, neutral: 0 });

// Attachment and separation (§4.2, §5.12.5): each a liability centred on its neutral 0, read as max(0, value),
// so every value at or below 0 does nothing and mutation moves it up and down alike.

// ALIBI: an infant that stays near the one who feeds and carries it survives, and so does one carried by an
// adult that stays near it; growing attached to whoever is near, feeds it and holds it is how a young animal
// comes to know that one, with no group needed beyond the two. Gain on a bond's growth (§5.12.3).
export const ATTACHMENT_STRENGTH: DialDef = defineDial({ name: 'attachmentStrength', min: -4, max: 4, neutral: 0 });

// ALIBI: a young animal that cries and searches when its carer is gone, or a carer that searches when its
// young is gone or hurt, loses fewer young; it needs only the two. How much the absence or visible injury of
// a bonded other is felt (§5.12.4).
export const SEPARATION_SENSITIVITY: DialDef = defineDial({ name: 'separationSensitivity', min: -4, max: 4, neutral: 0 });

// Mating (§5.13.5): a liability centred on its neutral 0, read as max(0, value), like attachment's two.

// ALIBI: where close kin are reared together, a disposition against mating with those one was reared beside
// lowers the share of young carrying two copies of a broken recessive allele; it needs no group beyond those reared
// together, and inbreeding depression is what can select for it (§7.5). Lowers the value of mate on a person
// the ledger marks co-reared by max(0, value) × the mating channel squared; at or below 0 it does nothing.
export const CO_REARED_MATE_AVERSION: DialDef = defineDial({ name: 'coRearedMateAversion', min: -4, max: 4, neutral: 0 });

// Watching (§5.14.8): a liability centred on its neutral 0, read as max(0, value), like attachment's two.

// ALIBI: an animal that takes up what others of its kind are seen doing to a kind of thing (eating a food,
// digging, standing by something) tries first what others have tried and go on doing, which is more often
// worth doing and less often harmful than what no one is seen doing (rats come to prefer a food smelled on
// another's breath); it needs no lasting tie to the one watched, and only what it chose to watch moves it.
// Log-odds a full pull adds to the act seen, on things of the kind seen (§5.14.4); at or below 0 none.
export const IMITATION_PULL: DialDef = defineDial({ name: 'imitationPull', min: -4, max: 4, neutral: 0 });

// The other sex (§5.16.1, Q20 answered by D-092): floored at its neutral 0, like gutTraceHalfLife.

// ALIBI: only a female and a male conceive, so in a world where no group ever forms a body that joins one of the
// other sex leaves young where one that joins either at random leaves about half as many. Adds to the value of
// mate on a person the look names and shows as the other sex, × the mating channel squared; at 0 it adds nothing.
export const OTHER_SEX_BIAS: DialDef = defineDial({ name: 'otherSexBias', min: 0, max: 4, neutral: 0 });

// Two dispositions from the birth (§5.17, Q22 answered by D-098): floored at their neutral 0, like otherSexBias.

// ALIBI: a newborn mammal knows nothing of what milk is or where it comes from; one that, hungry or thirsty, turns
// to and sucks at whatever body it lies against is fed from its first hours, in a world where no group ever forms.
// Adds to the value of consume on a person within 0.4 m, for a body under weaning age, × the more pressing of
// hunger and thirst squared (§5.17.1); at 0 it adds nothing. It says nothing of which body.
export const SUCKLING_PULL: DialDef = defineDial({ name: 'sucklingPull', min: 0, max: 4, neutral: 0 });

// ALIBI: a newborn mammal can neither follow nor feed itself; a mother who comes to know whatever young she finds
// beside her in the hours after she delivers, and so feels its absence, stays with the young she bore, in a world
// where no group ever forms (the hormones of late pregnancy and delivery open such a window in ewes and rats).
// Gain added to attachmentStrength's on bonds to persons seen as infants, for 4 hours after a delivery (§5.17.2);
// at 0 it adds nothing. It says nothing of whose young, nor of what to do.
export const BIRTH_BOND_GAIN: DialDef = defineDial({ name: 'birthBondGain', min: 0, max: 24, neutral: 0 });

// Need speeds up learning (§4.19, Q23 answered by D-106): floored at its neutral 0, like otherSexBias.
// ALIBI: a lone animal in need gains more from getting right what eased the need than a sated one does, whether or
// not any other animal exists: a wrong expectation about what feeds it costs a hungry body more than a fed one.
// After an act, its outcome counts as 1 + the dial × the highest level among the drives it eased times as reliable
// (the outcome noise R is divided by that, §4.19.1); every drive alike, and at 0 it changes nothing.
export const NEED_GAIN: DialDef = defineDial({ name: 'needGain', min: 0, max: 16, neutral: 0 });

// Coining (§6.2, §6.8.9, 5.2): a liability centred on its neutral 0, like hiddenCauseBias; read as min(1, max(0, value)).
// ALIBI: animals that learn their calls make up new ones (each young bottlenose dolphin makes up its own signature
// whistle, and others copy it to call that one); a sound bound to something not in view lets a parent and its young,
// or any two that meet, refer to it, with no group needed. The chance that a speaker makes up a token for a referent
// it wants to say and has none for, when the referent is not in view (§6.8.3); at or below 0 it never makes one up.
export const COINING_PROPENSITY: DialDef = defineDial({ name: 'coiningPropensity', min: -4, max: 4, neutral: 0 });

// Signal reliability's weight (§5.4, §6.5, §6.8.8, 5.4): centred on its neutral 0 like the copying biases.
// ALIBI: an animal that heeds most the calls of those whose calls have proved true wastes less on false alarms and
// empty places (vervet monkeys come to ignore one individual's calls after they prove false; Cheney & Seyfarth 1988,
// as remembered); it needs only that others of its kind call. The exponent on a teller's checked record, read by
// Laplace's rule as (hits + 1) ÷ (hits + misses + 2) ÷ ½, in the weight of what it said (§6.8.8); at 0 every teller
// counts alike, below 0 those proved wrong count more.
export const RELIABILITY_BIAS: DialDef = defineDial({ name: 'reliabilityBias', min: -2, max: 2, neutral: 0 });

// Disclosure (§6.4, §6.8.9, 5.4): a liability centred on its neutral 0, like attachment's; read as max(0, value).
// ALIBI: a parent whose young are watching it, and which lets them know what it found or what hurt it, loses fewer
// young (a hen's food calls draw her chicks to what she found, as remembered); it needs only the two. A signal at a
// person the look sees watching the chooser gains this × the chooser's bond to that person on its log-odds against
// every other candidate (§6.8.9); it predicts no outcome and says nothing of what to say. At or below 0 it adds nothing.
export const DISCLOSURE_TENDENCY: DialDef = defineDial({ name: 'disclosureTendency', min: -4, max: 4, neutral: 0 });

// What an act did to a pressing drive, learned apart (§4.20, Q29 answered by D-133): floored at its neutral 0, like needGain.
// ALIBI: what eating or drinking does for a lone animal depends on how empty or dry it is; one that keeps apart what a
// thing did for it in need expects the right thing when next in need, whether or not any other animal exists. The prior
// variance, against a thing's, of the key that holds what an act on a target did to hunger or thirst while it pressed
// (a third of its range or more, §4.20.2); at 0 no such key is made.
export const NEED_CONTEXT: DialDef = defineDial({ name: 'needContext', min: 0, max: 4, neutral: 0 });

// Swallowing what is at hand in need (§4.21, Q31 answered by D-143): floored at its neutral 0, like sucklingPull.
// ALIBI: a lone animal that has never met food or water, and whose throat takes water when it is dry and food when it is
// empty, is fed and watered by its first meeting with either, where one that waits to have learned dies beside them; no
// other animal is needed. Adds to the value of consume within reach (2 m), on water × thirst squared, on food in sight (a plant
// bearing, a carcass, a portion) × hunger squared (§4.21.2); at 0 it adds nothing. It says nothing of what is good to eat.
export const SWALLOWING_PULL: DialDef = defineDial({ name: 'swallowingPull', min: 0, max: 4, neutral: 0 });

/** The values a mind uses when its body carries no genome (a pipeline without body.genetics): the toy's (§4.10.6). */
export const MIND_DIAL_DEFAULTS = {
  learningRate: 1,
  traceHalfLife: 1,
  curiosity: 0.3,
  explorationTemperature: 0.01,
  riskTolerance: 0,
  /** Neutral: a mind without a genome sets nothing aside (§4.11.6). */
  hiddenCauseBias: 0,
  /** Neutral: a mind without a genome has no second kernel, and is 3.5's (§4.13.3). */
  gutTraceHalfLife: 0,
  /** Neutral: a mind without a genome is 3.6b's (§4.15.3). */
  needCuriosity: 0,
  restlessness: 0,
  /** Neutral: a mind without a genome copies without bias in whom (§5.11.4). */
  successBias: 0,
  attendedModelBias: 0,
  conformityBias: 0,
  /** Neutral: a mind without a genome forms no bonds and feels no separation (§5.12.5). */
  attachmentStrength: 0,
  separationSensitivity: 0,
  /** Neutral: a mind without a genome has no aversion to mating with anyone (§5.13.5). */
  coRearedMateAversion: 0,
  /** Neutral: a mind without a genome feels no pull toward what it saw done (§5.14.8). */
  imitationPull: 0,
  /** Neutral: a mind without a genome values mate on either sex alike (§5.16.1). */
  otherSexBias: 0,
  /** Neutral: a mind without a genome feels no pull toward suckling, and no window after a delivery (§5.17). */
  sucklingPull: 0,
  birthBondGain: 0,
  /** Neutral: a mind without a genome learns from every act alike, whatever drive it eased (§4.19.5). */
  needGain: 0,
  needContext: 0,
  /** Neutral: a mind without a genome is not drawn to swallow what is at hand (§4.21.3). */
  swallowingPull: 0,
  /** Neutral: a mind without a genome makes up no tokens (§6.8.9). */
  coiningPropensity: 0,
  /** Neutral: a mind without a genome weighs every teller alike (§6.8.8). */
  reliabilityBias: 0,
  /** Neutral: a mind without a genome is drawn to signal at no one (§6.8.9). */
  disclosureTendency: 0,
} as const;
