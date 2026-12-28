import { common, finger as fingerWords } from '../../words/sentences/common.js';
import { became } from '../../words/sentences/became.js';
import { consent } from '../../words/sentences/consent.js';
import { files as fileWords } from '../../words/sentences/question.js';
import { alarms, home } from '../../words/sentences/home.js';
import { gate, keys } from '../../words/sentences/keys.js';
import { marked } from '../../shared/both/letters.js';
import { ask } from './ask.js';
import { opened, sizeOf } from './files.js';
import { adding, FIRST_DOORS } from './first-key.js';
import { digitsOf, removedOf } from './keys.js';
import { finished } from './letters.js';
import { listScreen, lists } from './list.js';
import { list } from '../../words/sentences/list.js';
import { b, block, br, button, div, el, icon, label, note, p, press, shape, span } from './parts.js';
import { prose } from './prose.js';
import { room } from './room.js';
import { plain, say } from './say.js';
import { talk } from './talk.js';
import { atOf, dateOf, hourOf } from './when.js';
import { own } from '../../shared/both/own.js';

const REMOVED_FROM = { phone: gate.fromPhone, tablet: gate.fromTablet, computer: gate.fromLaptop };
const DOORS = {
  ...FIRST_DOORS,
  /** An iPhone calls only from a page on the Home Screen, so the way there comes before the key. */
  'home-first': () => [el('h1', '', [gate.homeFirst]), p('', [gate.homeCalls]), block('', [['share', gate.tapShare], ['desk', gate.openThere]].map(([sign, says]) => div('row', [icon(sign), div('gr', [b([says])])]))), div('acts', [button('stay-here', null, [gate.goOnHere], 'quiet')])],
  'no-key': ({ address, back }) => [
    el('h1', '', [gate.cannotMake]), p('', [gate.willHelp]),
    block('', [
      press('copy', address, 'row', [icon('page'), div('gr', [b([gate.otherBrowser]), el('small', '', [gate.whichBrowser])]), icon('copy', 's')]),
      div('row', [icon('lock'), div('gr', [b([gate.setLock]), el('small', '', [gate.noLock])])]),
    ]),
    back ? div('acts', [button('leave-door', null, [common.back], 'quiet')]) : null,
  ],
  'no-site': ({ address }) => [el('h1', '', [gate.noKeysAt]), p('', say(gate.sharedName, { address })), p('', [gate.ownName]), button('copy-for-agent', plain(gate.siteForAgent, { address }), [icon('copy', 's'), common.copyForAgent], 'wide')],
  stranger: ({ again = false, early, waiting = null }) => [el('h1', '', [again ? gate.touchAgain : gate.opensWithKey]), p('', [again ? gate.keyFound : gate.maybeHere]), button('sign-in', null, [icon('key', 's'), gate.signIn], 'go wide'), button('add-device', null, [gate.addThis], 'wide'), adding({ early }), waiting && div('acts', [button('back-to-digits', null, [common.back], 'quiet')])],
  device: ({ digits }) => [el('h1', '', [gate.typeThere]), p('', [gate.where]), div('panel', [digitsOf(digits)]), note('', 'way', [gate.waiting]), div('acts', [button('leave-door', null, [common.back], 'quiet')])],
  removed: ({ at, from, early }, now) => [el('h1', '', [gate.removed]), p('', say(own(REMOVED_FROM, from) ?? gate.fromPhone, { day: dateOf(at, now), time: hourOf(at, now) })), button('add-device', null, [gate.addThis], 'wide'), early ? adding({ early }) : null],
};
const doorOf = (door, now) => div('gate', [div('top', [span('mark', [icon('desk'), common.name])]), div('box', (own(DOORS, door.kind) ?? DOORS.stranger)(door, now))], { key: `door ${door.kind}`, scrolls: 'door' });

