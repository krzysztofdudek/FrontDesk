// Opens Hanna's invented house in a browser. Nothing in it is real but the page, the desk and its doors.
//   node sim/main.ts                          on this computer, at http://localhost:4610
//   node sim/main.ts <address of the page>    behind a program that has a certificate for it
// It ends with its input. A new key gets in when somebody types its digits here.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { typesDigits, waitsForDevices } from './new-device.ts';
import { openForBrowser, type Installed } from './open.ts';
import { house } from './worlds/hanna-house.ts';

const PORT = 4610;
const STEP_MS = 250;
const root = join(import.meta.dirname, '..');
const say = (text: string) => { process.stdout.write(`${text}\n`); };

async function installed(): Promise<Installed> {
  const found = await Promise.all(['src/page', 'src/shared/both', 'src/words/sentences'].map((folder) => readdir(join(root, folder), { recursive: true, withFileTypes: true })));
  const paths = found.flat().filter((one) => one.isFile()).map((one) => join(one.parentPath, one.name));
  const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  return { version, files: await Promise.all(paths.map(async (path) => ({ path: relative(root, path), bytes: new Uint8Array(await readFile(path)) }))) };
}

const [page = `http://localhost:${PORT}`] = process.argv.slice(2);
const site = new URL(page).hostname;
const { house: opened } = await openForBrowser({
  installed: await installed(), network: site.split('.').slice(1).join('.') || site, port: PORT,
  make: () => house(undefined, [], { page, site }),
  failed: (error) => { process.stderr.write(`${error instanceof Error ? error.stack : error}\n`); },
});
say(`${page}  Hanna waits for a new device. Press "Add this device" there, and type its digits here.`);

/** The hour in the house goes on as on every clock. */
let last = performance.now();
setInterval(async () => { const now = performance.now(); const gone = Math.round(now - last); last = now; await opened.own.clock.pass(gone); }, STEP_MS);
const hanna = await opened.browser('Hanna Wilk', 'computer');
await waitsForDevices(opened, hanna);
for await (const line of createInterface({ input: process.stdin })) if (line.trim() !== '') say(await typesDigits(opened, hanna, line));
/** Whoever started it has gone. */
process.exit(0);
