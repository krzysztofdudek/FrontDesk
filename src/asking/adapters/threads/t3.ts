import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { Ended } from '../../../careful/programs.ts';
import type { Listed } from '../../domain/letters.ts';
import type { Facts, Message } from '../../domain/listed.ts';
import type { Run } from '../../domain/talking.ts';
import type { EndedTurn } from '../../domain/talk.ts';
import type { Said } from '../../domain/turn.ts';
import type { Threads } from '../../ports/threads.ts';

type Payload = Readonly<Record<string, unknown>>;
/** T3 marks a message that nobody typed with one of these. What its command hands in has none of them, and is said to be of an agent. */
const SENT_BY = ['notification', 'scheduledTaskId', 'senderThreadId', 'linkedSender', 'idleCompaction', 'delegatedCompletion'];
const WRITERS: ReadonlyMap<unknown, Said['by']> = new Map([['user', 'person'], ['agent', 'command']]);
/** So long it waits while T3 writes. */
const BUSY_MS = 1000;
const [PROJECTS, THREADS, RUNS, MESSAGES] = ['projection_projects', 'orchestration_v2_projection_threads', 'orchestration_v2_projection_runs', 'orchestration_v2_projection_messages'];

const objectOf = (one: unknown): Payload => typeof one === 'object' && one !== null ? one as Payload : {};
const wordOf = (one: unknown): string | null => typeof one === 'string' && one !== '' ? one : null;
const saidIn = (message: Payload): Said => ({ by: SENT_BY.some((mark) => message[mark]) ? 'program' : WRITERS.get(message['createdBy']) ?? 'program', text: wordOf(message['text']) ?? '' });

/** A turn that somebody undid says nothing any more, and one that was called off never went on. */
const [COMPLETED, CUT, NOTHING] = ['completed', ['failed', 'interrupted'], ['cancelled', 'rolled_back']];
/** A turn goes on in these. One that waits its turn has not begun, and one that waits for an answer stands still. */
const WORKS = ['preparing', 'starting', 'running'];
/** The turn that this one goes on from after a restart, a used-up limit, or the hand of somebody. */
const cameFrom = (run: Payload) => wordOf(run['restartContinuationOfRunId']) ?? wordOf(run['usageLimitContinuationOfRunId']) ?? wordOf(run['manualContinuationOfRunId']);
/** Neither another thread nor a board started it. */
const isOwnIn = (thread: Payload) => !objectOf(thread['lineage'])['parentThreadId'] && !thread['workflowRun'];
const namesIn = (message: Payload) => [message['attachments']].flat().map((one) => wordOf(objectOf(one)['name'])).filter((name) => name !== null);
const isBlank = (text: string | null) => text === null || text.trim() === '';

/** The turn whose work brought this message, when it is the result of work. */
const parentOf = (message: Payload) => wordOf(objectOf(message['delegatedCompletion'])['parentRunId']);

/** The database of T3 in this folder. A newer T3 leaves the one of the version before beside its own. */
async function newestIn(folder: string): Promise<string | undefined> {
  return (await readdir(folder)).filter((name) => /^statev?\d*\.sqlite$/.test(name)).sort().at(-1);
}

type Row = Record<string, unknown>;
type Rows = (sql: string, ...values: SQLInputValue[]) => Row[];
const payloadOf = ({ payload_json: text }: Row): Payload => objectOf(JSON.parse(String(text)));
/** This turn, and before it those that it goes on from, each by its name. */
function wholeOf(rows: Rows, last: string): string[] {
  const all: string[] = [];
  for (let run: string | null = last; run !== null && !all.includes(run);) {
    all.push(run);
    const [its] = rows(`SELECT payload_json FROM ${RUNS} WHERE run_id = ?`, run);
    run = its ? cameFrom(payloadOf(its)) : null;
  }
  return all;
}
/** What came into a turn, and into those that it goes on from. */
const intoTurn = (rows: Rows, run: string): Payload[] => wholeOf(rows, run).flatMap((one) => rows(`SELECT payload_json FROM ${MESSAGES} WHERE run_id = ? AND role = 'user'`, one).map(payloadOf));
/** What stood in the turns that gave work away, of those results that came into another turn than the one that gave it away. */
function gaveAwayIn(rows: Rows, results: readonly { run: string; message: Payload }[]): Said[] {
  const earlier = results.flatMap(({ run, message }) => { const parent = parentOf(message); return parent === null || wholeOf(rows, run).includes(parent) ? [] : [parent]; });
  return [...new Set(earlier)].flatMap((one) => intoTurn(rows, one)).map(saidIn);
}

