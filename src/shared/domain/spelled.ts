/** The computer itself, for every program on it. A browser trusts a page there without a certificate, and nothing that is sent there leaves the computer. */
export const ALONE = 'localhost';
/** An address of this computer alone, which has no certificate. Its port is written out, for the desk itself listens there. */
export const isAlone = (address: string) => /^http:\/\/localhost:\d+$/.test(address);
/** An address as a browser spells it: no path, no slash at the end, the port only when it is not the usual one. Whatever goes over a network has a certificate. */
export const isAddress = (one: unknown): one is string => typeof one === 'string' && URL.canParse(one) && (new URL(one).protocol === 'https:' || isAlone(one)) && new URL(one).origin === one;
/** A folder by its whole path. It goes into the terminal of an agent, so it holds nothing but what the name of a disk or a folder can be. */
export const FOLDER = /^(?:~|[A-Za-z]:)?[\\/][\p{L}\p{N} ._~'()[\]&+,\\/-]{0,200}$/u;
/** The same, with the name of the computer before it when it lies on another. */
export const FOLDER_THERE = /^(?:[\p{L}\p{N}][\p{L}\p{N}._-]{0,59}:)?(?:~|[A-Za-z]:)?[\\/][\p{L}\p{N} ._~'()[\]&+,\\/-]{0,200}$/u;
/** On one line, with nothing around it. */
export const isName = (most: number) => (one: unknown): one is string => typeof one === 'string' && one.length <= most && one.trim() === one && /^[^\p{C}]+$/u.test(one);
/** The name of a private network, in small letters. */
export const isNetwork = (one: unknown): one is string => typeof one === 'string' && /^[a-z\d-]+(\.[a-z\d-]+)*$/.test(one);
