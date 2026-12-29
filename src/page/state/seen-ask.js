import { answerOf, entriesOf, hasLead, rowIdOf } from './answering.js';
import { isRefusal } from './became.js';
import { answerable } from './opening.js';
import { againstSeen, canBeTakenBack, hintOf } from './question.js';
import { unseenIn } from '../../shared/both/letters.js';
import { deskHour, draftOf, holdsUp, isAlive, isLed, noRoomIn } from './step.js';
import { apartOf, hoursOf, isCertain, isForNobody, isMine, isPutOff, othersOf, putOffOf, rowsOf, waitingOf } from './waits.js';
import { answersOf } from '../../shared/both/answers.js';
import { own } from '../../shared/both/own.js';

const dueOf = (state, { shown }) => shown.by ? { at: shown.by, past: Date.parse(shown.by) <= deskHour(state) } : null;

/** From this size a file comes in parts, and only when somebody asks for it. */
export const WHOLE_MOST = 40_000_000;
export function fileSeen({ fetched }, file) {
  const got = own(fetched, file.sha256) ?? null;
  const big = file.bytes > WHOLE_MOST;
  const parts = Math.ceil(file.bytes / WHOLE_MOST);
  return { file, picture: /^image\/(png|jpeg|gif|webp|avif)$/.test(file.type), page: file.type === 'text/html', big, there: !big || got?.is === 'here', got: big && got ? { is: got.is, part: got.part + 1, parts, done: got.part * WHOLE_MOST } : null };
}

/** What cannot be shown, with what an agent needs to find it. */
export const oddSeen = (state) => (state.given?.odd ?? []).map(({ why, project, at }) => ({ why, project, at, find: ['front-desk', project, why, at].join(' ') }));

export function rowSeen(state, row) {
  const { id, item } = row;
  const later = item.now.later ?? null;
  return { id, area: apartOf(state, item), title: item.shown.text, project: item.project, since: item.since, later, waitsFor: isMine(state, row) ? null : item.for, forNobody: isForNobody(row), due: dueOf(state, item), stands: item.shown.stands, quiet: isPutOff(row) || !(isMine(state, row) || isForNobody(row)) };
}

export function listSeen(state, skip) {
  const other = ({ id }) => id !== skip;
  const rows = waitingOf(state);
  const loading = state.given === null;
  return {
    loading, n: rows.length, certain: isCertain(state), hasQuestion: state.open !== null, led: isLed(state), odd: oddSeen(state),
    waits: rows.filter(other).map((row) => rowSeen(state, row)), putOff: putOffOf(state).map((row) => rowSeen(state, row)), others: othersOf(state).filter(other).map((row) => rowSeen(state, row)),
  };
}

function placeOf(state, id) {
  const rows = waitingOf(state);
  const at = rows.findIndex((row) => row.id === id);
  const of = rows.length;
  /** One that ended while it stood open is the last of the walk until the person leaves it. */
  if (at < 0 && state.open.end && of > 0) return { n: of + 1, of: of + 1 };
  return at >= 0 && of > 1 ? { n: at + 1, of } : null;
}

/** Of the answers that are the same at each question of a kind, the first is the one that most people will press. */
const optionsOf = (item, { was, mark, still }) => answersOf(item).map((option, at) => ({
  n: at + 1, option, letter: item.kind === 'decision' ? 'ABCD'[at] ?? null : null, was: was === at + 1, marked: mark?.n === at + 1,
  gold: !still && (item.kind === 'decision' ? Boolean(option.recommended) : at === 0),
}));

