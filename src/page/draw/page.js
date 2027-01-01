import { common } from '../../words/sentences/common.js';
import { became } from '../../words/sentences/became.js';
import { consent } from '../../words/sentences/consent.js';
import { files as fileWords } from '../../words/sentences/question.js';
import { alarms, gate, home } from '../../words/sentences/home.js';
import { marked } from '../../shared/both/letters.js';
import { ask } from './ask.js';
import { opened, sizeOf } from './files.js';
import { finished } from './letters.js';
import { listScreen, lists } from './list.js';
import { list } from '../../words/sentences/list.js';
import { b, block, br, button, div, el, icon, label, note, p, press, shape, span } from './parts.js';
import { prose } from './prose.js';
import { room } from './room.js';
import { plain, say } from './say.js';
import { talk } from './talk.js';
import { agentsScreen, agentTalk } from './agents.js';
import { atOf, dateOf, hourOf } from './when.js';

/** An iPhone calls only from a page on the Home Screen, so the way there is shown first. */
const homeFirst = () => div('gate', [div('top', [span('mark', [icon('desk'), common.name])]), div('box', [el('h1', '', [gate.homeFirst]), p('', [gate.homeCalls]), block('', [['share', gate.tapShare], ['desk', gate.openThere]].map(([sign, says]) => div('row', [icon(sign), div('gr', [b([says])])]))), div('acts', [button('stay-here', null, [gate.goOnHere], 'quiet')])])], { key: 'home first', scrolls: 'door' });

const TOASTS = {
  copied: () => [common.copied], copiedForAgent: () => [common.copiedForAgent], copiedForArea: (values) => say(common.copiedForArea, values), notConfirmed: () => [common.notConfirmed], notSent: () => [common.notSent], cannotTell: () => [common.cannotTell], timeOver: () => [common.timeOver], takenBack: () => [became.takenBack],
};

function viewerOf(shown, now) {
  const [title, inside, below] = shown.is === 'sent'
    ? [say(consent.agreedAt, { time: atOf(shown.at, now) }), div('agreed', [
      p('small', [consent.to, ': ', b([shown.agree.to]), br(), shown.agree.place]), div('raw', [div('md', prose(shown.agree.text))]),
      shown.files.length ? [label([fileWords.goesOut]), div('panel rows', shown.files.map((file) => div('row', [icon('doc'), div('gr', [b([file.name]), el('small', '', [sizeOf(file.bytes)])])])))] : null,
    ]), null]
    : [[shown.file.name], opened(shown), shown.file.says];
  return div('viewer', [div('vt', [b(title), press('close-viewer', null, 'tap', [common.close])]), div('vb', [inside]), below ? p('', [below]) : null], { key: 'viewer' });
}

export const draw = (seen) => finished(screen(seen), seen.resting);
/** The whole screen. What lies under something else is there and cannot be reached, by a finger, a key or a voice. */
function screen(seen) {
  const { device, now, toast, viewer } = seen;
  const over = [toast ? div('toast', [shape('ok'), TOASTS[toast.name](toast.values)], { key: 'toast', role: 'status' }) : null, viewer ? viewerOf(viewer, now) : null];
  if (seen.homeFirst) return el('div', 'page', [homeFirst(), over], { device, asks: false, some: false });
  const who = { runs: seen.runs, owner: seen.owner };
  const covered = viewer !== null;
  const under = (one, is) => is ? { ...one, inert: true } : one;
  return el('div', 'page', [
    under(mainOf(seen), covered || (device === 'phone' && seen.hasAsk)),
    under(div('col', seen.agentTalk && device === 'computer' && !seen.hasAsk ? [agentTalk(seen)] : [seen.list ? listScreen(seen.list, who, now) : ask(seen.ask, now, device), seen.next ? div('next', [lists(seen.next, who, now, seen.ask.is === 'none' ? null : list.next)], { scrolls: 'next' }) : null], { key: 'column' }), covered),
    over,
  ], { device, asks: seen.hasAsk, some: seen.hasSome });
}
/** The talk or the room that stands left, or alone on a phone. */
function mainOf(seen) {
  if (seen.agentTalk && seen.device !== 'computer') return agentTalk(seen);
  if (seen.agentsList) return agentsScreen(seen);
  return seen.talk ? talk(seen) : room(seen);
}
/** The title of the tab. Beside the name stands how many wait, when somebody knows. */
export const titleOf = ({ waits }) => waits ? `(${waits}) ${common.name}` : common.name;
const behind = (before) => before.trim() === '' ? '' : `${before}\n`;
/** What the field begins with when somebody writes about a question to the coordinator. */
export const aboutWords = ({ title, words, before = '' }) => `${behind(before)}${plain(home.about, { title: marked(title) })} ${words}`;
/** The same about something that is broken. */
export const alarmWords = ({ title, from, since, before = '' }, now) => `${behind(before)}${plain(alarms.about, { title: marked(title), from: marked(from), time: atOf(since, now) })}`;
