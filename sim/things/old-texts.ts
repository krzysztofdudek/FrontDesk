import { answerText, canonical } from '../../src/shared/both/text.js';

/** What a person of a version up to 0.1.8 signed beside an answer, in the form of that version. This version signs nothing, and a test needs these to speak to the old one. */
const NO_QUESTION = `1:${'0'.repeat(64)}`;
export const deskText = ({ what, words, files = [], person, key, at }: { what: string; words: string | null; files?: readonly object[]; person: string; key: string; at: string }) =>
  answerText({ desk: 'front-desk', item: what, kind: what, print: NO_QUESTION, pick: null, words, files, person, key, at } as never);
export const openingText = ({ person, key, session, from, until }: Record<'person' | 'key' | 'session' | 'from' | 'until', string>) => ({ form: 'front-desk opens 1', person, key, session, from, until });
export const vouchText = ({ person, key, sum, site, pages, by, at }: { person: string; key: string; sum: string; site: string; pages: readonly string[]; by: string; at: string }) => ({ form: 'front-desk key 1', person, key, public: sum, site, pages, by, at });
export const endText = ({ person, key, by, at }: Record<'person' | 'key' | 'by' | 'at', string>) => ({ form: 'front-desk end 1', person, key, by, at });
export const comparingText = ({ key, sum, site, pages }: { key: string; sum: string; site: string; pages: readonly string[] }) => canonical({ form: 'front-desk digits 1', key, public: sum, site, pages });
export const digitsFrom = (sum: string) => String(BigInt(`0x${sum}`) % 10n ** 20n).padStart(20, '0');