const TOASTS = {
  copied: () => [common.copied], copiedForAgent: () => [common.copiedForAgent], copiedForArea: (values) => say(common.copiedForArea, values), notConfirmed: () => [common.notConfirmed], notSent: () => [common.notSent], cannotTell: () => [common.cannotTell], takenBack: () => [became.takenBack],
  haveSecond: () => [keys.haveSecond], staysUnderMore: () => [keys.staysUnderMore], nothingLetIn: () => [keys.nothingLetIn], isRemoved: removedOf,
};

function viewerOf(shown, now) {
  const [title, inside, below] = shown.is === 'signed'
    ? [say(consent.signedAt, { time: atOf(shown.at, now) }), div('signed', [
      p('small', [consent.to, ': ', b([shown.agree.to]), br(), shown.agree.place]), div('raw', [div('md', prose(shown.agree.text))]),
      shown.files.length ? [label([fileWords.goesOut]), div('panel rows', shown.files.map((file) => div('row', [icon('doc'), div('gr', [b([file.name]), el('small', '', [sizeOf(file.bytes)])])])))] : null,
    ]), null]
    : [[shown.file.name], opened(shown), shown.file.says];
  return div('viewer', [div('vt', [b(title), press('close-viewer', null, 'tap', [common.close])]), div('vb', [inside]), below ? p('', [below]) : null], { key: 'viewer' });
}

/** The window that asks for a face or a finger is the device's own. Behind it the page says what it is for. */
const KEY_WINDOWS = ['keyFor', 'secondKept'];
const FINGER_TITLES = { consent: fingerWords.signing };
const fingerOf = ({ why, address }, device) => div('veil', [div('os', [
  icon(KEY_WINDOWS.includes(why) ? 'key' : device === 'phone' ? 'face' : 'finger'), b([KEY_WINDOWS.includes(why) ? fingerWords.makeKey : own(FINGER_TITLES, why) ?? fingerWords.itIsYou]), span('', say(own(fingerWords, why) ?? '', { address })),
])], { key: 'finger' });

export const draw = (seen) => finished(screen(seen), seen.resting);
/** The whole screen. What lies under something else is there and cannot be reached, by a finger, a key or a voice. */
function screen(seen) {
  const { device, now, door, toast, finger, viewer } = seen;
  const over = [toast ? div('toast', [shape('ok'), TOASTS[toast.name](toast.values)], { key: 'toast', role: 'status' }) : null, viewer ? viewerOf(viewer, now) : null, finger ? fingerOf(finger, device) : null];
  if (door) return el('div', 'page', [doorOf(door, now), over], { device, asks: false, some: false });
  const who = { runs: seen.runs, owner: seen.owner };
  const covered = viewer !== null || finger !== null;
  const under = (one, is) => is ? { ...one, inert: true } : one;
  return el('div', 'page', [
    under(seen.talk ? talk(seen) : room(seen), covered || (device === 'phone' && seen.hasAsk)),
    under(div('col', [seen.list ? listScreen(seen.list, who, now) : ask(seen.ask, now, device), seen.next ? div('next', [lists(seen.next, who, now, seen.ask.is === 'none' ? null : list.next)], { scrolls: 'next' }) : null], { key: 'column' }), covered),
    over,
  ], { device, asks: seen.hasAsk, some: seen.hasSome });
}
/** The title of the tab. Beside the name stands how many wait, when somebody knows. */
export const titleOf = ({ waits }) => waits ? `(${waits}) ${common.name}` : common.name;
const behind = (before) => before.trim() === '' ? '' : `${before}\n`;
/** What the field begins with when somebody writes about a question to the coordinator. */
export const aboutWords = ({ title, words, before = '' }) => `${behind(before)}${plain(home.about, { title: marked(title) })} ${words}`;
/** The same about something that is broken. */
export const alarmWords = ({ title, from, since, before = '' }, now) => `${behind(before)}${plain(alarms.about, { title: marked(title), from: marked(from), time: atOf(since, now) })}`;
