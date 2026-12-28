import { afterAnswers, answersReturned, everyAnswer, isDecided, lackedBy, NO_ANSWERS, readAnswers, wentByRule, writeAnswers, type AnswerBook } from '../answers/offers.ts';
import { callDesk, KEY_FILE, maySetUp, reach, setUp, whereTo, type Around, type Reached, type Unheard, type Wanted } from '../asking/offers.ts';
import { aboutPart, cameWhole, clearsAway, COMING, COPIES, copiesIn, COPY, counts, fetchAll, fetchFile, folderOf, isDue, layOut, letsGo, noCopy, noDisk, partsBack, readCopies, readCopy, writeCopies, wrongFiles, type About, type Came, type Copies as Noted, type CopyJson, type FoldersAt, type Folders, type Gives, type Listed, type Missing, type NoCopy, type NotLaid, type Store, type Texts, type Why } from '../copies/offers.ts';
import { afterPeople, comeIn, computerSeer, isBarred, keysEnded, keysThen, keyThen, misfitIn, NO_PEOPLE, opensWith, readDesk, readPeople, writeMoved, writePeople, type KeyThen, type Seer } from '../people/offers.ts';
import { lastIn, needsFinger, openQuestions, questionFor, questionsReturned, readQuestions, stepOf, writeQuestions, type Questions } from '../questions/offers.ts';
import { openBook } from '../shared/acts/open-book.ts';
import { between, DAY, MINUTE } from '../shared/domain/moment.ts';
import { done, refuse, type Result } from '../shared/domain/result.ts';
import type { WentBack, WentBackLine } from '../shared/domain/went-back.ts';
import type { CopiedPart } from '../shared/domain/whole-copy.ts';
import type { Clock } from '../shared/ports/clock.ts';
import type { Journal } from '../shared/ports/journal.ts';
import { afterTalk, NO_TALK, readTalk, writeTalk, type TalkBook } from '../talk/offers.ts';

/** A copy that was read from the disk to its last byte, and every sum of it held. `path`: its folder. `journals`: the lines of each. `settings`: the text of `desk.json`. */
export type Copy = { path: string; copy: CopyJson; journals: Readonly<Record<Exclude<CopiedPart, 'settings'>, readonly string[]>>; settings: string };
/** What whoever goes back to a copy needs of it. */
export type Copies = {
  openCopy(folder: string): Promise<Copy | Why>;
  /** The last whole one in the folder of all copies. When none is whole, why the last one is not. */
  newestCopy(root: string): Promise<Copy | Why | 'none'>;
};

type Books = { questions: Questions['book']; answers: AnswerBook; talk: TalkBook };
/** What a desk would find that begins with these texts. */
type Opened = { name: string; wentBack: WentBack | null; books: Books };
/** A journal that is only read. */
const readOnly = (lines: readonly string[]): Journal => ({ lines: async () => lines, add: async () => 'could not ask', keep: async () => 'could not ask' });
const damaged = (of: CopiedPart, refused = '') => noCopy('damaged', aboutPart(of, Number(refused.split(':')[1] ?? 0) || null));

