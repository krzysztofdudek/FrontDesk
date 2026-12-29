import { isOwn, maySee, whoseOf, type Seer } from '../../people/offers.ts';
import type { Asked } from '../../questions/offers.ts';
import { unwritten } from '../../shared/domain/letter.ts';
import { HOUR, later as after } from '../../shared/domain/moment.ts';
import { byMark, endedBy, hasLeft, wentBack, type Answer, type Book } from '../domain/book.ts';
import { doubtNow, hasAnswered, isAskedBack, isGone, isUnsure, isUnsaid, stateOf } from '../domain/state.ts';

/** The computer on which a question was asked, by its name, and since when it says nothing, or null while it speaks. */
export type AskedOn = (item: string) => { on: string; silent: string | null };
/** Whether this file was here and is no longer, by its sum. */
type IsGone = (sha256: string) => boolean;
/** Whether a key counts on a computer now. */
type Counts = (on: string, key: string) => boolean;
/** So long an answer lies here, fetched by nobody, before a line above the talk says it. What came of one that was fetched only its agent can say. */
const UNFETCHED_MS = HOUR;

/** `gone`: its files that do not lie here any more, by their sums. */
function standsOpen(question: Asked, isGone: IsGone) {
  const gone = question.shown.files.map(({ sha256 }) => sha256).filter(isGone);
  return { ...question, now: { later: null, ...gone.length ? { gone } : {} } };
}
const namesOf = (files: readonly { name: string }[]) => files.map(({ name }) => ({ name }));
/** The name of a computer is only for the person who runs the page. */
const computer = (who: Seer, on: string | null) => who.runsThePage ? on : null;

/** What became of an answer that has left: since when it lies in the thread, and what was done by it. */
function saidOf({ way: { post, use, late } }: Answer) {
  if (post?.state !== 'ended') return null;
  const done = use?.done ?? null;
  return { at: post.at, thread: post.thread !== null, ...use ? { begun: use.at, ...use.area === null ? {} : { by_area: use.area } } : {}, ...done?.known ? { done: done.at } : {}, lost: done?.known === false, too_late: late };
}
/** Why a letter lies here: its computer says nothing, or no thread of its agent is open there. */
function heldOf(who: Seer, { way: { state, post } }: Answer, { on, silent }: ReturnType<AskedOn>) {
  if (state !== 'sent' || post?.state !== 'waits') return null;
  if (silent !== null) return { why: 'silent', on: computer(who, on), since: silent };
  const lost = unwritten(post);
  return lost && { ...lost, on: null };
}
function entryOf(who: Seer, one: Answer, askedOn: AskedOn, isGone: IsGone, counts: Counts, now: string) {
  const { text, way, before, question } = one;
  const { on = null, at = null } = way.post ?? {};
  const doubt = doubtNow(way.post, (there) => counts(there, text.key));
  const first = way.first;
  return {
    kind: 'answer', id: one.id, project: question.project, item: text.item, question: standsOpen(question, isGone), pick: text.pick, words: text.words, files: namesOf(text.files), about: one.about, at: one.at,
    state: isUnsure(way, now) ? 'unsure' as const : stateOf(way), until: way.until, code: way.state === 'taken-back' ? null : way.code, said: first ?? saidOf(one), held: heldOf(who, one, askedOn(text.item)),
    signed: doubt === null, not_signed: doubt === null ? null : { why: doubt, on: computer(who, on), since: at, at }, replies: way.replies, ...way.over ? { over: way.over } : {}, ...way.cameBack ? { came_back: way.cameBack } : {},
    before: before && { pick: before.text.pick, words: before.text.words, at: before.at, signed: doubtNow(before.way.post, (there) => counts(there, before.text.key)) === null }, key: isUnsaid(way) ? text.key : null,
  };
}

/** The part of the talk that is about answers, and what must not be missed of it. */
export function answersFor(who: Seer, book: Book, askedOn: AskedOn, read: (news: string) => boolean, isFileGone: IsGone, counts: Counts, now: string, withdrawn: (item: string) => { at: string; says: string | null } | null = () => null) {
  const own = book.answers.filter((one) => isOwn(who, one.person) && !isGone(one.way) && !hasLeft(one));
  const shown = own.map((one) => entryOf(who, one, askedOn, isFileGone, counts, now));
  const later = book.later.filter(({ person, until }) => isOwn(who, person) && (until > now || until === 'computer'));
  const isUnfetched = ({ way: { state, post }, at }: Answer) => state === 'sent' && post?.state === 'waits' && after(at, UNFETCHED_MS) <= now;
  const back = wentBack(book);
  /** An answer in words, or one that was answered, is not settled, so its person hears why the question went. */
  const unsettled = [...new Map(own.map((one) => [one.text.item, one])).values()].filter(({ text, way }) => text.pick === null || way.replies.length > 0);
  const news = [
    ...unsettled.flatMap(({ id, text, question }) => { const end = withdrawn(text.item); return end ? [{ id: `withdrawn ${text.item} ${end.at}`, code: 'withdrawn', title: question.shown.text, entry: id, at: end.at, reason: end.says }] : []; }),
    ...back === null ? [] : [{ id: `went-back ${back.at}`, code: 'went-back', title: '', at: back.copy }],
    ...shown.filter(({ state, code, key }) => state === 'refused' && code !== null && key === null).map((one) => ({ id: `lost ${one.id}`, code: 'does-not-count', title: one.question.shown.text, entry: one.id, at: one.at, weak: one.code !== 'answered' })),
    ...own.filter(isUnfetched).map(({ id, question, at }) => ({ id: `unread ${id}`, code: 'not-read', title: question.shown.text, entry: id, at })),
  ].filter(({ id }) => !read(id));
  return {
    log: [...shown, ...later.map(({ item, title: of, at, until }) => ({ kind: 'put-off', id: `later ${item} ${at}`, at, item, title: of, until } as const))],
    news,
    /** How the questions ended that somebody has answered. Whoever gave the answer hears from which device. */
    ended: book.answers.filter((one) => hasAnswered(one.way) && maySee(who, one.question) && (isOwn(who, one.person) || one.way.state === 'sent')).map(({ person, text, at, way }) => ({ item: text.item, print: text.print, why: 'answered', person, ...isOwn(who, person) ? { key: text.key } : {}, pick: text.pick, at, ...way.over ? { over: way.over } : {} })),
  };
}

/** Which questions stand out of sight for this person, and until when others were put off. */
export function ownFor(who: Seer, book: Book, now: string) {
  const mine = book.answers.filter((one) => isOwn(who, one.person));
  return {
    /** One that did not count stays away until the person has seen why. One that never left the desk hides nothing: its question waits again, unless the answer stands there whose place it was to take. Another print is another question. */
    hides({ item, print }: Asked) {
      const by = endedBy(book, { item, print });
      return (by !== null && !isAskedBack(by.way)) || mine.some((one) => one.text.item === item && one.text.print === print && !isAskedBack(one.way) && (hasAnswered(one.way) || (one.way.state === 'refused' && !isUnsaid(one.way) && !one.opened)));
    },
    gave: (mark: string) => { const one = byMark(book, mark)?.one; return one && isOwn(who, one.person) ? one.at : null; },
    later: (asked: Asked) => book.later.find((one) => one.person === whoseOf(who, asked) && one.item === asked.item && (one.until > now || one.until === 'computer'))?.until ?? null,
  };
}