/** Reads in the database of T3, or says that nobody can. */
async function reading<T>(folder: string, does: (rows: Rows) => T): Promise<T | 'could not ask'> {
  let database: DatabaseSync | null = null;
  try {
    const file = await newestIn(folder);
    if (file === undefined) return 'could not ask';
    const open = database = new DatabaseSync(join(folder, file), { readOnly: true, timeout: BUSY_MS });
    return does((sql, ...values) => open.prepare(sql).all(...values));
  } catch { return 'could not ask'; } finally { database?.close(); }
}
/** What T3 says of a thread in its own list. Null when that says something else, as a newer T3 may. */
function listedIn(one: Payload): Listed | null {
  const { threadId: id, title, projectId: project, settled, waitingForInput: asks, createdAt: since, parentThreadId: parent } = one;
  if (typeof id !== 'string' || typeof title !== 'string' || typeof project !== 'string' || typeof since !== 'string' || typeof settled !== 'boolean' || typeof asks !== 'boolean' || parent === undefined) return null;
  return { id, title, project, isOwn: parent === null, isOpen: settled === false, asks, since };
}

const [REQUESTS, NODES] = ['orchestration_v2_projection_runtime_requests', 'orchestration_v2_projection_nodes'];
/** A turn goes on, or stands still on a question. */
const GOING = "('preparing', 'starting', 'running', 'waiting')";
const field = (path: string) => `json_extract(payload_json, '$.${path}')`;
const messageIn = (one: Row): Message => ({ ...saidIn(payloadOf(one)), run: wordOf(one['run_id']), id: String(one['message_id']), at: String(one['created_at']) });
const MESSAGE = 'message_id, run_id, created_at, payload_json';

/** What T3 keeps of each thread that the list needs, field by field, so that nothing else of it is read. They are asked for in one, for each question of its own would read the whole of a thread anew. */
function factsIn(rows: Rows, only: { id: string | null; title: string } | null): Facts[] {
  const projects = new Map(rows(`SELECT project_id, title FROM ${PROJECTS} WHERE deleted_at IS NULL`).map((one) => [String(one['project_id']), wordOf(one['title'])]));
  const working = new Map(rows(`SELECT thread_id, requested_at, ${field('startedAt')} AS started FROM ${RUNS} WHERE status IN ${GOING}`).map((one) => [String(one['thread_id']), wordOf(one['started']) ?? String(one['requested_at'])]));
  const asking = new Set(rows(`SELECT thread_id FROM ${REQUESTS} WHERE status = 'pending'`).map((one) => String(one['thread_id'])));
  const names = ['lineage.parentThreadId', 'lineage.sideChat', 'lineage.workflowStep', 'workflowRun', 'delegatedFrom', 'settledOverride', 'snoozedUntil', 'archivedAt', 'deletedAt', 'createdAt', 'handoff.state', 'handoff.environmentId', 'handoff.threadId', 'group.id', 'group.name'];
  return rows(`SELECT thread_id, title, project_id, json_extract(payload_json, ${names.map((name) => `'$.${name}'`).join(', ')}) AS fields FROM ${THREADS}${only === null ? '' : ' WHERE thread_id = ? OR title = ?'}`, ...only === null ? [] : [only.id ?? '', only.title]).map((one) => {
    const [parent, side, step, workflow, delegated, settled, snoozed, archived, deleted, created, state, on, thread, group, name] = JSON.parse(String(one['fields'])) as unknown[];
    const [id, projectId] = [String(one['thread_id']), String(one['project_id'])];
    return {
      id, title: String(one['title']), projectId, project: projects.get(projectId) ?? null, since: wordOf(created) ?? '',
      group: wordOf(group) === null ? null : { id: String(group), name: wordOf(name) ?? '' },
      isStarted: [parent, side, step, workflow, delegated].some(Boolean), isSettled: settled === 'settled', snoozedUntil: wordOf(snoozed), isArchived: Boolean(archived), isDeleted: Boolean(deleted), isProjectGone: !projects.has(projectId),
      moved: state === 'departed' && wordOf(on) !== null && wordOf(thread) !== null ? { on: String(on), thread: String(thread) } : null,
      working: working.get(id) ?? null, asks: asking.has(id),
    };
  });
}

