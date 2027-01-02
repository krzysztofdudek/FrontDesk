import type { Sent } from '../../../src/computers/domain/standing.ts';
import { readStatus } from '../../../src/computers/forms/status.ts';
import type { Answered, EngineRoom } from '../../../src/computers/ports/engine-room.ts';
import type { Change } from '../../../src/computers/domain/settings.ts';
import { readList, readSet } from '../../../src/computers/forms/settings.ts';
import { listedBy, setBy, triedAllBy } from '../../things/engine-settings.ts';
import { happens, type InventedRoom } from '../../things/engine-room.ts';

/** `now` is the hour of the computer on which it runs. Without it the hour stays that of the example. */
export function invented(room: InventedRoom, now: (() => string) | null = null): EngineRoom {
  const says = (one: object) => readStatus(JSON.stringify(one)) ?? 'could not ask';
  /** Whether anybody answers. */
  async function comes(one: InventedRoom['heard'][number]): Promise<boolean> {
    room.heard.push(one);
    const { held } = room;
    room.held = null;
    if (held) { held.reached(); await held.go; }
    return !room.silent;
  }
  async function ask(): Promise<Answered> {
    if (!await comes('ask')) return 'could not ask';
    if (room.refuses !== null) return says({ form: 1, refused: room.refuses });
    return says({ ...room.written, form: room.newer ? 2 : 1, ...now && { at: `${new Date(Date.parse(now()) + room.ahead).toISOString().slice(0, 19)}Z` } });
  }
  async function act(one: Sent) {
    if (!await comes(one) || room.deaf) return 'could not ask';
    const refused = room.refuses ?? room.refusesActs ?? (room.idle || happens(room.written, one) ? null : 'unknown-group');
    if (refused !== null) return { refused };
    if (room.loses > 0) { room.loses -= 1; return 'could not ask'; }
    return 'done' as const;
  }
  async function settings() {
    if (!await comes('settings') || room.noList) return 'could not ask' as const;
    return readList(JSON.stringify(room.refuses !== null ? { form: 1, refused: room.refuses } : listedBy(room))) ?? 'could not ask' as const;
  }
  async function set(change: Change, tries: boolean) {
    if (!await comes({ set: change, tries }) || room.deaf) return 'could not ask' as const;
    const said = setBy(room, change, tries);
    return said === null ? 'could not ask' as const : readSet(JSON.stringify(said)) ?? 'could not ask' as const;
  }
  async function tryAll(changes: readonly Change[]) {
    if (!await comes({ tryAll: changes }) || room.deaf) return 'could not ask' as const;
    const said = triedAllBy(room, changes);
    return said === null ? 'could not ask' as const : readSet(JSON.stringify(said)) ?? 'could not ask' as const;
  }
  return { ask, act, settings, set, tryAll };
}
