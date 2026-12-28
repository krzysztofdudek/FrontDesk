import { between, isMoment } from '../../shared/domain/moment.ts';
import { keyIn, type Book } from './book.ts';
import { GOOD_MS, isFrom } from './check.ts';
import { computerSeer, seerOf, stranger, type Computer, type Seer } from './may.ts';

/** One request as it came in at a door, with what the device signed it by. */
export type Asked = { door: string; who: string; device: string; at: string; signature: string; body: Uint8Array };

/** A request is good for five minutes, before and after: a device may have slept, and its clock may be wrong. It tries again with the hour of the desk. */
const isNow = (at: string, now: string) => isMoment(at) && Math.abs(between(at, now)) <= GOOD_MS;
/** Whether this comes from the device that it names, also from one that nobody knows yet. */
export const isFromDevice = ({ body, ...asked }: Asked, now: string) => isNow(asked.at, now) && isFrom(asked, body);
/** The key of the device from which this comes, whether it still counts or not, or null for anything that did not come from a device that this desk knows. */
export function deviceOf(book: Book, asked: Asked, now: string) {
  const device = book.devices.get(asked.device);
  const key = device && isFromDevice(asked, now) ? keyIn(book, device.key) : null;
  return device && key ? { device, key } : null;
}
const DOORS_FOR = { person: () => true, 'runs-the-page': (who: Seer) => who.runsThePage };
/** The person behind a device that this desk knows, as long as its key counts. */
export function holderOf(book: Book, id: string) {
  const device = book.devices.get(id);
  const key = device && keyIn(book, device.key);
  const person = device && device.person !== null && key?.ended === null && key.waits === false ? book.people.get(device.person) : undefined;
  return device && person ? seerOf(person, { id: device.id, key: device.key }) : stranger();
}
/** Who asks. Whoever may not ask at this door is a stranger there, and so is a device whose key has ended. */
export function whoAsks(book: Book, asked: Asked, now: string) {
  const from = deviceOf(book, asked, now);
  if (!from) return stranger();
  const who = holderOf(book, from.device.id);
  const may = Object.entries(DOORS_FOR).find(([name]) => name === asked.who)?.[1];
  return may?.(who) === true ? who : stranger();
}
/** Who is behind this key: a computer, or the person of a device. */
export function askerOf(book: Book, computers: ReadonlyMap<string, Computer>, id: string) { const computer = computers.get(id); return computer === undefined ? holderOf(book, id) : computerSeer(computer); }
/** Which computer asks. `computers` holds each by the public half of its key. */
export function whichComputer(computers: ReadonlyMap<string, Computer>, asked: Asked, now: string) {
  const one = computers.get(asked.device);
  return asked.who === 'computer' && one !== undefined && isFromDevice(asked, now) ? computerSeer(one) : stranger();
}
