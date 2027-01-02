import { isSecondTime, wallOf, weekdayOf } from '../../shared/both/hours.js';
import { between, DAY, earliest, HOUR, MINUTE, SECOND } from '../../shared/domain/moment.ts';
import type { Clock } from '../../shared/ports/clock.ts';
import { endOf, isNeverAgain, isOpen, isWorthOneMore, type Order, type Watched } from '../domain/order.ts';
import { present } from '../domain/present.ts';
import { aboutOf, isAboutOne, isSameWord, stepsOf, isWordAct, isShown, PROGRAM_HOLDS, whyNotNow, type Act, type SetAct, type Standing } from '../domain/standing.ts';
import { steadied, type Looks } from '../domain/steady.ts';
import type { Acted, Answered, EngineRoom } from '../ports/engine-room.ts';

/** So long an answer is young enough for everybody who looks. */
const YOUNG_MS = 5 * SECOND;
const ENDED = 'connection-ended';
/** More orders than anybody has computers. */
const MOST = 50;

/** Sooner than this the hour would be over when it is typed, and later than a day it would be another day. */
const isSayable = ({ until, day }: { until: string; day?: string }, now: string, zone: string) => {
  const ahead = between(now, until);
  if (isSecondTime(until, zone)) return false;
  if (day === undefined) return ahead >= MINUTE && ahead <= 24 * HOUR;
  /** Engine Room means the beginning of that day by its own clock, at most seven days ahead. */
  const { hour, minute } = wallOf(until, zone);
  return ahead > 0 && ahead <= 7 * DAY && hour === 0 && minute === 0 && weekdayOf(until, zone) === day;
};
const CHANGED = 'changed-meanwhile';
/** The same once a command of this order has gone out, and it can no longer be said that nothing did. */
const CHANGED_SINCE = 'changed-since';
const UNTOLD = { became: 'turned-down', code: 'cannot-tell' } as const;
const REFUSED_IN_PAUSE = { became: 'turned-down', code: 'not-offered' } as const;

