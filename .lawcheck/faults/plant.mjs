// Plants the mistakes of pairs.mjs among the small correct files of sound.mjs, and says whether the law caught each and
// left its correct neighbour alone. It never reads or changes the code of the program.
//   node .lawcheck/faults/plant.mjs [<part of a rule, a type or a path>]
// Pairs that share no file are planted together, so the whole list takes a few runs of lawcheck and not two for each pair.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAIRS } from './pairs.mjs';
import { SOUND } from './sound.mjs';

const AT_ONCE = 3;
const root = fileURLToPath(new URL('../../', import.meta.url));
const only = process.argv[2] ?? '';
const places = [];
process.on('exit', () => { for (const place of places) rmSync(place, { recursive: true, force: true }); });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

/** Asks the law about every file of a folder. */
const judged = (place) => new Promise((resolve, reject) => {
  const child = spawn('lawcheck', ['check', '--full', '--strict', '--json'], { cwd: place, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, LAWCHECK_BASE: '' } });
  let [out, bad] = ['', ''];
  child.stdout.on('data', (part) => { out += part; });
  child.stderr.on('data', (part) => { bad += part; });
  child.once('error', reject);
  child.once('close', (code) => {
    if (code > 1) reject(new Error(`lawcheck could not judge: ${out}${bad}`));
    else resolve(JSON.parse(out).findings.map(({ rule, code: name, file, message }) => ({ name: rule ?? name, file, message })));
  });
});

const put = (place, path, text) => { mkdirSync(dirname(join(place, path)), { recursive: true }); writeFileSync(join(place, path), typeof text === 'string' ? `${text.trimStart()}\n` : text); };
const original = (path) => SOUND[path] ?? (path === 'docs/architecture.md' || path.startsWith('.lawcheck/') ? readFileSync(join(root, path), 'utf8') : undefined);

/** An empty folder with the law, the architecture and the small correct files. */
async function folder() {
  const place = mkdtempSync(join(tmpdir(), 'faults-'));
  places.push(place);
  cpSync(join(root, '.lawcheck'), join(place, '.lawcheck'), { recursive: true, filter: (path) => !path.includes('/.local') });
  cpSync(join(root, 'docs/architecture.md'), join(place, 'docs/architecture.md'));
  for (const [path, text] of Object.entries(SOUND)) put(place, path, text);
  await new Promise((resolve, reject) => { spawn('git', ['init', '-q'], { cwd: place, stdio: 'ignore' }).once('error', reject).once('close', resolve); });
  return place;
}

/** The new text of each file: `files` whole, `more` at the end of a second file, `add` at the end of `at`, `swap` for a text that stands there once. */
function changedBy({ at, files = {}, more = {}, add, swap }) {
  const changed = { ...files };
  for (const [path, text] of Object.entries(more)) changed[path] = `${original(path)}\n${text}`;
  if (add) changed[at] = `${original(at) ?? ''}\n${add}`;
  if (swap) {
    if (original(at)?.split(swap[0]).length !== 2) throw new Error(`"${swap[0]}" does not stand once in ${at}`);
    changed[at] = original(at).replace(swap[0], () => swap[1]);
  }
  return changed;
}

/** Puts what touches no common file into one round. */
function roundsOf(planted) {
  const rounds = [];
  for (const one of planted) {
    const paths = Object.keys(one.changed);
    const round = rounds.find((some) => paths.every((path) => !some.paths.has(path))) ?? rounds[rounds.push({ paths: new Set(), all: [] }) - 1];
    paths.forEach((path) => round.paths.add(path));
    round.all.push(one);
  }
  return rounds;
}

/** A rule or a list of uses that no fault has tripped is not a rule yet. */
function gaps() {
  const law = readFileSync(join(root, '.lawcheck/law.yaml'), 'utf8');
  const [rules, types] = [law.slice(law.indexOf('\nrules:'), law.indexOf('\ntypes:')), law.slice(law.indexOf('\ntypes:'))];
  return [
    ...[...rules.matchAll(/^  ([a-z-]+):$/gm)].map(([, id]) => id).filter((id) => !PAIRS.some(({ rule }) => rule === id)).map((id) => `no fault for the rule ${id}`),
    ...[...types.matchAll(/^  ([a-z-]+):\n(?:    .*\n)*?    may_use:/gm)].map(([, id]) => id).filter((id) => !PAIRS.some(({ rule, type }) => rule === 'forbidden-use' && type === id)).map((id) => `no forbidden use planted for the type ${id}`),
  ];
}

const pairs = PAIRS.filter(({ rule, type = '', wrong }) => `${rule} ${type} ${Object.keys(changedBy(wrong)).join(' ')}`.includes(only));
const planted = (kind) => pairs.map((pair) => ({ pair, kind, one: pair[kind], changed: changedBy(pair[kind]) }));
const rounds = [...roundsOf(planted('wrong')), ...roundsOf(planted('right'))];
const folders = await Promise.all(Array.from({ length: Math.min(AT_ONCE, rounds.length) }, folder));
const calm = await judged(folders[0]);
if (calm.length) { console.log('The law refuses the correct files, so no planted fault can prove anything.', calm); process.exit(1); }

const lines = new Map();
const waiting = [...rounds];
await Promise.all(folders.map(async (place) => {
  for (let round = waiting.shift(); round; round = waiting.shift()) {
    for (const { changed } of round.all) for (const [path, text] of Object.entries(changed)) put(place, path, text);
    const found = await judged(place);
    for (const { pair, kind, one, changed } of round.all) {
      const seen = one.at ?? Object.keys(changed)[0];
      const here = found.filter(({ file }) => file in changed);
      const good = kind === 'wrong' ? here.some(({ name, file }) => name === pair.rule && file === seen) : here.length === 0;
      lines.set(one, { good, said: here.map(({ name, file, message }) => `            ${name} ${file}: ${message}`).join('\n') });
    }
    // In a round of correct ones nothing may be found, also not in a file that nobody touched.
    if (round.all[0].kind === 'right') for (const { name, file, message } of found.filter(({ file }) => !round.paths.has(file))) lines.set({}, { good: false, said: `            ${name} ${file}: ${message}` });
    for (const path of round.paths) original(path) === undefined ? rmSync(join(place, path)) : put(place, path, original(path));
  }
}));

const good = (kind) => pairs.filter((pair) => lines.get(pair[kind]).good).length;
const missing = only ? [] : gaps();
console.log(`${good('wrong')} of ${pairs.length} planted faults caught, ${good('right')} of ${pairs.length} correct neighbours left alone, ${Object.keys(SOUND).length} correct files left alone, ${rounds.length} runs of lawcheck`);
for (const pair of pairs) {
  const [wrong, right] = [lines.get(pair.wrong), lines.get(pair.right)];
  console.log(`  ${wrong.good ? 'caught' : 'MISSED'}  ${pair.rule}${pair.type ? ` (${pair.type})` : ''}: ${pair.wrong.what}${wrong.good ? '' : `\n${wrong.said}`}`);
  if (!right.good) console.log(`  REFUSED a correct one: ${pair.right.what}\n${right.said}`);
}
const stray = [...lines].filter(([one, { good: fine }]) => !one.what && !fine);
for (const [, { said }] of stray) console.log(`  REFUSED a file that nobody touched\n${said}`);
for (const gap of missing) console.log(`  GAP  ${gap}`);
process.exitCode = missing.length || stray.length || good('wrong') < pairs.length || good('right') < pairs.length ? 1 : 0;
