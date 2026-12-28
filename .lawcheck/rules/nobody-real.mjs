// Everybody reads this repository, and a push is seen at once. This rule knows shapes. A name that is a plain word it cannot
// know, and a list of such names would publish them (docs/architecture.md, part 13).
import { INVENTED_PROJECTS, KNOWN_IN, KNOWN_PLACES, KNOWN_REPOSITORIES, NETWORKS, WAKES, ZONES } from './lib/allowed.mjs';
import { guardedIn } from './lib/guarded.mjs';
import { TYPES } from './lib/project.mjs';

// Reserved for examples: these names, 192.0.2.*, 198.51.100.*, 203.0.113.*, 2001:db8::* and +1 XXX 555 01XX.
const NAMES = /(^|\.)(example\.(com|net|org)|example|test|invalid|localhost)$/i;
const NUMBERS = /^(127\.0\.0\.1|0\.0\.0\.0|\[?::1?\]?|192\.0\.2\.\d+|198\.51\.100\.\d+|203\.0\.113\.\d+|\[?2001:db8:[\da-f:]*\]?)$/i;
const PATTERNS = [
  /\b[a-z][a-z\d+.-]*:\/\/(?:[^\s'"`/@]*@)?(\[[^\]]+\]|[\w.-]+)/gi,
  /[\w.+-]+@([\w-]+(?:\.[\w-]+)*\.[a-z][\w-]*)/gi,
  /['"`]((?:[\w-]+\.)+(?:com|net|org|eu|pl|de|cloud|dev|app|io|ai))(?::\d+)?['"`/]/gi,
  /(?<![\w.-])((?:[\w-]+\.)+(?:ts\.net|home\.arpa))(?![\w-])/gi,
  /(?<![\d./])(\d{1,3}(?:\.\d{1,3}){3}(?:\/\d+)?)(?![\d.])/g,
  /(?<![\w:.])((?:[\da-f]{1,4}:){3,7}[\da-f]{0,4}|(?:[\da-f]{1,4}:){1,6}(?::[\da-f]{1,4}){1,6}|(?:[\da-f]{1,4}:){2,7}:|[\da-f]{3,4}::)(?:\/\d+)?(?![\w:])/gi,
];
/** Also a field of a value in code (`job.local`), so there only a text or a comment counts. */
const AT_HOME = /(?<![\w.-])((?:[\w-]+\.)+(?:local|lan|internal))(?![\w-])/gi;
const CODE = /\.(ts|m?js)$/;
const textsOf = (line) => (line.replace(/\$\{[^}]*\}/g, ' ').match(/'[^']*'|"[^"]*"|`[^`]*`|\/\/.*$|^\s*\/?\*.*$/g) ?? []).join(' ');
const PHONE = /(?<![\w+])\+\d[\d ()-]{7,}\d/g;
/** A disk that somebody put in. Home folders stand in lib/guarded.mjs. */
const DISK = /(?<![\w.~-])\/(?:Volumes|mnt)\/[\w.-]+/gi;
const REPOSITORY = /\bgithub\.com[/:]([\w-]+(?:\/[\w-]+)?)/gi;
const KEYS = [/\b(gh[pousr]_[A-Za-z\d]{20,}|github_pat_\w{20,}|sk-[\w-]{20,}|xox[abprs]-[\w-]{10,}|AKIA[A-Z\d]{16}|AIza[\w-]{30,}|npm_[A-Za-z\d]{30,}|tskey-[\w-]{10,}|eyJ[\w-]{15,}\.[\w-]{15,})/];
const THREAD = /\b(?!([\da-f])\1{7})[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}\b/i;
/** A public key alone says whose computer or phone it is. Those of the invented people stand in the saved examples. */
const HALF = /(?<![\w+/=-])(?=[\w-]*\d)(?=[\w-]*[a-z])(?=[\w-]*[A-Z])[\w-]{43}(?![\w+/=-])/;
const LEAD = /((?:[A-Z][\w-]*)(?: [\w-]+){0,2}) • Lead\b/g;
const ZONE = /\b((?:Africa|America|Antarctica|Asia|Atlantic|Australia|Europe|Indian|Pacific)\/[A-Z][\w/]+)/g;
/** `process.env`, `process['env']`, `import.meta.env`, the module `node:process`, and `process` handed on whole. */
const ENVIRONMENT = /\bprocess\s*(\??\.\s*env\b|\[)|\bimport\.meta\.env\b|(from|import|require)\s*\(?\s*['"](node:)?process['"]|=\s*process\b(?!\s*[.?[(])|[(,]\s*process\s*[),]/;
/** What lets the computer into the container that stands on it: its folders, its variables, its network. */
const LETS_IN = /\$\{localEnv:|"(mounts|workspaceMount|runArgs|privileged|capAdd|securityOpt|initializeCommand)"\s*(:|$)/;
/** The one line with `runArgs` that hands in nothing: it keeps the /tmp of the container in memory, for tests that write there would hold up the disk of the computer. As a whole line, so nothing stands beside it. */
const IN_MEMORY = /^\s*"runArgs": \["--tmpfs", "\/tmp:exec"\],?\s*$/;

export function check({ files: [file] }) {
  const out = guardedIn(file.text);
  const here = KNOWN_IN[file.path] ?? [];
  file.lines.forEach((text, index) => {
    const add = (message) => out.push({ line: index + 1, message });
    const say = (what) => add(`"${what}" could be somebody's; use what is reserved for examples, such as example.com, 192.0.2.7, +1 202 555 0143, or a person of docs/design.md`);
    const names = [...PATTERNS.flatMap((pattern) => [...text.matchAll(pattern)]), ...(CODE.test(file.path) ? textsOf(text) : text).matchAll(AT_HOME)];
    for (const [whole, place] of names) if (!NAMES.test(place) && !NUMBERS.test(place) && !NETWORKS.includes(whole) && !here.includes(place.toLowerCase()) && !(KNOWN_PLACES[place.toLowerCase()] ?? WAKES[place.toLowerCase()])?.trim()) say(whole);
    for (const [number] of text.matchAll(PHONE)) if (!/^\+1\d{3}55501\d\d$/.test(number.replace(/[ ()-]/g, ''))) say(number);
    for (const [folder] of text.matchAll(DISK)) say(folder);
    for (const [whole, name] of text.matchAll(REPOSITORY)) if (!here.includes(name.toLowerCase()) && !KNOWN_REPOSITORIES[name.toLowerCase()]?.trim()) say(whole);
    if (KEYS.some((pattern) => pattern.test(text)) && !/EXAMPLE/.test(text)) add('holds something in the shape of a real key; build it in the test from two parts, or write EXAMPLE into it');
    if (file.type !== TYPES.saved && HALF.test(text)) add('holds something in the shape of a public key; make it while the test runs, or let a saved example hold it');
    for (const [whole, project] of text.matchAll(LEAD)) if (!INVENTED_PROJECTS.some((name) => project.endsWith(name))) say(whole);
    for (const [, zone] of text.matchAll(ZONE)) if (!ZONES.includes(zone)) say(zone);
    if (file.path.startsWith('.devcontainer/') && LETS_IN.test(text) && !IN_MEMORY.test(text)) add('lets something of this computer into the container, where its keys and folders have no place; the container brings what it needs');
    if (THREAD.test(text)) add('holds a long random number of the kind that names somebody\'s thread, session or account; an invented one begins with eight equal digits');
    if (TYPES.readsNoEnvironment.includes(file.type) && ENVIRONMENT.test(text)) add('reads the environment of this computer, where the real keys and addresses are; take the value as an argument');
  });
  return out;
}
