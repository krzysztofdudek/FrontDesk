import type { Seer } from '../../people/offers.ts';
import type { Asked } from '../../questions/offers.ts';
import { waitsFor } from '../../shared/both/answers.js';
import { sumOf } from '../../shared/domain/sum.ts';
import { isPickable } from '../domain/maya.ts';
import { FORM, type Why } from '../forms/maya.ts';

type Waiting = Asked & { now: { later: { person: string | null; until: string } | null } };

function waitOf(who: Seer, one: Waiting, address: string) {
  const how = isPickable(one) ? 'pick' as const : 'page' as const;
  return {
    item: Number(one.item), print: one.print, area: one.area === (who.areas[0] ?? null) ? null : one.area, from: one.project, kind: one.kind,
    title: one.shown.text, short: one.shown.short, stopped: one.shown.stands !== null, since: one.since, by: one.shown.by, how,
    options: how === 'pick' ? one.shown.options.map(({ choice, leads, recommended }, n) => ({ pick: n + 1, choice, leads, recommended })) : [],
    link: new URL(`/#question/${one.item}`, address).href,
  };
}
/** What waits for this person, as the page counts it and in its order. `known` is the state that the caller has already. */
export function waitingSaid(who: Seer, waiting: readonly Waiting[], address: string, known: string | null) {
  const waits = waiting.filter((one) => waitsFor(one, who.name)).map((one) => waitOf(who, one, address));
  const state = sumOf(JSON.stringify(waits));
  return state === known ? { form: FORM, same: true } : { form: FORM, state, count: waits.length, waits };
}
export const takenSaid = (_who: Seer, until: string | null) => ({ form: FORM, ok: true, until });
export const notTaken = (_who: Seer, why: Why) => ({ form: FORM, ok: false, why });
