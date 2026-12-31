import type { Seer } from '../../people/offers.ts';
import type { Watched } from '../domain/order.ts';

/** How the computers stand, for whoever runs the page. Nobody else hears that there are any. */
export function computersFor(who: Seer, { said, code, standing, isSilent, orders }: Watched, at: string) {
  if (!who.runsThePage) return null;
  return { at, said, code, standing, silent: isSilent, orders: orders.map(({ act, became, code: why }) => ({ do: act.do, group: 'group' in act ? act.group : null, ...'until' in act && { until: act.until }, became, code: why })) };
}
