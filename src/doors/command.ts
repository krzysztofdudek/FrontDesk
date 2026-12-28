import { WHY_MOST, type Came, type Command, type Not, type Shown, type Status, type Used } from '../apps/command.ts';
import type { WentBackTo, Wish } from '../apps/copier.ts';
import { AGENTS, CHILD, SILENT, TO_THE_PAGE } from '../words/typed/agents.ts';
import * as answers from '../words/typed/answers.ts';
import * as asks from '../words/typed/asking.ts';
import * as doubts from '../words/typed/doubts.ts';
import * as closes from '../words/typed/closing.ts';
import * as says from '../words/typed/computer.ts';
import { copies } from '../words/typed/copies.ts';
import * as goes from '../words/typed/go-back.ts';
import * as setup from '../words/typed/setup.ts';
import { keyAdded, wrongWith } from '../words/typed/service.ts';
import * as back from '../words/typed/went-back.ts';
import { HELP, NO_HOOK, notKnown, tooMuch } from '../words/typed/help.ts';
import { KINDS, noTemplate, templateOf } from '../words/typed/template.ts';
import { own } from '../shared/both/own.js';
import { answerTo, HOSTS, lastWords, MOMENTS } from './hooks.ts';
import { hourIn, markIn, momentIn, numberIn, placed, type Line, type Takes } from './line.ts';

/**
 * How it ended, for a script. Only `yes` is a yes. What nobody foresaw ends with 70, set by the program.
 * `mend`: nothing was sent, and whoever typed can mend it. `chat`: there is no desk, it is silent or it does not know this computer, so ask in the chat.
 * `unsure`: nobody knows whether it arrived. `broken`: this computer is not set up right, so ask in the chat and tell whoever set it up.
 */
export const ENDS = { yes: 0, no: 1, mend: 2, chat: 3, unsure: 4, broken: 5 } as const;
export type Reply = { code: number; says: string };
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
const told = ({ where, key }: Pick<Status, 'where' | 'key'>) => lines(
  says.placeOf(where),
  where.is === 'desk' && key !== null && says.keyOf(key, where.computer.server.keyFile),
);
const warnings = ({ where }: Pick<Status, 'where'>) => lines(
  where.is === 'desk' && says.lacking(where.computer),
  where.is === 'desk' && where.computer.coordinator !== null && says.talksWith(where.computer.coordinator),
  (where.is === 'desk' || where.is === 'no-server') && where.passedOver.length > 0 && says.passedOver(where.passedOver),
);
const deskSays = ({ where, desk }: Status) => where.is !== 'desk' || desk === null ? null : !desk.answers ? says.unheard(where.computer.server.address, desk.why) : desk.apart > APART_MOST ? says.clocksApart(desk.apart) : says.answers;
/** Only what is in the way, for a call that did not go out. */
const inTheWay = (look: Status) => look.where.is !== 'desk' ? says.placeOf(look.where) : look.key === null || typeof look.key === 'string' ? told(look) : deskSays(look) ?? '';

/** What the desk said no with, as an end for a script. Whatever only the chat can help with ends as a silent desk does. */
const REFUSED_WITH: Partial<Record<keyof typeof asks.REFUSED, number>> = { 'bad-call': ENDS.mend, 'no-room': ENDS.chat, full: ENDS.chat, closed: ENDS.chat, 'no-disk': ENDS.chat, 'other-call': ENDS.broken, 'no-file': ENDS.unsure };

const ENDS_USED: Partial<Record<Used['is'], number>> = { used: ENDS.yes, needless: ENDS.yes, cut: ENDS.unsure };
const KEY_ENDS = { compared: ENDS.yes, 'counts already': ENDS.yes, 'has ended': ENDS.no, 'no such key': ENDS.no, 'other page': ENDS.broken, 'not written': ENDS.broken, damaged: ENDS.broken, 'could not ask': ENDS.broken } as const;

