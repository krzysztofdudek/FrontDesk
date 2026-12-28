import { isText, listOf } from '../../shared/domain/fits.ts';
import { lineOf } from '../../shared/domain/line-of.ts';
import { isSecond } from '../../shared/domain/moment.ts';
import { ALONE, isAddress, isAlone, isName, isNetwork } from '../../shared/domain/spelled.ts';
import type { Comes } from '../domain/book.ts';
import { digits } from '../domain/signed-checker.mjs';

/** The settings of a desk: what is kept apart there, which computers may ask and what each may do beside that, and whose page it is. Whoever installs the desk writes the file, by hand or the first time with `front-desk setup`. The desk only reads it. */
export const FORM = 1;
export const DESK = 'desk.json';

type Other = { computer: string; area: string };
export type DeskSettings = {
  /** The name of the desk, which every question and every answer carries. */
  name: string;
  /** The one address of the page, the name of the private network that stands in it, and the port of this computer behind it. */
  address: string; network: string; port: number;
  areas: readonly { name: string; first: number; coordinator: { on: string; title: string } | null }[];
  computers: readonly { name: string; key: string; area: string }[];
  /** Which computer may ask whether a consent of another area was given. */
  confirms: readonly Other[];
  /** The computers that may fetch all answers of their area, or send an alarm. */
  answers: readonly string[]; alarms: readonly string[];
  /** The computers that may print the eight digits for a first key, and take all keys of whoever runs the page away for it: that of the desk, as a rule. */
  firstKeys: readonly string[];
  /** The one computer that may copy the whole desk, of every area. Null: nobody may. */
  copies: string | null;
  /** The command on this computer that knows how the computers stand, with what always stands before the rest. Without it the page has nothing about them. */
  engineRoom: { program: string; given: readonly string[] } | null;
  /** Fields that an earlier version asked for and this one passes over, so that a desk with such settings still opens. */
  passedOver: readonly string[];
  people: readonly Comes[];
};
export type BadDesk = {
  why: 'no-json' | 'unknown-form' | 'unknown-field' | 'missing' | 'no-object' | 'no-list' | 'no-name' | 'no-address' | 'no-network' | 'one-word' | 'no-port' | 'other-port' | 'only-one' | 'no-number' | 'no-computer-key' | 'no-key' | 'other-site' | 'no-hour' | 'no-program' | 'no-device' | 'no-yes-or-no'
    | 'twice' | 'unknown-computer' | 'unknown-area' | 'other-area' | 'not-one-runs-the-page';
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
const FIELDS: Readonly<Record<string, Field>> = {
  form: { why: 'unknown-form', fits: (one) => one === FORM, needed: true },
  desk: { why: 'no-name', fits: isName(120), needed: true }, address: { why: 'no-address', fits: isAddress, needed: true }, network: { why: 'no-network', fits: isNetwork, needed: true }, port: { why: 'no-port', fits: isWholeFrom(1, 65_535), needed: true },
  areas: needed(LIST), computers: needed(LIST), people: needed(LIST), confirms: LIST, answers: LIST, alarms: LIST, first_keys: LIST, copies: NAME, engine_room: OBJECT,
  ...Object.fromEntries(PASSED_OVER.map((name) => [name, { why: 'unknown-field', fits: () => true } as const])),
};
const ENGINE_ROOM: Readonly<Record<string, Field>> = { program: { why: 'no-program', fits: (one) => isName(1000)(one) && !`${one}`.startsWith('-'), needed: true }, given: { why: 'no-list', fits: listOf(isText) } };
const AREA: Readonly<Record<string, Field>> = { name: needed(NAME), coordinator: OBJECT, first: { why: 'no-number', fits: isWholeFrom(1, 1_000_000_000), needed: true } };
const COORDINATOR: Readonly<Record<string, Field>> = { on: needed(NAME), title: { why: 'no-name', fits: isName(120), needed: true } };
const COMPUTER: Readonly<Record<string, Field>> = { name: needed(NAME), key: { why: 'no-computer-key', fits: isPoint, needed: true }, area: needed(NAME) };
const CONFIRMS = { computer: needed(NAME), area: needed(NAME) };
const PERSON: Readonly<Record<string, Field>> = { name: needed(NAME), runs_the_page: { why: 'no-yes-or-no', fits: (one) => typeof one === 'boolean', needed: true }, projects: { why: 'no-list', fits: listOf(isText) }, areas: { why: 'no-list', fits: listOf(isText) }, keys: needed(LIST) };
const [KEY_TEXT, OR_NAME]: [Field, Field] = [{ why: 'no-key', fits: isText, needed: true }, { why: 'no-name', fits: (one) => one === null || isName(120)(one) }];
const KEY: Readonly<Record<string, Field>> = {
  id: KEY_TEXT, public: KEY_TEXT, from: { why: 'no-hour', fits: isSecond, needed: true },
  device: { why: 'no-device', fits: (one) => ['phone', 'tablet', 'computer', 'usb'].includes(one as string), needed: true },
  /** The name for which the key was made. It may be left out, and has to be that of the network when it stands there. */
  site: { why: 'no-network', fits: isNetwork }, name: OR_NAME, keeper: OR_NAME, copies: { why: 'no-yes-or-no', fits: (one) => typeof one === 'boolean' },
};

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
  desk: string; address: string; network: string; port: number;
  areas: readonly { name: string; first: number; coordinator?: { on: string; title: string } | null }[]; computers: DeskSettings['computers'];
  confirms?: readonly Other[]; answers?: readonly string[]; alarms?: readonly string[]; first_keys?: readonly string[]; copies?: string;
  engine_room?: { program: string; given?: readonly string[] } | null;
  people: readonly { name: string; runs_the_page: boolean; projects?: readonly string[]; areas?: readonly string[]; keys: readonly { id: string; public: string; from: string; device: string; site?: string; name?: string | null; keeper?: string | null; copies?: boolean }[] }[];
};
/** A key belongs to the name of the private network, so that it opens this page at whatever port or computer it was made. It signs at the address of this page alone. */
const entryOf = ({ address, network }: Pick<Written, 'address' | 'network'>, { id, public: whole, from }: { id: string; public: string; from: string }) => ({ id, public: whole, site: network, pages: [address], from, until: null });

