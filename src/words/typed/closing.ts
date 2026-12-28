import { when } from './answers.ts';

export const closed = (item: number, cites: number) => `Question ${item} is closed. Whoever asked it gets a letter with the answer to question ${cites}, which is no answer to theirs.`;
/** Until when somebody put it off, or that they wrote and chose nothing. */
export const state = (item: number, putOff: string | null, wrote: boolean) => wrote ? `they wrote, and chose nothing: front-desk show ${item}` : putOff === null ? 'waits' : `put off until ${when(putOff)}`;
export const noCites = 'It takes the question to close and the one that was answered before: front-desk close 143 --cites 96';
export const notCited = 'The question that you cite has no answer here that holds, so nothing was closed: front-desk find looks for one.';
