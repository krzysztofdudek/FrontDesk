// Runs the tests of `node --test`, the longest first, on as many cores as they are worth, and says where the time went.
//   node test/run.mjs                 before every commit: nothing real
//   node test/run.mjs <test file>…    while you build: these files, a contract on its real side too
//   node test/run.mjs --all           once for a batch of finished changes: also the real side of every contract, the
//                                     shipped program, the types, and the law over every file
//   … --jobs <n>                      on fewer cores, when others need the machine
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lostIn } from './places.mjs';

// Fit these to the project. Only the person who owns it raises the two limits.
/** The tests in memory, the contracts, and those that need something real. */
const FILES = { memory: 'test/behaviour/**/*.test.ts', contracts: 'test/contracts/**/*.test.ts', whole: 'test/{outside,browser}/**/*.test.ts' };
/** The processor time the run before a commit may take, about three times what it takes today. Not the clock on the wall: a busy machine stretches that. */
const BUDGET_MS = 6000;
/** How many programs the tests of a run may start. Processor time does not see what those do, and their number is the same on every machine. */
const PROGRAMS_MOST = { commit: 0, all: 0 };

/** Far from UTC, so that a day or an hour taken from the zone of the machine shows, whatever that zone is. */
const ZONE = 'Pacific/Auckland';
/** One test that takes longer hangs. The tests themselves hold no deadlines. */
const TEST_HANGS_MS = 20_000;
const RUN_HANGS_MS = 300_000;
/** With nothing real behind them the tests of a file have nothing to wait for. When they stand still this long together, something waits for time, also when the pause is in the code they run. A test that starts a program may wait for its work, so it is named and not judged. */
const WAITS_FROM_MS = 200;
/** A shorter run says nothing about an idle machine: it is mostly the start of the processes. */
const IDLE_COUNTS_FROM_MS = 10_000;
/** Starting a process costs too, so work shorter than this gets none of its own. */
const WORTH_A_PROCESS_MS = 400;

const root = fileURLToPath(new URL('../', import.meta.url));
const given = process.argv.slice(2);
const at = given.indexOf('--jobs');
const jobs = (at >= 0 && Number(given[at + 1])) || availableParallelism();
const only = given.filter((one, index) => !one.startsWith('--') && (at < 0 || index !== at + 1));
const all = given.includes('--all');
const quick = !all && !only.length;
const TIMES = join(tmpdir(), `test-times-${createHash('sha256').update(root).digest('hex').slice(0, 12)}.json`);
const known = (() => { try { return JSON.parse(readFileSync(TIMES, 'utf8')); } catch { return {}; } })();
const found = (pattern) => globSync(pattern, { cwd: root }).filter((file) => !only.length || only.includes(file)).sort();
const [memory, contracts, whole] = [FILES.memory, FILES.contracts, FILES.whole].map(found);
/** The contracts are the only tests that a run leaves out by name, so they run apart from the others. */
const groups = [
  { files: contracts, args: quick ? ['--test-skip-pattern=/^real /'] : [] },
  { files: [...memory, ...quick ? [] : whole], args: [] },
];

/** Shares the files of a group out by the time they took last, so that every process ends at about the same moment. */
function shares({ files, args }) {
  const total = files.reduce((sum, file) => sum + (known[file] ?? Infinity), 0);
  const count = Math.max(1, Math.min(jobs, files.length, Math.ceil(total / WORTH_A_PROCESS_MS)));
  const time = (file) => known[file] ?? WORTH_A_PROCESS_MS;
  const out = Array.from({ length: count }, () => ({ ms: 0, files: [], args }));
  for (const file of files.toSorted((a, b) => time(b) - time(a))) {
    const least = out.reduce((one, other) => other.ms < one.ms ? other : one);
    least.files.push(file);
    least.ms += time(file);
  }
  return out.filter((share) => share.files.length);
}

const running = new Set();
process.on('exit', () => { for (const child of running) child.kill('SIGKILL'); });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

