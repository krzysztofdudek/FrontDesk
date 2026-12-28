// A law that waits for somebody to remember it is no law. The hook asks before a commit, the job before a merge, and both
// may only look: this repository is public, so whoever sends a change also chooses what the job runs.
import { CHECKS, TYPES } from './lib/project.mjs';

const PINNED = /^[\w.-]+\/[\w./-]+@[\da-f]{40}$/;
const IMAGE = /^[\w./-]+:\d+\.\d+\.\d+[\w.-]*@sha256:[\da-f]{64}$/;

/** What stands behind a name of the job, without quotes and a remark. */
const valueOf = (line, name) => new RegExp(String.raw`^\s*(?:-\s+)?${name}\s*:\s*(.*?)\s*(?:#.*)?$`).exec(line)?.[1].replace(/^['"]|['"]$/g, '');

function lookedAt(file) {
  const out = [];
  const add = (index, message) => out.push({ line: index + 1, message });
  file.lines.forEach((line, index) => {
    if (/^\s*#/.test(line)) return;
    const [uses, image] = [valueOf(line, 'uses'), valueOf(line, '(?:container|image)')];
    if (uses !== undefined && !PINNED.test(uses)) add(index, `takes ${uses}; name the commit by its 40 digits, for a tag can be moved to other code`);
    if (image && !IMAGE.test(image)) add(index, `runs in ${image}; name the image as name:1.2.3@sha256:…, the same as in .devcontainer`);
    if (/\bpull_request_target\b|\bworkflow_run\b/.test(line)) add(index, 'runs a change of a stranger with the rights of this repository; let it run on pull_request');
    if (/\bsecrets\b/.test(line)) add(index, 'takes a secret; whoever sends a change could read it, and nothing here needs one');
    if (/:\s*(write|write-all|read-all)\s*(#.*)?$/.test(line)) add(index, 'has more rights than to read the code; "contents: read" is all it needs');
    if (/\bcontinue-on-error\b|\|\|\s*(true|:|exit 0)\b/.test(line)) add(index, 'goes on after a check that failed, so nobody hears of it');
  });
  const text = file.lines.join('\n');
  if (!/^permissions:\n {2}contents: read$/m.test(text)) out.push({ line: 1, message: 'does not say what it may do; write "permissions:" with "contents: read" at the top, or it gets whatever the repository allows' });
  return out;
}

export async function check({ files }) {
  const out = [];
  for (const [path, commands] of Object.entries(CHECKS)) {
    const file = files.find((one) => one.path === path);
    const lines = file ? (await file.read()).lines ?? [] : null;
    if (lines === null) { out.push({ file: path, message: `is not here, so nobody runs ${commands.join(', ')}` }); continue; }
    for (const command of commands) if (!lines.some((line) => !/^\s*#/.test(line) && line.includes(command))) out.push({ file: path, message: `does not run "${command}", so what it finds waits for somebody to ask` });
  }
  for (const file of files.filter(({ path, type }) => type === TYPES.tool && path.startsWith('.github/'))) out.push(...lookedAt({ lines: (await file.read()).lines ?? [] }).map((one) => ({ file: file.path, ...one })));
  return out;
}
