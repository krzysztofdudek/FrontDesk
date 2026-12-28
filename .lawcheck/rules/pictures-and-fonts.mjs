// A picture or a font holds no text, so no other rule sees it and Lawcheck gives it no type. The few there are stand by their
// names in lib/project.mjs, and are looked at here for what they say of themselves.
import { readFileSync } from 'node:fs';
import { FONTS, ICONS, LICENCES } from './lib/project.mjs';

const PAGE = 'src/page';
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const TAKEN = /\burl\(\s*['"]?([^'")]*)|\blocal\(/g;

/** What a file has to be, by its place: nothing when it is that, else what to say. */
const KNOWN = {
  ...Object.fromEntries(FONTS.map((address) => [PAGE + address, (bytes) => (bytes.toString('latin1', 0, 4) === 'wOF2' ? '' : 'is no font in the form woff2')])),
  ...Object.fromEntries(ICONS.map(([address, size]) => [PAGE + address, (bytes) => (bytes.subarray(0, 8).equals(PNG) && bytes.length > 24 && bytes.readUInt32BE(16) === size && bytes.readUInt32BE(20) === size ? '' : `is no PNG picture of ${size} by ${size}; "node test/icons.mjs" draws it`)])),
};

export async function check({ files }) {
  const out = [];
  await Promise.all(files.filter(({ type }) => type === null).map(async (file) => {
    if ((await file.read()).absent !== 'binary') return;
    const wrong = Object.hasOwn(KNOWN, file.path) ? KNOWN[file.path](readFileSync(file.path)) : `holds no text, so no rule can read it. The pictures and fonts that may be here are ${Object.keys(KNOWN).join(', ')}`;
    if (wrong) out.push({ file: file.path, message: wrong });
  }));
  const paths = new Set(files.map(({ path }) => path));
  for (const font of FONTS) if (paths.has(PAGE + font) && !paths.has(LICENCES[font])) out.push({ file: PAGE + font, message: `lies here without its licence, which has to stand as ${LICENCES[font]}` });
  await Promise.all(files.filter(({ path }) => path.startsWith(`${PAGE}/`) && path.endsWith('.css')).map(async (file) => {
    (await file.read()).lines?.forEach((line, index) => {
      for (const [whole, address] of line.matchAll(TAKEN)) if (!FONTS.includes(address)) out.push({ file: file.path, line: index + 1, message: `takes ${whole}…; a style takes only ${FONTS.join(' and ')}. One from another place would tell it who opens the page, and one of the device looks different on each` });
    });
  }));
  return out;
}
