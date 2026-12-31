import { type Came, type Command, type Not, type Shown, type Status, type Used } from '../apps/command.ts';
import type { WentBackTo, Wish } from '../apps/copier.ts';
import { AGENTS, AGENTS_YES_EVERYWHERE, CHILD, openMarks, SILENT, stillWaits, TO_THE_PAGE } from '../words/typed/agents.ts';
import * as answers from '../words/typed/answers.ts';
import * as asks from '../words/typed/asking.ts';
import * as closes from '../words/typed/closing.ts';
import * as says from '../words/typed/computer.ts';
import { copies } from '../words/typed/copies.ts';
import * as goes from '../words/typed/go-back.ts';
import * as setup from '../words/typed/setup.ts';
import { opensToo, PAGE, wrongWith } from '../words/typed/service.ts';
import * as back from '../words/typed/went-back.ts';
import { HELP, NO_HOOK, notKnown, tooMuch } from '../words/typed/help.ts';
import { KINDS, noTemplate, templateOf } from '../words/typed/template.ts';
import { own } from '../shared/both/own.js';
import { answerTo, HOSTS, isAfterCompaction, lastWords, MOMENTS } from './hooks.ts';
import { hourIn, markIn, momentIn, numberIn, placed, type Line, type Takes } from './line.ts';

/**
 * How it ended, for a script. Only `yes` is a yes. What nobody foresaw ends with 70, set by the program.
 * `mend`: nothing was sent, and whoever typed can mend it. `chat`: there is no desk, it is silent or it does not know this computer, so ask in the chat.
 * `unsure`: nobody knows whether it arrived. `broken`: this computer is not set up right, so ask in the chat and tell whoever set it up.
 */
export const ENDS = { yes: 0, no: 1, mend: 2, chat: 3, unsure: 4, broken: 5 } as const;
export type Reply = { code: number; says: string; /** Of `setup`: whether it wrote something. */ changed?: boolean };
/** What comes in beside the typed words: what another program hands in, and a file by its path, null when it cannot be had. */
export type Beside = { heard(): Promise<string>; file(path: string): Promise<string | null>; /** Makes a desk out of a copy. */ goesBack(wish: Wish): Promise<WentBackTo> };

/** The line of a computer as `front-desk setup` prints it there: its name, its key and its area. A name and an area may hold any mark, and a key none of these two. */
function computerIn(typed: string): { name: string; key: string; area: string | null } {
  const [, name, key, area] = /^(.*)=(B[\w-]{86})(?:@(.*))?$/.exec(typed) ?? [];
  const at = typed.lastIndexOf('=');
  return name === undefined || key === undefined ? { name: typed.slice(0, Math.max(0, at)), key: typed.slice(at + 1), area: null } : { name, key, area: area ?? null };
}
/** The clocks may be so far apart before the desk takes nothing more. */
const APART_MOST = 5;
const lines = (...some: readonly (string | null | false)[]) => some.filter((one) => one).join('\n');
const yes = (text: string): Reply => ({ code: ENDS.yes, says: text });
const wrong = (text: string): Reply => ({ code: ENDS.mend, says: text });

