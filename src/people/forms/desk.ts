import { isText, listOf } from '../../shared/domain/fits.ts';
import { lineOf } from '../../shared/domain/line-of.ts';
import { isSecond } from '../../shared/domain/moment.ts';
import { isAddress, isAlone, isName } from '../../shared/domain/spelled.ts';
import type { Person } from '../domain/may.ts';
import { addressOf } from '../domain/opens.ts';

/** The settings of a desk: what is kept apart there, which computers may ask and what each may do beside that, and whose page it is. Whoever installs the desk writes the file, by hand or the first time with `front-desk setup`. The desk only reads it. */
export const FORM = 1;
export const DESK = 'desk.json';

type Other = { computer: string; area: string };
export type DeskSettings = {
  /** The name of the desk, which every question and every answer carries. */
  name: string;
  /** The one address of the page, and the port of this computer behind it. */
  address: string; port: number;
  areas: readonly { name: string; first: number; coordinator: { on: string; title: string } | null }[];
  computers: readonly { name: string; key: string; area: string }[];
  /** Which computer may ask whether a consent of another area was given. */
  confirms: readonly Other[];
  /** The computers that may fetch all answers of their area, or send an alarm. */
  answers: readonly string[]; alarms: readonly string[];
  /** The one computer that may copy the whole desk, of every area. Null: nobody may. */
  copies: string | null;
  /** The command on this computer that knows how the computers stand, with what always stands before the rest. Without it the page has nothing about them. */
  engineRoom: { program: string; given: readonly string[] } | null;
  /** Fields that an earlier version asked for and this one passes over, so that a desk with such settings still opens. */
  passedOver: readonly string[];
  people: readonly Person[];
  /** The addresses of the devices that find no page, or null where the file holds no such list. */
  noPageFor: readonly string[] | null;
};
export type BadDesk = {
  why: 'no-json' | 'unknown-form' | 'unknown-field' | 'missing' | 'no-object' | 'no-list' | 'no-name' | 'no-address' | 'no-port' | 'other-port' | 'only-one' | 'no-number' | 'no-computer-key' | 'no-program' | 'no-yes-or-no'
    | 'twice' | 'unknown-computer' | 'unknown-area' | 'other-area' | 'not-one-runs-the-page' | 'no-device-address';
  /** The field as it is read aloud, such as `computers.2.area`, and its line. Both null when the text is no JSON. */
  field: string | null; line: number | null;
};
export type ReadDesk = { ok: true; value: DeskSettings } | ({ ok: false } & BadDesk);
type Why = BadDesk['why'];
type Path = readonly (string | number)[];
type Says = Readonly<Record<string, unknown>>;
type Field = { why: Why; fits(one: unknown): boolean; /** What the file may leave out opens nothing. */ needed?: boolean };

const isObject = (one: unknown): one is Says => typeof one === 'object' && one !== null && !Array.isArray(one);
const isWholeFrom = (least: number, most: number) => (one: unknown) => Number.isSafeInteger(one) && Number(one) >= least && Number(one) <= most;
const NAME: Field = { why: 'no-name', fits: isName(60) };
const LIST: Field = { why: 'no-list', fits: Array.isArray };
const OBJECT: Field = { why: 'no-object', fits: (one) => one === null || isObject(one) };
const needed = (field: Field): Field => ({ ...field, needed: true });
/** The public half of the key of a computer, a point on its curve as `front-desk status` prints it. */
const isPoint = (one: unknown) => typeof one === 'string' && /^B[\w-]{86}$/.test(one);

