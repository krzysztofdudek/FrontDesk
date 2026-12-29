import { isOwn, type Seer } from '../../people/offers.ts';
import { isMoved, isUnheard } from '../../shared/domain/letter.ts';
import { later, latest, MINUTE } from '../../shared/domain/moment.ts';
import { keyOf, rowIn, type Memory, type Row, type Standing, type Turn } from '../domain/agents.ts';
import { arrivedAt, shownMark, threadOf, type Book, type Words } from '../domain/book.ts';

/** What the desk knows beside the journal. `silent`: since when a computer says nothing, or null. `opened`: whether the person has read this. */
export type Around = {
  memory: Memory; lead: { on: string; title: string } | null; now: string;
  /** The area of a computer. */
  areaOf(on: string): string | undefined;
  silent(on: string): string | null; opened(news: string): boolean;
  /** Whether that computer brings words into a closed thread. */
  reopens?(on: string): boolean;
  /** How it said that a thread stands, once it has read it. */
  stands?(on: string, thread: string): Standing | undefined;
};
export type Want = { on: string; thread: string };
/** An answer has this many characters when the rest stands only in T3. */
const CUT_AT = 20_000;
const ONE_CALL_MS = 10 * MINUTE;
const CALLS_MS = 24 * 60 * MINUTE;

/** Whether the threads of this computer are of an area that is open to this person. */
const sees = (who: Seer, { areaOf }: Pick<Around, 'areaOf'>, on: string) => { const area = areaOf(on); return area !== undefined && who.areas.includes(area); };
/** The area of a computer where it is not the person's own, and else null. */
const apartOf = (who: Seer, { areaOf }: Pick<Around, 'areaOf'>, on: string) => { const area = areaOf(on); return area === undefined || area === who.areas[0] ? null : area; };

/** Each thing that an agent wrote for words of this person, the oldest first, by what the journal says of it. */
function answersOf(who: Seer, book: Book, around: Pick<Around, 'lead' | 'areaOf'>) {
  const mine = new Map(book.words.flatMap((one) => { const its = isOwn(who, one.person) ? threadOf(one, around.lead) : null; return its && sees(who, around, its.on) ? [[one.mark, its] as const] : []; }));
  return [...book.heard.filter(({ end, message }) => (end === 'ended' && message !== null) || end === 'answered'), ...book.replied]
    .flatMap(({ mark, at }) => { const its = mine.get(mark); return its ? [{ mark, at, ...its }] : []; })
    .toSorted((one, other) => one.at.localeCompare(other.at));
}
const newsOf = ({ mark, at }: { mark: string; at: string }) => `talk ${mark} ${at}`;
/** What has not been read in one talk, by the names under which it is read. */
export const unreadIn = (who: Seer, book: Book, around: Pick<Around, 'lead' | 'opened' | 'areaOf'>, { on, thread }: Want) =>
  !who.runsThePage ? [] : answersOf(who, book, around).filter((one) => one.on === on && one.thread === thread && !around.opened(newsOf(one))).map(newsOf);
/** The same in the talk of before with the coordinator. */
export const unreadOld = (who: Seer, book: Book, around: Pick<Around, 'lead' | 'opened' | 'now' | 'areaOf'>) => {
  const { lead, opened, now } = around;
  return !who.runsThePage || !lead ? [] : [...heardFrom(book, { opened, now }).map(({ name }) => name), ...answersOf(who, book, around).filter((one) => one.on === lead.on && one.title === lead.title && !opened(newsOf(one))).map(newsOf)];
};
/** The words for whose answers somebody can be called, each with the first of the answers that came shortly after one another. */
export function callsFor(who: Seer, book: Book, around: Pick<Around, 'lead' | 'opened' | 'now' | 'areaOf'>) {
  const { opened, now } = around;
  if (!who.runsThePage) return [];
  const all = answersOf(who, book, around).filter((one) => !opened(newsOf(one)) && one.at > later(now, -CALLS_MS));
  return [...new Set(all.map(({ mark }) => mark))].map((mark) => {
    const these = all.filter((one) => one.mark === mark);
    const { on, thread, title } = these.at(-1)!;
    return { mark: shownMark(mark), title, area: apartOf(who, around, on), talk: keyOf(on, thread), burst: these.reduce((first, { at }) => first === '' || at >= later(first, ONE_CALL_MS) ? at : first, '') };
  });
}

/** The thread of the coordinator: the first in the list with its title, for a computer names the newest of one title first. */
const coordinatorIn = (memory: Memory, lead: Around['lead']) => lead && memory.lists.get(lead.on)?.rows.find(({ title, child, closed }) => title === lead.title && child === false && closed === false) || null;
/** The names under which what came from the thread of the coordinator is read, of the last day. */
const heardFrom = (book: Book, { opened, now }: Pick<Around, 'opened' | 'now'>) =>
  book.told.filter(({ by, at }) => by !== 'typed' && at > later(now, -CALLS_MS)).map(({ id, at }) => ({ name: `talk coordinator ${id}`, at })).filter(({ name }) => !opened(name));