/** What an order became that the computers do not show after it. Two pauses that look the same are told as one, so whether it was done is said by the answer to the act and not by what holds them. */
function becameOf(act: Act, came: Acted, after: Answered): Pick<Order, 'became' | 'code'> {
  if (came === 'could not ask') return { became: 'nobody-knows', code: null };
  if (came !== 'done') return { became: 'turned-down', code: came.refused };
  return { became: act.do === 'resume' && after !== 'could not ask' && after.kind === 'standing' ? 'still-held' : 'taken', code: null };
}
/** Asks Engine Room while somebody looks, and at no other time. One question or act is under way at a time, so no older answer comes after a newer one. */
export function watchComputers({ engineRoom, clock }: { engineRoom: EngineRoom; clock: Clock }) {
  let [said, code, standing]: [Watched['said'], string | null, Standing | null] = ['nothing', null, null];
  let [asked, looking, acting, acts, isSeenOff]: [number | null, Promise<void> | null, number, Promise<void>, boolean] = [null, null, 0, Promise.resolve(), false];
  /** When Engine Room was asked what it answered last, by the time that no clock on the wall changes. */
  let heard = -Infinity;
  /** The groups that are not there, although Engine Room named them. */
  let gone: readonly (string | null)[] = [];
  const orders = new Map<string, Order>();
  /** In memory alone: after a start the first answer counts at once. */
  let looks: Looks = new Map();
  const change = (order: Order, how: Partial<Order>) => { if (orders.get(aboutOf(order.act)) === order) orders.set(aboutOf(order.act), { ...order, ...how }); };

  const isGone = (act: Act) => 'group' in act && gone.includes(act.group);

  function take(came: Answered, at: string, passed: number): void {
    if (came === 'could not ask') return;
    said = came.kind;
    code = came.kind === 'refused' ? came.code : null;
    /** An answer from later than its question comes from a clock that is ahead. */
    standing = came.kind === 'standing' ? { ...came.standing, at: earliest(came.standing.at, at) } : null;
    if (standing === null) { looks = new Map(); return; }
    isSeenOff = false;
    heard = passed;
    const [whole, seen] = [standing, present(standing)];
    const steady = steadied(looks, seen, passed);
    [looks, standing] = [steady.looks, steady.standing];
    gone = whole.groups.map(({ name }) => name).filter((name) => !seen.groups.some((one) => one.name === name));
    /** What was asked of one group says nothing while everything is paused. */
    for (const [about, order] of orders) if (isShown(whole, order.act) || isGone(order.act) || (whole.pause?.on === true && isAboutOne(order.act) && order.code !== REFUSED_IN_PAUSE.code) || (order.code === PROGRAM_HOLDS && whyNotNow(whole, order.act) !== PROGRAM_HOLDS)) orders.delete(about);
  }
  async function reads(): Promise<Answered> {
    const [at, passed] = [clock.now(), clock.passed()];
    const came = await engineRoom.ask();
    take(came, at, passed);
    return came;
  }
  /** Looks first, each time: a sum that somebody else changed is never written over, and after a lost answer only what does not hold yet goes out. */
  async function sendSet(order: Order, act: SetAct): Promise<void> {
    const before = await reads();
    if (orders.get(aboutOf(act)) !== order) return;
    if (before === 'could not ask' || standing === null) { change(order, { isOut: false, became: 'nobody-knows' }); return; }
    const whyNot = whyNotNow(standing, act);
    const steps = stepsOf(standing, act);
    if (whyNot !== null || steps === null) { change(order, { isOut: false, became: 'turned-down', code: whyNot ?? (order.wasSent ? CHANGED_SINCE : CHANGED) }); return; }
    let came: Acted = 'done';
    for (const step of steps) {
      order.wasSent = true;
      came = await engineRoom.act(step);
      if (came !== 'done') break;
    }
    const isLost = came === 'could not ask';
    const after = isLost && !isNeverAgain(order) ? 'could not ask' : await reads();
    /** What holds as wanted has taken the order away by now. */
    change(order, { isOut: false, ...isLost && isNeverAgain(order) && after !== 'could not ask' ? UNTOLD : becameOf(act, came, after) });
  }
  async function send(first: Order): Promise<void> {
    const about = aboutOf(first.act);
    /** It may have waited long behind another one, and nobody may want it any more. */
    if (orders.get(about) !== first || !isOpen(first, clock.passed())) return;
    const order: Order = { ...first, sent: first.sent + 1, isOut: true, became: 'under-way' };
    orders.set(about, order);
    if (order.act.do === 'rent-set') { await sendSet(order, order.act); return; }
    /** Everything may have been paused while it waited. */
    if (isAboutOne(order.act) && standing?.pause?.on === true) { change(order, { isOut: false, ...REFUSED_IN_PAUSE }); return; }
    /** A program may have taken it since somebody looked, and somebody may have paused everything: a pause that holds is not said again, and "Resume all" ends no pause that nobody here saw. */
    if (order.act.do === 'resume' || order.act.do === 'pause-all' || order.act.do === 'resume-all' || isWordAct(order.act)) {
      const before = await reads();
      if (orders.get(about) !== order) return;
      if (before === 'could not ask' || standing === null) { change(order, { isOut: false, became: 'nobody-knows' }); return; }
      /** Another pause began since the person saw theirs, and the page shows that one. */
      if (order.act.do === 'resume-all' && standing.pause !== null && standing.pause.since !== order.act.since) { orders.delete(about); return; }
      if (isWordAct(order.act) && !isSameWord(standing, order.act)) { orders.delete(about); return; }
      if (whyNotNow(standing, order.act) === PROGRAM_HOLDS) { change(order, { isOut: false, became: 'turned-down', code: PROGRAM_HOLDS }); return; }
    }
    if ('until' in order.act && !isSayable(order.act, clock.now(), clock.zone())) { change(order, { isOut: false, became: 'turned-down', code: 'not-offered' }); return; }
    const came = await engineRoom.act('until' in order.act ? { ...order.act, zone: clock.zone() } : order.act);
    const after = came === 'could not ask' ? came : await reads();
    change(order, { isOut: false, ...becameOf(order.act, came, after) });
  }
  async function askNow(): Promise<void> {
    asked = clock.passed();
    const came = await reads();
    if (came === 'could not ask' || came.kind !== 'standing') return;
    for (const order of [...orders.values()]) {
      if (isNeverAgain(order) && order.became === 'nobody-knows') change(order, UNTOLD);
      else if (isWorthOneMore(order)) await send(order);
    }
  }
  /** Everybody who looks at the same time waits for the same answer. While an act is under way they see what was said before it. */
  async function look(): Promise<void> {
    if (acting > 0) return;
    if (looking === null && asked !== null && clock.passed() - asked < YOUNG_MS) return;
    looking ??= askNow().finally(() => { looking = null; });
    await looking;
  }
  return {
    /** Nothing is there any more once the person has read that Engine Room ended the connection. */
    get isThere() { return !isSeenOff; },
    look,
    /** Asks for this, and answers when Engine Room did or was silent. What became of it stands in `now`. */
    async order(act: Act): Promise<void> {
      if (standing === null) await look();
      const order: Order = { act, from: clock.passed(), sent: 0, isOut: false, became: 'under-way', code: null };
      const about = aboutOf(act);
      orders.delete(about);
      if (orders.size >= MOST) orders.delete([...orders.keys()][0] ?? about);
      if (standing === null) { orders.set(about, { ...order, became: 'lapsed' }); return; }
      if (isGone(act)) return;
      /** The page offers no such button then, but one that was opened before the update does, and it is owed an answer. */
      if (isAboutOne(act) && standing.pause?.on === true) { orders.set(about, { ...order, ...REFUSED_IN_PAUSE }); return; }
      const whyNot = whyNotNow(standing, act);
      /** Another word holds than the card showed, and the card shows that one now. */
      if (isWordAct(act) && whyNot !== 'may-not-steer' && whyNot !== 'unknown-group' && !isSameWord(standing, act)) return;
      /** Whether a program still holds it is asked anew before it is sent. */
      if (whyNot !== null && whyNot !== PROGRAM_HOLDS) { orders.set(about, { ...order, became: 'turned-down', code: whyNot }); return; }
      orders.set(about, order);
      acting += 1;
      const step = async () => { try { await looking; await send(order); } finally { acting -= 1; } };
      acts = acts.then(step, step);
      await acts;
    },
    /** The person has read that the connection has ended. */
    seen(): void { isSeenOff = said === 'refused' && code === ENDED; },
    now(): Watched {
      const passed = clock.passed();
      for (const [about, order] of orders) { const left = endOf(order, passed); if (left) orders.set(about, left); else orders.delete(about); }
      const isSilent = said === 'nothing' || (standing !== null && (passed - heard >= MINUTE || between(standing.at, clock.now()) >= MINUTE));
      return { said, code, standing, isSilent, orders: [...orders.values()] };
    },
  };
}
export type Computers = ReturnType<typeof watchComputers>;
