// Lists every state of sim/worlds with the test in which it runs, or with the reason why no test names it.
//   node test/states.mjs
// It ends with 1 when a state has neither a test nor a reason, when a test names a state and does not go there, and when
// a test or docs/design.md names a state that there is not. test/behaviour/page/every-state.test.ts walks through them all.
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ANEW } from '../sim/worlds/computers-anew.ts';
import { STATES } from '../sim/worlds/hanna-states.ts';

const root = fileURLToPath(new URL('../', import.meta.url));

/** What no state of sim/worlds reaches, and which tests hold it. */
const ELSEWHERE = [
  ['a notification, which the device draws; test/behaviour/desk/calls.test.ts, test/behaviour/desk/alarms.test.ts and test/outside/worker.test.ts say what stands on it', 'calls-cannot-read calls-notice fault-call area-notice'],
  ['a page whose program did not load, which the document itself shows; test/browser/page.test.ts, and the gallery draws it', 'not-loaded'],
].flatMap(([why, names]) => names.split(' ').map((name) => ({ name, why })));

/** States that need no test of their own. */
const UNNAMED = [
  ['what Engine Room says since its next version, which the gallery shows', Object.keys(ANEW).join(' ')],
  ['the card of a merge once more, with an idea on it', 'board-idea'],
].flatMap(([why, names]) => names.split(' ').map((name) => ({ name, why })));

/** The tests by the states in their names. */
function testsOf() {
  const [found, wrong] = [new Map(), []];
  for (const file of globSync('test/behaviour/page/*.test.ts', { cwd: root }).sort()) {
    for (const part of readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').split(/^(?=test\()/m).slice(1)) {
      const title = /^test\((['"`])(.*?)\1, /.exec(part)?.[2] ?? '';
      for (const [, name] of title.matchAll(/#([a-z][a-z\d-]*)/g)) {
        if (!part.includes(`'${name}'`)) wrong.push(`${file} names #${name} in "${title}" and does not go there`);
        found.set(name, [...found.get(name) ?? [], { file, title }]);
      }
    }
  }
  return { found, wrong };
}

const { found, wrong } = testsOf();
for (const [name, state] of Object.entries(STATES)) {
  const [tests, reason] = [found.get(name) ?? [], UNNAMED.find((one) => one.name === name)];
  console.log(`#${name}\n    ${tests.length ? tests.map((one) => `${one.file.split('/').at(-1)}: ${one.title}`).join('\n    ') : reason ? `no test of its own: ${reason.why}` : 'NO TEST'}`);
  if (!tests.length && !reason) wrong.push(`#${name} runs in no test of its own, and nothing says why`);
}
for (const { name, why } of ELSEWHERE) console.log(`#${name}\n    in no world: ${why}`);
const elsewhere = new Set(ELSEWHERE.map((one) => one.name));
const design = [...readFileSync(new URL('../docs/design.md', import.meta.url), 'utf8').matchAll(/`#([a-z][a-z\d-]*)`/g)].map(([, name]) => name);
for (const name of new Set([...found.keys(), ...design, ...UNNAMED.map((one) => one.name)])) if (!STATES[name] && !elsewhere.has(name)) wrong.push(`there is no state #${name}`);
for (const name of elsewhere) if (STATES[name] || found.has(name)) wrong.push(`#${name} is said to be in no gallery, and it is here`);

console.log(`\n${Object.keys(STATES).length} states in the gallery, ${elsewhere.size} outside it.`);
for (const one of wrong) console.log(`WRONG ${one}`);
process.exitCode = wrong.length ? 1 : 0;