/** Whether questions can leave this computer. */
function endOf({ where, key, desk }: Status): number {
  if (where.is === 'no-file' || where.is === 'no-server') return ENDS.chat;
  if (where.is !== 'desk' || key === null || typeof key === 'string') return ENDS.broken;
  if (desk?.answers === true && desk.apart > APART_MOST) return ENDS.broken;
  return desk?.answers === true ? ENDS.yes : ENDS.chat;
}
type Names = Awaited<ReturnType<Command['names']>>;
type Looked = Awaited<ReturnType<Command['status']>>;
type Told = {
  names: Names; look: Looked; bad: { at: string | null } | null; since: (at: string) => number;
  apart: readonly { what: 'desk' | 'area'; here: string; there: string }[];
  /** The word of a trouble with the letters that `status` puts into a sentence, or null. */
  trouble: { word: string; since: string | null } | null; isFetched: boolean;
  /** Whether the desk said what counts, so that what it says of its page is told too. */
  isHeard: boolean;
};
/** What `status` says, for a program. It holds nothing that the sentences do not say on the same computer. */
function asJson({ names, look: { where, key, desk, said, stops, beside, keeps }, bad, since, apart, trouble, isFetched, isHeard }: Told): string {
  const computer = where.is === 'desk' ? where.computer : null;
  const value = isHeard && said?.ok ? said.value : null;
  const refused = said && !said.ok ? said.not.is === 'refused' ? said.not.refused.refused : said.not.is : null;
  const age = (at: string | null) => at === null ? null : since(at);
  const copy = beside?.copy;
  const dated = copy && (copy.is === 'failed' || copy.is === 'old' || copy.is === 'holds') ? copy : null;
  return JSON.stringify({
    form: 1,
    computer: {
      file: names.file('computer.json'), state: where.is === 'closed-file' && names.both ? 'both-places' : where.is,
      places: where.is === 'closed-file' ? names.both : null, wrong: where.is === 'bad-file' ? where.bad : null,
      name: computer?.name ?? null, server: computer ? computer.server.address : null, coordinator: computer?.coordinator ?? null,
      lacks: computer ? (['desk', 'area', 'lasting'] as const).filter((one) => computer[one] === null) : [],
      passed_over: where.is === 'desk' || where.is === 'no-server' ? where.passedOver : [],
    },
    key: computer === null || key === null ? null : typeof key === 'string' ? { public: null, problem: key, file: names.led(computer.server.keyFile) } : { public: key.public, problem: null, file: null },
    desk: desk === null ? null : {
      answers: desk.answers, why: desk.answers ? null : desk.why, clocks_apart_minutes: desk.answers ? desk.apart : null,
      knows_this_computer: said?.ok ? true : refused === 'stranger' ? false : null, takes_questions: said?.ok ? said.value.open : null,
    },
    problem: refused, other_names: apart, bad_wording: bad,
    page: value?.page === undefined && value?.opens_on === undefined ? null : { opens_for_nobody: value.page ?? null, not_listed: value.opens_on ?? [] },
    letters: { stopped: stops, trouble: trouble?.word ?? null, since: trouble?.since ?? null, fetched_by_hand: isFetched },
    copy: beside && copy ? {
      folder: beside.folder, keeper: beside.keeper, state: copy.is, why: copy.is === 'unknown' ? copy.why : null,
      tried: dated?.tried ?? null, copied: dated?.copied ?? null, age_minutes: age(dated?.copied ?? null), where: dated?.where ?? null,
    } : null,
    kept_copies: keeps && { folder: keeps.folder, count: keeps.count, last: keeps.held, age_minutes: age(keeps.held), why: keeps.why, tried: keeps.tried, missing: keeps.lacks.length + keeps.more },
  });
}
/** Settings at both places read as a file that cannot be opened, and the right of nobody would mend that. */
const placeIs = (names: Names, where: Parameters<typeof says.placeOf>[1]) => where.is === 'closed-file' && names.both ? says.bothPlaces(names.both) : says.placeOf(names.file, where);
const told = (names: Names, { where, key }: Pick<Status, 'where' | 'key'>) => lines(
  placeIs(names, where),
  where.is === 'desk' && key !== null && says.keyOf(key, names.led(where.computer.server.keyFile)),
);
const warnings = ({ file }: Names, { where }: Pick<Status, 'where'>) => lines(
  where.is === 'desk' && says.lacking(file, where.computer),
  where.is === 'desk' && where.computer.coordinator !== null && says.talksWith(where.computer.coordinator),
  (where.is === 'desk' || where.is === 'no-server') && where.passedOver.length > 0 && says.passedOver(file, where.passedOver),
);
const deskSays = ({ file }: Names, { where, desk }: Status) => where.is !== 'desk' || desk === null ? null : !desk.answers ? says.unheard(file, where.computer.server.address, desk.why) : desk.apart > APART_MOST ? says.clocksApart(desk.apart) : says.answers;
/** Only what is in the way, for a call that did not go out. */
const inTheWay = (names: Names, look: Status) => look.where.is !== 'desk' ? placeIs(names, look.where) : look.key === null || typeof look.key === 'string' ? told(names, look) : deskSays(names, look) ?? '';

/** What the desk said no with, as an end for a script. Whatever only the chat can help with ends as a silent desk does. */
const REFUSED_WITH: Partial<Record<keyof typeof asks.REFUSED, number>> = { 'bad-call': ENDS.mend, 'no-room': ENDS.chat, full: ENDS.chat, closed: ENDS.chat, 'no-disk': ENDS.chat, 'other-call': ENDS.broken, 'no-file': ENDS.unsure };

const ENDS_USED: Partial<Record<Used['is'], number>> = { used: ENDS.yes, needless: ENDS.yes, cut: ENDS.unsure };

