import { isFor, isForNobody as forNobody, isPutOff as putOff, waitsFor } from '../../shared/both/answers.js';
import { momentAt } from '../../shared/both/hours.js';
import { agentOf, agentsOf, callsOf, canShow, entryOf, isMoment, listsOf, sentOf, youOf } from './shape.js';
import { own } from '../../shared/both/own.js';

export const idOf = ({ item }) => item;

/** What the desk gave, with every question that this page cannot draw put among those. `waits` is null when nobody knows what waits. `at` is the hour here, for one that does not say since when it waits. */
export function sorted(given, at) {
  const known = { ...given, over: canShow(given.over) ? given.over : null, ...listsOf(given), you: youOf(given.you), calls: callsOf(given.calls), computers: given.computers === true, agents: agentsOf(given.agents), agent: agentOf(given.agent), sent: sentOf(given.sent), files: { left: Number.isFinite(given.files?.left) ? given.files.left : Infinity, short: given.files?.short === true } };
  const now = isMoment(given.at) ? given.at : new Date(at).toISOString();
  const sorts = { ...known, log: known.log.map(entryOf) };
  if (!Array.isArray(given.waits)) return { ...sorts, waits: null };
  const strange = given.waits.filter((one) => !canShow(one)).map((one) => ({ why: 'kind', project: typeof one?.project === 'string' ? one.project : null, at: isMoment(one?.since) ? one.since : now }));
  return { ...sorts, waits: given.waits.filter(canShow), odd: [...sorts.odd.map((one) => ({ ...one, at: isMoment(one.at) ? one.at : now })), ...strange] };
}

/** Everything that waits, as rows in the order of the desk. */
export function rowsOf({ given, sending }) {
  const gone = new Set(sending.map(({ row }) => row));
  return (given?.waits ?? []).map((item) => ({ id: idOf(item), item })).filter(({ id }) => !gone.has(id));
}

/** Whether the buttons are this person's. A text to sign that names nobody is nobody's. */
export const isMine = ({ given }, { item }) => isFor(item, given?.you.name);
/** Nobody can sign it, and it waits all the same: whoever sees it can tell an agent. */
export const isForNobody = ({ item }) => forNobody(item);
export const isPutOff = ({ item }) => putOff(item);

/** What waits for this person now. */
export const waitingOf = (state) => rowsOf(state).filter(({ item }) => waitsFor(item, state.given?.you.name));
export const putOffOf = (state) => rowsOf(state).filter((row) => (isMine(state, row) || isForNobody(row)) && isPutOff(row));
export const othersOf = (state) => rowsOf(state).filter((row) => !isMine(state, row) && !isForNobody(row));
/** The area of a question when it is another one than that of the page, or null. One that says none stands under none. */
export const apartOf = ({ given }, { area }) => area === (given?.you.area ?? null) ? null : area;

/** Only a page that heard from everybody may say that nothing waits. */
export const isCertain = ({ given, network, desk }) => network === true && desk === 'answers' && (given?.waits ?? null) !== null && given.whole && given.odd.length === 0;

/** The hours at which something that was put off comes back. An hour that has passed is not offered. */
export function hoursOf({ at, zone }) {
  const evening = momentAt(at, zone, 0, 18);
  const all = { hour: new Date(at + 3_600_000).toISOString(), evening, morning: momentAt(at, zone, 1, 7) };
  return Date.parse(evening) > at ? all : { hour: all.hour, morning: all.morning };
}
