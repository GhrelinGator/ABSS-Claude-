// Bucket grids for "what is near this point?" queries.
//
// These are derived caches (docs/DESIGN.md §1.5): rebuilt from positions whenever they are needed
// and never part of saved or hashed state.
//
// Entities are kept sorted by bucket row and, inside a row, by a key that grows with x (the bucket
// column for BucketGrid, x itself for NeighbourGrid); a query binary-searches each row it covers.
// Memory and the cost of a build grow with the number of entities and of rows, not with the area of
// the map (3.2, DESIGN.md §4.8 rule 3). The first version kept two arrays with one entry per bucket of
// the whole map and cleared them at every build: 65,536 entries for 200 m buckets on the default map,
// 26 million for the 10 m buckets that find lying objects.
//
// The order is kept from one build to the next and patched where entities changed (D-074): most
// things indexed every tick barely change in one (about 10,000 objects on day 5 of 500 founders, of
// which about 20 a tick join, leave or move), and sorting them all again had become a tenth of the
// mind's time.
//
// Results come back in a fixed order: bucket rows from low y to high y, buckets from low x to high x,
// and inside a bucket by slot (BucketGrid) or by x, then slot (NeighbourGrid).

/** Grown copy of a typed array: the old contents at the front, zeros after. */
function grownTo<T extends Int32Array | Float64Array | Uint8Array>(old: T, bigger: T): T {
  bigger.set(old);
  return bigger;
}

/** `capacity`, doubled until it holds `n`. */
function capacityFor(capacity: number, n: number): number {
  while (capacity < n) capacity *= 2;
  return capacity;
}

/** A patch takes out and puts back at most this many entities, and at most a quarter of them. */
const PATCH_MAX = 1024;

/**
 * Entities sorted by row, then by key, then by slot, kept between builds.
 *
 * A build states every slot's row and key afresh (`put`) or that it is not indexed (`drop`), slots in
 * ascending order, and `finish` brings the order up to date. The first build, or one in which many
 * entities changed, sorts from scratch: a counting sort by row, insertion by key inside it, slots taken
 * in ascending order so that ties keep slot order. Otherwise the order is patched: entities that left,
 * or whose row or key changed, are taken out; those that joined or changed are sorted among themselves
 * and merged in; rows with no change are copied whole. (row, key, slot) is a total order and keys are
 * compared only with <, > and === (all of which hold −0 and 0 equal, as the insertion sort did), so a
 * patched order is entity for entity the order a sort from scratch gives. A key that is not a number
 * has no place in that order, so a build holding one, and the build after it, sort from scratch, as
 * the insertion sort always did.
 */
class Order {
  readonly rows: number;
  /** Row r's items are items[start[r] .. start[r + 1]). */
  start: Int32Array;
  items: Int32Array = new Int32Array(256);
  /** The sort key of each item, in item order. */
  key: Float64Array = new Float64Array(256);
  /** Entities indexed. */
  count = 0;

  // By slot: whether it is indexed, and the row and key it is indexed under. Builds read them to skip
  // what has not changed without a call (`unchanged`); only `put` and `drop` write them.
  member: Uint8Array = new Uint8Array(256);
  rowOf: Int32Array = new Int32Array(256);
  keyOf: Float64Array = new Float64Array(256);
  /** The last build covered slots [0, high). */
  private high = 0;

  // This build's changes. `gone` (by slot) and `touched` (by row) are all zero between builds.
  private gone: Uint8Array = new Uint8Array(256);
  private goneList: Int32Array = new Int32Array(64);
  private goneN = 0;
  private readonly touched: Uint8Array;
  private touchedList: Int32Array = new Int32Array(64);
  private touchedN = 0;
  private added: Int32Array = new Int32Array(64);
  private addedN = 0;
  private unordered = false;
  private wasUnordered = false;

  // Scratch for sorting and merging.
  private readonly cursor: Int32Array;
  private nextStart: Int32Array;
  private spareItems: Int32Array = new Int32Array(256);
  private spareKey: Float64Array = new Float64Array(256);

  constructor(rows: number) {
    this.rows = rows;
    this.start = new Int32Array(rows + 1);
    this.nextStart = new Int32Array(rows + 1);
    this.cursor = new Int32Array(rows);
    this.touched = new Uint8Array(rows);
  }

