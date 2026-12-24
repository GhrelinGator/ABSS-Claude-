// Side work 25: 4.4k's analyse.ts (experiments/P4-infant-warmth/, itself 4.4i's), copied unchanged but for the arms
// it reads (the water arm and its covers, those present) and where it writes (logs/analysis.md here), pooling
// newborns.ts's JSON from out/ over seeds 11–18. The title below still says 4.4i; the tables are this run's.
//
//   node experiments/P4-infant-cover/analyse.ts [dir=experiments/P4-infant-cover/out]

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const dir = process.argv[2] ?? 'experiments/P4-infant-cover/out';
const ARMS = ['water', 'water+contact72', 'water+hide2kg', 'water+hide1kg+contact36', 'water+hide2kg+h18-10', 'water+hide2kg+allday'].filter((a) => existsSync(`${dir}/${a}-11.json`));
const SEEDS = [11, 12, 13, 14, 15, 16, 17, 18];
const MILK_KCAL = 670;
const MEASURED = '0.5–1.4';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Run = any;
const runs: Record<string, Run[]> = {};
for (const a of ARMS) runs[a] = SEEDS.map((s) => `${dir}/${a}-${s}.json`).filter(existsSync).map((p) => JSON.parse(readFileSync(p, 'utf8')));
const L: string[] = [];
const p = (s = '') => L.push(s);
const f = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '–');
const pc = (v: number, d = 0) => (Number.isFinite(v) ? `${(100 * v).toFixed(d)}%` : '–');
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : NaN);
const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const range = (xs: number[], d = 2) => (xs.length ? `${f(Math.min(...xs), d)}–${f(Math.max(...xs), d)}` : '–');

p('# 4.4i: why newborns die — pooled (seeds 11–18, 26 days, 100 founders, scripted births)');
p();
p(`Made by \`analyse.ts\` from \`newborns.ts\`'s JSON. Newborns "through" are those born 24 or more days before the run's end. Milk a day is kcal taken in ÷ ${MILK_KCAL}.`);
p();

// 1. Survival by arm.
p('## 1. How much care is enough');
p();
p('| | ' + ARMS.join(' | ') + ' |');
p('|---|' + ARMS.map(() => '---').join('|') + '|');
const nbAll = (a: string) => runs[a].flatMap((r: Run) => r.newborns.filter((n: Run) => n.through));
const row = (name: string, fn: (a: string) => string) => p(`| ${name} | ${ARMS.map(fn).join(' | ')} |`);
row('newborns through', (a) => `${nbAll(a).length}`);
row('**alive 24 days after birth**', (a) => `**${nbAll(a).filter((n: Run) => n.lived).length}**`);
row('alive at 24 days, by seed', (a) => runs[a].map((r: Run) => r.newborns.filter((n: Run) => n.through && n.lived).length).join(', '));
row('days lived (to 24), mean; seed means', (a) => `${f(mean(nbAll(a).map((n: Run) => n.days)), 1)}; ${range(runs[a].map((r: Run) => mean(r.newborns.filter((n: Run) => n.through).map((n: Run) => n.days))), 1)}`);
row('days lived, median', (a) => f(median(nbAll(a).map((n: Run) => n.days)), 1));
const milkDay = (n: Run) => (n.days > 0 ? n.kcalIn / MILK_KCAL / n.days : NaN);
row('milk a day while alive, kg: mean (median)', (a) => {
  const xs = nbAll(a).filter((n: Run) => n.days >= 1).map(milkDay);
  return `${f(mean(xs), 3)} (${f(median(xs), 3)})`;
});
row('water in ÷ water out while alive (pooled)', (a) => f(sum(nbAll(a).map((n: Run) => n.waterIn)) / sum(nbAll(a).map((n: Run) => n.waterOut)), 2));
row('kcal in ÷ kcal out while alive (pooled)', (a) => f(sum(nbAll(a).map((n: Run) => n.kcalIn)) / sum(nbAll(a).map((n: Run) => n.kcalOut)), 2));
row('mothers delivered; alive at day 26', (a) => `${sum(runs[a].map((r: Run) => r.delivered))}; ${sum(runs[a].map((r: Run) => r.momAlive))}`);
row('script: mothers put back; newborns lifted', (a) => `${sum(runs[a].map((r: Run) => r.script.moved))}; ${sum(runs[a].map((r: Run) => r.script.lifted))}`);
row('water (added after the first results): kg of water given mothers', (a) => (a === 'water' ? f(sum(runs[a].map((r: Run) => r.script.watered ?? 0)), 0) : '–'));
row('feed: kg got of kg asked; ticks the breast had less than asked', (a) => {
  const g = sum(runs[a].map((r: Run) => r.feed.got));
  const k = sum(runs[a].map((r: Run) => r.feed.asked));
  const t = sum(runs[a].map((r: Run) => r.feed.ticksAsked));
  return k > 0 ? `${f(g, 0)} of ${f(k, 0)}; ${pc(sum(runs[a].map((r: Run) => r.feed.ticksEmpty)) / t)}` : '–';
});
p();
p('Arm **water** was added after the first pooled results (not preregistered): as feed, with each mother\'s body water topped up to full at every tick\'s end.');
p();
const CAUSES = ['dehydration', 'hypothermia', 'starvation', 'blows', 'animal', 'hyperthermia', 'shock', 'infection', 'poisoning', 'unknown'];
p('Deaths before 24 days, by cause (exact, read at the death door):');
p();
p('| cause | ' + ARMS.join(' | ') + ' |');
p('|---|' + ARMS.map(() => '---').join('|') + '|');
for (const c of CAUSES) {
  const counts = ARMS.map((a) => nbAll(a).filter((n: Run) => !n.lived && n.cause === c).length);
  if (sum(counts) > 0) p(`| ${c} | ${counts.join(' | ')} |`);
}
p();

