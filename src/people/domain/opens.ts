/** For whom the page opens. `noPageFor` is null where the settings hold no such list, and `areas` says how many areas the desk has. */
export type Wall = { address: string; noPageFor: readonly string[] | null; areas: number };
/** The head of a call: `forwarded` is the whole of X-Forwarded-For. */
export type Call = { method: string; forwarded: string | null; origin: string | null };
export type Opens = 'open' | 'refused' | 'no-list' | 'no-address';

const FOUR = /^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}$/;
const four = (text: string) => FOUR.test(text) && text.split('.').every((one) => Number(one) <= 255) ? text : null;
/** One spelling for each address of the other form, and an address of four numbers inside it counts as that one. */
function six(text: string): string | null {
  if (!/^[\da-f.]*:[\da-f.:]*$/i.test(text)) return null;
  /** A host that is no address is not taken, and the one before it stays. */
  const url = new URL('http://example.com');
  url.hostname = `[${text}]`;
  if (!url.hostname.startsWith('[')) return null;
  const its = url.hostname.slice(1, -1);
  const mapped = /^::ffff:([\da-f]{1,4}):([\da-f]{1,4})$/.exec(its);
  return mapped ? mapped.slice(1).flatMap((half) => { const both = parseInt(half, 16); return [both >> 8, both & 255]; }).join('.') : its;
}
/** The address of a device, or null for what is none. The desk's own computer in itself is none either, for then a second program in front has hidden the device. */
export function addressOf(text: string): string | null {
  const address = four(text) ?? six(text);
  return address === null || address === '::1' || four(address)?.startsWith('127.') ? null : address;
}
/** The program in front writes the last entry; every other one came from the device. */
export const deviceOf = (forwarded: string | null) => addressOf(forwarded?.split(',').at(-1)?.trim() ?? '');

export function opens({ address, noPageFor, areas }: Wall, { method, forwarded, origin }: Call): Opens {
  const from = deviceOf(forwarded);
  if (noPageFor === null && areas > 1) return 'no-list';
  if (noPageFor !== null && noPageFor.length > 0 && from === null) return 'no-address';
  if (from !== null && noPageFor?.includes(from)) return 'refused';
  return method === 'GET' || method === 'HEAD' || origin === address ? 'open' : 'refused';
}