/** Opens the journals with the readers of the desk, and the settings as a start of the desk does, held against the people and their keys. */
async function opens({ journals, settings }: Texts): Promise<Came<Opened>> {
  const [talk, answers, questions, people] = await Promise.all([
    openBook(readOnly(journals.talk), { empty: NO_TALK, after: afterTalk, write: writeTalk, read: readTalk }),
    openBook(readOnly(journals.answers), { empty: NO_ANSWERS, after: afterAnswers, write: writeAnswers, read: readAnswers }),
    openQuestions(readOnly(journals.questions)),
    openBook(readOnly(journals.people), { empty: NO_PEOPLE, after: afterPeople, write: writePeople, read: readPeople }),
  ]);
  if (!talk.ok) return damaged('talk', talk.refused);
  if (!answers.ok) return damaged('answers', answers.refused);
  if (!questions.ok) return damaged('questions', questions.refused);
  if (!people.ok) return damaged('people', people.refused);
  const desk = readDesk(settings);
  if (!desk.ok) return noCopy('damaged', aboutPart('settings', desk.line));
  const { name, people: settled, site, pages, rights } = opensWith(desk.value);
  const wrong = misfitIn(people.value.book, settled, { site, pages }, rights['first-keys'].length > 0);
  if (isBarred(wrong)) return noCopy('misfit');
  const backs = journals.questions.map(readQuestions).flatMap((one) => one.ok && one.value.kind === 'went-back' ? [{ at: one.value.at, copy: one.value.copy }] : []);
  return cameWhole({ name, wentBack: backs.at(-1) ?? null, books: { questions: questions.value.book, answers: answers.value.book, talk: talk.value.book } });
}
/** The name of a file as a terminal can show it. A person's device may send any. */
const shownName = (name: string): string | null => [...name.replace(/\p{C}/gu, ' ')].slice(0, 100).join('').trim() || null;
/** What people call this file, and the number of a question beside which it stands. */
function aboutFile({ questions, answers, talk }: Books, sha256: string): About {
  const all = [
    ...[...questions.questions.values()].flatMap(({ asked }) => asked.shown.files.map((file) => ({ file, item: Number(asked.item) }))),
    ...everyAnswer(answers).flatMap(({ question, text }) => [...question.shown.files, ...text.files].map((file) => ({ file, item: Number(question.item) }))),
    ...talk.words.flatMap(({ text }) => text.files.map((file) => ({ file, item: null }))),
  ];
  const one = all.find(({ file }) => file.sha256 === sha256);
  return { of: 'file', line: null, sha256, name: one ? shownName(one.file.name) : null, item: one?.item ?? null };
}

/** The files that a journal of this copy names and that lay at the desk no more. What the desk threw away by its own rule is none of them. */
function missingIn({ journals }: Texts, { books: { answers, questions, talk } }: Opened, { at, files }: Listed): readonly Missing[] {
  const said = talk.words.map((one) => ({ at: one.at, files: one.text.files }));
  const lacks = lackedBy({ answers, questions }, said, new Set(files.map(({ sha256 }) => sha256)), at);
  if (lacks.length === 0) return lacks;
  const went = wentByRule({ questions: linesBy(journals.questions, readQuestions), answers: linesBy(journals.answers, readAnswers) }, said, new Set(lacks.map(({ sha256 }) => sha256)));
  return lacks.filter(({ sha256 }) => !went.has(sha256)).map((one) => ({ ...one, name: shownName(one.name) }));
}
const linesBy = <Line>(lines: readonly string[], reads: (line: string) => Result<Line>): readonly Line[] => lines.flatMap((line) => { const one = reads(line); return one.ok ? [one.value] : []; });

/** The last part of a path, and what stands before it. A slash at its end changes nothing. */
function partedPath(path: string): { root: string; name: string } {
  const [, root = '', name = ''] = /^(.*?)[\\/]*([^\\/]*)[\\/]*$/.exec(path) ?? [];
  return { root: root === '' ? path.startsWith('/') ? '/' : '.' : root, name };
}
export function copies(foldersAt: FoldersAt): Copies {
  async function opensOne(folders: Folders, name: string, path: string): Promise<Copy | Why> {
    const said = await folders.store(name).get(COPY);
    if (said === 'could not ask') return (await noDisk(folders)).why;
    if (said === 'nothing there') return (await folders.names()).includes(name) ? 'damaged' : 'no-folder';
    const copy = readCopy(said.text);
    if (copy === null) return 'damaged';
    const texts = await partsBack(folders, name, copy.parts);
    if (!texts.ok) return texts.why;
    const opened = await opens(texts.value);
    if (!opened.ok) return opened.why;
    const wrong = await wrongFiles(folders, copy.files);
    if (!wrong.ok) return wrong.why;
    return wrong.value.length > 0 ? 'wrong-sum' : { path, copy, ...texts.value };
  }
  return {
    openCopy: (folder) => { const { root, name } = partedPath(folder); return opensOne(foldersAt(root), name, folder); },
    async newestCopy(typed) {
      /** A slash at the end of a path that somebody typed changes nothing. */
      const root = typed.replace(/(?<=.)[\\/]+$/, '');
      const folders = foldersAt(root);
      const names = await folders.names();
      if (typeof names === 'string') return (await noDisk(folders)).why;
      let why: Why | null = null;
      for (const at of copiesIn(names)) {
        const came = await opensOne(folders, folderOf(at), `${root}/${folderOf(at)}`);
        if (typeof came !== 'string') return came;
        why ??= came;
      }
      return why ?? 'none';
    },
  };
}