// By whether the mother lived through the newborn's 24 days (added after the first results).
p('By whether its mother lived through its 24 days (added after the first pooled results):');
p();
p('| | ' + ARMS.join(' | ') + ' |');
p('|---|' + ARMS.map(() => '---').join('|') + '|');
const momLived = (a: string) => {
  const m = new Map<number, Run>();
  for (const r of runs[a]) for (const x of r.motherFates ?? []) m.set(x.id, x);
  return (n: Run) => {
    const x = m.get(n.mother);
    return x !== undefined && (x.diedAt < 0 || x.diedAt - n.born >= 24 * runs[a][0].perDay);
  };
};
row('mother lived: newborns; alive at 24 days', (a) => {
  const ml = momLived(a);
  const xs = nbAll(a).filter(ml);
  return `${xs.length}; ${xs.filter((n: Run) => n.lived).length}`;
});
row('mother lived: deaths by cause', (a) => {
  const ml = momLived(a);
  const c = new Map<string, number>();
  for (const n of nbAll(a).filter((n: Run) => ml(n) && !n.lived)) c.set(n.cause, (c.get(n.cause) ?? 0) + 1);
  return [...c].sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', ');
});
row('mother died first: newborns; alive at 24 days', (a) => {
  const ml = momLived(a);
  const xs = nbAll(a).filter((n: Run) => !ml(n));
  return `${xs.length}; ${xs.filter((n: Run) => n.lived).length}`;
});
p();

// 2. The budget by day of life.
p('## 2. A newborn\'s first days as a budget');
p();
const DL = 12;
for (const a of ARMS) {
  if (!runs[a].length) continue;
  const by = new Float64Array(24 * DL);
  for (const r of runs[a]) for (let i = 0; i < 24 * DL; i++) by[i] += r.byDay[i];
  p(`**${a}** (per newborn-day alive; milk = kcal in ÷ ${MILK_KCAL}; basal at its mass and body age)`);
  p();
  p('| day of life | newborns alive | milk kg | kcal in | kcal out | basal kcal | water in kg | water out kg | alone | mother ≤0.4 m | carried | core °C | shivering | mother alive |');
  p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const d of [0, 1, 2, 3, 4, 5, 6, 8, 10, 13, 16, 20, 23]) {
    const o = d * DL;
    const t = by[o];
    if (t === 0) continue;
    const perDay = runs[a][0].perDay;
    const k = perDay / t; // per newborn-day
    p(`| ${d} | ${f(t / perDay, 1)} | ${f((by[o + 1] * k) / MILK_KCAL, 3)} | ${f(by[o + 1] * k, 0)} | ${f(by[o + 2] * k, 0)} | ${f(by[o + 10] * k, 0)} | ${f(by[o + 3] * k, 3)} | ${f(by[o + 4] * k, 3)} | ${pc(by[o + 5] / t)} | ${pc(by[o + 6] / t)} | ${pc(by[o + 7] / t)} | ${f(by[o + 8] / t, 1)} | ${pc(by[o + 9] / t)} | ${pc(by[o + 11] / t)} |`);
  }
  p();
}

