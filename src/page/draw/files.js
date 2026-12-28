import { fileOf } from '../../shared/both/address.js';
import { common } from '../../words/sentences/common.js';
import { files as words, question } from '../../words/sentences/question.js';
import { b, button, div, el, icon, meter, press, span } from './parts.js';
import { say } from './say.js';

/** The size of a file as people say it. */
export function sizeOf(bytes) {
  const [n, unit] = bytes < 1e6 ? [Math.max(1, Math.round(bytes / 1e3)), 'KB'] : bytes < 1e7 ? [Math.round(bytes / 1e5) / 10, 'MB'] : bytes < 1e9 ? [Math.round(bytes / 1e6), 'MB'] : [Math.round(bytes / 1e8) / 10, 'GB'];
  return `${n}\u00a0${unit}`;
}
const iconOf = ({ picture, page, file }) => picture ? 'pic' : page ? 'page' : file.type.startsWith('video/') ? 'film' : 'doc';

/** A picture and a page to click open here. Anything else is opened by the device. */
const lookAt = ({ file, picture, page }) => picture || page ? button('look', file.sha256, [common.look], 'sm') : button('open-file', file.sha256, [common.look], 'sm');

export function fileRow(shown) {
  const { file, there, got, differs } = shown;
  const lost = got?.is === 'lost';
  const coming = got?.is === 'coming';
  const does = there ? lookAt(shown) : coming ? button('stop-fetch', file.sha256, [common.stop], 'sm quiet') : button('fetch', file.sha256, [lost ? words.askAgain : words.get], 'sm');
  const parts = got && { part: got.part, parts: got.parts, done: Math.round(got.done / 1e6), all: sizeOf(file.bytes) };
  const more = lost ? say(words.partMissing, parts) : coming ? say(words.progress, parts) : got ? [words.whole] : null;
  return div(`row${lost ? ' lost' : ''}${differs ? ' new' : ''}`, [
    icon(iconOf(shown)),
    div('gr', [b([file.name]), el('small', '', [sizeOf(file.bytes), file.says ? ` · ${file.says}` : null]), differs ? el('small', 'am', [words.another]) : null, more ? el('small', lost ? 'am' : '', more) : null, coming ? meter(Math.round((got.part - 0.7) / got.parts * 100)) : null]),
    does,
  ], { key: `file ${file.sha256}` });
}
/** One that went out with the text when the person saw it, or lay beside it, and is gone. */
export const goneRow = ({ file, why }) => div('row new', [icon('doc'), div('gr', [b([span('rep', [file.name])]), el('small', 'am', [why])])], { key: `gone ${file.sha256}` });
export const pictures = (shown) => shown.length ? div('pics', shown.map(({ file }) => el('figure', '', [
  press('look', file.sha256, '', [el('img', '', [], { src: fileOf(file), alt: file.says ?? file.name })], { label: `${question.enlarge}: ${file.says ?? file.name}` }), el('figcaption', '', [file.says ?? file.name]),
])), { key: 'pictures' }) : null;

/** An agent's page runs in a frame that is shut off from this one and from everything else. */
export const opened = ({ file, page }) => page ? el('iframe', 'page', [], { src: fileOf(file), sandbox: 'allow-scripts', label: file.name }) : el('img', '', [], { src: fileOf(file), alt: file.says ?? file.name });