/** `version`: that of this program, which reads all of a copy back. */
export type Ports = Around & { clock: Clock; foldersAt: FoldersAt; version: string };
const LOOKS = 10 * MINUTE;
/** So often a new list is asked for in one try. */
const LISTS_MOST = 3;

const WHY: Readonly<Record<Exclude<Unheard['is'], 'refused'>, Why>> = { mend: 'other-version', 'other-version': 'other-version', unknown: 'no-desk', stranger: 'not-yours', 'old-desk': 'old-desk', 'closed-return': 'old-desk' };
function whyNot(not: Unheard): NoCopy {
  if (not.is !== 'refused') return noCopy(WHY[not.is]);
  const { refused } = not.refused;
  return noCopy(refused === 'not-yours' ? 'not-yours' : refused === 'bad-call' ? 'other-version' : 'no-desk');
}
/** The desk that keeps the copy also has to be the one whose word counts here: an old one that runs again would take the place of the right one. */
type Asked = Gives & { counts(went: WentBack | null): Promise<NoCopy | null> };
const deskBy = (to: Reached): Asked => ({
  async counts(went) { return await to.believes(went) === null ? null : noCopy('old-desk'); },
  async list() { const came = await callDesk(to, 'copy', {}); return came.ok ? cameWhole(came.value) : whyNot(came.not); },
  async piece(one) {
    const came = await to.send('computer-piece', new TextEncoder().encode(JSON.stringify({ form: 1, ...one })));
    return came === 'stranger' ? 'gone' : came === 'unknown' ? noCopy('no-desk') : came;
  },
});

type Made = { at: string; desk: string; missing: readonly Missing[] };
/** One try: fetches everything, reads all of it back from the disk, and only then calls it a copy. */
async function tries(folders: Folders, desk: Asked, version: string): Promise<Came<Made>> {
  let came: Came<Made> = noCopy('changes');
  for (let list = 0; list < LISTS_MOST && !came.ok && came.why === 'changes'; list += 1) {
    const clear = await clearsAway(folders);
    if (!clear.ok) return clear;
    const all = await fetchAll(folders, desk);
    came = all.ok ? await holds(folders, desk, version, all.value) : all;
  }
  return came;
}
async function holds(folders: Folders, desk: Asked, version: string, { listed, lay }: { listed: Listed; lay: Listed['files'] }): Promise<Came<Made>> {
  const { at, parts, files } = listed;
  const texts = await partsBack(folders, `${folderOf(at)}${COMING}`, parts);
  if (!texts.ok) return texts;
  const opened = await opens(texts.value);
  if (!opened.ok) return opened;
  const old = await desk.counts(opened.value.wentBack);
  if (old !== null) return old;
  const wrong = await wrongFiles(folders, files);
  if (!wrong.ok) return wrong;
  /** One that lay here before was damaged on this disk, and the desk may still have it whole. */
  const again = wrong.value.filter((one) => lay.includes(one));
  for (const one of again) { const brought = await fetchFile(folders, desk, one); if (!brought.ok) return brought; }
  const still = await wrongFiles(folders, again);
  if (!still.ok) return still;
  const first = wrong.value.find((one) => !lay.includes(one)) ?? still.value[0];
  if (first) return noCopy('wrong-sum', aboutFile(opened.value.books, first.sha256));
  const made = await counts(folders, { version, desk: opened.value.name, at, went_back: opened.value.wentBack, parts, files });
  return made.ok ? cameWhole({ at, desk: opened.value.name, missing: missingIn(texts.value, opened.value, listed) }) : made;
}

