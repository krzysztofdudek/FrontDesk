import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { keyIn, type Comes, type Line } from '../domain/book.ts';
import type { Person } from '../domain/may.ts';
import { isBarred, misfitIn } from '../domain/misfit.ts';
import type { Address, People } from './change-keys.ts';

const isSame = (one: Person, other: Person) => one.runsThePage === other.runsThePage && JSON.stringify([one.projects, one.areas]) === JSON.stringify([other.projects, other.areas]);
/** What is left to somebody whom the settings name no more. */
const nothing = (name: string): Person => ({ name, runsThePage: false, projects: [], areas: [] });

/**
 * The desk takes from its settings who may see what, at each start. The keys come in with a person whom it does not know yet, and never
 * later: one that has ended since would count again. One that is added to somebody whom it knows is passed over. They are written first, so a start that was cut goes on where it stopped.
 */
export const comeIn = (people: People, all: readonly Comes[], address: Address, printsDigits: boolean, now: string): Promise<Result<null>> => people.decide((book) => isBarred(misfitIn(book, all, address, printsDigits)) ? refuse('misfit') : done<readonly Line[]>([
  ...all.flatMap(({ person, keys }): Line[] => {
    const known = book.people.get(person.name);
    if (known) return isSame(known, person) ? [] : [{ kind: 'person', at: now, person }];
    return [...keys.filter(({ entry }) => keyIn(book, entry.id) === null).map(({ entry, about }): Line => ({ kind: 'key', at: now, person: person.name, entry, about, waits: false })), { kind: 'person', at: now, person }];
  }),
  ...[...book.people.values()].filter((one) => !all.some(({ person }) => person.name === one.name) && !isSame(one, nothing(one.name))).map((one): Line => ({ kind: 'person', at: now, person: nothing(one.name) })),
]));