  /** Start a build over slots [0, highWater). */
  begin(highWater: number): void {
    if (this.member.length < highWater) {
      const capacity = capacityFor(this.member.length, highWater);
      this.member = grownTo(this.member, new Uint8Array(capacity));
      this.rowOf = grownTo(this.rowOf, new Int32Array(capacity));
      this.keyOf = grownTo(this.keyOf, new Float64Array(capacity));
      this.gone = new Uint8Array(capacity);
    }
    this.goneN = 0;
    this.touchedN = 0;
    this.addedN = 0;
    this.unordered = false;
  }

  /** The slot is indexed in row `row` under `key`. */
  put(slot: number, row: number, key: number): void {
    if (key !== key) this.unordered = true;
    if (this.member[slot] === 1) {
      if (row === this.rowOf[slot] && key === this.keyOf[slot]) return;
      this.takeOut(slot);
    } else {
      this.member[slot] = 1;
      this.count++;
    }
    this.rowOf[slot] = row;
    this.keyOf[slot] = key;
    if (this.addedN === this.added.length) this.added = grownTo(this.added, new Int32Array(this.added.length * 2));
    this.added[this.addedN++] = slot;
  }

  /** The slot is not indexed. */
  drop(slot: number): void {
    if (this.member[slot] !== 1) return;
    this.member[slot] = 0;
    this.count--;
    this.takeOut(slot);
  }

  private takeOut(slot: number): void {
    this.gone[slot] = 1;
    if (this.goneN === this.goneList.length) this.goneList = grownTo(this.goneList, new Int32Array(this.goneList.length * 2));
    this.goneList[this.goneN++] = slot;
    const r = this.rowOf[slot];
    if (this.touched[r] === 0) {
      this.touched[r] = 1;
      if (this.touchedN === this.touchedList.length) this.touchedList = grownTo(this.touchedList, new Int32Array(this.touchedList.length * 2));
      this.touchedList[this.touchedN++] = r;
    }
  }

  /** Bring the order up to date with this build, which covered slots [0, highWater). */
  finish(highWater: number): void {
    for (let slot = highWater; slot < this.high; slot++) this.drop(slot);
    this.high = highWater;
    const changed = this.goneN + this.addedN;
    if (changed > 0) {
      if (this.unordered || this.wasUnordered || this.addedN > PATCH_MAX || changed * 4 > this.count) this.sortAll();
      else this.patch();
      this.wasUnordered = this.unordered;
    }
    const { gone, goneList, touched, touchedList } = this;
    for (let q = 0; q < this.goneN; q++) gone[goneList[q]] = 0;
    for (let q = 0; q < this.touchedN; q++) touched[touchedList[q]] = 0;
  }

