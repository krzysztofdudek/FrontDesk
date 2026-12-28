/** Every door of Front Desk, with who may ask there. `how` is the one method that it answers. */
export const DOORS = [
  /** Every file of the page, by its own address. */
  { name: 'page', path: '/', how: 'GET', who: 'page' },
  { name: 'health', path: '/health', how: 'GET', who: 'anybody' },
  /** All that the page shows. */
  { name: 'look', path: '/look', how: 'POST', who: 'page' },
  /** Everything that a person does. */
  { name: 'hand-in', path: '/hand-in', how: 'POST', who: 'page' },
  /** A piece of a file, to the desk and from it. */
  { name: 'bring', path: '/bring', how: 'POST', who: 'page' },
  { name: 'piece', path: '/piece', how: 'POST', who: 'page' },
  /** A page to click. Its frame cannot say who asks, so the page gets an address for it that opens once. */
  { name: 'ticket', path: '/ticket', how: 'POST', who: 'page' },
  { name: 'clicked', path: '/clicked/', how: 'GET', who: 'page' },
  /** How the computers stand, and what somebody wants of them. */
  { name: 'computers', path: '/computers', how: 'POST', who: 'page' },
  /** What a program beside the page asks: what waits, an answer to it, and the list of the threads. */
  { name: 'waiting', path: '/waiting', how: 'POST', who: 'page' },
  { name: 'answer', path: '/answer', how: 'POST', who: 'page' },
  { name: 'agents', path: '/agents', how: 'POST', who: 'page' },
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
