import { isFence, linesOf } from '../../shared/both/marks.js';
import { finishedForGood } from './letters.js';
import { b, div, el, p, span } from './parts.js';

/** What an agent wrote, with a few marks of its own: headings, lists, tables, code and bold. A link is its words with the address behind them. Nothing in it can be pressed, opened or fetched. */

/** The pieces of a line that a mark holds, and those between them as they are. */
const split = (text, mark, held, between) => text.split(mark).flatMap((one, at) => at % 2 === 0 ? between(one) : [held(one)]);
const LINK = /(!?\[[^[\]\n]*\]\([^()\s]+\))/;
const linked = (one) => {
  const [words, address] = one.replace(/^!?\[/, '').slice(0, -1).split('](');
  return span('', [words === '' || words === address ? null : `${words} `, span('adr', [words === '' || words === address ? address : `(${address})`])]);
};
const links = (text) => split(text, LINK, linked, (one) => [one]);
const bolds = (text) => split(text, /\*\*(?=\S)([^*\n]+?)(?<=\S)\*\*/, (one) => b(links(one)), links);
const inLine = (text) => split(text, /`([^`\n]+)`/, (one) => el('code', '', [one]), bolds);

const HEADING = /^(#{1,6})[ \t]+(?=\S)/;
const ITEM = /^[ \t]*(?:[-*]|(\d{1,9})\.)[ \t]+(?=\S)/;
const ROW = /^[ \t]*\|/;
const RULE = /^[\s|:-]+$/;
const cellsOf = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((one) => one.trim());
const isTable = (line, next) => ROW.test(line) && next !== undefined && RULE.test(next) && next.includes('-');

/** Each row names its headings once more, so a table may become so many times as long as it was written. No real one does. */
const REPEATED_MOST = 8;
const lettersOf = (all) => all.reduce((so, one) => so + one.length, 0);
/** On a narrow screen each row is a block of its own, and then every cell needs its heading. */
function tableOf(lines) {
  const [head, , ...rows] = lines;
  const names = cellsOf(head);
  if (lettersOf(names) * rows.length > REPEATED_MOST * lettersOf(lines)) return p('', inLine(lines.join('\n')));
  return div('grid', [el('table', '', [
    el('thead', '', [el('tr', '', names.map((one) => el('th', '', inLine(one))))]),
    el('tbody', '', rows.map((row) => el('tr', '', cellsOf(row).map((one, at) => el('td', '', [el('u', '', inLine(names[at] ?? '')), span('', inLine(one))]))))),
  ])]);
}
function listOf(items) {
  const isCounted = ITEM.exec(items[0])[1] !== undefined;
  return el(isCounted ? 'ol' : 'ul', '', items.map((one) => el('li', '', inLine(one.replace(ITEM, '')), isCounted ? { number: Number(ITEM.exec(one)[1]) } : {})));
}
const isSameList = (one, other) => ITEM.test(other) && (ITEM.exec(one)[1] === undefined) === (ITEM.exec(other)[1] === undefined);
const headingOf = (line) => el(`h${Math.min(4, HEADING.exec(line)[1].length + 1)}`, '', inLine(line.replace(HEADING, '')));
/** The name of the language stands there too: whoever signs sees every word. */
const codeOf = (lines) => { const name = lines[0].slice(3).trim(); return el('pre', '', [name === '' ? null : span('adr', [name]), lines.slice(1).filter((line, at, all) => at < all.length - 1 || !isFence(line)).map((line) => span('', [line === '' ? ' ' : line]))]); };

function read(text) {
  const lines = linesOf(text);
  const out = [];
  let at = 0;
  /** The lines from here for which it still holds. */
  const take = (holds) => { const from = at; while (at < lines.length && holds(lines[at], at - from)) at += 1; return lines.slice(from, at).map(({ line }) => line); };
  while (at < lines.length) {
    const { line, inCode } = lines[at];
    if (inCode) out.push(codeOf(take((one, n) => one.inCode && !(n > 1 && isFence(lines[at - 1].line)))));
    else if (line.trim() === '') at += 1;
    else if (HEADING.test(line)) { out.push(headingOf(line)); at += 1; }
    else if (isTable(line, lines[at + 1]?.line)) out.push(tableOf(take((one) => ROW.test(one.line))));
    else if (ITEM.test(line)) out.push(listOf(take((one) => isSameList(line, one.line))));
    else out.push(p('', inLine(take((one, n) => n === 0 || !(one.inCode || one.line.trim() === '' || HEADING.test(one.line) || ITEM.test(one.line) || isTable(one.line, lines[at + 1]?.line))).join('\n'))));
  }
  return out;
}
/** The whole page is drawn anew each second, and a talk may be long. So each text is read once, and gives the same elements until too many others came. */
const known = new Map();
const KNOWN_MOST = 5000;
export function prose(text) {
  if (!known.has(text)) {
    if (known.size >= KNOWN_MOST) known.clear();
    known.set(text, read(text).map(finishedForGood));
  }
  return known.get(text);
}
/** One line without any mark, which can stand inside a sentence. */
export const isPlain = (text) => { const [one, ...more] = text.includes('\n') ? [] : prose(text); return one?.tag === 'p' && more.length === 0 && one.children.every((child) => typeof child === 'string'); };
/** Whether it begins with a mark, so that its first line names it and not its last. */
const isMarked = (text) => { const [line = '', next] = text.split('\n'); return HEADING.test(line) || ITEM.test(line) || isFence(line) || isTable(line, next); };
/** Enough of a paragraph to tell which one is meant: of a letter its last line, because the first is often only a name. */
export const beginningOf = (paragraph) => {
  const lines = paragraph.split('\n');
  return (isMarked(paragraph) ? lines.find((line) => !isFence(line)) ?? '' : lines.at(-1)).replace(/[#|*`]/g, ' ').trim().split(/\s+/).slice(0, 5).join(' ');
};
