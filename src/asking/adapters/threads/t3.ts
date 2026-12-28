import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { Ended } from '../../../careful/programs.ts';
import type { Listed } from '../../domain/letters.ts';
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

    /** What came into a turn, and into those that it goes on from. */
    const into = (run: string) => wholeOf(rows, run).flatMap((one) => payloads(`SELECT payload_json FROM ${MESSAGES} WHERE run_id = ? AND role = 'user'`, one));
    const id = String(now['run_id']);
    const said = into(id);
    const sentOut = new Set(said.map((message) => wordOf(objectOf(message['delegatedCompletion'])['parentRunId'])).filter((run) => run !== null));
    /** A thread that was moved here has older messages that belong to no turn, and T3 gives all of them to the person. */
    const earlier = payloads(`SELECT payload_json FROM ${MESSAGES} WHERE thread_id = ? AND created_at >= ? AND role = 'user' AND run_id IS NOT NULL`, thread, new Date(Date.parse(String(now['requested_at'])) - before).toISOString());
    const wrote = payloads(`SELECT payload_json FROM ${MESSAGES} WHERE run_id = ? AND role = 'assistant' ORDER BY created_at DESC, message_id DESC`, id);
    return {
      title: String(its['title']),
      isOwn: isOwnIn(payloadOf(its)),
      said: said.map(saidIn),
      around: [...[...sentOut].flatMap(into), ...earlier].map(saidIn),
      last: wrote.map((message) => wordOf(message['text'])).find((text) => !isBlank(text)) ?? '',
    };
  }),
});
