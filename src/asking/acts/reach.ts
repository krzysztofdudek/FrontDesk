import { readingText } from '../../shared/both/text.js';
import { between, MINUTE } from '../../shared/domain/moment.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { WentBack } from '../../shared/domain/went-back.ts';
import type { Clock } from '../../shared/ports/clock.ts';
import type { ComputerKey, NoKey, OpenKey } from '../../shared/ports/computer-key.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';
import type { Where } from '../domain/computer.ts';
import type { DeskLine, Unheard } from '../ports/desk.ts';
import { believed, type Unbelieved } from './believe.ts';
import { whereTo } from './where.ts';

/** The clocks of a desk and of a computer may stand so many minutes apart before the desk takes nothing more from there. */
const APART_MOST = 5;
export type Around = {
  clock: Pick<Clock, 'now'>;
  /** The folder with `computer.json`. */
  settings: FileStore;
  /** The key of this computer, in the file that `computer.json` names. */
  keyIn: (file: string) => ComputerKey;
  deskAt: (address: string) => DeskLine;
};
/** `apart`: so many minutes lie between the two clocks. */
export type DeskThere = { answers: true; apart: number } | { answers: false; why: Unheard };
export type Look = { where: Where; key: OpenKey | NoKey | null; desk: DeskThere | null };
/** What a call came to that never got an answer of the desk. `unknown`: nobody knows whether it arrived. */
export type Lost = 'stranger' | 'unknown';
/** `computer` and `passedOver` are as the file has them. */
export type Reached = Pick<Extract<Where, { is: 'desk' }>, 'computer' | 'passedOver'> & { apart: number; key: OpenKey; send(door: string, body: Uint8Array, about?: string): Promise<Uint8Array | Lost>; /** Null when a desk that says this of its last return is believed here. Whoever reads a reply asks it first. */ believes(said: WentBack | null): Promise<Unbelieved | null> };

/** Whether a question can leave this computer now, and what is in its way. */
async function look({ clock, settings, keyIn, deskAt }: Around, isOnce: boolean): Promise<Look> {
  const where = await whereTo(settings);
  if (where.is !== 'desk') return { where, key: null, desk: null };
  const { address, keyFile } = where.computer.server;
  const [key, health] = await Promise.all([keyIn(keyFile).open(), deskAt(address).health(isOnce)]);
  return { where, key, desk: typeof health === 'string' ? { answers: false, why: health } : { answers: true, apart: Math.floor(Math.abs(between(health.at, clock.now())) / MINUTE) } };
}

/** The way to the desk, or what is in its way. The desk is asked first whether it is up, so a call to a silent one never leaves. */
export async function reach(around: Around, { once: isOnce = false }: { /** Whoever only wants to know quickly whether the desk is up. */ once?: boolean } = {}): Promise<{ to: Reached } | { not: Look }> {
  const { where, key, desk } = await look(around, isOnce);
  if (where.is !== 'desk' || key === null || typeof key === 'string' || desk?.answers !== true || desk.apart > APART_MOST) return { not: { where, key, desk } };
  const line = around.deskAt(where.computer.server.address);
  async function once(door: string, body: Uint8Array, about: string | undefined) {
    const [device, at] = [(key as OpenKey).public, around.clock.now()];
    const signature = await (key as OpenKey).vouch(readingText({ device, door, body: sumOf(body), at }));
    return line.send(door, { headers: { 'front-desk-device': device, 'front-desk-at': at, 'front-desk-signature': signature, 'front-desk-does': 'reopens', ...!about ? {} : { 'front-desk-thread': about } }, body });
  }
  return { to: { computer: where.computer, passedOver: where.passedOver, apart: desk.apart, key, believes: (said) => believed(around.settings, where.computer.desk, said), async send(door, body, about) {
    /** A call has a name that counts once, so one that got lost may go again. */
    const first = await once(door, body, about);
    const came = first === 'could not ask' ? await once(door, body, about) : first;
    return came === 'could not ask' || came.status >= 500 ? 'unknown' : came.status === 200 ? came.bytes : 'stranger';
  } } };
}
