import { MINUTE } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import type { Clock } from '../../shared/ports/clock.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';
import { add, calledFor, isNight, newOf, overIn, refusedAt, without, type Book, type Callee, type Reason } from '../domain/book.ts';
import { callsOf, type Sentences } from '../domain/call.ts';
import type { Device } from '../domain/device.ts';
import { readCalls, writeCalls } from '../forms/calls.ts';
import type { Push } from '../ports/push.ts';

const FILE = 'calls.json';
/** So long a service keeps a call for a device that is switched off. */
const LIVES_S = 24 * 3600;
/** What the device finds out about the person behind it: null for one whose key counts no more. */
export type ReasonsOf = (id: string, zone: string) => { reasons: readonly Reason[]; waits: number } | null;
export type Around = { reasonsOf: ReasonsOf; /** When this device last showed what waits, by the time that runs whatever the clock on the wall was set to. */ lookedAt(id: string): number; /** The rows of which nobody knows yet whether they are over. */ unheard: readonly string[] };

/** What came of calling one device, for whoever has to find out afterwards whether it was called. `open`: the page was open there. */
export type Outcome = 'sent' | 'open' | 'refused' | 'gone' | 'silent';

/** Who wants to be called, and for what each was called. A file that cannot be read stays as it is: nobody is called then, and every switch stands off. */
export async function openCalls({ store, push, clock, tells }: { store: FileStore; push: Push; clock: Clock; tells(outcome: Outcome): void }, says: Sentences) {
  const came = await store.get(FILE);
  const read = came === 'could not ask' ? refuse('cannot-read') : came === 'nothing there' ? done<Book>([]) : readCalls(came.text);
  let book: Book = read.ok ? read.value : [];
  let last: Promise<unknown> = Promise.resolve();
  /** One change after the other. What a device was called for counts here though the disk did not take it, or it would be called every minute. */
  function change(how: (book: Book) => Book, onDisk: boolean): Promise<Result<null>> {
    const step = async () => {
      if (!read.ok) return read;
      const next = how(book);
      if (JSON.stringify(next) === JSON.stringify(book)) return done(null);
      const written = await store.put(FILE, writeCalls(next));
      if (written === 'written' || !onDisk) book = next;
      return written === 'written' ? done(null) : refuse(written === 'no room' ? 'no-room' : 'no-disk');
    };
    const mine = last.then(step, step);
    last = mine;
    return mine;
  }

  /** Since when each new thing waits for a device. For a minute the desk gathers what comes. */
  const noticed = new Map<string, Map<string, number>>();
  /** Whose service gave no answer the last time. It is asked again all the while, and that is told once. */
  const silent = new Set<string>();
  async function calls(callee: Callee, { reasonsOf, lookedAt, unheard }: Around): Promise<void> {
    const mine = reasonsOf(callee.id, callee.zone);
    if (mine === null) { await change((all) => without(all, callee.id), false); return; }
    const { reasons, waits } = mine;
    await change((all) => overIn(all, callee, reasons, unheard), false);
    const now = book.find(({ id }) => id === callee.id);
    const fresh = now && !now.refused ? newOf(now, reasons) : [];
    const [before, at] = [noticed.get(callee.id), clock.passed()];
    const nameOf = ({ row, mark }: Reason) => JSON.stringify([row, mark]);
    const sinceOf = (one: Reason) => before?.get(nameOf(one)) ?? at;
    noticed.set(callee.id, new Map(fresh.map((one) => [nameOf(one), sinceOf(one)])));
    if (!now || fresh.length === 0) return;
    /** A page asks only while somebody sees it, so whatever it has got since then needs no call. */
    const isSeen = (one: Reason) => lookedAt(callee.id) > sinceOf(one);
    const seen = fresh.filter(isSeen);
    if (seen.length > 0) { await change((all) => calledFor(all, now, seen), false); tells('open'); }
    const due = fresh.filter((one) => !isSeen(one) && (one.urgent || !isNight(clock.now(), callee.zone)));
    if (!due.some((one) => at - sinceOf(one) >= MINUTE)) return;
    const over = now.called.filter((one) => one.over).map(({ row }) => row);
    for (const { said, urgent, replaces, reasons: these } of callsOf(due, { waits, over }, says)) {
      const sent = await push.send(now.to, { text: JSON.stringify(said), lives: LIVES_S, urgent, replaces });
      if (sent === 'could not ask') { if (!silent.has(callee.id)) tells('silent'); silent.add(callee.id); return; }
      silent.delete(callee.id);
      tells(sent);
      if (sent === 'gone') { await change((all) => all.filter(({ to }) => to.endpoint !== now.to.endpoint), false); return; }
      if (sent === 'refused') { await change((all) => refusedAt(all, now), false); return; }
      await change((all) => calledFor(all, now, these, said.over), false);
    }
  }

  return {
    get book() { return book; },
    /** This browser wants to be called. One that has lost its memory comes under another name with the same keys; whoever has only the address of somebody's browser takes nobody off the list. */
    add: (one: { id: string; to: Device; zone: string; reasons: readonly Reason[] }): Promise<Result<null>> =>
      book.some(({ id, to }) => id !== one.id && to.endpoint === one.to.endpoint && !(to.keys.p256dh === one.to.keys.p256dh && to.keys.auth === one.to.keys.auth)) ? Promise.resolve(refuse('bad-call')) : change((all) => add(all, one), true),
    remove: (id: string) => change((all) => without(all, id), true),
    /** Calls every device for which something new waits. */
    async round(around: Around): Promise<void> { await Promise.all(book.map((one) => calls(one, around))); },
  };
}
export type Calls = Awaited<ReturnType<typeof openCalls>>;
