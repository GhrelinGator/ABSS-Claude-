// D1, the give network (docs/DESIGN.md §8.2, §8.4.2; the check of §7.3): whether gives go to the persons a
// giver is bonded to, to those who show an injury, and to those who show one and are bonded, more than a
// choice blind to the giver's ledger would. The null is the shuffled ledger: within each give, the bond and
// injury of every person the giver could have given to are what they were, and the receiver is drawn among
// them at random (`choicePermutation`). Also the network's shape: reciprocity, kin bias by the genealogy, and
// how concentrated gives received are. A "give" is a label for a thing passing from one hand to another.

import type { Pedigree } from '../genealogy.ts';
import { choicePermutation, gini } from './permutation.ts';
import type { ChoiceEvent, ChoiceTest } from './permutation.ts';
import type { Records, Transfer } from './records.ts';

export interface GiveFlowOptions {
  /** Count only things of food (§5.9); default true (§7.3 is about food). */
  readonly foodOnly?: boolean;
  readonly draws?: number;
  readonly seed?: number;
  /** One-sided level at which a bias counts as present; default 0.05. */
  readonly alpha?: number;
  /** For kin bias; without it, kin bias is not measured. */
  readonly pedigree?: Pedigree | null;
}

export interface GiveFlow {
  readonly gives: number;
  readonly kg: number;
  /** Gives toward the bonded, the injured, the injured bonded (bond × injured), and kin (kinship); each against the shuffled ledger. */
  readonly bond: ChoiceTest;
  readonly injured: ChoiceTest;
  readonly bondInjured: ChoiceTest;
  readonly kin: ChoiceTest | null;
  /** The share of directed giver–receiver pairs whose reverse also gave at least once (NaN if no gives). */
  readonly reciprocity: number;
  /** Gini coefficient of gives received across every person alive at any time in the run. */
  readonly inflowGini: number;
  /** Whether each bias is present at `alpha` (and in its direction). */
  readonly fires: { readonly bond: boolean; readonly injured: boolean; readonly bondInjured: boolean; readonly kin: boolean };
}

/** The gives the detector counts. */
export function givesOf(records: Records, foodOnly = true): Transfer[] {
  return records.transfers.filter((t) => t.how === 'give' && (!foodOnly || t.food) && t.candidates.length > 0);
}

export function giveFlow(records: Records, options: GiveFlowOptions = {}): GiveFlow {
  const gives = givesOf(records, options.foodOnly ?? true);
  const draws = options.draws ?? 10_000;
  const seed = options.seed ?? 1;
  const alpha = options.alpha ?? 0.05;
  const events = (value: (t: Transfer, i: number) => number): ChoiceEvent[] =>
    gives.map((t) => ({ chosen: 0, values: t.candidates.map((_, i) => value(t, i)) }));
  const bond = choicePermutation(
    events((t, i) => t.candidates[i].bond),
    draws,
    seed,
  );
  const injured = choicePermutation(
    events((t, i) => (t.candidates[i].injured ? 1 : 0)),
    draws,
    seed + 1,
  );
  const bondInjured = choicePermutation(
    events((t, i) => (t.candidates[i].injured ? t.candidates[i].bond : 0)),
    draws,
    seed + 2,
  );
  const pedigree = options.pedigree ?? null;
  const kin =
    pedigree === null
      ? null
      : choicePermutation(
          events((t, i) => pedigree.kinship(t.from, t.candidates[i].id)),
          draws,
          seed + 3,
        );

  const pairs = new Set<string>();
  for (const t of gives) pairs.add(`${t.from}>${t.to}`);
  let mutual = 0;
  for (const t of pairs) {
    const [a, b] = t.split('>');
    if (pairs.has(`${b}>${a}`)) mutual++;
  }
  const received = new Map<number, number>();
  for (const id of records.lives.keys()) received.set(id, 0);
  for (const t of gives) received.set(t.to, (received.get(t.to) ?? 0) + 1);

  const present = (test: ChoiceTest | null): boolean => test !== null && test.informative > 0 && test.statistic > 0 && test.p < alpha;
  return {
    gives: gives.length,
    kg: gives.reduce((s, t) => s + t.kg, 0),
    bond,
    injured,
    bondInjured,
    kin,
    reciprocity: pairs.size === 0 ? NaN : mutual / pairs.size,
    inflowGini: gini([...received.values()]),
    fires: { bond: present(bond), injured: present(injured), bondInjured: present(bondInjured), kin: present(kin) },
  };
}