/** The parts of this question that were opened by a touch. */
const openedOf = ({ folds }, id) => Object.keys(own(folds, id) ?? {}).filter((name) => folds[id][name] === true);
const goesOut = (file) => file.goes_out === true;
export function askSeen(state) {
  const { open, given, device } = state;
  if (!open || given === null) return { is: 'none' };
  const head = { led: isLed(state), place: placeOf(state, open.id) };
  /** Beside the talk its line says it already. */
  const away = device === 'phone' ? holdsUp(state) : null;
  const { item, id, end } = open;
  const mine = isMine(state, open);
  const redo = open.entry === null ? null : answerOf(state, open.entry);
  const { shown } = item;
  const text = draftOf(state, id);
  const files = own(state.files, id) ?? [];
  const about = own(state.about, id) ?? null;
  const writing = text.trim() !== '' || files.length > 0 || about !== null;
  const seenText = shown.agree ? againstSeen(mine && !end ? own(state.saw, id)?.before ?? null : null, shown) : null;
  const long = item.kind === 'consent' || own(state.fits, id) === 'long';
  const drawn = optionsOf(item, { was: redo?.pick, mark: isAlive(state) ? state.mark : null, still: !mine });
  const canAnswer = answerable({ ...state, list: false }) !== null;
  const approves = drawn.find(({ option }) => option.code === 'approve') ?? null;
  const alive = isAlive(state);
  const wasRefused = redo !== null && isRefusal(redo);
  const later = item.now.later ?? null;
  return {
    is: 'question', id, head, item, device,
    askedBy: given.you.runs === true ? shown.asks ?? item.asks ?? null : null, stands: end || redo ? null : shown.stands, due: end ? null : dueOf(state, item),
    final: item.kind !== 'consent' && !canBeTakenBack(item) ? { says: shown.permanent_says ?? null } : null,
    area: apartOf(state, item), project: item.project,
    end: end && { ...end, ...endWords(state, end, text), project: item.project, late: open.late === true },
    waitsFor: mine ? null : item.for, nobody: !mine && isForNobody(open) ? { find: ['front-desk', item.item, 'for-nobody'].join(' ') } : null, mine, print: item.print, later: later && end === null ? later : null, copied: item.now.copied === true && mine && end === null && redo === null,
    spoke: redo || (end && !end.why.startsWith('over-')) ? null : spokeOf(state, id),
    text: seenText && { ...seenText, about, canRemark: canAnswer, unseen: unseenIn([shown.agree.text, shown.agree.to, shown.agree.place, ...shown.files.filter(goesOut).map(({ name }) => name)].join('\n')) },
    files: shown.files.map((file) => ({ ...fileSeen(state, file), differs: seenText?.files.has(file) === true, old: item.now.gone?.includes(file.sha256) === true })),
    options: item.kind === 'consent' ? [] : drawn, alive, long, near: own(state.fits, id) === 'near', sheet: state.sheet, isRedo: redo !== null, ticks: own(state.ticks, id) ?? [], opened: openedOf(state, id),
    below: state.below.id === id ? state.below : null,
    foot: !canAnswer ? null : {
      away,
      agreeing: item.kind === 'consent' && approves !== null && !writing && !(redo && !wasRefused) ? { read: own(state.read, id) === item.print, to: shown.agree.to, toDiffers: seenText.to !== null, files: shown.files.filter(goesOut).map(({ name }) => name) } : null,
      refuse: item.kind === 'consent' && !wasRefused ? drawn.find(({ option }) => option.code === 'drop') ?? null : null,
      about: about === null ? null : { paragraph: seenText.paragraphs.find(({ at }) => at === about)?.text ?? '' },
      field: { id, text, files, arrow: text.trim() !== '' || files.length > 0 }, noRoom: noRoomIn(state, id), hint: hintFor(state, item, text, files.length > 0 || about !== null),
      when: state.asksWhen ? Object.keys(hoursOf(state)) : null, computer: device === 'phone', stands: redo ? null : standsBy(state, id, item.print),
    },
  };
}
const repliedAt = (state, id) => entriesOf(state).findLast((one) => one.kind === 'answer' && rowIdOf(one) === id && one.state === 'arrived' && one.replies?.length > 0);
/** The answer that "Nothing more to say" leaves standing: the one that was answered beside, at the wording that waits. */
const standsBy = (state, id, print) => { const entry = repliedAt(state, id); return entry && !entry.over && !entry.said?.begun && entry.question.print === print ? entry.id : null; };
/** What went back and forth: the last answer to this, with what its agent said to it. */
function spokeOf(state, id) {
  const entry = repliedAt(state, id);
  return entry ? { answer: { kind: entry.question.kind, options: answersOf(entry.question), option: entry.pick === null ? null : answersOf(entry.question)[entry.pick - 1] ?? null }, words: entry.words, at: entry.said?.at ?? entry.at, project: entry.project, replies: entry.replies } : null;
}
/** A letter goes out as an answer only while the buttons work. */
function hintFor(state, item, text, more) {
  const hint = hintOf(item, text, more);
  return hint && (['decides-nothing', 'holds-up'].includes(hint.hint) || isAlive(state)) ? hint : null;
}
function endWords(state, end, text) {
  const words = text.trim() === '' ? null : text;
  return { words, toLead: hasLead(state, state.open.item), canShowNew: end.why === 'changed' && rowsOf(state).some(({ id }) => id === state.open.id) };
}
