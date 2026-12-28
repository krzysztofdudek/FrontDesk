import { DatabaseSync } from 'node:sqlite';
import type { TestContext } from 'node:test';

/** Moments around the start of a real program, which no test can hand a clock. */
export function aroundNow() { const now = Date.now(); return (ms: number) => new Date(now + ms).toISOString(); }

/** How T3 marks a message by the way it came in, field by field as T3 0.1.18 writes it. `handedIn`: what its own command `t3 thread send` took. */
export const CAME = {
  typed: { createdBy: 'user', creationSource: 'web' },
  handedIn: { createdBy: 'agent', creationSource: 'mcp' },
  fromAThread: { createdBy: 'agent', creationSource: 'mcp', senderThreadId: 'thread-depots' },
  fromAnotherComputer: { createdBy: 'agent', creationSource: 'mcp', linkedSender: { environmentId: 'mill', threadId: 'thread-mill', title: 'Orchard • Lead' } },
  byASchedule: { createdBy: 'agent', creationSource: 'mcp', scheduledTaskId: 'task-1' },
  byAJob: { createdBy: 'agent', creationSource: 'provider', notification: { source: { type: 'monitor' }, outcome: 'completed', summary: 'It is done.' } },
  byAHelper: { createdBy: 'agent', creationSource: 'server', delegatedCompletion: { parentRunId: 'run-out', generation: 1, taskIds: ['task-2'] } },
  byABoard: { createdBy: 'system', creationSource: 'server' },
  whileIdle: { createdBy: 'user', creationSource: 'web', idleCompaction: 'beforeCacheExpires' },
} as const;
/** The database of T3 at this path with the tables of it that are read, and nothing in them. `at`: the moment so many milliseconds after the first one of the test. */
export function t3At(t: TestContext, path: string, at: (ms: number) => string) {
  const database = new DatabaseSync(path);
  t.after(() => database.close());
  database.exec(`CREATE TABLE projection_projects (project_id TEXT PRIMARY KEY, title TEXT, deleted_at TEXT);
    CREATE TABLE orchestration_v2_projection_runtime_requests (runtime_request_id TEXT PRIMARY KEY, thread_id TEXT NOT NULL, node_id TEXT NOT NULL, status TEXT NOT NULL, payload_json TEXT NOT NULL);
    CREATE TABLE orchestration_v2_projection_nodes (node_id TEXT PRIMARY KEY, run_id TEXT);
    CREATE TABLE orchestration_v2_projection_threads (thread_id TEXT PRIMARY KEY, title TEXT NOT NULL, payload_json TEXT NOT NULL, project_id TEXT NOT NULL);
    CREATE TABLE orchestration_v2_projection_runs (run_id TEXT PRIMARY KEY, thread_id TEXT NOT NULL, ordinal INTEGER NOT NULL, status TEXT NOT NULL, requested_at TEXT NOT NULL, completed_at TEXT, payload_json TEXT NOT NULL);
    CREATE TABLE orchestration_v2_projection_messages (message_id TEXT PRIMARY KEY, thread_id TEXT NOT NULL, run_id TEXT, role TEXT NOT NULL, created_at TEXT NOT NULL, payload_json TEXT NOT NULL, updated_at TEXT NOT NULL);`);
  let count = 0;
  return {
    thread: (id: string, title: string, more: object = {}, project = 'returns') => { database.prepare('INSERT OR IGNORE INTO projection_projects VALUES (?, ?, NULL)').run(project, project); database.prepare('INSERT INTO orchestration_v2_projection_threads VALUES (?, ?, ?, ?)').run(id, title, JSON.stringify({ lineage: { rootThreadId: id, parentThreadId: null, relationshipToParent: null }, ...more }), project); },
    /** A thread asks something in this turn, or had it answered with this. */
    asks: (thread: string, run: string, answer: string | null = null) => { const node = `node-${count += 1}`; database.prepare('INSERT INTO orchestration_v2_projection_nodes VALUES (?, ?)').run(node, run); database.prepare('INSERT INTO orchestration_v2_projection_runtime_requests VALUES (?, ?, ?, ?, ?)').run(`request-${count}`, thread, node, answer === null ? 'pending' : 'resolved', JSON.stringify(answer === null ? {} : { answers: { 'What now?': answer } })); },
    /** Somebody takes a project away. T3 keeps its threads, and `isLost` it no longer knows its name either. */
    takesAway: (project: string, isLost = false) => { database.prepare(isLost ? 'DELETE FROM projection_projects WHERE project_id = ?' : "UPDATE projection_projects SET deleted_at = '2031-03-10T08:30:00.000Z' WHERE project_id = ?").run(project); },
    run: (id: string, thread: string, status = 'running', more: object = {}, ended: string | null = ['preparing', 'starting', 'running', 'waiting', 'queued'].includes(status) ? null : at(0)) => { database.prepare('INSERT INTO orchestration_v2_projection_runs VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, thread, count += 1, status, at(0), ended, JSON.stringify(more)); },
    message: (run: string | null, thread: string, role: string, text: string, more: object = {}, after = 0, id = `message-${String(count += 1).padStart(3, '0')}`) => { database.prepare('INSERT INTO orchestration_v2_projection_messages VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, thread, run, role, at(after), JSON.stringify({ text, attachments: [], ...role === 'assistant' ? { createdBy: 'agent', creationSource: 'provider' } : {}, ...more }), at(after)); },
  };
}