/** Answers one typed line. */
export function typed(command: Command, beside: Beside): (words: readonly string[]) => Promise<Reply> {
  /** A call that changes something may have been taken, though nobody heard it. */
  async function refusal(not: Not, does: 'reads' | 'changes', nothing = asks.NOTHING): Promise<Reply> {
    switch (not.is) {
      case 'mend': return wrong(asks.mended(not.mends, nothing));
      case 'taken': return { code: ENDS.no, says: asks.taken(not.taken.since) };
      case 'not-as-sent': return { code: ENDS.broken, says: asks.notAsSent(not.item) };
      case 'reads-otherwise': return { code: ENDS.broken, says: answers.otherwise(String(not.item)) };
      case 'no-first-words': return { code: ENDS.broken, says: asks.noFirstWords(not.item) };
      case 'not-seen': return { code: ENDS.unsure, says: asks.notSeen(not.item) };
      case 'not-kept': return { code: ENDS.broken, says: asks.notKept(not.item) };
      case 'child': return { code: ENDS.no, says: CHILD };
      case 'unknown-thread': return { code: ENDS.no, says: asks.noThread };
      case 'not-reached': return { code: endOf(not.look), says: inTheWay(not.look) };
      case 'unknown': return does === 'changes' ? { code: ENDS.unsure, says: asks.unsure } : { code: ENDS.chat, says: asks.unread };
      case 'stranger': { const { key } = await command.status(); return { code: ENDS.chat, says: asks.stranger(key === null || typeof key === 'string' ? '' : key.public) }; }
      case 'not-noted': return { code: ENDS.broken, says: answers.notNoted };
      case 'not-remembered': return { code: ENDS.broken, says: asks.notRemembered };
      case 'old-desk': return { code: ENDS.broken, says: back.oldDesk(not.went) };
      case 'closed-return': return { code: ENDS.broken, says: back.closedReturn };
      case 'other-version': return { code: ENDS.broken, says: asks.otherVersion };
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
  /** Words to the coordinator are never a yes, whoever signed them. */
  async function showsWords(mark: string, isProof: boolean): Promise<Reply> {
    const came = await command.words(mark);
    return noInWords(came, { gone: answers.noWordsHere(mark) }) ?? (came.ok ? { code: ENDS.no, says: isProof ? JSON.stringify(came.value.proof) : answers.talk(came.value) } : refusal(came.not, 'reads'));
  }
  const withText = (file: string | undefined, does: (text: string | null) => Promise<Reply>): Promise<Reply> => file === undefined ? does(null) : textFrom(file, does);
  /** The text that somebody hands in, from a file or by itself. */
  async function textFrom(file: string | undefined, does: (text: string) => Promise<Reply>, none = asks.noText): Promise<Reply> {
    if (file === undefined) return wrong(none);
    const text = file === '-' ? await beside.heard() : await beside.file(file);
    return text === null ? wrong(asks.noGiven(file)) : does(text);
  }

  const tells = async (came: Came<Shown>): Promise<Reply> => came.ok ? { code: came.value.isYes ? ENDS.yes : ENDS.no, says: answers.shown(came.value) } : refusal(came.not, 'reads');
  /** False: there was nothing that it could be done to. */
  const orNo = async (came: Came<boolean>, did: string, nothing: string): Promise<Reply> => came.ok ? { code: came.value ? ENDS.yes : ENDS.no, says: came.value ? did : nothing } : refusal(came.not, 'changes');

  /** What an agent hears at the start of a session. A child asks another agent, so nobody looks at the desk for it. Without a desk there is nothing to say. */
  async function forAgents(isChild: boolean): Promise<Reply> {
    const where = await command.where();
    if (where.is === 'no-file' || where.is === 'no-server') return yes('');
    if (isChild) return yes(CHILD);
    if (where.is === 'desk') return yes(await command.isSilent() ? SILENT : AGENTS);
    return { code: ENDS.broken, says: says.placeOf(where) };
  }
  async function atTheEnd(last: ReturnType<typeof lastWords>): Promise<string> { return last !== 'say nothing' && await command.asksInTheWrongPlace(last) ? TO_THE_PAGE : ''; }

  async function setsComputer(wanted: Parameters<Command['setUp']>[0]): Promise<Reply> {
    const file = '~/.config/front-desk/computer.json';
    const came = await command.setUp(wanted);
    if (came.is === 'odd') return wrong(setup.oddSetup(came.field));
    if (came.is !== 'set') return { code: came.is === 'there already' ? ENDS.no : ENDS.broken, says: came.is === 'there already' ? setup.thereAlready(file) : came.is === 'no room' ? setup.noRoom(file) : setup.notThere(file) };
    const { made, key, where } = await command.makeKey();
    if (where.is !== 'desk' || key === null) return { code: ENDS.broken, says: says.placeOf(where) };
    const { name, area, desk, server, network } = where.computer;
    const at = server.keyFile;
    if (typeof key === 'string') return { code: ENDS.broken, says: made === 'no room' ? says.noRoom(at) : made === 'could not ask' ? says.notWritten(at) : says.keyOf(key, at) };
    return yes(lines(made === 'written' && says.keyMade(at), setup.computerSet({ name: name ?? '', area: area ?? '', desk: desk ?? '', network: network ?? '', address: server.address, key: key.public })));
  }
  async function setsDesk(folder: string, typed: Parameters<Command['setUpDesk']>[1]): Promise<Reply> {
    const came = await command.setUpDesk(folder, typed);
    switch (came.is) {
      case 'set': return yes(setup.deskSet({ ...came, folder, person: typed.person }));
      case 'odd': return wrong(setup.oddDesk(came.bad.field ?? '', wrongWith(came.bad.why)));
      case 'other-area': return wrong(setup.otherArea(came));
      case 'no-computer': return { code: ENDS.broken, says: setup.firstTheComputer };
      case 'no-key': return { code: ENDS.broken, says: says.keyOf(came.key, came.file) };
      case 'there already': return { code: ENDS.no, says: setup.thereAlready(came.file) };
      case 'no room': return { code: ENDS.broken, says: setup.noRoom(came.file) };
      case 'could not ask': return { code: ENDS.broken, says: setup.notThere(came.file) };
    }
  }

  const DOES: Readonly<Record<string, Takes & { /** Its words go to a person, or it says how this computer is set up: then bad rules for words are told. */ sends?: true; does(line: Line): Promise<Reply> }>> = {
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
    wait: { given: 1, async does(line) { const item = itemIn(line); return item === null ? wrong(asks.noNumber) : tells(await command.wait(item)); } },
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
      const [place, where = null, to = null, file] = [placeIn(line), line.values.get('--place'), line.values.get('--to'), line.values.get('--text')];
      /** Whoever says where it goes and to whom has said what is done with it. */
      const what = line.values.get('--for') ?? (to === null ? undefined : where ?? undefined);
      if (place === null) return wrong(answers.noMark);
      if (what === undefined) return wrong(answers.noWhat);
      return withText(file, async (text) => {
        const came = await command.use(place.item, { mark: place.mark, what, pick: line.values.get('--pick') ?? null, text, place: where, to, files: line.many, wordsRead: line.words.has('--words-read') });
        return noInWords(came, { gone: answers.notHere(place.item) }) ?? (came.ok ? { code: ENDS_USED[came.value.is] ?? ENDS.no, says: answers.used(came.value, file === '-' ? undefined : file) } : came.not.is === 'unknown' ? { code: ENDS.unsure, says: answers.unheard } : refusal(came.not, 'changes'));
      });
    } },
    done: { given: 1, words: ['--unknown'], async does(line) {
      const [place, known] = [placeIn(line), !line.words.has('--unknown')];
      if (place === null) return wrong(answers.noMark);
      const came = await command.done(place.item, { mark: place.mark, known });
      return noInWords(came, answers.NOT_DONE) ?? orNo(came, answers.done(known), answers.nothingUsed);
    } },
    reply: { sends: true, given: 2, async does(line) {
      const [place, words] = [placeIn(line), line.given[1]];
      if (place === null || words === undefined) return wrong(answers.noReply);
      return orNo(await command.reply(place.item, { mark: place.mark, words: words === '-' ? await beside.heard() : words }), answers.replied(place.item), answers.nothingToReply);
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
    trust: { given: 5, values: ['--person', '--key'], async does({ given, values }) {
      const [digits, person] = [given.join('').replace(/\s/g, ''), values.get('--person')];
      if (!/^\d{20}$/.test(digits) || person === undefined) return wrong(answers.noDigits);
      return withText(values.get('--key'), async (entry) => {
        const came = await command.trust(digits, person, entry);
        return came.ok ? { code: KEY_ENDS[came.value], says: answers.TRUST[came.value](person) } : refusal(came.not, 'reads');
      });
    } },
    'first-key': { words: ['--again'], async does({ words }) {
      const came = await command.firstKey(words.has('--again'));
      return noInWords(came, answers.NO_FIRST_KEY) ?? (came.ok ? { code: came.value.until === null ? ENDS.no : ENDS.yes, says: answers.firstKey(came.value) } : refusal(came.not, 'changes'));
    } },
    distrust: { given: 5, values: ['--quotes'], async does({ given, values }) {
      const [digits, words = null] = [given.join('').replace(/\s/g, ''), values.get('--quotes')?.trim()];
      if (!/^\d{20}$/.test(digits) || words === '') return wrong(answers.noKeyToEnd);
      const came = await command.distrust(digits, words);
      return typeof came === 'string' ? { code: came === 'no such key' ? ENDS.no : ENDS.broken, says: answers.NOT_ENDED[came] } : { code: came.is === 'shown' ? ENDS.no : ENDS.yes, says: answers.DISTRUST[came.is](came, answers.inFours(digits)) };
    } },
    status: { sends: true, async does() {
      const { said, checks, letters, isWithoutThreads, stops, again, unlike, beside, keeps, wentBack, ...status } = await command.status();
      const twice = again && says.installedAgain(again);
      const own = lines(...stops.map(says.stopped), twice, ...unlike.map(says.pageUnlike), status.where.is === 'desk' && checks !== 'yes' && says.noChecks(checks), ...beside === null ? [] : [beside.added && keyAdded(beside.folder, beside.added), says.copy(beside.folder, beside.copy, beside.keeper)], keeps && copies(keeps));
      const isCopied = (beside === null || beside.copy.is === 'holds' || (beside.copy.is === 'none' && beside.keeper === null)) && (keeps === null || (keeps.why === null && keeps.lacks.length === 0));
      if (said && !said.ok) { const { code, says: why } = await refusal(said.not, 'reads'); return { code, says: lines(told(status), why, warnings(status), own) }; }
      const here = status.where.is === 'desk' ? status.where.computer : null;
      const apart = (['desk', 'area'] as const).flatMap((what) => { const [named, there] = [here?.[what] ?? null, said?.value[what]]; return named !== null && there !== undefined && there !== named ? [says.otherDesk(what, named, there)] : []; });
      if (apart.length > 0) return { code: ENDS.broken, says: lines(told(status), ...apart, warnings(status), own) };
      const fetches = status.desk?.answers === true && isWithoutThreads && says.FETCHES;
      const none = status.desk?.answers === true && letters && !fetches ? letters.trouble === 'old-desk' && wentBack ? back.oldDesk(wentBack) : letters.trouble === 'closed-return' ? back.closedReturn : says.noLetters(letters) : null;
      return { code: said?.value.open === false ? ENDS.chat : endOf(status) || (none === null && twice === null && stops.length === 0 && isCopied ? ENDS.yes : ENDS.broken), says: lines(told(status), said?.value.open === false ? asks.REFUSED.closed : deskSays(status), none, fetches, warnings(status), own) };
    } },
    /** A guard asks it, so it ends with 0 only when nothing is in doubt here. */
    doubts: { values: ['--settled', '--why'], async does({ values }) {
      const [typedMark, why] = [values.get('--settled'), values.get('--why')?.trim()];
      if (typedMark === undefined && why === undefined) {
        const came = await command.doubts();
        if (!came.ok) return refusal(came.not, 'reads');
        const { whole, pages, answers: some } = came.value;
        return { code: whole.length + pages.length + some.length === 0 ? ENDS.yes : ENDS.no, says: doubts.doubts(came.value) };
      }
      const mark = markIn(typedMark ?? '')?.mark;
      if (mark === undefined || why === undefined || why === '' || why.length > WHY_MOST) return wrong(doubts.noSettled(WHY_MOST));
      const came = await command.settle(mark, why);
      return !came.ok && came.not.is === 'not-remembered' ? { code: ENDS.broken, says: doubts.NOT_SETTLED } : orNo(came, doubts.settled(mark), doubts.notThere(mark));
    } },
    /** For whoever installs Front Desk. It never changes a file that is there. */
    setup: { given: 1, values: ['--desk', '--name', '--area', '--called', '--network', '--person', '--port'], many: ['--computer'], async does({ given: [folder], values, many }) {
      const [desk, name, person] = [values.get('--desk'), values.get('--name'), values.get('--person')];
      const isTyped = (...names: readonly string[]) => names.some((one) => values.has(one));
      if (folder === undefined && desk !== undefined && name !== undefined && !isTyped('--person', '--port') && many.length === 0) return setsComputer({ address: desk, name, area: values.get('--area') ?? 'Home', called: values.get('--called') ?? null, network: values.get('--network') ?? null });
      const others = many.map(computerIn);
      if (folder === undefined || folder === '-' || person === undefined || isTyped('--desk', '--name', '--area', '--called', '--network')) return wrong(setup.noSetup);
      return setsDesk(folder.replace(/(?<=.)\/+$/, ''), { person, port: values.has('--port') ? Number(values.get('--port')) : null, others });
    } },
    'go-back': { given: 2, values: ['--name', '--keys'], async does({ given: [root, folder], values }) {
      const [name, typedKeys] = [values.get('--name'), values.get('--keys')?.replace(/\s/g, '')];
      if (root === undefined || folder === undefined || name === undefined) return wrong(goes.noGoBack);
      if (typedKeys !== undefined && !/^(none|\d{4,20}(,\d{4,20})*)$/.test(typedKeys)) return wrong(goes.noKeys);
      const at = { root, folder: folder.replace(/(?<=.)[\\/]+$/, ''), name };
      const came = await beside.goesBack({ ...at, keys: typedKeys === undefined ? null : typedKeys === 'none' ? [] : typedKeys.split(',') });
      switch (came.is) {
        case 'back': return yes(goes.back(at, came));
        case 'asks': return { code: ENDS.no, says: goes.asks(came) };
        case 'cut': return { code: ENDS.broken, says: goes.cut(at, came) };
        default: return { code: ENDS.no, says: goes.NOT_BACK[came.is](at, came as never) };
      }
    } },
    key: { async does() {
      const { made, ...there } = await command.makeKey();
      const file = there.where.is === 'desk' ? there.where.computer.server.keyFile : '';
      if (made === 'no room') return { code: ENDS.broken, says: says.noRoom(file) };
      if (made === 'could not ask') return { code: ENDS.broken, says: says.notWritten(file) };
      if (there.key === null) return { code: endOf({ ...there, desk: null }), says: told(there) };
      return { code: typeof there.key === 'string' ? ENDS.broken : ENDS.yes, says: lines(made === 'written' && says.keyMade(file), told(there)) };
    } },
    hook: { words: [...MOMENTS, ...HOSTS], async does({ words }) {
      const [moment, host] = [MOMENTS.find((one) => words.has(one)), HOSTS.find((one) => words.has(one))];
      if (!moment || !host || words.size !== 2) return wrong(NO_HOOK);
      const text = moment === 'end' ? await atTheEnd(lastWords(await beside.heard())) : (await forAgents(command.isChild || moment === 'child')).says;
      return yes(answerTo(host, moment, text));
    } },
  };
  return async ([name = 'help', ...rest]) => {
    const one = Object.hasOwn(DOES, name) ? DOES[name] : undefined;
    if (!one) return wrong(notKnown(name));
    const line = placed(rest, one);
    if ('odd' in line) return wrong(tooMuch(name, line.odd));
    const [reply, bad] = [await one.does(line), one.sends ? await command.badWording() : null];
    return bad ? { ...reply, says: lines(reply.says, asks.badWording(bad.at)) } : reply;
  };
}