/** What served only the move of a desk that is over. Every other field that nobody knows closes. */
const PASSED_OVER = ['moves', 'answers_from'] as const;
/** What a version before asked for, and 0.1.8 asks for again after the way back. Nothing here reads it. */
const OF_BEFORE: Field = { why: 'unknown-field', fits: () => true };
const FIELDS: Readonly<Record<string, Field>> = {
  form: { why: 'unknown-form', fits: (one) => one === FORM, needed: true },
  desk: { why: 'no-name', fits: isName(120), needed: true }, address: { why: 'no-address', fits: isAddress, needed: true }, network: OF_BEFORE, port: { why: 'no-port', fits: isWholeFrom(1, 65_535), needed: true },
  areas: needed(LIST), computers: needed(LIST), people: needed(LIST), confirms: LIST, answers: LIST, alarms: LIST, first_keys: LIST, copies: NAME, engine_room: OBJECT, no_page_for: { why: 'no-list', fits: listOf(isText) },
  ...Object.fromEntries(PASSED_OVER.map((name) => [name, { why: 'unknown-field', fits: () => true } as const])),
};
const ENGINE_ROOM: Readonly<Record<string, Field>> = { program: { why: 'no-program', fits: (one) => isName(1000)(one) && !`${one}`.startsWith('-'), needed: true }, given: { why: 'no-list', fits: listOf(isText) } };
const AREA: Readonly<Record<string, Field>> = { name: needed(NAME), coordinator: OBJECT, first: { why: 'no-number', fits: isWholeFrom(1, 1_000_000_000), needed: true } };
const COORDINATOR: Readonly<Record<string, Field>> = { on: needed(NAME), title: { why: 'no-name', fits: isName(120), needed: true } };
const COMPUTER: Readonly<Record<string, Field>> = { name: needed(NAME), key: { why: 'no-computer-key', fits: isPoint, needed: true }, area: needed(NAME) };
const CONFIRMS = { computer: needed(NAME), area: needed(NAME) };
const PERSON: Readonly<Record<string, Field>> = { name: needed(NAME), runs_the_page: { why: 'no-yes-or-no', fits: (one) => typeof one === 'boolean', needed: true }, projects: { why: 'no-list', fits: listOf(isText) }, areas: { why: 'no-list', fits: listOf(isText) }, keys: OF_BEFORE };
type Wrong = { path: Path; why: Why };
/** The first thing that is wrong in this object. A field that nobody knows is most often a misspelt one, so it closes. */
function wrongIn(one: unknown, fields: Readonly<Record<string, Field>>, path: Path): Wrong | null {
  if (!isObject(one)) return { path, why: 'no-object' };
  for (const name of Object.keys(one)) if (!Object.hasOwn(fields, name)) return { path: [...path, name], why: 'unknown-field' };
  for (const [name, { why, fits, needed }] of Object.entries(fields)) {
    if (!Object.hasOwn(one, name)) { if (needed) return { path: [...path, name], why: 'missing' }; continue; }
    if (!fits(one[name])) return { path: [...path, name], why };
  }
  return null;
}
const each = (all: readonly unknown[], fields: Readonly<Record<string, Field>>, path: Path): Wrong | null => first(all.map((one, at) => () => wrongIn(one, fields, [...path, at])));
/** What is asked first is told first, and nothing after it is asked. */
function first(asks: readonly (() => Wrong | null)[]): Wrong | null {
  for (const ask of asks) { const wrong = ask(); if (wrong) return wrong; }
  return null;
}
function twice(all: readonly Says[], name: string, path: Path): Wrong | null {
  const at = all.findIndex((one, n) => all.findIndex((other) => other[name] === one[name]) < n);
  return at < 0 ? null : { path: [...path, at, name], why: 'twice' };
}

type Written = {
  desk: string; address: string; port: number;
  areas: readonly { name: string; first: number; coordinator?: { on: string; title: string } | null }[]; computers: DeskSettings['computers'];
  confirms?: readonly Other[]; answers?: readonly string[]; alarms?: readonly string[]; first_keys?: readonly string[]; copies?: string;
  engine_room?: { program: string; given?: readonly string[] } | null;
  no_page_for?: readonly string[];
  people: readonly { name: string; runs_the_page: boolean; projects?: readonly string[]; areas?: readonly string[] }[];
};
/** Whether the parts fit each other. Whoever names something that is not there has most often misspelt it. */
function wrongTogether({ address, port, areas, computers, confirms = [], people, copies, no_page_for: noPageFor, ...rights }: Written): Wrong | null {
  const of = (name: string) => computers.find((one) => one.name === name);
  const isArea = (name: string) => areas.some((one) => one.name === name);
  return first([
    /** There the browser comes to the desk itself, and no web server stands between. */
    () => isAlone(address) && Number(new URL(address).port) !== port ? { path: ['port'], why: 'other-port' } : null,
    /** Another computer could neither reach that page nor compare it. */
    () => isAlone(address) && computers.length > 1 ? { path: ['computers', 1], why: 'only-one' } : null,
    ...(['name', 'first'] as const).map((name) => () => twice(areas, name, ['areas'])),
    ...(['name', 'key'] as const).map((name) => () => twice(computers, name, ['computers'])),
    () => twice(people, 'name', ['people']),
    ...computers.map(({ area }, n) => () => isArea(area) ? null : { path: ['computers', n, 'area'], why: 'unknown-area' as const }),
    ...areas.map(({ name, coordinator = null }, n) => () => {
      const path = ['areas', n, 'coordinator', 'on'];
      if (coordinator === null) return null;
      const its = of(coordinator.on);
      return its === undefined ? { path, why: 'unknown-computer' as const } : its.area === name ? null : { path, why: 'other-area' as const };
    }),
    ...confirms.map(({ computer, area }, n) => () => of(computer) === undefined ? { path: ['confirms', n, 'computer'], why: 'unknown-computer' as const } : isArea(area) ? null : { path: ['confirms', n, 'area'], why: 'unknown-area' as const }),
    ...(['answers', 'alarms', 'first_keys'] as const).flatMap((right) => (rights[right] ?? []).map((name, n) => () => of(name) === undefined ? { path: [right, n], why: 'unknown-computer' as const } : null)),
    () => copies === undefined || of(copies) !== undefined ? null : { path: ['copies'], why: 'unknown-computer' },
    /** It would lie beside what it is a copy of. */
    () => copies !== undefined && isAlone(address) ? { path: ['copies'], why: 'only-one' } : null,
    ...people.flatMap(({ areas: open = [] }, n) => open.map((name, at) => () => isArea(name) ? null : { path: ['people', n, 'areas', at], why: 'unknown-area' as const })),
    () => noPageFor !== undefined && isAlone(address) ? { path: ['no_page_for'], why: 'only-one' } : null,
    ...(noPageFor ?? []).map((one, n) => () => addressOf(one) === null ? { path: ['no_page_for', n], why: 'no-device-address' as const } : null),
    () => people.filter((one) => one.runs_the_page === true).length === 1 ? null : { path: ['people'], why: 'not-one-runs-the-page' },
  ]);
}

