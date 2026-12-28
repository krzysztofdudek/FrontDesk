import type { Device } from '../domain/device.ts';

/** `lives`: for so many seconds the service keeps it for a device that is switched off. Of two calls with the same `replaces` such a device gets only the later one. */
export type Call = { text: string; lives: number; urgent: boolean; replaces?: string };
/** A device that is gone takes no more calls, and nobody has to try again. What was refused is refused the next time too, so somebody has to hear of it. */
export type Sent = 'sent' | 'gone' | 'refused' | 'could not ask';

/** The services that wake a phone. They see which device it is, how long the text is and when it came, and nothing of the text. */
export type Push = { send(device: Device, call: Call): Promise<Sent> };
