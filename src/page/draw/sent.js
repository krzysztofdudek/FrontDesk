import { sent as words } from '../../words/sentences/sent.js';
import { consent } from '../../words/sentences/consent.js';
import { home } from '../../words/sentences/home.js';
import { unseenMark } from './letters.js';
import { fileRow, goneRow, sizeOf } from './files.js';
import { prose } from './prose.js';
import { b, br, div, el, icon, label, note, p, press, shape, whose } from './parts.js';
import { say } from './say.js';
import { atOf } from './when.js';

const OUTCOMES = { went: ['ok', '', words.wentOut], begun: ['way', '', words.begun], unknown: ['dunno', 'am', words.unknown] };
function outcomeOf({ is, at }, now) {
  const [sign, look, sentence] = OUTCOMES[is];
  return { sign, look, says: say(sentence, { time: at === null ? '' : atOf(at, now) }) };
}
/** Each word may stand anywhere in it. */
function isFound(one, find, now) {
  if (one.unknown) return find.trim() === '';
  const all = [one.to, one.place, one.title, one.project, one.area, one.item, one.text, ...one.files.map(({ name }) => name), outcomeOf(one.outcome, now).says.join('')].filter(Boolean).join(' ').toLowerCase();
  return find.toLowerCase().split(/\s+/).every((word) => all.includes(word));
}
function rowOf(one, now) {
  if (one.unknown) return div('row', [div('gr', [p('', [home.unknownEntry])])], { key: `sent ${one.id}` });
  const { sign, look, says } = outcomeOf(one.outcome, now);
  return press('letter', one.id, 'row', [shape(sign), div('gr', [b([whose(one.area), one.to]), el('small', '', [one.title]), el('small', look, says)]), icon('chevR', 's')], { key: `sent ${one.id}` });
}

/** What the page cannot know stands above the list, always. */
export function sentList({ rows, find }, now) {
  const found = (rows ?? []).filter((one) => isFound(one, find, now));
  return [
    p('fine', [words.cannotKnow], { key: 'cannot know' }),
    rows === null ? [70, 88].map((n) => div(`sk w${n}`)) : rows.length === 0 ? p('fine', [words.nothing]) : div('field', [el('input', '', [], { key: 'field find-sent', field: 'find-sent', text: find, placeholder: words.find, label: words.find })], { key: 'box find-sent' }),
    found.length ? div('panel rows', found.map((one) => rowOf(one, now))) : rows?.length ? p('fine', [words.none]) : null,
  ];
}

export function letterText({ one }, now) {
  if (one === null) return [div('sk w70'), div('sk w88')];
  const { sign, look, says } = outcomeOf(one.outcome, now);
  /** Under the title it is a sentence by itself. */
  return [
    note(look, sign, one.outcome.is === 'went' ? say(words.wentOutOne, { time: atOf(one.outcome.at, now) }) : says),
    p('small', [words.to, ': ', b([one.to]), br(), one.place, br(), words.from, ' ', whose(one.area), one.project, br(), say(words.agreed, { time: atOf(one.agreed, now), number: one.item })]),
    one.unseen > 0 ? note('am', 'wait', say(consent.unseen, { n: one.unseen, mark: unseenMark() })) : null,
    div('raw', [div('md', prose(one.text))]),
    one.files.length ? div('', [label([words.went]), div('panel rows', one.files.map((file) => file.gone ? goneRow({ file: file.file, why: `${sizeOf(file.file.bytes)} · ${words.fileGone}` }) : fileRow(file)))]) : null,
    p('small', [words.agentSaid], { key: 'agent said' }),
  ];
}