/** Whoever runs the page sees every area when nothing is said, and everybody else only that of the page, which is the first. */
const openTo = ({ runs_the_page: runs, areas }: Written['people'][number], all: Written['areas']) => areas ?? all.slice(0, runs ? all.length : 1).map(({ name }) => name);

/** The desk of one computer, to which a browser there comes with nothing in between. */
export const standsAlone = ({ address }: Pick<DeskSettings, 'address'>) => isAlone(address);

/** What the desk opens with, out of the settings. */
export const opensWith = ({ name, areas, computers, answers, alarms, copies, confirms, address, people, noPageFor }: DeskSettings) =>
  ({ name, areas, computers, rights: { answers, alarms, copies: copies === null ? [] : [copies] }, confirms, pages: [address] as const, people, /** A computer alone needs no list: only that computer reaches its page. */ noPageFor: isAlone(address) ? [] : noPageFor });

/** So far above the highest row a new one begins. */
const ROW_APART = 100_000;
export type Row = { name: string; first: number };
/** A new area goes to the end, for the first one is that of the page. The highest row need not be the last one. */
const rowsWith = <One extends Row>(rows: readonly One[], names: readonly string[]): readonly (One | Row)[] =>
  names.reduce<readonly (One | Row)[]>((all, name) => all.some((one) => one.name === name) ? all : [...all, { name, first: Math.max(...all.map((one) => one.first)) + ROW_APART }], rows);
const written = (settings: unknown) => `${JSON.stringify(settings, null, 2)}\n`;

/** The settings of a desk that begins: the area of `own` first, one person who runs the page and `own`, the computer of the desk. */
export const writeDesk = ({ desk, address, port, area, own, others, person, shut }: { desk: string; address: string; port: number; area: string; own: { name: string; key: string }; others: readonly { name: string; key: string; area: string }[]; person: string; shut: readonly string[] | null }) => written({
  form: FORM, desk, address, port, areas: rowsWith([{ name: area, first: 1 }], others.map((one) => one.area)), computers: [{ ...own, area }, ...others],
  people: [{ name: person, runs_the_page: true }],
  ...shut === null ? {} : { no_page_for: shut },
});

