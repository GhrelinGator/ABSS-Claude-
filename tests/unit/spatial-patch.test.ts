// The spatial grids keep their order between builds and patch it where entities changed (D-074,
// docs/DESIGN.md §1.9.4 step 0). That is a speedup only if every query returns exactly what the
// grids returned when they sorted everything at every build. Here the grids as they were before
// (sorting from scratch, copied below as the reference) and as they are now are built side by side
// through long random histories, and every query, including one wide enough to return each grid's
// whole order, must come back the same, slot for slot, with the same copied positions bit for bit.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { StreamDomain, nextFloat, seedStream } from '../../src/sim/core/rng.ts';
import { BucketGrid, NeighbourGrid } from '../../src/sim/core/spatial.ts';

// ---- the reference: src/sim/core/spatial.ts as it was before D-074, sorting at every build

class ReferenceRows {
  readonly rows: number;
  readonly start: Int32Array;
  private readonly cursor: Int32Array;
  items: Int32Array = new Int32Array(256);
  key: Float64Array = new Float64Array(256);

  constructor(rows: number) {
    this.rows = rows;
    this.start = new Int32Array(rows + 1);
    this.cursor = new Int32Array(rows);
  }

  build(slots: Int32Array, n: number, rowOf: Int32Array, keyOf: Float64Array): void {
    if (this.items.length < n) {
      let capacity = this.items.length;
      while (capacity < n) capacity *= 2;
      this.items = new Int32Array(capacity);
      this.key = new Float64Array(capacity);
    }
    const { start, cursor, rows, items, key } = this;
    start.fill(0);
    for (let q = 0; q < n; q++) start[rowOf[slots[q]] + 1]++;
    for (let r = 0; r < rows; r++) {
      start[r + 1] += start[r];
      cursor[r] = start[r];
    }
    for (let q = 0; q < n; q++) {
      const slot = slots[q];
      const r = rowOf[slot];
      const v = keyOf[slot];
      const lo = start[r];
      let k = cursor[r]++;
      while (k > lo && key[k - 1] > v) {
        items[k] = items[k - 1];
        key[k] = key[k - 1];
        k--;
      }
      items[k] = slot;
      key[k] = v;
    }
  }

