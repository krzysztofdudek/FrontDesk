/** What everything that the desk gives must have before it is drawn. Whatever lacks it is told as something that this page cannot show, never left out, and never stops the page. */

export const isText = (value) => typeof value === 'string';
const isObject = (value) => typeof value === 'object' && value !== null;
export const isMoment = (value) => isText(value) && Number.isFinite(Date.parse(value));
const orNone = (is) => (value) => value === null || is(value);
/** What may be left out. */
export const may = (is) => (value) => value === undefined || value === null || is(value);
export const listOf = (is) => (value) => Array.isArray(value) && value.every(is);
export const has = (shape) => { const all = Object.entries(shape); return (value) => isObject(value) && all.every(([name, is]) => is(value[name])); };
/** Until when something was put off: an hour, or the next time at a computer. */
const isUntil = (value) => value === 'computer' || isMoment(value);
const isPair = (value) => Array.isArray(value) && value.length === 2 && value.every(isText);

const OPTION = has({ choice: isText, leads: isText, recommended: orNone(isText), preview: listOf(isPair) });
const FILE = has({ name: isText, sha256: isText, bytes: Number.isFinite, type: isText, says: may(isText) });
const SHOWN = has({
  text: isText, context: isText, details: orNone(isText), options: listOf(OPTION), files: listOf(FILE), links: listOf(isText), steps: listOf(has({ text: isText, open: may(isText), copy: may(isText) })), does: orNone(isText),
  agree: orNone(has({ text: isText, to: isText, place: isText })), by: orNone(isMoment), stands: orNone(isText), meanwhile: orNone(isText), without: orNone(isText), permanent_says: may(isText), was: orNone(isText),
});
const ITEM = has({ desk: isText, area: isText, item: isText, project: isText, print: isText, since: isMoment, for: orNone(isText), asks: may(isText), shown: SHOWN, now: has({ later: may(has({ person: orNone(isText), until: isUntil })), gone: may(listOf(isText)) }) });

/** The kinds of question that this page can draw, and what each of them cannot do without. */
const KINDS = new Map(Object.entries({
  decision: ({ shown }) => shown.options.length > 1, consent: ({ shown }) => shown.agree !== null, steps: ({ shown }) => shown.steps.length > 0,
}));
export const canShow = (one) => ITEM(one) && KINDS.has(one.kind) && KINDS.get(one.kind)(one);

const AT = may(isMoment);
/** What became of an answer, with every hour that it may name. */
const SAID = has({ at: AT, begun: AT, done: AT, by_area: may(isText) });
const REPLIES = listOf(has({ at: isMoment, words: isText }));
const isEntry = has({ id: isText, kind: isText, at: may(isMoment) });
const WRITTEN = has({ files: listOf(has({ name: isText })) });
const ENTRIES = new Map(Object.entries({
  answer: (one) => WRITTEN(one) && canShow(one.question) && orNone(Number.isInteger)(one.pick) && orNone(isText)(one.words) && isMoment(one.at) && may(SAID)(one.said) && may(has({ at: isMoment }))(one.before) && may(has({ device: isText, at: isMoment }))(one.key) && may(has({ since: AT, at: AT }))(one.not_signed) && may(has({ since: AT }))(one.held) && REPLIES(one.replies),
  mine: (one) => WRITTEN(one) && isText(one.text) && AT(one.arrived), coordinator: ({ text }) => isText(text), 'put-off': has({ title: isText, until: isUntil }),
}));
/** An entry of the talk; one that lacks something stands there as one that the page has no words for. */
export const entryOf = (one, n) => isEntry(one) && (!ENTRIES.has(one.kind) || ENTRIES.get(one.kind)(one)) ? one : { kind: 'unreadable', id: isText(one?.id) ? one.id : `entry ${n}` };

const LISTS = {
  projects: isText, areas: isText, log: () => true, alarms: has({ id: isText, area: isText, from: isText, text: isText, since: isMoment, over: AT, opened: AT }), news: has({ id: isText, code: isText, at: AT }),
  keys: has({ id: isText, device: isText, since: isMoment, used: AT, vouched: may(has({ at: isMoment })), ended: may(has({ at: isMoment, left: listOf(isObject), confirmed: listOf(isObject) })) }), removed: has({ id: isText, device: isText, confirmed: listOf(isObject) }), ended: has({ says: may(isText), quotes: may(isText), answered: AT, at: AT }), odd: isObject,
};
const UNKNOWN_KEY = has({ project: may(isText), digits: may(isText), computers: listOf(has({ name: isText })) });
/** Every list of what the desk gave. `whole` says that none was missing and nothing in them had to be left out. */
export function listsOf(given) {
  const lists = Object.entries(LISTS).map(([name, is]) => [name, Array.isArray(given[name]) ? given[name].filter(is) : []]);
  const { unknownKey = null } = given;
  const known = unknownKey === null || UNKNOWN_KEY(unknownKey);
  return { ...Object.fromEntries(lists), unknownKey: known ? unknownKey : null, whole: known && lists.every(([name, list]) => list.length === given[name]?.length) };
}
/** Without the key of its desk no browser can be called. */
export const callsOf = (calls) => isText(calls?.key) ? { key: calls.key, has: isText(calls.has) ? calls.has : null, lost: isText(calls.lost) ? calls.lost : null } : null;
/** One that says no hour began when it was heard, and stays a doubt. */
export const doubtOf = (doubt, now) => isObject(doubt) ? { ...doubt, since: isMoment(doubt.since) ? doubt.since : now } : null;
/** Whoever is not said to run the page or to have a coordinator does not. */
export const youOf = (you) => ({ ...isObject(you) ? you : {}, name: isText(you?.name) ? you.name : null, runs: you?.runs === true, coordinator: you?.coordinator === true, area: isText(you?.area) ? you.area : null });
