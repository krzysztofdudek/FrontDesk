import type { Seer } from '../domain/may.ts';
import { opens, type Call, type Wall } from '../domain/opens.ts';

/** Whether whoever runs the page is shown it at this call. Why not, a door never hears. */
export const opensFor = (_seer: Seer, wall: Wall, call: Call) => opens(wall, call) === 'open';
