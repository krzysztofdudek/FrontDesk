import type { TestContext } from 'node:test';
import { folderFor } from './folder.ts';

export type Says = { text: string; code?: number; /** What it writes beside its answer. */ aside?: string };
/** Writes down what it was called with, waits until nobody has anything to tell it, and says what stands for these words. Without words for them it waits until somebody ends it. */
const PROGRAM = `import { appendFileSync, readFileSync } from 'node:fs';
const [says, heard, ...words] = process.argv.slice(2);
appendFileSync(heard, JSON.stringify(words) + '\\n');
for await (const _ of process.stdin);
const mine = JSON.parse(readFileSync(says, 'utf8'))[words.join(' ')];
if (mine) { process.stdout.write(mine.text); process.stderr.write(mine.aside ?? ''); process.exitCode = mine.code ?? 0; } else setInterval(() => {}, 1000);
`;

/** The same without a program: what comes back from a start is played here. */
export const playing = (says: Record<string, Says>) => async (_: string, given: readonly string[]) => {
  const mine = says[given.join(' ')];
  if (!mine) throw new Error('it did not end');
  return { code: mine.code ?? 0, said: new TextEncoder().encode(mine.text), aside: new TextEncoder().encode(mine.aside ?? '') };
};

/** A program on this computer in place of Engine Room, with what it says to each call. */
export async function engineRoomFor(t: TestContext, says: Record<string, Says>) {
  const folder = await folderFor(t);
  await folder.put('program.mjs', PROGRAM);
  await folder.put('says.json', JSON.stringify(says));
  return {
    command: { program: process.execPath, given: [folder.path('program.mjs'), folder.path('says.json'), folder.path('heard')] },
    async heard() { return ((await folder.text('heard')) ?? '').split('\n').filter(Boolean).map((line) => JSON.parse(line) as string[]); },
  };
}
