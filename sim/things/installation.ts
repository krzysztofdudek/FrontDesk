import type { Installation } from '../../src/print/domain/page.ts';

const bytesOf = (text: string) => new TextEncoder().encode(text);

/** The files of the page as a version brings them, one of each kind. Their words are invented. */
const FILES: Readonly<Record<string, string>> = {
  'src/page/index.html': '<!doctype html><html lang="en"><title>Front Desk</title><script src="/first.js"></script><script type="module" src="/start.js"></script></html>',
  'src/page/first.js': "addEventListener('error', () => { document.body.dataset.broken = 'yes'; }, true);",
  'src/page/start.js': "import './state/screen.js';",
  'src/page/worker.js': "addEventListener('push', () => {});",
  'src/page/app.webmanifest': '{ "id": "/", "name": "Front Desk" }',
  'src/page/look/page.css': 'button { min-height: 44px; }',
  'src/page/look/inter.woff2': 'the letters of a font',
  'src/page/look/icon.svg': '<svg viewBox="0 0 8 8"/>',
  'src/page/look/icon.png': 'the dots of an icon',
  'src/page/state/screen.js': 'export const next = (state) => state;',
  'src/shared/both/signed.js': 'export const answerText = (answer) => answer;',
  'src/words/sentences/answers.js': "export const ANSWERS = { 'answer.take-back': 'Take back' };",
};

/** `changed` holds the new text of a file by its path; a path that is not there yet is a new file. */
export const installationOf = (version: string, changed: Readonly<Record<string, string>> = {}): Installation => ({
  version,
  files: Object.entries({ ...FILES, ...changed }).map(([path, text]) => ({ path, bytes: bytesOf(text) })),
});

export const changedIn = ({ version, files }: Installation, path: string, text: string): Installation => ({ version, files: [...files.filter((one) => one.path !== path), { path, bytes: bytesOf(text) }] });
