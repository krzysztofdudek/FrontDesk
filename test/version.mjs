// Gives this version its number, wherever one stands, and keeps the print of its page beside it, the sum of every saved example, and its whole program, with which a test opens what the next version writes. Run it as the last thing before a version is installed anywhere.
//   node test/version.mjs 0.2.0            a new version
//   node test/version.mjs 0.2.0 --again    the same number for a page that changed since, as long as nobody has installed it
// A computer learns the page once for each number. A page that changes under the same one is a changed page to every computer, and no consent counts there.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageFolders } from '../src/print/adapters/page-files/folders.ts';
import { pageOf, printOf } from '../src/print/domain/page.ts';
import { sumOf } from '../src/shared/domain/sum.ts';
import { keepProgram, lacksIn, PROGRAMS } from './program.mjs';

const root = new URL('../', import.meta.url);
const [version, ...more] = process.argv.slice(2);
const MANIFESTS = ['package.json', 'package-lock.json', 'plugin/.claude-plugin/plugin.json', 'plugin/.codex-plugin/plugin.json', 'plugin/.plugin/plugin.json'];
const NETWORK = 'example.com';
const stops = (why) => { console.error(why); process.exit(1); };

if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) stops('Type the number of the new version, such as: node test/version.mjs 0.2.0');
const kept = new URL(`test/saved/versions/${version}.json`, root);
if (existsSync(kept) && !more.includes('--again')) stops(`${version} has its page already. Take a new number. Only when nobody has installed ${version} yet, add --again.`);
for (const path of MANIFESTS) {
  const file = new URL(path, root);
  const said = JSON.parse(readFileSync(file, 'utf8'));
  said.version = version;
  if (said.packages) said.packages[''].version = version;
  writeFileSync(file, `${JSON.stringify(said, null, 2)}\n`);
}
const page = await pageFolders(fileURLToPath(root)).read();
if (page === 'could not ask') stops('The files of the page cannot be read.');
const examples = new URL('test/saved/', root);
const saved = Object.fromEntries(readdirSync(examples, { recursive: true }).map((path) => path.replaceAll('\\', '/')).filter((path) => /\.\w+$/.test(path) && !/^(?:versions|programs)\//.test(path)).toSorted().map((path) => [path, sumOf(readFileSync(new URL(path, examples)))]));
mkdirSync(dirname(fileURLToPath(kept)), { recursive: true });
writeFileSync(kept, `${JSON.stringify({ network: NETWORK, print: printOf(pageOf(page, NETWORK)), saved }, null, 2)}\n`);
console.log(`This is version ${version}, and test/saved/versions/${version}.json holds the print of its page and the sums of the saved examples.`);
keepProgram(fileURLToPath(root), version);
const lacks = await lacksIn(fileURLToPath(root), version);
if (lacks.length) stops(`${PROGRAMS}/${version}.mjs opens without: ${lacks.join(', ')}.`);
console.log(`${PROGRAMS}/${version}.mjs holds its program. The test of the way back opens what the next version writes with it; name it there once the next version has its number, and take the oldest one away.`);
