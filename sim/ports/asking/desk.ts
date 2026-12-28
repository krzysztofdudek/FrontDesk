import type { DeskLine } from '../../../src/asking/ports/desk.ts';
import type { InventedDesk } from '../../things/desk-of-questions.ts';

export const invented = (desks: ReadonlyMap<string, InventedDesk>) => (address: string): DeskLine => ({
  async health(once = false) {
    const desk = desks.get(address);
    desk?.tried?.(once);
    return desk?.lost ? desk.lost : !desk || desk.silent || desk.isOff?.() || desk.odd !== null ? 'could not ask' : { at: desk.now() };
  },
  async send(door, { headers, body }) {
    const desk = desks.get(address);
    return !desk || desk.silent || desk.isOff?.() || desk.lost ? 'could not ask' : await desk.takes({ address: `/${door.replace('-', '/')}`, method: 'POST', headers: { ...headers }, body }) ?? 'could not ask';
  },
});
