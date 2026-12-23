// Plants one fault at a time in a copy of the project and says whether it was caught. The faults: planted-faults.mjs.
//   node test/planted.mjs [<part of a path>]      against the tests each fault names; with a part of a path, only the faults
//                                                 planted there. Those of the law: node .lawcheck/faults/plant.mjs
//   … --tests '<command>'                         against another way to run the tests: a faster
//                                                 suite must catch what the slow one caught. {files} in the command becomes the
//                                                 files a fault names. Any red counts here, so the suite has to be steady first
//   … --jobs <n>                                  in so many copies at once; half the cores when nothing is said
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APPLICATION } from './planted-faults.mjs';
import { filesOf, holding, lostIn } from './places.mjs';

/** A fault can make the code run for ever. It is cut after this many times the untouched run, and that counts as caught. */
const CUT_AFTER = 5;
const CUT_LEAST_MS = 20_000;

const root = fileURLToPath(new URL('../', import.meta.url));
const given = process.argv.slice(2);
const valueOf = (name) => { const at = given.indexOf(name); return at < 0 ? undefined : given.splice(at, 2)[1]; };
const other = valueOf('--tests');
const jobs = Number(valueOf('--jobs')) || Math.max(1, Math.floor(availableParallelism() / 2));
const where = given.find((one) => !one.startsWith('--')) ?? '';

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

/** Caught by the net that was meant to: the part of the output that opens with FAILED or FAULT names it. */
async function testsOf(folder, fault, limit) {
  const { by, tests = [] } = fault ?? { tests: other ? [...new Set(APPLICATION.flatMap((one) => one.tests ?? []))] : [] };
  const { code, out, bad, cut } = other ? await run(other.replace('{files}', tests.join(' ')), [], folder, { shell: true, limit }) : await run(process.execPath, ['test/run.mjs', '--all', ...tests], folder, { limit });
  const named = Boolean(other) || out.split(/^(?=\S)/m).some((part) => /^(FAILED|FAULT) /.test(part) && part.includes(by));
  return { caught: cut || (code !== 0 && named), quiet: code === 0, cut, said: `asked: ${tests.join(', ') || 'every test'}\n${out}${bad}` };
}

let sound = true;
/** Tries the project as it is, then every fault, in a few copies that are mended after each. */
async function trial(title, faults, judge) {
  const [first, ...rest] = await Promise.all(Array.from({ length: Math.min(faults.length, jobs) }, copy));
  const began = performance.now();
  const calm = await judge(first);
  const limit = Math.max(CUT_LEAST_MS, CUT_AFTER * (performance.now() - began));
  if (!calm.quiet) { sound = false; console.log(`${title}: red on the project as it is, so no planted fault can prove anything\n${calm.said}`); return; }
  const waiting = [...faults];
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
  const clean = faults.filter(({ by }) => !by);
  console.log(`${title}: ${count(faults.filter(({ by }) => by))} planted faults caught${clean.length ? `, ${count(clean)} clean cases left alone` : ''}`);
  for (const fault of faults) {
    const { cut, lost, said } = answers.get(fault);
    console.log(`  ${lost ? 'LOST  ' : right(fault) ? cut ? 'cut   ' : 'ok    ' : 'MISSED'} ${fault.what}${fault.by && !other ? `  (${fault.by})` : ''}${cut ? `  still running after ${Math.round(limit / 1000)} s` : ''}`);
    if (!right(fault)) { sound = false; console.log(said.split('\n').filter(Boolean).slice(0, 12).join('\n').replace(/^/gm, '         ')); }
  }
}

const here = (faults) => faults.filter(({ at = '', seen = '' }) => `${at} ${seen}`.includes(where));
const application = here(APPLICATION);
if (!application.length) { sound = false; console.log(`no fault is planted in ${where || 'this project'}`); }
if (application.length) await trial(other ? `The tests, run as ${other}` : 'The tests', application, testsOf);
process.exitCode = sound ? 0 : 1;
