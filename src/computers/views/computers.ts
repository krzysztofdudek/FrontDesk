import type { Seer } from '../../people/offers.ts';
import type { Watched } from '../domain/order.ts';
import type { SettingsSeen } from '../domain/settings.ts';

/** How the computers stand, for whoever runs the page. Nobody else hears that there are any. */
export function computersFor(who: Seer, { said, code, standing, isSilent, orders }: Watched, at: string, zone: string, settings: SettingsSeen | null = null) {
  if (!who.runsThePage) return null;
  return { at, zone, said, code, standing, silent: isSilent, orders: orders.map(({ act, became, code: why }) => ({ do: act.do, group: 'group' in act ? act.group : null, ...'project' in act && { project: act.project }, ...act.do === 'avoid-end' && { computer: act.computer }, ...'until' in act && { until: act.until, ...act.day !== undefined && { day: act.day } }, became, code: why })), ...settings && { settings } };
}
