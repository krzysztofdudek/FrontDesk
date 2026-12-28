import { dayOf } from '../../shared/both/hours.js';
import { stripSeen } from './alarms.js';
import { entriesOf, hasLead, rowIdOf } from './answering.js';
import { becameOf, isConsent, stopWaits } from './became.js';
import { canBeTakenBack } from './question.js';
import { noticeSeen } from './notice.js';
import { awayOf, deskHour, draftOf, holdsUp, isAlive, isLed, isTalkLost, noRoomIn } from './step.js';
import { areaNamed } from './talking.js';
import { apartOf, isCertain, rowsOf, waitingOf } from './waits.js';
import { answersOf } from '../../shared/both/answers.js';
import { own } from '../../shared/both/own.js';

export const runsOf = ({ given }) => given !== null && given.you.runs === true;

/** What keeps the page from knowing or doing everything, above the talk and above every room. */
export function bandSeen(state) {
  const { given } = state;
  const away = awayOf(state);
  if (away) return [away];
  if (given === null) return [];
  return given.full === true ? [holdsUp(state)] : [];
}

const NEWS = { 'does-not-count': 'bad', 'not-read': 'am', 'went-back': 'am', withdrawn: 'am' };
/** What a desk of 0.1.8 still says of keys, which this page knows nothing about. */
const OF_KEYS = ['new-key', 'second-key'];
/** What must not be missed stands above the talk until somebody opens it. A kind without words here is told as one. */
export const newsSeen = ({ given, hidden }) => given.news.filter(({ id, code }) => !OF_KEYS.includes(code) && !Object.hasOwn(hidden, id)).map((one) => ({ ...one, known: Object.hasOwn(NEWS, one.code), look: one.weak === true ? 'am' : own(NEWS, one.code) ?? 'am' }));

export function pinSeen(state, wherever = false) {
  const rows = waitingOf(state);
  const [first] = rows;
  const odd = state.given.odd.length;
  if (state.device !== 'phone' && !wherever) return null;
  if (!first) return odd > 0 ? { n: 0, odd } : null;
  const { item } = first;
  return { n: rows.length, odd, id: first.id, area: apartOf(state, item), title: item.shown.text, stands: Boolean(item.shown.stands), project: item.project, since: item.since, due: dueOf(state, item), asOf: isAlive(state) ? null : state.heard };
}
const dueOf = (state, { shown }) => shown.by ? { at: shown.by, past: Date.parse(shown.by) <= deskHour(state) } : null;

const answerText = ({ question, pick, words }) => ({ kind: question.kind, options: answersOf(question), option: pick === null ? null : answersOf(question)[pick - 1] ?? null, words });

