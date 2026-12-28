// One small correct file for each type of the law. They are no part of the program: plant.mjs writes them into an empty
// folder beside the law, checks that the law leaves them alone, and plants each fault among them.
import { readFileSync } from 'node:fs';

export const contractOf = (area, port, type, file, real) => `import assert from 'node:assert/strict';
import test from 'node:test';
import { invented } from '../../../sim/ports/${area}/${port}.ts';
import { ${real} } from '../../../src/${area}/adapters/${port}/${file}.ts';
import type { ${type} } from '../../../src/${area}/ports/${port}.ts';
function contract(side: string, make: () => ${type}) { test(\`\${side} ${port}: is there\`, () => { assert.ok(make()); }); }
contract('simulated', () => invented());
contract('real', () => ${real}());`;

/** A port with its real side, its invented side and its contract. */
export const portOf = (area, port, type, body, made) => ({
  [`src/${area}/ports/${port}.ts`]: `export type ${type} = ${body};`,
  [`src/${area}/adapters/${port}/real.ts`]: `import type { ${type} } from '../../ports/${port}.ts';\nexport const real = (): ${type} => (${made});`,
  [`sim/ports/${area}/${port}.ts`]: `import type { ${type} } from '../../../src/${area}/ports/${port}.ts';\nexport const invented = (): ${type} => (${made});`,
  [`test/contracts/${area}/${port}.test.ts`]: contractOf(area, port, type, 'real', 'real'),
});

/** The beginning of a picture and of a font, which is all that a rule looks at. */
export const png = (width, height = width) => { const bytes = Buffer.alloc(33); bytes.write('\x89PNG\r\n\x1a\n', 'latin1'); bytes.writeUInt32BE(13, 8); bytes.write('IHDR', 12); bytes.writeUInt32BE(width, 16); bytes.writeUInt32BE(height, 20); return bytes; };
export const font = (form = 'wOF2') => Buffer.concat([Buffer.from(form), Buffer.alloc(44)]);

/** The hook and the job stand here as they are: whatever is wrong with them is wrong in the repository. */
const own = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

