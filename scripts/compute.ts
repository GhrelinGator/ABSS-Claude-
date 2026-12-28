// Run many commands of an experiment on GitHub's machines instead of here (docs/DECISIONS.md D-140), with
// .github/workflows/compute.yml. For a public repository they are free: here up to 16 at once, four cores each.
//
//   node scripts/compute.ts send <name> <spec.json>    push HEAD with the spec as branch compute/<name>: the runs start
//   node scripts/compute.ts fetch <name> [minutes]     wait for what that commit wrote, on branch results/<name>, and put it in place
//
// The spec: { "commands": ["experiments/x/run.ts 11 A", …],   each run with node, from the repository's root
//             "keep": ["experiments/x/out"],                  folders (or files) to bring back
//             "perMachine": 8, "atOnce": 4, "minutes": 60 }   commands to a machine, how many side by side, its time limit
//
// What runs is the commit that was sent, so commit first. The sim gives the same bits on every machine (D-013), so a run
// there is a run here. Both branches stay (a session's workspace may not delete branches) and the next run of that name
// writes over them, so use a few names again and again. Only the project's own experiments and tests: GitHub's terms ask that, and it is the owner's
// account. On GitHub, the workflow calls `plan` and `run <machine>`.

import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

interface Spec {
  commands: string[];
  keep: string[];
  perMachine?: number;
  atOnce?: number;
  minutes?: number;
}
const OUT = 'compute-out';
const [mode, name, extra] = process.argv.slice(2);
const git = (args: string[], input?: string, env: Record<string, string> = {}) =>
  execFileSync('git', args, { input, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).trim();

function read(file: string): Required<Spec> {
  const s = JSON.parse(readFileSync(file, 'utf8')) as Spec;
  if (!Array.isArray(s.commands) || s.commands.length === 0 || !Array.isArray(s.keep)) throw new Error(`${file} needs "commands" and "keep".`);
  for (const c of s.commands) if (!/^(experiments|bench|tests|scripts)\/[\w./-]+\.ts( [\w.,:=+-]+)*$/.test(c) || c.includes('..')) throw new Error(`Not a command of this project: ${c}`);
  for (const k of s.keep) if (!/^experiments\/[\w./-]+$/.test(k) || k.includes('..')) throw new Error(`Not a folder of an experiment: ${k}`);
  const spec = { perMachine: 8, atOnce: 4, minutes: 60, ...s };
  if (Math.ceil(spec.commands.length / spec.perMachine) > 256) throw new Error('More than 256 machines: raise "perMachine".');
  return spec;
}

if (mode === 'plan') {
  const s = read('compute.json');
  console.log(`machines=${JSON.stringify(Array.from({ length: Math.ceil(s.commands.length / s.perMachine) }, (_, i) => i))}`);
  console.log(`minutes=${s.minutes}`);
} else if (mode === 'run') {
  const s = read('compute.json');
  const machine = Number(name);
  const mine = s.commands.map((command, i) => ({ command, i })).slice(machine * s.perMachine, (machine + 1) * s.perMachine);
  const logs = join(OUT, 'logs');
  mkdirSync(logs, { recursive: true });
  let next = 0;
  let failed = 0;
  const one = async (): Promise<void> => {
    while (next < mine.length) {
      const { command, i } = mine[next++];
      const began = Date.now();
      const log = openSync(join(logs, `${String(i).padStart(4, '0')}.log`), 'w');
      const code = await new Promise<number>((done) => {
        spawn(process.execPath, ['--no-warnings', ...command.split(' ')], { stdio: ['ignore', log, log] }).on('close', (c) => done(c ?? 1));
      });
      if (code !== 0) failed++;
      console.log(`${code === 0 ? 'ok    ' : 'FAILED'} ${((Date.now() - began) / 1000).toFixed(0)} s  ${command}`);
    }
  };
  await Promise.all(Array.from({ length: s.atOnce }, one));
  for (const k of s.keep) if (existsSync(k)) cpSync(k, join(OUT, 'files', k), { recursive: true });
  if (failed > 0) process.exitCode = 1;
} else if (mode === 'send') {
  const spec = read(extra);
  // HEAD's tree with the spec added as compute.json, without touching the working copy or its index.
  const index = join(git(['rev-parse', '--absolute-git-dir']), 'compute-index');
  const own = { GIT_INDEX_FILE: index };
  git(['read-tree', 'HEAD'], undefined, own);
  const blob = git(['hash-object', '-w', '--stdin'], JSON.stringify(spec, null, 1));
  git(['update-index', '--add', '--cacheinfo', `100644,${blob},compute.json`], undefined, own);
  const commit = git(['commit-tree', git(['write-tree'], undefined, own), '-p', 'HEAD', '-m', `compute ${name}: ${spec.commands.length} commands`]);
  git(['push', '--force', 'origin', `${commit}:refs/heads/compute/${name}`]);
  console.log(`sent ${spec.commands.length} commands to ${Math.ceil(spec.commands.length / spec.perMachine)} machines as compute/${name}`);
} else if (mode === 'fetch') {
  const until = Date.now() + Number(extra ?? 9) * 60_000;
  const ref = `refs/heads/results/${name}`;
  const sent = git(['ls-remote', 'origin', `refs/heads/compute/${name}`]).split('\t')[0];
  if (sent === '') throw new Error(`Nothing was sent as compute/${name}.`);
  // What is there may be an earlier run's: its message names the commit it ran.
  const there = (): boolean => {
    if (git(['ls-remote', 'origin', ref]) === '') return false;
    git(['fetch', '-q', 'origin', ref]);
    return git(['log', '-1', '--format=%s', 'FETCH_HEAD']).endsWith(` at ${sent}`);
  };
  while (!there()) {
    if (Date.now() > until) {
      console.log('not there yet');
      process.exit(2);
    }
    await new Promise((r) => setTimeout(r, 15_000));
  }
  const files = git(['ls-tree', '-r', '--name-only', 'FETCH_HEAD']).split('\n').filter((f) => f !== '');
  const logs: string[] = [];
  let placed = 0;
  for (const f of files) {
    const bytes = execFileSync('git', ['show', `FETCH_HEAD:${f}`], { maxBuffer: 1 << 30 });
    if (f.startsWith(`${OUT}/logs/`)) logs.push(bytes.toString('utf8'));
    else if (f.startsWith(`${OUT}/files/experiments/`)) {
      const to = f.slice(`${OUT}/files/`.length);
      mkdirSync(dirname(to), { recursive: true });
      writeFileSync(to, bytes);
      placed++;
    }
  }
  writeFileSync(`/tmp/compute-${name.replaceAll('/', '-')}.log`, logs.join(''));
  console.log(`${placed} files in place, ${logs.length} commands' output in /tmp/compute-${name.replaceAll('/', '-')}.log`);
} else {
  console.error('Usage: node scripts/compute.ts send <name> <spec.json> | fetch <name> [minutes]');
  process.exitCode = 1;
}
