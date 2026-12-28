import { anObject, isOf, isText, isWhole, listOf, oneOf, orNull } from '../../shared/domain/fits.ts';
import { isSecond } from '../../shared/domain/moment.ts';
import type { End, Vouched } from './book.ts';
import type { Proof } from './check.ts';
import type { MadeKey } from './new-passkey.ts';

/** What a page can take a device for. */
const KINDS = ['phone', 'tablet', 'computer'];
/** What a device hands in with a key it has just made. `kind` is what the page took it for, one of these three. */
export type NewKey = { made: MadeKey & { transports: readonly string[] }; device: string; kind: string; at: string };

/** What comes of the eight digits: whose page it is, or how many more tries they have. */
export type ByDigits = { person: string } | { left: number };

/** Only the shape is looked at here. Whether it is good, the checker says. */
const fits = <One>(is: (one: unknown) => boolean) => (one: unknown): one is One => is(one);
const SIGNED = isOf({ key: isText, proof: isOf({ authenticatorData: isText, clientDataJSON: isText, signature: isText }), session: orNull(anObject) });
const FILE = isOf({ sha256: isText, bytes: isWhole, type: isText, name: isText, says: orNull(isText) });
export const isProof = fits<Proof>(isOf({ text: isOf({ desk: isText, kind: isText, person: isText, key: isText, at: isSecond, words: orNull(isText), files: listOf(FILE) }), signed: SIGNED }));
export const isVouched = fits<Vouched>(isOf({ by: isText, at: isSecond, signed: SIGNED }));
export const isEnd = fits<End>(isOf({ key: isText, by: isText, at: isSecond, signed: SIGNED }));
export const isNewKey = fits<NewKey>(isOf({ device: isText, kind: oneOf(...KINDS), at: isSecond, made: isOf({ id: isText, public: isText, authenticatorData: isText, clientDataJSON: isText, transports: listOf(isText) }) }));
