// A scripted stand-in for the simulation's read-only view, for the detectors' fixtures: plain columns a test
// writes tick by tick. Nothing here is ever loaded by a run (tests/guardrails/import-boundary.test.ts).

import type { RoArray, SimConfig, SimView, StoreView } from '../../src/sim/readonly.ts';

export interface FakeStore extends StoreView {
  /** Write column `name` for entity `slot` (element `k` of a wide column). */
  set(name: string, slot: number, value: number, k?: number): void;
  get(name: string, slot: number, k?: number): number;
}

function fakeStore(name: string, columns: Record<string, number>, capacity: number): FakeStore {
  const data = new Map<string, Float64Array>();
  const widths = new Map<string, number>();
  for (const [col, width] of Object.entries({ alive: 1, id: 1, ...columns })) {
    data.set(col, new Float64Array(capacity * width));
    widths.set(col, width);
  }
  const column = (col: string): Float64Array => {
    const values = data.get(col);
    if (!values) throw new Error(`fake store ${name}: no column ${col}.`);
    return values;
  };
  return {
    name,
    get count() {
      let n = 0;
      const alive = column('alive');
      for (let s = 0; s < capacity; s++) if (alive[s] === 1) n++;
      return n;
    },
    highWater: capacity,
    hasColumn: (col) => data.has(col),
    columnWidth: (col) => widths.get(col) ?? 0,
    column: (col): RoArray => column(col),
    set(col, slot, value, k = 0) {
      column(col)[slot * (widths.get(col) ?? 1) + k] = value;
    },
    get(col, slot, k = 0) {
      return column(col)[slot * (widths.get(col) ?? 1) + k];
    },
  };
}

export interface FakeView extends SimView {
  tick: number;
  readonly agents: FakeStore;
  readonly objects: FakeStore | null;
}

/** A view with agents (and objects, if given) holding the named columns, each of the given width. */
export function fakeView(
  agentColumns: Record<string, number>,
  objectColumns: Record<string, number> | null,
  capacity = 16,
  time = { ticksPerDay: 144, daysPerYear: 48 },
): FakeView {
  const agents = fakeStore('agents', agentColumns, capacity);
  const objects = objectColumns === null ? null : fakeStore('objects', objectColumns, capacity);
  return {
    tick: 0,
    config: { time } as unknown as SimConfig,
    agents,
    objects,
    store(name) {
      if (name === 'agents') return agents;
      if (name === 'objects' && objects !== null) return objects;
      throw new Error(`There is no store "${name}".`);
    },
    layerNames: () => [],
    layer: () => {
      throw new Error('fake view: no layers.');
    },
    readings: () => null,
  };
}
