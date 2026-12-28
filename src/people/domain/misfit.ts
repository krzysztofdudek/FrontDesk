import { isGood, keyIn, keysOf, type Book, type Comes, type Key } from './book.ts';

/**
 * What does not fit about these people. The desk begins with two of them: `new-key`, for a key that comes later is passed over and that is said, and `no-key-yet`: nobody can come in, and a computer may print the digits for a first key.
 * `key`: what the person calls it. `before`: whose it was at the first start, or for which page, or who is named no more. `path`: where it stands in the settings.
 */
export type Misfit = { why: 'no-key' | 'no-key-yet' | 'new-key' | 'left-out' | 'other-key' | 'other-person' | 'other-address' | 'replaced'; person: string; key: string; before: string; path: readonly (string | number)[] };
export const isBarred = (misfit: Misfit | null) => misfit !== null && misfit.why !== 'no-key-yet' && misfit.why !== 'new-key';
/**
 * The keys of the settings come in once. Whoever takes one out later would find it open the page all the same, and whoever changes the address would stand before a closed page, so with such a change the
 * desk does not begin. What keeps it from beginning is told before what does not. A key that came in over the page is told by the one that vouched for it, or came by the eight digits, and the settings know nothing of it.
 */
/** Whoever is named no more loses every right without a word. When somebody unknown comes in the same change it is most often the same person under a name that is spelt otherwise. */
function replacedIn(book: Book, all: readonly Comes[]): Misfit | null {
  const left = [...book.people.values()].find(({ name, runsThePage, projects, areas }) => (runsThePage || projects.length > 0 || areas.length > 0) && !all.some(({ person }) => person.name === name) && keysOf(book, name).some(isGood));
  const at = all.findIndex(({ person }) => !book.people.has(person.name));
  return left && at >= 0 ? { why: 'replaced', person: all[at]?.person.name ?? '', key: '', before: left.name, path: ['people', at, 'name'] } : null;
}
export function misfitIn(book: Book, all: readonly Comes[], { site, pages }: { site: string; pages: readonly string[] }, printsDigits: boolean): Misfit | null {
  const [page = ''] = pages;
  const isHere = ({ entry }: Pick<Key, 'entry'>) => entry.site === site && entry.pages.includes(page);
  let added: Misfit | null = null;
  for (const [n, { person: { name: person }, keys }] of all.entries()) {
    const says = (why: Misfit['why'], { name, device }: Key['about'], path: Misfit['path'], before = '') => ({ why, person, key: name ?? device, before, path });
    for (const [k, { entry, about }] of keys.entries()) {
      const [before, path] = [keyIn(book, entry.id), ['people', n, 'keys', k]];
      if (!before) { if (book.people.has(person)) added ??= says('new-key', about, path); continue; }
      if (before.person !== person) return says('other-person', about, ['people', n, 'name'], before.person ?? '');
      if (before.entry.public !== entry.public) return says('other-key', about, path);
      if (isGood(before) && !isHere(before)) return says('other-address', about, ['address'], before.entry.pages[0]);
    }
    const left = keysOf(book, person).find((key) => isGood(key) && !key.entry.vouched && !key.first && book.people.has(person) && !keys.some(({ entry }) => entry.id === key.entry.id));
    if (left) return says('left-out', left.about, ['people', n, 'keys']);
  }
  const replaced = replacedIn(book, all);
  if (replaced) return replaced;
  const at = all.findIndex(({ person }) => person.runsThePage);
  const runs = all[at];
  const counts = runs && (book.people.has(runs.person.name) ? keysOf(book, runs.person.name).filter(isGood) : runs.keys);
  /** The settings know nothing of a key that came in over the page or by the eight digits. It opens no other page either, and as long as it counts nobody gets new digits. */
  const [elsewhere] = runs && book.people.has(runs.person.name) ? counts ?? [] : [];
  if (elsewhere && !counts?.some(isHere)) return { why: 'other-address', person: runs?.person.name ?? '', key: elsewhere.about.name ?? elsewhere.about.device, before: elsewhere.entry.pages[0] ?? '', path: ['address'] };
  return counts && !counts.some(isHere) ? { why: printsDigits ? 'no-key-yet' : 'no-key', person: runs.person.name, key: '', before: '', path: ['people', at, 'keys'] } : added;
}
