import type { About } from './book.ts';

/** Who keeps the keys of a device that names itself by this number (AAGUID). From the public list of keepers; what is not here is unknown. */
const KEEPERS: Readonly<Record<string, string>> = {
  'fbfc3007154e4ecc8c0b6e020557d7bd': 'Apple', 'dd4ec289e01d41c9bb8970fa845d4bf2': 'Apple',
  'ea9b8d664d011d213ce4b6b48cb575d4': 'Google', 'adce000235bcc60a648b0b25f1f05503': 'Google',
  '08987058cadc4b81b6e130de50dcbe96': 'Windows Hello', '9ddd1817af5a4672a2b93e3dd95000a9': 'Windows Hello', '6028b017b1d44c02b4b3afcdafc96bb2': 'Windows Hello',
  'bada5566a7aa401fbd9645619a55120d': '1Password', 'd548826e79b4db40a3d811116f7e8349': 'Bitwarden', '531126d6e717415c93203d9aa6987239': 'Dashlane',
};
const [CAN_BE_COPIED, NUMBER_AT] = [8, 37];

/** What the page can say of a new key. The device says whether it can be copied; `transports` tells a small key that is plugged in. */
export function aboutOf(authenticatorData: string, { device, transports }: { device: string; transports: readonly string[] }): About {
  const data = Buffer.from(authenticatorData, 'base64url');
  const copies = ((data[32] ?? 0) & CAN_BE_COPIED) !== 0;
  const plugged = !copies && !transports.includes('internal') && transports.some((one) => ['usb', 'nfc', 'ble'].includes(one));
  return { device: plugged ? 'usb' : device, name: null, copies, keeper: copies ? KEEPERS[data.subarray(NUMBER_AT, NUMBER_AT + 16).toString('hex')] ?? null : null };
}