const NEVER_OLD: { old?: true } = {};

/** What a row says of a thread that a list holds. */
function rowsFor(who: Seer, book: Book, around: Around) {
  const { lead, silent, memory } = around;
  const unread = answersOf(who, book, around).filter((one) => !around.opened(newsOf(one)));
  const written = book.words.flatMap((one) => { const its = isOwn(who, one.person) ? threadOf(one, lead) : null; return its ? [{ ...its, at: one.at }] : []; });
  const shown = [...memory.lists].filter(([on]) => memory.talks.has(on) && sees(who, around, on)).flatMap(([on, { rows }]) => rows.filter(({ child, closed }) => child === false && closed === false).map((row) => ({ on, row })));
  const isTwin = (row: Row) => shown.some((other) => other.row !== row && other.row.title === row.title);
  return { unread, written, shown, valueOf: (on: string, row: Row) => {
    const isCoordinator = lead?.on === on && row === coordinatorIn(memory, lead);
    const isIt = (one: Want) => one.on === on && one.thread === row.id;
    const talked = written.filter(isIt).reduce<string | null>((last, { at }) => last === null ? at : latest(last, at), row.talked);
    const area = apartOf(who, around, on);
    return {
      on, thread: row.id, title: row.title, lead: row.lead, works: silent(on) === null ? row.working : null, talked,
      answered: unread.filter(isIt).at(-1)?.at ?? null, closed: row.closed, twin: isTwin(row),
      ...area !== null && { area }, ...isCoordinator && { coordinator: true }, ...NEVER_OLD,
    };
  } };
}

/** The threads with which the page may talk, in the groups of T3 and in the order of the page, or null when no computer lets it. */
function groupsOf(who: Seer, book: Book, around: Around) {
  const { memory, lead, silent } = around;
  const talks = [...memory.talks].filter(([on]) => sees(who, around, on));
  if (!who.runsThePage || talks.length === 0) return null;
  const lists = [...memory.lists].filter(([on]) => memory.talks.has(on) && sees(who, around, on));
  const { unread, shown, valueOf } = rowsFor(who, book, around);
  const rows = shown.map(({ on, row }) => ({ group: row.group, asks: silent(on) === null && row.asks, value: valueOf(on, row) }));
  /** A coordinator without a row here keeps one, which leads to the talk of before. */
  if (lead && !rows.some(({ value }) => 'coordinator' in value)) {
    const talked = book.words.filter((one) => isOwn(who, one.person) && one.to === null).at(-1)?.at ?? null;
    const answered = [...heardFrom(book, around), ...unread.filter(({ on, title }) => on === lead.on && title === lead.title)].map(({ at }) => at).toSorted().at(-1) ?? null;
    rows.push({ group: null, asks: false, value: { on: lead.on, thread: '', title: lead.title, lead: true, works: null, talked, answered, closed: false, twin: false, coordinator: true, old: true } });
  }
  type One = (typeof rows)[number]['value'];
  const latestFirst = (one: One, other: One) => (other.talked ?? '').localeCompare(one.talked ?? '');
  const order = (one: One, other: One) => Number(other.lead) - Number(one.lead) || latestFirst(one, other) || one.title.localeCompare(other.title);
  const groups = [...new Set(rows.map(({ group }) => group?.id ?? null))].map((id) => {
    const these = rows.filter(({ group }) => (group?.id ?? null) === id);
    return { id, name: these[0]?.group?.name ?? null, talked: these.map(({ value }) => value.talked ?? '').toSorted().at(-1) ?? '', rows: these.toSorted((one, other) => order(one.value, other.value)) };
  }).toSorted((one, other) => Number(one.id === null) - Number(other.id === null) || other.talked.localeCompare(one.talked));
  return { talks, lists, groups };
}

