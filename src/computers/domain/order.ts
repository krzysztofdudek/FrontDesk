import { MINUTE } from '../../shared/domain/moment.ts';
import type { Act, Standing } from './standing.ts';

/** What became of something that a person asked of the computers. Once the computers show it, it is gone from here. `taken`: Engine Room says that it did it, and the computers do not show it. `still-held`: it let them in, and something holds them all the same. */
export type Became = 'under-way' | 'nobody-knows' | 'lapsed' | 'taken' | 'still-held' | 'turned-down';
/** `from` and `sent` count by the time that runs whatever the clock on the wall was set to. `isOut` while Engine Room has it and has not answered. `code` is why it was turned down. */
export type Order = { act: Act; from: number; sent: number; isOut: boolean; became: Became; code: string | null; /** A command of what was set has gone to Engine Room, whether it was answered or not. */ wasSent?: boolean };

const isOfMoney = ({ act }: Order) => act.do === 'rent-set' && act.money !== undefined;
/** Money that may already be set is looked at, and never set a second time without a person. */
export const isNeverAgain = (order: Order) => order.wasSent === true && isOfMoney(order);
/** How such an order ends while nobody can tell, for something did go out. */
export const UNTOLD = { became: 'turned-down', code: 'cannot-tell' } as const;

/** The last thing that Engine Room said. `standing` comes with the hour for which it held, and stays when nobody answers any more. */
export type Watched = { said: 'nothing' | 'standing' | 'refused' | 'newer'; code: string | null; standing: Standing | null; isSilent: boolean; orders: readonly Order[] };

/** So long the desk goes on about an order, and so long it says how it ended. */
const [GOES_ON_MS, SAID_FOR_MS] = [MINUTE, 11 * MINUTE];
const OPEN: readonly Became[] = ['under-way', 'nobody-knows'];

export const isOpen = (order: Order, passed: number) => OPEN.includes(order.became) && passed - order.from < GOES_ON_MS;
/** After a minute an order ends without an answer. What is still out may yet happen, so it has no end. */
export function endOf(order: Order, passed: number): Order | null {
  if (order.isOut) return order;
  if (passed - order.from >= SAID_FOR_MS) return null;
  if (!OPEN.includes(order.became) || isOpen(order, passed)) return order;
  return isNeverAgain(order) ? { ...order, ...UNTOLD } : { ...order, became: 'lapsed' };
}
/** An answer that was lost is worth one more try, once it is read that nothing came of the first. */
export const isWorthOneMore = (order: Order) => order.became === 'nobody-knows' && order.sent === 1 && !isNeverAgain(order);
