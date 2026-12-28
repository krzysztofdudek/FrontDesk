// Plants one fault at a time in a copy of the project and says whether it was caught. The faults: planted-faults.mjs.
// Before the first one the project is tried as it is. A test file that is red there proves nothing, so the faults that name it
// are not judged, the rest are, and the run ends red all the same.
//   node test/planted.mjs [<part of a path>…]     against the tests each fault names; with parts of paths, only the faults
//                                                 planted there. Those of the law: node .lawcheck/faults/plant.mjs
//   … --touched <path>…                           while you build: only the faults planted in one of these files, or noticed by
//                                                 it. The container knows no git, so whoever asks hands them in:
//                                                 --touched $(git diff --name-only <commit>)
//   … --tests '<command>'                         against another way to run the tests: a faster
//                                                 suite must catch what the slow one caught. {files} in the command becomes the
//                                                 files a fault names. Any red counts here, so the suite has to be steady first
//   … --jobs <n>                                  in so many copies at once; half the cores when nothing is said
// It ends with 0 when every fault was caught, with 3 when it found a gap, and with 1 when it could not judge.
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APPLICATION } from './planted-faults.mjs';
import { filesOf, holding, lostIn } from './places.mjs';

/** A fault can make the code run for ever. It is cut after this many times the untouched run, and that counts as caught. The least is twice what test/run.mjs gives a single test here, so that the test that hangs is named before the cut. */
const CUT_AFTER = 5;
const CUT_LEAST_MS = 40_000;
/** Nothing says how long the untouched run takes. One that hangs, as where a browser is missing, keeps a whole computer waiting. */
const UNTOUCHED_MOST_MS = 5 * 60_000;

const root = fileURLToPath(new URL('../', import.meta.url));
const given = process.argv.slice(2);
const valueOf = (name) => { const at = given.indexOf(name); return at < 0 ? undefined : given.splice(at, 2)[1]; };
const other = valueOf('--tests');
const jobs = Number(valueOf('--jobs')) || Math.max(1, Math.floor(availableParallelism() / 2));
const isTouched = given.includes('--touched');
const where = given.filter((one) => !one.startsWith('--'));

const copies = [];
const running = new Set();
/** Ends what a run started, too. */
const end = (child) => { running.delete(child); try { process.kill(process.platform === 'win32' ? child.pid : -child.pid, 'SIGKILL'); } catch { /* it has ended */ } };
process.on('exit', () => { running.forEach(end); for (const copy of copies) rmSync(copy, { recursive: true, force: true }); });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

function run(command, args, cwd, { shell = false, limit } = {}) {
  const TMPDIR = join(cwd, '..', 'tmp');
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, shell, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PLANTED: 'yes', TMPDIR, TMP: TMPDIR, TEMP: TMPDIR } });
    running.add(child);
    let [out, bad, cut] = ['', '', false];
    const timer = limit && setTimeout(() => { cut = true; end(child); }, limit);
    child.stdout.setEncoding('utf8').on('data', (part) => { out += part; });
    child.stderr.setEncoding('utf8').on('data', (part) => { bad += part; });
    child.once('error', (error) => reject(error.code === 'ENOENT' ? new Error(`${command} is not installed`) : error));
    child.once('close', (code) => { clearTimeout(timer); end(child); resolve({ code, out, bad, cut }); });
  });
}

/** What git knows and does not ignore; every file, where git does not know the project. Installed packages are only linked. */
const listed = spawnSync('git', ['ls-files', '-coz', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).stdout?.split('\0').filter((path) => path && lstatSync(join(root, path), { throwIfNoEntry: false })) ?? [];
const FILES = listed.length ? listed : filesOf(root);
const PACKAGES = [...new Set(FILES.flatMap((path) => { const out = []; for (let up = dirname(path); ; up = dirname(up)) { out.push(join(up, 'node_modules')); if (up === '.') return out; } }))].filter((path) => existsSync(join(root, path)));

async function copy() {
  const place = mkdtempSync(join(tmpdir(), 'planted-'));
  copies.push(place);
  const folder = join(place, 'project');
  mkdirSync(join(place, 'tmp'));
  mkdirSync(folder);
  for (const path of FILES) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    if (lstatSync(join(root, path)).isSymbolicLink()) symlinkSync(readlinkSync(join(root, path)), join(folder, path));
    else copyFileSync(join(root, path), join(folder, path));
  }
  for (const path of PACKAGES) symlinkSync(join(root, path), join(folder, path));
  await run('git', ['init', '-q'], folder);
  return folder;
}

/** Plants a fault and gives what takes it out again. */
function plant(folder, { at, add, swap, drop, files = {}, rename, within }) {
  const before = new Map();
  const read = (path) => existsSync(join(folder, path)) ? readFileSync(join(folder, path), 'utf8') : undefined;
  const write = (path, text) => {
    if (!before.has(path)) before.set(path, read(path));
    if (text === undefined) return rmSync(join(folder, path), { force: true });
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  };
  const renamed = rename ? holding(folder, { rename, within }) : [];
  for (const [path, text] of Object.entries(files)) write(path, `${text}\n`);
  if (add) write(at, `${read(at) ?? ''}${add}\n`);
  if (swap) write(at, read(at).replace(swap[0], () => swap[1]));
  if (drop) write(at, undefined);
  for (const path of renamed) write(path, read(path).replace(new RegExp(`\\b${rename[0]}\\b`, 'g'), rename[1]));
  return () => { for (const [path, text] of before) write(path, text); };
}