/** What somebody types who sets up a desk that is there. `port`: null when the line says none. `own`: the name of the computer of the desk, which the line never has to name. */
export type TypedDesk = { person: string; port: number | null; exactly: boolean; own: string; others: readonly { name: string; key: string; area: string }[]; /** The addresses of `--no-page-for`, or null when the line has none. */ shut: readonly string[] | null };
export type Change = { is: 'added'; name: string; area: string } | { is: 'key'; name: string } | { is: 'gone'; name: string } | { is: 'port'; port: number } | { is: 'shut'; list: readonly string[] };
/** `held`: the field that points at a computer which the line does not name. */
export type Differs = { is: 'key'; name: string } | { is: 'area'; name: string; there: string; typed: string } | { is: 'port'; there: number; typed: number } | { is: 'person'; there: string; typed: string } | { is: 'held'; name: string; at: string } | { is: 'shut'; there: readonly string[] };
export type Judged =
  | { is: 'same' }
  | { is: 'changed'; text: string; changes: readonly Change[]; areas: readonly Row[]; all: readonly string[]; /** The computers of a new area, where the file says nothing yet of who must not see the page. */ unlisted: readonly string[] }
  /** `would`: what `--exactly` would do, or null when it would not do it, or was typed already. */
  | { is: 'differs'; list: readonly Differs[]; would: readonly Change[] | null }
  | { is: 'needs-copies'; keeper: string; area: Row }
  | { is: 'needs-person'; person: string; area: string }
  /** The file itself is nothing that a desk opens. */
  | { is: 'unreadable' }
  | { is: 'odd'; bad: Pick<BadDesk, 'why' | 'field'> };

/** Where the settings point at this computer beside the list of all of them. */
function pointsAt({ areas, confirms = [], answers = [], alarms = [], first_keys: firstKeys = [], copies }: Written, name: string): string | null {
  const lists = { confirms: confirms.map((one) => one.computer), answers, alarms, first_keys: firstKeys, copies: copies === undefined ? [] : [copies], coordinator: areas.flatMap((one) => one.coordinator == null ? [] : [one.coordinator.on]) };
  return Object.entries(lists).find(([, names]) => names.includes(name))?.[0] ?? null;
}
/** What the line makes of these settings. It compares fields and no text, and changes none that the line does not say. */
export function judgeDesk(text: string, { person, port, exactly, own, others, shut }: TypedDesk): Judged {
  const read = readDesk(text);
  /** Somebody may have written a new area into the list of a person first, as they were told to. What comes out is read again before it counts. */
  if (!read.ok && read.why !== 'unknown-area') return { is: 'unreadable' };
  if (others.some(({ name }, n) => others.findIndex((one) => one.name === name) < n)) return { is: 'odd', bad: { why: 'twice', field: 'computers' } };
  const said = JSON.parse(text.replace(/^\ufeff/, '')) as Written;
  const runs = said.people.find((one) => one.runs_the_page === true);
  if (runs === undefined) return { is: 'unreadable' };
  const known = (name: string) => said.computers.find((one) => one.name === name);
  const added = others.filter((one) => known(one.name) === undefined);
  const keyed = others.filter((one) => { const there = known(one.name); return there !== undefined && there.area === one.area && there.key !== one.key; });
  const left = said.computers.filter((one) => one.name !== own && !others.some(({ name }) => name === one.name));
  const gone = left.filter((one) => pointsAt(said, one.name) === null);
  const there = said.no_page_for;
  const listed = (there ?? []).map((one) => addressOf(one) ?? one);
  const lacks = (shut ?? []).filter((one) => !listed.includes(one));
  const isOther = shut !== null && (there === undefined || lacks.length > 0 || listed.some((one) => !shut.includes(one)));
  const isEmptied = shut?.length === 0 && listed.length > 0;
  const next = shut === null ? null : exactly ? (isOther ? shut : null) : there === undefined || lacks.length > 0 ? [...there ?? [], ...lacks] : null;
  const fixed: Differs[] = [
    ...runs.name === person ? [] : [{ is: 'person', there: runs.name, typed: person } as const],
    ...others.flatMap((one) => { const there = known(one.name); return there === undefined || there.area === one.area ? [] : [{ is: 'area', name: one.name, there: there.area, typed: one.area } as const]; }),
  ];
  const soft: Differs[] = [...port === null || port === said.port ? [] : [{ is: 'port', there: said.port, typed: port } as const], ...keyed.map(({ name }) => ({ is: 'key', name }) as const), ...!exactly && isEmptied ? [{ is: 'shut', there: listed } as const] : []];
  const held = exactly ? left.flatMap((one) => { const at = pointsAt(said, one.name); return at === null ? [] : [{ is: 'held', name: one.name, at } as const]; }) : [];
  const exact: Change[] = [...port === null || port === said.port ? [] : [{ is: 'port', port } as const], ...keyed.map(({ name }) => ({ is: 'key', name }) as const), ...gone.map(({ name }) => ({ is: 'gone', name }) as const), ...isOther ? [{ is: 'shut', list: shut } as const] : []];
  const isHeld = left.length > gone.length;
  if (fixed.length > 0 || held.length > 0 || (!exactly && soft.length > 0)) return { is: 'differs', list: [...fixed, ...soft, ...held], would: exactly || fixed.length > 0 || isHeld ? null : exact };
  const rows = rowsWith(said.areas, added.map((one) => one.area));
  const begun = rows.slice(said.areas.length);
  /** The computer that keeps the copies would read a new area too. */
  if (said.copies !== undefined && begun[0] !== undefined) return { is: 'needs-copies', keeper: said.copies, area: begun[0] };
  const unseen = added.find(({ area }) => runs.areas !== undefined && !runs.areas.includes(area) && !said.computers.some((one) => one.area === area));
  if (unseen) return { is: 'needs-person', person: runs.name, area: unseen.area };
  const changes: Change[] = [...added.map(({ name, area }) => ({ is: 'added', name, area }) as const), ...exactly ? exact : next === null ? [] : [{ is: 'shut', list: next } as const]];
  if (changes.length === 0) return read.ok ? { is: 'same' } : { is: 'odd', bad: read };
  const stays = said.computers.filter((one) => !exactly || !gone.includes(one)).map((one) => { const now = exactly ? keyed.find(({ name }) => name === one.name) : undefined; return now ? { ...one, key: now.key } : one; });
  const out = written({ ...said, port: exactly && port !== null ? port : said.port, areas: rows, computers: [...stays, ...added], ...next === null ? {} : { no_page_for: next } });
  const opens = readDesk(out);
  return opens.ok ? { is: 'changed', text: out, changes, areas: begun, all: rows.map(({ name }) => name), unlisted: there === undefined && shut === null ? added.filter(({ area }) => begun.some(({ name }) => name === area)).map(({ name }) => name) : [] } : { is: 'odd', bad: opens };
}

