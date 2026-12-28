import { isOf, isText, isYesOrNo, listOf } from '../../shared/domain/fits.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { isZone, type Book } from '../domain/book.ts';

export const FORM = 1;
const isBook = isOf({ devices: listOf(isOf({ id: isText, to: isOf({ endpoint: isText, keys: isOf({ p256dh: isText, auth: isText }) }), zone: isZone, refused: isYesOrNo, called: listOf(isOf({ row: isText, mark: isText, over: isYesOrNo })) })) });
export const writeCalls = (book: Book) => `${JSON.stringify({ form: FORM, devices: book }, null, 1)}\n`;
export function readCalls(text: string): Result<Book> {
  let said: { form?: unknown; devices?: unknown } | null;
  try { said = JSON.parse(text); } catch { return refuse('damaged-file'); }
  return said?.form === FORM && isBook(said) ? done(said.devices as Book) : refuse('damaged-file');
}
