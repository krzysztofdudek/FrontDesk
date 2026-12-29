import { draftOf, addTo, clear, focus, isAlive, noRoomIn, put, send, toast, want } from './step.js';
import { fileSeen } from './seen-ask.js';
import { entriesOf, goOut } from './answering.js';
import { stripSeen } from './alarms.js';
import { noticeSeen } from './notice.js';
import { keyOfAgent } from './shape.js';
import { entrySeen, footSeen, newsSeen, pinSeen } from './seen-talk.js';
import { rowsOf, waitingOf } from './waits.js';
import { rowSeen } from './seen-ask.js';
import { own } from '../../shared/both/own.js';

/** After a restart the desk says nothing of agents until a computer has come, and so long the page stays with them. */
const GRACE_MS = 60_000;

const rowsGiven = (state) => state.given?.agents?.groups.flatMap(({ rows }) => rows) ?? [];
/** `old`: the coordinator has no thread that the page may show, so the row leads to the talk of before. */
const coordinatorRow = (state) => rowsGiven(state).find((one) => one.coordinator === true && one.old !== true) ?? null;
const isWithCoordinator = (state) => talkOf(state)?.coordinator === true || rowsGiven(state).some((one) => one.coordinator === true && keyOfAgent(one) === keyOfAgent(state.agent));

export const agentsOn = (state) => Boolean(state.given?.agents) || state.hadAgents === true;

/** The page with agents stands as on a computer in a wide window, as on a phone in a narrow one, and as on a tablet between them. */
const arrangement = (state) => !agentsOn(state) || state.glass === 'phone' ? state.glass : state.wide ? 'computer' : state.narrow ? 'phone' : 'tablet';
export function arranged(before) {
  /** On a page with agents the coordinator is one of them, so there is one talk with them and no second view. */
  const row = before.place === 'coordinator' ? coordinatorRow(before) : null;
  const state = row ? openAgent(before, { on: row.on, thread: row.thread }) : before;
  const device = arrangement(state);
  return device === state.device ? state : { ...state, device, fits: {}, below: {}, sheet: false };
}
export function heardAgents(state) {
  if (state.given.agents) return { ...state, hadAgents: true, agentsNone: null };
  if (!state.hadAgents) return state;
  const since = state.agentsNone ?? state.at;
  return state.at - since < GRACE_MS ? { ...state, agentsNone: since } : { ...state, hadAgents: false, agentsNone: null, agent: null, place: state.place === 'coordinator' ? 'home' : state.place };
}

/** `#agent/<environment>/<thread>`, the computer as T3 names it. Until its list is here the page says that it looks, and after a while that the agent is not here. */
export function linkedTo(state, link) {
  const [, environment, thread] = link.split('/').map((one) => { try { return decodeURIComponent(one); } catch { return ''; } });
  if (!isId(environment) || !isId(thread)) return missing(state, 'agent');
  return follows({ ...missing(state, 'looking'), linked: { environment, thread, since: state.at } });
}
const isId = (one) => typeof one === 'string' && one.trim() !== '' && one.length <= 200;
/** The person goes elsewhere, so nothing is looked for any more. */
export const unlinked = (state) => state.linked === null ? state : { ...state, linked: null, place: state.place === 'missing' ? 'home' : state.place };
export const missing = (state, what) => ({ ...state, place: 'missing', missing: what, linked: null, called: null, open: null, agent: null, list: false, sheet: false, viewer: null });
export function follows(state) {
  const { linked } = state;
  if (linked === null) return state;
  if (state.place !== 'missing') return unlinked(state);
  const computer = state.given?.agents?.computers?.find((one) => one.environment === linked.environment);
  if (computer?.listed === true) return openAgent({ ...state, linked: null }, { on: computer.on, thread: linked.thread });
  return state.at - linked.since < GRACE_MS ? state : missing(state, 'agent');
}

export const fieldOf = (agent) => `to ${keyOfAgent(agent)}`;
export const agentOfField = (field) => { const [on, thread] = JSON.parse(field.slice(3)); return { on, thread }; };
export const openAgent = (state, agent) => ({ ...state, agent, place: 'home', list: false, sheet: false, open: null, viewer: null });