  firstAtLeast(r: number, v: number): number {
    const key = this.key;
    let lo = this.start[r];
    let hi = this.start[r + 1];
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (key[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
}

function clampIndex(v: number, size: number, count: number): number {
  const i = Math.floor(v / size);
  return i < 0 ? 0 : i >= count ? count - 1 : i;
}

class ReferenceBucketGrid {
  readonly bucketSize: number;
  readonly columns: number;
  readonly rows: number;
  private readonly sorted: ReferenceRows;
  private slots = new Int32Array(256);
  private rowOf = new Int32Array(256);
  private columnOf = new Float64Array(256);

  constructor(width: number, height: number, bucketSize: number) {
    this.bucketSize = bucketSize;
    this.columns = Math.max(1, Math.ceil(width / bucketSize));
    this.rows = Math.max(1, Math.ceil(height / bucketSize));
    this.sorted = new ReferenceRows(this.rows);
  }

  build(x: ArrayLike<number>, y: ArrayLike<number>, alive: ArrayLike<number>, highWater: number): void {
    if (this.rowOf.length < highWater) {
      let capacity = this.rowOf.length;
      while (capacity < highWater) capacity *= 2;
      this.rowOf = new Int32Array(capacity);
      this.columnOf = new Float64Array(capacity);
      this.slots = new Int32Array(capacity);
    }
    let n = 0;
    for (let slot = 0; slot < highWater; slot++) {
      if (alive[slot] !== 1) continue;
      this.rowOf[slot] = clampIndex(y[slot], this.bucketSize, this.rows);
      this.columnOf[slot] = clampIndex(x[slot], this.bucketSize, this.columns);
      this.slots[n++] = slot;
    }
    this.sorted.build(this.slots, n, this.rowOf, this.columnOf);
  }

  query(px: number, py: number, radius: number, x: ArrayLike<number>, y: ArrayLike<number>): number[] {
    const { columns, rows, bucketSize, sorted } = this;
    let bx0 = Math.floor((px - radius) / bucketSize);
    let bx1 = Math.floor((px + radius) / bucketSize);
    let by0 = Math.floor((py - radius) / bucketSize);
    let by1 = Math.floor((py + radius) / bucketSize);
    if (bx0 < 0) bx0 = 0;
    if (by0 < 0) by0 = 0;
    if (bx1 >= columns) bx1 = columns - 1;
    if (by1 >= rows) by1 = rows - 1;
    const out: number[] = [];
    for (let by = by0; by <= by1; by++) {
      const end = sorted.start[by + 1];
      for (let k = sorted.firstAtLeast(by, bx0); k < end && sorted.key[k] <= bx1; k++) {
        const slot = sorted.items[k];
        const dx = x[slot] - px;
        const dy = y[slot] - py;
        if (dx * dx + dy * dy <= radius * radius) out.push(slot);
      }
    }
    return out;
  }
}

class ReferenceNeighbourGrid {
  readonly bucketSize: number;
  readonly rows: number;
  x = new Float64Array(256);
  y = new Float64Array(256);
  count = 0;
  private readonly sorted: ReferenceRows;
  private slots = new Int32Array(256);
  private rowOf = new Int32Array(256);

  constructor(height: number, bucketSize: number) {
    this.bucketSize = bucketSize;
    this.rows = Math.max(1, Math.ceil(height / bucketSize));
    this.sorted = new ReferenceRows(this.rows);
  }

  build(x: ArrayLike<number>, y: ArrayLike<number>, highWater: number, keep: (slot: number) => boolean): void {
    if (this.x.length < highWater) {
      let capacity = this.x.length;
      while (capacity < highWater) capacity *= 2;
      this.x = new Float64Array(capacity);
      this.y = new Float64Array(capacity);
      this.rowOf = new Int32Array(capacity);
      this.slots = new Int32Array(capacity);
    }
    let n = 0;
    for (let slot = 0; slot < highWater; slot++) {
      if (!keep(slot)) continue;
      this.x[slot] = x[slot];
      this.y[slot] = y[slot];
      this.rowOf[slot] = clampIndex(this.y[slot], this.bucketSize, this.rows);
      this.slots[n++] = slot;
    }
    this.count = n;
    this.sorted.build(this.slots, n, this.rowOf, this.x);
  }

  query(px: number, py: number, radius: number): number[] {
    const { rows, bucketSize, sorted } = this;
    let by0 = Math.floor((py - radius) / bucketSize);
    let by1 = Math.floor((py + radius) / bucketSize);
    if (by0 < 0) by0 = 0;
    if (by1 >= rows) by1 = rows - 1;
    const out: number[] = [];
    for (let by = by0; by <= by1; by++) {
      const end = sorted.start[by + 1];
      for (let k = sorted.firstAtLeast(by, px - radius); k < end && sorted.key[k] <= px + radius; k++) {
        const slot = sorted.items[k];
        const dx = this.x[slot] - px;
        const dy = this.y[slot] - py;
        if (dx * dx + dy * dy <= radius * radius) out.push(slot);
      }
    }
    return out;
  }
}

// ---- random histories

const WIDTH = 3_000;
const HEIGHT = 2_000;

interface World {
  x: Float64Array;
  y: Float64Array;
  alive: Uint8Array;
  high: number;
}

/** A position: anywhere, in a tight cluster, on a coarse lattice (ties in x and y), at −0, or off the map. */
function place(s: Uint32Array, w: World, slot: number, nan: boolean): void {
  const u = nextFloat(s, 0);
  if (u < 0.35) {
    w.x[slot] = nextFloat(s, 0) * WIDTH;
    w.y[slot] = nextFloat(s, 0) * HEIGHT;
  } else if (u < 0.6) {
    w.x[slot] = 1_200 + nextFloat(s, 0) * 40;
    w.y[slot] = 800 + nextFloat(s, 0) * 40;
  } else if (u < 0.85) {
    w.x[slot] = Math.floor(nextFloat(s, 0) * 30) * 100;
    w.y[slot] = Math.floor(nextFloat(s, 0) * 20) * 100;
  } else if (u < 0.93) {
    w.x[slot] = nextFloat(s, 0) < 0.5 ? -0 : 0;
    w.y[slot] = nextFloat(s, 0) < 0.5 ? -0 : 0;
  } else if (u < 0.995 || !nan) {
    w.x[slot] = (nextFloat(s, 0) - 0.2) * WIDTH * 1.4;
    w.y[slot] = (nextFloat(s, 0) - 0.2) * HEIGHT * 1.4;
  } else {
    w.x[slot] = Number.NaN;
    w.y[slot] = nextFloat(s, 0) * HEIGHT;
  }
}

/** One step of a history: a few entities change, or many, or the high-water mark moves. */
function mutate(s: Uint32Array, w: World, capacity: number, nan: boolean): void {
  const u = nextFloat(s, 0);
  const changes = u < 0.15 ? 0 : u < 0.7 ? 1 + Math.floor(nextFloat(s, 0) * 12) : u < 0.9 ? Math.floor(nextFloat(s, 0) * w.high) : 0;
  for (let c = 0; c < changes && w.high > 0; c++) {
    const slot = Math.floor(nextFloat(s, 0) * w.high);
    const v = nextFloat(s, 0);
    if (v < 0.5) place(s, w, slot, nan);
    else if (v < 0.6) w.x[slot] = w.x[Math.floor(nextFloat(s, 0) * w.high)]; // a tie with another
    else if (v < 0.8) w.alive[slot] = w.alive[slot] === 1 ? 0 : 1;
    else w.x[slot] = w.x[slot] + (nextFloat(s, 0) - 0.5) * 3; // a small step, often inside its bucket
  }
  if (u >= 0.9) {
    const next = Math.floor(nextFloat(s, 0) * capacity);
    for (let slot = w.high; slot < next; slot++) {
      place(s, w, slot, nan);
      w.alive[slot] = nextFloat(s, 0) < 0.85 ? 1 : 0;
    }
    w.high = next;
  }
}

function sameCopies(a: Float64Array, b: Float64Array, slots: number[], what: string): void {
  for (const slot of slots) assert.ok(Object.is(a[slot], b[slot]), `${what}: the copy of slot ${slot} differs (${a[slot]} against ${b[slot]})`);
}

function history(seed: number, capacity: number, steps: number, nan: boolean): void {
  const s = new Uint32Array(4);
  seedStream(s, 0, seed, StreamDomain.FIXTURE, 0);
  const w: World = { x: new Float64Array(capacity), y: new Float64Array(capacity), alive: new Uint8Array(capacity), high: Math.floor(capacity / 2) };
  for (let slot = 0; slot < w.high; slot++) {
    place(s, w, slot, nan);
    w.alive[slot] = nextFloat(s, 0) < 0.85 ? 1 : 0;
  }
  const sizes = [37, 100, 400];
  const buckets = sizes.map((b) => [new BucketGrid(WIDTH, HEIGHT, b), new ReferenceBucketGrid(WIDTH, HEIGHT, b)] as const);
  const neighbours = sizes.map((b) => [new NeighbourGrid(WIDTH, HEIGHT, b), new ReferenceNeighbourGrid(HEIGHT, b)] as const);
  const keep = (slot: number): boolean => w.alive[slot] === 1;
  for (let step = 0; step < steps; step++) {
    if (step > 0) mutate(s, w, capacity, nan);
    // Queries: one wide enough for everything (each grid's whole order), and a handful of small ones.
    const queries: Array<[number, number, number]> = [[WIDTH / 2, HEIGHT / 2, 10 * WIDTH]];
    for (let q = 0; q < 6; q++) queries.push([nextFloat(s, 0) * WIDTH, nextFloat(s, 0) * HEIGHT, nextFloat(s, 0) * 600]);
    queries.push([1_220, 820, 30], [0, 0, 150]);
    for (const [grid, reference] of buckets) {
      grid.build(w.x, w.y, w.alive, w.high);
      reference.build(w.x, w.y, w.alive, w.high);
      for (const [px, py, r] of queries) {
        const n = grid.query(px, py, r, w.x, w.y);
        assert.deepEqual(Array.from(grid.result.subarray(0, n)), reference.query(px, py, r, w.x, w.y), `seed ${seed}, step ${step}, buckets of ${grid.bucketSize}, query (${px}, ${py}, ${r})`);
      }
    }
    for (const [grid, reference] of neighbours) {
      grid.build(w.x, w.y, w.high, keep);
      reference.build(w.x, w.y, w.high, keep);
      assert.equal(grid.count, reference.count, `seed ${seed}, step ${step}: count`);
      for (const [px, py, r] of queries) {
        const n = grid.query(px, py, r);
        const got = Array.from(grid.result.subarray(0, n));
        const what = `seed ${seed}, step ${step}, neighbours in ${grid.bucketSize}, query (${px}, ${py}, ${r})`;
        assert.deepEqual(got, reference.query(px, py, r), what);
        sameCopies(grid.x, reference.x, got, what);
        sameCopies(grid.y, reference.y, got, what);
      }
    }
  }
}

test('patched grids return what grids sorted from scratch return, slot for slot', () => {
  for (let seed = 1; seed <= 12; seed++) history(seed, 600, 120, false);
});

test('patched grids match through large populations with few changes a build', () => {
  history(101, 6_000, 40, false);
  history(102, 6_000, 40, false);
});

test('a position that is not a number leaves the grids as the old sort left them', () => {
  for (let seed = 201; seed <= 206; seed++) history(seed, 400, 120, true);
});

test('a grid built over fewer slots, then none, forgets the rest', () => {
  const grid = new NeighbourGrid(1_000, 1_000, 100);
  const x = new Float64Array([50, 60, 950, 55]);
  const y = new Float64Array([50, 60, 950, 55]);
  grid.build(x, y, 4, () => true);
  assert.equal(grid.query(55, 55, 20), 3);
  grid.build(x, y, 2, () => true);
  assert.equal(grid.count, 2);
  assert.deepEqual(Array.from(grid.result.subarray(0, grid.query(55, 55, 2_000))), [0, 1]);
  grid.build(x, y, 0, () => true);
  assert.equal(grid.count, 0);
  assert.equal(grid.query(55, 55, 2_000), 0);
  grid.build(x, y, 4, () => true);
  assert.deepEqual(Array.from(grid.result.subarray(0, grid.query(55, 55, 2_000))), [0, 3, 1, 2]);
});
