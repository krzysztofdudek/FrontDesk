import { HOUR, later } from '../../shared/domain/moment.ts';
import { isFor, isGood, isWaiting, keyIn, readBy, triesOf, type Book, type Key } from '../domain/book.ts';
import { digitsOf } from '../domain/check.ts';
import { maySee, type Seer } from '../domain/may.ts';
import { ENDED, type Says } from '../domain/says.ts';

/** Which projects of which area ask on a computer. Whoever does not run the page knows a computer by those of them that they see. */
export type AsksOn = (computer: string) => readonly { area: string; project: string }[];
type Place = { on: string | null; project: string | null };
function placesOf(who: Seer, computers: readonly string[], asksOn: AsksOn): Place[] {
  if (who.runsThePage) return computers.map((on) => ({ on, project: null }));
  return [...new Set(computers.flatMap((on) => asksOn(on)).filter((one) => maySee(who, one)).map(({ project }) => project))].map((project) => ({ on: null, project }));
}
/** So long the page is told of a key that is gone, and of one that was let in. */
const NEWS_MS = 24 * HOUR;

/** The keys of this person, with what each computer says of them. */
export function keysFor(who: Seer, book: Book, says: readonly Says[], asksOn: AsksOn, now: string) {
  const person = who.name ?? '';
  const device = who.device?.id ?? '';
  const mine = book.keys.filter((key) => isFor(book, person, key) && (!key.waits || (isWaiting(key, now) && !key.away.has(device))));
  const of = (id: string) => says.filter(({ key }) => key === id);
  const counts = (on: string, id: string) => of(id).some((one) => one.on === on && one.why === null);
  /** Of a key that nobody has let in yet, the page works out the digits and the text to sign by itself. */
  const entryFor = ({ entry: { public: whole, site, pages }, waits }: Key) => waits ? { entry: { public: whole, site, pages } } : {};
  const whose = ({ entry: { vouched }, mine: known }: Key) => { const by = vouched && !known ? keyIn(book, vouched.by) : null; return by?.ended ? { name: by.about.name, device: by.about.device } : null; };
  const keys = mine.map((key) => {
    const { entry: { id, vouched }, about, ended } = key;
    const said = of(id);
    const heard = said.filter(({ spoken }) => spoken);
    return {
      id, ...about, here: who.device?.key === id, since: key.at, used: key.used, waits: key.waits, tries: triesOf(key, device), ...entryFor(key),
      why: ended === null && heard.length > 0 && heard.every(({ why }) => why !== null) ? heard[0]?.why ?? null : null,
      vouched: vouched ? { by: vouched.by, at: vouched.at, whose: whose(key) } : null,
      ended: ended && { at: ended.on, left: placesOf(who, said.filter(({ why, spoken }) => !spoken || why === null).map(({ on }) => on), asksOn), confirmed: placesOf(who, said.filter(({ why }) => why === ENDED).map(({ on }) => on), asksOn) },
    };
  });
  /** A computer that has spoken and counts none of this person's keys wants the digits of one. */
  const computers = [...new Set(says.filter(({ spoken }) => spoken).map(({ on }) => on))];
  const good = mine.filter(isGood);
  const lacks = computers.filter((on) => good.length > 0 && good.every(({ entry }) => !counts(on, entry.id)));
  const [first] = good;
  const lackedAt = placesOf(who, lacks, asksOn);
  const isNew = (key: Key) => key.entry.vouched && isGood(key) && key.at > later(now, -NEWS_MS) && key.entry.id !== who.device?.key && key.entry.vouched.by !== who.device?.key && !book.read.has(readBy(who.name ?? '', newsOf(key)));
  return {
    keys, removed: book.gone.filter(({ key, at }) => key.person === who.name && at > later(now, -NEWS_MS)).map(({ key: { entry: { id }, about }, confirmed }) => ({ id, name: about.name, device: about.device, confirmed: placesOf(who, confirmed, asksOn) })),
    unknownKey: first && lackedAt.length > 0 ? { project: lackedAt[0]?.project ?? null, digits: digitsOf(book, person, first.entry) ?? '', computers: who.runsThePage ? computers.map((on) => ({ name: on, has: !lacks.includes(on) })) : [] } : null,
    news: mine.filter(isNew).map((key) => ({ id: newsOf(key), code: 'new-key', at: key.at, key: { name: key.about.name, device: key.about.device } })),
    offer: book.offered.get(who.name ?? '')?.open === true && mine.filter(isGood).length === 1 ? [{ kind: 'second-key', id: 'second-key', at: book.offered.get(who.name ?? '')?.at ?? now } as const] : [],
  };
}
const newsOf = ({ entry }: Key) => `key ${entry.id}`;
