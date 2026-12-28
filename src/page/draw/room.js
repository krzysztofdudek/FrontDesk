import { common } from '../../words/sentences/common.js';
import { calls } from '../../words/sentences/calls.js';
import { alarms, given, home, missing, more } from '../../words/sentences/home.js';
import { became } from '../../words/sentences/became.js';
import { computers } from '../../words/sentences/computers.js';
import { choiceOf } from './answer.js';
import { alarmRoom, messagesRoom, messagesRow } from './alarms.js';
import { answersRoom } from './answers.js';
import { letterText, sentList } from './sent.js';
import { tabs } from './tabs.js';
import { sent } from '../../words/sentences/sent.js';
import { computersRoom, computersRow } from './computers.js';
import { b, block, button, div, el, icon, link, note, p, press, shape, span, whose } from './parts.js';
import { say } from './say.js';
import { bandOf } from './talk.js';
import { atOf } from './when.js';
import { own } from '../../shared/both/own.js';

/** Only a browser that can be called has a switch that moves. */
const MOVES = ['on', 'unsure', 'off'];
const noticeRow = (is) => div('row', [icon('bell'), div('gr', [b([calls.title]), el('small', '', [own(calls, is)])]), el('button', 'switch', [], { act: 'notice', role: 'switch', checked: MOVES.includes(is) && is !== 'off', label: calls.title, off: !MOVES.includes(is) })]);

function moreRoom({ tabs: hasTabs, last, messages, computers: machines, notice, runs, owner }) {
  return [
    block('', [press('go', 'answers', 'row', [icon('doc'), div('gr', [b([common.yourAnswers]), el('small', '', [last ?? given.noneYet])]), icon('chevR', 's')]),
      hasTabs ? null : press('go', 'sent', 'row', [icon('send'), div('gr', [b([sent.title]), el('small', '', [sent.under])]), icon('chevR', 's')]), messages ? messagesRow(messages) : null, machines ? computersRow(machines) : null]),
    notice ? block('', [noticeRow(notice)]) : null,
    runs ? null : p('small', say(more.runsThis, { person: owner })),
  ];
}

const missingRoom = ({ what }) => [p('fine', [own(missing, `${what}Why`)])];
const ROOMS = {
  missing: { title: ({ what }) => own(missing, what), back: null, inside: missingRoom },
  sent: { title: null, back: ['more', common.more], inside: sentList, look: 'scr agents' },
  letter: { title: ({ one }) => one?.title ?? sent.title, back: ['sent', sent.title], inside: letterText },
  more: { title: () => common.more, back: null, inside: moreRoom },
  /** Jobs come and go there by themselves. */
  computers: { title: () => computers.title, back: ['more', common.more], inside: computersRoom, look: 'room holds' },
  answers: { title: () => common.yourAnswers, back: ['more', common.more], inside: answersRoom }, messages: { title: () => alarms.title, back: ['more', common.more], inside: messagesRoom },
  alarm: { title: ({ alarm }) => alarm.title, back: ['messages', alarms.title], inside: alarmRoom },
};
export function room(seen) {
  const { room: shown, now } = seen;
  const { title, back, inside, look = 'room' } = ROOMS[shown.place];
  const [to, name] = back ?? ['home', shown.led ? common.talk : common.answers];
  /** Beside the agents, Sent is a tab and no room of More. */
  const isTab = shown.place === 'sent' && shown.tabs;
  return el('section', 'talk', [
    el('header', 'head', isTab ? [tabs('sent'), press('go', 'more', 'tap', [common.more])] : [press('go', to, 'back', [icon('chevL'), name])]), bandOf(seen),
    div(look, [title === null ? isTab ? null : el('h1', '', [sent.title]) : el('h1', '', [title(shown)]), shown.loading ? null : inside(shown, now)], { scrolls: 'room', key: ['room', shown.place, shown.alarm?.id].filter(Boolean).join(' ') }),
  ], { key: ['room', shown.place].join(' ') });
}
