// A phone reads these once, when the page is put on its Home Screen, and nobody can change them there afterwards. What an
// address holds may change, such as the picture of an icon; the address may not.
import { INSTALLED } from './lib/project.mjs';

const { links, stays, icons } = INSTALLED;
const KEEPS = 'a phone that has the page on its Home Screen keeps what it was given';

export function check({ files: [file] }) {
  if (file.path === 'src/page/index.html') {
    const all = [...file.text.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => tag);
    return Object.entries(links).flatMap(([rel, address]) => {
      const found = all.filter((tag) => tag.toLowerCase().includes(`rel="${rel}"`));
      return found.length === 1 && found[0].includes(`href="${address}"`) ? [] : [{ message: `has to name its ${rel} once, as <link rel="${rel}" href="${address}">; ${KEEPS}` }];
    });
  }
  if (!file.path.endsWith('.webmanifest')) return [];
  let said;
  try { said = JSON.parse(file.text); } catch { return [{ message: 'cannot be read as JSON' }]; }
  const out = file.path === `src/page${links.manifest}` ? [] : [{ message: `is another manifest; the one there is stays at src/page${links.manifest}, for ${KEEPS}` }];
  for (const [field, value] of Object.entries(stays)) if (said[field] !== value) out.push({ message: `has to say "${field}": "${value}"; ${KEEPS}` });
  if (JSON.stringify((said.icons ?? []).map(({ src }) => src).sort()) !== JSON.stringify(icons)) out.push({ message: `has to name the icons ${icons.join(' and ')} and no other; change the picture, for ${KEEPS}` });
  for (const { src, sizes, type } of said.icons ?? []) {
    const side = src?.match(/\d+/)?.[0];
    if (sizes !== `${side}x${side}` || type !== 'image/png') out.push({ message: `has to say of ${src} "sizes": "${side}x${side}" and "type": "image/png", or a phone may take another` });
  }
  return out;
}