/** Fetches a copy of the whole desk once a day into the folder that `computer.json` names, and says to the desk what came of it. Without such a folder it does nothing. */
export function copier(ports: Ports) {
  const { clock, settings, foldersAt, version } = ports;
  /** What came of the last try. It is kept here too, for the disk of the settings may be full. */
  let last: Noted | null = null;
  let isRead = false;
  async function notes(now: Omit<Noted, 'form'>): Promise<void> {
    const text = writeCopies(now);
    last = readCopies(text);
    /** A computer that starts anew without this file makes a copy more, and loses none. */
    isRead = await settings.put(COPIES, text) === 'written' || isRead;
  }
  async function readsNote(): Promise<void> {
    if (isRead) return;
    const lies = await settings.get(COPIES);
    if (lies === 'could not ask') return;
    [last, isRead] = [lies === 'nothing there' ? null : readCopies(lies.text), true];
  }
  async function round(): Promise<void> {
    const where = await whereTo(settings);
    const root = where.is === 'desk' ? where.computer.copies : null;
    if (root === null) return;
    await readsNote();
    const folders = foldersAt(root);
    const names = await folders.names();
    const lies = typeof names === 'string' || (last !== null && last.held !== null && names.includes(folderOf(last.held)));
    if (isDue(last, { now: clock.now(), zone: clock.zone(), lies })) {
      const there = await folders.stands();
      const way = there === 'nothing there' || there === 'could not ask' ? await noDisk(folders) : await reach(ports);
      const came = 'why' in way ? way : 'not' in way ? noCopy('no-desk') : await tries(folders, deskBy(way.to), version);
      const held = came.ok ? came.value.at : last?.held ?? null;
      /** What the last good copy lacks stays true until the next one. */
      const missing = came.ok ? came.value.missing : last?.missing ?? [];
      await notes({ tried: clock.now(), why: came.ok ? null : came.why, held, told: false, ...!came.ok && came.about ? { about: came.about } : {}, ...missing.length > 0 ? { missing } : {} });
      if (came.ok) { await tells(root); await letsGo(folders, came.value.desk); return; }
    }
    await tells(root);
  }
  /** Until the desk has heard it, it is said again with each look. */
  async function tells(root: string): Promise<void> {
    if (last === null || last.told) return;
    const way = await reach(ports);
    if ('not' in way) return;
    const { form: _, ...now } = last;
    const said = await callDesk(way.to, 'copied', { held: now.why === null, copied: now.held, where: root });
    if (said.ok) await notes({ ...now, told: true });
  }
  const next = (ms: number): void => clock.after(ms, async () => { try { await round(); } finally { next(LOOKS); } });

  return {
    async start(): Promise<Result<null>> {
      const hold = await settings.hold(COPIES);
      if (hold !== 'held') return refuse(hold === 'could not ask' ? 'no-lock' : 'another-writer');
      next(0);
      return done(null);
    },
    status: (): Noted | null => last,
  };
}

/** `makesCallKey`: makes the key with which a desk calls the devices, in this folder of its secrets. No copy holds one. */
export type BackPorts = Pick<Around, 'settings' | 'keyIn' | 'deskAt'> & { clock: Pick<Clock, 'now'>; foldersAt: FoldersAt; version: string; makesCallKey(secrets: Store): Promise<boolean> };
/** `root`: the folder of all copies. `folder`: where the new desk goes. `name`: what the settings of the desk call this computer. `keys`: the first digits of each key that stays, and null when nobody has said yet. */
export type Wish = { root: string; folder: string; name: string; keys: readonly string[] | null };
type Held = { copy: string; now: string; counts: { questions: number; answers: number; files: number }; keys: readonly KeyThen[]; /** A newer one lies there and is not whole. */ newer: string | null };
type Back = { copy: string; desk: string; begins: readonly { area: string; first: number }[]; back: readonly string[]; closed: readonly string[]; unused: readonly string[]; alone: readonly string[]; ended: readonly KeyThen[]; /** Whoever runs the page, when no key of theirs is left. */ noKey: string | null; stays: boolean };
/** What came of it. Only after `cut` is anything written, and then the same typed again goes on. */
export type WentBackTo =
  | { is: 'no-copy'; why: Why | 'none' } | { is: 'newer-version'; version: string } | { is: 'no-computer'; desk: string; known: readonly string[] } | { is: 'clock'; copy: string; now: string } | { is: 'too-old'; copy: string }
  | { is: 'no-place' | 'filled' | 'closed' | 'other-desk' | 'closed-settings' } | { is: 'desk-answers'; address: string } | { is: 'key-of-another'; other: string } | { is: 'too-high'; area: string; first: number } | { is: 'no-such-key'; typed: string } | { is: 'nobody-in'; person: string }
  | { is: 'asks' } & Held | { is: 'back' } & Back | { is: 'cut'; not: NotLaid['not'] | 'no-key'; what: string };