/** The talk that is open, once the desk has told it. */
export const talkOf = (state) => { const came = state.given?.agent; return came && state.agent && came.on === state.agent.on && came.thread === state.agent.thread ? came : null; };
const entryNamed = (state, id) => talkOf(state)?.entries.find((one) => one.id === id && one.kind === 'mine') ?? state.sending.find((one) => one.id === id && one.kind === 'mine') ?? null;

/** Words to one thread. */
export function sendToAgent(state, field) {
  const text = draftOf(state, field).trim();
  const files = own(state.files, field) ?? [];
  if (state.given === null || (text === '' && files.length === 0)) return state;
  const to = agentOfField(field);
  return goOut({ ...clear(state, field), topAt: state.at }, { kind: 'mine', id: `words at ${state.at}`, to, text, files, at: new Date(state.at).toISOString() });
}

export const acts = {
  agent: (state, value) => {
    const [on, thread] = JSON.parse(value);
    const row = rowsGiven(state).find((one) => one.on === on && one.thread === thread);
    return row?.old === true ? { ...state, place: 'coordinator', agent: null, open: state.device === 'computer' ? state.open : null, list: false, sheet: false } : openAgent(state, { on, thread });
  },
  unagent: (state) => ({ ...state, agent: null }),
  'take-back-words': (state, id) => {
    const entry = entryNamed(state, id);
    if (!entry || !isAlive(state)) return state;
    const field = isWithCoordinator(state) ? 'say' : fieldOf(state.agent);
    /** The words go into the field only when the desk has taken them back, for it refuses once their delivery has begun. */
    return send({ ...state, unsaying: { ...state.unsaying, [id]: { field, text: entry.text, files: entry.files ?? [] } } }, { do: 'take-back', id });
  },
  'send-again': (state, id) => {
    const entry = entryNamed(state, id);
    if (!entry) return state;
    const to = isWithCoordinator(state) ? {} : { to: state.agent };
    const files = entry.files ?? [];
    /** Of a file that was typed in T3 only the name is known, so the person adds it again. */
    if (files.some(({ sha256 }) => !sha256)) return focus(addTo(state, 'say', entry.text), 'say');
    return goOut({ ...state, topAt: state.at }, { kind: 'mine', id: `words at ${state.at}`, ...to, text: entry.text, files, at: new Date(state.at).toISOString() });
  },
  'copy-words': (state, id) => { const entry = entryNamed(state, id); return entry ? toast(want(state, { want: 'copy', text: entry.text }), 'copied') : state; },
};

const rowsFor = (state, given) => {
  const silent = new Map(given.silent.map(({ on, since }) => [on, since]));
  return given.groups.map(({ name, rows }) => ({
    name,
    rows: rows.map((row) => ({
      value: keyOfAgent(row), title: row.title, lead: row.lead, twin: row.twin ? row.on : null, silent: silent.has(row.on) ? { on: row.on, since: silent.get(row.on) } : null,
      answered: row.answered, works: row.works, talked: row.talked, isShut: !(row.closed === false), current: state.device === 'computer' && state.agent !== null && keyOfAgent(state.agent) === keyOfAgent(row),
      area: row.area ?? null,
    })),
  }));
};
export function agentsSeen(state) {
  const { given, device } = state;
  const came = given?.agents ?? null;
  const loading = came === null || came.read === null && came.groups.length === 0;
  return {
    loading, silent: came?.silent ?? [], did: given ? stillDone(state) : [],
    alarm: given ? stripSeen(state) : null, news: given ? newsSeen(state) : [], pin: given && (device === 'phone' || state.agent) ? pinSeen(state, true) : null,
    offer: given !== null && !state.offered && noticeSeen(state) === 'off',
    groups: loading ? [] : rowsFor(state, came), alone: !loading && came.groups.length === 1 && came.groups[0].name === null,
    odd: given?.odd.length ?? 0, device,
  };
}

/**
 * Above the agents, the newest on top: what the person did last, until the next one or until its agent has it and the page was opened anew,
 * and beside it every other answer that has reached nobody yet. The rest stands under Your answers.
 */