function runShare(share) {
  const child = spawn(process.execPath, ['--test', '--test-isolation=none', '--test-force-exit', `--test-timeout=${TEST_HANGS_MS}`, `--test-reporter=${new URL('reporter.mjs', import.meta.url)}`, ...share.args, ...share.files], { cwd: root, env: { ...process.env, TZ: ZONE }, stdio: ['ignore', 'pipe', 'pipe'], timeout: RUN_HANGS_MS, killSignal: 'SIGKILL' });
  running.add(child);
  let [out, bad] = ['', ''];
  child.stdout.setEncoding('utf8').on('data', (part) => { out += part; });
  child.stderr.setEncoding('utf8').on('data', (part) => { bad += part; });
  return new Promise((resolve) => { child.once('close', (code, signal) => {
    running.delete(child);
    const lines = out.split('\n').flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
    resolve({ files: share.files, code: code ?? signal, bad, tests: lines.filter((line) => 'name' in line), ...lines.find((line) => 'busy' in line) ?? { busy: 0, programs: 0, left: [] } });
  }); });
}

/** What judges the code without running it, beside the tests: a program, and what it said when it was not content. */
const judged = (what, command, args, env = {}) => new Promise((resolve) => {
  const child = spawn(command, args, { cwd: root, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], timeout: RUN_HANGS_MS });
  running.add(child);
  let said = '';
  for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', (part) => { said += part; });
  child.once('error', (error) => { running.delete(child); resolve({ what, ok: false, unasked: `${command} did not start: ${error.message}` }); });
  child.once('close', (code) => { running.delete(child); resolve({ what, ok: code === 0, said, ...(code === 0 || code === 1 ? {} : { unasked: `${command} ended with ${code}\n${said}` }) }); });
});
/** Lawcheck asks git which files there are. In the container git finds no repository when this folder is a working copy of one that lies outside; a new and empty one beside it names every file of the folder. */
async function judgedByTheLaw() {
  const what = 'the law';
  const git = (args, env = {}) => spawnSync('git', args, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env } });
  if (git(['rev-parse', '--is-inside-work-tree']).status === 0) return judged(what, 'lawcheck', LAW);
  const beside = mkdtempSync(join(tmpdir(), 'law-'));
  try {
    const env = { GIT_DIR: beside, GIT_WORK_TREE: root, LAWCHECK_BASE: '' };
    const made = git(['init', '-q'], env);
    return made.status === 0 ? await judged(what, 'lawcheck', LAW, env) : { what, ok: false, unasked: `git gives no list of the files: ${made.error?.message ?? made.stderr}` };
  } finally { rmSync(beside, { recursive: true, force: true }); }
}
const LAW = ['check', '--full', '--strict'];
const judges = all && !only.length ? [judgedByTheLaw(), judged('the types', process.execPath, ['node_modules/typescript/bin/tsc'])] : [];

const began = performance.now();
const waiting = groups.flatMap(shares).toSorted((a, b) => b.ms - a.ms);
const done = [];
await Promise.all(Array.from({ length: Math.min(jobs, waiting.length) }, async () => { for (let share = waiting.shift(); share; share = waiting.shift()) done.push(await runShare(share)); }));
const wall = performance.now() - began;
const unhappy = (await Promise.all(judges)).filter(({ ok }) => !ok);

const seconds = (ms) => `${(ms / 1000).toFixed(2)} s`;
/** Node names no file for a test file that does not load. */
const relative = (file = 'a file that does not load') => file.replace(root, '');
const told = done.flatMap((share) => share.tests).map((one) => ({ ...one, file: relative(one.file) }));
const tests = told.filter((one) => !one.skipped && !one.group);
const skipped = told.filter((one) => one.skipped);
const failed = tests.filter((one) => !one.ok);
const broken = done.filter((share) => share.code !== 0 && share.tests.every((one) => one.ok || one.skipped));
const sum = (of) => done.reduce((so, share) => so + share[of], 0);
const [busy, programs] = [sum('busy'), sum('programs')];

/** The name of a test in a contract starts with its side and its port: `real store: …`. That is all this run knows of what was real, beside the programs it counts. */
const sideOf = ({ name, file }) => contracts.includes(file) ? /^(simulated|real) (.+?):/.exec(name) : null;
const real = [...new Set(tests.map(sideOf).filter((one) => one && one[1] !== 'simulated').map(([, , port]) => port))].sort();
if (programs) real.push(`${programs} programs the tests started`);