/** Answers one typed line. */
export function typed(command: Command, beside: Beside): (words: readonly string[]) => Promise<Reply> {
  /** How the files of this computer are named, looked up for each typed line. */
  let names: Names;
  /** A call that changes something may have been taken, though nobody heard it. */
  async function refusal(not: Not, does: 'reads' | 'changes', nothing = asks.NOTHING): Promise<Reply> {
    switch (not.is) {
      case 'mend': return wrong(asks.mended(not.mends, nothing));
      case 'taken': return { code: ENDS.no, says: asks.taken(not.taken.since) };
      case 'not-as-sent': return { code: ENDS.broken, says: asks.notAsSent(not.item) };
      case 'reads-otherwise': return { code: ENDS.broken, says: answers.otherwise(String(not.item)) };
      case 'no-first-words': return { code: ENDS.broken, says: asks.noFirstWords(not.item) };
      case 'not-seen': return { code: ENDS.unsure, says: asks.notSeen(not.item) };
      case 'not-kept': return { code: ENDS.broken, says: asks.notKept(names.file, not.item) };
      case 'child': return { code: ENDS.no, says: CHILD };
      case 'unknown-thread': return { code: ENDS.no, says: asks.noThread };
      case 'not-reached': return { code: endOf(not.look), says: inTheWay(names, not.look) };
      case 'unknown': return does === 'changes' ? { code: ENDS.unsure, says: asks.unsure } : { code: ENDS.chat, says: asks.unread };
      case 'stranger': { const { key } = await command.status(); return { code: ENDS.chat, says: asks.stranger(key === null || typeof key === 'string' ? '' : key.public) }; }
      case 'not-noted': return { code: ENDS.broken, says: answers.notNoted(names.file) };
      case 'not-remembered': return { code: ENDS.broken, says: asks.notRemembered(names.file) };
      case 'old-desk': return { code: ENDS.broken, says: back.oldDesk(not.went) };
      case 'closed-return': return { code: ENDS.broken, says: back.closedReturn(names.file) };
      case 'other-version': return { code: ENDS.broken, says: asks.otherVersion };
      case 'no-settled': return { code: ENDS.broken, says: answers.deskBeforeSettled };
      case 'refused': {
        const { refused, at, why } = not.refused;
        if (refused === 'gone' && at === 'cites') return { code: ENDS.no, says: closes.notCited };
        const place = refused === 'bad-call' && at !== null ? asks.mended([{ at: at.replace(/^question\./, ''), why: why ?? 'kind' }], nothing) : null;
        return { code: REFUSED_WITH[refused] ?? ENDS.no, says: place ?? asks.REFUSED[refused] };
      }
    }
  }
  const answer = async <T>(came: Came<T>, how: (value: T) => string, does: 'reads' | 'changes' = 'changes', nothing = asks.NOTHING): Promise<Reply> => came.ok ? yes(how(came.value)) : refusal(came.not, does, nothing);
  /** What a refusal means of this alone, in words of its own, or null. */
  const noInWords = (came: Came<unknown>, table: Readonly<Record<string, string>>): Reply | null => { const says = !came.ok && came.not.is === 'refused' ? own(table, came.not.refused.refused) : undefined; return says === undefined ? null : { code: ENDS.no, says }; };
  const answerAlarm = async <T>(came: Came<T>, how: (value: T) => string): Promise<Reply> => noInWords(came, answers.NOT_ALARMED) ?? answer(came, how);
  const itemIn = ({ given: [first = ''] }: Line) => numberIn(first);
  /** The question, or one answer to it by its mark. */
  function placeIn({ given: [first = ''] }: Line): { item: number; mark: string | null } | null {
    const [item, one] = [numberIn(first), markIn(first)];
    return item !== null ? { item, mark: null } : one && one.item !== null ? { item: one.item, mark: one.closes ? null : one.mark } : null;
  }
  /** `use` never takes words to the coordinator, whoever signed them. */
  async function showsWords(mark: string, isProof: boolean): Promise<Reply> {
    const [came, where] = [await command.words(mark), await command.where()];
    return noInWords(came, { gone: answers.noWordsHere(mark) }) ?? (came.ok ? { code: ENDS.no, says: isProof ? JSON.stringify(came.value.proof) : answers.talk(names.file, came.value, where.is === 'desk' && where.computer.yesEverywhere) } : refusal(came.not, 'reads'));
  }
  const withText = (file: string | undefined, does: (text: string | null) => Promise<Reply>): Promise<Reply> => file === undefined ? does(null) : textFrom(file, does);
  /** The text that somebody hands in, from a file or by itself. */
  async function textFrom(file: string | undefined, does: (text: string) => Promise<Reply>, none = asks.noText): Promise<Reply> {
    if (file === undefined) return wrong(none);
    const text = file === '-' ? await beside.heard() : await beside.file(file);
    return text === null ? wrong(asks.noGiven(file)) : does(text);
  }

  const tells = async (came: Came<Shown>): Promise<Reply> => came.ok ? { code: came.value.isYes ? ENDS.yes : ENDS.no, says: answers.shown(names.file, came.value) } : refusal(came.not, 'reads');
  /** False: there was nothing that it could be done to. */
  const orNo = async (came: Came<boolean>, did: string, nothing: string): Promise<Reply> => came.ok ? { code: came.value ? ENDS.yes : ENDS.no, says: came.value ? did : nothing } : refusal(came.not, 'changes');

  /** What an agent hears at the start of a session. A child asks another agent, so nobody looks at the desk for it. Without a desk there is nothing to say. */
  async function forAgents(isChild: boolean): Promise<Reply> {
    const where = await command.where();
    if (where.is === 'no-file' || where.is === 'no-server') return yes('');
    if (isChild) return yes(CHILD);
    if (where.is === 'desk') return yes(await command.isSilent() ? SILENT : where.computer.yesEverywhere ? AGENTS_YES_EVERYWHERE : AGENTS);
    return { code: ENDS.broken, says: placeIs(names, where) };
  }
  async function atTheEnd(last: ReturnType<typeof lastWords>): Promise<string> {
    if (last === 'say nothing') return '';
    const words = await command.remindsOfWords();
    return lines(words.length > 0 && stillWaits(words), await command.asksInTheWrongPlace(last) && TO_THE_PAGE);
  }
  async function atTheStart(event: string): Promise<string> {
    const [{ says: text }, where] = [await forAgents(command.isChild), await command.where()];
    const marks = !command.isChild && where.is === 'desk' && isAfterCompaction(event) ? await command.openWords() : [];
    return lines(text, marks.length > 0 && openMarks(marks));
  }

  async function setsComputer(wanted: Parameters<Command['setUp']>[0]): Promise<Reply> {
    const file = names.file('computer.json');
    const came = await command.setUp(wanted);
    if (came.is === 'odd') return wrong(setup.oddSetup(came.field));
    if (came.is !== 'set') return { code: came.is === 'there already' ? ENDS.no : ENDS.broken, says: came.is === 'there already' ? setup.thereAlready(file) : came.is === 'no room' ? setup.noRoom(file) : setup.notThere(file) };
    const { made, key, where } = await command.makeKey();
    const changed = !came.already || made === 'written';
    if (where.is !== 'desk' || key === null) return { code: ENDS.broken, says: placeIs(names, where), changed };
    const { name, area, desk, server } = where.computer;
    const at = names.led(server.keyFile);
    if (typeof key === 'string') return { code: ENDS.broken, says: made === 'no room' ? says.noRoom(at) : made === 'could not ask' ? says.notWritten(at) : says.keyOf(key, at), changed };
    const its = { file, name: name ?? '', area: area ?? '', desk: desk ?? '', address: server.address, key: key.public };
    return { ...yes(lines(made === 'written' && says.keyMade(at), came.already ? setup.computerSame(its) : setup.computerSet(its))), changed };
  }
  async function setsDesk(folder: string, typed: Parameters<Command['setUpDesk']>[1]): Promise<Reply> {
    const came = await command.setUpDesk(folder, typed);
    switch (came.is) {
      case 'set': return { ...yes(setup.deskSet({ ...came, folder, person: typed.person })), changed: true };
      case 'odd': return wrong(setup.oddDesk(came.bad.field ?? '', wrongWith(came.bad.why)));
      case 'no-area': return wrong(setup.noArea(came.name));
      case 'no-address': return wrong(setup.noAddress(came.word));
      case 'same': return yes(setup.deskSame(came.file));
      case 'changed': return { ...yes(setup.deskChanged(came)), changed: true };
      case 'differs': return { code: ENDS.no, says: setup.deskDiffers(came) };
      case 'needs-copies': return { code: ENDS.no, says: setup.needsCopies(came) };
      case 'needs-person': return { code: ENDS.no, says: setup.needsPerson(came) };
      case 'lies-elsewhere': return { code: ENDS.no, says: setup.liesElsewhere(came) };
      case 'no-computer': return { code: ENDS.broken, says: setup.firstTheComputer(names.file('computer.json')) };
      case 'no-key': return { code: ENDS.broken, says: says.keyOf(came.key, names.led(came.file)) };
      case 'there already': return { code: ENDS.no, says: setup.thereAlready(came.file) };
      case 'no room': return { code: ENDS.broken, says: setup.noRoom(came.file) };
      case 'could not ask': return { code: ENDS.broken, says: setup.notThere(came.file) };
    }
  }

  const DOES: Readonly<Record<string, Takes & { /** It looks the names up by itself. */ namesLater?: true; /** Its words go to a person, or it says how this computer is set up: then bad rules for words are told. */ sends?: true; does(line: Line): Promise<Reply> }>> = {
    help: { words: ['agents', '--child'], async does({ words }) { return words.has('agents') ? forAgents(command.isChild || words.has('--child')) : yes(HELP); } },
    template: { words: KINDS, async does({ words }) { const kind = KINDS.find((one) => words.has(one)); return kind && words.size === 1 ? yes(templateOf(kind)) : wrong(noTemplate); } },
    ask: { sends: true, given: 1, words: ['--check'], values: ['--project'], async does({ given: [file], words, values }) {
      return textFrom(file, async (text) => answer(await command.ask(text, { project: values.get('--project') ?? null, tries: words.has('--check') }), ({ item, isBack, isOld, ended }) =>
        item === null ? asks.wouldFit : ended ? asks.askedBefore(item, ended) : isOld ? asks.askedAlready(item) : asks.asked(item, isBack), 'changes', asks.NOT_ASKED));
    } },
    change: { sends: true, given: 2, async does(line) {
      const item = itemIn(line);
      return item === null ? wrong(asks.noNumber) : textFrom(line.given[1], async (text) => { const came = await command.change(item, text); return came.ok && came.value.isSame ? { code: ENDS.no, says: asks.sameWords } : answer(came, () => asks.changed(item)); });
    } },
    withdraw: { sends: true, given: 1, values: ['--why', '--quotes'], async does(line) {
      const [item, why] = [itemIn(line), line.values.get('--why')];
      if (item === null) return wrong(asks.noNumber);
      return why === undefined ? wrong(asks.noReason) : answer(await command.withdraw(item, why, line.values.get('--quotes') ?? null), () => asks.withdrawn(item));
    } },
    close: { sends: true, given: 1, values: ['--cites'], async does(line) {
      const [item, cites] = [itemIn(line), numberIn(line.values.get('--cites') ?? '')];
      return item === null || cites === null ? wrong(closes.noCites) : answer(await command.close(item, cites), () => closes.closed(item, cites));
    } },
    /** For a script it prints what the desk says, each question in the form `list` of the wire, and all of them at once. */
    list: { words: ['--all', '--json'], async does({ words }) { return answer(await command.list(words.has('--all'), { tells: !words.has('--json') }), ({ questions, project, otherwise, lost }) => words.has('--json') ? JSON.stringify({ form: 1, ok: true, more: false, questions }) : lines(asks.waiting(questions, project, otherwise), lost && back.lostOutside(lost)), 'reads'); } },
    /** For a script alone: each answer in the form `HEARD` of the wire with what this computer says of it, and the keys. */
    answers: { words: ['--json'], values: ['--since'], async does({ words, values }) {
      const since = momentIn(values.get('--since') ?? '');
      if (since === null || !words.has('--json')) return wrong(answers.noAnswers);
      const came = await command.answers(since);
      return noInWords(came, answers.NO_ANSWERS) ?? answer(came, (all) => JSON.stringify({ form: 1, ...all, more: false }), 'reads');
    } },
    /** The waiting begins in the step in which the line is read, so nothing is looked up ahead of it. */
    wait: { given: 1, namesLater: true, async does(line) {
      const item = itemIn(line);
      const [looked, came] = await Promise.all([command.names(), item === null ? null : command.wait(item)]);
      names = looked;
      return came === null ? wrong(asks.noNumber) : tells(came);
    } },
    show: { given: 1, words: ['--proof'], async does(line) {
      const [place, letter] = [placeIn(line), markIn(line.given[0] ?? '')];
      if (letter?.talk) return showsWords(letter.mark, line.words.has('--proof'));
      if (letter && letter.item === null) return { code: ENDS.no, says: answers.news(letter.mark) };
      if (place === null) return wrong(answers.noMark);
      const there = await command.show(place.item);
      if (!there.ok) return refusal(there.not, 'reads');
      const one = place.mark === null ? there.value.holds : there.value.answers.find(({ mark }) => mark === place.mark) ?? null;
      if (one === null && (place.mark !== null || line.words.has('--proof'))) return { code: ENDS.no, says: answers.elsewhere(place.item, place.mark ?? '') };
      if (line.words.has('--proof') && one) return { code: one.why === null && one.wentBack === null ? ENDS.yes : ENDS.no, says: JSON.stringify(one.proof) };
      const { code, says: text } = await tells(there);
      return { code: one === there.value.holds ? code : ENDS.no, says: text };
    } },
    use: { given: 1, words: ['--words-read'], values: ['--for', '--text', '--pick', '--place', '--to'], many: ['--file'], async does(line) {
      const letter = markIn(line.given[0] ?? '');
      if (letter?.talk) {
        const where = await command.where();
        return { code: ENDS.no, says: answers.noUseOfWords(letter.mark, where.is === 'desk' && where.computer.yesEverywhere) };
      }
      const [place, where = null, to = null, file] = [placeIn(line), line.values.get('--place'), line.values.get('--to'), line.values.get('--text')];
      /** Whoever says where it goes and to whom has said what is done with it. */
      const what = line.values.get('--for') ?? (to === null ? undefined : where ?? undefined);
      if (place === null) return wrong(answers.noMark);
      if (what === undefined) return wrong(answers.noWhat);
      return withText(file, async (text) => {
        const came = await command.use(place.item, { mark: place.mark, what, pick: line.values.get('--pick') ?? null, text, place: where, to, files: line.many, wordsRead: line.words.has('--words-read') });
        return noInWords(came, { gone: answers.notHere(place.item) }) ?? (came.ok ? { code: ENDS_USED[came.value.is] ?? ENDS.no, says: answers.used(names.file, came.value, file === '-' ? undefined : file) } : came.not.is === 'unknown' ? { code: ENDS.unsure, says: answers.unheard } : refusal(came.not, 'changes'));
      });
    } },
    done: { given: 1, words: ['--unknown'], async does(line) {
      const [place, known] = [placeIn(line), !line.words.has('--unknown')];
      if (place === null) return wrong(answers.noMark);
      const came = await command.done(place.item, { mark: place.mark, known });
      return noInWords(came, answers.NOT_DONE) ?? orNo(came, answers.done(known), answers.nothingUsed);
    } },
    reply: { sends: true, given: 2, many: ['--file'], words: ['--settled', '--waits'], async does(line) {
      const [place, words, letter] = [placeIn(line), line.given[1], markIn(line.given[0] ?? '')];
      const [settled, waits] = [line.words.has('--settled'), line.words.has('--waits')];
      if (letter?.talk && words !== undefined) {
        if (settled || waits) return wrong(answers.wordsTakeNeither);
        if ((await command.where()).is === 'desk' && !await command.isShown()) return { code: ENDS.no, says: answers.talkOff };
        const came = await command.replyToWords(letter.mark, words === '-' ? await beside.heard() : words, line.many);
        return noInWords(came, answers.NOT_REPLIED(letter.mark)) ?? answer(came, () => answers.repliedToWords(letter.mark));
      }
      if (place === null || words === undefined) return wrong(answers.noReply);
      if (line.many.length > 0) return wrong(answers.filesToWordsOnly);
      if (settled === waits) return wrong(answers.sayWhether);
      const came = await command.reply(place.item, { mark: place.mark, words: words === '-' ? await beside.heard() : words, settled });
      if (came.ok) return came.value === null ? { code: ENDS.no, says: answers.nothingToReply } : yes(answers.replied(place.item, came.value.mark, came.value.stood));
      return noInWords(came, settled ? answers.NOT_SETTLED : {}) ?? answer(came, () => '');
    } },
    find: { given: 20, values: ['--before'], async does({ given, values }) {
      const [typedBefore, before] = [values.get('--before'), numberIn(values.get('--before') ?? '')];
      if (given.length === 0 || (typedBefore !== undefined && before === null)) return wrong(answers.noWords);
      return answer(await command.find(given.join(' '), before), ({ found, more }) => answers.found(found, more), 'reads');
    } },
    files: { given: 2, async does(line) {
      const [letter, folder] = [markIn(line.given[0] ?? ''), line.given[1]];
      const item = letter?.talk ? letter.mark : itemIn(line);
      if (item === null || folder === undefined) return wrong(answers.noFolder);
      const came = await command.files(item, folder.replace(/(.)[\\/]+$/, '$1'));
      return noInWords(came, typeof item === 'string' ? { gone: answers.noWordsHere(item) } : {}) ?? (came.ok ? { code: came.value.lost.length > 0 ? ENDS.no : ENDS.yes, says: answers.files(came.value) } : refusal(came.not, 'reads'));
    } },
    say: { sends: true, given: 1, does: ({ given: [file] }) => textFrom(file, async (text) => answer(await command.say(text), () => answers.said), answers.noSay) },
    alarm: { sends: true, given: 1, words: ['--over', '--night'], values: ['--since', '--from'], async does({ given: [name = ''], words, values }) {
      if (!/^[\w.-]{1,64}$/.test(name)) return wrong(answers.noAlarmName);
      if (words.has('--over')) return words.size + values.size > 1 ? wrong(answers.overAlone) : answerAlarm(await command.over(name), answers.over);
      const [typedSince = '', hour] = [values.get('--since'), hourIn(values.get('--since') ?? '')];
      const since = hour === null ? momentIn(typedSince) : command.lastAt(hour);
      if (since === null) return wrong(answers.noSince);
      const text = (await beside.heard()).trim();
      return text === '' ? wrong(answers.noAlarm) : answerAlarm(await command.alarm({ name, from: values.get('--from') ?? null, since, text, night: words.has('--night') }), (calls) => answers.ALARMED[calls](name));
    } },
    release: { given: 1, async does({ given: [first = ''] }) {
      const letter = markIn(first);
      return letter === null ? wrong(answers.noLetter) : answer(await command.release(letter.mark), () => answers.released(letter.mark));
    } },
    status: { sends: true, words: ['--json'], async does({ words }) {
      const look = await command.status();
      const { said, letters, isWithoutThreads, stops, beside, keeps, wentBack, ...status } = look;
      const own = lines(...stops.map((one) => says.stopped(names.file, one)), ...beside === null ? [] : [says.copy(names.file, beside.folder, beside.copy, beside.keeper)], keeps && copies({ ...keeps, file: names.file }));
      const isCopied = (beside === null || beside.copy.is === 'holds' || (beside.copy.is === 'none' && beside.keeper === null)) && (keeps === null || (keeps.why === null && keeps.lacks.length === 0));
      const bad = words.has('--json') ? await command.badWording() : null;
      const agents = status.where.is !== 'desk' || words.has('--json') ? null : status.where.computer.talks ? await command.shownHere() : 'shut';
      const shownAgents = agents === null ? null : agents === 'shut' ? says.agentsNotShown(names.file('computer.json')) : says.agentsShown(agents.open, agents.read === null ? null : command.hourOf(agents.read));
      const ends = async (reply: Reply, more: Pick<Told, 'apart' | 'trouble' | 'isFetched' | 'isHeard'>): Promise<Reply> =>
        words.has('--json') ? { code: reply.code, says: asJson({ names, look, bad, since: command.minutesSince, ...more }) } : reply;
      const unheard = { apart: [], trouble: null, isFetched: false, isHeard: false };
      if (said && !said.ok) { const { code, says: why } = await refusal(said.not, 'reads'); return ends({ code, says: lines(told(names, status), why, warnings(names, status), shownAgents, own) }, unheard); }
      const here = status.where.is === 'desk' ? status.where.computer : null;
      const apart = (['desk', 'area'] as const).flatMap((what) => { const [named, there] = [here?.[what] ?? null, said?.value[what]]; return named !== null && there !== undefined && there !== named ? [{ what, here: named, there }] : []; });
      if (apart.length > 0) return ends({ code: ENDS.broken, says: lines(told(names, status), ...apart.map((one) => says.otherDesk(names.file, one.what, one.here, one.there)), warnings(names, status), shownAgents, own) }, { ...unheard, apart });
      const fetches = status.desk?.answers === true && isWithoutThreads && says.fetches(names.file);
      const none = status.desk?.answers === true && letters && !fetches ? letters.trouble === 'old-desk' && wentBack ? back.oldDesk(wentBack) : letters.trouble === 'closed-return' ? back.closedReturn(names.file) : says.noLetters(names.file, letters) : null;
      /** The file lies where the desk does, which only its own computer is told. */
      const shut = said?.value.page === undefined ? null : PAGE[said.value.page](beside?.folder ? `${beside.folder}/desk.json` : 'desk.json', null);
      const opensOn = (said?.value.opens_on ?? []).map(opensToo);
      return ends({ code: said?.value.open === false ? ENDS.chat : endOf(status) || (none === null && shut === null && stops.length === 0 && isCopied ? ENDS.yes : ENDS.broken), says: lines(told(names, status), said?.value.open === false ? asks.REFUSED.closed : deskSays(names, status), shut, ...opensOn, none, fetches, warnings(names, status), shownAgents, own) },
        { apart, trouble: none === null || !letters?.trouble ? null : { word: letters.trouble, since: letters.since }, isFetched: Boolean(fetches), isHeard: true });
    } },
    /** For whoever installs Front Desk. The same line changes nothing, and only the settings of a desk that is there take what another one adds. */
    setup: { given: 1, values: ['--desk', '--name', '--area', '--called', '--network', '--person', '--port'], words: ['--exactly'], many: ['--computer'], lists: ['--no-page-for'], async does({ given: [folder], words, values, many, lists }) {
      if (names.both) return { code: ENDS.broken, says: says.bothPlaces(names.both) };
      const [desk, name, person] = [values.get('--desk'), values.get('--name'), values.get('--person')];
      const isTyped = (...names: readonly string[]) => names.some((one) => values.has(one));
      if (folder === undefined && desk !== undefined && name !== undefined && !isTyped('--person', '--port') && !words.has('--exactly') && many.length === 0 && !lists.has('--no-page-for')) return setsComputer({ address: desk, name, area: values.get('--area') ?? 'Home', called: values.get('--called') ?? null, network: values.get('--network') ?? null });
      const others = many.map(computerIn);
      if (folder === undefined || folder === '-' || person === undefined || isTyped('--desk', '--name', '--area', '--called', '--network')) return wrong(setup.noSetup);
      const typedShut = lists.get('--no-page-for') ?? null;
      const shut = typedShut?.length === 1 && typedShut[0] === 'nobody' ? [] : typedShut;
      return setsDesk(folder.replace(/(?<=.)\/+$/, ''), { person, port: values.has('--port') ? Number(values.get('--port')) : null, others, exactly: words.has('--exactly'), shut });
    } },
    'go-back': { given: 2, values: ['--name'], async does({ given: [root, folder], values }) {
      const name = values.get('--name');
      if (root === undefined || folder === undefined || name === undefined) return wrong(goes.noGoBack);
      const at = { root, folder: folder.replace(/(?<=.)[\\/]+$/, ''), name };
      const came = await beside.goesBack(at);
      switch (came.is) {
        case 'back': return yes(goes.back(at, came));
        case 'cut': return { code: ENDS.broken, says: goes.cut(at, came) };
        default: return { code: ENDS.no, says: goes.NOT_BACK[came.is]({ ...at, file: names.file }, came as never) };
      }
    } },
    key: { async does() {
      const { made, ...there } = await command.makeKey();
      const file = there.where.is === 'desk' ? names.led(there.where.computer.server.keyFile) : '';
      if (made === 'no room') return { code: ENDS.broken, says: says.noRoom(file) };
      if (made === 'could not ask') return { code: ENDS.broken, says: says.notWritten(file) };
      if (there.key === null) return { code: endOf({ ...there, desk: null }), says: told(names, there) };
      return { code: typeof there.key === 'string' ? ENDS.broken : ENDS.yes, says: lines(made === 'written' && says.keyMade(file), told(names, there)) };
    } },
    hook: { words: [...MOMENTS, ...HOSTS], async does({ words }) {
      const [moment, host] = [MOMENTS.find((one) => words.has(one)), HOSTS.find((one) => words.has(one))];
      if (!moment || !host || words.size !== 2) return wrong(NO_HOOK);
      const text = moment === 'end' ? await atTheEnd(lastWords(await beside.heard())) : moment === 'start' ? await atTheStart(await beside.heard()) : (await forAgents(true)).says;
      return yes(answerTo(host, moment, text));
    } },
  };
  return async ([name = 'help', ...rest]) => {
    const one = Object.hasOwn(DOES, name) ? DOES[name] : undefined;
    if (!one) return wrong(notKnown(name));
    if (!one.namesLater) names = await command.names();
    const line = placed(rest, one);
    /** A script reads the last line of `setup`, so it stands under every end of it. */
    const ends = (reply: Reply): Reply => name === 'setup' ? { code: reply.code, says: lines(reply.says, setup.changedLine(reply.changed === true)) } : reply;
    if ('odd' in line) return ends(wrong(tooMuch(name, line.odd)));
    const [reply, bad] = [ends(await one.does(line)), one.sends && !line.words.has('--json') ? await command.badWording() : null];
    return bad ? { ...reply, says: lines(reply.says, asks.badWording(names.file, bad.at)) } : reply;
  };
}