// Deaths: the state at death.
p('### At death, by cause (pooled over arms shown)');
p();
for (const a of ARMS) {
  const dead = nbAll(a).filter((n: Run) => !n.lived);
  if (!dead.length) continue;
  p(`**${a}**`);
  p();
  p('| cause | n | days lived, median | milk a day, kg (median) | water in ÷ out | water deficit share of mass (median) | fat at death kg (median; at birth) | core °C (median) | alone | at night (18–6 h) | carried | mother ≤0.4 m |');
  p('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const c of CAUSES) {
    const xs = dead.filter((n: Run) => n.cause === c);
    if (!xs.length) continue;
    p(`| ${c} | ${xs.length} | ${f(median(xs.map((n: Run) => n.days)), 1)} | ${f(median(xs.filter((n: Run) => n.days > 0.25).map(milkDay)), 3)} | ${f(sum(xs.map((n: Run) => n.waterIn)) / sum(xs.map((n: Run) => n.waterOut)), 2)} | ${f(median(xs.map((n: Run) => n.deficitShare)), 3)} | ${f(median(xs.map((n: Run) => n.fatKg)), 2)}; ${f(median(xs.map((n: Run) => n.fatKg0)), 2)} | ${f(median(xs.map((n: Run) => n.coreC)), 1)} | ${pc(mean(xs.map((n: Run) => n.alone)))} | ${pc(mean(xs.map((n: Run) => (n.hour >= 18 || n.hour < 6 ? 1 : 0))))} | ${pc(mean(xs.map((n: Run) => n.carried)))} | ${pc(mean(xs.map((n: Run) => n.near)))} |`);
  }
  p();
}
const born = nbAll(ARMS[0]);
p(`At birth (${ARMS[0]}): mass ${f(median(born.map((n: Run) => n.massKg0)), 2)} kg median (${range(born.map((n: Run) => n.massKg0))}), fat ${f(median(born.map((n: Run) => n.fatKg0)), 2)} kg, basal ${f(median(born.map((n: Run) => n.basal0)), 0)} kcal a day; born at night (18–6 h) ${pc(mean(born.map((n: Run) => (n.bornHour >= 18 || n.bornHour < 6 ? 1 : 0))))}.`);
p();

