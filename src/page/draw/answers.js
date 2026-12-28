import { given as words } from '../../words/sentences/home.js';
import { answered } from './answer.js';
import { afterAnswer, entryOf } from './talk.js';
import { b, br, div, el, p, whose } from './parts.js';
import { say } from './say.js';
import { dateOf, dayWords } from './when.js';

/** Each word may stand anywhere: in the area, the project, the question, the choice as it is drawn here, or what was written. */
function isFound({ area, project, title, answer, words: written }, find) {
  const all = [area, project, title, answered(answer), written].filter(Boolean).join(' ').toLowerCase();
  return find.toLowerCase().split(/\s+/).every((word) => all.includes(word));
}
function rowOf({ id, area, project, title, answer, words: written, at, as }, now) {
  const chosen = answered(answer);
  return div('row old', [div('gr', [el('small', '', [whose(area), project, ' · ', dayWords(at, now)]), b([title]), p('', [chosen, chosen && written ? br() : null, written]), as ? afterAnswer(as, now) : null])], { key: `given ${id}` });
}
export function answersRoom({ rows, find, putOff = [] }, now) {
  const found = rows.filter((one) => isFound(one, find));
  return [
    putOff.length ? div('did', putOff.map((one) => entryOf(one, now)), { key: 'put off' }) : null,
    rows.length === 0 ? p('fine', [words.empty]) : div('field', [el('input', '', [], { key: 'field find', field: 'find', text: find, placeholder: words.find, label: words.find })], { key: 'box find' }),
    found.length ? div('panel rows', found.map((one) => rowOf(one, now))) : rows.length ? p('fine', [words.none]) : null,
  ];
}