  /** Sort every indexed slot from scratch. */
  private sortAll(): void {
    const n = this.count;
    if (this.items.length < n) {
      const capacity = capacityFor(this.items.length, n);
      this.items = new Int32Array(capacity);
      this.key = new Float64Array(capacity);
    }
    const { start, cursor, rows, items, key, member, rowOf, keyOf, high } = this;
    start.fill(0);
    for (let slot = 0; slot < high; slot++) if (member[slot] === 1) start[rowOf[slot] + 1]++;
    for (let r = 0; r < rows; r++) {
      start[r + 1] += start[r];
      cursor[r] = start[r];
    }
    for (let slot = 0; slot < high; slot++) {
      if (member[slot] !== 1) continue;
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

  /** Take out what is gone and merge in what was added, copying unchanged rows whole. */
  private patch(): void {
    const { added, addedN: m, rowOf, keyOf, gone, touched, rows, start, items, key } = this;
    // The added slots by row, then key; they were added in ascending slot order, which ties keep.
    for (let q = 1; q < m; q++) {
      const slot = added[q];
      const r = rowOf[slot];
      const v = keyOf[slot];
      let k = q;
      while (k > 0) {
        const prev = added[k - 1];
        const pr = rowOf[prev];
        if (pr < r || (pr === r && !(keyOf[prev] > v))) break;
        added[k] = prev;
        k--;
      }
      added[k] = slot;
    }
    const n = this.count;
    if (this.spareItems.length < n) {
      const capacity = capacityFor(this.spareItems.length, n);
      this.spareItems = new Int32Array(capacity);
      this.spareKey = new Float64Array(capacity);
    }
    const outItems = this.spareItems;
    const outKey = this.spareKey;
    const nextStart = this.nextStart;
    let w = 0;
    let a = 0;
    // A run of unchanged rows is contiguous in the old order and is copied in one piece when it ends.
    let runFrom = 0;
    let runLength = 0;
    for (let r = 0; r < rows; r++) {
      const lo = start[r];
      const hi = start[r + 1];
      nextStart[r] = w;
      if (touched[r] === 0 && !(a < m && rowOf[added[a]] === r)) {
        if (runLength === 0) runFrom = lo;
        runLength += hi - lo;
        w += hi - lo;
        continue;
      }
      if (runLength > 0) {
        outItems.set(items.subarray(runFrom, runFrom + runLength), w - runLength);
        outKey.set(key.subarray(runFrom, runFrom + runLength), w - runLength);
        runLength = 0;
      }
      let k = lo;
      for (;;) {
        while (k < hi && gone[items[k]] === 1) k++;
        const hasOld = k < hi;
        const hasNew = a < m && rowOf[added[a]] === r;
        if (!hasOld && !hasNew) break;
        let takeOld = !hasNew;
        if (hasOld && hasNew) {
          const ko = key[k];
          const kn = keyOf[added[a]];
          takeOld = ko < kn || (!(ko > kn) && items[k] < added[a]);
        }
        if (takeOld) {
          outItems[w] = items[k];
          outKey[w] = key[k];
          k++;
        } else {
          const slot = added[a++];
          outItems[w] = slot;
          outKey[w] = keyOf[slot];
        }
        w++;
      }
    }
    nextStart[rows] = w;
    if (runLength > 0) {
      outItems.set(items.subarray(runFrom, runFrom + runLength), w - runLength);
      outKey.set(key.subarray(runFrom, runFrom + runLength), w - runLength);
    }
    this.spareItems = items;
    this.spareKey = key;
    this.items = outItems;
    this.key = outKey;
    this.nextStart = start;
    this.start = nextStart;
  }

  /** First item of row r whose key is at least v. */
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

function grown(result: Int32Array): Int32Array {
  const bigger = new Int32Array(result.length * 2);
  bigger.set(result);
  return bigger;
}

export class BucketGrid {
  readonly bucketSize: number;
  readonly columns: number;
  readonly rows: number;
  /** Slots found by the most recent query. Only the first `n` entries are meaningful, where `n` is what query returned. */
  result: Int32Array = new Int32Array(64);

  private readonly sorted: Order;

  /** Covers the rectangle [0, width) x [0, height) with square buckets of side `bucketSize`. */
  constructor(width: number, height: number, bucketSize: number) {
    if (!(width > 0 && height > 0 && bucketSize > 0)) throw new RangeError('BucketGrid needs positive dimensions.');
    this.bucketSize = bucketSize;
    this.columns = Math.max(1, Math.ceil(width / bucketSize));
    this.rows = Math.max(1, Math.ceil(height / bucketSize));
    this.sorted = new Order(this.rows);
  }

  /**
   * Index every live slot in [0, highWater) by its position. Only the bucket is kept, so an entity that
   * moves inside its bucket changes nothing here; queries read the positions they are given.
   */
  build(x: ArrayLike<number>, y: ArrayLike<number>, alive: ArrayLike<number>, highWater: number): void {
    const { columns, rows, bucketSize, sorted } = this;
    sorted.begin(highWater);
    const { member, rowOf, keyOf } = sorted;
    for (let slot = 0; slot < highWater; slot++) {
      if (alive[slot] !== 1) {
        if (member[slot] === 1) sorted.drop(slot);
        continue;
      }
      const r = clampIndex(y[slot], bucketSize, rows);
      const c = clampIndex(x[slot], bucketSize, columns);
      // Unchanged: indexed in the same bucket. (=== holds −0 and 0 equal and a NaN unequal to all.)
      if (member[slot] === 1 && r === rowOf[slot] && c === keyOf[slot]) continue;
      sorted.put(slot, r, c);
    }
    sorted.finish(highWater);
  }

  /**
   * Collect every indexed slot within `radius` of (px, py), using the same
   * position arrays the index was built from. Returns the number found; the
   * slots are in `this.result`. Nothing is left out however many there are.
   */
  query(px: number, py: number, radius: number, x: ArrayLike<number>, y: ArrayLike<number>): number {
    const { columns, rows, bucketSize, sorted } = this;
    let bx0 = Math.floor((px - radius) / bucketSize);
    let bx1 = Math.floor((px + radius) / bucketSize);
    let by0 = Math.floor((py - radius) / bucketSize);
    let by1 = Math.floor((py + radius) / bucketSize);
    if (bx0 < 0) bx0 = 0;
    if (by0 < 0) by0 = 0;
    if (bx1 >= columns) bx1 = columns - 1;
    if (by1 >= rows) by1 = rows - 1;
    const r2 = radius * radius;
    const { items, key, start } = sorted;
    let result = this.result;
    let n = 0;
    for (let by = by0; by <= by1; by++) {
      const end = start[by + 1];
      for (let k = sorted.firstAtLeast(by, bx0); k < end && key[k] <= bx1; k++) {
        const slot = items[k];
        const dx = x[slot] - px;
        const dy = y[slot] - py;
        if (dx * dx + dy * dy <= r2) {
          if (n === result.length) this.result = result = grown(result);
          result[n++] = slot;
        }
      }
    }
    return n;
  }
}

/**
 * A bucket grid built from its own copy of the positions, so a query reads them as they were when
 * the grid was built however the entities move afterwards (the decide phase reads tick-start state,
 * §1.6), with each bucket sorted by x so a small query in a crowded bucket binary-searches instead of
 * scanning it (DESIGN.md §4.8, rule 3).
 */
export class NeighbourGrid {
  readonly bucketSize: number;
  readonly columns: number;
  readonly rows: number;
  /** Slots found by the most recent query; only the first `n` are meaningful, where `n` is what query returned. */
  result: Int32Array = new Int32Array(64);
  /** Positions as copied at the last build, by slot. */
  x: Float64Array = new Float64Array(256);
  y: Float64Array = new Float64Array(256);
  /** Entities indexed at the last build. */
  count = 0;

  private readonly sorted: Order;

  constructor(width: number, height: number, bucketSize: number) {
    if (!(width > 0 && height > 0 && bucketSize > 0)) throw new RangeError('NeighbourGrid needs positive dimensions.');
    this.bucketSize = bucketSize;
    this.columns = Math.max(1, Math.ceil(width / bucketSize));
    this.rows = Math.max(1, Math.ceil(height / bucketSize));
    this.sorted = new Order(this.rows);
  }

  /** Index every slot in [0, highWater) for which `keep(slot)` is true, copying its position now. */
  build(x: ArrayLike<number>, y: ArrayLike<number>, highWater: number, keep: (slot: number) => boolean): void {
    if (this.x.length < highWater) {
      // Every kept slot's position is copied below, so the old copies need not be.
      const capacity = capacityFor(this.x.length, highWater);
      this.x = new Float64Array(capacity);
      this.y = new Float64Array(capacity);
    }
    const { rows, bucketSize, sorted } = this;
    const cx = this.x;
    const cy = this.y;
    sorted.begin(highWater);
    const { member, rowOf, keyOf } = sorted;
    for (let slot = 0; slot < highWater; slot++) {
      if (!keep(slot)) {
        if (member[slot] === 1) sorted.drop(slot);
        continue;
      }
      const px = x[slot];
      const py = y[slot];
      cx[slot] = px;
      cy[slot] = py;
      // Inside a row by x: the bucket column only grows with x, so this is bucket order too.
      const r = clampIndex(py, bucketSize, rows);
      if (member[slot] === 1 && r === rowOf[slot] && px === keyOf[slot]) continue;
      sorted.put(slot, r, px);
    }
    sorted.finish(highWater);
    this.count = sorted.count;
  }

  /** Every indexed slot within `radius` of (px, py), by the copied positions. Returns how many; the slots are in `this.result`. */
  query(px: number, py: number, radius: number): number {
    const { rows, bucketSize, sorted } = this;
    const cx = this.x;
    const cy = this.y;
    let by0 = Math.floor((py - radius) / bucketSize);
    let by1 = Math.floor((py + radius) / bucketSize);
    if (by0 < 0) by0 = 0;
    if (by1 >= rows) by1 = rows - 1;
    const r2 = radius * radius;
    const xhi = px + radius;
    const { items, key, start } = sorted;
    let result = this.result;
    let n = 0;
    for (let by = by0; by <= by1; by++) {
      const end = start[by + 1];
      for (let k = sorted.firstAtLeast(by, px - radius); k < end && key[k] <= xhi; k++) {
        const slot = items[k];
        const dx = cx[slot] - px;
        const dy = cy[slot] - py;
        if (dx * dx + dy * dy <= r2) {
          if (n === result.length) this.result = result = grown(result);
          result[n++] = slot;
        }
      }
    }
    return n;
  }
}
