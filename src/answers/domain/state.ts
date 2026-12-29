import { isUnheard, posted, type Post } from '../../shared/domain/letter.ts';
import { later } from '../../shared/domain/moment.ts';

/** What a person sees of an answer: held for ten seconds, on its way, in the thread of its agent, not taken, or taken back. */
export const STATES = ['kept', 'begun', 'arrived', 'refused', 'taken-back'] as const;
export type State = (typeof STATES)[number];
/** Who answered before, and what. */
export type First = { at: string; person: string; pick: number | null };
/** One act that an answer orders. `area` names the one whose computer took it, or is null when that is the area that asked. `done` is null while nobody knows, `known` is false when it is known that nobody knows, and its `on` is the computer that said so. */
export type Use = { at: string; on: string; area: string | null; what: string; done: { at: string; known: boolean; on: string } | null };
export type Reply = { at: string; words: string };
/**
 * Where an answer stands on its way. `until` is the end of its ten seconds. `n` counts the letters about its question, and stands in the
 * name of its own one. `late`: somebody wanted it back when it had left. `back` tells its agent that it no longer holds, `ended` since when.
 */
export type Way = { state: 'kept' | 'sent' | 'refused' | 'taken-back'; until: string | null; /** When its ten seconds were over and the computers could hear of it. */ out: string | null; code: string | null; first: First | null; n: number | null; post: Post | null; back: { n: number; post: Post } | null; /** The letter that says that a doubt about the page is over. */ cleared: { n: number; post: Post } | null; ended: string | null; late: boolean; use: Use | null; replies: readonly Reply[]; /** Nothing is left to answer after what was said beside it: its agent said so, or the person. */ over: Over | null; /** When a reply last brought back a question that was over, so that it calls again. */ cameBack: string | null };
export type Over = 'settled' | 'closed';

/** The key that signed it was removed before its letter was fetched. */
export const KEY_ENDED = 'key-ended';
const NEW: Way = { state: 'kept', until: null, out: null, code: null, first: null, n: null, post: null, back: null, cleared: null, ended: null, late: false, use: null, replies: [], over: null, cameBack: null };
export const held = (until: string): Way => ({ ...NEW, until });
export const refusedAt = (code: string, first: First | null = null): Way => ({ ...NEW, state: 'refused', code, first });
export const sentAt = (way: Way, n: number, at: string): Way => ({ ...way, state: 'sent', until: null, out: at, n, post: posted(at) });
/** One that nobody has fetched leaves without a trace. Of any other its agent hears that it was taken back. */
export const takenBack = (way: Way, at: string, n: number | null): Way => ({ ...way, state: 'taken-back', until: null, code: n === null ? null : 'stopped', ended: at, back: n === null ? null : { n, post: posted(at) } });

/** The words with which a computer says that only the page kept it from calling an answer signed. */
const OF_THE_PAGE = ['cannot-check', 'page-differs'];
/** The words with which it says that nobody has let this key in there yet. They are over as soon as the key counts. */
const OF_THE_KEY = ['unknown-key', 'no-keys'];
/** Why its computer did not call it signed, as far as that still holds. `counts`: whether its key counts there now. */
export const doubtNow = (post: Post | null, counts: (on: string) => boolean): string | null => post === null || post.doubt === null || (OF_THE_KEY.includes(post.doubt) && post.on !== null && counts(post.on)) ? null : post.doubt;
/** Its agent was told to wait until it is clear what the page was, and nobody has told it since. */
export const isInDoubt = ({ state, post, use, cleared }: Way) => state === 'sent' && post?.state === 'ended' && post.doubt !== null && OF_THE_PAGE.includes(post.doubt) && use === null && cleared === null;
/** The letter that says so has still to come into the thread. */
export const isClearing = ({ state, use, cleared }: Way) => state === 'sent' && use === null && cleared !== null && cleared.post.state !== 'ended';

/** Whether it has not left the desk: it is held, or its letter waits and no computer has begun to carry it. */
export const isHere = ({ state, post }: Way) => state === 'kept' || (state === 'sent' && post?.state === 'waits');
export const hasArrived = ({ state, post }: Way) => state === 'sent' && post?.state === 'ended';
/** Nobody can tell whether it reached its agent. */
export const isUnsure = ({ state, post }: Way, now: string) => state === 'sent' && post !== null && isUnheard(post, now);
export const isUnsaid = ({ state, code }: Way) => state === 'refused' && code === KEY_ENDED;
/** It was taken back before its agent had it, so nothing of it is left to see. */
export const isGone = ({ state, code }: Way) => state === 'taken-back' && code === null;
/** Its agent answered beside the question and has done nothing by it yet, so the question waits again, unless nothing is left to answer. */
export const isAskedBack = ({ state, replies, use, over }: Way) => state === 'sent' && replies.length > 0 && use === null && over === null;
/** Its question no longer waits for this person. */
export const hasAnswered = ({ state }: Way) => state === 'kept' || state === 'sent';

export const stateOf = (way: Way): State => way.state === 'sent' ? hasArrived(way) ? 'arrived' : 'begun' : way.state;
