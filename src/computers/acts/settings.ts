import { fits } from '../../shared/both/settings.js';
import { isSame, changedSince, isOtherwise, notOffered, notRead, notSent, settledOf, stoodIn, type Change, type Setting, type Settings, type Settled, type SettingsSeen, type Value } from '../domain/settings.ts';
import type { Came, Listed } from '../forms/settings.ts';
import type { EngineRoom } from '../ports/engine-room.ts';

export type { Settled, SettingsSeen } from '../domain/settings.ts';
const named = ({ id, kind, name, value }: Change): { id: string; kind: string; name: string | null; value: Value } => ({ id, kind, name, value });

/**
 * Reads and changes the settings. One order is under way at a time. It sends each change once and never a second time, whatever became of it,
 * and takes none that it cannot hold against the list that it read last.
 */
export function settingsOf(engineRoom: EngineRoom) {
  let list: Settings | null = null;
  let line: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => { const next = line.then(work, work); line = next; return next; };

  async function reads(): Promise<SettingsSeen> {
    const came: Listed | 'could not ask' = await engineRoom.settings();
    if (came === 'could not ask') return { comes: 'failed', code: null, list };
    if (came.kind === 'refused') return { comes: 'failed', code: came.code, list };
    list = came.list;
    return { comes: 'here', code: null, list };
  }
  const found = (change: Change): Setting | null => list?.settings.find((one) => isSame(one, change)) ?? null;
  const put = (setting: Setting) => { if (list) list = { ...list, settings: list.settings.map((one) => isSame(one, { id: setting.id, kind: setting.of.kind, name: setting.of.name }) ? setting : one) }; };
  /** Every change of an order is held against the list before any of them goes out. */
  const isTakable = (changes: readonly Change[]) => changes.length > 0 && changes.every((change) => { const one = found(change); return one !== null && fits(one, change.value); });

  async function sends(changes: readonly Change[]): Promise<SettingsSeen> {
    /** Engine Room holds a change against the value that was seen and not against its end, and against nothing where nothing was set. Both are looked at here. */
    const isBlind = changes.some((change) => change.was === null || change.until !== undefined || found(change)?.spends === true);
    const came = list === null || isBlind ? await reads() : null;
    if (isBlind && came?.comes !== 'here') return { ...came!, report: notRead(changes), read: false };
    if (!isTakable(changes)) return { ...await reads(), report: notOffered(changes), read: true };
    const other = changes.find((change) => isOtherwise(found(change)!, change));
    if (other) return { ...await reads(), report: changedSince(changes, other), read: true };
    const report: Settled[] = [];
    let isOver = false;
    for (const change of changes) {
      if (isOver) { report.push(notSent(change)); continue; }
      const came: Came | 'could not ask' = await engineRoom.set(change, false);
      if (came !== 'could not ask' && came.kind === 'set') { put(came.setting); report.push(settledOf(change, 'set')); continue; }
      isOver = true;
      if (came !== 'could not ask' && came.kind === 'refused' && came.setting) put(came.setting);
      report.push(settledOf(change, { refused: came === 'could not ask' || came.kind !== 'refused' ? null : came.code }));
    }
    const after = await reads();
    const isRead = after.comes === 'here';
    return { ...after, read: isRead, report: isRead && list ? stoodIn(report, list) : report };
  }
  async function tries(changes: readonly Change[]): Promise<SettingsSeen> {
    const tried: NonNullable<SettingsSeen['tried']> = [];
    if (list === null) await reads();
    if (isTakable(changes)) for (const change of changes) {
      const came = await engineRoom.set(change, true);
      tried.push(came !== 'could not ask' && came.kind === 'tried' ? { ...named(change), ...came.tried } : null);
    }
    return { comes: 'here', code: null, list, tried };
  }
  return { read: () => inTurn(reads), change: (changes: readonly Change[]) => inTurn(() => sends(changes)), tries: (changes: readonly Change[]) => inTurn(() => tries(changes)) };
}
export type SettingsActs = ReturnType<typeof settingsOf>;
