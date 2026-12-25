// 4.4l: a mother's decisions while her living newborn is away (more than 0.4 m off and not carried by her), from
// newborns.ts's instrument cells: how often the newborn is among her candidates from sight (4.4i's states) and from
// memory (`kinRecalled`, its spot, §5.18.2), and how often each wins; the same for newborns' decisions about their mothers.
//
//   node experiments/P4-last-seen/recalled.ts [dir=experiments/P4-last-seen/out-newborns]

import { existsSync, readFileSync } from 'node:fs';

const dir = process.argv[2] ?? 'experiments/P4-last-seen/out-newborns';
const SEEDS = [11, 12, 13, 14, 15, 16, 17, 18];
const lines: string[] = [];
const p = (s = '') => lines.push(s);
const pc = (x: number) => (Number.isFinite(x) ? `${(100 * x).toFixed(1)}%` : '—');
p('# 4.4l: the other of the pair offered from memory (newborns, arm A against A0)');
p();
p('Read by `recalled.ts` from `newborns.ts`\'s cells. "Away": the newborn more than 0.4 m from its mother and not in her arms, both alive, the newborn under 24 days. From sight: an act on the other offered because the look names it (4.4i\'s "awaySeen"). From memory: approach at the spot where the other was last perceived (`kinRecalled`).');
p();
p('| role | arm | decisions away | other offered from sight | from memory | from memory, not from sight | a walk back won | of those offered from memory | a caring act from sight won |');
p('|---|---|---|---|---|---|---|---|---|');
for (const role of [0, 1]) {
  for (const arm of ['A', 'A0']) {
    const runs = SEEDS.map((s) => `${dir}/${arm}-${s}.json`).filter(existsSync).map((f) => JSON.parse(readFileSync(f, 'utf8')));
    if (runs.length === 0) continue;
    const { K, KL, CAT, STATES, BANDS } = runs[0];
    const rec = CAT.indexOf('kinRecalled');
    let dec = 0;
    let seen = 0;
    let offered = 0;
    let offeredUnseen = 0;
    let won = 0;
    let wonSeen = 0;
    for (const r of runs) {
      for (const st of [1, 2]) {
        for (let b = 0; b < BANDS.length; b++) {
          const o = ((role * STATES.length + st) * BANDS.length + b) * KL;
          dec += r.cells[o + K.dec];
          if (st === 1) seen += r.cells[o + K.dec];
          offered += r.cells[o + K.offered + rec];
          if (st === 2) offeredUnseen += r.cells[o + K.offered + rec];
          won += r.cells[o + K.winCat + rec];
          wonSeen += r.cells[o + K.kinWon];
        }
      }
    }
    p(`| ${role === 0 ? 'mother' : 'newborn'} | ${arm} | ${dec} | ${pc(seen / dec)} | ${pc(offered / dec)} | ${pc(offeredUnseen / (dec - seen))} | ${pc(won / dec)} | ${pc(won / offered)} | ${pc(wonSeen / dec)} |`);
  }
}
console.log(lines.join('\n'));