const [perFile, perPart, still] = [{}, {}, {}];
for (const one of told.filter(({ top, skipped: left }) => top && !left)) {
  perFile[one.file] = (perFile[one.file] ?? 0) + one.ms;
  if (!one.programs && (memory.includes(one.file) || sideOf(one)?.[1] === 'simulated')) (still[one.file] ??= []).push(one);
}
for (const [file, ms] of Object.entries(perFile)) { const part = file.split('/')[1]; perPart[part] = (perPart[part] ?? 0) + ms; }
try { writeFileSync(TIMES, JSON.stringify({ ...known, ...perFile })); } catch (error) { console.log(`the times are not kept for the next run: ${error.message}`); }

console.log(`Real: ${real.join(', ') || 'nothing'}.`);
for (const one of failed) console.log(`FAILED ${one.name}\n  ${one.file}\n  ${one.why ?? ''}`);
for (const { code, files, bad } of broken) console.log(`FAILED to run ${files.join(', ')}: ended with ${code}\n${bad}`);
for (const { what, said, unasked } of unhappy) console.log(unasked ? `NOT CHECKED ${what}: ${unasked}` : `FAILED ${what}\n${said}`);
for (const one of skipped) console.log(`SKIPPED ${one.name}\n  ${one.file}`);
console.log(`${tests.length} tests, ${failed.length} failed, ${skipped.length} skipped, ${seconds(wall)}, ${seconds(busy)} of processor time${programs ? ' without the programs they started' : ''}, ${done.length} processes`);
console.log(`parts: ${Object.entries(perPart).map(([part, ms]) => `${part} ${seconds(ms)}`).join(', ')}`);
const most = (of) => told.filter((one) => one.top && one[of]).toSorted((a, b) => b[of] - a[of]).slice(0, 3);
console.log(`longest: ${most('ms').map(({ name, ms }) => `${seconds(ms)} ${name}`).join(' · ')}`);
const stood = most('stood').filter((one) => one.stood >= WAITS_FROM_MS);
if (stood.length) console.log(`stood still, for time or for a program: ${stood.map(({ name, stood: ms }) => `${seconds(ms)} ${name}`).join(' · ')}`);
// Other programs on this machine and the ones a test starts look like idle time too, so it says where to look and fails nothing.
if (wall > IDLE_COUNTS_FROM_MS) console.log(`idle: ${Math.round(Math.max(0, 1 - busy / (wall * Math.min(jobs, done.length))) * 100)}% of the ${Math.min(jobs, done.length)} places it took`);

const files = groups.flatMap((group) => group.files);
const list = new URL('planted-faults.mjs', import.meta.url);
/** In a copy that holds a planted fault, test/planted.mjs sets PLANTED. */
const planted = existsSync(list) && !process.env.PLANTED ? Object.values(await import(list)).flat() : [];
const programsMost = PROGRAMS_MOST[quick ? 'commit' : 'all'];
const faults = [
  tests.length === 0 && 'no test ran',
  ...only.filter((file) => !files.includes(file)).map((file) => `this run holds no ${file}`),
  ...files.filter((file) => /\.only\(|\bonly:\s*true/.test(readFileSync(join(root, file), 'utf8'))).map((file) => `${file} holds an "only", and it keeps the tests beside it from running`),
  ...tests.filter((one) => contracts.includes(one.file) && !sideOf(one)).map(({ name, file }) => `"${name}" in ${file} has to start with its side and its port, such as "real store: "`),
  quick && busy > BUDGET_MS && `the tests took ${seconds(busy)} of processor time and may take ${seconds(BUDGET_MS)}; make the longest faster`,
  programs > programsMost && `the tests started ${programs} programs and may start ${programsMost}; run the code inside the test`,
  ...Object.entries(still).map(([file, some]) => ({ file, ms: some.reduce((so, one) => so + one.stood, 0), longest: some.toSorted((a, b) => b.stood - a.stood)[0].name })).filter(({ ms }) => ms >= WAITS_FROM_MS)
    .map(({ file, ms, longest }) => `the tests of ${file} stood still for ${seconds(ms)}, "${longest}" the longest; a limit or a pause in the code they run is handed in, like the clock`),
  ...done.flatMap(({ left, files: those }) => left.map((one) => `a program was left running by ${those.join(', ')}: ${one}`)),
  ...planted.map((fault) => [fault.what, lostIn(root, fault)]).filter(([, lost]) => lost).map(([what, lost]) => `the planted fault "${what}" plants nothing: ${lost}`),
].filter(Boolean);
for (const fault of faults) console.log(`FAULT ${fault}`);
process.exitCode = failed.length || broken.length || unhappy.length || faults.length ? 1 : 0;
