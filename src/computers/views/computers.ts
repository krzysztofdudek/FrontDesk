import type { Seer } from '../../people/offers.ts';
import type { Watched } from '../domain/order.ts';

/** How the computers stand, for whoever runs the page. Nobody else hears that there are any. */
export function computersFor(who: Seer, { said, code, standing, isSilent, orders }: Watched, at: string, zone: string) {
  if (!who.runsThePage) return null;
  return { at, zone, said, code, standing, silent: isSilent, orders: orders.map(({ act, became, code: why, half }) => ({ do: act.do, group: 'group' in act ? act.group : null, ...'project' in act && { project: act.project }, ...act.do === 'avoid-end' && { computer: act.computer }, ...act.do === 'rent-set' && { size: act.size ?? null, money: act.money ?? null, saw: act.saw }, ...'until' in act && { until: act.until, ...act.day !== undefined && { day: act.day } }, became, code: why, ...half && { half } })) };
}