/** Whether the parts fit each other. Whoever names something that is not there has most often misspelt it. */
function wrongTogether({ address, network, port, areas, computers, confirms = [], people, copies, ...rights }: Written): Wrong | null {
  const of = (name: string) => computers.find((one) => one.name === name);
  const isArea = (name: string) => areas.some((one) => one.name === name);
  const keys = people.flatMap((one, n) => one.keys.map((key, at) => ({ person: one.name, key, path: ['people', n, 'keys', at] as Path })));
  return first([
    () => (isAlone(address) ? network === ALONE : new URL(address).hostname.endsWith(`.${network}`)) ? null : { path: ['network'], why: 'no-network' },
    /** Browsers make no key for what whole networks share, and a name without a dot is always that, but for the computer itself. */
    () => isAlone(address) || network.includes('.') ? null : { path: ['network'], why: 'one-word' },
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
    () => people.filter((one) => one.runs_the_page === true).length === 1 ? null : { path: ['people'], why: 'not-one-runs-the-page' },
    ...keys.map(({ key: { site = network }, path }) => () => site === network ? null : { path: [...path, 'site'], why: 'other-site' as const }),
    ...keys.map(({ person, key, path }) => () => (digits(person, entryOf({ address, network }, key), { people: [] }) as { word: string }).word === 'good' ? null : { path, why: 'no-key' as const }),
    ...keys.map(({ key, path }, n) => () => keys.findIndex((one) => one.key.id === key.id) === n ? null : { path: [...path, 'id'], why: 'twice' as const }),
  ]);
}

/** Whoever runs the page sees every area when nothing is said, and everybody else only that of the page, which is the first. */
const openTo = ({ runs_the_page: runs, areas }: Written['people'][number], all: Written['areas']) => areas ?? all.slice(0, runs ? all.length : 1).map(({ name }) => name);

/** The desk of one computer, to which a browser there comes with nothing in between. */
export const standsAlone = ({ address }: Pick<DeskSettings, 'address'>) => isAlone(address);

/** What the desk opens with, out of the settings. The names of its keys and of its pages are the ones that every signature carries. */
export const opensWith = ({ name, areas, computers, answers, alarms, firstKeys, copies, confirms, network, address, people }: DeskSettings) =>
  ({ name, areas, computers, rights: { answers, alarms, 'first-keys': firstKeys, copies: copies === null ? [] : [copies] }, confirms, site: network, pages: [address] as const, people });

/** The settings of a desk that begins: one area, one person who runs the page and has no key yet, and `own`, the computer of the desk, which lets the first key in. */
export const writeDesk = ({ desk, address, network, port, area, own, others, person }: { desk: string; address: string; network: string; port: number; area: string; own: { name: string; key: string }; others: readonly { name: string; key: string }[]; person: string }) =>
  `${JSON.stringify({
    form: FORM, desk, address, network, port, areas: [{ name: area, first: 1 }], computers: [own, ...others].map((one) => ({ ...one, area })),
    first_keys: [own.name], people: [{ name: person, runs_the_page: true, keys: [] }],
  }, null, 2)}\n`;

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
  const { desk: name, address, network, port, areas, computers, confirms = [], answers = [], alarms = [], first_keys: firstKeys = [], copies = null, people, engine_room: engineRoom = null } = written;
  const wrong = first([
    () => each(areas, AREA, ['areas']), ...areas.map((one, n) => () => one.coordinator == null ? null : wrongIn(one.coordinator, COORDINATOR, ['areas', n, 'coordinator'])),
    () => each(computers, COMPUTER, ['computers']), () => each(confirms, CONFIRMS, ['confirms']), () => engineRoom === null ? null : wrongIn(engineRoom, ENGINE_ROOM, ['engine_room']), () => each(people, PERSON, ['people']), ...people.map((one, n) => () => each(one.keys, KEY, ['people', n, 'keys'])),
    () => wrongTogether(written),
  ]);
  if (wrong) return refuse(wrong);
  return {
    ok: true, value: {
      name, address, network, port, computers, confirms, answers, alarms, firstKeys, copies, areas: areas.map(({ coordinator = null, ...one }) => ({ ...one, coordinator })),
      passedOver: PASSED_OVER.filter((name) => Object.hasOwn(written, name)), engineRoom: engineRoom && { program: engineRoom.program, given: engineRoom.given ?? [] },
      people: people.map((one) => ({
        person: { name: one.name, runsThePage: one.runs_the_page, projects: one.projects ?? [], areas: openTo(one, areas) },
        keys: one.keys.map((key) => ({ entry: entryOf(written, key), about: { device: key.device, name: key.name ?? null, keeper: key.keeper ?? null, copies: key.copies ?? false } })),
      })),
    },
  };
}