/** The files that some fault names. As the project is, these have to be green, and no other proves anything here. */
const named = () => [...new Set(application.flatMap((one) => one.tests ?? []))];
/** What a run found, one text for each: it opens with FAILED or FAULT. */
const foundIn = (out) => out.split(/^(?=\S)/m).filter((part) => /^(FAILED|FAULT) /.test(part));
/** The number of started programs is counted over all files together, so it takes nothing away from what a single test says. */
const OF_THE_RUN = /^FAULT the tests started \d+ programs /;
/** Says why a fault cannot be judged after what the untouched project gave, or nothing. Where a finding names no file, nobody knows whom it concerns, and no fault is judged. */
function unjudged({ by, tests = [] }, calm) {
  if (calm.quiet) return undefined;
  const found = foundIn(calm.out).filter((part) => !OF_THE_RUN.test(part));
  const isNameless = (part) => !named().some((file) => part.includes(file));
  if (other || !by || calm.cut || foundIn(calm.out).length === 0 || found.some(isNameless)) return 'the project as it is is red, and nobody knows for which file';
  const red = tests.find((file) => found.some((part) => part.includes(file)));
  return red && `${red} is red on the project as it is`;
}
/** Caught by the net that was meant to: what the run found names it. */
async function testsOf(folder, fault, limit) {
  const { by, tests = [] } = fault ?? { tests: named() };
  const { code, out, bad, cut } = other ? await run(other.replace('{files}', tests.join(' ')), [], folder, { shell: true, limit }) : await run(process.execPath, ['test/run.mjs', '--all', ...tests], folder, { limit });
  const isNamed = Boolean(other) || foundIn(out).some((part) => part.includes(by));
  return { caught: cut || (code !== 0 && isNamed), quiet: code === 0, cut, out, said: `asked: ${tests.join(', ') || 'every test'}\n${out}${bad}` };
}

const began = performance.now();
const total = { caught: 0, gaps: 0, unjudged: 0 };
/** Tries the project as it is, then every fault, in a few copies that are mended after each. */
async function trial(title, faults, judge) {
  const [first, ...rest] = await Promise.all(Array.from({ length: Math.min(faults.length, jobs) }, copy));
  const began = performance.now();
  const calm = await judge(first, undefined, UNTOUCHED_MOST_MS);
  const limit = Math.max(CUT_LEAST_MS, CUT_AFTER * (performance.now() - began));
  const without = new Map(faults.map((fault) => [fault, unjudged(fault, calm)]).filter(([, why]) => why));
  const judged = faults.filter((fault) => !without.has(fault));
  total.unjudged += without.size;
  if (!calm.quiet) { total.unjudged ||= 1; console.log(`${title}: ${calm.cut ? `still running after ${UNTOUCHED_MOST_MS / 1000} s` : 'red'} on the project as it is, so ${judged.length ? `${without.size} of ${faults.length} planted faults cannot be judged` : 'no planted fault can prove anything'}\n${calm.said}`); }
  if (!judged.length) return;
  const waiting = [...judged];
  const answers = new Map();
  await Promise.all([first, ...rest].map(async (folder) => {
    for (let fault = waiting.shift(); fault; fault = waiting.shift()) {
      const lost = lostIn(folder, fault);
      if (lost) { answers.set(fault, { lost, said: `plants nothing: ${lost}` }); continue; }
      const mend = plant(folder, fault);
      answers.set(fault, await judge(folder, fault, limit));
      mend();
    }
  }));
  const right = (fault) => fault.by ? answers.get(fault).caught : answers.get(fault).quiet;
  const count = (some) => `${some.filter(right).length} of ${some.length}`;
  const clean = judged.filter(({ by }) => !by);
  for (const fault of judged) total[answers.get(fault).lost ? 'unjudged' : right(fault) ? 'caught' : 'gaps'] += 1;
  console.log(`${title}: ${count(judged.filter(({ by }) => by))} planted faults caught${clean.length ? `, ${count(clean)} clean cases left alone` : ''}${without.size ? `, ${without.size} not judged` : ''}`);
  for (const [fault, why] of without) console.log(`  NOT JUDGED ${fault.what}  (${why})`);
  for (const fault of judged) {
    const { cut, lost, said } = answers.get(fault);
    console.log(`  ${lost ? 'LOST  ' : right(fault) ? cut ? 'cut   ' : 'ok    ' : 'MISSED'} ${fault.what}${fault.by && !other ? `  (${fault.by})` : ''}${cut ? `  still running after ${Math.round(limit / 1000)} s` : ''}`);
    if (!right(fault)) console.log(said.split('\n').filter(Boolean).slice(0, 12).join('\n').replace(/^/gm, '         '));
  }
}

const here = (faults) => faults.filter(({ at = '', seen = '', tests = [], files = {}, within = [] }) => isTouched ? where.some((path) => [at, seen, ...tests, ...Object.keys(files)].includes(path) || within.some((top) => path.startsWith(top)))
  : !where.length || where.some((part) => `${at} ${seen}`.includes(part)));
const application = here(APPLICATION);
if (!application.length && !isTouched) { total.unjudged += 1; console.log(`no fault is planted in ${where.join(' or ') || 'this project'}`); }
if (application.length) await trial(other ? `The tests, run as ${other}` : 'The tests', application, testsOf);
if (total.gaps) console.log('A gap is what this run is for: give it a test or a rule. Do not take the fault away.');
console.log(`REPORT planted faults: ${total.caught} of ${application.length} caught, ${total.gaps} gaps${total.unjudged ? `, ${total.unjudged} NOT JUDGED` : ''}, ${((performance.now() - began) / 1000).toFixed(1)} s`);
process.exitCode = total.unjudged ? 1 : total.gaps ? 3 : 0;
