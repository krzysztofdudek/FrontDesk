// What the code of 0.1.8 still needs. It counts as long as nobody has written OPENS, the file that says for whom the page opens; from
// then on nothing of it is allowed. This file and every question for `isBefore` go out with the next change of the law.
import { OPENS } from './project.mjs';

export const isBefore = (repo) => !repo.filesOf('domain').includes(OPENS);

const SIGNED = ['src/shared/both/signed.js', 'src/people/domain/signed-checker.mjs'];
/** Where these words stood. */
export const SAID_BEFORE = { 'front-desk says 1': SIGNED, 'front-desk sends 1': SIGNED };
export const WHO_BEFORE = ['anybody', 'person', 'runs-the-page', 'computer'];
export const ANYBODY_BEFORE = ['page', 'health', 'first-key', 'enter', 'ask-to-join'];
/** The area that held the comparison of the page, and the programs that took it. */
export const AREA_BEFORE = 'print';
export const TOOK_IT = ['desk', 'page', 'carrier', 'command'];
export const KEYS_BEFORE = 'sim/things/key-window.ts';
