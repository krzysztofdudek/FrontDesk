import type { Browser, OpenHouse } from './house.ts';

const OF = 20;
/** The page asks the desk this often while it waits for a new device. */
const SOON_MS = 2_000;
const WAITS_MS = 10 * 60_000;

const waits = (hanna: Browser) => hanna.asks('hand-in', { do: 'wait-for-device' });
/** The desk lets a new device ask only while somebody waits for one, ten minutes at a time and until one is in. Here somebody always does. */
export async function waitsForDevices(house: OpenHouse, hanna: Browser): Promise<void> {
  await waits(hanna);
  house.own.clock.after(WAITS_MS / 2, () => waitsForDevices(house, hanna));
}
/** Somebody types the digits of a new device where the house runs, and hears what came of them. */
export async function typesDigits(house: OpenHouse, hanna: Browser, typed: string): Promise<string> {
  const n = typed.replace(/\D/g, '').length;
  if (n !== OF) return `Those are ${n} digits, and the new device shows ${OF}. Type all of them.`;
  await hanna.room('keys');
  await house.pass(SOON_MS);
  /** Whoever began anew has an older one waiting there too, and that one may have no try left. */
  const newest = hanna.buttons().findLast(({ act }) => act === 'type-digits');
  if (!newest) return 'No device waits here. Press "Add this device" on the page first, and then type the digits that it shows.';
  await hanna.press(newest);
  await hanna.write('digits', typed);
  await hanna.press('go-on');
  await house.pass(SOON_MS);
  if (hanna.state.place !== 'compare') { await waits(hanna); return 'The new device is in.'; }
  const { left } = hanna.state.tries;
  return left > 0 ? `Those are not its digits. Look at the new device and type them again. ${left === 1 ? 'One try is' : `${left} tries are`} left.` : 'Those are not its digits, and no try is left. Press "Back" on the new device and "Add this device" once more, and type its new digits here.';
}
