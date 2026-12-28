/** Every door of Front Desk, with who may ask there. `how` is the one method that it answers. */
export const DOORS = [
  /** Every file of the page, by its own address. */
  { name: 'page', path: '/', how: 'GET', who: 'anybody' },
  { name: 'health', path: '/health', how: 'GET', who: 'anybody' },
  /** A key signs in, or says whose it is after the browser has lost its memory. */
  { name: 'enter', path: '/enter', how: 'POST', who: 'anybody' },
  /** A new device brings its key. It opens nothing until somebody has typed its digits. */
  { name: 'ask-to-join', path: '/ask-to-join', how: 'POST', who: 'anybody' },
  /** The eight digits that the computer of the desk printed, and the first key with them. */
  { name: 'first-key', path: '/first-key', how: 'POST', who: 'anybody' },
  /** All that the page shows. */
  { name: 'look', path: '/look', how: 'POST', who: 'person' },
  /** Everything that a person does. */
  { name: 'hand-in', path: '/hand-in', how: 'POST', who: 'person' },
  /** A piece of a file, to the desk and from it. */
  { name: 'bring', path: '/bring', how: 'POST', who: 'person' },
  { name: 'piece', path: '/piece', how: 'POST', who: 'person' },
  /** A page to click. Its frame cannot say who asks, so the page gets an address for it that opens once. */
  { name: 'ticket', path: '/ticket', how: 'POST', who: 'person' },
  { name: 'clicked', path: '/clicked/', how: 'GET', who: 'person' },
  /** How the computers stand, and what somebody wants of them. */
  { name: 'computers', path: '/computers', how: 'POST', who: 'runs-the-page' },
  /** All that a computer asks, carries and does, in the form of `questions/forms/wire.ts`. */
  { name: 'computer', path: '/computer', how: 'POST', who: 'computer' },
  /** A piece of a file that lies beside a question, to the desk and from it. */
  { name: 'computer-bring', path: '/computer/bring', how: 'POST', who: 'computer' },
  { name: 'computer-piece', path: '/computer/piece', how: 'POST', who: 'computer' },
] as const;
export type Door = (typeof DOORS)[number];

/** The door of an address, with what stands behind a door that ends in a slash. Whatever is no other door is asked of the page, which knows its files. */
export function doorOf(method: string, address: string): { door: Door; rest: string } | null {
  const [path = ''] = address.split('?');
  const how = method === 'HEAD' ? 'GET' : method;
  const door = DOORS.find((one) => one.path === path || (one.name === 'clicked' && path.startsWith(one.path))) ?? DOORS[0];
  return door.how === how ? { door, rest: door.name === 'page' ? path : path.slice(door.path.length) } : null;
}