export const SOUND = {
  '.githooks/pre-commit': own('.githooks/pre-commit'),
  '.github/workflows/check.yml': own('.github/workflows/check.yml'),
  'src/shared/both/text.js': `
/** The text of one answer. Every field stands there, null where there is nothing. */
export const answerText = (answer) => ({ form: 'front-desk says 1', desk: answer.desk, item: answer.item, kind: answer.kind, print: answer.print, pick: answer.pick, words: answer.words, files: answer.files, person: answer.person, key: 'none', at: answer.at });`,
  'src/shared/both/same.js': `
export const sameText = (one, other) => one === other;`,
  'src/shared/both/address.js': `
/** Only https, only out of the page. Anything else is shown and leads nowhere. */
export const outside = (address) => { const at = URL.canParse(address) ? new URL(address) : null; return at?.protocol === 'https:' ? at.href : null; };
export const fileOf = (sum) => (/^[0-9a-f]{64}$/.test(sum) ? \`/files/\${sum}\` : null);`,
  'src/shared/domain/fault.ts': `
/** What only a defect can cause. Nobody catches it but the door. */
export const fault = (what: string) => Object.assign(new Error(what), { name: 'Fault' });`,
  'src/shared/domain/result.ts': `
export type Refusal = { ok: false; refused: string };
export type Result<T> = { ok: true; value: T } | Refusal;
export const refuse = (refused: string): Refusal => ({ ok: false, refused });
export const done = <T>(value: T): Result<T> => ({ ok: true, value });`,
  'src/shared/ports/clock.ts': `
export type Clock = { now(): string; ring(at: string, what: () => void): void };`,
  'src/shared/adapters/clock/system.ts': `
import type { Clock } from '../../ports/clock.ts';
export const systemClock = (): Clock => ({ now: () => new Date().toISOString(), ring: (at, what) => { setTimeout(what, Date.parse(at) - Date.now()); } });`,
  'sim/ports/shared/clock.ts': `
import type { Clock } from '../../../src/shared/ports/clock.ts';
export const invented = (start = '2031-03-10T09:00:00.000Z'): Clock & { to(moment: string): void } => {
  let now = start;
  const waiting: { at: string; what: () => void }[] = [];
  return { now: () => now, ring: (at, what) => { waiting.push({ at, what }); }, to: (moment) => { now = moment; for (const one of waiting.splice(0)) one.at <= now ? one.what() : waiting.push(one); } };
};`,
  'test/contracts/shared/clock.test.ts': contractOf('shared', 'clock', 'Clock', 'system', 'systemClock'),
  'src/shared/ports/computer-key.ts': `
export type ComputerKey = { sign(text: string): string };`,
  'src/shared/adapters/computer-key/file.ts': `
import { generateKeyPairSync, sign } from 'node:crypto';
import type { ComputerKey } from '../../ports/computer-key.ts';
export function fileKey(): ComputerKey {
  const { privateKey } = generateKeyPairSync('ed25519');
  return { sign: (text) => sign(null, Buffer.from(text), privateKey).toString('base64url') };
}`,
  'sim/ports/shared/computer-key.ts': `
import type { ComputerKey } from '../../../src/shared/ports/computer-key.ts';
export const invented = (name = 'Attic'): ComputerKey => ({ sign: (text) => \`\${name}:\${text.length}\` });`,
  'test/contracts/shared/computer-key.test.ts': contractOf('shared', 'computer-key', 'ComputerKey', 'file', 'fileKey'),
  'src/shared/ports/journal.ts': `
export type Journal = { add(line: string): Promise<'written' | 'no room' | 'could not ask'>; lines(): Promise<readonly string[]> };`,
  'src/shared/adapters/journal/file.ts': `
import { addLine, linesOf } from '../../../careful/files.ts';
import type { Journal } from '../../ports/journal.ts';
export const fileJournal = (path = 'talk.jsonl'): Journal => ({ add: async (line) => { try { return await addLine(path, line); } catch { return 'could not ask'; } }, lines: () => linesOf(path) });`,
  'sim/ports/shared/journal.ts': `
import type { Journal } from '../../../src/shared/ports/journal.ts';
export const invented = (): Journal => { const all: string[] = []; return { add: async (line) => { all.push(line); return 'written'; }, lines: async () => all }; };`,
  'test/contracts/shared/journal.test.ts': contractOf('shared', 'journal', 'Journal', 'file', 'fileJournal'),
  'src/shared/offers.ts': `
export type { Journal } from './ports/journal.ts';`,

  'src/words/sentences/answers.js': `
export const ANSWERS = {
  'answer.arrived': 'Returned to the project. Nobody has picked it up yet.',
  'answer.unknown': 'Cannot tell whether it arrived. Nothing can happen twice.',
  'waits.many': { one: '1 question waits', other: '{n} questions wait' },
};`,
  'src/words/typed/asking.ts': `
export const TYPED = {
  'desk.silent': 'The desk cannot be reached now. Ask in the chat.',
};`,
  'plugin/hooks/start.sh': `
#!/bin/sh
front-desk help agents`,
  'plugin/.claude-plugin/plugin.json': '{ "name": "front-desk", "version": "0.1.0" }',
  '.claude-plugin/marketplace.json': '{ "name": "front-desk", "plugins": [{ "name": "front-desk", "source": "./plugin" }] }',
  'src/words/domain/filled.ts': `
export const filled = (sentence: string, values: Readonly<Record<string, string>>) => sentence.replace(/\\{(\\w+)\\}/g, (whole, name) => values[name] ?? whole);`,
  'src/talk/forms/line.ts': `
import { done, refuse, type Result } from '../../shared/domain/result.ts';
export const FORM = 1;
export type Line = { form: number; at: string; words: string };
export const readLine = (stored: unknown): Result<Line> => (typeof (stored as Line)?.words === 'string' ? done(stored as Line) : refuse('no-words'));`,
  'src/talk/domain/order.ts': `
export const inOrder = (one: { at: string }, other: { at: string }) => one.at.localeCompare(other.at);`,
  'test/saved/talk/line/1.json': '{ "form": 1, "at": "2031-03-10T09:00:00.000Z", "words": "Show the last day too" }',

  'src/people/domain/may.ts': `
export type Person = { name: string; runsThePage: boolean; projects: readonly string[] };
declare const asked: unique symbol;
/** The proof that somebody asked what this person may see. Only this file makes one, and the mark keeps the type to itself. */
export type Seer = { readonly person: string; readonly projects: ReadonlySet<string>; readonly all: boolean; readonly [asked]: true };
export const seerOf = (person: Person): Seer => ({ person: person.name, projects: new Set(person.projects), all: person.runsThePage === true }) as Seer;
export const sees = (seer: Seer, project: string) => seer.all || seer.projects.has(project);`,
  'src/people/offers.ts': `
export { seerOf, sees, type Person, type Seer } from './domain/may.ts';
export type { Call, Wall } from './domain/opens.ts';`,
  'src/people/views/opens.ts': `
import type { Seer } from '../domain/may.ts';
import { opens, type Call, type Wall } from '../domain/opens.ts';
/** Whether whoever runs the page is shown it at this call. Why not, a door never hears. */
export const opensFor = (_seer: Seer, wall: Wall, call: Call) => opens(wall, call) === 'open';`,

  'src/people/domain/opens.ts': `
/** For whom the page opens. \`noPageFor\` is null where the settings hold no such list, and \`areas\` says how many areas ask this desk. */
export type Wall = { address: string; noPageFor: readonly string[] | null; areas: number };
export type Call = { method: string; forwarded: string | null; origin: string | null };
export type Opens = 'open' | 'refused' | 'no-list' | 'no-address';
/** The program in front writes the last entry; every other one came from the device. */
const fromOf = (forwarded: string | null) => forwarded?.split(',').at(-1)?.trim() || null;
export function opens({ address, noPageFor, areas }: Wall, { method, forwarded, origin }: Call): Opens {
  const from = fromOf(forwarded);
  if (noPageFor === null && areas > 1) return 'no-list';
  if (noPageFor !== null && noPageFor.length > 0 && from === null) return 'no-address';
  if (from !== null && noPageFor?.includes(from)) return 'refused';
  return method === 'GET' || method === 'HEAD' || origin === address ? 'open' : 'refused';
}`,

  'src/questions/domain/codes.ts': `
export const CODES = ['said', 'answered', 'changed', 'gone', 'used', 'bad-signature', 'unknown-form', 'no-network', 'unsure', 'stopped', 'bad-call'] as const;
export type Code = (typeof CODES)[number];
/** What this program does not know yet may have been written down. */
export const codeOf = (text: string): Code => CODES.find((code) => code === text) ?? 'unsure';`,
  'src/questions/domain/waiting.ts': `
export type Waiting = { project: string; item: string; print: string; permanent: boolean };`,
  ...portOf('questions', 'source', 'Source', "{ say(item: string, signed: string | null): Promise<string | 'could not ask'> }", "{ say: async () => 'could not ask' }"),
  'src/questions/adapters/source/real.ts': `
import { start } from '../../../careful/programs.ts';
import type { Source } from '../../ports/source.ts';
export const real = (command = 'source'): Source => ({ say: async (item, signed) => { try { return await start(command, signed === null ? ['say', item, '--json'] : ['say', item, '--signed', '-', '--json'], signed ?? ''); } catch { return 'could not ask'; } } });`,
  'src/questions/views/list.ts': `
import { sees, type Seer } from '../../people/offers.ts';
import type { Waiting } from '../domain/waiting.ts';
export const listFor = (seer: Seer, all: readonly Waiting[]) => all.filter(({ project }) => sees(seer, project));`,
  'src/questions/offers.ts': `
export { codeOf, type Code } from './domain/codes.ts';
export type { Waiting } from './domain/waiting.ts';
export type { Source } from './ports/source.ts';`,

  'src/answers/domain/state.ts': `
import type { Code } from '../../questions/offers.ts';
export type State = 'kept' | 'begun' | 'arrived' | 'unknown' | 'stopped' | 'refused';
/** What was known before this word came: whether an earlier call was cut, and whether the answer that stands is this very one. */
export type Before = { cut: boolean; same: boolean };
/** A word about this call says nothing about one that was cut before it, so that one stays unknown. */
export function after(code: Code, { cut, same }: Before): State {
  switch (code) {
    case 'said': return 'arrived';
    case 'answered': return same ? 'arrived' : 'refused';
    case 'no-network': return cut ? 'unknown' : 'kept';
    case 'unsure': return 'unknown';
    case 'stopped': return cut ? 'unknown' : 'stopped';
    case 'unknown-form': return 'begun';
    default: return 'refused';
  }
}`,
  'src/answers/acts/hand-over.ts': `
import { codeOf, type Source } from '../../questions/offers.ts';
import type { Journal } from '../../shared/offers.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { after, type Before, type State } from '../domain/state.ts';
/** Written down before the source hears it, so a cut run says the same once more. A source older than the signature gets the same answer without it. */
export async function handOver(ports: { source: Source; journal: Journal }, item: string, signed: string | null, before: Before): Promise<Result<State>> {
  if (await ports.journal.add(JSON.stringify({ item, signed, state: 'begun' })) !== 'written') return refuse('no-room');
  const state = after(codeOf(await ports.source.say(item, signed)), before);
  return state === 'begun' && signed !== null ? handOver(ports, item, null, before) : done(state);
}`,
  'src/answers/views/outcome.ts': `
import type { Seer } from '../../people/offers.ts';
import type { Result } from '../../shared/domain/result.ts';
import type { State } from '../domain/state.ts';
export const outcomeFor = (seer: Seer, came: Result<State>) => ({ person: seer.person, state: came.ok ? came.value : came.refused });`,
  'src/answers/offers.ts': `
export { handOver } from './acts/hand-over.ts';`,

  'src/careful/files.ts': `
import { appendFile, readFile, rename, writeFile } from 'node:fs/promises';
export async function addLine(path: string, line: string): Promise<'written' | 'no room'> { await appendFile(path, \`\${line}\\n\`, { flush: true }); return 'written'; }
export const linesOf = async (path: string) => (await readFile(path, 'utf8')).split('\\n').filter(Boolean);
export async function replaceFile(path: string, text: string) { await writeFile(\`\${path}.new\`, text, { flush: true }); await rename(\`\${path}.new\`, path); }`,
  'src/careful/programs.ts': `
import { execFile } from 'node:child_process';
export const start = (program: string, args: readonly string[], input: string) => new Promise<string>((resolve, reject) => {
  const child = execFile(program, args, { timeout: 60_000, shell: false }, (error, prints) => { if (error) reject(error); else resolve(prints); });
  child.stdin?.end(input);
});`,
  'src/careful/asks.ts': `
import { request } from 'node:https';
type Came = Parameters<NonNullable<Parameters<typeof request>[2]>>[0];
export async function ask(address: string, headers: Readonly<Record<string, string>> = {}, { limitMs = 5_000, largest = 1_000_000 } = {}) {
  const came = await new Promise<Came>((resolve, reject) => { request(address, { headers, signal: AbortSignal.timeout(limitMs) }, resolve).once('error', reject).end(); });
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of came) {
    parts.push(part);
    size += part.length;
    if (size > largest) break;
  }
  return Buffer.concat(parts).toString();
}`,
  'src/careful/hears.ts': `
import { createServer } from 'node:http';
type Answer = (address: string, method: string, headers: Readonly<Record<string, string>>) => Promise<string>;
export const hear = (answer: Answer, port = 0) => createServer(async (request, response) => { response.end(await answer(request.url ?? '', request.method ?? '', Object.fromEntries(Object.entries(request.headers).map(([name, value]) => [name, String(value)])))); }).listen(port, '127.0.0.1');`,

  'src/apps/desk.ts': `
import { handOver } from '../answers/offers.ts';
import { outcomeFor } from '../answers/views/outcome.ts';
import type { Source, Waiting } from '../questions/offers.ts';
import { listFor } from '../questions/views/list.ts';
import { seerOf, type Call, type Person, type Wall } from '../people/offers.ts';
import { opensFor } from '../people/views/opens.ts';
import type { Journal } from '../shared/offers.ts';
export const desk = (ports: { source: Source; journal: Journal; wall: Wall; runs: Person }) => ({
  opens: (call: Call) => opensFor(seerOf(ports.runs), ports.wall, call),
  answer: async (person: Person, item: string, signed: string) => outcomeFor(seerOf(person), await handOver(ports, item, signed, { cut: false, same: false })),
  list: (person: Person, all: readonly Waiting[]) => listFor(seerOf(person), all),
});`,
  'src/apps/carrier.ts': `
import { codeOf } from '../questions/offers.ts';
/** Hands on what the desk said, and shows nothing by itself. */
export const carrier = () => ({ said: (word: string) => codeOf(word) });`,
  'src/apps/page.ts': `
import { filled } from '../words/offers.ts';
/** The files of the page, and what puts values into its sentences. */
export const page = (files: ReadonlyMap<string, string>) => ({ fileAt: (address: string) => files.get(address) ?? null, say: filled });`,
  'src/words/offers.ts': `
export { filled } from './domain/filled.ts';`,
  'src/doors/list.ts': `
export const DOORS = [
  { name: 'page', path: '/', who: 'page' },
  { name: 'health', path: '/health', who: 'anybody' },
  { name: 'questions', path: '/questions', who: 'page' },
  { name: 'waiting', path: '/waiting', who: 'computer' },
] as const;
export const doorOf = (address: string) => DOORS.find(({ path }) => path === address) ?? null;`,
  'src/doors/http.ts': `
import type { desk } from '../apps/desk.ts';
import { hear } from '../careful/hears.ts';
import { doorOf } from './list.ts';
export const open = (front: ReturnType<typeof desk>, port: number) => hear(async (address, method, headers) => {
  const door = doorOf(address);
  const shown = door?.who !== 'page' || front.opens({ method, forwarded: headers['x-forwarded-for'] ?? null, origin: headers['origin'] ?? null });
  return door !== null && shown ? door.name : 'nothing-here';
}, port);`,
  'src/programs/service.ts': `
import { desk } from '../apps/desk.ts';
import { real } from '../questions/adapters/source/real.ts';
import { open } from '../doors/http.ts';
import { fileJournal } from '../shared/adapters/journal/file.ts';
const wall = { address: 'https://ask.hannawilk.example', noPageFor: null, areas: 1 };
const runs = { name: 'Hanna Wilk', runsThePage: false, projects: [] };
open(desk({ source: real(), journal: fileJournal(process.argv[2]), wall, runs }), Number(process.argv[3]));`,

  'src/page/state/screen.js': `
import { answerTo } from './question.js';
export const next = (state, event) => (event.kind === 'answered' ? { ...state, answer: answerTo(state.question, event) } : state);`,
  'src/page/state/question.js': `
import { answerOrdinary } from './ordinary/answer.js';
import { answerFinal } from './final/answer.js';
/** Whatever does not say that it can be taken back is final. */
export const answerTo = (question, event) => (question.permanent === false ? answerOrdinary(event) : answerFinal(question, event));`,
  'src/page/state/ordinary/answer.js': `
import { pickFromWords } from './read-words.js';
export const answerOrdinary = ({ touched, words }) => ({ pick: touched ?? pickFromWords(words), words });`,
  'src/page/state/ordinary/read-words.js': `
export const pickFromWords = (words) => { const letter = /^([A-D])(?=$|[,.])/.exec(words ?? '')?.[1]; return letter ? 'ABCD'.indexOf(letter) : null; };`,
  'src/page/state/final/answer.js': `
import { answerText } from '../../../shared/both/text.js';
/** Only a touch picks here. Words beside it hold it up. */
export const answerFinal = (question, { touched = null, words = null }) => answerText({ ...question, pick: touched, words });`,
  'src/page/draw/question.js': `
import { outside } from '../../shared/both/address.js';
export const question = (state, say) => ({ tag: 'section', children: [
  { tag: 'h1', children: [state.question.text] },
  ...state.question.links.map((link) => ({ tag: 'a', href: outside(link), children: [link] })),
  { tag: 'button', act: 'answer', children: [say('answer.take-back')] },
] });`,
  'src/page/device/screen.js': `
/** Makes elements out of descriptions. A child that is a text becomes a text and nothing else. */
export const show = (described) => {
  if (typeof described === 'string') return document.createTextNode(described);
  const made = document.createElement(described.tag);
  made.append(...(described.children ?? []).map(show));
  return made;
};`,
  'src/page/device/network.js': `
export const ask = (address, options) => fetch(address, { ...options, redirect: 'error' });`,
  'src/page/device/storage.js': `
export const keepDraft = (item, words) => localStorage.setItem(\`draft \${item}\`, words);`,
  'src/page/device/notifications.js': `
export const subscribe = (worker, applicationServerKey) => worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });`,
  'src/page/start.js': `
import { question } from './draw/question.js';
import { show } from './device/screen.js';
import { next } from './state/screen.js';
export const start = (state, say, put) => ({ hear: (event) => put(show(question(next(state, event), say))) });`,
  'src/page/first.js': `
addEventListener('error', () => { document.body.dataset.broken = 'yes'; }, true);`,
  'src/page/index.html': `
<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Front Desk</title><link rel="manifest" href="/app.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="stylesheet" href="/look/page.css"><script src="/first.js"></script><script type="module" src="/start.js"></script></html>`,
  'src/page/app.webmanifest': `
{ "name": "Front Desk", "id": "/", "start_url": "/", "scope": "/", "display": "standalone", "icons": [{ "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" }, { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" }] }`,
  'src/page/look/page.css': `
@font-face { font-family: Inter; src: url("/fonts/inter.woff2"); }
button { min-height: 44px; }`,
  'src/page/icon-180.png': png(180),
  'src/page/icon-192.png': png(192),
  'src/page/icon-512.png': png(512),
  'src/page/fonts/inter.woff2': font(),
  'docs/Licence of Inter.txt': `
Copyright (c) 2016 The Inter Project Authors (https://github.com/rsms/inter)
This license is also available with a FAQ at: http://scripts.sil.org/OFL`,
  'src/page/fonts/jetbrains-mono.woff2': font(),
  'docs/Licence of JetBrains Mono.txt': `
Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)
This license is also available with a FAQ at: https://openfontlicense.org`,

  'sim/things/phone.ts': `
export const phoneOf = (person: string) => ({ person, says: (pick: number) => ({ pick, words: null }) });`,
  'sim/world.ts': `
import { desk } from '../src/apps/desk.ts';
import { invented as source } from './ports/questions/source.ts';
import { invented as clock } from './ports/shared/clock.ts';
import { invented as journal } from './ports/shared/journal.ts';
export type Description = { name: string; people: readonly { name: string; projects: readonly string[] }[] };
export const openWorld = (description: Description) => ({ description, clock: clock(), app: desk({ source: source(), journal: journal(), wall: { address: 'https://ask.hannawilk.example', noPageFor: null, areas: 1 }, runs: { name: 'Hanna Wilk', runsThePage: false, projects: [] } }) });`,
  'sim/worlds/hanna.ts': `
import type { Description } from '../world.ts';
export const hanna: Description = { name: 'Hanna and Omar', people: [{ name: 'Hanna Wilk', projects: ['Returns portal', 'Carrier rates', 'Depots'] }, { name: 'Omar Lind', projects: ['Returns portal'] }] };`,
  'sim/main.ts': `
import { openWorld } from './world.ts';
import { hanna } from './worlds/hanna.ts';
console.log(openWorld(hanna).description.name);`,

  'test/behaviour/wall.test.ts': `
import assert from 'node:assert/strict';
import test from 'node:test';
import { openWorld } from '../../sim/world.ts';
import { hanna } from '../../sim/worlds/hanna.ts';
test('Omar sees one project', () => { assert.equal(openWorld(hanna).description.people[1]?.projects.length, 1); });`,
  'test/driver/service.ts': `
import { spawn } from 'node:child_process';
export const startService = (folder: string) => spawn(process.execPath, ['src/programs/service.ts', folder, '0']);`,
  'test/outside/doors.test.ts': `
import test from 'node:test';
import { startService } from '../driver/service.ts';
test('a stranger learns nothing', (t) => { const service = startService('here'); t.after(() => service.kill()); });`,
  'test/browser/drawer.test.ts': `
import test from 'node:test';
import { startService } from '../driver/service.ts';
test('the drawer opens', (t) => { const service = startService('here'); t.after(() => service.kill()); });`,
  'test/run.mjs': `
import { run } from 'node:test';
run({ files: process.argv.slice(2) });`,

  'package.json': `
{
  "name": "front-desk",
  "private": true,
  "type": "module",
  "engines": { "node": ">=24" },
  "scripts": { "test": "node test/run.mjs" },
  "devDependencies": {
    "typescript": "7.1.2"
  }
}`,
  'package-lock.json': `
{
  "name": "front-desk",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "front-desk",
      "devDependencies": { "typescript": "7.1.2" }
    },
    "node_modules/typescript": {
      "version": "7.1.2",
      "resolved": "https://registry.npmjs.org/typescript/-/typescript-7.1.2.tgz",
      "integrity": "sha512-EXAMPLE",
      "dev": true
    }
  }
}`,
  '.devcontainer/devcontainer.json': `
{
  "name": "Front Desk",
  "build": { "dockerfile": "Dockerfile", "context": ".." },
  "remoteUser": "node",
  "postCreateCommand": "npm ci"
}`,
  '.devcontainer/Dockerfile': `
FROM node:24.24.0-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202

# The image names the day its own packages are of. Everything else of the system comes from that day too.
RUN sed -i -e '/^URIs:/d' -e 's|^# \\(.*snapshot.*\\)|URIs: \\1\\nCheck-Valid-Until: no|' /etc/apt/sources.list.d/debian.sources

ENV PLAYWRIGHT_BROWSERS_PATH=/opt/browsers
WORKDIR /opt/lock
COPY package.json package-lock.json ./
RUN npm ci \\
  && apt-get update \\
  && apt-get install --yes --no-install-recommends ca-certificates git \\
  && npx --no playwright install --with-deps --only-shell chromium webkit \\
  && npm install --global lawcheck@0.2.0 \\
  && rm -rf /opt/lock /root/.npm /var/lib/apt/lists/*

USER node`,
  'docs/icon.svg': `
<svg viewBox="0 0 24 24"><path d="M4 17.5h16"/></svg>`,

  'README.md': `
# Front Desk

The page on which agents ask and people answer.`,
  'docs/design.md': `
# Front Desk

Hanna Wilk runs the page at ask.hannawilk.example. "Depots • Lead" asked.`,
};
