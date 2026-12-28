import { openPage, type Device, type Page, type Setting } from '../page.ts';
import type { Given } from '../things/given.ts';
import { computers } from './hanna-computers.ts';
import { ASKS, PROJECTS, clock, inOrder, key, NOW, ZONE } from './hanna-asks.ts';

/** This browser is called, and the desk has its place. */
const CALLED = { key: 'the key of the desk', has: 'here', lost: null };

export type Who = 'hanna' | 'omar';
export type Around = { who: Who; device: Device };

/** What Hanna's desk holds on Wednesday morning, and the smaller part of it that Omar sees. */
export function morning({ who, device }: Around): Given {
  const hanna = who === 'hanna';
  const asks = hanna ? [ASKS.returns, ASKS.mail, ASKS.texts, ASKS.label, ASKS.recipes, ASKS.halden] : [ASKS.returns, ASKS.merge, ASKS.label];
  return {
    at: NOW, you: { name: hanna ? 'Hanna Wilk' : 'Omar Lind', runs: hanna, coordinator: hanna, area: 'Home' }, runs: 'Hanna Wilk', address: 'ask.hannawilk.example', first: false,
    projects: hanna ? [] : [PROJECTS.returns], areas: hanna ? ['Halden'] : [],
    waits: inOrder(asks.map((make) => make())), odd: [], ended: [],
    log: hanna ? [
      { kind: 'mine', id: 'asked', at: clock('9:00'), text: 'How far is the returns portal?', files: [], state: 'got', arrived: clock('9:00') },
      { kind: 'coordinator', id: 'told', at: clock('9:01'), text: 'The form is finished. Two things wait for you: how long a customer can send things back, and the text messages at the provider.' },
    ] : [],
    calls: CALLED, computers: hanna, news: [], alarms: [], noTalk: null, files: { left: 500_000_000, short: false }, doubt: null, unknownKey: null, removed: [],
    keys: hanna ? [key(device, 'Apple', { here: true, since: clock('9:00', -50) }), key(device === 'phone' ? 'computer' : 'phone', 'Google', { used: clock('21:40', -1) })] : [key(device, 'Apple', { here: true, since: clock('9:00', -11) })],
  };
}

/** Opens the page of one of them. `change` says what is different this morning, before anything has come to the page. */
export function open(around: Around, change: (given: Given) => void = () => {}, { called = true, ...more }: Partial<Setting> & { called?: boolean } = {}): Page {
  const given = morning(around);
  change(given);
  if (Array.isArray(given.waits) && given.waits.every((one) => one?.shown)) given.waits = inOrder(given.waits);
  const page = openPage({ device: around.device, zone: ZONE, at: NOW, given, written: computers(), ...more });
  if (more.door) return page;
  page.give();
  page.event({ what: 'notice', is: 'ready', sum: called ? CALLED.has : null });
  /** Somebody has confirmed a moment ago that it is they. */
  page.event({ what: 'session' });
  return page;
}

/** Goes to a question the way a person does: from the card, over the list. */
export function go(page: Page, row: string): Page {
  if (page.state.open?.id === row && !page.state.list) return page;
  const opens = () => page.buttons().find((one) => one.act === 'open' && one.value === row);
  if (!opens() && page.has('open')) page.press('open');
  if (page.state.open?.id === row) return page;
  if (!opens()) page.press('list');
  const found = opens();
  if (!found) throw new Error(`${row} stands in no list`);
  page.after(800);
  page.pressNow(found);
  return page;
}
/** The page before anything has come. */
export const opening = ({ who, device }: Around): Page => openPage({ device, zone: ZONE, at: NOW, given: morning({ who, device }), written: computers(), hadLead: who === 'hanna' });
