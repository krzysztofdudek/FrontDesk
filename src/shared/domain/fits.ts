/** Whether something that was read has the form that this version writes. */
export type Fits = (one: unknown) => boolean;
export type Fields = Readonly<Record<string, Fits>>;
export const isText: Fits = (one) => typeof one === 'string';
export const isYesOrNo: Fits = (one) => typeof one === 'boolean';
export const isWhole: Fits = (one) => Number.isSafeInteger(one);
export const oneOf = (...names: readonly string[]): Fits => (one) => names.some((name) => name === one);
export const orNull = (fits: Fits): Fits => (one) => one === null || fits(one);
export const listOf = (fits: Fits): Fits => (one) => Array.isArray(one) && one.every(fits);
const isObject = (one: unknown): one is Record<string, unknown> => typeof one === 'object' && one !== null && !Array.isArray(one);
export const isOf = (fields: Fields): Fits => (one) => isObject(one) && Object.entries(fields).every(([name, fits]) => fits(one[name]));
export const anObject: Fits = isObject;
