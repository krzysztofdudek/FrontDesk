// The container is built anew on every computer, months apart. Whatever it takes from outside is named to the last digit, so a
// test that turns red there has a cause in this repository.
const EXACT = /^(@[\w.-]+\/)?[\w.-]+@\d+\.\d+\.\d+[\w.-]*$/;
const IMAGE = /^[\w./-]+:\d+\.\d+\.\d+[\w.-]*@sha256:[\da-f]{64}$/;
/** The browsers of the tests: the engine of Chrome and that of Safari. Each other one makes the image larger and is tried by nobody. */
const BROWSERS = ['chromium', 'webkit'];
/** Debian keeps every package of every day here; the image says of which day it is itself. */
const DAY = /^RUN sed\b.*\bsnapshot\b.*\/debian\.sources\s*$/m;
const OTHERS = /^(?:sudo )?(?:curl|wget|pip3?|pipx|gem|cargo|go|yarn|pnpm|corepack|git clone|ADD\s+\S*https?:)\b/;

const words = (text) => text.split(/\s+/).filter((word) => word && !word.startsWith('-') && !/^[~./>]/.test(word));

/** What is wrong with one command, or nothing. */
function wrongIn(command, whole) {
  const [, taken] = command.match(/\bnpm (?:install|i|add)\b(.*)/) ?? [];
  if (taken !== undefined) return words(taken).length === 0 ? 'takes whatever fits the package file; "npm ci" takes what the lock says' : words(taken).every((one) => EXACT.test(one)) ? '' : 'takes a package without its exact version, as name@1.2.3';
  const [, run] = command.match(/\b(?:npx|npm exec|npm x)\b(.*)/) ?? [];
  if (run !== undefined && !/\s--no(-install)?\s/.test(run) && !EXACT.test(words(run)[0] ?? '')) return 'runs a package without its exact version; "npx --no" runs the one of the lock';
  const [, browsers] = command.match(/\bplaywright\S* install\b(.*)/) ?? [];
  if (browsers !== undefined && (words(browsers).length === 0 || words(browsers).some((one) => !BROWSERS.includes(one)))) return `has to name its browsers, and only ${BROWSERS.join(' and ')}; without a name all of them come`;
  if (/\bapt(-get)? install\b|--with-deps\b|\binstall-deps\b/.test(command.replace(/\s-\S+(?=.* install\b)/g, '')) && !DAY.test(whole)) return `takes packages of the system as they are today; let them come from the archive of the day that the image names in its debian.sources, as docs/architecture.md says`;
  return OTHERS.test(command) ? 'fetches something that has no version here; take it from the image, from npm or from Debian' : '';
}

export function check({ files: [file] }) {
  const out = [];
  let begun = null;
  file.lines.forEach((text, index) => {
    const add = (message) => out.push({ line: (begun?.line ?? index) + 1, message });
    const [, from] = text.match(/^\s*FROM\s+(?:--\S+\s+)*(\S+)/i) ?? [];
    const [, image] = text.match(/"image"\s*:\s*"([^"]*)"/) ?? [];
    if ((from ?? image) !== undefined && !IMAGE.test(from ?? image)) add(`stands on ${from ?? image}; name the image as name:1.2.3@sha256:…, for what a name alone means changes from week to week`);
    if (from !== undefined && !/-slim@/.test(from)) add('stands on a large image; the one that ends with -slim is a sixth of it');
    if (/"features"\s*:/.test(text)) add('takes features, which name no exact version; the Dockerfile brings what is needed');
    begun = { line: begun?.line ?? index, text: `${begun?.text ?? ''} ${text.replace(/\\$/, '')}` };
    if (/\\$/.test(text)) return;
    for (const one of begun.text.replace(/^\s*(RUN\s+(--\S+\s+)*|"\w+"\s*:\s*)/, '').split(/&&|\|\||;/)) { const wrong = /^\s*#/.test(begun.text) ? '' : wrongIn(one.replace(/["',]/g, ' ').trim(), file.text); if (wrong) add(wrong); }
    begun = null;
  });
  return out;
}
