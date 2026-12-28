// Draws the icons of the page from docs/icon.svg, in the Chromium of the tests. It runs in the container.
//   node test/icons.mjs
import { writeFile } from 'node:fs/promises';
import { closeAll } from './driver/browser.ts';
import { drawIcon, ICONS } from './driver/icons.ts';

for (const { size, path } of ICONS) { await writeFile(path, await drawIcon(size)); console.log(path); }
await closeAll();
