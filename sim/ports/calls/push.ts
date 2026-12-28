import type { Call, Push } from '../../../src/calls/ports/push.ts';

/** The services that wake a phone, and what came to each device, by its address. */
export type Services = { /** How often anybody asked them. */ asked: number; came: Map<string, Call[]>; silent: boolean; gone: Set<string>; refused: Set<string> };
export const makeServices = (): Services => ({ asked: 0, came: new Map(), silent: false, gone: new Set(), refused: new Set() });

/** No service takes a longer text. */
const LONGEST = 3993;

export const invented = (services: Services = makeServices()): Push => ({
  async send({ endpoint }, call) {
    services.asked += 1;
    if (new TextEncoder().encode(call.text).length > LONGEST) return 'refused';
    if (services.silent) return 'could not ask';
    if (services.gone.has(endpoint)) return 'gone';
    if (services.refused.has(endpoint)) return 'refused';
    services.came.set(endpoint, [...services.came.get(endpoint) ?? [], call]);
    return 'sent';
  },
});