/**
 * What was lately written there that a person may have said. The first question is one that T3 has an index for. What Maya handed in looks like any
 * message of a program, so it is looked for only behind the newest of those, or a long thread would be read whole every time.
 */
function talkedIn(rows: Rows, thread: string): Message[] {
  const typed = rows(`SELECT ${MESSAGE} FROM ${MESSAGES} WHERE thread_id = ? AND role = 'user' AND json_valid(payload_json) AND ${field('createdBy')} = 'user' AND ${field('scheduledTaskId')} IS NULL ORDER BY updated_at DESC, message_id DESC LIMIT 20`, thread).map(messageIn);
  const since = typed.filter(({ by }) => by === 'person').reduce((last, { at }) => at > last ? at : last, '');
  return [...typed, ...rows(`SELECT ${MESSAGE} FROM ${MESSAGES} WHERE thread_id = ? AND created_at > ? AND role = 'user' AND instr(payload_json, '[maya] ') ORDER BY created_at DESC LIMIT 20`, thread, since).map(messageIn)];
}

/** The threads of T3: what it keeps in its folder `userdata` is only read, and its own command `t3` lists the open ones and hands a message in. */
export const t3Threads = (folder: string, t3: (given: readonly string[], handed?: string) => Promise<Ended>): Threads => ({
  async answers() {
    const some = await reading(folder, (rows) => { rows(`SELECT thread_id FROM ${THREADS} LIMIT 1`); return rows(`SELECT project_id FROM ${PROJECTS} WHERE deleted_at IS NULL LIMIT 1`); });
    if (some === 'could not ask') return some;
    const [one] = some;
    try { return (await t3(one ? ['thread', 'list', '--project', String(one['project_id']), '--json'] : ['--version'])).code === 0 ? 'yes' : 'could not ask'; } catch { return 'could not ask'; }
  },
  async named({ id, title }) {
    const found = await reading(folder, (rows) => ({
      known: rows(`SELECT thread_id, title, project_id, payload_json FROM ${THREADS} WHERE thread_id = ? OR title = ?`, id ?? '', title),
      projects: new Set(rows(`SELECT project_id FROM ${PROJECTS} WHERE deleted_at IS NULL`).map((one) => String(one['project_id']))),
    }));
    if (found === 'could not ask') return found;
    const { known, projects } = found;
    const all: Listed[] = [];
    /** T3 ends in the same way for a project that somebody took away as when it cannot be reached at all. The threads of such a one are closed. */
    for (const project of new Set(known.map((one) => String(one['project_id'])).filter((one) => projects.has(one)))) {
      try {
        const { code, said } = await t3(['thread', 'list', '--project', project, '--json']);
        const listed: unknown = code === 0 ? JSON.parse(new TextDecoder().decode(said)) : null;
        if (!Array.isArray(listed)) return 'could not ask';
        const read = listed.map((one) => listedIn(objectOf(one)));
        if (read.some((one) => one === null)) return 'could not ask';
        all.push(...read.filter((one) => one !== null));
      } catch { return 'could not ask'; }
    }
    /** A thread that a board started has no other thread above it. */
    const isOfABoard = (one: Payload) => Boolean(objectOf(JSON.parse(String(one['payload_json'])))['workflowRun']);
    /** One that was put away, or whose project was, stands in no list of T3 any more. */
    return known.map((one): Listed => { const its = all.find((other) => other.id === one['thread_id']); return its ? { ...its, isOwn: its.isOwn && !isOfABoard(one) } : { id: String(one['thread_id']), title: String(one['title']), project: String(one['project_id']), isOwn: false, isOpen: false, asks: false, since: '' }; });
  },
  holds: (thread, beginning) => reading(folder, (rows) => rows(`SELECT payload_json FROM ${MESSAGES} WHERE ${thread === null ? '' : 'thread_id = ? AND '}role = 'user' AND instr(payload_json, ?)`, ...thread === null ? [] : [thread], JSON.stringify(beginning).slice(1, -1))
    .map((one) => wordOf(payloadOf(one)['text'])).filter((text) => text !== null).filter((text) => text.startsWith(beginning))),
  async write(thread, text) {
    try { return (await t3(['thread', 'send', thread, '-'], text)).code === 0 ? 'written' : 'refused'; } catch { return 'could not ask'; }
  },
  async send(thread, text) {
    try {
      const { code, said } = await t3(['thread', 'send', '--json', thread, '-'], text);
      if (code !== 0) return 'refused';
      const came = objectOf(JSON.parse(new TextDecoder().decode(said)));
      const delivery = came['delivery'];
      return delivery === 'answered' ? { is: delivery } : delivery === 'queued' || delivery === 'started' ? { is: delivery, run: wordOf(came['runId']) } : 'could not ask';
    } catch { return 'could not ask'; }
  },
  async environment() {
    try { return (await readFile(join(folder, 'environment-id'), 'utf8')).trim() || 'could not ask'; } catch { return 'could not ask'; }
  },
  facts: (only) => reading(folder, (rows) => factsIn(rows, only)),
  talked: (threads) => reading(folder, (rows) => new Map(threads.map((thread) => [thread, talkedIn(rows, thread)]))),
  history: (thread) => reading(folder, (rows) => ({
    runs: rows(`SELECT run_id, status, requested_at, completed_at, payload_json FROM ${RUNS} WHERE thread_id = ? AND status <> 'rolled_back' ORDER BY ordinal`, thread).map((one): Run => {
      const its = payloadOf(one);
      return { id: String(one['run_id']), status: String(one['status']), from: cameFrom(its), requested: String(one['requested_at']), started: wordOf(its['startedAt']), completed: wordOf(one['completed_at']), isHeld: its['queueHeld'] === true };
    }),
    said: rows(`SELECT ${MESSAGE} FROM ${MESSAGES} WHERE thread_id = ? AND role = 'user' AND run_id IS NOT NULL`, thread).map(messageIn),
  })),
  wrote: (runs) => reading(folder, (rows) => runs.flatMap((run) => rows(`SELECT ${MESSAGE} FROM ${MESSAGES} WHERE run_id = ? AND role = 'assistant'`, run).map(messageIn))),
  standing: (thread) => reading(folder, (rows) => ({
    asks: rows(`SELECT thread_id FROM ${REQUESTS} WHERE thread_id = ? AND status = 'pending' LIMIT 1`, thread).length > 0,
    run: wordOf(rows(`SELECT run_id FROM ${RUNS} WHERE thread_id = ? AND status NOT IN ('queued', 'cancelled') ORDER BY ordinal DESC LIMIT 1`, thread)[0]?.['run_id']),
  })),
  answeredWith: (thread, beginning) => reading(folder, (rows) => wordOf(rows(`SELECT run_id FROM ${NODES} WHERE node_id IN (SELECT node_id FROM ${REQUESTS} WHERE thread_id = ? AND status = 'resolved' AND instr(json_extract(payload_json, '$.answers'), ?)) LIMIT 1`, thread, beginning)[0]?.['run_id'])),
  gaveAway: (thread, since) => reading(folder, (rows) => gaveAwayIn(rows, rows(`SELECT run_id, payload_json FROM ${MESSAGES} WHERE thread_id = ? AND created_at >= ? AND role = 'user' AND run_id IS NOT NULL AND instr(payload_json, 'parentRunId')`, thread, since).map((one) => ({ run: String(one['run_id']), message: payloadOf(one) })))),
  talk: (title, since) => reading(folder, (rows) => {
    const [turns, running, own] = [[] as EndedTurn[], [] as Said[][], rows(`SELECT thread_id, payload_json FROM ${THREADS} WHERE title = ?`, title).filter((one) => isOwnIn(payloadOf(one)))];
    for (const { thread_id: thread } of own) {
      const runs = rows(`SELECT run_id, status, completed_at, payload_json FROM ${RUNS} WHERE thread_id = ? AND (completed_at IS NULL OR completed_at >= ?)`, String(thread), since).filter(({ status }) => !NOTHING.includes(String(status)));
      const of = (run: Row) => wholeOf(rows, String(run['run_id'])).flatMap((one) => rows(`SELECT message_id, role, created_at, payload_json FROM ${MESSAGES} WHERE run_id = ?`, one))
        .map((one) => ({ id: String(one['message_id']), role: one['role'], at: String(one['created_at']), payload: payloadOf(one) })).sort((one, other) => one.at.localeCompare(other.at) || one.id.localeCompare(other.id));
      /** What was handed in before with the same words, in any of these threads, was the letter, and this one is a copy. */
      const isCopy = (id: string, at: string, text: string) => own.some((one) => rows(`SELECT message_id, created_at FROM ${MESSAGES} WHERE thread_id = ? AND role = 'user' AND created_at <= ? AND instr(payload_json, ?) AND json_extract(payload_json, '$.text') = ?`, String(one['thread_id']), at, JSON.stringify(text).slice(1, -1), text).some((other) => String(other['created_at']) < at || String(other['message_id']) < id));
      const toldIn = ({ id, at, payload }: { id: string; at: string; payload: Payload }): Said => { const { by, text } = saidIn(payload); return { by: by === 'command' && isCopy(id, at, text) ? 'program' : by, text }; };
      running.push(...runs.filter(({ status }) => WORKS.includes(String(status))).map((run) => of(run).filter(({ role }) => role === 'user').map(toldIn)));
      const goesOn = new Set(runs.map((one) => cameFrom(payloadOf(one))));
      for (const its of runs.filter(({ run_id: run, status }) => [COMPLETED, ...CUT].includes(String(status)) && !goesOn.has(String(run)))) {
        const messages = of(its);
        const last = messages.findLast(({ role, payload }) => role === 'assistant' && !isBlank(wordOf(payload['text'])));
        turns.push({ ended: String(its['completed_at']), isCut: its['status'] !== COMPLETED, said: messages.filter(({ role }) => role === 'user').map((one) => ({ ...toldIn(one), id: one.id, at: one.at, files: namesIn(one.payload) })), last: last ? { id: last.id, at: last.at, text: String(last.payload['text']) } : null });
      }
    }
    return { turns: turns.sort((one, other) => one.ended.localeCompare(other.ended)), running };
  }),
  turn: (thread, before) => reading(folder, (rows) => {
    const payloads = (sql: string, ...values: SQLInputValue[]) => rows(sql, ...values).map(payloadOf);
    const [its] = rows(`SELECT title, payload_json FROM ${THREADS} WHERE thread_id = ?`, thread);
    const [now] = rows(`SELECT run_id, requested_at FROM ${RUNS} WHERE thread_id = ? AND status NOT IN ('queued', 'cancelled') ORDER BY ordinal DESC LIMIT 1`, thread);
    if (!its || !now) return null;

    const id = String(now['run_id']);
    const said = intoTurn(rows, id);
    const sentOut = new Set(said.map(parentOf).filter((run) => run !== null));
    /** A thread that was moved here has older messages that belong to no turn, and T3 gives all of them to the person. */
    const earlier = payloads(`SELECT payload_json FROM ${MESSAGES} WHERE thread_id = ? AND created_at >= ? AND role = 'user' AND run_id IS NOT NULL`, thread, new Date(Date.parse(String(now['requested_at'])) - before).toISOString());
    const wrote = payloads(`SELECT payload_json FROM ${MESSAGES} WHERE run_id = ? AND role = 'assistant' ORDER BY created_at DESC, message_id DESC`, id);
    return {
      title: String(its['title']),
      isOwn: isOwnIn(payloadOf(its)),
      said: said.map(saidIn),
      around: [...[...sentOut].flatMap((run) => intoTurn(rows, run)), ...earlier].map(saidIn),
      gaveAway: gaveAwayIn(rows, said.map((message) => ({ run: id, message }))),
      last: wrote.map((message) => wordOf(message['text'])).find((text) => !isBlank(text)) ?? '',
    };
  }),
});