/** Where the question of this answer waits, unless it stands open beside the talk. */
/** Whether its question waits again after an answer in words: beside what the agent said, or in another wording. */
function againOf(state, entry) {
  const row = rowsOf(state).find(({ id }) => id === rowIdOf(entry));
  return entry.replies?.length ? 'replied' : row && entry.pick === null && row.item.print !== entry.question.print ? 'rewritten' : null;
}
const waitsAt = (state, entry) => { const id = rowIdOf(entry); return rowsOf(state).some((row) => row.id === id) && (state.device === 'phone' || state.open?.id !== id) ? id : null; };
function answerSeen(state, entry) {
  const as = becameOf(entry, { at: deskHour(state), tells: hasLead(state, entry.question) ? 'coordinator' : !isLed(state) ? null : apartOf(state, entry.question) === null ? 'own-agent' : 'agent', row: waitsAt(state, entry), again: againOf(state, entry) });
  const became = own(state.stopping, entry.id) === 'waits' ? stopWaits(as, holdsUp(state)?.why) : as;
  const asked = !canBeTakenBack(entry.question);
  const changing = state.open?.entry === entry.id;
  return {
    is: 'answer', id: entry.id, title: entry.question.shown.text, area: apartOf(state, entry.question), project: entry.project, consent: isConsent(entry), off: became.off,
    answer: answerText(entry), files: entry.files,
    /** One that never left took the place of nothing. */
    before: entry.before && entry.code !== 'key-ended' && { answer: answerText({ ...entry, ...entry.before }), at: entry.before.at, both: asked && became.shape !== 'ring' },
    at: entry.said?.at ?? entry.at, became: { ...became, acts: changing ? [] : became.acts },
    replies: entry.replies ?? [],
  };
}
const areaOf = (state, { item }) => { const row = rowsOf(state).find((one) => one.item.item === item); return row ? apartOf(state, row.item) : null; };
export function entrySeen(state, entry, isAnswered) {
  switch (entry.kind) {
    case 'coordinator': return { is: 'coordinator', id: entry.id, text: entry.text };
    /** Once the coordinator has answered, nobody asks any more whether the words arrived. */
    case 'mine': return { is: 'mine', id: entry.id, text: entry.text, files: entry.files, state: isAnswered && !['here', 'sending', 'waits', 'unsure'].includes(entry.state) ? null : entry.state, held: entry.held ?? null, arrivedAt: entry.arrived ?? null, noRoom: entry.noRoom === true };
    case 'typed': return { is: 'typed', id: entry.id, text: entry.text, files: entry.files };
    case 'working': return { is: 'working', id: entry.id };
    case 'answer': return answerSeen(state, entry);
    case 'put-off': return { is: 'put-off', id: entry.id, until: entry.until, title: entry.title, area: areaOf(state, entry) };
    case 'second-key': return null;
    default: return { is: 'unknown', id: entry.id };
  }
}

/** A list of answers begins with the newest, each under its day. */
function newestFirst(log) {
  const days = [];
  for (const one of log) {
    if (one.is === 'day' || days.length === 0) days.unshift({ head: one.is === 'day' ? [one] : [], all: [] });
    if (one.is === 'day') continue;
    days[0].all.unshift(one);
  }
  return days.flatMap(({ head, all }) => [...head, ...all]);
}
function logSeen(state) {
  /** Words to one thread stand in the talk with it. */
  const entries = entriesOf(state).filter((one) => !one.to);
  const last = entries.findLastIndex(({ kind }) => kind === 'coordinator');
  let day = null;
  return entries.flatMap((entry, n) => {
    const seen = entrySeen(state, entry, n < last);
    if (!seen) return [];
    const today = entry.at ? dayOf(entry.at, state.zone) : day;
    if (today === day) return [seen];
    day = today;
    return [{ is: 'day', id: `day ${today}`, at: entry.at }, seen];
  });
}

export function footSeen(state) {
  if (!isLed(state)) return null;
  if (isTalkLost(state)) return { lost: state.given.noTalk };
  const [text, files] = [draftOf(state, 'say'), state.files.say ?? []];
  const area = areaNamed(state, text, files);
  return { area, noRoom: noRoomIn(state, 'say'), field: { id: 'say', text, files, arrow: state.given !== null && area === null && (text.trim() !== '' || files.length > 0) } };
}

export function talkSeen(state) {
  if (state.given === null) return { loading: true, alarm: null, news: [], pin: null, offer: false, log: [], empty: null, foot: footSeen(state) };
  const { given, device } = state;
  const rows = waitingOf(state);
  const log = isLed(state) ? logSeen(state) : newestFirst(logSeen(state));
  const quiet = rows.length === 0 && given.odd.length === 0;
  const nothing = !quiet ? null : isCertain(state) ? 'nothing' : 'cannot-tell';
  const first = given.first === true && rowsOf(state).length === 0;
  return {
    loading: false, alarm: stripSeen(state), news: newsSeen(state), pin: pinSeen(state), log,
    /** A device that calls nobody yet says so until the person has decided. */
    offer: !state.offered && noticeSeen(state) === 'off',
    empty: nothing === null ? null : log.length === 0 ? { is: first && nothing === 'nothing' ? 'first' : nothing, project: runsOf(state) ? null : given.projects[0] ?? null } : { is: nothing, inTalk: true },
    foot: footSeen(state), top: state.topAt,
    device,
  };
}

