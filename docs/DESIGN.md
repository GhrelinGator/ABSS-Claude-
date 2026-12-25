# Design

The full design of the simulation. Section numbers are referenced from `CLAUDE.md` and `GUARDRAILS.md`. Don't renumber; add subsections instead.

Anything marked **[provisional]** is a starting point to revisit with data. Anything marked **[open]** needs a decision (see `STATUS.md`).

---

## 0. Philosophy and the floor

### 0.1 The rule
Code mechanisms, never outcomes. The simulation contains physics, ecology, bodies, and minds that learn. Society is something the analysis layer finds.

### 0.2 The floor
Something has to be given. The **floor** is the line between what we code and what must emerge. The floor is set at roughly what evolution handed early humans: bodies, drives, a learning mind, the ability to watch and copy others, and pointing. Everything above that has to emerge.

Two principles keep the floor honest:
1. **Every given faculty needs an ecological alibi**: a reason it would exist in a world where society never forms (`GUARDRAILS.md` §3).
2. **Every given bias is a heritable dial.** Evolution can turn it down to its neutral value. Dials that could *produce* a hoped-for outcome start **centered on neutral, with wide variance**, so evolution has to do the pushing. Dials that are *survival-critical* for founders (infant care, for example) start at viable values, and that choice is logged as a viability decision.

### 0.3 What is given vs. what must emerge

| Given (the floor) | Must emerge (never coded) |
|---|---|
| Terrain, water, climate, weather, day/night, light | Camps, home ranges, territories |
| Plants and animals with ecological behavior | Knowing which plants are food or poison |
| Materials with physical attributes; fire as a physical process | Tool making, fire keeping, fire making, cooking |
| Real hidden causes (pathogens, delayed toxins, ambush predators) | Beliefs about invisible causes; gods |
| Metabolism, hydration, thermoregulation, injury, healing, aging | Care for the injured; food sharing |
| Sexual reproduction, gestation, lactation, child dependency | Pair bonds, marriage-like patterns, incest avoidance |
| Genes as heritable dials, recombination, mutation, inbreeding depression | Which social dispositions evolve |
| Perception, drives, associative learning, world model, hidden-cause inference | Superstition, ritual, offerings |
| Watching and copying others, with heritable copying biases | Teaching, traditions, techniques |
| Pointing at perceivable things; coining arbitrary tokens | Shared vocabulary, talking about absent things, myths |
| Physical primitives: give, take, attack, follow, signal, etc. | Trade, leadership, hierarchy, law, raids, war, states |

### 0.4 Language floors
- **Floor 1 (start here):** pointing (deixis) is free. An agent can refer to anything both it and the listener can currently perceive. Referring to anything absent (a place, a person, a hidden cause) requires a **coined token**, an arbitrary symbol the speaker invents. Listeners must *infer* what a coined token means. Messages are unordered bags of up to K tokens (K = 4 [provisional]). Talking about absent things (what linguists call displacement) has to be invented, and myths need displacement.
- **Floor 2 (later):** no free pointing. Signal meanings are learned from scratch through repeated signaling games. Requires a learned-signal implementation of the same interface (§6.6).
- **Floor 3 (research):** compositional language that can express causes, past events, and claims about absent agents. As far as we know, nobody has demonstrated this from scratch. It is not a roadmap milestone; it's a direction.

The signal layer sits behind an interface (§6.6), so the floor can be raised without rewriting anything above it.

### 0.5 No LLMs in agent minds
Agents use small, structured learners whose content is learned. An LLM brings all of human culture with it, so anything it "invents" is retrieval (Project Sid's religion was seeded and LLM-driven). See `GUARDRAILS.md` T12.

---

## 1. Time, space, and scale

### 1.1 Time [provisional]
- Base tick: **10 simulated minutes**. A day is 144 ticks. Day and night are real, because darkness matters (§2.4, §7.6).
- **Calendar compression:** a simulated year is shorter than 365 days (default 48 days, so 12 days per season). Lifespans, maturity, and gestation are expressed in years and scale with it. **Ratios are preserved**: the fraction of life spent as a dependent child, interbirth interval relative to lifespan, and so on. This is the main lever for getting enough generations.
- Sleeping agents update coarsely (once per hour), since little happens while asleep.
- The environment updates on its own slower clock: plants daily, climate per season.
- **Exception for food (D-024, D-026):** anything agents could eat runs on real days, so food per km² per day, and with it how many people the land can feed, is realistic: the edible parts of plants, and animals' eating, hunting, births and deaths. Only the timing (fruiting windows, birth seasons) follows the compressed calendar.

### 1.2 Space [provisional]
- Environment grid: 512 × 512 cells, 100 m per cell (about 51 km per side), so several populations can start out of contact.
- Agents and animals have continuous positions; the grid holds terrain, water, vegetation, and objects.

### 1.3 Scale budget
Mind complexity × population × generations is the budget, and all three can't be maxed. Cultural phenomena (techniques, vocabularies, beliefs) can emerge within a few generations. Genetic changes to dispositions need many. So:
- **Cultural experiments:** hundreds of agents, ~5–20 generations, many seeds.
- **Evolutionary experiments:** fewer seeds, longer runs, simplified minds where justified.

**Phase 0 benchmark target [provisional]:** 500 agents at ≥ 1 generation per ~10 real minutes on one core, so 100 generations is an overnight run. Seeds run in parallel across cores. If TypeScript can't hit this, hot loops port to Rust/WASM (`DECISIONS.md` D-007).

### 1.4 Determinism
Seeded PRNG streams (separate streams for climate, ecology, each agent's decisions, so adding an agent doesn't reshuffle the weather). Fixed update order. State is serializable for snapshot and replay.

### 1.5 Kernel architecture (added in Phase 0)
The kernel is the substrate everything else runs on. It contains no mechanisms of its own.

- **One write routine per piece of state.** All simulation state lives in registered parts (entity stores, the run-wide stream block, world layers). Each part has a single `write(sink)` routine. Snapshots and state hashes both come from that routine, through a byte sink or a hash sink, so what is saved and what is hashed can't drift apart.
- **Snapshots are self-describing:** format version, the canonical config JSON, the pipeline's system names, the tick, then every part in registration order. Loading rebuilds the sim from the embedded config and refuses a snapshot whose pipeline or column layout doesn't match.
- **Entity stores** are structure-of-arrays over typed arrays. Each column declares a **category**: `kernel`, `identity`, `body`, `genome`, or `learned`. A slot is zero-filled when it is assigned and again when it is released, so a reused slot can't inherit anything. Stores grow by doubling. **There is no population cap**, because a cap would be a hidden carrying capacity.
- **Blank slate, enforced at run time.** No system may write learned content for an agent during the tick it was spawned. That makes "every agent spawned this tick holds no learned content" a checkable invariant for founders and newborns alike, whatever code path created them. The only code allowed to assign a slot is `spawnAgent` in the kernel.
- **Conserved quantities.** Columns can be tagged as the stock, cumulative inflow, or cumulative outflow of a conserved quantity (energy, water). The audit checks `stock = inflow − outflow` for every live entity. A founder's starting reserve and a newborn's endowment are recorded as inflows, so the identity holds from the first tick.
- **Pipeline.** A tick runs a fixed, ordered list of systems. Each system is created through `defineSystem` under an `// ALIBI:` comment, may run every N ticks, declares the columns it needs, and is bound to one sim instance. There is no module-level mutable state, so several sims can run in one process.
- **Streams.** The generator is sfc32. Each consumer's stream is seeded by hashing (run seed, domain, id) into 96 bits through three independent lanes. Per-entity streams are keyed by the entity's id, which is never reused.
- **Portable arithmetic.** `src/sim/` may use only operations whose results the standard fixes exactly: `+ − × ÷`, `Math.sqrt`, rounding, and integer and bit operations. Engine-provided transcendental functions (`Math.sin`, `exp`, `log`, `pow`, the `**` operator, and the rest) are implementation-defined, so they are banned. When the sim first needs one, it gets a pure-arithmetic implementation in `src/sim/core/dmath.ts`. The goal: a run the owner watches in a browser can be replayed bit-for-bit in Node. State never holds NaN or infinite values.
- **Derived caches** (the spatial index, id-to-slot maps) are rebuilt from state and never serialized.
- **World setup happens before tick 0** (added in Phase 1.1). A system may have an `init(sim)` step that builds what exists before anything happens, such as the landscape. It runs once, in pipeline order, when a sim is created fresh, and never when a sim is loaded from a snapshot, because the snapshot already holds the result. Setup draws only from the `WORLD_GEN` stream or from hashes of the seed, and must not spawn agents. A system's `create` runs before any setup step and before a snapshot is read, so world layers are still blank inside `create`: a cache derived from them (such as the plants' habitat map) is built on the system's first run, never in `create` itself (added in Phase 1.4, after exactly that mistake).
- **Read-only analysis.** `src/analysis/` reaches the sim only through `src/sim/readonly.ts`. A guardrail test checks that a run with observers attached hashes identically to one without.
- **No asynchrony.** The sim is synchronous: no promises, timers, or workers inside `src/sim/`. Parallelism happens across runs, in the harness.

### 1.6 Simultaneous actions (design rule for Phases 3–4)
Agents decide from the same tick-start state, and conflicts (two agents taking the same object) are resolved afterwards with seeded tie-breaks. No agent gets a standing first-mover advantage from where it sits in memory. The decide phase only reads shared state, which also leaves room to run it in parallel later.

### 1.7 Compute budget (measured in Phase 0)
The §1.3 target (500 agents, one generation per 10 real minutes, one core) works out to **about 6.9 microseconds per agent per tick** for everything: bodies, perception, minds. The arithmetic: a generation is taken as 25 simulated years × 48 days × 144 ticks = 172,800 ticks, so the target is 288 ticks per second at 500 agents. Measured kernel overhead and what it leaves for minds are in `STATUS.md` and `DECISIONS.md` D-016.

### 1.8 Portable math (Phase 1.0)
`src/sim/` may not call the engine's `Math.sin`, `exp`, `log`, or `pow` (§1.5), so the kernel supplies its own. They use only exactly-specified operations, so they return the same bits on every engine. They live in `src/sim/core/dmath.ts`:

| Function | What it is | Notes |
|---|---|---|
| `exp(x)`, `log(x)` | natural exponential and logarithm | the classic fdlibm algorithms |
| `pow(x, y)` | x to the y | repeated multiplication for whole-number y; `exp(y·log x)` otherwise, which is good to about 13 significant digits |
| `sinTurn(t)`, `cosTurn(t)` | sine and cosine of an angle given in **turns** (1 turn = one full cycle) | exact at quarter turns; exactly periodic |
| `nextNormal`, `nextExponential` (in `rng.ts`) | normally and exponentially distributed draws from a stream | polar method; `−log(1 − u)` |

Square roots need nothing special: the standard makes `Math.sqrt` exact.

Accuracy, measured against an arbitrary-precision reference: `exp` and `log` are never more than one representable number away from the correctly rounded result, and `sinTurn` and `cosTurn` never more than two. Agreement between engines has been checked too: Node (the V8 engine) and Bun (JavaScriptCore, the engine in Safari) produce identical results, and GitHub repeats that comparison on every push.

**Rules for using them**
1. **Angles are in turns, never radians.** Everything periodic in the sim is naturally a fraction of a cycle (time of day, time of year, moon phase). Reducing an angle given in turns is exact; reducing one given in radians is not.
2. **Directions are unit vectors, never angles.** Draw a direction by rejection from the unit disc; turn it by adding a perturbation and renormalising with `Math.sqrt`. There is no `atan2` and no need for one.
3. **Call them at setup, not in hot loops, wherever the model allows.** A call costs 15 to 70 nanoseconds on the Phase 0 benchmark machine (1.2 to 2.5 times the engine's built-ins), and the whole budget is 6.9 microseconds per agent per tick (§1.7). A decay with a half-life becomes a constant factor computed once in a system's `create`; the per-agent, per-tick loop only multiplies.
4. **Changing `dmath.ts` changes every run.** A guardrail test (`portable-math.test.ts`) pins its results to recorded digests, which are kept in two places so they can't be changed by accident. Any change needs a `DECISIONS.md` entry.
5. **A machine has to pass the same check before it may produce results.** `src/sim/core/selfcheck.ts` recomputes the digests; the harness runs it before every batch and refuses to start on a mismatch. The viewer should run it in the browser too.

**How the needs of Phases 1 and 2 are met.** This table is about arithmetic only. Whether a mechanism should exist, and in what form, is decided in its own section and phase.

| If a system needs… | Do it this way | Uses |
|---|---|---|
| a seasonal or daily cycle, or moon phase | `cosTurn` / `sinTurn` of the year or day fraction from the calendar | dmath |
| a direction (wind, a step, seed dispersal) | unit vector by rejection; perturb and renormalise | exact operations |
| terrain noise | noise on hashed lattice points with polynomial blending | exact operations |
| growth or decay per step (regrowth, spoilage, fatigue, forgetting) | multiply by a constant factor each step; get the factor from the half-life with `exp`, once, at setup | dmath at setup |
| events at a rate (storms, lightning) | a per-tick probability, `1 − exp(−rate·dt)`, computed once at setup | dmath at setup |
| a hazard that grows exponentially with age | multiply the hazard by a constant factor per year | exact operations |
| normally distributed variation (mutation, developmental noise, climate anomalies) | `nextNormal` on the consumer's own stream | dmath |
| waiting times, dispersal distances | `nextExponential` | dmath |
| scaling with body size (rate ∝ mass^0.75) | `Math.sqrt(Math.sqrt(m·m·m))`, or `pow` | exact operations, or dmath |
| a temperature response that doubles every N degrees | `exp` of a linear function of temperature | dmath |
| diminishing returns from practice | `pow(n, −b)`, or an incremental update | dmath |
| a saturating response | `x / (1 + x)`, or `1 / (1 + exp(−x))` | exact operations, or dmath |

### 1.9 The WebAssembly port: a plan for Roadmap 7.0 [provisional]

> *Q17 answered 2026-11-30 (D-085): option (b), the mind's and the heaviest world and body loops, one stage at a time.*

Written 2026-11-30 as side work while Q11 holds 4.2 (D-072), from two new measurements: `bench/mind-loops.ts` (the mind's hot loops in the real pipeline) and `bench/wasm-probe.ts` (one kernel in TypeScript, WebAssembly and native code). The port itself waits for 7.0, after the mind stops changing (Phases 4–6 add to it); nothing here changes the simulation. The owner chose the port in his answer to Q13 (D-057); whether its aim should widen is Q17.

#### 1.9.1 Where the time goes (measured)
`bench/mind-loops.ts`, 500 founders in a 5 km disc, seed 11, the Hadza's temperatures; day 5 run three times from a snapshot taken after 4 days, and once under V8's sampling profiler; every pass ended on the same state hash (cloud sandbox, Xeon 2.3 GHz, 2 cores, Node 22.23). At the snapshot 496 are alive and their tables hold 198 keys a mind (none yet at the 384 where forgetting starts); 0.326 decisions per awake agent-tick.
- **Per agent-tick:** the mind 15.4–16.3 µs (66–70 µs a decision), the world 4.8–6.3 (animals 2.2, plants 2.1), the bodies 3.0–3.5 (exposure 2.0): **in all 23.8–25.7 µs against §1.7's 6.94.** At that rate a generation of 500 agents takes about 35 minutes (D-057 said about 18, at 3.4's 12–13 µs). Since 3.4 the mind has gained touch, need-curiosity, restlessness and a higher decision rate; the world and the bodies also cost more per agent than 3.4 measured (2.3–2.8 and 1.9–2.1), for reasons not looked into here (the Hadza's temperatures, persons among the animals and the indexes below are candidates).
- **The mind by door** (the profiler's share, scaled to the fastest timed pass):

| Door | Share | µs per agent-tick | µs a decision |
|---|---|---|---|
| look (`perceive`) | 29.6% | 4.6 | 19.6 |
| value and choose (`begin`, `choose` → `predict`) | 29.7% | 4.6 | 19.6 |
| learn (`learn` → `update`, `credit`, `close`, `infer`) | 18.4% | 2.8 | 12.1 |
| acts' physics (`run`) | 11.2% | 1.7 | 7.4 |
| the loop itself (`decide`, the tick's loop) | 7.0% | 1.1 | 4.6 |
| recall ("go there") | 2.2% | 0.3 | 1.4 |
| reading the drives | 1.0% | 0.2 | 0.7 |
| gathering candidates | 0.9% | 0.1 | 0.6 |

- **Inside the look, rebuilt indexes.** Perception rebuilds its three indexes of moving things (persons, animal groups, lying objects) once a tick, sorting each row by x with an insertion sort. The objects' index holds every piece struck and not yet rotted, which grows through a run (about 2,100 objects after one day, 4,900 in the third). Timed once in the third day: objects about 270 µs a build, animal groups 70, persons 22, so about 0.7 µs per agent-tick; with V8's inlining turned off the row sort alone is a tenth of the mind's samples. Exposure's shelter rebuilds a 10 m index of the same objects twice a tick (about 160 µs each). Neither is a matter of language. *Done 2026-11-30 (D-074): the grids now keep their order between builds and patch only what changed; see step 0 of §1.9.4.*
- **Inside valuing, the table.** With inlining off, the table's probe (`find`) and its sum (`addNow`) are 5.7% and 4.8% of the mind and `predict`'s own arithmetic 10.8%; with inlining on they all show as `predict` (18.5%) and `update` (9.7%).

#### 1.9.2 What WebAssembly gains (measured on one kernel)
`bench/wasm-probe.ts` takes the 496 real tables and runs 196,890 lookups (each key held, and the same cue with another act kind; 59% held) through the probe-and-sum of `find` and `addNow`, written once in TypeScript as `memory.ts` writes it and once in C (`bench/wasm-probe/table.c`), compiled by clang 18 at -O3 with contraction off, to WebAssembly and natively. clang uses LLVM, Rust's back end for wasm32; Rust's own wasm32 target is not installed in the cloud sandbox and cannot be fetched there.

| | ns a lookup | against TypeScript |
|---|---|---|
| TypeScript on V8 | 17.0–17.9 | ×1 |
| WebAssembly on V8 | 8.7–8.9 | ×1.95–2.01 |
| native x86-64 | 6.0–7.3 | ×2.3–3.0 |

All three give the same bits. One kernel is not the mind: this one is memory-bound probing, and arithmetic-heavier code (`valueOf`, `update`) may gain more or less. Planning takes ×2, and each stage below is measured on its own.

#### 1.9.3 What the port can buy
By Amdahl's rule, from §1.9.1 at ×2 on what is ported:
- **The table, valuing and learning** (memory.ts and choice.ts: value and choose, learn, recall, gathering; 51% of the mind): the mind 15.4 → about 11.5 µs per agent-tick, everything about 24 → 20.
- **Perception too** (30% more): the mind about 9, everything about 18, a generation about 26 minutes instead of 35: **about a third faster.**
- *Reset after step 0 (D-074): runs now cost about 19–21 µs per agent-tick, a generation of 500 about 30 minutes; the shares above were measured before it, and the look's fell most (about 4.7 → 3.5 µs per agent-tick by the profiler).*
- **That is the ceiling of 7.0 as written.** Acts' physics and the loop (18% of the mind) stay, and **the world and bodies alone cost 7.8–9.8 µs per agent-tick at 500 agents, over §1.7's 6.94 with no mind at all.** 7.0's aim, "so 500 agents run near §1.7's speed again" (D-057), cannot be met by porting the mind alone: Q17.

#### 1.9.4 Order of work
0. **Speedups in TypeScript that keep every result bit-identical, first, as side work** (they need no port and no wait for the mind): the indexes rebuilt every tick (a stable O(n log n) sort gives exactly the insertion sort's order, since ties keep slot order; better, indexes kept between ticks and changed only where an object is made, taken up, dropped or destroyed, with the same contents and the same query order); exposure's shelter index the same way. Each is accepted only if founders' state hashes match `main` day by day (`bench/mind-loops.ts` prints one) and the cross-engine digests are unchanged. Their measured gain resets §1.9.3's numbers.
   *Done 2026-11-30 (D-074).* Every grid (`src/sim/core/spatial.ts`) keeps its order (row, key, slot) between builds; a build skips the entities whose row and key are unchanged, takes out what left or changed, sorts what joined or changed and merges it in, and copies unchanged rows whole; past a quarter of the entities changed it sorts from scratch as before. On day 5 of 500 founders about 10,460 objects are indexed and about 20–60 a tick change, so grid builds fell from 227 to 88 ms a simulated day (about 3.2 → 1.2 µs per agent-tick) and the whole pipeline from 20.5–23.1 to 18.8–21.4 µs per agent-tick (three alternating runs each), with `main`'s hash in every pass and `main`'s state hash on each of 12 days for two seeds. What remains of the grids is the scan of every slot at each build (about 9–15 ns a slot, three scans of the objects a tick) and the walk over a grid's rows; tracking changes where objects are made, taken, dropped and destroyed would remove the scan, at the cost of touching materials and acts. Exposure's and perception's shelter indexes stay separate: each is built at its own first query of the tick, before and after acts, and one shared index would not see an object moved in between.
1. **The table and valuing:** `find`, `add`, `forgetOne`, `touch`, `effective`, `begin`, `contextFor`, `predict` (memory.ts), and `valueOf`, `unmetNeed` and the softmax of `choose` (choice.ts). They read only the agent's own columns, the look (`Percepts`) and the candidates.
2. **Learning:** `update`, `credit`, `close`, `push`, `infer` and the residual, `remember` and `forget`. They write only the agent's own learned columns and the act tally.
3. **Perception**, only if stages 1–2 measure as planned and the look is still the largest door: it reads the world's layers (plants, terrain and lines of sight, light, concealment), the still view and the indexes, so those would have to live in WebAssembly's memory as well, a change to the storage of every world system.

Not ported: acts' physics, which call into world and body doors on nearly every line; the world and bodies, unless Q17 widens 7.0.

#### 1.9.5 How the data is shared
- **WebAssembly reads only its own linear memory.** The ported code's columns live there: the entity store gets an allocator through which a column's typed array is a view on a `WebAssembly.Memory`, used by the mind's columns (the learned ones, act state, the dials, position, the streams); every other column stays in ordinary memory. Saving and hashing read columns through their views and do not change.
- **A memory that grows detaches every view on it.** Stores already replace their arrays when they double, and systems already fetch `.data` afresh at the start of each run, but a view held across a grow would read nothing, silently. So: the memory grows only when the agent store doubles, the store then remakes every view on it, and ported functions never allocate. A test spawns agents past a doubling in mid-run and compares hashes with the TypeScript engine.
- **Scratch** (the look, the candidates, the drives, the prediction vector) is a fixed region of the same memory, written before a call and read after it.
- **Calls cross the boundary once a door a decision**, not once a lookup: a call into WebAssembly costs tens of nanoseconds, and a decision makes a few hundred lookups.

#### 1.9.6 Determinism: bit-identical to the TypeScript
- **f64 for all arithmetic, as JavaScript does; f32 only at loads and stores of f32 columns.** A `Float32Array` load widens exactly and a store rounds to nearest even; Rust's `as f32` rounds the same way.
- **No fused multiply-add** (`mul_add` not used; WebAssembly has none without relaxed SIMD, which stays off), **no reassociation** (Rust does none unless asked), every sum in the TypeScript's order. SIMD, if used, only across independent lanes (the eight channels of one vector), never to reorder a sum.
- **Integer idioms translated exactly:** `Math.imul` → `wrapping_mul` on u32; `>>>` → shifts on u32; `x | 0` on a float is ToInt32 (modulo 2³²), where Rust's `as i32` saturates, so it gets a helper used only where the TypeScript used `| 0`; `Math.round` rounds ties up, Rust's `round` away from zero, so it gets a helper too; `Math.min` and `max` on −0 (state never holds NaN).
- **`dmath.ts` and the streams** (sfc32, `nextFloat`, `nextInt`, `nextNormal`, `nextExponential`) ported line by line and pinned to the digests `portable-math.test.ts` already holds.
- No float is turned into text or hashed except through `codec.ts`, which stays in TypeScript.

#### 1.9.7 Checks
- **The TypeScript stays the reference and the default.** The engine is chosen outside `config` (an option to `createSim`), so a snapshot and its hash do not depend on it.
- **Differential tests** for each ported function: random and recorded inputs into both engines, outputs and every column touched compared bit for bit.
- **Whole runs:** founders on two seeds, state hashes compared every simulated day between engines; `bench/mind-loops.ts` with the same arguments prints the same hash before and after; the cross-engine digests (Node and Bun) cover the WebAssembly engine on GitHub.
- **The guardrails reach the Rust:** banned terms, no randomness but the streams, nothing that reads analysis. The mechanisms and their alibis live in the TypeScript reference; the Rust carries the same alibi comments.

#### 1.9.8 Build and repository
- **Rust** (D-057), `#![no_std]`, no allocator, `panic = "abort"`, plain `extern "C"` exports with offsets into the memory (no wasm-bindgen, which needs generated glue and npm), as a crate under `src/sim/wasm/`, inside the simulation's boundary and its guardrail scans.
- **The compiled `.wasm` is committed** (tens of kilobytes), so running still needs nothing installed, in Node and in the browser, which loads the same file. GitHub rebuilds it with a pinned toolchain (`rust-toolchain.toml` with the wasm32 target, one codegen unit, paths remapped) and fails if the result differs from the committed file.
- **Who can build it:** the cloud sandbox has Rust without the wasm32 target and no network to add it (and clang 18 with `wasm-ld`, used for the probe). A session that cannot build can still run and test the committed binary; changing the Rust needs GitHub's runner or the owner's PC (Q7).

#### 1.9.9 Not chosen
- **Deciding in parallel within a tick** (§1.6 leaves room): deciding reads only tick-start state and writes only the agent's own columns, except shared caches (the still view, the indexes) and the tally, so worker threads over shared memory could use several cores within a run. The owner's four cores are already filled by seeds side by side (Q7), so it would help only single long runs.
- **A smaller table, a different probing scheme, fewer candidates:** each changes what is forgotten or chosen, so behaviour; that is a mind change, not a port (D-057 ruled out a cheaper mind).
- **AssemblyScript** (TypeScript-like, compiled to WebAssembly): one language, but it needs npm and its own toolchain, and the owner chose Rust.
| softmax choice (Phase 3) | `exp`; its cost goes into the Phase 3.1 measurement | dmath |

Measured accuracy and speed are in `DECISIONS.md` D-018.

---

## 2. World

### 2.1 Terrain
Elevation (slope affects movement cost), soil type (affects plant growth), barriers (cliffs, deep water, desert) that make **circumscription** a map property (§7.11). Map generators must be able to produce both open and hemmed-in landscapes from the same parameters, for experiment E3.

### 2.2 Water
Rivers, lakes, springs. **Stagnant water carries pathogen load** that rises with temperature and with carcasses or waste nearby. Flowing water carries less. Agents can't see pathogens (§2.7).

### 2.3 Climate and weather
- Seasonal cycles of temperature and rainfall.
- **Multi-year variability** as a stochastic process (drought runs, cold snaps). Variance is a first-class experiment knob (E1).
- Storms with **lightning**, which can ignite dry vegetation and occasionally strikes animals or agents. These are salient events with no visible cause (§4.4).
- Weather is never conditioned on agent state (`GUARDRAILS.md` T8).
- How it is built: §2.11.

### 2.4 Light
Daylight and night. Moonlight varies by phase. Perception range drops sharply in the dark (§4.1). **Fire emits light** in a radius, so agents near a fire can see each other at night.

**Sun and moon (Phase 1.3)** are pure functions of the tick and the config, in `src/sim/world/light.ts`. They hold no state, so they need no system.
- **The year** starts at the spring equinox: a quarter of the way through is midsummer, three quarters is midwinter. Day length swings from about 9.6 to 14.4 hours, a mid-latitude climate.
- **Sunlight** rises from 0 at sunrise to 1 at noon. A twilight band of about 45 minutes either side fades from 0.08 to darkness.
- **The moon** runs on a 29.53-day cycle of real days, not compressed years (§1.1), because it is something agents see from night to night. Its brightness is set by its phase, and it is only up for part of the night. A full moon rises at sunset and is up all night; a first-quarter moon sets around midnight; a new moon is up only during the day.
- **Ambient light** is the brightest of three sources: sunlight; moonlight (at most 0.06 of full sun at full moon overhead, a deliberate exaggeration so a moonlit night counts as visibly different); and starlight (0.002).
- Fire light is added at a point by `createFireProbe` (Phase 1.8, §2.16), from burning cells and burning objects.

### 2.5 Plants
Each species has attributes:
- calories and nutrients per unit, seasonality, growth and regrowth rates
- **toxicity**, sometimes with a *delayed* effect (illness hours later, which makes cause hard to learn)
- **processing requirements**: some species are only safe or calorie-rich after pounding, soaking, or cooking
- seed dispersal (including seeds passing through or discarded by animals and agents)
- **storability** (decay rate once harvested), **harvest synchrony** (ripens all at once or trickles), **visibility** (above ground vs. underground). These three matter for the appropriability hypothesis (§7.11, E4).
- How it is built: §2.12.

### 2.6 Animals
Animals are environment. Simple drive-based behavior is fine.
- **Prey:** small and fast; large and strong (multiple attackers needed); herd species with seasonal migration.
- **Predators:** pursuit predators; **ambush predators** that hunt at night from tall vegetation; scavengers.
- Predators avoid fire (that's animal behavior; agents have to *learn* the correlation).
- Population dynamics through births and deaths, not fixed counts.

### 2.7 Real hidden causes
The world contains causes agents can't perceive, so inferring hidden causes is sometimes **correct and useful**:
- pathogens in stagnant water and rotting carcasses
- delayed plant toxins
- ambush predators concealed in vegetation at night

This is the ecological alibi for hidden-cause inference (§4.4). Without real hidden causes, evolution would have no reason to keep the bias.

### 2.8 Materials and objects
Objects have physical attributes, never use-labels: mass, length, hardness, **fracture behavior** (some stones flake into sharp edges when struck), edge sharpness, flammability, fuel value, insulation (hides), durability.
- Striking object A on object B can change B (a flake breaks off with an edge) according to the materials.
- Certain stone pairs make sparks when struck; a spark near dry tinder may ignite it.
- **Shelter is physical:** cells with natural cover (caves, overhangs, dense trees) or with enough stacked long wood and hide reduce wind, rain, and heat loss. Huts, if they happen, are accumulations of objects.
- A carried hide reduces heat loss. Clothing, if it happens, is carrying.
- How it is built: §2.15.

### 2.9 Fire
A physical process: needs fuel and oxygen, spreads to adjacent flammable cells by dryness and wind, dies without fuel. A burning stick is a carriable object that keeps burning for a while. Fire gives light (§2.4) and heat (reduces thermoregulation cost nearby), deters predators (§2.6), and cooking raises the calories extracted from some foods and detoxifies others (§2.5).

### 2.10 Map generator (Phase 1.1)
A system with an `init` step (§1.5) builds the landscape once, before tick 0, from the seed and the config. Everything it makes is physical geography. It exists whether or not anything ever lives there, and no part of it is placed with inhabitants in mind.

**The one manipulation knob: `world.circumscription`**, a number from 0 to 1 (default 0.5; experiments set it explicitly). It is experiment E3's independent variable (Carneiro, §7.11). Changing it leaves the seed's axis and noise fields unchanged and adds only:
- **walls**: on both sides of a valley along a random axis through the map centre, the land rises over a 3 km ramp to a plateau up to 1,400 m higher;
- **a creeping desert**: beyond the walls, rain drops to 15% of normal. The desert's edge sits beyond the map at 0 and moves in to the middle of the walls at 1, so the land left between valley and desert shrinks gradually;
- **a graded valley floor**: the valley loses most of its bumps to river sediment and slopes gently toward its centre line, so its water gathers into one river;
- **a wet upper valley**: extra rain at the upstream end of the valley itself (not the uplands beside it), so a river runs the valley's length even when everything around it is dry, like the Nile.

At 0 the landscape is open: rolling relief, rain everywhere, rivers draining to every edge. At 1 it is a river valley about 14 km wide, walled by steep, dry uplands.

**Steps**, all in exact arithmetic (§1.8). Every number lives in `TERRAIN_CONSTANTS` in `src/sim/world/terrain.ts`; horizontal lengths scale with the map, so small test maps keep the same shapes.
1. **Axis.** A unit direction drawn from the `WORLD_GEN` stream, through the map centre. Every cell gets an along-axis coordinate *a* and an across-axis distance *d*. *d* wanders with low-frequency noise (about ±3 km over about 20 km), so the valley meanders.
2. **Relief.** Gradient noise (hashed lattice, eight gradient directions, quintic blending), six octaves, longest wavelength about 25 km: about ±250 m around 400 m. Plus a tilt of 5 m per km along the axis so the valley drains one way. Inside the valley, relief is scaled down by up to 85% and a cross-slope of up to 12 m per km is added, both × knob.
3. **Walls.** Beyond the valley half-width (7 km), a smooth ramp over 3 km: 1,400 m × knob × (0.6 + 0.4 × noise).
4. **Rainfall** (`terrain.rainfall`, the long-term mean, 1 = temperate): a broad noise field around 1 (±25%), cut by 85% in the desert, plus up to 0.9 × knob in the upper valley, never below 0.05. The climate system (Phase 1.2) varies weather around this mean.
5. **Drainage.** A priority-flood from the map edges (Barnes, Lehman & Mulla 2014, the variant with a first-in-first-out queue for cells inside depressions). Cells come off a heap in order of filled height, ties broken by cell index, so the result is deterministic. Each cell drains to the neighbour it was reached from (`water.drain`; −1 means off the map). On flat stretches every neighbour one step nearer the exit is an equally good route, and one is picked by a hash of the seed and the cell. That makes water meander across flats instead of running in straight lines.
6. **Basin infill.** Each closed basin is filled 85% of the way to its spill point, as sediment does over geological time. Random relief has far more closed basins than real land; without this, lakes covered 8–15% of the map.
7. **Flow** (`water.flow`, km²): **runoff**-weighted upstream area, where runoff is rainfall minus 0.3 for evaporation and soaking in, never negative. Deserts feed no rivers of their own; rivers that cross them come from wetter ground.
8. **Lakes.** Cells at least 1 m below the filled surface, in a connected patch of at least 3 cells, whose total inflow (the flow leaving the patch) is at least 0.7 km² and at least 5 times the patch's area, so inflow can offset evaporation from the surface. Depth goes in `water.depth`. Dry basins stay dry.
9. **Rivers**: cells with flow of at least 7 km². **Springs**: river cells that no other river or lake cell drains into, which is where rivers begin. In this version every spring is a river head; isolated groundwater springs in dry land are a known gap.
10. **Soil** (`terrain.soil`), by rules in this order: rock where the steepest slope exceeds 0.35; alluvium on flat ground (slope under 0.05) within 200 m of a large river (flow of at least 28 km²) or a lake; sand where rainfall is below 0.25; thin soil where slope exceeds 0.15 or height exceeds 1,200 m; loam everywhere else. What soil means for plants is decided in Phase 1.4.
11. **Water table** (`water.tableDepth`, m below the ground; added in 1.12). The simplest water table: level with the surface of the water that a cell's water first reaches on its way downhill, so its depth is the ground's height above that water (the "height above the nearest drainage" index; Rennó et al. 2008 and Nobre et al. 2011 found it tracks water-table depth). That water is a river, lake or spring, or a **small stream**: ground where at least 0.5 km² (runoff-weighted, like `water.flow`) drains past. Small streams are too small to show as open water at this scale, but the water table meets the ground along them (an estimate; channel networks drawn from elevation data usually start at 0.1–1 km²). Ground whose water leaves the map before meeting any of these gets 30 m (its stream is off the map). Under the water table the table is real; above it, deeper than about 2 m, it no longer matters (§2.11). A real water table rises under hills rather than lying level, so this one errs deep. It doesn't move: rivers don't shrink in droughts either (§2.11).
12. **Bare ground** (`terrain.bareGround`, the share of a cell's ground with no plant fuel on it: outcrops, stones, bare soil; added in 1.12). On average 60% on rock, 20% on thin soil, 35% on sand, 5% on alluvium (fresh sediment) and 3% on loam, all estimates; each cell's share is its soil's average × 0.5 to 1.5, from a hash of the seed and the cell, as the rock varies from place to place. Fire reads it (§2.16, *Breaks in the fuel*). Plants don't yet: their habitat already follows the soil.

**Layers**, one value per cell: `terrain.elevation` (f32, m), `terrain.rainfall` (f32), `terrain.soil` (u8: 0 rock, 1 thin, 2 loam, 3 alluvium, 4 sand), `water.kind` (u8: 0 dry, 1 spring, 2 river, 3 lake), `water.depth` (f32, m), `water.drain` (i32), `water.flow` (f32, km²), `water.tableDepth` (f32, m), `terrain.bareGround` (f32, share). Slope is computed by whoever needs it, from elevation; it is not stored. Rivers are flowing water and lakes are standing water, the distinction §2.2 needs for pathogens.

**Not in this version:** sea coasts, caves and overhangs (§2.8), and river width or seasonal flooding.

**Manipulation check.** `src/analysis/observers/landscape.ts` measures, for any run: the fraction of the map that is *habitable land* (not open water, slope at most 0.3, and either rainfall at least 0.35 or fresh water within 1.5 km); how much of that habitable land lies in the single largest connected region; and how much of that region's edge is walled by unhabitable land. "Habitable" is the analyst's yardstick for describing the manipulation; agents never see it and the sim never uses it.

Measured over seeds 1, 2, 3, 7 and 8 on the default 512-cell map:

| Knob | Habitable share of the map | Share of it in the largest region |
|---|---|---|
| 0 | 95–98% | 100% |
| 0.25 | 95–97% | 100% |
| 0.5 | 87–93% | 100% |
| 0.75 | 68–72% | 44–55% (land beyond the walls, split up) |
| 1 | 32–39% | 92–94% (one walled valley) |

A test (`tests/unit/terrain.test.ts`) holds the generator to this: habitable land never grows as the knob rises, is at least 90% at 0 and at most 45% at 1, and at 1 lies at least 85% in one region with walls and a river.

### 2.11 Climate and weather (Phase 1.2)
One system, `world.climate`, keeps the weather. It draws only from the `CLIMATE` stream and reads only the landscape and the clock. Nothing an agent does can change it (`GUARDRAILS.md` T8).

**Calibrated per real day.** Days are real and years are compressed (§1.1), so every rate here is a rate per real day: rain in mm per day, warming in degrees per hour. The compressed year only sets how fast the seasons turn. A "year" therefore holds 48 days of weather, not 365; sums over a year are not comparable to real annual totals and are never used as targets.

**Temperature** (°C, a pure function of the stored anomalies, the clock, and the cell's height):
- Yearly mean 12 °C, with a seasonal swing of ±9 °C peaking at midsummer (season fraction 0.25, §2.4).
- A daily swing of ±5 °C, warmest at 15:00, coldest at 03:00.
- 6.5 °C colder per 1,000 m above 400 m.
- Plus a **daily anomaly**: an AR(1) process stepped once a day, persistence 0.75, spread 2.5 °C.
- Plus a **year-scale anomaly**: an AR(1) process stepped once a season (12 days), persistence 0.7, spread 1.2 °C × variability. These are the warm years and the cold snaps.

**Rain** (mm on a cell on a given day):
- Each day is wet or dry, by a two-state Markov chain: a wet day follows a wet day with probability 0.6 and a dry day with probability 0.25 (a long-run wet fraction of about 38%), both scaled by the season.
- A wet day's rain is exponentially distributed with mean 6 mm, times the cell's mean rainfall (`terrain.rainfall`), times the seasonal and wetness factors. At mean rainfall 1 that averages about 2.5 mm per day, typical of temperate climates.
- **Seasonality**: ±25% around the mean, wettest in late spring (season fraction 0.15).
- **Wetness anomaly** (droughts and wet spells): an AR(1) process *w* stepped once a season, persistence 0.75, spread σ = 0.45 × variability. It scales each wet day's rain by exp(*w* − σ²/2). The −σ²/2 makes the long-run average factor exactly 1, so the knob changes how unequal seasons are without changing how wet the climate is on average. A run of low values is a multi-season drought. (A first version also scaled the chance of rain and had no correction: raising the knob from 0 to 2 nearly doubled average rainfall, which would have confounded E1. See D-023.)
- Rain falls on the whole map at once, more where the land is wetter. Moving rain bands are a known simplification.

**The temperature setting: `climate.temperature`** (optional; added in 3.7e, §4.17, T-021). `{ meanC, seasonalSwingC, dailySwingC }` replaces the three numbers above (12, 9 and 5); everything else here is unchanged. Without it the world is the default one, and a config without it encodes exactly as before, so recorded digests stand. Founders' runs from 3.7e on use the Hadza's temperatures (21.2, 1.7, 5.9: CRU TS 3.1 for the Lake Eyasi cell), a viability tune decided ahead by the owner (D-066).

**The experiment knob: `climate.variability`** (default 1, at least 0). It scales the year-scale temperature and wetness anomalies only. At 0 every year has the same average climate and only day-to-day weather varies; at 2 droughts and cold years are twice as large. This is E1's independent variable: does a *variable* environment, rather than a harsh one, favour learning from others (the essay's harshness claim in `ORIGIN.md`; Potts 1998)? Daily weather is the same at every setting.

**Storms and lightning:**
- On a wet day, the chance of a thunderstorm rises with warmth: 0 at a daily mean of 8 °C or less, up to 0.3 at 23 °C or more.
- A storm starts at a random time between 12:00 and 20:00 and lasts 1 to 3 hours. It covers a disc of radius 4–12 km centred anywhere on the map (centre and radius drawn from the stream), and adds 5–25 mm of rain on average over the disc that day, times each cell's mean rainfall, so storms drop less on dry land. The rain is heaviest under the core: twice the mean at the centre, falling to nothing at the edge, 2 × mean × (1 − (d/R)²) (T-007; strikes reach the light-rain margin, as real lightning does).
- While a storm is active, cloud-to-ground strikes arrive at a Poisson rate of about 12 per 10-minute tick (roughly one a minute, a moderate thunderstorm). Each hits a uniformly random cell inside the disc.
- The cells struck during the current tick are stored, so later systems can read them: fire ignition (Phase 1.8) and injuries (Phase 2). From an agent's point of view a strike has no visible cause (§4.4).

**Soil moisture** (`water.soilMoisture`, a fraction from 0 to 1 of what the ground can hold), a bucket updated once a day for every cell:
- Holding capacity by soil: rock 15 mm, thin 50 mm, loam 120 mm, alluvium 160 mm, sand 60 mm.
- Water in: that day's rain on the cell (including any storm). Whatever overflows the bucket runs off and is not tracked.
- Water out: potential evaporation, 0.2 mm × (daily mean temperature + 3 °C), never negative and at most 7 mm per day, scaled by how full the bucket is.
- **Water from below** (added in 1.12): a shallow water table (§2.10, step 11) tops the bucket up every day by 6 mm × e^(−depth ÷ 0.6 m): 6 mm where the table is at the surface (about a summer day's evaporation, so such ground stays wet), 2.6 mm at 0.5 m, 1.1 mm at 1 m, 0.2 mm at 2 m, nothing worth counting below that. An estimate after the steep fall of capillary rise with depth (Gardner 1958). So the ground along streams and around lakes stays moist through a drought, and the plants there stay green, which keeps it from burning (§2.16).
- River, lake, and spring cells stay at 1.
- At setup, each cell starts at 60% of its mean rainfall factor, capped at 1; the first weeks of a run settle it toward its own climate.
- **Wind** (added in Phase 1.8, §2.16): a daily vector on its own stream, swinging through the day and doubling under storms.
- This is the "dryness" plants (1.4) and fire (1.8) will read. Long-term river flow (§2.10) is static for now; rivers that shrink in droughts are a known gap.

**What gets stored** (all part of the state hash and snapshots): the four anomalies, today's wet flag and rain factor, the active storm (centre, radius, end tick, extra rain), the strikes of the current tick, a count of all strikes so far, and the soil moisture layer. Temperature is computed, not stored.

### 2.12 Plants (Phase 1.4)
One system, `world.plants`, grows eight species over the whole map. Plants are part of the environment: they never respond to agents except through physical removal (eating, digging, trampling, burning), which later phases add.

**Representation.** For every species and every cell: `plants.<species>.cover`, the share of the cell the species occupies (0 to 1), and `plants.<species>.food`, the kilograms of its edible part standing in the cell. All species in a cell share it: total cover never exceeds 1. Species are perceivable categories (§4.1); what they are *for* is something agents learn.

**The catalogue** (`PLANT_SPECIES` in `src/sim/world/plants.ts`). Each species exists to give the world a distinct ecological niche and a distinct problem for a forager to learn. Names describe the plant, not its use.

| Species | Habitat | Edible part | When | What makes it different |
|---|---|---|---|---|
| grass | loam and alluvium, moist to middling ground | small seeds, 3,400 kcal/kg | a short window in early summer; seeds drop within days | ripens **all at once**, seeds keep for years once gathered, very **visible**: the appropriable kind (E4). Raw seeds are poorly digested; pounding and cooking roughly double the yield |
| tuber | loam and sand, tolerates dry ground | underground storage organ, 1,000 kcal/kg | all year, regrowing over months | **invisible** and spread out; must be dug; rots within weeks once dug up |
| berry | most soils, moist ground, sunny | fruit, 600 kcal/kg | mid to late summer, ripening a little at a time | edible raw; rots within days on the bush and once picked |
| nut | trees on loam and thin soil, not too high | nuts in shell, 3,000 kcal/kg | a burst in autumn | keeps for many months; the shell must be cracked |
| greens | wet loam and alluvium | leaves, 300 kcal/kg | spring through summer | everywhere and safe, but few calories per hour of picking |
| bitter root | sand and thin soil, dry tolerant | root, 1,500 kcal/kg | all year | rich in calories but **toxic raw, with a delayed effect** (illness hours later); soaking or cooking removes the toxin |
| nightshade | disturbed ground near water and on loam | berries, 400 kcal/kg | late summer, alongside the edible berries | **toxic, delayed**, no safe preparation |
| reed | at the water's edge: within reach of rivers, lakes, springs | rhizomes, 900 kcal/kg | all year | grows only where the ground stays wet |

Toxin and processing values are stored now and used by bodies (Phase 2) and minds (Phase 3).

**What compresses with the year and what doesn't** (§1.1):
The rule: **the plant is life history, its edible part is daily physiology.**
- **Compressed (per year):** how fast cover grows, spreads, and recovers after drought. These are life-history timescales, and they keep their ratio to agent lifespans.
- **Not compressed (per real day):** how fast fruit and seeds ripen during their window, how fast they rot on the plant, how fast a root or rhizome refills its store of starch, and how long food keeps once picked. These are chemistry and daily physiology. Fruiting windows are fractions of the year, so a berry season is a few days long, but the *daily* amount of food in season matches real stands. Food per real day, averaged over the year, is therefore realistic, and so is the number of people a square kilometre can feed. The yearly total is 48/365 of a real year's. That's expected, never a target.
- **The price:** a tuber patch dug bare refills on a time constant of about a real year, which is about 7.6 compressed years, so depletion lasts longer relative to a lifetime than it does in reality. The first version compressed refilling instead. Roots then refilled 7.6 times faster per real day than real ones and supplied about 60% of all plant food; the total sat near the top of the sanity band below (790,000–960,000 kcal per km² per day on two seeds, against 280,000–350,000 now). Daily food sets carrying capacity, which the circumscription experiment (E3) depends on, so it wins (D-024, T-003).

**The update**, for each species in each cell:
1. **Habitat** (fixed for the run, computed on the system's first run, §1.5): soil fit × mean-rainfall fit × height fit × a species-specific patchiness noise field, giving a carrying capacity *K*. A species with a water-edge limit (reed) has *K* = 0 farther than its reach from open water.
2. **Conditions:** a moisture response (a trapezoid over the species' preferred soil-moisture range from §2.11) and a warmth response (0 below the species' minimum daily mean temperature, rising to 1 over 8 °C).
3. **Growth and spread:** cover grows logistically toward *K*, × moisture × warmth, and seeds from the four neighbouring cells colonise unclaimed space in proportion to the neighbours' cover and the habitat here (that is how bare ground fills back in, but only where the ground is moister than the species' tolerance). If all species together want more than the unclaimed space, each gets the same share of what it wanted.
4. **Dieback:** when soil moisture falls below the species' tolerance, cover shrinks in proportion to how far below. Cover above *K* shrinks back toward it.
5. **Standing stocks** refill toward stock × cover at the species' real-year rate × warmth × moisture response.
6. **Fruit and seeds** accumulate during their window at the species' daily yield × cover × moisture response, then drop or rot at the species' daily rate.

**Schedule.** Step 6 runs every day for every cell. Steps 2 to 5 are slow, so each cell takes them once every 4 days, with 4 days' worth of change; a different quarter of the cells goes each day, so the cost is even. The quarters are a 2 × 2 pattern, so no two neighbouring cells update on the same day, and a cell's neighbours are fixed while it updates: the result doesn't depend on the order cells are visited in. This cut the cost of a day on the full map from 86 ms to 16 ms.

**At setup** each species starts at 80% of its capacity (which already varies with its patchiness field), scaled down in proportion where the species together would cover more than the whole cell, with standing stocks full and no fruit.

**Calibration** (`docs/RESEARCH.md`, *Plants*):
- Wild seed stands: domesticated einkorn yields about 0.9–2 t/ha with little input; wild stands are put at 500 kg/ha, well below that.
- Wild fruit runs about 3.2–3.7 kcal per gram of dry matter (Hadza data); fresh fruit, mostly water, is put at 0.6 kcal/g.
- Sanity band, tested: averaged over a year on land, the most edible plant food that could be taken each day (everything ripe or stored, gathered daily, toxic-and-unprocessable species excluded) comes to 50,000–1,000,000 kcal per km² per day. That is hundreds of times what foragers at real densities eat (roughly 0.04–10 people per km², about 2,000–2,600 kcal each), as it should be: most plant food is never reachable at the right time, and animals take much of it. Real foraging return rates are a Phase 3 calibration target.

**Not in this version:** grazing and browsing (Phase 1.5); seeds carried and dropped by animals (1.5) and by agents (§7.13, once agents eat); fire (1.8); plants as building material (1.7); individual trees; and nutrients other than calories, because bodies (§3) account only energy and water so far. If a body ever needs a nutrient, each species gains a column for it then. Riverbank soil also dries in a drought exactly like any other soil, because §2.11 has no water table; in long runs with large swings, reeds and greens can fall to about a fifth of their starting cover (a question for the ecology review, 1.10).

---

### 2.13 Animals (Phase 1.5)
Animals are environment: simple drives, no learning. They respond to food, water, warmth, and each other, and (from Phase 3) to agents only as large moving bodies. Implemented in `src/sim/world/animals.ts` as one system, `world.animals`, running after the plants.

**Which clock (extends D-024).** A whole animal is food, so everything that sets how much meat and danger a square kilometre holds per day runs on **real days**: eating, drinking, hunting, kill rates, births, deaths, and rotting. Only the *timing* of births follows the compressed calendar: births fall in a short spring window each 48-day year, sized so that births per real day match the real annual rate (a wolf pack's five pups a real year become about 0.66 per compressed year). The price: animal populations rise and fall on real-year timescales, so an area hunted out recovers over many compressed years. Individual animals are not aged; death is a daily hazard, so no animal outlives a human generation in any visible way.

**Kinds.**

| kind | stands for | how represented | edible meat | notes |
|---|---|---|---|---|
| hare | small, fast prey | a density layer, `animals.hare` (animals per cell) | 2.5 kg | breeds spring to midsummer, wanders slowly between neighbouring cells |
| deer | herd prey that migrates with the seasons | groups (typically 8, at most 30) | 55 kg | flees predators it detects; seeks cooler ground in summer and warmer in winter, which moves herds up and down the valleys |
| aurochs | large, strong prey | groups (typically 12, at most 25) | 350 kg | stands its ground; only a wolf pack of four or more can bring one down, and then rarely |
| wolf | pursuit predator | packs (typically 5, at most 8) around a range anchor | 15 kg | one litter a year per pack, however big the pack; hunts when hungry, by day or night, sensing prey within 3 km; chases end in a kill with a fixed chance per chase |
| big cat | ambush predator | one animal around a range anchor | 20 kg | rests by day; hunts at night from tall cover (reeds, nut woods, tall late-summer grass) |
| vulture | scavenger | one number for the whole map | — | eats from every carcass each day; breeds when well fed. Birds range far, so the map shares one pool |

**Groups** live in their own entity store, `animals` (columns: kind, position, count, condition, target, mode, hours since drinking, range anchor, a cooldown, the id of the group being hunted, and the seeds being carried). Positions are continuous metres. Each tick every group moves toward its target; lakes block movement, rivers don't. Each group decides once an hour, on a tick set by its slot so the work is spread out:
- **Herbivores** eat from the plants' forage in their cell, drink when within a cell of open water, and head for water when they haven't drunk for 18 hours, following the shortest way over land (a distance field built on the first run) and stepping sideways along lake shores. Otherwise they compare five spots within 800 m (3 km when below 70% condition: hungry animals range farther) by forage and warmth and move if one is clearly better. Deer that detect a wolf pack (300 m by day, 120 m at night) run 1.5 km away; a pack standing at the deer's own position gives no direction away, so they bolt in a random direction (T-009: a fixed fallback, due east, once trapped deer against the map edge).
- **Wolves** below 70% condition hunt: they head for the nearest deer group within 3 km (an aurochs group only if the pack has four or more and no deer are near), and a chase starts when they come within 300 m. Fed wolves stay by their kill or drift back toward their anchor.
- **Big cats** below 70% condition, at night, stalk the nearest deer group within 3 km, creeping to the tallest cover within striking range (200 m) and waiting there; a deer group within 200 m of a waiting cat is struck. The strike succeeds far more often from tall cover (a quarter as often from open ground). A cat stays with its kill until the meat is gone.
- **Hares** update a quarter of the map each day with four days of change, like the plants; they breed in spring and summer, die faster when crowded, and wander to neighbouring cells. They are caught incidentally by hunting predators, in proportion to the hares nearby.
- **Condition** (0 to 1) stands for fat reserves: it falls by one day's need each day and rises with food eaten. At zero, animals start dying of hunger.

**Carcasses** are meat in a layer, `animals.carcass` (kg per cell), from kills and from every death. Predators eat from the carcass in their cell, vultures take a share of every carcass each day, and the rest rots, faster in warm weather.

**Daily**, each group breeds (in the spring window, if in fair condition) and loses animals to its daily death hazard plus hunger; each death leaves meat. Groups above their maximum split; tiny deer groups join a nearby group. Wolf packs above eight send three wolves to found a pack 10–20 km away where no other pack's anchor is within 15 km; if they find no room, they don't survive. A big cat's young likewise need a spot with no other cat within 4 km.

**Grazing and browsing (in the plants system, §2.12).** Each species carries a standing stock of leaves and stems animals can eat, refilling on real days like roots do. Grass and reeds make `plants.forage` (grass-like, kg per cell); greens, berries, nuts and tuber leaves make `plants.browse`. Aurochs and hares graze grass only; deer browse first and take at most 30% of their food as grass, as real intermediate feeders do, which keeps the two big grazers from competing head-on. No animal can eat the last quarter of a plant's forage (the base it regrows from). Grazed down below 30% of full, a patch's soft plants die back (overgrazing makes bare ground); woody plants (berry bushes, nut trees) survive being stripped.

**Seeds carried by animals (moved here from 1.4).** A herbivore group picks up the seeds of grass, greens, berries, and nuts where it grazes and drops them where it goes, by setting bits in `plants.seedRain`. When a cell's plants next update, any species whose seed arrived, and whose habitat allows it, starts a small patch there. Agents can do the same later (§7.13).

**Starting numbers** (densities per km² of *habitat*, where land counts in proportion to its forage, fully from 100 kg per hectare; T-006): deer 5 per km², aurochs 0.5, hares 30, wolves 2 per 100 km², big cats 1.5 per 100 km², placed where forage is good (predators too, since that is where their prey is), with predators spread out. A predator's range anchor drifts a fifth of the way toward each of its kills, so ranges follow the prey. Calibration sources are in `RESEARCH.md`; tested bands are deliberately wide.

**Not in this version:** disease in carcasses (1.6, since done), animals noticing agents (Phase 3; since done, §2.17), injuries to predators (from persons' blows since 3.3b, §2.17; not from prey), snow, and fish.

### 2.14 Pathogens (Phase 1.6)
The invisible half of §2.7. One system, `world.pathogens`, runs daily after the animals. Agents never perceive these layers (§4); bodies (Phase 2) read them to decide infections, and observers can see them.

**Units.** A load is a share of a full bloom, 0 to 1. Phase 2 turns it into a chance of infection per drink or per kilogram eaten.

**Water** (`water.pathogen`, one value per water cell). Microbes always drift in at a trickle; what happens next depends on whether the water moves:
- **Lakes** (standing water): load grows logistically in warm weather (none below 8 °C, about 0.3 a day at 23 °C) toward a full bloom, and dies back slowly (5% a day) when cold. Lakes are cleanest in winter and foul by late summer.
- **Rivers** (flowing water) flush 60% of their load each day, so they stay clean unless something is rotting beside them.
- **Springs** (groundwater) flush 80% a day and get only half the input.
- **Carcasses** in or next to a water cell add load in proportion to their meat. Waste from agents will add to this in Phase 2.

**Carcasses** (`animals.carcassLoad`, per cell with meat). Fresh meat starts clean; when meat is added to a cell, the load mixes by weight, so a fresh kill on old meat dilutes it. Load grows with warmth (by 0.15 for every 10 degree-days above 4 °C), so meat is foul after about four warm days, and keeps for weeks in the cold. When the meat is gone, the load goes with it.

**Clock:** real days, like all daily physiology (D-024, D-026). Only the seasons are compressed.

**Not in this version:** pathogens carried downstream by rivers, wounds infected from dirt (§3, Phase 2 uses these loads), and cooking killing pathogens (needs fire, 1.8, and bodies, Phase 2).

### 2.15 Materials and objects (Phase 1.7)
One system, `world.materials`, runs daily after the pathogens, plus functions that later phases call when a body acts. Everything here is physics: no object has a purpose, only a material, a size, an edge, and a condition. Implemented in `src/sim/world/materials.ts`.

**The catalogue** (`MATERIALS`). Eight materials, each with density, bulk hardness (roughly Mohs' scale), a way of breaking, the energy that breaks it, the sharpness of a fresh and of a weathered edge, whether particles shaved off it burn (sparks), flammability and fuel value (for fire, 1.8), insulation (for bodies, Phase 2), how much wind screen a kilogram makes when piled or leaned, how much rain that screen sheds, and how fast it rots.

| material | hardness | breaks by | what is distinctive |
|---|---|---|---|
| flint | 7 | conchoidal | flakes easily into the keenest edges (0.95); found as nodules weathered out of limestone |
| quartzite | 7 | conchoidal | flakes, but needs harder blows and gives rougher edges (0.65); common everywhere in small amounts |
| granite | 6 | granular | tough and heavy; crumbles little; blunt when split |
| limestone | 3 | granular | soft; crumbles; never keen |
| sandstone | 4.5 | granular | crumbles fastest |
| pyrite (iron sulfide) | 6.25 | conchoidal | brittle; **struck by harder stone, throws hot sparks**; found as rarer nodules in limestone, in different patches from flint; none in river beds (it rusts and breaks up in water) |
| wood | 2.5 | fibrous | snaps when a blow carries more than about 15 J per kg; burns (16 MJ/kg dry); rots |
| hide | 1.5 | pliable | insulates (0.8 clo per kg wrapped round a body); sheds rain; lies flat unless something holds it up; rots in weeks |

**Loose material** is kept per cell, not as objects, until something picks a piece up:
- **Bedrock** (`materials.bedrock`): granite, limestone or sandstone, from a smooth noise field with a 15 km wavelength, independent of the circumscription knob.
- **Loose stone** (`materials.stone.<material>`, kg per cell), hand-sized pieces on the surface. Amount by ground: rock 30 t/ha, thin soil 8, loam 0.3, alluvium 1.5, sand 0.1, river beds and gravel bars 20, spring heads 2, lakes none. The mix follows the bedrock: granite gives granite with a little vein quartzite; sandstone gives sandstone and quartzite; limestone gives limestone, 18% flint, and 0.1% iron sulfide, the two nodule kinds each patchy at a 2 km scale. In river beds and on alluvium, hard stone survives transport better and soft stone and iron sulfide worse. Rivers carry the local bedrock's stones; transport across bedrock boundaries is not modelled.
- **Fallen wood** (`materials.wood.small` for sticks and branches under 1.5 m, `materials.wood.long` for poles and trunks), kg per cell. Nut trees drop 1.5 t/ha of each per compressed year at full cover, berry bushes 0.4 t/ha of small wood. Wood rots at a rate set by its thickness (about 25% a year for 3 cm sticks, 6% for 8 cm poles), scaled by warmth (0 at or below 0 °C, 1 at 12 °C) and wetness (soil moisture). It starts at the balance of input and rotting. On the default map that is about 1.3 t/ha of small and 5 t/ha of long wood averaged over land, and about 12 t/ha together where nut trees cover more than 30% of a cell.
- **Which clock.** Fallen wood comes from tree life history, so it runs on the compressed year like plant cover (§2.12). A rotting hide is daily microbial physiology, like meat (§2.14), so it runs on real days.

**Rock shelters** (store `rockShelters`: kind, position, floor area) are made once, before tick 0. On dry land steeper than a slope of 0.12, the chance of a shelter rises to full at 0.37: 4% per cell on limestone, 3% on sandstone, 1% on granite. Limestone also has caves opening on gentle ground (sinkholes), 0.2% per cell. 40% of limestone shelters are caves, 5% of sandstone ones, none of granite ones; the rest are overhangs. Overhangs cover 6–40 m², caves 20–150 m². Someone within the radius of a shelter's floor area is inside it. On the default map there are about 14 per 100 km²; on a walled valley about 34; on open country only the few limestone caves (about 1.5). **This is a confound for E3**: the circumscription knob makes cliffs, and cliffs make rock shelters. Real walled valleys have them too, so it stays, but E3's preregistration must name it (for example, by also running with rock shelters removed).

**Objects** (store `objects`): material, position, mass, length, edge sharpness (0 to 1), integrity (1 new, gone at 0), and the id of the agent holding it (0 while it lies on the ground). An object comes into being only through `spawnObject`: when a piece is taken from loose material (`takeStone`, 0.15 to 3 kg, or `takeWood`, a stick or a pole), when a blow breaks a piece off, or (later) when a body cuts something from a carcass. In a run without agents the store stays empty. Wood objects rot like fallen wood of their thickness; hides lose 5% of their integrity a real day at 12 °C on half-wet ground, faster when warm and wet, so a hide left out in summer is gone within weeks; stone never rots.

**Striking** (`strikeObjects(sim, striker, struck, energy, precision, stream)`), the physics behind the `manipulate` and `strike` primitives (§5.5). A full swing of a hand-held stone delivers tens of joules, a knapping blow a few (§5.8.11); `precision` (0 to 1) is how squarely it lands, which skill supplies (§4.12). The softer of the two takes the larger share of the energy, in proportion to the other's hardness. Then, for each piece:
- an edge dulls against anything about as hard as itself;
- **conchoidal** stone shatters into three if the energy exceeds its breaking energy (flint 300 J per kg, so a small flake shatters easily and a nodule never does by hand); otherwise, with chance `precision`, the blow lands where a flake can come off. *Since side work 14 (T-031):* where it lands sets the flake's size, not the blow's energy (Dibble & Pelcin 1995): the flake weighs u × 0.1 × the mass of the thing that struck the piece (u uniform on 0–1: a larger hammer makes a larger contact and takes off larger flakes, Li & McPherron 2025; the 0.1 an estimate), at most 40% of the piece, and it detaches if the energy reaching the piece is at least its mass × the material's **flaking energy per kg** (flint 50 J/kg, fitted to drop tests on glass, where a 133 g hammer at 1.54 J took off flakes from platforms up to 8 mm deep, and to knappers' 1.8–4.8 J blows; quartzite 167 and iron sulfide 67 J/kg, the old floors' ratios) and it weighs at least 1 g; energy past that makes no larger flake. Its edge is `freshEdge × (0.6 + 0.4 × precision)`, and the piece left behind gains a half-keen edge. A novice's 0.6 kg hammer at the measured blow flakes a flint core in about a third of blows (median 23 g), an expert's in about two thirds; quartzite cores about one blow in ten. (Before: a floor of flint 3 J, quartzite 10 J, iron sulfide 4 J, and 2 g per joule, set from memory on 3.3's blow.);
- **granular** stone splits in two blunt pieces above its breaking energy, and otherwise loses crumbs;
- **wood** snaps in two above about 15 J per kg (a light stick yes, a heavy pole no), splintered edges 0.3; below that it is slightly damaged;
- **hide** is unharmed.

Mass is conserved except crumbs. **Sparks**: when one material is harder than the other by more than about a point, it shaves particles off it; particles of iron sulfide burn in air, so flint or quartzite on iron sulfide throws sparks with heat near 0.9, granite on iron sulfide cooler ones, and no other pair throws hot sparks. *Since side work 14 (T-031):* one spark per 2 J × heat of the blow (it was per 8 J), so a knapping blow at the measured speed throws as many as 3.3's faster blow did, about two from a 0.6 kg stone on iron sulfide (flint forcefully struck or rubbed on pyrite sparks nearly every time, Stapert & Johansen 1999; no count was measured); a full swing on a lying piece of iron sulfide now throws four times as many as before. Whether a spark catches is fire's business (1.8).

**Shelter** (`createShelterProbe(sim).at(x, y, out)`), for bodies to read (§3.9): the share of wind and rain kept off at a point and the share of the sky hidden (which keeps off the sun and the cold of a clear night sky), combining three sources as independent screens (`1 − Π(1 − share)`):
- **inside a rock shelter**: overhang 50% / 85% / 60%; cave 95% / 100% / 100%;
- **plant cover in the cell**: wind 0.7 × tree + 0.35 × bush + 0.2 × reed cover (at most 90%); rain 0.3 × tree cover while leaves are out (mid-spring to mid-autumn), 0.1 otherwise, plus 0.1 × bush; sky 0.85 × tree cover while leaves are out, 0.4 otherwise, plus 0.3 × bush [estimates: a closed broadleaf canopy passes about 5–20% of sunlight in leaf, about half when bare];
- **lying objects within 3 m**: things that stand up (stone stacks to any height; wood screens up to its length, full at 1.5 m) make a standing screen of mass × material screen per kg; things that lie flat (hide) count only up to twice the standing screen, because nothing else holds them off the ground. Wind kept off is 90% × screen / (screen + 6 m²); rain, 90% × cover / (cover + 4 m²), where cover is 30% of standing wood's screen plus 95% of held-up hide; sky, the same as rain (what keeps rain off hides the sky). Twenty 3 m poles and four hides (about 170 kg) keep off about 58% of wind and rain. A hut, if one ever appears, is just such a pile. Objects are seen as they lay at the first query of a tick (§1.6).

All protection numbers are estimates. Phase 2.2 replaced the third share, a placeholder "body-heat loss", with the sky hidden, which §3.9's heat balance uses directly (D-041).

*Since side work 10 (§5.9):* nine food materials (meat, id 9; each plant species' food, 10 + its index), so a portion of food picked, dug or cut is an object; a column `pathogenLoad` carries meat's microbes; food spoils in the pathogens system, not here.

**Not in this version:** bones and antlers (natural objects from carcasses and shed antlers), rubbing to grind an edge (friction heat in wood is now in fire, §2.16), trees dying back into fallen wood (the ecology review, 1.10), cutting hides from carcasses (needs bodies acting, Phase 3–4), curing hides so they last, containers, and objects carried by an agent rotting at the agent's position (Phase 3 keeps a held object's position current).

*Added in 3.3:* a piece smaller than **1 g** never breaks off (it stays with the piece it came from as grit), and a stone crumbled below 1 g is gone as crumbs. Agents striking the same small pieces over and over drove masses to zero, which the object store refuses (D-051).

### 2.16 Fire (Phase 1.8)
One system, `world.fire`, runs every tick after the materials, plus functions that later phases call when a body acts (striking sparks, rubbing wood, holding a stick to a flame). Implemented in `src/sim/world/fire.ts`. Fire is physics: it needs dry, cured fine fuel and spreads with the wind and up slopes; nothing about it depends on who watches. It draws from its own stream (`StreamDomain.FIRE`). The numbers below are the ones that came out of the corrections logged in `TUNING_LOG.md` T-005.

**Wind (added to the climate, §2.11).** A daily wind vector at 10 m: each component an AR(1) process stepped once a day, persistence 0.6, spread 2.5 m/s, around a prevailing westerly of 2 m/s (mean speed about 3.5 m/s, usual for temperate lowlands). Through the day the speed swings by ±40%, strongest at 14:00 and calmest before dawn; under an active storm it doubles (gust fronts). Wind has its own stream (`StreamDomain.WIND`), so adding it left every other part of the weather unchanged. Bodies (Phase 2.2) will read it too.

**Fuel** (kg per cell):
- **Fine dead fuel** (`materials.litter`, kept by the materials system like fallen wood): cured grass, dead herbs and fallen leaves. It carries a fire, and it is the tinder a spark or an ember needs. Plants add it during the dying-back season (season fraction 0.45–0.7) at, per full cover and compressed year: grass 3 t/ha, reed 6, nut trees 3, berry bushes 1.5, greens 1, tuber, bitter root and nightshade 0.5 each. It rots at 60% a compressed year at reference conditions, times the same warmth-and-wetness factor as fallen wood. In a cell that has burned since the start of the year, only woody plants (nut trees, berry bushes) add litter for the rest of that year: the fire burned the year's dead grass and herbs where they stood (T-006; without this, burned meadows refuelled within days and burned twice in a year). Like fallen wood it runs on the compressed year (plant life history) and starts at the balance of input and rotting: about 3.4 t/ha where plants cover the ground, almost none on sparse ground.
- **Sticks and poles** (`materials.wood.small`, `materials.wood.long`, §2.15): 40% of the sticks burn in the flames; the rest, and the poles and trunks, smoulder afterwards. Wood does not carry a flaming front: only the litter does.
- **Living plants** don't carry the fire, but green plants hold it back (curing, below) and are damaged by it.

**Fuel moisture** (a share of dry mass), computed when needed from the weather; nothing extra is stored:
- **Fine fuel** follows the air within an hour. Relative humidity, which the climate doesn't keep, is estimated as 50% + 30% × soil moisture, +15% on a wet day, ±20% through the day (driest at 15:00), within 10–100%: summer afternoons about 50–60% and nights 85–95% on moist ground, drier in droughts. Equilibrium moisture then follows Simard's (1968) equations, as used by the US fire-danger rating system. Fuel under trees is shaded: +5 points × tree cover. **Dew** (T-007): where the estimated humidity reaches 88–92% (surfaces are wet with dew at about 90%; Sentelhas et al. 2008), fine fuel under open sky gains up to 15 points, times (1 − tree cover), since a canopy keeps the ground beneath it from cooling enough; it burns off as the morning humidity falls. Rain on the cell today adds 6 points per mm (storm rain from the moment the storm starts). **Rain carried over** (T-007): from the end of the day it fell, that water shrinks by e every 16 hours (the Fine Fuel Moisture Code's two-thirds of a day; Van Wagner 1987), so soaked litter takes one to three drying days to carry fire again. The fire system keeps the map-wide wet-day amount and the last four storms (place, size, amount) as a small state part, `fire.wetting`.
- **Sticks**: equilibrium moisture at the day's mean humidity, plus 2 points, plus 3 points per mm of rain today.
- **Poles and trunks** respond over weeks, so they follow soil moisture alone: 8% + 25% × soil moisture.
- **Moisture of extinction**: fine fuel at 24% or wetter doesn't carry flame when the wind reaching the fire is 10 km/h or more, and at 20% or wetter in a lighter wind (Cheney et al. 1998 for grass; their moisture function has the two forms, Eq. 3.7 in Cruz et al. 2015; until T-007 only the strong-wind one was coded).

**Curing.** Green plants are wet and shade the dead fuel. A cell's greenness is warmth (0 at a daily mean of 5 °C, 1 at 13 °C) × wetness (0 at soil moisture 0.25, 1 at 0.55) × its total live plant cover (at most 1), × 0.6 during the dying-back season. Cured share = 1 − greenness, and the curing factor rises from 0 at 40% cured to 1 at 90% (after Cheney's curing function). So a moist summer meadow or a leafy wood doesn't burn; in a drought, in the cold, or in a dry autumn the same ground does.

**Rate of spread** (head fire; Cheney et al. 1998, natural grassland): with the wind at 10 m *U* in km/h, *R* = 0.054 + 0.269 *U* km/h below 5 km/h and 1.4 + 0.838 (*U* − 5)^0.844 above, times:
- **moisture**: exp(−0.108 *M*) up to *M* = 12%, then falling linearly to 0 at the moisture of extinction (0.684 − 0.0342 *M* below 10 km/h, 0.547 − 0.0228 *M* above);
- **curing** (above);
- **fuel**: 0 below 0.5 t/ha of litter, 1 above 2 t/ha;
- **trees**: under nut-tree cover *c* the wind reaching the fire is (1 − 0.75 *c*) of the open wind, and the compact leaf bed spreads (1 − 0.6 *c*) as fast;
- **slope**: up a slope *s* (rise over run) × (1 + 5.7 *s*), down × 1 / (1 + 5.7 |*s*|), so it doubles each 10° up and halves each 10° down (McArthur's rule of thumb), with *s* at most 0.6.
**Shape**: a fire spreading from a point grows as an ellipse with the ignition at its rear focus, so the rate at angle θ from the wind is head × (1 − *e*) / (1 − *e* cos θ), never below the no-wind rate (0.054 km/h × the same factors). The eccentricity comes from the length-to-breadth ratio *LB* = 1 + 8.729 (1 − e^(−0.030 *U*))^2.155 (Alexander 1985, as used in the Canadian Fire Behaviour Prediction System): about 1.5 at 10 km/h, 2.6 at 20, 5 at 40. Open grass at 20 km/h and 10% moisture runs about 3 km/h and backs into the wind at about 0.1 km/h.

**Spreading between cells: minimum travel time** (after Finney 2002). Each burning cell is an entry in the store `fires` (cell, minutes of flame left, minutes flaming so far, vigour, heat), and `fire.stage` marks it on the grid (1 flaming, 2 smouldering). A neighbour starts flaming exactly when the fire, travelling from a flaming cell at the rate toward that neighbour (using the neighbour's fuel, moisture and curing), reaches it; within each tick, arrivals are taken in time order, so a fast grass fire crosses many cells in ten minutes and a slow one none. Ties go to the lower cell, so the order is fixed. A diagonal step between two water cells is blocked: one-cell rivers are firebreaks. Each cell draws a **vigour** (0.7–1.3) when it starts flaming, which scales its rates, so edges come out irregular. (A first version rolled a chance per neighbour per sub-step; fronts then outran their own rate several times over, because a front of many cells takes the luckiest roll. See T-005.)

**Breaks in the fuel** (added in 1.12, the owner's yes of 2026-11-19, D-034). Two physical pieces real landscapes have and the first version lacked:
- **Damp ground** along streams, springs, rivers and around lakes, from the water table (§2.10, step 11; §2.11). Moist soil keeps plants green there (curing) and raises the humidity estimate (fuel moisture), so in the main fire season a fire meets strips it can't cross. Nothing in fire changes for this; it reads soil moisture as before.
- **Patchy fuel** within a cell, from its bare ground (§2.10, step 12). The litter lies on the share of the ground that isn't bare, so the fuel factor reads the load there (litter ÷ that share). A fire crosses a patchy cell only if its flames bridge the gaps: fuel patches of radius *r* = 0.5 m (an estimate) scattered over a share *c* of the ground cover, once grown by half the flames' reach *L* across bare ground, 1 − (1 − *c*)^((1 + *L*/2*r*)²) of it (overlapping discs); the fire crosses when that passes 0.676, the continuum percolation threshold for discs (Quintanilla, Torquato & Ziff 2000), and its rate is scaled by how far above it the reached share is, from 0 at the threshold to 1 when all is reached. The reach is half the flame length, *L* = 0.5 × 0.0775 *I*^0.46 m (Byram 1959), with *I* the fireline intensity of the fire travelling toward that cell (18,000 kJ/kg × load on the fuelled ground × the rate toward it). So a head fire driven by wind runs over rocky ground; its flanks and back, and any fire on a calm night, stop at it. Loam (3% bare) is almost unaffected; rock (30–90%) mostly stops all but head fires; thin soil (10–30%) slows backing fires.
- A diagonal step between two cells that can't carry flame now (as well as between two water cells) is blocked: it would slip through the corner of the break the two make together.

A cell flames until the fire has left it in every direction: 1.5 cell widths ÷ its slowest (backing) rate, from 10 minutes to 4 hours. Its fine fuel (all but 5%) and 40% of its sticks burn evenly over that time; the heat released is what burns × 18 MJ/kg (litter) or 16 (wood). If its fine fuel becomes too wet (a humid night, rain) or too green, flaming stops early and what is left can burn later.

**Smouldering.** After flaming, or when lightning strikes wood that is too green or wet to flame, a cell with at least 5 kg of wood smoulders: 15% of its sticks and 3% of its poles an hour when dry, less as the poles get wetter, none at 45% moisture. Embers also die by themselves at 6% an hour (half-life about 11 hours). A lightning holdover, smouldering at the base of the struck tree, dies by itself at 1.5% an hour (half-life about two days) until it flares or a front reaches it (T-007; real holdover times run from hours to several days, Moris et al. 2023). A storm puts it out with chance 1% per mm/h falling per tick (at most 20%); a wet day's rain with chance 10% per mm over the day (at most 95%), spread over the day's ticks. Once an hour a smouldering cell whose own fine fuel is dry and cured enough flares into flame with chance 0.3 × the moisture factor. This is how real lightning fires often start: as "holdovers" smouldering in a log until the litter around dries.

**Ignition:**
- **Lightning** (§2.11): a strike on dry land starts a fire with chance 0.03 × the wood present (full at 5 t/ha) × the dryness of the poles (1 at 15% moisture, 0 at 45%), or 0.03 × the readiness of the fine fuel (dry, cured and heavy enough), whichever way it catches. It flames if the fine fuel can carry flame, and otherwise smoulders in the wood (a holdover). In midsummer, with green plants, nearly every lightning start is a holdover that dies within a day or two.
- **Sparks** (`sparksAt(sim, x, y, sparks, heat, stream)`): the caller is whatever struck iron sulfide (`strikeObjects` reports the sparks, §2.15). Each spark catches the litter on the ground with chance 0.04 × its heat × tinder readiness (dry, cured, and at least 0.5 t/ha). A caught spark is a small flame at that point for a moment.
- **Friction** (`rubWood(sim, a, b, energy, precision, stream)`): rubbing two pieces of wood turns work into heat in the dust. If energy × precision² reaches 2,500 J × (1 + 8 × (stick moisture above 8%)) and the sticks hold no more than 22% water, an ember forms; it becomes a small flame with chance 0.5 × tinder readiness. Rubbing grinds off 1 g of dust per kJ. (Real hand-drill fire takes about a minute of hard work with dry wood.)
- **A small flame at a point** (a caught spark or ember) lights wood objects within 0.5 m (chance 0.03 m ÷ thickness × their dryness, at most 1) and the cell's litter with chance 0.3 × readiness. The fire system takes a lit cell up on its next run.

**Burning objects** (column `burnKw` on `objects`, 0 when not burning). A burning piece of wood loses radius at 0.25 mm a minute on its own, or 0.8 mm a minute when two or more other burning pieces lie within 0.5 m (a pile burns hotter), and is gone below a radius of 2 mm: a 2 cm stick lasts about 40 minutes alone, a 6 cm pole in a pile about 40 minutes. Its heat is the mass lost × 16 MJ/kg. A piece thicker than 2.5 cm burning alone goes out with chance 8% a tick (a lone log dies; a pile keeps going). Every tick an unburnt wood piece within 0.5 m of a burning one catches with chance 0.015 m ÷ thickness × its dryness, and wood lying or held in a flaming cell catches with chance 0.03 m ÷ thickness; so a stick held into a fire, or lying in a fire's path, becomes a burning stick that can be carried while it lasts. Rain puts burning pieces out with chance 2% per mm on the cell today per tick (at most 50%), or 50% under an active storm. A burning piece lying on the ground lights the cell's litter with chance 5% × readiness × heat ÷ 20 kW per tick. Hides in a flaming cell lose half their integrity. A burning stick carried by a body moves with it (Phase 3 keeps a held object's position current).

**What a flaming cell does to what's in it** (when it starts flaming), scaled by the fire's severity *s* = *I* / (*I* + 2,000 kW/m), where *I* is Byram's fireline intensity (18,000 kJ/kg × litter per m² × head rate): plant cover loses its top-kill share × *s* (grass 0.15, reed 0.15, greens 0.4, berry 0.5, nut 0.6, nightshade 0.5, tuber and bitter root 0.05); food above ground burns (grass seeds 90%, berries, nightshade and greens' leaves 80%, nuts 50%); food underground (roots, tubers, rhizomes) is untouched; grass forage loses 90% and browse 60% × *s*. The animals system reacts too (below).

**Light and heat** (`createFireProbe(sim).at(x, y, out)`): light, as a share of full sun, is 0.06 × (heat ÷ 20 kW) × (8 m ÷ distance)², summed over fires and capped at 1: a 20 kW fire lights things within 8 m as brightly as the full moon (§2.4), and about 40 m as brightly as starlight; a flaming cell (tens of MW) lights the land for kilometres. Radiant heat is 30% of the heat output spread over a sphere (about 7 W/m² at 8 m from 20 kW, 480 at 1 m), for bodies to read (Phase 2.2). Burning cells count from their centres; burning objects within 100 m and cells within 3 km.

**Animals** (§2.13): every animal keeps away from a fire of 1 MW or more (a burning cell); predators keep away from any fire. The distance kept is 25 m × (heat ÷ 20 kW)^¼ (25 m from a 20 kW fire, about 60 m from a smouldering log pile, about 150–250 m from a flaming cell, counted from the cell's edge). An animal inside that distance moves away (runs from a big fire, walks from a small one; in a random direction if it stands exactly at the fire's point, T-009); wolves won't chase, and cats won't strike at, prey standing inside it, and cats won't wait in cover inside it. In a flaming cell 3% of the hares die each tick, leaving meat; carcass meat loses 5% a tick and half its pathogen load (heat kills microbes, §2.14).

**What's stored** (part of the state hash and snapshots): the store `fires`, the layers `fire.stage` and `fire.lastBurnDay` (day number + 1 of the cell's last flaming, 0 if never), the objects' `burnKw` column, running counts (ignitions by cause, holdovers, cells ignited, flare-ups, objects that caught, embers), and the two wind components in the weather. Fuel moisture, curing and spread rates are computed.

**Which clock.** Ignition and spread follow the weather, on real days. Fuel builds up on the compressed year, like the plants it comes from. So a compressed year holds 48 real days of fire weather and a 48-day year's worth of fuel; burned area per real day is meant to be realistic, and the interval between fires on one spot, counted in compressed years, is about 7.6 times longer than in real years. That is the same choice the storms make (§2.11).

**The fire regime that results** (measured after T-005; a question for the ecology review, 1.10). In the default temperate climate fires are rare and mostly small: on a 26 km map over 30 compressed years, two fires of 18 cells and 3 cells; most lightning starts come in spring and early summer, when plants are green, and die as holdovers. On the full default map (hemmed in 0.75) none in 20 years. Large fires need a drought in the dying-back season: on an open plain with doubled year-to-year swings, one fire burned 27% of the land and a later one nearly all of it. Real lightning-fire regimes in humid temperate land have fire rotations of centuries, so rare is right; whether the drought fires are too big is for 1.10.

**Costs.** Nothing runs while nothing burns, apart from checking the tick's lightning strikes, so a quiet day costs nothing extra. A large fire costs up to about 30 ms per simulated day on the full map while it burns.

**Not in this version:** heat-treating or cracking stone in fire, cooking food (Phase 2: bodies eat), smoke, embers carried by the wind ahead of the front (spotting), crown fires, fire killing animal groups, ash fertilising regrowth, a water table that falls in droughts, plants that see bare ground, and clearing ground of fuel (needs bodies acting). Abrasion (rubbing grinding an edge) stays parked; only rubbing's friction heat is here.


**Fire regime: what the ecology review found, and what 1.11 must do.** The Phase 1 exit check (`experiments/P1-ecology-review/results.md`) found hemmed valleys inside the band (0–0.26% of land burned per compressed year) but open plains burning 1.0–3.6%, all-or-nothing: one fire year in 30–40 burns 50–100% of the plain. Pre-settlement northern mixed-grass prairie burned every 15–30 years at a spot, about 0.4–0.9% of land per compressed year, partly from people's fires, and its fires were mostly local to landscape-sized (tens to thousands of acres), smaller in summer thanks to green fuel and the rain that comes with lightning (`RESEARCH.md`, *Fire regimes*). Milestone 1.11:
- **Targets** (default climate): open country 0.4–0.9% of land per compressed year on average, and no compressed year above 25% of a world's land; hemmed valleys stay at or below 0.5%. Report fire sizes too (largest per run, and how many fires stay under 1 km²).
- **Diagnose before changing anything:** on open seeds 1–4 (256-cell maps for speed, then full size), log each fire: start day and season, the weather (wetness, soil moisture, rain during the fire), how many days it burned, area burned by day and by night, and how much came from flare-ups.
- **Levers to try, one at a time, each physical, each logged in `TUNING_LOG.md` before the change and re-measured:** (1) the rain that comes with lightning: a strike that lands in a storm's rain should wet the fuel it would light; (2) whether fires survive the night too easily: in humid grassland, dew puts most fires out overnight unless something keeps them going; (3) fuel continuity: sparse or grazed ground carries fire poorly (Cheney et al. 1998's "eaten-out" pastures), so the year's litter could scale with the share of its grass that wasn't eaten, linking grazers to fire as the patch-burn literature describes; (4) curing in humid pasture (T-005 round 6 kept 60%).
- **Then re-run the full preregistered check** (`experiments/P1-ecology-review/spec.json`, all 20 worlds, about 75 minutes on 2 cores) and add its results to `results.md`. Phase 1 exits only when all five criteria pass on that run.

**What 1.11 found (2026-11-19; T-007, D-033, `experiments/P1-fire-regime/results.md`).** Ignitions were never the problem; size is. Five physical corrections went in: dew on fine fuel; Cheney's light-wind moisture limit (fire stops at 20% fuel moisture in winds under 10 km/h, a bug); rain held in litter for about two-thirds of a day; storm rain heaviest at the core; lightning holdovers lasting about two days. Lever 3 (litter from uneaten grass) could not matter: grazers eat about 1% of the year's grass litter. After the corrections, hemmed valleys burn 0.21% of their land a compressed year with no year above 18% (on quarter-size maps), but on open country any fire that gets going still burns most of the map: a front of thousands of cells, each with smouldering wood, survives nights and light rain if one cell in a few hundred keeps an ember. Real fires are held to local and landscape sizes by breaks in the fuel; open country here has none but one-cell rivers. **Waiting on the owner** (STATUS, Q9): add sub-cell patchiness of fuel, or moist ground along streams (a water table), or both, as new mechanisms; or another way forward. The full check is re-run after that.

### 2.17 Animals and persons meet (Phase 3.3b) [provisional]
Written in 3.3b (2026-11-20, an [F] milestone run on Opus, unattended) before the code (D-052). Until now animals and agents passed through each other (§4.9.9). These are **world mechanisms**: how animals respond to a large body that walks on two legs, and what a blow does to an animal. Every rule is one an animal follows toward any large animal; nothing here reads a mind, and no agent knows any of it. Numbers are [estimates] unless a source is named; none was set after a run. Code: `src/sim/world/animals.ts` (the responses, the attacks, the door `strikeAnimal`, the part `animals.bites`), `src/sim/body/injury.ts` (bites dealt, a cause of death), `src/sim/mind/acts.ts` and `choice.ts` (strike on an animal).

**What an animal can tell about a person** (and nothing else): where the body is at the end of the last tick; its lean mass (size); its mobility (a limp, §3.10); whether it walked in its last tick (a column the acts keep, `movedTickM`; a body no act moves counts as moving); the tall cover around it (§2.13's `tallCoverOf`, the same rule that hides cats); whether a fire is near it (§2.16's distances); and whether another person of at least **20 kg lean mass** is within a distance (a body too small to fight does not count). Persons are bodies whose sex is set; a pipeline with no such body runs exactly as before (no extra draws, no other change), which a check against `main` confirms.

**1. Keeping away (flight distances).** Each tick, a group that notices a person within its distance leaves, from the nearest such person: a point the stated distance away from that person, in the direction away from it (a random direction when they stand at the same point, as T-009). Distances by day and by night (night: sunlight below 0.02, as for every animal), times 0.4 for a person that did not walk in its last tick, times (1 − 0.7 × tall cover ÷ 0.3, at least 0.3) for a person in tall cover (grass, even tall, hides only a person keeping still; one walking upright shows above it, so for it only reeds, bushes and trees count):

| kind | day | night | leaves | how |
|---|---|---|---|---|
| deer | 100 m | 40 m | 400 m | runs |
| aurochs | 50 m | 20 m | 200 m | walks; not for an hour after it was struck (it stands its ground, as against wolves) |
| wolves | 100 m | 50 m | 400 m | walk; only while fed (condition ≥ 0.7): a hungry pack does not give way |
| big cat | 50 m | 25 m | 300 m | walks; only while fed |

A group already running from something (FLEE) is left to run. Hares are a density layer and do not respond (they cannot be struck either; below). *Alibi:* prey keep their distance from any large animal coming toward them, and fed predators avoid large animals that could hurt them; neither needs anyone to have hunted them. *Source, as remembered:* ungulates flee approaching people at tens of metres to about two hundred (Stankowich 2008, a meta-analysis), farther in the open and when the person moves straight at them. Animals here never learn, so the distances do not grow where persons hunt (a known limit).

**2. Predators taking persons.** A hungry predator chooses its prey among what it already hunts and persons it can take at least risk:
- **Big cats** (at night, hungry, as before): the nearer of the nearest deer group and the nearest **lone person** (no other person of 20 kg lean or more within 50 m), within 3 km and not near a fire. A cat stalks to the tallest cover within striking range of its prey and waits (§2.13). Waiting, each tick it strikes the nearer of a deer group and a lone person within 200 m, not near a fire. The strike lands with the deer's chance: 0.35 from full tall cover, a quarter of that from open ground.
- **Wolves** (hungry, day or night): the nearer of the nearest deer group and the nearest lone person (no other of 20 kg lean or more within 100 m) who is **small (lean mass under 30 kg) or lame (mobility under 0.5)**, within 3 km and not near a fire; aurochs as before when neither. Within 300 m the pack runs the person down (a person cannot outrun it) and attacks, unless by then another person is within 100 m or a fire is near, when it gives up for an hour. *Source, as remembered:* predatory attacks by wolves on people are rare and nine in ten of their victims were children (Linnell et al. 2002).
- *Alibi:* predators take the prey they can bring down with the least risk to themselves: lone animals, small ones, lame ones; ambush hunters strike from cover at night. That is how they hunt deer here already (§2.13), and T1 names it as the physical reason company can pay; nothing in it rewards company for its own sake, and it reads only what a predator could see or smell.

**3. Bites and holds.** A landed attack wounds the person through `injure` (§3.10). It **holds** (a bite to the throat or neck) with chance min(0.9, *H* ÷ lean mass), *H* = 22 kg for a cat and 5 kg for each wolf in the pack: a hold is an open wound of 20 cm² bleeding 1,200 mL a minute, which kills by shock within minutes. Otherwise it **mauls**: a cat two bites of 25 cm² each bleeding 60 mL a minute, breaking the arm (0.7 of its use) with chance 0.15; wolves one bite each of 15 cm² bleeding 40 mL a minute, breaking a leg (0.7) with chance 0.1 a bite. All bites carry dirt 1 (an animal's mouth). Then the predator stands where the person was (it feeds there if the person died, §2.13) and rests an hour (its cooldown). A person **in jaws or under horns this tick does not walk** this tick (the acts read the part `animals.bites`). *Mechanics:* animals run before the mind and bodies, so they cannot reach the body door directly (the world does not import bodies); a landed attack is written to `animals.bites` (agent, wound, bleeding, dirt, leg, arm, the animal's kind), and `body.injury` deals each entry in the same tick, before anything else it does. Deaths by shock within 6 hours of an animal's wound count as **killed by an animal** (a new cause, `DeathCause.ANIMAL`); later deaths of infection count as infection. *Sources, as remembered:* most of the people lions attacked in Tanzania died (Packer et al. 2005); leopards' preferred prey weighs 10–40 kg (Hayward et al. 2006), so an adult person is at the top of what a cat this size holds.

**4. Struck animals.** The act strike (§4.9.3) may now take a deer, aurochs, wolf or big cat as its target, with an object held, through the door `strikeAnimal`. Each blow lands ½ *m v*² × strength joules (the act's blow, §4.9.3) times precision (the share landing where it hurts) times (1 + 3 × the object's edge); an animal is killed by **8 J per kg** of its body mass landed in all, kept per group as `hurt` (the most-hurt animal's share of that, 0 to 1), so **blows from several persons add up on the same animal**. Body masses: deer 90 kg, aurochs 700, wolf 40, big cat 60. At 1 an animal dies: its meat lies in the cell (its kind's edible kg, as any death), the group is one smaller, and `hurt` starts again from 0. `hurt` heals with a half-life of 5 days. Responses, after the blows of a tick:
- **deer**: one blow lands, then the group runs (1.5 km, as from wolves).
- **aurochs**: every blow lands; the group stands its ground for an hour, and the struck animal **gores** the striker with chance 0.4 a tick: a 60 cm² wound bleeding 200 mL a minute, dirt 0.5, breaking a leg (0.7) with chance 0.3.
- **wolves** and **big cats**: one blow lands; the struck animal bites back with chance 0.5 (a wolf's or a cat's mauling bite, as above), and the group runs (wolves 1.5 km) or walks off (a cat 300 m), giving up any hunt.
- Hares cannot be struck: they bolt before reach, and catching one needs throwing, snares or dogs, none built.
*Alibi:* a blow's energy wounds flesh whoever deals it; large prey defend themselves with horns; predators bite what hurts them, then leave. *Consequence, by arithmetic:* a lone novice (precision 0.5) with a 1 kg cobble lands about 16 J a blow, so a wolf takes about 20 such blows, a deer about 45 (it never stays for two), an aurochs about 350 (a lone striker is gored long before); ten strikers with sharp 1 kg stones (edge 0.8) land about 55 J a blow each and bring an aurochs down in about two ticks.

**5. Tallies** (`animals.counts`, appended): cats' strikes at persons and landed ones, wolves' attacks on persons, holds, bites dealt to persons (attacks and fighting back), blows landed on animals by persons, and animals killed by persons, by kind. Bites and gores are counted in `body.injuries` too (a new kind, `ANIMAL`).

**6. Calibration targets, written before the first run** (scripted persons in `tests/`):
- A person walking last tick makes deer leave from 100 m by day and 40 m at night; one standing still in full tall cover is not noticed beyond 12 m by day.
- A landed hold kills a Hadza-like adult by shock within the tick; a mauling does not kill a fed adult with water within the day.
- Landed cat attacks on lone adults kill about half the men (lean 44 kg) and two-thirds of the women (34 kg) outright; on persons under 25 kg lean, 0.9 (by construction of *H*; a sanity check against Packer et al. 2005).
- Wolves never attack a healthy lone adult; they attack a lone child or a lame adult when hungry and no deer is nearer.
- No predator strikes a person with another person of 20 kg lean or more within 50 m (cats) or 100 m (wolves), or near a fire.
- A struck deer takes one blow and runs; an aurochs gores a lone striker in about four ticks in ten; several strikers bring one down where one cannot.
- **No persons, no change:** after 20 days on a full-size map, animal positions, numbers, conditions and carcasses are identical to `main`'s.

**7. Not in this version.** Throwing, spears and traps (no projectiles; a held object's length adds no reach); animals learning where persons hunt; persons noticed by smell or by wind; hares and vultures responding to persons; predators defending a kill (a fed predator gives it up to a person, as leopards and wolves often do; lions often do not); wounded animals dying later or being slowed (a struck animal heals or dies on the spot); scavenging animals eating from a living body; aurochs charging unprovoked; dogs. A predator's attack is resolved within one tick: a person cannot fight it off once it lands, only make it give up by company, fire, or a blow struck before.

## 3. Bodies

### 3.1 Metabolism
As built in Phase 2.1: §3.8.
- Basal rate from body mass, sex, and age, using a standard equation (Schofield or Mifflin–St Jeor) [provisional].
- **Activity cost per action**, scaled by body mass, carried load, terrain slope, and gait, using MET-style multipliers (Compendium of Physical Activities). It doesn't have to be exact; it has to be consistent, so efficiency is something agents can learn.
- **Muscle is expensive:** more muscle raises strength *and* basal cost.
- Energy is stored as fat (with an upper limit) and used when intake falls short. Starvation follows depletion.
- The energy audit test (`GUARDRAILS.md` §1) checks every calorie is accounted for.

### 3.2 Hydration and temperature
As built in Phase 2.2: §3.9.
Water loss scales with heat, activity, and illness. Dehydration kills faster than starvation. Heat and cold change metabolic cost; shelter, fire, hides, and huddling near others reduce exposure.

### 3.3 Injury and healing
As built in Phase 2.3: §3.10.
- Types: lacerations (bleeding, infection risk from pathogens), fractures (reduced mobility for a long time), strains (from overexertion), bites.
- Healing takes time and calories. Immobile agents can't forage, so whether anyone brings them food matters (§7.3).
- Infection risk depends on pathogen exposure (§2.7).

### 3.4 Fitness, fatigue, and skill
As built in Phase 2.4: §3.11.
- **Fitness–fatigue model** (Banister): exertion adds to a slow-rising, slow-decaying *fitness* and a fast-rising, fast-decaying *fatigue*. Performance = base + fitness − fatigue.
- **Injury risk** rises when short-term load outruns long-term load (the acute-to-chronic workload idea from sports science) and when fatigue is high. Muscle tears from overexertion fall out of this.
- **Skills** (per action × object category) improve with practice on a power-law curve, raise success rate and energy efficiency, and decay slowly with disuse. Watching a skilled agent gives a partial boost (§5.6).

### 3.5 Aging and death
As built in Phase 2.5: §3.12.
Growth, maturity, senescence (rising hazard with age), and death from starvation, dehydration, exposure, predation, injury, infection, illness, old age, or violence. Death leaves a carcass (food for scavengers, pathogen source).

### 3.6 Reproduction
As built in Phase 2.6: §3.13.
- Two sexes. Mating requires **both** agents to select the mate action toward each other.
- Conception probability depends on energy balance (fertility drops in energy deficit) and age.
- **Gestation and lactation** carry real energy costs. Infants are fully dependent: they must be carried and fed. Children can forage partially and learn, but don't produce net calories until late in development (calibrated in §9).
- Expensive, slow-maturing children are the ecological reason pair bonds might pay (§7.4). Nothing in the code makes them happen.

### 3.7 Genetics
As built in Phase 2.7 (body dials only so far): §3.14.
- Each heritable dial has two alleles. The expressed value is their mean plus developmental noise. Recombination happens per dial, with Gaussian mutation.
- Separately, a set of **recessive deleterious loci** causes inbreeding depression when two copies match (§7.5).
- The genealogy is tracked for genetics and for the analysis layer. **Agents can't read it.**
- Dial list (each with an alibi at its definition in code): body size, basal efficiency, hiddenCauseBias, learning rate, exploration temperature, risk tolerance, curiosity weight, attachment strength, separation sensitivity, disclosure tendency, copying biases (success, attended-model, conformity), aggression threshold, co-reared mate aversion, signal coining propensity.

### 3.8 Metabolism (Phase 2.1)
What §3.1 became when it was built (D-039). `src/sim/body/metabolism.ts`, the system `body.metabolism`, which runs after the world systems; systems that make agents act (Phase 3 on) run before it, so it charges what the body did in the same tick.

**What a body holds, for energy**
- **Sex** (genome: 1 female, 2 male; 0 means no body) and **birth tick** (identity; founders are born before tick 0). Age in years is in compressed years (§1.1), like every age in the sim.
- **Lean mass** *L* and **fat** *F*, in kg. Body mass *W* = *L* + *F*.
- **Built lean mass** *L*₀, in kg: the lean mass the body has grown to. Set when the body forms; growth (2.5) and training (2.4) will move it.
- **Gut**: food eaten and not yet absorbed, in kcal; and since 4.4j (T-042) **chyme**, the part of it ground fine enough to pass on (a share of the gut, not a store of its own).
- **Energy**, the conserved stock (kcal) = gut + ρ_F *F* + ρ_L *L*, with ρ_F = 9,441 kcal/kg and ρ_L = 1,816 kcal/kg, the energy densities of fat and of lean-tissue change (39.5 and 7.6 MJ/kg; Hall 2008). Fat is not stored separately: it is what the stock leaves after the gut and the lean mass, so no part of the body can gain energy the stock didn't. Inflow: the body when it forms, then everything eaten. Outflow: heat.

**Each tick**
1. **Absorption** (since 4.4j, T-042, D-112; read at the source in `experiments/P4-gut-rates/results.md`). The gut's food passes into the tissues in **two first-order stages, each with a time constant of 40 minutes**: what is not yet ground is ground (it becomes chyme), and chyme passes on into the tissues, **at most 3 kcal a minute**. Solid meals wait 20–40 minutes while the stomach grinds them before any leaves (Siegel et al. 1988: "due to the processing of food into particles small enough to pass the pylorus"; Vasavid et al. 2014: 18.6 min, 0.5–39.1), then leave faster; a 267 kcal meal is half gone in 68.7 minutes (45.1–107.8) and all but 1% by 4 hours (Vasavid's 189 adults), and two equal stages of 40 minutes fit that curve (root-mean-square error about 0.04) and half-times of 150–600 kcal meals measured at 57–95 minutes. Healthy people pass between 1 and 4 kcal a minute (Brener et al. 1983 and others, via Marathe et al. 2017), and a 600 kcal meal's first half left at 3.2, so the most stays 3. *(Until 4.4j the gut passed anything under 3 kcal a minute within the tick [estimate], so a meal eaten slower than that never filled it, D-111.)* The stomach's bulk passes on with its energy (§4.9.2). A young body's gut runs at the adult's times and most (§3.13.2). Absorbing costs nothing separate: FAO's activity ratios below were set against 24-hour measurements that include the response to food (FAO/WHO/UNU 2004, ch. 2), so charging the thermic effect on top counted it twice (2.1 charged 10% of what was absorbed; T-014 removed it).
2. **Spending.** The basal rate *B* comes from the Schofield equations (FAO/WHO/UNU 2004, Table 5.2) by sex, age band (under 3, 3–10, 10–18, 18–30, 30–60, over 60) and *W*. The tick splits into time spent moving and the rest:
   - The rest costs *B* × the **physical activity ratio** (PAR, multiples of the basal rate) of the effort the body held: sleep 1.0; still, lying or sitting awake 1.4 (FAO "light leisure"); light, standing and handling light things 2.2; moderate, digging, gathering, collecting wood 4.1 (FAO's 4.1–4.4); heavy 6.0 [estimate: FAO names heavy work without a value]. Still is the effort of a tick nobody describes.
   - Time moving costs *B* × 1.4 for the body upright, plus the motion itself (Pandolf et al. 1977, with *W*_t = *W* + load): walking, below 2 m/s, η *W*_t 1.5 *v*² watts; running, at 2 m/s or more, 1 kcal per kg of *W*_t per km (the net cost of running). Climbing costs 0.35 η *W*_t *v G* watts with *G* in percent, which is 35 η J per kg per metre climbed (about 25% efficient work). Going down saves nothing [simplification: real walking down a gentle slope is a little cheaper]. η = 1.2, Pandolf's terrain factor for light brush, everywhere [simplification].
   - A load costs 2.0 *W*_t (load ÷ *W*)² watts for the whole tick (Pandolf's load term).
   - Check: walking at 1.25 m/s comes to about 3.1 × *B* in all, against FAO's 3.2 for "walking at varying paces".
   - **Adaptive thermogenesis** (side work, T-025, D-071). A starving body withholds a share *a* of its own basal rate (Schofield × its basal scale) in every tick, whatever it is doing; what work costs above basal, and the exertion §3.11 reads, are unchanged. *a* follows a target with a time constant of 6 days (Müller et al. 2015: significant within 3 days; the UNU's account of Keys et al. 1950: "complete by the end of three weeks"). The target is 0.15 × the larger of two ramps (the UNU: "the basal metabolic rate fell by 15%, when expressed on a fat-free basis"): **the deficit**, the tissues' energy balance averaged over a day, as a multiple of the basal rate, from 0 at a deficit of 0.5 × basal to 1 at 1.2 × (Müller et al.: 108 kcal a day at −50% of needs, about 6% of a resting rate assumed near 1,800 kcal, which the abstract does not give; Grande's and Keys's semistarvation, 1.1–1.3 × basal, the full 15%); and **the depletion**, 1 − (lean mass + lean tissue a wound took and still to be rebuilt, §3.10) ÷ built lean mass, from 0 to 1 at 0.15 (Keys's men still withheld 13.8% per kg of active tissue at day 168, a quarter of their mass lost; Dulloo & Jacquet 1998 tied it to how depleted the stores were). The deficit ramp answers within days; the depletion ramp keeps it while stores are low and lets it go as they refill, since lean mass returns to built along Forbes's curve. Columns `basalWithheld` and `netPerDay` (category `body`).
3. **Tissues.** Absorbed minus spent is split between fat and lean mass by **Forbes's rule**, dL/dF = C/F with C = 10.4 kg (Hall 2008, after Forbes): lean people lose more of a deficit from lean tissue, and gain more of a surplus there. The body moves along the curve L = C ln F + constant in both directions, so refeeding restores what a famine took, and fat can approach zero but never reach it. There is no hard ceiling on fat: a ceiling would have to throw energy away. Fat is bounded by how fast the gut absorbs (about 4,300 kcal a day at most) and by what a heavier body costs to carry.
4. **Starvation.** A body whose lean mass falls below two-thirds of its built lean mass dies of starvation [estimate; Leiter & Marliss 1982 found that death in fasting came as fat stores approached exhaustion, and with Forbes's rule a lean adult at that point has 1.5–3 kg of fat left and has lost about 40% of body mass]. The agent is removed and the death counted by cause (`body.deaths`); like every death, it leaves a carcass (§3.12).

**What tells the body what it did.** Five columns, written during the tick by whatever makes the agent act (Phase 3 on; fixtures in `tests/` until then) and cleared by metabolism after it charges them: effort, metres moved, seconds spent moving, metres climbed, load carried in kg. A sixth, the heat made by shivering, is written by `body.heat` (§3.9) and charged and cleared the same way; metabolism writes back the heat it made apart from shivering, for `body.heat` to use next tick. It also writes the tick's exertion, for `body.fitness` (§3.11). Doors: `formBody(sim, slot, …)`, right after `spawnAgent`, sets sex, age, lean mass and fat, and records the body as the first inflow; `ingest(sim, slot, kcal)` puts food in the gut, not yet ground. A live agent without a body stops the run with an error, so a forgotten `formBody` can't pass unnoticed.

**Calibration (scripted bodies in `tests/`, §9).** A Hadza-like day of sleep, sitting, digging and walking, with the travel distances of §9, spends within 15% of §9's ~2,600 kcal (men) and ~1,900 kcal (women). Since 2.8 (T-014): 2,541 and 1,962 kcal, and the test also reports each day as a PAL over Henry's BMR beside Pontzer et al.'s 2.26 and 1.78. A lean adult with water and no food dies in 30–80 days having lost 30–50% of body mass (days 43 and 57 for the Hadza-like man and woman before adaptive thermogenesis, 47 and 63 with it). Adaptive thermogenesis (T-025, targets written before the first run, all met on it): fasting, 0.040 withheld by day 3 and 0.144 by day 21 (targets above 0.02, and 0.12–0.18); eating half of what he spends, 0.048 at day 21 (0.03–0.09); starved to a quarter of his mass lost in 32 days and then fed what he spends for 21, 0.150 (0.12–0.18); refed until his fat is back (23 days), 0.039, and two weeks later 0.004 (under 0.02); fed bodies nothing. **Known shortfall:** Keys's absolute basal rate fell 36–39%; Schofield by mass falls about 15% for a quarter of mass lost (its intercept stands for organs, which here never shrink), so with 15% withheld the model's falls about 28%. The share was set to the per-tissue measure, not stretched to cover the equation.

**Not in this version.** The gain in muscular efficiency of weight-reduced bodies (from memory: Rosenbaum and Leibel), so work costs a starving body what it cost it fed; a mother's milk and fetus, which draw on her tissues outside metabolism's balance (her depletion ramp still sees them, and withholds at about what nursing women short of food measure; counting them in the deficit ramp changed nothing measurable, §3.13.4); terrain surface (sand, snow, brush all cost η = 1.2); savings walking downhill; stomach capacity (it needs the mass of food, which arrives with eating in Phase 3); injury and illness (§3.10), fitness and muscle (§3.11: training moves lean and built lean mass together, and *B* follows the mass), growth (§3.12: it moves lean and built lean mass together too, and scales Forbes's constant for a body short of its adult frame), pregnancy and lactation (2.6); the heritable `basalEfficiency` and body-size dials (2.7); carcasses (§3.12). The cost of heat and cold is §3.9's: metabolism charges the shivering it asks for.

### 3.9 Heat and water (Phase 2.2)
What §3.2 became when it was built (D-041). Two systems in `src/sim/body/`: `body.exposure` (`exposure.ts`) reads the world at each body's position, and `body.heat` (`heat.ts`) keeps the body's temperature and water. Both run after the world systems and before `body.metabolism`; systems that make agents act (Phase 3 on) go before `body.exposure`, so a body is exposed where it ended the tick's acts.

**What a body is in** (nine columns, written each tick by `body.exposure`, or by a fixture in `tests/`; columns nobody writes read 0, which is 0 °C, still, dry, dark air, so a forgotten exposure shows up as bodies dying of cold):
- **air temperature** at the cell's height (§2.11);
- **mean radiant temperature** from sky and ground: the air temperature, less 10 °C × the open share of the sky × how clear it is (1 on a dry day, 0.2 on a wet one) [estimate: a clear night sky radiates like a surface some 20 °C colder than the air, and a body sees about half sky, half ground];
- **relative humidity** near the ground, as fire estimates it from soil moisture, a wet day and the hour (§2.16);
- **wind at body height**: the 10 m wind (§2.11) × 0.65 [estimate: a logarithmic profile over short grass, roughness 3 cm, at about 1.2 m] × the share shelter lets through;
- **rain reaching the body**, mm per hour: a storm's rain now plus a wet day's rain spread over its 24 hours, × the share shelter lets through;
- **sunlight reaching the body**, W/m²: 800 × sunlight (§2.4) [estimate; the sun's seasonal height is not modelled] × 0.25 on a wet day (cloud) × the open share of the sky;
- **radiant heat from fires**, W/m² (`createFireProbe`, §2.16);
- **insulation of held hides**, clo: 0.8 clo per kg of hide the body holds (§2.15), at most 4 clo [estimate: about the warmest fur clothing measured];
- **skin against other bodies**: 12% of the skin for each other body within 0.5 m, counting at most three [estimate after Gilbert et al. 2010: huddling saves endotherms 6–53% of their heat]. A neighbour's skin is at about the body's own temperature, so the covered skin exchanges almost nothing. This is heat physics, like the heat of a fire; whether bodies come together is Phase 3–4's.

Shelter (`createShelterProbe`, §2.15) now returns the share of **sky** a spot hides in place of a share of "heat loss": what hides the sky keeps off both the sun and the cold of a clear night sky. That replaces §2.15's placeholder estimates with physics this section can use.

**What a body holds** (columns, beside §3.8's):
- **Core temperature** *T*, °C, starting at 37. One body temperature for the whole body (a one-node model), with heat capacity 3.47 kJ per kg per °C × body mass. Since side work 22 (§3.9.1) the body has a second node, a shell at mean skin temperature holding 0.36 of the mass; *T* is the core's.
- **Water**, the conserved stock, kg: total body water. It starts at 0.73 × lean mass (the hydration of fat-free mass; Wang et al. 1999) and that start is its first inflow. Inflow: drinking (`drink(sim, slot, kg)`, which the world has already given up) and the water made by burning fuel, 0.12 kg per 1,000 kcal spent [estimate: fat yields about 0.11 g per kcal, carbohydrate about 0.15]. Outflow: breath, skin, sweat and urine. The **water deficit** is 0.73 × lean mass − water: lean tissue lost to hunger releases its water as surplus, which the kidneys pass.
- Two columns shared with metabolism: the heat made last tick apart from shivering (W, written by metabolism), and the shivering asked for this tick (W, charged and cleared by metabolism, like the five columns of what the body did).
`body.heat` gives a body its temperature and water the first tick it sees it, so `formBody` stays the one door for a new body.

**Each tick** (heat flows in W; *A* is skin area, 0.11 × *W*^(2/3) m² [Meeh's form, fitted to DuBois's formula for adults of ordinary build]; *A*_e = *A* × (1 − skin against others)):
1. **Exchange with the air.** Convection *h*_c = 8.3 √*v* W/m²K (*v* the air speed past the body, wind and walking speed combined, at least 0.2 m/s), radiation *h*_r = 4.7. The operative temperature is the mean of air and radiant temperature weighted by *h*_c and *h*_r; absorbed sun and fire heat raise it further (the sol-air temperature): absorbed = 0.25 × *A* × (0.7 × sun + 0.95 × fire) [a quarter of the skin faces a source; skin absorbs 70% of sunlight and 95% of a fire's infrared]. The air layer resists heat by *R*_a = 1 / (*h*_c + *h*_r); hides by 0.155 m²K/W per clo, half of it lost when soaked (fully at 1 mm of rain an hour on the body) [estimate].
2. **Fixed losses.** Breath: 0.0014 *M* (34 − air) by warming and 0.0173 *M* (5.87 − *P*_a) by evaporation (*M* the heat made, *P*_a the air's vapour pressure in kPa, by Tetens's formula; ISO 7933). *M* is the whole metabolic rate, shivering included: the heat made apart from shivering plus the shivering asked for in the last tick (T-036, D-103; until then breath left shivering out, about 0.1 kg of water a day for a founder shivering 700–1,000 kcal a day). Skin diffusion: 1.7 W/m² per kPa × (5.32 − *P*_a) [Fanger's form, halved to give about 0.45 kg a day from an adult at 20 °C and 50% humidity, the skin's share of the clinical ~10 mL per kg per day of insensible loss]. Rain cools by warming the water that lands on a quarter of the skin to 34 °C.
3. **Regulation** (after Scholander's scheme). The body aims to return to 37 °C over half an hour: it wants to store *S* = heat capacity × (37 − *T*) / 1,800 s. Its tissue insulation can range from 0.03 m²K/W (blood vessels in the skin open) to 0.08 + 0.3 × fat share (closed; more fat insulates more) [estimates in the range of maximal tissue insulation, about 0.1–0.2]. Dry heat loss is *A*_e (*T* − operative) / (tissue + hides + air).
   - If even the most insulation loses more than the body makes, less *S*: it **shivers** to make up the difference, up to 2.5 × the basal rate [estimate: peak shivering is about 4.9 × resting (Eyolfson et al. 2001), held for hours at about 2–3 ×]. Metabolism charges it in the same tick.
   - If even the least insulation keeps more than *S*: it **sweats** to evaporate the difference, up to what the air can take (*E*_max, from *P*_sk = 5.6 kPa, the Lewis relation 16.5 K/kPa, and hides passing 38% of the vapour that air does; ISO 9920's default) and at most 1 kg of sweat an hour for 1.5 m² of skin, in proportion to skin area [estimate; acclimatised people reach 1–2; fixed at 1 kg for every body until 2.6, T-012]. Sweat that drips costs water without cooling: the share evaporated is 1 − *w*²/2, *w* the wetted share of skin (ISO 7933). Dehydration cuts the most it can sweat, by half at the fatal deficit [estimate].
   - Otherwise insulation alone holds the balance, at no cost.
   Whatever is left heats or cools the body.
4. **Water.** Breath and skin losses, sweat, and urine leave; urine is at least 0.5 kg a day for a body whose basal rate is 1,500 kcal a day, in proportion to its basal rate [estimate: the least that carries away the solutes made by burning food; a fixed 0.5 kg until 2.6 dried out newborns, T-012], and a surplus over 0.73 × lean mass passes within about an hour (at most 1 kg an hour).
5. **Death** (counted in `body.deaths` by cause, agent removed): **dehydration** when the deficit reaches 15% of body mass [estimate; Adolph 1947, as remembered: losses of 15–25% of body weight are fatal]; **hyperthermia** at a core temperature of 42 °C [estimate]; **hypothermia** at 26 °C [estimate: accidental hypothermia is usually fatal below 24–28 °C without rescue].

**Calibration targets, written before the first run** (scripted bodies in `tests/`):
- A naked adult lying still in still, shaded, half-humid air neither shivers nor sweats somewhere between 26 and 33 °C (the classic thermoneutral zone of nude people, about 28–32 °C).
- A naked adult sitting in still air at 5 °C for two hours spends 1.5–3.5 × the resting rate and loses less than 1.5 °C of core temperature (cold-air exposures of nude men).
- An adult resting in shade with no water, by the day's top shade temperature (FM 21-76's table after Adolph, remembered: 2 days at 49 °C, 3 at 43, 5 at 38, 7 at 32, 9 at 27, 10 at 21 °C or less; the 2006 manual's text could not be found to hold it, so this is unverified): dies of dehydration in 0.6–1.6 × 3 days at a top of 43 °C, and in 0.6–1.6 × 10 days at a top of 21 °C, with survival shortening as the heat rises. Dehydration always kills well before starvation (§3.8: 43–57 days).
- A Hadza-like day (§3.8's scripted day) in warm weather (air 20–32 °C, sun on the outing) turns over 2–6 kg of water [estimate; temperate sedentary adults about 2.5].
- Heavy work in hot, humid sun without water overheats a body within a day; the same work in shade at 20 °C does not.
- On a clear, calm night at 0 °C a naked sleeper shivers; a fire 1.5 m away, a hide, or two other bodies against it each cut the shivering.

**Read against measured losses** (side work 20, D-103, T-036, `experiments/P4-water-turnover/results.md`): skin diffusion, the least urine and sweat are in line with their sources (IOM 2005; ISO 7933), and so is breath since T-036. Founders lose 1.35–1.73 kg a day, 0.48–0.59 mL a kcal spent, about a third of measured turnover (1.4 ± 0.4 mL a kcal, Yamada et al. 2022), because they live in mild, humid air, move little and are seldom in the sun, and turnover counts water drunk beyond need; the same body on §3.8's forager day loses 0.64–0.66 mL a kcal in the founders' air and 0.94–1.13 in warmer air. **Faecal water** (0.1–0.2 L a day in fed adults, more with fibre) is not modelled.

**Read against measured cold** (side work 21, D-104, T-037, `experiments/P4-founder-spending/results.md`): the closed tissue insulation (0.121 m²K/W for §3.8's Hadza-like man, 0.143 for the woman) is in line with 0.124 measured for a man with 4 mm of subcutaneous fat, and the open value (0.03) with 0.031 (Kingma et al. 2014); radiation and still-air convection are 4% and 9% above de Dear et al. 1997's manikin. Asleep in a 2-clo bag at 4 °C, men spend 1.68–1.78 × basal against 1.50–1.55 measured in cold-acclimated men (Scholander et al. 1958): 8–19% over, about one night's heat debt (up to 78 kcal/m², Kreider & Iampietro 1959). In the first 1.5–2 hours of cold the body makes 30–80% more heat than measured people (Young et al. 1986: about 100–125 W/m² at 5 °C in a 1 m/s wind, the body 169–182), because a one-node body held at 37 °C cannot let its skin and shell cool and pay in stored heat. Kept: founders' 500–1,000 kcal a day of shivering is mostly what a naked body pays to lie in the open in nights of 16–22 °C operative temperature with a 1–2 m/s wind at the body.

#### 3.9.1 A shell that cools (side work 22, D-109, T-041)
Written before the code. A body mechanism (D-034). Until side work 22 the body was one node: it paid at once, by shivering, what a measured body pays partly from heat stored in its skin and limbs as they cool (side work 21).

**Two nodes.** The **core** holds 1 − *s* of the body's mass at *T*_c (the column it always had); the **shell** holds *s* = 0.36 at *T*_sh, the mean skin temperature (a new column, `shellC`). *s* is Burton's (1935) weighting of mean body temperature, 0.64 × rectal + 0.36 × mean skin (his best fit 0.7/0.3; any first coefficient from 0.6 to 0.75 fitted), so the heat the two nodes store, capacity × ((1 − *s*) Δ*T*_c + *s* Δ*T*_sh), is the calorimetric storage that weighting was made to give. One share for every body and every state of the skin's vessels [estimate: in Pierce's model the shell is smaller when the vessels are open (α); but of three splits tested in cycling at 24–40 °C, 0.66/0.34 described calorimetry best (*Am J Physiol* 2010, 299:R387), so the same share is kept in the heat]. The shell starts at 33.7 °C, the neutral mean skin temperature of Pierce's model (Doherty & Arens 1988); a newborn's too.

**The flows.** With *k* = *A*_e ÷ tissue insulation (§3.9's, 0.03 open to 0.08 + 0.3 × fat share closed, unchanged) and *k*_o = *A*_e ÷ (hides + air):
- core to shell: *k* (*T*_c − *T*_sh);
- shell to the surroundings: *k*_o (*T*_sh − operative), the dry loss of §3.9 now leaving from the skin.
- Breath, skin diffusion, rain and sweat stay charged to the core, as in the one-node body [simplification: only dry heat crosses the shell; evaporation from the skin does not cool the shell]. So once the shell has settled, *k*(*T*_c − *T*_sh) = *A*_e (*T*_c − operative) ÷ (tissue + hides + air), the one-node body's loss: **in steady conditions the cost is exactly the one-node body's**, and the shell changes only what a change of conditions costs (what it releases as it cools, what it takes back as it warms).

**Each tick**, the core's temperature held over the tick, the shell is solved exactly: *C*_sh d*T*_sh/d*t* = *k*(*T*_c − *T*_sh) − *k*_o(*T*_sh − operative), so *T*_eq = (*k T*_c + *k*_o operative) ÷ (*k* + *k*_o), τ = *C*_sh ÷ (*k* + *k*_o), the shell's mean over the tick *T*_eq + (*T*_sh − *T*_eq) φ with φ = (τ ÷ Δ*t*)(1 − e^(−Δ*t*/τ)), and its end *T*_eq + (*T*_sh − *T*_eq) e^(−Δ*t*/τ). The core's loss to the shell over the tick, *F*, is *k* × (*T*_c − the shell's mean).

**Regulation** is §3.9's, on the core, with *F* in place of the dry loss: the core wants to store *C*_c (target − *T*_c) ÷ 1,800 s, *C*_c its own heat capacity.
- With the vessels closed, if the core's spare heat less *F*_closed falls short of that, it **shivers** the difference (up to 2.5 × basal, as before). A shell still warm from milder air draws little from the core, so shivering starts low and rises as the skin cools, toward the one-node body's level, which it reaches as the shell settles (τ about half an hour for a naked adult in wind).
- Otherwise, opening the vessels (only if *F*_open > *F*_closed: a shell warmer than the core would bring heat in) and still keeping too much, it **sweats** the rest, as before.
- Otherwise the vessels are set between: the core stores what it wants, and the shell takes *F* = spare − want, solved exactly the same way with *F* fixed.
- Leaving the cold, a cooled shell draws more from the core through closed vessels (the after-drop), and the core pays for it as it pays for any loss: by shivering if its spare heat falls short. So the shell's stored heat is a debt: released in the cold, repaid on warming, by the surroundings, by heat the body made anyway, or by shivering.

**Not driven by skin temperature.** Measured two-node models drive shivering from skin and core signals together (Pierce: 19.4 (36.8 − *T*_c)(33.7 − *T*_sk) W/m²; Tikuisis & Giesbrecht 1999, fitted in cold water: [155.5(37 − *T*_c) + 47.0(33 − *T*_sk) − 1.57(33 − *T*_sk)²] ÷ √%fat W/m²). This body keeps §3.9's regulator on the core: its shivering already rises as the skin cools, because the core's flow to the shell does. A skin-driven law would let the core settle lower in the cold, which would change hypothermia, not only cost; that is a larger change than item 22's, named for a second look.

**Targets, written before the first run** (T-041; `experiments/P4-shell/cold.ts`, the cases of side work 21): naked, still, 90 minutes at 5 °C in a 1 m/s wind, 85–145 W/m² (measured about 100–125, Young et al. 1986); asleep 8 h in a 2-clo bag at 4 °C, the Hadza-like and 70 kg men 1.40–1.65 × basal (measured 1.50–1.55, Scholander et al. 1958); a cold night's cost changed by no more than about one heat debt (up to 78 kcal/m², Kreider & Iampietro 1959); every test of §3.9's targets passing unchanged.

**Ablation:** `heatSystem({ shell: false })` is the one-node body; the shell's column is then not declared and a run hashes as before side work 22.

**Measured** (`experiments/P4-shell/results.md`): in Young's conditions 141 W/m² for the 70 kg man and 137 for the woman (met), 154 for the Hadza-like man (6% over); in the bag 1.58 and 1.64 × basal for the men (met); a founder's open night 4% cheaper. Over a day whose warm half is below skin temperature the shell saves nothing: the debt is repaid in the morning. Founders shiver 3–5% less a day, mostly moved from evening to morning, and spend within 1% of before. Two of §3.9's tests changed (D-109): alone on a clear 0 °C night a naked sleeper reaches 26 °C after about 10.5 hours (12 before), so the test of what protections save compares 8 hours; and dehydration at a top of 21 °C now comes within 1% of 27 °C, so that check was loosened to 5% after the result. Because the core is 0.64 of the body's heat capacity, heat or cold beyond what sweat or shivering can match moves it faster: 6 of 800 founders over five years died of heat or cold, all at the margins (13–14% short of water at heavy work in 37 °C air; starved to 2.8 kg of fat, alone through a 5 °C night).

**Not in this version.** A shell that changes size with the skin's vessels; shivering driven by skin temperature; evaporation cooling the skin rather than the core; the wind at a lying body's height (every body takes the wind at 1.2 m); posture (curling up: 8–20% less radiating area, hardly less convective, side work 21; lying on cold ground); caves keeping the year's mean temperature inside; the sun's height by season; acclimatisation to heat or cold; wet hides staying wet after the rain stops; evaporation of rain from the skin; water in food (it arrives with food's mass in Phase 3); a gut for water (drinking enters the body at once); dehydration lightening the body for metabolism (§3.8 uses lean + fat; at the fatal deficit that is 15% off); illness raising water loss and fever, and burns from fire, are §3.10's; the stomach's limit on drinking.

#### 3.9.2 A young body's warmth, and contact between bodies of different size (4.4k, D-115, T-043)
Written before the code. A body calibration and a fix (D-034). Sources and quotes in `experiments/P4-infant-warmth/results.md`; targets in its `preregistration.md`.

**What was out of line.** §3.9's tissue insulation and most shivering were written for adults and applied to every body. Read against measured newborns: a naked baby over 3 kg has a total insulation of 0.201 °C·m²·h/kcal (0.173 m²K/W) at its peak, about 28% of it in the tissues (Hey, Katz & O'Connell 1970), and external insulation is about 2.7 times tissue insulation, three times more with the vessels open (Hey & Katz 1970): tissue about 0.046–0.048 m²K/W closed and 0.015 open, where §3.9 gave a 3.3 kg newborn with 14% fat 0.122 and 0.03. The most heat a baby over 2.5 kg and 2 days old makes in the cold is about 2½ times its minimum (Hey 1969), about 70 W/m² (Fransson et al. 2005), where §3.9 let it add 2.5 times its basal rate to its resting heat (3.5 times basal, 104–111 W/m²). So the model's naked newborn kept 37 °C in still air at 15 °C, and its lower critical temperature was 31 °C (measured about 34 °C on the day of birth, 32–33 within days; Hey & Katz 1970). The basal rate (48.9 kcal/kg/day; measured about 49) and the still air's insulation (0.119 m²K/W; measured about 0.125) are in line.

**1. A young body's tissue.** For a body under 18 (§3.13.2's young body), the open and closed tissue insulation of §3.9 are each × (mass ÷ 50 kg)^⅓, at most 1 [estimate from physics: heat leaves the core across a shell whose thickness grows with the body's linear size, mass^⅓; 50 kg is §3.13.2's young-body scale, not fitted]. A 3.3 kg newborn with 14% fat: 0.049 closed, 0.012 open. A child of 25 kg: 0.79 of an adult's. Adults unchanged.

**2. A young body's most heat against cold.** The most shivering (in this body, heat made against cold by any means: a newborn's is mostly non-shivering thermogenesis) is 1.5 × the basal rate at birth (Hey's 2½ times the minimum, less the minimum), rising in a line to §3.9's 2.5 at one year of body age [estimate: the sources measured the first weeks; how the most grows after them was not read]. The share of its most a body feels (§4.9.1) is a share of its own most.

**3. Contact between bodies of different size.** Two skins pressed together touch over one area. Each other body within 0.5 m covers 12% of the **smaller** of the two skins, counted as a share of this body's own skin; at most 3 × 12% of a body's skin in all. Two bodies of one size are as before. A carried 3.3 kg newborn still has 12% of its skin against its carrier; the carrier now has about 2% of hers against it (was 12%, about four-fifths of the newborn's whole skin). A man of 1.75 m² against a woman of 1.55 m²: 10.6% of his skin, 12% of hers.

**Kept: a held infant's covered share, 12%.** No source read states it. What was read gives floors: a naked baby lying on a mattress touches it with about 10% of its surface (Hey, Katz & O'Connell 1970), and the front of a neonate's trunk is about 14% of its skin (the trunk 28%, Delanaud et al. 2023). In skin-to-skin care covered skin and skin against the mother lose almost nothing (Karlsson 1996), as §3.9 assumes. Not shown out of line, so not changed; named in `RISKS.md`.

**Ablation:** none of its own; `main` before 4.4k is the comparison.

**Not in this version.** A young body's skin area on its own formula (Meeh's adult form gives a 3.3 kg newborn 0.244 m²; not read against infant formulas this run); a newborn's most lower on its first day (Hey's slope was half as steep at 4–12 hours); a held infant's posture, wraps or a carrier's hide over both; a carried body at its carrier's height and in its lee.

**Read again, and what covering would do** (side work 25, D-116, T-044, `experiments/P4-infant-cover/results.md`): no further source read states a held infant's covered share (a sling's wearer touches its abdomen and an arm; in skin-to-skin care the back is covered by a blanket), so 12% is kept. By script, only 72% of its skin against a carrier or a hide of about 2 kg (1.6 clo) keeps a 2.9 kg newborn's core at 35 °C through the founders' four measured nights; a fire at 1.5 m, an overhang, a cave alone or lying down do not. No hide ever comes into being in a run (§2.15).

### 3.10 Injury, healing and infection (Phase 2.3)
What §3.3 became when it was built (D-042). `src/sim/body/injury.ts`, the system `body.injury`, which runs after `body.exposure` and before `body.heat` and `body.metabolism`: it reads the fire's heat on each body and the tick's lightning strikes, keeps wounds, bleeding, broken bones, strains, burns and infections, and hands `body.heat` a fever and `body.metabolism` the heat that healing and fighting infection make. Every number below is an estimate unless a source is named (`RESEARCH.md`, *Bodies*).

**What a body holds** (columns beside §3.8–§3.9's; all start at 0, a whole and healthy body):
- **Bleeding**, mL a minute, and **circulating volume missing**, litres: blood lost and plasma leaked out of the vessels after burns, not yet refilled. Blood volume is 0.085 L per kg of lean mass (about 5 L for a 70 kg man).
- **Open wound**, cm²: cuts, bites' punctures, torn skin and full-thickness burns, summed. **Partial-thickness burns**, as a share of the skin.
- **Broken bones**: a leg and an arm, each the share of that limb's use lost, 0 to 1. **Strain**, the share of capacity for hard effort lost to torn muscle or tendon.
- **Lean tissue to rebuild**, kg: blood and tissue lost, which healing makes again.
- Two **infections**, each a course with three numbers: severity (0 to 1), the immune response against it, and the virulence of the strain that took hold. One is in wounds, one in the gut.
- Doses waiting to be resolved, in infectious units: into wounds and into the gut. The skin's accumulated heat dose in the current exposure to fire.
- Outputs for others: the **fever** (°C the body's set-point is raised), the **heat of healing** (W, charged by metabolism like shivering), and **mobility** and **arm use** (0 to 1), which Phase 3's acts will read as the share of walking and handling the body can still do.

**Doors** (whatever makes the injury calls them; nothing in a real run does yet except fire and lightning):
- `injure(sim, slot, injury)` with any of: open wound (cm²), bleeding it starts (mL a minute), dirt carried into it (0 for a clean edge, 1 for an animal's mouth or soil), a broken leg or arm (share of use lost), a strain (share lost). A bite is an open wound with dirt near 1, and may break bone; a fall may break bone and start internal bleeding. Phase 3 on (agents' acts, animals that attack bodies) decides what a blow or a bite does; strains from overexertion are 2.4's, from its load model.
- `exposeGut(sim, slot, dose)`, with `waterDose(kg, load)` = 1 unit per kg of water at a full bloom (§2.14), so a litre of fully bloomed lake water makes about two drinkers in three ill, and `meatDose(kg, load)` = 4 units per kg of meat at a full bloom. Phase 3's drinking and eating call them with the load where the water or meat came from; cooking will lower the meat's load.

**Each tick**
1. **Doses.** A body with no infection on a route catches one with probability 1 − e^(−dose). The course starts at severity 0.01 (wounds) or 0.03 (gut), and the strain's virulence *g* is drawn from a log-normal (median 0.5 a day, spread 0.5, in wounds; 0.9 and 0.3 in the gut). An open wound takes in a dose of 0.001 units per cm² per day while it is open (a quarter of that for partial burns), and `injure` adds 0.05 units per cm² × dirt.
2. **Fire.** Skin burns by thermal dose, (*q* − 1.7 kW/m²)^(4/3) × seconds, *q* the radiant heat from fire on the body (`body.exposure`) [after O'Sullivan & Jagger 2004, as remembered; below about 1.7 kW/m² skin carries the heat away indefinitely]. The dose accumulates while the body is in the heat and starts again once it is out. The skin facing the fire (a quarter; three quarters inside a flaming cell) burns partially from 250 units, all of it by 500, and through its full thickness from 1,000, all of it by 2,000. Each share newly burned pushes 2 mL per kg of body per percent of skin out of the vessels over the next hours (time constant 8 hours; half the Parkland formula's 4 mL, which is what replacing the loss takes).
3. **Lightning.** Each strike lands at a uniform point in its cell (drawn for every strike, whoever is near). A body within 10 m is struck by side flash or ground current: its heart stops with probability 0.5 × (2 m ÷ distance)², at most 0.5, and otherwise it takes superficial burns over 3% × the same factor of its skin. Averaged over the 10 m disc that kills about 8% of those struck, near the ~10% usually quoted (Cooper, as remembered).
4. **Blood.** Bleeding slows as it clots, with a time constant of 5 minutes, so a wound bleeding *r* mL a minute loses about 5 *r* mL in all [bleeding time 2–9 minutes]. Lost blood is lost lean tissue: lean mass, its energy (ρ_L, §3.8) and its water (0.73 kg per kg) leave as outflows, and the tissue joins what is to be rebuilt. Plasma leaked after burns stays in the body. The vessels refill from the body's water with a time constant of 12 hours [transcapillary refill takes a day or two], slowed in proportion to dehydration (none at §3.9's fatal deficit).
5. **Infection.** A wound infection follows *ds*/*dt* = *g s* − *m s*, spreading until the response overtakes it; a gut infection *ds*/*dt* = *g s* (1 − *s*) − *m s*, since the gut's lining is finite (T-010). Meanwhile the response grows, *dm*/*dt* = ρ × condition, with ρ = 0.1 a day in wounds and 0.3 in the gut; a course below 0.0001 that the response holds down is over, and the response then fades (half-life 30 days for wounds, 60 for the gut), so a recent illness protects against the next. *Condition* is 0.2 + 0.8 × nourishment, where nourishment rises from 0 at 1% body fat to 1 at 6% or more [estimate: malnourished bodies heal and fight infection slower]. The shape gives every infection a course: the strain grows until the response overtakes it, then dies away; a virulent strain in a poorly nourished body outruns it.
6. **Healing**, all slowed by *condition*: an open wound closes from its edges at 0.7 mm a day (as if round: *dA*/*dt* = −2 √(π*A*) × 0.07 cm), and much slower while infected (at a severity of 0.3 and above, a fifth of the rate); partial burns heal with a half-life of 7 days [superficial partial burns heal in 1–3 weeks]; a broken bone's loss halves every 14 days [adult long bones unite in 6–12 weeks]; a strain's every 7 days. Lean tissue is rebuilt at 1/20 of what is owed a day (scaled by nourishment, and only while fat lasts), which moves energy from fat to lean inside the stock and costs a fifth of the energy rebuilt as heat.
7. **Water.** Burned and open skin evaporates %burned × skin area (m²) mL an hour over intact skin's loss [the excess in the usual (25 + %burned) × area formula for burns]. Diarrhoea takes 10 kg a day × the gut's severity [about 1 L a day in a typical episode; a cholera-like purge at the top]. Both leave the water stock as outflows.
8. **Outputs.** Fever: 3 °C × *S* ÷ (*S* + 0.25), with *S* the wound infection's severity plus half the gut's (at most 1); `body.heat` regulates toward 37 °C + fever. Heat of healing, in multiples of the basal rate (Long et al. 1979's hypermetabolism of injury, as remembered: fractures 10–30%, sepsis 20–60%, burns 40–100%): 0.25 × the broken bones (at most 1), plus 2 × the share of skin burned or open (at most 1), plus 0.7 *S* ÷ (*S* + 0.15), all together at most 1.5, plus the cost of rebuilding. Mobility: (1 − 0.9 × leg) (1 − 0.5 × strain) (1 − 0.5 × circulating loss ÷ fatal loss) (1 − 0.5 × fever ÷ 3); arm use: 1 − 0.9 × arm.
9. **Death** (counted in `body.deaths`, agent removed): **shock** when the circulating volume missing reaches 40% of blood volume [ATLS class IV haemorrhage], from bleeding or burns (counted as **killed by an animal** instead when an animal wounded the body in the last 6 hours, §2.17); **infection** when a wound infection's severity reaches 1 (sepsis); **lightning** when the heart stops. A gut infection kills only through the water it takes, as dehydration (§3.9). A tally, `body.injuries`, counts injuries by kind: wounds dealt through `injure`, burns, bodies struck by lightning, wound infections and gut illnesses caught.

**Calibration targets, written before the first run** (scripted bodies in `tests/`):
- A small clean cut (2 cm², 20 mL a minute, dirt 0.05) on a fed adult with water closes within 3 weeks and kills no one; its lost blood is rebuilt within about two months.
- A wound bleeding 600 mL a minute kills a Hadza-like man by shock within the hour; one bleeding 100 mL a minute does not.
- Of wound infections in fed adults with water, 2–15% kill [the pre-antibiotic death rate of wound sepsis, an estimate]; in adults kept at about 3% body fat, at least twice as many. A wound infection the body clears lasts 1–4 weeks.
- A litre of water at a full bloom makes 50–80% of drinkers ill. A gut illness has diarrhoea above 0.3 kg a day for 2–10 days; with water to drink, fewer than 2% of fed adults die. Drunk again within a month of recovering, the same water makes fewer than a third as many ill.
- An infected body's core temperature at the height of its illness, in thermoneutral surroundings, rises at least 0.5 °C, and it spends more energy than an uninfected twin.
- A leg broken to 0.9 leaves mobility under 0.2 at first and above 0.85 after 8 weeks.
- Burns: with water to drink, burns over 10% of the skin don't kill by shock; burns over 40% do, within two days [before fluid resuscitation, burns over about a third of the skin were mostly fatal; an estimate]. Standing for a tick in a flaming cell burns.
- Lightning kills 3–20% of those it strikes within 10 m.

**Not in this version.** Who or what deals a blow or a bite (Phase 3 on); pain as a signal to the mind (Phase 3's perception reads the body's state); wound infection from the specific pathogen loads where the wound was dirtied (dirt is a number the caller gives); the gut's lost absorption in illness; infection spreading from body to body; cooling by evaporation from burns; lightning favouring tall things and missing bodies in rock shelters; permanent damage (a badly set bone, a lost eye); illness from crowding, and chronic illnesses. Strains from overexertion are §3.11's (2.4), dealt through `injure`; the tally counts them apart from wounds.

### 3.11 Fitness, fatigue, load injuries, muscle and skills (Phase 2.4)
What §3.4 became when it was built (D-043). Two files in `src/sim/body/`: `fitness.ts`, the system `body.fitness`, which runs last, after `body.metabolism`, and reads what the body did from a column metabolism writes; and `skills.ts`, a practice curve kept per act and kind of thing, which acts (Phase 3 on) write through a door and read back. Every number below is an estimate unless a source is named (`RESEARCH.md`, *Fitness, fatigue and skill*).

**Load.** Metabolism (§3.8) now also writes the tick's **exertion**: what the body spent on its activity (effort, standing upright while moving, the motion itself, the load), in multiples of the basal rate, leaving out the thermic effect of food, healing and shivering. A tick's **load** is (exertion − 2.2) × hours, nothing below 2.2: hours at one basal multiple above light standing work (the FAO ratio for standing and handling light things, §3.8). §3.8's scripted Hadza-like day comes to about 8.3 load-hours for both sexes (about 2.5 hours of walking, part of it loaded, and 2–3 hours of digging); **8 load-hours a day is the reference**, the scale on which the numbers below are set. It anchors the scale; it is not a target for anything agents do.

**What a body holds** (columns, category `body`):
- Three running averages of the daily load, each exponentially weighted: **fitness** over 42 days, **fatigue** over 7 days, **chronic load** over 28 days. 42 and 7 days are the usual constants of Banister's fitness–fatigue model (as used in training software); 7 and 28 days are the windows of the acute:chronic workload ratio (Gabbett 2016; the exponentially weighted form after Williams et al. 2017). Fatigue doubles as the acute load.
- **Trained muscle**, kg: lean mass added by the work the body does, on top of its frame. Built lean mass (§3.8) includes it.
- **Conditioned to**, load-hours a day: written by `formBody` from the body's spec (default 0), read once by `body.fitness` the first tick it sees the body, then cleared. A founder formed as an adult who has lived a forager's life comes with that life's fitness and muscle; a newborn comes with none. It sets the three averages to the given load and the trained muscle to its target there, without changing the body's lean mass.

**Each tick**
1. **Averages.** Each average *x* moves toward the tick's load expressed per day: *x* ← *x* e^(−Δt/τ) + (1 − e^(−Δt/τ)) × load × ticks a day.
2. **Performance** (Banister et al. 1975): *p* = *k*₁ τ₁ × fitness − *k*₂ τ₂ × fatigue, with *k*₁ = 1, *k*₂ = 2 [estimate: Banister's fits put fatigue's gain at about twice fitness's]. **Capacity**, the share of a conditioned forager's sustained work rate the body can hold now, is 1 + 0.2 × (*p* − *p*_ref) ÷ *p*_ref, with *p*_ref the steady performance at the reference load (28 × 8), kept between 0.5 and 1.3 [estimate: aerobic capacity of sedentary adults is roughly a fifth below that of active ones, and training raises it by about as much]. So a rested body that has never worked holds 0.8, one conditioned to the reference 1.0, one conditioned to twice the reference 1.2. A block of hard days lowers capacity for a while (fatigue rises fast); rest after it raises capacity above where it started (fatigue falls fast, fitness slowly): the taper. Capacity is computed when asked (`capacityOf`), for Phase 3's acts to read beside mobility (§3.10).
3. **Load injuries.** While the body works (load > 0), it strains a muscle or tendon with probability 1 − e^(−*h*₀ × load × *m*), with *h*₀ = 1.7 × 10⁻⁴ per load-hour [estimate: a body steadily at the reference load strains something about once in two years of real days] and *m* rising with the acute:chronic ratio *R* = fatigue ÷ the larger of chronic load and 1 load-hour a day: *m* = 1 + 4 (*R* − 1)² above *R* = 1, at most 8 [after Gabbett 2016 and Hulin et al., as remembered: ratios of 1.5 and above carried 2–4 times the injury risk of 0.8–1.3; here 2 at 1.5, 5 at 2]. The floor of 1 load-hour a day stands for the walking of ordinary life, so a body that has never worked is not infinitely fragile. High fatigue and short-term load outrunning long-term load are the same measure here, because fatigue is the 7-day load. The strain's severity, the share of capacity for hard effort lost, is 0.05 + 0.55 *u*², *u* uniform (mostly mild, now and then a tear); it is dealt through `injure` (§3.10), which heals it. Draws come from a run-wide stream of their own, `LOAD`.
4. **Muscle.** The trained muscle's target is 0.1 × frame × (1 − e^(−fatigue ÷ 8)), the frame being built lean mass less the trained muscle [estimate: steady work adds up to a tenth of a body's lean mass]. It follows the recent load (the 7-day average) because muscle protein balance answers loading within days. Muscle above the target is lost with a time constant of 20 days, moving energy from lean to fat inside the stock (no cost); muscle below it is built with a time constant of 120 days, scaled by nourishment (§3.10: 0 at 1% body fat, 1 at 6%), drawing on fat above 1% of body mass (0.5 kg before 2.6, §3.13) and paying a fifth of the energy built as heat, as healing does (§3.10). Lean mass and built lean mass move together, so the gap hunger has opened between them (§3.8) is untouched, and starvation's threshold follows the muscle. **Muscle is expensive** (§3.1) through what §3.8 already charges: the Schofield basal rate rises with body mass, about 11–15 kcal a day per kg in adults, near the ~13 of real skeletal muscle (Elia 1992, as remembered), and every kg costs its share of moving. The water a gain needs comes out of the body's water (§3.9's deficit), and a loss's water passes in urine.
5. **Strength** is computed when asked (`strengthOf`): (lean mass ÷ 50 kg)^(2/3) × (1 − 0.5 × strain) [strength follows muscle cross-section, mass to the two-thirds]. Phase 3's acts read it (striking, carrying, `take`'s contest of strength, §5.5).

**Skills** (`skills.ts`).
- **What is kept.** A practice total for each pair of an act and a kind of thing: the acts are four of §5.5's primitives that work on things — strike (hitting it, with or without a held object), manipulate (working it with a held object, striking or rubbing one against it), pick up (getting it: picking, pulling, digging out, lifting from the ground), consume (eating it, including getting the edible part out). The kinds are what agents perceive as categories (§4.1): the eight materials (§2.15), the eight plant species (§2.12), deer, aurochs, wolves, big cats, hares, carcasses, and other agents: 23, so 92 pairs. Phase 3 may change the list; it is a table, not a commitment.
- **Learned.** Skills are acquired during a life, so their columns are categorised `learned` (D-043): every body starts at zero, founders included, and the blank-slate guardrail checks it. They live in the nervous system and shape what the body does rather than what the mind knows, but `learned` is the stricter reading and §5.6 will make them partly transmissible. Practice in the tick a body was spawned is not counted, because no system may write learned content then (§1.5).
- **The practice curve.** Practice is counted in hours on the life clock: an hour of practice counts 365.25 ÷ (days in a compressed year) hours, so a compressed life holds as many practice hours as a real one and the share of life spent becoming skilled is kept (§1.1's preserved ratios; the same reason life history runs on the compressed year, D-024). Skill *s* = 1 − (1 + *P* ÷ 100 h)^(−0.5): the share of the gap between a novice and an expert that practice has closed, the gap shrinking as a practice curve (Newell & Rosenbloom 1981: exponents 0.2–0.6, as remembered). *s* is 0.29 after 100 hours, 0.5 after 300, 0.9 after about 10,000.
- **Disuse.** Practice is not lost while a skill is in use: only after a full compressed year without practice does it start to decay, halving every 5 compressed years of disuse after that [estimate: motor skills are retained for years]. An expert at 0.9 who stops keeps about 0.86 after 6 years and 0.63 after 21. Kept lazily: the total and the tick it was last practised, decayed when read, so idle skills cost nothing per tick.
- **What skill does.** `practice(sim, slot, act, kind, seconds)` adds practice; `skillLevel(sim, slot, act, kind)` reads *s*. Phase 3's acts set, per act, what a novice and an expert achieve per try and per second, and interpolate by *s* (`bySkill(novice, expert, s)`). Skill does not lower an act's metabolic rate: it raises what the act achieves per second and per try, which is where an expert's saving of energy comes from [estimate].
- Watching a skilled agent (§3.4's last clause, §5.6) is between agents and waits for the owner; it is not built.

**Calibration targets, written before the first run** (scripted bodies in `tests/`):
- A body conditioned to the forager's day and living it holds capacity within 0.02 of 1 for 60 days. An untrained body (conditioned to 0) starting the same days begins at 0.8 and closes half of the gap to 1 in 3–10 weeks [aerobic training gains come over weeks to a few months].
- Four weeks at twice the forager's load lower capacity at first; a week of rest after them leaves it higher than at the end of the block (Banister's taper).
- Bodies conditioned to the forager's day strain something 0.2–1 times a year of real days. Untrained bodies starting the forager's day strain at least twice as often in their first four weeks as conditioned ones, and at most eight times.
- A conditioned man (§3.8's Hadza-like man) lying still for 14 days, fed and watered, loses 0.5–2 kg of lean mass [bed-rest studies, as remembered: about 1 kg in two weeks]. An untrained man doing twice the forager's load for 12 weeks, fed, gains 0.5–2.5 kg of lean mass [resistance training adds about 1–2 kg in 12 weeks; heavy daily work, as remembered], and his basal rate rises with it.
- Skill: 0.29, 0.5 and 0.9 at 100, 300 and about 10,000 life-hours. Practising half an hour a real day from age 5, skill at 18 is 80–95% of skill at 33 (Koster et al. 2020: the average hunter has 89% of his peak skill at 18 and peaks at 33). An expert who stops keeps above 0.85 after 5 compressed years and above 0.6 after 20. Nothing is learned in the tick a body is spawned.
- Energy and water audits pass with all of it running.

**Not in this version.** A body's own fatigue within a day (hours of heavy work without rest wearing it down; only the 7-day average exists), and sleepiness, which is Phase 3's drive; injury risk falling as fitness rises other than through the ratio; strains of particular muscles or tendons; muscle that age or sex train differently (2.5–2.7); a heritable trainability; skills improved by watching (§5.6, between agents); skills that transfer between kinds of thing (striking flint teaching something about quartzite); senescence's loss of skill and strength (2.5, §3.12); fat charged by Schofield at the same rate as muscle (real adipose tissue costs about a third as much; for 2.8).

### 3.12 Growth, aging, death and carcasses (Phase 2.5)
What §3.5 became when it was built (D-045). Two files in `src/sim/body/`: `lifecourse.ts`, pure functions of age (the growth curve, the losses after the peak, the hazard of old age), and `aging.ts`, the system `body.aging`, which runs last, after `body.fitness`; and in `metabolism.ts`, beside the death tally, `deathDoor`, the one door every body's death goes through. Ages are compressed years (§1.1), like every life history; the physiology of each day stays in real days (D-024). Every number is an estimate unless a source is named (`RESEARCH.md`, *Growth, aging and death*).

**The frame.** A body's **frame** is its built lean mass less its trained muscle (§3.8, §3.11): the lean mass it has grown to. Each body gets an **adult frame**, kg, the frame it grows toward and ages from: `formBody` takes it from the spec (`adultFrameKg`; 2.6–2.7 will pass the newborn's, from its genes), and otherwise `body.aging` sets it the first tick it sees the body, as the frame then ÷ the curve's share at that age, so a body formed at any age is on its own curve. The **frame curve** is a share of the adult frame by age and sex, interpolated linearly between these points and flat beyond the last:

| age (years) | 0 | 1 | 2 | 5 | 10 | 13 | 15 | 18 | 20 | 22 | 35 | 50 | 65 | 80 | 100 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| female | 0.075 | 0.19 | 0.24 | 0.32 | 0.43 | 0.55 | 0.72 | 0.93 | 1 | 1 | 1 | 0.96 | 0.90 | 0.82 | 0.70 |
| male | 0.065 | 0.18 | 0.23 | 0.31 | 0.42 | 0.52 | 0.62 | 0.84 | 0.95 | 1 | 1 | 0.96 | 0.90 | 0.82 | 0.70 |

Growing: slow from weaning to puberty (about 1 kg of lean mass a year), 40–45% of adult size at 10 and a late spurt, as in the foragers Walker et al. (2006) measured (Hadza and Ju/'hoansi at 10 are "only about 40–45% of their adult size"; the spurt ends at 18–19.5 in girls, about 21.5 in boys). A newborn of 2.6–2.9 kg of lean mass sits at the first column for a Hadza-like adult (§3.8's 34 and 44 kg). Aging: lean mass held to 35, then lost at about 0.3% a year to 50 and about 0.5% a year after 65 [estimate, sarcopenia as remembered].

**Each tick** (`body.aging`):
1. **Growth**, while the body is younger than 25 [estimate: the last growth plates close in the mid-twenties]. If the frame is below the curve, it moves toward it with a time constant of 2 days [estimate; short enough that a fed child stays within about 5% of the curve in its first months, when it grows fastest, and within 1% after; the first version's 10 days left a fed one-year-old 13% behind, D-045], scaled by nourishment (§3.10: 0 at 1% body fat, 1 at 6%). The new frame is first claimed from lean tissue the body already holds above its built lean mass (a surplus already laid down, §3.8); the rest is built from fat, paying a fifth of the energy built as heat, as healing and muscle do (§3.10, §3.11), never taking fat below 1% of body mass. Lean mass and built lean mass move together. A child kept short of food grows less, catches up while it is still young enough, and stays small if the shortage lasts past 25.
2. **Shrinking**, from 25 on. If the frame is above the curve (from 35), it follows it down with a time constant of 20 days (§3.11's muscle loss), moving energy from lean to fat inside the stock, at no cost.
3. **Death by old age.** A hazard rising with age, μ(*x*) = *a* e^(*bx*), with *a* = 1.47 × 10⁻⁴ a year and *b* = 0.086 a year: the senescent (Gompertz) term of the Siler model Gurven & Kaplan (2007) fitted to the average of five forager populations (Table 2; the mortality rate doubles every 8.1 years). The first tick it sees a body (formed at age *x*₀), `body.aging` draws a unit exponential *E* from a run-wide stream of its own, `AGING`, and sets the age at which the body dies of old age, *x*_d = ln(e^(*bx*₀) + *bE*/*a*) ÷ *b*: exactly a per-tick hazard of μ, with one draw per body and nothing to compute per tick but a comparison. On its own the hazard kills 0.45% of bodies before 15 and gives a modal age at death of 74.
4. **Losses after the peak**, applied where they are read, not stored: **capacity** (§3.11) × 1 to age 30, falling linearly to 0.65 at 80 and 0.5 at 100 [estimate: aerobic capacity falls about 5–10% a decade after 30, less in active people]; **strength** × 1 to 40, to 0.72 at 80 and 0.58 at 100, on top of the frame's loss [estimate: with the frame's, about 0.63 of peak strength at 80; grip strength at 80 is about 55–70% of its peak, as remembered]; **skill** (§3.11) × 1 to 50, to 0.8 at 80 and 0.6 at 100 [estimate: slower perception and less fine control]. Koster et al. (2020) estimated that an average hunter keeps 89% of peak skill until 56 and about two-thirds at 80; their skill is fitted to returns, which already include strength and endurance, so it is the target for Phase 3's foraging returns by age (2.8), not for any one of these parts.

**Forbes's rule for a body not at its adult frame.** §3.8's constant *C* = 10.4 kg was fitted in adults. A body's *C* is now 10.4 kg × its frame ÷ its adult frame (at most 1) [assumption: the split between fat and lean scales with body size]. Without it a newborn, with half a kilogram of fat, would put about 80% of any surplus into lean tissue, and a well-fed child would carry lean mass far above its frame while its fat stayed near nothing. A grown body (frame = adult frame) keeps 10.4 exactly, so §3.8's calibration stands; an old body's frame has shrunk, and its *C* with it.

**Death and the carcass** (`deathDoor`, in `metabolism.ts`). Every system that kills a body calls one door, `dies(slot, cause)`, made in its `create` with `deathDoor(sim, name)`: it counts the death by cause in `body.deaths` and by age in `body.deathAges` (one-year bins from 0 to 120), leaves a carcass, and removes the agent. The carcass is half the body's mass as meat [estimate: the share of a large mammal's live mass that is muscle, fat and organs; deer here give 55 kg] in `animals.carcass`, in the cell where the body lay, fresh and clean, mixed by weight with any meat already there (§2.14). From there the world treats it like any other carcass: predators and vultures eat it, it rots faster in warmth, its pathogen load grows, it burns in a fire (§2.13–§2.16). `body.metabolism` declares the carcass layers, so a pipeline without animals still holds the meat. Causes in `body.deaths`: starvation, dehydration, hyperthermia, hypothermia, shock, infection, lightning, and now **old age**. Predation, falls and blows will die through the same door when Phase 3 brings what deals them.

**Calibration targets, written before the first run** (`tests/unit/aging.test.ts`; Gurven & Kaplan 2007, §9):
- Old age alone kills fewer than 1% of bodies before 15, so whatever kills children in Phase 3 sets survival to 15 (the target 50–70% cannot be judged until something does). Its modal age at death is 70–78.
- Old age together with Gurven & Kaplan's age-independent hazard (0.013 a year, standing in for the illness, accidents and predation Phase 3 brings) gives a modal adult age at death (deaths after 15) in the late 60s to 70s (65–78) and a life expectancy at 15 of 33–43 more years (theirs: 37.7).
- In the body pipeline, 400 fed 70-year-olds die of old age at the rate the hazard gives (62% within 10 years, within 5 points), each leaving its carcass where it lay.
- A newborn kept fed grows within 5% of its frame curve at 2, 5, 10, 15 and 20, and reaches its adult frame within 2% by 25; it holds 8–25% body fat as it grows. A newborn fed only what it spends grows less (frame at 25 below 90% of its adult frame) and does not starve.
- A fed adult from 35 to 80 keeps its frame on the curve (lean mass at 80 within 3% of 0.82 × at 35), does not starve of it, and has a lower basal rate; its strength at 80 is 55–75% of its strength at 35, its capacity 0.6–0.75 of it, and its skill at an unchanged practice 0.75–0.9 of it (above 0.95 at 56).
- Every way to die leaves a carcass of half the body's mass in its cell; the energy and water audits pass with all of it running.

**Not in this version.** The body's own adult size as a heritable dial (2.7: `adultFrameKg` is its door); pregnancy, birth, lactation, weaning and the cost a child is to anyone (2.6); maturity as fertility (2.6); immune maturation in infancy and its decline in age (infections here strike every age alike), and thermoregulation, sweat and blood volume that differ by age except through size; senescence that depends on the body's condition or history; menopause (2.6); the hazard's split between old age and the illness and frailty Phase 3's causes will add as bodies weaken (the full Gompertz term is counted as old age now, so once acts read capacity and strength, 2.8 must check that age-rising deaths are not counted twice); bones, hide and fat of a carcass as materials (§2.15); a carcass keeping the infection that killed the body; growth's cost when its tissue was laid down by a surplus (Forbes's split charges none, as for adults); injury's and muscle's fixed 0.5 kg floor of fat, which kept a newborn from rebuilding blood or muscle (2.6 made it 1% of body mass, §3.13); a body held at the edge of its fat (fed exactly what it spends, below about 1% fat) drifts slowly toward none through the explicit step of Forbes's split, without starving, since starvation is counted by lean mass (for 2.8).

### 3.13 Reproduction, pregnancy, birth, milk and infancy (Phase 2.6)

> *Q11 answered 2026-11-30 (D-082): infancy runs on a less compressed clock than the year; written in §3.13.1 (4.2a, D-086).*
What §3.6 became when it was built (D-046). `src/sim/body/reproduction.ts`, the system `body.reproduction`, which runs after `body.heat` and before `body.metabolism`, so what pregnancy and milk cost is charged in the same tick; the pure curves are in `lifecourse.ts`. **The clocks** (D-024, D-045): durations of the life course are compressed years (gestation 0.75 years, 36 days at the default 48-day year; the ages of fertility; the infant's digestion and walking), while everything that is daily physiology keeps real days (what pregnancy adds to the basal rate, milk made and its cost, how fast milk making answers suckling, the energy balance fertility reads). The fetus's tissue, like a child's (§3.12), has to be laid down in compressed time, so its daily cost is steep late in pregnancy (about 800 kcal a day in the last few days) while a whole pregnancy costs little next to a mother's fat (about 15,000 kcal). Lactation, a real-day cost lasting compressed years, is the large one, as in life (real pregnancy about 77,000 kcal against about 2 years of milk at 500–600 kcal a day; here about 15,000 against 60,000–80,000). Every number is an estimate unless a source is named (`RESEARCH.md`, *Reproduction*).

**Mating is a door.** `mate(sim, a, b)` is what Phase 4's acts call when two bodies have both chosen the mate act toward each other (§3.6, §5.5); nothing in 2.6 decides who mates or when. If the two bodies are of opposite sex and the female is not pregnant, she conceives with a chance per act of 0.08 [estimate: with acts every two days, a compressed cycle's chance (fecundability) of about 0.14 and a mean wait of about half a year, near the 0.15 and the seven months or so Bongaarts & Potter (1983) give for natural-fertility populations] × her age factor × her energy factor × her nourishment × his age factor. No menstrual cycle is kept: the chance per act is a cycle's average.
- **Her age** (share by age, linear between points): 0 to 15, 1 from 19 to 30, 0.86 at 35, 0.65 at 40, 0.3 at 44, 0.05 at 48, 0 from 50 [estimate: menarche at about 15–16 in foragers and a few years of anovulatory cycles; the decline after 30 is the shape of Coale & Trussell's natural-fertility schedule; menopause about 50; checked in T-022 against Steiner & Jukic 2016's fecundability by age (relative to 30–31: 0.83 at 34–35, 0.74 at 36–37, 0.68 at 38–39, 0.44 at 40–41, 0.34 at 42–44, against 0.88, 0.80, 0.71, 0.58, 0.35 here, each at the group's mean age over the value at 31), close but at 40–41]. **His age:** 0 to 13, 1 from 16 to 45, 0.6 at 70, 0.3 at 90 [estimate].
- **Her energy** (the metabolic-load model, Ellison; Valeggia & Ellison 2009: Toba mothers resumed ovarian function once their energy balance turned positive, whatever their suckling): her energy balance is the daily change in her tissues' energy (fat and lean; food still in the gut does not count; what she puts into a fetus or milk does), averaged over days with a time constant of 4 days (about a cycle of the compressed calendar). The factor is 1 at a balance of 0 or more, falling linearly to 0 at −150 kcal a day [estimate: between the weaker luteal function Ellison's recreational runners showed when losing about a kilogram a month, some 250 kcal a day, and the amenorrhoea of nursing mothers in negative balance]. **Nourishment** is §3.10's (0 at 1% fat, 1 at 6%).
- **Not fertile:** while pregnant, and for 0.1 years after a birth or a lost pregnancy [estimate: the first ovulation after a birth without nursing comes after about six weeks].
- At conception the fetus's sex is drawn (0.512 male), and so are whether the pregnancy will be lost and when (below). Its **adult frame** (§3.12) was, until 2.7 gave bodies genes, the mean of its parents' adult frames, the other sex's scaled by 44 ÷ 34 [placeholder]; it now comes from its own genes (§3.14).

**Pregnancy.** Each tick, at gestation share *g* (time since conception ÷ 0.75 years):
1. **The fetus** grows toward a mass of *m*(*g*) × its birth mass, with a fat share *f*(*g*). Birth mass is its lean mass at birth (the frame curve's share at age 0 × its adult frame, §3.12) ÷ (1 − 0.14). *m*(*g*), linear between: 0 at 0, 0.005 at 0.25, 0.04 at 0.4, 0.09 at 0.5, 0.19 at 0.6, 0.33 at 0.7, 0.53 at 0.8, 0.78 at 0.9, 1 at 1 [estimate: the usual fetal weights by week, 300 g at 20 weeks, 1.1 kg at 28, 2.6 kg at 36, 3.4 kg at 40]. *f*(*g*): 0 to 0.6, 0.03 at 0.7, 0.07 at 0.8, 0.11 at 0.9, 0.14 at 1 [estimate: a fetus lays down most of its fat in the last trimester; newborns are about 12–15% fat]. A newborn of a Hadza-like mother weighs 3.0 kg (girl) to 3.3 kg (boy). The fetus takes what it lacks of its curve each tick × the mother's nourishment, as energy (ρ_L × lean + ρ_F × fat, §3.8) and, when the pipeline keeps water, 0.73 kg of water per kg of lean (§3.9), both drawn from the mother. The energy comes out of her tissues by Forbes's rule (§3.8), as any deficit does. A starving mother's fetus falls behind its curve.
2. **The mother's basal rate** rises by a share of itself: 0 at conception, 0.05 at *g* = 1/3, 0.11 at 2/3, 0.24 at term [estimate: Butte & King 2005 report rises of about 5%, 11% and 24% by trimester in well-nourished women; this rise includes the fetus's own metabolism and the cost of building its tissue, so no separate cost is charged]. It is heat, written to a column `body.metabolism` charges and clears, as healing's is (§3.10).
3. **Carrying it.** The mother's mass for the cost of moving and loads (§3.8) includes 2.5 × the fetus's mass [estimate: of a gain of about 12 kg at term, about 8.5 kg is the fetus, placenta, fluid, the larger womb and blood; the fat she may gain is her own and already counted]. The added mass carries no energy or water of its own: it is a cost, not a stock.
4. **Loss.** A pregnancy is lost with a chance set at conception by the mother's age: 0.09 to 22, 0.11 at 27, 0.15 at 32, 0.25 at 37, 0.51 at 42, 0.75 from 45 [estimate: Nybo Andersen et al. 2000's recognized miscarriages by age, as remembered], at a gestation share drawn uniformly between 0.1 and 0.4. The fetus's energy and water leave (counted as an outflow of the fetus's stocks), and the mother is not fertile for 0.1 years.
5. **Birth** at *g* = 1. A fetus below 0.4 of its curve's birth mass is stillborn [estimate: below about 1.2–1.3 kg, a newborn without care rarely lives]; its tissue leaves as a loss does. Otherwise the newborn is formed with `spawnAgent` at the mother's position and `formBody` (its sex, age 0, the fetus's lean and fat, its adult frame), and takes the fetus's energy and water as its first inflows; its core starts at 37 °C. It records its mother's and father's ids (identity, for 2.7's genealogy and the analysis layer; minds never read them). **The mother bleeds** through `injure` (§3.10) when the pipeline keeps injury: a blood loss drawn log-normally with a median of 350 mL and σ = 0.45 [estimate, checked in T-022 against Sloan et al. 2010's review of measured loss: means of 149–548 mL across studies, 445 and 496 mL in two placebo arms, ≥500 mL in 4–51% and ≥1,000 mL in 0.5–17% of births without uterotonics; this distribution's mean is 387 mL, 21% over 500 mL and 1.0% over 1,000 mL, inside every range and below the placebo means, kept because a heavier one would kill more mothers than history records unless pregnancy's larger blood volume came with it; the pregnancy's larger blood volume is not modelled, so the fatal loss is §3.10's 40% of an unpregnant volume, about 1.2 L for a Hadza-like woman, and about 0.4% of births kill by bleeding]. **Lactation begins.**

**Milk.** A body that has given birth makes milk into a store (the breast) of at most 0.3 kg [estimate: storage capacity 0.1–0.6 kg, Daly et al. 1996, as remembered] at a rate *r* kg a day: *r* = the larger of 1.5 × the milk taken (removed by `nurse`) averaged over a day, and an onset of 0.3 kg a day × e^(−days since the birth ÷ 5), at most 1.5 kg a day [estimates: production follows removal, so a breast emptied often makes more and one left full makes less; it starts on its own after a birth and stops within a couple of weeks without suckling], × her nourishment. Milk is 0.67 kcal per g and 87.5% water (FAO/WHO/UNU 2004: 0.67 kcal/g; an energetic efficiency of 0.80, so 1.25 kcal of the mother's energy per kcal of milk, the rest heat). Its energy comes out of her tissues by Forbes's rule, its water out of her water. Milk is its own audited stock (kg). Once *r* has fallen below 0.01 kg a day (lactation over), milk left in the store is taken back into her body with a time constant of 2 days.

**Nursing is a door.** `nurse(sim, from, to, kg)` moves up to `kg` of milk from one body's store into another's gut (energy) and water: what Phase 3's acts call when one body suckles at another. Who nurses whom, how often, and when nursing stops (weaning) are not decided here; a body never nursed stops making milk.

**Infancy.** Two limits of a young body, pure functions of age in `lifecourse.ts`, applied where they are read:
- **Solid food.** A young body digests only a share of solid food (`ingest`, §3.8; the rest passes through and is never counted): 0 to 0.3 years, 0.5 at 1, 1 from 2 [estimate: complementary foods from about six months, most adult foods by about two years]. Milk (`nurse`) is always digested. So a newborn lives on milk or not at all.
- **Walking.** Mobility (§3.10) × 0 to 0.75 years, 0.2 at 1.25, 0.5 at 3, 0.8 at 6, 1 from 10 [estimate: first steps at about a year], read through `mobilityOf`. A newborn must be carried.
- **Eating** (since 4.4b, T-033). A young body eats and gathers solid food (a plant, a carcass's meat, a portion) at the share of solid food it digests, × the rates it had (§4.9.3, §5.9): none to 0.3 body years, all from 2 [estimate: complementary food from about six months, most adult foods by about two years]. A newborn cannot bite, chew or dig, so it takes no plant's poison by mouth either. Milk is not solid food.
- A newborn's heat (§3.9) follows from its size: a 3 kg body has much skin for its mass and little fat, and loses heat fast in cool air unless it is held (other bodies against its skin, §3.9) or wrapped. Nothing extra is coded.

**The floor of fat for rebuilding** (§3.10, §3.11) is now 1% of body mass instead of 0.5 kg, so a newborn (about 0.4 kg of fat) can rebuild blood and muscle; for a grown body it moves by less than 0.1 kg.

**Tallies:** `body.births`: conceptions, births, stillbirths, lost pregnancies; `body.birthAges`: births by the mother's age in years.

**Calibration targets, written before the first run** (`tests/unit/reproduction.test.ts`, scripted bodies in `tests/fixtures/`):
- A well-fed Hadza-like woman mated every two days conceives within 0.15–0.8 years; a girl of 12, a woman of 52, and a woman losing 400 kcal a day do not conceive in 300 acts.
- Pregnancy, fed: the newborn's mass is within 5% of 3.0 kg (girl) or 3.3 kg (boy); the mother's extra spending over the pregnancy (basal rise and fetus) is 10,000–20,000 kcal, at most 1,300 kcal on any one day; the energy and water audits pass at every step.
- A newborn nursed on demand and kept in mild surroundings grows within 10% of its frame curve at 0.5 and 1 years. Milk taken by an exclusively nursed infant averages 0.6–1.1 kg a day between 0.1 and 0.5 years, and the mother's cost of making it 500–900 kcal a day. Unnursed, a mother's milk making stops within 20 days of the birth, and a newborn given only solid food starves.
- Interbirth interval: a Hadza-like mother on a forager's day, eating 300 kcal a day more than she spends when neither pregnant nor nursing, mated every two days, with her child nursed on demand and given solid food for a share of its needs that rises from 0 at 0.5 years to all of it at 2.5: births 2.5–4.5 years apart (§9: ~3–4). The same mother fed what she spends, milk included, has them closer than 2.5 years apart; one fed 300 kcal a day less than she spends when not nursing, further than the first.
- Births per 1,000 at the age-specific chance: no births before 15 or after 50; lost pregnancies 8–20% of conceptions in women under 30.

**What the first runs showed** (`tests/unit/reproduction.test.ts`, D-046). Every target above was met: 40 fed women mated every two days waited 0.47 years on average; a fed pregnancy cost 13,000 kcal more than an unpregnant twin, 1,016 kcal on the worst day, and gave a newborn on its curve; 300 conceptions gave 26 lost (8.7%), no stillbirths, and one mother of 274 bled to death; an infant nursed alone took 0.94 kg of milk a day between 0.1 and 0.5 years, costing its mother 800 kcal a day, and grew within 4% of its curve; unnursed, milk stopped 17 days after the birth. Interbirth intervals for eight mothers over eight years: **3.14 years** on the forager schedule (2.5–4.2; all eight alive), 1.32 when fed for all they gave, 3.68 with no surplus, when **all eight mothers starved** within eight years (each child's milk drew on their fat; nothing in their bodies stopped them conceiving again at 7% fat, since only the energy balance and §3.10's nourishment gate fertility). Two corrections to §3.9 came first (T-012): the least urine and the most sweat had been fixed adult numbers, which dried newborns out.
- **The compressed year and infancy (an open question for the owner, Q11).** A newborn's first year of growth happens in 48 real days. At the same mass, a nursed infant here needs about 1.5 times a real infant's energy (about 730 kcal a day at 4 kg against about 470; 1,020 at 7 kg against about 600), almost all of it the cost of laying down tissue, so a nursing mother's peak cost is higher than a real one's. And a newborn's fat (about 4,000 kcal) lasts longer than the 0.3 compressed years before it digests solid food: given only solid food, a newborn here outlives that window and grows to about 80% of its curve by half a year, where a real one would die. Children are thus somewhat more expensive in infancy, and less strictly dependent on milk, than in life. Both come from compressing growth (D-045), not from 2.6. Before Phase 4 (§7.3, §7.4: help to mothers is one of the things whose payoff the analysis will look for) the owner should choose whether to accept this, grow infancy on a less compressed clock, or compress the year less. *He chose the second (D-082): §3.13.1. Measured again in 4.2a with the same script (`experiments/P4-infant-clock/energy.ts`): 1.31–1.47 times FAO/WHO/UNU 2004's requirement at the same mass through the first year, 3–4 individual SDs over it, the mother paying 900–990 kcal a day at the peak.*

**Not in this version.** A menstrual cycle and its phase; lactation's direct (suckling) suppression of ovulation apart from its energy cost; the fat a pregnant woman lays down for lactation (here a mother stores fat only if she eats more); milk supply falling in a new pregnancy; twins; premature birth; obstructed labour, puerperal infection and eclampsia (only bleeding kills at birth), and the larger blood volume of pregnancy; a male's fertility falling in hunger; infant immune maturation and colostrum; milk's composition changing with time; who nurses, carries or feeds a child (Phase 3–4); the newborn's adult frame from genes (2.7).

#### 3.13.1 Infancy's own clock (Phase 4.2a)

Written 2026-11-30 before the code ([F], done on Opus, unattended; the owner's answer to Q11, D-082; T-032, D-086). A body calibration of the calendar: no mechanism is added, nothing between agents changes, and no mind reads it.

**Why.** Compressing the year (§1.1) compresses growth: a newborn's first year of growth happens in 48 days, so its tissue is laid down 7.6 times as fast as in life, while its upkeep stays in real days (D-024). A nursed infant then takes 1.31–1.47 times what a real one needs at the same mass (the note above). What help to a mother is worth (§7.3, §7.4) would be inflated by the calendar. The owner chose to run infancy on a clock compressed less than the year (D-082).

**Body age.** Each body has a **body age**, in years, read from its age (compressed years since birth, as now) and the **infant clock's factor** *k* (body years a compressed year, 0 < *k* ≤ 1):
- from birth until the body age reaches **2.5 years** (weaning: about 2.5 years across nonindustrial societies, 29 ± 10 months in 113 populations, Sellen 2001; "around 2.5 years", Quinlan & Quinlan 2008, whose cross-cultural sample has hunter-gatherers weaning about six months later than others), the body age is *k* × the age, so infancy lasts 2.5 ÷ *k* compressed years;
- from there until the age of **13** (the start of the adolescent spurt in both frame curves, and a male's fecundity), the body age runs linearly from 2.5 to 13: childhood **catches up** with the calendar;
- from 13 on, the body age is the age.

So only infancy is stretched, as D-082 asks, and everything from 13 on happens at the compressed ages it always did ("everything else stays on the compressed year", `ROADMAP.md` 4.2a). Without the catch-up, a child would reach the end of infancy with the frame of a 2.5-year-old at a calendar age whose curve asks for more, and would grow the difference in days. The catch-up is the cost of keeping the rest of life where it was: from 2.5 to 13 a child grows faster per compressed year than before, by (13 − 2.5) ÷ (13 − 2.5 ÷ *k*). **Check, written now:** that growth must stay at or below the frame curves' own fastest growth, so no child grows faster than the compressed adolescents already do; with the curve's steepest childhood stretch (girls 10–13, 0.04 a year) this holds for *k* ≥ 0.31. *(Corrected while writing the tests, after the sweep: the fastest was written as girls 15–18, 0.07 of the adult frame a compressed year, giving k ≥ 0.36; the curve's fastest is girls 13–15, 0.085 a year, and boys' 15–18, 0.073. The catch-up's fastest at the factor picked is 0.048, under both, so nothing else changed.)* If the factor below fails it, the factor stands and the catch-up's growth is reported as faster than the curve's own. With *k* = 1 the body age is the age, exactly.

**What reads the body age:** the frame curve (growth's target, and a body's adult frame worked out from its frame the first time `body.aging` sees it, §3.12), the share of solid food digested (§3.13), the share of walking (§3.13), and Schofield's basal band (§3.8; its bands are by age, and an infant of body age 1 with a calendar age of 3 would otherwise get the 3–10 equation, half again higher at 8 kg). **What keeps the calendar age:** fertility and its onset, pregnancy loss, capacity, strength and skill by age (flat before 30), the hazard of old age, the age a recessive disorder kills at (§3.14), the death tally's age bins, and everything outside the body. A body formed at an age (`formBody`) is formed at that calendar age.

**The factor**, chosen from sources by a rule written before the sweep (T-032):
- **What real infants need:** FAO/WHO/UNU (2004), Table 3.2: daily energy requirement (TEE plus energy deposited in growth) of boys and girls month by month in the first year, at each month's median weight (boys 4.58–9.62 kg, girls 4.35–9.00 kg); TEE = −99.4 + 88.6 × kg kcal a day. **How much individuals differ:** the coefficient of variation of TEE per kg among individual infants is 13–17% (average 15%) from 3 to 24 months (Butte et al. 2000b, via FAO/WHO/UNU 2004 §3.1), so at a given mass one individual SD is about 15% of TEE.
- **The measurement:** D-046's scripted forager mothers (`tests/fixtures/rearing.ts`, the feeding schedule now read by the child's body age), six mothers on each of seeds 1–3, in mild surroundings; each child's daily intake (milk and solid food) by body month, compared with Table 3.2's requirement interpolated at its mass, for its sex, at the masses the table covers.
- **The rule:** "within what real infants measure" (`ROADMAP.md` 4.2a) is read as within two individual SDs of the requirement at that mass, the range about 95% of measured infants fall in. *k* is the **largest** factor, in steps of 0.05, at which every body month of the first body year inside the table's masses lies within ±2 SDs: within that band any factor meets the target, and the largest stretches infancy least, which costs the rest of the life course least (the owner named that cost, D-082). If no factor meets it, the one with the smallest worst month is taken and the failure reported. The factor is a constant of the body (`LIFECOURSE.infantClockFactor`), not a dial: no gene carries it.
- **Expected shape, written now:** the frame curve grows lean mass at an even rate through the first year, where real infants grow fastest in the first three months (much of it fat: 6.0–6.3 kcal per g gained at 0–3 months, 1.5–2.7 later, Table 3.1) and the script holds a child near 15% fat; so at any one factor the sim's infant will sit lower against the table early in the year than late. That shape is the frame curve's and the script's, not the clock's, and is reported, not fitted.

**An option, for null models and experiments:** `config.infancy.clockFactor` (kept only when given, as `climate.temperature`, §4.17) replaces the constant; 1 is the old clock, and reproduces `main` bit for bit.

**What 4.2a measures and reports** (`experiments/P4-infant-clock/`), against the old clock, none of it a target to tune (`ROADMAP.md` 4.2a, D-082):
1. How long infancy lasts in compressed years (to weaning, to first steps, to digesting all solid food), and the catch-up's fastest growth.
2. A mother's daily cost of nursing (the energy of the milk she makes ÷ 0.8), at its peak and over a lactation, against Butte & King's 749–807 g of milk a day exclusively nursed (§9).
3. D-046's scripted mothers re-run: interbirth intervals of eight mothers (longer runs, so there are enough intervals) on the forager schedule, fed for what they give, and with no surplus.
4. Births per woman over a compressed lifetime: scripted forager mothers from 15 to 50, fed and spared old age, against replacement for foragers (2.05 births ÷ the share of births that live to the mean age of childbearing; with survival to 15 of 0.57–0.60, §9, and adult deaths after it, about 4 births). Births per woman below replacement is a result, not a number to tune (D-082).

**Predictions, written before the first run:** infancy lasts several compressed years (2.5 ÷ *k*); a newborn given only solid food now dies before it can digest any (its fat lasts about two weeks; the window is 0.3 ÷ *k* compressed years); milk taken a day and the mother's cost fall toward Butte & King's range; interbirth intervals lengthen in compressed years, so births per woman fall; whether below replacement is not predicted.

**What the first runs showed** (`experiments/P4-infant-clock/results.md`, D-086). The sweep put every factor from 0.25 to 0.60 within ±2 SDs; the rule picked **0.60**, so infancy lasts 4.17 compressed years (2.5 before). A nursed infant now takes 1.08–1.27 times FAO's requirement at its mass in the first body year (+0.8 to +1.9 SDs), against 1.32–1.47 (+3.1 to +3.9) before; as written above, the excess rises through the year. Milk taken while exclusively nursed is 0.65–0.86 kg a day (Butte & King: 749–807 g), the mother paying 546–720 kcal a day and 862 at the peak (990 before). First steps come at 1.25 compressed years, all solid food at 3.33; the catch-up runs at 1.19 times the calendar and its fastest growth is 0.048 of the adult frame a year. A newborn given only solid food dies on day 23.9 of the 24 in which it digests none (predicted; its fat lasted longer than the two weeks guessed). **The costs:** D-046's forager mothers have their children 3.6–4.1 compressed years apart (3.1–3.2 before; §9: 3.4), and over a lifetime from 15 to 50 they bear 2.4–2.6 children against 3.5, below replacement (about 4) at both clocks, because the script feeds a mother nothing for her milk and every one of them starves in her twenties or early thirties; fed for all they give, mothers bear 16.25 at both clocks, since in this body fertility reads only the energy balance. What a woman bears is set by what she eats while nursing far more than by the clock; in real runs that is for acts to decide. Founders (18–35) are untouched: a founders' run has `main`'s state hash every day.

**Not in this version.** Reshaping the first year of the frame curve so growth is fastest early (the shape above); infant fat laid down by the body rather than by how it is fed; a clock for pregnancy (gestation stays 0.75 compressed years: its cost is small next to milk's, §3.13); weaning as a change in the body (it is a behaviour: who nurses whom, and when that stops, is decided by acts, §3.13); a clock for any other stage.

#### 3.13.2 A young body's gut on its own scale (side work 18) [provisional]

Written 2026-12-19 before the code (side work 18, [O], unattended, while Q22 waits; T-034, D-096). A body calibration, told to the owner without waiting (D-034): no mechanism is added, nothing between agents changes, and what a mind feels is still read from its own body (§4.7.4).

**Why.** Interoception read hunger's gut fill against an adult's full gut (1,080 kcal, six hours of §3.8's absorption) and an adult's stomach (2 kg) for every body, and suckling's room was the same 1,080 kcal; milk taken by suckling added energy and water but no bulk to the stomach (§5.15.1). A newborn of 3.1 kg suckling at 4 g a minute brings 2.7 kcal a minute, absorption takes 3, so its gut was empty at the end of every tick and its fill 0 however much it had just taken: it felt as hungry after a feed as before, and suckling stopped only at the act's 2 hours or a dry breast (§5.15.4).

**The scale.** A body's **gut volume share** *v* is **1 from 18 years of age**; under 18 it is the smaller of 1 and its mass (lean and fat) **÷ 50 kg**, the adult a poison's strength is already reckoned against (§4.9.2). Its **gut rate share** *r* is ***v*^0.75**. Then:
- the stomach holds at most **2 kg × *v*** and passed on **0.3 kg an hour × *r*** until 4.4j; since then a young body's stomach passes its bulk with its energy at the adult's times, as every body's does (§3.8, §4.9.2, T-042), and a 50 g feed at 2.5 kg is half gone in about 67 minutes (measured 47, 16–86);
- a **full gut** is **1,080 kcal × *r***: six hours of absorption at a rate on the body's own scale (§4.9.1);
- hunger's fill (§4.9.1), and the room at which eating a plant, meat or a portion and suckling stop (§4.9.3, §5.9.3, §5.15.1), read these;
- **milk taken by suckling is swallowed**: its mass goes into the stomach as eaten food's does, and suckling's room is the smaller of the stomach's and the full gut's (§5.15.1 item 3).
§3.8's absorption rate is unchanged. A body of 18 or more is exactly as before, so founders (18–35) are untouched.

**Sources** (read 2026-12-19; T-034 quotes them):
- *Volume in proportion to mass.* The median gastric volume of fasting children rises in proportion to body weight at every age from birth to 17, about 0.56 mL a kg (newborn 3.95 kg 2.21 mL; 6 months 7.90 kg 4.42 mL; 17 years 65 kg 36.4 mL: Table I of PMC5256604, AAPS J 2016;18(3):728–736). That is a resting volume, not what a stomach holds at a feed; what it says is that the stomach grows as the body does. The adult's 2 kg at 50 kg is 40 g a kg, and the largest feeds measured in exclusively breastfed infants of 1–6 months, 234 mL (Kent et al. 2006 and 2013, via Medela's summary), are about 30–40 mL a kg at those infants' masses.
- *Rates as mass raised to 0.75.* Physiological times lengthen as mass raised to 0.25, so flows go as mass raised to 0.75 [allometry, remembered, not read: Kleiber; Lindstedt & Calder 1981]. Checked against one measurement, not fitted: expressed breast milk half left the stomach in **47 minutes (16–86)** in newborns of 2.5 kg on average (Van Den Driessche et al. 1999, abstract); at 2.5 kg *r* = 0.106, and half of a feed of 20 g a kg (50 g; the mean measured feed, 106–126 mL at 1–3 months, is about that per kg) leaves in 47 minutes. Rates in proportion to mass were rejected before any run: at 3.1 kg the stomach would pass at most 0.45 kg a day, below what 4.2a's infants take (0.64) and below the least daily intake measured (478 mL).

**Checked** (`experiments/P4-young-gut/check.ts`; results in `results.md` there):
1. At 4.2a's infants' masses (3.1–10.2 kg), the most a day the stomach can pass is 0.90–2.18 kg, 1.4 to 7 times the milk those infants took (0.64–1.03 kg a day): a young body can always pass what it needs.
2. A young body lying against a breast that never runs dry, suckling through the real act to full whenever its stomach has emptied, for 3 days (seeds 11 and 12): **at 3.1 kg, 0.88–0.89 kg of milk a day in 6 feeds of 147 g**, within Kent's 478–1,356 mL a day, 4–13 feeds and 54–234 mL a feed, and §3.13's 0.6–1.1 kg; **at 5.6 kg, 1.39 kg a day in 4.7 feeds of 297 g, and at 8.0 kg, 1.88 kg in 4.0 feeds of 469 g**: the day at or above the most measured and the feeds above the largest. That is the most a body can take, not what it does take: how often it feeds is its own choice, which hunger drives, and hunger also reads the body's fat (§4.9.1); a breast makes at most 1.5 kg a day (§3.13). Reported, not tuned (Known risks).
3. Founders' runs hash as `main`'s every day for 48 days on seeds 12–18, and on seed 11 until day 36.96, the tick a newborn there first takes anything in (before that, a young body's empty stomach and gut read the same on either scale).

**Not in this version.** §3.8's absorption on the body's scale (until 4.4j a newborn absorbed any feed within its tick, so its fill was its stomach's; since then its gut runs at an adult's times and most, T-042); a newborn's first days, when its stomach holds about 20 mL and grows over a week (Bergman 2013, abstract); liquids leaving faster the fuller the stomach is (it passes at a steady rate); the step at 18 for a body under 50 kg (a girl of 42 kg's stomach grows by a fifth on her 18th birthday); a child's hand and eating rates by its size (T-033 scales them only by what it digests).

#### 3.13.3 A nursing mother's reserves and her fertility (side work 17): read and kept

Written 2026-12-19 (side work 17, [F] on Opus, unattended, while Q22 waits; T-035, D-097). Nothing in the body changed; this records why.

**The question.** Fertility reads energy balance (the metabolic-load model) and §3.10's nourishment gate (0 at 1% fat, 1 at 6%), so a mother in positive balance conceives at fat far below a living forager's, and D-046's scripted mothers all starve within a compressed lifetime (§3.13.1). Does ovulation depend on fat stores as well as balance?

**What was read** (T-035 quotes it): in natural populations a critical fat level has no support (Bronson 1998), and nursing Toba mothers' resumption was not predicted by BMI or static condition but by energy availability and its month-to-month change (Valeggia & Ellison 2004, 2009); Frisch & McArthur (1974) hold that a minimum of stored energy is needed, and leptin carries both fat stores and acute intake (Chou et al. 2011), but neither gives a level. Hadza women measure 12.4–27.7% fat (Pontzer et al. 2012). **So the body is kept:** no fat threshold is added without a number to set it by (T4).

**What scripted mothers show** (`experiments/P4-mother-reserves/`; `costs.ts lifetime` now reports fat at each conception): on D-046's forager script they conceive at 8.2–23.4% fat, half the time while still making milk. Fed a nursing mother's measured rise in intake as well (`milkFedShare`: Cambridge's 0.44 of milk's cost, Butte & King's 0.725), they bear 3.4–4.3 and 10.1–11.6 children and still run their fat down child by child, conceiving while nursing more often the better they are fed. Every regime short of feeding her everything she gives ends with most mothers dead before 50. In real runs, what a nursing mother eats is for her acts to decide.

**Not in this version** (Known risks): a fat-store term in fertility; a longer average of the balance than 4 days; a suckling term. (Energy sparing in lactation, named here, was read in §3.13.4: the body already makes it.)

#### 3.13.4 Energy sparing while nursing (side work 19): read and kept

Written 2026-12-23 (side work 19, [F] on Opus, unattended, while Q23 waits; T-038, D-105). Nothing in the body changed; this records why.

**The question.** §3.8's deficit ramp reads metabolism's own balance, which leaves out what milk and a fetus draw from a mother's tissues (§3.13), so it seemed a nursing mother would spend her full basal rate however much her milk drew on her fat. Do nursing women spend less, and does it answer milk's draw or only hunger?

**What was read** (T-038 and `experiments/P4-nursing-sparing/results.md` quote it): lactation itself does not lower the basal rate, the response to food or spending. Well-nourished women's basal rate in weeks 4–12 is 0.96–1.07 of the non-pregnant rate, "little evidence for energy conservation" (Butte & King 2005; FAO/WHO/UNU 2004 add nothing for sparing). Gambian mothers short of food measured about 420 kJ (100 kcal, some 8%) a day below their own pre-pregnancy basal rate, less when supplemented (Lawrence et al. 1986, through a UNU chapter citing Prentice), and a smaller response to food in the hungry season only (Frigerio et al. 1992); the sources put both down to the shortage. So sparing in lactation answers a deficit, of which a nursing woman's milk is part.

**What the body does** (`costs.ts lifetime`, D-046's mothers, every regime): the depletion ramp already sees milk's draw, since Forbes's rule takes part of it from lean mass. A first lactation at measured well-nourished intake withholds 0.0–2.4% of the basal rate on average in weeks 4–12 (at most 5%); mothers short of food 5%, then 12–14% in later lactations; fed mothers nothing. **Counting milk and fetal draws in the deficit ramp too** (fertility's balance, §3.13) was built as a probe and changed no birth or death in ten scripted lifetimes and the withheld share by at most 0.1 point, because a mother's whole balance passes the ramp's start (0.5 × basal) only where depletion already gives more. Kept out.

**Not in this version.** The hungry season's smaller response to food (the body has no separate thermic effect since T-014); less activity in the first weeks after a birth (behaviour, for acts).

### 3.14 Genetics (Phase 2.7)
What §3.7 became when it was built (D-047). `src/sim/body/genetics.ts`: the heritable dials, the door `formGenome` for founders, the two steps reproduction calls (`conceiveGenome` at conception, `bearGenome` at birth), the genealogy, and the system `body.genetics`, which runs last, after `body.aging`, and kills bodies of recessive disorders. Its draws come from a run-wide stream of its own, `GENETICS`, so adding it changed no other draw. Every number is an estimate unless a source is named (`RESEARCH.md`, *Genetics*).

**Which dials now (a decision, D-047).** The genome is built for a list of dials, and 2.7 puts on it only the body's dials, which have mechanisms to act on: **`frameScale`** (§3.7's body size) and **`basalScale`** (§3.7's basal efficiency). The mind's dials (learning rate, hiddenCauseBias, copying biases, attachment strength, co-reared mate aversion and the rest) join the list with the Phase 3–4 mechanisms that read them, each with its own alibi, and a dial that is a drive or a bias waits for the owner (`CLAUDE.md`). Adding a dial changes founders' draws after it, as any change of code does, but no draw of any other stream. `sex` stays where 2.6 draws it (a genome column, from `REPRODUCTION`).

**A dial on the genome.** Each body carries two alleles per dial, one from each parent (column `alleles`). The **expressed** value is their mean plus developmental noise (a normal draw, made once, at conception), clamped to the dial's range; it is a body column named after the dial. Neither copy dominates, so all genetic variance is additive.
- **Passing it on.** A gamete takes one of a parent's two alleles, each with chance ½, independently for each dial (dials are unlinked: they stand for genes spread over many chromosomes). Each allele passed on mutates with chance 0.01 [estimate], by a normal step whose spread is the dial's own (below), and is clamped to the dial's range. With these numbers the mutational variance is about 1% of the developmental variance a generation, the upper end of what has been measured for quantitative traits (about 0.1–1%, Lynch & Walsh, as remembered); a run lasts tens of generations, so variation comes mostly from the founders.
- **Founders** draw each allele uniformly from a founding range (`GUARDRAILS.md` T4: wide, at least as wide as the variation in living people, and centred on the dial's neutral value, never on a value chosen for an outcome).

| dial | what it does | range | neutral | founders' alleles | developmental noise (sd) | mutation step (sd) |
|---|---|---|---|---|---|---|
| `frameScale` | adult frame (§3.12) = 32 kg (female) or 41.4 kg (male) × the value: the frames of §3.8's Hadza-like adults (lean mass 34 and 44 kg) less the muscle a forager's working day keeps on them (§3.11, about 2.0 and 2.6 kg) | 0.5–1.5 | 1 | 0.75–1.25 | 0.04 | 0.05 |
| `basalScale` | the body's basal rate = the Schofield rate (§3.8) × the value | 0.7–1.3 | 1 | 0.85–1.15 | 0.04 | 0.03 |

With these, `frameScale` varies with a standard deviation of about 0.11 (adult lean mass varies by about 10–13% [estimate]) and a heritability of about 0.87; `basalScale` by about 0.073 (resting rates at the same mass, sex and age vary by about 7–8% [estimate]) with a heritability of about 0.7 (measured: about 0.4–0.5 [estimate]; the founders' range is the wider side of real variation, as T4 asks).
- **What `frameScale` does.** A fetus's adult frame is fixed at conception from its own expressed value and its sex. It sets the fetus's birth mass (§3.13) and the frame the body grows toward and ages from (§3.12). This replaces 2.6's placeholder (the mean of the parents' frames). In a pipeline without genetics, a fetus's adult frame is the value at 1 for its sex: no inheritance at all.
- **What `basalScale` does.** `body.metabolism` adds (value − 1) × the Schofield basal rate to what the body spends each tick. The body's heat (§3.9) is what it spends, so a lower rate saves food and makes less heat, which costs shivering in the cold; a higher rate does the reverse. The exertion that fitness reads (§3.11) stays in multiples of the Schofield rate, and so do the shares of the basal rate other systems read (pregnancy's rise, §3.13; fever, §3.10; the least urine, §3.9) [simplification].
- **A body formed with its own size keeps it.** Founders in Phase 3 will form their bodies from their genomes (lean mass from the expressed frame and the frame curve at their age). A scripted body in `tests/` formed with a given lean mass keeps that size; its genes only pass on, as if what it grew to had been its surroundings' doing.

**Recessive lethal loci (inbreeding depression, §7.5).** Each haplotype has 64 loci (two 32-bit words, column `loadLoci`: the mother's two words, then the father's). At each locus an allele is working (0) or broken (1). One broken copy does nothing; **two broken copies kill** the body. Loci 0–31 kill before birth: the pregnancy is lost at gestation share 0.1 + 0.8 × (*j* + ½)/32 for locus *j*, through §3.13's lost pregnancy. Loci 32–63 kill after birth, at age 10 × ((*j* − 32 + ½)/32)² years (from a few hours to 9.4 years, half before 2.4), as death by a **congenital disorder**, a new cause through §3.12's door. The earliest locus decides. [Estimates: half of recessive lethality before birth; recessive disorders that kill do so mostly in infancy and early childhood.]
- A gamete takes each locus from one of the parent's two haplotypes with chance ½, independently (unlinked loci), and gains new broken alleles at a Poisson rate of 64*u* a gamete, each at a uniformly drawn locus.
- **Founders** carry a broken allele at each locus with chance *q* = 0.017, the equilibrium of a large random-mating population in which every broken allele is a recessive lethal (*q* = √*u*), so *u* = *q*² = 2.89 × 10⁻⁴ a locus and about 0.0185 new lethal mutations a gamete. That is 1.09 **lethal equivalents a gamete**, half before birth and half after. A founder is a survivor: a draw with two broken copies at a locus that would already have killed it at its age is drawn again.
- **Why these numbers.** Children of first cousins (inbreeding coefficient *F* = 1/16) die before adulthood more often than children of unrelated parents by about 3.5% (Bittles & Black 2010, over many populations, as remembered); here the excess after birth is 1 − e^(−0.54/16) ≈ 3.3%. With *F* the chance of two broken copies at a locus is *Fq* + (1 − *F*)*q*², so the share of conceptions with two broken copies somewhere is about 1.8% for unrelated parents, 8.3% for first cousins and 25% for full siblings or a parent and child (*F* = 1/4).
- **The switch** `config.genetics.recessiveLoad` (default on) turns the load off: founders carry no broken alleles and none arise. It is §7.5's control.

**The genealogy** (`body.genealogy`, a state part): one record for every body given a genome, founders included: its id, mother's id, father's id (0 for founders), sex, birth tick, and the number of loci at which it carries two broken copies. Bodies never read it; the analysis layer does, through `readonly.ts`, and computes kinship and inbreeding coefficients from it (`src/analysis/genealogy.ts`). Records are never removed, so it outlives the dead.

**Each tick** (`body.genetics`): a live body without a genome stops the run with an error (call `formGenome` right after `formBody`), and a body that has reached the age of its recessive disorder dies of it through `deathDoor`, leaving a carcass.

**Calibration targets, written before the first run** (`tests/unit/genetics.test.ts`):
- 4,000 founders: broken alleles a haplotype 1.0–1.18 on average; expressed `frameScale` mean 0.99–1.01 and sd 0.09–0.13; `basalScale` mean 0.99–1.01 and sd 0.06–0.09.
- Passing on, over many families: each parental allele is passed on 48–52% of the time; 0.8–1.2% of alleles passed on are mutated; new lethal mutations 0.015–0.022 a gamete; the regression of a child's expressed `frameScale` on its parents' mean is 0.78–0.95.
- Conceptions with two broken copies at some locus: 1–3% for unrelated founders, 6–11% for first cousins, 20–31% for full siblings, about half of them before birth. With the switch off, none.
- In the body pipeline: a fetus with two broken copies at a locus that acts before birth is lost at that locus's share and counted as lost; a child with two broken copies at a locus that acts after birth dies of a congenital disorder at that locus's age, leaving a carcass; a newborn's adult frame is its sex's 32 or 41.4 kg × its expressed `frameScale`; a body with `basalScale` 0.9 spends 10% of its Schofield basal rate less at rest than its twin at 1 and makes less heat; the energy and water audits pass.
- The genealogy holds every founder and newborn with the right parents, and the analysis computes *F* = 0 for a child of unrelated founders, 1/4 for a child of full siblings and 1/16 for a child of first cousins.

**What the first runs showed** (`tests/unit/genetics.test.ts`, D-047). Every target above was met: 4,000 founders carried 1.095 broken alleles a haplotype, `frameScale` 0.9997 ± 0.110 and `basalScale` 0.999 ± 0.073; over 5,000 families the first copy was passed on 49.8% of the time, 1.01% of alleles passed on were mutated, 0.0175 new lethal mutations were seen a gamete (some fall where the parent already had one) and a child's `frameScale` regressed on its parents' mean with a slope of 0.875; two broken copies somewhere in 1.8% of children of unrelated founders, 8.1% of first cousins' and 23.5% of full siblings' (half of those acting before birth), none with the switch off; the genealogy gave *F* = 0, 1/16 and 1/4 exactly. In the body pipeline the pregnancy was lost at the locus's share, a newborn died of its disorder at 5.74 days as its locus says, leaving a carcass, and the audits and a snapshot held. One number was corrected after the first full test run (T-013): the frame at `frameScale` 1 had been the Hadza-like adults' whole lean mass (34 and 44 kg), which includes the muscle their working day keeps (§3.11), so children were built about 6% larger than their scripted parents and two of 2.6's eight forager mothers starved; it is now their frame, 32 and 41.4 kg, and 2.6's interbirth interval is back to 3.14 years with all eight alive.

**Not in this version.** Mind dials (Phase 3–4, above); linkage (loci and dials are unlinked); dominance and epistasis in dials; mildly deleterious alleles (every broken allele kills, so purging in small groups is faster than for real mild ones) and lethals that act in adults; sex chromosomes and anything sex-linked; mutation rates that rise with a father's age; genes that set when a body matures or ages; developmental noise that depends on the body's nourishment; a genetic part of disease resistance.

---

## 4. Minds

Small, structured learners. The *structure* of the mind is given, the way evolution gave it to us. The *content* is learned.

### 4.1 Perception
*Built in 3.2: §4.8.*
- Range depends on light, terrain, and vegetation. Night with no fire means very short range.
- Agents perceive entity *categories* (species, material type, terrain feature) and recognize *individual* agents they've met before (internal IDs, not names).
- Agents perceive what others are doing (action and target) when in range.
- No access to anything not perceived: no pathogen loads, no genealogy, no others' internal states.

### 4.2 Drives (closed list)
Homeostatic signals the agent tries to reduce. Adding to this list requires an alibi and owner approval (`GUARDRAILS.md` T3).

| Drive | Alibi |
|---|---|
| Hunger | energy balance |
| Thirst | water balance |
| Thermal discomfort | temperature regulation |
| Pain | avoid tissue damage |
| Fatigue / sleepiness | recovery |
| Fear | avoid predators and threats |
| Mating drive | reproduction (age- and energy-dependent) |
| Separation discomfort | infants who stay near caregivers survive, and caregivers who stay near infants raise them. Strength is the heritable `attachmentStrength` dial. |
| Curiosity | exploration finds resources. Information gain is rewarding, weighted by the `curiosity` dial. |

There is **no status drive, belonging drive, meaning drive, or conformity drive.**

### 4.3 Memory and world model
- **Episodic buffer:** recent events (what happened, where, when, who was present, what I did, how drives changed). Decays.
- **Semantic associations:** learned links between features (place, time of day, season, entity categories present, own recent actions, others' recent actions) and outcomes (drive changes, injuries, illness, food found). Updated by prediction error, with the `learningRate` dial.
- **Entity models:** for each entity type *and* each known individual, a model of how it responds to my actions ("when I approach X, X attacks"; "when I give to Y, Y later gives back"). The **same machinery** applies to every entity, including hidden-cause nodes (§4.4). That generality is what allows propitiation-like behavior to emerge without special code.
- **Per-individual ledger** (§5.4).

### 4.4 Hidden-cause inference
- When a **salient event** (injury, illness, death, food appearing or vanishing, lightning, drought) happens with **no perceived entity that explains it**, the agent may posit a **hidden-cause node**, with probability set by the `hiddenCauseBias` dial and the event's salience.
- If an existing hidden-cause node fits the context (similar place, time, preceding features), the agent reinforces that node instead of creating a new one.
- Hidden-cause nodes are ordinary entities in the world model. They gather associations (where and when they act, what precedes their effects), and agents model their "responses" with the same entity-model machinery (§4.3).
- **Ecological alibi:** real hidden causes exist (§2.7). Avoiding the spot where unseen harm happened before is genuinely protective.
- **Expected side effect, which is not coded:** the same machinery over-fires on lightning, drought, and random deaths. That's where superstition, and possibly gods, come from (§7.7).

### 4.5 Learning
- Action–outcome learning from own experience over contextual features. *Designed in 3.1 (§4.7): outcomes are predicted per (cue, act) and weighed by the drives of the moment, with eligibility traces for delays, rather than a temporal-difference cache of action values.*
- **Delays matter.** Associating a plant with illness hours later is hard. *(3.1: it is hard because credit over hours is hard, §4.7.7, with the trace's length a heritable dial; the earlier wording, "by design, because it makes social learning valuable", gave an outcome as the reason and is withdrawn.)*
- Learning from others (§5.6) and from signals (§6) feeds the same world model, weighted by credibility.

### 4.6 Action selection
Value of each available action = expected drive reduction over a short horizon (from the world model), minus expected energy cost and risk (weighted by `riskTolerance`). Choose by softmax with `explorationTemperature`. No scripted behavior trees for agents. *(Made concrete in §4.7.10: energy cost and risk enter through the predicted outcomes themselves.)*

### 4.7 The learning architecture (Phase 3.1) [provisional]

Written in 3.1 (2026-11-20, an [F] milestone done on Opus, D-034) before any mind code, and measured with a prototype at full size on a toy world (`bench/mind.ts`) and against what the real world and bodies now cost (`bench/budget.ts`). It makes §4.3–§4.6 concrete and changes them in three places, each said where it happens: learning is model-based (outcomes are predicted, then weighed by the drives of the moment) rather than a cache of action values (§4.7.6); fear is a prediction, not an outcome to predict (§4.7.4); energy cost and risk are not separate terms (§4.7.10). Phases 3.2–3.6 build it; numbers marked [provisional] are starting points that 3.4's tests and 3.7's checks may move, with a log entry.

**The one idea.** A mind learns *what happens when it does something to something, in some context*, as a change in each of its drives, and chooses by asking which act would leave its drives, as they are now, best off. The structure is given; every association is learned. Nothing in it names a kind of thing, a use, or a person.

#### 4.7.1 Why this shape
- **Devaluation.** A body that has just eaten should not seek food, without having to relearn anything. A cache of action values (model-free TD) learned while hungry keeps valuing food when full. Predicting *outcomes* and weighing them by the current drives (homeostatic reinforcement learning, Keramati & Gutkin 2014) gets this right for free, and it is what goal-directed behaviour in animals looks like (Dickinson's devaluation experiments). There is no habit system; §4.7.15.
- **Cheap and bounded.** Everything is a fixed-size table per agent, read a few dozen times a decision. The mind's cost does not grow with what it has learned.
- **One machinery for everything** (§4.3). Plants, animals, water, places, times of day, other individuals (Phase 4) and hidden-cause nodes (§4.4) are all *cues*, and the same table learns what follows acting on or near each. Propitiation-like behaviour (§7.7) can then appear without special code, or not.
- **Well-studied learning rules.** Rescorla–Wagner with a Kalman gain (Dayan, Kakade & Montague 2000; Gershman 2015) gives one-trial learning of novel things, blocking, latent inhibition (familiar things learn slowly), extinction and relearning, all from one rule, all measured in animals.

#### 4.7.2 The decision cycle: acts last
An agent does not choose every tick. It chooses an **act**, a primitive of §5.5 aimed at a target (or at nothing: rest, sleep, explore), and keeps doing it until it is **done** (the target is reached and used, the patch is empty, the drive it was reducing is gone, the sleep is over), **fails** (the target is gone or out of reach), is **interrupted**, or reaches a time limit. Only then does it learn from what happened and choose again. A target out of reach makes the act a walk to it first (§4.7.9).
- **Interrupts**, checked every tick at a few operations' cost: a rise in pain above a threshold this tick; a perceived cue whose learned prediction of pain is above a threshold coming within range (learned fear); a drive crossing into its top fifth. The thresholds are [provisional]. There is no innate startle to particular kinds of thing: fear of anything but pain itself is learned (T6). An innate response to looming or sudden noise would be a new mind mechanism, for the owner.
- **Sleep** is an act; a sleeping agent checks only hourly (§1.1), and on pain.
- **Why:** the budget (§4.7.12) allows a full decision every few ticks, not every tick; and acts that last are what a 10-minute tick means anyway.

#### 4.7.3 Cues: what a mind can attend to
A cue is a 32-bit id: a 4-bit kind and a 24-bit payload. A cue is a perception, never a label: the mind gets "a thing of perceived class 17", never "berry".
| Kind | Payload | Comes from |
|---|---|---|
| perceived class | plant species × visible state (bare, in leaf, bearing fruit or seed), animal species, carcass, material, water by look (flowing, standing), fire, rock shelter | perception, 3.2 |
| individual | an agent's id (ids are never reused) | recognition, 3.2; used from Phase 4 |
| place | a cell of a 400 m grid [provisional] | path integration: agents know where they are (§4.7.15) |
| light | dark, dim, bright, from the light level perceived (§2.4), not the clock | perception |
| day length | short, lengthening, long, shortening: the photoperiod a body's daily rhythm tracks | perception over days; ALIBI: seasonal food and cold exist without anyone |
| warmth | cold, mild, hot air, from the skin | interoception |
| hidden-cause node | the node's index in this agent's own list (§4.7.8) | inference, 3.5 |
| self | none: the cue of untargeted acts (rest, sleep, explore) | |
| touch | the class of a held thing, as sight would class it lying | touch, 3.7d (§4.16) |
| touch-on | a touch class with the class of the thing acted on | an act with something in hand, 3.7d (§4.16.3) |

At a choice, the **context** is the place, light, day-length and warmth cues, the hidden-cause nodes active here (at most two), and up to two **salient percepts** (the nearest moving animal, agent or fire), so an attack while eating is credited to what was there, not only to what was eaten.

#### 4.7.4 Outcomes: eight drive channels
Outcomes are changes in eight channels, each 0 to 1, read from the body by interoception (3.3): **hunger, thirst, cold, heat, pain, fatigue, mating, separation** (the last two unused until Phase 4). Each is scaled so 1 is the body's limit: hunger by fat and gut toward starvation (§3.8), thirst by the water deficit toward 15% of mass (§3.9), cold and heat by core temperature's distance from its set point toward the fatal range (fever moves the set point, so a rising fever feels cold), pain by wounds, burns, broken bones, strains and infection severity (§3.10: infection is tissue damage), fatigue by Banister's fatigue (§3.11) plus sleep pressure. The mapping is 3.3's to write in full; scaling by the body's own limits keeps it physiology, not a weighting anyone chose.
- **Fear is not a channel.** It is the predicted pain of what is here and what is near (§4.2's fear drive, computed, not stored). It drives the interrupt in §4.7.2 and is counted wherever predicted pain is.
- **Curiosity is not a channel.** It is a bonus for uncertainty (§4.7.10).
- **Energy cost** is not a separate term: it shows up as the hunger, thirst and fatigue an act was followed by.

#### 4.7.5 The association table (semantic memory)
Per agent, an open-addressed hash table of **512 slots** [provisional], each holding one association:
- **Key:** (cue, act kind), 32 bits. Act kind 0 means "whatever was done": the cue alone (Pavlovian; "here, at night, I get cold").
- **Now:** the predicted change in each channel during the act (8 numbers).
- **Later:** the predicted change in each channel in the hours after it (8 numbers, §4.7.7).
- **Uncertainty** of each (a variance for "now", one for "later"); **last used** (a tick).

About 80 bytes a slot, 40 KB an agent [provisional]. **Memory limit:** at three quarters full, a new association replaces the least recently used of 8 slots sampled at random (backward-shift deletion keeps the table exact). The prototype's agents held about 160 associations after 9 toy days. To keep places from filling it, a place's associations are created only when something salient happened there (§4.7.7) or it is in place memory (§4.7.9); otherwise they are only updated if they exist.

**Storage is store columns of category `learned`,** so a new agent's table is zero-filled by the kernel, hashed and saved like any column, and the blank-slate guardrail covers it with no new code. Values are kept as 32-bit floats (rounding is exact and identical on every engine).

#### 4.7.6 Learning now: Kalman–Rescorla–Wagner
When an act ends, the outcome *o* (the change in each channel from the act's start to its end) is compared with the prediction *p* = the sum of the "now" vectors of every key involved: (target, act), (each context cue, act) for light, day length and warmth, and (each context cue, 0) for all of them; hidden-cause nodes and salient percepts take both forms. The error δ = *o* − *p* is shared by Kalman gains: key *k* moves by *g_k* δ with *g_k* = *v_k* / (Σ *v* + *R*), and its variance shrinks to *v_k*(1 − *g_k*).
- **Novel things learn fast, familiar ones slowly**: a new key starts at the prior variance and takes most of a surprise (one-trial learning); an established one barely moves (latent inhibition), and an outcome already predicted teaches nothing new (blocking).
- **Salience by role** [provisional]: a target, a salient percept or a hidden-cause node starts at prior variance *V*₀ = 0.04 (sd 0.2 channel units); context cues at *V*₀/10, so the thing acted on, not the hour, takes the credit first. The toy prototype at *V*₀/4 credited too much to context: food was hardly told from non-food after 30 days.
- **Forgetting and relearning:** variance grows back by *Q* a tick unused (*Q* = 2 × 10⁻⁵ [provisional]: half the prior in about a compressed week for a target), so an association unused for long becomes plastic again, which lets seasonal and changed things be relearned. Values are not erased: forgetting is a return of plasticity, plus replacement when the table is full.
- **`learningRate`** (§4.3), a heritable dial, multiplies *V*₀ and *Q*: plasticity. It is survival-critical (at 0 nothing is learned), so founders start at viable values with wide spread, logged as a viability choice (§0.2). *R* = 0.01 is the outcome noise the rule assumes.

#### 4.7.7 Delays: the episodic buffer and eligibility
The **episodic buffer** (§4.3) holds an agent's last **24 acts** [provisional]: when each ended, its (target, act) key and its place key, the drives at its start, and a credit vector. It serves delayed learning now, hidden-cause matching (§4.7.8), and later recall for signals (Phase 5).
- At every act's end whose error is **salient** (summed over channels above 0.08 [provisional]), every remembered act in the window adds the error, times its **eligibility** *e* = 2^(−age / `traceHalfLife`), to its credit. When the act leaves the buffer, its key's "later" vector moves toward its credit by a Kalman gain from its own "later" variance. So a consistent cause keeps the association and a bystander loses it the next time nothing follows it, and a novel food eaten before an illness is blamed more than a familiar one (latent inhibition again).
- **Delayed harm is discounted** by its eligibility: a toxin felt 3.5 hours later is learned at 30% of its strength with a 2-hour half-life, 55% with 4 hours. Delays are hard here because credit assignment over hours is hard, not because a number was set to make them hard. *(This replaces §4.5's "by design, because it makes social learning valuable", which reads as a reason chosen for an outcome. Whether social learning pays is for Phase 4 to find.)*
- **`traceHalfLife`** is a heritable dial [provisional founders' range 0.25–4 hours, log-uniform]: a faculty's parameter, not a drive or bias (D-047). A longer trace learns slower consequences and more spurious ones. In the toy, half-lives of 2 and 4 hours cut eating of a delayed toxin from 14% to 3% of hungry meals and mean pain by half or more, but foraging was worse and early deaths more frequent than at 1 hour: the trade-off evolution would weigh, with no social content. ALIBI: delayed consequences (plant toxins, §2.7) exist in a world with no one else in it.
- **What this can't learn.** In the bodies of Phase 2 a gut infection is felt about a day or more after the water (§3.10's course from severity 0.03). Traces of hours give that almost nothing; only place-and-season hidden-cause nodes (§4.7.8), and later others (Phase 4), can carry it. That is a property of the world to report, not to fix.
- **Prepared learning is not included.** Real mammals tie gut illness to what they ate over hours, far more readily than to anything else (the Garcia effect). That is a bias in the mind, so it waits for the owner (Q12, `STATUS.md`). The buffer would carry it as a second, longer kernel for ingestion acts on the illness channels, as a heritable dial; without it, the single kernel above stands. *Answered 2026-11-20 (D-056): yes, on the owner's condition that it depend on hunger (starving agents are not picky); built in 3.6b as §4.13: a second kernel, `gutTraceHalfLife`, for consume acts on the part of the pain error the gut adds.*

#### 4.7.8 Hidden-cause nodes (frame for 3.5)
§4.4's "salient event with no perceived entity that explains it" becomes measurable: after the update of §4.7.6, what remains of the error (the part no involved key absorbed, because none was uncertain enough to) is the **unexplained** part. If it is salient, the agent posits a node with probability `hiddenCauseBias` × its size (at most 1), or strengthens an existing node whose signature fits.
- **Signature:** place, light, day length, and the act kinds of the last few acts in the buffer. A node is **active** when at least two of place, light and day length match now. Up to **16 nodes** an agent [provisional], weakest replaced.
- An active node is a context cue at full salience (§4.7.5): it takes credit for outcomes where it is active, gathers "now" and "later" associations with acts done while it is active, and enters every valuation there. That is the generic entity model of §4.3 applied to an unseen cause, with no other code.
- `hiddenCauseBias` could feed hoped-for outcomes (§7.7–§7.8), so founders' values are centred on its neutral value, 0, with wide spread (§0.2); 3.5 fixes the range. The Phase 3 exit check compares harm with and without it (`ROADMAP.md`).

#### 4.7.9 Place memory
Per agent, up to **64 places** [provisional]: a place cell, when it was last seen, the best value found there then, and up to 4 classes perceived there. When choosing, the three remembered places with the highest remembered value, not counting here, become "go there" candidates, valued by what their classes now predict (with the drives of now) plus the place's own Pavlovian association (§4.7.6), minus the trip. **The trip** is the agent's own learned cost of walking, from its (self, explore) association, scaled by distance. Fruit seasons are not remembered as such yet (§4.7.15).

#### 4.7.10 Choosing
**Candidates** (at most 48): each perceived thing (at most 12, nearest of each class first) with each act its physics allows (consume needs edible matter, water or meat; strike needs reach; pick up needs a loose object; approach and avoid apply to anything), the three remembered places, and rest, sleep and explore. Physics decides what can be done to a thing, never the mind's knowledge.

**Value** of a candidate: its predicted change μ in each channel is the context's Pavlovian prediction, plus the context's prediction for that act kind, plus the (target, act) "now" and "later" vectors, plus the trip. An untried act on an unknown thing therefore predicts what happens here anyway, and nothing more. Then, with *d* the drive levels now,

> V = Σ over channels of [ *d*² − clamp(*d* + μ, 0, 1)² ] − (1 − `riskTolerance`) × σ²_pain + `curiosity` × √*v*

- The first term is homeostatic reward with a quadratic drive cost: relief counts more the worse the drive, eating when full is worth nothing (the clamp), and any harm costs even when the agent feels fine (the square). The prototype first left out the Pavlovian part as "common to all acts"; under the clamp it is not, and agents drifted into exploring forever. It stays in.
- σ²_pain is the spread of pain outcomes the key has seen (a ninth number per slot, kept for pain only), so a rare large harm counts as more than its mean. `riskTolerance` is a heritable dial with neutral value 0 (variance counted exactly).
- *v* is the (target, act) uncertainty. `curiosity` (§4.2) is a heritable dial; survival-critical for blank slates (nothing is ever tried without it but by chance), so founders start viable and wide. 0.3 worked in the toy; at 1 the bonus outweighed every real outcome and agents only explored.
- **Choice:** softmax over candidates with `explorationTemperature` (a heritable dial; 0.01 in the toy), using `dmath.exp`.

#### 4.7.11 What Phases 4–5 will plug in (not built now)
- **Watching others** (§5.6): an observed act and its visible outcome (eating, being struck, falling ill) updates the observer's (target, act) association as if experienced, with gain scaled by the copying biases and the model's ledger entry. Same table, no new store. *(Side work 13: what "as if experienced" means when another's drives cannot be seen is the owner's, Q19, §5.11.7; the skill boost and the biases are built, §5.11. Since 4.4's rest (D-083): an injury seen to appear teaches pain on the act watched, and acts seen add a pull in choice, §5.14.)*
- **Individuals** are cues, so "what happens when I approach X" is an ordinary association (§4.3's entity models). The ledger (§5.4) stays its own structure.
- **Signals** (§6.5) decode into the same updates; coined tokens bind to cues and nodes (§6.2). *(Designed in 5.1, §6.8: a message's content is recalled from the episodic buffer, and decoded content enters lexicons and place memory, not the table's predictions, §6.8.7.)*
None of this is built or needed in Phase 3; each waits for its own milestone and, where it is a mechanism between agents, for the owner.

#### 4.7.12 Compute budget, measured
- **What is left.** `bench/budget.ts` (2026-11-20, cloud sandbox, Xeon 2.1 GHz): with 500 kept bodies on the full map, the world systems cost about 700–735 µs a tick (1.41–1.47 µs per agent at 500 agents) and the body systems 1.40–1.43 µs per agent per tick, exposure alone 0.81–0.86 (bodies in groups of 25 crowd its 200 m grid). That leaves **about 4.1 µs** of the 6.94 µs budget (§1.7), about 3.5 after the kernel's ~0.5 (D-016).
- **What the mind costs.** `bench/mind.ts` at 500 agents, tables at full size: about **2.3–2.9 µs per agent per tick at 0.415 decisions per agent per tick**, so about 6 µs a decision including the learning when the act ends; the toy world and a random stand-in policy cost 0.6 on top and are not counted. The prototype has no σ²_pain and its dials are constants; both add a few operations a decision. A stand-in for perception (a 7 × 7 window of 100 m cells, 16 layers each) costs about 2.9 µs a perception.
- **At the toy's pace it does not fit:** about 3.6–4 µs against 3.5. Three rules make it fit, and 3.2–3.4 must keep to them and measure again:
  1. **At most about 0.25 full decisions per awake agent per tick.** Acts last (§4.7.2): eating a patch until full or empty, walking to a target, resting. The toy's acts were mostly one or two ticks. Sleeping agents (a third of the day) check hourly.
  2. **Perceive the still world once per place and hour.** Plants, stone, wood and water change on daily or slower clocks; only animals, agents and fire need a fresh look each decision, through the spatial index.
  3. **One index for neighbours.** Perception's spatial index should also serve exposure's touching bodies, which now cost 0.8 µs a body in groups (`STATUS.md`, 2.2 benchmark).
  At 0.25 decisions per awake agent-tick that is roughly 1–1.2 µs for the mind and 0.5 for perception: about half of what is left. *(3.2 measured perception at 0.6–0.9 µs per agent-tick and made exposure 0.35 µs cheaper; §4.8.)*
- **Memory.** About 42 KB an agent (table 40, buffer 1.1, places 0.8, nodes 0.2): 21 MB at 500 agents, saved and hashed with the rest (a full-map world is already about 30 MB). If that proves too much, 256 slots halve it; the prototype's agents used under 200.

#### 4.7.13 The toy check (`bench/mind.ts --learn`)
300 agents, 30 days, a toy world of 32 × 32 places with 40 classes of thing: 10 that feed, 3 kinds of water, one that hurts at once, one that feeds and hurts 3.5 hours later, 25 that do nothing; a predator in one place in 20. Shares of what agents ate when they began eating hungry (hunger ≥ 0.3), first 3 days → last 5:
| Policy | Food | Delayed toxin | Nothing | Immediate harm | Deaths, last 5 days | Mean pain |
|---|---|---|---|---|---|---|
| random stand-in | 19 → 14% | 2.2 → 1.4% | 67 → 70% | 2.1 → 1.9% | 36 | 0.28 |
| learner, no delayed credit | 29 → 42% | 4.6 → 13.9% | 55 → 34% | 1.6 → 0.3% | 14 | 0.15 |
| learner, trace 1 h | 22 → 45% | 3.2 → 8.1% | 64 → 31% | 1.3 → 0.2% | 4 | 0.14 |
| learner, trace 2 h | 18 → 32% | 2.2 → 2.9% | 70 → 50% | 0.7 → 0.3% | 9 | 0.09 |
| learner, trace 4 h | 17 → 21% | 1.7 → 3.4% | 74 → 65% | 0.9 → 0.2% | 14 | 0.05 |
This shows **the code does what this section says** on a toy, nothing about the real world: learners tell food from non-food, stop eating what hurts at once, and with traces stop eating the delayed toxin, at a cost in foraging that grows with the trace. The toy's numbers (drift rates, effects) were picked to exercise the code; three things were corrected while writing it (an agent's first act learned from a garbage "before", context salience too high, the Pavlovian part left out of value), each described above.

#### 4.7.14 Build plan
- **3.2 [O] Perception:** the cue tables of §4.7.3 from the world's layers, range by light, terrain and vegetation (§4.1), the cache of rule 2, the shared spatial index of rule 3, individual recognition (ids of agents perceived). Measure.
- **3.3 [O] Drives, acts and choice:** interoception (§4.7.4), the solo acts of §5.5 as physics written in a new `DESIGN.md` section before coding (consume — drinking is consuming water —, move, rest, sleep, pick up, drop, carry, strike, manipulate, approach, avoid), the body's door for plant toxins (§2.7: the values exist, no body reads them yet), choice (§4.7.10), and **founders**: formed from their genomes (D-047), their conditioning (`BodySpec.conditionedTo`, D-043) and where and in which season they start, each written down as a body choice, not a tune. Acts must read capacity (D-048), or minds working flat out starve as the random policy did.
- **3.3b [F] Animals and agents meet** (added in 3.3, §4.9.9): flight from agents, predators taking agents, striking animals.
- **3.4 [O] Memory** *(done: §4.10, D-053)*: the table, the learning rules, the buffer and delays, place memory; the mind's dials on the genome (`learningRate`, `traceHalfLife`, `curiosity`, `explorationTemperature`, `riskTolerance`), each with its alibi and founders' range. Tests against hand-built cases: one-trial learning, blocking, latent inhibition, extinction, a delayed effect learned and unlearned.
- **3.5 [O] Hidden-cause nodes** (§4.7.8) and `hiddenCauseBias` *(done: §4.11)*.
- **3.6 [O] Skills into acts** (§3.11's `bySkill`) *(done: §4.12)*.
- **3.7 [F] Viability and the emergence checks:** cold deaths of naked bodies (D-041, D-048), old age counted twice (D-045), founders' survival; tuning is logged and aimed at plausibility only (T4). *(3.7 found the cause of the thirst deaths and added water in food, §4.14; the checks are 3.7b's.)*

#### 4.7.15 Not in this version (known limits)
- **One step of lookahead** plus the trip: no plans of several acts (no "go to the stream, then to the fruit"). Value counts the drives at an act's end, not the time spent in a state, so a pain that lasts hours counts as its peak.
- **No habit system** (model-free caching), no generalisation between classes of thing except through context-by-act associations, one shared uncertainty per association for all channels.
- **Perfect path integration** (agents always know where they are on the 400 m grid) and no fruit-season memory as such (only "last seen bearing").
- **A single exponential trace** for delays; real delays are lumps at a fixed lag, so the learned delayed effect is discounted and smeared.
- **Fear has no innate trigger but pain.**

### 4.8 Perception as built (Phase 3.2) [provisional]

Written in 3.2 (2026-11-20) before the code; makes §4.1 and §4.7.3 concrete. `src/sim/mind/cues.ts` holds the cue kinds and the class catalogue, `src/sim/mind/perception.ts` the door `perceive(slot, out)`. A look returns what one agent can see from where it stands now: a list of percepts (a cue, a distance, a place to walk to, and what it refers to: a cell, an object, an animal group, an agent or a fire) and the context cues. It writes nothing but its own cache (below), and gives nothing that is not on the surface of the world: no pathogen loads, no toxins, no genealogy, nothing underground, nobody's insides (§4.1).

**Classes** (`PERCEIVED_CLASSES`, built in catalogue order, so a class number means the same thing in every run of one version):
- each plant species in one of three looks: **bearing** (its edible part is above ground and at least 1 kg of it stands in the cell), **in leaf** (woody species between mid-spring and mid-autumn, the leaf season of §2.15's canopy; herbs and reeds while the day's mean air at the cell is at least the species' growing minimum, §2.12), or **bare**. A species counts in a cell from 2% cover. Tuber, bitter root and reed keep their food underground, so they are never seen bearing: they must be learned by digging.
- deer, aurochs, wolf, big cat (groups), hare, carcass (at least 1 kg of meat in the cell), and **a person too far away to tell who** (below).
- each material lying on the ground: loose stone of each stone material (at least 5 kg in the cell) or a stone object of it; stone with a keen edge (an object with edge ≥ 0.5: a fresh flake of flint or quartzite) as a class of its own, because an edge is visible; wood, small (at least 5 kg of fallen wood under 1.5 m, or such an object) and long (at least 20 kg of branches and trunks, or an object 1.5 m or longer); hide; litter (at least 50 kg of fine dead plant matter).
- water by look: flowing (river, spring), standing (lake); fire by look: flaming (a flaming cell, or a burning object), smouldering; rock shelter: overhang, cave.

**Range.** Each class has a range in full light on open ground [estimates]: **60 m** for things on the ground (herbs, stone, wood, litter, hides, hares, objects), **150 m** for bushes, reeds, long wood and carcasses, **400 m** for trees, water and rock shelters, **600 m** for large animals and a person's shape, **150 m** to tell who a person is, and **2 km** for fire (smoke by day, glow by night). A look multiplies them by:
- **light at the eye:** the ambient light (§2.4) times the share of sky not hidden by canopy, overhang or cave (§2.15's shelter), plus fire light at the eye. Below 0.01 of full sun it is **dark** (× 0.05: starlight, or a moonlit night under trees), below 0.07 **dim** (× 0.3: moonlight, deep twilight), otherwise **bright** (× 1). Fire's range does not shrink in the dark; a fire's own light is what lets agents near it see each other at night.
- **vegetation around the eye:** × (1 − 0.7 × min(1, tree + ½ bush + reed cover)) in the agent's own cell: about a third of the range in closed wood.
- **concealment** of an animal or a person: × (1 − 0.7 × min(1, tall cover of its cell)), with tall cover as §2.13 counts it for cats in ambush (reeds, trees, half the bushes, tall grass in late summer); × 0.5 more for an animal lying still (resting or in ambush). Ambush predators in reeds at night are therefore hard to see, as the alibi of §4.4 needs them to be.
- **terrain:** a cell, animal or person is hidden if the ground rises above the line from 1.6 m over the eye's cell to 1 m over the target's cell, sampled at the cell centres in between. Fire is not hidden by terrain.

Distances to a cell are to its nearest point, so the agent's own cell is always within reach of the eye; a still percept points at the cell's centre.

**What a look returns.** For each class, the nearest instance seen: the nearest cell holding it, the nearest lying object of it, the nearest group of each kind of animal, the nearest flaming and smouldering fire. Persons: every agent within the range for telling who, as **individual cues** (its id; ids are never reused), nearest first, at most 16; beyond that, up to the shape range, the nearest one as the class "a person too far to tell who". Nothing about how many (a group's size, kilograms in a cell) is returned: 3.3's acts find out by acting.
**Context cues:** the **place** (the 400 m grid square), **light** (dark, dim, bright, as above), **day length** (short, lengthening, long, shortening: quarters of the year centred on the solstices and equinoxes, the photoperiod a body tracks over days), and **warmth** (cold below 10 °C, mild to 25 °C, hot above, from the air at the agent's cell now, as body.exposure gives it to the skin) [provisional bands].

**Cost rules (§4.7.12).**
1. **The still world once per cell and hour.** A cell's still classes (plants and their looks, stone, wood, litter, water, carcass, hares, rock shelters) are worked out at the first look at it in each hour and kept as a 64-bit mask. Within the hour later looks reuse it, so a berry bush eaten bare or burnt at 10:05 can still look bearing at 10:50; the act finds out. Acts that change a cell call `invalidate(cell)`. Hares move, so whether one shows in a cell in an hour is a draw with chance 1 − e^(−hares in the cell), from a hash of the seed, the cell and the hour. Because the mask depends on when it was first made, the cache is **saved state** (`mind.stillView`, not learned content), so a run loaded mid-hour sees exactly what the unbroken run sees.
2. **Moving things fresh,** as they were at the first look of the tick (§1.6: the decide phase reads tick-start state): animals, agents, lying objects and fires are indexed once a tick from copies of their positions.
3. **One index type for neighbours.** Measured in 3.2: exposure's cost was not the touching-bodies query but building its grid, which cleared an array with one entry per 200 m bucket of the whole map (65,536) every tick; the shelter probe's 10 m grid for lying objects had 26 million (about 210 MB, cleared whenever objects existed). Both grid types (`core/spatial.ts`) now sort entities by bucket row and, inside a row, by x (`NeighbourGrid`) or bucket column (`BucketGrid`), and a query binary-searches each row it covers: memory and builds grow with the entities and rows, not the map, and results come in the same order as before (the state hash of runs with touching bodies, lying and held objects and a burning stick is unchanged). `NeighbourGrid` also copies positions at the build, so a query sees them as they were at the first look of the tick. Perception and exposure keep their own instances, because acts move agents between the decide phase and exposure, and a build of 500 agents costs about 10 µs.
4. **Lines of sight once per line, ever.** Terrain does not change after setup, so whether a cell within 7 cells of a viewing cell is hidden from it is worked out the first time a look needs that line and kept for the run (two bits per line; a derived cache, not saved). A cell walked through costs only the lines its looks used.

**Cost, measured** (`bench/perception.ts`, 2026-11-20, cloud sandbox, Xeon 2.3 GHz; 500 bodies in groups of 25 on the full map, awake 16 hours, a look at 0.25 per awake agent-tick, so 0.167 per agent-tick): a look costs about 1.6 µs with every cache warm (0.9 for an agent alone), and on average **3.6 µs standing still, 4.7 µs walking at 0.55 km/h** (about 9 km a day, between Hadza women's and men's daily distances) **and 5.5 µs at 2 km/h**: **0.59, 0.78 and 0.91 µs per agent per tick**, against the 0.5 §4.7.12 set aside. The rest goes to rebuilding the still view every hour, lines of sight from new cells, the once-a-tick indexes (1,500 animal groups take about 30 µs) and memory traffic. It fits because the same work made exposure cheaper: body systems went from about 1.05 to 0.70 µs per agent-tick (`bench/budget.ts`, same machine, 4 days, before and after), so about 4.5 µs per agent-tick is left for perception and minds after the kernel, and about 3.7 after perception, against the 1–1.2 the prototype mind needs at 0.25 decisions per awake agent-tick. A look returns about 22 percepts, 9 of them persons by id in a group of 25. Memory: about 20 MB on the full map (lines of sight 17, still view 3).

**Not in this version:** what others are doing and carrying (§4.1, §5.1: Phase 4) *(built in 4.1: §5.7)*; sound and smell (a predator heard in the dark would be a new faculty, for the owner); vultures (they are a count, not at places); haze, rain and fog; the eye's height on a hill beyond the line-of-sight test; stillness of persons (3.3's acts know who is resting).

### 4.9 Drives, acts and choice (Phase 3.3) [provisional]

Written in 3.3 (2026-11-20, an [O] milestone, unattended) before the code. It makes §4.7.2, §4.7.4 and §4.7.10 concrete, gives the solo acts of §5.5 their physics, adds the body state the acts and drives need, and places founders. Numbers marked [estimate] are physiology or physics remembered or reasoned, not tuned toward anything; none was set after an agent ran. Code: `src/sim/mind/interoception.ts`, `acts.ts`, `choice.ts`, `founders.ts`, `mind.ts`; `src/sim/body/gut.ts` and `sleep.ts`; a column each in `heat.ts` and `fitness.ts`.

**What 3.3's minds are.** They feel their drives, see, and choose among the acts physics allows, but they **remember nothing**: the association table, its learning and place memory are 3.4's. Choice reads predictions through one interface (`Predictor`), and 3.3's predictor has learned nothing, so every candidate is valued alike and the choice is uniform among what physics allows. That is the random-policy baseline §7.1 compares learners with, built from the same acts learners will use. Agents in 3.3 die of what they meet; that is expected and is not a viability problem until 3.4–3.7 give them memory.

#### 4.9.1 Interoception: the eight channels
Each channel is 0 to 1, with 1 at the body's limit (§4.7.4), read from body state by `drivesOf(sim, slot, out)`:
- **Hunger** = ½ × (1 − fill) + ½ × depletion. *Fill* is how full the gut is: the larger of the food energy waiting in it ÷ 6 hours of absorption (1,080 kcal at §3.8's 3 kcal a minute) and the stomach's mass ÷ its most (below). *(Since side work 18, a body under 18 reads both against its own scale: §3.13.2.)* *Depletion* = 1 − fat-days ÷ 40, clamped to 0–1, where fat-days is the fat's energy ÷ the body's basal kcal a day [estimate: a lean forager carries about 40–60 days of basal need as fat]. A healthy body with an empty gut feels 0.5 and a full one 0; a starving one feels at least 0.5 whatever it just ate, and 1 with an empty gut. The two halves stand for the gut's short signal and the fat stores' long one (ghrelin and leptin, without naming them) [provisional].
- **Thirst** = water deficit ÷ (15% of body mass), §3.9's fatal deficit, clamped.
- **Cold** = the larger of (set point − core) ÷ (set point − 26 °C) and shivering as a share of its most (§3.9). **Heat** = the larger of (core − set point) ÷ (42 °C − set point) and sweat as a share of its most. The set point is 37 °C plus fever, so a rising fever feels cold. *Change from §4.7.4:* core temperature alone would leave a body shivering at its most, its core still at 37 °C, feeling nothing until it begins to die; what a body feels as cold is mostly its skin and the effort to stay warm. `body.heat` now keeps both shares (`shiverShare`, `sweatShare`) as columns.
- **Pain** = 1 − Π(1 − *p*ᵢ) over: open wounds (cm² ÷ 100), burns (share of skin burned × 5), the worse broken bone (its share of use lost), strain, infection (wound severity + gut severity), and active plant toxin (below) [estimates: what counts as the most pain of each kind].
- **Fatigue** = 1 − (1 − sleepiness)(1 − tiredness), both below.
- **Mating** and **separation**: 0 until Phase 4. *(Separation since 4.2's rest: §5.12.4, worked out at each look from the ledger. Mating since 4.3's last act: §5.13.2, a pressure the body keeps.)*

#### 4.9.2 Body state the acts and drives need
All of it is body, not mind, with an alibi that needs no one else (D-034: added without waiting, the owner told).
- **The stomach** (`body.gut`, column `stomachKg`): food mass swallowed and not yet passed on, at most **2 kg** (an adult's; a young body's on its own scale since side work 18, §3.13.2) [estimate]. **Since 4.4j (T-042) its bulk passes on in the share of the gut's energy that passed into the tissues in the tick** (§3.8's two stages), so a meal leaves as one, a heavier meal faster in grams a minute (Moore et al. 1984) and a dilute one faster than a dense one (Calbet & MacLean 1997); bulk with no energy waiting passes at the second stage's share a tick. `body.metabolism` passes it, after absorption. *(Until 4.4j it passed a fixed 0.3 kg an hour [estimate: a meal of about a kilogram leaves in three to four hours], so a 300 g meal left in an hour against a measured 68–100 minutes to half, and bulk and energy left apart.)* Eating stops when it is full. Its energy is already in `gut` (§3.8); the stomach adds only bulk, so leafy food fills a body before it feeds it. ALIBI: a stomach holds only so much, whatever is in it.
- **Plant toxins** (`body.gut`, door `poison(sim, slot, dose, delayHours)`): the unit of dose is what Phase 1.4's catalogue gives per kg eaten raw (bitter root 1, nightshade 2), defined here: a dose's **strength** is units × 50 ÷ body mass, so one unit is one unit in a 50 kg adult. The dose waits in an hourly ring for its delay (§2.12: 4 hours for bitter root, 3 for nightshade), then is **active**, cleared with a half-life of **6 hours**. Active toxin hurts (its pain share is strength ÷ 4); at strength **2** the body **vomits**: what is in the stomach and gut is lost (an energy outflow); at strength **8** it dies (**poisoning**, a new cause of death) [estimates for fictional plants, set before any mind ran: a kilogram of nightshade makes a 50 kg body vomit three hours later, four kilograms eaten before the first is felt kill it]. Processing that removes bitter root's toxin (soaking, cooking) needs acts not yet built; all eating is raw. ALIBI: plants defend themselves with poisons, and an animal that eats them is poisoned whether or not anyone else exists.
- **Sleep pressure** (`body.sleep`, column `sleepPressure`): Borbély's process S, rising while awake toward 1 with a time constant of 18.2 hours and falling while asleep with 4.2 hours (Daan, Beersma & Borbély 1984, from memory). **Sleepiness** = S − 0.12 × *C*, with *C* = cos(2π(hour − 17)/24) the circadian process locked to the local solar hour, highest in late afternoon (two-process model amplitude, from memory). A body sleeps when its act is sleep (effort `SLEEP`). Sleep is over when sleepiness falls to **0.17** (the model's lower threshold). ALIBI: every animal with a nervous system sleeps, and a clock tied to the light lets a body that sees by day rest at night; no other body is needed.
- **Tiredness** (`body.fitness`, column `acuteLoad`): the tick's load (§3.11: load-hours above light effort) leaks away with a time constant of **4 hours** [estimate: glycogen and the muscle's own fatigue recover over hours]. Tiredness = acute load ÷ (4 load-hours × capacity), clamped to 1 [estimate]. **This is how acts read capacity (D-048):** walking speed is × mobility × (1 − ½ tiredness) and hand work (eating, cutting) × arm use × (1 − ½ tiredness), so a tired or unfit body slows, its exertion falls, and it cannot keep up the 4,500 kcal days of 2.8's random stand-in. ALIBI: muscles that have worked hard for hours must recover before working hard again.

#### 4.9.3 The solo acts
An act has a kind, a target (a percept's cue and what it refers to, §4.8, or nothing), and a goal position. Each tick an act runs for the tick's 600 seconds: **first it walks** toward its goal if it is out of reach, **then it works** for the time left. What the body did is written to §3.8's columns (effort, metres moved, seconds moving, metres climbed, load), so metabolism, heat and fitness charge for it in the same tick.

**Walking.** 1.2 m/s × mobility × (1 − ½ tiredness) [Hadza walking speed, from memory]; running (avoid only) 3 m/s × the same. A straight line; climbing counted as the rise from the tick's start to its end when positive (ups and downs within a tick are lost: a simplification). The map's edge stops a walk; **lakes cannot be entered** (a walk stops at the shore); rivers and springs are waded. A target in a cell is reached at the cell's nearest point (inside it, or at the shore of a lake); a thing is reached within 2 m. Held objects move with the body and weigh on it (`loadKg`, every tick).

| Act | Target | Work, after walking | Effort | Done | Fails |
|---|---|---|---|---|---|
| consume, plant | a cell with a plant class | eats the species' food there (§2.12's food layer, kg per cell), at *rate* × *D* ÷ (*D* + 20 kg/ha) kg an hour, *D* its density per hectare; rates by hand [estimates, after Hadza returns, from memory]: berries and nightshade 1.5, nuts 1, greens 1, grass seed 0.3, roots dug by hand (tuber, bitter root, reed) 0.5. Energy = kg × kcal per kg × raw digestibility through `ingest`; mass to the stomach; toxin through `poison` | light; moderate when digging | stomach full, fill ≥ 1, the food gone, or 2 hours | nothing eaten in its first tick of work |
| consume, carcass | a cell with carcass meat | meat at 0.2 kg an hour by hand, 2 with a keen edge held (edge ≥ 0.5) [estimates]; 1,500 kcal a kg [estimate, lean game], raw digestibility 0.9; pathogens through `exposeGut(meatDose)` | light | as above | as above |
| consume, water | a cell with water | drinks 1 kg a minute [estimate] until the deficit is made up, through `drink`; pathogens through `exposeGut(waterDose)` | still | the deficit gone | — |
| approach | anything | walks to it and stays by it, following a moving thing where it now is | (walking), then still | its hour is out | gone, or a shore in the way |
| avoid | anything | keeps at least 300 m from it: runs the first minute, walks after, stands when far enough | (running), then still | its hour is out | gone |
| explore | none | walks for 30 minutes on a heading drawn from the agent's stream | (walking) | 30 minutes, or a shore or the edge | — |
| rest | none | lies or sits | still | tiredness < 0.1, or 1 hour | — |
| sleep | none | sleeps; checks hourly, and every tick for pain | sleep | sleepiness ≤ 0.17, or 12 hours | — |
| pick up | a lying object, or a cell's loose stone or fallen wood | takes it into a hand (`takeStone`, `takeWood` make an object of the cell's stock); **two hands**, and at most 25 kg × strength held in all [estimates] | light | at once | hands full, too heavy, gone |
| drop | a held object | lays it where the body stands | — | at once | — |
| strike | a lying object, or (3.3b) a deer, aurochs, wolf or big cat, with the first held object | five blows of ½ × the striker's mass × (8 m/s)² × strength joules each, precision 0.5, through `strikeObjects`, or on an animal through `strikeAnimal` (§2.17: it may run after the first blow, or fight back) [estimates]; *since side work 12 a full swing by the thing's moment about the shoulder (§5.8.11)* | moderate | five blows, or the animal gone or dead | nothing held, or (§5.8.11) too heavy to swing by its end |
| manipulate | the two held objects | two pieces of wood are rubbed: attempts of 2 minutes at 40 W × strength through `rubWood`; anything else is struck together as in strike | heavy | 10 minutes | fewer than two held |

*Since side work 10 (§5.9):* pick up on a plant or a carcass gathers a portion of its food into a hand, at eating's rate, and consume on a portion (held or lying) eats it by chewing alone. **Carry** is not an act: whatever is held is carried through every act. **Precision** is a novice's 0.5 until 3.6 wires skills in *(3.6: rates and precision by skill, §4.12)*. Eating and drinking take from the world what is there when the act runs; when an act changes what lies or grows in a cell, it calls perception's `invalidate(cell)`. When a body dies, what it held drops where it lay.

#### 4.9.4 The tick
The mind system runs after the world and before the bodies (`pipeline.ts`), in two phases (§1.6):
1. **Decide**, reading tick-start state: every awake agent's drives are read (cheap). An agent chooses when it has no act, its act is done or failed or out of time, or it is **interrupted**: pain risen by more than 0.1 since the act began, or any drive crossed 0.8 since then (§4.7.2; learned fear needs 3.4's memory). A sleeper is checked once an hour, and for pain every tick. Choosing looks (§4.8) and values candidates.
2. **Act**: every agent's act runs for the tick, in an order shuffled each tick from the run's `RESOLVE` stream, so whoever eats a cell's last berries is a seeded draw, not a place in memory.

#### 4.9.5 Choosing (§4.7.10 made concrete)
**Candidates** (at most 64 [provisional]; *3.4: at most 96, from every class seen, §4.10.7*): the 12 nearest percepts, each with every act physics allows on it (consume on plants, carcasses and water; pick up on lying things; strike on a lying object, or (3.3b) on a deer, aurochs, wolf or big cat, while something is held; approach and avoid on anything); drop for each held object; manipulate when two are held; rest, sleep and explore. Persons are targets of approach and avoid only. "Go there" to remembered places waits for 3.4's place memory.

**Value** is §4.7.10's: Σ over channels [*d*² − clamp(*d* + μ, 0, 1)²] − (1 − riskTolerance) σ²_pain + curiosity × √*v*, with μ, *v* and σ²_pain from the `Predictor`, and **softmax** with explorationTemperature, through `dmath.exp`. 3.3's predictor has learned nothing: μ = 0, *v* = *V*₀ = 0.04, σ² = 0 for every key. The dials are constants until 3.4 puts them on the genome: curiosity 0.3, explorationTemperature 0.01, riskTolerance 0 (§4.7.10's toy values) [provisional].

#### 4.9.6 Founders
`config.founders` (optional; default none): **count** and **radiusM**. At tick 0, which is the spring equinox, the founders system places them:
- **Where:** a centre drawn uniformly among land cells within 300 m of flowing water (a river or a spring), from the run's `FOUNDERS` stream; each founder at a point drawn uniformly in the disc of radiusM (default 3 km) around it, redrawn if it falls in a lake or off the map. *Body choice:* a body that cannot yet know where water is dies of thirst in 2–10 days (§3.9), so founders start where water is; positions are independent, nothing joins them, and there is nothing built (T5).
- **When:** spring. *Body choice:* §3.9's naked bodies shiver hard on clear nights even at 20 °C (D-041); winter would kill founders before anything else could, and spring has the year's food ahead.
- **Bodies:** sex drawn half and half; age uniform from 18 to 35; Hadza-like lean and fat for the sex (§3.8's fixture values: men 44 kg lean, 6.9 kg fat; women 34 and 9.0); **conditioned to a forager's load** (8 load-hours a day, `BodySpec.conditionedTo`, D-043); genomes by `formGenome` (D-047). *Body choice:* bodies are what evolution and a working life gave adults; minds start blank (T5, the blank-slate guardrail).
- **Fat across its measured spread** (4.4g, D-106, T-040; `config.founders.fatSpread`, optional, default on): each founder's fat share *p* = the measured mean for its sex + the measured SD × *z*, with *z* a standard normal draw redrawn until |*z*| is no more than the nearer measured extreme allows, so the draw is symmetric about the measured mean and never leaves the measured range: men 13.5 ± 4.2% within ±1.45 SD (7.4–19.6%), women 20.9 ± 4.6% within ±1.48 SD (14.1–27.7%) (Pontzer et al. 2012, Table 1: Hadza men 13.5 ± 4.2%, 7.4–23.1, n = 13; women 20.9 ± 4.6%, 12.4–27.7, n = 17). Fat kg = lean kg × *p* ÷ (1 − *p*); lean mass stays as above. The truncated spread is an SD of about 3.1 and 3.4 percentage points, about 1.8 kg of fat (men 3.5–10.7 kg, women 5.6–13.0 kg); mean stored fat is 6.93 and 9.06 kg (+0.4%, +0.7% by Jensen's inequality). The draws come from the `FOUNDERS` stream after every founder's place, sex and age has been drawn, one founder after another in the order they are placed, so places, sexes, ages and genomes are those of a run without the spread. `fatSpread: false` gives every founder the fixed values above (the null model; a run then hashes as before 4.4g). Children are untouched. *Body choice:* adults differ in the fat they carry; a population begins with the spread its bodies have. The mean is not moved (ROADMAP 4.4g): as many founders start leaner as fatter.
Founders are viability choices in the sense of §0.2 and are logged in `DECISIONS.md` as such; none was tuned.

#### 4.9.7 Budget
The rule is at most about 0.25 decisions per awake agent per tick (§4.7.12). Acts last: eating lasts until full, approach and avoid an hour, explore half an hour, rest an hour, sleep hours. *(Written first with approach and avoid ending on arrival and explore after 600 m; the first measurement gave 0.66 decisions per awake agent-tick, because a random choice picks approach or avoid half the time. Approach became "go and stay by it", avoid "keep away from it", for an hour each, which is also what the words mean.)*

**Measured** (`bench/acts.ts`, 2026-11-20, cloud sandbox; 500 founders in a 5 km disc on the full map, blank minds, two days after a warm-up day, three runs): **0.223 decisions per awake agent-tick**; the mind system **2.5–3.5 µs per agent-tick** (13–18 µs a decision, its share of acts included; a look is about 6 of it); world 1.4–2.2; bodies 1.3–1.8, of which exposure 0.77–1.0, because bodies that walk defeat its caches (`bench/budget.ts` with kept bodies: 0.87 in all, same machine). In all 5.2–7.5 µs per agent-tick before the kernel's ~0.5 and before 3.4's learning, against 6.94 (§1.7): over the budget in the slowest run. 3.4 must measure again with memory and find the saving or take the fallback (fewer agents, slower generations) to the owner (D-016, D-049).

#### 4.9.8 What blank minds do
100 founders on the full map (seed 7, a 3 km disc, 40 days): every one was dead by day 25, 75 of thirst and 25 of hunger; together they ate about 1.2 million kcal (mostly tubers, bitter root and greens dug and picked at random) and drank 34 kg of water. That is the random-policy baseline §7.1 compares learners with, not a viability problem: nothing in 3.3 can learn where water is. *(3.3b, with animals and persons meeting, §2.17; 100 founders, 3 km disc, 40 days:)* seed 7: 62 of thirst, 30 of hunger, 7 killed by animals (31 strikes by a cat at a person, 8 landed, 6 of them holds; one attack by wolves, on a person lamed to a mobility under 0.5, since no founder is small), 1 of cold; seed 8: 61 of thirst, 37 of hunger, 1 killed by a cat, 1 of old age. Lone sleepers with no fire are what a cat takes most easily.

#### 4.9.9 Not in this version
- *(Done in 3.3b, §2.17: animals keep away from persons, predators take lone persons, struck animals are wounded and fight back. Candidates (§4.9.5) gain strike on an animal percept while something is held; a person in an animal's jaws this tick does not walk.)*
- No processing of food (pounding, cracking, soaking, cooking), so bitter root is always toxic and grass seed and nuts poorly digested. *(Water in food since 3.7, §4.14.2.)*
- *(Done in 3.4, §4.10: memory, "go there" candidates, the trip, the mind's dials on the genome. Candidates now come from every class seen, and pick up only with a free hand (§4.10.7). The learned fear interrupt was not built; §4.10.10.)*
- *(Done in 3.6, §4.12: eating rates and precision by skill, practice as acts work.)*
- Climbing counted start-to-end per tick; rivers waded freely; no swimming; acts on persons are only approach and avoid (Phase 4).

### 4.10 Memory as built (Phase 3.4) [provisional]

Written in 3.4 (2026-11-20, an [O] milestone, unattended) before the code, and corrected in three places after the first runs of founders (T-016; each marked below). It makes §4.7.5–§4.7.10 concrete and puts the mind's dials on the genome. Code: `src/sim/mind/memory.ts` (the table, learning, the episodic buffer, place memory, and the predictor that replaces 3.3's blank one), `src/sim/mind/dials.ts` (the dials); the genome's list in `body/genetics.ts`. **Q12 was not answered, so its default (a) is built: one general kernel for delays and no prepared learning about food and illness** (§4.7.7). Nothing here names a kind of thing, a use or a person; every association starts empty (T5, the blank-slate guardrail).

#### 4.10.1 Storage
All of it is store columns of category `learned`, so a new agent's memory is zero-filled by the kernel, saved and hashed with the rest, and covered by the blank-slate guardrail with no new code (§4.7.5). Per agent:
- **The table:** 512 slots. `memKey` (u32; key = cue × 16 + act kind, never 0 because no cue kind is 0, so 0 marks an empty slot), `memNow` and `memLater` (8 × f32 each: the predicted change in each channel during an act and in the hours after it), `memVar` and `memLaterVar` (f32: their variances), `memPainVar` (f32: σ²_pain), `memUsed` (u32: the tick the slot last learned), and `memCount` (u16: slots in use). Open addressing with linear probing from a multiplicative hash of the key. About 43 KB.
- **The episodic buffer:** 24 records (`epiKey`, `epiPlace`, `epiEnd`, `epiCredit` 8 × f32) and `epiNext`, the record to be written next. About 1 KB. *(§4.7.7 also lists the drives at each act's start; nothing reads them yet, so they are not kept.)*
- **Place memory:** 64 records (`placeId`: the 400 m place + 1, 0 for none; `placeSeen`), each with up to 4 remembered things (`placeKey`: an association key; `placeCell`: the map cell where it was; `placeChannel` and `placeRelief`: the channel it relieved most and by how much). About 3 KB.

#### 4.10.2 Learning when an act ends (§4.7.6)
At a decision, after the look and before choosing, the act that just ended (done, failed, out of time or interrupted; never the agent's first, which has no "before") is learned from. The **outcome** *o* is the drive channels now minus the drives at the act's start (`actDrives`). The **keys** involved, with the context of the look just made (the act's end):
- (target, act): the act's target cue, or the self cue for rest, sleep and explore. Role: thing.
- (light, act), (day length, act), (warmth, act), and (light, 0), (day length, 0), (warmth, 0). Role: context.
- (place, 0). Role: context. *Created only if the error is salient or the place is in place memory* (§4.7.5's rule); otherwise used only if it exists.
- For each of up to two **salient percepts** (the nearest animals, persons, and fires seen): (cue, act), unless the cue is the target's, and (cue, 0). Role: thing.

Each key's effective variance is *v* = min(prior, stored + *Q* × ticks since it last learned), with prior *V*₀ × `learningRate` for things and a tenth of that for context, and *Q* = 2 × 10⁻⁵ × `learningRate` a tick; a missing key enters at its prior with zero predictions. With *p* the sum of the keys' "now" vectors, **held within what the body could show** (each channel clamped to [−*d*₀, 1 − *d*₀], *d*₀ the drive at the act's start), and δ = *o* − *p*, each key moves by *g* δ with *g* = *v* ÷ (Σ*v* + *R*), *R* = 0.01; its variance becomes *v*(1 − *g*), and its σ²_pain moves by *g*(δ_pain² − σ²_pain). σ²_pain is therefore the spread of pain outcomes around what was predicted; counting it in value (below) at `riskTolerance` 0 is exactly the expected cost of an uncertain harm under the quadratic drive cost, because E[(*d* + *X*)²] = (*d* + μ)² + σ².

*Why the hold (T-016):* a drive cannot leave 0–1, so a sated body's sip of water shows a change of 0 whatever drinking does to thirst; compared with the unheld prediction, every sated sip unlearned what thirsty drinking had taught, and founders stopped drinking. Valuation already clamps *d* + μ (§4.7.10); the error now compares like with like. The shared variance still shrinks on such a trial (one uncertainty per association, §4.7.15).

**A full table** (384 of 512 in use, three quarters): before new keys are added, the least recently learned of 8 slots, read from a start drawn by hashing the new key with the tick, is forgotten with backward-shift deletion. No random stream is drawn. Keys are looked up again after a forgetting, because forgetting moves entries.

#### 4.10.3 Delays (§4.7.7)
- When the error is **salient** (Σ|δ| > 0.08), every record in the buffer adds *e* δ to its credit, with eligibility *e* = 2^(−age ÷ `traceHalfLife`), age from the record's act's end to now; records older than 6 half-lives are skipped (*e* < 1/64). At `traceHalfLife` 0 nothing is credited.
- Then the act that just ended becomes a record: its (target, act) key, its (place, 0) key, its end tick, zero credit. If the buffer is full, the oldest record is **closed** first: its key's "later" vector moves toward its credit by *g* = *v*_later ÷ (*v*_later + *R*), and the variance shrinks to *v*_later(1 − *g*), with *v*_later regrown by *Q* like *v*; the same for its place key (created only if the credit is salient or the place is in place memory).
- So an act's delayed consequences are learned about a day later, when its record leaves the buffer (24 acts at about 0.25 decisions per awake tick).

#### 4.10.4 Place memory and "go there" (§4.7.9)
§4.7.9 remembered places and the classes seen there. As built it remembers **things that were worth acting on, where they were**:
- **Remembering:** when an act on a cell (a plant, carcass, water, stone, wood or shelter cell) ends done and its outcome was worth more than 0.01 by the value rule with the drives at its start (Σ *d*₀² − clamp(*d*₀ + *o*, 0, 1)²), its key and cell join the record of the cell's 400 m place, with the channel whose relief was worth most then and how far that channel fell; the place is marked seen now. A new place takes an empty record, or the one seen longest ago; a fifth thing in a record replaces its oldest.
- **Forgetting:** an act on a cell that fails (nothing to eat, no water) removes that key and cell from place memory. A remembered thing that has changed is therefore tried once, learned from, and forgotten.
- **Go there:** at a choice, every remembered thing not in the agent's present place is scored by what its relief would be worth to that channel's drive *now* (*d*² − max(0, *d* − relief)²), and the three with the highest score above 0 become candidates: the same act on the same cell, with the distance to the cell's centre. *(Written first as the three places with the highest worth when last used; food eaten hungry then outscored water drunk mildly thirsty, so remembered water was never offered to a thirsty body, T-016.)* They are valued exactly like a perceived thing, except that the Pavlovian association of the place there replaces the one here (μ += *P*(there) − *P*(here)). A remembered thing already among the perceived candidates is not added twice.
- **Why things rather than places:** a remembered place needs an act to go there and a second choice on arrival, and a value for the place that does not depend on the drives of now; a remembered thing is an ordinary candidate, valued by what it now predicts with the drives of now (devaluation holds), learned by the same keys when it is used, and needs no new act.

#### 4.10.5 Valuing a candidate (§4.7.10)
At each choice, once: the Pavlovian sum *P* = Σ "now" of (place, 0), (light, 0), (day length, 0), (warmth, 0) and each salient percept's (cue, 0); for each act kind that is a candidate (worked out the first time one is valued), the context's prediction for that act, Σ "now" of (light, act), (day length, act), (warmth, act) and each salient percept's (cue, act); and **the trip** per metre, the agent's own (self, explore) "now" vector, each channel floored at 0, ÷ 2,160 m (half an hour's walk at 1.2 m/s, what one explore walks). Then for a candidate (target, act) at distance *x*:
- μ = *P* + context(act) + now(target, act) + later(target, act) + trip × *x* (a salient percept that is also the target is not counted twice);
- *v* = the effective variance of (target, act), or the prior if it is not in the table; σ²_pain its σ²_pain, or 0;
- V = Σ [*d*² − clamp(*d* + μ, 0, 1)²] − (1 − `riskTolerance`) σ²_pain + `curiosity` √*v*, and the softmax at `explorationTemperature` (§4.9.5).
The trip is floored at 0 because walking is what it prices: any relief that happened during an explore (a wound healing, the sun coming up) does not grow with distance.

#### 4.10.6 The mind's dials (§4.7.14)
Five dials join the genome after the body's two (D-047's machinery: two alleles, their mean plus developmental noise at conception, a normal step at mutation, clamped to the range). Each is a faculty's parameter with its alibi in `dials.ts`; none is a drive or a bias toward anything social. Founders draw each allele uniformly from the range below, or log-uniformly where marked, so the expressed value centres on the toy's working value with a spread several times its own size (§0.2: viable and wide; logged as viability choices, not tuned).

| Dial | Range | Neutral (no effect) | Founders' alleles | Noise sd | Mutation sd |
|---|---|---|---|---|---|
| `learningRate` (× *V*₀ and *Q*) | 0–4 | 0: nothing is learned | 0.5–1.5 | 0.05 | 0.1 |
| `traceHalfLife` (hours) | 0–12 | 0: no delayed credit | 0.25–4, log-uniform | 0.05 | 0.25 |
| `curiosity` | 0–2 | 0: no bonus for the untried | 0–0.6 | 0.03 | 0.05 |
| `explorationTemperature` | 0.001–1 | 1: choice almost ignores value | 0.003–0.03, log-uniform | 0.001 | 0.002 |
| `riskTolerance` | −1–1 | 0: the spread counted exactly | −0.5–0.5 | 0.05 | 0.05 |

A pipeline without genetics gives every agent the toy's values (1, 1 hour, 0.3, 0.01, 0). `traceHalfLife` is bounded at 12 hours: past that the 24-act buffer, about a day, ends the trace first.

#### 4.10.7 Candidates (a change to §4.9.5)
**Every class seen is considered** (at most 24 percepts, persons still at most 4; at most 96 candidates), not the 12 nearest. A look holds about 13.5 classes besides persons (at most about 19); water, seen from up to 400 m, ranked 13th (median), so only one sighting in ten of water could be acted on, and 1 of 115 thirsty looks that saw water (T-016). And **pick up is offered only with a free hand**, as strike is only with something held: with both hands full it could only fail.

#### 4.10.8 Cost, measured
Learning touches at most 12 keys an act and 24 records on a salient error; valuing touches one key a candidate plus the context once per act kind; recall scores up to 256 remembered things. `bench/acts.ts` (2026-11-20, cloud sandbox, Xeon 2.1 GHz; 500 founders, 2 days after a warm-up day; interleaved with `main` twice): **the mind 7.7–8.3 µs per agent-tick against `main`'s 3.2–3.6**, 32–35 µs a decision against 16–18, at **0.260 decisions per awake agent-tick** against 0.223; world 2.3–2.8, bodies 1.9–2.1. In all about **12–13 µs per agent-tick against the 6.94 of §1.7**: a generation of 500 agents would take about 18 real minutes instead of 10. A profile puts about a third of a decision in the look (unchanged), a third in valuing (most of it the table lookups of up to 96 candidates), and a fifth in learning. Skipping softmax weights below e^−37 (under the rounding of the sum) changed no choice and no time. **It does not fit; the fallback is for the owner (Q13, `STATUS.md`)**, not a cheaper mind (D-016, D-049).

#### 4.10.9 What learners do
`bench/founders.ts`, 100 founders on the full map, a 3 km disc, 40 days, against the same runs with the blank predictor (same physics and candidates). A description of what the code does, not an emergence check: no null model, no preregistered threshold.

| | Alive at day 10 / 20 / 30 / 40 | Deaths by cause | Eaten, thousand kcal | Water, kg |
|---|---|---|---|---|
| seed 7, learners | 69 / 46 / 27 / 2 | dehydration 57, starvation 24, cold 12, animals 4, infection 1 | 3,977 | 845 |
| seed 7, blank | 96 / 56 / 1 / 0 | dehydration 48, starvation 43, animals 7, cold 2 | 1,316 | 281 |
| seed 8, learners | 82 / 43 / 24 / 12 | dehydration 55, starvation 21, animals 8, cold 2, infection 1, old age 1 | 4,312 | 731 |
| seed 8, blank | 98 / 73 / 1 / 0 | starvation 52, dehydration 45, animals 2, old age 1 | 1,371 | 177 |

- **Learners eat three times as much and drink three to four times as much, and some live until the cold of the compressed year's end**, which kills a few (no clothing, no fire yet).
- **But more learners than blank minds die in the first ten days, of thirst.** A learner settles on what it has found feeds it (digging tubers and bitter root: moderate work, which sweats water away), while a blank mind spends most of its time walking to and standing by things at random, which covers ground and costs less water. A learner that has not drunk while thirsty has nothing to tell it that water helps, and with one step of lookahead (§4.7.15) nothing values searching for what is not in sight. Three quarters of thirsty looks see no water at all. That is a property of this mind on this world, reported, not fixed: an innate pull toward water, or toward moving when a drive is high, would be a new mind mechanism (`GUARDRAILS.md` §4 (c)), for the owner.
- **Learners eat bitter root heavily** (about 2,000–2,500 kg against blank minds' 550–600; its poison makes a body vomit and hurt hours later, §4.9.2): the general kernel learns the delay weakly (§4.7.7, Q12 (a)). No one died of poisoning.

#### 4.10.10 Not in this version
- **The learned fear interrupt** (§4.7.2: a cue whose predicted pain is high coming into view mid-act). It needs a look at moving things every tick for every awake agent, and a look costs about 6 µs, which the budget cannot carry; a cheaper look at moving things alone is work for perception. Until then fear acts at choices: a predicted harm lowers the value of acts on and near what is seen. *(A designed mechanism not built: the owner is told, `GUARDRAILS.md` T11.)*
- Hidden-cause nodes (3.5): built in §4.11.
- Prepared learning about food and illness (Q12 (a), the default). *Built in 3.6b: §4.13.*
- No memory of when in the year a thing was found; "last seen" only.

### 4.11 Hidden causes as built (Phase 3.5) [provisional]

Written in 3.5 (2026-11-20, an [O] milestone, unattended) before the code. It makes §4.4 and §4.7.8 concrete. Code: `src/sim/mind/memory.ts` (nodes live beside the association table and are learned by the same rule), the dial in `src/sim/mind/dials.ts`, the genome's list in `body/genetics.ts`. A node is an ordinary cue (kind 7, §4.7.3) that the mind makes up for itself; nothing here names what a node stands for, and every agent starts with none (T5).

#### 4.11.1 What is kept
Per agent, in store columns of category `learned`: up to **16 nodes** (§4.7.8), each with
- `nodeId` (u32): the node's serial, 0 for an empty slot. Its cue is (kind 7, serial). Serials count up per agent (`nodeSerial`) and are never reused within 2²⁴ nodes, so a replaced node's associations are never read as the new node's: they are left in the table unread, and its least-recently-learned forgetting (§4.10.2) clears them first.
- its **signature**: `nodePlace` (the 400 m place), `nodeLight` (light band), `nodeDay` (day-length band) where it was posited, and `nodeActs` (u16: a bit for each act kind among the act that had just ended and the two acts before it in the episodic buffer);
- `nodeStrength` (f32: the summed size of the residuals attributed to it) and `nodeLast` (u32: the tick it was last given one).
Each episodic record also keeps `epiNodes` (2 × u32): the (node, act) keys of the nodes active when its act ended. About 0.5 KB an agent in all.

#### 4.11.2 Active nodes
A node is **active** in a look when at least two of its place, light and day length match the look's (§4.7.8). When more than two are active, the two with the highest **effective strength** are used: strength × 2^(−ticks since `nodeLast` ÷ one compressed year) [provisional]. *(A year, because day length repeats yearly: a node tied to a season meets its season again at half strength.)* Ties go to the lower slot.

#### 4.11.3 A node takes part like a thing (§4.7.8, §4.3)
- **Learning now** (§4.10.2): the two active nodes join the keys of an act's end as things, at prior *V*₀ × `learningRate`: (node, act) and (node, 0). They share the error by their Kalman gains like any other key.
- **Delays** (§4.10.3): a record's `epiNodes` keys gather its credit too; when it closes, their "later" vectors move toward the credit like the target's, if they are still held (never created anew then).
- **Valuing** (§4.10.5): the Pavlovian sum adds (node, 0) of the active nodes, and the context of an act adds (node, act). For a remembered thing elsewhere ("go there"), the nodes active **there** (its place, with the light and day length of now) replace those active here, as the place's own association already does.

#### 4.11.4 The unexplained residual
After the update of an act's end, each key has moved by *g*_k δ, so what remains of the error is **r = δ (1 − Σ*g*) = δ *R* ÷ (Σ*v* + *R*)**: the part no involved key was uncertain enough to absorb (§4.7.8). It is large when everything involved is familiar and the outcome still surprised; when a novel thing was involved it is small, because the novel thing took the surprise. Its **size** is Σ|r| over the eight channels.

#### 4.11.5 Positing and strengthening
When the size is **salient** (above 0.08, the threshold of §4.7.7) and the agent's bias *b* = max(0, `hiddenCauseBias`) is above 0, the residual is **set aside for a hidden cause** with probability *p* = min(1, *b* × size). The draw comes from the agent's own stream, and only when 0 < *p* < 1.
- **Fit:** the best-fitting node is the active one (two or more of place, light and day length matching) with the most matches, then the most act kinds in common between its `nodeActs` and the last three acts, then the highest effective strength, then the lowest slot. If one fits, it is **strengthened**: its strength grows by the size and `nodeLast` becomes now.
- **Otherwise a node is posited** with the signature of now and strength equal to the size, in an empty slot or, when all 16 are in use, in place of the one with the lowest effective strength.
- **The node then learns the residual**, unless it was one of the two that took part in the update (it has already had its share by its gain, §4.11.3): its (node, act) and (node, 0) keys, entering at prior if missing, move by Kalman–Rescorla–Wagner on the error r − (their summed prediction). A new node therefore takes most of a residual at once (both keys at *V*₀, together *g* ≈ 0.89 at `learningRate` 1).
- **At *b* ≤ 0 nothing is ever set aside**: no node is posited, no node key enters any update or valuation, and the mind is exactly the mind of 3.4. That is the ablation of the Phase 3 exit check and of §7.7–§7.8.

#### 4.11.6 The dial: `hiddenCauseBias`, a liability
`hiddenCauseBias` could feed hoped-for outcomes (§7.7–§7.8), so founders must start centred on its neutral value (D-005, §0.2). A probability has a floor at 0, and a founders' range that starts at 0 would still give almost every founder some bias. So the dial is a **liability** (Falconer's threshold model for traits that have a floor): the genome carries a value anywhere in **−4 to 4**, and the mind reads max(0, value). Founders' alleles are drawn uniformly from **−2 to 2**, so the expressed value is centred on 0 and **about half the founders never set anything aside**; the rest spread up to about 2 (a residual of size 0.25 then set aside with probability up to one half). Developmental noise sd 0.1, mutation sd 0.2. Every value at or below 0 is neutral, and mutation moves alleles up and down alike, so evolution has a real neutral side to drift into. A pipeline without genetics uses 0: a mind without a genome posits nothing.

#### 4.11.7 Tallies and doors
The mind's tally (`mind.acts`) counts nodes posited, nodes strengthened and residuals that were salient. Doors for tests and benches: `residual` (the last update's unexplained part), `infer(slot, look, act, tick)` (the step of §4.11.5 on that residual in the context of `look`, its active nodes counted as having taken part), `activeNodes`, `nodeCount`, `node` (a node's signature and strength); `push` takes the record's node keys. The analysis layer reads the node columns through `readonly.ts` (the `minds` observer: nodes held, agents with any, posited and strengthened).

#### 4.11.8 What nodes do, measured
`bench/founders.ts`, 100 founders on the full map, a 3 km disc, 40 days, with every founder's `hiddenCauseBias` set after tick 0 to 0 (the ablation) or 2, or left as the genome drew it (about half at or below 0). A description of what the code does, not the Phase 3 check: single seeds, no preregistered threshold, and animal deaths in single figures. *(Every founder's genome differs from 3.4's runs, because the genome now draws an eighth dial, so the bias-0 rows are not §4.10.9's.)*

| | Alive at day 10 / 20 / 30 / 40 | Deaths by cause | Water, kg | Mean pain, hourly | Salient residuals | Nodes posited / strengthened |
|---|---|---|---|---|---|---|
| seed 7, bias 0 | 64 / 37 / 20 / 1 | dehydration 64, starvation 13, animals 13, cold 9 | 732 | 0.142 | 5,871 | 0 / 0 |
| seed 7, genome | 60 / 32 / 17 / 1 | dehydration 62, animals 17, starvation 13, cold 7 | 624 | 0.139 | 4,792 | 119 / 88 |
| seed 7, bias 2 | 56 / 26 / 15 / 1 | dehydration 72, starvation 13, animals 8, cold 6 | 445 | 0.146 | 3,648 | 387 / 490 |
| seed 8, bias 0 | 81 / 47 / 24 / 10 | dehydration 57, starvation 25, animals 6, cold 1, old age 1 | 797 | 0.154 | 6,749 | 0 / 0 |
| seed 8, genome | 90 / 51 / 24 / 12 | dehydration 50, starvation 30, animals 5, cold 1, infection 1, old age 1 | 928 | 0.168 | 6,373 | 146 / 108 |
| seed 8, bias 2 | 83 / 40 / 17 / 8 | dehydration 64, starvation 21, animals 3, cold 2, infection 1, old age 1 | 502 | 0.135 | 4,728 | 452 / 693 |

- **With every founder at bias 2, fewer were killed by animals (8 against 13, 3 against 6) but they drank about 40% less water and more died of thirst**, so fewer were alive at day 20. Mean pain moved both ways. The genome's biases sit between.
- **Why less water, as far as a look at the nodes shows** (seed 8, day 10): a node's (node, act) key, at a thing's salience, takes up what one kind of act brings across all its targets (the tiredness of digging roots, for one), and a node is active wherever two of place, light and day length match, which is broad (§4.11.9). So a node that learned that consuming tires devalues drinking too, wherever it is active. The largest node associations seen were tiredness and hunger, not pain. That is this mechanism's cost of generalising, reported, not tuned (T4): whether nodes reduce harm where real hidden causes exist is the Phase 3 check's question (3.7), against this ablation.
- **Cost:** `bench/acts.ts` (500 founders, 2 days, interleaved with `main` twice): the mind 8.25–8.67 µs per agent-tick against 8.07–8.56, about +0.1–0.2 (few nodes exist in the first days; each active node adds two keys to an update and one lookup a candidate's act kind). Still over the budget of §1.7 (Q13).

#### 4.11.9 Known limits
- **Activity by two of three makes nodes broad.** A node posited at night in the long days is active at night in the long days everywhere, and fits every later salient residual there, so an agent's nodes divide mostly by light and season (twelve combinations) and place-specific nodes form only where light and season differ. An exact-match fit would make nodes place-specific; the design's reading (fit = active) was built, and 3.7 can revisit it with a log entry.
- **A node never stands for an act or a thing.** It is an unseen context; what follows acting while it is active is learned as (node, act) associations, which is all §4.3's entity model asks.
- **The trigger reads every channel.** Unexplained relief (food or warmth that no known key predicted) is set aside too, as §4.4's "food appearing" asks.
- Nodes are not merged, split or given up when they stop predicting anything; a node whose associations have gone to zero still takes part where it is active, and goes only when it is the weakest of sixteen.

### 4.12 Skills in acts (Phase 3.6) [provisional]

Written in 3.6 (2026-11-20, an [O] milestone, unattended) before the code. It wires §3.11's skills into §4.9.3's acts. Numbers marked [estimate] are remembered or reasoned, not tuned toward anything; none was set after an agent ran with skills. Code: `src/sim/mind/acts.ts`; a fast reader in `src/sim/body/skills.ts`.

**The rule** (§3.11). An act that works on a thing reads the body's skill at that act on that kind of thing, *s* = `skillLevel` (the practice curve, less what age has taken), once a tick before it works, and achieves `bySkill(novice, expert, s)` = novice + (expert − novice) × *s*, per second (a rate) or per try (a blow's or a rub's precision). After it works, the seconds it spent working on the thing are added as practice (`practice`), so a skill read this tick is the practice of earlier ticks. Walking to the thing is not practice, nor is searching a cell that has nothing left. **Skill never changes an act's effort**, so an expert spends the same energy a second as a novice and gets more for it, which is where its saving comes from. Strength, mass, mobility, arm use and tiredness still act as before (§4.9.2, §4.9.3); skill multiplies none of them.

**Which pair.** §3.11 keeps practice for four acts on 23 kinds of thing. As built, the act consume on a plant includes getting the food (picking, stripping, digging by hand, opening) as well as eating it (§4.9.3), and getting it is what limits the rate, so it reads and practises **consume × the species**; §3.11's pick up × a species is kept for an act that pulls or digs a plant up to carry it, which does not exist. Pick up of loose stone, fallen wood or a lying object is lifting, not a practised technique, and at ten-minute ticks its minute of handling changes nothing: **it gets no skill and records no practice** in this version.

| Act | Skill pair (§3.11) | What skill moves | Novice | Expert |
|---|---|---|---|---|
| consume, plant | consume × the species | kg an hour at a dense stand (§4.9.3's *rate*) | the expert's rate × a share by the kind of work: **picked** (berries, nightshade, greens) **0.7**; **stripped** (grass seed) **0.5**; **dug by hand** (tuber, bitter root, reed) **0.4**; **opened** (nuts) **0.3** | §4.9.3's rates: berries and nightshade 1.5, nuts 1, greens 1, grass seed 0.3, roots 0.5 |
| consume, carcass | consume × carcass | kg an hour | by hand 0.14 (0.7 of the expert's), with a keen edge 0.8 (0.4 of it) | by hand 0.2, with a keen edge 2 (§4.9.3) |
| strike, a lying object | strike × its material | precision of each blow (§2.15: the chance a flake comes off, and its edge) | 0.5 | 0.9 |
| strike, an animal | strike × its kind (deer, aurochs, wolf, big cat) | precision of each blow (§2.17: the share of its energy landing where it hurts) | 0.5 | 0.9 |
| manipulate, rubbing two pieces of wood | manipulate × wood | precision of each 2-minute rub (§2.16: energy × precision² makes the heat) | 0.5 | 0.9 |
| manipulate, striking two held things | manipulate × the material of the one struck (the second held) | precision of each blow | 0.5 | 0.9 |
| consume water, approach, avoid, explore, rest, sleep, pick up, drop | none | — | — | — |

**Why the experts' numbers are §4.9.3's.** §4.9.3's eating rates were set from what adult foragers achieve (Hadza returns, lowered for working by hand, `RESEARCH.md`), and adult foragers have practised for decades, so they are an expert's. A founder is a novice at everything (skills are `learned`, §3.11, T5), so **founders now eat more slowly than in 3.3–3.5 until they practise**: a novice digs roots at 0.4 of 3.5's rate. That is the honest reading of the old numbers, not a tune; viability is 3.7's (T4).

**Why these novice shares** [estimates]. Kaplan et al. (2000) sort forager foods into collected, extracted and hunted, with skill mattering least for the first and most for the last; Pretelli et al. (2022, `RESEARCH.md`): tubers and game need more skill than fruit. Children's returns on fruit come near adults' once body size is allowed for (Bird & Bliege Bird 2002; Blurton Jones & Marlowe 2002, as remembered), so an adult novice picking fruit or leaves gets most of an expert's rate (0.7); stripping seed heads is fiddlier (0.5); digging roots out by hand is extraction (0.4); opening hard nuts is the classic slow skill (chimpanzees take years to crack nuts well, Boesch & Boesch, as remembered; 0.3). Tearing meat by hand is mostly strength (0.7); cutting it from a carcass with a stone edge is a technique (0.4).

**Why precision 0.5 to 0.9** [estimate]. 0.5 was already the novice's (§2.15, §4.9.3). 0.9: practised stone-workers detach a flake with most blows that carry enough energy, and land most of a blow where they aim. On friction it gives, by arithmetic: an expert's 2-minute rub at 40 W × strength 1 delivers 4,800 × 0.81 = 3,888 J of heat against 2,500 needed on bone-dry wood, so an ember in about 77 seconds of rubbing, near §2.16's "about a minute" for real hand-drill fire; a novice's (1,200 J) never makes one. **The first ember needs a lot of practice and depends on strength:** precision must reach √(2,500 ÷ (4,800 × strength)): 0.72 at strength 1 (skill 0.55, about 400 life-hours, some 53 real hours of rubbing at 7.6 life-hours an hour), 0.75 for a founding man of strength about 0.92 (skill 0.63, about 84 real hours), 0.82 for a founding woman of about 0.77 (skill 0.81, about 340 real hours), and more on damp wood. Real hand-drill fire is known to take novices long practice; whether 40 W × strength (§4.9.3) is right for a technique that is more speed than force is a question for a Fable look, not changed here. Struck animals: an expert lands 1.8 times a novice's energy a blow, so a lone striker with a 1 kg cobble (§2.17) needs about 25 blows for a deer rather than 45.

**Cost.** One read (*s*) and one write (practice) per working act a tick, through a reader that keeps the skill columns between ticks (`createSkillAccess`), with the same arithmetic as the doors.

**Tests** (`tests/unit/skills-in-acts.test.ts`): a practised eater eats faster than a novice at the same stand, by bySkill's share; eating adds its working seconds as practice to consume × that species and nothing to other pairs, and nothing in the tick a body is spawned; searching an empty cell adds none; a novice's rub never makes an ember on dry wood and an expert's does; an expert's blows on stone flake more often than a novice's; practice from striking an animal goes to strike × its kind; effort is the same for a novice and an expert.

**What skills do, measured** (`bench/founders.ts`, 100 founders on the full map, a 3 km disc, 40 days, genomes' own biases, against `main` before 3.6, which reproduces §4.11.8's "genome" rows exactly). A description of what the code does, not an emergence check: single seeds, no preregistered threshold.

| | Alive at day 10 / 20 / 30 / 40 | Deaths by cause | Eaten, thousand kcal | Bitter root, kg | Water, kg | Mean pain, hourly | Best eating skill of the living, day 10 / 20 / 30 |
|---|---|---|---|---|---|---|---|
| seed 7, before | 60 / 32 / 17 / 1 | dehydration 62, animals 17, starvation 13, cold 7 | 3,596 | 1,853 | 624 | 0.139 | — |
| seed 7, skills | 73 / 39 / 17 / 0 | dehydration 53, starvation 29, animals 12, cold 6 | 2,407 | 851 | 569 | 0.091 | 0.55 / 0.65 / 0.77 |
| seed 8, before | 90 / 51 / 24 / 12 | dehydration 50, starvation 30, animals 5, cold 1, infection 1, old age 1 | 4,472 | 2,590 | 928 | 0.168 | — |
| seed 8, skills | 90 / 58 / 22 / 8 | starvation 44, dehydration 35, animals 11, cold 1, old age 1 | 2,849 | 1,119 | 729 | 0.082 | 0.42 / 0.62 / 0.79 |

- **Novice founders eat about a third less, and more of them starve** (29 and 44 against 13 and 30); fewer die of thirst, and more are alive at day 20, fewer at day 40. That is the expected cost of starting every founder at zero skill with the experts' numbers taken from adult foragers (above), not a viability tune; viability is 3.7's.
- **They eat about half as much bitter root** (poison units 873 and 1,136 against 1,872 and 2,623) and their mean pain is about half. Bitter root and tubers are both dug (a novice's 0.4), but the mix moved from bitter root toward tubers (1,597 kg against 1,383 on seed 7); why was not looked into.
- **Skill rises quickly at what is done most**: the living's best eating skill is about 0.4–0.55 by day 10 and about 0.8 by day 30, nearly all of them above 0.3 by day 20 (§3.11's curve: hours on the life clock, and learners spend much of the day eating). Striking and rubbing stay near 0 (striking skill 0.01, rubbing wood 0.02–0.08); **no ember was made** in either run, as the arithmetic above says for skills this low. Blows on animals 81 and 70, none killed.
- **Cost:** `bench/acts.ts` (500 founders, 2 days, interleaved with `main` twice): the mind 6.68 and 7.48 µs per agent-tick against `main`'s 7.66 and 6.51, within the machine's run-to-run spread; decisions per agent-tick 0.238 against 0.241.

### 4.13 Prepared learning about food and gut illness (Phase 3.6b) [provisional]

Written in 3.6b (2026-11-20, an [O] milestone, unattended) before the code. The owner's answer to Q12 (D-056): option (b), on his condition that it depend on hunger ("agents should not be picky when starving"). It makes §4.7.7's last bullet concrete. Code: `src/sim/mind/memory.ts` (the second kernel), `src/sim/mind/dials.ts` (the dial), `src/sim/mind/interoception.ts` (the gut's part of pain), the genome's list in `body/genetics.ts`. Nothing here names a kind of thing: the kernel reaches back to *acts of eating and drinking*, whatever was eaten or drunk, and every association still starts empty (T5).

**What real animals do.** Mammals tie gut illness to what they ate or drank hours before far more readily than to anything else (Garcia & Koelling 1966; Garcia, Ervin & Koelling 1966): a rat made ill hours after drinking flavoured water avoids the flavour after one pairing, while a shock at the same delay teaches nothing about the flavour, and illness teaches little about lights and sounds. Two things set it apart from ordinary learning: **its reach** (aversions form with delays of hours, where other learning needs seconds) and **its belongingness** (the long reach joins only ingestion to illness). Both are built here; nothing else is.

**ALIBI** (carried by the dial): plants defend themselves with poisons that act hours after they are eaten (§2.7), and water and carcasses carry microbes that sicken the gut (§2.14), in a world where no one else exists; a mind that links its gut's illness to what it last swallowed, over the hours a gut takes, eats less of what poisons it.

#### 4.13.1 The gut's part of pain (interoception)
Gut illness in these bodies is felt on the pain channel (§4.7.4): an acting plant poison (strength ÷ 4, §4.9.2) and a gut infection (§3.10) add to the pain of wounds, burns, breaks, strains and wound infection. Fever also moves the cold channel and vomiting empties the gut (hunger), but both have other causes too. Interoception now also reports **the part of pain the gut adds**: *u* = pain − the pain the same body would feel with no poison acting and no gut infection. It is not a ninth drive channel (§4.2's list is closed): nothing values it, and it enters choice nowhere. It is what lets the kernel below keep to its belongingness, as visceral and somatic pain run on different nerves in real bodies (the vagus and area postrema against the somatic nociceptors). *u* is read as an act begins and as it ends.

#### 4.13.2 The second kernel
At an act's end whose error is salient (§4.10.3's gate, unchanged), the error's **gut part** is the pain error δ_pain limited to what the gut's own change Δ*u* (from the act's start to its end) could account for: δ_gut = min(δ_pain, Δ*u*) when both rise, max(δ_pain, Δ*u*) when both fall, and 0 when they disagree. So a bite or a burn felt hours after a meal (Δ*u* = 0) gives δ_gut = 0, and a poison felt while a wound heals gives only the poison's part.
- Every record in the buffer gets the general credit as before (*e* δ on all eight channels, *e* = 2^(−age ÷ `traceHalfLife`)).
- **A record whose act was consume** (eating a plant or meat, drinking water: §4.9.3) also gets, on the pain channel, (*e*_gut − *e*)⁺ × δ_gut, with *e*_gut = 2^(−age ÷ `gutTraceHalfLife`), cut off past 6 half-lives as *e* is. So for the gut part of the error an ingestion record's eligibility is the larger of the two kernels, and everything else about it is unchanged.
- This extra credit is kept apart from the record's general credit (one number a record, `epiGut`), because it belongs to **what was swallowed, not where**: when the record leaves the buffer, the (target, consume) key's "later" moves toward the general credit plus the extra on pain, while its place key and its nodes' keys get the general credit only, as in §4.10.3 and §4.11.3.
- Both rises and falls of gut pain are credited, by the same rule as every other delay: a gut pain that falls hours after a meal makes that meal's later pain smaller (rats do learn preferences for flavours paired with recovery from illness, Green & Garcia 1971, more weakly). In these bodies a poison's onset is a jump in one tick and its clearing a slow fall (half-life 6 hours, §4.9.2), so onsets are salient and clearings mostly are not.
- Gut infections are not caught: their pain grows over days from 0.03 (§3.10), so no single act's change is salient and the records are gone (§4.7.7's limit, still a property of the world).

**Worked case.** Bitter root's poison is felt 4 hours after eating (§2.7). With `traceHalfLife` 1 hour, a novel root eaten once and followed 4 hours later by pain 0.4 would learn a later pain of 0.4 × 2⁻⁴ × 0.8 = 0.02; with `gutTraceHalfLife` 6 hours, 0.4 × 2^(−4/6) × 0.8 = 0.20.

#### 4.13.3 The dial: `gutTraceHalfLife`
Hours, **0–24**, neutral **0**: at 0 (or at any value no longer than `traceHalfLife`) no extra credit is ever given and the mind is exactly the mind of 3.5. 24 hours is the most the buffer can use, since a record leaves it after about a day of acts (§4.10.3). Founders draw each allele **uniformly from 0 to 12 hours**, so expressed values run from about 0 to 12 and centre near 6; developmental noise sd 0.25 h, mutation sd 0.5 h. A pipeline without genetics uses 0 (a mind without a genome is 3.5's).
- **Why not centred on 0**, as `hiddenCauseBias` is (§4.11.6, D-005)? That rule is for dials that could produce a hoped-for outcome; the chains of §7 that this dial feeds are §7.1's learned foraging only, like `traceHalfLife` and `learningRate`, whose founders were drawn wide around working values. The owner's answer was "a heritable dial founders draw widely" (Q12 (b), D-056). It is not survival-critical (the general kernel remains), so this is not a viability choice. Founders near 0 are few (both alleles must be low); evolution can take it to 0 by mutation. A judgment call listed for a Fable look.

#### 4.13.4 Hunger: starving agents are not picky (the owner's condition)
Choice weighs every prediction by the drives of now (§4.7.10): V = Σ [*d*² − clamp(*d* + μ, 0, 1)²] − …, so relief from hunger is worth more the hungrier the body, and a learned later pain costs the same at any hunger. A food predicted to relieve hunger by 0.25 and to bring a later pain of 0.3 is worth 0.25 × (2*d* − 0.25) − 0.09: below 0 at hunger *d* under about 0.31, so a mildly hungry body passes it by for an untried act, and 0.32 at hunger 0.95, above any untried act's curiosity bonus (0.06 at `curiosity` 0.3). **No change to choice is needed**, and none is made; `tests/unit/taste-aversion.test.ts` shows it on a hand-built mind whose aversion was learned through the kernel: a starving agent eats the food it learned to avoid when nothing else is in reach, the same agent mildly hungry does not, and starving with a harmless food also in reach it eats the harmless one. Had the test failed, the fix would have gone to how predicted illness is weighed against hunger (D-056), not to the learning.

#### 4.13.5 Tests
`tests/unit/taste-aversion.test.ts`: the hunger condition above; the gut part of a pain rise is credited to an earlier meal at the long kernel, while the same rise from a wound gets only the general kernel; a meal's place gets only the general credit; at `gutTraceHalfLife` 0 (or no longer than `traceHalfLife`) the mind learns exactly what 3.5's did; drinking counts as ingestion; interoception's gut part is all of a poisoned body's pain and none of a wounded one's; the dial is on the genome with founders as above. The test of the hunger condition passed as first written, with no change to choice.

#### 4.13.6 What the second kernel does, measured
`bench/founders.ts`, 100 founders on the full map, a 3 km disc, 40 days, with the genomes' `gutTraceHalfLife` (about 0–12 h) against every founder's set to 0 after tick 0 (the ablation; same genomes otherwise). A description of what the code does, not the Phase 3 check: single seeds, no preregistered threshold. *(Every founder's genome differs from §4.12's runs, because the genome now draws a ninth dial.)*

| | Alive at day 10 / 20 / 30 / 40 | Deaths by cause | Bitter root, kg | Poison units | Poisonous plants' share of plant kg, days 1–8 → 21–28 | Mean pain, hourly |
|---|---|---|---|---|---|---|
| seed 7, genome | 69 / 31 / 5 / 0 | dehydration 63, starvation 22, animals 12, cold 3 | 652 | 662 | 24% → 30% | 0.082 |
| seed 7, ablation | 74 / 31 / 10 / 0 | dehydration 58, animals 19, starvation 18, cold 5 | 766 | 781 | 24% → 29% | 0.077 |
| seed 8, genome | 95 / 53 / 17 / 2 | dehydration 46, starvation 44, animals 5, cold 2, old age 1 | 872 | 897 | 24% → 31% | 0.071 |
| seed 8, ablation | 93 / 48 / 18 / 2 | dehydration 44, starvation 40, animals 10, cold 2, infection 1, old age 1 | 736 | 759 | 28% → 30% | 0.059 |

- **What is learned:** at day 10 the living's (bitter root, consume) keys hold a later pain of 0.010 and 0.017 (seeds 7 and 8) against 0.003 and 0.005 in the ablation, about three to four times as much, and specific: tubers' and greens' stay within ±0.002 in both. So the kernel ties the root's delayed illness to the root, as built.
- **What is done: no measurable change.** Bitter root eaten and poison taken moved in opposite directions on the two seeds, and the poisonous plants' share of what was eaten rose a little over the run with the kernel and without it (from about a quarter to about 30%). A later pain of 0.01–0.02 is small against the root's hunger relief for bodies that are hungry most of the time (novices, §4.12), and §4.13.4's arithmetic says hunger outweighs it, as the owner asked.
- **Why the learned pain is small, as far as the arithmetic shows:** a novice digs bitter root at about 0.2 kg an hour (§4.12), so an act of eating it (at most 2 hours) takes in at most about 0.4 units of poison, felt 4 hours later as a pain step of about 0.05–0.09 for a 50–60 kg body (strength ÷ 4, §4.9.2), at or below the gate of a salient error (0.08 summed over channels, §4.10.3). Most doses therefore come due as steps neither kernel credits, and poison acting across hours builds pain gradually. Faster eaters (skill rises toward 0.8 by day 30) take in bigger doses and steps. This is a property of this world and mind, reported, not tuned (T4); whether agents learn to avoid delayed-toxic plants at a measurable rate is the Phase 3 check's question (3.7, `ROADMAP.md`), with this ablation.
- **Cost:** `bench/acts.ts` (500 founders, 2 days, run beside `main` on the same two cores): the mind 8.68 µs per agent-tick against 9.10, decisions per awake agent-tick 0.252 against 0.259: nothing measurable. In `tests/unit/minds.test.ts` four seeds of 30 agents pooled sat at 0.304 decisions per awake agent-tick (0.293 with the kernel off on the same genomes; `main`'s eight seeds 0.271), above that test's bound of 0.3; the pool is now eight seeds (0.290), and bench/acts.ts stays the measure of record (D-058).

#### 4.13.7 Not in this version
- **Vomiting and fever** as signals for the second kernel: both follow gut illness, but an emptied gut reads as hunger and fever as cold, which have other causes; only the gut's part of pain is read. The general kernel still credits them.
- **Gut infections** (above): their onset is slow, so nothing is salient and the records are gone.
- **No change to the salience gate** for gut errors: a second gate would be a further change to learning, outside what D-056 asked; 3.7's diagnosis may revisit it with a log entry.

### 4.14 Viability (Phase 3.7) [provisional]

Written in 3.7 (2026-11-20, an [F] milestone run on Opus, unattended), after measuring what founders die of and before changing any code (`GUARDRAILS.md` §4; T-017). Viability is the one target besides plausibility that tuning may aim at (T4), and every change is logged. Nothing here is aimed at a social outcome or at any of Phase 3's checks.

#### 4.14.1 What founders died of, and why
Before 3.7, thirst killed more founders than anything else in every run since 3.4 (§4.10.9, §4.11.8, §4.13.6). `experiments/P3-viability/thirst.ts` follows every founder tick by tick (seed 7, 100 founders, a 3 km disc, 40 days) and measures the chain thirsty → water in reach → drinks → learns that drinking relieves thirst → remembers where → goes back. For the 64 learners that died with thirst at its limit:

| Link | Measured |
|---|---|
| Water in reach | started a median 807 m from water, 24 of 64 within 400 m (the range water is seen at, §4.8); 80% of their thirsty ticks (thirst > 0.3) had no water within 400 m |
| Search | of the acts they began while thirst was above 0.5, eating 45%, explore 3% |
| Drinks | 39 of 64 never drank |
| Learns, remembers | 17 of 64 held a (water, consume) association predicting a fall in thirst; 9 of 64 remembered a water cell (30 and 30 of the 36 that died of something else) |

Starting every founder within about 800 m of water (a 500 m disc) still left 59 and 42 of 100 dying of thirst (seeds 7 and 8), so placement is not the broken link. Two causes (T-017): **bodies got no water from food** (§4.9.9 listed it as not built), which a body mechanism fixes (§4.14.2); and **nothing makes a body with a pressing need try what it has never tried, or search**: an untried act is valued at the prior, like every other untried act, and known food predicts hunger's relief, so a learner keeps to the food it knows. That second cause is in the mind and goes to the owner (Q14, `STATUS.md`); nothing in the mind was changed.

#### 4.14.2 Water in food (a body mechanism)
Each plant species in §2.12's catalogue has a **water share**, the part of a fresh kilogram that is water, and lean meat has one; eating takes that water into body water through `drink` (§3.9; an audited inflow) as the food is swallowed. The stomach already held the food's whole mass and kcal per kg were already per fresh kilogram, so nothing else changes; a surplus passes as urine (§3.9). [Estimates from food composition tables remembered, checked against 1 − kcal per kg ÷ 3,800, the energy of a kilogram of starchy dry matter:]

| grass seed | tuber | berry | nut | greens | bitter root | nightshade | reed | meat |
|---|---|---|---|---|---|---|---|---|
| 0.10 | 0.74 | 0.85 | 0.05 | 0.90 | 0.60 | 0.85 | 0.75 | 0.72 |

ALIBI: a body that eats a juicy fruit takes in its water whether or not anyone else exists. *(Added without waiting, D-034: a body mechanism; the owner is told.)*

#### 4.14.3 After water in food
`bench/founders.ts`, 100 founders, a 3 km disc, 40 days; a description, not one of Phase 3's checks (no preregistered threshold).

| | Alive at day 10 / 20 / 30 / 40 | Deaths by cause | Eaten, thousand kcal | Plant kg eaten / water drunk, kg |
|---|---|---|---|---|
| seed 7, learners | 98 / 91 / 46 / 3 | starvation 58, animals 22, cold 16, infection 1 | 4,787 | 6,318 / 224 |
| seed 7, blank | 95 / 90 / 0 / 0 | starvation 88, animals 9, dehydration 3 | 883 | 1,248 / 71 |
| seed 8, learners | 96 / 93 / 42 / 14 | starvation 73, cold 6, animals 5, dehydration 1, old age 1 | 4,074 | 5,456 / 268 |
| seed 8, blank | 98 / 98 / 0 / 0 | starvation 94, dehydration 4, animals 1, old age 1 | 896 | 1,462 / 24 |

- **Thirst no longer kills** (1 of 200 learners, 7 of 200 blank minds); the bodies took about 4,500 and 3,900 kg of water from food (seeds 7 and 8) and drank 224 and 268, about 1.5–1.7 kg a day each from food: fresh roots and greens carry most of what a body loses in a mild spring. Learners now drink little.
- **Starvation is the first cause of death.** Learners eat about five times what blank minds do and outlive them (46 and 42 of 100 alive at day 30 against none), but most starve between days 20 and 35, when their fat runs out (§3.8: a lean founder carries some 30–40 days of it): novices at everything (§4.12) ate about 1,550–1,800 kcal a day. Of the consume acts learners began, 29% and 41% failed (nothing eaten in the first tick: a plant seen whose food was gone), as did 38–39% of blank minds'.
- **More live into the compressed winter, and cold kills more** (16 and 6). Founders start at the spring equinox; day 36 is the winter solstice, and a naked body cannot keep warm on a clear winter night in the open (D-041). Fire, rock shelters and hides are things to learn; none was learned in 40 days.
- **Bitter root is a quarter to a third of what learners eat** (2,014 and 1,777 kg), and its share rose over the run on both seeds, as without water in food (§4.13.6).

#### 4.14.4 What is left
*(Rewritten in 3.7b, 2026-11-20.)*
- **Q14 (the owner):** search and trying the untried when a drive is pressing (§4.14.1). With water in food it no longer decides who dies of thirst. **It does not decide who starves either** (§4.14.5: the best food within 1.5 km is barely better than within 400 m), so it is no longer viability's question; it stays §7.1's first link and the owner's. *Answered 2026-11-21 (D-061): build (b) and (c), each a heritable dial; 3.7c writes the design here first.*
- **Starvation:** measured in 3.7b (§4.14.5); its first broken link is the energy an hour of work returns against what the hour costs. Whether that is a miscalibration or a true limit of naked, toolless, fireless novices is ambiguous, so nothing changed: Q15, for the owner (T-018). *Answered 2026-11-21 (D-062): (b) with (c); a true result if founders still starve after them; 3.7c.*
- **Cold:** not changed. The season founders start in and the climate setting are world choices that would be viability tunes; none is made before learners can feed themselves.
- **Old age counted twice** (D-045): not measurable until bodies live to old age.
- **Persistence for five generations** cannot be measured in Phase 3 (D-060): no woman is fertile under the present energy balance (`experiments/P3-minds-exit/results.md`, the births reading), and births need mating and nursing, doors only Phase 4's acts call (§3.13). It moves to Phase 4's exit; Phase 3's exit keeps a single-generation viability check in its place (`ROADMAP.md`).
- **Phase 3's four checks** were preregistered and run in 3.7b (`experiments/P3-minds-exit/`): foraging efficiency over a lifetime and a measurable base rate of spurious nodes pass; avoidance of delayed-toxic plants and harm reduced by nodes fail; nodes do form.

#### 4.14.5 Starvation's links (3.7b)
`experiments/P3-viability/starvation.ts` follows every founder tick by tick (100 founders, a 3 km disc, 40 days, seeds 7 and 8) and measures the chain hungry → food in reach → chooses to eat it → eats it at some rate → eats enough for what the body spends. For the learners that starved (63 and 73 of 100; the line is lean mass at 2/3 of built lean, §3.8):

| Link | Seed 7 | Seed 8 |
|---|---|---|
| Energy a day (median): in / out, kcal | 1,379 / 4,048 | 844 / 3,889 |
| Hours a day (median): awake / asleep / food going down | 20.3 / 3.7 / 13.7 | 20.8 / 3.2 / 11.5 |
| Awake time consuming | 71% | 61% |
| Handling rate: kcal an hour in which food went down (median) | 99 | 92 |
| Best rate in reach, at its own skill and rested: within 400 m / within 1.5 km | 281 / 292 | 243 / 259 |
| ... not counting the poisonous plants, within 400 m | 199 | 155 |
| An expert's best within 400 m | 516 | 517 |
| Tiredness while food went down (mean) | 0.82 | 0.77 |
| Hours of work a day to cover what it spent, at the best rate within 400 m | 14.1 | 15.0 |
| Acts begun while hunger > 0.5: consume / explore | 44% / 2% | 47% / 9% |
| Consume acts on a target beyond 400 m (remembered places) | 692 of 25,620 | 647 of 28,751 |
| Consume acts failed (whole population), days 1–15 → after day 20 | 42–58% → 0–20% | 54–71% → 0–12% |

- **Food in reach is not the broken link:** food that could be eaten is within sight nearly everywhere founders are, and searching wider would barely help: the best rate within 1.5 km is 4–7% above the best within 400 m. Search (Q14) does not decide who starves.
- **Choosing to eat is not the broken link:** starving learners eat for 11–14 hours a day and spend 60–75% of their waking hours on consume acts. Failed acts (a plant seen whose food was gone or not bearing) cost about five minutes each and fall away after day 20.
- **The broken link is the economics of an hour's work.** Digging is moderate effort, 4.1 × basal (§3.8): about 190–250 kcal an hour for a founder, some 125–165 more than standing. A novice digging tubers by hand, rested, takes in 0.2 kg × 600 digestible kcal = 120 kcal an hour, less than the work costs; an expert 300. Bitter root, the richest root (1,200 digestible kcal a kg), gives a novice 240 and an expert 600, and is a quarter to a third of what learners eat. After hours of digging, tiredness of about 0.8 slows hand work by 40% (×(1 − ½ tiredness), §4.9.2), so the rate realised is 92–99 kcal an hour against 240–280 possible at the founder's own skill rested. A body that must dig 14–15 hours to cover what digging costs cannot, so learners dig 12–14 hours, sleep 3–4 (sleep is an act the mind chooses, and nothing in the body forces it), spend 1.5–2 times a Hadza forager's day (§9), and lose 2,700–3,000 kcal a day.
- **Interoception:** hunger is half the gut's emptiness and half the fat's depletion (§4.9.1), so a body eating to the end starves at a hunger of about 0.5–0.8; no starving learner's hunger reached 0.9.
- **Classification: ambiguous (T-018), so Q15 goes to the owner and nothing changed.** It is (b), a miscalibration, if eating by hand returns less than it should: §2.12 names real foraging return rates as a Phase 3 calibration target, and the rates by hand (§4.9.3, §4.12) are estimates "after Hadza returns, from memory", for foragers who dig with sticks and cook. It is (d), a true result, if naked novices with no edge, no stick and no fire cannot live on raw wild roots, which is close to Wrangham's argument that humans cannot live on raw wild food. The faster foods the world has need what founders lack: meat with a keen edge returns about 2,700 kcal an hour against 270 by hand (§4.9.3), digging with a stick is not physics yet, and cooking is not built (§4.9.9).

### 4.15 Search under need, restlessness, and starvation's calibration (Phase 3.7c) [provisional]

Written in 3.7c (2026-11-25, an [F] milestone run on Opus, unattended) before the code. It builds the owner's answers to Q14 (D-061: two mind mechanisms, each its own heritable dial) and Q15 (D-062: calibrate the rates by hand against measured science, logged before the change, then add a digging stick and a sleep limit; if founders still starve, report it). The calibration is logged in `TUNING_LOG.md` T-019 before any code changed. Code: `src/sim/mind/choice.ts` and `dials.ts` (the two dials, on the genome in `body/genetics.ts`), `src/sim/mind/acts.ts` (the stick, tiredness on hand work), `src/sim/body/sleep.ts` and `src/sim/mind/mind.ts` (the limit). Nothing here names a kind of thing a mind should look for: no water, no food, no stick (T6).

#### 4.15.1 The untried is worth more when a need presses (Q14 (b))
At a choice, after every candidate is predicted (§4.10.5), the mind takes for each channel *c* the most any candidate is predicted to relieve it, *R*_c = min(*d*_c, max(0, max_i −μ_i,c)), and the **unmet need** *N* = max_c (*d*_c − *R*_c): how much of the most pressing drive nothing it knows of is expected to take away. Each candidate's curiosity bonus becomes **(`curiosity` + `needCuriosity` × *N*) × √*v***, so an untried act (*v* at the prior) gains the most and a well-known one (*v* small) almost nothing. Everything else in §4.10.5 is unchanged. *N* reads all eight channels: whatever the need, information about an untried option is worth more the less the known ones meet it. (Mating and separation are 0 until Phase 4; whether they should count is Phase 4's to look at, listed in §4.15.8.) The blank predictor's minds read the default dials, at which this does nothing, so the random-policy baseline is unchanged.

ALIBI (on the dial): for any lone forager, information about an unknown option is worth more the less the known ones meet a need (trying an option whose outcome is unknown can only pay where the best known outcome leaves something unmet), whether or not anyone else exists.

#### 4.15.2 Restlessness (Q14 (c))
The candidate **explore** (walk on a heading, §4.9.3) gains **`restlessness` × max(*d*_hunger, *d*_thirst)²** in value: at `restlessness` *r* a walk is worth a share *r* of what relieving the more pressing of the two intake drives entirely would be. Only the intake channels, because that is where the effect was measured: food- and water-deprived animals move more (the deprivation-induced activity of rats in running wheels and open fields; Campbell & Sheffield 1953, Sherwin 1998's review, as remembered). Nothing ties it to water or to any thing.

ALIBI (on the dial): an animal short of food or water that moves on from where it is meets new places, and new food and water, more often than one that stays, whether or not anyone else exists; one that moves too much spends what it lacks.

#### 4.15.3 The two dials
Each joins the genome after `gutTraceHalfLife` (D-047's machinery). A pipeline without genetics, and the blank predictor, use **0** for both, the neutral value, so every earlier test and the random baseline stand.

| Dial | Range | Neutral | Founders' alleles | Noise sd | Mutation sd |
|---|---|---|---|---|---|
| `needCuriosity` | 0–4 | 0 | uniform 0–2 | 0.05 | 0.1 |
| `restlessness` | 0–2 | 0 | uniform 0–0.5 | 0.02 | 0.05 |

**Why these founders' ranges** [provisional, judgment calls for a Fable look]: wide from the neutral 0 up, as for `gutTraceHalfLife` (§4.13.3): both feed §7.1's learned foraging ("drives → exploration"), not a hoped-for social outcome, so D-005's centring on 0 does not apply. At `needCuriosity` 2 an untried act under an unmet need of 0.5 gains 0.2 (with the prior √*v* = 0.2), about what eating that lowers a hunger of 0.7 by 0.15 is worth (0.19), against curiosity's 0.06 at founders' mean; at 0 nothing changes. At `restlessness` 0.5 a walk under a drive *d* is worth *d*²/2, half of relieving that drive entirely; much above that a walk would outvalue nearly any known relief, and deprived rats still eat when food is put before them. Neither range was set after a run.

#### 4.15.4 Rates by hand, read at the source (Q15 (b))
Sources read this session (`RESEARCH.md`): Hawkes, O'Connell & Blurton Jones (1995), *Hadza children's foraging* (Current Anthropology 36: 688–700), tables 4–6 and text, in-patch rates (picking or digging time, walking excluded); Blurton Jones, Hawkes & Draper (1994), the !Kung and Hadza returns; Motes-Rodrigo et al. (2019), *Chimpanzee extractive foraging with excavating tools* (PLoS ONE 14: e0215644), whose introduction summarises primates digging by hand; Bernard's notes on dynamic work (after Bernard & Kenney) for how long work can be kept up. Chimpanzee feeding rates and any human digging without a stick were not found in what could be reached.

| Rate | Measured | Before | After |
|---|---|---|---|
| Picked (berries, nightshade), an expert's kg an hour | Hadza adults picking *Salvadora* 1.24 (women 1.28), *Cordia* 2.77, timed picking only (Hawkes et al. 1995, table 5) | 1.5 | **1.5**, within |
| Picked, a novice's share | Hadza children 0.89 and 1.53: 0.72 and 0.55 of adults, "50 to 70%", with no effect of age among children (ibid.) | 0.7 | **0.7**, within |
| Greens, nuts, grass seed | not found | estimates | unchanged, [estimate] |
| Dug roots with a digging stick, an expert's | Hadza women digging //ekwa, in patch: 1.23 (Ilomo 1988), 2.02 and 2.20 (1985) (ibid., text and note 13) | none | **1.8**, the mean of the three (§4.15.5) |
| Dug roots by hand, an expert's | no measurement found. Baboons and geladas dig storage organs by hand to under 10 cm, Japanese macaques to 16 cm, chimpanzees at Bossou and Tongo by hand; naive captive chimpanzees dug buried fruit by hand in 90% of bouts, effectiveness not measured (Motes-Rodrigo et al. 2019) | 0.5 | **0.5**, [estimate], now 0.28 of the stick's |
| Dug, a novice's share | Hadza children over 7–8: makalita 0.60, //ekwa 0.31 (ibid.): //ekwa 0.17–0.26 of women's, from bodies smaller and weaker than an adult novice's, so an adult novice's share lies above it | 0.4 | **0.4**, above children's |
| How tiredness slows hand work | the accepted limit for an 8-hour working day is 33% of maximal aerobic capacity, and work above it can be kept up for 10^(4 − 4 × share) minutes (Bernard, after Bernard & Kenney): digging at 4.1 × basal (§3.8) is about 43% and 48% of the men's and women's mean capacities in the same source (38 and 31 ml/kg/min), kept up for about 190 and 120 minutes | × (1 − ½ tiredness) | **full pace while tiredness < 1; × 0.75 at 1** |

- **Tiredness.** Continuous digging adds 1.9 load-hours an hour (§3.11), so tiredness reaches 1 after about 3 hours at capacity 1 (§4.9.2), inside the endurance times above (longer for bodies of higher capacity, as for fitter people). So tiredness 1 is read as *past the endurance time of the work*: until then the pace holds, as the endurance model says, and past it the pace falls to what an 8-hour day allows, 33% ÷ 43–48% ≈ 0.7–0.77, taken as **0.75**. Picking is light work (2.2 × basal), which adds no load, so it never tires hands. *Walking's* slowing (× (1 − ½ tiredness), §4.9.2) is not hand work and is unchanged here; a Fable look should weigh it against the same source.
- **What did not change, and why:** the rates by hand the world already had are within what was measured for picking, and for digging no measurement without a stick exists to move them toward. A novice digging tubers by hand still takes in about 120 kcal an hour (§4.14.5); what changes for a digger is the stick and the pace held for hours.

#### 4.15.5 A held stick digs (Q15 (c))
When a body eats a plant whose food is dug (the species whose food is a standing stock in the ground: tuber, bitter root, reed, §2.12) and holds a **piece of wood at least 0.5 m long**, it digs at the stick's rates: an expert's **1.8 kg an hour** at a dense stand (Hadza women, §4.15.4), a novice's **0.4** of it (0.72), the same share as by hand; otherwise by hand (0.5 and 0.2). Effort (moderate), the skill pair (consume × the species, §4.12), what is swallowed and the stomach's limit are the same as by hand; a stick changes only how fast the food comes out of the ground, as an edge changes only how fast meat comes off a carcass (§4.9.3). Sticks lie in every cell with small wood (0.3–1.5 m, §2.15), so most pieces a body picks up there are long enough. Length 0.5 m [estimate]: enough to reach and lever below the 10–16 cm hands reach, gripped with both hands; a stick's thickness and point are not modelled.

ALIBI: a rigid rod held in the hand reaches deeper than fingers and levers soil apart, whoever holds it; chimpanzees at Ugalla leave sticks worn by digging where they ate storage organs (Hernandez-Aguilar et al. 2007, as summarised by Motes-Rodrigo et al. 2019).

#### 4.15.6 Sleep a body cannot refuse (Q15 (c))
When an awake body's **sleep pressure *S* is at or above 0.78** as a tick begins, its act ends and it **sleeps**, whatever its mind would choose: the act that ended is learned from as any other (§4.10.2), and the sleep is an ordinary sleep act (§4.9.3), marked as one the body could not refuse. Such a sleep is ended by a rise in pain, as any sleep is, or by the usual end (sleepiness ≤ 0.17, or 12 hours), but **not by another drive crossing 0.8** at the hour (§4.9.4) [from memory: recovery sleep after deprivation is deeper, with higher thresholds for waking]. A sleep the mind chose keeps 3.3's rules.
- **0.78** is process *S* after **24 hours awake** from the model's lower threshold: 1 − 0.83 × e^(−24/18.2) [estimate within the sources]: Goel, Rao, Durmer & Dinges (2009, Seminars in Neurology 29: 320–339) describe lapses that grow as waking passes 16 hours and "ultimately ... progress to full and sustained sleep onset", in total and in chronic partial deprivation alike, and an effort to resist sleep that "ultimately cannot prevent intrusions of sleep initiation into wakefulness"; a night without sleep is taken as the point past which it cannot be refused. The model's ordinary upper threshold, 16 hours awake, is about 0.655.
- A body sleeping 3–4 hours a day, as starving learners did (§4.14.5), reaches *S* of about 0.75–0.78 at the end of its waking hours, so the limit may bind only at the edge. It was set from the sources, not from what founders do.

ALIBI (in `sleep.ts`): the pressure to sleep that builds in a nervous system while it is awake ends by taking over, whether or not anyone else exists.

#### 4.15.7 Tests
`tests/unit/need-search.test.ts`: with a pressing drive that no known act relieves, an untried act gains `needCuriosity` × *N* × √*v* and a known one less; with the drive relieved by a known act, *N* falls and so does the gain; at `needCuriosity` 0 choice is exactly as before; restlessness raises explore's value by *r* × max(*d*_hunger, *d*_thirst)² and nothing else's, and not for pain or cold; both dials on the genome with founders as above; the blank predictor is unchanged. `tests/unit/skills-in-acts.test.ts` (added to): a body holding a stick of 0.5 m digs tubers 3.6 times as fast as by hand, one holding a 0.3 m piece does not, and a stick does nothing for berries; hand work keeps its pace below tiredness 1 and falls to 0.75 at it. `tests/unit/sleep-limit.test.ts`: a body past the limit falls asleep whatever it was doing and is marked so, and one under it walks on; a sleep it could not refuse is not ended by thirst crossing 0.8 at the hour, a chosen sleep is, and pain ends both (a body still past the limit then sleeps again); removing the rule fails the test. Two older tests had let a real mind act before measuring (a body in a fire, an expert's hands) and now fix what they measure (no minds; empty hands). `tests/unit/minds.test.ts`'s decision-rate bound moved from 0.3 to 0.4 (§4.15.9).

#### 4.15.8 Not in this version
- **What is in hand is not a cue in learning.** Perception leaves held things out (§4.8) and keys are (target, act) with the context of the place, light, season and salient things (§4.10.2), so a mind cannot learn that digging *with a stick* pays, only that digging pays more on average while it happens to hold one; the same is true of an edge and meat since 3.3. Making what is held a cue would be a change to perception and learning, a mind mechanism for the owner; it is not made here. *(The owner chose it for Q16 (D-064); built in 3.7d, §4.16.)*
- Sticks are not shaped, sharpened or hardened in fire; any piece of wood 0.5 m long digs alike.
- Walking's slowing by tiredness (§4.9.2) is unchanged; see §4.15.4.
- Whether the mating and separation channels should count in the unmet need (§4.15.1) is Phase 4's question. *(Separation counts, like any drive: §5.12.4.)*

#### 4.15.9 Cost and decisions, measured
`bench/acts.ts` (500 founders, 2 days after a warm-up day, run beside `main` on the two cores): **0.319 decisions per awake agent-tick against `main`'s 0.253**, the mind 12.6 µs per agent-tick against 10.9 (55 µs a decision against 47). In the preregistered runs (100 founders), founders with both new dials at 0 decided *more* often than with them (0.338 against 0.282), so the rise comes with Q15's physics, as far as those runs show: eating that keeps its pace, or uses a stick, fills the stomach and ends sooner. The owner accepted a mind over its compute budget for now (Q13 (a), D-057); `tests/unit/minds.test.ts`'s pooled bound moved from 0.3 to 0.4, a guard against a runaway act rather than the budget (D-063).

#### 4.15.10 What founders do now
`experiments/P3-minds-exit-2/` (preregistered, seeds 11–18, 100 founders) and, on the development seeds 7 and 8, `bench/founders.ts` and `experiments/P3-viability/starvation.ts`:
- **Founders still starve, and now freeze.** By day 48, 6 of 800 learners were alive: starvation 360, hypothermia 284, animals 99, poisoning 36. Starving learners on seeds 7 and 8 took in a median 950–1,100 kcal a day against 3,770–3,860 spent, with food going down 7–8 hours a day at 125–137 kcal an hour (92–99 in 3.7b). **The viability check fails on every seed; by D-062 this is a true result, and nothing more is tuned.**
- **Sleep:** about 6.5–7 hours a day (3–4 in 3.7b); some 750–870 sleeps a world that the body could not refuse in 40 days.
- **Sticks:** about half of the roots dug on seeds 7 and 8 were dug while a stick happened to be held; the mind cannot learn that the stick is why (§4.15.8).
- **Poisoning is new:** bitter root dug with a stick comes in larger doses; 36 learners died of it in 40 days, none in 3.7b.
- **Q14's dials:** without `needCuriosity` 27 more of 800 starved and 53 fewer were alive at day 20; without `restlessness` nothing measurable changed. Consume acts on seeds 7 and 8 failed more often in the first 15 days (63–86% against 42–58%), as the untried is tried more under need.
- **Cold** is the second cause of death: more founders live into the compressed winter (§4.14.3).
- The Phase 3 checks (`results.md`): 3a and 4 pass; 1 (now), 2 and 3b fail. Check 1 failed because learners start better on day 1, so their lifetime's rise over the baseline is smaller, and on one seed they traded energy for less poison.
- **Answered 2026-11-29 (Q16, D-064):** a mind feels what it holds (milestone 3.7d), measured again before anything is done about the cold.

### 4.16 A mind feels what it holds (Phase 3.7d) [provisional]

Written in 3.7d (2026-11-30, an [F] milestone run on Opus, unattended) before the code. It builds the owner's answer to Q16 (D-064): what is in hand becomes a cue in learning, so that outcomes of acts can be learned as depending on it. It is logged as T-020 before any code changed. Code: `src/sim/mind/cues.ts` (two cue kinds), `perception.ts` (what touch reports), `acts.ts` (what was held as an act began), `memory.ts` (the keys), `mind.ts` (the look's touch). Nothing here names a use: a held thing is a class of thing in a hand, and every association with it starts empty (T5, T6).

ALIBI (on touch, in `perception.ts`): every animal that grips something feels what it grips, and what happens when it acts depends on it, whether or not anyone else exists.

#### 4.16.1 What touch reports
Each hand's object, as a cue of a new kind, **touch** (kind 9), whose payload is the class sight would give the same thing lying (§4.8): its material; for stone, a keen edge from an edge of 0.5; for wood, long from 1.5 m. An empty hand reports nothing; two things of one class give one cue. Touch is felt at every look (`Percepts.touch`) from the agent's own hands.
- **Touch reports nothing finer than sight's classes** [judgment call for a Fable look]. A piece of wood under 1.5 m feels like "wood, small" whether it is 0.3 m or 1.4 m, so about 83% of small wood is long enough to dig with (§4.15.5: small wood is 0.3–1.5 m, a stick digs from 0.5 m) and all long wood is. Real dynamic touch resolves a rod's length much finer (by wielding, to within roughly 10–20%; Turvey 1996, as remembered); but a band edge drawn at the stick's 0.5 m would be a boundary placed exactly where the physics changes, which would make the stick easier to learn by a choice of mine, so none was drawn.

#### 4.16.2 What was held as an act began
An act's outcome is what happened while it ran, so it is learned with what was held **as it began**: a column `actTouch` (two cues, body state like `actDrives`), written by acts when any act begins. Picking a thing up is learned with the hands as they were before it; dropping one, with it still in hand.

#### 4.16.3 The keys (a change to §4.10.2)
When an act ends, for each touch cue *t* of its start, these keys join the update:
- **(t, act) and (t, 0), as context** (a tenth of a thing's plasticity, §4.7.6), as warmth is: what is in hand is felt through every act, like the air on the skin.
- **(t on the target, act), as a thing**, for an act on a perceived class: a cue of a second new kind, **touch-on** (kind 10, payload *t*'s class × 256 + the target's class). It is the act on this thing *with this in hand*: the unique cue of a compound (Rescorla 1973; Whitlow & Wagner 1972, as remembered), the standard account of how animals learn that two things together predict what neither predicts alone (negative patterning, configural discriminations; Pearce 1987). Without it, (t, consume) would hold the average of everything eaten or drunk with that thing in hand, and digging with a stick could not be told from drinking with one, nor an edge on meat from an edge on berries. It is at a thing's plasticity, as the target's own key is, so a novel configuration takes most of a surprise (one-trial learning) and a familiar one barely moves.
- Acts on persons and untargeted acts (rest, sleep, explore) get no touch-on key: a person is not a class, and for an untargeted act (t, act) already is that act with that in hand.

That is up to six more keys an update (22 with the place's at most). Nothing else in learning changes. The episodic buffer still keeps the (target, act) key and the place, so a delayed consequence of an act done with something in hand is credited to the act, not to the compound (§4.16.7).

#### 4.16.4 Valuing (a change to §4.10.5)
At a choice, what is held now is what the act will begin with. Touch joins the context: *P* adds (t, 0) and the context's prediction for an act adds (t, act), for each touch cue; and a candidate on a class of thing adds each (t on its class, act) "now" vector to μ. A remembered thing elsewhere ("go there") adds it too, since the hands go with the body. Nothing is added for a candidate aimed at a person or at nothing. *v* stays the (target, act) key's alone [judgment call for a Fable look]: the bonus for uncertainty is about the act on the thing, so holding something new does not by itself make every act on things look more worth trying.

**What a mind can and cannot do with it.** It can learn that digging a root with *that* in hand brings more food than digging it by hand, and choose accordingly while holding it; what striking with a given stone in hand does; that walking with a heavy stone in hand costs more. It cannot look ahead (§4.7.15): "pick up a stick, then dig" is two acts, so fetching or keeping a stick is valued only through what each act's "later" vector learns follows picking one up or dropping it (§4.7.7), and that carries only what was not already expected. Whether founders come to keep sticks is a measurement, not something built.

#### 4.16.5 The ablation
`createMemory(sim, { touch: false })` leaves touch out of learning and valuing (§4.16.3–§4.16.4) and changes nothing else: sticks and edges still dig and cut, acts still record what was held. A mind built with it is the null model for 3.7d's measurement.

#### 4.16.6 Tests
`tests/unit/touch.test.ts`: touch reports the class sight gives a held thing and nothing for an empty hand; an act records what was held as it began; digging a root with a stick and by hand teaches the touch-on key the stick's extra relief and leaves the root's own key with the rate by hand; once learned, the prediction for digging with a stick in hand exceeds that without, and for drinking with a stick in hand equals that without (the compound is the thing's, not the hand's); an untargeted act gets no touch-on key; with `touch: false` nothing of touch is learned or valued; and a mind that has learned nothing values an act the same with a stick in hand as without (nothing about what a held thing is for is given, T6).

#### 4.16.7 Not in this version
- A delayed consequence of an act done with something in hand goes to the (target, act) key only (bitter root dug with a stick comes in larger doses, §4.15.10).
- No plans of several acts (§4.7.15): fetching a stick to dig with is not valued as such.
- Touch reports sight's classes and nothing finer (§4.16.1).
- What another agent holds (§5.1) waits for Phase 4.

#### 4.16.8 Cost, measured
`bench/acts.ts` (500 founders on the full map, seed 1, 2 days after a warm-up day; run beside `main` on the two cores at once, one pair): **the mind 9.67 µs per agent-tick against `main`'s 9.24** (42.2 µs a decision against 40.5), about 5% more, within the spread runs of this bench have shown on this machine; **decisions per awake agent-tick 0.320 against 0.319**. A decision reads at most two more keys a candidate on a class of thing, and only while something is held. The owner accepted a mind over its budget for now (Q13 (a), D-057); nothing was made cheaper.

#### 4.16.9 What founders do now
`experiments/P3-minds-exit-3/` (preregistered, seeds 11–18, 100 founders), against the same minds with touch left out (`touch0`, §4.16.5); every prediction held:
- **Founders still cannot live a compressed year:** 9 of 800 alive at day 48 (6 without touch); starvation 410, hypothermia 252, animals 72, poisoning 37. Viability fails on every seed; checks 3a and 4 pass, 1, 2 and 3b fail, as in 3.7c.
- **`touch0` reproduces 3.7c exactly** (6 of 800; the same deaths by cause): the ablation removes what 3.7d added and nothing else.
- **Feeling what is held did not make founders keep or use sticks more:** a digging-length stick in hand about a third of waking time in both, falling slightly with experience; the share of digging done with a stick 55.8% against 54.3% by day 20.
- **Founders ate about 11% less (1,278 kcal a founder-day against 1,442), and 50 more of 800 starved.** Touch keys fill the association table (§4.7.5's 512 slots, 384 kept): on seed 11 at day 20 a founder held 346 keys against 245, about a third of them touch keys and compounds, and 47 founders were at the limit, forgetting, against 3 (`memory-fill.ts`). The table's size was not changed: it is a capacity set for cost (§4.7.12), and changing it because founders starve would be tuning toward a survival number (T4). A Fable look should weigh whether 3.7d's keys should be fewer (the touch context keys, or compounds only while something is held long enough to matter) or the table larger.
- **By D-062 a true result; by D-066 the next milestone is 3.7e,** easing the cold, measured again with the same checks.

### 4.17 The cold eased (Phase 3.7e) [provisional]

Written in 3.7e (2026-11-30, an [F] milestone run on Opus, unattended) before the code. It carries out the owner's decision made ahead (D-066, Q16 (c)): if founders still could not live a compressed year after 3.7d, ease the cold, by a milder climate setting or founders starting further from winter, whichever is the smaller change to the world, chosen from what naked foragers' climates were and logged first as a viability tune (T-021). Code: `src/sim/config.ts` and `src/sim/world/climate.ts` only. Nothing in a body or a mind changes.

#### 4.17.1 Which of the two
- **A later or earlier start cannot ease the cold.** The viability check runs 48 days, a whole compressed year, so whatever the start, founders meet a whole winter. Starting at the spring equinox (§4.9.6) already gives the most days before midwinter (36) of any start outside the cold half of the year; any earlier start begins in that cold half.
- **So a climate setting**, and of it only temperature: the yearly mean, the seasonal swing and the daily swing (§2.11). Rain, storms' rules, wind, the plants' calendar and day length are not changed: they were not what killed founders, and each would move the world further.

#### 4.17.2 The setting
`config.climate.temperature = { meanC, seasonalSwingC, dailySwingC }`, optional, read by the two temperature functions of §2.11 and nowhere else (every system that feels temperature reads it through them). Without it, 12, 9 and 5 as before, and a config without it encodes exactly as before, so the default world, Phase 1's checked ecology, every recorded digest and the page are unchanged.

**The Hadza's temperatures** (T-021; CRU TS 3.1, 1901–2009, the half-degree cell of Lake Eyasi, Köppen Aw): **mean 21.2 °C, seasons ±1.7 °C, days ±5.9 °C**. The model's coldest-month mean minimum is then 13.6 °C (source 13.3) and its warmest-month mean maximum 28.8 °C (source 28.9). Why theirs: founders' bodies are Hadza-like (§3.8), their foraging rates Hadza returns (§4.15.4), and 2.1's scripted Hadza day was set at 20–32 °C; every recorded naked forager of a colder-night climate slept between fires (Scholander et al. 1958; Wyndham & Morrison 1958), and founders have none. Applied at the reference height (400 m) with the usual lapse above it; the cell lies higher (Lake Eyasi about 1,000 m, from memory), so the setting is cooler than the Hadza's climate brought down to 400 m. The temperature anomalies of §2.11 are unchanged.

**What else it moves, through physics already in the world** (not tuned, described in §4.17.4): plants grow through the whole year where they are wet enough (their least growing temperatures are 4–7 °C, §2.12); evaporation rises from about 3 to about 4.8 mm a day (§2.11), so soils are drier; thunderstorms come on more wet days (their chance rises with warmth to its full at 23 °C), so more lightning; fuel dries faster; pathogens and rotting follow warmth. The world becomes warmer and drier; whether its plants and animals hold up in it is described before founders are measured in it.

#### 4.17.3 Measurement
Phase 3's four checks and the viability check again, as a new preregistration that names the change (`experiments/P3-minds-exit-4/`), on seeds 11–18 in the Hadza setting, with **the same minds in the default climate** (3.7d's world) as the null model for 3.7e. If founders still cannot live a year, Phase 3 exits with its failed checks as known limits (D-066), as Phase 1 exited with fire (D-037).

#### 4.17.4 The world without founders in the setting
`experiments/P3-cold-eased-world/` (a description, not a check; development seeds 7 and 8, the default map, 10 compressed years, sampled each quarter year; `description.txt`), the Hadza's temperatures against the default ones:
- **The world holds.** Food standing (edible kcal per km²) is within a few percent of the default in every span (about 46–57 million kcal per km²); deer, aurochs, wolves and big cats stay within about 10% of the default's numbers; hares fall further (16–20 per km² in years 6–10 against 21–22).
- **It is drier and burns more.** Mean soil moisture falls from 0.70–0.84 to 0.39–0.52 after the first two years (0.60–0.72 in them, as the soil settles from its start); grass, tubers and bitter root gain cover and greens lose it (greens 10–13% against 17–18% at year 10); lightning strikes come about twice as often (550–830 a year against 60–480); land burned a year rises from nearly none to 5–12% in years 6–10, with one year at 24% and one at 52%, the open plains' big fire of Phase 1 coming more often (D-037).
- **Founders live in its first year**, when the soil is still settling and fires are few.

A smoke run of `experiments/P3-minds-exit-4/run.ts` (development seed 7, 20 founders, 3 days): founders in the setting spent about 3,470 kcal a founder-day against 4,790 in the default temperatures, and shivered at 37% of their most on average against 63%: **naked bodies still shiver on the Hadza's nights** (13–16 °C), as the model has them do below about 29 °C (D-041).

#### 4.17.5 What founders do in it
`experiments/P3-minds-exit-4/` (preregistered at `c61b0b2`, seeds 11–18, 100 founders), against the same minds in the default temperatures (`temperate`, which reproduced 3.7d's `learn` exactly); every prediction held:
- **Founders still cannot live a compressed year:** 114 of 800 alive at day 48 (7–20 a seed), against 9 in the default temperatures; women fertile on 4.8–13.2% of their days. Viability fails on every seed; checks 3a and 4 pass, 1, 2 and 3b fail, as in 3.7c and 3.7d.
- **The cold's deaths went** (252 to 0), and bodies spent 19% less a day (3,048 against 3,754 kcal a founder-day); they still shiver on the Hadza's nights, at about two thirds of the cold's rate.
- **Starvation is still the first cause** (413), later; founders ate about 16% less a day (1,080 against 1,278 kcal).
- **Thirst kills again:** 127 of 800 died of dehydration (12 in the cold), most on seeds 12 and 17. Warmer days and drier land mean more sweat, and §4.14.1's chain (no search for water by a learner that has not drunk while thirsty) shows again. Not diagnosed. *(Diagnosed in §4.18, side work 4: not sweat. In the warmth founders eat about half as much in their first week, since eating no longer also relieves the cold, and so take in half the water with food; most that die of thirst never have water among their choices, and those that remember water learned from drinking when barely thirsty that it does little.)*
- **By D-066, Phase 3 exits with its failed checks as known limits.** Founders' runs from here on take the Hadza's temperatures (T-021); the page and runs without the setting keep the default ones.

#### 4.17.6 Not in this version
- The default climate is not changed: the page and runs without the setting keep 12, 9 and 5. Whether Phase 4's runs and the page should take the Hadza setting as their default is left to the results here and §4.17.4.
- Rain is the default's (about 2.5 mm a day at mean rainfall 1, wettest in late spring), not the Hadza's single wet season; day length and the plants' calendar are a temperate latitude's.

### 4.18 Thirst in the warmth (side work 4) [provisional]

> *Q18 answered 2026-11-30 (D-084): (a), kept as it is, a known limit.*

Written 2026-11-30, side work while Q11 holds 4.2 (D-065), item 4 of "Work while a question waits" (tagged [F], done on Opus, unattended; D-073, T-026). In the Hadza's temperatures 127 of 800 founders died of dehydration in 3.7e's viability run (119 after D-071), most on seeds 12 and 17, against 12 in the default temperatures; §4.17.5 guessed more sweat. This is a diagnosis (`GUARDRAILS.md` §4, steps 2–5): **nothing in `src/` changed.**

#### 4.18.1 How it was measured
- **`experiments/P3-viability/thirst.ts`** (3.7's diagnostic) gained `--hadza` and, for each founder, the cause body.metabolism's tally counted in the tick it died; water lost, taken in with food and drunk; sweat; what drinking and eating were learned to do to thirst; the search dials; acts begun while thirsty, split into drinks, drinks with water within 150 m and drinks while a water cell is in place memory; and, for all living founders by day, the same water balance, mean hunger, thirst and cold, time spent eating, kcal and kg eaten by plant, the diet's water share, and the most eating is learned to lower the cold drive. **A correction to 3.7's version:** it read thirst at the end of the tick in which an act began; a drink takes in up to 10 kg in a tick (1 kg a minute), so by then thirst had already fallen, and no drink could be counted as begun while thirsty. Acts begun are now classed by the thirst the mind decided on (the start of the tick). §4.14.1's other numbers are unaffected.
- **`experiments/P3-viability/thirst-choice.ts`** (new) runs the real mind with its predictor wrapped in a watcher that passes every call through and copies what it predicts for each candidate; at each choice made while thirst is above 0.5 it replays `choose()`'s arithmetic (value, the bonus for uncertainty weighed by the unmet need, restlessness, softmax at the agent's temperature). The run is the same run (its deaths match `thirst.ts`'s), and the replayed chances match the drinks the run began (seed 17's living: 16 begun, 16.2 expected; seed 12's dead of thirst: 2 and 1.5).
- Seeds 12 and 17 (the most deaths of thirst in 3.7e) and 18 (few), 100 founders in a 3 km disc, 48 days, in the Hadza's temperatures; the same minds in the default temperatures on 12 and 17; blank minds in the Hadza's temperatures on 12. The outputs are in `experiments/P3-viability/thirst-warmth/`. Deaths of dehydration: **37, 27 and 7** (seeds 12, 17, 18); 3 and 3 in the default temperatures; **6 of 100 blank minds** on seed 12.

#### 4.18.2 The chain, for founders that died of thirst (Hadza's temperatures)
§4.14.1's chain, thirsty → water in reach → drinks → learns that drinking relieves thirst → remembers where → goes back, with the body's water balance before it:

| Link | Seed 12 (37 died of thirst) | Seed 17 (27) |
|---|---|---|
| Water a day lost / with food / drunk, kg (mean over life) | 1.13 / 0.48 / 0.05 | 1.23 / 0.64 / 0.03 |
| Sweat, share of its most | 1.3% | 0.9% |
| Thirst first above 0.5, died (median day) | 9.0, 14.7 | 6.6, 15.5 |
| Start, median distance from water; within 400 m | 1,331 m; 5 of 37 | 949 m; 7 of 27 |
| Thirsty choices (thirst > 0.5) with **no drink among the candidates** (no water seen, none remembered) | **72%** of 5,298 | **86%** of 6,336 |
| ... a drink offered: water in sight / only remembered water | 4% / 25% | 6% / 8% |
| When offered: drinking predicted to change thirst by; never learned | −0.068; 29% | −0.039; 21% |
| When offered: chance of a drink (replayed); the best value less the drink's | under 0.5%; 1.16 | under 0.5%; 0.35 |
| Drinks begun, mean thirst at their start | 90, 0.06 | 50, 0.02 |
| Ever drank / learned a relief (< −0.02, median 0.07 and 0.03) / remembered water | 12 / 11 / 9 of 37 | 8 / 3 / 5 of 27 |
| Acts begun thirsty while holding a water cell in place memory, of them drinks | 1,563, 1 | 806, 0 |

What was valued above an offered drink was mostly eating a plant (48% and 35%), sleep, approaching or avoiding a plant, striking stone. Founders that lived had learned more from drinking (seed 17: a median fall of 0.23, a 3% chance when a drink was offered).

#### 4.18.3 What the warmth changed
All living founders, days 1–4 and 5–8 (each cell "1–4 / 5–8"):

| | Seed 12, Hadza's | Seed 12, default | Seed 17, Hadza's | Seed 17, default | Seed 12, Hadza's, blank minds |
|---|---|---|---|---|---|
| Water lost a founder-day, kg | 1.16 / 0.99 | 1.44 / 1.38 | 1.25 / 1.33 | 1.81 / 1.43 | 1.32 / 1.22 |
| ... taken in with food | 0.58 / 0.55 | 1.10 / 1.03 | 0.73 / 0.66 | 1.43 / 1.07 | 0.85 / 0.93 |
| kcal eaten a founder-day | 274 / 164 | 608 / 500 | 384 / 242 | 871 / 585 | 520 / 530 |
| Water share of the food eaten | 0.74 / 0.81 | 0.75 / 0.78 | 0.73 / 0.80 | 0.74 / 0.76 | 0.73 / 0.75 |
| Mean hunger | 0.50 / 0.51 | 0.49 / 0.51 | 0.49 / 0.51 | 0.48 / 0.51 | 0.49 / 0.50 |
| Mean cold drive | 0.14 / 0.17 | 0.36 / 0.29 | 0.23 / 0.19 | 0.43 / 0.28 | 0.11 / 0.15 |
| Time spent eating | 8% / 8% | 23% / 19% | 12% / 11% | 33% / 17% | 12% / 11% |
| Most eating is learned to lower the cold drive (founders' mean) | 0.09 / 0.12 | 0.21 / 0.28 | 0.12 / 0.16 | 0.27 / 0.36 | — |
| Sweat, share of its most | 1.3% / 0.7% | 0.2% / 0.2% | 0.9% / 1.7% | 0.1% / 0.4% | 1.8% / 1.2% |

- **Not sweat.** Sweat stays under 2% of its most, and bodies lose *less* water a day in the warmth than in the cold (1.0–1.3 kg against 1.4–1.8). §4.17.5's guess was wrong.
- **Founders eat half as much, so they take in half the water with food.** The diet's water share is the same (0.73–0.81), and so is hunger (about 0.5). In the cold, eating was also learned to lower the cold drive: digging is moderate work, whose heat stands in for shivering (§3.9), and a learner learns what follows its acts. So eating was worth more and founders spent two to three times as long at it. In the warmth that second reason to eat is gone, and food covers about half the water lost (about three quarters in the cold), so thirst rises from the first day.
- **Learners eat less than blank minds in the warmth**: on seed 12, 164–274 kcal a founder-day in the first week against 520–530, and they lose more to thirst (37 of 100 against 6). Why learners eat less than a uniform chooser is not separated here; 3.7b found that an hour of digging by hand returns about what it costs (§4.14.5).
- **Where founders start matters**: seed 18's start a median 383 m from water (seeds 12 and 17: 950–1,330 m), and 7 died of thirst; those 7 started a median 1,000 m away.

#### 4.18.4 Classification
1. **The water balance** (the first link where the warmth differs from the cold): physics and learning working as designed; neither a bug nor a number out of line with a measurement. **(d)**, a true consequence. Water lost a day has not been checked against measured water turnover (Known risks).
2. **Water in reach** (§4.14.1's first broken link, again): at 72–86% of thirsty choices no drink is a candidate. Q14's search is built (§4.15) and its dials are heritable, so they are not tuned (`GUARDRAILS.md` T4). **(d)** under the present mechanisms.
3. **Valuing a drink: ambiguous.** Founders drink mostly when barely thirsty, as they pass water. By §4.10.2 an act is learned as the change it made in each drive, held within what that drive could show, so a drink at a thirst of 0.05 can teach at most a fall of 0.05, and at a thirst of 0.7 the mind predicts what drinking did at 0.05; a walk to remembered water then costs more than it is predicted to relieve. Animals do something like this: rats must drink while dehydrated before dehydration makes them drink (Changizi, McGehee & Hall 2002, *Evidence that appetitive responses for dehydration and food-deprivation are learned*: the title and authors found by a search, the paper not read), and goal-directed actions are revalued in a new state of need only by experience in it (Dickinson and Balleine's incentive learning, remembered). Whether the mind should learn by the state it is in is a mind mechanism: **Q18, for the owner** (`STATUS.md`).

**Nothing changed** (T-026). Under D-062's rule, what remains is reported as a true result. Thirst in the warmth joins Phase 3's known limits until the owner answers Q18; Phase 4's persistence check will feel it.

### 4.19 Need speeds up learning (Phase 4.4f) [provisional]

Written 2026-12-24 (4.4f, an [F] milestone run on Opus, unattended) before the code, and logged in `TUNING_LOG.md` T-039 first. It builds the owner's answer to Q23 (D-106, (a)): **the stronger the drive an act eased, the more a mind learns from that act**, for every drive alike, nothing about food, water or persons, by one heritable dial that is neutral at 0, can evolve to 0, and has its own ablation. It is *not* Q18's (b), which would make a drive's level part of what an act is learned with: the keys of §4.10.2 are unchanged and that stays unapproved. Code: `src/sim/mind/memory.ts` (`needWeight` and the update's outcome noise), `src/sim/mind/dials.ts` (`needGain`), the genome's list in `body/genetics.ts`.

#### 4.19.1 What the dial scales
At the update after an act (§4.10.2), with *d*₀ the drives at the act's start and *o* the outcome:
- **The drives the act eased** are the channels whose relief, by the value rule (*d*₀² − clamp(*d*₀ + *o*, 0, 1)²), is worth more than the least worth remembered (0.01, `rememberAbove`, §4.10.4): a relief worth remembering. *s* is the highest start level *d*₀ among them, and 0 if there are none. All eight channels are read alike.
- **The outcome counts as *m* = 1 + `needGain` × *s* times as reliable:** the outcome noise *R* becomes *R* ÷ *m*, so every key of the update moves by *g* δ with *g* = *v* ÷ (Σ*v* + *R* ÷ *m*). Nothing else in §4.10.2 changes: the same keys, the same prediction held within what the body could show, the same error.
- **No gain passes 1,** and the keys together never move past the outcome: Σ*g* = Σ*v* ÷ (Σ*v* + *R* ÷ *m*) < 1 at any *m*. It is the Kalman filter's own bound, so nothing is clamped.
- **The variance** becomes *v*(1 − *g*) with the gain taken, the Kalman posterior under the smaller *R*: an act that eased a strong drive leaves its keys a little more settled as well as nearer its outcome (at the gains of §4.19.2, about 1–3% less variance than at *m* = 1). σ²_pain moves by the same *g*.
- **What no key absorbed** (§4.11.4) is δ (*R* ÷ *m*) ÷ (Σ*v* + *R* ÷ *m*), so it shrinks with *m*: after an act that eased a strong drive, fewer residuals are salient and fewer hidden causes are posited from relief. A harm that eased nothing has *m* = 1 and is learned as before.
- At `needGain` 0, after an act that eased nothing, and with the ablation (`createMemory(sim, { needGain: false })`), *m* = 1 and the update is bit for bit 4.4d's (*R* ÷ 1 = *R*).

#### 4.19.2 How much room there is (measured before the code)
`experiments/P4-need-learning/room.ts` (read-only: the real mind with its memory wrapped, 4.4e's condition A, seeds 11–18, the first 14 days, 4.4d's `main`; `logs/room.jsonl`). For every act of eating or drinking that lowered hunger or thirst: the act's own (target, consume) key's gain (its change ÷ the error), the share of the error no key absorbed (ℓ = *R* ÷ (Σ*v* + *R*)), and how much of the outcome the held prediction already showed. Ranges over the eight seeds' medians:

| Eating acts (hunger fell) | acts | outcome predicted | of it on the act's own key | own key's gain | left unabsorbed ℓ | own gain × at *m* = 2 / 3 |
|---|---|---|---|---|---|---|
| first on that key | 2,502 | 0–2% | 0 | 0.24–0.30 | 0.06–0.07 | 1.03 / 1.05 |
| 2nd–5th | 2,881 | 54–72% | 22–31% | 0.20–0.23 | 0.08–0.09 | 1.04 / 1.06 |
| 6th–20th | 3,185 | 87–103% | 32–53% | 0.11–0.17 | 0.10–0.15 | 1.05–1.08 / 1.07–1.11 |
| over 20th | 1,614 | 66–116% | 27–80% | 0.07–0.13 | 0.13–0.19 | 1.07–1.11 / 1.10–1.15 |

Drinking (6,266 acts) is the same within a point or two. **There is little room.** Each act's error is shared among its own key, the context's and the salient percepts' (§4.10.2), many at or near their priors, so Σ*v* is far above *R* and together they absorb 81–94% of it already; on the act's own key, *R* ÷ *m* can raise the gain only by 1 ÷ (1 − ℓ(1 − 1/*m*)), never past 1 ÷ (1 − ℓ). What slows the own key is that split among keys, which this rule leaves alone by design: the owner agreed to how much an act teaches, not to which key it is credited. And the chain does not lack learning so much as eating: founders eat 0.9 times a day in these two weeks (10,182 acts by 800 founders), at a hunger of 0.5 (an empty stomach), each act lowering hunger by about 0.075, and by the sixth act on a key the mind predicts all of that. Built anyway, as agreed (ROADMAP 4.4f).

#### 4.19.3 Delayed credit, the second kernel, and watching
- **Delayed credit (§4.10.3) is not weighed.** A record's credit is the sum of the errors of the acts that followed it over about a day, and the drives at its own act's start are not kept (§4.10.1); which drive the credit eased, and when, is not known when the record closes. The later acts' own errors are learned at their own weight when they end.
- **The second kernel (§4.13)** carries only the gut's part of pain, a harm, and is not weighed.
- **Learning by watching (§5.14)** moves the pain a watcher predicts up, toward an injury it saw; no drive of the watcher was eased by the act it watched, so it is not weighed. The imitation pull predicts nothing.

#### 4.19.4 Does learning more from relief leave predictions too hopeful?
A little, where a key's outcome varies. An act that eased a strong drive weighs more than an act on the same key that eased nothing (a stand dug that sometimes yields, sometimes fails), so the estimate leans toward the outcomes that relieved: for relief *r* that comes with chance *p*, it settles near *p w r* ÷ (*p w* + 1 − *p*) for weight *w* on the relieving acts, where *w* is the gain's lift (at most 1 ÷ (1 − ℓ)); at *w* = 1.06 and *p* = 0.5 that is 0.515 *r* against 0.5 *r*, about 3% too hopeful. The harm in the same outcome (pain from what also eased hunger) is weighed with the relief, so immediate harm does not fall behind; delayed harm (credit and the second kernel, §4.19.3) does, so a food that feeds now and poisons later has its relief learned a few percent faster than its poison. Measured in §4.19.6 as the signed error on eating keys, on against off.

#### 4.19.5 The dial: `needGain`
The 22nd dial on the genome, after `birthBondGain` (D-047's machinery). Range 0–16, neutral 0; founders' alleles uniform 0–4 (expressed about 0–4, centred near 2), noise sd 0.1, mutation sd 0.2. A pipeline without genetics, and the blank predictor, use 0.

**Read at the source before setting founders' range:**
- Friedrich, Thomas & Müller 2004, *J Neurosci* 24: 4460 (honeybees, odour paired with sucrose): bees fed to satiation 18 h before conditioning learned and kept the memory; 15 µl of 1 M sucrose 4 h before conditioning "leads to a loss of all of these memory phases", and "acquisition as well as memory formation differ significantly" (three trials: F = 42.3, p < 0.0001); the effect on learning is "dissectible from" the effect on sucrose responsiveness (91% → 80% responding to 0.1 M). Two states, a near all-or-none difference.
- Finan & Taylor 1940, *J Comp Psychol* 29: 119 (rats bar-pressing for food after 1, 12, 24 or 48 h without food, strength read by extinction under a common 24 h; abstract only): strength "rose from a low point 1 hour to a high point 12 hours after feeding", fell "fairly rapidly" to 24 h and less to 48 h; "drive in excess of the optimal (12-hour privation interval) may impair acquisition". Graded, with an optimum.
- Hull's reading, that drive multiplies performance and leaves habit as it is, is the other end of that literature (remembered, not read here).

So what is measured runs from no effect of need on what one trial teaches to a several-fold one. Founders' alleles span 0 (none) to 4: at a full drive the outcome counts as up to five times as reliable, at the hunger of 0.5 founders eat at up to three times. Values far above that change little more, because Σ*g* is bounded (at ℓ = 0.1, *m* = 3 lifts the own key's gain 1.07 times, *m* = 17 1.10 times); the range runs to 16 so evolution is not walled in. **Judgment calls for a Fable look:** *s* as the highest eased level (not its square, nor the relief's worth); the fall past an optimum that Finan & Taylor report is not modelled, so *s* only grows with the drive; founders' range wide from 0 up, as D-056 and D-061's (this feeds §7.1's learned foraging, not a social outcome).

ALIBI (on the dial): a lone animal in need gains more from getting right what eased the need than a sated one does, whether or not any other animal exists: a wrong expectation about what feeds it costs a hungry body more than a fed one.

#### 4.19.6 Measured
`experiments/P4-need-learning/results.md` (D-107), on against off with the same founders, seeds 11–18, as preregistered:
- **Alive at day 48: 116 against 97** (1.20 times, ahead in 5 of 8 seeds): "need helps founders through the first year" (≥ 1.2 and ≥ 6 of 8) **not met.** Not through eating: eaten ÷ spent is the same in every ten-day window (0.180 against 0.185 in days 1–10, 0.859 against 0.899 in days 41–48), and starvation killed 360 in each arm; fewer died of animals and blows.
- **Daughters a woman leaves: 0 in both** (1 birth on, 3 off; no newborn lived), so 4.4g follows (D-106). Newborns of scripted births alive at 24 days: 1 of 394 on, 0 of 394 off.
- **Learning itself** (days 0–13): the eating act's own key's gain 1.06 times off's (drinking 1.02), the share left unabsorbed halved (0.097 → 0.053), the signed error unchanged (−0.450 against −0.447: the prediction promises less relief than comes, alike in both). As §4.19.2 expected, the rule had only that share to work with.

#### 4.19.7 Not in this version
- Q18's (b), a drive's level as part of what an act is learned with: not approved (D-106).
- An optimum past which more need teaches less (Finan & Taylor 1940): not modelled.
- Delayed credit weighed by the drive its relief eased: the drives at an act's start would have to be kept in the buffer (§4.10.1); not done.

## 5. Interaction primitives

### 5.1 Perceiving others
Agents perceive others' positions, actions, targets, visible condition (injured, carrying something, an infant), and what they're eating. *Built in 4.1: §5.7.*

### 5.2 Familiarity and co-rearing
Agents present together during the younger one's early childhood get a **co-reared** mark in each other's ledgers. That's the *only* kin cue agents have. They can't read the genealogy.

### 5.3 Attachment
Bond strength toward each known individual grows with time in proximity, received gives, physical contact, and co-rearing, and decays with absence. Bonded others' distress and absence feed the separation drive. Harm to bonded others is aversive, which is the alibi for defending offspring. *Built in 4.2's rest, with the co-reared mark of §5.2: §5.12.*

### 5.4 Per-individual ledger
For each known individual: familiarity, bond strength, co-reared flag, net gives (received minus given, recency-weighted), harm received from them, **signal reliability** (how often their signals proved accurate), and observed foraging success. Alibi: remembering who's dangerous or helpful matters even among strangers. *Familiarity, net gives, harm received and observed foraging success built in side work 11: §5.10. Bond strength and the co-reared flag built in 4.2's rest: §5.12. Signal reliability waits for Phase 5; designed in 5.1: §6.8.8.*

### 5.5 Action primitives (closed list)
Each is a single physical act. Adding one requires an alibi, and it must not be an institution in disguise (`GUARDRAILS.md` T2).

| Primitive | Notes |
|---|---|
| move(direction, gait) | cost by gait, load, slope |
| rest / sleep | |
| pick up(object) / drop(object) | dropping at a place is how caches, offerings, and stockpiles could emerge |
| consume(object) | |
| carry | holding objects, including hides (insulation), burning sticks, infants |
| strike(target, held object?) | targets objects (fracture), animals, agents |
| manipulate(objectA, objectB) | strike or rub one object against another; physics decides the result |
| give(object, agent) | |
| take(object, from agent or ground) | succeeds unless the holder resists and wins a strength contest |
| approach(entity) / avoid(entity) | |
| touch(agent) | affiliative contact (grooming analog) |
| follow(agent) | move toward where an agent is going |
| attend(agent) | watch or listen; needed for copying and for receiving signals |
| mate(agent) | requires mutual selection |
| signal(tokens) | see §6 |

No `trade`, `marry`, `pray`, `teach`, `lead`, `punish`, `propose`, or `worship`. *Give, take, strike a person, touch, follow and attend built in 4.3: §5.8. Consume(object) and carrying food since side work 10: §5.9. Mate built in 4.3's last act: §5.13.*

### 5.6 Copying others (social learning)
- **Observational learning:** watching an agent act gives vicarious action–outcome associations and a partial skill boost.
- **Whom to copy** depends on heritable biases:
  - `successBias`: copy those observed doing well
  - `attendedModelBias`: copy those whom others are watching (a cheap proxy when success is hard to see)
  - `conformityBias`: weight behaviors many others do
- Alibi: learning edibility by trial and error can kill you. Cheap heuristics for picking whom to copy pay off even in a world without society. All three dials start centered on neutral.
*The skill boost and the three biases built in side work 13: §5.11. The vicarious part, the owner's answer to Q19 (D-083), built in 4.4's rest: §5.14.*

### 5.7 Perceiving others as built (Phase 4.1) [provisional]

Written in 4.1 (2026-11-30, an [O] milestone, unattended) before the code. It makes §4.1's "agents perceive what others are doing (action and target) when in range" and §5.1 concrete. Code: `src/sim/mind/perception.ts` (what a look reports about each person it names) and `src/sim/mind/acts.ts` (what a body was seen doing in its last tick). **No mind reads any of it yet:** choice and learning take the same cues as in 3.7e, so a run's behaviour is unchanged (§5.7.6). What minds do with it is for 4.2–4.4, each written here first; anything between agents that §5 does not already list goes to the owner.

#### 5.7.1 What can be seen of a person
Only what is on the surface of a body and in its hands, and only of a person the look names: within the range for telling who (§4.8: 150 m in full light on open ground, shortened by light, the plants around the eye, tall cover around the person and the lie of the land). Nothing is reported of a shape too far to tell who. No drive, intention, memory, genealogy or anything inside a body (§4.1). The closed list:
1. **Motion** (`Motion`): standing (or sitting), lying, asleep, walking, running. *Running* if the body ran at all in its last tick (a run is conspicuous); *walking* if it walked for at least half the tick; otherwise its posture: *asleep* while a sleep goes on, *lying* while resting, *standing* otherwise.
2. **What its hands worked at** (`doing`, `doingOn`): the act kind (consume, pick up, drop, strike, manipulate) when its hands worked at something in its last tick, with what they worked at; or *by* (the approach act's kind) when at the tick's end it stood by, or kept up with, the thing it had approached. Where a walking body is going, and what an avoiding one keeps away from, are not seen: intentions are not on the surface, arrivals are.
   - The thing is seen only where the looker could see **that class at that distance**: its §4.8 range × the range factor of the person's own look-up (light and plants at the eye, tall cover where the person stands). A herb is a ground thing (60 m in full light), so someone digging tubers 100 m off is seen consuming something, not what; a carcass (150 m) or a deer (600 m) is seen whenever the person is.
   - A person acted on is seen as who it is only if the look names that person, or is that person (an agent's own individual cue is how it is told "at me"); otherwise as the class "a person too far away to tell who".
   - The thing is reported as the act classed it when it began [simplification: a bush eaten bare since keeps the look it had then].
3. **What it holds** (`holding`, two hands): each held thing's class as sight would class it lying (§4.16.1), each only within its own class's range at that distance (a stone or a small stick 60 m, long wood 150 m) [the same rule as 2].
4. **Its body** (`looks`, bits) [estimates]:
   - *female* or male (a naked body's sex is on its surface);
   - *size* by mass (lean and fat): under 10 kg, 10 to 35 kg, or larger. Under 10 kg is about the first year and a half of §3.12's frame curve, an infant that is carried and cannot walk far; 35 kg is about 14 years;
   - an **open wound** (at least 5 cm² open, or bleeding at least 1 mL a minute) and **burns** (at least 2% of the skin; a palm is about 1%), seen within the ground range (60 m in full light), as details like a stone on the ground;
   - **lame** (mobility below 0.75: a limp from a broken leg, a strain, fever or shock) and **an arm that hangs** (arm use below 0.75), seen whenever the person is named. A body the body systems have not yet seen (spawned this tick) is neither.

#### 5.7.2 When
A look in the decide phase reads the tick-start state (§1.6). What a body is seen doing is what it did in its **last tick**, written as its act runs in the act phase into four body columns (`seenMotion`, `seenAct`, `seenCue`, `seenWho`; category `body`, so saved and hashed, never learned). So no agent sees another's new choice of this tick, whatever order agents decide in, and an agent that chose to eat but is still walking to the food is seen walking. Wounds, size and lameness are read from the body as it stands at the look, which in the decide phase is the tick's start (body systems run after the mind). A newborn, or a body whose mind has not yet acted, is seen standing and doing nothing.

#### 5.7.3 What a look returns
For each named person, beside its individual cue, distance and position (§4.8): `motion`, `doing` (an act kind or 0), `doingOn` (a cue or 0), `holding` (two cues, 0 for an empty hand or one too far to make out) and `looks` (bits). Other percepts carry zeros.

#### 5.7.4 Alibi
Seeing what another animal does and what shape its body is in needs no society: a predator's crouch, a limp, a head down at food or a body asleep are there for any eye, of whatever kind, and an animal alone in the world sees them in the animals around it. Everything reported is a fact of the surface at a distance the eye allows (the ranges are §4.8's, set in 3.2 before anyone could be seen doing anything).

#### 5.7.5 Not in this version
What a shape too far to tell who is doing; where a walking person is going, and what an avoiding one keeps away from; a pregnancy that shows, thinness, shivering, sweating, vomiting and the marks of age; sounds; a person carried by another (carrying persons is 4.3's); and who is looking at whom (attending is 4.3's, and §5.6's `attendedModelBias` needs it). Each is added by the milestone that needs it, written here first.

#### 5.7.6 Checked
- **Tests** (`tests/unit/perceiving-others.test.ts`): each act writes what it is seen doing (digging where it stands, walking on a heading or toward food 800 m off, running from a person, lying, asleep, by a person it approached), and beginning a new act changes none of it; a look names a herb worked at 40 m off but not 100 m off, a deer struck 120 m off, a person approached only when the look names it (or it is the looker), a shape otherwise; a stone and a pole held 40 m off, only the pole at 100 m; a woman's sex, a 0.5-year-old's and a 10-year-old's size, wounds and burns at 40 m but not 100 m, a limp and a hanging arm at 100 m; and over two days of 20 founders choosing and acting, every body's seen columns agree with the act that ran that tick.
- **Behaviour unchanged.** 60 founders (seed 11, a 1.5 km disc, the Hadza's temperatures, D-068) give the same act tallies, deaths and positions before and after, to the last digit, at 12 days and at 30 (23 deaths). The state hash changes only because four columns were added.
- **Cost** (cloud sandbox, 2 cores, noisy): warm looks with 16 persons named cost 2.59 µs before and 3.40 after, best of four runs each, alternated: about **50 ns a person named**, mostly reading another body's columns from memory. `bench/perception.ts` could not resolve it on this machine (4.9–9.9 µs a look in either version from run to run). At its 9.3 persons named a look and 0.167 looks per agent-tick, that is about 0.45 µs a look and **0.08 µs per agent-tick**, under 1% of the whole pipeline's (about 13 µs per agent-tick since 3.4, Q13). Working out each body's looks once a tick instead would cost about as much at this rate of looking, so it was not done.

### 5.8 Acts on persons (Phase 4.3, without `mate`) [provisional]

Written in 4.3 (2026-11-30, an [O] milestone, unattended, taken ahead of 4.2 while Q11 waits, D-074) before the code. Six of §5.5's primitives: **give, take, strike (a person), touch, follow, attend**. `approach` and `avoid` have worked on persons since 3.3; `pick up` is take from the ground; `mate` waits for Q11, since it is the act that makes infants. Code: `src/sim/mind/acts.ts` (the acts' physics), `src/sim/mind/choice.ts` (the candidates), `src/sim/body/injury.ts` (a blow on a body).

#### 5.8.1 What they share
1. **One physical act, by one body, on one person it sees**, offered by choice when physics allows it, valued by the same predictor and learned about when it ends with the same keys as an act on a thing: (the person's cue as the look gave it, the act). The cue is the person's individual cue within the range for telling who (§4.8), or the shape of a person farther off. Nothing reads a ledger, a bond, kinship or anything inside the other body: only what the look gave (§5.7).
2. **The other person is not asked.** No act runs another's mind. What happens to its body or its hands happens, and it finds out as it finds out anything: by its next look (§5.7: who acted on it, and with what), by touch (what is now in its hands, §4.16), by pain (a wound interrupts its act, §4.7.2). Whether it strikes back, keeps away, holds on harder next time or comes closer is its own choice, learned or not.
3. **First the act walks to the person**, following it as it moves, until within reach (2 m), as approach does (§4.9.3); a shore or a body that cannot walk fails it. Then it works.
4. **What it is seen doing** is written as for any act (§5.7.2): the act kind and who, so a look sees who gives to, takes from, strikes, touches, follows or watches whom (a person acted on is named only if the look names it, or is the looker: "at me").
5. **Room in the keys.** An association key holds an act in 4 bits and a node's signature holds acts as a 16-bit mask (§4.10, §4.11), so 16 act kinds (0–15) is the most they hold. The six new ones are 11–15 (strike a person is strike, 9). `mate` will be a 17th, and adding it needs both widened (a key of 33 bits does not fit the u32 columns): written here so 4.2/4.3's last part plans it. *(Done in 4.3's last act: acts 16–23 in the key's spare nibbles, the mask 32 bits, §5.13.1.)*
6. **Events for 4.2.** 4.2's ledger and attachment will read what these acts did: who did which act to whom, how it ended and what it got (the act columns, read when an act ends), and what each body was seen doing each tick (§5.7). Nothing is kept for them now. *(Since side work 11, gives and blows are written into both ledgers as they land, and looks credit who they name: §5.10.)*

#### 5.8.2 give(a held thing, a person)
The giver walks to the person and puts the thing from one of its hands into a free hand of the person. It works if the person is awake (a sleeping hand does not close on what is put in it [estimate]), has a free hand, and can hold the weight (§4.9.3's 25 kg × strength); otherwise the giver keeps it and the act fails. A minute's light work, like picking up. Offered for each thing held and each person. **Only stones, wood and hides can be held** (§2.15), so these are all a give can move: nothing edible is an object yet (5.8.9). *(Since side work 10, portions of food can be held too, §5.9.)*

#### 5.8.3 take(what a person holds)
The taker walks to the person, grips what one of its hands holds and pulls. Pick up remains taking from the ground. A sleeping holder's hand gives it up. **An awake holder's hand holds on:** gripping harder against a pull is a reflex of any primate hand, not a choice. The pull is a contest of grip: the taker wins with chance F_t² ÷ (F_t² + F_h²), where F is strength (§3.11) × arm use (§3.10) [estimate: the exponent, which makes the stronger usually but not always win]. A taker that wins has it in its free hand; one that loses, or cannot hold the extra weight, does not, and the act fails. A minute's light work. Offered only for a hand the look reports holding something (§5.7.1), of a person the look names.

#### 5.8.4 strike(a person)
With the first thing held, as on an animal (§2.17, §4.9.3): up to 5 blows, 12 s each, each of 0.5 × the thing's mass × (8 m/s)², **at most 300 J** (T-028: men's best average strike energy, Sprenger et al. 2016; a bound on every blow, on stones and animals too, added after the first run), × strength joules. *Since side work 12 (T-030) a full swing by the thing's moment about the shoulder: the same for anything held in the fist, more for wood by its lever, less or nothing for wood too heavy to hold up by its end (§5.8.11).* A blow lands with the striker's precision at striking persons (§4.12: strike × persons) × the share a body lets land: all for one asleep or lying, half for one standing or moving [estimate]. A landed blow wounds through injury's door `strikeBody` (§3.10):
- its effective energy E is its joules × (1 + 3 × the thing's edge), the edge's gain on animals (§2.17);
- **a blow's harm begins at 21 J of E** (T-029, side work 9): below it a blunt blow bruises and hurts (below) but splits no skin and starts no bleeding. 21 J is the clinically significant fracture of the temporo-parietal bone, the weakest region measured on real skulls with intact scalp (Schneider et al., as cited by Siegenthaler et al. 2019: onset 16 J; the frontal bone 37 and 47 J); porcine scalp over the skull lacerated from about the same forces as skulls break (Sharkey et al. 2012). One threshold for every region and age: bodies have no regions;
- bleeding: (E − 21 J) × 0.4 × blood volume ÷ (8 J a kg × the body's mass × 5 minutes) mL a minute, so that, as on an animal, landed energy past the threshold of about 8 J for each kg of the body kills (by shock, 40% of the blood lost, §3.10) once bleeding has clotted (5 minutes) [estimate: the 8 J a kg is §2.17's, not measured on persons; no measurement of the blunt energy that kills was found, and blunt blows kill people mostly through the head and brain, which bodies here do not have, so bleeding stands in for all of it];
- an open wound of 0.05 cm² for each J of E past the threshold (split skin) plus 0.2 × edge cm² for each J of all of E (a keen edge cuts at any energy, and such a cut bleeds only past the threshold) [estimates], with dirt 0.3 [estimate];
- **a bruise** (T-027, added after the first run, when struck sleepers did not wake): E goes into the struck tissue, which hurts as bruise ÷ 200 J of pain (a 30 J blow, 0.15: past the 0.1 rise at which pain wakes a sleeper or interrupts an act, §4.7.2) and fades with a half-life of 2 days [estimates]; no open skin, no microbes, nothing to rebuild.
A death by shock within 6 hours of a blow counts as **killed by blows** (a new cause of death), as one after an animal's wound counts as killed by an animal (§2.17). Not in this version: broken bones from blows, blows with bare hands, bites, holds and wrestling (5.8.9). Offered for each person when something is held.

#### 5.8.5 touch(a person)
The toucher walks to the person and keeps its body against it (within 0.4 m, inside exposure's 0.5 m of contact, §3.9) with a hand on it, following it if it moves, for up to an hour, or until the person is gone. Still work. What the two bodies get from it is only what physics already gives: each counts the other as covering 12% of its skin (§3.9), so in the cold touching warms both, as huddling does. Nothing else: no parasites are removed, no wound is cleaned [not modelled]. 4.2's attachment will read contact (§5.3).

#### 5.8.6 follow(a person)
The follower keeps within 10 m of the person [estimate: near enough to keep up with a walker], walking toward it whenever it is farther, for up to 3 hours, or until the person is gone, farther than 600 m (where a person's shape is lost in full light, §4.8) or a shore stops the way [simplification: light and cover are not re-read while it runs]. Where the person is going is not known (§5.7.1): the follower only keeps up. It is seen following while within the 10 m at a tick's end.

#### 5.8.7 attend(a person)
The watcher stands where it is with its eyes on the person for up to an hour, or until the person is gone or farther than 600 m. Still. It is seen watching whom (§5.7.5 left "who is looking at whom" to 4.3, and §5.6's `attendedModelBias` needs it). Nothing is learned from watching yet beyond what any act brings (4.4 adds learning by watching).

#### 5.8.8 Choice
For each of the four nearest persons in a look (§4.9.5): approach and avoid (as before), touch, follow and attend; strike if anything is held; give, once for each thing held; take, once for each hand the look reports holding something. The most candidates a choice holds rises from 96 to 128 so that four persons' acts never push things out.

#### 5.8.9 Alibi, and what is not in this version
- **Alibi.** Each is a movement of one body toward, against or alongside another, or of a thing from one grip to another; each exists where no society ever forms: any animal can pull at what another holds (scrounging), strike it, press against it (huddling against cold), keep near it as it moves (a young animal, a herd), watch it (prey and predator), and let go of what it holds where another body can close on it. Nothing in them says what comes of them: whether gives are returned, whether takers are struck, whether touching follows who was reared with whom is for the analysis layer to find (§7.3–§7.5, 4.5).
- **Not in this version:** bleeding into the tissues from many light blows (a prolonged beating can kill that way; since T-029 a blow under 21 J only bruises); a strike curve by mass fitted to measured strikes (T-028, T-029: light things strike several times weaker than measured and heavy ones at the bound, 5.8.10; *shaped in side work 12, §5.8.11*); food that can be held and so given or taken (all food is eaten where it lies, §4.9.3; carrying food is a mechanism in the world and in acts, for a later milestone, and §7.3's check of gives needs it; *built in side work 10, §5.9*); broken bones from blows, bare hands, bites, holds and wrestling; resisting by any act other than the grip; a person carried by another (needs infants: Q11); who takes part in what another is doing (signals, Phase 5).

#### 5.8.10 Checked
- **Tests** (`tests/unit/acts-on-persons.test.ts`): give into a free hand, walked 20 m, and not to a sleeper, a full pair of hands or with nothing held; take freely from a sleeper, and against an awake grip won about half the time between equal grips, 0.8 with the holder's arm at half use and 0.2 with the taker's, no contest without a free hand; blows that wound, bleed and mark the body, landing about a quarter of the time on a body standing and half on a sleeper at a novice's precision, a heavy edged thing killing a sleeper within the hour, counted as by blows; a 30 J blow raising pain past 0.1 and its bruise halving in two days; touch within 0.4 m with exposure's contact on both; follow within 10 m of a walker and lost past 600 m; attend standing still; choice's candidates for a named person holding something and for a shape; every act kind's key decoded; and, over two days of 20 founders choosing and acting, every object held in exactly one hand of its holder; since T-029, blows with a 0.6 kg thing that bruise without splitting skin or bleeding (20 beatings no longer kill), 200 blunt blows of 15 J that hurt a sleeper and do not kill it, a 167 J blow that bleeds, and an edge that cuts under the threshold without bleeding. `tests/unit/minds.test.ts`'s count of candidates now includes the persons' acts.
- **Described** (100 founders, seed 11, the Hadza's temperatures, 20 days; D-075): 80 alive at day 20 against 85 on `main`; **12 dead of blows** (8 in each of the two earlier variants); gives, takes, touches, follows and watches each begun some 150–400 times. Striking costs the striker nothing it feels, and each new person is a new key with the prior's uncertainty, so curiosity's bonus (§4.7.10) makes each worth trying once; and a blow's bleeding is linear in its energy with no threshold. The first is the mind as built; the second is a calibration question, the next item of work.
- **How much light blows bleed** (side work 9, 2026-11-30; T-029, D-076; `experiments/P4-blows/`): a watcher of every blow landed on persons (100 founders, 20 days, the Hadza's temperatures) found that blows were mostly light (E a median 8–11 J, things swung a median 0.35–0.37 kg) and none edged, but that **the dead were killed mostly by a few blows of stones of 2–19 kg at 120–310 J each, near the 300 J bound**: on seeds 11–18 on `main`, 82 of the 103 dead of blows took such blows (17 more from strikers the watcher could not name, each tick of them landing hundreds of joules), and 4 died of light things alone. With the 21 J threshold: deaths by blows 81 of 800 against 103, none of light things alone, 68 with heavy stones; alive at day 20, 628 against 598 (runs diverge from the first different draw, so per seed they differ both ways). **What now decides deaths by blows is the heavy end of the strike curve:** the bound lets a 15 kg stone strike like a 1.3 kg club at full effort, five times a minute, where measured horizontal strikes fall past the best mass (Sprenger et al. 2016); a heavy stone brought down on a body lying is another matter (15 kg dropped from 1.2 m is about 180 J). The light end is several times too weak (T-028). Fitting the curve was left (T-029 says why).
- *Correction (side work 12, D-079): the heavy things that killed above were **wood poles 1.5–4 m long**, not stones (`takeStone` makes none over 3 kg); a watcher that reads the material found 100 of 125 and 125 of 145 blows with things of 2 kg or more at persons were with wood (§5.8.11).*
- **Cost, not resolved:** roughly 5–25% more per agent-tick (100 founders, seed 12, 5 days, alternated on a noisy 2-core sandbox: `main` 29.6 and 32.6 µs, the branch 33.7 and 39.9), the persons' acts adding up to 32 candidates a choice; `bench/mind-loops.ts` should measure it before 7.0.

#### 5.8.11 The strike curve (side work 12) [provisional]
Written 2026-11-30 (side item 12, tagged [F], on Opus; D-079, T-030) after a measurement and before the change. Code: `src/sim/mind/acts.ts` (`blowEnergyJ`, the door every blow's energy comes from; `ACTS.swingArmM`, `swingArmKgM2`, `gripMostNm`).

1. **What founders swing** (`experiments/P4-strike/swung.ts`, which reads, for every body striking or knapping, the seconds worked in a tick and what its hands hold): at persons a median 0.2–0.9 kg (light stones and portions of food in the fist); **almost every blow with a thing of 2 kg or more was with a wood pole 1.5–3.9 m long**, swung by one end at the 300 J bound. Knapping (manipulate) is by far the most blows (13,000–32,000 in 20 days a seed).
2. **What was read** (T-030): men's horizontal strikes with handled things on a static pendulum average 67.3–311.5 J, the most at about 1.3 kg for a 1 m thing with its mass in the far quarter, falling past it, and higher for shorter things down to 0.3–0.4 m; women's 30–202.6 J (Sprenger et al. 2016, abstract); men's everyday things 51–167 J (Siegenthaler et al. 2018, abstract, masses not given); knappers' 600 g hammerstones meet the core at 2.4–4.0 m/s, 1–7 J (Bril, Parry & Dietrich 2015, full text). The pendulum's energies carry the arm behind the thing; nothing measured a stone in the fist.
3. **Strike needs no effort to choose.** A full swing is what strike does; a controlled blow is what striking one held thing on another must be (the other hand holds what is struck). Choosing how hard to strike would be a mind mechanism, and nothing found needs it.
4. **A full swing** (strike on a lying thing, an animal or a person) turns the arm about the shoulder. Wood is gripped at one end and reaches beyond the hand; anything else is held in the fist. With r = 0.65 m from shoulder to grip [estimate], d the thing's centre of mass beyond the grip (L/2 for wood, 0 in the fist) and L its length (0 in the fist), the thing's moment about the shoulder is J = kg × ((r + d)² + L²/12). The swing turns at most at 8 m/s ÷ r at the hand (3.3's 8 m/s kept: no stone in the fist was measured; boxers' straight punches are about 9 m/s, as remembered) and gives arm and thing at most W = 300 J (T-028's bound, now the work of a swing) × (1 − kg × g × d ÷ 82 N·m), the arm's moment being 0.4 kg m² [estimate]: **E = the lesser of ½ J (8 m/s ÷ r)² and W × J ÷ (0.4 + J), × strength.** 82 N·m, the most turning load a grip holds up while swinging, is fitted so that 1 m things with their mass at 0.875 m strike hardest at 1.3 kg (229 J at strength 1; 211 at a founding man's 0.92). In the fist J = kg × r², so **anything not wood up to 3 kg strikes exactly as before**, to the bit (stones are at most 3 kg). A 1 m stick of 0.35 kg strikes at 37 J (11 before), one of 1.5 m and 1 kg at 163 J (32), a 2 m pole of 3 kg at 184 J (96), one of 5 kg at 118 J (160); **a pole whose weight the grip cannot hold up by its end (kg × L above 16.7 kg m: a 3 m pole over 5.6 kg, a 2 m one over 8.4 kg) is not swung: the strike fails at once**, as with nothing held.
5. **A blow on a thing held in the other hand** (manipulate, knapping) was left as 3.3 set it (½ × kg × (8 m/s)², at most 300 J, no lever) until it could be fitted with §2.15's flaking. *Since side work 14 (T-031, D-081):* it is controlled, since the other hand holds what is struck: the thing meets it at **4 m/s** (Bril, Parry & Dietrich 2015's untrained knappers; trained ones 2.75, experts 2.43, who fit the energy to the flake they want, which is not built), ½ × kg × (4 m/s)², never more than the full swing of the same thing, × strength; a pole too heavy to swing by its end gives none and the act fails at once. §2.15's flaking was refitted with it. Code: `ACTS.knapMs`; checked in `tests/unit/knapping.test.ts`.
6. **Checked** (`tests/unit/strike-curve.test.ts`; `acts-on-persons.test.ts`'s last test): anything not wood up to 3 kg strikes as ½ × kg × 64, to the bit; a 1 m stick of 0.35 kg at least three times a stone of its mass, in the function and as bruise per landed blow in the act; a club-like 0.4 kg thing with its mass at 0.9 m at 60–110 J at strength 0.92 (measured 93.5 J); 1 m far-quarter things hardest at 1.3 kg; a 3 m pole of 10 kg not swung and the act failing with nothing landed; a 2 m pole of 3 kg under the bound, and a heavier one of the same length lower; knapping's blow unchanged. All of 3.3b's tests (`encounters.test.ts`) and the materials and skills tests pass unchanged; a world without persons runs no act, so Phase 1's ecology is untouched.
7. **What it does** (seeds 11–18, 100 founders, 20 days, the Hadza's temperatures, against `main`; `experiments/P4-strike/results.md`): deaths by blows 18 of 800 against 65; alive at day 20, 653 against 599. The dead now took their heaviest blows from sticks and poles of 0.8–7.4 kg at 66–225 J. A description, not a target: no number above was set by it.
8. **Not in this version:** what the arm behind the thing carries into a blow (the measured energies include it; adding it needs a rule for what is hard, since a handful of berries in a fist is not a hard impactor), so light handled things and stones in the fist strike lower than measured (a short wrench about a quarter of 51 J); men's and women's difference (84% measured; strength gives about 19%); gravity's help when a heavy thing is brought down on a body lying; gripping a long pole near its middle, two-handed swings and thrusts; children's arms shorter than r; the measured fall past the optimum is only shaped, not fitted (the 2016 table was not readable).

### 5.9 Food that can be held (side work 10) [provisional]

Written in side work 10 (2026-11-30, [O], unattended, while Q11 holds 4.2, D-065) before the code. Until now all food was eaten where it lay (§4.9.3): a plant's food was a layer per cell and a carcass's meat another, and only stones, wood and hides were objects (§2.15), so a give (§5.8.2) could move nothing edible and §7.3's check of gives could not mean anything. This makes a portion of food a thing: **picked, dug or cut into a hand, it can be carried, dropped, given, taken and eaten later, and it spoils.** `consume(object)` and `carry` were in §5.5's closed list from the start; no act kind is added. A mechanism in the world (a material) and in acts on things, not between agents (D-034: the owner is told, no wait). Code: `src/sim/world/materials.ts` (the food materials, `spawnPortion`), `src/sim/world/pathogens.ts` (spoiling), `src/sim/mind/acts.ts` (gathering and eating a portion), `src/sim/mind/cues.ts` and `choice.ts` (what it is seen as, the candidates).

#### 5.9.1 A portion is an object of a food material
Nine materials join §2.15's catalogue, appended so no id changes: **meat** (id 9) and **the food of each plant species** (id 10 + the species' catalogue index: grass seed, tubers, berries, nuts, greens, bitter root, nightshade, reed root). A portion's mass is the food's mass. As a material it is soft (hardness 1), pliable (a blow does not break it: struck against a stone, it is unharmed and nothing comes of it), has no edge, does not burn (it is wet), insulates nothing and screens nothing, density 1,000 kg/m³ (only its length depends on it) [estimates]. A new object column, **`pathogenLoad`** (0 to 1, 0 for everything but meat), carries the load meat had where it was cut (§2.14). The materials' count of kinds for skills (§4.12) is unchanged: food materials are not things an act is practised on (eating a portion is chewing, below).

#### 5.9.2 Gathering a portion: pick up on a plant or a carcass
`pick up` already gets a thing "picking, pulling, digging out" (§3.11's skill acts); on a plant seen now, or a carcass, it now **gathers a portion into a free hand** instead of the mouth. It walks to the cell as eating there does, then works **as eating there works**: the same rate by hand (an expert's and a novice's share by species, §4.12, §4.15.4), the same stick for dug species (§4.15.5), the same keen edge for meat (§4.9.3), the same tiredness and arm use, the same effort (light; moderate when digging), and the same practice (consume × species, which since D-055 stands for picking and digging). What it gets goes into a portion in a free hand, not the stomach. The portion is made in its first tick of work that gets anything (`spawnPortion`, lying where the body stands, then taken into the hand); later ticks add to it (meat's load mixed by weight). It is **done** when the portion is full, the food is gone, or after 2 hours of work (eating's limit); it **fails** if no hand is free or nothing is got in its first tick of work. It does not depend on hunger or a full stomach: a body can gather when it could not eat. The act may last 3 hours from its start, as eating may.

**How much a hand holds** without a container (`ACTS.portionKg`) [estimates, by the food's form]: a cupped handful (about 0.15 L) of small loose things, **0.1 kg** of grass seed, berries, nightshade or nuts (opened, as eating opens them, §4.12); a bunch of leaves held by the stems, **0.4 kg** of greens; roots gripped, one large or a few together, **2 kg** of tubers or bitter root, **1 kg** of reed's thinner roots; **2 kg of meat**, a piece torn or cut away. The weight held in all is still at most 25 kg × strength (§4.9.3). Containers (a hide folded, a bark tray) are not in this version.

#### 5.9.3 Eating a portion: consume on a food object
A portion **held** is eaten where the body is; one **lying** is walked to (within 2 m) and eaten where it lies, if no one holds it. The getting-out was done when it was gathered, so eating it is only chewing and swallowing: **1.5 kg an hour** for every food [estimate: people eat a soft meal at about 30–50 g a minute; raw roots and raw meat take longer], with no skill and no practice, still effort (sitting). What it does to the body is exactly what eating that food where it grew or lay does (§4.9.3, §4.13, §4.14.2): its energy at raw digestibility through `ingest`, its mass to the stomach, its water share through `drink`, a plant's toxin through `poison` with its delay, meat's microbes through `exposeGut(meatDose(kg, its load))`. It is **done** when the stomach or gut is full, the portion is gone (under 1 g, §2.15), or after 2 hours; it **fails** if nothing is eaten in its first tick of work, or the portion is gone or in someone else's hands before it is reached. Kilograms eaten count in the tallies of what was eaten (`PLANT_KG`, `MEAT_KG`) as well as in the portions' own.

#### 5.9.4 Spoiling
Once a day the pathogens system (§2.14) goes over the food objects, lying or held [simplification: a held portion is at the ground's wetness where its holder stands]: **plant food** loses mass with its species' storage half-life (§2.12's catalogue, `storageHalfLifeDays`, real days: greens 2, berries and nightshade 4, reed root 10, tubers 20, bitter root 30, nuts 300, grass seed 2,000) × the rot factor where it is (warmth × wetness, 1 at 12 °C on half-wet ground, §2.15, as hides rot); **meat** rots as carcass meat does (2% a day plus 0.6% for each °C above freezing, §2.13) and its pathogen load rises as carcass meat's does (0.015 a degree-day above 4 °C, at most 1, §2.14). A portion under 1 g is gone. Nothing else takes it: animals do not eat portions [not in this version: vultures and predators take carcass meat, not a portion lying].

#### 5.9.5 What it is seen and felt as
Nine perceived classes, one for each food material ("meat, a piece", "berry, a portion", …), in the ground's sight group (60 m in full light, like a stone), seen only fresh (objects only, not the still view), **appended after the 53 classes**, so no class number changes (62 in all; a touch-on cue holds 256). Their kind is a new `ClassKind.FOOD`. A portion lying is seen as its class; one held is felt by touch as that class (§4.16.1) and seen in another's hands within its range (§5.7.1); someone eating one is seen consuming it (§5.7.1). A mind gets only the class number: it must learn that eating "berry, a portion" relieves hunger, as it learned it for the bush, and nothing links the two classes but what it learns (T6).

#### 5.9.6 Candidates
A plant or a carcass in the look offers **pick up** (gather a portion) beside consume, when a hand is free; a portion lying offers **consume** and, with a free hand, **pick up**; each portion held offers **consume** (beside drop, give and the rest). A non-person percept now offers at most four acts (consume or strike, pick up, approach, avoid), so a choice holds at most 20 × 4 + 4 persons × 10 + 2 consumes and 2 drops of things held + manipulate + rest, sleep, explore = 128 before "go there" adds up to 3: **the most candidates a choice holds rises from 128 to 136**.

#### 5.9.7 Alibi
Food detached from a plant or a carcass is a piece of matter like any other: it can be held, carried, put down, picked up again, and it rots. Animals that live alone carry food (a squirrel's nut, an otter's shellfish carried to a rock, a leopard's kill dragged off), because food eaten later or elsewhere (out of a predator's reach, out of the sun, when the stomach has room) is worth more than food that cannot be. Nothing here says why to carry it or to whom: whether anyone gives food, to whom, and whether gives are returned is for the analysis layer to find (§7.3).

#### 5.9.8 Not in this version
Containers (a hide folded round food, a bark tray), so a hand holds one portion; processing (cracking nuts with a stone, pounding, soaking, cooking: §4.9.9), so striking a portion with a stone does nothing; caches as anything more than portions dropped together; animals taking portions; a soft thing striking more softly than a hard one of its mass (§5.8.4 reads only mass); portions of a hare (hares are eaten whole by animals only); a portion's look changing as it spoils.

#### 5.9.9 Checked
- **Tests** (`tests/unit/held-food.test.ts`): the eight materials and the 53 classes keep their numbers, and each food material has a class of kind FOOD, ground range, not still, that touch reports as sight does; a plant and a carcass offer gathering beside eating while a hand is free, a portion lying offers eating and picking up, each portion held offers eating, and full hands offer neither gathering nor picking up; a novice gathers a handful of berries in one tick into a hand, at eating's rate and effort, with a full stomach, nothing eaten; tubers by hand fill one portion tick by tick for two hours of work, faster with a stick held, the stick kept; nothing is gathered with both hands full; meat cut faster with a keen edge, its portion carrying the carcass meat's load, mixed by weight when the carcass fouls further; a bitter root portion eaten at 1.5 kg an hour gives its energy, water and poison as eating the root where it grows, a piece of foul meat its microbes, eaten up and the hand empty; a portion lying 20 m off walked to and eaten, one in another's hand not; portions lying or held lose a day's mass by their half-life × the rot factor, nuts keeping and greens not, meat at carcass meat's rate with its microbes rising, and one spoiled under a gram gone; a portion given into another's hand. `tests/unit/minds.test.ts`'s count of candidates now includes gathering.
- **Described** (100 founders, seeds 11–18, 20 days, the Hadza's temperatures, against `main`; `experiments/P4-held-food/results.md`): **7,111 portions made, 2,127 kg gathered, 920 kg eaten from portions; portions given 447 times (47 kg) and taken 131 times.** Alive at day 20, 599 of 800 against 628; deaths of thirst 90 against 54, by blows 65 against 81, by animals 40 against 33; founders ate about 5% less and drank about 18% less. Gathering is a new option every plant offers, novices try it, an hour gathering is an hour not eating or drinking, and only 43% of what was gathered was eaten. A true result of the mechanism and the mind as built; nothing was tuned (`GUARDRAILS.md` T4).
- **Cost:** not resolved; 20-day runs of 100 founders took the same 7–10 s on `main` and the branch on the 2-core sandbox.

### 5.10 The per-individual ledger, without co-rearing (side work 11) [provisional]

Written in side work 11 (2026-11-30, [O], unattended, while Q11 holds 4.2, D-065) before the code. It builds four of §5.4's seven entries: **familiarity, net gives, harm received and observed foraging success**. Code: `src/sim/mind/ledger.ts`; the mind system writes looks into it (`mind.ts`), and give and strike a person write what they did (`acts.ts`). **Nothing reads it yet:** choice and learning take the same cues as before, so a run's behaviour is unchanged (§5.10.8).

#### 5.10.1 Why only four, and why now
Q11 decides how long infancy lasts. Co-rearing is presence "during the younger one's early childhood" (§5.2), and attachment (§5.3) grows with co-rearing and feeds the separation drive, whose subject is infants and those who carry them: **the co-reared flag, bond strength and the separation drive wait for Q11** (4.2's rest). **Signal reliability** needs signals (Phase 5). The other four read nothing about infancy or signals: who has been seen and for how long, what passed between hands, who struck, who was seen eating. They are memory of individuals that §4.3 and §5.4 have listed since Phase 0, not a mechanism found missing, so no owner wait (D-078). *(The co-reared flag, bond strength and the separation drive built in 4.2's rest: §5.12.)*

#### 5.10.2 An entry
Per agent, up to **64 known individuals** [estimate: more than a forager camp of about 30, room for visitors and neighbours], each in `learned` columns (`LEDGER_COLUMNS`), so a new agent knows no one (T5) and the blank-slate guardrail covers it:
- **who** (an id; ids are never reused) and **when last perceived** (a tick: by a look, a give either way or a blow);
- **hours seen** (familiarity, §5.10.3) and **hours seen eating** (observed foraging success, §5.10.4);
- **net gives** and the tick it last changed (§5.10.5);
- **harm received** (§5.10.6).

A person enters when a look names it (within the range for telling who, §4.8), when it puts something into the agent's hand or the agent puts something into its hand, or when it lands a blow on the agent. A shape too far to tell who never enters. **When all 64 hold someone, a new person replaces the one perceived least recently** (the association table's rule, §4.7.5): someone is forgotten only after 64 others have been perceived since. No agent has an entry for itself.

#### 5.10.3 Familiarity: hours seen
At every look, each person the look names is credited with **the time since the agent's last look** (when the act now ending began), **at least one tick and at most one hour** [estimate]. This is scan sampling (Altmann 1974: each scan stands for the interval since the last): an agent that looks every 20 minutes beside someone through a day credits about the hours they were awake together, while a long sleep or a long act credits at most an hour on waking, since the other may have come and gone. Familiarity **never fades** [simplification: primates recognise group members after years apart]; the tick last perceived is kept so a reader can weigh absence (§5.3's attachment, which decays with absence, will).

#### 5.10.4 Observed foraging success: hours seen eating
With the same credit, a look adds to **hours seen eating** when it sees the person's hands working at consume (§5.7.1) on anything but water: on a class seen to be a plant, a carcass or a portion, or on a thing too far away to make out (water is seen at 400 m, so a consume whose thing is not made out within the 150 m of telling who is never drinking). The share of the time a person was seen that it was seen eating is what a reader takes as its foraging success: **how much it eats is not on the surface; that it eats is.** Eating and drinking look different (a mouth at the water, hands to the mouth), so telling them apart gives nothing about what is edible (T6): a person seen eating a bitter root counts as eating. Gathering (pick up on a plant, §5.9.2) does not count; eating what was gathered does, when it is eaten.

#### 5.10.5 Net gives
**+1 for each thing a person puts into the agent's hand, −1 for each thing the agent puts into the person's hand** (§5.8.2), as each give lands, **recency-weighted with a half-life of 7 days** [estimate: no measurement of how long forager or primate memory of a transfer lasts was found; long enough to span the days between meetings in a camp]. Kept as its value when last changed and that tick; it decays when it next changes, and a reader decays it to now by the same rule (`netGivesNow`). **A count, not a mass or an energy:** what a thing is worth is for the mind to learn, not for the ledger to know (T6), so a stone counts as a portion of meat. Takes are neither gives nor harm here (§5.10.9).

#### 5.10.6 Harm received
The sum, over every blow the person lands on the agent (§5.8.4), of **that blow's bruise pain**: its effective energy ÷ 200 J (interoception's scale for bruising, §5.8.4), at most 1 a blow. It never fades [simplification, like familiarity]. **A blow on a sleeper counts only if, after it, the bruise the body carries hurts at least 0.1**, the rise at which pain wakes a sleeper (§4.7.2): a blow too light to wake it is not felt as anyone's.

#### 5.10.7 Who is told, and when
- **Looks** happen in the decide phase (§1.6) and write only the looker's own ledger, so the order agents decide in changes nothing.
- **Gives and blows** happen within reach (2 m, §5.8.1 item 3), between bodies in contact or nearly so, and are written to both ledgers as each lands in the act phase: the giver's −1 and the receiver's +1, the struck body's harm. **Within reach a body is told by touch, smell and voice as well as sight**, so these are always attributed [simplification: perception's range for telling who falls under 2 m only in darkness among full cover]. A struck sleeper is the exception in §5.10.6.
- Nothing is written for an agent in the tick it was spawned (`GUARDRAILS.md`, blank slate).
- The random-policy baseline (`blankMind`) keeps a ledger too: it is a record beside the predictor, not part of what choice reads, and nothing reads it.

#### 5.10.8 What reads it
Nothing in the simulation yet. Its readers are, each in its own milestone and written here first: attachment and the separation drive (4.2's rest, after Q11), the gain of observational learning by `successBias` (§5.6, 4.4), the credibility of signals (§6.5, Phase 5). *(Since side work 13 the copying weight reads hours seen eating and the new watcher-hours, §5.11.3–§5.11.4.)* The analysis layer reads it through `readonly.ts` (the `ledgers` observer, and §7.3's shuffled-ledger null), and the page's card of a person shows it (§10.1).

#### 5.10.9 Alibi, and what is not in this version
- **Alibi.** Telling individuals apart and remembering what each did needs no society: territorial animals answer a known neighbour less than a stranger (the dear-enemy effect, Fisher 1954; Temeles 1994) [from memory], and an animal among others of its kind, whatever comes of it, is better off remembering which of them struck it, which put food in reach and which it has seen at food. Nothing in the ledger says what to do about anyone: whether gives follow gives, whether the harmful are avoided or struck back, is for minds to learn and the analysis layer to find (§7.3, §7.11).
- **Not in this version:** bond strength, the co-reared flag and the separation drive (Q11; *built in 4.2's rest, §5.12*); signal reliability (Phase 5); takes, either way (whether a take is a harm, a give in reverse or neither is a reader's question; a reader that needs them adds them here first); what a person was seen doing to third parties (harm or gives observed between others: §5.4 lists only what was received); familiarity fading; what was given (a count only); knowing a person by voice beyond sight (Phase 5's signals).

#### 5.10.10 Checked
- **Tests** (`tests/unit/ledger.test.ts`): a look credits the person it names 20 m off with two ticks when the last look was two ticks before, an hour at most after a long act, one tick for a look in the same tick, and writes only the looker; a shape 300 m off and the looker itself get nothing; seen eating takes the same credit for consume at a bush and on a thing too far to make out, not for drinking or gathering; two gives leave the giver −2 and the receiver +2, halved after 7 days and quartered after 14, and a reader asking early never grows them; blows of 30 J and 500 J add 0.15 and 1; a sleeper is no one's harm for a 10 J blow it would not wake from, and is for one that leaves a bruise that wakes it; through the act, a sleeper's harm is the bruise its blows left ÷ 200 J; the 65th person takes the place of the one perceived least recently, with nothing of it kept; nothing is written for a body spawned this tick, while the giver spawned earlier records the give; and over two days of 20 founders every entry is another founder, perceived no later than now, seen eating no longer than seen, with gives recorded wherever gives were done. The page's test reads every person's ledger into words.
- **Behaviour unchanged** (`experiments/P4-ledger/`; 100 founders, seeds 11–18, 20 days, the Hadza's temperatures): who is alive, deaths by cause, every act tally and every living founder's position are the same as `main`'s to the last digit on all eight seeds.
- **Described:** at day 20 a founder knows 3–9 persons and has seen each for 5–12 hours in all; persons are seen eating a tenth to a fifth of the time they are seen; 46–194 entries among the living record a give and 38–166 a blow (`experiments/P4-ledger/results.md`). Founders spread over a 3 km disc spend little time near one another, so ledgers stay thin: on average 3–9 of their 64 places hold someone.
- **Cost** (`bench/ledger-look.ts`): a look's credit for 16 persons named among 64 held (the worst case) about 0.8 µs; at the 0.25–0.32 persons founders' looks name at noon, under the noise of a look; whole runs could not resolve it.

### 5.11 Copying others, the part plainly designed (side work 13: 4.4 ahead of 4.2) [provisional]

> *Q19 answered 2026-11-30 (D-083): (a) and (b) together, only while attending, weighed by the copying biases; not (c). 4.4's rest writes it here first.*

Written in side work 13 (2026-11-30, [O], unattended, while Q11 holds 4.2, D-065) before the code. It builds the part of §5.6 and §4.7.11 that is plainly designed: **the three copying biases on the genome, what each reads, and the partial skill boost from watching**. The other part, **vicarious action–outcome associations** (§4.7.11: an observed act and its visible outcome updating the observer's table "as if experienced"), is not plainly designed and waits for the owner (Q19, §5.11.7). Code: `src/sim/mind/copying.ts` (watching and the weight), `src/sim/mind/dials.ts` and `src/sim/body/genetics.ts` (the dials), `src/sim/mind/ledger.ts` (watcher-hours), `src/sim/mind/mind.ts` (the call). None of these depends on infancy's clock (Q11); §7.2's check (offspring of skilled foragers outperform orphans) needs births and waits for it.

#### 5.11.1 Watching is attending
§5.5: attend is "needed for copying". A mind copies only what it saw while it attended a person (§5.8.7). **At the look that ends an attend act** (done, failed, interrupted or out of time), if that look names the person attended, what it sees that person's hands working at, and on what (§5.7.1), is what was watched, for **the time since the attend began, at least a tick and at most an hour** (attend's own limit) [simplification: scan sampling at the look that ends it, as the ledger's familiarity, §5.10.3]. Nothing is copied from a person merely seen at a look, from a shape too far to tell who, or from a thing worked on too far to make out (§5.7.1's ranges, read by the look itself). So whether to watch is the mind's own choice, learned about like any act, and **a mind that never attends never copies**: copying is never forced (`GUARDRAILS.md` rule 2), though the faculty is given (§0.2's floor: "the ability to watch and copy others"), as perception is.

#### 5.11.2 The partial skill boost (§5.6)
Watching a person work at an act on a kind of thing adds practice to the watcher's own skill at that act and kind (§3.11, §4.12): **0.25 s of practice for each second watched** [estimate: watching alone improves a motor skill less than doing it and more than nothing (Mattar & Gribble 2005: watching another learn a force field helped; reviews of observational practice, e.g. Ste-Marie et al. 2012), as remembered] × the copying weight (§5.11.4). The pair is the one the model's own act practises (§4.12, §5.9.2):
- consume, or gathering (pick up), on a plant → consume × that species; on a carcass → consume × carcass;
- strike on a person (named or a shape) → strike × persons; on an animal → strike × its kind (a hare: hare); on a lying stone, wood or hide → strike × its material;
- manipulate → manipulate × the material of the thing in the second hand (the one worked, §4.12), only when the look makes out both things held.

Eating a portion (chewing, no skill), drinking, and anything done to or with food struck or knapped give nothing, as they give the model nothing (§5.9.1). **How skilled the model is does not enter**: skill is not on the surface (§5.7.1), and how often a person is seen eating is what successBias reads. Practice's own rule holds: nothing is added in the tick a body was spawned.

#### 5.11.3 What the biases read (§5.6)
Each reads only what the watcher has perceived:
- **successBias**: the model's observed foraging success, its hours seen eating ÷ hours seen (§5.10.4), against the same share over everyone the watcher knows (Σ eating ÷ Σ seen).
- **attendedModelBias**: how much others are seen watching the model. A new ledger entry, **watcher-hours** (`ledWatchH`): at every look, each person the look names is credited, beside its hours seen, with the same hours × the number of other persons the look names seen attending it (watching whom is on the surface, §5.7.1, §5.8.7). The looker's own watching does not count: it is others' attention that is the sign. Read as watcher-hours ÷ hours seen, against the same over everyone known.
- **conformityBias**: how many others are seen doing what the model is seen doing: the other persons the same look names whose hands are seen at work on the same pair of §5.11.2 (eating or gathering the same species counts as the same work).

#### 5.11.4 The copying weight
> w = r_s ^ successBias × r_a ^ attendedModelBias × (1 + n) ^ conformityBias, at most 4,

with r_s = (s_model + 0.05) ÷ (s_known + 0.05), r_a the same for watcher-hours, and n the count of §5.11.3 [estimates: the 0.05 keeps a model never seen eating from weighing nothing and a watcher who knows one person at a ratio of 1; the bound keeps one look's hour from counting as more than 4]. **At every dial's neutral 0 the weight is 1** for every model and every behaviour: watching counts, unbiased in whom. Each dial can evolve either way (−2 to 2): a negative successBias copies those seen eating least, a negative conformityBias the rarer behaviour. Powers use `dmath.pow`.

#### 5.11.5 The dials
Three join the genome after `restlessness` (D-047's machinery; `DialIndex` 11–13), each a heuristic for whom to copy, which `GUARDRAILS.md` T3 allows with an alibi. They could feed hoped-for outcomes (§7.2: techniques spreading), so **founders' alleles are drawn centred on the neutral 0, from −1 to 1** (§0.2, D-005), noise sd 0.05, mutation sd 0.1. A pipeline without genetics gives 0. Appending them changes the draws of every founder after the first (one stream, as 3.7c's two did), so runs differ from `main` from tick 0: the null model is the same branch with copying off (§5.11.6).
- `successBias` ALIBI: an animal foraging within sight of others of its kind learns what is worth eating sooner, and at less risk, from those it has seen at food more often; it pays among foragers who never meet again.
- `attendedModelBias` ALIBI: where what makes another worth watching is hard to see, that others of its kind keep their eyes on it is a cheap sign that something worth seeing is there (animals follow others' gaze toward food and danger); it needs no lasting ties.
- `conformityBias` ALIBI: what many of one's kind are seen doing has been tried by many, so it is more often worth doing than what one alone does (sticklebacks choose the patch most others feed at; Pike & Laland 2010, as remembered); any loose aggregation offers it.

#### 5.11.6 The ablation
`mindSystem(makePredictor, { copying: false })` leaves out the skill boost: watching adds no practice. The ledger still keeps watcher-hours, which nothing else reads, so nothing else changes. A mind built so is the null model for this section's measurement.

#### 5.11.7 Not plainly designed: vicarious associations (Q19)
§4.7.11 says an observed act "and its visible outcome (eating, being struck, falling ill)" updates the watcher's (target, act) association "as if experienced". But a mind sees only the surface of another body (§4.1): that someone digs a root and eats it, not how hungry it was or how much the root helped, nor a poison's pain hours later (vomiting is not seen, §5.7.5). An update "as if experienced" needs an outcome in the watcher's eight channels, and nothing seen gives one. Three readings, each a different mechanism between agents, so the choice is the owner's (`CLAUDE.md`, `GUARDRAILS.md` §4):
- (a) **only what shows on the body**: a wound, burns, a limp or an arm that hangs that appears on the watched person during the act watched teaches the watcher that act on that thing as a pain, about what its own body would feel from such an injury [the size of that pain would be an estimate], at the copying weight; eating teaches nothing about food.
- (b) **also what others are seen choosing**: what persons are seen doing to a class of thing adds a pull toward doing the same at the watcher's next choices, weighted by the copying weight, and predicts no outcome (rats come to prefer foods they smell on companions' breath, even on companions made ill: Galef et al. 1983, as remembered). A term in choice beside curiosity's bonus, not the table.
- (c) **the watcher's own past lent to what it watched**: the act watched is credited with what that kind of act has brought the watcher, shrinking its uncertainty as experience does. A poison seen eaten would be learned as food.

Recommendation: (a) and (b), only while attending, at the copying weight; not (c). None is built. *(Answered 2026-11-30, D-083: (a) and (b), not (c). Built in 4.4's rest: §5.14.)*

#### 5.11.8 Not in this version
The vicarious associations (Q19; since 4.4's rest, §5.14); copying by following, or by watching without attending; a model's skill (how much it gets) as something seen; copying animals (their acts are not seen as acts, §2.17); sounds; watcher-hours fading (like familiarity, §5.10.3).

#### 5.11.9 Checked
- **Tests** (`tests/unit/copying.test.ts`): the three dials on the genome, neutral at 0, founders' means within 0.1 of 0 and spread past ±0.5; an hour watching a person dig tubers adds exactly a quarter of an hour of practice at digging tubers, two ticks two ticks' worth, five hours one hour's; nothing after a follow, from a person the look does not name or sees only as a shape, from work on a thing not made out, from drinking or a portion, with copying off, or in a spawn tick; the pairs for gathering, striking a named person, a shape and a deer, and knapping by the second thing held (none when it is not made out); the weight 1 at neutral dials, the success and watcher-hour ratios at 1, 3 for two others at the same pair (eating and gathering tubers; a striker not), and bounded at 4; a look crediting two watchers × the hours to the person watched and nothing to the watchers; and 20 founders for two days with copying on and off. `memory.test.ts`'s bound on the least founder `traceHalfLife` moved from 0.2 to 0.1 h (the founders' floor less 3 sd of noise; the new draws put one founder at 0.194).
- **Described** (`experiments/P4-copying/results.md`; seeds 11–18, 100 founders, 20 days, the Hadza's temperatures, against copying off): 248 watches gave practice, about 63 hours in all, **about 5 minutes a founder**; alive at day 20, 657 against 655, deaths of thirst 79 against 79, the living's best eating skill the same to the second decimal; seeds 11 and 13 identical. Founders seldom attend and seldom see the person attended at practised work. Nothing was tuned.
- **Cost:** a weight and a skill write at each look that ends an attend (about 250 a seed in 20 days) and, at every look, a count of watchers among the persons named (a few at most): not measurable in whole runs (6 s for 20 days on and off).

### 5.12 Co-rearing, attachment and the separation drive (4.2's rest) [provisional]

Written in 4.2's rest (2026-11-30, [O], unattended) before the code. It builds the rest of §5.2–§5.4: **the co-reared mark, bond strength, and the separation drive** (§4.2's closed list has held "separation discomfort" and its `attachmentStrength` dial since Phase 0; §3.7's dial list holds `attachmentStrength` and `separationSensitivity`). Infancy's clock is the body age of §3.13.1 (D-086). Code: `src/sim/mind/ledger.ts` (the three new entries and the drive's value at a look), `src/sim/mind/interoception.ts` (the channel), `src/sim/mind/mind.ts` (the call), `src/sim/mind/dials.ts` and `src/sim/body/genetics.ts` (the two dials). Nothing here names who is kin: the genealogy stays unread (§3.7), and every input is something the agent perceived or its own body's age.

#### 5.12.1 What a look credits, beside familiarity
At every look, each person the look names is credited with the look's hours *h* (the time since the last look, a tick to an hour, §5.10.3), and now also:
- **Contact hours** (`ledTouchH`): *h* again if the two bodies were in contact in the last tick: the person is seen at touch *on the looker* (its hands' act is touch and what it was on is the looker's own individual cue, §5.7.1), or the looker's own body was seen at touch on that person (its own `seenAct` and `seenWho`, §5.7.2) [simplification: scan sampling, as familiarity; bodies that merely lie together are not in contact here, since only touch keeps a hand on another].
- **Rearing hours** (`ledRearH`): *h* again if the hours fall in the younger one's early childhood, judged by what the looker can know: **its own body age is under 6 body years** (it is the younger, or both are young), or **the person is seen as an infant** (under 10 kg, `Looks.SIZE_SMALL`, §5.7.1: about the first year and a half of body age) [estimates: Westermarck's aversion follows co-residence in the first years of life (Shepher 1971: kibbutz peers reared together in the first six years; Wolf 1995: Taiwanese minor marriages, weakest where the girl came before 30 months), as remembered; an older child or an adult has only the infant's size to go by, as older siblings use seeing the newborn cared for (Lieberman, Tooby & Cosmides 2007, as remembered)]. A child between 10 and 35 kg is not seen as being in early childhood (the size band spans 1.5 to 14 years), so the mark can be one-sided: a child of three marks an older newcomer; the newcomer does not mark it.

#### 5.12.2 The co-reared mark (§5.2)
**A person is marked co-reared once the rearing hours credited to it reach 240** [estimate: about a month of waking hours together; Westermarck's effect follows years of co-residence, and a month is the least of a compressed childhood that stands for it] (`coRearedHours`; `ledger.coReared(slot, entry)`). The hours are kept, so a reader may use them graded (Lieberman et al. 2007 found aversion growing with years of co-residence). The mark is the only kin cue agents have (§5.2). **Nothing reads it yet:** `coRearedMateAversion` (§3.7, §7.5) joins with `mate` (4.3's last act).

#### 5.12.3 Bond strength (§5.3)
Per entry, **bond strength *b*** in [0, 1) (`ledBond`), kept as it stood when the person was last perceived (`ledSeenAt`). It **grows** with what passes between them: at each credit, *b* ← 1 − (1 − *b*) × e^(−*A* × *x* ÷ 100), where *A* = max(0, `attachmentStrength`) and *x* is bond-hours:
- each hour seen counts 1, each hour in contact 4 in place of it, each thing the person puts into the agent's hand 2 (§5.8.2) [estimates: contact and food given are the strongest of §5.3's cues in primates (grooming; food sharing between mothers and young); at *A* = 1 a hundred hours seen make *b* 0.63];
- **hours that are rearing hours count double** [estimate] (§5.3's "co-rearing").

It **decays with absence**: before any credit, and wherever it is read, *b* is taken × 2^(−*t* ÷ 14 days), *t* the time since the person was last perceived (by a look, a give or a blow) [estimate: young children separated from their carers pass from protest to detachment over one to three weeks (Robertson & Bowlby 1952, as remembered)]. Time between two looks that both name the person is not absence. A long sleep or act is absence beyond the hour it credits, as for familiarity (§5.10.3): a person seen 12 hours a day settles near *b* 0.87 at *A* = 1, one seen an hour a day near 0.2. A blow received builds nothing (harm stays its own entry, §5.10.6).

#### 5.12.4 The separation drive (§4.2, §5.3)
The **separation channel** (§4.7.4's eighth) is worked out **at each look**, from the ledger and the look, and holds between looks (column `sepFelt`, category `learned`; interoception reads it). For each person *j* with a bond:
- **absence** *a*_j = min(1, hours since *j* was last perceived ÷ 1 hour) [estimate: infants protest within minutes of a carer leaving; Ainsworth's separations last 3 minutes] (0 when this look names *j*);
- **distress seen** *d*_j, when this look names *j*: **1 for an open wound or burns, 0.5 for a limp or an arm that hangs** (§5.7.1's injury bits), else 0 [estimates]. Only what shows on the surface: another's pain, hunger or cries are not perceived (§4.1; cries are Phase 5's signals). **Harm to bonded others is aversive** this way: a blow that opens a wound on a bonded person, whoever struck it, raises the looker's separation when it is seen.

> separation = 1 − Π_j (1 − min(1, *S* × *b*_j × max(*a*_j, *d*_j))),

with *S* = max(0, `separationSensitivity`), combined as independent like pain (§4.9.1). **Nothing in it says what to do:** that approaching, following or touching a bonded person relieves it, or that striking one raises it, is learned like any act's outcome (§4.10); a mind that learns nothing (the random baseline) feels it and does nothing about it. The channel is valued with the others in choice (§4.7.10), and **counts in the unmet need** (§4.15.1, which named any pressing drive; mating stays 0). It does not change between looks, so it never interrupts an act (§4.7.2) [simplification: computing absence every tick would rise beside a bonded person merely unlooked-at and wake sleepers lying together]. A bonded person who dies is never perceived again: separation from it lasts until the bond decays.

#### 5.12.5 The dials
Two join the genome after `conformityBias` (`DialIndex` 14 and 15):
- **`attachmentStrength`** (§4.2): the gain *A* on a bond's growth. ALIBI: an infant that stays near the one who feeds and carries it survives, and so does one carried by an adult that stays near it; growing attached to whoever is near, feeds it and holds it is how a young animal comes to know that one, with no group needed beyond the two.
- **`separationSensitivity`**: how much the absence or visible injury of a bonded other is felt, *S*. ALIBI: a young animal that cries and searches when its carer is gone, or a carer that searches when its young is gone or hurt, loses fewer young; it needs only the two.

Each is a **liability centred on its neutral 0** (genome −4 to 4, the mind reads max(0, value)), like `hiddenCauseBias` (§4.11.6): attachment is the dial most able to feed hoped-for outcomes (§7.3's gives along bonds, §7.4's dyads), so **founders' alleles are drawn from −2 to 2** (§0.2, D-005), noise sd 0.1, mutation sd 0.2. About half the founders form no bonds, about half feel nothing of them, and about a quarter feel separation at all. A pipeline without genetics gives 0: no bonds, no separation. Appending the dials changes every founder's draws after the first (one stream), so runs differ from `main` from tick 0: the null model is the same branch with the drive off (§5.12.6).

#### 5.12.6 The ablation
`mindSystem(makePredictor, { separation: false })` keeps every ledger entry, bonds included, and feels nothing: the channel stays 0. It is the null model for this section's description.

#### 5.12.7 Not in this version
Carrying a person (§5.5's carry: infants are not yet carried, and cannot walk before 0.75 body years, §3.13); cries and other signals of distress (Phase 5); bodies lying together counted as contact; `coRearedMateAversion` (with `mate`); separation from a bonded person seen as a shape too far to tell who (a shape is no one, §4.8); bonds read by anything but the drive (§6.3's disclosure is Phase 5's). *(`coRearedMateAversion` since 4.3's last act: §5.13.5.)*

#### 5.12.8 Checked
- **Tests** (`tests/unit/attachment.test.ts`): both dials on the genome as liabilities centred on 0, and 0 without a genome; a look grows the bond by `attachmentStrength` (an hour seen 1 bond-hour), nothing at or below 0, a long act absence past its hour; a bond halving over 14 days of absence as readers see it; contact from either body seen at touch on the other; rearing hours from the looker's own early childhood or an infant seen, double in the bond, the mark at 240; a give growing the receiver's bond only; separation by absence, by distress seen, combined as independent, × sensitivity; the drive off keeping every bond and feeling nothing; founders in the real pipeline with bonds and separation in range and only where the dials allow, and the `ledgers` observer reading the same.
- **Described** (`experiments/P4-attachment/results.md`; seeds 11–18, 100 founders, 20 days, the Hadza's temperatures, against the drive off): 425 of 800 founders can bond, 392 feel separation, 205 both. Founders seldom spend enough hours together to bond: the mean strongest bond among the living at day 20 is 0.03–0.08, and 7 of 656 hold one of 0.5 or more (7 of 660 with the drive off). Separation is felt little: an hourly mean of 0.010–0.022, at 0.5 or more in under 1% of hours. Alive at day 20, 656 against 660; deaths of thirst 71 against 79; time near the strongest bonded person higher on two seeds, lower on three, the same on three. No co-reared mark (founders are adults). Nothing was tuned.
- **Cost:** whole runs took the same time on and off (5.5–7.2 s for 20 days); the drive's work is one pass over at most 64 entries at each look.

### 5.13 Mating (4.3's last act) [provisional]

Written in 4.3's last part (2026-12-01, [O], unattended) before the code. It builds §5.5's `mate(agent)` with §3.6's mutual selection, the mating channel of §4.2's closed list (§4.9.1's seventh, 0 until now), and `coRearedMateAversion` from §3.7's dial list, which reads the co-reared mark of §5.12.2 (§7.5). Each has been in the design since Phase 0; none is a drive or a mechanism found missing. Code: `src/sim/mind/memory.ts` (keys), `src/sim/mind/acts.ts` (the act), `src/sim/mind/choice.ts` and `mind.ts` (the candidate and the aversion), `src/sim/body/reproduction.ts` (the mating channel's body state and the door), `src/sim/mind/interoception.ts`, `src/sim/mind/dials.ts` and `src/sim/body/genetics.ts`.

#### 5.13.1 Room in the keys (§5.8.1 item 5)
An association key is (cue << 4) | act in 32 bits, and a cue is a 4-bit kind and a 24-bit payload, so act kinds 0–15 filled it. Cue kinds use only 1–10 of the top nibble's 16 values, so keys whose top nibble is 11–15 were never made. **Acts from 16 up are written there:** for act *a* ≥ 16 on a cue of kind κ and payload *p*, *j* = (κ − 1) + 10 × (*a* − 16), and the key is (11 + ⌊*j* ÷ 16⌋) << 28 | *p* << 4 | (*j* mod 16). That holds acts 16–23 with every cue kind, is never 0, never meets a key of an act under 16, and **leaves every key of acts 0–15 exactly as it was**, so the table hashes, probes and forgets as before for them. `cueOfKey` and `actOfKey` decode both forms; a check at load fails if a cue kind past 10 or an act past 23 is added (the keys must then become two words). **A node's signature** (§4.11.1) keeps the act kinds of the act that ended and those before it as a mask: 16 bits until now, 32 now (`nodeActs` u32). *Checked before anything reads act 16:* founders' runs with the widened keys and mask and nothing else changed behave exactly as `main`'s (every act tally, death and position; seeds 11 and 12, 100 founders, 10 days).

#### 5.13.2 The mating channel (§4.2, §4.9.1)
Read from the body: a **mating pressure** *P* in [0, 1] per body (`matingPressure`, kept by `body.reproduction`), which rises toward the body's **readiness** *R* and is set to 0 by a mating.
- *R* = age factor × balance factor × nourishment. The age factor is the body's own sex's fecundity by age (§3.13: hers 0 to 15, 1 from 19 to 30, 0 from 50; his 0 to 13, 1 from 16 to 45, 0.6 at 70), **and 0 under 18 compressed years for either sex** (5.13.4). The balance factor is §3.13's (1 at an energy balance of 0 or more, 0 at −150 kcal a day), now kept for male bodies too (it was kept only for female ones, since only hers gates conception). Nourishment is §3.10's (0 at 1% fat, 1 at 6%) [estimate: the age and energy terms conception reads stand for both sexes' interest too; sexual interest fades in hunger (the men of the Minnesota starvation experiment, Keys et al. 1950, as remembered); nothing for pregnancy or nursing].
- Each tick, *P* ← *R* + (*P* − *R*) × e^(−Δt ÷ 2 days) [estimate: couples in natural-fertility populations have intercourse a few times a week when young, as remembered, so the urge comes back over a day or two; daily physiology keeps real days, D-024].
- **A mating sets both bodies' *P* to 0** (the door, 5.13.3), whatever their sexes: the body's refractory fall.
- **The channel is *P*.** It is valued with the others (§4.7.10), counts in the unmet need (§4.15.1), and interrupts an act like any drive when it crosses 0.8 (§4.7.2), about once a rise, since it stays near *R* while nothing relieves it. Nothing in it says what relieves it: that mating with a person does is learned like any act's outcome (§4.10).

#### 5.13.3 mate(a person) (§5.5, §3.6)
1. **Offered** for each of the four nearest persons in a look (§5.8.8), named or a shape, when the chooser's own body is 18 or older and the look sees the person at an adult's size (neither size bit, so 35 kg or more, §5.7.1). Act kind 16.
2. **The act walks to the person**, following it, and keeps its body within 0.4 m of it (as touch does, §5.8.5) for up to an hour.
3. **Mutual selection.** When, within 0.4 m, the person's own act is mate on this one and still going, and both bodies are 18 or older (a person under 18 fails the act at once), **the two mate**: the door `mate(sim, a, b)` (§3.13) is called once for the pair. It sets both bodies' mating pressure to 0 and, if they are a female and a male and she can conceive, draws conception with §3.13's chance. Both acts end done after 5 minutes of moderate work [estimates: intravaginal ejaculation latency, a median of about 5.4 minutes, Waldinger et al. 2005, as remembered; 3–6 METs]. Whichever of the two runs first in the tick's shuffled order completes it for both; the second finds its act done. A person whose act is not mate on this one is not asked: the act waits beside it until its hour is out, and fails. **No act runs another's mind:** each body is there because its own choice put it there.
4. **What is seen** (§5.7.2): a body at mate on whom, while within 0.4 m of it.
5. **What is learned:** the act ends with the keys of any act on a person (the person's cue, mate), so a mind learns what mating with each person it knows brought: its own mating channel's fall, and whatever else followed. Conception is never perceived (§3.13).
6. **Bodies of the same sex** mate if both chose it, as the door has allowed since 2.6: both pressures fall, and no one conceives. Whether anything in minds or bodies should favour the other sex is the owner's (**Q20**, 5.13.7).
7. **Alibi.** One body joining another to begin a new body is how mammals continue at all, in a world where no group ever forms; needing both is what any animal that cannot force another meets (§3.6). Nothing in it says who mates with whom, how often, or for how long: sustained dyads are for the analysis layer to find (§7.4).

#### 5.13.4 Bodies under 18
The mating channel is 0, mate is not offered, and mate on a person under 18 fails at once. **This is a rule of this simulation, not a calibration.** It costs little by what is known of foragers: women's first births come at about 19 (the Hadza and the !Kung, as remembered), after a wait to conceive of about half a compressed year (§3.13) and 0.75 compressed years of pregnancy, while §3.13's fertility is still rising from 15 to 19. Conception's own age factors (§3.13) are unchanged.

#### 5.13.5 coRearedMateAversion (§3.7, §7.5)
A heritable dial, the 17th on the genome (`DialIndex` 16), a **liability centred on its neutral 0** (genome −4 to 4, founders −2 to 2, noise sd 0.1, mutation sd 0.2), read as *W* = max(0, value), like `attachmentStrength` (§5.12.5): at or below 0 it does nothing, and mutation moves it up and down alike, so with inbreeding depression off it drifts (§7.5's control). When a mind values mate on a person **it names** (an individual cue) whom its ledger marks co-reared (§5.12.2: 240 rearing hours), the candidate's value falls by ***W* × *m*²**, *m* the chooser's mating channel now [estimate: at *W* = 1 the aversion cancels the most the mating channel could make the act worth, since §4.7.10's term for one channel is at most *m*²; above 1 it makes mating with that person worse than leaving the channel as it is]. A shape names no one and carries no mark; the aversion is the chooser's alone, and the other chooses by its own dial. Founders are adults, so none is marked co-reared: the dial does nothing until children grow up beside others. *(The candidates carry an innate term, 0 for every other candidate, added to the value; while it is 0, choice is as before to the bit.)*
- ALIBI: where close kin are reared together, a disposition against mating with those one was reared beside lowers the share of young carrying two copies of a broken recessive allele (§3.14); it needs no group beyond those reared together, and inbreeding depression is what can select for it (§7.5).

#### 5.13.6 Choice and the tally
Mate adds one candidate per person (at most 4), so the most candidates a choice holds rises from 136 to 140. The tally counts matings (pairs) beside each act kind's begun, done and failed; act kinds are now 17, so every later index of the tally moved by 3 (read by name, never by number). `mindSystem(…, { mating: false })` offers no mate: the null model for this section's description; the mating channel still builds.

#### 5.13.7 Asked of the owner, and not in this version

> *Answered 2026-12-19: Q21 (a), suckle and carry (D-091, milestone 4.4b, built as §5.15); Q20 (b), the other-sex dial (D-092, milestone 4.4c, built as §5.16).*
- **Q20, bodies of the same sex** (asked 2026-12-01; built as written meanwhile): (a) as built: any two adults who chose it mate, both pressures fall, only a female and a male conceive, and nothing a mind can know or a body can feel favours the other sex, so about half of matings between persons who meet at random are of one sex, and evolution has nothing to change that with; (b) a heritable dial that adds to the value of mate on a person seen as the other sex (the look reports sex, §5.7.1), drawn from its neutral 0 up for founders as `gutTraceHalfLife` was (D-056); (c) physics: mate completes only between a female and a male, so a same-sex act fails, and minds learn person by person. Recommendation: (b): a disposition with an alibi (only the other sex brings young), evolvable to zero, with nothing social in it.
- **Q21, how a newborn feeds and is carried** (asked 2026-12-01): no act calls the door `nurse` (§3.13) and no act carries a person (§5.12.7), so **every newborn starves**, in the 24 days before it digests anything solid (§3.13.1). (a) consume on a person: a body under weaning age within 0.4 m of a body making milk suckles it through `nurse`, its own act, the other not asked (as touch); and pick up on a person under a weight (say 15 kg) holds it in the arms as load, the carried body moving with its carrier until put down; (b) suckling only, so a mother must stay by a newborn that cannot walk; (c) neither, and Phase 4's persistence cannot pass. Recommendation: (a): both are §5.5 primitives (consume, carry, "including infants") applied to persons, each one physical act.
- **Not in this version:** mating as contact in the ledger (§5.12.1); anything a mind perceives of another's mating pressure, pregnancy or fertility (§5.7.1 shows none); force (mate needs both); a menstrual cycle, so no cycle in the drive; pregnancy or nursing changing the drive; the aversion graded by rearing hours (Lieberman et al. 2007 found it growing with years of co-residence); a cost to the act beyond its minutes.

#### 5.13.8 Checked
- **Tests** (`tests/unit/mate.test.ts`): every key of acts 0–15 as it was, acts 16–23 with every cue kind decoded and no two keys alike; readiness by age (0 under 18, 0 past 50 for her), balance and nourishment; the pressure rising to 1 − 1/e of readiness in 2 days, and 0 at 16; two bodies that chose mate toward each other 30 m apart mating in one tick, the door once, both acts done, both pressures 0, both seen at mate; one waiting beside a person that never chooses it and failing at its hour, and nothing between three when the choices do not meet; a body of 17 failing the act on either side; bodies of one sex mating and conceiving nothing; a fed woman and man conceiving through the act; choice offering mate only to a chooser that may, on persons seen at an adult's size; the dial on the genome as a liability centred on 0, and the aversion lowering only mate on a named co-reared person, by the dial × the channel², nothing at a dial ≤ 0 or a channel of 0, a term the softmax cannot bridge never drawn; founders in the real pipeline offered mate, deterministic. `tests/unit/minds.test.ts` now reads the channel from the body. Node and Bun print the same digests.
- **Described** (`experiments/P4-mate/results.md`; seeds 11–18, 100 founders, 48 days, the Hadza's temperatures, against mate off): 2,287 mate acts begun, **47 matings** (21 female–male, 15 female–female, 11 male–male), **no conception**: founders' bodies are seldom ready (the channel's hourly mean 0.05–0.09; women's age, balance and nourishment all above 0 in 7–14% of their hours). Alive at day 48, 124 against 130; deaths by cause within a few of each other. Nothing was tuned.
- **Cost:** runs took the same time on and off (16–20 s for 48 days); mate adds at most four candidates a choice.

### 5.14 Watching teaches: injuries seen and choices seen (4.4's rest) [provisional]

Written in 4.4's rest (2026-12-01, [O], unattended) before the code. It builds the owner's answer to Q19 (D-083): **(a) an injury that appears on the person watched while it acts on a thing teaches the watcher that acting on that thing hurts, about as much as such an injury would hurt itself; (b) what persons are seen doing to a kind of thing adds a pull toward the same act at the watcher's next choices, predicting nothing about outcomes; both only while attending and weighed by the copying biases; not (c)** (§5.11.7). Code: `src/sim/mind/copying.ts` (what was seen as the attend began, both lessons at the look that ends it, and the pull at choices), `src/sim/mind/memory.ts` (the door `observe`), `src/sim/mind/choice.ts` (the door on the `Predictor`), `src/sim/mind/perception.ts` (`near`), `src/sim/mind/mind.ts` (the calls), `src/sim/mind/dials.ts` and `src/sim/body/genetics.ts` (one dial).

#### 5.14.1 When: the look that ends an attend
Both lessons are drawn **at the look that ends an attend act**, under §5.11.1's conditions: the look names the person attended (an individual cue), the watcher's body was not spawned this tick, and the mind system's `vicarious` option is on (§5.14.7). What the person is seen doing there (its hands' act `doing` and what it was on, `doingOn`, §5.7.1), in its last tick, is "the act watched" [simplification: scan sampling at the end, as §5.11.1; what it did earlier in the hour is not seen at the end]. If its hands are seen at nothing (`doing` 0, or `doingOn` 0: walking, standing, a thing too far to make out), nothing is learned. Every act a look reports counts, `by` included (a body that stood by a fire and is seen burned is a body that was at the fire).

#### 5.14.2 What was seen as the attend began
At the look that chooses attend on a person **it names**, the watcher keeps what it saw of that person's body (`watchLooks`, u16, act state like `actCue`, category `body`): §5.7.1's Looks bits, a bit that says they were seen (a person seen only as a shape leaves nothing known, and then (a) cannot fire), and a bit that says the person stood **near enough for wounds and burns to show** (within the ground range, §5.7.1). A look now reports that last fact for each person it names (`Percepts.near`): without it, a wounded person walking closer would seem to be wounded while watched. Nothing else changes in what a look reports.

#### 5.14.3 (a) An injury seen to appear
An injury **appeared** if the look that ends the attend shows it and the look that began it did not: a limp or an arm that hangs (seen whenever the person is named), or an open wound or burns, if the person was near enough at the start for them to show (§5.14.2). Its pain *P* is what the **least injury of that kind that shows** would make the watcher's own pain channel (§4.9.1) [estimate: "about as much as such an injury would hurt itself" (D-083); the least, because a sight tells no more than that the injury is at least that large]:
- an open wound: 5 cm² (§5.7.1's least) ÷ 100 cm² (pain's most, §4.9.1) = **0.05**;
- burns: 2% of the skin × 5 = **0.10**;
- a limp: a broken leg that leaves mobility at 0.75, (1 − 0.75) ÷ 0.9 = **0.28** (a strain that limps hurts more, shock or fever less: the leg is the usual cause of a limp that appears during an act);
- an arm that hangs: the same for the arm, **0.28**;

combined as independent, as pain is (1 − Π(1 − *P*ᵢ)). The watcher learns it on **the key of the act watched on the thing as seen** (`keyOf(doingOn, doing)`: a plant's class, a named person, a fire), through the predictor's door `observe` (§5.14.6):
- **only the pain channel** of the key's immediate prediction moves, and **only toward more pain**: if *P* is above it, it moves by g × (*P* − it), with **g = v ÷ (v + R ÷ w)**, v the key's variance (with what disuse gave back, §4.10.2), R the outcome noise (0.01) and w the copying weight (§5.14.5). A weight of 1 counts the sight as one trial's evidence about pain, 4 as four; at w = 1 and a fresh key, g = 0.8 at a `learningRate` of 1, so the dial that sets how far experience moves a mind sets how far a sight does.
- **Nothing else changes:** no other channel (eating seen teaches nothing about food: not (c)), not the key's variance (a sight is not a trial of the act, and the key's one variance covers every channel, of which only pain was seen), not σ²_pain, not the delayed predictions. A key not yet held enters at its prior, as any key does, forgetting the least recently learned if the table is full; its clock is set, as learning sets it.
- **Not below:** a prediction already above *P* is left (the least visible injury is no evidence that acting on it hurts less).

So a watcher that sees someone burned at a fire it stood by learns, for approach on fire, at least burns' pain; one that sees someone start to limp while striking a deer learns that striking a deer hurts. Nothing in it says what to do: the next choice values the key like any other (§4.7.10).

#### 5.14.4 (b) The pull toward what others are seen doing
What the person attended is seen doing to a **kind of thing** sets a **pull**: the kind is the class of `doingOn` as seen, and a named person is the kind "a person" (the class a shape has, `CLASS.figure`) [the reading: a kind of thing, not one thing; an act on a person pulls toward that act on persons]. Each watcher keeps up to **4 pulls** (`pullAct`, `pullOn`, `pullS`, `pullAt`, category `learned`): an act kind, a kind, a strength *s* in [0, 1) and when it was last set.
- **Set:** at the look that ends an attend, with *h* the hours watched (the time since the attend began, a tick to an hour, §5.11.1) and w the copying weight (§5.14.5), *s* ← 1 − (1 − *s*′) × e^(−w × *h* ÷ 0.5 h), *s*′ its strength now [estimate: in rats a single interaction of 15 to 30 minutes with a demonstrator shifts the observer's food choice fully (Galef & Wigmore 1983; Galef 1996, as remembered)]. A pull not held takes a free place, or the place of the weakest now.
- **Fade:** *s* now = *s* × 2^(−*t* ÷ 2 days), *t* since it was set [estimate: the shift is strong a day after one interaction and weaker over the following days to weeks (Galef & Whiskin, as remembered); daily processes keep real days, D-024].
- **At every choice** (§4.9.5), a candidate whose act is a pull's act and whose target is of the pull's kind gains **G × *s* × T** in value, where **G = max(0, `imitationPull`)** (§5.14.8) and **T** the chooser's own `explorationTemperature` [estimate: choice is a softmax at temperature T (§4.7.10), so the term adds G × *s* to the candidate's log-odds against every other, whatever the chooser's temperature: at G = 1 and a full pull the act becomes e ≈ 2.7 times as likely, near the shift of rats' food choice after one demonstration (observers ate about 70–80% of the demonstrated diet in a two-choice test, Galef & Wigmore 1983, as remembered)]. It sits in the candidates' innate term beside §5.13.5's aversion, and **predicts no outcome**: no key is touched, nothing is learned about what the act brings, and the bonus for uncertainty is unchanged. Remembered things offered as "go there" (§4.10.4) are candidates like any other.

So a pull is a disposition the watcher's own experience then confirms or not: a food others were seen eating is tried sooner, and what it brings is learned as any trial is (§4.10).

#### 5.14.5 The weight
§5.11.4's copying weight, with its conformity term counting the other persons the same look names seen doing **the same act to the same kind of thing** (§5.14.4's kind) rather than at the same skill pair (§5.11.2): (a) and (b) are about acts, the skill boost about skills. The success and watcher-hour terms are §5.11.4's. At every copying dial's neutral 0 the weight is 1. The skill boost keeps its own weight, unchanged.

#### 5.14.6 The door
`Predictor.observe(slot, cue, act, pain, weight)` (§4.7.10's interface) is memory's (§4.10): the update of §5.14.3. The blank predictor has none, so the random-policy baseline learns nothing by watching, and **`blankMind` is built with `vicarious` off**, so it keeps no pulls either: it stays the baseline of §7.1.

#### 5.14.7 The ablation
`mindSystem(makePredictor, { vicarious: false })` leaves out (a) and (b): no injury taught, no pull set or read; `watchLooks` is still kept, and `near` still reported. The skill boost (§5.11) is unchanged by it, and has its own ablation (`copying: false`). A mind so built is the null model for this section's description.

#### 5.14.8 The dial
**`imitationPull`**, the 18th on the genome (`DialIndex` 17): G of §5.14.4. The pull is a bias in choice, so it is a heritable dial evolution can take to zero (`GUARDRAILS.md` rule 2): a **liability centred on its neutral 0** (genome −4 to 4, the mind reads max(0, value)), founders' alleles **−2 to 2**, noise sd 0.1, mutation sd 0.2, as attachment's are (§5.12.5), since it is among the dials most able to feed a hoped-for outcome (§7.2: techniques spreading; D-005). About half the founders have no pull. A pipeline without genetics gives 0. Appending it changes every founder's draws after the first (one stream), so runs differ from `main` from tick 0: the null model is the same branch with `vicarious` off. (a) has no dial of its own: it is learning from what was seen, and `learningRate` sets its gain as it sets experience's; whether to watch at all is the watcher's choice (§5.11.1).
- ALIBI: an animal that takes up what others of its kind are seen doing to a kind of thing (eating a food, digging, standing by something) tries first what others have tried and go on doing, which is more often worth doing and less often harmful than what no one is seen doing (rats come to prefer a food smelled on another's breath); it needs no lasting tie to the one watched, and only what it chose to watch moves it.

#### 5.14.9 Not in this version
(c), the watcher's own past lent to what it watched (D-083); an outcome other than pain taught by a sight (eating, relief, illness: not on the surface, §5.7.5); injuries seen on persons not attended, or on animals; what a person did earlier in the hour watched (scan sampling); a pull for the specific person or thing rather than its kind; the pull's strength by how many were seen (conformity weighs it, as it weighs practice); bruises, which do not show (§5.7.1).

#### 5.14.10 Checked
- **Tests** (`tests/unit/vicarious.test.ts`): `imitationPull` on the genome last, a liability centred on 0; the four pains (0.05, 0.10, 0.28, 0.28); a look's `near` at 20 m and not at 70 m (named, past the ground range), and attend's start keeping the bits with both flags, one flag, or nothing when no one is named; a wound seen to appear while the person struck a deer moving only the pain of (deer, strike) by v ÷ (v + R), no other channel, variance, σ²_pain or delayed prediction, a second sight by the same gain, a limp and a hanging arm together as independent pain, and nothing down from a prediction above; a weight of 3 from two others striking persons (one named, one a shape) counting the sight as three trials; nothing from an injury already there, a wound too far at the start, a start that named no one, hands at nothing or at a thing not made out, the blank predictor or none, `vicarious` off, or a spawn tick, while a limp needs no nearness; a pull after an hour of 1 − e^(−2), more on top of it, none at `imitationPull` ≤ 0, halved after 2 days, and the weakest of four giving way to a fifth; at a choice, imitationPull × s × T on striking a named person and a shape, nothing on other acts or kinds, at a dial of 0 or with `vicarious` off; founders in the real pipeline with it on and off. Every other test, the guardrails and the two engines' digests unchanged.
- **Described** (`experiments/P4-vicarious/results.md`; seeds 11–18, 100 founders, 20 days, the Hadza's temperatures, against `vicarious` off): **no injury was seen to appear** on anyone attended (the start record is kept: 273 of 352 attends sampled hourly on seed 14 began on a person named, 26 on one already hurt); **389 pulls set**, 39 of 642 living holding one of 0.1 or more at day 20 (going to things, eating, following, watching, mating with, touching people). Alive at day 20, 642 against 652, differing both ways by seed. Nothing was tuned.
- **Cost:** runs took about the same time on and off (6.3–8.0 s against 6.1–7.5 s for 20 days); a choice with a pull adds a pass over its candidates against at most 4 pulls.
- **The page:** a person's card lists, under what it has learned, what it is drawn to by what it saw others do, and how strongly now.

### 5.15 Suckling and carrying (4.4b) [provisional]

Written in 4.4b (2026-12-19, [O], unattended) before the code. It builds the owner's answer to Q21 (D-091): **consume on a person** (a young body suckles) and **pick up on a person** (a small body is carried in the arms), with **drop on the person carried** (it is set down). Both are §5.5's primitives (consume; carry, "including infants") applied to persons; no act kind is added, no drive, and nothing says whom to feed or carry. Code: `src/sim/mind/acts.ts` (the acts, the hands and load, moving the carried), `src/sim/mind/choice.ts` and `mind.ts` (the candidates and the null models), `src/sim/mind/ledger.ts` (contact).

#### 5.15.1 Suckling: consume(a person)
1. **Offered** for each of the four nearest persons in a look (§5.8.8), named or a shape, when the chooser's **body age is under 2.5 years** (§3.13.1: the end of infancy's clock, weaning in this simulation; D-091's "under weaning age"). Act kind 1 (consume) on a person's cue; every key of an act on a thing is unchanged.
2. **The act keeps its body within 0.4 m of the person** (`touchM`, as touch does, §5.8.5), walking if its legs allow. A newborn's legs do not (§3.13: walking from 0.75 body years), so a newborn suckles only a body it is already beside or one that carries it; a body that cannot get there fails at once, one that is walking there goes on until consume's 3 hours are out.
3. **Within 0.4 m it takes milk** through the door `nurse(sim, person, itself, kg)` (§3.13) at **4 g a minute** [source: Medela's summary of studies of exclusively breastfed infants of 1–6 months, read 2026-12-19: feeds at 1–3 months averaged 106–126 mL over 29–36 minutes, 3.0–4.3 g a minute; single feeds 12–67 minutes and 54–234 mL; 478–1,356 mL a day], at most what its gut has room for (the same fill eating stops at, §4.9.3). *(Since side work 18 the milk is swallowed into the stomach, and the room is the young body's own stomach's and full gut's, §3.13.2.)* **The person is not asked**: its own act goes on, and its body gives whatever milk its breast holds (§3.13: a body that has given birth makes it, more the more is taken).
4. **Ends** done when the breast gives less than was asked after something was taken, when the gut is full, or after 2 hours of suckling (`eatMostS`); failed if nothing came at the first try (the person makes no milk, or none is stored yet). Still effort.
5. **What is seen** (§5.7.2): a body at consume on the person while it takes milk. It is not seen eating (§5.10.4 counts consume on a class of thing, not on a person).
6. **What is learned:** the act ends with the keys of any act on a person (the person's cue, consume), so a mind learns what suckling at each person brought (hunger's and thirst's fall from milk, §3.13: always digested, 87.5% water); the gut's kernel (§4.13) ties gut pain to it as to any eating. It is not remembered as a place: "go there" keeps cells only (§4.10.4), and a person moves.
7. **Contact:** the two bodies touch, so the ledger counts an hour at it as an hour in contact (§5.12.1), as for touch.
8. **Alibi.** A young mammal that cannot yet digest what grows takes its food from a body that makes milk, by its own act at that body; this is how mammals are fed at all, in a world where no group ever forms. Nothing in it says at whom: milk comes from whichever body it suckles that makes any.

#### 5.15.2 Carrying: pick up(a person), and drop(it)
1. **Offered** for each of the four nearest persons in a look, named or a shape, whom the look sees **under 35 kg** (`SIZE_SMALL` or `SIZE_MID`, §5.7.1; a look cannot tell 14 kg from 30, so physics decides), when the chooser has a free hand, is not carried, and carries no one. Act kind 7 (pick up) on a person's cue.
2. **The act walks to within reach** (2 m, as for a thing, §4.9.3) and lifts the person in 60 s of light work. It **fails** if the person weighs more than **14 kg** (`carryMostKg`) [source: "foraging mothers carry their children everywhere from birth to the age of four" (Lee 1972, quoted by Hawkes, O'Connell & Blurton Jones 2018, read 2026-12-19); the read pages give no weight, so the weight is that of a forager boy of 4 on §3.12's frame curve (after Walker et al. 2006) with a newborn's 14% fat, 13.6 kg, rounded up; a girl of 4 is 10.9 kg, a boy of 5 14.9 kg], if what it holds and the person would be more than 25 kg × its strength (§4.9.3's limit), if it has no free hand, if the person is carried by another or carries one, or if the person is gone.
3. **While carried**, a body's position is its carrier's: it moves with the carrier whenever the carrier walks, as held things do, and **its own legs carry it nowhere** (an act that must walk fails or waits, as for a body that cannot walk). Everything else it can do it does: suckle at the carrier, touch it, watch, eat what it holds. Its body lies against the carrier's, so exposure's contact (§3.9) warms both, following from the positions. The carried body walks no metres of its own.
4. **The carrier** bears the person's mass as load (§3.8: what it costs to move with a load) and **has one hand for things**: picking up, gathering, taking and being given need a free hand counting the person, manipulating (two things in hand) cannot be done, and the things held and the person together stay within 25 kg × strength. It can do anything else, sleep included, still carrying.
5. **Drop on the person carried** (offered while carrying) sets it down where the carrier stands, in 60 s. A carried body is also set down when its carrier dies (as what a dead body held drops), and a carrier holds no one once the carried body dies.
6. **What is seen:** the carrier at pick up on the person in the tick it lifts it, at drop on it in the tick it sets it down. That one carries another is not reported by a look (5.15.4).
7. **What is learned:** pick up and drop on the person's cue, like any act; what carrying brought afterwards (a person kept in sight, contact, the load) is learned as what followed the act, if anything.
8. **Contact:** a body carrying another, or carried by it, is in contact with it at every look (§5.12.1), whatever act it is at: the bodies touch the whole time.
9. **Alibi.** Primates carry their young because a young one left where it is cannot follow; being able to pick up and hold a body small enough, as any thing small enough, is one physical act any primate meets, in a world where no group ever forms. Nothing in it says whom: any small body in reach can be lifted.

#### 5.15.3 Choice, the tally and the null models
A choice gains at most four suckling candidates (for a young chooser) and four lifting candidates (for small persons seen), and one drop for the person carried, so the most it holds rises from 140 to 149. The tally adds the milk taken by suckling (kg), persons lifted and persons set down (read by name). `mindSystem(…, { suckling: false })` offers no consume on a person and `{ carrying: false }` no pick up on a person; **both off is the null model** for this section's description (Q21's (c)), suckling alone its (b). The ledger's contact from suckling and carrying holds only when they happen, so the null model needs nothing else. Founders are adults: before anyone is born, nothing here is offered, and founders' runs behave exactly as `main`'s.

#### 5.15.4 Not in this version

> *Q22 answered 2026-12-19 (D-098): (b), a newborn's pull toward suckling and a bonding window after a birth, each a heritable dial; built in 4.4d, §5.17.*

A carried body getting down by itself (a child that wriggles free); taking a carried body from another's arms, or giving it into them (take and give move things); a look reporting who carries whom; a sling or anything carried in; the extra cost of holding a child in the arms over carrying a load on the back (§3.8's load cost is one, whatever is carried); a carried body that grows past what can be carried while carried (checked only at the lift); two persons carried at once; anything a body making milk feels of a full breast; ~~the young body's hunger and the gut's fill read on an adult's scale~~ (done in side work 18, §3.13.2).

#### 5.15.5 Checked
- **Tests** (`tests/unit/suckle-carry.test.ts`): a newborn beside a body with 0.1 kg of milk takes 4 g a minute (a tick's worth) through `nurse`, into its gut as energy and its water, seen at consume on her while her own act goes on, until the breast gives out (done, all of it and no more); suckling fails at a man (no milk), at a woman 30 m off (a newborn cannot walk there), for a child past weaning, and with a full gut (the breast untouched); a newborn lifted from 1.5 m, at its carrier's position, seen at pick up, moved 200 m with her while its own walk went nowhere and it walked no metres, her load its mass, set down by drop and left where it was put, drop on a person not carried failing; lifting failing over 14 kg, with two things in hand, for a second person, for a person carried by another, for a carrier, by a carried body, and beyond strength (a body of 9 kg lifting one of 11), and a stone that cannot come back into the hand a person carried takes; a dead carrier's burden set down and no one holding the dead; choice offering consume on every person to a young chooser, pick up on persons seen under 35 kg, nothing without the flags, and, carrying one and holding a thing, no pick up but drop on the one carried by its own cue; the ledger counting an hour of suckling and of carrying as an hour in contact for both bodies, and none once they part; in the real pipeline, a newborn and a woman with milk deterministic over two days with every carried body at its carrier's position and the audits balanced, and nothing suckled or lifted with both off. Every other test and the guardrails unchanged.
- **Founders' runs** behave exactly as `main`'s (every act tally, death and position; seeds 11, 12 and 13, 100 founders, 10 days), before and after T-033: nothing here is offered before a birth, and adults eat at a share of 1.
- **Described** (`experiments/P4-suckle-carry/results.md`; seeds 11–18, 100 founders, 26 days, the Hadza's temperatures, every woman of 19–35 placed at 0.98 of gestation, three arms): **no newborn lived 24 days in any arm** (394 births each; 7.3, 7.2 and 7.1 days lived on average with both on, suckling only and both off); 36 lifts and 9.3 kg of milk taken in all with both on; newborns carried 0.8–4% of their ticks, beside their mothers 5–15%, suckling at most one tick in a hundred of those; a mother within 50 m for a third of her newborn's first day, her bond to it 0.03–0.08 after it; milk's cost to mothers about 10 kcal a day, since almost none is taken. Deaths of starvation, thirst, cold, animals and blows, alike across arms. Nothing was tuned; the question it raises is the owner's (Q22).
- **Cost:** runs with about 50 newborns took about as long in each arm (33–50 s for 26 days); a choice gains at most 9 candidates.

### 5.16 The other-sex dial (4.4c) [provisional]

Written in 4.4c (2026-12-19, [O], unattended) before the code. It builds the owner's answer to Q20 (D-092): **a heritable dial that adds to the value of mate on a person the look reports as the other sex**, drawn for founders from its neutral 0 up, evolvable to zero and ablatable. Nothing else about mating changes: mate is the act of §5.13.3, two bodies of one sex still mate if both choose it and conceive nothing (Q20's (c), a mating that fails between them, was not chosen), and no drive is added. Code: `src/sim/mind/dials.ts` and `src/sim/body/genetics.ts` (the dial), `src/sim/mind/mind.ts` (the term and the ablation).

#### 5.16.1 The dial: `otherSexBias`
The 19th dial on the genome (`DialIndex` 18), appended last. **0 to 4, neutral 0**: at 0 it adds nothing and mate is valued as in §5.13. It is not a liability like the aversion (§5.13.5): its floor is its neutral value, as `gutTraceHalfLife`'s is (§4.13.3), and the owner asked for it drawn "as `gutTraceHalfLife`" (D-092). Founders draw each allele **uniformly from 0 to 2**, so expressed values run from about 0 to 2 and centre near 1; developmental noise sd 0.05, mutation sd 0.1 (as `needCuriosity`'s, §4.15.3). Mutation is clamped at 0, so a lineage can reach 0 and stay near it. A pipeline without genetics uses 0.
- **Why from 0 up, not centred on 0** (D-005)? D-005 centres dials that could produce a hoped-for outcome, and mating with the other sex feeds §7.4's sustained dyads as well as births. Here the owner chose the founders' draw himself (D-092, reading Q20's recommendation); the dial's first effect is on conception, a body's reproduction (§3.13), the viability of a population, which D-005 lets founders start at working values. A judgment call listed for a Fable look.

#### 5.16.2 The term
When a mind values **mate on a person its look names** (an individual cue, §5.7.1: a shape shows no sex) **and reports as the other sex** (the look's `female` bit differs from the chooser's own body's sex), the candidate's innate term (§5.13.5) gains ***S* × *m*²**, *S* the chooser's `otherSexBias` and *m* its mating channel now (§5.13.2). Every other candidate, and mate on a person of the chooser's own sex or on a shape, gains nothing.
- **Scale** [estimate]: §4.7.10's term for one channel is at most *m*² (relieving it entirely), so at *S* = 1 mate on a person of the other sex is worth, before anything is learned, what ending the mating channel would be worth, and at *S* = 2 twice that; same-sex mate is worth only what is learned and the bonus for the untried. *m*² makes the term follow the body's own state: nothing when the channel is 0 (a body not ready, under 18, or just mated), the most when it is high. The same form as the aversion (§5.13.5), with the opposite sign; on a co-reared person of the other sex both apply and add.
- **What it reads:** the chooser's own sex (its body), its own channel, and what its look reports of the person; nothing learned, nothing about the person beyond its surface. The other chooses by its own dial: the term is the chooser's alone, and a mating still needs both acts (§5.13.3).
- **Alibi.** Only a female and a male conceive (§3.13): in a world where no group ever forms, a body that joins one of the other sex leaves young where one that joins either at random leaves about half as many. Nothing in it says which person, how often, or for how long.

#### 5.16.3 The ablation
`mindSystem(…, { otherSex: false })` leaves the term out; the genome is the same, so the founders are the same bodies with the same draws, and only the term differs. It is the null model for this section's description. The dial at 0 in every body is the same as the term left out (checked by a test).

#### 5.16.4 Not in this version
A dial for each sex (one allele set in both: a body expresses the same value whichever its sex, and the term is read against its own sex); anything about the other's age, size past an adult's, wounds or anything else seen; a preference among persons of the other sex; anything a body feels of another's readiness (§5.13.7).

#### 5.16.5 Checked
- **Tests** (`tests/unit/other-sex.test.ts`): the dial on the genome, 0 to 4, neutral 0, founders 0 to 2, appended last, 0 without a genome; for a man, mate on a named woman gaining the dial × the channel² and nothing for mate on a man, on a shape, on someone the look does not name, or for touch; the same for a woman with the sexes reversed; nothing at a dial of 0 or a channel of 0; the term added to what the aversion set; in choice, at the default temperature, a term of 0.25 drawing the woman every time and a term of 0 drawing both about alike; founders in the real pipeline with dials from about 0 to 2 (mean near 1), deterministic, a run with the term differing from one without, and with every body's dial at 0 the run with the term the same, hash for hash, as the run without it. `tests/unit/attachment.test.ts` now places 30 founders (its 20 on seed 11 met almost never in two days once the genome had a 19th dial), and `tests/unit/vicarious.test.ts` checks `imitationPull`'s index rather than that it is last. Node and Bun print the same digests.
- **Founders' runs differ from `main` from tick 0**: appending a dial changes every founder's draws after the first (as D-087's did).
- **Described** (`experiments/P4-other-sex/results.md`; seeds 11–18, 100 founders, 48 days, the Hadza's temperatures, against the term left out on the same founders): **matings 121 against 26, of one sex 19% against 40%**; of mate acts begun on named persons, 64% on the other sex against 52%; **5 conceptions and 2 births against none** (both newborns died, as in §5.15.5); alive at day 48, 105 against 106. The share of one sex does not reach 0 because the term follows the channel², which averages 0.05–0.1 in founders. Nothing was tuned.
- **Cost:** runs took the same time in each arm (16–20 s for 48 days); the term scans the look for at most four candidates a choice.

### 5.17 Two dispositions from the birth (4.4d) [provisional]

Written in 4.4d (2026-12-23, [O], unattended) before the code. It builds the owner's answer to Q22 (D-098): **(i) a newborn's pull toward suckling at a body it lies against** and **(ii) a window after a delivery in which bonds to small persons grow many times faster**. Each is a heritable dial drawn for founders from its neutral 0 up, evolvable to 0, with its own ablation; neither says whom. No act, drive or channel is added: (i) adds a term to the value of an act §5.15 already offers, (ii) a gain to §5.12.3's bond growth, and what either leads a body to do is learned. Code: `src/sim/mind/dials.ts` and `src/sim/body/genetics.ts` (the dials), `src/sim/body/reproduction.ts` (the tick of the last delivery), `src/sim/mind/ledger.ts` (the window), `src/sim/mind/mind.ts` (the pull and the ablations).

**Phase 4's checks count what these two produce as given, not found** (D-098): a mother's care for the newborn she bore, in and after the window, and a newborn's suckling at a body it lies against. 4.5's preregistrations name both dials and ablate them in their null models; what can be found is care beyond them (to others' young, to kin past the window, from others to mothers).

#### 5.17.1 The pull toward suckling: `sucklingPull`
1. **The term.** When a body under weaning age (the only bodies offered consume on a person, §5.15.1) values **consume on a person within 0.4 m** (`touchM`: a body it lies against, or the one carrying it, at 0 m), the candidate's innate term (§5.13.5) gains ***P* × *u*²**, *P* the chooser's `sucklingPull` and *u* the more pressing of its hunger and thirst channels now (milk relieves both, §3.13; the same pair restlessness reads, §4.15.2). Consume on a person farther off, and every other candidate, gains nothing.
2. **What elicits it, read 2026-12-23.** Rooting is elicited by touch at the corner of the mouth or the cheek, sucking by something touching the palate or a nipple placed in the mouth (StatPearls, *Rooting Reflex*; AAP, healthychildren.org, *Newborn Reflexes*); "rooting, sucking and bringing their hand to their mouth are considered feeding cues in the first weeks after birth" (AAP), so they are shown by a hungry infant. Hence within touching distance, and following the intake channels. The pages give no measure of how strongly hunger moves them [estimate: the channel squared, as the mating terms follow theirs, §5.13.5, §5.16.2].
3. **Scale** [estimate]: at *P* = 1 the term is worth what relieving the more pressing intake channel entirely is worth (§4.7.10), as `otherSexBias` at 1 is for mating (§5.16.2). A newborn's empty gut alone makes its hunger at least 0.5 (half the channel is the gut's emptiness, §4.7.4), so the term is then at least 0.25 × *P*: at the default temperatures a term of 0.25 draws its candidate nearly every time (§5.16.5). A sated body (gut full) feels it little.
4. **How long.** While consume on a person is offered: under weaning age, as D-098 asks. The reflexes themselves fade by about 4 months (rooting to 4–6 months, StatPearls; 4 months, AAP) [simplification: not modelled; by then what suckling brought has been learned or not].
5. **The dial:** 0 to 4, neutral 0; founders' alleles drawn uniformly from 0 to 2, so expressed values centre near 1 (as `otherSexBias`, D-092); noise sd 0.05, mutation sd 0.1, clamped at 0.
6. **Alibi.** A newborn mammal knows nothing of what milk is or where it comes from; one that, hungry or thirsty, turns to and sucks at whatever body it lies against is fed from its first hours, in a world where no group ever forms. Nothing in it says which body: a body without milk is sucked at alike, and what each gives is learned (§5.15.1 item 6).

#### 5.17.2 The bonding window: `birthBondGain`
1. **The body's part.** A body that delivers at term (a birth or a stillbirth, §3.13: what leaves the womb at term; a pregnancy lost earlier does not count) keeps the tick of that delivery (`deliveredAt`, body state; 0 for none, since no body delivers at tick 0). Nothing else in the body reads it.
2. **The gain.** For **4 hours after a delivery**, every credit a look gives (§5.12.3) to a person the look sees as an infant (`Looks.SIZE_SMALL`, under 10 kg, §5.7.1) grows the bond at gain ***A* + *W*** in place of *A*, *W* = max(0, `birthBondGain`). Every other credit, and every other person, is unchanged; after the window bonds grow at *A* again and keep what they reached (they decay only with absence).
3. **Whom.** Whatever small person the look names in those hours: the newborn she bore, or another's, as a ewe in the window takes an alien lamb covered in birth fluids (Mora-Medina et al. 2016; Poindron et al. 2010). After a stillbirth, any small person she sees. Nothing reads kinship.
4. **The window, read 2026-12-23.** Ewes' sensitive period: "mother-young bonding is established during the sensitive period of the first 4 h after birth"; after it the ewe accepts only the lambs she has learned (Mora-Medina et al. 2016, review in *Veterinarni Medicina*). It is opened by the rise of oestrogen before the birth and the vaginocervical stimulation of delivery, through oxytocin (Nowak, Keller & Lévy 2011, abstract). **Not taken:** rats stay responsive to any pups for 7 days after a pregnancy ends, as the hormones of late pregnancy fall to virgin levels (Orpen, Furman, Wong & Fleming 1987, abstract): that is responsiveness to young in general, not the rate at which a bond to particular young forms, which is what §5.12.3's bonds are. No human window was found in what was read.
5. **The rate, read 2026-12-23.** A ewe forms a selective bond "within less than 2 h" (Poindron et al. 2010, citing Smith et al. 1966, Poindron & Le Neindre 1980, Keller et al. 2003), "1–2 h" post-partum (Nowak 2014); women recognise their own newborn by touch "if they had been with their infant for 1 hr or more since childbirth" (Kaitz et al. 1992, abstract). So 2 hours of a newborn in contact (2 × 4 × 2 = 16 bond-hours, §5.12.3) should bring a bond from 0 to 1 − 1/e: *W* × 16 ÷ 100 = 1, *W* ≈ 6 (*A* left aside) [estimate: "selective" read as a bond of 1 − 1/e]. An infant merely seen for the 4 hours at *W* = 6 reaches 1 − e^(−0.48) = 0.38. Scan sampling (§5.10.3) credits at most an hour a look, so the bond a window leaves depends on how often she looks.
6. **The dial:** 0 to 24, neutral 0; founders' alleles drawn uniformly from 0 to 12, so expressed values centre near 6 (drawn wide from its neutral 0 up, as `gutTraceHalfLife`, D-056); noise sd 0.25, mutation sd 0.5, clamped at 0. One allele set in both sexes (as `otherSexBias`, §5.16.4): a body that never delivers never opens the window.
7. **Alibi.** A newborn mammal can neither follow nor feed itself; a mother who comes to know whatever young she finds beside her in the hours after she delivers, and so feels its absence (by `separationSensitivity`, §5.12.4), stays with the young she bore, in a world where no group ever forms; the hormones of late pregnancy and the stimulation of delivery open such a window in ewes and rats. It says nothing of what to do: staying, lifting or letting it suckle is learned from what relieves the separation (§4.10), and a mother with `separationSensitivity` at or below 0 feels nothing of the bond.

#### 5.17.3 The ablations
`mindSystem(…, { sucklingPull: false })` leaves out (i)'s term, and `{ birthBond: false }` (ii)'s gain (bonds to small persons grow at *A* alone); the genome is the same, so the bodies are the same. **Both off is the null model** for this section's description. With every body's two dials at 0, a run with both on hashes as one with both off (a test). Founders are adults and deliver nothing before a birth, so founders' runs with both on and both off match until a newborn's first choice or a delivery. Appending two dials changes every founder's draws after the first (one stream), so runs differ from `main` from tick 0 (as D-087, D-095).

#### 5.17.4 Not in this version
A window opened by anything but a delivery (late pregnancy's hormones before it, as in rats; a virgin made responsive by hours with young); a window that closes to strangers (a ewe after it rejects alien lambs: here bonds to others still grow at *A*); a mother's bond growing faster for a second birth than a first (multiparous ewes bond more surely: Meurisse et al. 2005, as cited by Mora-Medina et al. 2016); smell (birth fluids, the young's own odour) as what a look tells by; the reflexes fading before weaning; a newborn's crawl to the breast (the stepping reflex, AAP); anything a mother feels of her own breast.

#### 5.17.5 Checked
- **Tests** (`tests/unit/birth-dispositions.test.ts`): both dials on the genome after `otherSexBias` (indices 19 and 20, appended last), floored at 0, founders 0 to 2 and 0 to 12, 0 without a genome; the pull adding the dial × u² to consume on a person at 0 m and at 0.4 m, named or a shape, and nothing at 0.5 m, to touch or to drinking, nothing at a dial or u of 0, added to what else set the term; in choice, a pull of 0.49 drawing suckling over touch every time; the window: a woman's bond to an infant seen growing at A before a delivery, A + W an hour and 3.9 hours after, A at 4 hours, at W alone when A ≤ 0, her bond to a man at A throughout, a man's dial doing nothing, and A alone with `birthBond: false`; a delivery marking `deliveredAt` at its tick, men never; in the real pipeline founders hashing alike with both on and both off before any birth, with scripted births both off, the pull off and the window off each differing from both on, deterministic, and with every body's two dials at 0 both on hashing as both off. `tests/unit/other-sex.test.ts` now checks `otherSexBias`'s place rather than that it is last. Every other test and the guardrails unchanged; Node and Bun print the same digests.
- **Founders' runs differ from `main` from tick 0** (two dials appended, as D-087, D-095).
- **Described** (`experiments/P4-birth-dispositions/results.md`; 4.4b's scripted births, seeds 11–18, 100 founders, 26 days, the Hadza's temperatures, four arms): **no newborn lived 24 days in any arm** (394 births each; 7.9, 7.4, 8.0 and 7.0 days on average with both on, the pull off, the window off and both off). The pull raised milk taken 25 to 40 times (0.10 kg on the first day against 0.004) and suckling to 3–11% of a newborn's ticks; the window raised a mother's bond at 4 hours from 0.015 to 0.26, and to 0.50 with the pull (suckling is contact). Neither changed how near mothers stay (within 50 m for a third to a half of the first day, every arm), so newborns still take 0.03–0.10 kg of milk a day against the 0.5–1.4 kg measured, and die of starvation, cold and thirst in about a week. What would keep a mother near is learned from the separation the bond makes felt, and a blank mind learns little in a week (4.4e). Nothing was tuned.
- **Cost:** 9–17 s a seed and arm in each arm alike; the pull scans a choice's candidates once, and the window is one comparison at each look.

---

## 6. Signals (Floor 1)

*§6.1–§6.6 are made concrete for the mind as built in §6.8 (5.1, D-117), written before any code.*

### 6.1 Pointing (deixis)
A signal can include **deictic tokens** for perceivable referents: an entity category, a specific individual, a place in view, an action primitive. If the referent is perceivable to the listener, decoding is reliable. Alibi: alarm and food calls plus gaze-following exist widely in social animals, and pointing at present things doesn't need invention.

### 6.2 Coined tokens
To refer to something **not currently perceivable** (an absent place, an absent individual, a hidden-cause node, a past event), a speaker must use a coined token from its own lexicon. If none exists for that internal node, it **coins one**: a new arbitrary ID from a huge space, bound to that node. Coining propensity is a heritable dial.

### 6.3 Listener inference
On hearing a coined token, the listener updates its own lexicon by **cross-situational association**: links between the token and (a) the deictic referents in the same message, (b) its own currently active internal nodes (what just happened, where we are, what's salient), and (c) the speaker's apparent focus. Repeated exposures sharpen the mapping. Shared vocabularies, dialects, and misunderstandings all emerge from this, or don't.

### 6.4 Why agents signal
Signaling is an action chosen by value like any other:
- **Recruiting:** the speaker's world model predicts a better outcome if others act with it (large prey, a threat).
- **Disclosure:** the heritable `disclosureTendency` dial makes emitting world-model content to attending others mildly rewarding, scaled by bond strength toward them. Alibi: information helps offspring and close kin survive. It can evolve to zero.
- **Idle-time effect (not coded):** at night, foraging value collapses (perception), so signaling becomes relatively more valuable. Near a fire, others can be perceived, so it's possible. Night talk can emerge from that combination (§7.6).

### 6.5 Belief transmission
Decoded content updates the listener's world model with a **credibility weight**: the speaker's signal reliability from the ledger, the copying biases, and how many others have said the same thing (conformity). Content includes associations ("food at [coined place]"), hidden-cause associations ("[coined hidden cause] harms near river"), and entity-response claims.

### 6.6 The swappable interface
```ts
interface SignalLayer {
  encode(speaker: AgentView, intent: SignalIntent): Message;
  decode(listener: AgentView, msg: Message, ctx: PerceptualContext): BeliefUpdate[];
}
```
Floor 1 is one implementation. Floor 2 replaces it with learned signaling and no free deixis. Nothing above this interface may depend on Floor 1 internals.

### 6.7 Known limit of Floor 1
Unordered bags of tokens can't express who did what to whom, or why. Claims like "the hidden cause favors this individual" may not be expressible, which would block the legitimation chain (§7.12). If experiments hit this wall, that is the evidence for moving to a higher floor. Don't hack around it.

### 6.8 Floor 1 as designed (Phase 5.1) [provisional]

Written in 5.1 (2026-12-24, side item 15, [F] on Opus, unattended, D-117) before any code, as 3.1 wrote §4.7 for learning. It makes §6.1–§6.6 concrete for the mind as built (§4.7–§4.19, §5.7–§5.17). **Writing only: nothing in `src/` changes until 5.2.** Everything below is either in §6, §5.4–§5.5 and §0.4 as written since Phase 0 (D-003), or a reading of them recorded in D-117; what would go beyond them was set aside rather than asked (D-113), and is listed in §6.8.12 with why. So nothing here waits on the owner.

**The one idea.** A signal is an act: a bout of voice and gesture at a person, carrying up to four referents taken from what mattered most to the speaker in about its last day. Whoever is attending the speaker takes it in. A listener learns what the speaker's made-up sounds refer to from what it is pointed at, what is around it and what it has just done; it adds the absent places it understands to its place memory, weighed by how far it credits the speaker; and its own learned predictions decide what any of it is worth. Nothing in it says what to say for whose good, or what to do with what is heard.

#### 6.8.1 The act: signal(a person) (§5.5)
- **Act kind 17** (`SIGNAL`), inside the key's 0–23 and the node signature's 32-bit mask (§5.13.1).
- **Offered** at a choice for each of the four nearest persons the look names (§5.8.8), not seen asleep, when the speaker has something to say (§6.8.3); the message is the same for each. The most candidates a choice holds rises by four. Not offered for a shape too far to tell who [simplification: in daylight a shape is far beyond a voice's reach].
- **Physics.** The act first walks to within **voice range** *V* of the person, following it as it moves, as follow does (§5.8.6); then the speaker stands and signals, voice and gesture, the message repeated, for **up to an hour** [estimate], **done** once the person has taken it in (§6.8.4), **failed** if the person is gone, farther than 600 m or seen asleep, or a shore stops the way. *V* is how far a raised voice is understood outdoors, and speaking's energy cost above standing: **5.2 reads both at the source before it codes them** (D-113: a number of bodies and the world read at its source); until then the act is still work, as attend is.
- **What others see** (§5.7.2): `seenAct` SIGNAL and `seenWho` the person addressed, so any look sees who signals at whom ("at me" included), never what: the content reaches only those attending (§6.8.4).
- **The message is fixed when the act begins** and kept on the speaker's body while it runs (`msgSlot`, four slots, category `body`, like the act's own columns).
- Its record enters the episodic buffer like any act's (§4.10.3), keyed (the person, SIGNAL) and its place, so what follows signalling at someone, now and in the hours after, is learned as any act's outcome is (§6.8.9).

#### 6.8.2 A message: an unordered bag of four slots (§0.4, §6.1, §6.2)
A slot is one referent, carried in any of three forms, together or apart:
- **a pointing**: a reference in the world the speaker perceives now: a cell, a lying object, an animal group, a fire, a person it names, the speaker itself, or the place it stands in;
- **a token**: a nonzero 32-bit id from the speaker's lexicon (§6.8.5);
- **a mime**: an act kind, shown with the body.

The listener gets the slots as a set: no order, and not what kind of referent a token stands for (§0.4). K = 4 (§0.4 [provisional]).

#### 6.8.3 What a speaker says (encode, §6.6)
**What it refers to is its own recall.** §4.7.7 designed the episodic buffer to serve "later recall for signals (Phase 5)". Each record gains **`epiWorth`** (f32, `learned`): its act's outcome valued with the drives at its start, signed (relief positive, harm negative), the number place memory already computes when an act ends (`worthOf`, §4.10.4). The speaker **has something to say** when a record's |worth| reaches `rememberAbove` (0.01, place memory's own bar); it refers to the record with the **largest |worth|**, the newest on a tie [the reading: what mattered most to it in about the last day (24 acts), whatever the listener; not chosen for anyone's gain, §6.8.12].

**Its referents**, in this order while slots remain:
1. the record's **act kind**, mimed;
2. its **target**: a class of thing, a person, an animal kind, a fire, or the self cue (the speaker itself);
3. its **place** (the 400 m square);
4. the first **hidden-cause node** of the record's node keys (`epiNodes`), if the speaker still holds that node.

**Each referent, present or absent:**
- **Present** if the speaker perceives it now: a class among its look's percepts (pointing at the nearest instance the look gives), a person the look names, the place it stands in, itself. A node is never present; an act is always shown. A present referent is **pointed at**, and if the speaker's lexicon holds a token for it (§6.8.5), the token is said with the pointing, in the same slot: naming while pointing is how a token comes to be understood (§6.8.6).
- **Absent** otherwise (§6.2): said by its token if the lexicon holds one; if not, the speaker **coins** one with probability *c* = min(1, max(0, `coiningPropensity`)), drawn from its own stream only when 0 < *c* < 1: a new id from its stream, entered in its own lexicon bound to that referent at weight 1. [Two agents drawing the same id: about *n*² ÷ 2³³ for *n* tokens, negligible.] Not coined, the slot is left out. **Only absent referents are ever coined** (§6.2); present ones are pointed at, named too once a token exists.

Nothing is coined or said by a body in the tick it was spawned (the blank-slate rule).

#### 6.8.4 Who takes it in (§5.5: attend is needed for receiving signals)
- At the end of each tick of a signal bout, **every body attending the speaker** (its act attend, aimed at the speaker), **awake**, and **within *V*** of it, positions as the tick's index holds them, **takes in the message**: its `heard` columns (category `body`) get the slots, the tick, the speaker's id and the place the speaker stood in. A later message overwrites one not yet decoded [simplification].
- The person addressed taking it in ends the bout, **done**. Others attending take it in too: **an audience overhears**. The speaker is told nothing of who took it in, beyond what its next look shows.
- **Attend ends done** at the listener's next act step after taking a message in (what it attended to has happened), so it decides, and decodes, at once. The step reads whether the message was taken in at an earlier tick, so the order agents act in changes nothing.
- **Light:** a voice needs none, so tokens carry in the dark within *V*; pointing and miming are seen, so in the dark they are decoded only as far as the listener's look reaches (§6.8.6: 7.5 m to tell who on open ground, farther by a fire's light, §4.8). This is §6.4's "near a fire, others can be perceived" made concrete. **Nothing else is heard:** hearing is only the hearing of a signal by one who attends its maker (a predator heard in the dark stays a faculty for the owner, §4.8).
- Nothing is taken in by a body in the tick it was spawned.

#### 6.8.5 The lexicon (§6.2, §6.3)
Per agent, up to **128 entries** [estimate: places, persons and kinds of thing worth naming number tens; room for what is misunderstood], each in `learned` columns: `lexTok` (the token), `lexRef` (a cue: a class, a person, a place or a node), `lexW` (an association weight), `lexUsed` (the tick last used or heard). A token may have several entries (its candidate referents), and a referent several tokens. When all 128 are held, a new entry takes the place of the one used least recently. A new agent's lexicon is empty (T5).
- **What a token means to an agent:** the referent with the largest weight among the token's entries, if that weight is at least **half the token's summed weight** and the sum is at least 1 [estimates: one grounded hearing (§6.8.6) is enough; one hearing among many candidates is not].
- **The token an agent says for a referent:** among the tokens whose meaning (above) is that referent, the one with the largest weight to it; ties to the lowest id. A coiner's own token starts at weight 1.
- **No self-reinforcement:** saying a token changes no weight. So a speaker comes to say the token it has heard most often for a thing once that outweighs its own: speakers drift toward what they hear. That is all the convergence the design holds; whether lexicons converge, and into how many dialects, is D5's question (§8.2).
- No fading beyond replacement [simplification].

#### 6.8.6 Decoding and cross-situational learning (§6.3)
At the listener's next look, before it chooses, a message waiting is decoded and then forgotten:
1. **A pointing** gives the listener's own cue for the reference, **if its look perceives it**: the class of a cell, an object, an animal group or a fire it sees; a person it names (or itself: "at me"); the speaker's place, when its look names the speaker. Not perceived, the pointing is lost.
2. **A mime** gives the act kind if the look names the speaker (a mime is seen), else is lost.
3. **A token** is learned from, then read:
   - **Candidates.** If its slot's pointing was decoded, that cue alone, with weight 1: the speaker named what it pointed at (§6.3 (a), and (c): the speaker's apparent focus is what it points at). Otherwise everything active for the listener now and just before (§6.3 (b)), each with an equal share of 1: the place it is in; its active hidden-cause nodes (two at most); its salient percepts (two at most); the targets and places of its last three episodic records ("what just happened"); and the cues decoded from the message's other pointings (§6.3 (a)). Duplicates count once; twelve at most.
   - **Learning:** each candidate's weight grows by its share × `learningRate` (the dial that sets how far experience moves a mind sets how far a hearing does, as for a sight, §5.14.3), entering the lexicon if missing [associative cross-situational counting, after Yu & Smith 2007, as remembered]. A referent that recurs across the situations a token is heard in gathers weight; the rest spread thin.
   - **Reading:** the token's meaning, by §6.8.5's rule, or nothing.
4. The **decoded content** is the set of cues and act kinds so obtained, with who said it (the speaker's id if the look names it, else no one known).

Repeated exposure sharpens the mapping; a token heard only for absent things is learned slowly, from what the listener itself did and saw before hearing it; misunderstandings (a token read as the wrong referent) and synonyms are possible and kept. Candidates are not sorted by kind: a bag has no roles, so a token heard for a place can come to mean a person who was there.

#### 6.8.7 What decoded content changes (§6.5)
1. **The lexicon** (§6.8.6), always.
2. **Place memory: a thing heard of.** If the content holds a **place *p* that is not the one the listener is in**, a **class of thing *r*** and an **act *a***, then (*r*, *a*) at *p* enters place memory (§4.10.4) as a **thing heard of**: marked heard, with who said it (when known), its **credence *q*** (§6.8.8) and a tell count; its cell is *p*'s centre. If it is already held as heard, the count rises when a different person tells it, and *q* is worked out again. A thing heard of takes an empty place in *p*'s record, or the place of another thing heard of, **never of one the agent found itself** [estimate]; a place not held takes a record as §4.10.4 says.
   - **Offered** by "go there" like any remembered thing (§4.10.4), scored by *q* × what the relief of the listener's **own** prediction for (*r*, *a*) is worth now (its largest relieving channel, now and later); a listener that predicts no relief from (*r*, *a*) is never offered it. Valued as the expected outcome: μ = *q* × [now + later of (*r*, *a*)] + *P*(there) − *P*(here) + the context's prediction + trip × distance (§4.10.5), with curiosity's bonus from (*r*, *a*)'s variance.
   - **Chosen,** it is a walk to *p*: an **approach on the place cue *p*** (act APPROACH, key (*p*, approach)), done within 100 m of *p*'s centre [estimate], failed as any walk fails. The look at the next choice **checks it**: *r* among its percepts is a **hit** for the teller's reliability (§6.8.8), its absence a **miss**; either way the thing heard of is removed, and what the agent then finds and uses is remembered as its own by §4.10.4's rule.
   - Floor 1's places are 400 m squares and a look sees things on the ground at 60 m, so a true report of a herb can be checked as a miss, and a plant's look (bearing, in leaf, bare) can change before arrival [known limits, measured in 5.4].
3. **Nothing else.** No association's prediction moves: a message carries no outcome, since Floor 1's bag has no word for better or worse (§6.8.12). No hidden-cause node is posited from a message: a node is an agent's own residual (§4.11), so a heard node token can only come to mean a node the listener already holds, through §6.8.6. A person heard of at a place enters nothing [if the owner answers yes to Q27, where a person was last seen could take it, written then].
4. **What watching already does still happens** at the look that ends the listener's attend (§5.11, §5.14): the speaker is seen at SIGNAL on the person addressed, so a listener with a positive `imitationPull` gets a pull toward signalling at persons. Nothing new is written for it.

#### 6.8.8 Credibility (§5.4's signal reliability, §6.5)
- **Signal reliability** joins the ledger (§5.4's seventh entry): `ledSigHit` and `ledSigMiss` (u16), counted when a thing heard of from that person is checked (§6.8.7 item 2). Read as **r = (hits + 1) ÷ (hits + misses + 2) ÷ ½** [Laplace's rule]: 1 for a speaker never checked, toward 2 for one always right, toward 0 for one always wrong.
- **The weight** w = r ^ `reliabilityBias` × the copying weight of §5.11.4 with the speaker as the model and its conformity count n = the other persons who told the same thing (the tell count less one), at most 4. A speaker the listener does not know counts at r = 1 and ratios of 1. At every dial's neutral 0, w = 1.
- **Credence** q = w ÷ (1 + w) [estimate: a report counted as w witnesses against one doubt]: ½ at the neutral dials, 0.8 at the bound, toward 0 for a speaker always wrong.
- **`reliabilityBias`** (a heritable dial: §6.5 names reliability as part of credibility, and `GUARDRAILS.md` rule 2 asks that every given bias be one evolution can turn to neutral): the exponent on r, **−2 to 2, neutral 0, founders −1 to 1**, noise sd 0.05, mutation sd 0.1, as the copying biases (§5.11.5), centred because credibility could feed hoped-for outcomes (§7.10, §7.12). ALIBI: an animal that heeds most the calls of those whose calls have proved true wastes less on false alarms and empty places (vervet monkeys come to ignore one individual's calls after they prove false; Cheney & Seyfarth 1988, as remembered); it needs only that others of its kind call.

#### 6.8.9 Why agents signal (§6.4): consequences of learning, and one disposition
- **By value, as any act.** The candidate (person, SIGNAL) is valued by the predictor (§4.10.5): what signalling at that person, in this context, has been followed by during the bout and in the hours after (the buffer's delayed credit, §4.7.7), plus curiosity's bonus for what is untried (each new person is worth a try, §7.6's "curiosity"). **Recruiting is not coded:** if signalling at someone has been followed by relief, the key learns it; if not, not.
- **Disclosure** (§6.4's `disclosureTendency`): a candidate signal at a person **the look sees attending the speaker** gains **D × b × T** in value, D = max(0, `disclosureTendency`), b the speaker's bond to that person (§5.12.3, decayed to now) and T the speaker's own temperature, so D × b is added to the candidate's log-odds against every other, the form of §5.14.4's pull. It sits in choice's innate term beside the pull and §5.13.5's aversion and predicts no outcome. A **liability centred on its neutral 0** (genome −4 to 4, read as max(0, value)), **founders −2 to 2**, noise sd 0.1, mutation sd 0.2, as attachment's (§5.12.5): it feeds hoped-for outcomes (§7.6, §7.8). ALIBI (§6.4): a parent whose young are watching it, and which lets them know what it found or what hurt it, loses fewer young; a hen's food calls draw her chicks to what she found (as remembered); it needs only the two.
- **`coiningPropensity`** (§6.2): c of §6.8.3. A liability centred on 0 (genome −4 to 4, read as min(1, max(0, value))), **founders −2 to 2**, noise sd 0.1, mutation sd 0.2: about half the founders never coin. ALIBI: animals that learn their calls make new ones (each young bottlenose dolphin makes up its own signature whistle, and others copy it to call that one; Janik 2013, as remembered); a sound bound to something not in view lets a parent and its young, or any two that meet, refer to it, with no group needed.
- **The idle-time effect is not coded** (§6.4): at night foraging candidates lose value, so where anyone is named a signal wins more often; by a fire more are named.

#### 6.8.10 The swappable interface (§6.6)
```ts
interface SignalLayer {
  encode(speaker: number, look: Percepts, tick: number): Message | null;    // §6.8.3
  receive(listener: number, msg: Message, from: number, tick: number): void; // §6.8.4
  decode(listener: number, look: Percepts, tick: number): Decoded | null;   // §6.8.6
}
```
`Message` is opaque slots; `Decoded` is cues, act kinds and who said it. Choice's candidates, the act, place memory's things heard of, credibility and disclosure use only these, never a token or the lexicon, so Floor 2 replaces encode, receive and decode and nothing above them.

#### 6.8.11 The ablations
- `mindSystem(…, { signals: false })`: no signal candidates, nothing taken in or decoded; the dials are still drawn. **The null model for every Phase 5 description.**
- `{ coining: false }`: nothing is coined, so no token ever exists and messages are pointing and mime only: §7.8's ablation, and D5's beside a shuffled-token null.
- `{ transmission: false }`: messages are taken in and teach lexicons but enter nothing in place memory (§6.8.7 item 2): the null for belief transmission.
- Each dial at 0 for one disposition. `blankMind` is built with signals off and stays §7.1's baseline.

#### 6.8.12 Not in this version, and what was set aside (D-113)
Each would be a mechanism in minds or between agents beyond §6 as written; none is built, so none waits on the owner. Each comes back as a question only with a measurement that needs it.
- **Better or worse in a message.** §6.5's examples ("food at [coined place]", "[coined hidden cause] harms near river") carry outcomes, but §6.1–§6.2 give tokens only for things, persons, places, acts and internal nodes. They are read as referents plus an act (avoid or strike in the bag), the listener's own predictions supplying the worth. Tokens bound to the speaker's drive channels would carry an outcome but not its sign. Set aside.
- **A pull from what is heard.** Setting §5.14.4's pull from a decoded act on a kind of thing was considered: it would let a message about prey in view draw listeners to strike it (recruiting through content). Set aside because content is valence-free: a speaker refers to its most worth-laden recent act, harms included, so a pull would draw listeners toward reported harms as readily as toward reliefs. Without it, a message about things in view teaches words and nothing else (§6.8.13 on recruiting).
- **Content chosen for gain.** Speakers refer to what mattered most to them, so messages are honest recall; deception is possible only by error (stale memory, a misread token). That makes messages more informative than a strategic speaker's might be: read §7.10's following with it in mind.
- **Hearing anything but a signal one attends** (a predator, a cry), and **being called** (a signal that interrupts the addressee's act): new faculties (§4.8, §4.7.2). Cries of distress (§5.12.7) wait on a message that could carry distress.
- **A heard token as a cue** that predicts outcomes (vervet infants learn what alarm calls predict).
- Signals with no addressee (a call to all), signals at shapes or animals, several episodes to choose among by value, mutual-exclusivity and other word-learning biases, lexicon fading, order and roles (§6.7), Floor 2 (§0.4).

#### 6.8.13 What 5.5 will measure, and the risk
- **Checks** (`ROADMAP.md` 5.5, preregistered, within founders' lives, D-113): D5 lexicon convergence (per token, agreement across agents on its meaning) against a shuffled-token null and `coining: false`; dialects only if the harness can start founders in separate regions (§7.14); D9, the share of messages with an absent referent (a slot with no pointing) by light and near fire, against a no-darkness ablation (§7.6); recruiting (§7.10): strikes on large animals by listeners after a message against `signals: false`. **Under this design recruiting can come only from learning** (a listener's own keys for following or striking near a signaller), since a message about things in view moves nothing but words (§6.8.12); a negative result is a finding about Floor 1 as built, reported, and the evidence a question would need.
- **Risk: too little contact to say anything.** A message needs an awake addressee within *V*, and someone attending the speaker to take it in; founders spread over a 3 km disc, know 3–9 persons at day 20 and seldom attend (§5.10.10, §5.11.9, §5.14.10). Signals may be rare. 5.2 measures how many are begun, delivered and overheard before anything decodes. Not tuned (T4).

#### 6.8.14 Cost against the budget (§4.7.12) [estimates, measured in 5.2–5.4]
- **Encode:** once per choice that names a person, when something is worth saying: a pass over 24 records and at most three lexicon scans of 128 entries, under 1 µs; founders' looks name 0.25–0.32 persons at noon (§5.10.10).
- **Candidates:** at most four more, one table lookup each, as other acts on persons.
- **Taking in:** per signalling body per tick, the perception index's bodies within *V* and their acts.
- **Decode:** at most four tokens × twelve candidates and a few lexicon scans, about 1–3 µs a message.
- **Memory:** about 4.5 KB an agent beside the mind's 45: lexicon 2 KB; message and heard about 0.1; place memory's heard marks, teller, credence and count about 2; `epiWorth` 0.1; reliability in the ledger 0.25.

#### 6.8.15 Build plan (`ROADMAP.md` 5.2–5.5)
Small and tested within founders' lives, one at a time (D-113). Each dial is appended to the genome, so runs differ from `main` from tick 0, and the null model is the same branch with the part ablated.
- **5.2 [O] The act, encode, coining, taking in.** *V* and speaking's cost read at the source first; `epiWorth`; the act (§6.8.1) with its seen columns and attend's new done; encode with pointing, mime and coining (§6.8.3), `coiningPropensity` the 23rd dial; the speaker's own lexicon entries; `heard` columns (§6.8.4); `signals: false` and `coining: false`. Nothing decodes yet: a run differs from `main` only by time spent signalling and attending. Described on seeds 11–18 against signals off: signals begun, delivered and overheard, tokens coined, who was near enough.
- **5.3 [O] Decoding and lexicons.** §6.8.5–§6.8.6; production from learned tokens; a lexicon observer through `readonly.ts`; a person's words on the page's card. Tests: one grounded hearing gives a meaning; absent use gives one over situations; a speaker comes to say a token heard more often than its own.
- **5.4 [O] Transmission and credibility.** Things heard of and the approach to a place (§6.8.7), reliability in the ledger and `reliabilityBias` (24th), disclosure (`disclosureTendency`, 25th); `transmission: false`.
- **5.5 [F] The checks** of §6.8.13.

---

## 7. Causal chains for hoped-for phenomena

Each chain lists the preconditions that must hold for the phenomenon to appear. The nudge protocol (`GUARDRAILS.md` §4) measures each link. None of these chains is coded as such; each link is an independent mechanism above.

### 7.1 Learned foraging
Drives → exploration → consumption outcomes (including delayed illness) → associations → foraging efficiency rises over a lifetime.

### 7.2 Socially learned foraging
§7.1, plus attend → observational learning with copying biases → offspring of skilled foragers outperform orphans; techniques spread through populations.

### 7.3 Food flow to kin and the injured
Attachment (§5.3) makes bonded others' distress aversive. Give reduces it. Co-rearing and proximity create bonds. So gives flow along bonds, which mostly track kin. Care for the injured follows the same path.

### 7.4 Pair bonds
Expensive, slow-maturing children (§3.6) + attachment + mutual gives → offspring of sustained dyads survive better → dispositions favoring sustained dyads spread. Prediction: pair-bond duration rises with child cost. Ablation: cheap children.

### 7.5 Incest avoidance (Westermarck effect)
Inbreeding depression (§3.7) + co-rearing marks (§5.2) + the `coRearedMateAversion` dial (starts centered at neutral) → selection pushes the dial up when inbreeding depression is on. **Control:** inbreeding depression off → the dial drifts. This is the first full emergence test (Phase 4).

### 7.6 Night talk
Darkness lowers foraging value. Fire light allows perception of others. Disclosure plus curiosity make signaling valuable. So the share of signals about absent referents rises at night near fires. Prediction (Wiessner's finding, tested rather than assumed): absent-referent content is concentrated in dark idle periods. Ablation: no darkness penalty.

### 7.7 Superstition and offerings
Hidden-cause inference (§4.4) on unexplained salient events → hidden-cause nodes with spurious associations → noisy action–outcome learning reinforces whatever preceded relief → superstitious action patterns. The generic entity-response model (§4.3) applied to hidden-cause nodes, plus coincidental relief after dropping food at a place → offering-like drops. Ablation: `hiddenCauseBias` = 0.

### 7.8 Shared hidden-cause beliefs (proto-religion candidate)
§7.7 + coined tokens for hidden-cause nodes (§6.2) + transmission (§6.5) + conformity → many agents' hidden-cause nodes bound to the same token with similar associations. **Strongest evidence:** the cluster persists in agents born after everyone who originated it has died. That shows cultural transmission, not repeated independent invention. Ablation: `hiddenCauseBias` = 0, or coining disabled for hidden-cause nodes.

### 7.9 Ritual candidates
§7.8 + copying of hidden-cause–associated actions + shared cues (a death, a storm, night by the fire) → synchronized, energetically costly actions with no measurable material return. If groups whose members do them have stronger bonds and more gives (costly signaling), they may outlast groups that don't.

### 7.10 Following and leadership
Recruiting signals (§6.4) → follow decisions based on the speaker's signal reliability → agents whose signals pay off accumulate followers (a centralized following network). **Crisis amplifier:** in conflicts, damage adds up and outnumbering wins, so converging quickly on one signaler pays. Prediction: centralization spikes during inter-group conflict.

### 7.11 Hierarchy that persists (the ratchet)
After a crisis, centralization decays unless something holds it. Candidate holders, each from independent mechanisms:
- **Leveling** is the default: agents harmed by a frequent attacker or taker join attacks against them (coalitions of harmed individuals). Prediction: in open landscapes, high-take individuals get attacked or abandoned.
- **Exit:** dissatisfied agents `avoid` and leave. If the map is **circumscribed** (Carneiro), exit is costly, so leveling by leaving fails.
- **Appropriable surplus:** storable, visible, synchronously harvested plants allow stockpiles at places → `take` from stockpiles → those who defend or seize stockpiles accumulate. Tubers (low visibility, not stored) don't allow this.
- Predictions: persistent hierarchy is more likely with circumscription (E3) and with storable crops (E4).

### 7.12 Legitimation (divine-right candidate)
A central signaler whose signals co-occur with tokens of widely shared hidden-cause beliefs gets followed more, controlling for signal reliability. That is, belief-based compliance is cheaper than force. **Floor risk:** Floor 1 may not be able to express this (§6.7).

### 7.13 Cultivation
Agents eat fruit near rest sites → seeds deposited (the dump-heap path) → plants grow near rest sites → place–food associations → repeated return → (maybe) learning that dropped seeds become plants. The long delay makes this hard, as it should be. Storable species feed into §7.11.

### 7.14 Inter-group conflict
Multiple founding populations in separate regions → range expansion and drought bring them into contact → competition at water and food → strikes against out-of-ledger individuals → raids as an analysis label for coordinated attacks plus takes. Nothing generates raids; they're other agents.

---

## 8. The anthropologist layer and evidence standards

### 8.1 Rules
- Lives in `src/analysis/`. Read-only snapshots. Never writes to sim state.
- The only code allowed to use social-outcome words.
- Labels are hypotheses: "candidate shared hidden-cause cluster," not "religion."
- Can read the genealogy and ground truth (pathogen loads, etc.) that agents can't.

### 8.2 Detectors (operational definitions written in full in each experiment's preregistration)

| ID | Detector | Measures |
|---|---|---|
| D1 | Give network | directed weighted gives; reciprocity; kin bias (via genealogy); inflow concentration |
| D2 | Sustained dyads | mutual proximity + mutual gives + shared offspring care; duration distribution |
| D3 | Following network | who follows whose signals; centralization; persistence outside crises |
| D4 | Asymmetric harm and take | attack and take flows; coalition attacks on high-take individuals |
| D5 | Lexicon convergence | per coined token, agreement across agents on referent; dialect clusters |
| D6 | Shared hidden-cause clusters | hidden-cause nodes across agents bound to the same token with similar associations; size; **persistence past originators' deaths** |
| D7 | Costly synchrony | repeated actions by ≥ k agents in temporal sync, with energy cost and no attributable drive reduction; linked to hidden-cause tokens |
| D8 | Offering-like drops | valuable items dropped at places linked to hidden-cause nodes |
| D9 | Night/day content | share of signals with absent referents or hidden-cause tokens, by light condition |
| D10 | Technique diffusion | spread curves and transmission chains of learned techniques |
| D11 | Place attachment and accumulation | repeated return sites, stockpiles, seed-deposit plant clusters |
| D12 | Group structure | clusters by lexicon + co-location + gives; inter-group harm rates |
| D13 | Legitimation candidate | following rate vs. hidden-cause token use by signalers, controlling for reliability |

### 8.3 Evidence standard
No phenomenon is reported as emerged without:
1. A **preregistration** in `experiments/` with detector definitions, thresholds, and predictions, written before the run.
2. A **positive control:** the detector fires on a hand-built fixture in `tests/`.
3. A **null model:** the same configuration with the enabling mechanism ablated (each chain in §7 names its ablation), plus permutation tests on network metrics.
4. **Multiple seeds** with effect sizes and spread, not one run.

### 8.4 Phase 4's detectors as built (side work 16) [provisional]

Built 2026-12-01 ahead of 4.5 (D-090) in `src/analysis/detectors/`, each with a scripted positive control and a null in `tests/unit/detectors.test.ts`. Their full operational definitions and thresholds are the preregistration drafts in `experiments/P4-checks/PREREGISTRATION-DRAFT.md`; this section says how they are made.

**8.4.1 The recorder and the permutation tests.** Observers (§8.1) read one snapshot; the checks of §7.2–§7.5 need events the state holds for one tick and then loses. `createRecorder()` is called after every tick with the read-only view and keeps: each body's span (first and last tick alive); every **transfer** (an object with the same id held by one living body at the end of one tick and another at the end of the next), classed as a give when the first body's act was give, ended done and aimed at the second, a take when the second's was take, else "other" (none seen so far); for a give, its **candidates** (§8.4.2); every tick a body stands at attend on a person, with what that person was doing (a **watch**); each body's **first performance** of each technique (§8.4.4); everyone's position every hour; and each body's genome the first tick it is formed (the genetic value of each dial: the mean of its two alleles). It reads only through `src/sim/readonly.ts` (which now also exports the act columns and kinds, `CueKind`, `OTHERS`, `HELD_COLUMN` and `PerceptSource`), never writes (`tests/guardrails/observer-isolation.test.ts` runs it every tick against a run without it), and on a real run records exactly the gives and takes the acts' tallies count (`experiments/P4-checks/plumbing.ts`). The tests that compare a chosen individual with those it was chosen from (gives, first performances) are one conditional permutation (`choicePermutation`): the statistic is the sum over events of the chosen one's covariate minus its candidates' mean, and the null redraws the chosen one uniformly from its own candidates, seeded, one-sided, with p = (1 + permuted at least as high) ÷ (1 + draws). Across seeds, conditions are compared by a one-sided rank test on per-seed effects (`rankTest`, exact for small samples).

**8.4.2 D1, the give network** (`giveFlow`). A give of food is a choice of a receiver among the persons the giver could have given to: those in its ledger perceived within the hour before the give act began, alive, awake and with a free hand, the receiver always among them. Covariates: the giver's ledger bond to each, decayed to the tick; whether an injury shows on each by §5.7.1's thresholds (read from the body); their product; and kinship from the genealogy. Permuting the receiver within its candidates is the roadmap's shuffled-ledger null. Also measured: reciprocity (the share of giver–receiver pairs whose reverse also gave) and the Gini coefficient of gives received.

**8.4.3 D2, sustained dyads** (`sustainedDyads`). A pair is close on a day if within 50 m in at least half of that day's hourly samples in which both lived; a dyad-day is sustained if close and each gave the other food within the last 7 days; durations are runs of consecutive sustained days; a sustained day is one of shared care if a child of both (the genealogy) under 4.17 compressed years was within 50 m of both at one sample. The check (§7.4) compares durations against a cheap-children ablation designed at 4.5.

**8.4.4 D10, technique diffusion** (`techniqueDiffusion`). A technique is an act on a kind of thing as others could see it done (§5.7.2): the act at the hands (consume, pick up, manipulate, strike by default) and the class of its target, every person one kind (`techniqueOf`). At each first performance, those at risk are the living who had not done it; a body is exposed if it had attended someone while that one was doing it. The statistic is the performer's exposure against the at-risk set's (order-of-acquisition diffusion analysis, after Hoppitt & Laland's NBDA). Because a watcher stands near the one it watches and meets the same things, exposure can predict acquisition without copying: the check claims spread only if the effect exceeds the copying-and-vicarious ablation's. Also each technique's spread by day, and (since 4.5, D-118) its events, so first performances can be pooled across seeds.

**8.4.5 The Westermarck trend** (`dialSeries`, `compareSlopes`). Per seed, the least-squares slope of a dial's genetic value on generation (0 for founders, else one more than the later parent's) over every body the run made; across seeds, whether the treatment's slopes (recessive load on) exceed the control's (off) by the rank test with the treatment's mean slope above 0.

**8.4.6 Not yet built,** because they need births that live (Q21): the comparison of offspring of skilled foragers with orphans (§7.2), which needs a per-person intake record; and the cheap-children ablation (§7.4).

---

## 9. Calibration targets (plausibility, never social outcomes)

Approximate values from the forager and physiology literature. The table was written from memory at planning; the calibration pass (2.8, 2026-11-20) read what it could at the source. **✓** marks a value read at the source (where, in `RESEARCH.md`); the rest is still from memory and must be checked before anything leans on it.

| Quantity | Target | Source | Bodies (2.8) |
|---|---|---|---|
| Adult total daily energy expenditure | ~2,600 kcal (men), ~1,900 (women) in Hadza (from memory); ✓ as PAL over BMR from Henry's (2005) equations, 2.26 ± 0.48 (men) and 1.78 ± 0.30 (women) | Pontzer et al. 2012: text ✓, Table 1 (masses, kcal) not readable | scripted day 2,541 / 1,962 kcal, PAL 1.87 / 1.76 against Henry (T-014) |
| Daily travel while foraging | ✓ 11.4 ± 2.1 km (men), 5.8 ± 1.7 km (women) in Hadza, by GPS | Pontzer et al. 2012 | scripted day 11.4 / 5.8 km |
| Activity costs | ✓ FAO/WHO/UNU (2004) activity ratios (Table 5.1), which carry the response to food (ch. 2); Pandolf's walking and load costs (from memory) | FAO/WHO/UNU 2004 | §3.8 |
| Survival to age 15 | ✓ 0.57 (0.45–0.66) in five forager populations; ✓ 0.60, the forager mean | Gurven & Kaplan 2007; Kaplan et al. 2000, Table 1 | needs Phase 3–4 (care of the young) |
| Modal adult age at death | ✓ about 72 (68–78) | Gurven & Kaplan 2007 | old age's term alone: 69 (§3.12) |
| Interbirth interval | ✓ 41.3 months (3.4 years), the forager mean; Ache 37.6, Hiwi 45.1 months | Kaplan et al. 2000, Table 1 (some rows garbled in the text read) | scripted forager mother 3.14 years (§3.13) |
| Net food production by children | ✓ "No children in any forager society produced as much as they consumed until they reached their mid- to late teens" | Kaplan et al. 2000 | needs Phase 3 (foraging) |
| Survival without water | ✓ about 10 days for an inactive adult in shade below 21 °C (70 °F); ✓ deficits of 15–25% of body mass fatal; 7–10 days of complete deprivation, death within 48 hours marching across hot desert (summary, not verbatim); the remembered table by temperature (3 days at 43 °C) still unverified | Adolph 1947, via Allen 1956 and Greenleaf 1973; Leithead & Lind 1964 via Greenleaf | 1.7–11.2 days in shade by heat; fatal at 15% (§3.9) |
| Pregnancy and milk | ✓ 321 MJ (about 77,000 kcal) for 12 kg gained, 375 / 1,200 / 1,950 kJ a day by trimester; basal rate +4.5 / 10.8 / 24.0%; fat gained 3.7 kg; milk 2.8 kJ/g (0.67 kcal/g) at 80% efficiency, 749–807 g a day exclusively nursed | Butte & King 2005; FAO/WHO/UNU 2004, ch. 7 | §3.13 |
| Pregnancy loss by age | ✓ 8.9% at 20–24, over half at 42, 74.7% at 45 or more | Nybo Andersen et al. 2000 (abstract) | §3.13 |
| Children of first cousins | ✓ about 3.5% more deaths before adulthood than children of unrelated parents (recent estimates; older ones 11%); 1.1% more infant deaths; 1.5% more stillbirths (0.7% without two outlying studies) | Bittles & Black 2010, *Early Human Development* | 3.3% more after birth (§3.14) |
| Residential group size | ~25–50 | forager ethnography (Marlowe 2005, not readable in 2.8) | Phase 3 on |

Viability tuning (keeping founders from going extinct) is allowed and logged. Social metrics are never targets.

---

## 10. Player and viewer [open]

The player's role is undecided (see `STATUS.md`). Default until decided: **observer** with time controls, map layers, an agent inspector (drives, ledger, world model, lexicon), and a "legends" view of detected events. No interventions.

If a **god mode** is ever added, player interventions must enter the sim as physical events (rain, lightning, a plant appearing) without agent-state conditioning. Then agents who attribute those events to a hidden cause are *correct*, and the experiment changes meaning. That's a design decision for the owner, not a feature to slip in.

### 10.1 The viewer page (Phase 1.9)
The game has its own page (D-012), built from `src/viewer/` and served by GitHub Pages from this repository.
- **The browser runs the real simulation** from the same code Node runs, so what the owner watches is the actual sim, not a recording. The arithmetic self-check (§1.8) runs on load and reports plainly whether this browser computes exactly what Node does.
- **The viewer only reads.** It reaches the sim through the read-only view (`src/sim/readonly.ts`) plus the stepping and creation functions. It never writes to sim state, so a run watched in the browser is the same run the same seed gives anywhere.
- **Build without installing anything:** `node scripts/build-site.ts` strips the TypeScript types with Node's built-in `module.stripTypeScriptTypes`, rewrites `.ts` imports to `.js`, and writes plain ES modules to `dist/site/`. Browsers load them directly; there is no bundler. Only files reachable from `src/viewer/main.ts` are copied.
- **Designed for a phone first:** the map fills the width, controls sit below it, and tapping a cell shows what is there.
- **The address names a world and a moment:** `#seed=7&c=0.75&v=1&t=1546` opens seed 7, hemmed in 0.75, swings 1, at tick 1546. (Addresses work on the GitHub Pages site; the claude.ai preview ignores them.)
- **Weather on the map** (Phase 1.2): a grey veil on wet days, a dark disc over an active storm, a flash for every lightning strike (the page steps one tick at a time so none is missed), and a soil-moisture layer redrawn daily.
- **No flashing.** Two switches turn off the day-and-night shading and the weather effects; the page remembers them on that device. Above 1 simulated day per second both are off regardless, because night and rain would come and go several times a second (accessibility guidelines warn against flashing more than three times a second). Asked for by the owner after watching at year speed.
- **Plants on the map** (Phase 1.4): a Plants layer colours each patch by the species covering most of it, fading to bare ground where cover is thin; a Ripe layer shows the fruit, seeds and nuts waiting to be picked, on a log scale, so the seasons pulse across the map. Both redraw daily. Tapping a cell lists its plants and the food in it, including food underground. At 1 year per second the plants cost about 0.8 s of computing per second on a desktop, so a phone may run slower than the chosen speed.
- **Hidden loads** (Phase 1.6): tapping a water cell shows its pathogen load, and a carcass shows how foul its meat is, both marked as hidden from agents.
- **Stone and wood** (Phase 1.7): a Stone layer colours each patch by its bedrock, darker where little stone lies loose, with flint (50 kg per hectare or more) in slate blue, iron sulfide (5 kg or more) in yellow, and rock shelters as dark triangles (bigger for caves). A Wood layer shows fallen wood, redrawn daily. Tapping land lists its bedrock, loose stone, fallen wood, any rock shelter in the cell, how much wind and rain the spot keeps off right now, and how much of the sky it hides (§3.9).
- **Fire on the map** (Phase 1.8): burning cells are drawn on every layer, bright yellow while flaming and dark red while smouldering, after the night shading so they glow in the dark (burning objects too, once bodies make them). A Fire layer shows the fine dead fuel lying on the land and, in charcoal fading over a year, where fire has burned; it redraws every simulated hour while something burns. The weather line gives the wind and how many patches are burning. Tapping land shows its fine fuel, the moisture of fine fuel, sticks and logs right now, how cured the plants are, how fast a fire would run there now, and when it last burned.
- **Animals on the map** (Phase 1.5): every group is a dot on every layer (brown deer, black aurochs, white wolves, orange big cats; bigger dots for bigger groups). An Animals layer shows hares as a shade and carcasses in red. Tapping a cell lists the hares, any carcass, and every group within 500 m with what it is doing. With animals, a day on the full map costs about 63 ms, so the page runs slower than chosen at 1 year per second.
- **People on the page** (side work while Q11 waits, 2026-11-30, D-070; code in `src/viewer/people.ts`): living people are dots (white awake, grey-blue lying or asleep), and a red cross marks where each one died. A People panel lists everyone: for the living, who (sex and age), what it is doing (its act, what the act is aimed at in the page's own words, and how its body moved in its last tick, so "walking to flowing water to drink" and "drinking flowing water" differ) and its strongest drives in words; for the dead, the cause and the moment. Choosing a person (on the map or in the list) shows a card: what it is doing, six drives as bars (hunger, thirst, cold, heat, pain, tiredness; the mating and separation channels are always 0 so far and are left out; *since 4.2's rest a seventh, separation, and the card lists bonds as they stand and anyone reared beside, §5.12*), what it holds, where it is, its body (mass and fat, core temperature, water short of full, food not yet absorbed, wounds, burns, breaks, infections, fever, poison, pace) and what its memory holds (associations, remembered places, hidden-cause nodes). The drives come from interoception's own reader, which only reads the body.
  - **Each person's cause of death is read by the page.** The simulation counts deaths by cause only (`body.deaths`); the page steps one tick at a time and, when people disappear, reads which counts rose in that tick. People who die in the same tick of different causes are shown as "hunger or poison", since the page cannot tell whose was whose (a death record in the simulation, like the genealogy, would remove the ambiguity; not built).
  - **Zoom** ×4, ×8 or ×16 follows the person chosen (where it died, once dead), or the middle of the living; dots grow less than the land (1.6 × √zoom on screen). Choosing someone from the list while the whole map shows zooms to ×8.
  - **The Hadza's temperatures** (D-068) are a switch in the World panel, on for a bare address; the address carries `warm=1` or `warm=0`, and an address made before the switch (a seed and no `warm`) keeps its meaning, the default temperatures.
  - **Whom a person knows** (side work 11, D-078): the card's "Knows" row reads its ledger (§5.10): how many persons it knows by sight, the three it has seen longest (hours, and the share of them it saw each eating), net gives now (received less given, faded by their half-life), and who struck it and how much it hurt.

---

## 11. Open design questions
Tracked in `STATUS.md`. Major ones:
- Player role (§10).
- Exact learning architecture for §4.5 (Phase 3 [F] design task).
- Whether Floor 1's bag-of-tokens is enough for §7.12, or the floor rises earlier.
- Whether minds need to be simplified for long evolutionary runs, and how to do that without breaking any causal chain.