/** The marks of letters have six digits, and after so many days their number would have seven. */
const OLDEST = 694 * DAY;
const isAbove = (one: string, other: string) => one.localeCompare(other, 'en', { numeric: true }) > 0;
const textOf = (lines: readonly string[]) => lines.map((line) => `${line}\n`).join('');
/** A journal in memory, which goes on behind these lines. */
function growing(before: readonly string[]) {
  const lines = [...before];
  return { lines, journal: { lines: async () => lines, async add(line) { lines.push(line); return 'written'; }, keep: async () => 'could not ask' } satisfies Journal };
}
type Checked = { ok: true; copy: Copy; line: WentBackLine; /** So much higher do the numbers of each area begin. */ step: number; held: Held; whos: readonly Seer[]; books: Books; opens: ReturnType<typeof opensWith>; address: string; wanted: Wanted; place: { root: string; name: string } } | { ok: false; not: WentBackTo };

/** Makes the desk of this computer out of the newest copy that is whole. It does nothing to the copy, and all that can stand in the way is asked before the first byte is written. */
export function goesBack({ clock, settings, keyIn, deskAt, foldersAt, version, makesCallKey }: BackPorts) {
  async function checks({ root, folder, name }: Wish): Promise<Checked> {
    const no = (not: WentBackTo): Checked => ({ ok: false, not });
    const copy = await copies(foldersAt).newestCopy(root);
    if (typeof copy === 'string') return no({ is: 'no-copy', why: copy });
    const { at, version: made, files } = copy.copy;
    if (isAbove(made, version)) return no({ is: 'newer-version', version: made });
    const [desk, opened, now] = [readDesk(copy.settings), await opens(copy), clock.now()];
    if (!desk.ok || !opened.ok) return no({ is: 'no-copy', why: 'damaged' });
    const { value: { address, network, name: called, computers } } = desk;
    const itself = computers.find((one) => one.name === name);
    if (!itself) return no({ is: 'no-computer', desk: called, known: computers.map((one) => one.name) });
    if (now <= at) return no({ is: 'clock', copy: at, now });
    if (between(at, now) >= OLDEST) return no({ is: 'too-old', copy: at });
    const place = partedPath(folder);
    const [parent, there] = [await foldersAt(place.root).stands(), await foldersAt(folder).stands()];
    if (/^\.{0,2}$/.test(place.name) || parent === 'nothing there') return no({ is: 'no-place' });
    if (parent === 'could not ask' || there === 'could not ask') return no({ is: 'closed' });
    if (there === 'filled') return no({ is: 'filled' });
    const wanted = { address, name, area: itself.area, called, network };
    const may = await maySetUp(settings, wanted);
    if (may !== 'free' && may !== 'set') return no({ is: may === 'could not ask' ? 'closed-settings' : 'other-desk' });
    if (typeof await deskAt(address).health() !== 'string') return no({ is: 'desk-answers', address });
    const { books } = opened.value;
    const with_ = opensWith(desk.value);
    const whos = with_.areas.map(({ name: area }) => computerSeer({ name, area, rights: new Set(), confirms: [] }));
    const line: WentBackLine = { kind: 'went-back', at: now, copy: at, last: lastIn(whos, books.questions) };
    /** The settings of the new desk are read before they are written. As long as this computer has no key, that of the old one stands in for it. */
    const lies = await keyIn(KEY_FILE).open();
    const key = typeof lies === 'string' ? itself.key : lies.public;
    const other = computers.find((one) => one.name !== name && one.key === key);
    if (other) return no({ is: 'key-of-another', other: other.name });
    const step = stepOf(with_.areas.map(({ first }) => first), line);
    const highest = with_.areas.reduce((one, next) => next.first > one.first ? next : one);
    if (!readDesk(writeMoved(copy.settings, { name, key, step })).ok) return no({ is: 'too-high', area: highest.name, first: highest.first });
    const newest = await foldersAt(root).names();
    const newer = typeof newest === 'string' ? null : copiesIn(newest)[0] ?? null;
    return {
      ok: true, copy, books, whos, opens: with_, address, wanted, place, line, step,
      held: { copy: at, now, counts: { questions: books.questions.questions.size, answers: everyAnswer(books.answers).length, files: files.length }, keys: [], newer: newer === at ? null : newer },
    };
  }

  return async (wish: Wish): Promise<WentBackTo> => {
    const all = await checks(wish);
    if (!all.ok) return all.not;
    const { copy: { copy, journals, settings: written }, line, step, held, whos, books, opens: { name: desk, areas, people: settled, site, pages, rights }, wanted, place } = all;
    /** Somebody whom the settings name and the desk had not met yet would bring their keys in at its next start. */
    const [before, with_] = [growing(journals.people), { site, pages }];
    const people = await openBook(before.journal, { empty: NO_PEOPLE, after: afterPeople, write: writePeople, read: readPeople });
    const met = people.ok ? await comeIn(people.value, settled, with_, rights['first-keys'].length > 0, line.at) : people;
    if (!people.ok || !met.ok) return { is: 'no-copy', why: 'misfit' };
    const keys = keysThen(people.value.book);
    if (wish.keys === null) return { is: 'asks', ...held, keys };
    const stay = wish.keys.map((typed) => ({ typed, key: keyThen(keys, typed) }));
    const unknown = stay.find(({ key }) => key === null);
    if (unknown) return { is: 'no-such-key', typed: unknown.typed };
    const ids = stay.flatMap(({ key }) => key === null ? [] : [key.id]);
    const ended = await people.value.add(...keysEnded(people.value.book, ids, line, wish.name));
    if (!ended.ok) return { is: 'no-copy', why: 'misfit' };
    const misfit = misfitIn(people.value.book, settled, with_, rights['first-keys'].length > 0);
    if (misfit !== null && isBarred(misfit)) return { is: 'nobody-in', person: misfit.person };

    /** Each question as it reads now, asked for each area by itself. */
    const readsNow = (item: string) => whos.map((who) => questionFor(who, books.questions, item)).find((one) => one !== null && one.ended === null)?.asked.print ?? null;
    const answers = answersReturned(books.answers, line, { by: wish.name, needsFinger, reads: readsNow });
    const questions = questionsReturned(whos, books.questions, line, (asked) => isDecided(answers.book, asked));

    const set = await setsComputer(wanted);
    if ('is' in set) return set;
    const not = await layOut(foldersAt, foldersAt(wish.root), {
      parent: place.root, name: place.name, files: copy.files, seals: makesCallKey,
      texts: {
        talk: textOf(journals.talk), answers: textOf([...journals.answers, ...answers.lines.map(writeAnswers)]), questions: textOf([...journals.questions, ...questions.lines.map(writeQuestions)]),
        people: textOf(before.lines), settings: writeMoved(written, { name: wish.name, key: set.key, step }),
      },
    });
    if (not !== null) return { is: 'cut', ...not };
    const runs = settled.find(({ person }) => person.runsThePage === true)?.person.name ?? '';
    return {
      is: 'back', copy: copy.at, desk, begins: areas.map(({ name: area, first }) => ({ area, first: first + step })), back: answers.back, unused: answers.unused, closed: questions.closed, alone: questions.alone,
      ended: keys.filter(({ id }) => !ids.includes(id)), noKey: keys.some(({ id, person }) => person === runs && ids.includes(id)) ? null : runs, stays: ids.length > 0,
    };
  };

  /** The key of this computer and the file that names its desk. Both stay when it is cut after them, and are taken again. */
  async function setsComputer(wanted: Wanted): Promise<{ key: string } | WentBackTo> {
    const file = keyIn(KEY_FILE);
    const made = await file.make();
    if (made === 'no room' || made === 'could not ask') return { is: 'cut', not: made, what: KEY_FILE };
    const key = await file.open();
    if (typeof key === 'string') return { is: 'cut', not: 'no-key', what: KEY_FILE };
    const came = await setUp(settings, wanted);
    return came.is === 'set' ? { key: key.public } : { is: 'cut', not: came.is === 'no room' ? came.is : 'could not ask', what: 'computer.json' };
  }
}
