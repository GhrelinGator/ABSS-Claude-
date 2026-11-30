/*
 * Roadmap 7.0's groundwork (D-072, docs/DESIGN.md §1.9.4): the association table's probe-and-add, the
 * kernel under valuing (memory.ts `find` and `addNow`), written once in C so the same source can be
 * compiled to WebAssembly by clang (LLVM, the back end Rust uses for wasm32) and natively, and timed
 * against the TypeScript on the same tables. A measurement, not the port: nothing in src/ uses it.
 *
 * Bit-identical to memory.ts by construction: the same hash (Math.imul(k, 0x9e3779b1) >>> 23), the same
 * linear probe, f32 loads widened to f64 and added in the same order. No fused multiply-add, no fast-math.
 */
#include <stdint.h>

#define S 512
#define LOG2_S 9
#define MASK (S - 1)
#define CHANNELS 8

static inline int32_t find(const uint32_t *key, int32_t a, uint32_t k) {
  int32_t base = a * S;
  uint32_t i = (k * 0x9e3779b1u) >> (32 - LOG2_S);
  for (;;) {
    uint32_t kk = key[base + (int32_t)i];
    if (kk == k) return base + (int32_t)i;
    if (kk == 0) return -1;
    i = (i + 1) & MASK;
  }
}

/*
 * For each of the n (agent, key) pairs in `stream`, find the key in the agent's table and, if held, add
 * its eight "now" predictions into out[0..7]. Returns how many were held.
 */
int32_t lookup(const uint32_t *key, const float *now, const uint32_t *stream, int32_t n, double *out) {
  int32_t hits = 0;
  for (int32_t q = 0; q < n; q++) {
    int32_t s = find(key, (int32_t)stream[2 * q], stream[2 * q + 1]);
    if (s < 0) continue;
    hits++;
    const float *f = now + (int32_t)(s * CHANNELS);
    for (int32_t ch = 0; ch < CHANNELS; ch++) out[ch] += (double)f[ch];
  }
  return hits;
}

#ifdef NATIVE_MAIN
/* Native build: read the tables and stream bench/wasm-probe.ts wrote, time `reps` passes, print. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static void *slurp(const char *path, long *size) {
  FILE *f = fopen(path, "rb");
  if (!f) { perror(path); exit(1); }
  fseek(f, 0, SEEK_END);
  *size = ftell(f);
  fseek(f, 0, SEEK_SET);
  void *p = malloc((size_t)*size);
  if (fread(p, 1, (size_t)*size, f) != (size_t)*size) { perror(path); exit(1); }
  fclose(f);
  return p;
}

int main(int argc, char **argv) {
  if (argc < 5) { fprintf(stderr, "table KEY NOW STREAM REPS\n"); return 1; }
  long ks, ns, ss;
  uint32_t *key = slurp(argv[1], &ks);
  float *now = slurp(argv[2], &ns);
  uint32_t *stream = slurp(argv[3], &ss);
  int reps = atoi(argv[4]);
  int32_t n = (int32_t)(ss / 8);
  double best = 1e30;
  double out[CHANNELS];
  int32_t hits = 0;
  for (int r = 0; r < reps; r++) {
    for (int ch = 0; ch < CHANNELS; ch++) out[ch] = 0;
    struct timespec a, b;
    clock_gettime(CLOCK_MONOTONIC, &a);
    hits = lookup(key, now, stream, n, out);
    clock_gettime(CLOCK_MONOTONIC, &b);
    double ms = (b.tv_sec - a.tv_sec) * 1e3 + (b.tv_nsec - a.tv_nsec) / 1e6;
    if (ms < best) best = ms;
  }
  printf("%.6f %d", best, hits);
  /* The sums' exact bits, as 16 hex digits each. */
  for (int ch = 0; ch < CHANNELS; ch++) {
    uint64_t bits;
    memcpy(&bits, &out[ch], 8);
    printf(" %016llx", (unsigned long long)bits);
  }
  printf("\n");
  return 0;
}
#endif
