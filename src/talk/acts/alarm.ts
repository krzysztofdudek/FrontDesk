import { hasRight, type Seer } from '../../people/offers.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { standing, type Said } from '../domain/alarm.ts';
import type { Talk } from './say.ts';

/** So many things may be wrong at once on one computer. A program that makes up a new name each time is stopped here. */
const MOST = 50;

/** Something is wrong. Gives whether it was known already, for then it calls nobody a second time. The area is that of the computer and nothing that anybody says. */
export async function alarm(talk: Talk, who: Seer, { name, from, since, text, night }: Omit<Said, 'on' | 'area'>, now: string): Promise<Result<{ stood: boolean }>> {
  if (!hasRight(who, 'alarms') || who.area === null) return refuse('not-yours');
  const said: Said = { on: who.computer, name, area: who.area, from, since, text, night };
  let stood = false;
  const came = await talk.decide(({ alarms }) => {
    const before = standing(alarms, said);
    stood = before !== null;
    if (before && before.from === from && before.since === since && before.text === text && before.night === night) return done([]);
    if (!before && alarms.filter(({ on, over }) => on === said.on && over === null).length >= MOST) return refuse('full');
    return done([{ kind: 'alarm', at: now, ...said }]);
  });
  return came.ok ? done({ stood }) : came;
}
/** It is over. Whoever says so of something that was never wrong hears that, and nothing is written down. */
export async function over(talk: Talk, who: Seer, name: string, now: string): Promise<Result<{ was: boolean }>> {
  if (!hasRight(who, 'alarms')) return refuse('not-yours');
  const mine = { on: who.computer, name };
  let was = false;
  const came = await talk.decide(({ alarms }) => { was = standing(alarms, mine) !== null; return done(was ? [{ kind: 'over', at: now, ...mine }] : []); });
  return came.ok ? done({ was }) : came;
}