// 3. Choices.
const r0 = runs[ARMS[0]][0];
if (r0) {
  const { K, KL, CAT, TERMS, STATES, BANDS } = r0;
  const NCAT = CAT.length;
  const NT = TERMS.length;
  const cellsOf = (a: string) => {
    const c = new Float64Array(r0.cells.length);
    for (const r of runs[a]) for (let i = 0; i < c.length; i++) c[i] += r.cells[i];
    return c;
  };
  const cellAt = (c: Float64Array, role: number, st: number, band: number) => ((role * STATES.length + st) * BANDS.length + band) * KL;
  const merge = (c: Float64Array, role: number, sts: number[], bands: number[]) => {
    const m = new Float64Array(KL);
    for (const st of sts) for (const b of bands) {
      const o = cellAt(c, role, st, b);
      for (let i = 0; i < KL; i++) m[i] += c[o + i];
    }
    return m;
  };
  const top = (m: Float64Array, base: number, n: number, k = 6) =>
    [...Array(n).keys()]
      .map((i) => [CAT[i], m[base + i]] as [string, number])
      .filter(([, v]) => v > 0)
      .sort((x, y) => y[1] - x[1])
      .slice(0, k)
      .map(([c, v]) => `${c} ${pc(v / m[K.dec])}`)
      .join(', ');
  const termLine = (m: Float64Array, a: number, b: number | null, k = 6) => {
    const xs = [...Array(NT).keys()].map((t) => [TERMS[t], (m[a + t] - (b === null ? 0 : m[b + t])) / (m[K.kinOffered] || 1)] as [string, number]);
    return xs
      .filter(([, v]) => Math.abs(v) > 0.0005)
      .sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))
      .slice(0, k)
      .map(([t, v]) => `${t} ${v >= 0 ? '+' : ''}${f(v, 3)}`)
      .join(', ');
  };
  for (const a of ['A', 'carry'].filter((x) => runs[x])) {
    if (!runs[a].length) continue;
    const c = cellsOf(a);
    p(`## 3. Choices, arm ${a}`);
    p();
    for (const role of [0, 1]) {
      const who = role === 0 ? 'Mothers (choices while her newborn lives, under 24 days)' : 'Newborns';
      p(`**${who}.** "kin" is the other of the pair; caring acts are approach, lift (pick up), touch, follow or attend on it and, for a newborn, suckling at her.`);
      p();
      p('| where the other is | band | decisions | separation > 0 | separation drive mean | hunger or thirst > 0.5 | a caring act a candidate | lift a candidate | caring act won | of those offered: won | caring act best-valued | best but lost to chance | needy: offered, won | predicted separation change of the best caring act | what won (share of decisions) |');
      p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
      for (let st = 0; st < STATES.length; st++) {
        for (const bands of [[0], [1], [2], [0, 1, 2]]) {
          const m = merge(c, role, [st], bands);
          if (m[K.dec] === 0) continue;
          const bl = bands.length > 1 ? 'all' : BANDS[bands[0]];
          p(`| ${STATES[st]} | ${bl} | ${m[K.dec]} | ${pc(m[K.sepPos] / m[K.dec])} | ${f(m[K.drives + 7] / m[K.dec], 3)} | ${pc(m[K.needy] / m[K.dec])} | ${pc(m[K.kinOffered] / m[K.dec])} | ${pc(m[K.liftOffered] / m[K.dec], 1)} | ${pc(m[K.kinWon] / m[K.dec])} | ${pc(m[K.kinWon] / m[K.kinOffered])} | ${pc(m[K.kinBest] / m[K.kinOffered])} | ${pc(m[K.kinBestLost] / m[K.kinOffered])} | ${pc(m[K.needyKin] / m[K.needy])}, ${pc(m[K.needyKinWon] / m[K.needyKin])} | ${f(m[K.kinSepPred] / m[K.kinOffered], 3)} | ${top(m, K.winCat, NCAT)} |`);
        }
      }
      p();
      p('Value terms, mean over decisions where a caring act was a candidate: winner minus the best caring act (positive: the winner predicted more of that), and the best caring act\'s own terms.');
      p();
      p('| where the other is | decisions with a caring candidate | winner − best caring act | best caring act |');
      p('|---|---|---|---|');
      for (let st = 0; st < STATES.length; st++) {
        const m = merge(c, role, [st], [0, 1, 2]);
        if (!(m[K.kinOffered] > 0)) continue;
        p(`| ${STATES[st]} | ${m[K.kinOffered]} | ${termLine(m, K.winTermsK, K.kinTerms)} | ${termLine(m, K.kinTerms, null)} |`);
      }
      p();
    }
    // Mothers' hours.
    const mt = new Float64Array(2 * NCAT);
    for (const r of runs[a]) for (let i = 0; i < mt.length; i++) mt[i] += r.momTicks[i];
    for (const [k, name] of [[1, 'away (more than 0.4 m, not carrying it)'], [0, 'near or carrying it']] as [number, string][]) {
      const tot = sum([...mt.slice(k * NCAT, (k + 1) * NCAT)]);
      const parts = [...Array(NCAT).keys()].map((i) => [CAT[i], mt[k * NCAT + i]] as [string, number]).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, 9);
      p(`Mothers' time ${name}: ${f(tot / runs[a][0].perDay, 0)} mother-days; at ${parts.map(([c, v]) => `${c} ${pc(v / tot)}`).join(', ')}.`);
      p();
    }
  }
}
// 4. Added after the first pooled results (not preregistered): who strikes newborns, acts on the other that won, mothers' fates.
const ACT_NAMES = ['none', 'consume', 'approach', 'avoid', 'explore', 'rest', 'sleep', 'pick up', 'drop', 'strike', 'manipulate', 'give', 'take', 'touch', 'follow', 'attend', 'mate'];
p('## 4. Blows, acts on the other, and mothers (added after the first pooled results; not preregistered)');
p();
p('| | ' + ARMS.join(' | ') + ' |');
p('|---|' + ARMS.map(() => '---').join('|') + '|');
const st = (a: string, i: number) => sum(runs[a].map((r: Run) => (r.strikes ? r.strikes[i] : 0)));
row('strikes begun on a living newborn under 24 days: by its mother (while carried)', (a) => `${st(a, 0)} (${st(a, 1)})`);
row('by another (while carried)', (a) => `${st(a, 2)} (${st(a, 3)})`);
row('by itself', (a) => `${st(a, 4)}`);
const ka = (a: string, role: number) => {
  const t = new Float64Array(32);
  for (const r of runs[a]) if (r.kinActs) for (let i = 0; i < 32; i++) t[i] += r.kinActs[role * 32 + i];
  return [...t.keys()].filter((i) => t[i] > 0).sort((x, y) => t[y] - t[x]).map((i) => `${ACT_NAMES[i]} ${t[i]}`).join(', ');
};
row("mothers' winning acts on her newborn, by kind", (a) => ka(a, 0));
row("newborns' winning acts on its mother, by kind", (a) => ka(a, 1));
const fates = (a: string) => runs[a].flatMap((r: Run) => r.motherFates ?? []);
row('mothers who died after delivering (of delivered)', (a) => `${fates(a).filter((m: Run) => m.diedAt >= 0 && m.deliveredAt >= 0).length} of ${fates(a).filter((m: Run) => m.deliveredAt >= 0).length}`);
row('their causes', (a) => {
  const c = new Map<string, number>();
  for (const m of fates(a)) if (m.diedAt >= 0 && m.deliveredAt >= 0) c.set(m.cause, (c.get(m.cause) ?? 0) + 1);
  return [...c].sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', ');
});
row('days after delivery, median', (a) => f(median(fates(a).filter((m: Run) => m.diedAt >= 0 && m.deliveredAt >= 0).map((m: Run) => (m.diedAt - m.deliveredAt) / runs[a][0].perDay)), 1));
p();
p("Mothers' energy and water a day since delivering (per mother-day alive): kcal in, kcal out, water in kg, water out kg.");
p();
p('| days since delivery | ' + ARMS.join(' | ') + ' |');
p('|---|' + ARMS.map(() => '---').join('|') + '|');
for (const [d0, d1] of [[0, 1], [1, 3], [3, 5], [5, 8], [8, 14], [14, 24]]) {
  p(`| ${d0}–${d1 - 1} | ${ARMS.map((a) => {
    const t = [0, 0, 0, 0, 0];
    for (const r of runs[a]) if (r.momByDay) for (let d = d0; d < d1; d++) for (let i = 0; i < 5; i++) t[i] += r.momByDay[d * 5 + i];
    const k = runs[a][0].perDay / (t[0] || 1);
    return `${f(t[1] * k, 0)}, ${f(t[2] * k, 0)}, ${f(t[3] * k, 2)}, ${f(t[4] * k, 2)}`;
  }).join(' | ')} |`);
}
p();
p('Checks: every watched choice recomputed exactly (weights and the act begun), by arm: ' + ARMS.map((a) => `${a} ${sum(runs[a].map((r: Run) => r.check.decisions))} choices`).join(', ') + '.');
writeFileSync('experiments/P4-infant-cover/logs/analysis.md', L.join('\n') + '\n');
console.log(L.join('\n'));
