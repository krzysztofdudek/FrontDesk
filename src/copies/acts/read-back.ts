import { hasFile } from '../../shared/acts/files.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { CopiedPart } from '../../shared/domain/whole-copy.ts';
import { FILES } from '../domain/kept.ts';
import type { CopyJson } from '../forms/copy.ts';
import type { Folders } from '../ports/folders.ts';
import { aboutPart, came, noCopy, noDisk, type Came } from './fetch.ts';
import { FILE_OF } from './whole-desk.ts';

type Parts = Pick<CopyJson, 'parts'>['parts'];
/** The parts as texts, and the journals line by line. */
export type Texts = { journals: Readonly<Record<Exclude<CopiedPart, 'settings'>, readonly string[]>>; settings: string };

const lineAt = (bytes: Uint8Array, line: number) => { let from = 0; for (let n = 1; n < line; n += 1) from = bytes.indexOf(10, from) + 1; const end = bytes.indexOf(10, from); return bytes.subarray(from, end < 0 ? bytes.length : end); };
const textOf = (bytes: Uint8Array): string | null => { try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); } catch (error) { if (error instanceof TypeError) return null; throw error; } };

/** Reads every part in this folder from the disk and holds it against its sum. */
export async function partsBack(folders: Folders, folder: string, parts: Parts): Promise<Came<Texts>> {
  const texts = new Map<CopiedPart, string>();
  for (const { of, bytes, lines, sha256 } of parts) {
    const about = aboutPart(of);
    const lies = await folders.store(folder).bytes(FILE_OF[of]);
    if (lies === 'could not ask' || (lies === 'nothing there' && await folders.stands() === 'nothing there')) return noDisk(folders);
    if (lies === 'nothing there' || lies.length !== bytes || sumOf(lies) !== sha256) return noCopy('wrong-sum', about);
    const text = textOf(lies);
    /** No program of this version ever wrote bytes that are no letters. */
    if (text === null) return noCopy('damaged', { ...about, line: lines === null ? null : Array.from({ length: lines }, (_one, at) => at + 1).find((line) => textOf(lineAt(lies, line)) === null) ?? null });
    if (lines !== null && text.split('\n').length - 1 !== lines) return noCopy('wrong-sum', about);
    texts.set(of, text);
  }
  const linesOf = (of: CopiedPart) => (texts.get(of) ?? '').split('\n').slice(0, -1);
  return came({ journals: { talk: linesOf('talk'), answers: linesOf('answers'), questions: linesOf('questions'), people: linesOf('people') }, settings: texts.get('settings') ?? '' });
}
/** The files of these that do not lie here as their sum says. Each is read to its last byte, also one that lay here for long. */
export async function wrongFiles(folders: Folders, files: CopyJson['files']): Promise<Came<CopyJson['files']>> {
  const wrong = [];
  for (const one of files) if (!await hasFile(folders.store(FILES), { ...one, by: null })) wrong.push(one);
  return wrong.length > 0 && await folders.stands() !== 'filled' ? noDisk(folders) : came(wrong);
}