function stillDone(state) {
  const all = entriesOf(state).filter(({ kind }) => kind === 'answer' || kind === 'put-off').toSorted((one, other) => Date.parse(other.at) - Date.parse(one.at));
  const hasReachedNobody = ({ kind, state: at }) => kind === 'answer' && at !== 'arrived' && at !== 'taken-back';
  const had = ({ state: at, said }) => at === 'arrived' && said && Date.parse(said.at) < state.openedAt - state.ahead;
  return all.filter((one, n) => hasReachedNobody(one) || n === 0 && !had(one)).flatMap((one) => entrySeen(state, one, false) ?? []);
}

/** The words that stand above an answer that came later: the first of what it answers. */
const SHORT = 34;
const beginning = (text) => text.length <= SHORT ? text : `${text.slice(0, text.lastIndexOf(' ', SHORT) > 0 ? text.lastIndexOf(' ', SHORT) : SHORT).replace(/[.,]$/, '')}…`;

export function talkWithSeen(state) {
  const { device, agent } = state;
  const came = talkOf(state);
  const coordinator = isWithCoordinator(state);
  const field = coordinator ? 'say' : fieldOf(agent);
  const name = rowsGiven(state).find((row) => keyOfAgent(row) === keyOfAgent(agent));
  const waits = waitingOf(state);
  const [first] = waits;
  const head = {
    device, title: came?.title || name?.title || '', area: came?.area ?? name?.area ?? null, on: agent.on, isShut: came?.state === 'closed',
    waiting: device !== 'computer' && first ? { n: waits.length, id: first.id, title: first.item.shown.text, stands: Boolean(first.item.shown.stands) } : null,
  };
  if (!came) return { ...head, loading: true, entries: [], foot: null };
  /** What stays on this device stands here until the desk has it. */
  const here = state.sending.filter((one) => one.kind === 'mine' && (one.to ? keyOfAgent(one.to) === keyOfAgent(agent) : coordinator) && !came.entries.some(({ id }) => id === one.id))
    .map((one) => ({ kind: 'mine', id: one.id, at: one.at, text: one.text, by: 'page', files: one.files, way: { state: one.state === 'here' ? 'here' : one.state === 'refused' ? 'refused' : one.state === 'unknown' ? 'unsure' : 'on-way', since: one.at, on: agent.on }, local: true, noRoom: one.noRoom === true }));
  const all = [...came.entries, ...here];
  const isSentAgain = (one) => all.some((other) => other !== one && other.kind === 'mine' && other.text === one.text && Date.parse(other.at) > Date.parse(one.at));
  const stopped = all.at(-1)?.kind === 'stopped' ? all.pop() : null;
  const entries = all.map((one) => {
    if (one.kind === 'asks') { const row = rowsOf(state).find(({ id }) => id === one.item); return { kind: 'asks', row: row ? rowSeen(state, row) : null }; }
    if (one.kind === 'later') return { ...one, to: beginning(one.to ?? ''), files: one.files?.map((file) => fileSeen(state, file)) };
    if (one.kind === 'mine' && one.way?.state === 'dropped' && isSentAgain(one)) return { ...one, again: true };
    return one;
  }).filter((one) => one.kind !== 'asks' || one.row);
  const movedTo = came.movedTo;
  const writes = (came.state !== 'closed' || came.reopens === true) && came.state !== 'moved';
  const files = own(state.files, field) ?? [];
  /** A link led to a thread of which nobody knows anything. */
  const nowhere = came.state === 'gone' && entries.length === 0;
  return {
    ...head, loading: false, entries, nowhere, movedTo: movedTo ? keyOfAgent(movedTo) : null, replaced: came.replaced, older: came.older ? keyOfAgent(came.older) : null,
    state: came.state,
    foot: nowhere ? null : {
      asOf: came.asOf, stopped: stopped?.at ?? null, isShut: came.state === 'closed', reopens: came.reopens === true, archived: came.archived === true, newer: came.newer ? keyOfAgent(came.newer) : null, noRoom: noRoomIn(state, field),
      field: writes && !coordinator ? { id: field, text: draftOf(state, field), files, arrow: draftOf(state, field).trim() !== '' || files.length > 0 } : null,
      toCoordinator: coordinator ? footSeen(state) : null,
    },
  };
}
