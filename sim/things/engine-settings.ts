import type { Change, Setting, Value } from '../../src/computers/domain/settings.ts';
export type { Setting } from '../../src/computers/domain/settings.ts';
import { fits } from '../../src/shared/both/settings.js';
import type { InventedRoom } from './engine-room.ts';

/** What the invented Engine Room writes of its settings, and what it does when somebody changes one, as `lease set` of 0.18.0 does. */
export const listedBy = (room: InventedRoom): object => room.settings === null ? { form: 1, refused: 'too-old' } : { form: 1, at: room.written.at, settings: room.settings, hidden: room.settingsHidden };

const isIt = (one: Setting, { id, kind, name }: Change) => one.id === id && one.of.kind === kind && one.of.name === name;
/** The card shows what the settings of renting are. */
const SHOWN: Readonly<Record<string, string>> = { 'rent.most': 'wanted', 'rent.day': 'limit_day', 'rent.month': 'limit_month' };

/** Null: the answer is lost, after it was done where the room says so. */
export function setBy(room: InventedRoom, change: Change, tries: boolean): object | null {
  const { written } = room;
  if (room.settings === null) return { form: 1, refused: 'too-old' };
  const at = room.settings.findIndex((one) => isIt(one, change));
  const holds = room.settings[at];
  if (!holds) return { form: 1, refused: 'unknown-setting' };
  if (tries) return room.tried === null ? null : { form: 1, at: written.at, ends_at: null, costs_at_most: null, until: null, currency: 'USD', then: null, ...room.tried };
  const refused = room.refusesSet[change.id];
  /** What is lost may have been done. */
  if (refused !== undefined && refused !== 'lost') return { form: 1, refused, ...refused !== 'connection-ended' && { setting: holds } };
  if (holds.why_not !== null) return { form: 1, refused: holds.why_not, setting: holds };
  if (change.was !== null && change.was !== holds.value) return { form: 1, refused: 'changed-meanwhile', setting: holds };
  if (!fits(holds, change.value)) return { form: 1, refused: 'out-of-bounds', setting: holds };
  const next: Setting = { ...holds, value: change.value, set: { by: 'person', on: 'Studio', since: written.at, from: 'page' }, until: null, then: null };
  room.settings[at] = next;
  shows(room, change.id, change.value);
  return refused === 'lost' ? null : { form: 1, at: written.at, setting: next };
}
function shows({ written }: InventedRoom, id: string, value: Value) {
  const name = SHOWN[id];
  if (name && written.rented) written.rented[name] = value;
}
