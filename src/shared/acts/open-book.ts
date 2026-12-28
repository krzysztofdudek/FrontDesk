import { done, refuse, type Result } from '../domain/result.ts';
import type { Journal } from '../ports/journal.ts';

/** What a journal says, read once and then kept beside it. A line changes the book only when it is on the disk. */
export type Kept<Book, Line> = {
  readonly book: Book;
  add(...lines: Line[]): Promise<Result<null>>;
  /** Decides by the book as it is when all before it is written, so of two that come at once the second one sees the first. */
  decide(how: (book: Book) => Result<readonly Line[]>): Promise<Result<null>>;
  /** Writes the journal anew, with each line as `how` gives it back. The book it makes has to stay the same. */
  shorten(how: (line: Line, book: Book) => Line): Promise<Result<null>>;
};
export type Form<Book, Line> = { empty: Book; after(book: Book, line: Line): Book; write(line: Line): string; read(text: string): Result<Line>; /** What a program that starts makes of what the one before left. */ start?(book: Book): Book };

export async function openBook<Book, Line>(journal: Journal, { empty, after, write, read, start = (book) => book }: Form<Book, Line>): Promise<Result<Kept<Book, Line>>> {
  async function whole(): Promise<Result<Book>> {
    const lines = await journal.lines();
    if (lines === 'could not ask') return refuse('cannot-read');
    let book = empty;
    for (const [at, text] of (lines === 'nothing there' ? [] : lines).entries()) {
      const line = read(text);
      if (!line.ok) return refuse(`${line.refused}:${at + 1}`);
      book = after(book, line.value);
    }
    return done(book);
  }
  const first = await whole();
  if (!first.ok) return first;
  let book = start(first.value);
  /** After a failure nobody knows whether the line is there, so the journal is read anew before the next one. */
  let sure = true;
  /** Whoever asked hears that their step failed. It holds up nobody behind them. */
  let last: Promise<unknown> = Promise.resolve();
  async function inOrder(how: (book: Book) => Result<readonly Line[]>): Promise<Result<null>> {
    if (!sure) {
      const again = await whole();
      if (!again.ok) return again;
      [book, sure] = [again.value, true];
    }
    const lines = how(book);
    if (!lines.ok) return lines;
    for (const line of lines.value) {
      sure = false;
      const came = await journal.add(write(line));
      sure = came === 'written' || came === 'no room';
      if (came !== 'written') return refuse(came === 'no room' ? 'no-room' : 'no-disk');
      book = after(book, line);
    }
    return done(null);
  }
  async function shorter(how: (line: Line, book: Book) => Line): Promise<Result<null>> {
    const lines = await journal.lines();
    if (typeof lines === 'string') return refuse('cannot-read');
    const now = lines.map((text) => { const line = read(text); return line.ok ? write(how(line.value, book)) : text; });
    if (now.every((text, at) => text === lines[at])) return done(null);
    const came = await journal.keep(now);
    sure = came !== 'could not ask';
    return came === 'written' ? done(null) : refuse(came === 'no room' ? 'no-room' : 'no-disk');
  }
  const inTurn = (step: () => Promise<Result<null>>): Promise<Result<null>> => { const mine = last.then(step, step); last = mine; return mine; };
  const decide: Kept<Book, Line>['decide'] = (how) => inTurn(() => inOrder(how));
  return done({ get book() { return book; }, add: (...lines) => decide(() => done(lines)), decide, shorten: (how) => inTurn(() => shorter(how)) });
}
