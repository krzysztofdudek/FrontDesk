/** The computer itself, for every program on it. A browser trusts a page there without a certificate, and nothing that is sent there leaves the computer. */
export const ALONE = 'localhost';
/** An address of this computer alone, which has no certificate. Its port is written out, for the desk itself listens there. */
export const isAlone = (address: string) => /^http:\/\/localhost:\d+$/.test(address);
/** An address as a browser spells it: no path, no slash at the end, the port only when it is not the usual one. Whatever goes over a network has a certificate. */
export const isAddress = (one: unknown): one is string => typeof one === 'string' && URL.canParse(one) && (new URL(one).protocol === 'https:' || isAlone(one)) && new URL(one).origin === one;
/** On one line, with nothing around it. */
export const isName = (most: number) => (one: unknown): one is string => typeof one === 'string' && one.length <= most && one.trim() === one && /^[^\p{C}]+$/u.test(one);
/** The name of a private network, in small letters. */
export const isNetwork = (one: unknown): one is string => typeof one === 'string' && /^[a-z\d-]+(\.[a-z\d-]+)*$/.test(one);
