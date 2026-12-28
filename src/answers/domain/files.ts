import { afterQuestions, NO_QUESTIONS, type QuestionBook, type QuestionLine } from '../../questions/offers.ts';
import { DAY, later } from '../../shared/domain/moment.ts';
import { after, EMPTY, everyAnswer, type Answer, type Book, type Line } from './book.ts';
import { restsSince } from './left.ts';
import { isUnsaid } from './state.ts';

/** So long the files of a question stay at the desk after nothing more came of it. */
export const KEPT_MS = 90 * DAY;
type File = { sha256: string; bytes: number; name: string };
type Books = { answers: Book; questions: QuestionBook };
/** What was said to the coordinator, whose files stay as long as the talk. */
type Said = { at: string; files: readonly File[] };
export type Missing = { sha256: string; name: string; /** Null when only the talk names it. */ item: number | null };

/** Every question and every answer with the files that it names. */
const naming = ({ answers, questions }: Books): readonly { item: string; files: readonly File[]; by: Answer | null }[] =>
  [...[...questions.questions.values()].map(({ asked }) => ({ item: asked.item, files: asked.shown.files, by: null })), ...everyAnswer(answers).map((by) => ({ item: by.text.item, files: [...by.question.shown.files, ...by.text.files] as readonly File[], by }))];
/** Whether nothing more came of this question since before that moment. */
function isOver({ answers, questions }: Books, item: string, before: string): boolean {
  const one = questions.questions.get(item);
  const since = one ? restsSince(answers, one.asked, one.ended?.at ?? null) : null;
  return since !== null && since < before;
}
const sums = (all: readonly { files: readonly File[] }[]) => all.flatMap(({ files }) => files.map(({ sha256 }) => sha256));

/** The files that nobody needs any more: those of a question go some time after its end, and those of the talk stay. */
export function wornOut(books: Books, said: readonly Said[], before: string): ReadonlySet<string> {
  const over = new Set([...books.questions.questions.keys()].filter((item) => isOver(books, item, before)));
  const all = naming(books);
  const needed = new Set([...sums(all.filter(({ item }) => !over.has(item))), ...sums(said)]);
  return new Set(sums(all.filter(({ item }) => over.has(item))).filter((sha256) => !needed.has(sha256)));
}

/** The desk lists its files a little after its journals were read, and one may go meanwhile. */
const MARGIN_MS = DAY;
/** The files that have to lie at the desk and do not. `lie`: those that it has. An answer that was refused as it came may name files that nobody ever brought, so what it alone names is none of them. */
export function lackedBy(books: Books, said: readonly Said[], lie: ReadonlySet<string>, now: string): readonly Missing[] {
  const worn = wornOut(books, said, later(now, MARGIN_MS - KEPT_MS));
  const came = naming(books).filter(({ by }) => by === null || by.way.state !== 'refused' || isUnsaid(by.way));
  const all = [...came.flatMap(({ item, files }) => files.map((file) => ({ file, item: Number(item) }))), ...said.flatMap(({ files }) => files.map((file) => ({ file, item: null })))];
  const lacks = all.filter(({ file: { sha256 } }) => !lie.has(sha256) && !worn.has(sha256));
  return [...new Map(lacks.toReversed().map(({ file: { sha256, name }, item }) => [sha256, { sha256, name, item }])).values()].toReversed();
}

type Lines = { questions: readonly QuestionLine[]; answers: readonly Line[] };
type Turn = { of: 'questions'; line: QuestionLine; item: string } | { of: 'answers'; line: Line; item: string };
/** What has to lie at the desk before it writes this line. */
const broughtWith = ({ line }: Turn): readonly File[] => 'question' in line ? line.question.shown.files : line.kind === 'given' ? line.answer.text.files : [];
const namedIn = ({ line }: Turn): readonly File[] => 'answer' in line ? [...line.answer.question.shown.files, ...line.answer.text.files] : broughtWith({ line } as Turn);
/** Every line about a question that ever named one of these files, in the order in which both journals were written. */
function about({ questions, answers }: Lines, files: ReadonlySet<string>): readonly Turn[] {
  const items = new Map<string, string>();
  const itemIn = (line: Line): string | null => {
    if (!('answer' in line)) return 'item' in line ? line.item : 'id' in line ? items.get(`${line.id} ${line.person}`) ?? null : null;
    items.set(`${line.answer.id} ${line.answer.person}`, line.answer.text.item);
    return line.answer.text.item;
  };
  const asked = questions.flatMap((line): Turn[] => 'question' in line ? [{ of: 'questions', line, item: line.question.item }] : 'item' in line ? [{ of: 'questions', line, item: line.item }] : []);
  const given = answers.flatMap((line): Turn[] => { const item = itemIn(line); return item === null ? [] : [{ of: 'answers', line, item }]; });
  const theirs = new Set([...asked, ...given].filter((one) => namedIn(one).some(({ sha256 }) => files.has(sha256))).map(({ item }) => item));
  const all: Turn[] = [];
  const [left, right] = [asked, given].map((some) => some.filter(({ item }) => theirs.has(item))) as [Turn[], Turn[]];
  let next = 0;
  for (const one of left) { for (let two = right[next]; two && two.line.at < one.line.at; two = right[next]) { all.push(two); next += 1; } all.push(one); }
  return [...all, ...right.slice(next)];
}

/**
 * Which of these files the desk threw away by its own rule. A late reply or a changed answer wakes a question whose files went long ago, and from then on its last state names them again.
 * So every line is followed: a file may have gone when all that named it had been over for long enough, unless somebody brought it once more since.
 */
export function wentByRule(lines: Lines, said: readonly Said[], files: ReadonlySet<string>): ReadonlySet<string> {
  const went = new Set<string>();
  let books: Books = { answers: EMPTY, questions: NO_QUESTIONS };
  for (const one of about(lines, files)) {
    const { at } = one.line;
    for (const sha256 of wornOut(books, said.filter((words) => words.at <= at), later(at, MARGIN_MS - KEPT_MS))) went.add(sha256);
    books = one.of === 'answers' ? { ...books, answers: after(books.answers, one.line) } : { ...books, questions: afterQuestions(books.questions, one.line) };
    for (const { sha256 } of broughtWith(one)) went.delete(sha256);
  }
  /** Words bring their files with them, and those stay. */
  for (const sha256 of sums(said)) went.delete(sha256);
  return went;
}