/** The settings of a copied desk that goes on at another computer: `key` is the new one of the computer of this name, and the numbers of every area begin so much higher, so each row keeps its length and its place. All else stays. */
export function writeMoved(text: string, { name, key, step }: { name: string; key: string; step: number }): string {
  const said = JSON.parse(text.replace(/^\ufeff/, '')) as Written;
  return `${JSON.stringify({
    ...said, areas: said.areas.map((one) => ({ ...one, first: one.first + step })), computers: said.computers.map((one) => one.name === name ? { ...one, key } : one),
  }, null, 2)}\n`;
}

/** On which line of `desk.json` something stands. */
export const lineIn = lineOf;
export function readDesk(text: string): ReadDesk {
  let said: unknown;
  try { said = JSON.parse(text.replace(/^\ufeff/, '')); } catch { return { ok: false, why: 'no-json', field: null, line: null }; }
  const refuse = ({ path, why }: Wrong): ReadDesk => ({ ok: false, why, field: path.map((one) => typeof one === 'number' ? one + 1 : one).join('.') || null, line: lineOf(text, path) });
  /** The form is looked at first: what another one means by its fields nobody knows here. */
  if (isObject(said) && Object.hasOwn(said, 'form') && said['form'] !== FORM) return refuse({ path: ['form'], why: 'unknown-form' });
  const alone = wrongIn(said, FIELDS, []);
  if (alone) return refuse(alone);
  const written = said as Written;
  const { desk: name, address, port, areas, computers, confirms = [], answers = [], alarms = [], copies = null, people, engine_room: engineRoom = null } = written;
  const wrong = first([
    () => each(areas, AREA, ['areas']), ...areas.map((one, n) => () => one.coordinator == null ? null : wrongIn(one.coordinator, COORDINATOR, ['areas', n, 'coordinator'])),
    () => each(computers, COMPUTER, ['computers']), () => each(confirms, CONFIRMS, ['confirms']), () => engineRoom === null ? null : wrongIn(engineRoom, ENGINE_ROOM, ['engine_room']), () => each(people, PERSON, ['people']),
    () => wrongTogether(written),
  ]);
  if (wrong) return refuse(wrong);
  return {
    ok: true, value: {
      name, address, port, computers, confirms, answers, alarms, copies, areas: areas.map(({ coordinator = null, ...one }) => ({ ...one, coordinator })),
      noPageFor: written.no_page_for?.map((one) => addressOf(one) ?? one) ?? null,
      passedOver: PASSED_OVER.filter((name) => Object.hasOwn(written, name)), engineRoom: engineRoom && { program: engineRoom.program, given: engineRoom.given ?? [] },
      people: people.map((one) => ({ name: one.name, runsThePage: one.runs_the_page, projects: one.projects ?? [], areas: openTo(one, areas) })),
    },
  };
}