export function agentsFor(who: Seer, book: Book, around: Around) {
  const came = groupsOf(who, book, around);
  if (came === null) return null;
  const { memory, silent } = around;
  return {
    read: came.lists.map(([, { at }]) => at).toSorted()[0] ?? null,
    silent: came.talks.flatMap(([on]) => { const since = silent(on); return since === null ? [] : [{ on, since }]; }),
    /** A link to a talk names the computer as T3 does. */
    computers: came.talks.map(([on, environment]) => ({ on, environment, listed: memory.lists.has(on) })),
    groups: came.groups.map(({ name, rows }) => ({ name, rows: rows.map(({ value }) => value) })),
  };
}
/** The same list for a program beside the page. The row that only leads to an older talk is no thread of T3. */
export function listedFor(who: Seer, book: Book, around: Around) {
  const { memory, silent } = around;
  const groups = (groupsOf(who, book, around)?.groups ?? []).map(({ id, name, rows }) => ({
    id, name, rows: rows.flatMap(({ asks, value }) => 'old' in value && value.old ? [] : [{
      environment: memory.talks.get(value.on)!, thread: value.thread, computer: value.on, area: apartOf(who, around, value.on), title: value.title, lead: value.lead,
      works: value.works !== null, asks, talked: value.talked, closed: !(value.closed === false), silent: silent(value.on) !== null,
    }]),
  }));
  return { form: 1, groups: groups.filter(({ rows }) => rows.length > 0) };
}

/** What Maya puts under a message of the person, which the page does not show. */
function ofMaya(by: 'typed' | 'maya', text: string): { by: 'typed' | 'maya' | 'spoken'; text: string } {
  const lines = text.split('\n');
  const last = lines.at(-1) ?? '';
  if (!last.startsWith('[maya] ')) return { by, text };
  return { by: last.startsWith('[maya] Spoken') ? 'spoken' : 'maya', text: lines.slice(0, -1).join('\n').trimEnd() };
}
const FOR_MAYA = /^\[(place [^\]:\n]+|choices): [^\n]*\]$/;
/** And what an answer to her ends with, only as its last lines and only in exactly that form. */
function withoutHers(text: string) {
  const lines = text.split('\n');
  while (lines.length > 0 && FOR_MAYA.test(lines.at(-1) ?? '')) lines.pop();
  return lines.join('\n').trimEnd();
}

const filesOf = (files: Words['text']['files']) => files.map(({ name, sha256, bytes, type, says }) => ({ name, sha256, bytes, type: type ?? '', says: says ?? null }));

type Way = { state: 'on-way' | 'in' | 'next' | 'silent' | 'asks' | 'answered-there' | 'held' | 'dropped' | 'gone' | 'moved' | 'unsure'; since: string; on: string };
function wayOf(one: Words, mark: string, on: string, turns: readonly Turn[], book: Book, { silent, now }: Around, asks: boolean): Way {
  const { post } = one;
  const way = (state: Way['state'], since = post.at): Way => ({ state, since, on });
  const arrived = arrivedAt(one);
  if (isMoved(post)) return way('moved', post.lost ?? post.at);
  if (post.lost !== null) return way('gone', post.lost);
  if (arrived === null) {
    const since = silent(on);
    return since !== null ? way('silent', since) : isUnheard(post, now) ? way('unsure') : asks ? way('asks') : way('on-way', post.at);
  }
  const turn = turns.find(({ said }) => said.some((each) => each.mark === mark));
  const heard = book.heard.findLast((each) => each.mark === mark);
  if (turn?.said.some((each) => each.mark === mark && each.answered) || heard?.end === 'answered') return way('answered-there', arrived);
  if (turn?.state === 'waits') return way('next', arrived);
  if (turn?.state === 'held') return way('held', arrived);
  if (turn ? turn.state === 'cancelled' : heard?.end === 'cancelled') return way('dropped', arrived);
  return way('in', arrived);
}

