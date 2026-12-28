import { common } from '../../words/sentences/common.js';
import { calls } from '../../words/sentences/calls.js';
import { alarms, given, home, more } from '../../words/sentences/home.js';
import { became } from '../../words/sentences/became.js';
import { computers } from '../../words/sentences/computers.js';
import { choiceOf } from './answer.js';
import { alarmRoom, messagesRoom, messagesRow } from './alarms.js';
import { answersRoom } from './answers.js';
import { computersRoom, computersRow } from './computers.js';
import { compareRoom, compareTitle, deviceNamed, keysRoom } from './keys.js';
import { b, block, button, div, el, icon, link, note, p, press, shape, span, whose } from './parts.js';
import { say } from './say.js';
import { bandOf } from './talk.js';
import { atOf } from './when.js';
import { own } from '../../shared/both/own.js';

/** Only a browser that can be called has a switch that moves. */
const MOVES = ['on', 'unsure', 'off'];
const noticeRow = (is) => div('row', [icon('bell'), div('gr', [b([calls.title]), el('small', '', [own(calls, is)])]), el('button', 'switch', [], { act: 'notice', role: 'switch', checked: MOVES.includes(is) && is !== 'off', label: calls.title, off: !MOVES.includes(is) })]);

function moreRoom({ last, messages, computers: machines, notice, keys, runs, owner }) {
  return [
    block('', [press('go', 'answers', 'row', [icon('doc'), div('gr', [b([common.yourAnswers]), el('small', '', [last ?? given.noneYet])]), icon('chevR', 's')]), messages ? messagesRow(messages) : null, machines ? computersRow(machines) : null, press('go', 'keys', 'row', [icon('key'), div('gr', [b([common.yourKeys]), el('small', '', [keys.map(deviceNamed).join(', ')])]), icon('chevR', 's')])]),
    notice ? block('', [noticeRow(notice)]) : null,
    runs ? null : p('small', say(more.runsThis, { person: owner })),
  ];
}

const ROOMS = {
  more: { title: () => common.more, back: null, inside: moreRoom }, keys: { title: () => common.yourKeys, back: ['more', common.more], inside: keysRoom },
  /** Jobs come and go there by themselves. */
  computers: { title: () => computers.title, back: ['more', common.more], inside: computersRoom, look: 'room holds' },
  compare: { title: compareTitle, back: ['keys', common.yourKeys], inside: compareRoom },
  answers: { title: () => common.yourAnswers, back: ['more', common.more], inside: answersRoom }, messages: { title: () => alarms.title, back: ['more', common.more], inside: messagesRoom },
  alarm: { title: ({ alarm }) => alarm.title, back: ['messages', alarms.title], inside: alarmRoom },
};
export function room(seen) {
  const { room: shown, now } = seen;
  const { title, back, inside, look = 'room' } = ROOMS[shown.place];
  const [to, name] = back ?? ['home', shown.led ? common.talk : common.answers];
  return el('section', 'talk', [
    el('header', 'head', [press('go', to, 'back', [icon('chevL'), name])]), bandOf(seen),
    div(look, [el('h1', '', [title(shown)]), shown.loading ? null : inside(shown, now)], { scrolls: 'room', key: ['room', shown.place, shown.alarm?.id].filter(Boolean).join(' ') }),
  ], { key: ['room', shown.place].join(' ') });
}
