import { ALONE, FOLDER, isAddress, isAlone, isName, isNetwork } from '../../shared/domain/spelled.ts';
import type { Bad, Computer } from '../domain/computer.ts';

/** The file that says where the questions of this computer go. `form` and `server` were agreed with Engine Room, whose own file has them too; whoever sets a computer up writes it, by hand or with `front-desk setup`. Nothing else here writes it, and nothing changes one that is there. */
export const FORM = 1;
export const COMPUTER = 'computer.json';

export type Read = { ok: true; value: Computer; passedOver: readonly string[] } | ({ ok: false } & Bad);
type Says = Readonly<Record<string, unknown>>;
type Field = { fits: (one: unknown) => boolean; why: Bad['why']; /** What asking a question cannot do without. */ needed: boolean };

const isObject = (one: unknown): one is Says => typeof one === 'object' && one !== null && !Array.isArray(one);
/** From the root of the disk or from the home folder. Any other path would depend on where an agent stands. */
const isPath = (one: unknown) => typeof one === 'string' && /^(~\/|\/|[A-Za-z]:[\\/])./.test(one);

const SERVER: Readonly<Record<string, Field>> = { address: { fits: isAddress, why: 'no-address', needed: true }, key_file: { fits: isPath, why: 'no-path', needed: true } };
/** With a server the desk has to know who asks. */
const OURS: Readonly<Record<string, Field>> = {
  name: { fits: isName(60), why: 'no-name', needed: true },
  network: { fits: isNetwork, why: 'no-network-name', needed: false },
  pages: { fits: (one) => Array.isArray(one) && one.length > 0 && one.every(isAddress), why: 'no-pages', needed: false },
  desk: { fits: isName(120), why: 'no-desk-name', needed: false },
  area: { fits: isName(60), why: 'no-area-name', needed: false },
  lasting: { fits: (one) => typeof one === 'string' && /^[^\p{C}]{0,59}[^\s\p{C}]$/u.test(one), why: 'no-ending', needed: false },
  coordinator: { fits: isName(120), why: 'no-title', needed: false },
  copies: { fits: (one) => isPath(one) && FOLDER.test(`${one}`), why: 'no-folder', needed: false },
};

function wrongIn(said: Says, fields: Readonly<Record<string, Field>>, asks: boolean, before = ''): Bad | null {
  for (const [name, { fits, why, needed }] of Object.entries(fields)) {
    if (!Object.hasOwn(said, name)) { if (asks && needed) return { field: before + name, why: 'missing' }; continue; }
    if (!fits(said[name])) return { field: before + name, why };
  }
  return null;
}
const others = (said: Says, known: readonly string[], before = '') => Object.keys(said).filter((name) => !known.includes(name)).map((name) => before + name);

/** The form is looked at first: what another one means by its fields nobody knows here. A field that nobody knows harms nothing and is told. */
export function readComputer(text: string): Read {
  let said: unknown;
  try { said = JSON.parse(text.replace(/^\ufeff/, '')); } catch { return refuse({ field: null, why: 'no-json' }); }
  if (!isObject(said)) return refuse({ field: null, why: 'no-object' });
  if (!Object.hasOwn(said, 'form')) return refuse({ field: 'form', why: 'missing' });
  if (said['form'] !== FORM) return refuse({ field: 'form', why: 'unknown-form' });
  const server = Object.hasOwn(said, 'server') ? said['server'] : null;
  if (Object.hasOwn(said, 'server') && !isObject(server)) return refuse({ field: 'server', why: 'no-object' });
  const bad = (isObject(server) ? wrongIn(server, SERVER, true, 'server.') : null) ?? wrongIn(said, OURS, isObject(server));
  const { name = null, network = null, pages = [], desk = null, area = null, lasting = null, coordinator = null, copies = null } = said as { name?: string; network?: string; pages?: readonly string[]; desk?: string; area?: string; lasting?: string; coordinator?: string; copies?: string };
  const { address, key_file: keyFile } = (server ?? {}) as { address: string; key_file: string };
  const wrong = bad ?? (server === null ? null : wrongTogether(address, pages, network));
  if (wrong) return refuse(wrong);
  return {
    ok: true, value: { server: server === null ? null : { address, keyFile }, name, network, pages, desk, area, lasting, coordinator, talks: said['talks'] === true, yesEverywhere: said['yes_everywhere'] === true, copies },
    passedOver: [...others(said, ['form', 'server', 'talks', 'yes_everywhere', ...Object.keys(OURS)]), ...(isObject(server) ? others(server, Object.keys(SERVER), 'server.') : [])],
  };
}
/** A desk of this computer alone has the one page there, and a page there belongs to no other desk: a key for it opens nothing else. */
function wrongTogether(address: string, pages: readonly string[], network: string | null): Bad | null {
  if (![address, ...pages].some(isAlone)) return null;
  if (pages.some((one) => one !== address)) return { field: 'pages', why: 'not-alone' };
  return network === null || network === ALONE ? null : { field: 'network', why: 'no-network-name' };
}
const refuse = (bad: Bad): Read => ({ ok: false, ...bad });

/** The file of a computer that is set up for the first time. What only some computers need is added by hand. */
export const writeComputer = ({ server: { address, keyFile }, ...rest }: { server: { address: string; keyFile: string }; name: string; desk: string; area: string }) =>
  `${JSON.stringify({ form: FORM, server: { address, key_file: keyFile }, ...rest }, null, 2)}\n`;