/** One talk, as it is open on the page. `asks`: the questions that wait from this thread. */
export function agentFor(who: Seer, book: Book, around: Around, want: Want | null, asks: readonly string[]) {
  const { memory, lead, silent } = around;
  if (!who.runsThePage || !want || want.thread === '' || ![...memory.talks.keys()].some((on) => sees(who, around, on)) || (around.areaOf(want.on) !== undefined && !sees(who, around, want.on))) return null;
  const { on, thread } = want;
  const row: Row | null = rowIn(memory, on, thread);
  const read = memory.reads.get(keyOf(on, thread)) ?? null;
  const turns = read?.turns ?? [];
  const isCoordinator = lead?.on === on && row !== null && row === coordinatorIn(memory, lead);
  const words = book.words.flatMap((one) => {
    const its = threadOf(one, lead);
    const isHere = its ? its.on === on && its.thread === thread : isCoordinator && one.to === null;
    return isHere && isOwn(who, one.person) && one.post.state !== 'taken-back' ? [{ one, mark: one.mark, title: its?.title ?? lead?.title ?? '' }] : [];
  });
  /** Words that named this thread and went to the one that took its place. */
  const named = book.words.find((one) => one.to?.on === on && one.to.id === thread && isOwn(who, one.person));
  const moved = words.find(({ one }) => isMoved(one.post))?.one.post ?? null;
  const lost = words.some(({ one }) => one.post.lost !== null && !isMoved(one.post));
  const movedOn = moved && [...memory.talks].find(([, environment]) => environment === moved.on)?.[0];
  const hasList = memory.lists.has(on);
  const state = row ? row.closed === false ? 'open' as const : 'closed' as const : moved ? 'moved' as const : lost || (words.length === 0 && !named && !read) ? 'gone' as const : hasList ? 'closed' as const : 'open' as const;
  const successor = words.find(({ one }) => one.to !== null && one.to.id !== thread)?.one;
  const replaced = successor?.post.at ?? null;
  type Entry = { at: string } & ({ kind: 'mine'; id: string; text: string; by: 'page' | 'typed' | 'spoken' | 'maya'; way: Way | null; files?: readonly { name: string }[] }
    | { kind: 'answer' | 'before' | 'later'; id: string; text: string; isCut: boolean; to: string | null; files?: ReturnType<typeof filesOf> } | { kind: 'working' | 'nothing' | 'stopped' } | { kind: 'asks'; item: string });
  const entries: Entry[] = words.map(({ one, mark }) => ({ kind: 'mine', id: one.id, at: one.at, text: one.text.words ?? '', by: 'page', way: wayOf(one, mark, on, turns, book, around, row?.asks === true), ...one.text.files.length > 0 && { files: filesOf(one.text.files) } }));
  /** What the desk heard from the coordinator before it showed threads stands there once. */
  const before = isCoordinator ? book.told : [];
  for (const { by, id, at, text, files } of before) entries.push(by === 'typed' ? { kind: 'mine', id, at, text, by: 'typed', way: null, files: files.map((name) => ({ name })) } : { kind: 'answer', id, at, text, isCut: false, to: null });
  const known = new Set(before.map(({ id }) => id));
  const written = (kind: 'answer' | 'before', one: { id: string; at: string; text: string }, isForMaya: boolean) => {
    if (!known.has(one.id)) entries.push({ kind, id: one.id, at: one.at, text: isForMaya ? withoutHers(one.text) : one.text, isCut: one.text.length >= CUT_AT, to: null });
  };
  for (const turn of turns) {
    let isForMaya = false;
    for (const { id, at, by, text } of turn.said) {
      if (by === 'page' || text === null) continue;
      const said = ofMaya(by, text);
      if (said.by === 'maya' || said.by === 'spoken') isForMaya = true;
      if (!known.has(id)) entries.push({ kind: 'mine', id, at, text: said.text, by: said.by, way: null });
    }
    if (turn.before) written('before', turn.before, isForMaya);
    if (turn.last) written('answer', turn.last, isForMaya);
    else if (turn.state === 'ended') entries.push({ kind: 'nothing', at: turn.since });
    if (turn.state === 'stopped') entries.push({ kind: 'stopped', at: turn.since });
  }
  for (const { id, at, mark, text, files } of book.replied) {
    const its = words.find((each) => each.mark === mark)?.one.text;
    if (its) entries.push({ kind: 'later', id, at, text, isCut: false, to: its.words ?? its.files[0]?.name ?? '', ...files.length > 0 && { files: filesOf(files) } });
  }
  const works = silent(on) !== null ? null : turns.find((turn) => turn.state === 'works')?.since ?? row?.working ?? null;
  const sorted = entries.toSorted((one, other) => one.at.localeCompare(other.at));
  if (works !== null) sorted.push({ kind: 'working', at: works });
  for (const item of asks) sorted.push({ kind: 'asks', at: around.now, item });
  /** A closed thread has a field only once its computer has looked at it and found that a message goes in. */
  const stands = state === 'closed' ? around.stands?.(on, thread) : undefined;
  /** Words that named this one and went elsewhere say the same where no computer has. */
  const went = named && threadOf(named, lead);
  const tookPlace = state !== 'closed' ? null : stands?.is === 'newer' ? stands.thread : went && went.on === on && went.thread !== thread ? went.thread : null;
  const area = apartOf(who, around, on);
  return {
    ...area !== null && { area },
    on, thread, title: row?.title ?? words.at(-1)?.title ?? named?.to?.title ?? read?.title ?? '', state,
    ...tookPlace !== null && { newer: { on, thread: tookPlace } }, ...stands?.is === 'archived' && { archived: true },
    ...stands?.is === 'open' && tookPlace === null && around.reopens?.(on) === true && { reopens: true }, ...isCoordinator && { coordinator: true },
    movedTo: moved && movedOn && moved.thread ? { on: movedOn, thread: moved.thread.id } : null,
    replaced, older: successor?.to ? { on: successor.to.on, thread: successor.to.id } : null, asOf: silent(on) === null ? null : read?.at ?? null,
    entries: sorted.map((one) => one.kind === 'asks' ? { kind: one.kind, item: one.item } : one),
  };
}
