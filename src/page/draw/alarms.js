import { common } from '../../words/sentences/common.js';
import { alarms, trouble } from '../../words/sentences/home.js';
import { b, button, div, el, icon, note, p, press, shape, span, strip, whose } from './parts.js';
import { prose } from './prose.js';
import { say } from './say.js';
import { dotted } from './talk.js';
import { atOf, dateOf, hourOf, isToday } from './when.js';

const signOf = ({ over }) => over === null ? 'bad' : 'ok';
const lineOf = ({ area, from, since, over }, now) => [whose(area), from, ' · ', over === null ? atOf(since, now) : say(alarms.over, { time: atOf(over, now) })];

/** One line above the talk, however many there are. */
export function alarmLine({ all, bad }, now) {
  const [one] = all;
  const [look, sign] = bad ? ['bad', 'bad'] : ['', 'ok'];
  if (all.length === 1) return strip('alarm', look, sign, [one.title], lineOf(one, now), 'alarm', one.id);
  return strip('alarm', look, sign, say(trouble.broken, { n: all.length }), [all.map(({ title }) => title).join(' · ')], 'go', 'messages');
}

const openedWords = (opened, now) => isToday(opened, now) ? say(alarms.opened, { time: hourOf(opened, now) }) : say(alarms.openedOn, { day: dateOf(opened, now) });
const rowOf = (one, now) => press('alarm', one.id, 'row', [
  shape(signOf(one)), div('gr', [b([one.title]), el('small', '', lineOf(one, now)), one.unread ? el('small', 'am', [alarms.notOpened]) : el('small', '', openedWords(one.opened, now))]), icon('chevR', 's'),
], { key: `alarm ${one.id}` });
export const messagesRoom = ({ rows }, now) => rows.length ? div('panel rows', rows.map((one) => rowOf(one, now))) : p('fine', [alarms.empty]);

export function alarmRoom({ alarm: one }, now) {
  const time = one.over === null ? null : atOf(one.over, now);
  return [
    p('who', [whose(one.area), b([one.from]), ' · ', say(alarms.since, { time: atOf(one.since, now) })]),
    one.text === '' ? null : div('ctx md', prose(one.text)),
    time !== null ? note('ok', 'ok', say(alarms.isOver, { time })) : one.old ? note('am', 'dunno', [alarms.nobodySaid]) : null,
    time !== null ? null : one.tells ? button('tell-alarm', one.id, [alarms.tell], 'go wide') : button('copy-alarm', one.id, [icon('copy', 's'), common.copyForAgent], 'go wide'),
  ];
}
/** The row under More. */
export const messagesRow = ({ unread, any }) => press('go', 'messages', 'row', [icon('warn'), div('gr', [b([alarms.title]), unread ? el('small', 'bad', say(alarms.unopened, { n: unread })) : el('small', '', [any ? alarms.allOpened : alarms.nothing])]), icon('chevR', 's')]);
