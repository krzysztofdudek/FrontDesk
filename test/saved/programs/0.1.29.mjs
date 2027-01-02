// The program of version 0.1.29, as test/program.mjs put it together. Nobody edits it.
const partsOfThisVersion = {};
partsOfThisVersion['src/shared/domain/spelled.ts'] = await (async () => {
/** The computer itself, for every program on it. A browser trusts a page there without a certificate, and nothing that is sent there leaves the computer. */
const ALONE = 'localhost';
/** An address of this computer alone, which has no certificate. Its port is written out, for the desk itself listens there. */
const isAlone = (address        ) => /^http:\/\/localhost:\d+$/.test(address);
/** An address as a browser spells it: no path, no slash at the end, the port only when it is not the usual one. Whatever goes over a network has a certificate. */
const isAddress = (one         )                => typeof one === 'string' && URL.canParse(one) && (new URL(one).protocol === 'https:' || isAlone(one)) && new URL(one).origin === one;
/** A folder by its whole path. It goes into the terminal of an agent, so it holds nothing but what the name of a disk or a folder can be. */
const FOLDER = /^(?:~|[A-Za-z]:)?[\\/][\p{L}\p{N} ._~'()[\]&+,\\/-]{0,200}$/u;
/** The same, with the name of the computer before it when it lies on another. */
const FOLDER_THERE = /^(?:[\p{L}\p{N}][\p{L}\p{N}._-]{0,59}:)?(?:~|[A-Za-z]:)?[\\/][\p{L}\p{N} ._~'()[\]&+,\\/-]{0,200}$/u;
/** On one line, with nothing around it. */
const isName = (most        ) => (one         )                => typeof one === 'string' && one.length <= most && one.trim() === one && /^[^\p{C}]+$/u.test(one);
/** The name of a private network, in small letters. */
const isNetwork = (one         )                => typeof one === 'string' && /^[a-z\d-]+(\.[a-z\d-]+)*$/.test(one);
return { ALONE, isAlone, isAddress, FOLDER, FOLDER_THERE, isName, isNetwork };
})();
partsOfThisVersion['src/asking/forms/computer.ts'] = await (async () => {
const { ALONE: ALONE, FOLDER: FOLDER, isAddress: isAddress, isAlone: isAlone, isName: isName, isNetwork: isNetwork } = partsOfThisVersion['src/shared/domain/spelled.ts'];
/** The file that says where the questions of this computer go. `form` and `server` were agreed with Engine Room, whose own file has them too; whoever sets a computer up writes it, by hand or with `front-desk setup`. Nothing else here writes it, and nothing changes one that is there. */
const FORM = 1;
const COMPUTER = 'computer.json';
const isObject = (one         )              => typeof one === 'object' && one !== null && !Array.isArray(one);
/** From the root of the disk or from the home folder. Any other path would depend on where an agent stands. */
const isPath = (one         ) => typeof one === 'string' && /^(~\/|\/|[A-Za-z]:[\\/])./.test(one);
const SERVER                                  = { address: { fits: isAddress, why: 'no-address', needed: true }, key_file: { fits: isPath, why: 'no-path', needed: true } };
/** With a server the desk has to know who asks. */
const OURS                                  = {
  name: { fits: isName(60), why: 'no-name', needed: true },
  network: { fits: isNetwork, why: 'no-network-name', needed: false },
  pages: { fits: (one) => Array.isArray(one) && one.length > 0 && one.every(isAddress), why: 'no-pages', needed: false },
  desk: { fits: isName(120), why: 'no-desk-name', needed: false },
  area: { fits: isName(60), why: 'no-area-name', needed: false },
  lasting: { fits: (one) => typeof one === 'string' && /^[^\p{C}]{0,59}[^\s\p{C}]$/u.test(one), why: 'no-ending', needed: false },
  coordinator: { fits: isName(120), why: 'no-title', needed: false },
  copies: { fits: (one) => isPath(one) && FOLDER.test(`${one}`), why: 'no-folder', needed: false },
};
function wrongIn(said      , fields                                 , asks         , before = '')             {
  for (const [name, { fits, why, needed }] of Object.entries(fields)) {
    if (!Object.hasOwn(said, name)) { if (asks && needed) return { field: before + name, why: 'missing' }; continue; }
    if (!fits(said[name])) return { field: before + name, why };
  }
  return null;
}
const others = (said      , known                   , before = '') => Object.keys(said).filter((name) => !known.includes(name)).map((name) => before + name);
/** The form is looked at first: what another one means by its fields nobody knows here. A field that nobody knows harms nothing and is told. */
function readComputer(text        )       {
  let said         ;
  try { said = JSON.parse(text.replace(/^\ufeff/, '')); } catch { return refuse({ field: null, why: 'no-json' }); }
  if (!isObject(said)) return refuse({ field: null, why: 'no-object' });
  if (!Object.hasOwn(said, 'form')) return refuse({ field: 'form', why: 'missing' });
  if (said['form'] !== FORM) return refuse({ field: 'form', why: 'unknown-form' });
  const server = Object.hasOwn(said, 'server') ? said['server'] : null;
  if (Object.hasOwn(said, 'server') && !isObject(server)) return refuse({ field: 'server', why: 'no-object' });
  const bad = (isObject(server) ? wrongIn(server, SERVER, true, 'server.') : null) ?? wrongIn(said, OURS, isObject(server));
  const { name = null, network = null, pages = [], desk = null, area = null, lasting = null, coordinator = null, copies = null } = said                                                                                                                                                         ;
  const { address, key_file: keyFile } = (server ?? {})                                         ;
  const wrong = bad ?? (server === null ? null : wrongTogether(address, pages, network));
  if (wrong) return refuse(wrong);
  return {
    ok: true, value: { server: server === null ? null : { address, keyFile }, name, network, pages, desk, area, lasting, coordinator, talks: said['talks'] === true, yesEverywhere: said['yes_everywhere'] === true, copies },
    passedOver: [...others(said, ['form', 'server', 'talks', 'yes_everywhere', ...Object.keys(OURS)]), ...(isObject(server) ? others(server, Object.keys(SERVER), 'server.') : [])],
  };
}
/** A desk of this computer alone has the one page there, and a page there belongs to no other desk: a key for it opens nothing else. */
function wrongTogether(address        , pages                   , network               )             {
  if (![address, ...pages].some(isAlone)) return null;
  if (pages.some((one) => one !== address)) return { field: 'pages', why: 'not-alone' };
  return network === null || network === ALONE ? null : { field: 'network', why: 'no-network-name' };
}
const refuse = (bad     )       => ({ ok: false, ...bad });
/** The file of a computer that is set up for the first time. What only some computers need is added by hand. */
const writeComputer = ({ server: { address, keyFile }, ...rest }                                                                                            ) =>
  `${JSON.stringify({ form: FORM, server: { address, key_file: keyFile }, ...rest }, null, 2)}\n`;
return { FORM, COMPUTER, readComputer, writeComputer };
})();
partsOfThisVersion['src/asking/acts/where.ts'] = await (async () => {
const { COMPUTER: COMPUTER, readComputer: readComputer } = partsOfThisVersion['src/asking/forms/computer.ts'];
/** Reads where the questions of this computer go. */
async function whereTo(settings           )                 {
  const lies = await settings.get(COMPUTER);
  if (lies === 'nothing there') return { is: 'no-file' };
  if (lies === 'could not ask') return { is: 'closed-file' };
  const read = readComputer(lies.text);
  if (!read.ok) return { is: 'bad-file', bad: { field: read.field, why: read.why } };
  const { value: { server, ...rest }, passedOver } = read;
  return server ? { is: 'desk', computer: { server, ...rest }, passedOver } : { is: 'no-server', passedOver };
}
return { whereTo };
})();
partsOfThisVersion['src/shared/domain/place.ts'] = await (async () => {
/** Where the files of a computer lie. No other file names either place (architecture 9). */
const OLD = '~/.config/front-desk';
const NEW = '~/.oma/front-desk';
/** These two are what somebody set, and everything else is what the program wrote. */
const SETTINGS                    = ['computer.json', 'wording.json'];
const [CONFIG, DATA] = [`${NEW}/config`, `${NEW}/data/computer`];
/** The two places as a sentence names each as a whole. */
const HOMES = { old: OLD, new: NEW };
/** Whether this is the one folder that may be missing before this computer has a key, for making the key makes it. */
const isMadeByTheKey = (folder        , home               )          => [`${NEW}/data`, ...home === null ? [] : [`${home}${NEW.slice(1)}/data`]].includes(folder);
/** What lies under a name. `link` leads to a folder. Only `nothing` says that something is not there. */
/** Which place counts. `oldSettings`: there is a `computer.json` at the old one. `moved`: what lies where the files have moved to. */
function placeOf({ old, oldSettings, moved }                                                  )        {
  if (old === 'could not ask' || moved === 'could not ask' || moved === 'file') return 'could not ask';
  const isOld = old === 'folder' || old === 'link';
  if (moved === 'nothing') return isOld ? 'old' : 'new';
  return isOld && oldSettings ? 'both' : 'new';
}
/** The folder of one file, from `~/` on. While no place counts, the old one is named. */
const folderOf = (place       , file        )         => place !== 'new' ? OLD : SETTINGS.includes(file) ? CONFIG : DATA;
/** A file as a sentence names it. Without a name it is the folder of what the program writes. */
const namedIn = (place       , file        )         => file === '' ? folderOf(place, file) : `${folderOf(place, file)}/${file}`;
/**
 * A path as it was written, led to the place that counts, whichever of the two it names. Every other path stays as it is.
 * It is written from `~/` on, or whole when the home of this account is said.
 */
function pathIn(place       , written        , home                = null)         {
  if (place !== 'old' && place !== 'new') return written;
  const isWhole = home !== null && written.startsWith(`${home}/`);
  const short = isWhole ? `~${written.slice(home.length)}` : written;
  const from = [OLD, CONFIG, DATA].find((folder) => short === folder || short.startsWith(`${folder}/`));
  if (from === undefined) return written;
  const rest = short.slice(from.length + 1);
  const file = rest.split('/')[0] ?? '';
  const folder = from === CONFIG && rest === '' && place === 'new' ? CONFIG : folderOf(place, file);
  const led = rest === '' ? folder : `${folder}/${rest}`;
  return isWhole ? `${home}${led.slice(1)}` : led;
}
return { SETTINGS, HOMES, isMadeByTheKey, placeOf, folderOf, namedIn, pathIn };
})();
partsOfThisVersion['src/asking/acts/set-up.ts'] = await (async () => {
const { ALONE: ALONE, isAddress: isAddress, isAlone: isAlone, isNetwork: isNetwork } = partsOfThisVersion['src/shared/domain/spelled.ts'];
const { namedIn: namedIn } = partsOfThisVersion['src/shared/domain/place.ts'];
const { COMPUTER: COMPUTER, readComputer: readComputer, writeComputer: writeComputer } = partsOfThisVersion['src/asking/forms/computer.ts'];
/** What somebody types who sets this computer up. Without a word of its own the desk has the first part of the address as its name, and the rest is the `network`. One for this computer alone is called as the computer is. */
/** `already`: the file said it before. */
/** The file with the key of a computer that is set up here. */
const KEY_FILE = namedIn('old', 'key');
/** What `computer.json` would say, or the field that cannot be so. */
function wouldSay({ address, name, area, called, network: typed }        , keyFile        )                                                                                  {
  if (!isAddress(address)) return { is: 'odd', field: 'server.address' };
  const [first = '', ...rest] = isAlone(address) ? [name, ALONE] : new URL(address).hostname.split('.');
  const network = typed ?? rest.join('.');
  const isIn = isAlone(address) ? network === ALONE : isNetwork(network) && network.includes('.') && new URL(address).hostname.endsWith(`.${network}`);
  if (!isIn) return { is: 'odd', field: 'network' };
  const text = writeComputer({ server: { address, keyFile }, name, desk: called ?? first, area });
  const read = readComputer(text);
  return read.ok ? { is: 'fits', text, computer: read.value } : { is: 'odd', field: read.field ?? '' };
}
/** Whether `setUp` would take this. It writes nothing. */
async function maySetUp(settings                        , wanted        , place       )                                                                      {
  const says = wouldSay(wanted, namedIn(place, 'key'));
  if (says.is === 'odd') return says.is;
  const lies = await settings.get(COMPUTER);
  if (lies === 'could not ask') return lies;
  if (lies === 'nothing there') return 'free';
  /** A file that was written before the move names the key at the old place, and says the same all the same. */
  const same = (['old', 'new']         ).map((one) => wouldSay(wanted, namedIn(one, 'key')));
  return same.some((one) => one.is === 'fits' && one.text === lies.text) ? 'set' : 'there already';
}
/** The computer as its file has it, when that says all that the line can say. What stands there besides is not compared. */
async function saysAlready(settings                        , typed          )                           {
  const lies = await settings.get(COMPUTER);
  const read = typeof lies === 'string' ? null : readComputer(lies.text);
  if (!read?.ok) return null;
  const { server, name, area, desk } = read.value;
  return server?.address === typed.server?.address && name === typed.name && area === typed.area && desk === typed.desk ? read.value : null;
}
/** Writes `computer.json` where there is none. What somebody wrote before stays, for keys and answers may hang on it. The same typed again changes nothing. */
async function setUp(settings                                , wanted        , place       )                 {
  const [says, may] = [wouldSay(wanted, namedIn(place, 'key')), await maySetUp(settings, wanted, place)];
  if (says.is === 'odd') return says;
  if (may === 'could not ask') return { is: may };
  if (may === 'there already') { const there = await saysAlready(settings, says.computer); return there ? { is: 'set', computer: there, already: true } : { is: may }; }
  if (may === 'set') return { is: 'set', computer: says.computer, already: true };
  const put = await settings.put(COMPUTER, says.text);
  return put === 'written' ? { is: 'set', computer: says.computer, already: false } : { is: put };
}
return { KEY_FILE, maySetUp, setUp };
})();
partsOfThisVersion['src/shared/both/answers.js'] = await (async () => {
/** What can be picked at a text to agree to and at steps. It is the same at each of them, so no question carries it. */
const [CONSENT, STEPS] = [[{ code: 'approve' }, { code: 'drop' }], [{ code: 'done' }]];
/** An answer to one of these can be taken back once its question says so, and may come from everybody who answers there. A kind that this program does not know counts as the strictest. */
const isLight = (kind) => kind === 'decision' || kind === 'steps';
/** Whether what it answers cannot be undone. Only an exact `false` says that it can be undone. */
const isFinal = ({ kind, shown }) => !(isLight(kind) && shown.permanent === false);
/** Whether this person may answer it. A question that names nobody is for everybody who answers there; a text to agree to that names nobody, or does not say so, can be signed by nobody. */
const isFor = ({ kind, for: whose }, person) => typeof person === 'string' && (whose === person || (whose === null && isLight(kind)));
/** Nobody can sign it. */
const isForNobody = ({ kind, for: whose }) => whose === null && !isLight(kind);
/** Whether they have put it off themselves. */
const isPutOff = ({ now: { later = null } }) => later !== null && later.person === null;
/** Whether it waits for this person now: it names them, or nobody. By this the page counts and the number on the icon. */
const waitsFor = (question, person) => (question.for === person || question.for === null) && !isPutOff(question);
/** The answers of a question in their order, counted from 1 in what is signed. */
const answersOf = ({ kind, shown }) => kind === 'consent' ? CONSENT : kind === 'steps' ? STEPS : shown.options;
/** The word for an answer that is the same at each of its kind, or null. */
const codeOf = (question, pick) => pick === null ? null : answersOf(question)[pick - 1]?.code ?? null;
return { isFinal, isFor, isForNobody, isPutOff, waitsFor, answersOf, codeOf };
})();
partsOfThisVersion['src/shared/both/text.js'] = await (async () => {
const { codeOf: codeOf } = partsOfThisVersion['src/shared/both/answers.js'];
/** The exact texts of which sums and prints are made, so that two programs make the same bytes. `docs/signed-answer.md` holds the form of an answer. */
const refused = (why) => { throw new RangeError(`cannot be signed: ${why}`); };
/** One spelling for each value (RFC 8785, cut down to what is signed here), so that two programs make the same bytes of it. */
function canonical(value) {
  if (value === null || typeof value === 'boolean') return String(value);
  if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 && !Object.is(value, -0) ? String(value) : refused(value);
  if (typeof value === 'string') return value.isWellFormed() ? JSON.stringify(value) : refused('a broken letter');
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (typeof value !== 'object') return refused(typeof value);
  return `{${Object.keys(value).sort().map((name) => `${canonical(name)}:${canonical(value[name])}`).join(',')}}`;
}
/** Whole seconds in UTC. */
const momentOf = (ms) => `${new Date(ms).toISOString().slice(0, 19)}Z`;
const orNull = (text) => (text === undefined || text === '' ? null : text);
const fileOf = ({ sha256, bytes, type, name, says }) => ({ sha256, bytes, type: type || 'application/octet-stream', name, says: orNull(says) });
/** An answer, by the print of what stood on the screen. `area` is null only in what a person hands to the desk itself. `agreed` is the sum of all that goes out once a consent is given, and null with every other answer. */
const answerText = ({ desk, area, item, kind, print, pick, agreed, words, files, person, key, at }) => ({ form: 'front-desk says 1', desk, area: area ?? null, item, kind, print, pick: pick ?? null, agreed: agreed ?? null, words: orNull(words), files: files.map(fileOf), person, key, at });
/** All that goes out once a consent is given: `files` holds the sums of those that leave with the text. Its SHA-256 is the `agreed` of that answer. */
const sentText = ({ text, place, to, files }) => canonical({ form: 'front-desk sends 1', text, place, to, files: [...files].sort() });
/** All that this pick lets go out, as `sentText` spells it, or null when it lets nothing go. */
function agreesTo(question, pick) {
  const { agree, files } = question.shown;
  return codeOf(question, pick) === 'approve' && agree ? sentText({ ...agree, files: files.filter(({ goes_out }) => goes_out === true).map(({ sha256 }) => sha256) }) : null;
}
/** A computer signs what it asks for. This is no person's word. */
const readingText = ({ device, door, body, at }) => canonical({ form: 'front-desk reads 1', device, door, body, at });
/** What the print of a question covers: whatever a person is shown of it, and where it belongs. */
const printText = ({ desk, area, item, project, kind, since, shown }) => canonical([desk, area, item, project, kind, since, shown]);
/** The print, by the SHA-256 of that text in hex. */
const printOf = (sum) => `1:${sum}`;
return { canonical, momentOf, answerText, sentText, agreesTo, readingText, printText, printOf };
})();
partsOfThisVersion['src/shared/domain/moment.ts'] = await (async () => {
/** A moment is a text such as 2031-03-10T09:00:00.000Z, always in UTC, so two of them compare as texts. */
const [SECOND, MINUTE, HOUR, DAY] = [1000, 60_000, 3_600_000, 86_400_000];
const BEGINNING = '1970-01-01T00:00:00.000Z';
const later = (moment        , ms        ) => new Date(Date.parse(moment) + ms).toISOString();
const between = (from        , to        ) => Date.parse(to) - Date.parse(from);
const earliest = (one        , other        ) => (one < other ? one : other);
const latest = (one        , other        ) => (one > other ? one : other);
/** What a person signs has whole seconds: 2031-03-10T09:00:00Z. */
const isSecond = (text         )                 => typeof text === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(text) && isMoment(text.replace('Z', '.000Z'));
const isMoment = (text         )                 => typeof text === 'string' && !Number.isNaN(Date.parse(text)) && later(text, 0) === text;
return { BEGINNING, later, between, earliest, latest, isSecond, isMoment, SECOND, MINUTE, HOUR, DAY };
})();
partsOfThisVersion['src/shared/domain/sum.ts'] = await (async () => {
const { createHash: createHash } = await import('node:crypto');
/** The same over what comes one piece after the other. */
function summing() { const all = createHash('sha256'); return { add(one            ) { all.update(one); }, whole: () => all.digest('hex') }; }
/** SHA-256 in hex, over one piece or over many in their order. */
const sumOf = (...parts                                  ) => parts.reduce                               ((all, one) => all.update(one), createHash('sha256')).digest('hex');
return { summing, sumOf };
})();
partsOfThisVersion['src/shared/both/address.js'] = await (async () => {
/** The one way from a text that an agent wrote to an address that opens. */
/** An address outside the page, as a browser spells it, or nothing. Whoever is named before an `@` is not the one who answers there, so such an address does not open. */
function outside(text) {
  if (typeof text !== 'string' || !URL.canParse(text)) return null;
  const { protocol, username, password, href } = new URL(text);
  return protocol === 'https:' && username === '' && password === '' ? href : null;
}
/** Where a file lies, by its sum. */
const fileOf = ({ sha256 }) => typeof sha256 === 'string' && /^[\da-f]{64}$/.test(sha256) ? `/files/${sha256}` : null;
return { outside, fileOf };
})();
partsOfThisVersion['src/shared/domain/closed.ts'] = await (async () => {
const { outside: outside } = partsOfThisVersion['src/shared/both/address.js'];
const { isSecond: isSecond, isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { isAddress: isAddress } = partsOfThisVersion['src/shared/domain/spelled.ts'];
/** Where something does not fit, and why, so that whoever wrote it can mend that place. */
/** A closed form: whatever it does not name is refused, and every text and list has its largest size. */
const inside = (at        , name                 ) => typeof name === 'number' ? `${at}[${name}]` : at === '' ? name : `${at}.${name}`;
const kind =    (fits                           )          => (one, at = '') => fits(one) ? null : { at, why: 'kind' };
const sized = (size        , at        , most        , least        )               => size < least ? { at, why: 'short' } : size > most ? { at, why: 'long' } : null;
/** Half a letter can be neither signed nor written down. A text of nothing but spaces says nothing. */
const text = (most        )               => (one, at = '') =>
  typeof one !== 'string' || !one.isWellFormed() ? { at, why: 'kind' } : one.trim() === '' ? { at, why: 'short' } : sized(one.length, at, most, 1);
const whole = (least        , most = Number.MAX_SAFE_INTEGER)               => kind((one) => Number.isSafeInteger(one) && Number(one) >= least && Number(one) <= most);
const yesOrNo                = kind((one) => typeof one === 'boolean');
const only =                                            (...ones              )          => kind((one) => ones.some((is) => is === one));
const spelled = (how        )               => kind((one) => typeof one === 'string' && how.test(one));
const sum = spelled(/^[\da-f]{64}$/);
const moment               = kind(isMoment);
const second               = kind(isSecond);
const address               = (one, at = '') => outside(one) === null ? { at, why: 'kind' } : sized(String(one).length, at, 2000, 1);
/** The address of a page of Front Desk, which on a computer alone has no certificate. */
const pageAddress               = kind(isAddress);
const orNull =    (form         )                 => (one, at = '') => one === null ? null : form(one, at);
const list =    (form         , most        , least = 0)                     => (one, at = '') => {
  if (!Array.isArray(one)) return { at, why: 'kind' };
  const size = sized(one.length, at, most, least);
  if (size) return size;
  for (const [n, each] of one.entries()) { const wrong = form(each, inside(at, n)); if (wrong) return wrong; }
  return null;
};
/** `may`: what only a desk says that went back to a copy. Such a field is not there at all when there is nothing to say, never `null`, so every other desk sends what it always sent. */
const closed =                                                    (shape   , may    )                             => (one, at = '') => {
  if (typeof one !== 'object' || one === null || Array.isArray(one)) return { at, why: 'kind' };
  const has = new Map(Object.entries(one));
  for (const [name, form] of Object.entries(shape)) {
    const wrong               = has.has(name) ? form(has.get(name), inside(at, name)) : { at: inside(at, name), why: 'missing' };
    if (wrong) return wrong;
  }
  for (const [name, form] of Object.entries(may ?? {})) {
    const wrong               = has.has(name) ? form(has.get(name), inside(at, name)) : null;
    if (wrong) return wrong;
  }
  const other = [...has.keys()].find((name) => !Object.hasOwn(shape, name) && !Object.hasOwn(may ?? {}, name));
  return other === undefined ? null : { at: inside(at, other.slice(0, 60)), why: 'unknown' };
};
/** What the fields say together, once each of them fits. `holds` names the field that does not. */
const also =    (form         , holds                           )          => (one, at = '') => {
  const wrong = form(one, at);
  if (wrong) return wrong;
  const field = holds(one     );
  return field === null ? null : { at: inside(at, field), why: 'kind' };
};
/** One of several forms, by the word that stands in the field `by`. */
const either =                                                          (by        , forms   )                       => (one, at = '') => {
  const said = typeof one === 'object' && one !== null ? new Map(Object.entries(one)).get(by) : undefined;
  const form = Object.entries(forms).find(([name]) => name === said)?.[1];
  return form ? form(one, at) : { at: inside(at, by), why: said === undefined ? 'missing' : 'unknown' };
};
return { text, whole, yesOrNo, only, spelled, sum, moment, second, address, pageAddress, orNull, list, closed, also, either };
})();
partsOfThisVersion['src/asking/forms/went-back.ts'] = await (async () => {
const { also: also, closed: closed, list: list, moment: moment, only: only, orNull: orNull, text: text } = partsOfThisVersion['src/shared/domain/closed.ts'];
/** `went-back.json` beside `computer.json`: that the desk of this name went back to a copy, as this computer heard it. No desk of that name that says less is believed here from then on. */
const FORM = 1;
const WENT_BACK_FILE = 'went-back.json';
/** `told`: the threads that have heard what this return took from them. Null stands for what was asked outside every thread. */
const WHOLE = also(closed({ form: only(FORM), desk: text(120), at: moment, copy: moment, told: list(orNull(text(200)), 100_000) }), ({ at, copy }) => at < copy ? 'at' : null);
const writeWentBack = ({ desk, at, copy, told }           ) => `${JSON.stringify({ form: FORM, desk, at, copy, told }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
function readWentBack(written        )                   {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (WHOLE(said) !== null) return null;
  const { form: _, ...one } = said                                ;
  return one;
}
return { FORM, WENT_BACK_FILE, writeWentBack, readWentBack };
})();
partsOfThisVersion['src/asking/acts/believe.ts'] = await (async () => {
const { readWentBack: readWentBack, WENT_BACK_FILE: WENT_BACK_FILE, writeWentBack: writeWentBack } = partsOfThisVersion['src/asking/forms/went-back.ts'];
/** `old-desk`: what answers there knows nothing of the return that this computer has heard of, or only of an earlier one. `closed-return`: nobody can read or write here what was heard of it. */
/** What this computer has heard of a return of its desk, or null. A file about a desk of another name says nothing about this one. */
async function heardBack(settings                        , desk        )                                              {
  const lies = await settings.get(WENT_BACK_FILE);
  if (typeof lies === 'string') return lies === 'nothing there' ? null : lies;
  const read = readWentBack(lies.text);
  return read === null ? 'could not ask' : read.desk === desk ? read : null;
}
/**
 * Whether the desk that says this of its last return is the one whose word counts here. A return is written down before anything is done with the reply that told of it.
 * Without the name of its desk this computer takes no answer for signed anyhow.
 */
async function believed(settings          , desk               , said                 )                             {
  if (desk === null) return null;
  const known = await heardBack(settings, desk);
  if (known === 'could not ask') return { is: 'closed-return' };
  if (known !== null && (said === null || said.at < known.at)) return { is: 'old-desk', went: { at: known.at, copy: known.copy } };
  if (said === null || said.at === known?.at) return null;
  return await settings.put(WENT_BACK_FILE, writeWentBack({ desk, at: said.at, copy: said.copy, told: [] })) === 'written' ? null : { is: 'closed-return' };
}
/** Writes down that these threads have heard what this return took from them. It is read once more, for a command may have heard of a later one meanwhile. */
async function notesTold(settings          , desk        , at        , threads                            )                                        {
  const known = await heardBack(settings, desk);
  if (known === null || known === 'could not ask' || known.at !== at) return 'not remembered';
  return await settings.put(WENT_BACK_FILE, writeWentBack({ ...known, told: [...new Set([...known.told, ...threads])] })) === 'written' ? 'written' : 'not remembered';
}
return { heardBack, believed, notesTold };
})();
partsOfThisVersion['src/asking/acts/reach.ts'] = await (async () => {
const { readingText: readingText } = partsOfThisVersion['src/shared/both/text.js'];
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { believed: believed } = partsOfThisVersion['src/asking/acts/believe.ts'];
const { whereTo: whereTo } = partsOfThisVersion['src/asking/acts/where.ts'];
/** The clocks of a desk and of a computer may stand so many minutes apart before the desk takes nothing more from there. */
const APART_MOST = 5;
/** `apart`: so many minutes lie between the two clocks. */
/** What a call came to that never got an answer of the desk. `unknown`: nobody knows whether it arrived. */
/** `computer` and `passedOver` are as the file has them. */
/** Whether a question can leave this computer now, and what is in its way. */
async function look({ clock, settings, keyIn, deskAt }        , isOnce         )                {
  const where = await whereTo(settings);
  if (where.is !== 'desk') return { where, key: null, desk: null };
  const { address, keyFile } = where.computer.server;
  const [key, health] = await Promise.all([keyIn(keyFile).open(), deskAt(address).health(isOnce)]);
  return { where, key, desk: typeof health === 'string' ? { answers: false, why: health } : { answers: true, apart: Math.floor(Math.abs(between(health.at, clock.now())) / MINUTE) } };
}
/** The way to the desk, or what is in its way. The desk is asked first whether it is up, so a call to a silent one never leaves. */
async function reach(around        , { once: isOnce = false }                                                                                       = {})                                           {
  const { where, key, desk } = await look(around, isOnce);
  if (where.is !== 'desk' || key === null || typeof key === 'string' || desk?.answers !== true || desk.apart > APART_MOST) return { not: { where, key, desk } };
  const line = around.deskAt(where.computer.server.address);
  async function once(door        , body            , about                    ) {
    const [device, at] = [(key           ).public, around.clock.now()];
    const signature = await (key           ).vouch(readingText({ device, door, body: sumOf(body), at }));
    return line.send(door, { headers: { 'front-desk-device': device, 'front-desk-at': at, 'front-desk-signature': signature, 'front-desk-does': 'reopens', ...!about ? {} : { 'front-desk-thread': about } }, body });
  }
  return { to: { computer: where.computer, passedOver: where.passedOver, apart: desk.apart, key, believes: (said) => believed(around.settings, where.computer.desk, said), async send(door, body, about) {
    /** A call has a name that counts once, so one that got lost may go again. */
    const first = await once(door, body, about);
    const came = first === 'could not ask' ? await once(door, body, about) : first;
    return came === 'could not ask' || came.status >= 500 ? 'unknown' : came.status === 200 ? came.bytes : 'stranger';
  } } };
}
return { reach };
})();
partsOfThisVersion['src/shared/domain/result.ts'] = await (async () => {
/** `hours`: what a text whose hour cannot be right is dated after next: the hour of the desk, and that of another answer which stands in the way. */
const refuse = (refused        )          => ({ ok: false, refused });
const done =    (value   )            => ({ ok: true, value });
return { refuse, done };
})();
partsOfThisVersion['src/shared/acts/open-book.ts'] = await (async () => {
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
/** What a journal says, read once and then kept beside it. A line changes the book only when it is on the disk. */
async function openBook            (journal         , { empty, after, write, read, start = (book) => book }                  )                                    {
  async function whole()                        {
    const lines = await journal.lines();
    if (lines === 'could not ask') return refuse('cannot-read');
    let book = empty;
    for (const [at, text] of (lines === 'nothing there' ? [] : lines).entries()) {
      const line = read(text);
      if (!line.ok) return refuse(`${line.refused}:${at + 1}`);
      book = after(book, line.value);
    }
    return done(book);
  }
  const first = await whole();
  if (!first.ok) return first;
  let book = start(first.value);
  /** After a failure nobody knows whether the line is there, so the journal is read anew before the next one. */
  let sure = true;
  /** Whoever asked hears that their step failed. It holds up nobody behind them. */
  let last                   = Promise.resolve();
  async function inOrder(how                                         )                        {
    if (!sure) {
      const again = await whole();
      if (!again.ok) return again;
      [book, sure] = [again.value, true];
    }
    const lines = how(book);
    if (!lines.ok) return lines;
    for (const line of lines.value) {
      sure = false;
      const came = await journal.add(write(line));
      sure = came === 'written' || came === 'no room';
      if (came !== 'written') return refuse(came === 'no room' ? 'no-room' : 'no-disk');
      book = after(book, line);
    }
    return done(null);
  }
  async function shorter(how                                  )                        {
    const lines = await journal.lines();
    if (typeof lines === 'string') return refuse('cannot-read');
    const now = lines.map((text) => { const line = read(text); return line.ok ? write(how(line.value, book)) : text; });
    if (now.every((text, at) => text === lines[at])) return done(null);
    const came = await journal.keep(now);
    sure = came !== 'could not ask';
    return came === 'written' ? done(null) : refuse(came === 'no room' ? 'no-room' : 'no-disk');
  }
  const inTurn = (step                             )                        => { const mine = last.then(step, step); last = mine; return mine; };
  const decide                             = (how) => inTurn(() => inOrder(how));
  return done({ get book() { return book; }, add: (...lines) => decide(() => done(lines)), decide, shorten: (how) => inTurn(() => shorter(how)) });
}
return { openBook };
})();
partsOfThisVersion['src/shared/domain/letter.ts'] = await (async () => {
const { later: later, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/**
 * How far something has come that has to stand in a thread once. `begun` is written down before anybody writes into the thread,
 * so whoever finds it later looks there first. `by` is the program on that computer that has it, and nobody else may write it. `lost` says since when nobody finds a thread for it, `read` when its agent began on it,
 * and `doubt` why the computer that carries it does not call it signed.
 * `taken-back`: its person took it back before anybody began. `moved`: its thread is on another computer now, which `on` and `thread` name, so it waits like one without a thread.
 */
const BECAME = ['begun', 'ended', 'read', 'no-thread', 'released', 'taken-back', 'moved']         ;
/** No thread is open for it. */
const NOWHERE = 'no-thread'                                  ;
const posted = (at        )       => ({ state: 'waits', at, on: null, by: null, thread: null, lost: null, read: null, doubt: null });
/** What says that a computer lets go of a letter that it began, so that it is written after all. */
const letGo = (at        , on               )         => ({ became: 'released', at, on, by: null, thread: null, doubt: null });
/** Who has it, when somebody else than this one began to write it. */
const holderOf = ({ state, at, on, by, thread }      , who                           ) =>
  state !== 'begun' || on === null || by === null || (on === who.on && by === who.by) ? null : { on, by, since: at, thread };
/** So long after a computer began to write it into the thread somebody hears that nothing has come of it. */
const UNHEARD_MS = MINUTE;
/** Nobody can tell whether it stands in the thread, until that computer has looked there. */
const isUnheard = ({ state, at }      , now        ) => state === 'begun' && later(at, UNHEARD_MS) <= now;
/** Where one stands that has not arrived, as its computer hears of it. */
const wayOf = ({ state, at, on, by, thread }      ) => ({ state: state === 'begun' ? 'begun' : 'waits', at, on, by, thread }         );
/** Why a letter that nobody can write lies here, and since when. */
const unwritten = ({ lost }      ) => lost === null ? null : { why: 'no-thread', since: lost }         ;
/** Whether it waits because its thread is on another computer. `on` and `thread` then say where. */
const isMoved = ({ lost, on, by }      ) => lost !== null && on !== null && by === null;
/** The next step, or the same one when this says nothing new: what comes late or twice takes nothing back. */
function moved(post      , { became, at, on, by, thread, doubt }        )       {
  const { state } = post;
  switch (became) {
    case 'begun': return state === 'waits' ? { ...post, state: 'begun', at, on, by, thread, lost: null, doubt } : post;
    case 'ended': return state === 'begun' ? { ...post, state: 'ended', at, on, by, thread: thread ?? post.thread } : post;
    case 'read': return state === 'ended' && post.read === null ? { ...post, read: at } : post;
    case 'no-thread': return (state === 'waits' || state === 'begun') && post.lost === null ? { ...post, state: 'waits', lost: at } : post;
    case 'released': return state === 'begun' ? { ...post, state: 'waits', at, on: null, by: null, thread: null } : post;
    case 'taken-back': return state === 'waits' ? { ...post, state: 'taken-back', at } : post;
    case 'moved': return (state === 'waits' || state === 'begun') && !(isMoved(post) && post.on === on && post.thread?.id === thread?.id) ? { ...post, state: 'waits', at, on, by: null, thread, lost: at } : post;
  }
}
return { BECAME, NOWHERE, posted, letGo, holderOf, isUnheard, wayOf, unwritten, isMoved, moved };
})();
partsOfThisVersion['src/shared/domain/once.ts'] = await (async () => {
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
/** What each call that changed something was, by the name that its computer gave it, with what it was answered. */
/** A call by its computer, its name there and the sum of all that it says. */
const nameOf = ({ on, id }                         ) => JSON.stringify([on, id]);
/** The answer that this very call got before, or null when it is new. The same name for something else is refused. */
function before       (calls              , once      )                                  {
  const one = calls.get(nameOf(once));
  return one === undefined ? done(null) : one.sum === once.sum ? done({ gives: one.gives }) : refuse('other-call');
}
const answered =        (calls              , once      , gives       )               => new Map(calls).set(nameOf(once), { sum: once.sum, gives });
return { before, answered };
})();
partsOfThisVersion['src/shared/domain/went-back.ts'] = await (async () => {
const { also: also, closed: closed, moment: moment } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** A desk that went back to a copy: when it did, and when that copy was begun. It is known by both from then on. */
const WENT_BACK                 = also(closed({ at: moment, copy: moment }), ({ at, copy }) => at < copy ? 'at' : null);
/** The line that says it, last of what was copied. `last`: the highest number of a question that the copy held, in any area. */
/** What moves the numbers: whole minutes from the copy to the return. */
const minutesOf = ({ at, copy }          )         => Math.floor(between(copy, at) / MINUTE);
/** So much higher the numbers go on after a return, beside its minutes: those of the questions, and those of the letters to each question of the copy. */
const [QUESTIONS_ON, LETTERS_ON] = [1000, 100];
/** Whether a question was in the copy: by its number alone, for no clock says it surely. */
const isInCopy = (back                     , item                 )          => back !== null && Number(item) <= back.last;
/** The word of it on the wire, and nothing at all from a desk that never went back. */
const saysOf = (back                     )                           => back === null ? {} : { went_back: { at: back.at, copy: back.copy } };
return { WENT_BACK, minutesOf, isInCopy, saysOf, QUESTIONS_ON, LETTERS_ON };
})();
partsOfThisVersion['src/people/domain/copy.ts'] = await (async () => {
const { between: between, HOUR: HOUR, later: later, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** The copy is made at the first run of a day. Between that of one day just after midnight and that of the next just before it lie almost 48 hours, and 49 when the clocks go back. One that is older missed its day. */
const OLD_MS = 50 * HOUR;
/** Two computers never have quite the same time. */
const APART_MS = 5 * MINUTE;
/** `none`: nobody has told the desk of any, which is no fault. `unknown`: nobody knows whether it holds. */
/** `said`: null for a text that nobody can read. */
function copyOf(said                                                   , now        )       {
  if (said === 'nothing there') return { is: 'none' };
  if (said === 'could not ask' || said === null) return { is: 'unknown', why: said === null ? 'damaged' : 'closed' };
  const { tried, held, copied, where } = said;
  if (tried > later(now, APART_MS)) return { is: 'unknown', why: 'ahead' };
  return { is: held === false || copied === null ? 'failed' : between(copied, now) > OLD_MS ? 'old' : 'holds', tried, copied, where };
}
return { OLD_MS, copyOf };
})();
partsOfThisVersion['src/people/forms/beside.ts'] = await (async () => {
const { closed: closed, only: only, orNull: orNull, spelled: spelled, whole: whole } = partsOfThisVersion['src/shared/domain/closed.ts'];
/** `beside.json` beside `computer.json`: the desk that stands on this computer, as its service says. The command reads no settings of a desk, so it hears here where the folder is. */
const FORM = 1;
const BESIDE = 'beside.json';
/** `added`: what a version before said of a key that stood in the settings and not yet at the desk. It is always null now, and the form keeps the field. */
/** All of it goes into the terminal of an agent, so none of it may hold a mark that steers one. */
const [PATH, NAME] = [spelled(/^[^\p{C}]{1,4096}$/u), spelled(/^[^\p{C}]{1,200}$/u)];
const WHOLE = closed({ form: only(FORM), desk: PATH, added: orNull(closed({ person: NAME, key: NAME, line: whole(1) })) });
const besideOf = (desk        )         => ({ desk, added: null });
const writeBeside = ({ desk, added }        ) => `${JSON.stringify({ form: FORM, desk, added }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
function readBeside(written        )                {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said           : null;
}
return { FORM, BESIDE, besideOf, writeBeside, readBeside };
})();
partsOfThisVersion['src/people/forms/copied.ts'] = await (async () => {
const { also: also, closed: closed, moment: moment, only: only, orNull: orNull, spelled: spelled, yesOrNo: yesOrNo } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { latest: latest } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { FOLDER_THERE: FOLDER_THERE } = partsOfThisVersion['src/shared/domain/spelled.ts'];
/** `copied.json` in the folder of the desk: what came of its last copy, as the program says that makes it. Its form is written down for that program in architecture 9. */
const FORM = 1;
const COPIED = 'copied.json';
/** `tried`: when the last try ended. `held`: whether that copy was opened and found whole. `copied`: when the last one that held was begun, or null when none ever did. `where`: where it lies. */
const LARGEST = 4096;
const WHOLE = also(closed({ form: only(FORM), tried: moment, held: yesOrNo, copied: orNull(moment), where: spelled(FOLDER_THERE) }), ({ tried, held, copied }) => (copied === null ? held : copied > tried) ? 'copied' : null);
/** What the computer `there` says of its last try, as `copied.json`. A name may hold a space, and a place none, so that is a line there. An hour before the copy itself was never right, and the later of the two stands. */
function copiedBy(there        , { tried, held, copied, where }        )         {
  const name = there.replace(/[^\p{L}\p{N}._-]/gu, '-').replace(/^[._-]+/, '');
  return `${JSON.stringify({ form: FORM, tried: copied === null ? tried : latest(tried, copied), held, copied, where: `${name === '' ? 'other' : name}:${where}` }, null, 2)}\n`;
}
/** Null for a text that says nothing this version can read. */
function readCopied(written        )                {
  if (written.length > LARGEST) return null;
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said           : null;
}
return { FORM, COPIED, copiedBy, readCopied };
})();
partsOfThisVersion['src/shared/domain/fits.ts'] = await (async () => {
/** Whether something that was read has the form that this version writes. */
const isText       = (one) => typeof one === 'string';
const isYesOrNo       = (one) => typeof one === 'boolean';
const isWhole       = (one) => Number.isSafeInteger(one);
const oneOf = (...names                   )       => (one) => names.some((name) => name === one);
const orNull = (fits      )       => (one) => one === null || fits(one);
const listOf = (fits      )       => (one) => Array.isArray(one) && one.every(fits);
const isObject = (one         )                                 => typeof one === 'object' && one !== null && !Array.isArray(one);
const isOf = (fields        )       => (one) => isObject(one) && Object.entries(fields).every(([name, fits]) => fits(one[name]));
const anObject       = isObject;
return { isText, isYesOrNo, isWhole, oneOf, orNull, listOf, isOf, anObject };
})();
partsOfThisVersion['src/shared/domain/line-of.ts'] = await (async () => {
const TOKENS = /"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g;
/** On which line of a text of JSON something stands, by the names and places that lead there. When it is not there: whatever would hold it. Of a name that stands there twice the last one counts, as it does for whoever reads the text. */
function lineOf(text        , path                              )         {
  /** What is open at this moment, each with the name or the place that is read in it. */
  const open                                                  = [];
  let found = 0;
  const looks = (index        ) => { if (open.length <= path.length && open.every(({ at }, n) => at === path[n])) found = index; };
  for (const { 0: token, index } of text.matchAll(TOKENS)) {
    const last = open.at(-1);
    if (token === '}' || token === ']') open.pop();
    else if (token === ',') { if (last) last.at = last.list ? Number(last.at) + 1 : null; }
    else if (token !== ':') {
      if (last && last.list === false && last.at === null) { last.at = JSON.parse(token); looks(index); continue; }
      if (last?.list) looks(index);
      if (token === '{' || token === '[') open.push({ list: token === '[', at: token === '[' ? 0 : null });
    }
  }
  return text.slice(0, found).split('\n').length;
}
return { lineOf };
})();
partsOfThisVersion['src/people/domain/opens.ts'] = await (async () => {
/** For whom the page opens. `noPageFor` is null where the settings hold no such list, and `areas` says how many areas the desk has. */
/** The head of a call: `forwarded` is the whole of X-Forwarded-For. */
const FOUR = /^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}$/;
const four = (text        ) => FOUR.test(text) && text.split('.').every((one) => Number(one) <= 255) ? text : null;
/** One spelling for each address of the other form, and an address of four numbers inside it counts as that one. */
function six(text        )                {
  if (!/^[\da-f.]*:[\da-f.:]*$/i.test(text)) return null;
  /** A host that is no address is not taken, and the one before it stays. */
  const url = new URL('http://example.com');
  url.hostname = `[${text}]`;
  if (!url.hostname.startsWith('[')) return null;
  const its = url.hostname.slice(1, -1);
  const mapped = /^::ffff:([\da-f]{1,4}):([\da-f]{1,4})$/.exec(its);
  return mapped ? mapped.slice(1).flatMap((half) => { const both = parseInt(half, 16); return [both >> 8, both & 255]; }).join('.') : its;
}
/** The address of a device, or null for what is none. The desk's own computer in itself is none either, for then a second program in front has hidden the device. */
function addressOf(text        )                {
  const address = four(text) ?? six(text);
  return address === null || address === '::1' || four(address)?.startsWith('127.') ? null : address;
}
/** The program in front writes the last entry; every other one came from the device. */
const deviceOf = (forwarded               ) => addressOf(forwarded?.split(',').at(-1)?.trim() ?? '');
function opens({ address, noPageFor, areas }      , { method, forwarded, origin }      )        {
  const from = deviceOf(forwarded);
  if (noPageFor === null && areas > 1) return 'no-list';
  if (noPageFor !== null && noPageFor.length > 0 && from === null) return 'no-address';
  if (from !== null && noPageFor?.includes(from)) return 'refused';
  return method === 'GET' || method === 'HEAD' || origin === address ? 'open' : 'refused';
}
return { addressOf, deviceOf, opens };
})();
partsOfThisVersion['src/people/forms/desk.ts'] = await (async () => {
const { isText: isText, listOf: listOf } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { lineOf: lineOf } = partsOfThisVersion['src/shared/domain/line-of.ts'];
const { isSecond: isSecond } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { isAddress: isAddress, isAlone: isAlone, isName: isName } = partsOfThisVersion['src/shared/domain/spelled.ts'];
const { addressOf: addressOf } = partsOfThisVersion['src/people/domain/opens.ts'];
/** The settings of a desk: what is kept apart there, which computers may ask and what each may do beside that, and whose page it is. Whoever installs the desk writes the file, by hand or the first time with `front-desk setup`. The desk only reads it. */
const FORM = 1;
const DESK = 'desk.json';
const isObject = (one         )              => typeof one === 'object' && one !== null && !Array.isArray(one);
const isWholeFrom = (least        , most        ) => (one         ) => Number.isSafeInteger(one) && Number(one) >= least && Number(one) <= most;
const NAME        = { why: 'no-name', fits: isName(60) };
const LIST        = { why: 'no-list', fits: Array.isArray };
const OBJECT        = { why: 'no-object', fits: (one) => one === null || isObject(one) };
const needed = (field       )        => ({ ...field, needed: true });
/** The public half of the key of a computer, a point on its curve as `front-desk status` prints it. */
const isPoint = (one         ) => typeof one === 'string' && /^B[\w-]{86}$/.test(one);
/** What served only the move of a desk that is over. Every other field that nobody knows closes. */
const PASSED_OVER = ['moves', 'answers_from']         ;
/** What a version before asked for, and 0.1.8 asks for again after the way back. Nothing here reads it. */
const OF_BEFORE        = { why: 'unknown-field', fits: () => true };
const FIELDS                                  = {
  form: { why: 'unknown-form', fits: (one) => one === FORM, needed: true },
  desk: { why: 'no-name', fits: isName(120), needed: true }, address: { why: 'no-address', fits: isAddress, needed: true }, network: OF_BEFORE, port: { why: 'no-port', fits: isWholeFrom(1, 65_535), needed: true },
  areas: needed(LIST), computers: needed(LIST), people: needed(LIST), confirms: LIST, answers: LIST, alarms: LIST, first_keys: LIST, copies: NAME, engine_room: OBJECT, no_page_for: { why: 'no-list', fits: listOf(isText) },
  ...Object.fromEntries(PASSED_OVER.map((name) => [name, { why: 'unknown-field', fits: () => true }         ])),
};
const ENGINE_ROOM                                  = { program: { why: 'no-program', fits: (one) => isName(1000)(one) && !`${one}`.startsWith('-'), needed: true }, given: { why: 'no-list', fits: listOf(isText) } };
const AREA                                  = { name: needed(NAME), coordinator: OBJECT, first: { why: 'no-number', fits: isWholeFrom(1, 1_000_000_000), needed: true } };
const COORDINATOR                                  = { on: needed(NAME), title: { why: 'no-name', fits: isName(120), needed: true } };
const COMPUTER                                  = { name: needed(NAME), key: { why: 'no-computer-key', fits: isPoint, needed: true }, area: needed(NAME) };
const CONFIRMS = { computer: needed(NAME), area: needed(NAME) };
const PERSON                                  = { name: needed(NAME), runs_the_page: { why: 'no-yes-or-no', fits: (one) => typeof one === 'boolean', needed: true }, projects: { why: 'no-list', fits: listOf(isText) }, areas: { why: 'no-list', fits: listOf(isText) }, keys: OF_BEFORE };
/** The first thing that is wrong in this object. A field that nobody knows is most often a misspelt one, so it closes. */
function wrongIn(one         , fields                                 , path      )               {
  if (!isObject(one)) return { path, why: 'no-object' };
  for (const name of Object.keys(one)) if (!Object.hasOwn(fields, name)) return { path: [...path, name], why: 'unknown-field' };
  for (const [name, { why, fits, needed }] of Object.entries(fields)) {
    if (!Object.hasOwn(one, name)) { if (needed) return { path: [...path, name], why: 'missing' }; continue; }
    if (!fits(one[name])) return { path: [...path, name], why };
  }
  return null;
}
const each = (all                    , fields                                 , path      )               => first(all.map((one, at) => () => wrongIn(one, fields, [...path, at])));
/** What is asked first is told first, and nothing after it is asked. */
function first(asks                                 )               {
  for (const ask of asks) { const wrong = ask(); if (wrong) return wrong; }
  return null;
}
function twice(all                 , name        , path      )               {
  const at = all.findIndex((one, n) => all.findIndex((other) => other[name] === one[name]) < n);
  return at < 0 ? null : { path: [...path, at, name], why: 'twice' };
}
/** Whether the parts fit each other. Whoever names something that is not there has most often misspelt it. */
function wrongTogether({ address, port, areas, computers, confirms = [], people, copies, no_page_for: noPageFor, ...rights }         )               {
  const of = (name        ) => computers.find((one) => one.name === name);
  const isArea = (name        ) => areas.some((one) => one.name === name);
  return first([
    /** There the browser comes to the desk itself, and no web server stands between. */
    () => isAlone(address) && Number(new URL(address).port) !== port ? { path: ['port'], why: 'other-port' } : null,
    /** Another computer could neither reach that page nor compare it. */
    () => isAlone(address) && computers.length > 1 ? { path: ['computers', 1], why: 'only-one' } : null,
    ...(['name', 'first']         ).map((name) => () => twice(areas, name, ['areas'])),
    ...(['name', 'key']         ).map((name) => () => twice(computers, name, ['computers'])),
    () => twice(people, 'name', ['people']),
    ...computers.map(({ area }, n) => () => isArea(area) ? null : { path: ['computers', n, 'area'], why: 'unknown-area'          }),
    ...areas.map(({ name, coordinator = null }, n) => () => {
      const path = ['areas', n, 'coordinator', 'on'];
      if (coordinator === null) return null;
      const its = of(coordinator.on);
      return its === undefined ? { path, why: 'unknown-computer'          } : its.area === name ? null : { path, why: 'other-area'          };
    }),
    ...confirms.map(({ computer, area }, n) => () => of(computer) === undefined ? { path: ['confirms', n, 'computer'], why: 'unknown-computer'          } : isArea(area) ? null : { path: ['confirms', n, 'area'], why: 'unknown-area'          }),
    ...(['answers', 'alarms', 'first_keys']         ).flatMap((right) => (rights[right] ?? []).map((name, n) => () => of(name) === undefined ? { path: [right, n], why: 'unknown-computer'          } : null)),
    () => copies === undefined || of(copies) !== undefined ? null : { path: ['copies'], why: 'unknown-computer' },
    /** It would lie beside what it is a copy of. */
    () => copies !== undefined && isAlone(address) ? { path: ['copies'], why: 'only-one' } : null,
    ...people.flatMap(({ areas: open = [] }, n) => open.map((name, at) => () => isArea(name) ? null : { path: ['people', n, 'areas', at], why: 'unknown-area'          })),
    () => noPageFor !== undefined && isAlone(address) ? { path: ['no_page_for'], why: 'only-one' } : null,
    ...(noPageFor ?? []).map((one, n) => () => addressOf(one) === null ? { path: ['no_page_for', n], why: 'no-device-address'          } : null),
    () => people.filter((one) => one.runs_the_page === true).length === 1 ? null : { path: ['people'], why: 'not-one-runs-the-page' },
  ]);
}
/** Whoever runs the page sees every area when nothing is said, and everybody else only that of the page, which is the first. */
const openTo = ({ runs_the_page: runs, areas }                           , all                  ) => areas ?? all.slice(0, runs ? all.length : 1).map(({ name }) => name);
/** The desk of one computer, to which a browser there comes with nothing in between. */
const standsAlone = ({ address }                               ) => isAlone(address);
/** What the desk opens with, out of the settings. */
const opensWith = ({ name, areas, computers, answers, alarms, copies, confirms, address, people, noPageFor }              ) =>
  ({ name, areas, computers, rights: { answers, alarms, copies: copies === null ? [] : [copies] }, confirms, pages: [address]         , people, /** A computer alone needs no list: only that computer reaches its page. */ noPageFor: isAlone(address) ? [] : noPageFor });
/** So far above the highest row a new one begins. */
const ROW_APART = 100_000;
/** A new area goes to the end, for the first one is that of the page. The highest row need not be the last one. */
const rowsWith =                  (rows                , names                   )                         =>
  names.reduce                        ((all, name) => all.some((one) => one.name === name) ? all : [...all, { name, first: Math.max(...all.map((one) => one.first)) + ROW_APART }], rows);
const written = (settings         ) => `${JSON.stringify(settings, null, 2)}\n`;
/** The settings of a desk that begins: the area of `own` first, one person who runs the page and `own`, the computer of the desk. */
const writeDesk = ({ desk, address, port, area, own, others, person, shut }                                                                                                                                                                                                                   ) => written({
  form: FORM, desk, address, port, areas: rowsWith([{ name: area, first: 1 }], others.map((one) => one.area)), computers: [{ ...own, area }, ...others],
  people: [{ name: person, runs_the_page: true }],
  ...shut === null ? {} : { no_page_for: shut },
});
/** What somebody types who sets up a desk that is there. `port`: null when the line says none. `own`: the name of the computer of the desk, which the line never has to name. */
/** `held`: the field that points at a computer which the line does not name. */
/** Where the settings point at this computer beside the list of all of them. */
function pointsAt({ areas, confirms = [], answers = [], alarms = [], first_keys: firstKeys = [], copies }         , name        )                {
  const lists = { confirms: confirms.map((one) => one.computer), answers, alarms, first_keys: firstKeys, copies: copies === undefined ? [] : [copies], coordinator: areas.flatMap((one) => one.coordinator == null ? [] : [one.coordinator.on]) };
  return Object.entries(lists).find(([, names]) => names.includes(name))?.[0] ?? null;
}
/** What the line makes of these settings. It compares fields and no text, and changes none that the line does not say. */
function judgeDesk(text        , { person, port, exactly, own, others, shut }           )         {
  const read = readDesk(text);
  /** Somebody may have written a new area into the list of a person first, as they were told to. What comes out is read again before it counts. */
  if (!read.ok && read.why !== 'unknown-area') return { is: 'unreadable' };
  if (others.some(({ name }, n) => others.findIndex((one) => one.name === name) < n)) return { is: 'odd', bad: { why: 'twice', field: 'computers' } };
  const said = JSON.parse(text.replace(/^\ufeff/, ''))           ;
  const runs = said.people.find((one) => one.runs_the_page === true);
  if (runs === undefined) return { is: 'unreadable' };
  const known = (name        ) => said.computers.find((one) => one.name === name);
  const added = others.filter((one) => known(one.name) === undefined);
  const keyed = others.filter((one) => { const there = known(one.name); return there !== undefined && there.area === one.area && there.key !== one.key; });
  const left = said.computers.filter((one) => one.name !== own && !others.some(({ name }) => name === one.name));
  const gone = left.filter((one) => pointsAt(said, one.name) === null);
  const there = said.no_page_for;
  const listed = (there ?? []).map((one) => addressOf(one) ?? one);
  const lacks = (shut ?? []).filter((one) => !listed.includes(one));
  const isOther = shut !== null && (there === undefined || lacks.length > 0 || listed.some((one) => !shut.includes(one)));
  const isEmptied = shut?.length === 0 && listed.length > 0;
  const next = shut === null ? null : exactly ? (isOther ? shut : null) : there === undefined || lacks.length > 0 ? [...there ?? [], ...lacks] : null;
  const fixed            = [
    ...runs.name === person ? [] : [{ is: 'person', there: runs.name, typed: person }         ],
    ...others.flatMap((one) => { const there = known(one.name); return there === undefined || there.area === one.area ? [] : [{ is: 'area', name: one.name, there: there.area, typed: one.area }         ]; }),
  ];
  const soft            = [...port === null || port === said.port ? [] : [{ is: 'port', there: said.port, typed: port }         ], ...keyed.map(({ name }) => ({ is: 'key', name })         ), ...!exactly && isEmptied ? [{ is: 'shut', there: listed }         ] : []];
  const held = exactly ? left.flatMap((one) => { const at = pointsAt(said, one.name); return at === null ? [] : [{ is: 'held', name: one.name, at }         ]; }) : [];
  const exact           = [...port === null || port === said.port ? [] : [{ is: 'port', port }         ], ...keyed.map(({ name }) => ({ is: 'key', name })         ), ...gone.map(({ name }) => ({ is: 'gone', name })         ), ...isOther ? [{ is: 'shut', list: shut }         ] : []];
  const isHeld = left.length > gone.length;
  if (fixed.length > 0 || held.length > 0 || (!exactly && soft.length > 0)) return { is: 'differs', list: [...fixed, ...soft, ...held], would: exactly || fixed.length > 0 || isHeld ? null : exact };
  const rows = rowsWith(said.areas, added.map((one) => one.area));
  const begun = rows.slice(said.areas.length);
  /** The computer that keeps the copies would read a new area too. */
  if (said.copies !== undefined && begun[0] !== undefined) return { is: 'needs-copies', keeper: said.copies, area: begun[0] };
  const unseen = added.find(({ area }) => runs.areas !== undefined && !runs.areas.includes(area) && !said.computers.some((one) => one.area === area));
  if (unseen) return { is: 'needs-person', person: runs.name, area: unseen.area };
  const changes           = [...added.map(({ name, area }) => ({ is: 'added', name, area })         ), ...exactly ? exact : next === null ? [] : [{ is: 'shut', list: next }         ]];
  if (changes.length === 0) return read.ok ? { is: 'same' } : { is: 'odd', bad: read };
  const stays = said.computers.filter((one) => !exactly || !gone.includes(one)).map((one) => { const now = exactly ? keyed.find(({ name }) => name === one.name) : undefined; return now ? { ...one, key: now.key } : one; });
  const out = written({ ...said, port: exactly && port !== null ? port : said.port, areas: rows, computers: [...stays, ...added], ...next === null ? {} : { no_page_for: next } });
  const opens = readDesk(out);
  return opens.ok ? { is: 'changed', text: out, changes, areas: begun, all: rows.map(({ name }) => name), unlisted: there === undefined && shut === null ? added.filter(({ area }) => begun.some(({ name }) => name === area)).map(({ name }) => name) : [] } : { is: 'odd', bad: opens };
}
/** The settings of a copied desk that goes on at another computer: `key` is the new one of the computer of this name, and the numbers of every area begin so much higher, so each row keeps its length and its place. All else stays. */
function writeMoved(text        , { name, key, step }                                             )         {
  const said = JSON.parse(text.replace(/^\ufeff/, ''))           ;
  return `${JSON.stringify({
    ...said, areas: said.areas.map((one) => ({ ...one, first: one.first + step })), computers: said.computers.map((one) => one.name === name ? { ...one, key } : one),
  }, null, 2)}\n`;
}
/** On which line of `desk.json` something stands. */
const lineIn = lineOf;
function readDesk(text        )           {
  let said         ;
  try { said = JSON.parse(text.replace(/^\ufeff/, '')); } catch { return { ok: false, why: 'no-json', field: null, line: null }; }
  const refuse = ({ path, why }       )           => ({ ok: false, why, field: path.map((one) => typeof one === 'number' ? one + 1 : one).join('.') || null, line: lineOf(text, path) });
  /** The form is looked at first: what another one means by its fields nobody knows here. */
  if (isObject(said) && Object.hasOwn(said, 'form') && said['form'] !== FORM) return refuse({ path: ['form'], why: 'unknown-form' });
  const alone = wrongIn(said, FIELDS, []);
  if (alone) return refuse(alone);
  const written = said           ;
  const { desk: name, address, port, areas, computers, confirms = [], answers = [], alarms = [], copies = null, people, engine_room: engineRoom = null } = written;
  const wrong = first([
    () => each(areas, AREA, ['areas']), ...areas.map((one, n) => () => one.coordinator == null ? null : wrongIn(one.coordinator, COORDINATOR, ['areas', n, 'coordinator'])),
    () => each(computers, COMPUTER, ['computers']), () => each(confirms, CONFIRMS, ['confirms']), () => engineRoom === null ? null : wrongIn(engineRoom, ENGINE_ROOM, ['engine_room']), () => each(people, PERSON, ['people']),
    () => wrongTogether(written),
  ]);
  if (wrong) return refuse(wrong);
  return {
    ok: true, value: {
      name, address, port, computers, confirms, answers, alarms, copies, areas: areas.map(({ coordinator = null, ...one }) => ({ ...one, coordinator })),
      noPageFor: written.no_page_for?.map((one) => addressOf(one) ?? one) ?? null,
      passedOver: PASSED_OVER.filter((name) => Object.hasOwn(written, name)), engineRoom: engineRoom && { program: engineRoom.program, given: engineRoom.given ?? [] },
      people: people.map((one) => ({ name: one.name, runsThePage: one.runs_the_page, projects: one.projects ?? [], areas: openTo(one, areas) })),
    },
  };
}
return { FORM, DESK, standsAlone, opensWith, writeDesk, judgeDesk, writeMoved, lineIn, readDesk };
})();
partsOfThisVersion['src/people/acts/copy-here.ts'] = await (async () => {
const { copyOf: copyOf } = partsOfThisVersion['src/people/domain/copy.ts'];
const { BESIDE: BESIDE, readBeside: readBeside, writeBeside: writeBeside } = partsOfThisVersion['src/people/forms/beside.ts'];
const { COPIED: COPIED, readCopied: readCopied } = partsOfThisVersion['src/people/forms/copied.ts'];
const { DESK: DESK, readDesk: readDesk } = partsOfThisVersion['src/people/forms/desk.ts'];
/** The desk of this computer. `folder`: null when the file that names it cannot be read, so nobody finds its copy either. `keeper`: the computer that its settings name for the copy, as they stand there now, or null. */
/**
 * What `front-desk status` on this computer has to know of its desk. It is the one to which the questions of this computer go, so one that somebody tries out here at another address leaves the file alone,
 * and of two at the same address the first one has it. `asks`: the addresses that this computer knows as its desk, or null where nobody can read them. `beside`: null for a service without a desk, after which none stands here any more.
 */
async function tellDesk(settings                                                     , beside               , { address, asks }                                                            )                                 {
  const writes = 'beside';
  if (beside === null) return await settings.isHeld(writes) === false && await settings.drop(BESIDE) === 'gone' ? 'told' : 'left alone';
  if (address !== null && asks?.includes(address) === false) return 'left alone';
  return await settings.hold(writes) === 'held' && await settings.put(BESIDE, writeBeside(beside)) === 'written' ? 'told' : 'left alone';
}
/** The folder in which a desk of this computer lies, as long as one does or nobody can look into it. `could not ask`: nobody knows which folder that is. */
async function deskLies(settings                        , folderAt                                          )                                                       {
  const lies = await settings.get(BESIDE);
  if (lies === 'nothing there') return null;
  const beside = lies === 'could not ask' ? null : readBeside(lies.text);
  if (beside === null) return 'could not ask';
  return await folderAt(beside.desk).get(DESK) === 'nothing there' ? null : { folder: beside.desk };
}
/** Null on a computer where no desk stands. */
async function deskHere(settings                        , folderAt                                          , now        )                           {
  const lies = await settings.get(BESIDE);
  if (lies === 'nothing there') return null;
  const beside = lies === 'could not ask' ? lies : readBeside(lies.text);
  if (beside === 'could not ask' || beside === null) return { folder: null, keeper: null, copy: { is: 'unknown', why: beside === null ? 'damaged' : 'closed' } };
  const [said, written] = [await folderAt(beside.desk).get(COPIED), await folderAt(beside.desk).get(DESK)];
  const read = typeof written === 'string' ? null : readDesk(written.text);
  return { folder: beside.desk, keeper: read?.ok ? read.value.copies : null, copy: copyOf(typeof said === 'string' ? said : readCopied(said.text), now) };
}
return { tellDesk, deskLies, deskHere };
})();
partsOfThisVersion['src/people/acts/read.ts'] = await (async () => {
const { done: done } = partsOfThisVersion['src/shared/domain/result.ts'];
const read = (people        , who      , news        , now        )                        =>
  people.decide((book) => done(book.read.get(news)?.has(who.name ?? '') ? [] : [{ kind: 'read', at: now, person: who.name ?? '', news }]));
return { read };
})();
partsOfThisVersion['src/people/domain/may.ts'] = await (async () => {
const { isFor: isFor } = partsOfThisVersion['src/shared/both/answers.js'];
/** Who asks, and what they may see. This file alone says it, and whatever leaves the server is made for one of these. */
/** What only some computers may, each by its own list in the settings: hear the answers of its area for another program, send an alarm, and copy the whole desk, of every area. */
const RIGHTS = ['answers', 'alarms', 'copies']         ;
/** A computer as the settings name it. */
const NONE                     = new Set();
const seer = (one                         ) => one        ;
/** Only an exact `true` lets anybody see or do more, and only a list names a project or an area. */
const seerOf = ({ name, runsThePage, projects, areas }        )       =>
  seer({ name, runsThePage: runsThePage === true, projects: Array.isArray(projects) ? projects : [], areas: Array.isArray(areas) ? areas : [], whole: false, computer: null, area: null, rights: NONE, confirms: [] });
/** The one person of the page: whoever runs it, looking from no device that is known. Nobody when the settings name no such person. */
function runnerSeer(people                  )       {
  const runner = [...people].find(({ runsThePage }) => runsThePage === true);
  return runner ? seer({ ...seerOf(runner), whole: true }) : stranger();
}
/** Whether what stands under this name is theirs: to read, to take back, and to change. */
const isOwn = (who      , person        )          => who.whole === true || who.name === person;
/** The name under which "not now" stands for a question: whom it waits for, where the page is one person's. */
const whoseOf = (who      , { for: whose }                         )         => (who.whole === true ? whose ?? who.name : who.name) ?? '';
const stranger = ()       => seer({ name: null, runsThePage: false, projects: [], areas: [], whole: false, computer: null, area: null, rights: NONE, confirms: [] });
/** A computer that the settings name asks for the agents that work there. */
const computerSeer = ({ name, area, rights, confirms }          )       => seer({ name: null, runsThePage: false, projects: [], areas: [], whole: false, computer: name, area, rights, confirms });
/** The desk itself, by its own name, when it has something to say of itself. It sends an alarm to whoever runs the page, and nothing else is open to it. */
const deskSeer = (name        , area        )       => computerSeer({ name, area, rights: new Set       (['alarms']), confirms: [] });
const isComputer = (who      )                                     => who.computer !== null;
/** Whether something of this area is there for a computer. Of another area it learns nothing, not even that there is something. */
const isOfArea = (who      , area        )                                     => isComputer(who) && who.area !== null && who.area === area;
/** Whether the settings let this computer do that. Whatever they do not name is not allowed. */
const hasRight = (who      , right       )                                     => isComputer(who) && who.rights.has(right) === true;
/** Whether this computer may carry out a consent of this area, which is not its own. */
const mayConfirm = (who      , area        )                                     => isComputer(who) && who.area !== area && who.confirms.includes(area) === true;
/** Two areas may each have a project of one name, so a person sees a question only where both are open to them. */
const maySee = (who      , { area, project }                                   ) => who.name !== null && who.areas.includes(area) && (who.runsThePage || who.projects.includes(project));
/** Whether a question is there for whoever asks: for a computer by its area, for a person by what is open to them. */
const isThereFor = (who      , { area, project }                                   ) => isComputer(who) ? isOfArea(who, area) : maySee(who, { area, project });
const mayAnswer = (who      , { area, project, kind, for: whose }                                                                      ) => maySee(who, { area, project }) && (who.whole === true || isFor({ kind, for: whose }, who.name));
return { RIGHTS, seerOf, runnerSeer, isOwn, whoseOf, stranger, computerSeer, deskSeer, isComputer, isOfArea, hasRight, mayConfirm, maySee, isThereFor, mayAnswer };
})();
partsOfThisVersion['src/people/domain/asked.ts'] = await (async () => {
const { createPublicKey: createPublicKey, verify: verify } = await import('node:crypto');
const { readingText: readingText } = partsOfThisVersion['src/shared/both/text.js'];
const { between: between, isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { computerSeer: computerSeer, runnerSeer: runnerSeer, stranger: stranger } = partsOfThisVersion['src/people/domain/may.ts'];
/** One request as it came in at a door, with what a computer signed it by. */
/** A request is good for five minutes, before and after: a computer may have slept, and its clock may be wrong. It tries again with the hour of the desk. */
const GOOD_MS = 5 * 60_000;
const isNow = (at        , now        ) => isMoment(at) && Math.abs(between(at, now)) <= GOOD_MS;
const POINT = Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex');
function isFrom({ device, signature, door, at }                             , body            )          {
  const point = Buffer.from(device, 'base64url');
  if (point.length !== 65 || point[0] !== 4) return false;
  try {
    const key = createPublicKey({ key: Buffer.concat([POINT, point]), format: 'der', type: 'spki' });
    return verify('sha256', Buffer.from(readingText({ device, door, body: sumOf(body), at })), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'));
  } catch (error) {
    if (String((error                      ).code).startsWith('ERR_')) return false;
    throw error;
  }
}
/** Who asks at a door of the page. There is one person of the page, and whoever calls there is that one. At any other door nobody asks as a person. */
const whoAsks = (people                   , { who }                    ) => who === 'page' ? runnerSeer(people) : stranger();
/** When they read this as it stands now, or null. What was read under the name of somebody else, from when others had a page, they have read too. */
function readAt({ read }      , who      , news        )                {
  const by = read.get(news);
  return (who.whole === true ? by?.values().next().value : by?.get(who.name ?? '')) ?? null;
}
/** Which computer is behind this key, whether it has asked or not. `computers` holds each by the public half of its key. */
function askerOf(computers                               , id        ) {
  const computer = computers.get(id);
  return computer === undefined ? stranger() : computerSeer(computer);
}
/** Which computer asks. */
function whichComputer(computers                               , { body, ...asked }       , now        ) {
  return asked.who === 'computer' && isNow(asked.at, now) && isFrom(asked, body) ? askerOf(computers, asked.device) : stranger();
}
return { whoAsks, readAt, askerOf, whichComputer };
})();
partsOfThisVersion['src/people/domain/book.ts'] = await (async () => {
/** A line of `people.jsonl`. Only `read` is written now. A version before wrote all the others too, and of them only the ends of keys say anything. */
/** `read`: of each piece of news who has read it, and when. `ended`: the keys that somebody has ended, under which nothing leaves the desk any more. */
const EMPTY       = { read: new Map(), ended: new Set() };
function after(book      , line      )       {
  switch (line.kind) {
    case 'read': return { ...book, read: new Map(book.read).set(line.news, new Map(book.read.get(line.news)).set(line.person, line.at)) };
    case 'end': return { ...book, ended: new Set([...book.ended, line.key]) };
    /** The keys for which a new first one was asked ended with that. */
    case 'digits': return { ...book, ended: new Set([...book.ended, ...line.taken]) };
    default: return book;
  }
}
const isEnded = ({ ended }      , key        )          => ended.has(key);
return { EMPTY, after, isEnded };
})();
partsOfThisVersion['src/shared/domain/lines.ts'] = await (async () => {
const { isOf: isOf } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
/** The lines of a journal: each has the number of its form, a kind and a moment, and `fields` says what else a kind must have. */
function linesOf                                           (form        , fields                                        ) {
  return {
    write: (line      ) => JSON.stringify({ form, ...line }),
    read(text        )               {
      let said                                ;
      try { said = JSON.parse(text); } catch { return refuse('damaged-line'); }
      const must = Object.entries        (fields).find(([kind]) => kind === said?.['kind'])?.[1];
      if (!said || said['form'] !== form || !must || !isMoment(said['at']) || !isOf(must)(said)) return refuse('damaged-line');
      const { form: _, ...line } = said;
      return done(line                   );
    },
  };
}
return { linesOf };
})();
partsOfThisVersion['src/people/forms/people.ts'] = await (async () => {
const { anObject: anObject, isOf: isOf, isText: isText, isYesOrNo: isYesOrNo, listOf: listOf, orNull: orNull } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { linesOf: linesOf } = partsOfThisVersion['src/shared/domain/lines.ts'];
/** A line from before the devices were told apart names none. */
const DEVICE       = (one) => one === undefined || isText(one);
/** A line from before there were areas names none, and opens none. */
const AREAS       = (one) => one === undefined || listOf(isText)(one);
const ENTRY = isOf({ id: isText, public: isText, site: isText, pages: listOf(isText), from: isText, until: orNull(isText) });
const ABOUT = isOf({ device: isText, name: orNull(isText), keeper: orNull(isText), copies: isYesOrNo });
const FORM = 1;
const { write: writeLine, read: readLine } = linesOf      (FORM, {
  person: { person: isOf({ name: isText, runsThePage: isYesOrNo, projects: listOf(isText), areas: AREAS }) },
  key: { person: orNull(isText), entry: ENTRY, about: ABOUT, waits: isYesOrNo },
  'let-in': { key: isText, vouched: anObject },
  wrong: { person: isText, device: DEVICE },
  away: { key: isText, device: isText },
  compared: { key: isText, person: isText },
  thrown: { key: isText },
  end: { key: isText, end: isOf({ by: isText, at: isText, signed: anObject }) },
  gone: { key: isText, confirmed: listOf(isText) },
  mine: { key: isText },
  device: { device: isText, key: isText, person: orNull(isText) },
  expects: { person: isText, until: orNull(isText) },
  'second-key': { person: isText, offered: isYesOrNo },
  read: { person: isText, news: isText },
  digits: { person: isText, sum: isText, until: isText, taken: listOf(isText), call: isOf({ on: isText, id: isText, sum: isText }) },
  'wrong-digits': {},
  'first-key': { person: isText, entry: ENTRY, about: ABOUT },
});
return { FORM, writeLine, readLine };
})();
partsOfThisVersion['src/people/offers.ts'] = await (async () => {

return { deskHere: partsOfThisVersion['src/people/acts/copy-here.ts'].deskHere, deskLies: partsOfThisVersion['src/people/acts/copy-here.ts'].deskLies, tellDesk: partsOfThisVersion['src/people/acts/copy-here.ts'].tellDesk, COPY_OLD_MS: partsOfThisVersion['src/people/domain/copy.ts'].OLD_MS, read: partsOfThisVersion['src/people/acts/read.ts'].read, askerOf: partsOfThisVersion['src/people/domain/asked.ts'].askerOf, readAt: partsOfThisVersion['src/people/domain/asked.ts'].readAt, whichComputer: partsOfThisVersion['src/people/domain/asked.ts'].whichComputer, whoAsks: partsOfThisVersion['src/people/domain/asked.ts'].whoAsks, afterPeople: partsOfThisVersion['src/people/domain/book.ts'].after, NO_PEOPLE: partsOfThisVersion['src/people/domain/book.ts'].EMPTY, isEnded: partsOfThisVersion['src/people/domain/book.ts'].isEnded, computerSeer: partsOfThisVersion['src/people/domain/may.ts'].computerSeer, deskSeer: partsOfThisVersion['src/people/domain/may.ts'].deskSeer, hasRight: partsOfThisVersion['src/people/domain/may.ts'].hasRight, isComputer: partsOfThisVersion['src/people/domain/may.ts'].isComputer, isOfArea: partsOfThisVersion['src/people/domain/may.ts'].isOfArea, isOwn: partsOfThisVersion['src/people/domain/may.ts'].isOwn, isThereFor: partsOfThisVersion['src/people/domain/may.ts'].isThereFor, mayAnswer: partsOfThisVersion['src/people/domain/may.ts'].mayAnswer, mayConfirm: partsOfThisVersion['src/people/domain/may.ts'].mayConfirm, maySee: partsOfThisVersion['src/people/domain/may.ts'].maySee, RIGHTS: partsOfThisVersion['src/people/domain/may.ts'].RIGHTS, runnerSeer: partsOfThisVersion['src/people/domain/may.ts'].runnerSeer, stranger: partsOfThisVersion['src/people/domain/may.ts'].stranger, whoseOf: partsOfThisVersion['src/people/domain/may.ts'].whoseOf, COPIED: partsOfThisVersion['src/people/forms/copied.ts'].COPIED, copiedBy: partsOfThisVersion['src/people/forms/copied.ts'].copiedBy, readCopied: partsOfThisVersion['src/people/forms/copied.ts'].readCopied, DESK: partsOfThisVersion['src/people/forms/desk.ts'].DESK, judgeDesk: partsOfThisVersion['src/people/forms/desk.ts'].judgeDesk, opensWith: partsOfThisVersion['src/people/forms/desk.ts'].opensWith, readDesk: partsOfThisVersion['src/people/forms/desk.ts'].readDesk, writeDesk: partsOfThisVersion['src/people/forms/desk.ts'].writeDesk, writeMoved: partsOfThisVersion['src/people/forms/desk.ts'].writeMoved, readPeople: partsOfThisVersion['src/people/forms/people.ts'].readLine, writePeople: partsOfThisVersion['src/people/forms/people.ts'].writeLine, addressOf: partsOfThisVersion['src/people/domain/opens.ts'].addressOf, deviceOf: partsOfThisVersion['src/people/domain/opens.ts'].deviceOf, opens: partsOfThisVersion['src/people/domain/opens.ts'].opens };
})();
partsOfThisVersion['src/questions/domain/book.ts'] = await (async () => {
const { isThereFor: isThereFor, mayConfirm: mayConfirm } = partsOfThisVersion['src/people/offers.ts'];
const { answered: answered } = partsOfThisVersion['src/shared/domain/once.ts'];
const { moved: moved, posted: posted } = partsOfThisVersion['src/shared/domain/letter.ts'];
/** `cites`: the letter of the answer to an earlier question because of which it was closed. `post`: the letter that tells whoever asked, where somebody else ended it. */
/** A question with where it was asked. `ended`: nobody asks it any more. `news`: the letter that tells the coordinator of it, where there is one. */
/** What a call was answered with: the question that it made. */
const EMPTY       = { questions: new Map(), calls: new Map(), last: new Map(), back: null };
const questionIn = (book      , item        )                  => book.questions.get(item) ?? null;
/** The question of this number for whoever asks: null for one that is not there for them, as for one that never was. */
function questionFor(who      , book      , item        )                  { const one = questionIn(book, item); return one && isThereFor(who, one.asked) ? one : null; }
/** The question of this number, of another area, for a computer that may carry out the consents there. */
const consentFor = (who      , book      , item        )                  => { const one = questionIn(book, item); return one && mayConfirm(who, one.asked.area) ? one : null; };
/** The number of the next question of the area of this computer, whose row begins at `first`. Null when another area has it, for no number is given out twice. */
function nextFor({ area }      , book      , first        )                {
  const next = Math.max((book.last.get(area ?? '') ?? 0) + 1, first);
  return questionIn(book, `${next}`) === null ? next : null;
}
/** Those for whoever asks that nobody has taken back. Whether one is answered, the answers know. */
const openFor = (who      , book      )                      => [...book.questions.values()].filter(({ asked, ended }) => ended === null && isThereFor(who, asked));
/** Whether a return of the desk ended it. Nobody gave a reason, and no other line looks like that. */
const isEndedByReturn = ({ why, quotes, cites, post }     ) => why === null && quotes === null && cites === null && post !== null;
/** The name of the letter that says that this one was closed, and the question that such a name means. */
const closingOf = (item        ) => `C${item}`;
const closedBy = (mark        )                => /^C(\d+)$/.exec(mark)?.[1] ?? null;
/** The question about which a letter to its asker is, or null for one that goes to the coordinator. */
const itemOf = (mark        )                => closedBy(mark) ?? /^(\d+)\//.exec(mark)?.[1] ?? null;
const isNews = (mark        ) => /^Q\d+$/.test(mark);
const newsOf = (item        ) => `Q${item}`;
const change = (book      , item        , how                             )       => { const one = book.questions.get(item); return one ? { ...book, questions: new Map(book.questions).set(item, how(one)) } : book; };
const heard = (book      , once      , one                   )       => one ? { ...book, calls: answered(book.calls, once, { item: one.item, print: one.print, since: one.since }) } : book;
function after(book      , line      )       {
  switch (line.kind) {
    case 'asked': {
      const { question, once, thread, at, tells } = line;
      return heard({ ...book, last: new Map(book.last).set(question.area, Math.max(book.last.get(question.area) ?? 0, Number(question.item))), questions: new Map(book.questions).set(question.item, { asked: question, on: once.on, thread, ended: null, news: tells === true ? posted(at) : null }) }, once, question);
    }
    case 'same': return heard(book, line.once, questionIn(book, line.item)?.asked);
    /** In the same place of the list, with the hour of its new wording. */
    case 'changed': return heard(change(book, line.question.item, (one) => ({ ...one, asked: line.question })), line.once, line.question);
    case 'withdrawn': return heard(change(book, line.item, (one) => ({ ...one, ended: { at: line.at, why: line.why, quotes: line.quotes, cites: line.cites ?? null, post: line.tells === true ? posted(line.at) : null } })), line.once, questionIn(book, line.item)?.asked);
    case 'closing': return change(book, line.item, (one) => ({ ...one, ended: one.ended && { ...one.ended, post: one.ended.post && moved(one.ended.post, line) } }));
    case 'news': return change(book, line.item, (one) => ({ ...one, news: one.news && moved(one.news, line) }));
    /** A call that comes again is a new one from here on. */
    case 'went-back': return { ...book, calls: new Map(), back: line };
  }
}
const weights = new WeakMap                ();
/** How many bytes of words this is. What was once weighed stays as it is, so nothing is weighed twice. */
function weightOf(one        )         {
  const known = weights.get(one) ?? new TextEncoder().encode(JSON.stringify(one)).length;
  weights.set(one, known);
  return known;
}
/** What this computer keeps here with its open questions: how many, how many bytes of words, and how many bytes of files, each file once. */
function keptFor(who      , book      ) {
  const mine = openFor(who, book).filter((one) => one.on === who.computer);
  const files = new Map(mine.flatMap(({ asked }) => asked.shown.files.map(({ sha256, bytes }) => [sha256, bytes]         )));
  return { questions: mine.length, words: mine.reduce((sum, { asked }) => sum + weightOf(asked), 0), files };
}
const wordsOf = (asked       ) => weightOf(asked);
return { EMPTY, questionFor, consentFor, nextFor, openFor, isEndedByReturn, closingOf, closedBy, itemOf, isNews, newsOf, after, keptFor, wordsOf };
})();
partsOfThisVersion['src/questions/domain/question.ts'] = await (async () => {
const { isFinal: finalFor } = partsOfThisVersion['src/shared/both/answers.js'];
const { printOf: printFrom, printText: printText } = partsOfThisVersion['src/shared/both/text.js'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
/** The print that a question must have, worked out from all that a person sees of it. */
const printOf = (one                      ) => printFrom(sumOf(printText(one)));
const printed = (one                      )        => ({ ...one, print: printOf(one) });
/** Whether nobody changed it since its print was made. Something that no print can cover was never a question. */
function isWhole(one       )          {
  try { return one.print === printOf(one); } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}
const isFinal = (one                               )          => finalFor(one);
/** Where work has stopped, then the heavier, then the older. */
const inOrder = (items                  ) => items.toSorted((a, b) => Number(b.shown.stands !== null) - Number(a.shown.stands !== null) || b.shown.weight - a.shown.weight || a.since.localeCompare(b.since) || Number(a.item) - Number(b.item));
return { printOf, printed, isWhole, isFinal, inOrder };
})();
partsOfThisVersion['src/questions/forms/questions.ts'] = await (async () => {
const { BECAME: BECAME } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { anObject: anObject, isOf: isOf, isText: isText, isYesOrNo: isYesOrNo, listOf: listOf, oneOf: oneOf, orNull: orNull, isWhole: isWhole } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { linesOf: linesOf } = partsOfThisVersion['src/shared/domain/lines.ts'];
const { isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const FORM = 1;
const ONCE = isOf({ on: isText, id: isText, sum: isText });
const THREAD = orNull(isOf({ id: isText, title: isText }));
const ASKED = isOf({
  desk: isText, area: isText, item: isText, project: isText, kind: isText, print: isText, since: isText, asks: orNull(isText), for: orNull(isText),
  shown: isOf({ short: isText, text: isText, context: isText, options: listOf(anObject), agree: orNull(anObject), steps: listOf(anObject), files: listOf(isOf({ sha256: isText, bytes: isWhole, name: isText })), stands: orNull(isText), weight: isWhole, permanent: isYesOrNo }),
});
const LETTER         = { item: isText, became: oneOf(...BECAME), on: orNull(isText), by: orNull(isText), thread: THREAD, doubt: orNull(isText) };
/** What a line from before this field does not say. */
const orAbsent = (fits      )       => (one) => one === undefined || fits(one);
const { write: writeLine, read: readLine } = linesOf      (FORM, {
  asked: { once: ONCE, question: ASKED, thread: THREAD, tells: isYesOrNo },
  same: { once: ONCE, item: isText },
  changed: { once: ONCE, question: ASKED },
  withdrawn: { once: ONCE, item: isText, why: orNull(isText), quotes: orNull(isText), cites: orAbsent(orNull(isText)), tells: orAbsent(isYesOrNo), crossing: orAbsent(isYesOrNo) },
  closing: LETTER,
  news: LETTER,
  'went-back': { copy: isMoment, last: isWhole },
});
return { FORM, writeLine, readLine };
})();
partsOfThisVersion['src/questions/acts/ask.ts'] = await (async () => {
const { openBook: openBook } = partsOfThisVersion['src/shared/acts/open-book.ts'];
const { moved: moved } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { before: before } = partsOfThisVersion['src/shared/domain/once.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { isInCopy: isInCopy } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { after: after, EMPTY: EMPTY, keptFor: keptFor, nextFor: nextFor, openFor: openFor, questionFor: questionFor, wordsOf: wordsOf } = partsOfThisVersion['src/questions/domain/book.ts'];
const { isFinal: isFinal, printed: printed, printOf: printOf } = partsOfThisVersion['src/questions/domain/question.ts'];
const { readLine: readLine, writeLine: writeLine } = partsOfThisVersion['src/questions/forms/questions.ts'];
/** What the desk may keep for one computer: so many open questions, so many bytes of words, and so many of files. */
const MOST = { questions: 300, words: 5_000_000, files: 500_000_000 };
/** What a question is judged by. `desk` is the name of this one. The numbers of the area begin at `first` and end before `until`, where the row of another area begins. `runs` whoever runs the page, `people` those to whom the area is open, `tells` whether a coordinator hears of each question. */
function fits(who      , book      , asked       , instead              , most             )               {
  const { questions, words, files } = keptFor(who, book);
  if (instead === null && questions >= most.questions) return refuse('full');
  if (words + wordsOf(asked) - (instead ? wordsOf(instead) : 0) > most.words) return refuse('full');
  for (const { sha256, bytes } of asked.shown.files) files.set(sha256, bytes);
  return [...files.values()].reduce((sum, bytes) => sum + bytes, 0) > most.files ? refuse('no-room') : done(null);
}
/** Whose lead asks, when it is not the lead of this project. */
const asksFor = (thread               , project        ) => thread === null || thread.title.startsWith(project) ? null : thread.title;
/** What this thread asks already, word for word, and nobody has answered. */
const askedBefore = (who      , book      , { id }        , wanted       ) => openFor(who, book).find(({ asked, thread }) => thread?.id === id && asked.for === wanted.for && asked.print === printOf({ ...wanted, item: asked.item, since: asked.since }));
const isDue = ({ by }          , now        ) => by === null || by > now;
/** Decides by the book as it is when this call has its turn, and gives what the call is answered with. */
async function once(questions           , who      , call      , how                                               )                         {
  if (call.on !== who.computer) return refuse('not-yours');
  const came = await questions.decide((book) => {
    const known = before(book.calls, call);
    if (!known.ok) return known;
    if (known.value) return done([]);
    const line = how(book);
    return line.ok ? done([line.value]) : line;
  });
  if (!came.ok) return came;
  const known = before(questions.book.calls, call);
  return known.ok ? known.value ? done(known.value.gives) : refuse('no-disk') : known;
}
/** Takes a question in. Its files are here already. */
const ask = (questions           , who      , call      , { project, thread, for: person, question }               , { desk, first, until, runs, people, tells, now, isAnswered, isFull = false, most = MOST }        )                         => once(questions, who, call, (book) => {
  /** A text that names nobody waits for whoever runs the page, for somebody has to be able to sign it. */
  const signs = person ?? (question.kind === 'consent' ? runs : null);
  if (signs !== null && !people.has(signs)) return refuse('bad-call:for');
  if (!isDue(question, now)) return refuse('bad-call:question.by');
  const { area } = who;
  if (area === null) return refuse('not-yours');
  const item = nextFor(who, book, first);
  /** A number that is taken is refused with the same word as a row that is full, or this would tell of another area. */
  if (item === null || (until !== null && item >= until)) return refuse('full');
  const asked = printed({ desk, area, item: `${item}`, project, kind: question.kind, since: now, asks: asksFor(thread, project), for: signs, shown: question });
  const same = thread && askedBefore(who, book, thread, asked);
  if (same && !isAnswered(same.asked)) return done({ kind: 'same', at: now, once: call, item: same.asked.item });
  if (isFull) return refuse('no-room');
  const room = fits(who, book, asked, null, most);
  return room.ok ? done({ kind: 'asked', at: now, once: call, question: asked, thread, tells }) : room;
});
/** The same computer, and the thread that asked or one with its title: that one took its place. */
const isAsker = ({ on, thread }          , call      , by               ) => on === call.on && (thread === null ? by === null : by !== null && (by.id === thread.id || by.title === thread.title));
/** A new wording. `isHeld`: an answer to the one before is here that its agent has not seen. */
const change = (questions           , who      , call      , { item, print, thread, question }                  , { now, isHeld, isFull = false, most = MOST }                                                                             )                         => once(questions, who, call, (book) => {
  const one = questionFor(who, book, `${item}`);
  if (!one || one.ended) return refuse('gone');
  if (!isAsker(one, call, thread)) return refuse('not-yours');
  if (one.asked.print !== print) return refuse('changed');
  if (isHeld(one.asked)) return refuse('answered');
  /** An answer to it orders nothing any more, whatever it asks for from now on. */
  if (isFinal({ ...one.asked, kind: question.kind, shown: question }) && isInCopy(book.back, item)) return refuse('went-back');
  if (!isDue(question, now)) return refuse('bad-call:question.by');
  if (isFull) return refuse('no-room');
  const { print: _, ...before } = one.asked;
  const asked = printed({ ...before, kind: question.kind, since: now, shown: question });
  const room = fits(who, book, asked, one.asked, most);
  return room.ok ? done({ kind: 'changed', at: now, once: call, question: asked }) : room;
});
/** What became of the letter that tells the coordinator of a question. */
const carried = (questions           , who      , item        , became        )                        =>
  questions.decide((book) => { const news = questionFor(who, book, item)?.news; return !news ? refuse('gone') : done(moved(news, became) === news ? [] : [{ kind: 'news', item, ...became }]); });
const openQuestions = (journal         )                             => openBook(journal, { empty: EMPTY, after, write: writeLine, read: readLine });
return { MOST, once, ask, isAsker, change, carried, openQuestions };
})();
partsOfThisVersion['src/questions/acts/end.ts'] = await (async () => {
const { moved: moved } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { questionFor: questionFor } = partsOfThisVersion['src/questions/domain/book.ts'];
const { isAsker: isAsker, once: once } = partsOfThisVersion['src/questions/acts/ask.ts'];
/** `isHeld`: an answer is here that stands in the way. `isCoordinator`: whoever calls leads the area of the question. */
/** Who may end a question: whoever asked, and the coordinator of its area. */
const mayEnd = (one                               , call      , thread                               , isCoordinator         )          => isAsker(one, call, thread) || isCoordinator === true;
/** Whoever asked takes it back, and so may the coordinator of its area. Then whoever asked gets a letter that says so. */
const withdraw = (questions           , who      , call      , { item, thread, why, quotes }                                      , { now, isHeld, isCoordinator }        )                         => once(questions, who, call, (book) => {
  const one = questionFor(who, book, `${item}`);
  if (!one || one.ended) return refuse('gone');
  const isOwn = isAsker(one, call, thread);
  if (!mayEnd(one, call, thread, isCoordinator)) return refuse('not-yours');
  return isHeld(one.asked) ? refuse('answered') : done({ kind: 'withdrawn', at: now, once: call, item: `${item}`, why, quotes, cites: null, tells: !isOwn && one.thread !== null });
});
/** The coordinator closes a question that was answered before. `cited`: that answer, or null when there is none for this computer. */
const close = (questions           , who      , call      , { item, cites }                                         , { now, isHeld, isCoordinator, cited }                                                                                                                                            )                         => once(questions, who, call, (book) => {
  const one = questionFor(who, book, `${item}`);
  if (!one || one.ended) return refuse('gone');
  if (!(isCoordinator === true)) return refuse('not-yours');
  if (cited === null || cites === item) return refuse('gone:cites');
  if (cited.isCopied) return refuse('went-back');
  return isHeld(one.asked) ? refuse('answered') : done({ kind: 'withdrawn', at: now, once: call, item: `${item}`, why: null, quotes: cited.says, cites: cited.mark, tells: one.thread !== null });
});
/** What became of the letter that says that a question was closed. */
const carriedEnd = (questions           , who      , item        , became        )                        =>
  questions.decide((book) => { const post = questionFor(who, book, item)?.ended?.post; return !post ? refuse('gone') : done(moved(post, became) === post ? [] : [{ kind: 'closing', item, ...became }]); });
return { mayEnd, withdraw, close, carriedEnd };
})();
partsOfThisVersion['src/questions/domain/return.ts'] = await (async () => {
const { minutesOf: minutesOf, QUESTIONS_ON: QUESTIONS_ON } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { after: after, openFor: openFor } = partsOfThisVersion['src/questions/domain/book.ts'];
const { isFinal: isFinal } = partsOfThisVersion['src/questions/domain/question.ts'];
/** What a desk that goes back to a copy makes of the questions in it. `lines` come behind all that was copied, `closed` names those that nobody may answer any more, and `alone` those that wait on though the computer from which they came is gone. */
/** An open question whose answer would order an act is closed: it may have been answered after the copy, and the act done. `whos`: one for each area, the computer of the desk by its name. */
function returned(whos                 , copied      , line              , isDecided                           )           {
  const open = whos.flatMap((who) => openFor(who, copied));
  const over = open.filter(({ asked }) => isFinal(asked) && !isDecided(asked)).map(({ asked }) => asked.item);
  const by = whos[0]?.computer ?? '';
  return {
    lines: [line, ...over.map((item)       => ({ kind: 'withdrawn', at: line.at, once: { on: by, id: `went-back-${line.at}-${item}`, sum: '' }, item, why: null, quotes: null, cites: null, tells: true }))],
    closed: inOrder(over), alone: inOrder(open.filter(({ asked, on }) => on === by && !over.includes(asked.item) && !isDecided(asked)).map(({ asked }) => asked.item)),
  };
}
const inOrder = (items                   ) => items.toSorted((one, other) => Number(one) - Number(other));
/** The highest number that was given out here in any area, by which everything of the copy is known. */
const lastIn = (_whos                 , { last }      )         => Math.max(0, ...last.values());
/** The rows of two areas begin this far apart, as a rule. */
const ROW = 10_000;
/**
 * By how much the numbers of every area begin higher after a return. `firsts`: where they began. All go up by the same, so none gets into the row of another one. With several areas it is a round number and the minutes,
 * or the first new number of one would tell how much another one has asked.
 */
function stepOf(firsts                   , line              )         {
  const least = Math.min(...firsts);
  const on = Math.max(line.last + 1, least) + QUESTIONS_ON - least;
  return (firsts.length === 1 ? on : Math.ceil(on / ROW) * ROW) + minutesOf(line);
}
return { returned, lastIn, stepOf };
})();
partsOfThisVersion['src/shared/domain/whole-copy.ts'] = await (async () => {
const { also: also, closed: closed, list: list, orNull: orNull, only: only, sum: sum, whole: whole } = partsOfThisVersion['src/shared/domain/closed.ts'];
/** What a copy of the whole desk consists of, in the order in which the desk reads it, so that whatever a line names is there. */
const COPIED = ['talk', 'answers', 'questions', 'people', 'settings']         ;
/** `lines`: how many a journal has. The settings are no journal. */
const PART = also(closed({ of: only(...COPIED), bytes: whole(0), lines: orNull(whole(0)), sha256: sum }), ({ of, lines }) => (of === 'settings') !== (lines === null) ? 'lines' : null);
const PARTS = list(PART, COPIED.length, COPIED.length);
/** What the desk says of itself and what stands beside the copy are the same: each part once and in this order, and each file that they name. */
const WHOLE_COPY = {
  parts: ((one, at = '') => {
    const wrong = PARTS(one, at);
    const other = wrong ? -1 : (one                    ).findIndex(({ of }, n) => of !== COPIED[n]);
    return other < 0 ? wrong : { at: `${at}[${other}].of`, why: 'kind' };
  })                ,
  files: list(closed({ sha256: sum, bytes: whole(1, 500_000_000) }), 50_000),
};
return { COPIED, WHOLE_COPY };
})();
partsOfThisVersion['src/questions/forms/wire.ts'] = await (async () => {
const { also: also, address: address, closed: closed, either: either, list: list, moment: moment, only: only, orNull: orNull, pageAddress: pageAddress, spelled: spelled, sum: sum, text: text, whole: whole, yesOrNo: yesOrNo } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { FOLDER: FOLDER } = partsOfThisVersion['src/shared/domain/spelled.ts'];
const { WENT_BACK: WENT_BACK } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { COPIED: COPIED, WHOLE_COPY: WHOLE_COPY } = partsOfThisVersion['src/shared/domain/whole-copy.ts'];
/**
 * All that goes between the desk and a computer that asks, carries letters or acts by an answer.
 *
 * A computer sends a call to `POST /computer`, signed like the request of a device: the headers `front-desk-device` (the public half of
 * its key), `front-desk-at` and `front-desk-signature`, over `readingText` of `shared/both/text.js` with the door `computer`. The desk
 * answers with a `Reply` of the same `do`, or with a `Refused`. Whoever the desk does not know gets the bytes of a page that is not there.
 *
 * Every field is there, and `null` stands where there is nothing. A field more is refused, and `at` names the place that does not fit.
 * Only a desk that went back to a copy says `went_back`, with when and to which: beside what it answers from then on, and in each answer that the copy held, which orders nothing any more.
 *
 * A call that changes something has an `id` that the computer makes up. When its answer was lost, the computer sends the same call with the
 * same `id`, and gets the answer of the first one. A question is never asked twice that way. A call that was refused has changed nothing, so
 * the same `id` may come again after it was mended.
 */
const FORM = 1;
/** In bytes: no call is larger, no answer to one, and no piece of a file. Files go beside a call. */
const CALL_MOST = 1_000_000;
const REPLY_MOST = 10_000_000;
const PIECE_MOST = 8_000_000;
/** So much of what somebody said in the thread of the coordinator goes in one call: letters of a text, files with it, letters of a name, and things said. What is longer is cut there. */
const THERE_MOST = { text: 100_000, files: 24, name: 200, said: 50 }         ;
const KINDS = ['decision', 'consent', 'steps']         ;
const id = spelled(/^[\w-]{16,64}$/);
const number = whole(1);
/** The name of a letter, which also stands in the thread: `141/2`, `C141` when somebody else closed the question, `W12` for words to the coordinator, `Q141` for the news of a question. */
const mark = spelled(/^(\d{1,9}\/\d{1,6}|[CWQ]\d{1,9})$/);
const name = text(120);
const print = spelled(/^1:[\da-f]{64}$/);
const key = spelled(/^[\w-]{1,2000}$/);
const line = text(300);
/** What a choice leads to, an advice, what stands still and what happens without an answer take more words. */
const effect = text(400);
/** A word that another file decides. */
const word = spelled(/^[a-z-]{1,40}$/);
/** By what name a computer knows one thing that is wrong there. */
const trouble = spelled(/^[\w.-]{1,64}$/);
/** The thread that asks, as T3 names it. Its title finds the one that took its place. */
const THREAD = closed({ id: text(200), title: name });
/** `goes_out`: the file goes out with the text of a consent. Any other lies there to be looked at. */
const FILE = closed({ name: text(200), sha256: sum, bytes: whole(1, 500_000_000), type: text(120), says: orNull(line), goes_out: yesOrNo });
/** A file with a later answer to words. */
const SENT_FILE = closed({ name: text(200), sha256: sum, bytes: whole(1, 500_000_000), type: text(120) });
const OPTION = closed({ choice: text(120), leads: effect, recommended: orNull(effect), preview: list(list(text(120), 2, 2), 8) });
const STEP = closed({ text: text(1000), open: orNull(address), copy: orNull(text(4000)) });
/** What only one kind has is empty at the others. `weight` is 0 when nothing waits for the answer, and 3 when work stands still. */
const QUESTION = also(closed({
  kind: only(...KINDS),
  /** The matter in a few words, for a list and a call. */
  short: text(45),
  /** One sentence: what is decided, agreed to or done. */
  text: line,
  context: text(20_000), details: orNull(text(20_000)),
  /** A decision: two to four answers. */
  options: list(OPTION, 4),
  /** A consent: the whole text letter for letter, where it goes and to whom. */
  agree: orNull(closed({ text: text(200_000), place: line, to: line })),
  /** What only the person can do, one after the other. */
  steps: list(STEP, 20),
  /** What happens once the text is agreed to or the steps are done. */
  does: orNull(line),
  files: list(FILE, 24), links: list(address, 12),
  weight: whole(0, 3), stands: orNull(effect), stands_short: orNull(text(25)),
  /** What the agent does until there is an answer, and what happens without one. */
  meanwhile: orNull(line), without: orNull(effect),
  /** Only an exact `false` lets a person answer without a finger. */
  permanent: yesOrNo, permanent_says: orNull(line),
  by: orNull(moment),
  /** A number that it had before. */
  was: orNull(text(20)),
}), (one) =>
  (one.kind === 'decision') !== (one.options.length > 1) || (one.kind !== 'decision' && one.options.length > 0) ? 'options'
  : (one.kind === 'consent') !== (one.agree !== null) ? 'agree'
  : (one.kind === 'steps') !== (one.steps.length > 0) ? 'steps'
  : one.kind === 'decision' && one.does !== null ? 'does'
  : one.kind !== 'consent' && one.files.some(({ goes_out }) => goes_out) ? 'files'
  : (one.kind === 'consent' && one.permanent === false) || (one.kind === 'steps' && !(one.permanent === false)) ? 'permanent'
  : (one.weight === 0) !== (one.stands === null) ? 'stands'
  : one.stands === null && one.stands_short !== null ? 'stands_short' : null);
/** A question as the desk keeps it. The page shows this, and the print covers all of it but `print`, `for` and `asks`. */
const ASKED = closed({ desk: name, area: name, item: spelled(/^\d{1,9}$/), project: name, kind: only(...KINDS), print, since: moment, asks: orNull(name), for: orNull(name), shown: QUESTION });
/** What a person gave, with the text that they signed. The computer that acts gives both to its own checker, with its own list of keys, and believes nothing else here. */
const anything                                          = (one, at = '') => typeof one === 'object' && one !== null && !Array.isArray(one) ? null : { at, why: 'kind' };
const PROOF = closed({ text: anything, signed: anything });
/**
 * One consent orders one act, and so does one answer that cannot be undone. `on` is the computer that took it. When that belongs to another area, only the area stands there, and `what` is null.
 * `late`: the person wanted it back after that. `done` is null while nobody knows that it was done, `known` is false when it is known that nobody knows, and its `on` said so.
 */
const USE = closed({ at: moment, on: name, what: orNull(line), late: yesOrNo, done: orNull(closed({ at: moment, known: yesOrNo, on: name })) });
/** It was taken back or a later one took its place, and since when. */
const ENDED = closed({ at: moment, why: only('taken-back', 'replaced') });
/** What stands nowhere until the desk goes back to a copy. */
const GONE_BACK = { went_back: WENT_BACK };
const ANSWER = closed({
  mark, person: name, at: moment,
  /** The question as it was when it was answered. */
  question: ASKED, proof: PROOF,
  ended: orNull(ENDED),
  use: orNull(USE),
  /** What the agent said beside it. */
  replies: list(closed({ at: moment, words: text(5000) }), 100),
}, GONE_BACK);
const COORDINATED = closed({ id: orNull(text(200)), title: name });
/** What a program hears that is no answer to a question. Words to the coordinator have a `to` and their signature. An answer that was taken back before its agent had it has neither: only its name is left, and that it ended. */
const BESIDE = also(closed({ mark, person: name, at: moment, question: orNull(only()), to: orNull(COORDINATED), proof: orNull(PROOF), ended: orNull(ENDED), use: orNull(only()), replies: list(only(), 0) }, GONE_BACK), (one) => (one.to === null) !== (one.proof === null) ? 'proof' : (one.to === null) !== (one.ended !== null) ? 'ended' : null);
const HEARD              = (one, at) => typeof one === 'object' && one !== null && 'question' in one && one.question === null ? BESIDE(one, at) : ANSWER(one, at);
/** The program that brings letters, by a name that no other one on its computer has: the carrier keeps its own over a restart, and whoever waits for one answer makes one up. */
const program = spelled(/^[\w-]{1,64}$/);
/** Where a letter stands. `begun`: `by` writes it into this thread now, or was cut while it did. Whoever finds its own there looks for the mark in the thread first, and leaves that of another alone. */
const WAY = closed({ state: only('waits', 'begun'), at: moment, on: orNull(name), by: orNull(program), thread: orNull(THREAD) });
const wordsMark = spelled(/^W\d{1,9}$/);
const LETTER_FOR = { mark, at: moment, way: WAY };
/** The thread that asked. The one of the coordinator is known by its title alone, for nobody asked from it. */
const FOR_THREAD = { ...LETTER_FOR, to: THREAD };
const FOR_COORDINATOR = { ...LETTER_FOR, to: COORDINATED };
/**
 * What was said in the thread of the coordinator, by the name that T3 gives it there: what the person typed, or the last message of a turn in which they wrote. Keys and passwords were blacked out where it was read.
 * `text` is null for files without a word, and of those only the names go.
 */
const SAID_THERE = also(closed({ id: text(500), by: only('typed', 'answered'), at: moment, text: orNull(text(THERE_MOST.text)), files: list(text(THERE_MOST.name), THERE_MOST.files) }), (one) => one.text === null && one.files.length === 0 ? 'text' : null);
const LETTER = either('kind', {
  /** An answer, to the thread that asked. */
  answer: closed({ kind: only('answer'), ...FOR_THREAD, answer: ANSWER }),
  /** An answer that had arrived was taken back before anything began. `of` names its letter. */
  back: closed({ kind: only('back'), ...FOR_THREAD, item: number, title: line, person: name, of: mark }),
  /** What kept this computer from calling an answer signed was the page alone, and it knows that page again. Its own checker says what the answer is worth now. `of` names the first letter. */
  clear: closed({ kind: only('clear'), ...FOR_THREAD, answer: ANSWER, of: mark }),
  /** Whoever has to answer put the question off: until this moment, or until they sit at a computer. */
  later: closed({ kind: only('later'), ...FOR_THREAD, item: number, until: orNull(moment) }),
  /** The coordinator closed a question that others had asked. That is no answer to it. `cites`: the answer to an earlier question because of which it was closed, as that person signed it. `quotes`: their words from a chat, which nobody signed. */
  closed: closed({ kind: only('closed'), ...FOR_THREAD, item: number, title: line, why: orNull(line), quotes: orNull(text(20_000)), cites: orNull(ANSWER) }, /** The return closed it, for its answer orders nothing any more. */ GONE_BACK),
  /** Words that a person wrote to the coordinator, signed. */
  words: closed({ kind: only('words'), ...FOR_COORDINATOR, person: name, proof: PROOF }),
  /** A question was asked, for the coordinator to know. */
  news: closed({ kind: only('news'), ...FOR_COORDINATOR, item: number, project: name, title: line }),
});
/** A row of the list of the threads of one computer. `working`: since when it works. `talked`: when the person last talked there. */
const ROW = closed({
  id: text(200), title: text(200), group: orNull(closed({ id: text(200), name: text(200) })), project: orNull(text(200)),
  lead: yesOrNo, child: yesOrNo, closed: yesOrNo, working: orNull(moment), asks: yesOrNo, talked: orNull(moment),
});
/** What the person said in a turn. Of words from the page only the mark goes, for the desk has them. */
const SAID_IN_TURN = also(closed({ id: text(500), at: moment, by: only('page', 'typed', 'maya'), mark: orNull(wordsMark), text: orNull(text(THERE_MOST.text)) }, /** T3 gave these words to the agent as the answer to a question in its own window. */ { answered: yesOrNo }), (one) => (one.by === 'page') !== (one.mark !== null) ? 'mark' : (one.by === 'page') !== (one.text === null) ? 'text' : null);
const WRITTEN = closed({ id: text(500), at: moment, text: text(20_000) });
/** A turn in which the person said something. `last` comes when it has ended, and `before` where others wrote into it after the person. */
const TURN = closed({ id: text(500), state: only('waits', 'held', 'cancelled', 'works', 'asks', 'ended', 'stopped'), since: moment, said: list(SAID_IN_TURN, THERE_MOST.said), last: orNull(WRITTEN), before: orNull(WRITTEN) });
const WRITES = { form: only(FORM), id };
const READS = { form: only(FORM) };
/** What versions up to 0.1.5 could say here when a desk moved. A computer and a desk of theirs refuse a call without the field, so it goes along and says nothing. */
const NOTHING             = (one, at = '') => one === null ? null : { at, why: 'kind' };
/** Behind which one the next part of the answers begins. */
const PLACE = closed({ at: moment, mark });
const CALL = either('do', {
  /** Asks. The files are named only; what the desk lacks of them it says as `no-file`, and once they are brought the same call goes again. */
  ask: closed({ do: only('ask'), ...WRITES, project: name, thread: orNull(THREAD), for: orNull(name), question: QUESTION, put_off: NOTHING }),
  /** A new wording in the place of the one with this print. Only the thread that asked may do it, or the one that took its place. */
  change: closed({ do: only('change'), ...WRITES, item: number, print, thread: orNull(THREAD), question: QUESTION }),
  /** Takes a question back, for the thread that asked or for the coordinator. `quotes` holds the exact words of the person, when they had settled it in a chat. */
  withdraw: closed({ do: only('withdraw'), ...WRITES, item: number, thread: orNull(THREAD), why: line, quotes: orNull(text(5000)), crossing: NOTHING }),
  /** The coordinator closes a question that was answered before, at the question `cites`. Whoever asked gets a letter with that answer. */
  close: closed({ do: only('close'), ...WRITES, item: number, thread: orNull(THREAD), cites: number }),
  /** Says something beside an answer. With `settled` nothing is left to answer; without it a question that was answered waits again. A desk before 0.1.20 refuses a call with `settled`. With a mark `W` it answers words after their turn, calls, and names the thread that says it, and it may bring files. A desk before 0.1.17 refuses a call with `files`, so none goes without one. */
  reply: closed({ do: only('reply'), ...WRITES, mark, words: text(5000) }, { thread: THREAD, files: list(SENT_FILE, 24, 1), settled: only(true) }),
  /**
   * Uses an answer up, just before the one act that it orders: a consent, or an answer that cannot be undone. `agreed` is the SHA-256 of all that is about to go out, as `sentText` spells it, and null at a decision.
   * `answer` is that of the signed text that this computer has checked: when another answer stands there now, nothing is taken. The same call gets the same yes again, unless the person wanted it back meanwhile.
   */
  use: closed({ do: only('use'), ...WRITES, mark, agreed: orNull(sum), answer: sum, what: line }),
  /** The act was done, which only the computer that took the answer can say, or nobody can tell, which the one that asked may say too. */
  done: closed({ do: only('done'), ...WRITES, mark, known: yesOrNo }),
  /** The coordinator says something to the person, outside an answer. */
  say: closed({ do: only('say'), ...WRITES, thread: THREAD, text: text(20_000) }),
  /** What was said in the thread of the coordinator, from the one computer where that works. It says each thing under the same name again, so twice is as good as once. */
  talk: closed({ do: only('talk'), ...READS, said: list(SAID_THERE, THERE_MOST.said, 1) }),
  /** A message that something is wrong, from a computer that the settings name for it. The same name from the same computer calls once until it is over; what comes meanwhile takes the place of its words. A desk before 0.1.18 calls at night only for one with `night`, which is why it is still sent. */
  alarm: closed({ do: only('alarm'), ...WRITES, name: trouble, from: name, since: moment, text: text(1000), night: yesOrNo }),
  /** What was wrong under this name on this computer is over. It calls nobody. */
  over: closed({ do: only('over'), ...WRITES, name: trouble }),
  /**
   * Eight new digits by which a first key of whoever runs the page comes in, once and within 15 minutes. The computer makes them up, and the desk hears their SHA-256 alone. While a key of theirs opens the page nothing happens, unless `again` takes all of them away.
   * Only for a computer that the settings name for it.
   */
  'first-key': closed({ do: only('first-key'), ...WRITES, digits: sum, again: yesOrNo }),
  /** Lets a letter go out once more that a computer had begun and never ended. Only after somebody has looked into the thread. */
  release: closed({ do: only('release'), ...WRITES, mark }),
  /** The questions that nobody has decided, by their numbers. `after` goes on behind the last one that came. */
  list: closed({ do: only('list'), ...READS, project: orNull(name), thread: orNull(text(200)), after: orNull(number) }),
  /** One question with everything that became of it. */
  show: closed({ do: only('show'), ...READS, item: number }),
  /** Words to the coordinator once more, by the name of their letter, for the computer where that works. */
  words: closed({ do: only('words'), ...READS, mark: wordsMark }),
  /**
   * A consent of another area, for a computer that the settings name for it, before it takes that with `use`. It changes nothing. `agreed` is the sum of all that is about to go out: text, place, recipient and files.
   * When that is not what was asked, to the letter, the answer is that of a number that never was.
   */
  look: closed({ do: only('look'), ...READS, item: number, agreed: sum }),
  /** Older ones by their words, the newest first. `before` goes on from the last one that came. */
  find: closed({ do: only('find'), ...READS, words: text(200), before: orNull(number) }),
  /** Every answer of the area that came or ended since this moment, for a program that checks it by itself. Only for a computer that the settings name for it. */
  answers: closed({ do: only('answers'), ...READS, since: moment, after: orNull(PLACE) }),
  status: closed({ do: only('status'), ...READS }),
  /** What a copy of the whole desk consists of now, for the one computer that the settings name for it. */
  copy: closed({ do: only('copy'), ...READS }),
  /** What came of a try to copy it: whether that copy was read back and found whole, when the last one that was had begun, and the folder on that computer. */
  copied: closed({ do: only('copied'), ...READS, held: yesOrNo, copied: orNull(moment), where: spelled(FOLDER) }),
  /** The list of the threads of this computer, for a desk that asked for it in its reply to `round`: the open ones, or all of them for a search. */
  threads: closed({ do: only('threads'), ...READS, list: only('open', 'all'), rows: list(ROW, 5000) }),
  /** The turns of one thread that the desk asked for, the oldest first. `earlier`: whether there are more before them. */
  turns: closed({ do: only('turns'), ...READS, thread: text(200), turns: list(TURN, 100), earlier: yesOrNo }),
  /** The round of a carrier: what it says of itself, and what it gets. `talks` comes only from a computer whose settings let the page talk with its threads: the id that T3 gave it, and the sum of the list that it sent last. `counts` names each key that the desk gave, with the word of its own checker or null when it counts. `doubt` is what it thinks of the page. `working` is null where the coordinator does not live. */
  round: closed({ do: only('round'), ...READS, counts: list(closed({ key, why: orNull(word) }), 200), doubt: orNull(closed({ why: word, since: moment, until: orNull(moment) })), working: orNull(yesOrNo) }, { talks: closed({ environment: text(200), list: orNull(sum) }) }),
  /** What became of a letter. `begun` is said before it is written into the thread, `ended` after, `read` when the thread began to work on it, and `no-thread` when none is open.
   * Once `by` has begun it, everybody else is refused with `begun` and hears who has it.
   * `thread` is null with `begun` and `ended` when a program that waited for the answer took it. `doubt` comes with `begun`: why this computer does not call the answer signed, by its own checker and its own look at the page, or null.
   * `moved`: the thread is on another computer now. `thread` names it there, and `on`, which stands with this word alone, is the id that T3 gave that computer. */
  letter: also(closed({ do: only('letter'), ...READS, mark, became: only('begun', 'ended', 'read', 'no-thread', 'taken-back', 'moved'), by: program, thread: orNull(THREAD), doubt: orNull(word) }, { on: text(200) }),
    (one) => (one.became === 'moved') !== (one.on !== undefined) ? 'on' : one.became === 'moved' && one.thread === null ? 'thread' : null),
});
const SAID = { form: only(FORM), ok: only(true) };
const QUIET = closed(SAID);
/** All that is needed to work the print out anew where the question was asked. */
const ONE = closed({ ...SAID, item: number, print, desk: name, area: name, project: name, since: moment });
const LINE = { item: number, project: name, kind: only(...KINDS), short: text(45), text: line, since: moment, asks: orNull(name), was: orNull(text(20)) };
/** An entry of a person's list of keys, in the form of docs/signed-answer.md, part 5. Only the computer's own checker says whether it counts. */
const KEY = closed({ person: name, entry: anything });
const REPLIES = {
  ask: ONE, change: ONE, withdraw: QUIET, close: QUIET, reply: QUIET, use: QUIET, done: QUIET, say: QUIET, talk: QUIET, release: QUIET, letter: QUIET, copied: QUIET, threads: QUIET, turns: QUIET,
  /** What comes of it: it calls now, or nobody, for no device of theirs can be called; `stood`: it was there already and calls no second time. `at-7` comes only from a desk before 0.1.18. */
  alarm: closed({ ...SAID, calls: only('now', 'at-7', 'nobody', 'stood') }),
  /**
   * `until`: so long the digits are good at `address`. It is null when somebody runs the page already, and `runs` says since when and with how many keys.
   * `taken`: the keys that were taken away for these digits, with how many answers each had given and the 20 digits by which a computer that acts knows it, for it counts there until somebody ends it there.
   */
  'first-key': also(closed({ ...SAID, address: pageAddress, until: orNull(moment), runs: orNull(closed({ since: moment, keys: whole(1) })), taken: list(closed({ at: moment, answers: whole(0), digits: spelled(/^\d{20}$/) }), 200) }), (one) => (one.until === null) !== (one.runs !== null) ? 'runs' : null),
  /** Whether anything was wrong under this name. */
  over: closed({ ...SAID, was: yesOrNo }),
  /** How the consent stands, and since when. Only one that was given comes with its answer, with the words of the person in it; those of a refusal stay in their area. `begun`: another computer took it. */
  look: also(closed({ ...SAID, stands: only('agreed', 'refused', 'words', 'begun', 'taken-back', 'over', 'waits'), at: orNull(moment), answer: orNull(closed({ mark, person: name, at: moment, proof: PROOF }, GONE_BACK)) }, GONE_BACK), (one) => (one.stands === 'agreed') !== (one.answer !== null) ? 'answer' : null),
  /** `state`: nobody reads it, but a computer of 0.1.5 refuses a list without it. `put_off`: until when whoever has to answer it put it off. `answered_back`: they wrote and chose nothing, so it still waits for its agent or for them. */
  list: closed({
    ...SAID, more: yesOrNo,
    questions: list(closed({ item: number, project: name, asks: orNull(name), for: orNull(name), since: moment, thread: orNull(THREAD), shown: QUESTION, state: sum, put_off: orNull(moment), answered_back: orNull(closed({ at: moment, person: name, words: text(20_000) })) }), 100),
  }),
  show: closed({
    /** The last ten answers, the newest at the end. */
    ...SAID, question: ASKED, thread: orNull(THREAD), answers: list(ANSWER, 10),
    /** Null while it waits, or while its answer may still be taken back within the first seconds. */
    ended: orNull(closed({ at: moment, why: only('answered', 'withdrawn', 'settled-in-a-chat', 'answered-before'), says: orNull(line), quotes: orNull(text(20_000)), /** The number of the question that was answered before. */ cites: orNull(number) })),
  }, { ...GONE_BACK, /** The question was in the copy, so no answer to it orders anything there is to take. It stands here, for the print covers the question itself. */ question_went_back: only(true) }),
  find: closed({ ...SAID, found: list(closed({ ...LINE, answered: orNull(closed({ mark, person: name, at: moment, choice: orNull(text(120)), words: orNull(text(20_000)) }, GONE_BACK)) }), 20), more: yesOrNo }),
  /** The oldest first. `next` is null at the end. */
  answers: closed({ ...SAID, answers: list(HEARD, 100), next: orNull(PLACE) }, GONE_BACK),
  /** `open` is false while the desk takes no new question. */
  status: closed({ ...SAID, at: moment, desk: name, area: name, computer: name, open: yesOrNo, waits: whole(0) }, { /** Only for the computer of the desk: why the page opens for nobody, and the computers of other areas that the list of the desk does not name. */ page: only('no-list', 'no-address'), opens_on: list(closed({ computer: name, area: name, from: line }), 200) }),
  words: closed({ ...SAID, mark: wordsMark, person: name, at: moment, proof: PROOF }),
  /** `talks` goes only to a computer that sent it: which list it is to send, which threads it is to read, and in how many ms it is to come again.
   * `talk` is null everywhere but on the computer where the coordinator works. `title` is that of its thread as the settings of the desk have it, which that computer only holds against its own; `since`: until when the desk knows that thread, or null when nothing came from there yet. */
  round: closed({ ...SAID, at: moment, letters: list(LETTER, 20), keys: list(KEY, 200), talk: orNull(closed({ title: name, since: orNull(moment) })) }, { ...GONE_BACK, talks: closed({ list: only('no', 'open', 'all'), read: list(closed({ thread: text(200), turns: whole(1, 100), after: orNull(text(500)) }), 100), next_ms: whole(100, 60_000) }) }),
  /** `at`: the hour of the desk when it began to read, by which the copy is known from then on. `lines` is null for the settings alone. */
  copy: closed({ ...SAID, at: moment, ...WHOLE_COPY }),
}                                                     ;
/**
 * Why a call changed nothing.
 * `bad-call`: it does not fit the form, and `at` says where. `other-call`: the `id` was used for something else. `gone`: nothing of that number or
 * mark is here. `answered`, `changed`, `ended`: something was faster. `no-consent`: this answer orders nothing that could be used up. `other-text`: another text was agreed to.
 * `used`: it has ordered its one act. `stopped`: it has, and since then the person wanted it back, so not even the call that took it gets a yes any more. `begun`: another program brings this letter, and `holder` names it. `not-yours`: the settings of the desk do not let this computer or this thread do that. `no-file`: `files` names
 * what has to be brought first. `went-back`: the desk went back to a copy that held this, so it orders nothing any more. `no-room` and `full`: the desk has no place for more files, or for more questions. `closed`: it takes no new questions. `no-disk`: it could not write.
 */
const REFUSALS = ['bad-call', 'other-call', 'gone', 'answered', 'changed', 'ended', 'no-consent', 'other-text', 'used', 'stopped', 'begun', 'not-yours', 'no-file', 'no-room', 'full', 'closed', 'no-disk', 'went-back']         ;
const REFUSED = closed({ form: only(FORM), ok: only(false), refused: only(...REFUSALS), at: orNull(text(300)), why: orNull(only('missing', 'unknown', 'kind', 'short', 'long')), files: list(sum, 24), holder: orNull(closed({ on: name, by: program, since: moment, thread: orNull(THREAD) })) });
/**
 * A piece of a file goes to `POST /computer/bring` with the door `computer-bring`: this line, a line feed, and the bytes. All but the last are of `PIECE_MOST`, `part` counts from 0.
 * It is answered like a call without an `id`; the same piece may come twice.
 */
const BRING = closed({ form: only(FORM), sha256: sum, part: whole(0, 249) });
/** `POST /computer/piece`, with the door `computer-piece`, gives the bare bytes of a file that lies beside a question or an answer, or nothing. */
const PIECE = closed({ form: only(FORM), sha256: sum, from: whole(0), bytes: whole(1, PIECE_MOST) });
/** The same door gives a piece of a copy, to the one computer that may have it. A journal that grew meanwhile only fits its sum no more. `sha256` stands with a file alone. */
const COPY_PIECE = also(closed({ form: only(FORM), of: only(...COPIED, 'file'), sha256: orNull(sum), from: whole(0), bytes: whole(1, PIECE_MOST) }), ({ of, sha256 }) => (of === 'file') !== (sha256 !== null) ? 'sha256' : null);
return { FORM, CALL_MOST, REPLY_MOST, PIECE_MOST, THERE_MOST, KINDS, QUESTION, CALL, REPLIES, REFUSALS, REFUSED, BRING, PIECE, COPY_PIECE };
})();
partsOfThisVersion['src/questions/offers.ts'] = await (async () => {

return { ask: partsOfThisVersion['src/questions/acts/ask.ts'].ask, carried: partsOfThisVersion['src/questions/acts/ask.ts'].carried, change: partsOfThisVersion['src/questions/acts/ask.ts'].change, openQuestions: partsOfThisVersion['src/questions/acts/ask.ts'].openQuestions, MOST: partsOfThisVersion['src/questions/acts/ask.ts'].MOST, carriedEnd: partsOfThisVersion['src/questions/acts/end.ts'].carriedEnd, close: partsOfThisVersion['src/questions/acts/end.ts'].close, mayEnd: partsOfThisVersion['src/questions/acts/end.ts'].mayEnd, withdraw: partsOfThisVersion['src/questions/acts/end.ts'].withdraw, afterQuestions: partsOfThisVersion['src/questions/domain/book.ts'].after, closedBy: partsOfThisVersion['src/questions/domain/book.ts'].closedBy, closingOf: partsOfThisVersion['src/questions/domain/book.ts'].closingOf, consentFor: partsOfThisVersion['src/questions/domain/book.ts'].consentFor, isNews: partsOfThisVersion['src/questions/domain/book.ts'].isNews, NO_QUESTIONS: partsOfThisVersion['src/questions/domain/book.ts'].EMPTY, itemOf: partsOfThisVersion['src/questions/domain/book.ts'].itemOf, newsOf: partsOfThisVersion['src/questions/domain/book.ts'].newsOf, nextFor: partsOfThisVersion['src/questions/domain/book.ts'].nextFor, openFor: partsOfThisVersion['src/questions/domain/book.ts'].openFor, questionFor: partsOfThisVersion['src/questions/domain/book.ts'].questionFor, lastIn: partsOfThisVersion['src/questions/domain/return.ts'].lastIn, questionsReturned: partsOfThisVersion['src/questions/domain/return.ts'].returned, stepOf: partsOfThisVersion['src/questions/domain/return.ts'].stepOf, inOrder: partsOfThisVersion['src/questions/domain/question.ts'].inOrder, isWhole: partsOfThisVersion['src/questions/domain/question.ts'].isWhole, isFinal: partsOfThisVersion['src/questions/domain/question.ts'].isFinal, printOf: partsOfThisVersion['src/questions/domain/question.ts'].printOf, readQuestions: partsOfThisVersion['src/questions/forms/questions.ts'].readLine, writeQuestions: partsOfThisVersion['src/questions/forms/questions.ts'].writeLine, BRING: partsOfThisVersion['src/questions/forms/wire.ts'].BRING, CALL: partsOfThisVersion['src/questions/forms/wire.ts'].CALL, CALL_MOST: partsOfThisVersion['src/questions/forms/wire.ts'].CALL_MOST, COPY_PIECE: partsOfThisVersion['src/questions/forms/wire.ts'].COPY_PIECE, KINDS: partsOfThisVersion['src/questions/forms/wire.ts'].KINDS, PIECE_OF: partsOfThisVersion['src/questions/forms/wire.ts'].PIECE, PIECE_MOST: partsOfThisVersion['src/questions/forms/wire.ts'].PIECE_MOST, QUESTION: partsOfThisVersion['src/questions/forms/wire.ts'].QUESTION, REFUSED: partsOfThisVersion['src/questions/forms/wire.ts'].REFUSED, REPLIES: partsOfThisVersion['src/questions/forms/wire.ts'].REPLIES, REPLY_MOST: partsOfThisVersion['src/questions/forms/wire.ts'].REPLY_MOST, THERE_MOST: partsOfThisVersion['src/questions/forms/wire.ts'].THERE_MOST };
})();
partsOfThisVersion['src/asking/acts/call.ts'] = await (async () => {
const { CALL: CALL, CALL_MOST: CALL_MOST, REFUSED: REFUSED, REPLIES: REPLIES } = partsOfThisVersion['src/questions/offers.ts'];
/** What a call says beside its name and its form. */
/** Why a call brought nothing. `mend`: it never left, for the desk could not read it. */
const not = (one         ) => ({ ok: false         , not: one });
/** What the desk says to a call, read by the form that both sides share. */
function heard                       (what    , bytes                   )                     {
  if (typeof bytes === 'string') return not({ is: bytes });
  let said         ;
  try { said = JSON.parse(new TextDecoder().decode(bytes)); } catch (error) { if (error instanceof SyntaxError) return not({ is: 'other-version' }); throw error; }
  if (REFUSED(said) === null) return not({ is: 'refused', refused: said            });
  return REPLIES[what](said) === null ? { ok: true, value: said                } : not({ is: 'other-version' });
}
/** The replies in which a desk that went back to a copy says so. */
const SAYS_BACK                          = new Set(['round', 'show', 'look', 'answers']         );
/** Sends one call to the desk. `id` stands in one that changes something. */
async function callDesk                       (to                                    , what    , more          , id         , /** The thread of this call and how it stands, which a desk that does not look for it passes over. */ about         )                              {
  const whole = { do: what, form: 1, ...id === undefined ? {} : { id }, ...more };
  const wrong = CALL(whole);
  if (wrong) return not({ is: 'mend', mends: [{ ...wrong, typed: true }] });
  const body = new TextEncoder().encode(JSON.stringify(whole));
  if (body.length > CALL_MOST) return not({ is: 'mend', mends: [{ at: '', why: 'long' }] });
  const came = heard(what, await to.send('computer', body, about));
  if (!came.ok || !SAYS_BACK.has(what)) return came;
  const wrongDesk = await to.believes((came.value                            ).went_back ?? null);
  return wrongDesk === null ? came : not(wrongDesk);
}
return { heard, callDesk };
})();
partsOfThisVersion['src/asking/domain/asked.ts'] = await (async () => {
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/**
 * What a computer remembers of its own calls, of the questions that it asked and of the answers that it saw.
 *
 * `sent`, `left`, `heard`: a call that changes something, by the sum of all that it says and the name under which it goes to the desk.
 * `by` is the run of the program that wrote the line. It writes `sent` before the call leaves, then `heard` once the desk has said what
 * became of it, or `left` when it gave up and nobody knows. `asked`: a question that went out from here, by the print that this computer
 * worked out itself, and the thread that asked. `good`: an answer that was found to be signed by a person, by the sum of what was signed,
 * when it was given, with a finger or in an open session, and on which page. It stays good here when the key ends later. `printed`: whoever typed `use` has read here what stands beside this answer. Only its sum stands there, never the words. `used`: such an answer was used up here for the one act that it orders, written before anybody hears a yes.
 * `brought`: a letter with an answer or with words of a person, before it goes into a thread, by its mark, the sum of what was signed, and the sum of the whole letter.
 */
/** Into which thread a letter went, beside the line `brought` of it. Version 0.1.0 wrote no such thing down. */
/** No run of the program works longer than this on one call. After it the run was cut, and another one may go on. */
const RUNS_MOST = 3 * MINUTE;
const mayStillRun = ({ at }                , now        ) => Math.abs(between(at, now)) < RUNS_MOST;
/**
 * Whose turn it is with this very call: the first run that said so, until it ends or may no longer run. `id`: the name under which it
 * went out before, when nobody has heard what became of it. The desk counts one name once.
 */
function holderOf(lines                 , sum        , now        )                                             {
  let [holder, id] = [null               , null                 ];
  for (const line of lines) {
    if (!('sum' in line) || line.sum !== sum) continue;
    if (line.kind === 'sent') { if (holder === null || !mayStillRun(holder, line.at)) [holder, id] = [line, line.id]; continue; }
    if (line.by === holder?.by) holder = null;
    if (line.kind === 'heard' && line.id === id) id = null;
  }
  return { holder: holder !== null && mayStillRun(holder, now) ? holder : null, id };
}
const at =                                            (lines                 , kind      , { desk, item }       ) =>
  lines.filter((line)                                        => line.kind === kind && 'desk' in line && line.desk === desk && line.item === item);
/** The print of the question that this computer asked under this number, as it was worded last. Null when somebody else asked it. */
const askedAs = (lines                 , place       )                => at(lines, 'asked', place).at(-1)?.print ?? null;
/** When this computer asked it in just these words for the first time, or null when it did not. */
const askedFirst = (lines                 , place       , print        )                => at(lines, 'asked', place).find((line) => line.print === print)?.at ?? null;
/** Whether the question was asked from here by this very thread, or by a session without one when nobody has a thread. */
const isAskerOf = (lines                 , place       , mine                       )          => { const line = at(lines, 'asked', place).at(-1); return line !== undefined && line.thread?.id === mine?.id; };
/**
 * Whether this computer has seen a later answer to the same question: a letter, a line beside it or a use. The desk counts the answers of a question up, and no hour says which is the later one.
 * Only what stands behind the line that asked it as it reads now counts, for a desk that lost its folder begins to count anew.
 */
function isOvertaken(lines                 , place       , mark        )          {
  const print = askedAs(lines, place);
  const from = lines.findIndex((line) => line.kind === 'asked' && line.desk === place.desk && line.item === place.item && line.print === print);
  const number = (one        ) => { const [item, n] = one.split('/'); return item === place.item ? Number(n) : 0; };
  return lines.slice(Math.max(from, 0)).some((line) => 'mark' in line && line.desk === place.desk && number(line.mark) > number(mark));
}
/** Whether the same words, of the same moment, came into a thread here under another mark. */
const cameBefore = (lines                 , { desk, mark }                                , signed        )          => lines.some((line) => line.kind === 'brought' && line.desk === desk && line.signed === signed && line.mark !== mark);
/** The threads for which this computer wrote down the letter with this mark in which this was signed. Whether it stands there they say themselves. */
const threadsOf = (lines                 , { desk, mark }                                , signed        )                    => lines.filter((line) => line.desk === desk && line.mark === mark && line.signed === signed).map(({ thread }) => thread);
/** Whether the letter with this mark in which this was signed is written down here without a thread, as version 0.1.0 did it. Then it may stand in any. */
const isWithoutThread = (lines                 , into                 , { desk, mark }                                , signed        )          =>
  lines.some((line) => line.kind === 'brought' && line.desk === desk && line.mark === mark && line.signed === signed && !into.some(({ letter }) => letter === line.letter));
/** Whether this very letter is written down for this very thread. */
const isWrittenDown = (lines                 , letter        , thread        )          => lines.some((line) => line.letter === letter && line.thread === thread);
/** What was signed in a letter that this computer has brought for this desk, by the sum of the whole letter, or null for any other text. */
const signedIn = (lines                 , desk        , letter        )                => lines.flatMap((line) => line.kind === 'brought' && line.desk === desk && line.letter === letter ? [line.signed] : [])[0] ?? null;
/** All letters of a person that this computer has brought, by the sum of each. */
const broughtHere = (lines                 )                      => new Set(lines.flatMap((line) => line.kind === 'brought' ? [line.letter] : []));
/** Whether the words and files beside this very answer were printed here before. */
const wasPrinted = (lines                 , place       , answer        )          => at(lines, 'printed', place).some((line) => line.answer === answer);
/** The name of the answer to this question that was used up here last. */
const usedLast = (lines                 , place       )                => at(lines, 'used', place).at(-1)?.mark ?? null;
/**
 * The act for which this answer was used up here, and whether the run that did it came to its end. Of two at one time the first one counts.
 * `cut`: it said yes to somebody, or it was cut just before, and nobody can tell which.
 */
function usedFor(lines                 , place       , answer        , now        ) {
  const line = at(lines, 'used', place).find((one) => one.answer === answer);
  if (!line) return null;
  const isOver = lines.some((one) => one.kind === 'heard' && one.by === line.by);
  return { ...line, end: isOver ? 'over'          : mayStillRun(line, now) ? 'runs'          : 'cut'          };
}
return { RUNS_MOST, holderOf, askedAs, askedFirst, isAskerOf, isOvertaken, cameBefore, threadsOf, isWithoutThread, isWrittenDown, signedIn, broughtHere, wasPrinted, usedLast, usedFor };
})();
partsOfThisVersion['src/asking/forms/asked.ts'] = await (async () => {
const { closed: closed, either: either, moment: moment, only: only, orNull: orNull, pageAddress: pageAddress, second: second, spelled: spelled, sum: sum, text: text } = partsOfThisVersion['src/shared/domain/closed.ts'];
/** `asked.jsonl` on every computer that asks and acts, one line for each thing, never changed and never taken out. Whatever changes something stands there before it goes to the desk. */
const FORM = 1;
const ASKED = 'asked.jsonl';
const name = spelled(/^[\w-]{16,64}$/);
const CALL = { form: only(FORM), at: moment, sum, id: name, by: name };
const PLACE = { form: only(FORM), at: moment, desk: text(120), item: spelled(/^\d{1,9}$/) };
const ANSWER = { ...PLACE, mark: spelled(/^\d{1,9}\/\d{1,6}$/), answer: sum };
/** The print of a question. */
const PRINT = /^1:[\da-f]{64}$/;
/** The mark of a letter in which something signed stands. */
const MARK = /^(?:W\d{1,9}|\d{1,9}\/\d{1,6})$/;
const LINE = either('kind', {
  sent: closed({ kind: only('sent'), ...CALL }), left: closed({ kind: only('left'), ...CALL }), heard: closed({ kind: only('heard'), ...CALL }),
  asked: closed({ kind: only('asked'), ...PLACE, print: spelled(PRINT), thread: orNull(closed({ id: text(200), title: text(120) })) }),
  good: closed({ kind: only('good'), ...ANSWER, given: second, strength: only('finger', 'session'), page: pageAddress }),
  brought: closed({ kind: only('brought'), form: only(FORM), at: moment, desk: text(120), mark: spelled(MARK), signed: sum, letter: sum }),
  printed: closed({ kind: only('printed'), ...ANSWER }),
  used: closed({ kind: only('used'), ...ANSWER, what: text(300), by: name }),
});
const writeLine = (line      ) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may be an answer that overtook another one, so whoever checks an answer does not pass it over. */
function readLine(written        )              {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...line } = said                           ;
  return line;
}
return { FORM, ASKED, PRINT, MARK, writeLine, readLine };
})();
partsOfThisVersion['src/asking/forms/brought.ts'] = await (async () => {
const { closed: closed, moment: moment, only: only, spelled: spelled, sum: sum, text: text } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { MARK: MARK } = partsOfThisVersion['src/asking/forms/asked.ts'];
/** `brought.jsonl` beside `asked.jsonl`: into which thread each letter with something signed went. It is a file of its own, for version 0.1.0 reads `asked.jsonl` too, and would call no answer signed with a line there that it does not know. */
const FORM = 1;
const BROUGHT = 'brought.jsonl';
const LINE = closed({ form: only(FORM), at: moment, desk: text(120), mark: spelled(MARK), signed: sum, letter: sum, thread: text(200) });
const writeInto = (line      ) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may name the thread in which the very same words stand, so nobody passes it over. */
function readInto(written        )              {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...line } = said                           ;
  return line;
}
return { FORM, BROUGHT, writeInto, readInto };
})();
partsOfThisVersion['src/asking/forms/talks.ts'] = await (async () => {
const { closed: closed, moment: moment, only: only, orNull: orNull, spelled: spelled, text: text } = partsOfThisVersion['src/shared/domain/closed.ts'];
/**
 * `talks.jsonl` beside `asked.jsonl`: what became of words for a thread. A file of its own, for the version before takes a line that it does not
 * know in the two others for damage. `sending` stands before the words are handed in, `answered` when T3 gave them to a question of the thread,
 * `told` when its agent has heard that this was no answer. `replied` stands once its agent has written a later answer to the mark,
 * `reminded` once the agent was told that one is still awaited.
 *
 * `listed.json` beside it: when the carrier last read the list of threads for the page.
 */
const FORM = 1;
const LINE = closed({ form: only(FORM), at: moment, mark: spelled(/^W\d{1,9}$/), thread: text(200), turn: orNull(text(500)), delivery: only('sending', 'queued', 'started', 'answered', 'told', 'replied', 'reminded') });
const writeNote = (note      ) => JSON.stringify({ form: FORM, ...note });
/** Null for a line that this version cannot read. Nothing but what the person is shown hangs on one. */
function readNote(written        )              {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...note } = said                           ;
  return note;
}
const LISTED = 'listed.json';
const READ = closed({ form: only(FORM), at: moment });
const writeListed = (at        ) => JSON.stringify({ form: FORM, at });
/** Null when this version cannot read it. */
function readListed(written        )                {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return READ(said) === null ? (said                  ).at : null;
}
return { FORM, writeNote, readNote, LISTED, writeListed, readListed };
})();
partsOfThisVersion['src/asking/acts/remember.ts'] = await (async () => {
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { holderOf: holderOf, usedFor: usedFor } = partsOfThisVersion['src/asking/domain/asked.ts'];
const { readLine: readLine, writeLine: writeLine } = partsOfThisVersion['src/asking/forms/asked.ts'];
const { readInto: readInto, writeInto: writeInto } = partsOfThisVersion['src/asking/forms/brought.ts'];
const { readNote: readNote, writeNote: writeNote } = partsOfThisVersion['src/asking/forms/talks.ts'];
/** Another run of the program is at this very call, since then. */
/** Every line of a journal here, or why nobody can tell. */
async function allIn   (journal         , reads                            )                                                      {
  const lines = await journal.lines();
  if (lines === 'could not ask') return lines;
  const read = lines === 'nothing there' ? [] : lines.map(reads);
  const known = read.filter((line) => line !== null);
  return known.length === read.length ? known : 'damaged';
}
/** What this computer remembers, or why it cannot tell. */
const remembered = (journal         ) => allIn(journal, readLine);
/** Into which threads its letters went, or why it cannot tell. */
const threadsIn = (journal         ) => allIn(journal, readInto);
/** What became of words for threads. A line that nobody can read says nothing. */
async function talksIn(journal         )                                             {
  const lines = await journal.lines();
  if (lines === 'could not ask') return lines;
  return lines === 'nothing there' ? [] : lines.flatMap((line) => readNote(line) ?? []);
}
const noteTalk = async (journal         , note      )                                        => await journal.add(writeNote(note)) === 'written' ? 'written' : 'not remembered';
const noteThread = async (journal         , line      )                                        => await journal.add(writeInto(line)) === 'written' ? 'written' : 'not remembered';
const note = async ({ journal }                         , line      )                                        => await journal.add(writeLine(line)) === 'written' ? 'written' : 'not remembered';
/**
 * Takes this call for one run of the program, before it goes out. Whoever types the same again after a cut or a silence gets the name of
 * the first one, and the desk counts it once. 'not remembered': the disk does not take it, or nobody can read what stands there, so nothing may go out.
 */
async function take(memory        , call        )                                                      {
  const [lines, sum] = [await remembered(memory.journal), sumOf(JSON.stringify(call))];
  if (typeof lines === 'string') return 'not remembered';
  const before = holderOf(lines, sum, memory.now());
  if (before.holder) return { taken: { since: before.holder.at } };
  const name = () => Array.from({ length: 24 }, () => memory.chance.below(36).toString(36)).join('');
  const [id, by] = [before.id ?? name(), name()];
  const write = (kind                           ) => note(memory, { kind, at: memory.now(), sum, id, by });
  if (await write('sent') !== 'written') return 'not remembered';
  /** Of two at one moment the one whose line stands first goes on. */
  const after = await remembered(memory.journal);
  if (typeof after === 'string') return 'not remembered';
  const { holder } = holderOf(after, sum, memory.now());
  if (holder && holder.by !== by) return { taken: { since: holder.at } };
  /** When the end cannot be written, the call counts as cut: the next one waits a while and gets the same name. */
  return { id, by, async ends(how) { await write(how); } };
}
/** Writes down that an answer orders its act now. Only the run whose line stands first may act: a desk that forgot it, or lies, lets nobody act twice from here. */
async function useUp(memory                         , line                                 )                                                     {
  if (await note(memory, line) !== 'written') return 'not remembered';
  const lines = await remembered(memory.journal);
  return typeof lines === 'string' ? 'not remembered' : usedFor(lines, line, line.answer, line.at)?.by === line.by ? 'used' : 'used before';
}
return { allIn, remembered, threadsIn, talksIn, noteTalk, noteThread, note, take, useUp };
})();
partsOfThisVersion['src/asking/acts/own.ts'] = await (async () => {
const { remembered: remembered } = partsOfThisVersion['src/asking/acts/remember.ts'];
/** All by which this computer judges an answer, from its own files alone. */
async function ownOf({ asked }                    , { desk, area, coordinator }                                            )               {
  return { memory: await remembered(asked), desk, area, coordinator };
}
return { ownOf };
})();
partsOfThisVersion['src/shared/both/letters.js'] = await (async () => {
/** Letters that a person cannot see for what they are: those that show nothing, and those that turn the direction of the writing around them. */
/** Where such a sign belongs to what is seen: inside a picture and between two of them, and behind a sign of which it chooses the shape. */
const BELONGS = '\\p{RGI_Emoji}|(?<=\\p{Extended_Pictographic}[\\uFE0F\\p{Emoji_Modifier}]?)\\u200D(?=\\p{Extended_Pictographic})|\\p{Emoji}[\\uFE0E\\uFE0F]|\\p{Ideographic}[\\u{E0100}-\\u{E01EF}]';
const UNSEEN = '\\p{Default_Ignorable_Code_Point}|\\p{Zl}|\\p{Zp}|[\\p{Cc}--[\\t\\n\\r]]|\\r(?!\\n)|[\\u{FFF9}-\\u{FFFB}\\u2800]';
const FOUND = new RegExp(`${BELONGS}|(?<unseen>${UNSEEN})`, 'gv');
/** Most texts hold nothing of the kind, and this says so at once, also where a black bar stands for a password. */
const PLAIN = /^[\t\n -~\u00a0-\u00ac\u00ae-\u034e\u2010-\u2027\u2030-\u205e\u2580-\u259f]*$/;
/** Hebrew, Arabic and the others that run from right to left. */
const TURNING = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefe\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;
const codeOf = (letter) => `U+${letter.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
/** The text in pieces: what can be seen as it stands, and in place of every other letter `{ unseen }` with its number. */
function pieces(text) {
  if (PLAIN.test(text)) return [text];
  const out = [];
  let from = 0;
  for (const found of text.matchAll(FOUND)) {
    if (found.groups.unseen === undefined) continue;
    if (found.index > from) out.push(text.slice(from, found.index));
    out.push({ unseen: codeOf(found[0]) });
    from = found.index + found[0].length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}
const unseenIn = (text) => pieces(text).filter((one) => typeof one !== 'string').length;
/** The same as one text, for where only a text can stand. */
const marked = (text) => pieces(text).map((one) => typeof one === 'string' ? one : `[${one.unseen}]`).join('');
/** Only what can be seen, to look for a name in it. */
const seenOnly = (text) => pieces(text.normalize('NFKC')).filter((one) => typeof one === 'string').join('');
const isTurning = (text) => TURNING.test(text);
return { pieces, unseenIn, marked, seenOnly, isTurning };
})();
partsOfThisVersion['src/asking/domain/secrets.ts'] = await (async () => {
/**
 * Keys and tokens by the shape that whoever issues them gives them, and a password by the word before it or by its place in an address. Each covers the whole secret, for in a talk nothing of it may stay.
 * What stands in `keep` is no part of it. No shape may begin in the middle of a word, and none may look farther than a few words before it is sure: over a long text it would be tried from every letter again.
 */
const SHAPES                    = [
  /-----BEGIN [A-Z ]*PRIVATE KEY[A-Z ]*-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY[A-Z ]*-----|$)/, /\bPuTTY-User-Key-File-\d[\s\S]*?(?:Private-MAC:\s*\w+|$)/, /\bAGE-SECRET-KEY-1[A-Z\d]{20,}/,
  /\b(?:AKIA|ASIA)[A-Z\d]{16}\b/, /\bgh[pousr]_[A-Za-z\d]{30,}/, /\bgithub_pat_\w{30,}/, /\bgl(?:pat|rt|dt|ptt|cbt|agent|soat|oas|ft|imt)-[\w-]{16,}/, /\bsk-[\w-]{20,}/, /\b[sr]k_(?:live|test)_[A-Za-z\d]{16,}/, /\bwhsec_[\w+/=-]{16,}/,
  /\bxox[abeoprs]-[\w-]{10,}/, /\bxapp-[\w-]{10,}/, /(?<keep>\bhooks\.slack\.com\/(?:services|workflows)\/)[\w/-]{10,}/, /\bAIza[\w-]{35}/, /\bya29\.[\w.-]{20,}/, /\bGOCSPX-[\w-]{20,}/, /\bnpm_[A-Za-z\d]{36}\b/, /\bpypi-[\w-]{40,}/,
  /\bhf_[A-Za-z\d]{20,}/, /\btskey-[\w-]{10,}/, /\bATATT3[\w=.-]{20,}/, /\bATCTT3[\w=.-]{20,}/, /\bdckr_pat_[\w-]{20,}/, /\bhv[sbr]\.[\w-]{20,}/, /\bdo[opr]_v1_[\da-f]{32,}/, /\blin_api_[A-Za-z\d]{20,}/, /\bshp(?:at|ca|pa|ss)_[\da-f]{32}/,
  /\bSG\.[\w-]{16,}\.[\w-]{16,}/, /\b\d{6,12}:AA[\w-]{30,}/, /(?<![\w~.-])[\w~.-]{3}\dQ~[\w~.-]{30,}/, /(?<keep>\bAccountKey=)[\w+/=]{20,}/,
  /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/, /(?<keep>\bbearer\s+)(?=\S{0,200}\d)[\w.~+/-]{20,}=*/i,
  /(?<keep>(?<![\w-])[\w-]*?(?:password|passwd|passphrase|secret|token|api[ _-]?key|access[_-]?key)["']?(?:\s*[:=]|\s+is\b)\s*)(?:"(?=[^"\n]{0,200}\d)(?=[^"\n]{0,200}[a-z])[^"\n]{8,}"|'(?=[^'\n]{0,200}\d)(?=[^'\n]{0,200}[a-z])[^'\n]{8,}'|(?=\S{0,200}\d)(?=\S{0,200}[a-z])\S{8,})/i,
  /(?<keep>(?<![\w+.-])[a-z][a-z\d+.-]*:\/\/[^\s/:@]*:)[^\s/]+(?=@)/i,
];
/** Where a word ends that says that what stands there is no password: before a space, a closing mark, a comma, or a full stop that ends the sentence. Behind anything else a password goes on. */
const ENDS = String.raw`(?=["'\x60*_)\]}]{0,4}(?:$|\s|\u2026|[.,](?:$|\s)))`;
/** The signs behind which a password may stand. */
const SIGN = String.raw`(?:[:=|\u2013\u2014]|[-=]>|\u2192|\s-\s)`;
/** One word with a digit and a letter in it, as a password has them and few other words. */
const MIXED = String.raw`(?=[^\s,;]{0,80}\d)(?=[^\s,;]{0,80}[A-Za-z])[^\s"'\x60(),;:]{6,80}`;
/** A word for a password, in English, in Polish and in German, also as a part of a name such as DB_PASSWORD. What does without one has none, unless a sign or such a word stands behind it. */
const WITHOUT = String.raw`(?!-?(?:free|less|(?:frei|los)(?:e[mnrs]?)?)(?![\w-]|[^\n:=|.,;!?]{0,40}${SIGN}|[ \t]+(?:is|was|ist|war|lautet|brzmi)[ \t]+${MIXED}))`;
const PASSWORD = String.raw`(?<![\w-])[\w-]{0,40}?(?:password|passwd|passphrase|passcode|(?:pass|kenn)wort|pwd|has(?:\u0142|l)[aeo])${WITHOUT}[\w-]{0,20}`;
/** What may stand between such a word and the sign behind it: a mark of Markdown, a quotation mark. */
const DRESS = String.raw`["'\x60*_~)\]]{0,4}`;
/** What comes behind the sign: a text between quotation marks, or else all to the end of the line, for a password may have spaces in it. */
const VALUE = String.raw`(?:"(?:[^"\\\n]|\\.)+"(?![^\s,;:)}\]|.&])|'[^'\n]+'(?![^\s,;:)}\]|.&])|[^\s"'][^\n]*|["'][^\n]+)`;
/** What a sentence says about a password without telling it. The words in the second part say so only at its end, for a password may begin with one. */
const SAYS_NOTHING = String.raw`(?!(?:a|also|always|an|asked|at|being|for|in|needed|never|no|not|now|on|only|still|that|the|there|too|typed|used|what)\b|(?:changed|checked|correct|empty|falsch|korrekt|leer|richtig|gone|hidden|invalid|known|missing|optional|required|right|set|shown|stored|valid|wrong)[ \t]*(?:[.,;!?)\n]|$))`;
/** A line of a list, or one that stands further in than the word above it. */
const ITEM = String.raw`(?:[ \t]{0,20}(?:[-*+\u2022]|\d{1,2}[.)])[ \t]+|[ \t]{1,20})[^\s][^\n]*`;
/** What is said of a password right behind the word, and is none. */
const ORDINARY = String.raw`(?!(?:above|again|anywhere|app|below|box|change|changes|check|database|dialog|either|entry|everywhere|field|fields|file|files|first|for|form|generator|hash|hashes|here|input|itself|login|manager|managers|now|once|only|page|pages|please|policy|prompt|protection|reset|rule|rules|safe|screen|server|service|step|store|there|though|too|tool|twice|up|vault|work|works|yet)\b|(?:alternative|replacement|substitute)${ENDS})`;
/** A password between quotation marks. */
const SHOWN = String.raw`(?:"[^"\n]{1,80}"|'[^'\n]{1,80}'|\x60[^\x60\n]{1,80}\x60)`;
/** What stands before "is the password" and is none. */
const POINTS = String.raw`(?!(?:above|answer|below|cause|column|das|dies|dieses|field|first|he|here|how|issue|it|key|last|line|login|name|next|nobody|nothing|one|only|page|part|point|problem|question|reason|same|second|she|something|step|text|that|there|these|thing|this|those|token|user|username|value|was|what|where|which|who|why|wo|word)["'\x60*_)]{0,4}[ \t]|${PASSWORD}[ \t])`;
/** The word for a password behind it, and not one for a page or a field that has to do with passwords. `besides`: what else says that it is none. */
const ofAPassword = (besides        ) => String.raw`(?:(?:again|also|always|currently|noch|now|only|still)[ \t]+)?(?:(?:a|an|das|dein|ein|her|his|mein|my|neue|new|old|our|the|their|unser|your)[ \t]+){0,3}${PASSWORD}(?![\w-])(?![ \t]+(?:(?:app|backend|box|check|checker|database|dialog|entry|field|fields|file|form|generator|hash|hint|input|keeper|library|list|manager|page|part|plugin|policy|program|prompt|provider|reset|rule|rules|safe|screen|server|service|setting|sheet|step|store|system|table|that|tool|vault|which)\b${besides}))`;
const OF_A_PASSWORD = ofAPassword(String.raw`|(?:alternative|replacement|substitute)${ENDS}`);
/** What takes the place of a password is mostly another way in, but a word that looks like a password is one there too. */
const OF_ANY_PASSWORD = ofAPassword('');
/** What says who may come in: a name, and in one of the next lines the password. */
const WAY_IN = String.raw`(?<![\w-])(?:credentials|(?:log|sign)[ -]?in (?:data|details)|access data|dane (?:do )?logowania|(?:zugangs|anmelde|login)daten)`;
/** One word, or a text between quotation marks, behind an option of a command. */
const BEHIND = String.raw`(?:"[^"\n]+"|'[^'\n]+'|[^\s"']\S*)`;
/** What separates two words of a command, which may go on in the next line. */
const GAP = String.raw`(?:[ \t]+|[ \t]*\\\n[ \t]*)`;
/** What a command may have before the option that takes its password. A sentence that only names the command has more bare words, so a letter of another command later in it is none. */
const BARE = String.raw`${GAP}(?![-&|;<>]|(?:and|or|then|und)[ \t])${BEHIND}`;
const BEFORE = String.raw`(?:${BARE}){0,3}(?:${GAP}-\S+(?:${BARE}){0,2}){0,8}?${GAP}`;
/** Commands, and the letter behind which each of them takes a password. */
const TAKES                                         = [
  [String.raw`(?:sshpass|mongosh|mongo(?:dump|export|import|restore)|(?:az|buildah|cf|crane|docker|helm|nerdctl|oc|oras|podman|regctl|skopeo)(?:${GAP}--?[a-z-]+(?:${GAP}|=)[^\s-]\S*)?(?:${GAP}(?:auth|registry))?${GAP}login)`, 'p'],
  ['(?:keydb|redis|valkey)-cli', 'a'], ['openssl', 'k'], ['(?:unzip|zip|zipcloak)', String.raw`(?:P|[A-Za-z]{1,8}P(?!${GAP}[a-z][a-z-]{0,60}\.zip(?!\S)(?![^\n]{0,300}\.zip(?!\S))))`], ['(?:sqlcmd|mosquitto_[a-z]+)', 'P'], ['ldap[a-z]+', 'w'],
];
/** The options of `htpasswd`, of which one says that the password stands in the line. */
const HTPASSWD = String.raw`\bhtpasswd(?=[^\n]{0,80}?\s-\w*b)`;
const ITS_OPTIONS = String.raw`(?:${GAP}-\w+(?:(?<=C)${GAP}\d{1,2})?){1,5}`;
/** Somebody signs in with a name and what stands behind a stroke. */
const SIGNS_IN = String.raw`(?<![\w-])(?:(?:[Ll]og|[Ss]ign)(?:s|ged|ging|ed|ing)?[ -]?(?:in|on)|[Ll]og[io]n|(?:[Zz]a|[Ll])loguj|[Ll]ogowani[ae]|[Mm]elde|[Aa]nmeld(?:en|ung)|[Ee]inloggen)(?![\w-])[^\n;!?]{0,60}?(?:(?<![\w-])(?:with|as|using|is|mit|als|jako)|[:=])[ \t]+["'\x60*_(]{0,3}`;
/** Places where a program runs. Two of them with a stroke between them are no name and password, unless both are the same. */
const PLACE = '(?:dev|development|local|preprod|preview|prod|production|qa|stage|staging|uat)';
const TWO_PLACES = String.raw`(?!(?<place>${PLACE})["'\x60*_]{0,3}[ \t]+/[ \t]+["'\x60*_]{0,3}(?!\k<place>(?![\w-]))${PLACE}${ENDS})`;
/** A path that ends with the number of a version. */
const VERSIONED = String.raw`(?![^\s/:"'\x60(),;]{1,60}/v\d{1,3}(?:\.\d{1,3}){0,3}${ENDS})`;
/** What stands behind such a stroke and is another way in, or another kind of user. */
const OTHER_WAY = String.raw`(?!["'\x60*_]{0,3}(?:[Aa]dmin|[Aa]pple|[Cc]ode|[Ee]ditor|[Ee]-?mail|[Gg]it[Hh]ub|[Gg]it[Ll]ab|[Gg]oogle|[Gg]uest|[Kk]ey|[Ll]ogout|[Mm]ember|[Mm]icrosoft|[Nn]ame|[Oo]wner|[Pp]asskey|[Pp]hone|[Pp]in|PIN|[Rr]oot|SMS|SSO|[Tt]oken|[Uu]ser|[Uu]sername|[Vv]iewer|[Ww]rite|[Pp]ass(?:code|phrase|word))(?![\w-]))`;
/**
 * More of them, for a talk alone. There the whole text stays where it was written, so rather too much is blacked out than too little. An agent that asks a person is refused by the list above only, for it may well write "Password: at least 8 characters".
 */
const IN_A_TALK                    = [
  /** A table with a column for passwords: everything under its head. */
  new RegExp(String.raw`(?<keep>^(?=[^\n]*\n[ \t]*[|:-][ |:-]*-{3}[ |:-]*(?:\n|$))[^\n]{0,400}?${PASSWORD}[^\n]*\n[^\n]*\n)(?:[^\n]*\|[^\n]*(?:\n|$))+`, 'im'),
  /** The word, and under it a list: every line of it. */
  new RegExp(String.raw`(?<keep>${PASSWORD}${DRESS}[^\n:=|]{0,40}:[ \t*_]{0,10}\n(?:[ \t]{0,20}\n)?)${ITEM}(?:\n${ITEM})*`, 'i'),
  /** Everything under the head of what lets somebody in, up to an empty line. */
  new RegExp(String.raw`(?<keep>${WAY_IN}${DRESS}[^\n:=|]{0,40}:[ \t*_]{0,10}\n(?:[ \t]{0,20}\n)?)[ \t]{0,20}[^\s][^\n]*(?:\n[ \t]{0,20}[^\s][^\n]*){0,9}`, 'i'),
  /** The password first, and then the word for it: one word, or a text between quotation marks. In Polish "to" also means "this", so there only what looks like a password is one. */
  new RegExp(String.raw`(?<keep>(?<!\S)[(*_]{0,3})${POINTS}(?:${SHOWN}|[^\s"'\x60(),;:]{1,80})(?=[*_)]{0,3}[ \t]+(?:is|ist|lautet|war|was)[ \t]+${OF_A_PASSWORD})`, 'i'),
  new RegExp(String.raw`(?<keep>(?<!\S)[(*_]{0,3})${MIXED}(?=[*_)]{0,3}[ \t]+(?:als|as|is|ist|lautet|war|was)[ \t]+${OF_ANY_PASSWORD})`, 'i'),
  new RegExp(String.raw`(?<keep>(?<![\w-])(?:enter|entered|mit|nimm|take|type|typed|use|used|using|with)[ \t]+[(*_]{0,3})${POINTS}(?:${SHOWN}|[^\s"'\x60(),;:]{1,80})(?=[*_)]{0,3}[ \t]+(?:als|as)[ \t]+${OF_A_PASSWORD})`, 'i'),
  new RegExp(String.raw`(?<keep>(?<!\S)[(*_]{0,3})(?:${SHOWN}|(?=\S{0,80}\d)[^\s"'\x60(),;:]{1,80})(?=[*_)]{0,3}[ \t]+to[ \t]+(?:(?:moje|nasze|nowe|stare)[ \t]+)?has(?:\u0142|l)[aeo])`, 'i'),
  /** The option of a command that takes a password, right behind it or as its next word. To others the same letter means a port or a folder. */
  new RegExp(String.raw`(?<keep>\b(?:mysql|mariadb|7z)[\w-]*[ \t][^\n]{0,300}?(?<!\S)-p)${BEHIND}`), ...TAKES.map(([command, letter]) => new RegExp(String.raw`(?<keep>\b${command}${BEFORE}-${letter}(?:${GAP}|=)?)${BEHIND}`)),
  new RegExp(String.raw`(?<keep>${HTPASSWD}(?=[^\n]{0,80}?\s-\w*n)${ITS_OPTIONS}${GAP}${BEHIND}${GAP})${BEHIND}`), new RegExp(String.raw`(?<keep>${HTPASSWD}(?![^\n]{0,80}?\s-\w*n)${ITS_OPTIONS}(?:${GAP}${BEHIND}){2}${GAP})${BEHIND}`),
  /** A name and a password with a stroke between them. Two names of other ways in begin with a large letter, so behind such a one only what has a digit is a password. */
  new RegExp(String.raw`(?<keep>${SIGNS_IN}${TWO_PLACES}(?:[a-z][^\s/:"'\x60(),;]{0,60}|(?=\d{0,60}[^\s\d/])[^\s/:"'\x60(),;]{1,60}(?=["'\x60*_]{0,3}[ \t]+/[ \t]+\S{0,80}\d))["'\x60*_]{0,3}[ \t]+/[ \t]+)${OTHER_WAY}(?:${SHOWN}|[^\s"'\x60(),;]{2,80})`),
  new RegExp(String.raw`(?<keep>${SIGNS_IN}(?:(?:admin|administrator|demo|guest|root|test|user)[/:]|${VERSIONED}[^\s/:"'\x60(),;]{1,60}[/:](?=[^\s/]{0,80}\d)(?=[^\s/]{0,80}[A-Za-z])))${OTHER_WAY}[^\s"'\x60(),;/]{2,80}(?!/)`),
  /** The word, then a sign, on the same line or under it. */
  new RegExp(String.raw`(?<keep>${PASSWORD}${DRESS}[^\n:=|.,;!?]{0,40}${SIGN}[>\s*_~]{0,40})${VALUE}`, 'i'),
  new RegExp(String.raw`(?<keep>^[> \t*_#-]{0,20}${PASSWORD}[*_ \t]{0,20}\n\s{0,20})${VALUE}`, 'im'),
  /** The word in a sentence, before what it is. */
  new RegExp(String.raw`(?<keep>${PASSWORD}${DRESS}[^\n:=|.,;!?]{0,40}?\s(?:is|was|to|ist|lautet|war|brzmi)\s+(?:(?:again|also|always|currently|now|only|still)\s+)?)${SAYS_NOTHING}${VALUE}`, 'i'),
  /** The word, and near it one with a digit and a letter in it, or whatever stands behind an option of a command. */
  new RegExp(String.raw`(?<keep>${PASSWORD}[^\n]{0,60}?(?<![\w-]))(?=[^\s,;]{0,80}\d)(?=[^\s,;]{0,80}[a-z])[^\s,;]{6,}`, 'i'), new RegExp(String.raw`(?<keep>(?<!\S)--?${PASSWORD.replace(String.raw`(?<![\w-])`, '')}\s+)${VALUE}`, 'i'),
  /** The word, and right behind it one that ends the sentence or stands between quotation marks, but for those that are often said of a password. */
  new RegExp(String.raw`(?<keep>${PASSWORD}[ \t]+)${ORDINARY}(?:(?=["'\x60*_])["'\x60*_]{1,3}[^\s"'\x60*_][^\n"'\x60]{0,80}["'\x60*_]|[^\s"'\x60.,:;!?()|\u2588][^\s"'\x60,;!?()|]{2,80}(?=[ \t]*(?:[.,;!?)]|\n|$)))`, 'i'),
  /** `pass` alone, which also counts the tests that passed. */
  /(?<keep>(?<![\w-])(?:[\w-]{0,40}pass\s*=|[\w-]{0,40}[_-]pass["']?\s*:|pass["']?\s*:(?!\s*\d+\s*(?:[,;|)}]|$)))\s*)(?:"[^"\n]+"|[^\n]+)/im,
  /** A key or a token under its name, and an address that has one in its question. */
  new RegExp(String.raw`(?<keep>(?<![\w-])[\w-]{0,40}?(?:secret|token|credentials|cookie|authorization|(?:api|access|account|private|shared|signing|encryption|master|secret)[ _-]?key)${DRESS}[ \t]*[:=][>\s*_~]{0,40})${VALUE}`, 'i'),
  /(?<keep>[?&][\w.%-]{0,40}(?:sig|signature|token|key|secret|code|auth)=)[^&\s#]{6,}/i, /(?<keep>\b(?:basic|bearer)\s+)[\w.~+/-]{12,}=*/i, /(?<keep>"(?:d|p|q|dp|dq|qi|k)"\s*:\s*")[\w-]{20,}/,
  /(?<keep>(?<![\w-])(?:-u|--user)[ =]?["']?[^\s:"']{1,80}:)\S+/, /(?<keep>\bhttps?:\/\/)(?!git@)[^\s/:@?#]{1,300}(?=@)/i, /(?<keep>(?<![\w+.-])[a-z][a-z\d+.-]{0,20}:\/\/[^\s/:@]{0,100}:)[^\s@]{1,200}(?=@)/i,
  /** Digits that open something, and not the twenty of a key, which anybody may read. */
  /(?<keep>\b(?:pins?|otp|passcode|code)\b\W{0,6}(?:is\s+)?)\d(?:[ -]?\d){3,11}(?![ -]?\d)/i, /(?<keep>\bdigits?\b[^\n\d]{0,40}(?:\n[^\n\d]{0,20}){0,2})(?<!\d)\d(?:[ -]?\d){3,11}(?![ -]?\d)/i,
  /** The end of a private key whose head was left out, and any long run of letters of both sizes with digits. */
  /(?<![A-Za-z\d+/=])[A-Za-z\d+/=]+(?:\\n|[\s>])*(?=-----END [A-Z ]*PRIVATE KEY)/, /(?<![\w+/=-])(?=[^\s]{0,60}[A-Z])(?=[^\s]{0,60}[a-z])(?=[^\s]{0,60}\d)[A-Za-z\d+/]{40,}={0,2}(?![\w-])/,
];
const BLACK = '\u2588'.repeat(8);
const hasSecret = (text        )          => SHAPES.some((one) => one.test(text));
const PIECES = new RegExp(PASSWORD, 'i');
const bare = (text        ) => text.replace(/^[\s>"'\x60*_~|(\[]+|[\s"'\x60*_~|)\].,;!?]+$/g, '');
const OFTEN = new RegExp(`^${ORDINARY}${SAYS_NOTHING}`, 'i');
/** A word as it stands in any sentence. Whoever issues a key makes none like it, and under the head of what lets somebody in a whole sentence may stand. */
const isOrdinary = (text        ) => /^\p{L}\p{Ll}*$/u.test(text);
const [KEY, ENTRY] = [/(?:token|cookie|authorization|key)[^\n:=]{0,6}[:=][>\s*_~]*$/i, new RegExp(WAY_IN, 'i')];
/** What was found there, taken apart: each line as a whole, what stands behind a sign in it, the first word of both, and every word that looks like a password. Of a table it is the column of the passwords. `keep` is null where only the shape of it told that it is one. */
function valuesIn(found        , keep               )           {
  const looksLikeOne = found.match(/[^\s"'\x60,;|()]{6,200}/g)?.map(bare).filter((one) => /\d/.test(one) && /[a-z]/i.test(one)) ?? [];
  if (keep === null) return looksLikeOne;
  const place = keep.trimEnd().includes('\n') ? (keep.split('\n')[0] ?? '').split('|').findIndex((one) => PIECES.test(one)) : -1;
  const lines = found.split('\n').map((line) => place > 0 ? line.split('|')[place] ?? '' : line.replace(/^\s*(?:[-*+\u2022]|\d{1,2}[.)])\s+/, ''));
  const told = lines.flatMap((line) => [line, line.replace(/^[^\s:=]{1,80}\s*[:=]\s*/, '')]).map(bare);
  const first = told.map((one) => bare(one.split(/[\s"'\x60,;]/)[0] ?? '')).filter((one) => OFTEN.test(one));
  const isKey = KEY.test(keep);
  return [...told.filter((one) => !(isKey && isOrdinary(one))), ...first.filter((one) => !((isKey || ENTRY.test(keep)) && isOrdinary(one))), ...looksLikeOne].filter((one) => /[\p{L}\d]/u.test(one) && one.length >= SHORTEST && one.length <= LONGEST);
}
const SIGNS = /[\\^$.*+?()[\]{}|/]/g;
/** So many different ones are looked for in the rest of a text, and none that is shorter than four letters: it would stand in every second word. */
const [MANY, SHORTEST, LONGEST] = [200, 4, 200];
/** Finds this value wherever it stands by itself, and digits also when they are set apart in another way. */
const wherever = (value        ) => new RegExp(/^\d[\d -]*$/.test(value) ? `(?<!\\d)${[...value.replace(/\D/g, '')].join('[ -]?')}(?!\\d)` : `(?<![\\p{L}\\d])${value.replace(SIGNS, '\\$&')}(?![\\p{L}\\d])`, 'gu');
/** The same text with a black bar in the place of every secret, and of whatever may be one, wherever it stands once more. */
function blackedOut(text        )         {
  const values = new Set        ();
  const once = [...SHAPES, ...IN_A_TALK].reduce((left, one) => left.replace(new RegExp(one, `${one.flags}g`), (found        , ...more           ) => {
    const groups = more.at(-1);
    const keep = typeof groups === 'object' && groups !== null && 'keep' in groups ? String(groups.keep) : null;
    for (const value of valuesIn(found.slice(keep?.length ?? 0), keep)) if (values.size < MANY && !value.includes('\u2588')) values.add(value);
    return `${keep ?? ''}${BLACK}`;
  }), text);
  return [...values].toSorted((one, other) => other.length - one.length).reduce((left, value) => left.replace(wherever(value), BLACK), once);
}
return { hasSecret, blackedOut };
})();
partsOfThisVersion['src/asking/domain/unfit.ts'] = await (async () => {
const { unseenIn: unseenIn } = partsOfThisVersion['src/shared/both/letters.js'];
const { hasSecret: hasSecret } = partsOfThisVersion['src/asking/domain/secrets.ts'];
/** Why a text may not go to a person. `wording`: the computer has a rule of its own against it, and says why. */
/** What this computer lets nobody write to a person: a pattern, the places where it holds, and the sentence that the agent hears behind the name of the place. `{it}` in it stands for what was found. */
/** `asks`: how a question to a person sounds here, beside what is known of English. */
const NO_WORDING          = { refuses: [], asks: [] };
/** Every text in it, each with its place. */
function* texts(one         , at = '')                                          {
  if (typeof one === 'string') yield { at, text: one };
  else if (Array.isArray(one)) for (const [n, each] of one.entries()) yield* texts(each, `${at}[${n}]`);
  else if (typeof one === 'object' && one !== null) for (const [name, each] of Object.entries(one)) yield* texts(each, at === '' ? name : `${at}.${name}`);
}
/** Everything in it that no person may be sent, each place once. `placeOf`: the name of a place in the rules, where another call has a text at the same one. */
function unfit(whole         , { refuses }         , placeOf = (at        ) => at)          {
  return [...texts(whole)].flatMap(({ at, text })          => {
    if (hasSecret(text)) return [{ at, why: 'secret' }];
    if (unseenIn(text) > 0) return [{ at, why: 'unseen' }];
    const place = placeOf(at.replace(/\[\d+\]/g, ''));
    for (const { pattern, says } of refuses.filter((one) => one.in.includes(place))) {
      const found = pattern.exec(text);
      if (found) return [{ at, why: 'wording', says: says.replaceAll('{it}', found[0].trim()) }];
    }
    return [];
  });
}
return { NO_WORDING, unfit };
})();
partsOfThisVersion['src/asking/forms/wording.ts'] = await (async () => {
const { closed: closed, list: list, only: only, text: text } = partsOfThisVersion['src/shared/domain/closed.ts'];
/** `wording.json` beside `computer.json`: what hangs on a language or on a house. Whoever sets a computer up writes it, and without it nothing of the kind is looked at. */
const FORM = 1;
const WORDING = 'wording.json';
const read = (pattern        ) => new RegExp(pattern, 'iu');
const pattern               = (one, at = '') => {
  const wrong = text(2000)(one, at);
  if (wrong) return wrong;
  try { read(String(one)); return null; } catch (error) { if (error instanceof SyntaxError) return { at, why: 'kind' }; throw error; }
};
/** `in` names the fields of a question where a pattern holds, such as `context` or `options.leads`, and `question.text` for its sentence; the text of `reply` is `words`, of `say` and `alarm` it is `text`. */
const WHOLE = closed({ form: only(FORM), refuses: list(closed({ pattern, in: list(text(60), 40, 1), says: text(500) }), 200), asks: list(pattern, 200) });
/** The place that does not fit, when it is not to be used. Capitals do not count in a pattern. */
function readWording(written        )                                                           {
  let said         ;
  try { said = JSON.parse(written.replace(/^\ufeff/, '')); } catch (error) { if (error instanceof SyntaxError) return { ok: false, at: '' }; throw error; }
  const wrong = WHOLE(said);
  if (wrong) return { ok: false, at: wrong.at };
  const { refuses, asks } = said                                                                                  ;
  return { ok: true, value: { refuses: refuses.map((one) => ({ ...one, pattern: read(one.pattern) })), asks: asks.map(read) } };
}
return { FORM, WORDING, readWording };
})();
partsOfThisVersion['src/asking/acts/wording.ts'] = await (async () => {
const { NO_WORDING: NO_WORDING } = partsOfThisVersion['src/asking/domain/unfit.ts'];
const { readWording: readWording, WORDING: WORDING } = partsOfThisVersion['src/asking/forms/wording.ts'];
/** What this computer says of its own about the words that go to a person, or the place in its file that nobody can use. */
async function wordingOf(settings           )                                                                           {
  const lies = await settings.get(WORDING);
  if (lies === 'nothing there') return { ok: true, value: NO_WORDING };
  return lies === 'could not ask' ? { ok: false, at: null } : readWording(lies.text);
}
return { wordingOf };
})();
partsOfThisVersion['src/asking/domain/turn.ts'] = await (async () => {
const { MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
/**
 * Something that was written into a thread. `person`: somebody typed it there. `command`: it was handed in from outside with no word on who did, as the carrier hands in its letters; of two with the same words in the threads of one title only the first is told so.
 * `program`: an agent in another thread, a schedule or a finished job sent it, or it says once more what was handed in before.
 */
/** The turn that a thread is in. */
/** So long after the last thing they wrote in a thread a person is still in the talk there. */
const TALK = 30 * MINUTE;
/** What the carrier writes into a thread begins with its mark. A `W` stands before words that a person wrote on the page, and `back` in the place of a mark tells of a return of the desk. */
const opening = (mark        ) => `[front-desk ${mark}]`;
const LETTER = /^\[front-desk (?:back\]|[CWQ]?\d)/;
const FROM_THE_PAGE = /^\[front-desk W\d/;
const FROM_THEM = /^\[front-desk (W\d|\d+\/\d)/;
/** A letter with words or with an answer of the person: one that this computer has `brought`, by the sum of all that stands in it. Any agent can begin a message like one, or send a whole one on: that one has a sender, or it is the second of its kind. That a question was closed, or asked, is no word of theirs. */
const isFromThePage = ({ by, text }      , brought                     ) => by !== 'program' && FROM_THEM.test(text) && brought.has(sumOf(text));
/** The words from the page among these messages, each by its mark and with the letter that brought it. */
const wordsIn = (said                 , brought                     )                                     => said.flatMap((one) => {
  const mark = isFromThePage(one, brought) ? /^\[front-desk (W\d{1,9})\]/.exec(one.text)?.[1] : undefined;
  return mark === undefined ? [] : [{ mark, letter: one.text }];
});
/** What stands in code, in a quotation, in a heading or in a table asks nobody, and an address may hold a question mark. */
const ASKS_NOBODY = [/```[\s\S]*?(```|$)/g, /`[^`\n]*`/g, /https?:\/\/\S+/g, /„[^”"]{0,600}[”"]/g, /"[^"\n]{0,400}"/g, /“[^”]{0,600}”/g, /^\s*[>#|].*$/gm];
const MARK = /[\p{L}\d)%*_]\s?\?(?=[\s*_)]|$)/u;
const PHRASE = /\b(let me know|please (confirm|choose|decide)|tell me (if|whether|which)|waiting for your|your (decision|approval|call)\b)/i;
/** Whether the end of a text asks its reader for something. `more`: how that sounds on this computer, in another language. */
function asksSomething(text        , more                    = [])          {
  const bare = ASKS_NOBODY.reduce((left, one) => left.replace(one, ' '), text).trimEnd();
  return MARK.test(bare.slice(-900)) || [PHRASE, ...more].some((one) => one.test(bare.slice(-400)));
}
const isTyped = ({ by, text }      ) => by === 'person' && !LETTER.test(text);
/** The last line of words that Maya brought begins so. Any program can write it, so it counts only when T3 names no sender. */
const isFromMaya = ({ by, text }      ) => by !== 'program' && (text.split('\n').at(-1) ?? '').startsWith('[maya] ');
const isTheirs = (one      ) => isTyped(one) || isFromMaya(one);
/** What this title says before the ending of those that stay for good, or null when it has none. */
const projectOf = (title        , lasting               )                => lasting !== null && title.length > lasting.length && title.endsWith(lasting) ? title.slice(0, -lasting.length) : null;
/**
 * Whether what this turn asks belongs on the page: a lead asks, and neither did the owner start the talk here, nor write to it on
 * the page, where they read how the turn ends.
 */
const isForThePage = ({ title, isOwn, said, around }      , lasting               ) =>
  projectOf(title, lasting) !== null && isOwn && !said.some((one) => isTheirs(one) || FROM_THE_PAGE.test(one.text)) && !around.some(isTheirs);
return { TALK, opening, isFromThePage, wordsIn, asksSomething, isTyped, isFromMaya, projectOf, isForThePage };
})();
partsOfThisVersion['src/asking/domain/talk.ts'] = await (async () => {
const { between: between, DAY: DAY, latest: latest, later: later, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { blackedOut: blackedOut } = partsOfThisVersion['src/asking/domain/secrets.ts'];
const { isFromThePage: isFromThePage, isTyped: isTyped } = partsOfThisVersion['src/asking/domain/turn.ts'];
/** Something that was written into a thread, under the name that the program gives it which keeps the threads. */
/** A turn that has ended, whole also when a restart or a used-up limit cut it in two. `isCut`: it did not come to its end by itself. `last`: the last thing that its agent wrote, or null. */
/** What was said in the threads of one title. `running`: what has been said so far in each turn that goes on now. */
/** So far back a talk is read, and so far back when the desk has nothing of it yet. */
const [FARTHEST, FIRST] = [7 * DAY, DAY];
/** The clocks of the two computers may be so far apart. What is read twice under its own name stands there once. */
const APART = 5 * MINUTE;
/** From when on the turns are read: where the talk of the desk ends. `read`: until when this program has brought everything. */
const readFrom = (known               , read               , now        )         =>
  known === null && read === null ? later(now, -FIRST) : latest(later(latest(known ?? '', read ?? ''), -APART), later(now, -FARTHEST));
/** After a restart it takes a moment until the turn goes on, and then it is not over. */
const GOES_ON = 2 * MINUTE;
/** The form of the call takes so much of one text, so many files with it, and so much of a name. */
const cut = (text        , most        ) => text.length <= most ? text : `${text.slice(0, most - 1)}\u2026`.toWellFormed();
function shaped(by               , { id, at, text, files }                       , most      )            {
  const [said, names] = [cut(blackedOut(text).toWellFormed(), most.text), files.map((one) => cut(blackedOut(one).toWellFormed(), most.name)).filter((one) => one.trim() !== '').slice(0, most.files)];
  const isSilent = said.trim() === '';
  return isSilent && names.length === 0 ? [] : [{ id, by, at, text: isSilent ? null : said, files: names }];
}
/** Whether the person wrote in this turn, there or on the page. All others belong to agents alone. */
const isTheirs = (said                 , brought                     ) => said.some((one) => isTyped(one) || isFromThePage(one, brought));
/** Whether the coordinator is working on what the person wrote. */
const worksForThem = ({ running }            , brought                     )          => running.some((said) => isTheirs(said, brought));
/** What of these turns belongs into the talk: of each in which the person wrote, there or on the page, what they typed and the last thing its agent wrote. Nothing leaves here with a key or a password in it. */
const talkOf = (turns                      , brought                     , now        , most      )            => turns.flatMap(({ ended, isCut, said, last }) => {
  if (isCut && between(ended, now) < GOES_ON) return [];
  if (!isTheirs(said, brought)) return [];
  return [...said.filter(isTyped).flatMap((one) => shaped('typed', one, most)), ...last ? shaped('answered', { ...last, files: [] }, most) : []];
});
return { readFrom, worksForThem, talkOf };
})();
partsOfThisVersion['src/asking/acts/hear.ts'] = await (async () => {
const { CALL_MOST: CALL_MOST, THERE_MOST: THERE_MOST } = partsOfThisVersion['src/questions/offers.ts'];
const { latest: latest } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { readFrom: readFrom, talkOf: talkOf, worksForThem: worksForThem } = partsOfThisVersion['src/asking/domain/talk.ts'];
/** What a carrier knows of the talk since its start: what it has brought, by its names, and until when it has read. */
const nothingHeard = ()           => ({ brought: new Set(), read: null });
/** A call takes only so many things, and only so much. */
function parts(all                 )           {
  const [out, room] = [[]            , CALL_MOST * 0.9];
  let size = Infinity;
  for (const one of all) {
    const its = new TextEncoder().encode(JSON.stringify(one)).length;
    if (size + its > room || (out.at(-1)?.length ?? 0) >= THERE_MOST.said) { out.push([]); size = 0; }
    out.at(-1)?.push(one);
    size += its;
  }
  return out;
}
/** Reads what was said in the thread of the coordinator and brings it to the desk, in its order. What does not arrive there is brought with the next round. Gives whether a turn goes on there in which the person wrote. */
async function hear({ threads, title, known, brought, now, tells }         , heard          )                                                {
  const talk = await threads.talk(title, readFrom(known, heard.read, now));
  if (talk === 'could not ask') return talk;
  const works = worksForThem(talk, brought);
  const more = talkOf(talk.turns, brought, now, THERE_MOST).filter(({ id }) => !heard.brought.has(id));
  for (const some of parts(more)) {
    if (!(await tells({ said: some })).ok) return { works };
    for (const { id } of some) heard.brought.add(id);
  }
  heard.read = talk.turns.reduce((last, { ended }) => latest(last, ended), heard.read ?? '') || null;
  return { works };
}
return { nothingHeard, hear };
})();
partsOfThisVersion['src/asking/domain/in-vain.ts'] = await (async () => {
const { isWhole: isWhole, KINDS: KINDS } = partsOfThisVersion['src/questions/offers.ts'];
const { MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { askedAs: askedAs } = partsOfThisVersion['src/asking/domain/asked.ts'];
/** A question that nobody has decided, as the desk lists it. */
/** An answer can be taken back, and then its question waits again. */
const LOOKS_AGAIN = 10 * MINUTE;
/** Whether a question out of the list of the desk reads as this computer asked it last, or null when it did not ask it. The list does not name the kind, and there are few. */
function isAsAsked(lines                 , { item, asks, for: whom, project, since, shown }                                                                                , { desk, area }                            )                 {
  const its = { desk: String(desk), item: String(item) };
  const print = askedAs(lines, its);
  return print === null ? null : area !== null && KINDS.some((kind) => isWhole({ ...its, area, project, kind, print, since, asks, for: whom, shown }));
}
return { LOOKS_AGAIN, isAsAsked };
})();
partsOfThisVersion['src/asking/domain/letters.ts'] = await (async () => {
const { projectOf: projectOf } = partsOfThisVersion['src/asking/domain/turn.ts'];
/** A thread as the program that runs the agents lists it. `asks`: it waits for an input in its own window, and would take a letter for that. */
const newestOf = (all                   ) => all.reduce               ((newest, one) => newest && newest.since >= one.since ? newest : one, null);
/**
 * The thread into which a letter goes: the one that asked, or the newest open one that took its place. Only a title that stays for good is taken over,
 * and only within the same project of that program. Null when none is open.
 */
function placeOf({ id, title }    , named                   , lasting               )                {
  const asked = named.find((one) => one.id === id);
  if (asked?.isOpen) return asked;
  if (projectOf(title, lasting) === null || (id !== null && !asked)) return null;
  return newestOf(named.filter((one) => one.isOpen && one.isOwn && one.title === title && (!asked || one.project === asked.project)));
}
/** The thread of the coordinator: the newest open one with this title that nobody else started, whatever project it belongs to. */
const leadOf = (title        , named                   )                => newestOf(named.filter((one) => one.isOpen && one.isOwn && one.title === title));
const isAnswer = ({ kind }        ) => kind === 'answer' || kind === 'back' || kind === 'clear';
/** The letters for each thread, answers before words, and otherwise as the desk gave them. `lead`: the thread that takes the words, for the answers to its own questions lie under its name. */
function byThread(letters                   , lead                                     )                                 {
  const all = new Map                  ();
  for (const one of [...letters.filter(isAnswer), ...letters.filter((letter) => !isAnswer(letter))]) { const to = lead !== null && (one.to.id === lead.id || one.to.title === lead.title) ? lead.id : one.to.id ?? one.to.title; all.set(to, [...all.get(to) ?? [], one]); }
  return [...all.values()];
}
return { placeOf, leadOf, byThread };
})();
partsOfThisVersion['src/asking/domain/lost.ts'] = await (async () => {
const { HOUR: HOUR, later: later } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What this computer had since the copy to which its desk went back, and the desk has no more. `used`: for what the answer was used up here. */
/** What stands in the files of this computer about one question around that time. `thread`: the one that asked it last, or null when none did. */
/** The two clocks may differ, so it looks from an hour before the copy to an hour after the return. The desk says itself what it still has. */
const APART = HOUR;
const isOfAnAnswer = (mark        ) => /^[1-9]\d*\/\d+$/.test(mark);
/** What was asked, seen and used here around that time, by the number of the question. */
function sinceTheCopy(lines                 , desk        , { at, copy }          )                    {
  const [from, until] = [later(copy, -APART), later(at, APART)];
  const threads = new Map(lines.flatMap((line) => line.kind === 'asked' && line.desk === desk ? [[line.item, line.thread]         ] : []));
  const all = new Map                                                                 ();
  for (const line of lines) {
    if (!('desk' in line) || line.desk !== desk || line.at < from || line.at > until) continue;
    if (line.kind !== 'asked' && !isOfAnAnswer(line.mark)) continue;
    const item = 'item' in line ? line.item : line.mark.split('/')[0]          ;
    /** The desk says nothing here of a question of another area, so only what was surely taken after the copy counts as lost. */
    if (!threads.has(item) && line.at < copy) continue;
    const its = all.get(item) ?? { isAsked: false, marks: new Map() };
    all.set(item, its);
    if (line.kind === 'asked') its.isAsked = true; else its.marks.set(line.mark, line.kind === 'used' ? line.what : its.marks.get(line.mark) ?? null);
  }
  return [...all].map(([item, its]) => ({ item, thread: threads.get(item) ?? null, ...its }));
}
/** What of it the desk has no more. `there`: what it shows of the question now, or null when it has none of this number. */
function lostOf({ item, isAsked, marks }        , there                                         , { at }          )                  {
  const isLost = (mark        , used               ) => {
    const one = there?.answers.find((answer) => answer.mark === mark);
    return one === undefined || (one.ended?.why === 'taken-back' && one.ended.at === at) || (used !== null && (one.use === null || one.use.at === at));
  };
  return [...there === null && isAsked ? [{ kind: 'question'         , item }] : [], ...[...marks].flatMap(([mark, used]) => isLost(mark, used) ? [{ kind: 'answer'         , mark, used }] : [])];
}
return { sinceTheCopy, lostOf };
})();
partsOfThisVersion['src/asking/domain/leaving.ts'] = await (async () => {
const { sentText: sentText } = partsOfThisVersion['src/shared/both/text.js'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
/** Without the one line break with which a file ends. */
const asSent = (text        ) => text.replace(/\r?\n$/, '');
/** The sum that stands in the answer of whoever agreed to this. */
const sumAgreed = (agree                                , files                                                  )         => sumOf(sentText({ ...agree, files: files.filter(({ goes_out }) => goes_out).map(({ sha256 }) => sha256) }));
/** What is about to go out: the text, where and to whom, null when nobody says so, and the files by their names here and their sums. */
/** What differs from that to which the person agreed, or null. Every file that they saw going out goes, and no other one. */
function differs({ agree, files }          , leaving                            )               {
  const [agreed, sent] = [asSent(agree?.text ?? '').split('\n'), asSent(leaving.text).split('\n')];
  const line = [...agreed, ''].findIndex((one, n) => one !== sent[n]);
  if (agree === null || asSent(agree.text) !== asSent(leaving.text)) return { is: 'other-text', line: (line < 0 ? agreed.length : line) + 1 };
  if (leaving.place !== null && leaving.place !== agree.place) return { is: 'other-place', agreed: agree.place };
  if (leaving.to !== null && leaving.to !== agree.to) return { is: 'other-to', agreed: agree.to };
  const out = files.filter(({ goes_out }) => goes_out);
  const other = leaving.files.find(({ sha256 }) => !out.some((one) => one.sha256 === sha256));
  if (other) return { is: 'other-file', path: other.path };
  const missing = out.find(({ sha256 }) => !leaving.files.some((one) => one.sha256 === sha256));
  return missing ? { is: 'file-missing', name: missing.name } : null;
}
const same = (one        ) => one.trim().toLowerCase();
/** Which answers somebody names: by the letter that stands before it on the page, or by its words. Two that fit are none. */
function pickNamed(options                     , typed        )                {
  const fits = options.flatMap(({ choice }, n) => same(typed) === same(choice) || same(typed) === letterOf(n + 1).toLowerCase() ? [n + 1] : []);
  return fits.length === 1 ? fits[0] ?? null : null;
}
/** The letter before an answer, by its place from 1. */
const letterOf = (pick        ) => String.fromCharCode(64 + pick);
return { asSent, sumAgreed, differs, pickNamed, letterOf };
})();
partsOfThisVersion['src/asking/domain/judged.ts'] = await (async () => {
const { isWhole: isWhole } = partsOfThisVersion['src/questions/offers.ts'];
const { canonical: canonical } = partsOfThisVersion['src/shared/both/text.js'];
const { closed: closed, list: list, orNull: orNull, second: second, sum: hex, text: text, whole: whole } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { askedAs: askedAs, cameBefore: cameBefore, isOvertaken: isOvertaken } = partsOfThisVersion['src/asking/domain/asked.ts'];
const { sumAgreed: sumAgreed } = partsOfThisVersion['src/asking/domain/leaving.ts'];
/** What this computer makes of an answer. All that counts of it stands in its text. `why`: why it is not to be taken for the word of the person, or null when it is. Nobody here looks at a signature: the desk is believed. */
/** All by which a computer judges: nothing of it comes from the desk. A word stands where the computer cannot tell. */
const FILE = closed({ sha256: hex, bytes: whole(0), type: text(200), name: text(1000), says: orNull(text(10_000)) });
const SAYS = closed({
  form: text(60), desk: text(120), area: orNull(text(60)), item: text(20), kind: text(20), print: text(80), pick: orNull(whole(1)), agreed: orNull(hex),
  words: orNull(text(1_000_000)), files: list(FILE, 1000), person: text(200), key: text(200), at: second,
});
/** Why this is no text of an answer, or null. */
function formOf(said               )                                           {
  if (said['form'] !== 'front-desk says 1') return 'unknown-form';
  return SAYS(said) === null ? null : 'other-question';
}
/** Empty for something that has no one spelling. */
function sumOfText({ text: said }       )         {
  try { return sumOf(canonical(said)); } catch (error) { if (error instanceof RangeError) return ''; throw error; }
}
/** The meaning of an answer, or null when it fits none to this question. */
function meaning({ kind, shown: { options, agree, files } }       , { pick, agreed }               )                                                   {
  if (agreed !== null && !(kind === 'consent' && pick === 1)) return null;
  if (pick === null) return { means: 'words', choice: null, pick };
  if (kind === 'decision') { const one = options[pick - 1]; return one ? { means: 'picks', choice: one.choice, pick } : null; }
  if (kind === 'steps') return pick === 1 ? { means: 'done', choice: null, pick } : null;
  if (pick === 2) return { means: 'declines', choice: null, pick };
  return pick === 1 && agree !== null && agreed === sumAgreed(agree, files) ? { means: 'agrees', choice: null, pick } : null;
}
/** Why the answer says nothing about the question that somebody asked about, or null. */
function oddIn(question       , { text: said }       , { item, mark }                                , { memory, desk, area }                                                                       )             {
  if (desk === null) return 'no-desk';
  if (area === null) return 'no-area';
  const fits = isWhole(question) && question.item === String(item) && said.item === question.item && said.desk === question.desk && said.desk === desk && said.area === question.area && said.area === area && said.kind === question.kind && said.print === question.print;
  if (!fits || meaning(question, said) === null) return 'other-question';
  const asked = askedAs(memory, question);
  if (asked !== null && asked !== question.print) return 'not-as-asked';
  return isOvertaken(memory, question, mark) ? 'overtaken' : null;
}
/** `odd`: why it says nothing about what somebody asked for. `read`: what its text means. */
function judgedBy({ mark, proof: given, ended, use, replies, went_back: back }        , own     , { odd, read }                                                                                                                )         {
  const proof = given                    ;
  const [sum, said] = [sumOfText(proof), proof.text];
  const why = typeof own.memory === 'string' ? 'no-memory' : formOf(said) ?? odd(proof);
  const means = why === null ? read(said) : null;
  return {
    mark, person: String(said['person']), at: String(said['at']), words: why === null ? said.words : null, files: why === null ? said.files : [],
    why, means: means?.means ?? null, choice: means?.choice ?? null, pick: means?.pick ?? null, proof, sum, ended, use, replies, wentBack: back ?? null,
  };
}
const linesIn = ({ memory }     ) => typeof memory === 'string' ? [] : memory;
/** Checks an answer to the question `item`. Nothing that the desk says beside its text is held for a part of it. */
function judged(answer        , item        , own     )         {
  return judgedBy(answer, own, {
    read: (said) => meaning(answer.question, said),
    odd: (proof) => oddIn(answer.question, proof, { item, mark: answer.mark }, { memory: linesIn(own), desk: own.desk, area: own.area }),
  });
}
/**
 * Checks a consent of another area. Its question stays there, so the answer is held against what is about to go out from here: `agreed`
 * is the sum of that. One of the own area never comes this way, for its question is known here and has to be looked at.
 */
const judgedFromAfar = (answer                                , { item, agreed }                                  , own     )         => judgedBy({ ...answer, ended: null, use: null, replies: [] }, own, {
  read: () => ({ means: 'agrees', choice: null, pick: 1 }),
  odd({ text: said }) {
    if (own.desk === null) return 'no-desk';
    if (own.area === null) return 'no-area';
    if (said.item !== item || said.desk !== own.desk || said.area === null || said.area === own.area || said.kind !== 'consent' || said.pick !== 1 || said.agreed !== agreed) return 'other-question';
    return isOvertaken(linesIn(own), { desk: own.desk, item }, answer.mark) ? 'overtaken' : null;
  },
});
/** Checks words to the coordinator. They belong to no question, so they choose nothing and agree to nothing. A desk may hand out the same ones once more under another mark: those say nothing new. */
const judgedWords = (words                                , own     )         => judgedBy({ ...words, ended: null, use: null, replies: [] }, own, {
  read: () => ({ means: 'words', choice: null, pick: null }),
  odd(proof) {
    const { text: said } = proof;
    if (own.desk === null) return 'no-desk';
    if (said.kind !== 'say' || said.item !== 'say' || said.pick !== null || said.agreed !== null) return 'other-question';
    return cameBefore(linesIn(own), { desk: own.desk, mark: words.mark }, sumOfText(proof)) ? 'came-before' : null;
  },
});
/** Whether somebody may act by it. A decision in words is an answer; words to a consent or to steps are none. */
const isYes = (question       , { why, means, wentBack }        )          => why === null && wentBack === null && means !== null && means !== 'declines' && (means !== 'words' || (question.kind === 'decision'));
return { judged, judgedFromAfar, judgedWords, isYes };
})();
partsOfThisVersion['src/asking/domain/listed.ts'] = await (async () => {
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isTyped: isTyped, projectOf: projectOf, isFromMaya: isFromMaya } = partsOfThisVersion['src/asking/domain/turn.ts'];
/** A thread as the program that runs the agents keeps it. `isStarted`: another thread, a board or a computer started it, or it is a side talk. */
/** A message that was written into a thread, with the turn that it came into. */
/** So many rows go to the desk. */
const ROWS_MOST = 300;
const isOpen = (one       , now        ) => !(one.isSettled || (one.snoozedUntil !== null && one.snoozedUntil > now) || one.isArchived || one.isDeleted || one.isProjectGone || one.moved !== null);
/**
 * How a thread stands for words, beside what the list says of it: `newer` with the thread that took its place, which is the newest of its
 * title and project that nobody else started, `archived`, or `open` for one that a message goes into.
 */
function standingFor(all                  , id        , lasting               , now        )                                                               {
  const asked = all.find((one) => one.id === id);
  if (!asked || isOpen(asked, now)) return { is: 'open' };
  const newer = projectOf(asked.title, lasting) === null ? [] : all.filter((one) => !one.isStarted && one.title === asked.title && one.projectId === asked.projectId && one.since > asked.since && !(one.isArchived || one.isDeleted || one.isProjectGone || one.moved !== null));
  const [thread] = newer.toSorted((one, other) => other.since.localeCompare(one.since));
  return thread ? { is: 'newer', thread } : { is: asked.isArchived ? 'archived' : 'open' };
}
/** Who stands in the list: nobody else started it, and it is open. */
const listable = (all                  , now        ) => all.filter((one) => !one.isStarted && isOpen(one, now) && one.id.length <= 200);
/** When the person last talked there: by what they typed or spoke there, and by the hour of their words from the page. */
function talkedAt(messages                    , fromPage               )                {
  return messages.reduce               ((last, one) => (isTyped(one) || isFromMaya(one)) && (last === null || one.at > last) ? one.at : last, fromPage);
}
const cut = (text        ) => text.length <= 200 ? text : `${text.slice(0, 199)}\u2026`.toWellFormed();
const later = (one               , other               ) => (other ?? '').localeCompare(one ?? '');
/**
 * The rows of the list in their order: the groups by the latest talk of any member and those without a group last, in a group the leads
 * first, then the latest talked with, then by name. Of more than fit, the leads and those talked with last stay.
 */
function rowsOf(listed                  , talked                                    , lasting               )        {
  const all = listed.map((one)      => ({
    id: one.id, title: cut(one.title.trim() === '' ? one.id : one.title), group: one.group && { id: cut(one.group.id), name: cut(one.group.name.trim() === '' ? one.group.id : one.group.name) },
    project: one.project === null || one.project.trim() === '' ? null : cut(one.project), lead: projectOf(one.title, lasting) !== null, child: false, closed: false,
    working: one.working, asks: one.asks, talked: talked.get(one.id) ?? null,
  }));
  const before = (one     , other     ) => Number(other.lead) - Number(one.lead) || later(one.talked, other.talked) || one.title.localeCompare(other.title) || one.id.localeCompare(other.id);
  const some = all.toSorted(before).slice(0, ROWS_MOST);
  const latest = new Map                ();
  for (const { group, talked: at } of some) if (group && at !== null && at > (latest.get(group.id) ?? '')) latest.set(group.id, at);
  const sorted = some.toSorted((one, other) => Number(one.group === null) - Number(other.group === null)
    || later(latest.get(one.group?.id ?? '') ?? null, latest.get(other.group?.id ?? '') ?? null) || (one.group?.id ?? '').localeCompare(other.group?.id ?? '') || before(one, other));
  /** Of one title the newest stands first: it is the one that takes the words to the coordinator. */
  const since = new Map(listed.map((one) => [one.id, one.since]));
  const newest = new Map               ();
  for (const one of sorted) newest.set(one.title, [...newest.get(one.title) ?? [], one]);
  for (const same of newest.values()) same.sort((one, other) => (since.get(other.id) ?? '').localeCompare(since.get(one.id) ?? ''));
  return sorted.map((one) => newest.get(one.title) .shift() );
}
const sumOfRows = (rows                ) => sumOf(JSON.stringify(rows));
return { ROWS_MOST, isOpen, standingFor, listable, talkedAt, rowsOf, sumOfRows };
})();
partsOfThisVersion['src/asking/acts/bring.ts'] = await (async () => {
const { closedBy: closedBy, isFinal: isFinal } = partsOfThisVersion['src/questions/offers.ts'];
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { NOWHERE: NOWHERE } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { askedAs: askedAs, broughtHere: broughtHere, isWithoutThread: isWithoutThread, isWrittenDown: isWrittenDown, signedIn: signedIn, threadsOf: threadsOf } = partsOfThisVersion['src/asking/domain/asked.ts'];
const { judged: judged, judgedWords: judgedWords } = partsOfThisVersion['src/asking/domain/judged.ts'];
const { leadOf: leadOf, placeOf: placeOf } = partsOfThisVersion['src/asking/domain/letters.ts'];
const { isOpen: isOpen, standingFor: standingFor } = partsOfThisVersion['src/asking/domain/listed.ts'];
const { opening: opening } = partsOfThisVersion['src/asking/domain/turn.ts'];
const { noteTalk: noteTalk, talksIn: talksIn } = partsOfThisVersion['src/asking/acts/remember.ts'];
const { note: note, noteThread: noteThread, threadsIn: threadsIn } = partsOfThisVersion['src/asking/acts/remember.ts'];
/** What stands in a letter. `opening`: its first characters, by which it is found again. `isFinal`: what they were asked cannot be undone, or is a consent. `replaces`: when the answer was given whose place it takes. */
/**
 * What became of a letter. `later`: it is looked at again with the next round. `another`: another program brings it. `no-asker`: this computer asked no such
 * question, so nothing of it goes into a thread. `closed-threads`: nobody can look into the threads. `not-taken`: the program that keeps them refused it. `other-lead`: words for another thread than the one that this
 * computer knows as the coordinator's. `no-memory`: nobody can write down here that it was brought.
 */
/**
 * Tells the desk that a program that waited has the answer, so that no carrier brings it once more. Whoever waited hears the answer whatever the desk says to this:
 * it can be read again at any time, and a letter that stays begun is let go like that of a carrier that was cut.
 */
async function heardBy(by        , { mark }                      , tells                   )                {
  const begun = await tells({ mark, became: 'begun', by, thread: null, doubt: null });
  if (begun.ok) await tells({ mark, became: 'ended', by, thread: null, doubt: null });
}
/** Nothing that was handed to the threads can still arrive after this time. */
const UNSURE = 2 * MINUTE;
/** This computer remembers no such question, so the letter goes into no thread. */
const NOT_ASKED = 'no-asker';
/** What stands in a letter, by its kind. `answer`: what this computer makes of the one that came with it, or that it cites. */
function worded(letter                                   , answer               , its                                   , isShown         , isYes         )          {
  switch (letter.kind) {
    case 'words': return { ...its, kind: 'words', words: answer          , isShown, isYes };
    case 'back': return { ...its, kind: 'back', of: letter.of };
    case 'later': return { ...its, kind: 'later', until: letter.until };
    case 'closed': { const { why, quotes, cites } = letter; return { ...its, kind: 'closed', why, quotes, wentBack: letter.went_back ?? null, cites: cites && { item: cites.question.item, answer: answer           } }; }
    case 'clear': return { ...its, kind: 'clear', of: letter.of, stands: standsIn(letter.answer.proof), question: letter.answer.question, answer: answer          , isFinal: isFinal(letter.answer.question) };
    case 'answer': {
      const { question, proof } = letter.answer;
      return { ...its, kind: 'answer', question, answer: answer          , isFinal: isFinal(question), replaces: replacedIn(proof) };
    }
  }
}
/** The hour of the answer whose place this one takes, as the desk says it beside the text. A desk of version 0.1.8 does not. */
function replacedIn({ signed }                                               )                {
  return typeof signed['replaces'] === 'string' ? signed['replaces'] : null;
}
const standsIn = ({ signed }                                               )          => typeof signed['stands'] === 'string';
/** Brings one letter into its thread, once. The desk hears of it before and after, so whoever goes on after a cut looks into the thread first. */
async function bring({ by, threads, asked, brought, talks, own, lasting, coordinator, yesEverywhere, at, now, says, tells, letsGo }          , letter        )                {
  const { mark, way } = letter;
  if (letter.kind === 'news') return 'later';
  const isWords = letter.kind === 'words';
  /** Words that name a thread go there, and only where the settings let the page talk. */
  const isForThread = isWords && letter.to.id !== null;
  if (isForThread && talks === null) return 'later';
  if (isWords && !isForThread && (coordinator === null || letter.to.title !== coordinator)) return 'other-lead';
  const item = isWords ? mark : closedBy(mark) ?? mark.split('/')[0]          ;
  const { memory, desk } = own;
  if (typeof memory === 'string') return 'later';
  const answered = letter.kind === 'answer' || letter.kind === 'clear' ? letter.answer : null;
  const answer = isWords ? judgedWords(letter, own) : answered && judged(answered, Number(item), own);
  const isAskedHere = isWords || (desk !== null && askedAs(memory, { desk, item }) !== null);
  const cited = letter.kind === 'closed' && letter.cites ? judged(letter.cites, Number(letter.cites.question.item), own) : null;
  if (!isAskedHere) return NOT_ASKED;
  if (way.state === 'begun' && way.by !== by) return 'another';
  const into = await threadsIn(brought);
  if (typeof into === 'string') return 'no-memory';
  const tell = (became                            , thread                                     , on         ) => tells({ mark, became, by, thread: thread && { id: thread.id, title: thread.title }, doubt: null, ...on === undefined ? {} : { on } });
  const notes = async (delivery                  , thread        , turn               )                => { if (talks) await noteTalk(talks, { at: now(), mark, thread, turn, delivery }); };
  const ends = async (thread                              )                => (await tell('ended', thread)).ok ? 'brought' : 'later';
  /** A letter that repeats what a person said is written down here before it goes in. */
  const isNoted = desk !== null && answer !== null && answer.why === null;
  /** Whether this text is the letter. A desk that lost its folder counts from the first mark again, so what went in here for another answer is another letter with the same mark. */
  const isThis = (text        ) => { const signed = desk === null ? null : signedIn(memory, desk, sumOf(text)); return signed === null ? isNoted === false : signed === answer?.sum; };
  /** Whether it stands there, or in another thread into which it went from here: a new thread of the same title gets nothing that the one before it had. Words that came before under another mark stand there too, whatever the desk calls them now. */
  const stands = async (thread        ) => {
    const cameBefore = isWords && answer?.why === 'came-before';
    const isAnywhere = desk !== null && answer !== null && isWithoutThread(memory, into, { desk, mark }, answer.sum);
    const all = isAnywhere ? [null] : new Set([thread, ...desk === null || answer === null ? [] : threadsOf(into, { desk, mark }, answer.sum)]);
    const there = cameBefore ? [] : await Promise.all([...all].map((one) => threads.holds(one, opening(mark))));
    if (there.includes('could not ask')) return 'could not ask';
    const isThere = cameBefore || there.flat().some(isThis);
    if (isThere || !isForThread || !talks) return isThere;
    const turn = await threads.answeredWith(thread, opening(mark));
    if (turn === 'could not ask') return turn;
    const before = await talksIn(talks);
    if (turn !== null && before !== 'could not ask' && !before.some((one) => one.mark === mark && one.delivery === 'answered')) await notes('answered', thread, turn);
    return turn !== null;
  };
  const facts = isForThread ? await threads.facts(letter.to) : [];
  const named = isForThread ? facts === 'could not ask' ? facts : facts.map((one) => listedOf(one, at)) : await threads.named(letter.to);
  if (named === 'could not ask') return 'closed-threads';
  const place = isForThread ? placeOf(letter.to, named, lasting) ?? (facts === 'could not ask' ? null : reopened(facts, letter.to.id, lasting, at)) : isWords ? leadOf(letter.to.title, named) : placeOf(letter.to, named, lasting);
  const begun = way.state === 'begun' ? way.thread : null;
  if (begun) {
    const there = await stands(begun.id);
    if (there === 'could not ask') return 'closed-threads';
    if (there) return ends(begun);
    if (Math.abs(between(way.at, at)) < UNSURE) return 'later';
  }
  if (place === null) {
    const moved = facts === 'could not ask' ? null : facts.find((one) => one.id === letter.to.id)?.moved ?? null;
    /** The desk has heard it already, when the letter names the new place. */
    if (moved && way.thread?.id === moved.thread) return 'nowhere';
    if (moved) await tell('moved', { id: moved.thread, title: letter.to.title }, moved.on); else await tell(NOWHERE, null);
    return 'nowhere';
  }
  if (place.asks) return 'later';
  if (begun && begun.id !== place.id) { await letsGo(mark); return 'later'; }
  if (!begun) {
    const said = await tell('begun', place);
    if (!said.ok) return said.not.is === 'refused' ? 'another' : 'later';
    /** A desk that forgot gives a letter out once more. */
    const there = await stands(place.id);
    if (there === 'could not ask') return 'closed-threads';
    if (there) return ends(place);
  }
  /** Written down first, so that nobody can hand the same words in here twice, and nobody can call something else a letter of a person. */
  const text = says(worded(letter, answer ?? cited, { opening: opening(mark), item }, talks !== null, yesEverywhere));
  const sum = sumOf(text);
  if (isNoted) {
    const its = { at: now(), desk, mark, signed: answer.sum, letter: sum };
    if (!broughtHere(memory).has(sum) && await note({ journal: asked }, { kind: 'brought', ...its }) !== 'written') return 'no-memory';
    if (!isWrittenDown(into, sum, place.id) && await noteThread(brought, { ...its, thread: place.id }) !== 'written') return 'no-memory';
  }
  if (isForThread) return sends(place, text);
  const wrote = await threads.write(place.id, text);
  /** T3 may say no and have it all the same. */
  const kept = wrote === 'refused' ? await threads.holds(place.id, text) : [];
  if (wrote === 'written' || (kept !== 'could not ask' && kept.includes(text))) return ends(place);
  if (wrote === 'could not ask') return 'later';
  await letsGo(mark);
  return 'not-taken';
  /** Looks once more whether the thread asks, for it would take the words as its answer. One thread that does not take them slows no other letter. */
  async function sends(into        , words        )                {
    const standing = await threads.standing(into.id);
    if (standing === 'could not ask') return 'closed-threads';
    if (standing.asks) { await letsGo(mark); return 'later'; }
    await notes('sending', into.id, standing.run);
    const came = await threads.send(into.id, words);
    if (came === 'could not ask') return 'later';
    if (came === 'refused') {
      const there = await threads.holds(into.id, words);
      if (there !== 'could not ask' && there.includes(words)) return ends(into);
      await letsGo(mark);
      return 'later';
    }
    if (came.is !== 'answered') { await notes(came.is, into.id, came.run); return ends(into); }
    const turn = await threads.answeredWith(into.id, opening(mark));
    await notes('answered', into.id, typeof turn === 'string' && turn !== 'could not ask' ? turn : standing.run);
    return ends(into);
  }
}
/** The named thread, or the one that took its place, when it is closed and a message opens it again: T3 takes none for one that is archived, deleted or moved away, or whose project is. */
function reopened(facts                  , id               , lasting               , now        )                {
  const standing = id === null ? null : standingFor(facts, id, lasting, now);
  const one = standing?.is === 'newer' ? standing.thread : facts.find((each) => each.id === id);
  return one && !one.isStarted && !one.isArchived && !one.isDeleted && !one.isProjectGone && one.moved === null ? listedOf(one, now) : null;
}
/** A thread for words: open, and nobody else started it. */
const listedOf = (one       , now        )         => ({ id: one.id, title: one.title, project: one.projectId, isOwn: !one.isStarted, isOpen: !one.isStarted && isOpen(one, now), asks: one.asks, since: one.since });
return { heardBy, UNSURE, bring };
})();
partsOfThisVersion['src/asking/acts/tell-lost.ts'] = await (async () => {
const { LOOKS_AGAIN: LOOKS_AGAIN } = partsOfThisVersion['src/asking/domain/in-vain.ts'];
const { placeOf: placeOf } = partsOfThisVersion['src/asking/domain/letters.ts'];
const { lostOf: lostOf, sinceTheCopy: sinceTheCopy } = partsOfThisVersion['src/asking/domain/lost.ts'];
const { opening: opening } = partsOfThisVersion['src/asking/domain/turn.ts'];
const { heardBack: heardBack, notesTold: notesTold } = partsOfThisVersion['src/asking/acts/believe.ts'];
const { UNSURE: UNSURE } = partsOfThisVersion['src/asking/acts/bring.ts'];
const { callDesk: callDesk } = partsOfThisVersion['src/asking/acts/call.ts'];
/** What a carrier knows of this since its start: what each thread has lost, when it handed something in whose end nobody knows, and when it found no thread. */
const nothingLost = ()           => ({ lost: new Map(), handed: new Map(), nowhere: new Map() });
/** Null when the desk does not say it now. */
async function lostIn(to            , all                   , back          )                                  {
  const lost         = [];
  for (const one of all) {
    const there = await callDesk(to, 'show', { item: Number(one.item) });
    if (!there.ok && !(there.not.is === 'refused' && there.not.refused.refused === 'gone')) return null;
    lost.push(...lostOf(one, there.ok ? there.value : null, back));
  }
  return lost;
}
/** Tells every thread of this computer once what the desk has lost of it with its last return, also days later: this computer knows it out of its own files. */
async function tellsLost({ settings, to, memory, desk, threads, lasting, passed, says }         , heard          )                           {
  const back = await heardBack(settings, desk);
  if (back === null) return [];
  if (back === 'could not ask') return ['no-memory'];
  const byThread = new Map                                                                  ();
  for (const one of sinceTheCopy(memory, desk, back)) {
    if (one.thread === null || back.told.includes(one.thread.id)) continue;
    byThread.set(one.thread.id, { thread: one.thread, all: [...byThread.get(one.thread.id)?.all ?? [], one] });
  }
  const [went, told] = [[]          , []            ];
  /** Two threads of which one took the place of the other hear it together. */
  const into = new Map                                                         ();
  for (const [id, { thread, all }] of byThread) {
    const key = `${back.at} ${id}`;
    if (passed - (heard.nowhere.get(key) ?? -Infinity) < LOOKS_AGAIN) continue;
    const lost = heard.lost.get(key) ?? await lostIn(to, all, back);
    if (lost === null) { went.push('later'); continue; }
    heard.lost.set(key, lost);
    if (lost.length === 0) { told.push(id); continue; }
    const named = await threads.named(thread);
    if (named === 'could not ask') { went.push('closed-threads'); continue; }
    const place = placeOf(thread, named, lasting);
    if (place === null) { heard.nowhere.set(key, passed); went.push('nowhere'); continue; }
    const its = into.get(place.id) ?? { place, from: [], lost: [] };
    into.set(place.id, its);
    its.from.push(id);
    its.lost.push(...lost);
  }
  for (const { place, from, lost } of into.values()) {
    const became = await tells(place, says({ kind: 'went-back', opening: opening('back'), item: '', at: back.at, copy: back.copy, lost }));
    if (became === 'brought') told.push(...from);
    went.push(became);
  }
  return told.length > 0 && await notesTold(settings, desk, back.at, told) !== 'written' ? [...went, 'no-memory'] : went;
  async function tells(place        , text        )                {
    const first = text.split('\n')[0]          ;
    const there = await threads.holds(place.id, first);
    if (there === 'could not ask') return 'closed-threads';
    if (there.length > 0) return 'brought';
    const [key, handed] = [`${first} ${place.id}`, heard.handed.get(`${first} ${place.id}`)];
    if (place.asks || (handed !== undefined && passed - handed < UNSURE)) return 'later';
    const wrote = await threads.write(place.id, text);
    if (wrote === 'written') return 'brought';
    heard.handed.set(key, passed);
    return wrote === 'refused' ? 'not-taken' : 'later';
  }
}
/** The same of what was asked or used outside every thread, for whoever looks there, and once. Null when nothing is to be told, or the desk does not say it now. */
async function lostOutside({ settings, to, memory, desk }      )                                                         {
  const back = await heardBack(settings, desk);
  if (back === null || back === 'could not ask' || back.told.includes(null)) return null;
  const lost = await lostIn(to, sinceTheCopy(memory, desk, back).filter(({ thread }) => thread === null), back);
  if (lost === null || await notesTold(settings, desk, back.at, [null]) !== 'written' || lost.length === 0) return null;
  return { at: back.at, copy: back.copy, lost };
}
return { nothingLost, tellsLost, lostOutside };
})();
partsOfThisVersion['src/asking/domain/talking.ts'] = await (async () => {
const { CALL_MOST: CALL_MOST, THERE_MOST: THERE_MOST } = partsOfThisVersion['src/questions/offers.ts'];
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { blackedOut: blackedOut } = partsOfThisVersion['src/asking/domain/secrets.ts'];
const { isFromMaya: isFromMaya, isTyped: isTyped } = partsOfThisVersion['src/asking/domain/turn.ts'];
/** A turn as the program that runs the agents keeps it. `from`: the one that this one goes on from. `isHeld`: the queue holds it back. */
/** Words that the program gave to a question of a thread, so they stand in no message there. */
/** A turn with the person's words, before anybody has read what the agent wrote in it. */
/** After a restart it takes a moment until the turn goes on. */
const GOES_ON = 2 * MINUTE;
const PAGE = /^\[front-desk (W\d{1,9})\]/;
const WORKS = ['preparing', 'starting', 'running'];
/** So much of an answer goes, and so much of all turns in one call, with room for the rest of it. */
const [LAST_MOST, ROOM, SHORT] = [20_000, CALL_MOST * 0.9, 10_000];
const cut = (text        , most        ) => text.length <= most ? text : `${text.slice(0, most - 1)}\u2026`.toWellFormed();
const shown = (text        , most        ) => { const said = cut(blackedOut(text).toWellFormed(), most); return said.trim() === '' ? '\u2026' : said; };
function saidBy(one         , brought                     )                    {
  const mark = one.by === 'program' ? undefined : PAGE.exec(one.text)?.[1];
  const its = { id: one.id, at: one.at };
  if (mark !== undefined) return brought.has(sumOf(one.text)) ? { ...its, by: 'page', mark, text: null } : null;
  if (isFromMaya(one)) return { ...its, by: 'maya', mark: null, text: shown(one.text, THERE_MOST.text) };
  return isTyped(one) ? { ...its, by: 'typed', mark: null, text: shown(one.text, THERE_MOST.text) } : null;
}
function stateOf(run     , asks         , now        )                                {
  const ended = run.completed ?? run.requested;
  if (run.status === 'queued') return { state: run.isHeld ? 'held' : 'waits', since: run.requested };
  if (run.status === 'cancelled') return { state: 'cancelled', since: ended };
  if (run.status === 'completed') return { state: 'ended', since: ended };
  const since = run.started ?? run.requested;
  if (run.status === 'waiting' || (asks && WORKS.includes(run.status))) return { state: 'asks', since };
  if (WORKS.includes(run.status) || between(ended, now) < GOES_ON) return { state: 'works', since };
  return { state: 'stopped', since: ended };
}
/**
 * The last turns in which the person said something, the oldest first. A turn that was cut counts together with those that go on from it.
 * `brought`: the letters that this computer has brought, by the sum of each.
 */
function heardIn({ runs, said }         , { brought, answered, asks, now, most }                                                                                                           )                                       {
  const byId = new Map(runs.map((one) => [one.id, one]));
  const goesOn = new Set(runs.map(({ from }) => from));
  const into = new Map                   ();
  for (const one of said) if (one.run !== null) into.set(one.run, [...into.get(one.run) ?? [], one]);
  const turns          = [];
  let earlier = false;
  for (const head of runs.toReversed()) {
    if (goesOn.has(head.id)) continue;
    const chain        = [];
    for (let run                  = head; run && !chain.includes(run); run = run.from === null ? undefined : byId.get(run.from)) chain.unshift(run);
    const all = chain.flatMap(({ id }) => into.get(id) ?? []).toSorted((one, other) => one.at.localeCompare(other.at) || one.id.localeCompare(other.id));
    const theirs = [
      ...all.flatMap((one) => saidBy(one, brought) ?? []),
      ...answered.filter(({ turn }) => chain.some(({ id }) => id === turn)).map((one)             => ({ id: `answered-${one.mark}`, at: one.at, by: 'page', mark: one.mark, text: null, answered: true })),
    ].toSorted((one, other) => one.at.localeCompare(other.at));
    const first = theirs[0];
    if (!first) continue;
    if (turns.length === most) { earlier = true; break; }
    const other = all.find((one) => one.at > first.at && saidBy(one, brought) === null);
    turns.unshift({ id: (chain[0]       ).id, runs: chain.map(({ id }) => id), ...stateOf(head, asks, now), said: theirs.slice(0, THERE_MOST.said), first: first.at, other: other?.at ?? null });
  }
  return { turns, earlier };
}
/** What goes to the desk of these turns, with what the agent wrote in them. Nothing leaves here with a key or a password in it. */
function toldOf({ turns, earlier }                                               , wrote                    )                                      {
  const written = ({ id, at, text }         ) => ({ id, at, text: shown(text, LAST_MOST) });
  let all = turns.map(({ id, runs, state, since, said, first, other })       => {
    const its = wrote.filter((one) => one.run !== null && runs.includes(one.run) && one.text.trim() !== '').toSorted((one, two) => one.at.localeCompare(two.at) || one.id.localeCompare(two.id));
    const last = state === 'ended' ? its.at(-1) : undefined;
    const before = last && other !== null ? its.findLast((one) => one.at >= first && one.at < other) : undefined;
    return { id, state, since, said, last: last ? written(last) : null, before: before && before.id !== last?.id ? written(before) : null };
  });
  const size = () => new TextEncoder().encode(JSON.stringify(all)).length;
  let cutOff = earlier;
  while (all.length > 1 && size() > ROOM) { all = all.slice(1); cutOff = true; }
  if (size() > ROOM) all = all.map((one) => ({ ...one, said: one.said.map((each) => each.text === null ? each : { ...each, text: cut(each.text, SHORT) }) }));
  return { turns: all, earlier: cutOff };
}
return { heardIn, toldOf };
})();
partsOfThisVersion['src/asking/acts/tell.ts'] = await (async () => {
const { between: between, DAY: DAY, latest: latest, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { broughtHere: broughtHere } = partsOfThisVersion['src/asking/domain/asked.ts'];
const { listable: listable, rowsOf: rowsOf, standingFor: standingFor, sumOfRows: sumOfRows, talkedAt: talkedAt } = partsOfThisVersion['src/asking/domain/listed.ts'];
const { heardIn: heardIn, toldOf: toldOf } = partsOfThisVersion['src/asking/domain/talking.ts'];
const { opening: opening } = partsOfThisVersion['src/asking/domain/turn.ts'];
const { noteTalk: noteTalk, remembered: remembered, talksIn: talksIn, threadsIn: threadsIn } = partsOfThisVersion['src/asking/acts/remember.ts'];
/** What the desk has of this computer, as far as the carrier knows: the list by its sum, and each thread that it reads. */
const nothingTold = ()       => ({ list: null, next: 0, turns: new Map() });
/** So often the list is read, and so long after one that took more than a second. Turns that have not changed go again after the first. */
const [OFTEN, SELDOM] = [10 * SECOND, 60 * SECOND];
/** Reads and sends what the desk asked for, each only when it has changed. Nothing is read of what nobody asked. */
async function tellsDesk(to         , ordered         , told      )                                                  {
  if (ordered.list === 'no') { told.list = null; told.next = 0; }
  const reads = new Set(ordered.read.map(({ thread }) => thread));
  for (const thread of told.turns.keys()) if (!reads.has(thread)) told.turns.delete(thread);
  const isDue = ordered.list !== 'no' && (told.list === null || to.passed() >= told.next);
  if (!isDue && ordered.read.length === 0) return 'told';
  const [known, into, notes] = [await remembered(to.asked), await threadsIn(to.brought), await talksIn(to.talks)];
  if (typeof known === 'string' || typeof into === 'string' || typeof notes === 'string') return 'no-memory';
  if (isDue) {
    const began = to.passed();
    const facts = await to.threads.facts(null);
    if (facts === 'could not ask') return facts;
    await to.readList(to.now());
    const listed = listable(facts, to.now());
    const talked = await to.threads.talked(listed.map(({ id }) => id));
    if (talked === 'could not ask') return talked;
    const fromPage = new Map                ();
    for (const { mark, thread, at } of into) if (mark.startsWith('W')) fromPage.set(thread, latest(fromPage.get(thread) ?? at, at));
    const rows = rowsOf(listed, new Map(listed.map(({ id }) => [id, talkedAt(talked.get(id) ?? [], fromPage.get(id) ?? null)])), to.lasting);
    const sum = sumOfRows(rows);
    told.next = to.passed() + (to.passed() - began > SECOND ? SELDOM : OFTEN);
    if (sum !== told.list && (await to.lists({ list: 'open', rows })).ok) told.list = sum;
  }
  const brought = broughtHere(known);
  const all = ordered.read.length === 0 ? [] : await to.threads.facts(null);
  if (all === 'could not ask') return all;
  for (const { thread, turns: most } of ordered.read) {
    const [history, standing] = [await to.threads.history(thread), await to.threads.standing(thread)];
    if (history === 'could not ask' || standing === 'could not ask') return 'could not ask';
    const answered = notes.flatMap((one) => one.delivery === 'answered' && one.thread === thread && one.turn !== null ? [{ mark: one.mark, turn: one.turn, at: one.at }] : []);
    const heard = heardIn(history, { brought, answered, asks: standing.asks, now: to.now(), most });
    const wrote = await to.threads.wrote(heard.turns.flatMap(({ runs }) => runs));
    if (wrote === 'could not ask') return wrote;
    const said                                       = { thread, ...toldOf(heard, wrote) };
    const standsFor = standingFor(all, thread, to.lasting, to.now());
    const parts = [thread, standsFor.is, ...standsFor.is === 'newer' ? [standsFor.thread.id] : []];
    /** A header carries plain signs alone, which the ids of T3 are. */
    const about = parts.every((one) => /^[!-~]+$/.test(one)) ? parts.join(' ') : '';
    const sum = sumOf(`${about}\n${JSON.stringify(said)}`);
    const sent = told.turns.get(thread);
    /** The desk always asks for them whole, and may have dropped them meanwhile. */
    if (sent?.sum === sum && to.passed() < sent.next) continue;
    if ((await to.turns(said, about)).ok) told.turns.set(thread, { sum, next: to.passed() + OFTEN });
  }
  return 'told';
}
/** Whoever got words as the answer to their question hears that it was none, once their thread asks nothing any more. */
async function tellsUnanswered({ threads, talks, now, says }                                                                                                                         )                {
  const notes = await talksIn(talks);
  if (notes === 'could not ask') return;
  const isTold = (one      ) => notes.some((other) => other.delivery === 'told' && other.mark === one.mark && other.thread === one.thread);
  for (const one of notes.filter((note) => note.delivery === 'answered' && !isTold(note) && between(note.at, now()) < DAY)) {
    const standing = await threads.standing(one.thread);
    if (standing === 'could not ask' || standing.asks) continue;
    /** Not the mark alone, which would pass for the letter itself. */
    const begins = opening(`${one.mark} no answer`);
    const text = says({ kind: 'unanswered', opening: begins, item: one.mark });
    const there = await threads.holds(one.thread, begins);
    if (there === 'could not ask') continue;
    const came = there.length > 0 ? null : await threads.send(one.thread, text);
    if (came === null || (typeof came === 'object' && came.is !== 'answered')) await noteTalk(talks, { ...one, at: now(), delivery: 'told' });
  }
}
return { nothingTold, tellsDesk, tellsUnanswered };
})();
partsOfThisVersion['src/asking/acts/owed.ts'] = await (async () => {
const { DAY: DAY, latest: latest } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { broughtHere: broughtHere } = partsOfThisVersion['src/asking/domain/asked.ts'];
const { listable: listable } = partsOfThisVersion['src/asking/domain/listed.ts'];
const { wordsIn: wordsIn } = partsOfThisVersion['src/asking/domain/turn.ts'];
const { LISTED: LISTED, readListed: readListed } = partsOfThisVersion['src/asking/forms/talks.ts'];
const { noteTalk: noteTalk, remembered: remembered, talksIn: talksIn, threadsIn: threadsIn } = partsOfThisVersion['src/asking/acts/remember.ts'];
/** So long words are still named after the memory of an agent was cut short, and so many of them at most. */
const [KEPT, MOST] = [7 * DAY, 3];
/** Words among these messages that this computer brought and that have no later answer, the oldest first, each mark once. */
async function unanswered({ asked, talks }       , said                 , but                             )                  {
  const [memory, notes] = [await remembered(asked), await talksIn(talks)];
  if (typeof memory === 'string' || notes === 'could not ask') return [];
  const done = new Set(notes.filter(({ delivery }) => but.includes(delivery)).map(({ mark }) => mark));
  const found = wordsIn(said, broughtHere(memory)).filter(({ mark }) => !done.has(mark));
  return [...new Map(found.map((one) => [one.mark, one])).values()];
}
/** Words whose work has come back in the turn that ends now. Each mark is given once, and only when that could be written down. */
async function remindsOf(owing       , said                 , thread        )                  {
  const due         = [];
  for (const one of await unanswered(owing, said, ['replied', 'reminded'])) {
    if (await noteTalk(owing.talks, { at: owing.now(), mark: one.mark, thread, turn: null, delivery: 'reminded' }) === 'written') due.push(one);
  }
  return due;
}
/** The latest marks of this thread that had work and still have no later answer. */
async function openWords(owing       , threads                           , thread        )                    {
  const since = new Date(Date.parse(owing.now()) - KEPT).toISOString();
  const into = await threadsIn(owing.brought);
  if (typeof into === 'string') return [];
  const recent = new Set(into.filter((one) => one.thread === thread && latest(one.at, since) === one.at).map(({ mark }) => mark));
  if (recent.size === 0) return [];
  const said = await threads.gaveAway(thread, since);
  if (said === 'could not ask') return [];
  return (await unanswered(owing, said, ['replied'])).map(({ mark }) => mark).filter((mark) => recent.has(mark)).slice(-MOST);
}
/** Writes down that the agent has written a later answer to this mark. */
const noteReplied = (owing       , mark        , thread        ) => noteTalk(owing.talks, { at: owing.now(), mark, thread, turn: null, delivery: 'replied' });
/** How many threads here the page could show now, and when the carrier last read them for it. */
async function shownHere({ threads, settings, now }                                                                                      )                                                        {
  const [facts, lies] = [await threads.facts(null), await settings.get(LISTED)];
  return { open: facts === 'could not ask' ? null : listable(facts, now()).length, read: typeof lies === 'string' ? null : readListed(lies.text) };
}
return { remindsOf, openWords, noteReplied, shownHere };
})();
partsOfThisVersion['src/asking/domain/thread.ts'] = await (async () => {
/** Whether another thread started this one. T3 says so in the name that it gives such a thread. */
const isChild = (thread               ) => /(^|:)delegated-task:/.test(thread ?? '');
return { isChild };
})();
partsOfThisVersion['src/asking/domain/question.ts'] = await (async () => {
/** Which file goes along, as the agent names it. */
/** The text to agree to lies in a file of its own, letter for letter, and is named by its path. */
/** What an agent may leave out, with what then stands there. */
const LEFT_OUT = {
  options: [], agree: null, steps: [], does: null, links: [], weight: 0, stands: null, stands_short: null,
  meanwhile: null, without: null, permanent_says: null, by: null, was: null,
};
/** A decision says itself whether it can be undone, and when not, why. A consent never can, and at steps nothing hangs on a finger. */
function permanentIn(own                                   )         {
  const { kind, permanent: said } = own;
  if (typeof said === 'string') return { permanent: true, permanent_says: said };
  return Object.hasOwn(own, 'permanent') ? { permanent: said } : kind === 'consent' ? { permanent: true } : kind === 'steps' ? { permanent: false } : {};
}
const isObject = (one         )                                 => typeof one === 'object' && one !== null && !Array.isArray(one);
const each = (all         , left        ) => Array.isArray(all) ? all.map((one) => isObject(one) ? { ...left, ...one } : one) : all;
/** Fills in what the agent left out, and takes out what is not part of the question itself. */
function completed(said         )                       {
  if (!isObject(said)) return { at: '', why: 'kind' };
  const { files = [], project = null, for: person = null, agree = null, to, place, ...own } = said;
  if (agree !== null && (typeof agree !== 'string' || agree === '')) return { at: 'agree', why: 'kind' };
  const consents = agree !== null || to !== undefined || place !== undefined;
  if (!Array.isArray(files)) return { at: 'files', why: 'kind' };
  if ((own['was'] ?? null) !== null) return { at: 'was', why: 'unknown' };
  const beside           = [];
  for (const [n, one] of files.entries()) {
    if (!isObject(one)) return { at: `files[${n}]`, why: 'kind' };
    const { path, says = null, goes_out = false, ...more } = one;
    const odd = Object.keys(more)[0];
    if (odd !== undefined) return { at: `files[${n}].${odd}`, why: 'unknown' };
    if (typeof path !== 'string' || path === '') return { at: `files[${n}].path`, why: path === undefined ? 'missing' : 'kind' };
    beside.push({ path, says, goes_out });
  }
  const question = { ...LEFT_OUT, ...own['kind'] === 'steps' ? { details: null } : {}, ...own, ...permanentIn(own) };
  return { files: beside, project, person, agree, question: { ...question, ...consents ? { agree: { ...place === undefined ? {} : { place }, ...to === undefined ? {} : { to } } } : {}, options: each(question.options, { recommended: null, preview: [] }), steps: each(question.steps, { open: null, copy: null }) } };
}
const TYPES                                   = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf',
  txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', json: 'application/json', html: 'text/html', zip: 'application/zip', mp4: 'video/mp4', mov: 'video/quicktime', mp3: 'audio/mpeg',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
const nameOf = (path        ) => path.split(/[/\\]/).at(-1) ?? path;
const typeOf = (path        ) => TYPES[/\.([^.]+)$/.exec(path)?.[1]?.toLowerCase() ?? ''] ?? 'application/octet-stream';
return { completed, nameOf, typeOf };
})();
partsOfThisVersion['src/asking/domain/mend.ts'] = await (async () => {
const { KINDS: KINDS, QUESTION: QUESTION } = partsOfThisVersion['src/questions/offers.ts'];
/**
 * What is wrong with something that was typed, by the place where it stands. A file that is meant has its path in `path`. `typed`: it
 * stands in no question, but in the typed line itself. `two-advised`: more than one answer is recommended. `odd`: it belongs
 * to another kind of question. `no-choice`: it is none of the answers.
 */
const OPTION = { choice: 'x', leads: 'x', recommended: null, preview: [] };
/** A question of each kind with nothing wrong in it, for which nothing waits. */
const fine = (kind                  )                          => ({
  kind, short: 'x', text: 'x', context: 'x', details: null, options: kind === 'decision' ? [OPTION, OPTION] : [], agree: kind === 'consent' ? { text: 'x', place: 'x', to: 'x' } : null,
  steps: kind === 'steps' ? [{ text: 'x', open: null, copy: null }] : [], does: null, files: [], links: [], weight: 0, stands: null, stands_short: null, meanwhile: null, without: null,
  permanent: kind === 'consent', permanent_says: null, by: null, was: null,
});
/** What is wrong in this field alone. A field that hangs on another one is wrong only when it fits neither way. */
function wrongIn(kind                  , name        , value         )               {
  const both = [{}, { weight: 1, stands: 'x' }].map((more) => {
    const { [name]: _, ...rest }                          = { ...fine(kind), ...more };
    const wrong = QUESTION(value === undefined ? rest : { ...rest, [name]: value });
    return wrong && (wrong.at === name || /^[.[]/.test(wrong.at.slice(name.length))) && wrong.at.startsWith(name) ? wrong : null;
  });
  return both.every((one) => one !== null) ? both[0] ?? null : null;
}
const isObject = (one         )                                 => typeof one === 'object' && one !== null;
/** The same thing with another text at this place. */
function withText(one         , [name, ...way]                   , put        )          {
  if (name === undefined) return put;
  if (Array.isArray(one)) return one.map((each         , n) => String(n) === name ? withText(each, way, put) : each);
  return isObject(one) ? { ...one, [name]: withText(one[name], way, put) } : one;
}
/** The way to a place inside its field. */
const wayTo = ({ at }       ) => at.split(/[.[\]]+/).filter((one) => one !== '').slice(1);
/** How long the text is that is too long, and how long it may be. The form alone knows that, so it is asked. */
function measured(wrong       , fits                          , value         )       {
  const text = wayTo(wrong).reduce         ((one, name) => isObject(one) ? one[name] : null, value);
  if (wrong.why !== 'long' || typeof text !== 'string') return wrong;
  let [most, over] = [0, text.length];
  while (over - most > 1) { const half = Math.floor((most + over) / 2); if (fits('x'.repeat(half))) most = half; else over = half; }
  return { ...wrong, size: { is: text.length, most } };
}
/** Everything that is wrong with a question, so that whoever wrote it mends it once. The form itself stops at the first thing. */
function allWrong(question                                   )         {
  const kind = KINDS.find((one) => one === question['kind']);
  if (!kind) return [QUESTION(question)].filter((one) => one !== null);
  /** With how long a text may be in this place. */
  const told = (name        , value         , wrong       )       => measured(wrong, (put) => wrongIn(kind, name, withText(value, wayTo(wrong), put))?.at !== wrong.at, value);
  const wrongs = [...new Set([...Object.keys(fine(kind)), ...Object.keys(question)])].flatMap((name)         => {
    const value = question[name];
    const each = Array.isArray(value) ? value.flatMap((one, n) => {
      const alone = name === 'options' ? [one, OPTION] : [one];
      const wrong = wrongIn(kind, name, alone);
      return wrong && wrong.at !== name ? [{ ...told(name, alone, wrong), at: wrong.at.replace('[0]', `[${n}]`) }] : [];
    }) : [];
    const whole = each.length > 0 ? null : wrongIn(kind, name, value);
    return whole ? [told(name, value, whole)] : each;
  });
  const { options } = question;
  const advised = Array.isArray(options) ? options.filter((one         ) => typeof (one                                    )?.recommended === 'string').length : 0;
  const last = wrongs.length === 0 ? QUESTION(question) : null;
  return [...wrongs, ...last ? [last] : [], ...advised > 1 ? [{ at: 'options', why: 'two-advised'          }] : []];
}
return { allWrong };
})();
partsOfThisVersion['src/asking/domain/named.ts'] = await (async () => {
const { seenOnly: seenOnly } = partsOfThisVersion['src/shared/both/letters.js'];
const { nameOf: nameOf } = partsOfThisVersion['src/asking/domain/question.ts'];
/** The name of a file that comes from elsewhere, as it may lie in a folder here: no way out of the folder, nothing hidden, nothing that nobody sees. */
const safeName = (name        )         => (seenOnly(nameOf(name)).replace(/[<>:"|?*]/g, ' ').replace(/^[.\s]+|[.\s]+$/g, '') || 'file').slice(-120);
/** The same name once more gets a number. */
function free(name        , taken                     )         {
  const [, before = name, end = ''] = /^(.+?)(\.[^.]+)?$/.exec(name) ?? [];
  for (let n = 1; ; n += 1) { const one = n === 1 ? name : `${before} (${n})${end}`; if (!taken.has(one.toLowerCase())) return one; }
}
return { safeName, free };
})();
partsOfThisVersion['src/asking/forms/letters.ts'] = await (async () => {
const { closed: closed, only: only, orNull: orNull, text: text } = partsOfThisVersion['src/shared/domain/closed.ts'];
/** `letters.json` beside `computer.json`: what stands in the way of letters on this computer, as whoever carries them says. An agent looks from another place, where the program that keeps the threads may well answer. */
const FORM = 1;
const LETTERS = 'letters.json';
/** Whoever carries them holds this in the same folder, so of two on a computer one brings letters, and everybody else sees whether one does. */
const CARRIES = 'letters';
const WHOLE = closed({ form: only(FORM), trouble: orNull(text(60)), since: orNull(text(40)) });
const writeLetters = ({ trouble, since }        ) => `${JSON.stringify({ form: FORM, trouble, since }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
function readLetters(written        )                {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said           : null;
}
return { FORM, LETTERS, CARRIES, writeLetters, readLetters };
})();
partsOfThisVersion['src/asking/offers.ts'] = await (async () => {

return { whereTo: partsOfThisVersion['src/asking/acts/where.ts'].whereTo, KEY_FILE: partsOfThisVersion['src/asking/acts/set-up.ts'].KEY_FILE, maySetUp: partsOfThisVersion['src/asking/acts/set-up.ts'].maySetUp, setUp: partsOfThisVersion['src/asking/acts/set-up.ts'].setUp, reach: partsOfThisVersion['src/asking/acts/reach.ts'].reach, callDesk: partsOfThisVersion['src/asking/acts/call.ts'].callDesk, heard: partsOfThisVersion['src/asking/acts/call.ts'].heard, ownOf: partsOfThisVersion['src/asking/acts/own.ts'].ownOf, note: partsOfThisVersion['src/asking/acts/remember.ts'].note, remembered: partsOfThisVersion['src/asking/acts/remember.ts'].remembered, take: partsOfThisVersion['src/asking/acts/remember.ts'].take, threadsIn: partsOfThisVersion['src/asking/acts/remember.ts'].threadsIn, useUp: partsOfThisVersion['src/asking/acts/remember.ts'].useUp, wordingOf: partsOfThisVersion['src/asking/acts/wording.ts'].wordingOf, hear: partsOfThisVersion['src/asking/acts/hear.ts'].hear, nothingHeard: partsOfThisVersion['src/asking/acts/hear.ts'].nothingHeard, heardBack: partsOfThisVersion['src/asking/acts/believe.ts'].heardBack, lostOutside: partsOfThisVersion['src/asking/acts/tell-lost.ts'].lostOutside, nothingLost: partsOfThisVersion['src/asking/acts/tell-lost.ts'].nothingLost, tellsLost: partsOfThisVersion['src/asking/acts/tell-lost.ts'].tellsLost, bring: partsOfThisVersion['src/asking/acts/bring.ts'].bring, heardBy: partsOfThisVersion['src/asking/acts/bring.ts'].heardBy, nothingTold: partsOfThisVersion['src/asking/acts/tell.ts'].nothingTold, tellsDesk: partsOfThisVersion['src/asking/acts/tell.ts'].tellsDesk, tellsUnanswered: partsOfThisVersion['src/asking/acts/tell.ts'].tellsUnanswered, noteReplied: partsOfThisVersion['src/asking/acts/owed.ts'].noteReplied, openWords: partsOfThisVersion['src/asking/acts/owed.ts'].openWords, remindsOf: partsOfThisVersion['src/asking/acts/owed.ts'].remindsOf, shownHere: partsOfThisVersion['src/asking/acts/owed.ts'].shownHere, LISTED: partsOfThisVersion['src/asking/forms/talks.ts'].LISTED, writeListed: partsOfThisVersion['src/asking/forms/talks.ts'].writeListed, byThread: partsOfThisVersion['src/asking/domain/letters.ts'].byThread, leadOf: partsOfThisVersion['src/asking/domain/letters.ts'].leadOf, isChild: partsOfThisVersion['src/asking/domain/thread.ts'].isChild, completed: partsOfThisVersion['src/asking/domain/question.ts'].completed, nameOf: partsOfThisVersion['src/asking/domain/question.ts'].nameOf, typeOf: partsOfThisVersion['src/asking/domain/question.ts'].typeOf, allWrong: partsOfThisVersion['src/asking/domain/mend.ts'].allWrong, asksSomething: partsOfThisVersion['src/asking/domain/turn.ts'].asksSomething, isForThePage: partsOfThisVersion['src/asking/domain/turn.ts'].isForThePage, projectOf: partsOfThisVersion['src/asking/domain/turn.ts'].projectOf, TALK: partsOfThisVersion['src/asking/domain/turn.ts'].TALK, free: partsOfThisVersion['src/asking/domain/named.ts'].free, safeName: partsOfThisVersion['src/asking/domain/named.ts'].safeName, unfit: partsOfThisVersion['src/asking/domain/unfit.ts'].unfit, askedAs: partsOfThisVersion['src/asking/domain/asked.ts'].askedAs, askedFirst: partsOfThisVersion['src/asking/domain/asked.ts'].askedFirst, broughtHere: partsOfThisVersion['src/asking/domain/asked.ts'].broughtHere, isAskerOf: partsOfThisVersion['src/asking/domain/asked.ts'].isAskerOf, usedFor: partsOfThisVersion['src/asking/domain/asked.ts'].usedFor, usedLast: partsOfThisVersion['src/asking/domain/asked.ts'].usedLast, wasPrinted: partsOfThisVersion['src/asking/domain/asked.ts'].wasPrinted, isAsAsked: partsOfThisVersion['src/asking/domain/in-vain.ts'].isAsAsked, isYes: partsOfThisVersion['src/asking/domain/judged.ts'].isYes, judged: partsOfThisVersion['src/asking/domain/judged.ts'].judged, judgedFromAfar: partsOfThisVersion['src/asking/domain/judged.ts'].judgedFromAfar, judgedWords: partsOfThisVersion['src/asking/domain/judged.ts'].judgedWords, asSent: partsOfThisVersion['src/asking/domain/leaving.ts'].asSent, differs: partsOfThisVersion['src/asking/domain/leaving.ts'].differs, letterOf: partsOfThisVersion['src/asking/domain/leaving.ts'].letterOf, pickNamed: partsOfThisVersion['src/asking/domain/leaving.ts'].pickNamed, sumAgreed: partsOfThisVersion['src/asking/domain/leaving.ts'].sumAgreed, ASKED: partsOfThisVersion['src/asking/forms/asked.ts'].ASKED, writeAsked: partsOfThisVersion['src/asking/forms/asked.ts'].writeLine, CARRIES: partsOfThisVersion['src/asking/forms/letters.ts'].CARRIES, LETTERS: partsOfThisVersion['src/asking/forms/letters.ts'].LETTERS, readLetters: partsOfThisVersion['src/asking/forms/letters.ts'].readLetters, writeLetters: partsOfThisVersion['src/asking/forms/letters.ts'].writeLetters };
})();
partsOfThisVersion['src/shared/acts/files.ts'] = await (async () => {
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { summing: summing, sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
/** A file that a person sends comes in pieces of this size, and lies here in the same pieces under the sum of the whole. */
const PIECE = 8_000_000;
/** More than any phone sends in one go. */
const PIECES_MOST = 250;
/** `by`: a word for whoever brought it, as long as nothing that they may see names the file. Each has such pieces beside those of everybody else, so what comes of them never hangs on what lies here for others. */
const isSum = (one         )                => typeof one === 'string' && /^[\da-f]{64}$/.test(one);
const nameOf = ({ sha256, part, by }       ) => by === null ? `${sha256}.${part}` : `${sha256}.${part}.${by}`;
/** The names under which the pieces of a whole file lie. */
const piecesOf = ({ sha256, bytes }                                   )                    => Array.from({ length: Math.ceil(bytes / PIECE) }, (_one, part) => nameOf({ sha256, part, by: null }));
const BY = /^[\da-f]{16}$/;
const wordFor = (who                            ) => sumOf(JSON.stringify(who)).slice(0, 16);
/** So many bytes of files from one person may wait here at a time, until somebody has taken them. */
const FILES_MOST = 500_000_000;
/** How much these files are together. The same one twice lies here once. */
const together = (files                                              ) => [...new Map(files.map(({ sha256, bytes }) => [sha256, bytes])).values()].reduce((sum, bytes) => sum + bytes, 0);
/** `isKept`: something that was taken names this file, so what lies here is right and nobody changes it any more. */
async function takePiece(store                                  , piece       , bytes            , isKept = false)                        {
  if (!isSum(piece.sha256) || !Number.isInteger(piece.part) || piece.part < 0 || piece.part >= PIECES_MOST || bytes.length > PIECE) return refuse('bad-call');
  if (isKept && typeof await store.bytes(nameOf(piece)) !== 'string') return done(null);
  const came = await store.put(nameOf(piece), bytes);
  return came === 'written' ? done(null) : refuse(came === 'no room' ? 'no-room' : 'no-disk');
}
/** What a disk still takes: `short` when it takes words and no more files, `full` when hardly anything goes on it, `closed` when it refuses to be written. */
/** Whether words still go on it. */
const takesWords = (room      ) => room === 'enough' || room === 'short';
/** So much stays free for what has to be written also then: that an answer went out, that a key has ended. */
const LEAST = 200_000_000;
/** Below this no file comes any more, and what people and agents write still does. */
const LITTLE = 5_000_000_000;
/** How it stands with the disk now. One that took nothing a moment ago is tried, for a number alone does not say that it takes something again. */
async function roomIn(store           , before      )                {
  const free = await store.room();
  if (typeof free === 'number' && free < LEAST) return 'full';
  const is = takesWords(before) ? 'enough' : ROOM[await store.put('tried', '')];
  return is === 'enough' && typeof free === 'number' && free < LITTLE ? 'short' : is;
}
const ROOM                                  = { written: 'enough', 'no room': 'full', 'could not ask': 'closed' };
/** Takes every piece of a file away for which nobody asks any more. What else lies there stays. */
async function clearOut(store                                   , stays                                                )                {
  const names = await store.names();
  if (names === 'could not ask') return;
  for (const name of names) {
    const [sha256, part, by = null, more] = name.split('.');
    if (isSum(sha256) && /^\d+$/.test(part ?? '') && (by === null || BY.test(by)) && more === undefined && !stays(sha256, by)) await store.drop(name);
  }
}
/** Whether every piece is here and together they are the file that was signed. */
async function hasFile(store                          , { sha256, bytes, by }       )                   {
  if (!isSum(sha256) || bytes > PIECE * PIECES_MOST) return false;
  const sum = summing();
  let came = 0;
  for (let part = 0; part < Math.ceil(bytes / PIECE); part += 1) {
    const piece = await store.bytes(nameOf({ sha256, part, by }));
    if (typeof piece === 'string') return false;
    sum.add(piece);
    came += piece.length;
  }
  return came === bytes && sum.whole() === sha256;
}
/** Puts a whole file that somebody has brought where it lies for everybody who may see what names it. It is written also when it lies there already, for the time that takes would tell. */
async function settles(store           , { sha256, bytes, by }       )                   {
  const all = Math.ceil(bytes / PIECE);
  let put = 0;
  for (; put < all; put += 1) {
    const piece = await store.bytes(nameOf({ sha256, part: put, by }));
    if (typeof piece === 'string' || await store.put(nameOf({ sha256, part: put, by: null }), piece) !== 'written') break;
    await store.drop(nameOf({ sha256, part: put, by }));
  }
  return put === all;
}
/** So many bytes of a file that lies here, from this place on, or null when it does not. At its end there are fewer. */
async function partOf(store                          , sha256        , from        , bytes        )                             {
  const parts               = [];
  for (let at = from; at < from + bytes; at = (Math.floor(at / PIECE) + 1) * PIECE) {
    const piece = await store.bytes(nameOf({ sha256, part: Math.floor(at / PIECE), by: null }));
    if (piece === 'could not ask' || (piece === 'nothing there' && parts.length === 0 && (at < PIECE || typeof await store.bytes(nameOf({ sha256, part: Math.floor(at / PIECE) - 1, by: null })) === 'string'))) return null;
    if (piece === 'nothing there') break;
    parts.push(piece.subarray(at % PIECE, Math.min(PIECE, from + bytes - (at - at % PIECE))));
    if (piece.length < PIECE) break;
  }
  return new Uint8Array(await new Blob(parts                             ).arrayBuffer());
}
return { PIECE, isSum, piecesOf, wordFor, FILES_MOST, together, takePiece, takesWords, LITTLE, roomIn, ROOM, clearOut, hasFile, settles, partOf };
})();
partsOfThisVersion['src/copies/acts/whole-desk.ts'] = await (async () => {
const { DESK: DESK } = partsOfThisVersion['src/people/offers.ts'];
const { isSum: isSum, partOf: partOf, piecesOf: piecesOf } = partsOfThisVersion['src/shared/acts/files.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { COPIED: COPIED } = partsOfThisVersion['src/shared/domain/whole-copy.ts'];
/** Everything that the desk keeps. `folder` holds its journals and its settings, `files` the files, and `named` is what its questions, its answers and its talk name now. */
/** The file of each part, in the folder of the desk and in that of a copy. */
const FILE_OF                                       = { talk: 'talk.jsonl', answers: 'answers.jsonl', questions: 'questions.jsonl', people: 'people.jsonl', settings: DESK };
const END_OF_LINE = 10;
/** One part as it lies on the disk now, and a journal only up to its last whole line: what stands behind it is being written. */
async function partNow(folder                     , of            )                                                          {
  const bytes = await folder.bytes(FILE_OF[of]);
  return typeof bytes === 'string' || of === 'settings' ? bytes : bytes.subarray(0, bytes.lastIndexOf(END_OF_LINE) + 1);
}
const linesIn = (bytes            ) => bytes.reduce((lines, one) => one === END_OF_LINE ? lines + 1 : lines, 0);
/** What a copy consists of now. The journals are read in the order of `COPIED`, so whatever a line names is there. A journal that nobody has begun has no lines, and a desk without settings gives no copy. */
async function consistsOf({ folder, files, named }           , at        )                                                        {
  /** A question that changes meanwhile names other files, and the lines of both are in the copy. */
  const before = named();
  const parts = [];
  for (const of of COPIED) {
    const now = await partNow(folder, of);
    if (now === 'could not ask' || (now === 'nothing there' && of === 'settings')) return refuse('no-disk');
    const bytes = now === 'nothing there' ? new Uint8Array() : now;
    parts.push({ of, bytes: bytes.length, lines: of === 'settings' ? null : linesIn(bytes), sha256: sumOf(bytes) });
  }
  const names = await files.names();
  if (names === 'could not ask') return refuse('no-disk');
  const lies = new Set(names);
  /** Whether its bytes are right, whoever fetches them finds out. A damaged one is named all the same: a copy without it would look whole. */
  const all = [...new Map([...before, ...named()].map(({ sha256, bytes }) => [sha256, { sha256, bytes }])).values()];
  return done({ at, parts, files: all.filter((one) => piecesOf(one).every((name) => lies.has(name))) });
}
/** A piece of one part or of one file as they lie there now, or null when there is none. Whoever puts the pieces together finds by the sum that a journal changed meanwhile. */
async function pieceNow({ folder, files }                          , { of, sha256, from, bytes }                       )                             {
  if (of === 'file') return isSum(sha256) ? partOf(files, sha256, from, bytes) : null;
  const now = await partNow(folder, of);
  return typeof now === 'string' ? null : now.slice(from, from + bytes);
}
return { FILE_OF, consistsOf, pieceNow };
})();
partsOfThisVersion['src/shared/both/hours.js'] = await (async () => {
/** The hours and days of a person, by the zone of their device. A moment itself is always in UTC. */
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const QUARTER = 15 * MINUTE;
/** How far the clock there is from UTC. No zone moves its clock inside a quarter of an hour, and asking the browser is slow, so it is asked once for each. */
const offsets = new Map();
/** More than anybody answers in a year. Fewer than stand in one talk would be asked anew at each drawing. */
const OFFSETS_MOST = 20_000;
const formats = new Map();
function formatOf(zone) {
  if (!formats.has(zone)) formats.set(zone, new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  return formats.get(zone);
}
function offsetOf(at, zone) {
  const quarter = Math.floor(at / QUARTER);
  const name = `${quarter} ${zone}`;
  if (!offsets.has(name)) {
    if (offsets.size >= OFFSETS_MOST) offsets.clear();
    const parts = formatOf(zone).formatToParts(new Date(quarter * QUARTER));
    const of = (type) => Number(parts.find((part) => part.type === type)?.value);
    offsets.set(name, Date.UTC(of('year'), of('month') - 1, of('day'), of('hour'), of('minute')) - quarter * QUARTER);
  }
  return offsets.get(name);
}
/** The numbers that a clock on the wall shows there. */
function wallOf(moment, zone) {
  const at = new Date(moment).getTime();
  const there = new Date(at + offsetOf(at, zone));
  return { year: there.getUTCFullYear(), month: there.getUTCMonth() + 1, day: there.getUTCDate(), hour: there.getUTCHours(), minute: there.getUTCMinutes() };
}
/** Where the clocks go back a time on the wall comes twice, and Engine Room takes it for the first of the two. */
function isSecondTime(moment, zone) {
  const [now, before] = [wallOf(moment, zone), wallOf(new Date(moment).getTime() - HOUR, zone)];
  return now.hour === before.hour && now.minute === before.minute;
}
/** Days are counted from one beginning, so that two of them can be compared. */
function dayOf(moment, zone) {
  const { year, month, day } = wallOf(moment, zone);
  return Date.UTC(year, month - 1, day) / DAY;
}
/** The moment at which the clock there shows this hour, so many days after the day of `moment`. */
function momentAt(moment, zone, days, hour) {
  const wanted = (dayOf(moment, zone) + days) * DAY + hour * HOUR;
  const shown = (at) => { const { hour: h, minute } = wallOf(at, zone); return dayOf(at, zone) * DAY + h * HOUR + minute * MINUTE; };
  /** Twice, because the clocks may be moved between the first guess and the hour that was meant. */
  const once = wanted - (shown(wanted) - wanted);
  return new Date(Math.round((once + (wanted - shown(once))) / MINUTE) * MINUTE).toISOString();
}
/** The days by their English names, Sunday first, as Engine Room takes them. */
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
/**
 * 1970 began on a Thursday.
 * @type {(moment: number | string, zone: string) => string}
 */
const weekdayOf = (moment, zone) => `${WEEKDAYS[(dayOf(moment, zone) + 4) % 7]}`;
return { HOUR, DAY, wallOf, isSecondTime, dayOf, momentAt, WEEKDAYS, weekdayOf };
})();
partsOfThisVersion['src/copies/domain/kept.ts'] = await (async () => {
const { dayOf: dayOf } = partsOfThisVersion['src/shared/both/hours.js'];
const { between: between, HOUR: HOUR, isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** So many copies stay. */
const KEEPS = 14;
/** The folder of all files beside the copies, each file once. */
const FILES = 'files';
/** What ends so is no copy: one that is on its way, that was cut, or that goes. */
const COMING = '.coming';
/** A copy lies under the hour at which the desk began to read. No system lets a colon stand in the name of a folder everywhere. */
const folderOf = (at        ) => at.replaceAll(':', '-');
/** The hour that the name of a folder says, or null for a folder that is no copy. */
function hourOf(name        )                {
  const at = name.replace(/T(\d\d)-(\d\d)-/, 'T$1:$2:');
  return isMoment(at) && folderOf(at) === name ? at : null;
}
/** The hours of the copies among these folders, the newest first. */
const copiesIn = (folders                   )                    => folders.map(hourOf).filter((one) => one !== null).toSorted().toReversed();
const isSameReturn = (one       , other       ) => one.went_back?.at === other.went_back?.at && one.went_back?.copy === other.went_back?.copy;
/** The good copy against which a new one is held: the last one of the same desk since the same return, and for the first after a return the one to which that desk went back. `before`: the newest first. Null when there is none. */
function heldAgainst(now       , before                  )               {
  const theirs = before.filter(({ desk }) => desk === now.desk);
  return theirs.find((one) => isSameReturn(one, now)) ?? theirs.find(({ at }) => at === now.went_back?.copy) ?? null;
}
/** The first journal that has fewer lines than it had. None of them ever loses one by itself. */
const shorter = (now       , before       ) => now.parts.find(({ of, lines }) => (lines ?? 0) < (before.parts.find((one) => one.of === of)?.lines ?? 0))?.of ?? null;
/**
 * Whether it is time for a copy. `lies`: whether the last good one is still in its folder, or whether nobody can tell. The day is that of this computer, by the hour at which the last try ended, so a wrong clock on either side brings no more than one a day.
 * While only the desk does not answer it is asked with each look, for that costs nothing.
 */
function isDue(last                                      , { now, zone, lies }                                              )          {
  if (last?.why === null) return !lies || dayOf(last.tried, zone) !== dayOf(now, zone);
  const since = last === null ? HOUR : between(last.tried, now);
  return last?.why === 'no-desk' || since < 0 || since >= HOUR;
}
return { KEEPS, FILES, COMING, folderOf, hourOf, copiesIn, heldAgainst, shorter, isDue };
})();
partsOfThisVersion['src/copies/forms/copies.ts'] = await (async () => {
const { also: also, closed: closed, list: list, moment: moment, only: only, orNull: orNull, sum: sum, text: text, whole: whole, yesOrNo: yesOrNo } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { COPIED: COPIED } = partsOfThisVersion['src/shared/domain/whole-copy.ts'];
/** `copies.json` beside `computer.json`, on the computer that keeps the copies: what came of the last try, for `front-desk status` there. */
const FORM = 1;
const COPIES = 'copies.json';
/**
 * Why no copy came of a try. `no-folder`: the folder of the settings is not there, and `closed-folder`: nobody can write into it. `no-desk`: the desk did not answer. `other-version`: it does not know the call. `changes`: a journal was another one each time it was read.
 * `wrong-sum`: what was read back is not what the desk gave. `damaged`: the readers of the desk do not open it. `misfit`: the settings do not fit the people and keys. `fewer-lines`: a journal has fewer lines than in the last good copy. `old-desk`: it knows nothing of a return of which this computer has heard.
 */
const WHYS = ['no-folder', 'closed-folder', 'no-room', 'no-desk', 'not-yours', 'other-version', 'changes', 'wrong-sum', 'damaged', 'misfit', 'fewer-lines', 'old-desk']         ;
/** What was wrong, where one thing was: a part, with its line where one cannot be read, or a file with its sum, its name and the number of a question that names it. Null for `item`: only the talk names it. */
const ABOUT = closed({ of: only(...COPIED, 'file'), line: orNull(whole(1)), sha256: orNull(sum), name: orNull(text(300)), item: orNull(whole(1)) });
/** A file that lay at the desk no more when the last good copy was made, though a journal names it and the desk never throws it away. */
const MISSING = closed({ sha256: sum, name: orNull(text(300)), item: orNull(whole(1)) });
/** `tried`: when the last try ended, by the clock of this computer. `why`: null when it held. `held`: the last copy that did, by the hour of the desk. `told`: whether the desk has heard what came of it. `missing`: what the last good copy lacks. */
const WHOLE = also(closed({ form: only(FORM), tried: moment, why: orNull(only(...WHYS)), held: orNull(moment), told: yesOrNo }, { about: ABOUT, missing: list(MISSING, 50_000, 1) }), ({ why, held, about, missing }) => why === null && held === null ? 'held' : why === null && about ? 'about' : held === null && missing ? 'missing' : null);
const writeCopies = (one                      ) => `${JSON.stringify({ form: FORM, ...one }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
function readCopies(written        )                {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said           : null;
}
return { FORM, COPIES, WHYS, writeCopies, readCopies };
})();
partsOfThisVersion['src/copies/forms/copy.ts'] = await (async () => {
const { also: also, closed: closed, moment: moment, only: only, orNull: orNull, spelled: spelled, text: text } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { WENT_BACK: WENT_BACK } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { WHOLE_COPY: WHOLE_COPY } = partsOfThisVersion['src/shared/domain/whole-copy.ts'];
/** `copy.json`, the last file that goes into the folder of a copy: without it there is no copy. It says what lies there, as the desk said it, and that a program of this version has read all of it back. */
const FORM = 1;
const COPY = 'copy.json';
/** `at`: when the desk began to read, which is the name of the copy. `went_back`: the last return in the journals that were copied, or null when that desk never went back. */
const WHOLE = also(closed({ form: only(FORM), version: spelled(/^\d{1,4}\.\d{1,4}\.\d{1,4}$/), desk: text(120), at: moment, went_back: orNull(WENT_BACK), ...WHOLE_COPY }), ({ at, went_back: back }) => back !== null && back.at > at ? 'went_back' : null);
const writeCopy = (one                        ) => `${JSON.stringify({ form: FORM, ...one }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
function readCopy(written        )                  {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said             : null;
}
return { FORM, COPY, writeCopy, readCopy };
})();
partsOfThisVersion['src/copies/acts/copies-here.ts'] = await (async () => {
const { COPY_OLD_MS: COPY_OLD_MS } = partsOfThisVersion['src/people/offers.ts'];
const { between: between } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { hasFile: hasFile } = partsOfThisVersion['src/shared/acts/files.ts'];
const { copiesIn: copiesIn, FILES: FILES, folderOf: folderOf } = partsOfThisVersion['src/copies/domain/kept.ts'];
const { COPIES: COPIES, readCopies: readCopies } = partsOfThisVersion['src/copies/forms/copies.ts'];
const { COPY: COPY, readCopy: readCopy } = partsOfThisVersion['src/copies/forms/copy.ts'];
/** So many are looked for. Whoever lost more than these mends the disk first. */
const LOOKS_FOR = 20;
/** `copy`: the hour of the last copy here that still has the file whole, or null when none has. */
/**
 * How it stands with the copies that this computer keeps. `count`: so many lie there. `held`: the last one that was read back whole. `why`: null when that one still lies there and is young enough, or what is in the way:
 * the word for the last failure, `not-yet` before the first try, `gone` when the last good one is not there any more, `no-service` when nobody has tried for too long, `unknown` when nobody can read what came of it.
 * `lacks`: files that are missing at the desk, and `more`: how many beside these.
 */
/** Which copy has each of these files. It is read once more, for a disk can lose here what it kept well before. */
async function lacksOf(folders         , copies                   , missing                    )                            {
  if (missing.length === 0) return [];
  const read = [];
  for (const at of copies) { const said = await folders.store(folderOf(at)).get(COPY); const files = typeof said === 'string' ? undefined : readCopy(said.text)?.files; if (files) read.push({ at, files }); }
  const all = [];
  for (const one of missing) {
    const has = read.flatMap(({ at, files }) => { const file = files.find(({ sha256 }) => sha256 === one.sha256); return file ? [{ at, file }] : []; })[0];
    all.push({ ...one, copy: has && await hasFile(folders.store(FILES), { ...has.file, by: null }) ? has.at : null });
  }
  return all;
}
/** What `front-desk status` says of them. It looks for the folder itself, for a disk can be taken out after a good copy. */
async function copiesHere(settings                        , folders         , now        )                {
  const [lies, names] = [await settings.get(COPIES), await folders.names()];
  const last = typeof lies === 'string' ? null : readCopies(lies.text);
  const all = typeof names === 'string' ? [] : copiesIn(names);
  const why = ()              => {
    if (typeof names === 'string') return names === 'nothing there' ? 'no-folder' : 'closed-folder';
    if (last === null) return lies === 'nothing there' ? 'not-yet' : 'unknown';
    if (last.why !== null) return last.why;
    if (last.held === null || !all.includes(last.held)) return 'gone';
    return between(last.held, now) > COPY_OLD_MS ? 'no-service' : null;
  };
  const missing = last?.missing ?? [];
  return { count: all.length, held: last?.held ?? null, tried: last?.tried ?? null, why: why(), about: last?.about ?? null, lacks: await lacksOf(folders, all, missing.slice(0, LOOKS_FOR)), more: Math.max(0, missing.length - LOOKS_FOR) };
}
return { copiesHere };
})();
partsOfThisVersion['src/copies/acts/fetch.ts'] = await (async () => {
const { LITTLE: LITTLE, PIECE: PIECE, piecesOf: piecesOf, takePiece: takePiece, together: together } = partsOfThisVersion['src/shared/acts/files.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { COMING: COMING, FILES: FILES, folderOf: folderOf } = partsOfThisVersion['src/copies/domain/kept.ts'];
const { FILE_OF: FILE_OF } = partsOfThisVersion['src/copies/acts/whole-desk.ts'];
/** Why there is no copy, and what was wrong where one thing was. */
const came =        (value       )              => ({ ok: true, value });
const noCopy = (why     , about               = null)         => ({ ok: false, why, about });
const aboutPart = (of            , line                = null)        => ({ of, line, sha256: null, name: null, item: null });
/** The desk, as whoever copies it sees it. `gone`: there is no such piece any more. */
/** Why nothing can be read or written there: the folder is not there any more, or it is closed. */
const noDisk = async (folders         )                  => noCopy(await folders.stands() === 'nothing there' ? 'no-folder' : 'closed-folder');
const notWritten = async (folders         , put                             ) => put === 'no room' ? noCopy('no-room') : noDisk(folders);
/** Takes away what an earlier try left. */
async function clearsAway(folders         )                      {
  const names = await folders.names();
  if (typeof names === 'string') return noDisk(folders);
  for (const name of names) if (name.endsWith(COMING) && await folders.drop(name) !== 'gone') return noDisk(folders);
  return came(null);
}
/** One part whole, or `changes` when it is no longer what the list says. */
async function partFrom(desk       , { of, bytes, sha256 }                         )                            {
  const all = new Uint8Array(bytes);
  for (let from = 0; from < bytes; from += PIECE) {
    const wanted = Math.min(PIECE, bytes - from);
    const piece = await desk.piece({ of, sha256: null, from, bytes: wanted });
    if (piece === 'gone') return noCopy('changes');
    if (!(piece instanceof Uint8Array)) return piece;
    if (piece.length !== wanted) return noCopy('changes');
    all.set(piece, from);
  }
  return sumOf(all) === sha256 ? came(all) : noCopy('changes');
}
/** Brings one file into the folder of all files. Whether it is the right one shows when it is read back. */
async function fetchFile(folders         , desk       , { sha256, bytes }      )                      {
  for (let from = 0; from < bytes; from += PIECE) {
    const piece = await desk.piece({ of: 'file', sha256, from, bytes: Math.min(PIECE, bytes - from) });
    if (piece === 'gone') return noCopy('changes');
    if (!(piece instanceof Uint8Array)) return piece;
    const took               = await takePiece(folders.store(FILES), { sha256, part: from / PIECE, by: null }, piece);
    if (!took.ok) return took.refused === 'no-room' ? noCopy('no-room') : noDisk(folders);
  }
  return came(null);
}
/** Fetches the list and everything that it names and that does not lie here yet, into a folder that is no copy. `lay`: the files that lay here before, which nobody has read yet. */
async function fetchAll(folders         , desk       )                                                          {
  const list = await desk.list();
  if (!list.ok) return list;
  const listed = list.value;
  const [names, room] = [await folders.store(FILES).names(), await folders.room()];
  if (names === 'could not ask' || room === 'could not ask') return noDisk(folders);
  const lies = new Set(names);
  const isHere = (one      ) => piecesOf(one).every((name) => lies.has(name));
  const lacks = listed.files.filter((one) => !isHere(one));
  if (room - together([...listed.parts, ...lacks]) < LITTLE) return noCopy('no-room');
  const store = folders.store(`${folderOf(listed.at)}${COMING}`);
  for (const part of listed.parts) {
    const bytes = await partFrom(desk, part);
    if (!bytes.ok) return bytes;
    const put = await store.put(FILE_OF[part.of], bytes.value);
    if (put !== 'written') return notWritten(folders, put);
  }
  for (const file of lacks) { const brought = await fetchFile(folders, desk, file); if (!brought.ok) return brought; }
  return came({ listed, lay: listed.files.filter(isHere) });
}
return { came, noCopy, aboutPart, noDisk, clearsAway, fetchFile, fetchAll };
})();
partsOfThisVersion['src/copies/acts/keep.ts'] = await (async () => {
const { clearOut: clearOut } = partsOfThisVersion['src/shared/acts/files.ts'];
const { COMING: COMING, copiesIn: copiesIn, FILES: FILES, folderOf: folderOf, heldAgainst: heldAgainst, KEEPS: KEEPS, shorter: shorter } = partsOfThisVersion['src/copies/domain/kept.ts'];
const { COPY: COPY, readCopy: readCopy, writeCopy: writeCopy } = partsOfThisVersion['src/copies/forms/copy.ts'];
const { aboutPart: aboutPart, came: came, noCopy: noCopy, noDisk: noDisk } = partsOfThisVersion['src/copies/acts/fetch.ts'];
/** What stands beside each copy that lies here, the newest first. Null for one whose `copy.json` nobody can read. */
async function kept(folders         )                                                                  {
  const names = await folders.names();
  if (typeof names === 'string') return noDisk(folders);
  const all = [];
  for (const at of copiesIn(names)) {
    const said = await folders.store(folderOf(at)).get(COPY);
    if (said === 'could not ask') return noDisk(folders);
    all.push({ at, copy: said === 'nothing there' ? null : readCopy(said.text) });
  }
  return came(all);
}
/** Makes a copy out of what was read back whole, unless a line is missing that an earlier one has. Until the folder has its name there is none. */
async function counts(folders         , copy                        )                      {
  const before = await kept(folders);
  if (!before.ok) return before;
  const last = heldAgainst(copy, before.value.map((one) => one.copy).filter((one) => one !== null));
  const of = last && shorter(copy, last);
  if (of) return noCopy('fewer-lines', aboutPart(of));
  const [name, coming] = [folderOf(copy.at), `${folderOf(copy.at)}${COMING}`];
  const put = await folders.store(coming).put(COPY, writeCopy(copy));
  if (put !== 'written') return put === 'no room' ? noCopy('no-room') : noDisk(folders);
  return await folders.rename(coming, name) === 'renamed' ? came(null) : noDisk(folders);
}
/** Takes the copies of this desk away that are more than stay, the oldest first, and then the files that no copy names. Only somebody who has just made a good one asks for it. */
async function letsGo(folders         , desk        )                {
  const all = await kept(folders);
  if (!all.ok) return;
  const last = all.value.filter(({ copy }) => copy?.desk === desk)[KEEPS - 1];
  /** One that nobody can read is no good copy, and goes when its time has come. That of another desk stays. */
  const old = last ? all.value.filter(({ at, copy }) => at < last.at && (copy === null || copy.desk === desk)).toReversed() : [];
  /** Under this name it is no copy, so one that is cut while it goes never passes for a whole one. */
  for (const name of old.map(({ at }) => folderOf(at))) if (await folders.rename(name, `${name}${COMING}`) !== 'renamed' || await folders.drop(`${name}${COMING}`) !== 'gone') return;
  const stay = all.value.filter((one) => !old.includes(one)).map(({ copy }) => copy);
  /** What a copy names that nobody can read, nobody knows. */
  if (stay.includes(null)) return;
  const named = new Set(stay.flatMap((copy) => copy?.files.map(({ sha256 }) => sha256) ?? []));
  await clearOut(folders.store(FILES), (sha256) => named.has(sha256));
}
return { counts, letsGo };
})();
partsOfThisVersion['src/copies/acts/lay-out.ts'] = await (async () => {
const { piecesOf: piecesOf } = partsOfThisVersion['src/shared/acts/files.ts'];
const { COMING: COMING, FILES: FILES } = partsOfThisVersion['src/copies/domain/kept.ts'];
const { FILE_OF: FILE_OF } = partsOfThisVersion['src/copies/acts/whole-desk.ts'];
/** Where the new desk goes: a folder of this name in `parent`, which somebody has made. `seals` puts there what no copy has. */
/** What was not written, by its name in the folder. */
const SECRETS = 'secrets';
/** Makes the folder of a desk out of a copy. It gets its name last, so one that was cut on its way passes for none, and the next try begins it anew. The copy stays as it is. */
async function layOut(foldersAt           , copies         , { parent, name, texts, files, seals }         )                          {
  const [there, coming] = [foldersAt(parent), `${name}${COMING}`];
  if (await there.drop(coming) !== 'gone') return { not: 'could not ask', what: coming };
  const desk = there.store(coming);
  for (const [of, text] of Object.entries(texts)) {
    const what = FILE_OF[of              ];
    const put = await desk.put(what, text);
    if (put !== 'written') return { not: put, what };
  }
  const inside = foldersAt(`${parent}/${coming}`);
  const [from, to] = [copies.store(FILES), inside.store(FILES)];
  for (const what of files.flatMap(piecesOf)) {
    const bytes = await from.bytes(what);
    const put = typeof bytes === 'string' ? 'could not ask' : await to.put(what, bytes);
    if (put !== 'written') return { not: put, what };
  }
  if (!await seals(inside.store(SECRETS))) return { not: 'could not ask', what: SECRETS };
  /** An empty folder gives way, and one with anything in it never does. */
  if (await foldersAt(`${parent}/${name}`).stands() === 'empty' && await there.drop(name) !== 'gone') return { not: 'could not ask', what: name };
  const came = await there.rename(coming, name);
  return came === 'renamed' ? null : { not: came, what: name };
}
return { layOut };
})();
partsOfThisVersion['src/copies/acts/read-back.ts'] = await (async () => {
const { hasFile: hasFile } = partsOfThisVersion['src/shared/acts/files.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { FILES: FILES } = partsOfThisVersion['src/copies/domain/kept.ts'];
const { aboutPart: aboutPart, came: came, noCopy: noCopy, noDisk: noDisk } = partsOfThisVersion['src/copies/acts/fetch.ts'];
const { FILE_OF: FILE_OF } = partsOfThisVersion['src/copies/acts/whole-desk.ts'];
/** The parts as texts, and the journals line by line. */
const lineAt = (bytes            , line        ) => { let from = 0; for (let n = 1; n < line; n += 1) from = bytes.indexOf(10, from) + 1; const end = bytes.indexOf(10, from); return bytes.subarray(from, end < 0 ? bytes.length : end); };
const textOf = (bytes            )                => { try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); } catch (error) { if (error instanceof TypeError) return null; throw error; } };
/** Reads every part in this folder from the disk and holds it against its sum. */
async function partsBack(folders         , folder        , parts       )                       {
  const texts = new Map                    ();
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
  const linesOf = (of            ) => (texts.get(of) ?? '').split('\n').slice(0, -1);
  return came({ journals: { talk: linesOf('talk'), answers: linesOf('answers'), questions: linesOf('questions'), people: linesOf('people') }, settings: texts.get('settings') ?? '' });
}
/** The files of these that do not lie here as their sum says. Each is read to its last byte, also one that lay here for long. */
async function wrongFiles(folders         , files                   )                                   {
  const wrong = [];
  for (const one of files) if (!await hasFile(folders.store(FILES), { ...one, by: null })) wrong.push(one);
  return wrong.length > 0 && await folders.stands() !== 'filled' ? noDisk(folders) : came(wrong);
}
return { partsBack, wrongFiles };
})();
partsOfThisVersion['src/copies/domain/alarm.ts'] = await (async () => {
const { COPY_OLD_MS: COPY_OLD_MS } = partsOfThisVersion['src/people/offers.ts'];
const { between: between, HOUR: HOUR, later: later, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** When a desk starts after its computer was off, the other one needs so long to come and fetch a copy. */
const FETCHES_MS = 2 * HOUR;
/** Two hours of one computer that lie further apart were never both right. */
const APART_MS = 5 * MINUTE;
/** `copied`: the last good copy, by the hour of the desk. `begun`: when this desk began to wait for one, and `waited` how long ago. `awake`: so long it answers without a break. */
/** Whether the desk has to say that its copy is too old: `old` with the hour of the last good one, `none` when it heard of none. `fine` ends what was said before, and with `soon` nothing changes. */
function copyStands({ copied, begun, waited, awake, now }       )                                                                          {
  /** One from a time that is still to come says nothing. */
  const last = copied !== null && copied <= later(now, APART_MS) ? copied : null;
  if (last === null ? waited <= COPY_OLD_MS : between(last, now) <= COPY_OLD_MS) return { is: last === null ? 'soon' : 'fine' };
  return awake < FETCHES_MS ? { is: 'soon' } : last === null ? { is: 'none', since: begun } : { is: 'old', since: last };
}
return { copyStands };
})();
partsOfThisVersion['src/copies/offers.ts'] = await (async () => {

return { consistsOf: partsOfThisVersion['src/copies/acts/whole-desk.ts'].consistsOf, FILE_OF: partsOfThisVersion['src/copies/acts/whole-desk.ts'].FILE_OF, pieceNow: partsOfThisVersion['src/copies/acts/whole-desk.ts'].pieceNow, copiesHere: partsOfThisVersion['src/copies/acts/copies-here.ts'].copiesHere, aboutPart: partsOfThisVersion['src/copies/acts/fetch.ts'].aboutPart, cameWhole: partsOfThisVersion['src/copies/acts/fetch.ts'].came, clearsAway: partsOfThisVersion['src/copies/acts/fetch.ts'].clearsAway, fetchAll: partsOfThisVersion['src/copies/acts/fetch.ts'].fetchAll, fetchFile: partsOfThisVersion['src/copies/acts/fetch.ts'].fetchFile, noCopy: partsOfThisVersion['src/copies/acts/fetch.ts'].noCopy, noDisk: partsOfThisVersion['src/copies/acts/fetch.ts'].noDisk, counts: partsOfThisVersion['src/copies/acts/keep.ts'].counts, letsGo: partsOfThisVersion['src/copies/acts/keep.ts'].letsGo, layOut: partsOfThisVersion['src/copies/acts/lay-out.ts'].layOut, partsBack: partsOfThisVersion['src/copies/acts/read-back.ts'].partsBack, wrongFiles: partsOfThisVersion['src/copies/acts/read-back.ts'].wrongFiles, COMING: partsOfThisVersion['src/copies/domain/kept.ts'].COMING, copiesIn: partsOfThisVersion['src/copies/domain/kept.ts'].copiesIn, FILES: partsOfThisVersion['src/copies/domain/kept.ts'].FILES, folderOf: partsOfThisVersion['src/copies/domain/kept.ts'].folderOf, hourOf: partsOfThisVersion['src/copies/domain/kept.ts'].hourOf, isDue: partsOfThisVersion['src/copies/domain/kept.ts'].isDue, copyStands: partsOfThisVersion['src/copies/domain/alarm.ts'].copyStands, readCopies: partsOfThisVersion['src/copies/forms/copies.ts'].readCopies, writeCopies: partsOfThisVersion['src/copies/forms/copies.ts'].writeCopies, COPIES: partsOfThisVersion['src/copies/forms/copies.ts'].COPIES, readCopy: partsOfThisVersion['src/copies/forms/copy.ts'].readCopy, writeCopy: partsOfThisVersion['src/copies/forms/copy.ts'].writeCopy, COPY: partsOfThisVersion['src/copies/forms/copy.ts'].COPY };
})();
partsOfThisVersion['src/apps/command.ts'] = await (async () => {
const { allWrong: allWrong, askedAs: askedAs, askedFirst: askedFirst, asksSomething: asksSomething, asSent: asSent, callDesk: callDesk, CARRIES: CARRIES, completed: completed, differs: differs, free: free, heard: heard, heardBack: heardBack, heardBy: heardBy, isAskerOf: isAskerOf, isChild: isChild, isForThePage: isForThePage, isAsAsked: isAsAsked, isYes: isYes, judged: judged, judgedFromAfar: judgedFromAfar, judgedWords: judgedWords, LETTERS: LETTERS, lostOutside: lostOutside, nameOf: nameOf, note: note, ownOf: ownOf, pickNamed: pickNamed, projectOf: projectOf, reach: reach, readLetters: readLetters, remembered: remembered, setUp: setUp, safeName: safeName, sumAgreed: sumAgreed, take: take, TALK: TALK, threadsIn: threadsIn, noteReplied: noteReplied, openWords: openWords, remindsOf: remindsOf, shownHere: shownHere, typeOf: typeOf, unfit: unfit, usedFor: usedFor, usedLast: usedLast, useUp: useUp, wasPrinted: wasPrinted, whereTo: whereTo, wordingOf: wordingOf } = partsOfThisVersion['src/asking/offers.ts'];
const { copiesHere: copiesHere } = partsOfThisVersion['src/copies/offers.ts'];
const { addressOf: addressOf, DESK: DESK, deskHere: deskHere, deskLies: deskLies, judgeDesk: judgeDesk, readDesk: readDesk, writeDesk: writeDesk } = partsOfThisVersion['src/people/offers.ts'];
const { CALL: CALL, isWhole: isWhole, isFinal: isFinal, PIECE_MOST: PIECE_MOST, printOf: printOf } = partsOfThisVersion['src/questions/offers.ts'];
const { dayOf: dayOf, momentAt: momentAt, wallOf: wallOf } = partsOfThisVersion['src/shared/both/hours.js'];
const { canonical: canonical } = partsOfThisVersion['src/shared/both/text.js'];
const { between: between, MINUTE: MINUTE, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { HOMES: HOMES, namedIn: namedIn, pathIn: pathIn } = partsOfThisVersion['src/shared/domain/place.ts'];
const { ALONE: ALONE, isAlone: isAlone } = partsOfThisVersion['src/shared/domain/spelled.ts'];
const { FILES_MOST: FILES_MOST } = partsOfThisVersion['src/shared/acts/files.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
/** Where the desk listens when nobody names a port. Only the web server on the same computer knocks there. */
const PORT = 4600;
/** Who types: the thread by the name that T3 gives it, or null outside T3. */
/** Why no letter comes into a thread here: what has to be written down of each cannot be, or nobody carries them. The first two are files that nobody can read. */
/** With less than this on the disk nobody can count on another line. */
const ROOM_LEAST = 64_000;
/** What came of the settings of a desk, new or there. `no-computer`: this computer does not know yet which desk it is. */
/**
 * Why nothing came of a call. `not-remembered`: this computer could not write down that it sends something, so it did not. `taken`: another run
 * of this program is at the very same. `other-version`: the desk and this program do not understand each other. `not-as-sent`: the desk took the
 * question and shows another one. `reads-otherwise`: a question that was asked here reads otherwise now. `no-first-words`: a question that was changed since, and this computer kept nothing of how it read first. `not-seen`: it fell silent before it showed it. `not-kept`: it was asked, and this computer could not write that down. `not-noted`: the desk took
 * an answer as used, and this computer could not write that down, so nobody heard a yes.
 */
/** What is about to be done by an answer. `pick`: the answer that it carries out, by its letter or its words. `text`, `place`, `to` and `files`: what goes out, where and to whom. `wordsRead`: whoever acts has read what stands beside the answer. */
/**
 * What became of an attempt to use an answer up. `needless`: it can be taken back, so nothing has to be used up. `cut`: a run used it up and was cut, before its yes or after.
 * `went-back`: the desk went back to a copy that held it, and nobody knows whether it was used since. `stopped`: a call took it whose yes nobody heard, and then the person wanted it back. `elsewhere`: a consent of another area that nobody can take now, and `stands` says why.
 */
const came =    (value   )          => ({ ok: true, value });
const not = (one     )              => ({ ok: false, not: one });
const mend = (...mends                 ) => not({ is: 'mend', mends });
const typedWrong = (at        , why                                 ) => mend({ at, why, typed: true });
const bytesOf = (text        ) => new TextEncoder().encode(text);
/** So often somebody who waits asks, and so long the desk may be silent meanwhile. */
const [EVERY, SILENT_MOST] = [15 * SECOND, 10 * MINUTE];
const isSilence = (one     ) => one.is === 'unknown' || (one.is === 'not-reached' && one.look.desk?.answers === false);
const shown = ({ where, key, desk }      )         => ({ where, desk, key: key !== null && typeof key === 'object' ? { public: key.public } : key });
/** What the command `front-desk` does on a computer where agents work. It says what came of it; the words are made at the door. */
function command({ chance, threads, asked, brought, talks, given, folderAt, foldersAt, place, home, ...way }       , { thread }        ) {
  const { clock, settings, keyIn } = way;
  const memory         = { journal: asked, chance, now: clock.now };
  async function toDesk   (does                                   )                   {
    const there = await reach({ clock, settings, keyIn, deskAt: way.deskAt });
    return 'not' in there ? not({ is: 'not-reached', look: shown(there.not) }) : does(there.to);
  }
  const call                                                                                                            = callDesk;
  /** As a clock on the wall here shows it, with the day when that is another one. */
  function hourOf(moment        )         {
    const [zone, two] = [clock.zone(), (one        ) => `${one}`.padStart(2, '0')];
    const { year, month, day, hour, minute } = wallOf(moment, zone);
    return `${dayOf(moment, zone) === dayOf(clock.now(), zone) ? '' : `${year}-${two(month)}-${two(day)} `}${two(hour)}:${two(minute)}`;
  }
  const reads =                     (to         , what    , more          ) => call(to, what, more);
  /** Sends what changes something. Whoever types the same again after a silence has it counted once, and of two at one time only one goes on. `then` sees the answer while the turn is still held. */
  async function writes                                     (to         , what    , more          , { does = (id) => call(to, what, more, id), then }                                                                                                                    = {})                   {
    const wrong = CALL({ do: what, form: 1, id: 'a-name-of-a-call-1', ...more });
    if (wrong) return mend({ ...wrong, typed: true });
    const turn = await take(memory, { do: what, ...more });
    if (turn === 'not remembered') return not({ is: 'not-remembered' });
    if ('taken' in turn) return not({ is: 'taken', taken: turn.taken });
    const said = await does(turn.id);
    const came = said.ok && then ? await then(said.value, turn.by) : said           ;
    await turn.ends(came.ok || (!said.ok && said.not.is === 'refused') ? 'heard' : 'left');
    return came;
  }
  /** What may not go to a person from this computer. A file with rules that nobody can read holds nothing up; whoever typed is told of it. */
  async function oddIn(what         , placeOf                         )                           {
    const wording = await wordingOf(settings);
    return unfit(what, wording.ok ? wording.value : { refuses: [], asks: [] }, placeOf);
  }
  async function fitting   (what        , does                        )                   {
    const odd = await oddIn(what);
    return odd.length > 0 ? mend(...odd.map((one) => ({ ...one, typed: true          }))) : does();
  }
  const written =                     (what    , more          ) => fitting(more, () => toDesk((to) => writes(to, what, more)));
  /** The file as it goes to the desk, and its bytes. */
  async function besideOf({ path, says, goes_out }        , n        )                        {
    const bytes = await given.bytes(path);
    if (typeof bytes === 'string') return { at: `files[${n}].path`, why: bytes === 'nothing there' ? 'no-file' : 'closed-file', path };
    return { bytes, file: { name: nameOf(path), sha256: sumOf(bytes), bytes: bytes.length, type: typeOf(path), says, goes_out } };
  }
  /** The question that an agent wrote, in the form of the desk, or the place that does not fit. */
  async function questionIn(text        )                       {
    let said         ;
    try { said = JSON.parse(text); } catch (error) { if (error instanceof SyntaxError) return mend({ at: '', why: 'no-json' }); throw error; }
    const written = completed(said);
    if ('why' in written) return mend(written);
    const [files, lies] = [await Promise.all(written.files.map(besideOf)), written.agree === null ? null : await given.bytes(written.agree)];
    const beside = files.flatMap((one, n) => 'file' in one ? [{ ...one, n }] : []);
    const lost         = files.filter((one) => 'why' in one);
    if (typeof lies === 'string') lost.push({ at: 'agree', why: lies === 'nothing there' ? 'no-file' : 'closed-file', path: written.agree ?? '' });
    const agree = lies === null || typeof lies === 'string' ? {} : { agree: { text: asSent(new TextDecoder().decode(lies)), ...written.question['agree']           } };
    const question = { ...written.question, ...agree, files: beside.map(({ file }) => file) };
    /** The places as they stand in the file of the agent. */
    const placed = (at        ) => at.replace(/^agree\.text$/, 'agree').replace(/^agree\./, '').replace(/^files\[(\d+)\]/, (_, n        ) => `files[${beside[Number(n)]?.n ?? n}]`);
    const wrongs = [...lost, ...[...allWrong(question), ...await oddIn(question, (at) => at === 'text' ? 'question.text' : at)].map((one) => ({ ...one, at: placed(one.at) }))].filter(({ at }, n, all) => all.findIndex((one) => one.at === at) === n);
    return wrongs.length > 0 ? mend(...wrongs) : came({ question: question                       , bytes: new Map(beside.map(({ file, bytes }) => [file.sha256, bytes])), project: written.project, person: written.person });
  }
  async function brings(to         , sha256        , bytes            )                         {
    for (let part = 0; part * PIECE_MOST < bytes.length; part += 1) {
      const piece = new Uint8Array([...bytesOf(`${JSON.stringify({ form: 1, sha256, part })}\n`), ...bytes.subarray(part * PIECE_MOST, (part + 1) * PIECE_MOST)]);
      const answer = heard('reply', await to.send('computer-bring', piece));
      if (!answer.ok) return answer;
    }
    return came(null);
  }
  /** The desk names the files that it lacks. They are brought, and the same call goes again. */
  async function withFiles   (to         , files                , send                        )                   {
    const first = await send();
    if (first.ok || first.not.is !== 'refused' || first.not.refused.refused !== 'no-file') return first;
    for (const sha256 of first.not.refused.files) {
      const bytes = files.get(sha256);
      const brought = bytes ? await brings(to, sha256, bytes) : not({ is: 'other-version' });
      if (!brought.ok) return brought;
    }
    return send();
  }
  /** The thread that types, and the project whose lead it is. Null where the answer cannot come by itself. */
  async function whoTypes()                                                {
    const turn = thread === null ? null : await threads.turn(thread, 0);
    return thread === null || turn === null || turn === 'could not ask' ? null : { id: thread, title: turn.title };
  }
  /** How the titles of threads end here that stay. */
  const lasting = async () => { const where = await whereTo(settings); return where.is === 'desk' ? where.computer.lasting : null; };
  const own = async () => { const mine = await whoTypes(); return { mine, project: mine && projectOf(mine.title, await lasting()) }; };
  /** Whether what the desk shows is the question of this number, of the desk of this computer. */
  const isThatOf = ({ computer }         , item        , one       ) => one.item === String(item) && (computer.desk === null || one.desk === computer.desk);
  /** Remembers a question that went out from here by its print, so that an answer to another wording is none for this computer. */
  async function keeps(question       , mine                                      )                      {
    const lines = await remembered(asked);
    const { desk, item, print } = question;
    if (typeof lines === 'string') return not({ is: 'not-kept', item: Number(item) });
    if (askedAs(lines, question) === print) return came(null);
    return await note(memory, { kind: 'asked', at: clock.now(), desk, item, print, thread: mine }) === 'written' ? came(null) : not({ is: 'not-kept', item: Number(item) });
  }
  /** All by which this computer judges an answer. */
  const ownWith = (computer                                                            )               => ownOf({ asked }, computer);
  async function show(to         , item        )                       {
    const there = await reads(to, 'show', { item });
    if (!there.ok) return there;
    const own = await ownWith(to.computer);
    const { question, ended, answers, went_back: back, question_went_back: isOfTheCopy } = there.value;
    const all = answers.map((one) => judged(one, item, own));
    const place = { desk: own.desk ?? question.desk, item: String(item) };
    const print = typeof own.memory === 'string' ? null : askedAs(own.memory, place);
    const holds = ended?.why === 'answered' ? all.findLast((one) => one.ended === null) ?? null : null;
    /** Each answer was held against the question that came with it. This is the one that stands above them. */
    const isAsAsked = isWhole(question) && question.item === place.item && (print ?? question.print) === question.print && (holds === null || holds.why !== null || holds.proof.text.print === question.print);
    return came({ question, ended, answers: all, holds, isAskedHere: print !== null, isAsAsked, isYes: isAsAsked && holds !== null && isYes(question, holds), wentBack: isOfTheCopy === true && back ? back : null });
  }
  async function said(to         , mark        )                        {
    /** Words that went into another thread from here are not those of a message in this one, though the desk has them. */
    const into = thread === null ? [] : await threadsIn(brought);
    if (typeof into === 'string') return not({ is: 'not-remembered' });
    const went = into.filter((one) => one.mark === mark);
    if (went.length > 0 && !went.some((one) => one.thread === thread)) return not({ is: 'refused', refused: { form: 1, ok: false, refused: 'gone', at: null, why: null, files: [], holder: null } });
    const there = await reads(to, 'words', { mark });
    if (!there.ok) return there;
    if (there.value.mark !== mark) return not({ is: 'other-version' });
    const own = await ownWith(to.computer);
    return came(judgedWords({ mark, proof: there.value.proof }, own));
  }
  /** The files that are about to go out, each by the sum of its bytes. */
  async function leavingWith(files                   )                                                             {
    const all = await Promise.all(files.map(async (path) => ({ path, bytes: await given.bytes(path) })));
    const lost = all.find(({ bytes }) => typeof bytes === 'string');
    return lost ? mend({ at: '--file', why: lost.bytes === 'nothing there' ? 'no-file' : 'closed-file', path: lost.path, typed: true }) : came(all.map(({ path, bytes }) => ({ path, sha256: sumOf(bytes              ) })));
  }
  const endsFor = (of            , answer               ) => (is            , { other = null, before = null, stands = null }       = {})             => came({ is, of, answer, other, before, stands });
  /** Whether whoever acts still has to read what stands beside the answer, or why nobody can tell. Only an answer counts as read that was printed here before, so a word typed at once, or after they have answered anew, does not. */
  async function hasToRead(place                                , { mark, sum, words, files }        , wordsRead         )                         {
    if (words === null && files.length === 0) return came(false);
    const lines = await remembered(asked);
    if (typeof lines === 'string') return not({ is: 'not-remembered' });
    const isKnown = wasPrinted(lines, place, sum);
    if (isKnown && wordsRead) return came(false);
    return isKnown || await note(memory, { kind: 'printed', at: clock.now(), ...place, mark, answer: sum }) === 'written' ? came(true) : not({ is: 'not-remembered' });
  }
  /** Uses up the very answer that was checked here. `usedBy`: what the desk says of the one who was faster. */
  async function usesUp(to         , place                                , { mark, sum, proof }        , what        , ends      , usedBy                               )                      {
    const ownUse = async () => { const lines = await remembered(asked); const one = typeof lines === 'string' ? null : usedFor(lines, place, sum, clock.now()); return one && { at: one.at, on: null, what: one.what, end: one.end }; };
    /** Another run used it up. While that one may still be at work, what it says counts. */
    const gone = (one                                                 ) => one.end === 'runs' ? not({ is: 'taken', taken: { since: one.at } }) : ends(one.end === 'cut' ? 'cut' : 'used-before', { before: one });
    const before = await ownUse();
    if (before) return gone(before);
    const used = await writes(to, 'use', { mark, agreed: proof.text.agreed, answer: sum, what }, { async then(_, by) {
      const own = await useUp(memory, { kind: 'used', at: clock.now(), ...place, mark, answer: sum, what, by });
      const first = own === 'used before' ? await ownUse() : null;
      return own === 'used' ? ends('used') : first ? gone(first) : not({ is: 'not-noted' });
    } });
    const refused = used.ok || used.not.is !== 'refused' ? null : used.not.refused.refused;
    return refused === 'used' ? ends('used-before', { before: await usedBy() }) : refused === 'stopped' ? ends('stopped') : used;
  }
  /** An answer to a question of this area. Everything is fetched and checked first, and it is used up last. */
  async function usesOwn(to         , { question, holds: answer, isAskedHere, isAsAsked, wentBack }       , { mark, what, pick, text, place, to: whom, files, wordsRead }     )                      {
    const { kind, desk, item, shown: { agree } } = question;
    const ends = endsFor({ item, kind, agree, out: question.shown.files.filter(({ goes_out }) => goes_out).length, isAfar: false, area: null, short: question.shown.short }, answer);
    /** Before anything that this computer knows by itself: it may have forgotten nothing, and the desk has. Only an answer that was given since, to what can be undone, still counts. */
    const back = answer?.wentBack ?? (wentBack && (isFinal(question) || (answer === null && mark !== null)) ? wentBack : null);
    if (back !== null) return answer?.use && answer.use.at !== back.at ? ends('used-before', { before: answer.use }) : ends('went-back');
    if (answer === null) return ends('no-answer');
    if (mark !== null && mark !== answer.mark) return ends('not-the-last');
    if (answer.why !== null) return ends('not-signed');
    if (!isAskedHere) return ends('not-asked-here');
    if (!isAsAsked) return ends('not-as-asked');
    if (answer.means === 'declines') return ends('declined');
    if (answer.means === 'words' || answer.pick === null) return ends('only-words');
    if (kind !== 'decision' && pick !== null) return typedWrong('--pick', 'odd');
    const odd = kind === 'consent' ? undefined : ([['--text', text], ['--place', place], ['--to', whom], ['--file', files[0] ?? null]]         ).find(([, one]) => one !== null);
    if (odd) return typedWrong(odd[0], 'odd');
    if (kind === 'decision') {
      if (pick === null) return typedWrong('--pick', 'missing');
      const named = pickNamed(question.shown.options, pick);
      if (named === null) return typedWrong('--pick', 'no-choice');
      if (named !== answer.pick) return ends('other-pick');
    }
    if (kind === 'consent') {
      if (text === null) return typedWrong('--text', 'missing');
      const leaving = await leavingWith(files);
      if (!leaving.ok) return leaving;
      const other = differs(question.shown, { text, place, to: whom, files: leaving.value });
      if (other) return ends(other.is, { other });
    }
    const unread = await hasToRead({ desk, item }, answer, wordsRead);
    if (!unread.ok) return unread;
    if (unread.value) return ends('words-beside');
    if (!isFinal(question)) return ends('needless');
    return usesUp(to, { desk, item }, answer, what, ends, async () => {
      const now = await reads(to, 'show', { item: Number(item) });
      return (now.ok && now.value.answers.find((one) => one.mark === answer.mark)?.use) || null;
    });
  }
  /** A consent of another area, or null when something is missing that has to be named for it. Its question stays there, so it is checked against what goes out from here. */
  async function usesFromAfar(to         , item        , { mark, what, text, place, to: whom, files, wordsRead }     )                             {
    if (text === null || place === null || whom === null) return null;
    const leaving = await leavingWith(files);
    if (!leaving.ok) return leaving;
    const agreed = sumAgreed({ text: asSent(text), place, to: whom }, leaving.value.map(({ sha256 }) => ({ sha256, goes_out: true })));
    const there = await reads(to, 'look', { item, agreed });
    if (!there.ok) return there;
    const { stands, at, answer: handed, went_back: back } = there.value;
    const of = { item: String(item), kind: 'consent'         , agree: { place, to: whom }, out: files.length, isAfar: true, short: null };
    if (back && stands === 'over' && at === back.at) return endsFor({ ...of, area: null }, null)('went-back');
    if (handed === null || stands !== 'agreed') return stands === 'agreed' ? not({ is: 'other-version' }) : endsFor({ ...of, area: null }, null)('elsewhere', { stands: { as: stands, at } });
    const own = await ownWith(to.computer);
    const answer = judgedFromAfar(handed, { item: String(item), agreed }, own);
    const { desk, area } = answer.proof.text;
    const [where, ends] = [{ desk, item: String(item) }, endsFor({ ...of, area: answer.why === null ? area : null }, answer)];
    if (mark !== null && mark !== answer.mark) return ends('not-the-last');
    if (answer.why !== null) return ends('not-signed');
    const unread = await hasToRead(where, answer, wordsRead);
    return !unread.ok ? unread : unread.value ? ends('words-beside') : usesUp(to, where, answer, what, ends, async () => null);
  }
  /** Whether whoever types is who asked. The letter to another thread is not for whoever waits here. */
  async function isMine(question       )                   {
    const [lines, mine] = [await remembered(asked), await whoTypes()];
    return typeof lines !== 'string' && isAskerOf(lines, question, mine);
  }
  const nameFor = (what                 ) => `${what}-${Array.from({ length: 16 }, () => chance.below(36).toString(36)).join('')}`;
  /** Tells the desk that whoever asked has the answer now, so that the person sees it arrive. */
  async function hears(to         , by        , { question, holds }       )                {
    if (holds && await isMine(question)) await heardBy(by, holds, (said) => callDesk(to, 'letter', said));
  }
  /** The same for whoever only looks. No letter comes to them outside every thread, so this is how it reaches them; into a thread the carrier brings it, and a look there takes nothing away from it. */
  async function shownOutside(to         , item        )                       {
    const there = await show(to, item);
    if (there.ok && thread === null) await hears(to, nameFor('look'), there.value);
    return there;
  }
  /** The bytes of a file at the desk, or null when they are not those that its sum names. */
  async function fetched(to         , { sha256, bytes }                                   )                                    {
    const parts               = [];
    for (let from = 0; from < bytes; from += PIECE_MOST) {
      const piece = await to.send('computer-piece', bytesOf(JSON.stringify({ form: 1, sha256, from, bytes: Math.min(PIECE_MOST, bytes - from) })));
      if (typeof piece === 'string') return piece === 'unknown' ? piece : null;
      parts.push(piece);
    }
    const all = new Uint8Array(parts.reduce((so, { length }) => so + length, 0));
    parts.reduce((at, part) => { all.set(part, at); return at + part.length; }, 0);
    return sumOf(all) === sha256 ? all : null;
  }
  /** What keeps the letters away can be seen here before one waits, and also when the disk is too full for the service to say so. */
  async function stopping({ letters, isGone }                                     )                   {
    const [memory, into, room] = [await remembered(asked), await threadsIn(brought), await settings.room()];
    const seen = ([['no-memory', typeof memory === 'string'], ['no-brought', typeof into === 'string'], ['no-room', room !== 'could not ask' && room < ROOM_LEAST]]         ).flatMap(([why, is]) => is ? [why] : []);
    const isTold = letters?.trouble === 'no-memory';
    return [...isGone ? [{ why: 'no-service'         , since: null }] : [], ...(seen.length === 0 && isTold ? ['not-written'         ] : seen).map((why) => ({ why, since: isTold ? letters.since : null }))];
  }
  /** What the service that carries the letters here said last. Once it has ended that says nothing of now, and nobody brings any. */
  async function carried()                                                       {
    const lies = await settings.get(LETTERS);
    const isGone = lies !== 'nothing there' && await settings.isHeld(CARRIES) === false;
    return { letters: typeof lies === 'string' || isGone ? null : readLetters(lies.text), isGone };
  }
  const owing = { asked, brought, talks, now: clock.now };
  /** Whether the page may talk with the threads of this computer. */
  async function isShown()                   {
    const where = await whereTo(settings);
    return where.is === 'desk' && where.computer.talks;
  }
  return {
    /** Words from the page whose work has come back in the turn that ends now, without a later answer. */
    async remindsOfWords()                  {
      if (thread === null || !await isShown()) return [];
      const turn = await threads.turn(thread, 0);
      return turn === null || turn === 'could not ask' ? [] : remindsOf(owing, turn.gaveAway, thread);
    },
    /** The marks of this thread that may still be waited for, after its memory was cut short. */
    openWords: async ()                    => thread === null || !await isShown() ? [] : openWords(owing, threads, thread),
    isShown,
    /** A later answer to words from the page, for the talk on the page. */
    replyToWords: (mark        , words        , paths                    = [])                      => fitting({ words, files: paths.map(nameOf) }, async () => {
      const all = await Promise.all(paths.map((path, n) => besideOf({ path, says: null, goes_out: false }, n)));
      const lost         = all.filter((one) => 'why' in one);
      if (lost.length > 0) return mend(...lost.map((one) => ({ ...one, at: '--file', typed: true          })));
      const lying = [...new Map(all.filter((one) => 'file' in one).map((one) => [String(one.file['sha256']), one])).values()];
      if (lying.reduce((sum, { bytes }) => sum + bytes.length, 0) > FILES_MOST) return mend({ at: '--file', why: 'long', typed: true });
      const files = lying.map(({ file: { says: _, goes_out: __, ...file } }) => file)                                                  ;
      const bytes = new Map(lying.map((one) => [String(one.file['sha256']), one.bytes]));
      const mine = await whoTypes();
      return mine === null ? not({ is: 'unknown-thread' }) : toDesk(async (to) => {
        const more = { mark, words, thread: mine, ...files.length > 0 && { files } };
        const answer = await writes(to, 'reply', more, { does: (id) => withFiles(to, bytes, () => call(to, 'reply', more, id)), async then() { await noteReplied(owing, mark, mine.id); return came(null); } });
        return !answer.ok && answer.not.is === 'refused' && answer.not.refused.refused === 'bad-call' && answer.not.refused.at === 'files' ? not({ is: 'other-version' }) : answer;
      });
    }),
    /** What the page sees of the threads of this computer. */
    shownHere: () => shownHere({ threads, settings, now: clock.now }),
    /** Another agent started this thread, so it asks that agent. */
    isChild: isChild(thread),
    /** The place in the file of rules for words that nobody can use, or null when they hold. */
    async badWording()                                        { const wording = await wordingOf(settings); return wording.ok ? null : { at: wording.at }; },
    /** Where questions go, without a look at the network. */
    where: () => whereTo(settings),
    /** How many minutes ago this moment was. */
    /** A moment as a clock on the wall here shows it. */
    hourOf,
    minutesSince: (at        )         => Math.max(0, Math.floor(between(at, clock.now()) / MINUTE)),
    /** How a sentence names the files of this computer now, and where a written path leads. */
    async names()                                                                                                                                                                                     {
      const now = await place();
      return { file: (name) => namedIn(now, name), led: (written) => pathIn(now, written, home), both: now === 'both' ? HOMES : null };
    },
    /** The desk of this computer does not answer. It is asked once, for a session waits for this at its start. */
    async isSilent()                   { const there = await reach(way, { once: true }); return 'not' in there && there.not.desk?.answers === false; },
    /** Where questions go, and what the desk says of itself when it can be reached. */
    async status()                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 {
      const [there, where] = [await reach(way), await whereTo(settings)];
      const service = await carried();
      const heardOf = where.is !== 'desk' || where.computer.desk === null ? null : await heardBack(settings, where.computer.desk);
      const [beside, folder] = [await deskHere(settings, folderAt, clock.now()), where.is === 'desk' && where.computer.copies !== null ? pathIn(await place(), where.computer.copies, home) : null];
      const kept = folder === null ? null : await copiesHere(settings, foldersAt(folder), clock.now());
      const keeps = kept === null || folder === null || where.is !== 'desk' ? null : { ...kept, why: beside === null ? kept.why : 'own-desk'         , folder, desk: where.computer.desk, computer: where.computer.name };
      const own = { wentBack: heardOf === 'could not ask' ? null : heardOf, beside, keeps, stops: where.is === 'desk' ? await stopping(service) : [], letters: service.letters, isWithoutThreads: service.letters?.trouble === 'closed-threads' && thread === null && where.is === 'desk' && where.computer.lasting === null && where.computer.coordinator === null };
      return 'not' in there ? { ...own, ...shown(there.not), said: null }
        : { ...own, where: { is: 'desk', computer: there.to.computer, passedOver: there.to.passedOver }, key: { public: there.to.key.public }, desk: { answers: true, apart: there.to.apart }, said: await reads(there.to, 'status', {}) };
    },
    /** Whether the turn that ends now asks the owner something that belongs on the page. `last` is what it ends with, or null when nobody said it. What nobody can tell is no. */
    async asksInTheWrongPlace(last               )                   {
      const wording = await wordingOf(settings);
      const asks = (text        ) => asksSomething(text, wording.ok ? wording.value.asks : []);
      if (thread === null || (last !== null && !asks(last))) return false;
      const turn = await threads.turn(thread, TALK);
      if (turn === null || turn === 'could not ask') return false;
      const [text, ending] = [last ?? turn.last, await lasting()];
      if (!isForThePage(turn, ending) || !asks(text)) return false;
      const waits = await toDesk((to) => reads(to, 'list', { project: projectOf(turn.title, ending), thread: null, after: null }));
      /** It has asked there already, and names the number. */
      return waits.ok && !waits.value.questions.some(({ item }) => new RegExp(`(?<![\\w.,:])${item}(?![\\w]|[.,:]\\d)`).test(text));
    },
    /** Says to this computer which desk is its own, where nobody has said so yet. */
    setUp: async (wanted        )                 => setUp(settings, wanted, await place()),
    /** Writes the settings of a new desk into a folder that has none. Its address, its name and this computer come from the settings of this computer, so the two files cannot say different things. Without a port it is that of the address on a computer alone, and else `PORT`. */
    async setUpDesk(folder        , { person, port: typed, others: typedOthers, exactly, shut: typedShut }                                                                                                                                                                  )                   {
      const unread = typedShut?.find((one) => addressOf(one) === null);
      if (unread !== undefined) return { is: 'no-address', word: unread };
      const shut = typedShut && [...new Set(typedShut.map((one) => addressOf(one) ?? one))];
      const where = await whereTo(settings);
      if (where.is !== 'desk') return { is: 'no-computer' };
      const { server: { address, keyFile }, name, desk, area } = where.computer;
      if (name === null || desk === null || area === null) return { is: 'no-computer' };
      const key = await keyIn(keyFile).open();
      if (typeof key === 'string') return { is: 'no-key', key, file: keyFile };
      const port = typed ?? (isAlone(address) ? Number(new URL(address).port) : PORT);
      const others = typedOthers.map((one) => ({ name: one.name, key: one.key, area: one.area ?? area }));
      const text = writeDesk({ desk, address, port, area, own: { name, key: key.public }, others, person, shut });
      const read = readDesk(text);
      if (!read.ok) return { is: 'odd', bad: read };
      /** Nobody guesses to which area a computer belongs, for in a wrong one it could read what is kept apart. */
      const unnamed = typedOthers.find((one) => one.area === null);
      if (unnamed) return { is: 'no-area', name: unnamed.name };
      const file = `${folder}/${DESK}`;
      const lies = await given.bytes(file);
      if (lies === 'could not ask') return { is: lies, file };
      if (lies !== 'nothing there') {
        const judged = judgeDesk(new TextDecoder().decode(lies), { person, port: typed, exactly, own: name, others, shut });
        switch (judged.is) {
          case 'same': return { is: 'same', file };
          case 'differs': return { ...judged, file };
          case 'unreadable': return { is: 'there already', file };
          case 'changed': { const put = await given.put(file, judged.text); return put === 'written' ? { is: 'changed', file, changes: judged.changes, areas: judged.areas, all: judged.all, unlisted: judged.unlisted } : { is: put, file }; }
          default: return judged;
        }
      }
      /** A second desk would stand empty at the address of the one in use. */
      const other = await deskLies(settings, folderAt);
      if (other === 'could not ask') return { is: other, file: namedIn(await place(), 'beside.json') };
      if (other !== null) return { is: 'lies-elsewhere', folder, other: other.folder };
      const put = await given.put(file, text);
      return put === 'written' ? { is: 'set', file, desk, address, port, computers: [name, ...others.map((one) => one.name)], areas: read.value.areas } : { is: put, file };
    },
    /** Makes the key of this computer where there is none, and says what is there then. */
    async makeKey()                                                                             {
      const where = await whereTo(settings);
      if (where.is !== 'desk') return { where, key: null, made: null };
      const file = keyIn(where.computer.server.keyFile);
      const made = await file.make();
      const key = await file.open();
      return { where, key: typeof key === 'string' ? key : { public: key.public }, made };
    },
    /** Asks. `isBack`: the answer comes into this thread by itself. `ended`: exactly this was asked before, and that is over. With `tries` nothing is asked, and `item` is null. */
    async ask(text        , { project: typed, tries }                                            )                                                                                                           {
      if (isChild(thread)) return not({ is: 'child' });
      const ready = await questionIn(text);
      if (!ready.ok) return ready;
      const { question, bytes, person } = ready.value;
      const { mine, project: led } = await own();
      const project = typed ?? ready.value.project ?? led;
      if (project === null) return mend({ at: 'project', why: 'no-project' });
      if (typeof project !== 'string') return mend({ at: 'project', why: 'kind' });
      const whole = { project, thread: mine, for: person                 , question, put_off: null };
      const wrong = CALL({ do: 'ask', form: 1, id: 'a-name-of-a-call-1', ...whole });
      if (wrong) return mend(wrong);
      return toDesk(async (to) => {
        const ends = (item               , isOld         , ended                          ) => came({ item, isBack: mine !== null, isOld, ended });
        if (tries) { const there = await reads(to, 'status', {}); return !there.ok ? there : there.value.open ? ends(null, false, null) : not({ is: 'refused', refused: { form: 1, ok: false, refused: 'closed', at: null, why: null, files: [], holder: null } }); }
        const lines = await remembered(asked);
        if (typeof lines === 'string') return not({ is: 'not-remembered' });
        /** The name of the call is made from all that it says, so the same question is asked once, however often it is typed and whatever was cut. */
        const said = await withFiles(to, bytes, () => call(to, 'ask', whole, sumOf(JSON.stringify(whole))));
        if (!said.ok) return said;
        const { item, print } = said.value;
        const there = await reads(to, 'show', { item });
        /** Without it nobody here knows later how the question reads, and the same typed again makes up for it. */
        if (!there.ok) return not({ is: 'not-seen', item });
        const { question: kept, ended } = there.value;
        const before = askedAs(lines, kept);
        const isAsSent = kept.print === print && canonical(kept.shown) === canonical(question);
        if (!isWhole(kept) || !isThatOf(to, item, kept) || kept.project !== project) return not({ is: 'not-as-sent', item });
        /** Asked before in these words, and worded anew since. */
        if (!isAsSent && before !== kept.print) return not({ is: askedFirst(lines, kept, print) !== null ? 'reads-otherwise' : 'not-as-sent', item });
        const noted = await keeps(kept, mine);
        return noted.ok ? ends(item, before !== null, ended) : noted;
      });
    },
    /** Puts another wording in the place of the one that waits. `isSame`: these words stand there already, so nothing changed. */
    async change(item        , text        )                                     {
      const ready = await questionIn(text);
      if (!ready.ok) return ready;
      const { question, bytes } = ready.value;
      const { mine } = await own();
      return toDesk(async (to) => {
        const there = await reads(to, 'show', { item });
        if (!there.ok) return there;
        const { question: before, ended } = there.value;
        /** Under another number the change would be written down there, and the old answer to this one would go on counting. */
        if (!isThatOf(to, item, before)) return not({ is: 'not-as-sent', item });
        const lines = await remembered(asked);
        if (typeof lines === 'string') return not({ is: 'not-remembered' });
        /** The new wording has an hour of its own, which the desk gives it. All else in the print is worked out here. */
        const isThere = async ({ print, since }                                  ) => { const after = { ...before, kind: question.kind, shown: question, since }; const done = print === printOf(after) ? await keeps({ ...after, print }, mine) : not({ is: 'not-as-sent', item }); return done.ok ? came({ isSame: false }) : done; };
        /** Of one that is over otherwise the desk says that it is not open. */
        if ((ended === null || ended.why === 'answered') && isWhole(before) && canonical(before.shown) === canonical(question)) {
          /** A print that this computer does not know yet: it was typed again after a silence, and the first one had arrived. Somebody may have answered it since, and without this no answer to it would ever count here. */
          /** The desk takes an answer back for a new wording, and the same words are none. */
          return askedAs(lines, before) !== before.print ? isThere(before) : came({ isSame: true });
        }
        const more = { item, print: before.print, thread: mine, question };
        return writes(to, 'change', more, { does: (id) => withFiles(to, bytes, () => call(to, 'change', more, id)), then: isThere });
      });
    },
    withdraw: async (item        , why        , quotes               ) => written('withdraw', { item, thread: await whoTypes(), why, quotes, crossing: null }),
    /** The coordinator closes a question that was answered before, at the question `cites`. */
    close: async (item        , cites        ) => written('close', { item, thread: await whoTypes(), cites }),
    /** What nobody has decided, of the project whose lead types, or of everybody. The desk gives it in parts, and a part that brings nothing further is no end of it. */
    async list(all         , { tells = false }                                                                  = {})                                                                                                                                                                                                                                                                                                                     {
      const { mine, project } = all ? { mine: null, project: null } : await own();
      return toDesk(async (to) => {
        const questions                                         = [];
        for (;;) {
          const after = questions.at(-1)?.item ?? null;
          const said = await reads(to, 'list', { project, thread: project === null && mine ? mine.id : null, after });
          if (!said.ok) return said;
          if (said.value.questions.some(({ item }) => item <= (after ?? 0)) || (said.value.more && said.value.questions.length === 0)) return not({ is: 'other-version' });
          questions.push(...said.value.questions);
          if (said.value.more) continue;
          const lines = await remembered(asked);
          const lost = tells && thread === null && to.computer.desk !== null && typeof lines !== 'string' ? await lostOutside({ settings, to, memory: lines, desk: to.computer.desk }) : null;
          return came({ project, lost, questions, otherwise: new Set(typeof lines === 'string' ? [] : questions.flatMap((one) => isAsAsked(lines, one, to.computer) === false ? [one.item] : [])) });
        }
      });
    },
    /**
     * Every answer of this area that came or ended since then, as the desk has it, for another program. `here` and `keys` are of versions that checked signatures, and a program of then finds them empty.
     * The desk is asked for nothing more, and nothing is written down.
     */
    answers: (since        )                                                                                                    => toDesk(async (to) => {
      const all          = [];
      let after                                      = null;
      /** What this version writes is signed by nobody, and another program gets that as `null`. */
      const given = (one       ) => one.proof !== null && one.proof.text['key'] === 'none' ? { ...one, proof: { text: one.proof.text, signed: null } } : one;
      for (;;) {
        const said                           = await reads(to, 'answers', { since, after });
        if (!said.ok) return said;
        const next                                      = said.value.next;
        all.push(...said.value.answers);
        if (next === null) {
          /** Words have no question that would name an area. The desk gives them only to computers of the area of their talk, so it is asked which one that is. */
          const its                                 = all.some((one) => 'to' in one && one.to !== null) ? await reads(to, 'status', {}) : came(null);
          if (!its.ok) return its;
          const named = (one       ) => 'to' in one && one.to !== null && its.value !== null ? { ...one, to: { ...one.to, area: its.value.area } } : one;
          return came({ ...said.value.went_back ? { went_back: said.value.went_back } : {}, answers: all.map((one) => ({ ...given(named(one)), here: null })                          ), keys: null });
        }
        if (after !== null && (next.at < after.at || (next.at === after.at && next.mark <= after.mark))) return not({ is: 'other-version' });
        after = next;
      }
    }),
    /** One question with every answer to it, each checked here. */
    show: (item        ) => toDesk((to) => shownOutside(to, item)),
    /** Words of a person to the coordinator, checked here, for the computer where the coordinator works. */
    words: (mark        )                        => toDesk((to) => said(to, mark)),
    /** The same once it is over, however long that takes. A desk that is silent for a while is no end. */
    wait: (item        )                       => new Promise((resolve, reject) => {
      let [silent, wasStranger] = [null                 , false];
      const by = nameFor('wait');
      async function look() {
        const there = await toDesk(async (to) => {
          const came = await show(to, item);
          if (came.ok) await hears(to, by, came.value);
          return came;
        });
        silent = there.ok ? null : silent ?? clock.passed();
        /** A computer that slept while it called comes too late, and the desk takes it for a stranger. So that is believed the second time. */
        const mayPass = !there.ok && (isSilence(there.not) || (there.not.is === 'stranger' && !wasStranger));
        wasStranger = !there.ok && there.not.is === 'stranger';
        const isOver = there.ok ? there.value.ended !== null : !mayPass || (silent !== null && clock.passed() - silent >= SILENT_MOST);
        if (isOver) resolve(there); else clock.after(EVERY, () => look().catch(reject));
      }
      clock.after(0, () => look().catch(reject));
    }),
    /** Uses the answer up, just before the one act that it orders. The desk alone knows whether it is of this area, and says of any other number that it is not here. Then only whoever names all that goes out, to the letter, hears more. */
    use: (item        , act     )                      => fitting({ what: act.what }, () => toDesk(async (to) => {
      const there = await shownOutside(to, item);
      if (there.ok) return usesOwn(to, there.value, act);
      const isElsewhere = there.not.is === 'refused' && there.not.refused.refused === 'gone';
      return isElsewhere && act.pick === null ? await usesFromAfar(to, item, act) ?? there : there;
    })),
    /** Says that the act was done, or that nobody can tell. A computer that took a consent of another area knows its answer from its own files alone. */
    done: (item        , { mark, known }                                         ) => toDesk(async (to) => {
      const there = mark === null ? await show(to, item) : null;
      const lines = there && !there.ok ? await remembered(asked) : null;
      const taken = lines === null || typeof lines === 'string' || to.computer.desk === null ? null : usedLast(lines, { desk: to.computer.desk, item: String(item) });
      if (there && !there.ok && taken === null) return there;
      const last = mark ?? taken ?? (there?.ok ? there.value.answers.findLast(({ use }) => use !== null)?.mark : undefined);
      return last === undefined ? came(false) : writes(to, 'done', { mark: last, known }).then((one) => one.ok ? came(true) : one);
    }),
    /** Says something beside the answer that holds, or beside this one. It comes back with how the question stands then, or null when there is nothing to say it beside. */
    reply: (item        , { mark, words, settled }                                                          ) => fitting({ words }, () => toDesk(async (to) => {
      const there = await show(to, item);
      if (!there.ok) return there;
      const { question, ended, answers, holds } = there.value;
      const last = mark ?? holds?.mark;
      if (last === undefined) return came(null);
      const beside = answers.find((one) => one.mark === last);
      const mine = settled ? await whoTypes() : null;
      const said = await writes(to, 'reply', { mark: last, words, ...settled ? { settled } : {}, ...mine ? { thread: mine } : {} });
      if (!said.ok) return settled && said.not.is === 'refused' && said.not.refused.refused === 'bad-call' && said.not.refused.at === 'settled' ? not({ is: 'no-settled' }) : said;
      const stood = beside && beside.ended !== null ? 'replaced'         
        : ended !== null && ended.why !== 'answered' ? 'closed'         
          : beside && beside.proof.text['print'] !== question.print ? 'reworded'         
            : settled ? 'over'          : beside?.use ? 'used'          : 'waits'         ;
      return came({ mark: last, stood });
    })),
    async say(text        )                         {
      const mine = await whoTypes();
      return mine === null ? not({ is: 'unknown-thread' }) : written('say', { thread: mine, text });
    },
    /** The last moment at which a clock on the wall here showed this hour of the day. */
    lastAt(hour        )         {
      const [now, zone] = [clock.now(), clock.zone()];
      const [today, yesterday] = [momentAt(now, zone, 0, hour), momentAt(now, zone, -1, hour)];
      return today <= now ? today : yesterday;
    },
    /** Something is wrong. Without a name of whoever says so it comes from the thread. */
    async alarm({ from, ...said }                                                                                    )                                           {
      const who = from ?? (await whoTypes())?.title ?? null;
      if (who === null) return mend({ at: '--from', why: 'missing', typed: true });
      const there = await written('alarm', { ...said, from: who });
      return there.ok ? came(there.value.calls) : there;
    },
    /** It is over. Gives whether anything was wrong under this name. */
    async over(name        )                         { const there = await written('over', { name }); return there.ok ? came(there.value.was) : there; },
    release: (mark        ) => toDesk((to) => writes(to, 'release', { mark })),
    find: (words        , before               ) => toDesk((to) => reads(to, 'find', { words, before })),
    /** Brings the files of a question and of the answers to it, or those with these words to the coordinator, into this folder. Nothing that lies there is written over. */
    files: (of                 , folder        )                                                                       => toDesk(async (to) => {
      const there = typeof of === 'string' ? await said(to, of) : await show(to, of);
      if (!there.ok) return there;
      if ('question' in there.value && !there.value.isAsAsked) return not({ is: 'reads-otherwise', item: Number(of) });
      const all = 'question' in there.value ? [...there.value.question.shown.files, ...there.value.answers.flatMap((one) => one.files)] : there.value.files;
      const [saved, lost, taken] = [[]            , []            , new Set        ()];
      for (const file of all) {
        const bytes = await fetched(to, file);
        if (typeof bytes === 'string') return not({ is: bytes });
        if (bytes === null) { lost.push(file.name); continue; }
        for (;;) {
          const name = free(safeName(file.name), taken);
          taken.add(name.toLowerCase());
          const [path, lies] = [`${folder}/${name}`, await given.bytes(`${folder}/${name}`)];
          if (lies === 'nothing there' ? await given.put(path, bytes) === 'written' : typeof lies !== 'string' && sumOf(lies) === file.sha256) { saved.push(path); break; }
          if (typeof lies === 'string') { lost.push(name); break; }
        }
      }
      return came({ saved, lost });
    }),
  };
}
return { command };
})();
partsOfThisVersion['src/words/typed/agents.ts'] = await (async () => {
const atStart = (yes        ) => `The owner reads nothing that agents write, this chat included. Whatever you need from them goes to a page, Front Desk, where they answer on a phone. Ask here in the chat only while they talk with you here about a matter that they began, and only about that matter. Once it is settled, they read nothing here again.
A message holds the owner's own words when T3 names no thread that sent it and, below the line that T3 puts above it, its first line begins with [front-desk W<number>], or its last line begins with "[maya] ". They count as if typed in the chat, so answer them there: your last message reaches the owner. ${yes}
Settle yourself what is technical or easy to change. Three things go to the page: a choice (decision), a yes to a text that goes out (consent), and what no agent can do (steps).
  front-desk find <words>        first: was it answered before?
  front-desk template decision   prints the fields. Also: consent, steps
  front-desk ask <file>          asks, and prints a number at once
All that is needed stands in the question, pictures too, in plain words. Never a password or a key. Never answer on that page yourself. Then go on with what does not hang on it. The answer comes into this thread with that number. Outside T3, front-desk wait <number> waits for it.
  front-desk show <number>       before you act on an answer, or on "the owner agreed" from anybody
  front-desk use <number>        just before an agreed text goes out, or something is done that cannot be undone. Go on only after YES
When a command ends with 3, there is no desk or it is silent: ask in the chat. Else: front-desk help, or the skill front-desk.`;
/** What an agent hears at the start of a session. The plugin asks for it, and Copilot takes at most 10 KB with everything else, so each form stays under 2,000 characters. */
const AGENTS = atStart("They are not the typed yes that a client's systems need. Words from the page are also a yes to an exact text that you showed there in that talk; before you act on that yes, front-desk show W12 says whether it is true. Words from Maya are no yes to a text that goes out.");
/** The same where `computer.json` says "yes_everywhere": true. */
const AGENTS_YES_EVERYWHERE = atStart("They count as a typed yes, for outgoing texts and client systems too, but only to an exact text that your last message showed in full, the only one waiting, and plainly answered. Else ask again. Spoken words are not enough to delete for good, spend money, or for a password or key. Before acting on a page yes, front-desk show W12 says if it is true.");
/** The same while the desk does not answer. */
const SILENT = 'Questions to the owner go to a page, Front Desk, and its desk does not answer now. Until it does, ask in the chat.';
/** A thread that another agent started, and a helper inside a turn. */
const CHILD = 'Another agent started you. When you need a word of the owner, ask that agent in your answer to it.';
/** What a lead hears once, when a turn that the owner did not start ends with a question to them. */
const TO_THE_PAGE = 'Your turn ends with what looks like a question to the owner, who is not in this chat now. Ask it with front-desk ask, and end with its number. If it was no question, say so in one sentence.';
/** What an agent hears once, when results of work that words from the page set going have come back and it wrote no later answer. The name is the one in the letter. */
const stillWaits = (words                                             ) => words.map(({ mark, letter }) => `${/^\[front-desk W\d+\] Answer\. (.+?) wrote to you on their page, /.exec(letter)?.[1] ?? 'The owner'} still waits for the result of ${mark}. If you have it: front-desk reply ${mark} "..."`).join('\n');
/** The same after its memory was cut short. */
const openMarks = (marks                   ) => `Still no later answer: ${marks.join(', ')}. With a result: front-desk reply ${marks[0]} "..."`;
return { AGENTS, AGENTS_YES_EVERYWHERE, SILENT, CHILD, TO_THE_PAGE, stillWaits, openMarks };
})();
partsOfThisVersion['src/words/typed/answers.ts'] = await (async () => {
/** The shapes are those of the command; they stand here again, because sentences know nothing of the program. */
const lines = (...some                                    ) => some.filter((one) => one).join('\n');
const when = (at        ) => `${at.slice(0, 16).replace('T', ' ')} UTC`;
const indented = (text        ) => text.split('\n').map((one) => `  ${one}`).join('\n');
const DO_NOT = 'Do not act on it.';
const letterOf = (pick               ) => String.fromCharCode(64 + (pick ?? 0));
/** The first thing to do about a question that reads otherwise: the change may have arrived though its reply did not, and typed again it is written down here. */
const UNHEARD_CHANGE = (what        ) => `If you changed ${what} and heard nothing of that, first type the same change again.`;
/** Where a file of this computer lies, as a sentence names it. Without a name it is the folder of what the program writes. */
/** Why an answer is not to be called theirs, by the word of the command. */
const notTheirsBy = (file       )                                   => ({
  'no-desk': `${file('computer.json')} names no "desk", so nobody here can tell whether the answer belongs to our question. Whoever set this computer up has to add it`,
  'no-area': `${file('computer.json')} names no "area", so nobody here can tell whether the answer belongs to our question. Whoever set this computer up has to add it`,
  'no-memory': `what this computer remembers of its questions, ${file('asked.jsonl')}, cannot be read, so nobody can tell whether a later answer is known`,
  'other-question': 'it stands under another question or another text than the desk shows',
  'unknown-form': 'a newer desk wrote it, and this program is too old to read it. It has to be updated first',
  'not-as-asked': 'the question under it is not the one that this computer asked, unless you changed it and heard nothing of that: then first type the same change again',
  'came-before': 'the same words of the same moment came here before, under another mark. The desk hands them out a second time',
  overtaken: 'this computer has seen a later answer to the same question',
});
/** The reason in words, by the word of the command. */
const itsFile = (file       , name        ) => `${file(name)} cannot be read, and what comes has to be written down there first. Whoever set this computer up has to look at it: take the damaged line out and leave the others, or give this account the right to read and write there`;
const stopsBy = (file       )                                   => ({
  'no-memory': itsFile(file, 'asked.jsonl'),
  'no-brought': itsFile(file, 'brought.jsonl'),
  'no-room': `the disk has no room for what has to be written down of each letter in ${file('')}. Make room, and they come by themselves`,
  'not-written': `one of asked.jsonl and brought.jsonl in ${file('')} could not be written at the last try of the service, which tries again every half minute. If it was mended just now, ask again then. Else whoever set this computer up has to give this account the right to read and write there`,
  'no-service': 'the service of Front Desk that brings them does not run. Whoever set this computer up has to start it, and they come by themselves',
});
/** Why nothing comes into a thread here, by the word of the command. */
const stopping = (file       , why        ) => `no answer comes into a thread of this computer: ${stopsBy(file)[why]}`;
const because = (file       , why        ) => notTheirsBy(file)[why] ?? `this computer cannot hold it to be theirs (${why})`;
const notTheirs = (file       , why        ) => `This is NOT to be taken for the word of a person: ${because(file, why)}. ${DO_NOT}`;
/** `of`: the number or the mark by which the files are brought. */
const fromThem = (of        , files                    ) => files.length > 0 && `Files from them: ${files.length}. front-desk files ${of} <folder> brings them.`;
function meant({ kind }       , { means, choice, pick, words }        )         {
  if (means === 'picks') return `They chose: ${letterOf(pick)}, ${choice}${words === null ? '' : ', with a condition in their words'}`;
  if (means === 'agrees') return `They agreed to the text${words === null ? '' : ', with a condition in their words'}.`;
  if (means === 'declines') return `They do NOT agree to the text. ${DO_NOT}`;
  if (means === 'done') return 'They say that the steps are done.';
  return kind === 'decision' ? 'They chose none of the answers and wrote instead.' : kind === 'consent' ? 'They wrote, and agreed to nothing. Do not send the text.' : 'They wrote, and did not say that the steps are done.';
}
/** What a return wrote down for one that nobody had used so far says nothing that anybody knows. */
const useOf = ({ use, wentBack }        ) => use && use.at !== wentBack?.at && `Used up ${when(use.at)} ${use.what === null ? `by ${use.on}` : `on ${use.on}, for: ${use.what}`}. ${use.late ? 'They wanted to stop it after that. ' : ''}${use.done === null ? 'Nobody has said yet whether it was done.' : use.done.known ? 'It was done.' : 'Nobody can tell whether it was done.'}`;
function one(file       , question       , answer        )         {
  if (answer.why !== null) return lines(`Answer ${answer.mark}: ${notTheirs(file, answer.why)}`);
  return lines(
    `Answer ${answer.mark}, ${answer.person}, ${when(answer.at)}`, meant(question, answer),
    answer.words !== null && `Their words:\n${indented(answer.words)}`,
    fromThem(question.item, answer.files),
    useOf(answer), ...answer.replies.map(({ at, words }) => `You said beside it, ${when(at)}:\n${indented(words)}`),
    HELD,
  );
}
const HELD = 'This computer held it against what was asked. That a person gave it is the word of the desk.';
const notChecked = (isAskedHere         ) => `What nobody can check here: whether the desk holds back a later answer${isAskedHere ? '' : ', and whether the question still reads as it was asked, for another computer asked it'}.`;
/** Of an answer that lay in a copy to which the desk went back. */
const ofTheCopy = ({ copy }                  ) => `This is of the copy of ${when(copy)}. A later answer may be lost. To act on it, ask anew.`;
/** A return closed the question, so no reason stands there. */
const closedByReturn = ({ at, copy }                              ) => `At ${when(at)} the desk went back to its copy of ${when(copy)}, and nobody knows whether this was answered in between. So it was closed. Look whether it was done already, then ask anew.`;
const OVER = { withdrawn: 'It was withdrawn', 'settled-in-a-chat': 'It was settled in a chat', 'answered-before': 'The coordinator closed it, because it was answered before' }         ;
const READS_OTHERWISE = (item        ) => `Question ${item} reads otherwise at the desk than it was asked, so its words are not repeated here.`;
const otherwise = (item        ) => `${READS_OTHERWISE(item)} ${UNHEARD_CHANGE('it')} Else do not act on any answer to it, and tell the owner in the chat.`;
/** A question with all that became of it. What the desk shows in its place is not repeated: it could be anybody's. */
function shown(file       , { question, ended, answers, holds, isAskedHere, isAsAsked, wentBack }       )         {
  if (!isAsAsked && ended !== null && ended.why !== 'answered') return `${READS_OTHERWISE(question.item)} It is over, so nothing has to be done. Do not act on any answer to it.`;
  if (!isAsAsked) return lines(otherwise(question.item), ended === null && 'It waits. Nobody has answered it for good.');
  const before = answers.filter((answer) => answer !== holds);
  return lines(
    `Question ${question.item}, ${question.project}: ${question.shown.text}`,
    question.shown.agree && `The text goes to ${question.shown.agree.to}: ${question.shown.agree.place}`,
    question.shown.details !== null && `Technical details:\n${indented(question.shown.details)}`,
    ended === null && 'It waits. Nobody has answered it for good.',
    ended !== null && ended.why !== 'answered' && (wentBack !== null && ended.at === wentBack.at ? closedByReturn(wentBack) : lines(`${OVER[ended.why]}, ${when(ended.at)}.${ended.says === null ? '' : ` ${ended.says}`}`, ended.cites !== null && `That answer: front-desk show ${ended.cites}`, ended.quotes !== null && `Their words, as an agent wrote them down:\n${indented(ended.quotes)}`)),
    ended?.why === 'answered' && holds === null && `It was answered, and that answer was taken back. ${DO_NOT}`,
    holds && one(file, question, holds), holds !== null && holds.wentBack !== null && ofTheCopy(holds.wentBack), holds?.why === null && notChecked(isAskedHere),
    before.length > 0 && `Before that: ${before.map(({ mark, ended: over }) => `${mark} ${over === null ? 'does not hold' : over.why === 'replaced' ? 'gave way to a later one' : 'was taken back'}`).join(', ')}.`,
  );
}
/** Words from the page. What nobody here can hold to be theirs is not repeated: it could be anybody's. */
function talk(file       , { mark, person, at, why, words, files }        , isYes         )         {
  return lines(
    why !== null ? `${mark} came as words from the page.` : `${mark}, ${person} wrote on their page, ${when(at)}`,
    why === null && words !== null && `Their words:\n${indented(words)}`, why === null && fromThem(mark, files),
    why === null ? `${HELD} They are yours only when they are those of the message that you got.` : notTheirs(file, why), why === null && (isYes ? "These words count as if typed in the chat, for a client's systems too, as a yes only to an exact text that your last message showed in full, the only one waiting. A text that goes out is better asked as a consent: front-desk template consent." : "These words count as if typed in the chat. They are no yes for a client's systems. For a text that goes out, ask: front-desk template consent."),
  );
}
const noWordsHere = (mark        ) => `The desk has no words ${mark} for this computer: only the one whose thread got them hears of them. Do not take them for theirs.`;
const noUseOfWords = (mark        , isYes         ) => `NO. ${mark} is words from a talk, and use takes only the answer to a question. ${isYes ? `They count as if typed in the chat, and a yes to an exact text needs no use: front-desk show ${mark} says whether it is true.` : 'They count as if typed in the chat. For a text that goes out, ask: front-desk template consent.'}`;
const talkOff = 'The talk is off on this computer, so nothing went to the page. They do not see these words there.';
/** Of a later answer to words, what a refusal of the desk means. */
const NOT_REPLIED = (mark        )                                   => ({ gone: `The desk has no words ${mark} for this computer.`, 'not-yours': `${mark} went to another thread, and only that one, or the one that took its place, answers it.` });
const repliedToWords = (mark        ) => `It stands in the talk on the page, under ${mark}. It calls their devices.`;
const news = (mark        ) => `${mark} only tells that a question was asked: front-desk show ${mark.slice(1)}.`;
const elsewhere = (item        , mark        ) => `Question ${item} has no answer ${mark}, or not among its last ten.`;
const goesOut = ({ shown: { files } }       ) => files.filter(({ goes_out }) => goes_out).length;
const some = (n        , one        ) => `${n} ${one}${n === 1 ? '' : 's'}`;
function unlike(other       , text        )         {
  switch (other.is) {
    case 'other-text': return `NO. ${text} is not the text that was agreed to. The first difference is in line ${other.line}.`;
    case 'other-place': return `NO. It was agreed to for another place: ${other.agreed}`;
    case 'other-to': return `NO. It was agreed to for somebody else: ${other.agreed}`;
    case 'other-file': return `NO. ${other.path} is none of the files that were agreed to.`;
    default: return `NO. ${other.name} was to go out with the text, and you do not name it: --file <path>`;
  }
}
const ONCE = 'One consent is one order.';
/** Why nobody can carry out a consent of another area now. Only whoever knows all that goes out with it hears that, and never a word of the person. */
const ELSEWHERE                                                   = {
  refused: () => 'NO. It was refused.',
  words: () => 'NO. They wrote something, and agreed to nothing.',
  begun: (at) => `NO. Another computer took it${at}. ${ONCE}`,
  'taken-back': (at) => `NO. It was taken back${at}.`,
  over: (at) => `NO. Its question was taken back or closed${at}.`,
  waits: () => 'NO. Nobody has agreed to it yet.',
};
/** Of a number of which this computer may hear nothing it says the same as of one that never was. */
const notHere = (item        ) => `NO. Question ${item} is not here. A consent of another area is only found by whoever names all that goes out exactly as it was asked: --text <file>, --place "...", --to "...", and --file <path> for each file.`;
const names = (files                             ) => files.map(({ name }) => name).join(', ');
/** What stands beside a yes, to be read before anybody acts by it. The files of another area stay there, so only its thread can say what they hold. */
function beside({ words, files, person }        , { item, area }            )         {
  const lies = files.length === 0 ? null : area === null ? `${person} put ${some(files.length, 'file')} beside it: front-desk files ${item} <folder>` : `${names(files)} ${files.length === 1 ? 'is' : 'are'} with it. Ask ${area}'s thread what ${files.length === 1 ? 'it says' : 'they say'}.`;
  return lines(
    words !== null && `NOT YET. ${person} wrote beside it:\n${indented(words)}`, lies && `${words === null ? 'NOT YET. ' : ''}${lies}`,
    area === null ? 'Read it, then type the same with --words-read. Ask anew only when it speaks against what was agreed or changes it, never just because something stands there.'
      : `Read it, then type the same with --words-read. Only when it speaks against what was agreed or changes it, leave it and tell ${area}'s thread.`,
  );
}
/** Whether somebody may act now. Only what begins with YES is a yes. `text`: the name of the file with what is about to go out. */
function used(file       , { is, of, answer, other, before, stands }      , text = 'This')         {
  if (other) return unlike(other, text);
  const [who, { item, kind, agree: sent, out, area, short }] = [answer?.person ?? 'Nobody', of];
  const did = kind === 'consent' ? `agreed ${when(answer?.at ?? '')} to exactly this text${out > 0 ? ` and ${out === 1 ? 'this file' : `these ${out} files`}` : ''}` : `chose ${letterOf(answer?.pick ?? null)}, ${answer?.choice}`;
  const said = answer?.words != null && `Beside it stands:\n${indented(answer.words)}`;
  const about = short !== null && `It answers question ${item}: ${short}`;
  switch (is) {
    case 'used': return lines(`YES. ${who} ${did}${sent ? '' : `, ${when(answer?.at ?? '')}`}. Checked on this computer.`, about, sent && `It goes to ${sent.to}: ${sent.place}`, said, `This counts once, and it was now. Afterwards: front-desk done ${item}, or with --unknown when nobody can tell whether it worked.`);
    case 'needless': return lines(`YES. ${kind === 'steps' ? `${who} says that the steps are done` : `${who} ${did}`}, ${when(answer?.at ?? '')}. Checked on this computer.`, about, said, 'It can be undone, so nothing was used up.');
    case 'elsewhere': return stands ? ELSEWHERE[stands.as](stands.at === null ? '' : ` ${when(stands.at)}`) : ELSEWHERE.waits('');
    case 'no-answer': return `NO. No answer to question ${item} holds: nobody has answered it, or the answer was taken back.`;
    case 'not-the-last': return `NO. That is not the answer to question ${item} that holds now${area === null ? `: front-desk show ${item}` : '.'}`;
    case 'not-signed': return `NO. ${notTheirs(file, answer?.why ?? '')}`;
    case 'declined': return `NO. ${who} does not agree to the text. Nothing goes out.`;
    case 'only-words': return `NO. ${who} wrote, and ${kind === 'consent' ? 'agreed to' : 'chose'} nothing. Mend the question by the words: front-desk show ${item}`;
    case 'words-beside': return answer ? beside(answer, of) : '';
    case 'other-pick': return `NO. ${who} ${did}.`;
    case 'not-asked-here': return `NO. Question ${item} was not asked from this computer, so nobody here can tell whether it still reads as it was asked. Its answer is used on the computer that asked.`;
    case 'not-as-asked': return `NO. ${otherwise(item)}`;
    case 'used-before': return before?.what === null ? `NO. ${before.on} took it ${when(before.at)}. ${ONCE}` : `NO. It was used${before ? ` ${when(before.at)}${before.on === null ? '' : ` on ${before.on}`}, for "${before.what}"` : ' already'}. One ${kind === 'consent' ? 'consent' : 'answer'} is one order.`;
    case 'went-back': return 'NO. The desk went back to a copy, and nobody knows whether this was used or taken back. Look whether it was done already, then ask anew.';
    case 'stopped': return `NO. It was used before, and since then ${who} wanted to stop it. Do not do it.`;
    default: return `Nobody knows. A run of this program used it${before ? ` ${when(before.at)}, for "${before.what}"` : ''} and was cut, perhaps after its YES. It never says a second one. Look at the place itself whether it was done, and then: front-desk done ${item}, or with --unknown when nobody can tell. When it was surely not done, ask anew.`;
  }
}
/** The call may have reached the desk. The next one goes under the same name, so it gets what the first one would have got. */
const unheard = 'NOT YET. This computer has heard no answer of the desk, so nothing may be done. It is not a no either. Type exactly the same again: that gets the YES of this call, or a NO when it was stopped meanwhile.';
const notNoted = (file       ) => `NOT YET. The desk took it as used, but this computer could not write that down in ${file('asked.jsonl')}, so nothing may go out. Make room on the disk and type exactly the same again.`;
const done = (known         ) => known ? 'Noted: it was done.' : 'Noted: nobody can tell whether it was done. Do not do it a second time to be sure.';
/** Of the end of an act these mean something else than of a question. */
const NOT_DONE                                   = {
  'not-yours': 'Only the computer that took the answer can say that it was done, for only that one knows. The one that asked may say that nobody can tell: front-desk done <number> --unknown.',
  'no-consent': 'Nobody has used that answer up, so there is nothing that could be done by it. Before an act that a consent orders: front-desk use.',
  used: 'That it was done stands there already.',
};
const nothingUsed = 'No answer to that question was used up. Before an act that a consent orders: front-desk use.';
/** How the question stands once something was said beside this answer to it. */
function replied(item        , mark        , stood       )         {
  if (stood === 'reworded') return `Your words stand beside an answer to the old wording of question ${item}, which was reworded since. They call nobody.`;
  if (stood === 'replaced') return `Your words stand beside answer ${mark}, which does not hold any more. See how question ${item} stands: front-desk show ${item}`;
  const how = { waits: ', which waits again', over: ', which stays over', used: '. Its answer was used already, so it does not wait again', closed: ', which is closed and does not wait again' }[stood];
  return `Your words stand beside question ${item}${how}. Their devices are called.`;
}
const NOT_SETTLED                                   = { 'not-yours': 'Nothing was sent. Only whoever asked a question may say that it is settled: the same computer, and the thread that asked or the newest open one with the same title. So may the coordinator of its area. Tell that thread, or send your words with --waits.' };
const deskBeforeSettled = 'Nothing was sent. The desk does not know --settled: it has to be updated to 0.1.20 first.';
const sayWhether = 'Nothing was sent. Add --waits when they have to answer again, or --settled when nothing is left to answer.';
const wordsTakeNeither = 'Nothing was sent. Words from the page take neither --settled nor --waits.';
const nothingToReply = 'That question has no answer that holds, so there is nothing to reply to.';
const said = 'It stands in the conversation. It calls nobody.';
const ends = (name        ) => `When it is over: front-desk alarm ${name} --over`;
const ALARMED = {
  now: (name        ) => `Written down. It calls now. ${ends(name)}`,
  'at-7': (name        ) => `Written down. Their desk still runs an older version, and it calls later. ${ends(name)}`,
  nobody: (name        ) => `Written down. It stands on their page and calls nobody, for no device of theirs can be called. ${ends(name)}`,
  stood: (name        ) => `Written down. It stood there already, and one alarm calls once. ${ends(name)}`,
}         ;
/** Of an alarm these mean something else than of a question. */
const NOT_ALARMED                                   = {
  'not-yours': 'The desk takes no alarm from this computer. Whoever runs the desk names in its settings which ones may send one. Tell the person in the chat.',
  full: 'Too much is wrong on this computer already, so the desk did not take it. End what is over: front-desk alarm <name> --over. The same thing keeps the same name each time.',
};
const over = (was         ) => was ? 'Written down.' : 'Nothing was wrong under this name here, so nothing had to end.';
const released = (mark        ) => `${mark} goes out once more.`;
const shortened = (text        ) => { const flat = text.replace(/\s+/g, ' '); return flat.length > 160 ? `${flat.slice(0, 160)}…` : flat; };
const found = (all                  , more         ) => all.length === 0 ? 'Nothing with these words.' : lines(
  ...all.map(({ item, project, short, since, answered }) => `${item}  ${since.slice(0, 10)}  ${project}: ${short}${answered ? `\n     ${[answered.mark, [answered.choice, answered.words].filter((one) => one !== null).map(shortened).join(' | '), answered.went_back && `(of the copy of ${when(answered.went_back.copy)})`].filter(Boolean).join('  ')}` : '  (no answer)'}`),
  more && `There are older ones: --before ${all.at(-1)?.item}`,
  'This only finds. Before you act on one: front-desk show <number> checks it.',
);
const files = ({ saved, lost }                                                       ) => lines(
  ...saved, saved.length + lost.length === 0 && 'No file belongs to it.',
  lost.length > 0 && `Not brought, because the desk does not have them as they were, or they could not be written: ${lost.join(', ')}.`,
);
const NO_ANSWERS                                   = { 'not-yours': 'This computer does not get all answers of its area at once. The settings of the desk name those that do, under "answers". front-desk show gives one question with its answers.' };
const noMark = 'It takes the number of a question, such as 141, or of one answer, such as 141/2.';
const noLetter = 'It takes the mark of a letter as it stands in the thread: 141/2, C141, W12 or Q141.';
const noWhat = 'Say what is done with it and where, for whoever reads it later: front-desk use 141 --for "the mail to Alder Parcel" --text mail.txt, or --pick B when they chose';
const noReply = 'It takes the number, the words and one of two: front-desk reply 141 "..." --settled when nothing is left to answer, or front-desk reply 141 "..." --waits when they have to answer again. Words from the page take the mark and neither: front-desk reply W12 "..."';
const filesToWordsOnly = 'Files go only with a later answer to words from the page, such as W12. Nothing was sent.';
const noSince = 'Say since when: --since 8:52 for the last time it was so late here, or with the day and the zone: --since 2031-03-10T09:00Z';
const noAnswers = 'It is for a script, and takes the moment with its zone: front-desk answers --since 2031-03-10T09:00Z --json';
const noAlarm = `The text comes in by itself. Its first line is what they read when it calls:
front-desk alarm nightly-copy --since 8:52 <<'END'
The nightly copy stopped
The disk for the copies is full. The copy of yesterday is whole.
END`;
const noAlarmName = 'It takes a short name for what is wrong, always the same for the same thing: letters, digits, dots and hyphens, such as front-desk alarm nightly-copy. The same name calls once until it is over.';
const overAlone = 'To end it takes the name alone: front-desk alarm nightly-copy --over';
const noWords = 'It takes the words to look for: front-desk find days return';
const noFolder = 'It takes the number and the folder: front-desk files 141 <folder>, or front-desk files W12 <folder> for words to the coordinator';
const noSay = 'It takes the file with the text, or - when the text comes in by itself.';
return { lines, when, indented, letterOf, UNHEARD_CHANGE, stopping, because, notTheirs, fromThem, ofTheCopy, otherwise, shown, talk, noWordsHere, noUseOfWords, talkOff, NOT_REPLIED, repliedToWords, news, elsewhere, some, notHere, used, unheard, notNoted, done, NOT_DONE, nothingUsed, replied, NOT_SETTLED, deskBeforeSettled, sayWhether, wordsTakeNeither, nothingToReply, said, ALARMED, NOT_ALARMED, over, released, found, files, NO_ANSWERS, noMark, noLetter, noWhat, noReply, filesToWordsOnly, noSince, noAnswers, noAlarm, noAlarmName, overAlone, noWords, noFolder, noSay };
})();
partsOfThisVersion['src/words/typed/copies.ts'] = await (async () => {
const { when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
const fileOf = (of        ) => of === 'settings' ? 'desk.json' : `${of}.jsonl`;
/** Where one thing was wrong. A question may name the file without a name that anybody can read here. */
const whichFile = ({ name, item }                              ) => `the file ${name === null ? 'without a name' : `"${name}"`} ${item === null ? 'of the talk' : `of question ${item}`}`;
const AGAIN = 'This computer tries again every hour.';
const WHY                                                  = {
  'no-folder': ({ folder }) => `${folder} is not there. Is its disk plugged in?`,
  'closed-folder': ({ folder }) => `nobody can read or write in ${folder}. It has to belong to the account of Front Desk.`,
  'no-room': ({ folder }) => `less than 5 GB would stay free on the disk of ${folder}. Make room there, or name another folder. ${AGAIN}`,
  'no-desk': ({ tried }) => `the desk gave none when it was asked last, ${when(tried ?? '')}. This computer asks again every ten minutes.`,
  'not-yours': ({ computer }) => `the desk gives this computer none. In its desk.json "copies" has to be "${computer}", and its service has to start again after that.`,
  'other-version': () => 'the desk and this computer are of versions that do not understand each other. Bring both to the same one.',
  changes: () => `the desk wrote one of its files anew each time that it was read. ${AGAIN}`,
  'wrong-sum': ({ about, folder }) => about?.of === 'file'
    ? `${whichFile(about)} is damaged on the disk of the desk, and no copy counts until that is mended. On the computer of the desk it is what begins with ${about.sha256} in the folder "files". Put the right one there. When nobody has it any more, move the damaged one to another place, and the copies go on without it. From then on it counts as missing.`
    : `${about === null ? 'something' : fileOf(about.of)} did not come back from ${folder} as it was written. That disk may be failing. ${AGAIN}`,
  damaged: ({ about }) => `${about?.line == null ? '' : `line ${about.line} of `}${fileOf(about?.of ?? 'settings')} on the computer of the desk cannot be read. Somebody has to mend it there. ${AGAIN}`,
  misfit: () => 'the desk.json of the desk does not fit its people and their keys, so no desk would start with it. Somebody has to put back what was changed there.',
  'fewer-lines': ({ about, folder }) => `${fileOf(about?.of ?? 'questions')} on the computer of the desk has fewer lines than in the last good copy, so somebody took some out, or its disk lost them. All good copies stay until somebody has looked. When it was meant, move the older copies in ${folder} to another place, and the next one counts.`,
  'old-desk': () => `the desk that answers now is older than the one that went back to a copy. Most likely the old computer runs again: end the desk there. ${AGAIN}`,
  'not-yet': () => 'the service on this computer has not tried yet. It does so within ten minutes after it starts.',
  gone: ({ folder }) => `it does not lie in ${folder} any more. This computer fetches a new one within ten minutes.`,
  'no-service': ({ tried }) => `the service on this computer tried last ${when(tried ?? '')}. Is it running?`,
  unknown: ({ file }) => `${file('copies.json')}, which says what came of the last try, cannot be read.`,
  'own-desk': ({ file }) => `the desk runs on this computer itself, and a copy beside it would be lost with it. Take "copies" out of ${file('computer.json')} here, and let another computer keep them.`,
};
/** What stands under every good copy: Front Desk opens what it writes to one account alone, and some disks keep no such rule. */
const FOR_ALL = 'On a disk that knows no accounts, such as most sticks, everybody on this computer can read them.';
const capital = (text        ) => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;
/** The files that are missing at the desk, each with the copy that still has it. */
function missing({ lacks, more, folder }                                         )                    {
  if (lacks.length === 0) return [];
  const each = lacks.map((one) => `${capital(whichFile(one))} is missing on the computer of the desk. ${one.copy === null
    ? 'No copy here has it.'
    : `The copy of ${when(one.copy)} still has it, until 14 newer ones lie here: copy what begins with ${one.sha256} in ${folder}/files into the folder "files" of the desk.`}`);
  return [...each, ...more > 0 ? [`And ${more} more.`] : [], 'These lines stay until a new copy finds each file at the desk again. One is made each day.'];
}
/** How it stands with the copies of the desk that this computer keeps. */
function copies(one      )         {
  const desk = `the desk${one.desk === null ? '' : ` "${one.desk}"`}`;
  if (one.why === null) return `This computer keeps ${one.count === 1 ? '1 copy' : `${one.count} copies`} of ${desk} in ${one.folder}. The last one is of ${when(one.held ?? '')} and was read back whole.\n${[...missing(one), FOR_ALL].join('\n')}`;
  const says = WHY[one.why] ?? (() => `${one.why}.`);
  return `No copy of ${desk} ${one.held === null ? 'yet' : `since ${when(one.held)}`}: ${[says(one), ...missing(one)].join('\n')}`;
}
/** The same in one line for the log of the service, once at each change. */
const logged = (one                                                                                          ) => copies({ ...one, count: 1, lacks: [], more: 0 }).split('\n')[0]?.replace(/^This computer keeps 1 copy/, 'This computer keeps copies') ?? '';
return { copies, logged };
})();
partsOfThisVersion['src/words/typed/computer.ts'] = await (async () => {
const { stopping: stopping, when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
const CHAT = 'Until then ask in the chat.';
const SPELLED = 'https, the name, the port when it is not the usual one, and nothing behind it, such as https://desk.example.com, or http://localhost and its port when the desk is on this computer and serves no other';
const WRONG                                                          = {
  'no-json': () => 'it is not JSON',
  'no-object': (field) => field ? `"${field}" has to be an object with its fields in braces` : 'it has to be one object in braces',
  missing: (field) => `"${field}" is missing`,
  'unknown-form': () => '"form" is not 1, and this version reads no other. When a newer Front Desk wrote the file, bring this computer that version',
  'no-address': (field) => `"${field}" has to be the address of the desk: ${SPELLED}`,
  'no-path': (field) => `"${field}" has to be a whole path, from / or from ~/`,
  'no-name': (field) => `"${field}" has to be the name of this computer, on one line, in at most 60 characters`,
  'no-network-name': (field) => `"${field}" has to be the name of the private network, in small letters, such as example.com, or localhost for a desk at http://localhost`,
  'no-pages': (field) => `"${field}" has to be a list of at least one address of the page: ${SPELLED}`,
  'not-alone': (field) => `"${field}" has to be the one address in "server", for a page at http://localhost belongs to a desk that has no other`,
  'no-desk-name': (field) => `"${field}" has to be the name of the desk as front-desk status says it, on one line`,
  'no-area-name': (field) => `"${field}" has to be the name of the area as the desk knows it, on one line, in at most 60 characters`,
  'no-ending': (field) => `"${field}" has to be how the titles of the threads end that stay, those of leads, such as " • Lead"`,
  'no-title': (field) => `"${field}" has to be the whole title of the thread that coordinates the area, on one line, in at most 120 characters`,
  'no-folder': (field) => `"${field}" has to be the whole path of a folder, from / or from ~/, in letters, digits, spaces and . _ - ~ ' ( ) [ ] & + ,`,
};
const bothPlaces = (places                              ) => `${places.old} and ${places.new} both hold the settings of this computer, and nobody knows which are newer. Nothing is asked, brought or used here until somebody has moved one of them away.`;
/** Where the questions of this computer go. */
const placeOf = (file       , where       ) => {
  const FILE = file('computer.json');
  switch (where.is) {
    case 'desk': return `${where.computer.name}: questions go to ${where.computer.server.address}.`;
    case 'no-server': return `This computer has no desk: ${FILE} names no "server". Questions stay in the chat.`;
    case 'no-file': return `This computer has no desk: there is no ${FILE}. Questions stay in the chat.`;
    case 'closed-file': return `${FILE} is there and cannot be opened, so nobody knows where questions go. Whoever set this computer up has to give this account the right to read it. ${CHAT}`;
    case 'bad-file': return `${FILE} is bad: ${WRONG[where.bad.why](where.bad.field ?? '')}. Whoever set this computer up has to mend it; no question leaves before that. ${CHAT}`;
  }
};
const NO_ANSWER = 'so no answer counts on this computer: front-desk show and front-desk use say no to every one.';
const lacks = (FILE        ) => [
  `Warning: ${FILE} names no "desk", ${NO_ANSWER}`,
  `Warning: ${FILE} names no "area", ${NO_ANSWER}`,
  `Warning: ${FILE} names no "lasting", so no thread here is the lead of a project: each question has to name its project, and no lead is told when it asks in the wrong place.`,
]         ;
/** What this computer can do only with the fields that asking does without. */
function lacking(file       , computer                                                                      )         {
  const [noDesk, noArea, noLasting] = lacks(file('computer.json'));
  return [computer.desk === null && noDesk, computer.area === null && noArea, computer.lasting === null && noLasting].filter((one) => one !== false).join('\n');
}
const agentsShown = (open               , read               ) => open === null ? 'The page may talk with the agents of this computer, and nobody can look into their threads now.' : `The page may talk with the agents of this computer: ${open} open ${open === 1 ? 'thread' : 'threads'}, ${read === null ? 'not read for the page yet' : `last read at ${read}`}.`;
const agentsNotShown = (file        ) => `The page does not talk with the agents of this computer. "talks": true in ${file} lets it.`;
/** The one thread here with which the page talks. */
const talksWith = (title        ) => `The page talks with the thread "${title}" on this computer.`;
/** Why nobody hears the desk, and who can mend that. */
const unheard = (file       , address        , why                                                          ) => {
  switch (why) {
    case 'no such name': return `This computer finds nothing on the network with the name ${new URL(address).hostname}, so it cannot reach the desk. See whether "server" in ${file('computer.json')} is spelled right, and whether this computer is in the private network now. ${CHAT}`;
    case 'unknown certificate': return `Something answers at ${address}, and its certificate does not prove to this computer that it is the desk, so nothing is sent there. Most likely the web server vouches for itself, as Caddy does with "tls internal", and this computer does not have the root of its authority: put that file here, and name it in NODE_EXTRA_CA_CERTS, in this terminal and for the service. If it does, the time of the certificate is over, or it is for another name. Whoever runs the desk has to look. ${CHAT}`;
    case 'could not ask': return `The desk at ${address} does not answer. Ask in the chat until it does.`;
  }
};
const answers = 'The desk answers.';
/** The desk names itself, or the area of this computer, otherwise than the file, so no answer of it would count here. */
const otherDesk = (file       , what                 , named        , says        ) => `${file('computer.json')} names the ${what} "${named}", and the desk there ${what === 'desk' ? 'calls itself' : 'counts this computer to the area'} "${says}". Until they are the same, no answer counts here. Whoever set this computer up has to look which of the two is right.`;
const clocksApart = (minutes        ) => `The clock of this computer and that of the desk are ${minutes} minutes apart, and beyond 5 the desk takes nothing from here. Ask in the chat until one of them is set right.`;
/** A field that nobody knows harms nothing, and is mostly a misspelt one. */
const passedOver = (file       , names                   ) => `Warning: ${file('computer.json')} holds ${names.map((name) => JSON.stringify(name)).join(', ')}, which this version does not know and passes over. See whether it is misspelt.`;
const NO_KEY                                                    = {
  'nothing there': (file) => `This computer has no key: there is no ${file}. Make one with: front-desk key`,
  'open to others': (file) => `The key in ${file} can be read by other accounts, so it is not used. When nobody has read it: chmod 600 ${file}`,
  'no key': (file) => `${file} holds no key that this version can use. Move the file away and make a new one with: front-desk key. The desk then has to be told the new one.`,
  'could not ask': (file) => `${file} cannot be opened, so this computer cannot say who it is. Whoever set it up has to give this account the right to read it.`,
};
const keyOf = (key                            , file        ) => typeof key === 'string' ? NO_KEY[key](file) : `The key of this computer, as the desk has to know it: ${key.public}`;
const keyMade = (file        ) => `Made a key in ${file}, for this account alone.`;
const noRoom = (file        ) => `There is no room on the disk for ${file}, so no key was made. Make room and type the same again.`;
const notWritten = (file        ) => `${file} could not be written, so no key was made. See whether this account may write there and type the same again.`;
/** What only whoever carries the letters here can say, by the word it wrote down. */
const NO_LETTERS                                   = {
  'closed-threads': 'the service finds no program t3 on its path, or cannot read ~/.t3/userdata. Whoever set it up has to mend that',
  'not-taken': 'T3 refused a letter. The log of the service says more',
};
/** What stops only the talk with the coordinator. */
const noTalkBy = (file       )                                   => ({
  'other-lead': `the desk names another thread as the one that coordinates the area than "coordinator" in ${file('computer.json')}, or only one of the two names one. Whoever set them up has to make them the same`,
  'closed-talk': 'nobody can read in ~/.t3/userdata what is said there. T3 may be newer than this program',
});
const noLetters = (file       , { trouble, since }                                                  ) => trouble === null ? null
  : Object.hasOwn(noTalkBy(file), trouble) ? `${since === null ? 'No' : `Since ${when(since)} no`} word goes between the page and the thread that coordinates the area: ${noTalkBy(file)[trouble]}.`
  : !Object.hasOwn(NO_LETTERS, trouble) ? null
  : `${since === null ? 'No' : `Since ${when(since)} no`} answer comes into a thread of this computer: ${NO_LETTERS[trouble]}. What was answered: front-desk show <number>`;
/** Nothing in the file names a thread of T3, so a T3 that nobody finds is no fault here. */
const fetches = (file       ) => `No answer comes into a thread of this computer, for ${file('computer.json')} names none of T3 Code. Whoever asks waits for the answer: front-desk wait <number>. If T3 Code is used here, ${NO_LETTERS['closed-threads']}.`;
/** What the command sees by itself of why the letters stay lying. */
const stopped = (file       , { why, since }                                       ) => `${since === null ? '' : `Since ${when(since)} `}${stopping(file, why)}. What was answered: front-desk show <number>`.replace(/^n/, 'N');
const UNKNOWN = { closed: 'cannot be read', damaged: 'holds something that this version cannot read', ahead: 'names a moment that has not come yet' }         ;
const GOES_ON = 'Questions go out all the same.';
/** How it stands with the daily copy, on the computer of the desk alone. `folder`: that of the desk, or null when this computer cannot read where it is. `keeper`: the computer that its settings name for the copy. */
const copy = (file       , folder               , one      , keeper               ) => {
  const looks = keeper === null ? 'Whoever makes it has to look.' : `front-desk status on ${keeper} says why.`;
  if (one.is === 'none' && keeper !== null) return `Nobody has told this desk of a copy, though ${folder}/desk.json names "${keeper}" for it. ${looks} ${GOES_ON}`;
  if (one.is === 'none') return `Nobody has told this desk of a copy, so everything it keeps lies in one folder, ${folder}, and goes with it. How another computer keeps one: docs/a-desk-of-your-own.md, "Copy your desk".`;
  if (one.is === 'unknown') return `Nobody knows whether the copy of this desk holds: ${folder === null ? `${file('beside.json')}, which says where the desk is,` : `${folder}/copied.json`} ${UNKNOWN[one.why]}. ${folder === null ? 'The service of the desk writes it anew when it starts again.' : keeper === null ? 'Whoever makes the copy has to look.' : looks} ${GOES_ON}`;
  const last = one.copied === null ? 'None has held yet.' : `The last one that held was begun ${when(one.copied)}`;
  if (one.is === 'holds') return `The desk has a copy: ${last.replace(/^T/, 't')} and lies at "${one.where}".`;
  const lies = one.copied === null ? `${last} It should lie at "${one.where}".` : `${last}${one.is === 'old' ? ', more than two days ago' : ''}, and should lie at "${one.where}".`;
  return `${one.is === 'old' ? 'The copy of this desk is too old.' : `The copy of this desk failed ${when(one.tried)}.`} ${lies} ${looks} ${GOES_ON}`;
};
return { bothPlaces, placeOf, lacking, agentsShown, agentsNotShown, talksWith, unheard, answers, otherDesk, clocksApart, passedOver, keyOf, keyMade, noRoom, notWritten, noLetters, fetches, stopped, copy };
})();
partsOfThisVersion['src/words/typed/service.ts'] = await (async () => {
const SPELLED = 'https, the name, the port when it is not the usual one, and nothing behind it, such as https://desk.example.com:8443, or http://localhost and its port when the page is for this computer alone';
const WRONG                                   = {
  'no-json': 'it is no JSON',
  'unknown-form': 'has to be 1, for this version reads no other form',
  'unknown-field': 'is a field that this version does not know. See whether it is misspelt',
  missing: 'is missing',
  'no-object': 'has to be an object with its fields in braces',
  'no-list': 'has to be a list in square brackets',
  'no-name': 'has to be a name on one line, in at most 60 characters',
  'no-address': `has to be the address of the page: ${SPELLED}`,
  'no-device-address': 'has to be the address of a device in the network, as the web server writes it: no name, no port, no range, and not the computer of the desk in itself',
  'only-one': 'is one computer too many: a page at http://localhost is for the one computer on which it stands',
  'no-port': 'has to be a port of this computer, from 1 to 65535',
  'other-port': 'has to be the port in "address": at http://localhost the browser comes to the desk itself',
  'no-number': 'has to be the number of the first question of this area, a whole one from 1 on',
  'no-computer-key': 'has to be the key of that computer as "front-desk status" prints it there',
  'no-program': 'has to be the name of a program of this computer, or the whole path to it',
  'no-yes-or-no': 'has to be true or false',
  twice: 'stands there twice',
  'unknown-computer': 'names a computer that is not in "computers"',
  'unknown-area': 'names an area that is not in "areas"',
  'other-area': 'names a computer of another area. An area is coordinated from one of its own',
  'not-one-runs-the-page': 'has to name one person, and no more, with "runs_the_page": true',
};
const wrongWith = (why        ) => WRONG[why] ?? why;
const STOPPED = 'Nothing was started.';
const badDesk = (file        , { why, field, line }         ) => `${file}${line === null ? '' : `, line ${line}`}: ${field === null ? '' : `"${field}" `}${WRONG[why] ?? why}. ${STOPPED}`;
/** A row of numbers that somebody wrote too low. */
const numberTaken = (file        , line        , area        ) => `${file}, line ${line}: the next number of "${area}" was given out in another area, so the desk takes no question there. Write a higher "first" there, above every number given out, and start the desk again. All else goes on.`;
/** A field that an earlier version asked for. */
const passedOver = (file        , line        , name        ) => `${file}, line ${line}: "${name}" is of an earlier version, and this one passes over it. It can go.`;
const portTaken = (port        ) => `Port ${port} of this computer is taken by another program. ${STOPPED}`;
const noDesk = (file        ) => `There is no ${file}, so nobody knows which computers may ask here. ${STOPPED}`;
const closedFile = (file        ) => `${file} is there and cannot be read. ${STOPPED}`;
const otherService = (folder        ) => `Another service has ${folder} open. ${STOPPED}`;
const noHold = (folder        ) => `Nobody can tell whether another service has ${folder} open. ${STOPPED}`;
/** Everything but `secrets/` is copied, so this is what a copy looks like. */
const isCopy = (folder        ) => `${folder} holds questions or people and no key for the calls, so it is a copy, or somebody took secrets/calls.json away. A key that was ended after the copy would count again. ${STOPPED}`;
const noCallKey = (folder        ) => `${folder}/secrets/calls.json cannot be read or written. ${STOPPED}`;
const noBeside = (file        ) => `${file} could not be written, or it belongs to another desk, the one to which this computer brings its questions. So front-desk status here says nothing of this desk's copy.`;
const isOpen = (name        , address        , port        ) => `The desk "${name}" is open at ${address}, on port ${port} of this computer.`;
const noFile = (file        ) => `There is no ${file} with a "server", so this service brings no letters.`;
/** Without a version no copy can say which program has read it back. */
const noVersion = 'The files of this version cannot be read, so this service fetches no copy of the desk.';
const noCopier = (file        ) => `Another service fetches the copies of the desk already, or nobody can tell: ${file} is held.`;
const badFile = (file        , field               ) => `${file} is bad${field === null ? '' : ` at "${field}"`}: no letters are brought. front-desk status says more.`;
const TROUBLE                                   = {
  'no-desk': 'this computer cannot say who it is, or knows no desk. front-desk status says more',
  'no-lock': 'nobody can tell whether another carrier runs here',
  'another-writer': 'another carrier runs here already',
  'no-answer': 'the desk does not answer',
  'no-memory': 'asked.jsonl or brought.jsonl cannot be read or written',
  'closed-threads': 'T3 cannot be reached. This service finds no program t3 on its path, or cannot read ~/.t3/userdata',
  'not-taken': 'T3 refused a letter',
  'closed-talk': 'nobody can read in ~/.t3/userdata what is said in the thread that coordinates the area, so the talk with it rests. T3 may be newer than this program',
  'no-asker': 'a letter came for a question that this computer never asked',
  'no-room': 'the disk of this computer is full',
};
const said = (trouble        ) => TROUBLE[trouble] ?? trouble;
const otherLead = (file        ) => `the desk names another thread as the one that coordinates the area than "coordinator" in ${file}, or only one of the two names one, so the talk with it rests`;
/** `file`: where `computer.json` lies. */
const letters = (file        , trouble               ) => trouble === null ? 'Letters come to the threads of this computer.' : `No letters, or not all: ${trouble === 'other-lead' ? otherLead(file) : said(trouble)}.`;
/** `why`: the word for the damage, with the number of the line where there is one. */
const noTalk = (file        , why        ) => `${file} ${why === 'cannot-read' ? 'cannot be read' : `holds something that nobody can read, in line ${why.split(':')[1] ?? '?'}`}. The desk runs without the talk and without its alarms, and writes nothing into this file. The questions and the answers go on. Mend the file and start the service again.`;
/** How it stands with the disk of the desk, once at each change. */
const ROOM = {
  full: 'The disk of this computer is full. The desk takes no new question and no new answer until 200 MB are free, and the page says so.',
  short: 'Less than 5 GB are free on this computer. The desk takes no new file until there are more, and the page says so. Questions and answers without one still go.',
  closed: 'The folder of the desk cannot be written. The desk takes no new question and no new answer until it can, and the page says so.',
  enough: 'The disk takes everything again.',
}         ;
/** What came of calling a device, one line for each call. It names no device, no address and nothing of what the call was about. */
const CALLED = {
  sent: 'Called a device: its service took the call.',
  open: 'Did not call a device: the page was open there.',
  refused: 'Did not reach a device: its service refused the call. It is called no more until notifications are turned on there again.',
  gone: 'Did not reach a device: its service knows it no more. It is off the list until notifications are turned on there again.',
  silent: 'Did not reach a device: its service gives no answer. It is tried again until it does.',
}         ;
const ended = 'Ended.';
const stay = ({ old }        ) => `The files of this computer stay in ${old}, and all works as before:`;
/** What the service says when it starts of the move of the files of this computer. */
const MOVE = {
  moved: ({ config, data }        ) => `The files of this computer lie in ${config} and ${data} now.`,
  'no note': ({ old, config, data }        ) => `The files of this computer lie in ${config} and ${data} now. Only the note under ${old} is missing, for it could not be written. The next start lays it.`,
  'held by another': (places        ) => `${stay(places)} another service of this computer runs. End it and start this one again, and they move to ${places.whole}.`,
  'could not ask': (places        ) => `${stay(places)} that is a link, or the folder could not get its new name. They need not move.`,
  'folder again': ({ old }        ) => `${old} is a folder again: a program of an older version wrote there. Nothing in it is read. End that program, and move the folder away.`,
}         ;
/** What lies under the old name after the move. */
const movedNote = ({ config, data }        ) => `The files of Front Desk on this computer lie in ${config} and ${data} now. Nothing is written here. Version 0.1.9 finds them there too.\n`;
/** Why the page opens for nobody, or did not for a call. The command says the same as the log of the service. */
const PAGE = {
  'no-list': (file        , areas               ) => `The page opens for nobody: this desk has ${areas ?? 'several'} areas, and ${file} does not say which computers must not see it. Write "no_page_for" with their addresses in the network, or [] when all may. Then start the desk again.`,
  'no-address': () => 'The page did not open: the last call came without the address of its device, so nobody knows whether "no_page_for" names it. The web server in front of the desk has to write that address into X-Forwarded-For.',
}         ;
const opensToo = ({ computer, area, from }                                                  ) => `The page opens on "${computer}" (area "${area}") too: it calls from ${from}, and "no_page_for" does not name that address. Add it, unless ${computer} may see the page.`;
/** A call that the desk was long at, by the name of its door and of what it asked for, and by no text and no address. `does` is null for a name that is none. */
const slow = (door        , does                           , ms        ) => `A call took ${(ms / 1000).toFixed(1)} s: ${door}${does === undefined ? '' : ` ${does ?? 'unknown'}`}.`;
return { copies: partsOfThisVersion['src/words/typed/copies.ts'].logged, bothPlaces: partsOfThisVersion['src/words/typed/computer.ts'].bothPlaces, wrongWith, badDesk, numberTaken, passedOver, portTaken, noDesk, closedFile, otherService, noHold, isCopy, noCallKey, noBeside, isOpen, noFile, noVersion, noCopier, badFile, letters, noTalk, ROOM, CALLED, ended, MOVE, movedNote, PAGE, opensToo, slow };
})();
partsOfThisVersion['src/words/typed/help.ts'] = await (async () => {
/** Every command, in the order in which an agent needs them. */
const COMMANDS                  = [
  ['help', 'this text'],
  ['help agents', 'when to ask a person here, and how, in a few sentences'],
  ['template <kind>', 'the fields of a question, to fill in: decision, consent or steps'],
  ['ask <file | ->', 'asks, and prints the number at once; --project <name> when no lead asks, and --check to try without asking'],
  ['change <number> <file | ->', 'puts another wording in the place of the one that waits'],
  ['withdraw <number>', 'takes a question back: --why "...", and --quotes "..." when the owner settled it in a chat'],
  ['close <number> --cites <number>', 'closes a question that was answered before, at the one that you cite; for the coordinator alone'],
  ['list', 'what waits of your project or thread, and how; --all for every project, --json for a script'],
  ['answers --since <when> --json', 'every answer of this area that came or ended since then, as the desk has it, for another program'],
  ['wait <number>', 'ends when the question is answered or withdrawn, and says what show says; for a session outside T3'],
  ['show <number>', 'a question with the answers to it, held against what was asked; --proof prints the text of the answer alone'],
  ['use <number> --for "..."', 'just before the one act that it orders. A text: --text <file | ->, and --file <path> for each file that goes with it. A choice: --pick <letter>. A consent of another area: --place and --to as well, exactly as it was asked. --words-read once it has printed what stands beside the answer'],
  ['done <number>', 'the act was done, said on the computer that heard YES; --unknown when nobody can tell'],
  ['reply <number> "..."', 'answers them beside their answer and calls them; with --settled when nothing is left to answer, or --waits when they have to answer again. With the mark of words from the page, such as W12, a later answer in that talk, and --file <path>, once for each, sends files with it'],
  ['find <words>', 'older questions with their answers; --before <number> goes on'],
  ['files <number> <folder>', 'brings the files of a question and of its answers'],
  ['say <file | ->', 'puts a text into the conversation; for the coordinator alone'],
  ['alarm <name> --since <when>', 'something is broken, and is no question: the text comes in by itself, its first line is what they read. The same name calls once. --from "..." says who tells it when it is not your thread'],
  ['alarm <name> --over', 'it is no longer broken; it calls nobody'],
  ['release <letter>', 'lets a letter such as 141/2 go out again; only after you have seen in the thread that it is not there'],
  ['status [--json]', 'where the questions of this computer go, and what is wrong when they go nowhere'],
  ['setup --desk <address> --name <name>', 'sets this computer up for the first time: which desk is its own, and its key; it says what comes next. For whoever installs Front Desk'],
  ['setup <folder> --person <name>', 'then, on the computer of the desk, the settings of the desk; --computer <name>=<key>@<area> for each other computer, as that one printed it, --port <port>'],
  ['go-back <copies> <folder>', 'on a new computer, after that of the desk is lost: makes the desk out of the last good copy; --name <name of the computer of the desk>. For whoever installs Front Desk'],
  ['key', 'makes the key of this computer when it has none, and prints what the desk has to know of it'],
  ['hook', 'what the plugin asks when a session, a helper or the end of a turn comes: start, child or end, and then claude, codex or copilot'],
];
const width = Math.max(...COMMANDS.map(([name]) => name.length)) + 2;
const HELP = `front-desk: questions to a person, on their page instead of in the chat.
${COMMANDS.map(([name, does]) => `  front-desk ${name.padEnd(width)}${does}`).join('\n')}
How it ends, for a script:
  0   yes, or done
  1   no
  2   mend what you typed; nothing was sent
  3   there is no desk, it is silent, or it does not know this computer: ask in the chat
  4   nobody knows whether it arrived or was done: type the same again, it never counts twice
  5   this computer is not set up right: ask in the chat, and tell the owner what it says
  70  a fault of this program`;
const notKnown = (name        ) => `There is no "front-desk ${name}". What there is: front-desk help`;
const tooMuch = (name        , word        ) => `"front-desk ${name}" takes no "${word}". Nothing was done. How it is typed: front-desk help`;
const NO_HOOK = 'It is typed as: front-desk hook, then start, child or end, then claude, codex or copilot. The plugin does it; nobody else has to.';
return { HELP, notKnown, tooMuch, NO_HOOK };
})();
partsOfThisVersion['src/words/typed/template.ts'] = await (async () => {
/** The fields of a question as an agent fills them in. Every text says what belongs there. */
const FIRST = {
  text: 'one sentence that ends with a question mark',
  short: 'the matter in at most 45 characters, for the notification',
  context: 'all that is needed to decide, in plain words and in the language of the owner. A part under a heading (## ...) opens at a touch',
}         ;
const LAST = {
  weight: '0: nothing waits for the answer. 1 or 2: something waits. 3: work has stopped',
  stands: 'what waits, in one sentence. Leave it out at weight 0',
  stands_short: 'the same in at most 25 characters, for the notification',
  meanwhile: 'what you do until then. Start now what needs no yes',
  without: 'what happens without an answer',
}         ;
const DETAILS = 'for an expert: tools, limits, numbers, what you turned down and why';
const TEMPLATES = {
  decision: {
    kind: 'decision', ...FIRST,
    options: [
      { choice: 'in a few words', leads: 'what happens then', recommended: 'only at the one you advise: why' },
      { choice: 'two to four in all', leads: 'what happens then', preview: [['Bill', '1 page']] },
    ],
    permanent: 'false when it can be undone, or else why it cannot, in one sentence',
    details: DETAILS, ...LAST,
  },
  consent: {
    kind: 'consent', ...FIRST,
    agree: 'the path of the text, letter for letter as it goes out', to: 'who gets it, by name', place: 'where it goes, and in whose name',
    does: 'what happens after the yes', details: DETAILS, ...LAST,
  },
  steps: {
    kind: 'steps', ...FIRST, text: 'what has to be done, in one sentence',
    steps: [{ text: 'one thing that only they can do' }, { text: 'the next one', open: 'the https address that they open for it' }, { text: 'and one more', copy: 'what they paste there' }],
    does: 'what happens after that', ...LAST,
  },
}         ;
const FILES = '"files" ([{ "path", "says" }]: what you speak of must be here)';
/** What is left out of the template, for it is seldom there. */
const MORE = {
  decision: `Only when it is so: "by" (the hour), "links", ${FILES}.`,
  consent: `Only when it is so: "permanent" (why it cannot be called back), "by" (the hour), "links", ${FILES}. A file with "goes_out": true goes out with the text.`,
  steps: `Only when it is so: "by" (the hour), "links", "details", ${FILES}.`,
}         ;
const ALL = 'Seldom: "project" (when no lead asks) and "for" (who is to answer, when it is not whoever runs the page).';
const KINDS = ['decision', 'consent', 'steps']                                   ;
/** What a field that holds no text means. */
const PLAIN                                   = {
  kind: 'decision, consent or steps',
  options: 'two to four answers, and only at a decision',
  steps: 'one to twenty steps, and only at steps',
  agree: 'the path of the text, and only at a consent',
  permanent: 'false when it can be undone, or else one sentence that says why it cannot. A consent never can, and steps always can',
  project: 'the project that asks. A lead leaves it out',
  for: 'the name of the person who has to answer',
  by: 'the moment after which an answer is of no use, such as 2031-03-10T16:00:00.000Z',
  links: 'whole https addresses that help them, at most 12',
  files: 'at most 24 files',
  'files.path': 'the path of a picture or a file on this computer',
  'files.says': 'one sentence: what they see on it',
  'files.goes_out': 'true when the file goes out with the text of a consent, and only there',
  'options.preview': 'pairs of short texts that show what would change, such as [["Bill", "1 page"]]',
};
/** What belongs in this field, by its place such as options[1].leads. Empty when nobody can say. */
function belongs(at        )         {
  const way = at.replace(/\[\d+\]/g, '').split('.');
  const known = PLAIN[way.join('.')];
  if (known !== undefined) return known;
  for (const kind of KINDS) {
    const found = way.reduce         ((one, name) => { const inner          = Array.isArray(one) ? one[0] : one; return typeof inner === 'object' && inner !== null ? new Map(Object.entries(inner)).get(name) : undefined; }, TEMPLATES[kind]);
    const said          = Array.isArray(found) ? found[0] : found;
    if (typeof said === 'string') return said;
  }
  return '';
}
const templateOf = (kind      ) => `${JSON.stringify(TEMPLATES[kind], null, 2)}\n\n${MORE[kind]}\n${ALL}`;
const noTemplate = 'There are three: front-desk template decision, front-desk template consent and front-desk template steps.';
return { TEMPLATES, KINDS, belongs, templateOf, noTemplate };
})();
partsOfThisVersion['src/shared/both/own.js'] = await (async () => {
/** What a list holds under a name that may have come from outside. A name to which every object answers by itself, such as "constructor", is nothing here. */
const own = (list, name) => list !== null && list !== undefined && Object.hasOwn(list, name) ? list[name] : undefined;
return { own };
})();
partsOfThisVersion['src/doors/hooks.ts'] = await (async () => {
/** The programs that run agents, and the moments at which they ask the plugin. */
const HOSTS = ['claude', 'codex', 'copilot']         ;
const MOMENTS = ['start', 'child', 'end']         ;
const EVENTS = { start: 'SessionStart', child: 'SubagentStart' }         ;
/** What such a program takes as an answer, on one line. Without a text it is empty, which says that all is well. */
function answerTo(host      , moment        , text        )         {
  if (text === '') return '{}';
  if (moment === 'end') return JSON.stringify({ decision: 'block', reason: text });
  return JSON.stringify(host === 'copilot' ? { additionalContext: text } : { hookSpecificOutput: { hookEventName: EVENTS[moment], additionalContext: text } });
}
/** Whether this start comes after the memory of the agent was cut short. Claude Code and Codex say so; Copilot says nothing of it. */
function isAfterCompaction(event        )          {
  try { return (JSON.parse(event)                               )?.source === 'compact'; } catch (error) { if (error instanceof SyntaxError) return false; throw error; }
}
/** What the turn ends with, by what the program that runs the agent says of it. Null: Copilot does not say it. A turn that was sent back once is left alone, and so is an event that nobody can read. */
function lastWords(event        )                                {
  let said         ;
  try { said = JSON.parse(event); } catch { return 'say nothing'; }
  if (typeof said !== 'object' || said === null) return 'say nothing';
  const { stop_hook_active: again, last_assistant_message: last } = said                                                                    ;
  if (again === false) return typeof last === 'string' ? last : null;
  return 'say nothing';
}
return { HOSTS, MOMENTS, answerTo, isAfterCompaction, lastWords };
})();
partsOfThisVersion['src/doors/line.ts'] = await (async () => {
/** What a command takes: so many words that stand by themselves, words of a closed list, names with a value behind them, such names that may come more than once, and names behind which all that is no name belongs to them. */
/** The typed words in their places, or the first one that has none. */
function placed(typed                   , { given = 0, words = [], values = [], many = [], lists = [] }       )                         {
  const line = { given: []            , words: new Set        (), values: new Map                (), many: []            , lists: new Map                  () };
  for (let at = 0; at < typed.length; at += 1) {
    const [word, next] = [typed[at] ?? '', typed[at + 1]];
    if (values.includes(word) && next !== undefined && !line.values.has(word)) { line.values.set(word, next); at += 1; }
    else if (many.includes(word) && next !== undefined) { line.many.push(next); at += 1; }
    else if (lists.includes(word) && next !== undefined && !next.startsWith('--')) {
      const all = line.lists.get(word) ?? [];
      line.lists.set(word, all);
      for (; typed[at + 1] !== undefined && !typed[at + 1]?.startsWith('--'); at += 1) all.push(typed[at + 1] ?? '');
    }
    else if (words.includes(word)) line.words.add(word);
    else if (line.given.length < given && (word === '-' || !word.startsWith('-'))) line.given.push(word);
    else return { odd: word };
  }
  return line;
}
/** `141/2`: the answer 2 to the question 141. `C141`: somebody else closed that question. `W12`: words that a person wrote to the coordinator. `Q141`: the news of a question. */
const markIn = (typed        )              => {
  const [, item, over, talk] = /^(?:([1-9]\d{0,8})\/\d{1,6}|C([1-9]\d{0,8})|([WQ])\d{1,9})$/.exec(typed) ?? [];
  const about = item ?? over;
  return about !== undefined ? { mark: typed, item: Number(about), talk: false, closes: over !== undefined } : talk !== undefined ? { mark: typed, item: null, talk: talk === 'W', closes: false } : null;
};
const numberIn = (typed        )                => /^[1-9]\d{0,8}$/.test(typed) ? Number(typed) : null;
/** A moment as somebody types it, with its zone. Without one nobody knows which hour is meant. */
const momentIn = (typed        )                => /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)$/.test(typed) && !Number.isNaN(Date.parse(typed)) ? new Date(typed).toISOString() : null;
/** An hour as a clock on the wall shows it, such as 8:52, counted from midnight. */
const hourIn = (typed        )                => { const [, hour, minute] = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(typed) ?? []; return hour === undefined ? null : Number(hour) + Number(minute) / 60; };
return { placed, markIn, numberIn, momentIn, hourIn };
})();
partsOfThisVersion['src/words/typed/closing.ts'] = await (async () => {
const { when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
const closed = (item        , cites        ) => `Question ${item} is closed. Whoever asked it gets a letter with the answer to question ${cites}, which is no answer to theirs.`;
/** Until when somebody put it off, or that they wrote and chose nothing. */
const state = (item        , putOff               , wrote         ) => wrote ? `they wrote, and chose nothing: front-desk show ${item}` : putOff === null ? 'waits' : `put off until ${when(putOff)}`;
const noCites = 'It takes the question to close and the one that was answered before: front-desk close 143 --cites 96';
const notCited = 'The question that you cite has no answer here that holds, so nothing was closed: front-desk find looks for one.';
return { closed, state, noCites, notCited };
})();
partsOfThisVersion['src/words/typed/asking.ts'] = await (async () => {
const { UNHEARD_CHANGE: UNHEARD_CHANGE } = partsOfThisVersion['src/words/typed/answers.ts'];
const { state: state } = partsOfThisVersion['src/words/typed/closing.ts'];
const { belongs: belongs } = partsOfThisVersion['src/words/typed/template.ts'];
/** The shapes are those of the command; they stand here again, because sentences know nothing of the program. */
const [CHAT, AGAIN] = ['Ask in the chat.', 'Type exactly the same again: it never counts twice.'];
const [NOT_ASKED, NOTHING] = ['Not asked.', 'Nothing was sent.'];
function wrongAt(one      )         {
  const place = one.at !== '' ? `"${one.at}"` : one.typed ? 'What you handed in' : 'The question';
  switch (one.why) {
    case 'missing': return `${place} is missing.`;
    case 'unknown': return `${place} is no field of such a question. See whether it is misspelt.`;
    case 'kind': return `${place} does not fit.`;
    case 'short': return `${place} is empty.`;
    case 'long': return one.size ? `${place} has ${one.size.is} characters, and ${one.size.most} fit.` : `${place} is too long.`;
    case 'no-file': return `${place}: there is no ${one.path}.`;
    case 'closed-file': return `${place}: ${one.path} cannot be opened.`;
    case 'no-json': return `${place} is not JSON.`;
    case 'no-project': return '"project" is missing, and your thread is not one of a lead, so nobody can tell whose question it is.';
    case 'odd': return `${place} does not belong to a question of this kind.`;
    case 'no-choice': return `${place} names none of the answers, or two of them. Take the letter that front-desk show prints.`;
    case 'two-advised': return `${place}: two are recommended. Advise one.`;
    /** A secret is not said again. */
    case 'secret': return `${place} holds something that looks like a password or a key. Those go neither to the page nor into a chat, only the private way that your program has for them.`;
    case 'unseen': return `${place} holds letters that nobody can see, or that turn the direction of the writing. Type that text anew.`;
    case 'wording': return `${place} ${one.says}`;
  }
}
/** What belongs in the place, where that helps. */
const helps = ({ at, why, typed }      ) => typed !== true && ['missing', 'kind', 'short'].includes(why) && belongs(at) ? ` There belongs: ${belongs(at).replace(/[.]$/, '')}.` : '';
/** All that has to be mended before anything is sent. `nothing` says what did not happen. */
function mended(all                 , nothing         = NOTHING)         {
  const told = all.map((one) => wrongAt(one) + helps(one));
  return told.length === 1 ? `${nothing} ${told[0]}` : `${nothing} ${told.length} things to mend:\n${told.join('\n')}`;
}
/** The rules of the house for words are in no state to be used. Nothing waits for that. */
const badWording = (file       , at               ) => `Warning: ${file('wording.json')} ${at === null ? 'cannot be read' : `does not fit${at === '' ? '' : ` at "${at}"`}`}, so nobody looked whether these words keep to the rules of this computer. Whoever set it up has to mend it.`;
const noThread = 'That goes from a thread of T3 alone, and this is none, or its name could not be read.';
const asked = (item        , isBack         ) => `${item}. Go on with what does not wait for it. ${isBack ? 'The answer comes into this thread.' : `The answer cannot come to you by itself here: front-desk wait ${item}`}`;
const askedAlready = (item        ) => `${item}. You have asked this already, and it still waits.`;
const wouldFit = 'It fits, and the desk takes questions now. Nothing was asked.';
const OVER                                         = { answered: 'it has been answered', withdrawn: 'it was withdrawn', 'settled-in-a-chat': 'it was settled in a chat', 'answered-before': 'the coordinator closed it, because it had been answered at another question' };
const askedBefore = (item        , { why }       ) => `${item}. You asked exactly this before, and ${OVER[why]}: front-desk show ${item}. Nothing new was asked. When it has to be asked once more, say in it what is new.`;
const changed = (item        ) => `Question ${item} has the new wording.`;
const sameWords = 'These are the same words. Nothing changed.';
const withdrawn = (item        ) => `Question ${item} is withdrawn. Nobody can answer it any more.`;
/** `otherwise`: those that do not read as this computer asked them. */
const waiting = (questions                 , project               , otherwise                     ) => questions.length === 0
  ? `No question ${project === null ? '' : `of ${project} `}waits.`
  : questions.map(({ item, project: of, shown: { short }, since, put_off, answered_back }) => `${item}  ${since.slice(0, 16).replace('T', ' ')} UTC  ${otherwise.has(item) ? 'reads otherwise at the desk than it was asked' : `${of}: ${short}`} (${state(item, put_off, answered_back !== null)})`).concat(questions.some(({ item }) => otherwise.has(item)) ? UNHEARD_CHANGE('one that reads otherwise') : []).join('\n');
const taken = (since        ) => `Another run of front-desk has been at exactly this since ${since.slice(0, 19).replace('T', ' ')} UTC, so this one did nothing. What it says counts. When it was cut, type the same again three minutes after that.`;
const notAsSent = (item        ) => `The desk took the question as ${item}, and what it shows under that number is not what was sent from here: another text, another print or another desk. Do not act on any answer to it, and tell the owner. ${CHAT}`;
const noFirstWords = (item        ) => `Question ${item} was asked from here, and this computer did not keep all its words, so it cannot tell whether it is the one that you typed. Nothing new was asked. See front-desk show ${item}. If that is not your question, do not act on any answer to it, and tell the owner in the chat.`;
const notSeen = (item        ) => `The desk took the question as ${item} and then fell silent, so this computer could not write down how it reads there. ${AGAIN}`;
const notKept = (file       , item        ) => `The question stands as ${item}, but this computer could not write that down in ${file('')}, in asked.jsonl and worded.jsonl, so front-desk use would refuse the answer. Make room on the disk and type exactly the same again: it is not asked twice.`;
const unsure = `The desk did not answer, and nobody knows whether this arrived. ${AGAIN} When it stays silent: ${CHAT.toLowerCase()}`;
const unread = `The desk did not answer. ${CHAT}`;
const stranger = (key        ) => `The desk does not know this computer, so it took nothing. Whoever runs the desk has to give it this key: ${key}. ${CHAT}`;
const notRemembered = (file       ) => `This computer could not write down that it sends something, in asked.jsonl and worded.jsonl in ${file('')}, so it sent nothing. Without that nobody could tell after a cut whether it counts twice. See whether there is room on the disk and whether this account may write there. ${CHAT}`;
const otherVersion = `The desk and this program do not understand each other: one of them is of another version. Whether anything was taken, front-desk list may say. ${CHAT}`;
/** What the desk said no with. The code beside it is that of the command. */
const REFUSED = {
  'bad-call': 'The desk does not take this.',
  'other-call': 'The desk took something else under the same name before, which must not happen. Tell the owner.',
  gone: 'There is no open question of that number, or no such answer: it was withdrawn or answered, or it never was. front-desk list shows what waits.',
  answered: 'They have answered it already. The answer is on its way to the thread that asked.',
  changed: 'Somebody changed the question meanwhile. See front-desk show, and type your change again when it still fits.',
  ended: 'That is over: the answer was taken back, or a later one took its place.',
  'no-consent': 'This answer orders nothing that could be used up. Do not act on it as if it did.',
  'other-text': 'They agreed to another text than this one, letter for letter. Do not send it. Ask for this text with a new question.',
  used: 'This consent was used already, and one consent orders one act. Do not act a second time.',
  stopped: 'It was used before, and since then they wanted to stop it. Do not do it.',
  begun: 'Another program on this computer brings this letter now. front-desk release lets it go once somebody has looked into the thread.',
  'not-yours': 'That is not yours to do. Only whoever asked a question may reword it or take it back: the same computer, and the thread that asked or the newest open one with the same title. Tell that thread; when it is gone for good, the coordinator closes the question. Anything else the settings of the desk have to allow for this computer.',
  'no-file': 'The desk still lacks a file that belongs to it.',
  'no-room': `The desk has no room: its disk is full, or the files of this computer are too much together. ${CHAT}`,
  full: `Too many questions of this computer wait already. Withdraw what no longer matters, or ask in the chat.`,
  closed: `The desk takes no new question now. ${CHAT}`,
  'no-disk': `The desk could not write it down, so it did not take it. ${CHAT}`,
  'went-back': 'The desk went back to a copy that held this, and nobody knows what became of it since. Look whether it was done already, then ask anew.',
}         ;
const noNumber = 'It takes the number of a question, such as 141.';
const noText = 'It takes the file with the question, or - when the question comes in by itself. Its fields: front-desk template decision, consent or steps.';
const noReason = 'Say why, for whoever saw the question: front-desk withdraw 141 --why "The label was settled without it". When the owner settled it in a chat, their exact words go in too: --quotes "..."';
const noGiven = (path        ) => `${NOTHING} There is no ${path}, or it cannot be opened.`;
return { mended, badWording, noThread, asked, askedAlready, wouldFit, askedBefore, changed, sameWords, withdrawn, waiting, taken, notAsSent, noFirstWords, notSeen, notKept, unsure, unread, stranger, notRemembered, otherVersion, REFUSED, noNumber, noText, noReason, noGiven, NOT_ASKED, NOTHING };
})();
partsOfThisVersion['src/words/typed/go-back.ts'] = await (async () => {
const { lines: lines, when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
/** What somebody typed: the folder of all copies, that of the new desk, and the name of this computer. */
const NOTHING = 'Nothing is written.';
const noGoBack = `It takes the folder of the copies, the one for the desk, and the name that desk.json has for the computer of the desk: front-desk go-back /srv/copies/front-desk ~/desk --name <name>. ${NOTHING}`;
/** One sentence about these questions, or none when there are none. */
const about = (items                   , [one, more]      , [after, afterMore]       = ['', '']) =>
  items.length > 0 && `${items.length} ${items.length === 1 ? one : more}: ${items.join(', ')}.${items.length === 1 ? after : afterMore}`;
/** The desk stands, and what somebody has to do now. */
function back({ root: _, folder, name }       , { newer, copy, desk, begins, back: taken, closed, unused, alone }                                 )         {
  const steps = [
    `The old ${name} never starts the desk with its disk again: end its service, or empty that disk.`,
    `Start the desk: front-desk-service ${folder}`,
    'Turn on notifications on each device.',
  ];
  const [first] = begins;
  return lines(
    newer !== null && `The newest copy, of ${when(newer)}, is not whole, so this is an earlier one.`,
    `${folder} is the desk "${desk}" as it was ${when(copy)}, and this computer is "${name}". New questions begin at ${begins.length === 1 ? first?.first : begins.map((one) => `${one.first} in "${one.area}"`).join(', ')}.`,
    about(taken, ['answer had not reached its agent, and is taken back', 'answers had not reached their agent, and are taken back']),
    about(closed, ['open question would order an act, and is closed', 'open questions would order an act, and are closed']),
    about(unused, ['answer orders an act and was not used', 'answers order an act and were not used'], [' Nobody can use it now.', ' Nobody can use them now.']),
    about(alone, [`open question came from the old ${name}, and no thread gets its answer`, `open questions came from the old ${name}, and no thread gets their answers`], [' Whoever leads its area withdraws it, and asks anew what is needed.', ' Whoever leads their area withdraws them, and asks anew what is needed.']),
    '\nNext:', ...steps.map((one, at) => `${at + 1}. ${one}`),
  );
}
const NO_COPY                                                     = {
  'no-folder': (root) => `${root} is not there. Is its disk plugged in?`,
  'closed-folder': (root) => `Nobody can read ${root} with this account.`,
  none: (root) => `No copy of a desk lies in ${root}.`,
};
const notWhole = (root        ) => `No copy in ${root} can be read back whole, so no desk is made out of any of them.`;
/** Why nothing was done. */
const NOT_BACK = {
  'no-copy': ({ root }       , { why }                 ) => `${(NO_COPY[why] ?? notWhole)(root)} ${NOTHING}`,
  'newer-version': (_       , { version }                     ) => `The newest copy that is whole was made by Front Desk ${version}, and this one is older. Install that version here first. ${NOTHING}`,
  'no-computer': ({ name }       , { desk, known }                                            ) => `The desk "${desk}" knows no computer "${name}". It knows ${known.join(', ')}. --name takes the one on which the desk ran. ${NOTHING}`,
  clock: (_       , { copy, now }                               ) => `The copy is of ${when(copy)}, and here it is ${when(now)}. Set the clock of this computer first. ${NOTHING}`,
  'too-old': (_       , { copy }                  ) => `The copy is of ${when(copy)}. If that is right, it is too old: the letters to its questions would get numbers that no thread knows. Else set the clock of this computer first. ${NOTHING}`,
  'no-place': ({ folder }       ) => `${folder} cannot be made: the folder above it is not there. ${NOTHING}`,
  filled: ({ folder }       ) => `Something lies in ${folder} already, and it stays. Name a folder that is empty or not there. ${NOTHING}`,
  closed: ({ folder }       ) => `Nobody can read or write ${folder} with this account. ${NOTHING}`,
  'other-desk': ({ file }      ) => `This computer has ${file('computer.json')} already, so it belongs to another desk, or to this one from before. When that is over, move the file and ${file('key')} away and type the same again. ${NOTHING}`,
  'closed-settings': ({ file }      ) => `${file('computer.json')} cannot be read, so nobody knows whether this computer belongs to another desk. ${NOTHING}`,
  'desk-answers': (_       , { address }                     ) => `A desk answers at ${address} now. Two of them would take two answers to one question. End that one first, and see that it never starts again. ${NOTHING}`,
  'key-of-another': ({ file }      , { other }                   ) => `${file('key')} is the key of "${other}" for this desk, and no two computers may have one. Move it away and type the same again: this computer gets a new one. ${NOTHING}`,
  'too-high': (_       , { area, first }                                 ) => `The questions in "${area}" begin at ${first} in desk.json of the copy. After the return they would begin above 1000000000, and no desk starts with that, so none is made out of this copy. ${NOTHING}`,
}         ;
/** It was cut while it wrote. */
const cut = ({ folder }       , { not, what }                               ) => `${
  not === 'no room' ? `There is no room on the disk for ${what}. Make room` : not === 'taken' ? `Something came to lie in ${folder} meanwhile. Take it away` : not === 'no-key' ? `${what} is no key that this account alone can read. Move it away` : `${what} could not be read or written. See whether this account may write there`
} and type the same again: it goes on from here. ${folder} is no desk yet.`;
return { noGoBack, back, NOT_BACK, cut };
})();
partsOfThisVersion['src/words/typed/setup.ts'] = await (async () => {
const [HOW, HERE] = [
  'front-desk setup --desk <address> --name <name of this computer>, with --area <name> when it is not Home, --called <name of the desk> when that is not the first part of the address, and --network <name> when it is not the rest of it',
  'front-desk setup <folder> --person <name> on the computer of the desk, with --port <port> when it is not 4600, and --computer <name>=<key>@<area> for each other computer, as that one printed it, and --no-page-for <address>... or nobody for the computers that must not see the page',
];
/** What was typed makes neither of the two files. */
const noSetup = `It is typed in one of two ways. On each computer: ${HOW}. Then ${HERE}. Nothing was written.`;
const ODD                                   = {
  'server.address': '--desk has to be the address of the page: https, the name, the port when it is not the usual one, and nothing behind it. For a desk that serves this computer alone it is http://localhost:<port>',
  name: '--name has to be the name of this computer, on one line, in at most 60 characters',
  area: '--area has to be the name of the area, on one line, in at most 60 characters',
  desk: '--called has to be the name of the desk, on one line, in at most 120 characters',
  network: 'The network has to be a name of at least two parts in which the address of the page lies, such as example.com for desk.example.com. Browsers make no key for a name of one part. Name it with --network. Only http://localhost:<port> has no other than localhost',
};
const oddSetup = (field        ) => `${ODD[field] ?? `"${field}" cannot be so`}. Nothing was written.`;
/** `why` is the word of the form for the settings of the desk, in its own sentence. */
const oddDesk = (field        , why        ) => `This makes no settings of a desk: "${field}" ${why}. Nothing was written.`;
/** Somebody set this up before, and nobody knows here what else hangs on it. */
const thereAlready = (file        ) => `${file} is there already and says something else, so it was left as it is. To begin anew, move it away and type the same again.`;
const notThere = (file        ) => `${file} could not be read or written, so nobody knows whether anything lies there. See whether this account may write there and type the same again.`;
const noRoom = (file        ) => `There is no room on the disk for ${file}. Make room and type the same again.`;
/** The line in which the desk hears of this computer, as somebody types it on the other one. */
const lineOf = ({ name, key, area }                                    ) => `--computer "${name}=${key}@${area}"`;
const computerAlone = (its     ) => `${its.file} says now: this computer is "${its.name}" in the area "${its.area}", and its questions go to ${its.address}, the desk "${its.desk}", which serves this computer alone.
That is for a computer that one person uses: whoever else has an account on it could show another page there while the desk is off.
Next, on this computer:
  front-desk setup <folder> --person <name>`;
const isAlone = ({ address }                      ) => new URL(address).hostname === 'localhost';
const computerSame = (its     ) => [
  `${its.file} says that already, and nothing was changed.`,
  ...isAlone(its) ? [] : [`For the computer of the desk: ${lineOf(its)}`],
].join('\n');
const computerSet = (its     ) => isAlone(its) ? computerAlone(its) : `${its.file} says now: this computer is "${its.name}" in the area "${its.area}", and its questions go to ${its.address}, the desk "${its.desk}".
Next, the same on every other computer where agents work, that of the desk too. Then, on that of the desk, with one --computer for each other one:
  front-desk setup <folder> --person <name> ${lineOf(its)}
On that of the desk itself leave its own out.`;
const stepsAlone = (folder        , address        ) => `1. Start the desk: front-desk-service ${folder}
   Let it start with the computer and stay on. While it is off, nobody should open that address.
2. Open ${address} in a browser of this computer. No phone and no other computer reaches it.`;
const noArea = (name        ) => `The line of "${name}" names no area. Type it whole, as front-desk setup printed it on that computer: --computer "<name>=<key>@<area>". Nothing was written.`;
const changedLine = (is         ) => `Changed: ${is ? 'yes' : 'no'}`;
const noAddress = (word        ) => `"${word}" is no address of a device. --no-page-for takes the addresses of computers in the network, or the word nobody alone. Nothing was written.`;
const listed = (names                   ) => names.map((one) => `"${one}"`).join(', ').replace(/, ([^,]*)$/, ' and $1');
const areasNow = (all                   , begun                ) => begun.length === 0 ? [] : [`This desk has ${all.length} areas now, ${listed(all)}, and the computers of one learn nothing of the other. ${begun.map(({ name, first }) => `The questions of "${name}" begin at ${first}.`).join(' ')}`];
/** No desk can be written before this computer knows which one it is. */
const firstTheComputer = (file        ) => `The settings of the desk take its address and its name from ${file}, and that lacks one of them, or "area". First: ${HOW}.`;
const deskSet = ({ file, folder, desk, address, port, computers, areas, person }                                                                                                                                                    ) => `${file} says now: the desk "${desk}" at ${address} listens on port ${port} of this computer and takes questions from ${computers.join(', ')}. ${person} runs the page.${areasNow(areas.map(({ name }) => name), areas.slice(1)).map((one) => `\n${one}`).join('')}
Next:
${new URL(address).hostname === 'localhost' ? stepsAlone(folder, address) : `1. Put a web server with a certificate for ${new URL(address).hostname} in front of port ${port}. It has to write the address of the device into X-Forwarded-For, as Caddy does by itself.
2. Start the desk: front-desk-service ${folder}
3. On each other computer: front-desk-service.
4. Let one of them keep a copy of the desk: docs/a-desk-of-your-own.md, "Copy your desk".
A computer that comes later: type this line again with its --computer, and start the desk again.`}`;
const deskSame = (file        ) => `${file} says that already, and nothing was changed.`;
const addresses = (list                   ) => list.length === 0 ? '[]' : list.join(', ');
const DONE = (one        ) => one.is === 'added' ? `"${one.name}" is in it now, in the area "${one.area}".` : one.is === 'key' ? `"${one.name}" has a new key there.` : one.is === 'gone' ? `"${one.name}" is taken out.` : one.is === 'port' ? `The desk listens on port ${one.port} now.` : `"no_page_for" is ${addresses(one.list)} now.`;
function deskChanged({ file, changes, areas, all, unlisted }                                                                                                                          ) {
  const [first] = changes;
  const what = changes.length === 1 && first?.is === 'added' ? [`${file} has "${first.name}" now, in the area "${first.area}". Nothing else in it was changed.`] : [`${file} was changed:`, ...changes.map((one) => `- ${DONE(one)}`), 'Nothing else in it was changed.'];
  return [...what, ...areasNow(all, areas), ...unlisted.length === 0 ? [] : [`The page opens for nobody until "no_page_for" stands there: the addresses of ${listed(unlisted)} in the network, or [] when ${unlisted.length === 1 ? 'it' : 'they'} may see the page.`], 'Start the desk again, for it reads this file only then.'].join('\n');
}
const BY_HAND = 'Only somebody\'s hand changes that.';
function differs(one         )         {
  switch (one.is) {
    case 'key': return `"${one.name}" has another key there.`;
    case 'port': return `It has port ${one.there}, and the line says ${one.typed}.`;
    case 'area': return `"${one.name}" is in the area "${one.there}" there, and the line says "${one.typed}". ${BY_HAND}`;
    case 'person': return `${one.there} runs the page there, and the line names ${one.typed}. ${BY_HAND}`;
    case 'held': return `"${one.name}" stands under "${one.at}" there, so --exactly does not take it out. Take it out of there by hand first.`;
    case 'shut': return `"no_page_for" names ${addresses(one.there)} there, and the line says nobody.`;
  }
}
const WOULD = (one        ) => one.is === 'key' ? `"${one.name}" gets this key` : one.is === 'gone' ? `"${one.name}" goes, for the line does not name it` : one.is === 'port' ? `the port becomes ${one.port}` : one.is === 'shut' ? `"no_page_for" becomes ${addresses(one.list)}` : `"${one.name}" comes in`;
const deskDiffers = ({ file, list, would }                                                                             ) => [
  `${file} says something else, and nothing was changed:`, ...list.map((one) => `- ${differs(one)}`),
  ...would === null ? [] : [`With --exactly the file says what this line says: ${would.map(WOULD).join(', and ')}.`],
].join('\n');
const needsCopies = ({ keeper, area: { name, first } }                               ) => `"${keeper}" keeps the copies of this desk and would read "${name}" too. When it may, write { "name": ${JSON.stringify(name)}, "first": ${first} } into "areas" and type the same again.`;
const needsPerson = ({ person, area }                                  ) => `${person} would not see the questions of "${area}". Write it into "areas" of ${person} and type the same again.`;
const liesElsewhere = ({ folder, other }                                   ) => `The desk of this computer lies in ${other} already, so no second one was written. To bring it here, end its service, type mv ${other} ${folder}, name ${folder} in the start of the service, and start it.`;
return { noSetup, oddSetup, oddDesk, thereAlready, notThere, noRoom, computerSame, computerSet, noArea, changedLine, noAddress, firstTheComputer, deskSet, deskSame, deskChanged, deskDiffers, needsCopies, needsPerson, liesElsewhere };
})();
partsOfThisVersion['src/words/typed/went-back.ts'] = await (async () => {
const { lines: lines, when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
/** More of them than this nobody reads in one letter. */
const MOST = 100;
const lostOne = (one      ) => one.kind === 'question' ? `${one.item}, a question` : `${one.mark}, an answer${one.used === null ? '' : `, used here for "${one.used}"`}`;
const allOf = (lost                 ) => lines(...lost.slice(0, MOST).map(lostOne), lost.length > MOST && `and ${lost.length - MOST} more`);
const wentBack = ({ at, copy }      ) => `At ${when(at)} the desk went back to its copy of ${when(copy)}. It has lost what`;
const FIRST = 'Before you do what cannot be undone, look whether it was done already, then ask anew.';
/** What a thread hears once after a return. By its first line it is found there again. */
const lostIn = (opening        , next        , back      , lost                 ) => lines(
  `${opening} ${next} ${wentBack(back)} this thread had since:`, allOf(lost),
  `The answers still stand in this thread. ${FIRST} front-desk list shows what waits: take back what you need no more.`,
);
/** The same for what was asked outside every thread, below what waits. */
const lostOutside = ({ lost, ...back }                                  ) => lines(
  `${wentBack(back)} this computer asked, heard and used outside every thread since:`, allOf(lost), `${FIRST} This is said once.`,
);
const oldDesk = ({ at }                  ) => `The desk that answers now is older than the one that went back at ${when(at)}. Nothing it says counts here. Most likely the old computer runs again: end the desk there. Whoever wants that one after all goes back to a copy of it.`;
const closedReturn = (file       ) => `Nobody can tell whether the desk that answers is the right one: ${file('went-back.json')} cannot be read or written, and nothing counts here before that. Whoever set this computer up has to give this account the right to read and write there, or make room.`;
return { lostIn, lostOutside, oldDesk, closedReturn };
})();
partsOfThisVersion['src/doors/command.ts'] = await (async () => {
const { } = partsOfThisVersion['src/apps/command.ts'];
const { AGENTS: AGENTS, AGENTS_YES_EVERYWHERE: AGENTS_YES_EVERYWHERE, CHILD: CHILD, openMarks: openMarks, SILENT: SILENT, stillWaits: stillWaits, TO_THE_PAGE: TO_THE_PAGE } = partsOfThisVersion['src/words/typed/agents.ts'];
const answers = partsOfThisVersion['src/words/typed/answers.ts'];
const asks = partsOfThisVersion['src/words/typed/asking.ts'];
const closes = partsOfThisVersion['src/words/typed/closing.ts'];
const says = partsOfThisVersion['src/words/typed/computer.ts'];
const { copies: copies } = partsOfThisVersion['src/words/typed/copies.ts'];
const goes = partsOfThisVersion['src/words/typed/go-back.ts'];
const setup = partsOfThisVersion['src/words/typed/setup.ts'];
const { opensToo: opensToo, PAGE: PAGE, wrongWith: wrongWith } = partsOfThisVersion['src/words/typed/service.ts'];
const back = partsOfThisVersion['src/words/typed/went-back.ts'];
const { HELP: HELP, NO_HOOK: NO_HOOK, notKnown: notKnown, tooMuch: tooMuch } = partsOfThisVersion['src/words/typed/help.ts'];
const { KINDS: KINDS, noTemplate: noTemplate, templateOf: templateOf } = partsOfThisVersion['src/words/typed/template.ts'];
const { own: own } = partsOfThisVersion['src/shared/both/own.js'];
const { answerTo: answerTo, HOSTS: HOSTS, isAfterCompaction: isAfterCompaction, lastWords: lastWords, MOMENTS: MOMENTS } = partsOfThisVersion['src/doors/hooks.ts'];
const { hourIn: hourIn, markIn: markIn, momentIn: momentIn, numberIn: numberIn, placed: placed } = partsOfThisVersion['src/doors/line.ts'];
/**
 * How it ended, for a script. Only `yes` is a yes. What nobody foresaw ends with 70, set by the program.
 * `mend`: nothing was sent, and whoever typed can mend it. `chat`: there is no desk, it is silent or it does not know this computer, so ask in the chat.
 * `unsure`: nobody knows whether it arrived. `broken`: this computer is not set up right, so ask in the chat and tell whoever set it up.
 */
const ENDS = { yes: 0, no: 1, mend: 2, chat: 3, unsure: 4, broken: 5 }         ;
/** What comes in beside the typed words: what another program hands in, and a file by its path, null when it cannot be had. */
/** The line of a computer as `front-desk setup` prints it there: its name, its key and its area. A name and an area may hold any mark, and a key none of these two. */
function computerIn(typed        )                                                     {
  const [, name, key, area] = /^(.*)=(B[\w-]{86})(?:@(.*))?$/.exec(typed) ?? [];
  const at = typed.lastIndexOf('=');
  return name === undefined || key === undefined ? { name: typed.slice(0, Math.max(0, at)), key: typed.slice(at + 1), area: null } : { name, key, area: area ?? null };
}
/** The clocks may be so far apart before the desk takes nothing more. */
const APART_MOST = 5;
const lines = (...some                                    ) => some.filter((one) => one).join('\n');
const yes = (text        )        => ({ code: ENDS.yes, says: text });
const wrong = (text        )        => ({ code: ENDS.mend, says: text });
/** Whether questions can leave this computer. */
function endOf({ where, key, desk }        )         {
  if (where.is === 'no-file' || where.is === 'no-server') return ENDS.chat;
  if (where.is !== 'desk' || key === null || typeof key === 'string') return ENDS.broken;
  if (desk?.answers === true && desk.apart > APART_MOST) return ENDS.broken;
  return desk?.answers === true ? ENDS.yes : ENDS.chat;
}
/** What `status` says, for a program. It holds nothing that the sentences do not say on the same computer. */
function asJson({ names, look: { where, key, desk, said, stops, beside, keeps }, bad, since, apart, trouble, isFetched, isHeard }      )         {
  const computer = where.is === 'desk' ? where.computer : null;
  const value = isHeard && said?.ok ? said.value : null;
  const refused = said && !said.ok ? said.not.is === 'refused' ? said.not.refused.refused : said.not.is : null;
  const age = (at               ) => at === null ? null : since(at);
  const copy = beside?.copy;
  const dated = copy && (copy.is === 'failed' || copy.is === 'old' || copy.is === 'holds') ? copy : null;
  return JSON.stringify({
    form: 1,
    computer: {
      file: names.file('computer.json'), state: where.is === 'closed-file' && names.both ? 'both-places' : where.is,
      places: where.is === 'closed-file' ? names.both : null, wrong: where.is === 'bad-file' ? where.bad : null,
      name: computer?.name ?? null, server: computer ? computer.server.address : null, coordinator: computer?.coordinator ?? null,
      lacks: computer ? (['desk', 'area', 'lasting']         ).filter((one) => computer[one] === null) : [],
      passed_over: where.is === 'desk' || where.is === 'no-server' ? where.passedOver : [],
    },
    key: computer === null || key === null ? null : typeof key === 'string' ? { public: null, problem: key, file: names.led(computer.server.keyFile) } : { public: key.public, problem: null, file: null },
    desk: desk === null ? null : {
      answers: desk.answers, why: desk.answers ? null : desk.why, clocks_apart_minutes: desk.answers ? desk.apart : null,
      knows_this_computer: said?.ok ? true : refused === 'stranger' ? false : null, takes_questions: said?.ok ? said.value.open : null,
    },
    problem: refused, other_names: apart, bad_wording: bad,
    page: value?.page === undefined && value?.opens_on === undefined ? null : { opens_for_nobody: value.page ?? null, not_listed: value.opens_on ?? [] },
    letters: { stopped: stops, trouble: trouble?.word ?? null, since: trouble?.since ?? null, fetched_by_hand: isFetched },
    copy: beside && copy ? {
      folder: beside.folder, keeper: beside.keeper, state: copy.is, why: copy.is === 'unknown' ? copy.why : null,
      tried: dated?.tried ?? null, copied: dated?.copied ?? null, age_minutes: age(dated?.copied ?? null), where: dated?.where ?? null,
    } : null,
    kept_copies: keeps && { folder: keeps.folder, count: keeps.count, last: keeps.held, age_minutes: age(keeps.held), why: keeps.why, tried: keeps.tried, missing: keeps.lacks.length + keeps.more },
  });
}
/** Settings at both places read as a file that cannot be opened, and the right of nobody would mend that. */
const placeIs = (names       , where                                    ) => where.is === 'closed-file' && names.both ? says.bothPlaces(names.both) : says.placeOf(names.file, where);
const told = (names       , { where, key }                               ) => lines(
  placeIs(names, where),
  where.is === 'desk' && key !== null && says.keyOf(key, names.led(where.computer.server.keyFile)),
);
const warnings = ({ file }       , { where }                       ) => lines(
  where.is === 'desk' && says.lacking(file, where.computer),
  where.is === 'desk' && where.computer.coordinator !== null && says.talksWith(where.computer.coordinator),
  (where.is === 'desk' || where.is === 'no-server') && where.passedOver.length > 0 && says.passedOver(file, where.passedOver),
);
const deskSays = ({ file }       , { where, desk }        ) => where.is !== 'desk' || desk === null ? null : !desk.answers ? says.unheard(file, where.computer.server.address, desk.why) : desk.apart > APART_MOST ? says.clocksApart(desk.apart) : says.answers;
/** Only what is in the way, for a call that did not go out. */
const inTheWay = (names       , look        ) => look.where.is !== 'desk' ? placeIs(names, look.where) : look.key === null || typeof look.key === 'string' ? told(names, look) : deskSays(names, look) ?? '';
/** What the desk said no with, as an end for a script. Whatever only the chat can help with ends as a silent desk does. */
const REFUSED_WITH                                                     = { 'bad-call': ENDS.mend, 'no-room': ENDS.chat, full: ENDS.chat, closed: ENDS.chat, 'no-disk': ENDS.chat, 'other-call': ENDS.broken, 'no-file': ENDS.unsure };
const ENDS_USED                                      = { used: ENDS.yes, needless: ENDS.yes, cut: ENDS.unsure };
/** Answers one typed line. */
function typed(command         , beside        )                                               {
  /** How the files of this computer are named, looked up for each typed line. */
  let names       ;
  /** A call that changes something may have been taken, though nobody heard it. */
  async function refusal(not     , does                     , nothing = asks.NOTHING)                 {
    switch (not.is) {
      case 'mend': return wrong(asks.mended(not.mends, nothing));
      case 'taken': return { code: ENDS.no, says: asks.taken(not.taken.since) };
      case 'not-as-sent': return { code: ENDS.broken, says: asks.notAsSent(not.item) };
      case 'reads-otherwise': return { code: ENDS.broken, says: answers.otherwise(String(not.item)) };
      case 'no-first-words': return { code: ENDS.broken, says: asks.noFirstWords(not.item) };
      case 'not-seen': return { code: ENDS.unsure, says: asks.notSeen(not.item) };
      case 'not-kept': return { code: ENDS.broken, says: asks.notKept(names.file, not.item) };
      case 'child': return { code: ENDS.no, says: CHILD };
      case 'unknown-thread': return { code: ENDS.no, says: asks.noThread };
      case 'not-reached': return { code: endOf(not.look), says: inTheWay(names, not.look) };
      case 'unknown': return does === 'changes' ? { code: ENDS.unsure, says: asks.unsure } : { code: ENDS.chat, says: asks.unread };
      case 'stranger': { const { key } = await command.status(); return { code: ENDS.chat, says: asks.stranger(key === null || typeof key === 'string' ? '' : key.public) }; }
      case 'not-noted': return { code: ENDS.broken, says: answers.notNoted(names.file) };
      case 'not-remembered': return { code: ENDS.broken, says: asks.notRemembered(names.file) };
      case 'old-desk': return { code: ENDS.broken, says: back.oldDesk(not.went) };
      case 'closed-return': return { code: ENDS.broken, says: back.closedReturn(names.file) };
      case 'other-version': return { code: ENDS.broken, says: asks.otherVersion };
      case 'no-settled': return { code: ENDS.broken, says: answers.deskBeforeSettled };
      case 'refused': {
        const { refused, at, why } = not.refused;
        if (refused === 'gone' && at === 'cites') return { code: ENDS.no, says: closes.notCited };
        const place = refused === 'bad-call' && at !== null ? asks.mended([{ at: at.replace(/^question\./, ''), why: why ?? 'kind' }], nothing) : null;
        return { code: REFUSED_WITH[refused] ?? ENDS.no, says: place ?? asks.REFUSED[refused] };
      }
    }
  }
  const answer = async    (came         , how                      , does                      = 'changes', nothing = asks.NOTHING)                 => came.ok ? yes(how(came.value)) : refusal(came.not, does, nothing);
  /** What a refusal means of this alone, in words of its own, or null. */
  const noInWords = (came               , table                                  )               => { const says = !came.ok && came.not.is === 'refused' ? own(table, came.not.refused.refused) : undefined; return says === undefined ? null : { code: ENDS.no, says }; };
  const answerAlarm = async    (came         , how                      )                 => noInWords(came, answers.NOT_ALARMED) ?? answer(came, how);
  const itemIn = ({ given: [first = ''] }      ) => numberIn(first);
  /** The question, or one answer to it by its mark. */
  function placeIn({ given: [first = ''] }      )                                               {
    const [item, one] = [numberIn(first), markIn(first)];
    return item !== null ? { item, mark: null } : one && one.item !== null ? { item: one.item, mark: one.closes ? null : one.mark } : null;
  }
  /** `use` never takes words to the coordinator, whoever signed them. */
  async function showsWords(mark        , isProof         )                 {
    const [came, where] = [await command.words(mark), await command.where()];
    return noInWords(came, { gone: answers.noWordsHere(mark) }) ?? (came.ok ? { code: ENDS.no, says: isProof ? JSON.stringify(came.value.proof) : answers.talk(names.file, came.value, where.is === 'desk' && where.computer.yesEverywhere) } : refusal(came.not, 'reads'));
  }
  const withText = (file                    , does                                         )                 => file === undefined ? does(null) : textFrom(file, does);
  /** The text that somebody hands in, from a file or by itself. */
  async function textFrom(file                    , does                                  , none = asks.noText)                 {
    if (file === undefined) return wrong(none);
    const text = file === '-' ? await beside.heard() : await beside.file(file);
    return text === null ? wrong(asks.noGiven(file)) : does(text);
  }
  const tells = async (came             )                 => came.ok ? { code: came.value.isYes ? ENDS.yes : ENDS.no, says: answers.shown(names.file, came.value) } : refusal(came.not, 'reads');
  /** False: there was nothing that it could be done to. */
  const orNo = async (came               , did        , nothing        )                 => came.ok ? { code: came.value ? ENDS.yes : ENDS.no, says: came.value ? did : nothing } : refusal(came.not, 'changes');
  /** What an agent hears at the start of a session. A child asks another agent, so nobody looks at the desk for it. Without a desk there is nothing to say. */
  async function forAgents(isChild         )                 {
    const where = await command.where();
    if (where.is === 'no-file' || where.is === 'no-server') return yes('');
    if (isChild) return yes(CHILD);
    if (where.is === 'desk') return yes(await command.isSilent() ? SILENT : where.computer.yesEverywhere ? AGENTS_YES_EVERYWHERE : AGENTS);
    return { code: ENDS.broken, says: placeIs(names, where) };
  }
  async function atTheEnd(last                              )                  {
    if (last === 'say nothing') return '';
    const words = await command.remindsOfWords();
    return lines(words.length > 0 && stillWaits(words), await command.asksInTheWrongPlace(last) && TO_THE_PAGE);
  }
  async function atTheStart(event        )                  {
    const [{ says: text }, where] = [await forAgents(command.isChild), await command.where()];
    const marks = !command.isChild && where.is === 'desk' && isAfterCompaction(event) ? await command.openWords() : [];
    return lines(text, marks.length > 0 && openMarks(marks));
  }
  async function setsComputer(wanted                                 )                 {
    const file = names.file('computer.json');
    const came = await command.setUp(wanted);
    if (came.is === 'odd') return wrong(setup.oddSetup(came.field));
    if (came.is !== 'set') return { code: came.is === 'there already' ? ENDS.no : ENDS.broken, says: came.is === 'there already' ? setup.thereAlready(file) : came.is === 'no room' ? setup.noRoom(file) : setup.notThere(file) };
    const { made, key, where } = await command.makeKey();
    const changed = !came.already || made === 'written';
    if (where.is !== 'desk' || key === null) return { code: ENDS.broken, says: placeIs(names, where), changed };
    const { name, area, desk, server } = where.computer;
    const at = names.led(server.keyFile);
    if (typeof key === 'string') return { code: ENDS.broken, says: made === 'no room' ? says.noRoom(at) : made === 'could not ask' ? says.notWritten(at) : says.keyOf(key, at), changed };
    const its = { file, name: name ?? '', area: area ?? '', desk: desk ?? '', address: server.address, key: key.public };
    return { ...yes(lines(made === 'written' && says.keyMade(at), came.already ? setup.computerSame(its) : setup.computerSet(its))), changed };
  }
  async function setsDesk(folder        , typed                                     )                 {
    const came = await command.setUpDesk(folder, typed);
    switch (came.is) {
      case 'set': return { ...yes(setup.deskSet({ ...came, folder, person: typed.person })), changed: true };
      case 'odd': return wrong(setup.oddDesk(came.bad.field ?? '', wrongWith(came.bad.why)));
      case 'no-area': return wrong(setup.noArea(came.name));
      case 'no-address': return wrong(setup.noAddress(came.word));
      case 'same': return yes(setup.deskSame(came.file));
      case 'changed': return { ...yes(setup.deskChanged(came)), changed: true };
      case 'differs': return { code: ENDS.no, says: setup.deskDiffers(came) };
      case 'needs-copies': return { code: ENDS.no, says: setup.needsCopies(came) };
      case 'needs-person': return { code: ENDS.no, says: setup.needsPerson(came) };
      case 'lies-elsewhere': return { code: ENDS.no, says: setup.liesElsewhere(came) };
      case 'no-computer': return { code: ENDS.broken, says: setup.firstTheComputer(names.file('computer.json')) };
      case 'no-key': return { code: ENDS.broken, says: says.keyOf(came.key, names.led(came.file)) };
      case 'there already': return { code: ENDS.no, says: setup.thereAlready(came.file) };
      case 'no room': return { code: ENDS.broken, says: setup.noRoom(came.file) };
      case 'could not ask': return { code: ENDS.broken, says: setup.notThere(came.file) };
    }
  }
  const DOES                                                                                                                                                                                                                                                              = {
    help: { words: ['agents', '--child'], async does({ words }) { return words.has('agents') ? forAgents(command.isChild || words.has('--child')) : yes(HELP); } },
    template: { words: KINDS, async does({ words }) { const kind = KINDS.find((one) => words.has(one)); return kind && words.size === 1 ? yes(templateOf(kind)) : wrong(noTemplate); } },
    ask: { sends: true, given: 1, words: ['--check'], values: ['--project'], async does({ given: [file], words, values }) {
      return textFrom(file, async (text) => answer(await command.ask(text, { project: values.get('--project') ?? null, tries: words.has('--check') }), ({ item, isBack, isOld, ended }) =>
        item === null ? asks.wouldFit : ended ? asks.askedBefore(item, ended) : isOld ? asks.askedAlready(item) : asks.asked(item, isBack), 'changes', asks.NOT_ASKED));
    } },
    change: { sends: true, given: 2, async does(line) {
      const item = itemIn(line);
      return item === null ? wrong(asks.noNumber) : textFrom(line.given[1], async (text) => { const came = await command.change(item, text); return came.ok && came.value.isSame ? { code: ENDS.no, says: asks.sameWords } : answer(came, () => asks.changed(item)); });
    } },
    withdraw: { sends: true, given: 1, values: ['--why', '--quotes'], async does(line) {
      const [item, why] = [itemIn(line), line.values.get('--why')];
      if (item === null) return wrong(asks.noNumber);
      return why === undefined ? wrong(asks.noReason) : answer(await command.withdraw(item, why, line.values.get('--quotes') ?? null), () => asks.withdrawn(item));
    } },
    close: { sends: true, given: 1, values: ['--cites'], async does(line) {
      const [item, cites] = [itemIn(line), numberIn(line.values.get('--cites') ?? '')];
      return item === null || cites === null ? wrong(closes.noCites) : answer(await command.close(item, cites), () => closes.closed(item, cites));
    } },
    /** For a script it prints what the desk says, each question in the form `list` of the wire, and all of them at once. */
    list: { words: ['--all', '--json'], async does({ words }) { return answer(await command.list(words.has('--all'), { tells: !words.has('--json') }), ({ questions, project, otherwise, lost }) => words.has('--json') ? JSON.stringify({ form: 1, ok: true, more: false, questions }) : lines(asks.waiting(questions, project, otherwise), lost && back.lostOutside(lost)), 'reads'); } },
    /** For a script alone: each answer in the form `HEARD` of the wire with what this computer says of it, and the keys. */
    answers: { words: ['--json'], values: ['--since'], async does({ words, values }) {
      const since = momentIn(values.get('--since') ?? '');
      if (since === null || !words.has('--json')) return wrong(answers.noAnswers);
      const came = await command.answers(since);
      return noInWords(came, answers.NO_ANSWERS) ?? answer(came, (all) => JSON.stringify({ form: 1, ...all, more: false }), 'reads');
    } },
    /** The waiting begins in the step in which the line is read, so nothing is looked up ahead of it. */
    wait: { given: 1, namesLater: true, async does(line) {
      const item = itemIn(line);
      const [looked, came] = await Promise.all([command.names(), item === null ? null : command.wait(item)]);
      names = looked;
      return came === null ? wrong(asks.noNumber) : tells(came);
    } },
    show: { given: 1, words: ['--proof'], async does(line) {
      const [place, letter] = [placeIn(line), markIn(line.given[0] ?? '')];
      if (letter?.talk) return showsWords(letter.mark, line.words.has('--proof'));
      if (letter && letter.item === null) return { code: ENDS.no, says: answers.news(letter.mark) };
      if (place === null) return wrong(answers.noMark);
      const there = await command.show(place.item);
      if (!there.ok) return refusal(there.not, 'reads');
      const one = place.mark === null ? there.value.holds : there.value.answers.find(({ mark }) => mark === place.mark) ?? null;
      if (one === null && (place.mark !== null || line.words.has('--proof'))) return { code: ENDS.no, says: answers.elsewhere(place.item, place.mark ?? '') };
      if (line.words.has('--proof') && one) return { code: one.why === null && one.wentBack === null ? ENDS.yes : ENDS.no, says: JSON.stringify(one.proof) };
      const { code, says: text } = await tells(there);
      return { code: one === there.value.holds ? code : ENDS.no, says: text };
    } },
    use: { given: 1, words: ['--words-read'], values: ['--for', '--text', '--pick', '--place', '--to'], many: ['--file'], async does(line) {
      const letter = markIn(line.given[0] ?? '');
      if (letter?.talk) {
        const where = await command.where();
        return { code: ENDS.no, says: answers.noUseOfWords(letter.mark, where.is === 'desk' && where.computer.yesEverywhere) };
      }
      const [place, where = null, to = null, file] = [placeIn(line), line.values.get('--place'), line.values.get('--to'), line.values.get('--text')];
      /** Whoever says where it goes and to whom has said what is done with it. */
      const what = line.values.get('--for') ?? (to === null ? undefined : where ?? undefined);
      if (place === null) return wrong(answers.noMark);
      if (what === undefined) return wrong(answers.noWhat);
      return withText(file, async (text) => {
        const came = await command.use(place.item, { mark: place.mark, what, pick: line.values.get('--pick') ?? null, text, place: where, to, files: line.many, wordsRead: line.words.has('--words-read') });
        return noInWords(came, { gone: answers.notHere(place.item) }) ?? (came.ok ? { code: ENDS_USED[came.value.is] ?? ENDS.no, says: answers.used(names.file, came.value, file === '-' ? undefined : file) } : came.not.is === 'unknown' ? { code: ENDS.unsure, says: answers.unheard } : refusal(came.not, 'changes'));
      });
    } },
    done: { given: 1, words: ['--unknown'], async does(line) {
      const [place, known] = [placeIn(line), !line.words.has('--unknown')];
      if (place === null) return wrong(answers.noMark);
      const came = await command.done(place.item, { mark: place.mark, known });
      return noInWords(came, answers.NOT_DONE) ?? orNo(came, answers.done(known), answers.nothingUsed);
    } },
    reply: { sends: true, given: 2, many: ['--file'], words: ['--settled', '--waits'], async does(line) {
      const [place, words, letter] = [placeIn(line), line.given[1], markIn(line.given[0] ?? '')];
      const [settled, waits] = [line.words.has('--settled'), line.words.has('--waits')];
      if (letter?.talk && words !== undefined) {
        if (settled || waits) return wrong(answers.wordsTakeNeither);
        if ((await command.where()).is === 'desk' && !await command.isShown()) return { code: ENDS.no, says: answers.talkOff };
        const came = await command.replyToWords(letter.mark, words === '-' ? await beside.heard() : words, line.many);
        return noInWords(came, answers.NOT_REPLIED(letter.mark)) ?? answer(came, () => answers.repliedToWords(letter.mark));
      }
      if (place === null || words === undefined) return wrong(answers.noReply);
      if (line.many.length > 0) return wrong(answers.filesToWordsOnly);
      if (settled === waits) return wrong(answers.sayWhether);
      const came = await command.reply(place.item, { mark: place.mark, words: words === '-' ? await beside.heard() : words, settled });
      if (came.ok) return came.value === null ? { code: ENDS.no, says: answers.nothingToReply } : yes(answers.replied(place.item, came.value.mark, came.value.stood));
      return noInWords(came, settled ? answers.NOT_SETTLED : {}) ?? answer(came, () => '');
    } },
    find: { given: 20, values: ['--before'], async does({ given, values }) {
      const [typedBefore, before] = [values.get('--before'), numberIn(values.get('--before') ?? '')];
      if (given.length === 0 || (typedBefore !== undefined && before === null)) return wrong(answers.noWords);
      return answer(await command.find(given.join(' '), before), ({ found, more }) => answers.found(found, more), 'reads');
    } },
    files: { given: 2, async does(line) {
      const [letter, folder] = [markIn(line.given[0] ?? ''), line.given[1]];
      const item = letter?.talk ? letter.mark : itemIn(line);
      if (item === null || folder === undefined) return wrong(answers.noFolder);
      const came = await command.files(item, folder.replace(/(.)[\\/]+$/, '$1'));
      return noInWords(came, typeof item === 'string' ? { gone: answers.noWordsHere(item) } : {}) ?? (came.ok ? { code: came.value.lost.length > 0 ? ENDS.no : ENDS.yes, says: answers.files(came.value) } : refusal(came.not, 'reads'));
    } },
    say: { sends: true, given: 1, does: ({ given: [file] }) => textFrom(file, async (text) => answer(await command.say(text), () => answers.said), answers.noSay) },
    alarm: { sends: true, given: 1, words: ['--over', '--night'], values: ['--since', '--from'], async does({ given: [name = ''], words, values }) {
      if (!/^[\w.-]{1,64}$/.test(name)) return wrong(answers.noAlarmName);
      if (words.has('--over')) return words.size + values.size > 1 ? wrong(answers.overAlone) : answerAlarm(await command.over(name), answers.over);
      const [typedSince = '', hour] = [values.get('--since'), hourIn(values.get('--since') ?? '')];
      const since = hour === null ? momentIn(typedSince) : command.lastAt(hour);
      if (since === null) return wrong(answers.noSince);
      const text = (await beside.heard()).trim();
      return text === '' ? wrong(answers.noAlarm) : answerAlarm(await command.alarm({ name, from: values.get('--from') ?? null, since, text, night: words.has('--night') }), (calls) => answers.ALARMED[calls](name));
    } },
    release: { given: 1, async does({ given: [first = ''] }) {
      const letter = markIn(first);
      return letter === null ? wrong(answers.noLetter) : answer(await command.release(letter.mark), () => answers.released(letter.mark));
    } },
    status: { sends: true, words: ['--json'], async does({ words }) {
      const look = await command.status();
      const { said, letters, isWithoutThreads, stops, beside, keeps, wentBack, ...status } = look;
      const own = lines(...stops.map((one) => says.stopped(names.file, one)), ...beside === null ? [] : [says.copy(names.file, beside.folder, beside.copy, beside.keeper)], keeps && copies({ ...keeps, file: names.file }));
      const isCopied = (beside === null || beside.copy.is === 'holds' || (beside.copy.is === 'none' && beside.keeper === null)) && (keeps === null || (keeps.why === null && keeps.lacks.length === 0));
      const bad = words.has('--json') ? await command.badWording() : null;
      const agents = status.where.is !== 'desk' || words.has('--json') ? null : status.where.computer.talks ? await command.shownHere() : 'shut';
      const shownAgents = agents === null ? null : agents === 'shut' ? says.agentsNotShown(names.file('computer.json')) : says.agentsShown(agents.open, agents.read === null ? null : command.hourOf(agents.read));
      const ends = async (reply       , more                                                           )                 =>
        words.has('--json') ? { code: reply.code, says: asJson({ names, look, bad, since: command.minutesSince, ...more }) } : reply;
      const unheard = { apart: [], trouble: null, isFetched: false, isHeard: false };
      if (said && !said.ok) { const { code, says: why } = await refusal(said.not, 'reads'); return ends({ code, says: lines(told(names, status), why, warnings(names, status), shownAgents, own) }, unheard); }
      const here = status.where.is === 'desk' ? status.where.computer : null;
      const apart = (['desk', 'area']         ).flatMap((what) => { const [named, there] = [here?.[what] ?? null, said?.value[what]]; return named !== null && there !== undefined && there !== named ? [{ what, here: named, there }] : []; });
      if (apart.length > 0) return ends({ code: ENDS.broken, says: lines(told(names, status), ...apart.map((one) => says.otherDesk(names.file, one.what, one.here, one.there)), warnings(names, status), shownAgents, own) }, { ...unheard, apart });
      const fetches = status.desk?.answers === true && isWithoutThreads && says.fetches(names.file);
      const none = status.desk?.answers === true && letters && !fetches ? letters.trouble === 'old-desk' && wentBack ? back.oldDesk(wentBack) : letters.trouble === 'closed-return' ? back.closedReturn(names.file) : says.noLetters(names.file, letters) : null;
      /** The file lies where the desk does, which only its own computer is told. */
      const shut = said?.value.page === undefined ? null : PAGE[said.value.page](beside?.folder ? `${beside.folder}/desk.json` : 'desk.json', null);
      const opensOn = (said?.value.opens_on ?? []).map(opensToo);
      return ends({ code: said?.value.open === false ? ENDS.chat : endOf(status) || (none === null && shut === null && stops.length === 0 && isCopied ? ENDS.yes : ENDS.broken), says: lines(told(names, status), said?.value.open === false ? asks.REFUSED.closed : deskSays(names, status), shut, ...opensOn, none, fetches, warnings(names, status), shownAgents, own) },
        { apart, trouble: none === null || !letters?.trouble ? null : { word: letters.trouble, since: letters.since }, isFetched: Boolean(fetches), isHeard: true });
    } },
    /** For whoever installs Front Desk. The same line changes nothing, and only the settings of a desk that is there take what another one adds. */
    setup: { given: 1, values: ['--desk', '--name', '--area', '--called', '--network', '--person', '--port'], words: ['--exactly'], many: ['--computer'], lists: ['--no-page-for'], async does({ given: [folder], words, values, many, lists }) {
      if (names.both) return { code: ENDS.broken, says: says.bothPlaces(names.both) };
      const [desk, name, person] = [values.get('--desk'), values.get('--name'), values.get('--person')];
      const isTyped = (...names                   ) => names.some((one) => values.has(one));
      if (folder === undefined && desk !== undefined && name !== undefined && !isTyped('--person', '--port') && !words.has('--exactly') && many.length === 0 && !lists.has('--no-page-for')) return setsComputer({ address: desk, name, area: values.get('--area') ?? 'Home', called: values.get('--called') ?? null, network: values.get('--network') ?? null });
      const others = many.map(computerIn);
      if (folder === undefined || folder === '-' || person === undefined || isTyped('--desk', '--name', '--area', '--called', '--network')) return wrong(setup.noSetup);
      const typedShut = lists.get('--no-page-for') ?? null;
      const shut = typedShut?.length === 1 && typedShut[0] === 'nobody' ? [] : typedShut;
      return setsDesk(folder.replace(/(?<=.)\/+$/, ''), { person, port: values.has('--port') ? Number(values.get('--port')) : null, others, exactly: words.has('--exactly'), shut });
    } },
    'go-back': { given: 2, values: ['--name'], async does({ given: [root, folder], values }) {
      const name = values.get('--name');
      if (root === undefined || folder === undefined || name === undefined) return wrong(goes.noGoBack);
      const at = { root, folder: folder.replace(/(?<=.)[\\/]+$/, ''), name };
      const came = await beside.goesBack(at);
      switch (came.is) {
        case 'back': return yes(goes.back(at, came));
        case 'cut': return { code: ENDS.broken, says: goes.cut(at, came) };
        default: return { code: ENDS.no, says: goes.NOT_BACK[came.is]({ ...at, file: names.file }, came         ) };
      }
    } },
    key: { async does() {
      const { made, ...there } = await command.makeKey();
      const file = there.where.is === 'desk' ? names.led(there.where.computer.server.keyFile) : '';
      if (made === 'no room') return { code: ENDS.broken, says: says.noRoom(file) };
      if (made === 'could not ask') return { code: ENDS.broken, says: says.notWritten(file) };
      if (there.key === null) return { code: endOf({ ...there, desk: null }), says: told(names, there) };
      return { code: typeof there.key === 'string' ? ENDS.broken : ENDS.yes, says: lines(made === 'written' && says.keyMade(file), told(names, there)) };
    } },
    hook: { words: [...MOMENTS, ...HOSTS], async does({ words }) {
      const [moment, host] = [MOMENTS.find((one) => words.has(one)), HOSTS.find((one) => words.has(one))];
      if (!moment || !host || words.size !== 2) return wrong(NO_HOOK);
      const text = moment === 'end' ? await atTheEnd(lastWords(await beside.heard())) : moment === 'start' ? await atTheStart(await beside.heard()) : (await forAgents(true)).says;
      return yes(answerTo(host, moment, text));
    } },
  };
  return async ([name = 'help', ...rest]) => {
    const one = Object.hasOwn(DOES, name) ? DOES[name] : undefined;
    if (!one) return wrong(notKnown(name));
    if (!one.namesLater) names = await command.names();
    const line = placed(rest, one);
    /** A script reads the last line of `setup`, so it stands under every end of it. */
    const ends = (reply       )        => name === 'setup' ? { code: reply.code, says: lines(reply.says, setup.changedLine(reply.changed === true)) } : reply;
    if ('odd' in line) return ends(wrong(tooMuch(name, line.odd)));
    const [reply, bad] = [ends(await one.does(line)), one.sends && !line.words.has('--json') ? await command.badWording() : null];
    return bad ? { ...reply, says: lines(reply.says, asks.badWording(names.file, bad.at)) } : reply;
  };
}
return { ENDS, typed };
})();
partsOfThisVersion['src/words/typed/letter.ts'] = await (async () => {
const { fromThem: fromThem, indented: indented, letterOf: letterOf, lines: lines, notTheirs: notTheirs, ofTheCopy: ofTheCopy, when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
const { lostIn: lostIn } = partsOfThisVersion['src/words/typed/went-back.ts'];
/** What the agent does next, which stands first in every letter. */
const NEXT = { act: 'Act on it.', this: 'Act on this one.', words: 'Act on the words.', look: 'Look first.', anew: 'Ask anew.', wait: 'Wait.', answer: 'Answer.' }         ;
const theyWait = (item        ) => `They wait to hear what comes next. Tell them on the page in this turn, also when they have nothing to do: front-desk reply ${item} "..." with --settled when nothing is left to answer, or --waits when they have to answer again.`;
const check = (item        ) => `To check it: front-desk show ${item}`;
const chosen = ({ means, choice, pick }      ) => means === 'picks' ? `Chosen: ${letterOf(pick)}, ${choice}` : means === 'agrees' ? 'They agreed to the text.' : means === 'declines' ? 'They refused the text. Nothing goes out.' : means === 'done' ? 'The steps are done.' : '';
const beside = (item        , { words, files }      ) => lines(words !== null && `Words:\n${indented(words)}`, fromThem(item, files));
const quoted = (text        ) => text.includes('\n') ? `\n${indented(text)}\n` : ` "${text}" `;
/** Why somebody else closed the question. Words that this computer cannot hold to be theirs are not repeated as those of a person. */
function closing(file       , item        , { why, quotes, cites }                                     )         {
  if (cites === null) return `The coordinator closed ${item}${why === null ? '.' : `: ${why}`}${quotes === null ? '' : `\nThe words of the person, as an agent wrote them down:\n${indented(quotes)}`}\n`;
  const { answer, item: other } = cites;
  if (answer.why !== null) return `The coordinator closed ${item} because of an answer to question ${other}.\n${notTheirs(file, answer.why)}\n`;
  const said = [answer.choice, answer.words].filter((one) => one !== null).join('\n');
  return `The coordinator closed ${item}, because ${answer.person} ${said === '' ? `answered question ${other}: ${chosen(answer)} ` : `said to question ${other}:${quoted(said)}`}`;
}
/** The answer that waited here counts now: what stood in its way is gone. */
function cleared(file       , { opening, item, of, question, answer, isFinal }                                    )         {
  const { why, means } = answer;
  if (why !== null) return lines(`${opening} ${NEXT.look} The answer ${of} to question ${item} still cannot be taken for theirs.`, notTheirs(file, why), check(item));
  const orders = means === 'agrees' || (isFinal && means === 'picks');
  return lines(
    `${opening} ${NEXT.look} The answer ${of} to question ${item} counts.`, question.shown.text, chosen(answer), beside(item, answer),
    orders ? `You can go on, with front-desk use ${item}` : means !== 'declines' && 'You can go on.', check(item),
  );
}
/** The person has nothing more to say to what was said beside their answer. */
function stood(file       , one                                    )         {
  const { opening, item, of, question, answer, isFinal } = one;
  const { why, means } = answer;
  if (why !== null) return cleared(file, one);
  const orders = means === 'agrees' || (isFinal && means === 'picks');
  return lines(
    `${opening} ${orders ? NEXT.look : NEXT.act} They have nothing more to say to question ${item}. Their answer ${of} stands.`, question.shown.text, chosen(answer), beside(item, answer),
    orders ? `Just before ${means === 'agrees' ? 'it goes out' : 'it is done'}: front-desk use ${item}` : isFinal && means === 'words' && 'Nothing was agreed to.', check(item),
  );
}
/** What a person wrote on the page. The carrier brings the last message of this turn back there. Maya hides the first line and the last, so all that closes stands on one. */
function toCoordinator(file       , opening        , mark        , { words: { person, at, why, words, files }, isShown, isYes }                                    )         {
  if (why !== null) return lines(`${opening} ${NEXT.look} Something came as words to you.`, notTheirs(file, why), check(mark));
  return lines(
    `${opening} ${NEXT.answer} ${person} wrote to you on their page, ${when(at)}.`, words,
    [isYes ? "These words count as if typed in the chat. That holds for a client's systems too, as a yes only to an exact text that your last message showed in full, the only one waiting. A text that goes out is still better asked as a consent, for then it stands under Sent." : "These words count as if typed in the chat. They are no yes for a client's systems, and a text that goes out is better asked as a consent, for then it stands under Sent.", `The last message of this turn stands on the page.`, isShown && `What comes after this turn: front-desk reply ${mark} "..."`, fromThem(mark, files)].filter(Boolean).join(' '),
  );
}
/** A letter as it stands in the thread that asked: the mark, what to do next, the question, and the answer word for word. */
function letter(file       , one        )         {
  const { opening, item } = one;
  if (one.kind === 'back') return `${opening} ${NEXT.wait} The answer ${one.of} to question ${item} was taken back and does not count any more. Do not begin. If you have begun, say what is done: front-desk reply ${item} "..." --waits`;
  if (one.kind === 'unanswered') return `${opening} Your question in your own window was not answered. What came were words from the page. Ask it again if you still need it.`;
  if (one.kind === 'went-back') return lostIn(opening, NEXT.look, one, one.lost);
  if (one.kind === 'closed' && one.wentBack) return lines(`${opening} ${NEXT.look} At ${when(one.wentBack.at)} the desk went back to its copy of ${when(one.wentBack.copy)}, and nobody knows whether question ${item} was answered in between. So it was closed.`, 'Look whether it was done already, then ask anew.');
  if (one.kind === 'closed') return lines(`${opening} ${NEXT.look} ${closing(file, item, one)}This is no answer to ${item}. If it does not settle it, ask anew.`, one.cites !== null && one.cites.answer.wentBack !== null && ofTheCopy(one.cites.answer.wentBack), one.cites && check(one.cites.item));
  if (one.kind === 'later') return `${opening} ${NEXT.wait} Question ${item} was put off until ${one.until === null ? 'they sit at a computer' : when(one.until)}. Do not ask again, and go on with the rest.`;
  if (one.kind === 'clear') return one.stands ? stood(file, one) : cleared(file, one);
  if (one.kind === 'words') return toCoordinator(file, opening, item, one);
  const { question, answer, isFinal, replaces } = one;
  const { person, at, why } = answer;
  /** What nobody here can hold to be theirs is not repeated: it could be anybody's. */
  if (why !== null) return lines(`${opening} ${NEXT.look} Something came as an answer to question ${item}.`, notTheirs(file, why), check(item));
  const [orders, onlyWords] = [answer.means === 'agrees' || (isFinal && answer.means === 'picks'), answer.means === 'words'];
  const next = orders ? NEXT.look : onlyWords ? isFinal ? NEXT.anew : NEXT.words : replaces !== null ? NEXT.this : NEXT.act;
  return lines(
    `${opening} ${next} ${person} answered question ${item}, ${when(at)}.`, question.shown.text,
    chosen(answer), beside(item, answer),
    replaces !== null && `It replaces the answer of ${when(replaces)}.${onlyWords ? '' : ` If you have begun, say what is done: front-desk reply ${item} "..." with --settled when nothing is left to answer, or --waits when they have to answer again.`}`,
    orders && `Just before ${answer.means === 'agrees' ? 'it goes out' : 'it is done'}: front-desk use ${item}`,
    onlyWords && (isFinal ? `Nothing was ${question.kind === 'consent' ? 'agreed to' : 'chosen'}. ${theyWait(item)} Mend the question by the words, then: front-desk change ${item} <file>` : `${question.kind === 'steps' ? 'They do not say that the steps are done.' : 'Nothing was chosen.'} ${theyWait(item)} If the question needs other words: front-desk change ${item} <file>`),
    check(item),
  );
}
return { letter };
})();
partsOfThisVersion['src/doors/letters.ts'] = await (async () => {
const { letter: letter } = partsOfThisVersion['src/words/typed/letter.ts'];
/** A letter in the words that stand in the thread. */
const written                      = (one, file) => letter(file, one);
return { written };
})();
partsOfThisVersion['src/apps/carrier.ts'] = await (async () => {
const { bring: bring, broughtHere: broughtHere, nothingTold: nothingTold, tellsDesk: tellsDesk, tellsUnanswered: tellsUnanswered, byThread: byThread, callDesk: callDesk, CARRIES: CARRIES, hear: hear, leadOf: leadOf, nothingHeard: nothingHeard, nothingLost: nothingLost, LETTERS: STANDS, ownOf: ownOf, reach: reach, remembered: remembered, tellsLost: tellsLost, writeLetters: writeLetters, LISTED: LISTED, writeListed: writeListed } = partsOfThisVersion['src/asking/offers.ts'];
const { namedIn: namedIn } = partsOfThisVersion['src/shared/domain/place.ts'];
const { SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
/** What a carrier needs to bring letters into the threads of its computer. */
/** The carrier says to the desk that it has a letter under this name. It is alone on its computer, so it finds its own again after a restart. */
const NAME = 'carrier';
const [COMES, COMES_LATER] = [5 * SECOND, 30 * SECOND];
/** What stands in the way of letters here: the desk cannot be reached, what answers there is older than the one that went back to a copy, or nobody can write down which one that is, a file of this computer cannot be read or written, or nobody can look into the threads. `other-lead` and `closed-talk` stop only the talk with the coordinator: the desk names another thread than `computer.json` does, or nobody can read what was said there. */
/** With one of these the answers still come, so nobody waits longer for them. */
const ONLY_THE_TALK                              = ['other-lead', 'closed-talk'];
/** Fetches the letters for the threads of this computer, checks each by its own files alone, and brings it in once. */
function letters(ports             ) {
  const { clock, settings, keyIn, deskAt, threads, asked, brought, talks, chance } = ports;
  /** Looked up before each round, for the files may have moved meanwhile. */
  let place        = 'old';
  const says = (letter         ) => ports.says(letter, (name) => namedIn(place, name));
  let status                = { trouble: null, since: null };
  const troubled = (trouble                ) => { if (trouble !== status.trouble) status = { trouble, since: trouble && clock.now() }; return trouble; };
  /** What this computer has written of it, for whoever asks here from another place. */
  let told                       = null;
  async function tells()                { const now = status; if (told !== now && await settings.put(STANDS, writeLetters(now)) === 'written') told = now; }
  /** What was brought of the talk, and whether the coordinator worked on it when it was read last. */
  const listened = nothingHeard();
  /** What the threads have lost by a return of the desk. */
  const losing = nothingLost();
  let works = false;
  /** What the desk has of the threads here, and in how long it wants the carrier again. */
  const toldDesk = nothingTold();
  let soon                = null;
  /** The desk did not hear this round, so it may have been started anew and have nothing. */
  const forgets = () => { toldDesk.list = null; toldDesk.turns.clear(); };
  /** The keys of persons that the last reply named and that have no end. A desk of version 0.1.8 asks a person for digits until each computer says that its key counts there. */
  let keys                    = [];
  /** Whether the program that keeps the threads has answered since the start and since a letter found it silent. */
  let isReached = false;
  const newId = () => Array.from({ length: 24 }, () => chance.below(36).toString(36)).join('');
  async function round()                          {
    soon = null;
    place = await ports.place();
    const there = await reach({ clock, settings, keyIn, deskAt });
    if ('not' in there) return there.not.desk?.answers === false ? 'no-answer' : 'no-desk';
    const { to } = there;
    const { computer: { desk, area, lasting, coordinator } } = to;
    const isTalking = to.computer.talks;
    const environment = isTalking ? await threads.environment() : 'could not ask';
    if (!isTalking) forgets();
    const came = await callDesk(to, 'round', { counts: keys.map((key) => ({ key, why: null })), doubt: null, working: coordinator === null || isTalking ? null : works, ...environment === 'could not ask' ? {} : { talks: { environment, list: toldDesk.list } } });
    if (!came.ok) forgets();
    if (!came.ok) return came.not.is === 'old-desk' || came.not.is === 'closed-return' ? came.not.is : 'no-answer';
    keys = came.value.keys.flatMap(({ entry }) => entry['until'] === null && entry['ended'] === undefined ? [String(entry['id'])] : []).slice(-COUNTS_MOST);
    const { letters: some, talk } = came.value;
    const known = await remembered(asked);
    const lost = desk === null || typeof known === 'string' ? [] : await tellsLost({ settings, to, memory: known, desk, threads, lasting, passed: clock.passed(), says }, losing);
    const named = coordinator !== null && some.some((letter) => letter.kind === 'words' && letter.to.id === null) ? await threads.named({ id: null, title: coordinator }) : [];
    const lead = coordinator === null || named === 'could not ask' ? null : leadOf(coordinator, named);
    const all = await Promise.all(byThread(some, lead).map(async (some) => {
      const went         = [];
      for (const letter of some) {
        const own = await ownOf({ asked }, { desk, area, coordinator });
        if (typeof own.memory === 'string') return ['no-memory'         ];
        const one = await bring({
          by: NAME, threads, asked, brought, talks: isTalking ? talks : null, own, lasting, coordinator, yesEverywhere: to.computer.yesEverywhere, at: came.value.at, now: clock.now, says,
          tells: (said) => callDesk(to, 'letter', said), letsGo: (mark) => callDesk(to, 'release', { mark }, newId()),
        }, letter);
        went.push(one);
        /** The next one waits until this one stands there, so they come in their order. */
        if (one !== 'brought' && one !== 'no-asker' && one !== 'other-lead') break;
      }
      return went;
    }));
    const met = [...lost, ...all.flat()];
    /** It is asked before a letter waits, for the person hears of it only when one stays on its way. */
    isReached = !met.includes('closed-threads') && (isReached || await threads.answers() === 'yes');
    const lettersStay = (['no-memory', 'closed-threads', 'not-taken', 'no-asker']         ).find((one) => met.includes(one)) ?? (!isReached ? 'closed-threads' : null);
    const hears = isTalking ? await converses() : await listens();
    return lettersStay ?? hears;
    async function converses()                          {
      await tellsUnanswered({ threads, talks, now: clock.now, says });
      const ordered = came.ok ? came.value.talks : undefined;
      if (!ordered) return environment === 'could not ask' ? 'closed-threads' : null;
      soon = ordered.next_ms;
      const heard = await tellsDesk({ threads, asked, brought, talks, lasting, now: clock.now, passed: clock.passed, lists: (said) => callDesk(to, 'threads', said), turns: (said, about) => callDesk(to, 'turns', said, undefined, about), readList: (at) => settings.put(LISTED, writeListed(at)) }, ordered, toldDesk);
      return heard === 'told' ? null : heard === 'no-memory' ? heard : 'closed-threads';
    }
    /** Only the thread that this computer knows is read, whatever the desk names. */
    async function listens()                          {
      if ((talk?.title ?? null) !== coordinator || met.includes('other-lead')) return 'other-lead';
      if (coordinator === null || talk === null) return null;
      const memory = await remembered(asked);
      if (typeof memory === 'string') return 'no-memory';
      const heard = await hear({ threads, title: coordinator, known: talk.since, brought: broughtHere(memory), now: clock.now(), tells: (said) => callDesk(to, 'talk', said) }, listened);
      if (heard === 'could not ask') return 'closed-talk';
      works = heard.works;
      return null;
    }
  }
  const next = (ms        )       => clock.after(ms, async () => { const trouble = troubled(await round()); await tells(); next(trouble === null || ONLY_THE_TALK.includes(trouble) ? soon ?? COMES : COMES_LATER); });
  return {
    async start()                        {
      const hold = await settings.hold(CARRIES);
      if (hold !== 'held') return refuse(troubled(hold === 'could not ask' ? 'no-lock' : 'another-writer')          );
      next(0);
      return done(null);
    },
    status: ()                => status,
  };
}
/** So many keys go to the desk in one round. */
const COUNTS_MOST = 200;
return { letters };
})();
partsOfThisVersion['src/answers/domain/handed.ts'] = await (async () => {
const { anObject: anObject, isOf: isOf, isText: isText, isWhole: isWhole, listOf: listOf, orNull: orNull } = partsOfThisVersion['src/shared/domain/fits.ts'];
/** What a page hands in as an answer. The question comes with it as the person saw it, for it may read otherwise by now. Who gave it, when and for how much the desk says itself. */
/** Half a letter cannot be written down, nor can a sum be made of it. */
const isWords       = (one) => isText(one) && (one          ).isWellFormed();
/** Every name that comes with an answer stays here after the answer has left. */
const isName       = (one) => isWords(one) && (one          ).length <= 500;
/** A waiting question as a page holds it. `now` is what its view adds to the question. */
const OF_A_QUESTION = ['desk', 'area', 'item', 'project', 'kind', 'print', 'since', 'asks', 'for', 'shown', 'now'];
const SHOWN = isOf({ kind: isName, text: isText, options: listOf(isOf({ choice: isText })), agree: orNull(isOf({ text: isText })), steps: listOf(anObject), files: listOf(anObject) });
const QUESTION = isOf({ desk: isName, area: isName, item: isName, project: isName, kind: isName, print: isName, since: isText, asks: orNull(isText), for: orNull(isText), shown: SHOWN });
const orAbsent = (fits      )       => (one) => one === undefined || fits(one);
const FILES = listOf(isOf({ sha256: isWords, bytes: isWhole, name: isWords, type: orAbsent(isWords), says: orAbsent(orNull(isWords)) }));
const SAID = isOf({ pick: orNull(isWhole), words: orNull(isWords), files: FILES });
const COMMON = isOf({ id: isName, about: orNull(isWhole), instead: orNull(isText), question: QUESTION });
const FIELDS = ['do', 'id', 'about', 'instead', 'question', 'pick', 'words', 'files'];
/** What an open page of 0.1.8 sends: a text that a key of a person signed. Of it count the print, the pick, the words and the files, and nothing else. */
const SIGNED = isOf({ proof: isOf({ text: isOf({ print: isName }) }) });
const OF_THE_ANSWER = ['pick', 'words', 'files'];
/** `now` is what a page adds to a question it shows. No program takes a question that carries it, so it goes no further than here. */
function asAsked(question       )        {
  const { now: _, ...asked } = question                             ;
  return asked;
}
/** The answer in what came, or null when it has not the form of one. */
function handedInOf(one         )                  {
  if (!COMMON(one) || Object.keys((one            ).question).some((name) => !OF_A_QUESTION.includes(name))) return null;
  const came = one                                                                                     ;
  const isSigned = came['proof'] !== undefined;
  if (isSigned ? !SIGNED(came) || OF_THE_ANSWER.some((name) => came[name] !== undefined) : Object.keys(came).some((name) => !FIELDS.includes(name))) return null;
  const said = isSigned ? (came['proof']                                     ).text : came;
  if (!SAID(said)) return null;
  const { pick, words, files } = said                                                         ;
  const { id, about, instead } = came;
  const question = asAsked(came.question);
  return { id, about, instead, question, print: isSigned ? String(said['print']) : question.print, pick, words, files };
}
return { asAsked, handedInOf };
})();
partsOfThisVersion['src/answers/domain/state.ts'] = await (async () => {
const { isUnheard: isUnheard, posted: posted } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { later: later } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What a person sees of an answer: held for ten seconds, on its way, in the thread of its agent, not taken, or taken back. */
const STATES = ['kept', 'begun', 'arrived', 'refused', 'taken-back']         ;
/** Who answered before, and what. */
/** One act that an answer orders. `area` names the one whose computer took it, or is null when that is the area that asked. `done` is null while nobody knows, `known` is false when it is known that nobody knows, and its `on` is the computer that said so. */
/**
 * Where an answer stands on its way. `until` is the end of its ten seconds. `n` counts the letters about its question, and stands in the
 * name of its own one. `late`: somebody wanted it back when it had left. `back` tells its agent that it no longer holds, `ended` since when.
 */
/** The key that signed it was removed before its letter was fetched. */
const KEY_ENDED = 'key-ended';
const NEW      = { state: 'kept', until: null, out: null, code: null, first: null, n: null, post: null, back: null, cleared: null, ended: null, late: false, use: null, replies: [], over: null, cameBack: null };
const held = (until        )      => ({ ...NEW, until });
const refusedAt = (code        , first               = null)      => ({ ...NEW, state: 'refused', code, first });
const sentAt = (way     , n        , at        )      => ({ ...way, state: 'sent', until: null, out: at, n, post: posted(at) });
/** One that nobody has fetched leaves without a trace. Of any other its agent hears that it was taken back. */
const takenBack = (way     , at        , n               )      => ({ ...way, state: 'taken-back', until: null, code: n === null ? null : 'stopped', ended: at, back: n === null ? null : { n, post: posted(at) } });
/** The words with which a computer says that only the page kept it from calling an answer signed. */
const OF_THE_PAGE = ['cannot-check', 'page-differs'];
/** The words with which it says that nobody has let this key in there yet. They are over as soon as the key counts. */
const OF_THE_KEY = ['unknown-key', 'no-keys'];
/** Why its computer did not call it signed, as far as that still holds. `counts`: whether its key counts there now. */
const doubtNow = (post             , counts                         )                => post === null || post.doubt === null || (OF_THE_KEY.includes(post.doubt) && post.on !== null && counts(post.on)) ? null : post.doubt;
/** Its agent was told to wait until it is clear what the page was, and nobody has told it since. */
const isInDoubt = ({ state, post, use, cleared }     ) => state === 'sent' && post?.state === 'ended' && post.doubt !== null && OF_THE_PAGE.includes(post.doubt) && use === null && cleared === null;
/** The letter that says so has still to come into the thread. */
const isClearing = ({ state, use, cleared }     ) => state === 'sent' && use === null && cleared !== null && cleared.post.state !== 'ended';
/** Whether it has not left the desk: it is held, or its letter waits and no computer has begun to carry it. */
const isHere = ({ state, post }     ) => state === 'kept' || (state === 'sent' && post?.state === 'waits');
const hasArrived = ({ state, post }     ) => state === 'sent' && post?.state === 'ended';
/** Nobody can tell whether it reached its agent. */
const isUnsure = ({ state, post }     , now        ) => state === 'sent' && post !== null && isUnheard(post, now);
const isUnsaid = ({ state, code }     ) => state === 'refused' && code === KEY_ENDED;
/** It was taken back before its agent had it, so nothing of it is left to see. */
const isGone = ({ state, code }     ) => state === 'taken-back' && code === null;
/** Its agent answered beside the question and has done nothing by it yet, so the question waits again, unless nothing is left to answer. */
const isAskedBack = ({ state, replies, use, over }     ) => state === 'sent' && replies.length > 0 && use === null && over === null;
/** Its question no longer waits for this person. */
const hasAnswered = ({ state }     ) => state === 'kept' || state === 'sent';
const stateOf = (way     )        => way.state === 'sent' ? hasArrived(way) ? 'arrived' : 'begun' : way.state;
return { STATES, KEY_ENDED, held, refusedAt, sentAt, takenBack, doubtNow, isInDoubt, isClearing, isHere, hasArrived, isUnsure, isUnsaid, isGone, isAskedBack, hasAnswered, stateOf };
})();
partsOfThisVersion['src/answers/domain/book.ts'] = await (async () => {
const { asAsked: asAsked } = partsOfThisVersion['src/answers/domain/handed.ts'];
const { moved: moved, posted: posted } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { answered: answeredCall } = partsOfThisVersion['src/shared/domain/once.ts'];
const { isInCopy: isInCopy, LETTERS_ON: LETTERS_ON, minutesOf: minutesOf } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { hasAnswered: hasAnswered, held: held, isGone: isGone, isInDoubt: isInDoubt, isUnsaid: isUnsaid, KEY_ENDED: KEY_ENDED, refusedAt: refusedAt, sentAt: sentAt, takenBack: takenBack } = partsOfThisVersion['src/answers/domain/state.ts'];
/** An answer as a person gave it, with the question that they saw. */
/** In the place of an hour: until the person sits at a computer. */
const UNTIL_THERE = 'computer';
const EMPTY       = { answers: [], later: [], letters: new Map(), calls: new Map(), backs: [], copied: new Set() };
const isOne = ({ person, id }                                ) => (one        ) => one.person === person && one.id === id;
const answerIn = (book      , person        , id        ) => book.answers.find(isOne({ person, id })) ?? null;
/** An answer with those whose place it took. */
const chainOf = (one        )                    => one.before ? [one, ...chainOf(one.before)] : [one];
const named = ({ id, person }                                ) => `${id} ${person}`;
/** Every answer, or every one to one question, each once. One stands here twice when it holds again: by itself, and behind the one that was to take its place. */
function placedIn({ answers }      , item                = null)                    {
  const all = new Map                ();
  for (const last of answers) {
    if (item !== null && last.text.item !== item) continue;
    let next                = null;
    for (const one of chainOf(last)) {
      const name = named(one);
      if (next !== null || !all.has(name)) all.set(name, { one, next, by: next && next.way.state !== 'refused' && !isGone(next.way) ? next : null });
      next = one;
    }
  }
  return [...all.values()];
}
const everyAnswer = (book      )                    => placedIn(book).map(({ one }) => one);
/** An answer by the name that its page gave it, whoever gave it and whatever became of it. So it is known when it comes once more. */
const answerNamed = (book      , id        )                => placedIn(book).find(({ one }) => one.id === id)?.one ?? null;
/** The answer that stands at this wording of a question, whoever gave it. */
const standingOf = (book      , { item, print }                                 ) => book.answers.findLast((one) => one.text.item === item && one.text.print === print && hasAnswered(one.way)) ?? null;
/** An answer by the name of its letter, or of a later one about it: that it was taken back, or that a doubt is over. `by` is the one that took its place. */
function byMark(book      , mark        )                                                                               {
  for (const { one, by } of placedIn(book, mark.split('/')[0])) {
    const { n, back, cleared } = one.way;
    const isIts = (its               ) => its !== null && mark === markOf(one, its);
    const about = isIts(n) ? 'answer' : isIts(back?.n ?? null) ? 'back' : isIts(cleared?.n ?? null) ? 'clear' : null;
    if (about) return { one, about, by };
  }
  return null;
}
/** Its act had begun when the person wanted it back, or something else in its place. They heard that it was too late, but whoever took it may never have heard the yes. */
const isStopped = (book      , one        )          => one.way.use !== null && (one.way.late || book.answers.some(({ text, way }) => way.state === 'refused' && way.code === 'used' && text.item === one.text.item && text.print === one.text.print));
const markOf = ({ text }       , n        ) => `${text.item}/${n}`;
/** Where the letters to a question began anew after each return, also to one that had none yet: its thread may know of some that the desk has lost. */
const moveOf = (back              ) => LETTERS_ON + minutesOf(back);
const lettersTo = ({ letters, backs }      , item        ) => letters.get(item) ?? backs.reduce((sum, back) => isInCopy(back, item) ? sum + moveOf(back) : sum, 0);
const nextLetter = (book      , item        ) => lettersTo(book, item) + 1;
/** The last return, which says what is of the copy, or null. */
const wentBack = ({ backs }      )                      => backs.at(-1) ?? null;
const isOfTheCopy = (book      , one                              )          => book.copied.has(named(one));
/** Whether it orders something that can still be done by it once: words alone order nothing, a refusal neither, and what can be undone needs no such permission. */
const orders = ({ text, question }       , isFinal                         ) => text.pick !== null && isFinal(question) && !(question.kind === 'consent' && text.agreed === null);
/** What was put off, by the name of the letter that says so. */
const laterByMark = (book      , mark        )               => book.later.find(({ item, letter }) => letter !== null && mark === `${item}/${letter.n}`) ?? null;
/** The answers whose agent was told to wait until it is clear what the page was. One in whose place another one stands is none of them. */
const inDoubt = (book      )                    => placedIn(book).flatMap(({ one, next }) => next === null && isInDoubt(one.way) ? [one] : []);
/** Nobody needs more of it: it was taken back before its agent had it, or its person has seen why it did not count. */
const hasLeft = ({ way, opened }        ) => isGone(way) || (opened && way.state === 'refused');
const NOTHING                 = { kind: 'decision', short: '', text: '', context: '', details: null, options: [], agree: null, steps: [], does: null, files: [], links: [], weight: 0, stands: null, stands_short: null, meanwhile: null, without: null, permanent: true, permanent_says: null, by: null, was: null };
/** What stays of such a one: that it was here, so that the same is not taken once more. */
const emptied =                    (one     )      => ({ ...one, question: { ...one.question, since: one.text.at, asks: null, for: null, shown: NOTHING }, text: { ...one.text, words: null, files: [] } });
const leaves = (book      , name                                )       => ({ ...book, answers: book.answers.map((one) => isOne(name)(one) && hasLeft(one) ? emptied(one) : one) });
/** The line as it has to stand on the disk from then on. */
function shortened(line      , book      )       {
  if (line.kind !== 'given' && line.kind !== 'refused') return line;
  const one = answerIn(book, line.answer.person, line.answer.id);
  return one && hasLeft(one) ? { ...line, answer: emptied(line.answer) } : line;
}
/** What was once weighed stays as it is, so nothing is weighed twice. */
const weights = new WeakMap                ();
function weightOf(one        )         {
  const known = weights.get(one) ?? new TextEncoder().encode(JSON.stringify(one)).length;
  weights.set(one, known);
  return known;
}
const isWaiting = (one        ) => !hasLeft(one) && (one.way.state === 'refused' || one.way.state === 'kept' || (one.way.state === 'sent' && one.way.post?.state !== 'ended'));
/** How many bytes of this person's words wait here: until their agent has them, or until the person has seen why it did not take them. */
const waitingOf = (book      , person        )         => book.answers.filter((one) => one.person === person && isWaiting(one)).reduce((sum, one) => sum + sizeOf(one), 0);
/** The files of this person that wait here with their words. */
const filesWaitingFor = (book      , isTheirs                             ) => book.answers.filter((one) => isTheirs(one.person) && isWaiting(one)).flatMap(({ text }) => text.files);
const sizeOf = ({ question, text }       )         => weightOf(question) + weightOf(text);
/** Changes one answer, also where a later one stands in its place. */
function onWay(book      , name                                , move                   )       {
  const change = (one        )         => isOne(name)(one) ? { ...one, way: move(one.way) } : one.before ? { ...one, before: change(one.before) } : one;
  return { ...book, answers: book.answers.map(change) };
}
/** A later answer takes the place of the one before. When it never leaves the desk, that one stands there again. */
function placed(book      , line                          , way     )       {
  const { person, instead, text: { item } } = line.answer;
  const before = instead === null ? null : answerIn(book, person, instead) ?? book.answers.find((one) => one.id === instead) ?? null;
  return { ...book, answers: [...book.answers.filter((one) => one !== before), { ...line.answer, question: asAsked(line.answer.question), at: line.at, way, before, opened: false }], later: book.later.filter((one) => !isSame(one, { person, item })) };
}
function standsAgain(book      , line                                , next      )       {
  const before = answerIn(book, line.person, line.id)?.before;
  return before && !answerIn(next, before.person, before.id) ? { ...next, answers: [...next.answers, before] } : next;
}
const isSame = (one                                  , other                                  ) => one.person === other.person && one.item === other.item;
const counted = (book      , line                                , n               )       => { const one = everyAnswer(book).find(isOne(line)); return one && n !== null ? { ...book, letters: new Map(book.letters).set(one.text.item, n) } : book; };
const heard = (book      , once      )       => ({ ...book, calls: answeredCall(book.calls, once, null) });
function after(book      , line      )       {
  switch (line.kind) {
    case 'given': return placed(book, line, held(line.until));
    case 'refused': return placed(book, line, refusedAt(line.code, line.first));
    case 'sent': return counted(onWay(book, line, (way) => sentAt(way, line.n, line.at)), line, line.n);
    case 'letter': return onWay(book, line, (way) => line.back ? { ...way, back: way.back && { ...way.back, post: moved(way.back.post, line) } } : { ...way, post: way.post && moved(way.post, line) });
    case 'back': {
      const next = counted(onWay(book, line, (way) => takenBack(way, line.at, line.n)), line, line.n);
      return line.n === null ? standsAgain(book, line, leaves(next, line)) : next;
    }
    case 'unsaid': return standsAgain(book, line, onWay(book, line, () => refusedAt(KEY_ENDED)));
    case 'late': return onWay(book, line, (way) => ({ ...way, late: true }));
    case 'opened': return leaves({ ...book, answers: book.answers.map((one) => isOne(line)(one) ? { ...one, opened: true } : one) }, line);
    case 'used': case 'used-there': return heard(onWay(book, line, (way) => ({ ...way, use: { at: line.at, on: line.once.on, area: line.kind === 'used' ? null : line.area, what: line.what, done: null } })), line.once);
    case 'done': return heard(onWay(book, line, (way) => ({ ...way, use: way.use && { ...way.use, done: { at: line.at, known: line.known, on: line.once.on } } })), line.once);
    case 'replied': return heard(onWay(book, line, (way) => ({ ...way, replies: [...way.replies, { at: line.at, words: line.words }], over: line.settled ? 'settled' : null, ...way.over !== null && !line.settled ? { cameBack: line.at } : {} })), line.once);
    case 'later': return { ...book, later: [...book.later.filter((one) => !isSame(one, line)), { person: line.person, item: line.item, title: line.title, at: line.at, until: line.until, letter: null }] };
    case 'later-told': return { ...book, later: book.later.map((one) => isSame(one, line) ? { ...one, letter: { n: line.n, post: posted(line.at) } } : one), letters: new Map(book.letters).set(line.item, line.n) };
    case 'later-letter': return { ...book, later: book.later.map((one) => isSame(one, line) && one.letter?.n === line.n ? { ...one, letter: { ...one.letter, post: moved(one.letter.post, line) } } : one) };
    case 'clear': return counted(onWay(book, line, (way) => ({ ...way, cleared: { n: line.n, post: posted(line.at) }, ...line.stands ? { over: 'closed'          } : {} })), line, line.n);
    case 'clear-letter': return onWay(book, line, (way) => ({ ...way, cleared: way.cleared && { ...way.cleared, post: moved(way.cleared.post, line) } }));
    case 'now': return { ...book, later: book.later.filter((one) => !isSame(one, line)) };
    case 'note': return book;
    /** A call that comes again is a new one from here on, and never gets the yes of an earlier one. */
    case 'went-back': return { ...book, calls: new Map(), letters: new Map([...book.letters].map(([item, n]) => [item, n + moveOf(line)])), backs: [...book.backs, line], copied: new Set(everyAnswer(book).map(named)) };
  }
}
/** Whether an answer to this wording is here that its agent does not have yet. */
const isHeld = (book      , asked                                 ) => { const one = standingOf(book, asked); return one !== null && one.way.post?.state !== 'ended'; };
/** Whether an answer to this wording stands in the way of whoever would end the question. Words that chose nothing do not, once its agent has them. */
const isInTheWay = (book      , asked                                 ) => isHeld(book, asked) || (standingOf(book, asked)?.text.pick ?? null) !== null;
/** Whether somebody has decided this wording. Words alone decide nothing, unless nothing was left to answer. */
const isDecided = (book      , asked                                 ) => { const one = endedBy(book, asked); return one !== null && (one.text.pick !== null || one.way.over !== null); };
/** The answer that ended this wording of a question: its ten seconds are over. */
const endedBy = (book      , asked                                 ) => { const one = standingOf(book, asked); return one?.way.state === 'sent' ? one : null; };
return { UNTIL_THERE, EMPTY, answerIn, placedIn, everyAnswer, answerNamed, standingOf, byMark, isStopped, markOf, nextLetter, wentBack, isOfTheCopy, orders, laterByMark, inDoubt, hasLeft, shortened, waitingOf, filesWaitingFor, sizeOf, after, isHeld, isInTheWay, isDecided, endedBy, isUnsaid: isUnsaid };
})();
partsOfThisVersion['src/answers/acts/give.ts'] = await (async () => {
const { isOwn: isOwn, mayAnswer: mayAnswer, maySee: maySee } = partsOfThisVersion['src/people/offers.ts'];
const { isWhole: isWhole, isFinal: isFinal } = partsOfThisVersion['src/questions/offers.ts'];
const { answersOf: answersOf } = partsOfThisVersion['src/shared/both/answers.js'];
const { agreesTo: agreesTo, answerText: answerText, momentOf: momentOf } = partsOfThisVersion['src/shared/both/text.js'];
const { later: later, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isInCopy: isInCopy } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { answerIn: answerIn, answerNamed: answerNamed, hasLeft: hasLeft, nextLetter: nextLetter, shortened: shortened, sizeOf: sizeOf, standingOf: standingOf, waitingOf: waitingOf, wentBack: wentBack } = partsOfThisVersion['src/answers/domain/book.ts'];
const { handedInOf: handedInOf } = partsOfThisVersion['src/answers/domain/handed.ts'];
const { hasArrived: hasArrived, isHere: isHere } = partsOfThisVersion['src/answers/domain/state.ts'];
/** What an answer is judged by. `question`: how this one reads now, or null when nobody asks it any more. `hasFiles` says whether the bytes that it names are here. */
const WORDS_MOST = 5_000_000;
const IN_HAND_MS = 10 * SECOND;
const firstOf = ({ text, person }        )        => ({ at: text.at, person, pick: text.pick });
/** Why an answer cannot go to its agent, or null. Whoever may not see the question hears that it is gone, as when it had never been there. */
function why(book      , who      , { text }       , instead               , question              )                                               {
  if (question === null || !maySee(who, question)) return { code: 'gone', first: null };
  if (question.print !== text.print) return { code: 'changed', first: null };
  /** It may have been answered after the copy and done since, so nobody orders it once more under this number. */
  if (isFinal(question) && isInCopy(wentBack(book), text.item)) return { code: 'went-back', first: null };
  const standing = standingOf(book, text);
  if (standing !== null && standing !== instead) return { code: 'answered', first: firstOf(standing) };
  if (instead === null) return null;
  if (instead.text.item !== text.item || instead.text.print !== text.print) return { code: 'changed', first: null };
  if (instead.way.use) return { code: 'used', first: null };
  return hasArrived(instead.way) ? null : { code: 'changed', first: null };
}
/** The text of an answer as this desk says it, under no key. */
function textOf({ question, print, pick, words, files }          , person        , now        )                {
  const sent = agreesTo(question, pick);
  const { desk, area, item, kind } = question;
  return answerText({ desk, area, item, kind, print, pick, words, files, person, key: 'none', agreed: sent === null ? null : sumOf(sent), at: momentOf(Date.parse(now)) });
}
/** What is written down of an answer that came, nothing when it is here already. What the device should never have sent is refused. */
function judged(book      , who      , handed          , around        )                          {
  const { id, about, instead, question, print, pick } = handed;
  const same = answerNamed(book, id);
  if (same) return same.text.item === question.item && same.text.print === print && (hasLeft(same) || isOwn(who, same.person)) ? done([]) : refuse('bad-call');
  if (who.name === null || !isWhole(question) || print !== question.print || (pick !== null && answersOf(question)[pick - 1] === undefined)) return refuse('bad-call');
  const text = textOf(handed, who.name, around.now);
  const answer        = { id, person: who.name, question, text, signed: { key: 'none', proof: {} }, about, instead };
  if (around.isFull || around.takesFiles?.(text.files) === false) return refuse('no-room');
  if (waitingOf(book, who.name) + sizeOf(answer) > (around.most ?? WORDS_MOST)) return refuse('no-room');
  const replaced = instead === null ? null : answerNamed(book, instead);
  const stops = why(book, who, answer, replaced && isOwn(who, replaced.person) ? replaced : null, around.question);
  if (stops) return done([{ kind: 'refused', at: around.now, answer: { ...answer, instead: null }, ...stops }]);
  /** Whose it is stands outside the print, so the desk says it and not the page. */
  if (!mayAnswer(who, around.question ?? question)) return refuse('bad-call');
  return done([{ kind: 'given', at: around.now, answer, until: later(around.now, IN_HAND_MS) }]);
}
/** Takes an answer and holds it for ten seconds. */
async function give(answers         , who      , came         , around        )                        {
  const handed = handedInOf(came);
  if (!handed) return refuse('bad-call');
  const first = judged(answers.book, who, handed, around);
  if (!first.ok) return first;
  /** What was not taken keeps its files too, as far as they are here. */
  if (first.value.length && !await around.hasFiles(handed.files) && first.value.some(({ kind }) => kind === 'given')) return refuse('no-file');
  return answers.decide((book) => judged(book, who, handed, around));
}
/** Its ten seconds are over, so it becomes a letter. What a key signed that has ended meanwhile never leaves the desk. */
const send = (answers         , { person, id }                                , { now, counts }                                  )                        => answers.decide((book) => {
  const one = answerIn(book, person, id);
  if (one?.way.state !== 'kept') return done([]);
  return done([counts ? { kind: 'sent', at: now, person, id, n: nextLetter(book, one.text.item) } : { kind: 'unsaid', at: now, person, id }]);
});
/** A letter that no computer has fetched stays here once its key has ended. */
const keepBack = (answers         , { person, id }                                , now        )                        =>
  answers.decide((book) => { const one = answerIn(book, person, id); return done(one && isHere(one.way) ? [{ kind: 'unsaid', at: now, person, id }] : []); });
/** Whether something hangs on it still, so that its agent has to hear when it no longer holds. */
const holdsSomething = ({ question, way, text }        ) => text.pick !== null && isFinal(question) && way.use === null;
/** Ends an answer. One whose agent has it already can be ended only while it orders an act that nobody has begun; for any other it is too late. */
async function takeBack(answers         , who      , id        , now        )                        {
  const came = await answers.decide((book) => {
    const one = answerNamed(book, id);
    if (!one || !isOwn(who, one.person)) return refuse('unknown-answer');
    const { person } = one;
    if (one.way.state === 'taken-back') return done([]);
    if (isHere(one.way)) return done([{ kind: 'back', at: now, person, id, n: null }]);
    return done([one.way.state === 'sent' && holdsSomething(one) ? { kind: 'back', at: now, person, id, n: nextLetter(book, one.text.item) } : { kind: 'late', at: now, person, id }]);
  });
  if (came.ok) await sweep(answers);
  return came;
}
/** Takes what has left off the disk too. What finds no room for that goes with the next one that leaves. */
const sweep = (answers         )                        => answers.shorten(shortened);
return { IN_HAND_MS, give, send, keepBack, takeBack, sweep };
})();
partsOfThisVersion['src/answers/acts/letters.ts'] = await (async () => {
const { canonical: canonical } = partsOfThisVersion['src/shared/both/text.js'];
const { holderOf: holderOf, moved: moved } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { before: before } = partsOfThisVersion['src/shared/domain/once.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isInCopy: isInCopy } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { byMark: byMark, inDoubt: inDoubt, isOfTheCopy: isOfTheCopy, isStopped: isStopped, laterByMark: laterByMark, nextLetter: nextLetter, orders: orders, wentBack: wentBack } = partsOfThisVersion['src/answers/domain/book.ts'];
const nameOf = ({ person, id }        ) => ({ person, id });
const postOf = ({ way }        , about                             ) => about === 'answer' ? way.post : about === 'back' ? way.back?.post : way.cleared?.post;
/** Writes down what became of a letter. The same twice, or something older than what is known, changes nothing. Of two that would write it the first one does. */
async function carried(answers         , mark        , became        , asker                            = became)                                                                              {
  let holder                              = null;
  const came = await answers.decide((book) => {
    const [found, later] = [byMark(book, mark), laterByMark(book, mark)];
    if (!found && !later) return refuse('gone');
    const post = later ? later.letter?.post : found && postOf(found.one, found.about);
    if (!post || (found?.about === 'answer' && found.one.way.state === 'taken-back' && post.state === 'waits')) return refuse('ended');
    if (became.became === 'begun' && post.state === 'ended' && (post.on !== became.on || post.by !== became.by)) return refuse('ended');
    holder = became.became === 'released' ? null : holderOf(post, asker);
    if (holder) return refuse('begun');
    if (moved(post, became) === post) return done([]);
    if (later) return done([{ kind: 'later-letter', person: later.person, item: later.item, n: later.letter?.n ?? 0, ...became }]);
    if (!found) return refuse('gone');
    const name = nameOf(found.one);
    return done([found.about === 'clear' ? { kind: 'clear-letter', ...name, ...became } : { kind: 'letter', back: found.about === 'back', ...name, ...became }]);
  });
  return came.ok || holder === null ? came : { ...came, holder };
}
/** Does once what a computer says about an answer, by the name that it gave to its call. `again`: what the same call hears when it comes once more. */
const once = (answers         , call      , mark        , how                                                              , again                                                       = () => done([]))                        => answers.decide((book      ) => {
  const known = before(book.calls, call);
  if (!known.ok) return known;
  const found = byMark(book, mark);
  if (known.value) return found ? again(found.one, book) : done([]);
  if (!found || found.about !== 'answer') return refuse('gone');
  const line = how(found.one, found.by, book);
  return line.ok ? done([line.value]) : line;
});
/** The agent says something beside an answer. */
const reply = (answers         , call      , { mark, words, settled }                 , now        )                        =>
  once(answers, call, mark, (one) => done({ kind: 'replied', at: now, ...nameOf(one), once: call, words, ...settled ? { settled } : {} }));
/** Whether the desk went back to a copy that held this answer, or its question. Only one that can be undone may have been answered since. */
const wasCopied = (book      , mark        , isFinal                         ) => {
  const one = byMark(book, mark)?.one;
  return isInCopy(wentBack(book), mark.split('/')[0]          ) && (!one || isOfTheCopy(book, one) || isFinal(one.question));
};
/**
 * Uses an answer up, just before the one act that it orders. `answer`: the sum of what was signed, so nobody takes another one than they
 * have checked. The same call gets the same yes again, for the first one may never have been heard, unless the person wanted to stop it meanwhile.
 * `print`: how its question reads now, or null when nobody asks it any more. `area`: that of the computer that takes it, when another one asked.
 */
const use = (answers         , call      , { mark, agreed, answer, what }               , { now, area, isFinal, print }                                                                                          )                        => wasCopied(answers.book, mark, isFinal) ? Promise.resolve(refuse('went-back')) : once(answers, call, mark, (one, by, book) => {
  const { text, way } = one;
  if (way.state !== 'sent' || by !== null) return refuse('ended');
  if (!orders(one, isFinal)) return refuse('no-consent');
  if (way.use) return refuse(isStopped(book, one) ? 'stopped' : 'used');
  if (print !== text.print) return refuse('changed');
  if (text.agreed !== agreed) return refuse('other-text');
  if (sumOf(canonical(text)) !== answer) return refuse('ended');
  const line = { at: now, ...nameOf(one), once: call, what };
  return done(area === null ? { kind: 'used', ...line } : { kind: 'used-there', area, ...line });
}, (one, book) => isStopped(book, one) ? refuse('stopped') : done([]));
/** Whether this computer took the answer of this name. */
const hasTaken = (book      , mark        , computer               )          => computer !== null && byMark(book, mark)?.one.way.use?.on === computer;
/** The act was done, or nobody can tell. Only the computer that took the answer knows that it was done; the one that asked, `isAsker`, may say that nobody can tell. */
const did = (answers         , call      , { mark, known }                , { now, isAsker }                                   )                        =>
  once(answers, call, mark, ({ way: { use: taken }, ...one }) => taken === null ? refuse('no-consent') : taken.done?.known ? refuse('used') : taken.on !== call.on && (known || !isAsker) ? refuse('not-yours') : done({ kind: 'done', at: now, person: one.person, id: one.id, once: call, known }));
/** The computer on which these were asked knows the page again, so the agent of each hears in a second letter what is clear now. `isMine`: whether it is one of those, and still asked as it was answered. */
const clears = (answers         , isMine                          , now        )                        =>
  answers.decide((book) => done(inDoubt(book).filter(isMine).map((one) => ({ kind: 'clear', at: now, ...nameOf(one), n: nextLetter(book, one.text.item) }))));
return { carried, reply, use, hasTaken, did, clears };
})();
partsOfThisVersion['src/answers/domain/return.ts'] = await (async () => {
const { after: after, nextLetter: nextLetter, orders: orders, placedIn: placedIn } = partsOfThisVersion['src/answers/domain/book.ts'];
const { isClearing: isClearing, isHere: isHere, isInDoubt: isInDoubt } = partsOfThisVersion['src/answers/domain/state.ts'];
/** What a desk that goes back to a copy makes of the answers in it. `lines` come behind all that was copied. `back`: the questions whose answer had not reached its agent, `unused`: those whose answer ordered an act that nobody had begun. */
/** `reads`: how a question reads now, or null when nobody asks it any more. `by`: the computer of the desk. */
/**
 * Nobody knows what became of an answer after the copy. One that its agent never had is taken back, and its question waits again. One that its agent was told to wait for, or may have read, is taken back with a letter.
 * What can still be used after that counts as used, and nobody knows whether it was done.
 */
function returned(copied      , line              , { by, isFinal, reads }        )           {
  let book = after(copied, line);
  const lines         = [line];
  const writes = (...some                 ) => { for (const one of some) { lines.push(one); book = after(book, one); } };
  const back           = [];
  /** With one that never left the desk the one before it holds again, so they are looked at anew after each. */
  for (;;) {
    const one = book.answers.find(({ way }) => isHere(way) || (way.state === 'sent' && way.use === null && (way.post?.state === 'begun' || isInDoubt(way) || isClearing(way))));
    if (!one) break;
    writes({ kind: 'back', at: line.at, person: one.person, id: one.id, n: isHere(one.way) ? null : nextLetter(book, one.text.item) });
    back.push(one.text.item);
  }
  const isOpen = ({ one, by: other }                                    ) => other === null && one.way.state === 'sent' && one.way.use === null && orders(one, isFinal) && reads(one.text.item) === one.text.print;
  const unused = placedIn(book).filter(isOpen).map(({ one }) => one);
  for (const { person, id, text: { item }, way: { n } } of unused) {
    const once = (what        ) => ({ on: by, id: `went-back-${what}-${line.at}-${item}-${n}`, sum: '' });
    writes({ kind: 'used', at: line.at, person, id, once: once('used'), what: line.kind }, { kind: 'done', at: line.at, person, id, once: once('done'), known: false });
  }
  return { book, lines, back: inOrder(back), unused: inOrder(unused.map(({ text }) => text.item)) };
}
const inOrder = (items                   ) => [...new Set(items)].toSorted((one, other) => Number(one) - Number(other));
return { returned };
})();
partsOfThisVersion['src/answers/acts/put-off.ts'] = await (async () => {
const { isOwn: isOwn, mayAnswer: mayAnswer, maySee: maySee, whoseOf: whoseOf } = partsOfThisVersion['src/people/offers.ts'];
const { isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { answerNamed: answerNamed, nextLetter: nextLetter, placedIn: placedIn, UNTIL_THERE: UNTIL_THERE } = partsOfThisVersion['src/answers/domain/book.ts'];
const { isAskedBack: isAskedBack } = partsOfThisVersion['src/answers/domain/state.ts'];
const { sweep: sweep } = partsOfThisVersion['src/answers/acts/give.ts'];
/** "Not now". The question stays where it is, and whoever asked goes on with the rest. `tells`: there is a thread that can hear of it. */
async function putOff(answers         , who      , question              , until        , { now, tells }                                 )                        {
  if (!question || !maySee(who, question)) return refuse('gone');
  if (until !== UNTIL_THERE && !(isMoment(until) && until > now)) return refuse('bad-call');
  const [person, { item, shown: { text: title } }] = [whoseOf(who, question), question];
  return answers.decide((book) => {
    if (book.later.some((one) => one.person === person && one.item === item && one.until === until)) return done([]);
    /** Whoever only reads a question puts it off for themselves alone. */
    return done([{ kind: 'later', at: now, person, item, title, until }, ...tells && mayAnswer(who, question) ? [{ kind: 'later-told', at: now, person, item, n: nextLetter(book, item) }         ] : []]);
  });
}
const bringBack = (answers         , who      , question       , now        )                        => answers.add({ kind: 'now', at: now, person: whoseOf(who, question), item: question.item });
/** The person has seen why an answer did not count, so its question stands open again. */
async function open(answers         , who      , id        , now        )                        {
  const one = answerNamed(answers.book, id);
  if (!one || !isOwn(who, one.person)) return refuse('unknown-answer');
  const came = await answers.add({ kind: 'opened', at: now, person: one.person, id });
  if (came.ok) await sweep(answers);
  return came;
}
/** "Nothing more to say", to a question that waits again because of what was said beside the answer. Nothing is answered anew, and whoever asked hears that the answer stands. */
async function standBy(answers         , who      , id        , shown        , question                                , now        )                        {
  return answers.decide((book) => {
    const one = answerNamed(book, id);
    if (!one || !isOwn(who, one.person)) return refuse('unknown-answer');
    if (one.way.over === 'closed') return done([]);
    if (placedIn(book, one.text.item).some((other) => other.by !== null && other.one.id === id)) return refuse('answered');
    const asked = question(one.text.item);
    if (!asked || !mayAnswer(who, asked) || !isAskedBack(one.way)) return refuse('gone');
    if (asked.print !== one.text.print || one.way.replies.length > shown) return refuse('changed');
    return done([{ kind: 'clear', at: now, person: one.person, id, n: nextLetter(book, one.text.item), stands: true }]);
  });
}
return { putOff, bringBack, open, standBy };
})();
partsOfThisVersion['src/answers/domain/left.ts'] = await (async () => {
const { isFinal: isFinal } = partsOfThisVersion['src/questions/offers.ts'];
const { isMoment: isMoment, latest: latest } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { isAskedBack: isAskedBack, isClearing: isClearing } = partsOfThisVersion['src/answers/domain/state.ts'];
const { endedBy: endedBy, placedIn: placedIn } = partsOfThisVersion['src/answers/domain/book.ts'];
/** Whether it orders an act that nobody has begun and nobody has stopped. A refusal orders nothing. */
function isUnused({ way, text: { pick }, question }        )          {
  return way.state === 'sent' && way.use === null && pick !== null && isFinal(question) && !(question.kind === 'consent' && pick !== 1) && way.n !== null;
}
/** Whether an agent has still to hear of it: the answer itself, that it was taken back, or that a doubt is over. */
function isOnItsWay({ way }        )          {
  const { state, post, back } = way;
  const isBrought = post?.state === 'ended';
  return state === 'kept' || (post !== null && !isBrought && !(state === 'taken-back' && post.state === 'waits')) || (isBrought && back !== null && back.post.state !== 'ended') || isClearing(way);
}
/** Since when nothing happens any more to a question, by its answers and by when its asker took it back, or null while somebody still waits for something of it. */
function restsSince(book      , { item, print }                                 , ended               )                {
  const [all, last] = [placedIn(book, item), endedBy(book, { item, print })];
  const isOpen = ended === null && (last === null || (last.text.pick === null && last.way.over === null) || isAskedBack(last.way));
  if (isOpen || all.some(({ one, by }) => isOnItsWay(one) || (by === null && isUnused(one)) || (one.way.state === 'refused' && !one.opened))) return null;
  return all.flatMap(({ one: { at, way } }) => [at, way.out, way.post?.at, way.ended, way.use?.at, way.use?.done?.at, ...way.replies.map((reply) => reply.at)]).reduce        ((so, at) => latest(so, at ?? so), ended ?? '');
}
/** Until when this person has put a question off, as long as that is still to come. One that waits for a computer of theirs has no hour. */
function laterFor(book      , person        , item        , now        )                {
  const until = book.later.find((one) => one.person === person && one.item === item)?.until ?? null;
  return until !== null && isMoment(until) && until > now ? until : null;
}
/** The words with which somebody last answered a question and chose nothing. */
function wroteLast(book      , item        )                                                       {
  /** The place in the journal says which is the later one, for a clock may be set back. */
  const one = book.answers.findLast(({ text, way }) => text.item === item && text.pick === null && text.words !== null && way.state === 'sent' && way.over === null);
  return one ? { at: one.at, person: one.person, words: one.text.words ?? '' } : null;
}
return { restsSince, laterFor, wroteLast };
})();
partsOfThisVersion['src/answers/domain/files.ts'] = await (async () => {
const { afterQuestions: afterQuestions, NO_QUESTIONS: NO_QUESTIONS } = partsOfThisVersion['src/questions/offers.ts'];
const { DAY: DAY, later: later } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { after: after, EMPTY: EMPTY, everyAnswer: everyAnswer } = partsOfThisVersion['src/answers/domain/book.ts'];
const { restsSince: restsSince } = partsOfThisVersion['src/answers/domain/left.ts'];
const { isUnsaid: isUnsaid } = partsOfThisVersion['src/answers/domain/state.ts'];
/** So long the files of a question stay at the desk after nothing more came of it. */
const KEPT_MS = 90 * DAY;
/** What was said to the coordinator, whose files stay as long as the talk. */
/** Every question and every answer with the files that it names. */
const naming = ({ answers, questions }       )                                                                         =>
  [...[...questions.questions.values()].map(({ asked }) => ({ item: asked.item, files: asked.shown.files, by: null })), ...everyAnswer(answers).map((by) => ({ item: by.text.item, files: [...by.question.shown.files, ...by.text.files]                   , by }))];
/** Whether nothing more came of this question since before that moment. */
function isOver({ answers, questions }       , item        , before        )          {
  const one = questions.questions.get(item);
  const since = one ? restsSince(answers, one.asked, one.ended?.at ?? null) : null;
  return since !== null && since < before;
}
const sums = (all                                       ) => all.flatMap(({ files }) => files.map(({ sha256 }) => sha256));
/** The files that nobody needs any more: those of a question go some time after its end, and those of the talk stay. */
function wornOut(books       , said                 , before        )                      {
  const over = new Set([...books.questions.questions.keys()].filter((item) => isOver(books, item, before)));
  const all = naming(books);
  const needed = new Set([...sums(all.filter(({ item }) => !over.has(item))), ...sums(said)]);
  return new Set(sums(all.filter(({ item }) => over.has(item))).filter((sha256) => !needed.has(sha256)));
}
/** The desk lists its files a little after its journals were read, and one may go meanwhile. */
const MARGIN_MS = DAY;
/** The files that have to lie at the desk and do not. `lie`: those that it has. An answer that was refused as it came may name files that nobody ever brought, so what it alone names is none of them. */
function lackedBy(books       , said                 , lie                     , now        )                     {
  const worn = wornOut(books, said, later(now, MARGIN_MS - KEPT_MS));
  const came = naming(books).filter(({ by }) => by === null || by.way.state !== 'refused' || isUnsaid(by.way));
  const all = [...came.flatMap(({ item, files }) => files.map((file) => ({ file, item: Number(item) }))), ...said.flatMap(({ files }) => files.map((file) => ({ file, item: null })))];
  const lacks = all.filter(({ file: { sha256 } }) => !lie.has(sha256) && !worn.has(sha256));
  return [...new Map(lacks.toReversed().map(({ file: { sha256, name }, item }) => [sha256, { sha256, name, item }])).values()].toReversed();
}
/** What has to lie at the desk before it writes this line. */
const broughtWith = ({ line }      )                  => 'question' in line ? line.question.shown.files : line.kind === 'given' ? line.answer.text.files : [];
const namedIn = ({ line }      )                  => 'answer' in line ? [...line.answer.question.shown.files, ...line.answer.text.files] : broughtWith({ line }        );
/** Every line about a question that ever named one of these files, in the order in which both journals were written. */
function about({ questions, answers }       , files                     )                  {
  const items = new Map                ();
  const itemIn = (line      )                => {
    if (!('answer' in line)) return 'item' in line ? line.item : 'id' in line ? items.get(`${line.id} ${line.person}`) ?? null : null;
    items.set(`${line.answer.id} ${line.answer.person}`, line.answer.text.item);
    return line.answer.text.item;
  };
  const asked = questions.flatMap((line)         => 'question' in line ? [{ of: 'questions', line, item: line.question.item }] : 'item' in line ? [{ of: 'questions', line, item: line.item }] : []);
  const given = answers.flatMap((line)         => { const item = itemIn(line); return item === null ? [] : [{ of: 'answers', line, item }]; });
  const theirs = new Set([...asked, ...given].filter((one) => namedIn(one).some(({ sha256 }) => files.has(sha256))).map(({ item }) => item));
  const all         = [];
  const [left, right] = [asked, given].map((some) => some.filter(({ item }) => theirs.has(item)))                    ;
  let next = 0;
  for (const one of left) { for (let two = right[next]; two && two.line.at < one.line.at; two = right[next]) { all.push(two); next += 1; } all.push(one); }
  return [...all, ...right.slice(next)];
}
/**
 * Which of these files the desk threw away by its own rule. A late reply or a changed answer wakes a question whose files went long ago, and from then on its last state names them again.
 * So every line is followed: a file may have gone when all that named it had been over for long enough, unless somebody brought it once more since.
 */
function wentByRule(lines       , said                 , files                     )                      {
  const went = new Set        ();
  let books        = { answers: EMPTY, questions: NO_QUESTIONS };
  for (const one of about(lines, files)) {
    const { at } = one.line;
    for (const sha256 of wornOut(books, said.filter((words) => words.at <= at), later(at, MARGIN_MS - KEPT_MS))) went.add(sha256);
    books = one.of === 'answers' ? { ...books, answers: after(books.answers, one.line) } : { ...books, questions: afterQuestions(books.questions, one.line) };
    for (const { sha256 } of broughtWith(one)) went.delete(sha256);
  }
  /** Words bring their files with them, and those stay. */
  for (const sha256 of sums(said)) went.delete(sha256);
  return went;
}
return { KEPT_MS, wornOut, lackedBy, wentByRule };
})();
partsOfThisVersion['src/answers/domain/maya.ts'] = await (async () => {
const { isFinal: isFinal } = partsOfThisVersion['src/questions/offers.ts'];
/** Only what one touch can settle and take back: no consent, no steps, no files. */
const isPickable = (one       )          => one.kind === 'decision' && !isFinal(one) && one.shown.files.length === 0;
/** Words of spaces alone say nothing. */
const saidIn = (words               )                => words === null || words.trim() === '' ? null : words;
/** A journal that cannot be read says so, or names its first bad line, as `unknown:3`. Later it may be whole again. */
const isLater = (code               ) => code === 'no-room' || code === 'no-disk' || code === 'cannot-read' || /:\d+$/.test(code ?? '');
/** By the code with which an answer was not taken. */
const whyNot = (code               )      =>
  code === 'answered' || code === 'used' ? 'answered' : code === 'changed' || code === 'gone' || code === 'bad-call' ? code : isLater(code) ? 'no-room' : 'page-only';
return { isPickable, saidIn, whyNot };
})();
partsOfThisVersion['src/answers/forms/maya.ts'] = await (async () => {
const { also: also, closed: closed, list: list, moment: moment, only: only, orNull: orNull, spelled: spelled, text: text, whole: whole, yesOrNo: yesOrNo } = partsOfThisVersion['src/shared/domain/closed.ts'];
const FORM = 1;
const form = only(FORM);
const id = spelled(/^[\w-]{16,64}$/);
const name = text(500);
const WHY = ['changed', 'gone', 'answered', 'page-only', 'too-late', 'no-room', 'no-search', 'bad-call']         ;
const WAITING = closed({ form, known: orNull(text(200)) });
const ANSWER = also(closed({ form, id, item: whole(0), print: text(200), pick: orNull(whole(1, 100)), words: orNull(spelled(/^[\s\S]{0,5000000}$/)) }), (one) => one.pick === null && (one.words === null || one.words.trim() === '') ? 'words' : null);
const TAKE_BACK = closed({ form, take_back: id });
const AGENTS = closed({ form, find: yesOrNo });
const REFUSED = closed({ form, ok: only(false), why: only(...WHY) });
const ANSWERED = closed({ form, ok: only(true), until: orNull(moment) });
const SAME = closed({ form, same: only(true) });
const OPTION = closed({ pick: whole(1), choice: text(2000), leads: text(20_000), recommended: orNull(text(20_000)) });
const WAIT = closed({
  item: whole(0), print: name, area: orNull(name), from: name, kind: name, title: text(100_000), short: name, stopped: yesOrNo,
  since: moment, by: orNull(moment), how: only('pick', 'page'), options: list(OPTION, 100), link: text(2000),
});
const WAITS = closed({ form, state: text(200), count: whole(0), waits: list(WAIT, 10_000) });
const ROW = closed({ environment: name, thread: name, computer: name, title: name, lead: yesOrNo, works: yesOrNo, asks: yesOrNo, talked: orNull(moment), closed: yesOrNo, silent: yesOrNo }, { area: orNull(name) });
const LISTED = closed({ form, groups: list(closed({ id: orNull(name), name: orNull(name), rows: list(ROW, 10_000) }), 10_000) });
return { FORM, WAITING, ANSWER, TAKE_BACK, AGENTS, REFUSED, ANSWERED, SAME, WAITS, LISTED };
})();
partsOfThisVersion['src/answers/forms/answers.ts'] = await (async () => {
const { BECAME: BECAME } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { anObject: anObject, isOf: isOf, isText: isText, isWhole: isWhole, isYesOrNo: isYesOrNo, listOf: listOf, oneOf: oneOf, orNull: orNull } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { linesOf: linesOf } = partsOfThisVersion['src/shared/domain/lines.ts'];
const { isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const FORM = 1;
const QUESTION = isOf({ desk: isText, area: isText, item: isText, project: isText, kind: isText, print: isText, since: isText, shown: anObject });
const TEXT = isOf({ desk: isText, area: isText, item: isText, print: isText, pick: orNull(isWhole), agreed: orNull(isText), words: orNull(isText), files: listOf(anObject), key: isText, at: isText });
const GIVEN = isOf({ id: isText, person: isText, question: QUESTION, text: TEXT, signed: isOf({ key: isText, proof: anObject }), about: orNull(isWhole), instead: orNull(isText) });
const ONCE = isOf({ on: isText, id: isText, sum: isText });
const NAMED         = { person: isText, id: isText };
const CAME         = { became: oneOf(...BECAME), on: orNull(isText), by: orNull(isText), thread: orNull(isOf({ id: isText, title: isText })), doubt: orNull(isText) };
const { write: writeLine, read: readLine } = linesOf      (FORM, {
  given: { answer: GIVEN, until: isText },
  refused: { answer: GIVEN, code: isText, first: orNull(isOf({ at: isText, person: isText, pick: orNull(isWhole) })) },
  sent: { ...NAMED, n: isWhole },
  letter: { ...NAMED, back: isYesOrNo, ...CAME },
  back: { ...NAMED, n: orNull(isWhole) },
  unsaid: NAMED, late: NAMED, opened: NAMED,
  used: { ...NAMED, once: ONCE, what: isText }, 'used-there': { ...NAMED, area: isText, once: ONCE, what: isText }, done: { ...NAMED, once: ONCE, known: isYesOrNo }, replied: { ...NAMED, once: ONCE, words: isText },
  later: { person: isText, item: isText, title: isText, until: isText },
  'later-told': { person: isText, item: isText, n: isWhole }, 'later-letter': { person: isText, item: isText, n: isWhole, ...CAME },
  now: { person: isText, item: isText },
  note: { ...NAMED, area: isText, what: isText },
  clear: { ...NAMED, n: isWhole }, 'clear-letter': { ...NAMED, ...CAME },
  'went-back': { copy: isMoment, last: isWhole },
});
return { FORM, writeLine, readLine };
})();
partsOfThisVersion['src/answers/offers.ts'] = await (async () => {

return { give: partsOfThisVersion['src/answers/acts/give.ts'].give, IN_HAND_MS: partsOfThisVersion['src/answers/acts/give.ts'].IN_HAND_MS, keepBack: partsOfThisVersion['src/answers/acts/give.ts'].keepBack, send: partsOfThisVersion['src/answers/acts/give.ts'].send, takeBack: partsOfThisVersion['src/answers/acts/give.ts'].takeBack, carriedAnswer: partsOfThisVersion['src/answers/acts/letters.ts'].carried, clears: partsOfThisVersion['src/answers/acts/letters.ts'].clears, did: partsOfThisVersion['src/answers/acts/letters.ts'].did, hasTaken: partsOfThisVersion['src/answers/acts/letters.ts'].hasTaken, reply: partsOfThisVersion['src/answers/acts/letters.ts'].reply, use: partsOfThisVersion['src/answers/acts/letters.ts'].use, answersReturned: partsOfThisVersion['src/answers/domain/return.ts'].returned, bringBack: partsOfThisVersion['src/answers/acts/put-off.ts'].bringBack, open: partsOfThisVersion['src/answers/acts/put-off.ts'].open, putOff: partsOfThisVersion['src/answers/acts/put-off.ts'].putOff, standBy: partsOfThisVersion['src/answers/acts/put-off.ts'].standBy, afterAnswers: partsOfThisVersion['src/answers/domain/book.ts'].after, answerIn: partsOfThisVersion['src/answers/domain/book.ts'].answerIn, answerNamed: partsOfThisVersion['src/answers/domain/book.ts'].answerNamed, NO_ANSWERS: partsOfThisVersion['src/answers/domain/book.ts'].EMPTY, endedBy: partsOfThisVersion['src/answers/domain/book.ts'].endedBy, everyAnswer: partsOfThisVersion['src/answers/domain/book.ts'].everyAnswer, filesWaitingFor: partsOfThisVersion['src/answers/domain/book.ts'].filesWaitingFor, isOfTheCopy: partsOfThisVersion['src/answers/domain/book.ts'].isOfTheCopy, wentBack: partsOfThisVersion['src/answers/domain/book.ts'].wentBack, isDecided: partsOfThisVersion['src/answers/domain/book.ts'].isDecided, isHeld: partsOfThisVersion['src/answers/domain/book.ts'].isHeld, isInTheWay: partsOfThisVersion['src/answers/domain/book.ts'].isInTheWay, standingOf: partsOfThisVersion['src/answers/domain/book.ts'].standingOf, KEPT_MS: partsOfThisVersion['src/answers/domain/files.ts'].KEPT_MS, lackedBy: partsOfThisVersion['src/answers/domain/files.ts'].lackedBy, wentByRule: partsOfThisVersion['src/answers/domain/files.ts'].wentByRule, wornOut: partsOfThisVersion['src/answers/domain/files.ts'].wornOut, laterFor: partsOfThisVersion['src/answers/domain/left.ts'].laterFor, wroteLast: partsOfThisVersion['src/answers/domain/left.ts'].wroteLast, held: partsOfThisVersion['src/answers/domain/state.ts'].held, isAskedBack: partsOfThisVersion['src/answers/domain/state.ts'].isAskedBack, isHere: partsOfThisVersion['src/answers/domain/state.ts'].isHere, isPickable: partsOfThisVersion['src/answers/domain/maya.ts'].isPickable, saidIn: partsOfThisVersion['src/answers/domain/maya.ts'].saidIn, whyNot: partsOfThisVersion['src/answers/domain/maya.ts'].whyNot, AGENTS: partsOfThisVersion['src/answers/forms/maya.ts'].AGENTS, ANSWER: partsOfThisVersion['src/answers/forms/maya.ts'].ANSWER, TAKE_BACK: partsOfThisVersion['src/answers/forms/maya.ts'].TAKE_BACK, WAITING: partsOfThisVersion['src/answers/forms/maya.ts'].WAITING, readAnswers: partsOfThisVersion['src/answers/forms/answers.ts'].readLine, writeAnswers: partsOfThisVersion['src/answers/forms/answers.ts'].writeLine };
})();
partsOfThisVersion['src/answers/views/carried.ts'] = await (async () => {
const { hasRight: hasRight, isComputer: isComputer, isOfArea: isOfArea, mayConfirm: mayConfirm } = partsOfThisVersion['src/people/offers.ts'];
const { answersOf: answersOf } = partsOfThisVersion['src/shared/both/answers.js'];
const { wayOf: wayOf } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { latest: latest } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { isInCopy: isInCopy, saysOf: saysOf } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { byMark: byMark, isOfTheCopy: isOfTheCopy, isStopped: isStopped, markOf: markOf, placedIn: placedIn, UNTIL_THERE: UNTIL_THERE, wentBack: wentBack } = partsOfThisVersion['src/answers/domain/book.ts'];
const { isClearing: isClearing, isGone: isGone } = partsOfThisVersion['src/answers/domain/state.ts'];
/** What goes with an answer that the copy held, wherever it goes. */
const copiedOf = (book      , one        ) => isOfTheCopy(book, one) ? saysOf(wentBack(book)) : {};
/** An answer as a computer gets it, with the signature under it. `by` took its place. One that was taken back before its agent had it is no answer any more, and nothing of it is left to show. */
function toldOf(book      , one        , next               )              {
  const { way, person, at, question, text, signed } = one;
  if (way.n === null || isGone(way)) return null;
  const replaced = next?.way.state === 'sent' ? { at: next.way.out ?? next.at, why: 'replaced' }          : null;
  const use = way.use && { at: way.use.at, on: way.use.area ?? way.use.on, what: way.use.area === null ? way.use.what : null, late: isStopped(book, one), done: way.use.done && { ...way.use.done, on: way.use.done.on === way.use.on ? way.use.area ?? way.use.on : way.use.done.on } };
  return { mark: markOf(one, way.n), person, at, question, proof: { text, signed }, ended: way.ended ? { at: way.ended, why: 'taken-back' } : replaced, use, replies: way.replies.slice(-100), ...copiedOf(book, one) };
}
/** The last ten answers to a question, the newest at the end. */
const answersTo = (who      , book      , item        )                  => !isComputer(who) ? [] :
  placedIn(book, item).flatMap(({ one, next }) => toldOf(book, one, next) ?? []).toSorted((one, other) => numberOf(one.mark) - numberOf(other.mark)).slice(-10);
const numberOf = (mark        ) => Number(mark.split('/')[1]);
/** The answer of this name, for the checker of the computer that acts by it or is told of it. */
function markedFor(who      , book      , mark        )              { const found = isComputer(who) ? byMark(book, mark) : null; return found && toldOf(book, found.one, found.by); }
/** Every answer of its area for a program on this computer, with the moment at which something last changed about it: it came, it was taken back, or another one took its place or gave that up again. */
const heardOf = (who      , book      )                                              => placedIn(book).flatMap(({ one, next }) => {
  const { way: { n, out, ended }, question: { area }, person, at } = one;
  if (!hasRight(who, 'answers') || !isOfArea(who, area) || n === null || out === null) return [];
  const moment = [ended, next?.way.out, next?.way.ended].reduce        ((last, at) => latest(last, at ?? last), out);
  /** Whoever heard of it before it was taken back has to hear that too, though nothing else of it is left. */
  const heard = toldOf(book, one, next) ?? (ended === null ? null : { mark: markOf(one, n), person, at, question: null, to: null, proof: null, ended: { at: ended, why: 'taken-back'          }, use: null, replies: [], ...copiedOf(book, one) });
  return heard ? [{ moment, heard }] : [];
});
/** How a consent stands for a computer of another area that has shown to know all that goes out with it. Its words leave their area only when it was given, for then whoever acts by it has to know them. */
function standsFor(who      , book      , { asked, ended }          )                                              {
  if (!mayConfirm(who, asked.area)) return null;
  if (ended !== null) return { stands: 'over', at: ended.at, answer: null };
  const back = wentBack(book);
  if (back !== null && isInCopy(back, asked.item)) return { stands: 'over', at: back.at, answer: null };
  const last = placedIn(book, asked.item).filter(({ one, next }) => one.text.print === asked.print && toldOf(book, one, next) !== null).toSorted((one, other) => (one.one.way.n ?? 0) - (other.one.way.n ?? 0)).at(-1);
  /** Within its ten seconds a later one may still be taken back, and until then nobody acts by the one before. */
  if (!last || last.by !== null) return { stands: 'waits', at: null, answer: null };
  const { way, text, signed, person, at } = last.one;
  if (way.state === 'taken-back') return { stands: 'taken-back', at: way.ended, answer: null };
  if (text.pick !== 1) return { stands: text.pick === null ? 'words' : 'refused', at, answer: null };
  if (way.use && way.use.on !== who.computer) return { stands: 'begun', at: way.use.at, answer: null };
  return { stands: 'agreed', at, answer: { mark: markOf(last.one, way.n ?? 0), person, at, proof: { text, signed } } };
}
/** What stands in a list beside a question that was answered. */
function shortFor(who      , book      , item        ) {
  const last = answersTo(who, book, item).findLast(({ ended }) => ended === null);
  if (!last) return null;
  const { mark, person, at, question, proof, went_back: back } = last;
  const { pick, words } = proof.text                             ;
  const option = pick === null ? undefined : answersOf(question)[pick - 1]                                                  ;
  return { mark, person, at, choice: option?.choice ?? option?.code ?? null, words, ...back ? { went_back: back } : {} };
}
/** The letters that say that a question was put off, as long as that lasts. */
const waitsFor = (who      , book      , questionOf                                   , now        )                    => book.later.flatMap(({ item, at, until, letter })           => {
  const [asked, isMoment] = [questionOf(item), until !== UNTIL_THERE];
  if (!letter || letter.post.state === 'ended' || !asked?.thread || asked.on !== who.computer || asked.ended !== null || (isMoment && until <= now)) return [];
  return [{ kind: 'later', mark: `${item}/${letter.n}`, at, to: asked.thread, way: wayOf(letter.post), item: Number(item), until: isMoment ? until : null }];
});
/** The hour of the answer whose place this one takes, which its computer says in the letter. Beside no signature it is no part of anything that was said, and a computer of the version before passes over it. */
const replacing = ({ before, signed }        , told      )       => before && signed.key === 'none' ? { ...told, proof: { text: told.proof.text, signed: { ...told.proof.signed, replaces: before.text.at } } } : told;
/** Beside no signature, as `replaces` is: the person has nothing more to say. A computer of the version before says that the answer counts. */
const standing = ({ way: { over, cleared }, signed }        , told      )       => over === 'closed' && cleared && signed.key === 'none' ? { ...told, proof: { text: told.proof.text, signed: { ...told.proof.signed, stands: cleared.post.at } } } : told;
/** The letters that this computer has to carry, the oldest first. That something was taken back goes only behind the answer itself. */
function lettersFor(who      , book      , questionOf                                   , now        )                    {
  const all = placedIn(book).flatMap(({ one, next })           => {
    const { way: { post, back, cleared }, text: { item }, person, question } = one;
    const asked = questionOf(item);
    if (!asked?.thread || asked.on !== who.computer || !post) return [];
    const [to, answer] = [asked.thread, toldOf(book, one, next)];
    if (post.state !== 'ended') return answer && !(one.way.state === 'taken-back' && post.state === 'waits') ? [{ kind: 'answer', mark: answer.mark, at: one.at, to, way: wayOf(post), answer: replacing(one, answer) }] : [];
    if (answer && answer.ended === null && cleared && isClearing(one.way)) return [{ kind: 'clear', mark: markOf(one, cleared.n), at: cleared.post.at, to, way: wayOf(cleared.post), answer: standing(one, answer), of: answer.mark }];
    return answer && back && back.post.state !== 'ended' ? [{ kind: 'back', mark: markOf(one, back.n), at: one.way.ended ?? one.at, to, way: wayOf(back.post), item: Number(item), title: question.shown.text, person, of: answer.mark }] : [];
  });
  return [...all, ...waitsFor(who, book, questionOf, now)].toSorted((one, other) => one.at.localeCompare(other.at));
}
return { answersTo, markedFor, heardOf, standsFor, shortFor, lettersFor };
})();
partsOfThisVersion['src/answers/views/log.ts'] = await (async () => {
const { isOwn: isOwn, maySee: maySee, whoseOf: whoseOf } = partsOfThisVersion['src/people/offers.ts'];
const { unwritten: unwritten } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { HOUR: HOUR, later: after } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { byMark: byMark, endedBy: endedBy, hasLeft: hasLeft, wentBack: wentBack } = partsOfThisVersion['src/answers/domain/book.ts'];
const { doubtNow: doubtNow, hasAnswered: hasAnswered, isAskedBack: isAskedBack, isGone: isGone, isUnsure: isUnsure, isUnsaid: isUnsaid, stateOf: stateOf } = partsOfThisVersion['src/answers/domain/state.ts'];
/** The computer on which a question was asked, by its name, and since when it says nothing, or null while it speaks. */
/** Whether this file was here and is no longer, by its sum. */
/** Whether a key counts on a computer now. */
/** So long an answer lies here, fetched by nobody, before a line above the talk says it. What came of one that was fetched only its agent can say. */
const UNFETCHED_MS = HOUR;
/** `gone`: its files that do not lie here any more, by their sums. */
function standsOpen(question       , isGone        ) {
  const gone = question.shown.files.map(({ sha256 }) => sha256).filter(isGone);
  return { ...question, now: { later: null, ...gone.length ? { gone } : {} } };
}
const namesOf = (files                             ) => files.map(({ name }) => ({ name }));
/** The name of a computer is only for the person who runs the page. */
const computer = (who      , on               ) => who.runsThePage ? on : null;
/** What became of an answer that has left: since when it lies in the thread, and what was done by it. */
function saidOf({ way: { post, use, late } }        ) {
  if (post?.state !== 'ended') return null;
  const done = use?.done ?? null;
  return { at: post.at, thread: post.thread !== null, ...use ? { begun: use.at, ...use.area === null ? {} : { by_area: use.area } } : {}, ...done?.known ? { done: done.at } : {}, lost: done?.known === false, too_late: late };
}
/** Why a letter lies here: its computer says nothing, or no thread of its agent is open there. */
function heldOf(who      , { way: { state, post } }        , { on, silent }                     ) {
  if (state !== 'sent' || post?.state !== 'waits') return null;
  if (silent !== null) return { why: 'silent', on: computer(who, on), since: silent };
  const lost = unwritten(post);
  return lost && { ...lost, on: null };
}
function entryOf(who      , one        , askedOn         , isGone        , counts        , now        ) {
  const { text, way, before, question } = one;
  const { on = null, at = null } = way.post ?? {};
  const doubt = doubtNow(way.post, (there) => counts(there, text.key));
  const first = way.first;
  return {
    kind: 'answer', id: one.id, project: question.project, item: text.item, question: standsOpen(question, isGone), pick: text.pick, words: text.words, files: namesOf(text.files), about: one.about, at: one.at,
    state: isUnsure(way, now) ? 'unsure'          : stateOf(way), until: way.until, code: way.state === 'taken-back' ? null : way.code, said: first ?? saidOf(one), held: heldOf(who, one, askedOn(text.item)),
    signed: doubt === null, not_signed: doubt === null ? null : { why: doubt, on: computer(who, on), since: at, at }, replies: way.replies, ...way.over ? { over: way.over } : {}, ...way.cameBack ? { came_back: way.cameBack } : {},
    before: before && { pick: before.text.pick, words: before.text.words, at: before.at, signed: doubtNow(before.way.post, (there) => counts(there, before.text.key)) === null }, key: isUnsaid(way) ? text.key : null,
  };
}
/** The part of the talk that is about answers, and what must not be missed of it. */
function answersFor(who      , book      , askedOn         , read                           , isFileGone        , counts        , now        , withdrawn                                                               = () => null) {
  const own = book.answers.filter((one) => isOwn(who, one.person) && !isGone(one.way) && !hasLeft(one));
  const shown = own.map((one) => entryOf(who, one, askedOn, isFileGone, counts, now));
  const later = book.later.filter(({ person, until }) => isOwn(who, person) && (until > now || until === 'computer'));
  const isUnfetched = ({ way: { state, post }, at }        ) => state === 'sent' && post?.state === 'waits' && after(at, UNFETCHED_MS) <= now;
  const back = wentBack(book);
  /** An answer in words, or one that was answered, is not settled, so its person hears why the question went. */
  const unsettled = [...new Map(own.map((one) => [one.text.item, one])).values()].filter(({ text, way }) => text.pick === null || way.replies.length > 0);
  const news = [
    ...unsettled.flatMap(({ id, text, question }) => { const end = withdrawn(text.item); return end ? [{ id: `withdrawn ${text.item} ${end.at}`, code: 'withdrawn', title: question.shown.text, entry: id, at: end.at, reason: end.says }] : []; }),
    ...back === null ? [] : [{ id: `went-back ${back.at}`, code: 'went-back', title: '', at: back.copy }],
    ...shown.filter(({ state, code, key }) => state === 'refused' && code !== null && key === null).map((one) => ({ id: `lost ${one.id}`, code: 'does-not-count', title: one.question.shown.text, entry: one.id, at: one.at, weak: one.code !== 'answered' })),
    ...own.filter(isUnfetched).map(({ id, question, at }) => ({ id: `unread ${id}`, code: 'not-read', title: question.shown.text, entry: id, at })),
  ].filter(({ id }) => !read(id));
  return {
    log: [...shown, ...later.map(({ item, title: of, at, until }) => ({ kind: 'put-off', id: `later ${item} ${at}`, at, item, title: of, until }         ))],
    news,
    /** How the questions ended that somebody has answered. Whoever gave the answer hears from which device. */
    ended: book.answers.filter((one) => hasAnswered(one.way) && maySee(who, one.question) && (isOwn(who, one.person) || one.way.state === 'sent')).map(({ person, text, at, way }) => ({ item: text.item, print: text.print, why: 'answered', person, ...isOwn(who, person) ? { key: text.key } : {}, pick: text.pick, at, ...way.over ? { over: way.over } : {} })),
  };
}
/** Which questions stand out of sight for this person, and until when others were put off. */
function ownFor(who      , book      , now        ) {
  const mine = book.answers.filter((one) => isOwn(who, one.person));
  return {
    /** One that did not count stays away until the person has seen why. One that never left the desk hides nothing: its question waits again, unless the answer stands there whose place it was to take. Another print is another question. */
    hides({ item, print }       ) {
      const by = endedBy(book, { item, print });
      return (by !== null && !isAskedBack(by.way)) || mine.some((one) => one.text.item === item && one.text.print === print && !isAskedBack(one.way) && (hasAnswered(one.way) || (one.way.state === 'refused' && !isUnsaid(one.way) && !one.opened)));
    },
    gave: (mark        ) => { const one = byMark(book, mark)?.one; return one && isOwn(who, one.person) ? one.at : null; },
    later: (asked       ) => book.later.find((one) => one.person === whoseOf(who, asked) && one.item === asked.item && (one.until > now || one.until === 'computer'))?.until ?? null,
  };
}
return { answersFor, ownFor };
})();
partsOfThisVersion['src/answers/views/sent.ts'] = await (async () => {
const { isOwn: isOwn, maySee: maySee } = partsOfThisVersion['src/people/offers.ts'];
const { everyAnswer: everyAnswer } = partsOfThisVersion['src/answers/domain/book.ts'];
/** Whether this file was here and is no longer, by its sum. */
/** What agents sent on a consent of this person, the latest on top. `done` is the hour at which the agent said that it went out, and null until it has. `lost`: nobody knows whether it did. */
function sentFor(who      , book      , isFileGone        ) {
  return everyAnswer(book).flatMap(({ id, person, at, question, text, way }) => {
    const { agree } = question.shown;
    const { use } = way;
    if (!isOwn(who, person) || !maySee(who, question) || question.kind !== 'consent' || text.pick !== 1 || agree === null || use === null) return [];
    return [{
      id: `${text.item} ${id}`, item: text.item, project: question.project, area: question.area, title: question.shown.text, to: agree.to, place: agree.place, text: agree.text,
      files: question.shown.files.filter(({ goes_out: goes }) => goes === true).map(({ name, sha256, bytes, type, says }) => ({ name, sha256, bytes, type, says, gone: isFileGone(sha256) })),
      agreed: at, begun: use.at, done: use.done?.known === true ? use.done.at : null, lost: use.done?.known === false,
    }];
  }).toSorted((one, other) => Date.parse(other.done ?? other.begun) - Date.parse(one.done ?? one.begun));
}
return { sentFor };
})();
partsOfThisVersion['src/answers/views/maya.ts'] = await (async () => {
const { waitsFor: waitsFor } = partsOfThisVersion['src/shared/both/answers.js'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isPickable: isPickable } = partsOfThisVersion['src/answers/domain/maya.ts'];
const { FORM: FORM } = partsOfThisVersion['src/answers/forms/maya.ts'];
function waitOf(who      , one         , address        ) {
  const how = isPickable(one) ? 'pick'          : 'page'         ;
  return {
    item: Number(one.item), print: one.print, area: one.area === (who.areas[0] ?? null) ? null : one.area, from: one.project, kind: one.kind,
    title: one.shown.text, short: one.shown.short, stopped: one.shown.stands !== null, since: one.since, by: one.shown.by, how,
    options: how === 'pick' ? one.shown.options.map(({ choice, leads, recommended }, n) => ({ pick: n + 1, choice, leads, recommended })) : [],
    link: new URL(`/#question/${one.item}`, address).href,
  };
}
/** What waits for this person, as the page counts it and in its order. `known` is the state that the caller has already. */
function waitingSaid(who      , waiting                    , address        , known               ) {
  const waits = waiting.filter((one) => waitsFor(one, who.name)).map((one) => waitOf(who, one, address));
  const state = sumOf(JSON.stringify(waits));
  return state === known ? { form: FORM, same: true } : { form: FORM, state, count: waits.length, waits };
}
const takenSaid = (_who      , until               ) => ({ form: FORM, ok: true, until });
const notTaken = (_who      , why     ) => ({ form: FORM, ok: false, why });
return { waitingSaid, takenSaid, notTaken };
})();
partsOfThisVersion['src/calls/domain/book.ts'] = await (async () => {
const { wallOf: wallOf } = partsOfThisVersion['src/shared/both/hours.js'];
/** Why somebody is called. `row` names what it is about, as the page names it, and `mark` which wording of it. `alone`: it is no question, so it is never counted together with others. `alarm`: something is broken, and is told together with whatever else is. */
/** `over`: it waits no more. Its notification goes with the next call, and when it comes back it is new. */
/** One browser of a person that wants to be called, in the zone where it was last open. After a service refused, nobody calls there until the person switches it on again. */
function isZone(zone         )                 {
  if (typeof zone !== 'string') return false;
  try { return wallOf(0, zone).year > 0; } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}
/** What a device was not called for yet. */
const newOf = ({ called }        , reasons                   )                    => reasons.filter((reason) => !reason.again && !called.some(({ row, mark, over }) => row === reason.row && mark === reason.mark && !over));
const asCalled = ({ row, mark }        )         => ({ row, mark, over: false });
const add = (book      , { reasons, ...one }                                                                     )       => [
  /** A browser that has lost its memory comes under another name to the same address. */
  ...book.filter(({ id, to }) => id !== one.id && to.endpoint !== one.to.endpoint),
  /** What waits already stands on the page that is open there. */
  { ...one, refused: false, called: book.find(({ id, to }) => id === one.id || to.endpoint === one.to.endpoint)?.called ?? reasons.map(asCalled) },
];
const without = (book      , id        )       => book.filter((one) => one.id !== id);
const change = (book      , { id, to }        , how                                  )       => book.map((one) => one.id === id && one.to.endpoint === to.endpoint ? { ...one, ...how(one) } : one);
const refusedAt = (book      , callee        )       => change(book, callee, () => ({ refused: true }));
/** `told`: the device has heard which of the earlier ones are over. */
const calledFor = (book      , callee        , reasons                   , told                    = [])       => change(book, callee, ({ called }) => ({ called: [...called.filter(({ row }) => !told.includes(row) && !reasons.some((one) => one.row === row)), ...reasons.map(asCalled)] }));
/** What waits no more is over. `unheard`: the rows of which nobody knows yet. */
function overIn(book      , callee        , reasons                   , unheard                   )       {
  const isOver = ({ row }        ) => !unheard.includes(row) && !reasons.some((one) => one.row === row);
  return change(book, callee, ({ called }) => ({ called: called.map((one) => ({ ...one, over: one.over || isOver(one) })) }));
}
return { isZone, newOf, add, without, refusedAt, calledFor, overIn };
})();
partsOfThisVersion['src/calls/domain/call.ts'] = await (async () => {
const { marked: marked } = partsOfThisVersion['src/shared/both/letters.js'];
const { own: own } = partsOfThisVersion['src/shared/both/own.js'];
/** The sentences that a call needs. Whoever puts the desk together hands them in. */
/** What the worker of the page reads: `item` is what a touch opens, and `waits` the number on the icon. */
const filled = (sentence        , values                                           ) => sentence.replace(/\{(\w+)\}/g, (hole, name) => `${own(values, name) ?? hole}`);
/** So much of a text a device shows at most. What cannot be seen or turns the writing is marked there as on the page. */
const LONGEST = 300;
const cut = (text        ) => { const whole = marked(text); const letters = [...whole]; return letters.length > LONGEST ? `${letters.slice(0, LONGEST - 1).join('')}…` : whole; };
/** A service takes no long text, and a device shows no more than a few notifications. */
const OVER_MOST = 20;
/** Several questions are one call, and so is all that is broken. Whatever is neither stands alone. `replaces`: of two with the same word a device that was switched off gets only the later one. */
function callsOf(reasons                   , { waits, over }                                            , { name, waits: { many }, broken }           )                                                                                  {
  const [questions, alarms] = [reasons.filter(({ alone, alarm }) => !alone && !alarm), reasons.filter(({ alarm }) => alarm)];
  const each = [...reasons.filter(({ alone }) => alone).map((one) => [one]), questions, alarms].filter(({ length }) => length > 0);
  return each.map((these) => {
    const isBroken = these === alarms;
    const [first] = these;
    const about = these.length === 1 && first ? { title: cut(first.title), text: cut(first.text), item: first.row } : { title: name, text: isBroken ? filled(broken.many, { n: these.length }) : filled(many, { n: waits }), item: null };
    return { replaces: about.item ?? (isBroken ? 'broken' : 'questions'), said: { ...about, waits, over: over.slice(-OVER_MOST) }, urgent: these.some(({ urgent }) => urgent), reasons: these };
  });
}
return { filled, callsOf };
})();
partsOfThisVersion['src/calls/forms/calls.ts'] = await (async () => {
const { isOf: isOf, isText: isText, isYesOrNo: isYesOrNo, listOf: listOf } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { isZone: isZone } = partsOfThisVersion['src/calls/domain/book.ts'];
const FORM = 1;
const isBook = isOf({ devices: listOf(isOf({ id: isText, to: isOf({ endpoint: isText, keys: isOf({ p256dh: isText, auth: isText }) }), zone: isZone, refused: isYesOrNo, called: listOf(isOf({ row: isText, mark: isText, over: isYesOrNo })) })) });
const writeCalls = (book      ) => `${JSON.stringify({ form: FORM, devices: book }, null, 1)}\n`;
function readCalls(text        )               {
  let said                                              ;
  try { said = JSON.parse(text); } catch { return refuse('damaged-file'); }
  return said?.form === FORM && isBook(said) ? done(said.devices        ) : refuse('damaged-file');
}
return { FORM, writeCalls, readCalls };
})();
partsOfThisVersion['src/calls/acts/call.ts'] = await (async () => {
const { MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { add: add, calledFor: calledFor, newOf: newOf, overIn: overIn, refusedAt: refusedAt, without: without } = partsOfThisVersion['src/calls/domain/book.ts'];
const { callsOf: callsOf } = partsOfThisVersion['src/calls/domain/call.ts'];
const { readCalls: readCalls, writeCalls: writeCalls } = partsOfThisVersion['src/calls/forms/calls.ts'];
const FILE = 'calls.json';
/** So long a service keeps a call for a device that is switched off. */
const LIVES_S = 24 * 3600;
/** What the device finds out about the person behind it: null for one whose key counts no more. */
/** What came of calling one device, for whoever has to find out afterwards whether it was called. `open`: the page was open there. */
/** Who wants to be called, and for what each was called. A file that cannot be read stays as it is: nobody is called then, and every switch stands off. */
async function openCalls({ store, push, clock, tells }                                                                               , says           ) {
  const came = await store.get(FILE);
  const read = came === 'could not ask' ? refuse('cannot-read') : came === 'nothing there' ? done      ([]) : readCalls(came.text);
  let book       = read.ok ? read.value : [];
  let last                   = Promise.resolve();
  /** One change after the other. What a device was called for counts here though the disk did not take it, or it would be called every minute. */
  function change(how                      , onDisk         )                        {
    const step = async () => {
      if (!read.ok) return read;
      const next = how(book);
      if (JSON.stringify(next) === JSON.stringify(book)) return done(null);
      const written = await store.put(FILE, writeCalls(next));
      if (written === 'written' || !onDisk) book = next;
      return written === 'written' ? done(null) : refuse(written === 'no room' ? 'no-room' : 'no-disk');
    };
    const mine = last.then(step, step);
    last = mine;
    return mine;
  }
  /** Since when each new thing waits for a device. For a minute the desk gathers what comes. */
  const noticed = new Map                             ();
  /** Whose service gave no answer the last time. It is asked again all the while, and that is told once. */
  const silent = new Set        ();
  async function calls(callee        , { reasonsOf, lookedAt, unheard }        )                {
    const mine = reasonsOf(callee.id, callee.zone);
    if (mine === null) { await change((all) => without(all, callee.id), false); return; }
    const { reasons, waits } = mine;
    await change((all) => overIn(all, callee, reasons, unheard), false);
    const now = book.find(({ id }) => id === callee.id);
    const fresh = now && !now.refused ? newOf(now, reasons) : [];
    const [before, at] = [noticed.get(callee.id), clock.passed()];
    const nameOf = ({ row, mark }        ) => JSON.stringify([row, mark]);
    const sinceOf = (one        ) => before?.get(nameOf(one)) ?? at;
    noticed.set(callee.id, new Map(fresh.map((one) => [nameOf(one), sinceOf(one)])));
    if (!now || fresh.length === 0) return;
    /** A page asks only while somebody sees it, so whatever it has got since then needs no call. */
    const isSeen = (one        ) => !one.inTalk && lookedAt(callee.id) > sinceOf(one);
    const seen = fresh.filter(isSeen);
    if (seen.length > 0) { await change((all) => calledFor(all, now, seen), false); tells('open'); }
    const due = fresh.filter((one) => !isSeen(one));
    if (!due.some((one) => at - sinceOf(one) >= MINUTE)) return;
    const over = now.called.filter((one) => one.over).map(({ row }) => row);
    for (const { said, urgent, replaces, reasons: these } of callsOf(due, { waits, over }, says)) {
      const sent = await push.send(now.to, { text: JSON.stringify(said), lives: LIVES_S, urgent, replaces });
      if (sent === 'could not ask') { if (!silent.has(callee.id)) tells('silent'); silent.add(callee.id); return; }
      silent.delete(callee.id);
      tells(sent);
      if (sent === 'gone') { await change((all) => all.filter(({ to }) => to.endpoint !== now.to.endpoint), false); return; }
      if (sent === 'refused') { await change((all) => refusedAt(all, now), false); return; }
      await change((all) => calledFor(all, now, these, said.over), false);
    }
  }
  return {
    get book() { return book; },
    /** This browser wants to be called. One that has lost its memory comes under another name with the same keys; whoever has only the address of somebody's browser takes nobody off the list. */
    add: (one                                                                      )                        =>
      book.some(({ to }) => to.endpoint === one.to.endpoint && !(to.keys.p256dh === one.to.keys.p256dh && to.keys.auth === one.to.keys.auth)) ? Promise.resolve(refuse('bad-call')) : change((all) => add(all, one), true),
    remove: (id        ) => change((all) => without(all, id), true),
    /** Calls every device for which something new waits. */
    async round(around        )                { await Promise.all(book.map((one) => calls(one, around))); },
  };
}
return { openCalls };
})();
partsOfThisVersion['src/calls/domain/device.ts'] = await (async () => {
const { createPublicKey: createPublicKey } = await import('node:crypto');
/** What a browser gives out when a person lets it call them, as `PushSubscription.toJSON()` writes it: where to send, and with what to encrypt. */
/** The services of the makers of the browsers. Apple gives every device a name below its own. */
const SERVICES = ['fcm.googleapis.com', 'updates.push.services.mozilla.com'];
const BELOW = '.push.apple.com';
const LONGEST = 1000;
const bytesOf = (text         ) => (typeof text === 'string' ? Buffer.from(text, 'base64url') : null);
function isPoint(text         )          {
  const point = bytesOf(text);
  if (point?.length !== 65 || point[0] !== 4) return false;
  try {
    return createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: point.toString('base64url', 1, 33), y: point.toString('base64url', 33) } }).type === 'public';
  } catch (error) {
    if ((error                      ).code === 'ERR_CRYPTO_INVALID_JWK') return false;
    throw error;
  }
}
/** Whoever names a device says where this computer sends something. So it may only be a service that wakes phones, at its own door. */
function isAtService(endpoint         )          {
  if (typeof endpoint !== 'string' || endpoint.length > LONGEST) return false;
  const at = URL.parse(endpoint);
  return at?.protocol === 'https:' && at.port === '' && at.username === '' && at.password === '' && (SERVICES.includes(at.hostname) || at.hostname.endsWith(BELOW));
}
function isDevice(one         )                {
  const { endpoint, keys } = (one ?? {})                                                                       ;
  return isAtService(endpoint) && isPoint(keys?.p256dh) && bytesOf(keys?.auth)?.length === 16;
}
return { isDevice };
})();
partsOfThisVersion['src/calls/offers.ts'] = await (async () => {

return { openCalls: partsOfThisVersion['src/calls/acts/call.ts'].openCalls, isZone: partsOfThisVersion['src/calls/domain/book.ts'].isZone, filled: partsOfThisVersion['src/calls/domain/call.ts'].filled, isDevice: partsOfThisVersion['src/calls/domain/device.ts'].isDevice, readCalls: partsOfThisVersion['src/calls/forms/calls.ts'].readCalls, writeCalls: partsOfThisVersion['src/calls/forms/calls.ts'].writeCalls };
})();
partsOfThisVersion['src/calls/views/reasons.ts'] = await (async () => {
const { mayAnswer: mayAnswer, maySee: maySee } = partsOfThisVersion['src/people/offers.ts'];
const { waitsFor: waitsFor } = partsOfThisVersion['src/shared/both/answers.js'];
const { wallOf: wallOf } = partsOfThisVersion['src/shared/both/hours.js'];
const { filled: filled } = partsOfThisVersion['src/calls/domain/call.ts'];
const { HOUR: HOUR, later: later, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What the other areas made for this person, each by a view of its own. */
/** Replies that follow each other within so long are one call. */
const ONE_CALL_MS = 10 * MINUTE;
/** So long a reply can still call. */
const REPLY_CALLS_MS = 24 * HOUR;
const burstOf = (replies                           , cameBack         ) => replies.reduce((first, { at }) => first === '' || at === cameBack || at >= later(first, ONE_CALL_MS) ? at : first, '');
/** Everything for which this person can be called now, with the number that stands on the icon. */
function reasonsFor(who      , { waits, log, alarms, answered = [] }       , says           , zone        , at        )                                                {
  const now = waits.filter((one) => one.now.later === null && maySee(who, one));
  const mine = now.filter((one) => mayAnswer(who, one));
  const hour = (moment        ) => { const at = wallOf(moment, zone); return `${at.hour}:${String(at.minute).padStart(2, '0')}`; };
  /** Of another area only its name is said, for a notification lies open on a table. */
  const saysOf = ({ area, project, shown }                                          ) => area === who.areas[0] ? { title: project, text: [shown.short, shown.stands_short].filter(Boolean).join('\n') } : { title: area, text: says.waitsForYou };
  /** Only what was said to their latest answer to a question. */
  const latest = new Map(log.flatMap((one) => one.question ? [[one.question.item, { question: one.question, replies: one.replies ?? [], over: one.over !== undefined, cameBack: one.came_back }]         ] : []));
  /** What was said to another wording is not about the question as it waits now, and that one has to call. */
  const isReworded = ({ item, print }                                 ) => waits.some((one) => one.item === item && one.print !== print);
  const replied = [...latest.values()].filter(({ question, replies }) => maySee(who, question) && !isReworded(question) && (replies.at(-1)?.at ?? '') > later(at, -REPLY_CALLS_MS)).map(({ question, replies, over, cameBack }) => ({ row: question.item, mark: `${question.print} ${burstOf(replies, cameBack)}`, ...saysOf(over ? { ...question, shown: { ...question.shown, stands_short: null } } : question), urgent: false, alone: !mine.some((one) => one.item === question.item) }));
  const questions = mine.filter((one) => !replied.some(({ row }) => row === one.item)).map((one) => ({ row: one.item, mark: one.print, ...saysOf(one), urgent: one.shown.stands !== null, alone: false, again: log.some(({ key, replies = [], question }) => (Boolean(key) || replies.length > 0) && question?.item === one.item && question.print === one.print) }));
  /** The first line is what they read on the device. */
  const broken = alarms.filter(({ over, opened }) => over === null && opened === null).map(({ id, area, from, text, own }) => ({ row: id, mark: id, ...own ? { title: from, text: text.trim().split('\n')[0] ?? '' } : { title: area, text: says.broken.one }, urgent: true, alone: false, alarm: true          }));
  /** Of another area only its name is said, as of a question there. */
  const talked = answered.map(({ mark, title, area = null, talk, burst }) => ({ row: `talk ${mark} ${talk}`, mark: burst, ...area === null ? { title, text: says.answeredYou } : { title: area, text: says.agentAnswered }, urgent: false, alone: true, inTalk: true          }));
  return { reasons: [...replied, ...talked, ...questions, ...broken], waits: waits.filter((one) => maySee(who, one) && waitsFor(one, who.name)).length };
}
return { reasonsFor };
})();
partsOfThisVersion['src/calls/views/switch.ts'] = await (async () => {
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
/** What the page needs for its switch: the key to which a browser subscribes, and by its sum what this desk has of this browser. `lost` is one that a service has refused. */
function switchFor(_who      , book      , key        , place                     = undefined) {
  const mine = book.find(({ id }) => id === place);
  const sum = mine ? sumOf(`${mine.to.endpoint}\n${mine.zone}`) : null;
  return { key, has: mine?.refused === false ? sum : null, lost: mine?.refused === true ? sum : null };
}
return { switchFor };
})();
partsOfThisVersion['src/computers/domain/order.ts'] = await (async () => {
const { MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What became of something that a person asked of the computers. Once the computers show it, it is gone from here. `taken`: Engine Room says that it did it, and the computers do not show it. `still-held`: it let them in, and something holds them all the same. */
/** `from` and `sent` count by the time that runs whatever the clock on the wall was set to. `isOut` while Engine Room has it and has not answered. `code` is why it was turned down. */
/** The last thing that Engine Room said. `standing` comes with the hour for which it held, and stays when nobody answers any more. */
/** So long the desk goes on about an order, and so long it says how it ended. */
const [GOES_ON_MS, SAID_FOR_MS] = [MINUTE, 11 * MINUTE];
const OPEN                    = ['under-way', 'nobody-knows'];
const isOpen = (order       , passed        ) => OPEN.includes(order.became) && passed - order.from < GOES_ON_MS;
/** After a minute an order ends without an answer. What is still out may yet happen, so it has no end. */
function endOf(order       , passed        )               {
  if (order.isOut) return order;
  if (passed - order.from >= SAID_FOR_MS) return null;
  return !OPEN.includes(order.became) || isOpen(order, passed) ? order : { ...order, became: 'lapsed' };
}
/** An answer that was lost is worth one more try, once it is read that nothing came of the first. */
const isWorthOneMore = (order       ) => order.became === 'nobody-knows' && order.sent === 1;
return { isOpen, endOf, isWorthOneMore };
})();
partsOfThisVersion['src/computers/domain/standing.ts'] = await (async () => {
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What Engine Room said of the computers at one moment, and no more of it than the page draws. A word that this version does not know stays the word that came; null is what was not said. */
/** A job that was cut into parts. `running` names the computer of each part that runs, and null where it may not be named. */
/** `needs`, `free`: how many cores the job needs there and how many are free, where only they are missing. */
/** `since` is when the job was handed in, and not when what it waits for began. */
/** `on`: only these of a group, none where they may not be named, and null for all of it. */
/** How many cores there are and what uses them. `used` is null when nobody knows it, and then no part of it is known either. */
/** How many cores jobs may have on the processor, in each of two modes. `by`: `seen` when nobody has said a word, else who has, until `until`. */
/** Computers that share one processor, and stand still together. What may not be seen comes as a count. Without a word about what holds them `held` is null. */
/** By whom and since when renting was switched as it is now. */
/** `renewsAt`: when the renting service begins to count its month anew. */
/** What a person has said of a project for a while. `project` is null for one that may not be named here. */
/** A project that keeps off the computer `on`, and why. */
/** Jobs that wait for the same reason. `on` is null when it is no single computer. */
/** How all of it stands, in one word, and why. */
/** The pause of everything. `stops`: how many computers it stops that may not be named here. */
/** The last four are null where Engine Room does not say them yet. */
/** What Engine Room answers to a question or an act: how the computers stand, a refusal by its code, or a form that this version cannot read. */
/** The word that the card showed as this was asked. Another one that holds now is neither ended nor replaced unseen. */
/** What a program of Engine Room is asked to do. */
/** Two acts about the same thing: the later one takes the place of the earlier. */
const isModeAct = (act     )                 => 'group' in act && act.do !== 'pause' && act.do !== 'resume';
const isFirstAct = (act     )                  => act.do === 'first' || act.do === 'first-end';
/** These carry what the page showed, and no other word is ended or replaced. */
const isWordAct = (act     )                                       => isModeAct(act) || isFirstAct(act) || act.do === 'avoid-end';
/** About one group or one project, and so nothing that is done during a pause of everything. */
const isAboutOne = (act     ) => 'group' in act || 'project' in act;
const aboutOf = (act     ) => (isFirstAct(act) ? 'first' : act.do === 'avoid-end' ? `avoid ${act.computer} ${act.project}` : 'group' in act ? `${isModeAct(act) ? 'mode' : 'group'} ${act.group}` : act.do === 'pause-all' || act.do === 'resume-all' ? 'everything' : 'renting');
const PERSON = 'person';
const NOBODY_SAID = 'seen';
const NO_ANSWER                             = ['silent', 'asleep'];
/** Several people may take out one computer each. Then the whole group stands still, though no single pause holds it. Where a computer may not be named nobody can tell, and each word stays about the ones it names. */
function together(held                 , machines                    , unseen        )         {
  const isAll = (names                   ) => unseen === 0 && machines.length > 0 && machines.every(({ name }) => name !== null && names.includes(name));
  const each = held.map((one) => one.on !== null && isAll(one.on) ? { ...one, on: null } : one);
  const isApart = ({ by, on }      ) => by === PERSON && on !== null;
  return isAll(each.filter(isApart).flatMap(({ on }) => on ?? [])) ? [{ by: PERSON, why: null, until: null, on: null }, ...each.filter((one) => !isApart(one))] : each;
}
const isPaused = (held                 ) => held.some(({ by, on }) => by === PERSON && on === null);
/** Whether a person took this one of a group out, alone or with all of it. */
const isOut = (held                 , name               ) => held.some(({ by, on }) => by === PERSON && (on === null || (name !== null && on.includes(name))));
const named = ({ groups }          , name        ) => groups.filter((one) => one.name === name);
/** Engine Room is told an hour and a minute, so the end that it says may lack the seconds of the one that was asked for. */
function isEnd(said               , asked        )          {
  const cut = said === null ? -1 : between(said, asked);
  return cut >= 0 && cut < MINUTE;
}
const avoidOf = ({ avoids }          , { computer, project }                                       ) => avoids?.find((one) => one.on === computer && one.project === project);
function isSameWord(standing          , act                               )          {
  if (isFirstAct(act)) { const { first } = standing; return first === null ? act.saw === null : first !== undefined && act.saw !== null && first.project === act.saw.project && first.since === act.saw.since && first.until === act.saw.until; }
  if (act.do === 'avoid-end') { const one = avoidOf(standing, act); return one !== undefined && one.since === act.saw.since && one.until === act.saw.until; }
  const { group, saw } = act;
  const mine = named(standing, group);
  return mine.length > 0 && mine.every(({ mode }) => mode != null && mode.is === saw.is && mode.since === saw.since && mode.until === saw.until);
}
/** Whether this answer shows that the act has happened. Renting that nobody speaks of is off. */
function isShown(standing          , act     )          {
  if (act.do === 'pause-all' || act.do === 'resume-all') return standing.pause?.on === (act.do === 'pause-all');
  if (act.do === 'first') return standing.first?.project === act.project && isEnd(standing.first.until, act.until);
  if (act.do === 'first-end') return standing.first !== undefined && standing.first?.project !== act.project;
  if (act.do === 'avoid-end') return standing.avoids !== undefined && avoidOf(standing, act) === undefined;
  if (!('group' in act)) return (standing.rented === null ? false : standing.rented.on) === (act.do === 'rent-on');
  const mine = named(standing, act.group);
  if (isModeAct(act)) return mine.length > 0 && mine.every(({ mode }) => mode != null && ('until' in act ? mode.is === act.do && mode.by !== NOBODY_SAID && isEnd(mode.until, act.until) : mode.by === NOBODY_SAID));
  return mine.length > 0 && mine.every(({ held }) => held !== null && (act.do === 'pause' ? isPaused(held) : !held.some(({ by }) => by === PERSON)));
}
/** A name that begins like this would be read as an option of the command, and not as a name. */
const isOption = (name        )          => name.startsWith('-');
/** Engine Room lets a group in for everybody, so a "Resume" would end what a program holds too, and spoil what that protects. */
const PROGRAM_HOLDS = 'program-holds';
/** A mode that changes nothing is not offered, nor one of computers that do not answer, nor the end of a word that nobody has said. */
function isModeOffered({ mode, machines }       , act         )          {
  if (mode == null || mode.cores.full <= mode.cores.shared || (machines.length > 0 && machines.every(({ state }) => NO_ANSWER.includes(state)))) return false;
  return 'until' in act || (mode.by !== NOBODY_SAID && act.do === `${mode.is}-end`);
}
/** Why a person cannot ask for this now, by the last thing that Engine Room said, or null when they can. */
function whyNotNow(standing          , act     )                                                                                  {
  if (standing.maySteer !== true) return 'may-not-steer';
  if (act.do === 'pause-all' || act.do === 'resume-all') return standing.pause === null ? 'not-offered' : null;
  if (isFirstAct(act) || act.do === 'avoid-end') {
    if (standing.pause?.on === true || isOption(act.project) || (act.do === 'avoid-end' && isOption(act.computer))) return 'not-offered';
    if (act.do === 'first') return standing.first === undefined ? 'not-offered' : null;
    return (act.do === 'first-end' ? standing.first?.project === act.project : avoidOf(standing, act) !== undefined) ? null : 'not-offered';
  }
  if (!('group' in act)) return typeof standing.rented?.on === 'boolean' ? null : 'not-offered';
  const mine = named(standing, act.group);
  if (mine.length === 0) return 'unknown-group';
  /** While everything is paused one pause cannot be told from another. */
  if (standing.pause?.on === true || isOption(act.group)) return 'not-offered';
  if (isModeAct(act)) return mine.every((one) => isModeOffered(one, act)) ? null : 'not-offered';
  if (mine.some(({ held }) => held === null)) return 'not-offered';
  return act.do === 'resume' && mine.some(({ held }) => held?.some(({ by }) => by !== PERSON)) ? PROGRAM_HOLDS : null;
}
return { isModeAct, isWordAct, isAboutOne, aboutOf, together, isPaused, isOut, isSameWord, isShown, isOption, PROGRAM_HOLDS, whyNotNow };
})();
partsOfThisVersion['src/computers/domain/present.ts'] = await (async () => {
const { isOut: isOut } = partsOfThisVersion['src/computers/domain/standing.ts'];
/** A computer that sleeps answers no more than one that is off. */
const NO_ANSWER                             = ['silent', 'asleep'];
const isGone = ({ held }       , { name, state }         ) => held !== null && isOut(held, name) && NO_ANSWER.includes(state);
/** What a person took out and what does not answer is not there, for they know it and want to hear nothing of it. It is back with its first answer. A group goes with the last of its computers that can be seen. */
function present(standing          )           {
  /** While everything is paused each group is held by a person, so nobody can tell which of them they took out by itself. */
  if (standing.pause?.on === true || standing.whole?.paused) return standing;
  const names = new Set(standing.groups.flatMap((group) => group.machines.filter((one) => isGone(group, one)).map(({ name }) => name)));
  const isNamed = (name               ) => name !== null && names.has(name);
  /** A word about one of a group goes with that one. */
  const rest = (held      )         => { const on = held.on?.filter((name) => !isNamed(name)) ?? null; return on?.length === 0 && held.on?.length !== 0 ? [] : [{ ...held, on }]; };
  return {
    ...standing,
    groups: standing.groups.flatMap((group) => {
      const machines = group.machines.filter((one) => !isGone(group, one));
      if (machines.length === group.machines.length) return [group];
      return machines.length === 0 ? [] : [{ ...group, held: group.held?.flatMap(rest) ?? null, machines, runs: group.runs.filter(({ on }) => !isNamed(on)) }];
    }),
    /** A job that can run only there can run nowhere now. */
    waiting: standing.waiting.map((one) => ({ ...one, ...isNamed(one.on) ? { why: 'nobody-takes-work', on: null } : {}, reasons: one.reasons.filter(({ on }) => !isNamed(on)) })),
    still: standing.still?.map((one) => isNamed(one.on) ? { ...one, on: null } : one) ?? null,
    unusual: standing.unusual.filter(({ computer }) => !isNamed(computer)),
  };
}
return { present };
})();
partsOfThisVersion['src/computers/domain/steady.ts'] = await (async () => {
const { MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What the last answers said of the cores of each group, and which of its computers answered then. */
const AWAY                             = ['silent', 'asleep'];
const middleOf = (all                   ) => { const sorted = all.toSorted((one, other) => one - other); return (sorted[Math.floor((sorted.length - 1) / 2)]  + sorted[Math.ceil((sorted.length - 1) / 2)] ) / 2; };
/** One measurement covers a few seconds and jumps, so each number is the middle of those of the last minute. `at` counts by the time that runs whatever the clock on the wall was set to. Whatever is not known now, or was measured with a computer that has gone, is forgotten. A group without a name cannot be told from another one, so it stays as it came. */
function steadied(looks       , standing          , at        )                                       {
  const next = new Map                                                                               ();
  const groups = standing.groups.map((one)        => {
    /** Where no job runs, jobs use nothing now, whatever the last minute says. */
    const isIdle = one.runs.length === 0 && one.unseen.jobs === 0;
    const group = isIdle && one.usage?.byJobs != null ? { ...one, usage: { ...one.usage, byJobs: 0 } } : one;
    const { name, usage, machines } = group;
    if (name === null || usage === null || usage.used === null) return group;
    const answering = machines.filter(({ state }) => !AWAY.includes(state)).map((one) => one.name);
    const before = looks.get(name);
    const kept = before && before.answering.every((one) => answering.includes(one)) ? before.samples.filter((one) => at - one.at < MINUTE) : [];
    const samples = [...usage.byJobs === null || isIdle ? kept.map((one) => ({ ...one, byJobs: null })) : kept, { at, used: usage.used, byJobs: isIdle ? null : usage.byJobs }];
    next.set(name, { answering, samples });
    const byJobs = samples.flatMap((one) => one.byJobs ?? []);
    return { ...group, usage: { ...usage, used: middleOf(samples.map((one) => one.used)), byJobs: usage.byJobs === null || isIdle ? usage.byJobs : middleOf(byJobs) } };
  });
  return { looks: next, standing: { ...standing, groups } };
}
return { steadied };
})();
partsOfThisVersion['src/computers/acts/watch.ts'] = await (async () => {
const { isSecondTime: isSecondTime, wallOf: wallOf, weekdayOf: weekdayOf } = partsOfThisVersion['src/shared/both/hours.js'];
const { between: between, DAY: DAY, earliest: earliest, HOUR: HOUR, MINUTE: MINUTE, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { endOf: endOf, isOpen: isOpen, isWorthOneMore: isWorthOneMore } = partsOfThisVersion['src/computers/domain/order.ts'];
const { present: present } = partsOfThisVersion['src/computers/domain/present.ts'];
const { aboutOf: aboutOf, isAboutOne: isAboutOne, isSameWord: isSameWord, isWordAct: isWordAct, isShown: isShown, PROGRAM_HOLDS: PROGRAM_HOLDS, whyNotNow: whyNotNow } = partsOfThisVersion['src/computers/domain/standing.ts'];
const { steadied: steadied } = partsOfThisVersion['src/computers/domain/steady.ts'];
/** So long an answer is young enough for everybody who looks. */
const YOUNG_MS = 5 * SECOND;
const ENDED = 'connection-ended';
/** More orders than anybody has computers. */
const MOST = 50;
/** Sooner than this the hour would be over when it is typed, and later than a day it would be another day. */
const isSayable = ({ until, day }                                 , now        , zone        ) => {
  const ahead = between(now, until);
  if (isSecondTime(until, zone)) return false;
  if (day === undefined) return ahead >= MINUTE && ahead <= 24 * HOUR;
  /** Engine Room means the beginning of that day by its own clock, at most seven days ahead. */
  const { hour, minute } = wallOf(until, zone);
  return ahead > 0 && ahead <= 7 * DAY && hour === 0 && minute === 0 && weekdayOf(until, zone) === day;
};
const REFUSED_IN_PAUSE = { became: 'turned-down', code: 'not-offered' }         ;
/** What an order became that the computers do not show after it. Two pauses that look the same are told as one, so whether it was done is said by the answer to the act and not by what holds them. */
function becameOf(act     , came       , after          )                                 {
  if (came === 'could not ask') return { became: 'nobody-knows', code: null };
  if (came !== 'done') return { became: 'turned-down', code: came.refused };
  return { became: act.do === 'resume' && after !== 'could not ask' && after.kind === 'standing' ? 'still-held' : 'taken', code: null };
}
/** Asks Engine Room while somebody looks, and at no other time. One question or act is under way at a time, so no older answer comes after a newer one. */
function watchComputers({ engineRoom, clock }                                          ) {
  let [said, code, standing]                                                    = ['nothing', null, null];
  let [asked, looking, acting, acts, isSeenOff]                                                                        = [null, null, 0, Promise.resolve(), false];
  /** When Engine Room was asked what it answered last, by the time that no clock on the wall changes. */
  let heard = -Infinity;
  /** The groups that are not there, although Engine Room named them. */
  let gone                             = [];
  const orders = new Map               ();
  /** In memory alone: after a start the first answer counts at once. */
  let looks        = new Map();
  const change = (order       , how                ) => { if (orders.get(aboutOf(order.act)) === order) orders.set(aboutOf(order.act), { ...order, ...how }); };
  const isGone = (act     ) => 'group' in act && gone.includes(act.group);
  function take(came          , at        , passed        )       {
    if (came === 'could not ask') return;
    said = came.kind;
    code = came.kind === 'refused' ? came.code : null;
    /** An answer from later than its question comes from a clock that is ahead. */
    standing = came.kind === 'standing' ? { ...came.standing, at: earliest(came.standing.at, at) } : null;
    if (standing === null) { looks = new Map(); return; }
    isSeenOff = false;
    heard = passed;
    const [whole, seen] = [standing, present(standing)];
    const steady = steadied(looks, seen, passed);
    [looks, standing] = [steady.looks, steady.standing];
    gone = whole.groups.map(({ name }) => name).filter((name) => !seen.groups.some((one) => one.name === name));
    /** What was asked of one group says nothing while everything is paused. */
    for (const [about, order] of orders) if (isShown(whole, order.act) || isGone(order.act) || (whole.pause?.on === true && isAboutOne(order.act) && order.code !== REFUSED_IN_PAUSE.code) || (order.code === PROGRAM_HOLDS && whyNotNow(whole, order.act) !== PROGRAM_HOLDS)) orders.delete(about);
  }
  async function reads()                    {
    const [at, passed] = [clock.now(), clock.passed()];
    const came = await engineRoom.ask();
    take(came, at, passed);
    return came;
  }
  async function send(first       )                {
    const about = aboutOf(first.act);
    /** It may have waited long behind another one, and nobody may want it any more. */
    if (orders.get(about) !== first || !isOpen(first, clock.passed())) return;
    const order        = { ...first, sent: first.sent + 1, isOut: true, became: 'under-way' };
    orders.set(about, order);
    /** Everything may have been paused while it waited. */
    if (isAboutOne(order.act) && standing?.pause?.on === true) { change(order, { isOut: false, ...REFUSED_IN_PAUSE }); return; }
    /** A program may have taken it since somebody looked, and somebody may have paused everything: a pause that holds is not said again, and "Resume all" ends no pause that nobody here saw. */
    if (order.act.do === 'resume' || order.act.do === 'pause-all' || order.act.do === 'resume-all' || isWordAct(order.act)) {
      const before = await reads();
      if (orders.get(about) !== order) return;
      if (before === 'could not ask' || standing === null) { change(order, { isOut: false, became: 'nobody-knows' }); return; }
      /** Another pause began since the person saw theirs, and the page shows that one. */
      if (order.act.do === 'resume-all' && standing.pause !== null && standing.pause.since !== order.act.since) { orders.delete(about); return; }
      if (isWordAct(order.act) && !isSameWord(standing, order.act)) { orders.delete(about); return; }
      if (whyNotNow(standing, order.act) === PROGRAM_HOLDS) { change(order, { isOut: false, became: 'turned-down', code: PROGRAM_HOLDS }); return; }
    }
    if ('until' in order.act && !isSayable(order.act, clock.now(), clock.zone())) { change(order, { isOut: false, became: 'turned-down', code: 'not-offered' }); return; }
    const came = await engineRoom.act('until' in order.act ? { ...order.act, zone: clock.zone() } : order.act);
    const after = came === 'could not ask' ? came : await reads();
    change(order, { isOut: false, ...becameOf(order.act, came, after) });
  }
  async function askNow()                {
    asked = clock.passed();
    const came = await reads();
    if (came === 'could not ask' || came.kind !== 'standing') return;
    for (const order of [...orders.values()]) if (isWorthOneMore(order)) await send(order);
  }
  /** Everybody who looks at the same time waits for the same answer. While an act is under way they see what was said before it. */
  async function look()                {
    if (acting > 0) return;
    if (looking === null && asked !== null && clock.passed() - asked < YOUNG_MS) return;
    looking ??= askNow().finally(() => { looking = null; });
    await looking;
  }
  return {
    /** Nothing is there any more once the person has read that Engine Room ended the connection. */
    get isThere() { return !isSeenOff; },
    look,
    /** Asks how they stand, however young the last answer is, after something has changed that the answer shows. */
    async again()                { if (acting === 0) await reads(); },
    /** Asks for this, and answers when Engine Room did or was silent. What became of it stands in `now`. */
    async order(act     )                {
      if (standing === null) await look();
      const order        = { act, from: clock.passed(), sent: 0, isOut: false, became: 'under-way', code: null };
      const about = aboutOf(act);
      orders.delete(about);
      if (orders.size >= MOST) orders.delete([...orders.keys()][0] ?? about);
      if (standing === null) { orders.set(about, { ...order, became: 'lapsed' }); return; }
      if (isGone(act)) return;
      /** The page offers no such button then, but one that was opened before the update does, and it is owed an answer. */
      if (isAboutOne(act) && standing.pause?.on === true) { orders.set(about, { ...order, ...REFUSED_IN_PAUSE }); return; }
      const whyNot = whyNotNow(standing, act);
      /** Another word holds than the card showed, and the card shows that one now. */
      if (isWordAct(act) && whyNot !== 'may-not-steer' && whyNot !== 'unknown-group' && !isSameWord(standing, act)) return;
      /** Whether a program still holds it is asked anew before it is sent. */
      if (whyNot !== null && whyNot !== PROGRAM_HOLDS) { orders.set(about, { ...order, became: 'turned-down', code: whyNot }); return; }
      orders.set(about, order);
      acting += 1;
      const step = async () => { try { await looking; await send(order); } finally { acting -= 1; } };
      acts = acts.then(step, step);
      await acts;
    },
    /** The person has read that the connection has ended. */
    seen()       { isSeenOff = said === 'refused' && code === ENDED; },
    now()          {
      const passed = clock.passed();
      for (const [about, order] of orders) { const left = endOf(order, passed); if (left) orders.set(about, left); else orders.delete(about); }
      const isSilent = said === 'nothing' || (standing !== null && (passed - heard >= MINUTE || between(standing.at, clock.now()) >= MINUTE));
      return { said, code, standing, isSilent, orders: [...orders.values()] };
    },
  };
}
return { watchComputers };
})();
partsOfThisVersion['src/computers/domain/heard.ts'] = await (async () => {
const { later: later, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What a computer says of itself each time that it comes for its letters: which keys its own checker counts, what it thinks of the page, and whether the coordinator works there now. */
/** `seen`: when it last came, or since when somebody has waited for it. `said` is null until it has come once. */
/** A computer comes every few seconds, so one that has not come for this long is asleep or out of reach. */
const SILENT_MS = MINUTE;
const awaited = (computers                   , now        )            => new Map(computers.map((on) => [on, { on, seen: now, said: null, works: null }]));
const heardFrom = (computers           , on        , said       , now        )            => new Map(computers).set(on, { on, seen: now, said, works: said.working === true ? computers.get(on)?.works ?? now : null });
/** Since when it says nothing, or null while it comes. */
function silentSince(computers           , on        , now        )                {
  const one = computers.get(on);
  return one && later(one.seen, SILENT_MS) > now ? null : one?.seen ?? now;
}
/** Whether this key counts there now, as far as that computer has said. */
const countsOn = (computers           , on        , key        )          => computers.get(on)?.said?.counts.some((one) => one.key === key && one.why === null) === true;
/** Since when the coordinator works on what the person wrote, as the computer says where they do. Null also while that computer is silent, for then nobody knows. */
const worksSince = (computers           , on        , now        )                => silentSince(computers, on, now) === null ? computers.get(on)?.works ?? null : null;
return { awaited, heardFrom, silentSince, countsOn, worksSince };
})();
partsOfThisVersion['src/shared/both/settings.js'] = await (async () => {
/** What the desk and the page both hold of one setting of Engine Room: which values it takes, and whether it can be changed at all. */
const UNITS = ['cores', 'computers', 'minutes', 'percent', 'money'];
const SWITCH = 'switch';
/** How many digits may stand after the point. Engine Room takes money to the cent and other numbers whole, unless its step or `decimals` says otherwise. */
function placesOf({ unit, decimals, step }) {
  if (unit === 'money') return decimals ?? 2;
  return decimals ?? (String(step ?? 1).split('.')[1] ?? '').length;
}
/** An unknown kind or unit is only shown. */
function isChangeable({ can, kind, unit, value, choices }) {
  if (can !== true) return false;
  if (kind === SWITCH) return value === null || typeof value === 'boolean';
  if (kind === 'choice') return Array.isArray(choices) && choices.length > 0;
  return kind === 'number' && (unit === undefined || unit === null || UNITS.includes(unit)) && (value === null || typeof value === 'number');
}
function fits(setting, value) {
  if (!isChangeable(setting)) return false;
  if (setting.kind === SWITCH) return typeof value === 'boolean';
  if (setting.kind === 'choice') return setting.choices.some((one) => one.value === value);
  const scaled = value * 10 ** placesOf(setting);
  return Number.isFinite(value) && value >= (setting.min ?? 0) && value <= (setting.max ?? Infinity) && Math.abs(scaled - Math.round(scaled)) < 1e-6;
}
/**
 * Whether this may let more be spent: above what holds, and a switch that goes on or any choice. Where an end holds, every value may, for saving drops
 * it together with the ends that Engine Room keeps under it and does not list.
 */
function isRaise({ spends, kind, value: holds, until = null }, value) {
  if (spends !== true) return false;
  if (until !== null) return true;
  if (kind === 'choice') return value !== holds;
  if (typeof value === 'boolean') return value && holds !== true;
  return typeof value === 'number' && (typeof holds !== 'number' || value > holds);
}
const keyOf = ({ id, of }) => JSON.stringify([of.kind, of.name, id]);
return { placesOf, isChangeable, fits, isRaise, keyOf };
})();
partsOfThisVersion['src/computers/domain/settings.ts'] = await (async () => {
/** One setting as Engine Room tells it, with no more of it than the page draws. A kind, unit or code that this version does not know stays the word that came. */
/** What would follow, of which any part may not be known. */
/** One change that is asked for: what shall hold, and what the person saw. */
const isSame = (one         , { id, kind, name }                                                   ) => one.id === id && one.of.kind === kind && one.of.name === name;
/** After these nobody knows what holds. */
const isUnsure = (code        ) => code === 'connection-ended' || code === 'may-still-hold';
/** What became of one change. `stands`: what the list said of it afterwards, where nobody knows from the answer. */
const named = ({ id, kind, name, value }        ) => ({ id, kind, name, value });
/** `refused`: the code, and null where no answer came at all. */
function settledOf(change        , how                                    )          {
  if (how === 'set') return { ...named(change), became: 'set', code: null };
  return { ...named(change), became: how.refused === null || isUnsure(how.refused) ? 'lost' : 'refused', code: how.refused };
}
const notSent = (change        )          => ({ ...named(change), became: 'not-sent', code: null });
/** Nothing of the order went out, and the first says why. */
const noneSent = (changes                   , code        , whose         = changes[0] )            => changes.map((change) => change === whose ? settledOf(change, { refused: code }) : notSent(change));
/** It no longer fits what is offered. */
const notOffered = (changes                   ) => noneSent(changes, 'not-offered');
const notRead = (changes                   ) => noneSent(changes, 'not-read');
/** Whether the list says something else than the person saw, where Engine Room itself cannot tell: nothing was set, or an end of what spends. */
const isOtherwise = (one         , { was, until = null, then = null }        ) => one.spends ? one.value !== was || one.until !== until || one.then !== then : was === null && one.value !== null;
const changedSince = (changes                   , whose        ) => noneSent(changes, 'changed-meanwhile', whose);
/** Of those that nobody knows of, what the list says now. */
const stoodIn = (report                    , { settings }          )            => report.map((one) => { const holds = one.became === 'lost' ? settings.find((each) => isSame(each, one)) : undefined; return holds ? { ...one, stands: holds.value } : one; });
/** The list as it was read last, how the last question went, and what became of the changes, or what would follow of them. */
return { isSame, settledOf, notSent, notOffered, notRead, isOtherwise, changedSince, stoodIn };
})();
partsOfThisVersion['src/computers/acts/settings.ts'] = await (async () => {
const { fits: fits } = partsOfThisVersion['src/shared/both/settings.js'];
const { isSame: isSame, changedSince: changedSince, isOtherwise: isOtherwise, notOffered: notOffered, notRead: notRead, notSent: notSent, settledOf: settledOf, stoodIn: stoodIn } = partsOfThisVersion['src/computers/domain/settings.ts'];
const named = ({ id, kind, name, value }        )                                                                  => ({ id, kind, name, value });
/**
 * Reads and changes the settings. One order is under way at a time. It sends each change once and never a second time, whatever became of it,
 * and takes none that it cannot hold against the list that it read last.
 */
function settingsOf(engineRoom            ) {
  let list                  = null;
  let line                   = Promise.resolve();
  const inTurn =    (work                  )             => { const next = line.then(work, work); line = next; return next; };
  async function reads()                        {
    const came                           = await engineRoom.settings();
    if (came === 'could not ask') return { comes: 'failed', code: null, list };
    if (came.kind === 'refused') return { comes: 'failed', code: came.code, list };
    list = came.list;
    return { comes: 'here', code: null, list };
  }
  const found = (change        )                 => list?.settings.find((one) => isSame(one, change)) ?? null;
  const put = (setting         ) => { if (list) list = { ...list, settings: list.settings.map((one) => isSame(one, { id: setting.id, kind: setting.of.kind, name: setting.of.name }) ? setting : one) }; };
  /** Every change of an order is held against the list before any of them goes out. */
  const isTakable = (changes                   ) => changes.length > 0 && changes.every((change) => { const one = found(change); return one !== null && fits(one, change.value); });
  /** A queue that does not say of what kind the hidden ones are is from before 0.20.0, and refuses an end beside what was seen. */
  const typed = ({ until, ...change }        )         => list?.unseenBy && until !== undefined ? { ...change, until } : change;
  /** Where one of several brings an end, each needs one: that of the list for those that spend nothing. */
  const alike = (changes                   ) => changes.map((change) => typed(changes.some(({ until }) => until !== undefined) && change.until === undefined ? { ...change, until: found(change) .until } : change));
  async function sends(changes                   )                        {
    /** Engine Room holds a change against the value that was seen and not against its end, and against nothing where nothing was set. Both are looked at here. */
    const isBlind = changes.some((change) => change.was === null || change.until !== undefined || found(change)?.spends === true);
    const came = list === null || isBlind ? await reads() : null;
    if (isBlind && came?.comes !== 'here') return { ...came , report: notRead(changes), read: false };
    if (!isTakable(changes)) return { ...await reads(), report: notOffered(changes), read: true };
    const other = changes.find((change) => isOtherwise(found(change) , change));
    if (other) return { ...await reads(), report: changedSince(changes, other), read: true };
    const report            = [];
    let isOver = false;
    for (const change of changes) {
      if (isOver) { report.push(notSent(change)); continue; }
      const came                         = await engineRoom.set(typed(change), false);
      if (came !== 'could not ask' && came.kind === 'set') { put(came.setting); report.push(settledOf(change, 'set')); continue; }
      isOver = true;
      if (came !== 'could not ask' && came.kind === 'refused' && came.setting) put(came.setting);
      report.push(settledOf(change, { refused: came === 'could not ask' || came.kind !== 'refused' ? null : came.code }));
    }
    const after = await reads();
    const isRead = after.comes === 'here';
    return { ...after, read: isRead, report: isRead && list ? stoodIn(report, list) : report };
  }
  async function tries(changes                   )                        {
    const tried                                     = [];
    if (list === null) await reads();
    if (isTakable(changes) && changes.length > 1) {
      /** Several count as one change, which only a newer queue takes, and only for one name. */
      const came = list?.unseenBy && changes.every(({ name }) => name === changes[0] .name) ? await engineRoom.tryAll(alike(changes)) : 'could not ask';
      return { comes: 'here', code: null, list, tried, together: came !== 'could not ask' && came.kind === 'tried' ? came.tried : null };
    }
    if (isTakable(changes)) for (const change of changes) {
      const came = await engineRoom.set(typed(change), true);
      tried.push(came !== 'could not ask' && came.kind === 'tried' ? { ...named(change), ...came.tried } : null);
    }
    return { comes: 'here', code: null, list, tried };
  }
  return { read: () => inTurn(reads), change: (changes                   ) => inTurn(() => sends(changes)), tries: (changes                   ) => inTurn(() => tries(changes)) };
}
return { settingsOf };
})();
partsOfThisVersion['src/computers/offers.ts'] = await (async () => {

return { watchComputers: partsOfThisVersion['src/computers/acts/watch.ts'].watchComputers, awaited: partsOfThisVersion['src/computers/domain/heard.ts'].awaited, countsOn: partsOfThisVersion['src/computers/domain/heard.ts'].countsOn, heardFrom: partsOfThisVersion['src/computers/domain/heard.ts'].heardFrom, worksSince: partsOfThisVersion['src/computers/domain/heard.ts'].worksSince, silentSince: partsOfThisVersion['src/computers/domain/heard.ts'].silentSince, settingsOf: partsOfThisVersion['src/computers/acts/settings.ts'].settingsOf };
})();
partsOfThisVersion['src/computers/views/computers.ts'] = await (async () => {
/** How the computers stand, for whoever runs the page. Nobody else hears that there are any. */
function computersFor(who      , { said, code, standing, isSilent, orders }         , at        , zone        , settings                      = null) {
  if (!who.runsThePage) return null;
  return { at, zone, said, code, standing, silent: isSilent, orders: orders.map(({ act, became, code: why }) => ({ do: act.do, group: 'group' in act ? act.group : null, ...'project' in act && { project: act.project }, ...act.do === 'avoid-end' && { computer: act.computer }, ...'until' in act && { until: act.until, ...act.day !== undefined && { day: act.day } }, became, code: why })), ...settings && { settings } };
}
return { computersFor };
})();
partsOfThisVersion['src/people/views/opens.ts'] = await (async () => {
const { opens: opens } = partsOfThisVersion['src/people/domain/opens.ts'];
/** Whether whoever runs the page is shown it at this call. Why not, a door never hears. */
const opensFor = (_seer      , wall      , call      ) => opens(wall, call) === 'open';
return { opensFor };
})();
partsOfThisVersion['src/people/views/look.ts'] = await (async () => {
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
/** `key`: the one that signed this answer. The page hears of no key. */
/** What the other areas made for this person, each by a view of its own. */
/** What an open page of 0.1.8 waits for, to be dropped with the next version. Without it that page stands still, or says that it opens with a key. */
const FOR_A_PAGE_OF_BEFORE = { keys: [], removed: [], unknownKey: null, doubt: null }         ;
/** All that the page of this person shows, in one piece. */
function lookOf                                                    (who      , { at, address, runs, waits, odd, ended, log, news, alarms, calls, computers, full, files, isLed, noTalk, over, agents = null, agent = null, sent }                                             ) {
  return {
    at, you: { name: who.name, runs: who.runsThePage, coordinator: who.runsThePage && isLed, area: who.areas[0] ?? null }, areas: who.areas.slice(1), projects: who.projects, runs, address, first: log.length === 0,
    waits, odd, ended: ended.map(({ key: _, ...one }) => ({ ...one, device: null })), log: log.map((one) => one.key ? { ...one, key: null } : one), news, alarms, calls, computers, full, files, noTalk: who.runsThePage ? noTalk : null, agents: who.runsThePage ? agents : null, agent: who.runsThePage ? agent : null, ...FOR_A_PAGE_OF_BEFORE, ...over && { over }, ...sent !== undefined && { sent },
  };
}
/** The talk goes in parts, for nearly all of it is what it was a minute ago. Its entries say by their names where a part ends, so whatever comes or goes changes the part where it stands and no other. */
const endsPart = ({ id }                ) => sumOf(id).startsWith('0');
function partsOf                            (log                , has                      ) {
  const ends = log.flatMap((one, at) => endsPart(one) || at === log.length - 1 ? [at + 1] : []);
  return ends.map((end, n) => {
    const all = log.slice(ends[n - 1] ?? 0, end);
    const sum = sumOf(JSON.stringify(all)).slice(0, 16);
    return has.has(sum) ? { sum } : { sum, all };
  });
}
/** The same once more is told in one word, by the sum that the page has of it. The hour is new each time. A page that names the parts of the talk that it has gets the others alone. */
function answeredTo                                                             (_who      , look      , { sum: before, parts }                                    ) {
  const { at, ...rest } = look;
  const sum = sumOf(JSON.stringify(rest));
  if (sum === before) return { sum, at };
  return Array.isArray(parts) ? { sum, at, look: { ...look, log: [] }, log: partsOf(look.log, new Set(parts)) } : { sum, at, look };
}
/** What became of something that was handed in: done, or the word for why not. */
const repliedTo =        (_who      , came               ) => came.ok ? { done: came.value } : { refused: came.refused, ...came.hours && { at: came.hours.at, after: came.hours.after } };
const bytesFor = (_who      , bytes                   ) => bytes;
/** Whoever is not known here hears the same as when nothing had ever been there. */
const nothingFor = (_who      ) => null;
/** Whether it is up, with its hour, by which a computer signs whose clock is wrong. */
const placeFor = (_who      , place                ) => place;
/** Whether somebody who may ask is behind it at all. */
const isKnown = (who      )          => who.name !== null || who.computer !== null;
return { lookOf, answeredTo, repliedTo, bytesFor, nothingFor, placeFor, isKnown };
})();
partsOfThisVersion['src/copies/views/given.ts'] = await (async () => {
const { hasRight: hasRight } = partsOfThisVersion['src/people/offers.ts'];
/** What a copy of the whole desk consists of, for the one computer that the settings name for it. A question of every area is in it, so nobody opens a journal before the right was asked for. */
const copyFor =       (who      , reads                     )                       => hasRight(who, 'copies') ? reads() : null;
/** A piece of it, for the same one. To every other computer nothing is there. */
const pieceOfAll = (who      , reads                                  )                                    => hasRight(who, 'copies') ? reads() : null;
return { copyFor, pieceOfAll };
})();
partsOfThisVersion['src/questions/views/told.ts'] = await (async () => {
const { isComputer: isComputer, isOfArea: isOfArea } = partsOfThisVersion['src/people/offers.ts'];
const { wayOf: wayOf } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isInCopy: isInCopy, saysOf: saysOf } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { closingOf: closingOf, isEndedByReturn: isEndedByReturn } = partsOfThisVersion['src/questions/domain/book.ts'];
const { FORM: FORM, REFUSALS: REFUSALS } = partsOfThisVersion['src/questions/forms/wire.ts'];
/** What stands in a refusal beside its word: the place that does not fit, the files that are not here yet, or who has the letter. */
const OK = { form: FORM, ok: true }         ;
/** The answer to a call of a computer. Nobody else gets one. */
function toldTo                     (who      , came                                             )                                      {
  if (!isComputer(who)) return null;
  if (came.ok) return { ...OK, ...came.value };
  const { refused, at = null, why = null, files = [], holder = null } = came;
  const [word, place] = refused.split(':');
  return { form: FORM, ok: false, refused: REFUSALS.find((one) => one === word) ?? 'no-disk', at: place ?? at, why: place === undefined ? why : 'kind', files, holder };
}
/** How many questions wait in the area of this computer. */
const countFor = (who      , waits                     )         => waits.filter(({ asked }) => isOfArea(who, asked.area)).length;
const lineOf = ({ item, project, kind, since, asks, shown }       ) => ({ item: Number(item), project, kind, short: shown.short, text: shown.text, since, asks, was: shown.was });
/** What the answers say of a question that nobody has decided. */
/** The questions that nobody has decided, by their numbers, of one project or of one thread when somebody asks for that. */
const listFor = (who      , all                     , { project, thread, after }                                                                         , besideOf                          )                    => all
  .filter((one) => isOfArea(who, one.asked.area) && (project === null || one.asked.project === project) && (thread === null || one.thread?.id === thread) && (after === null || Number(one.asked.item) > after))
  .toSorted((one, other) => Number(one.asked.item) - Number(other.asked.item))
  .map(({ asked, thread: from }) => ({ item: Number(asked.item), project: asked.project, asks: asked.asks, for: asked.for, since: asked.since, thread: from, shown: asked.shown, state: sumOf(asked.print), ...besideOf(asked) }));
/** The letters that say to askers on this computer that somebody else closed their question. `answerOf` gives the answer that was cited. */
const closingsFor = (who      , all                    , answerOf                                 , back                     )                    => [...all].flatMap(({ asked, on, thread, ended })           => {
  if (!isOfArea(who, asked.area) || on !== who.computer || thread === null || !ended?.post || ended.post.state === 'ended') return [];
  return [{ kind: 'closed', mark: closingOf(asked.item), at: ended.at, to: thread, way: wayOf(ended.post), item: Number(asked.item), title: asked.shown.text, why: ended.why, quotes: ended.cites === null ? ended.quotes : null, cites: ended.cites === null ? null : answerOf(ended.cites), ...isEndedByReturn(ended) ? saysOf(back) : {} }];
});
/** The answer that ended a question as it reads now, or null while it waits. */
const lastOf = (asked       , answers                            ) => answers.findLast(({ ended, question }) => ended === null && question.print === asked.print) ?? null;
/** One question with everything that became of it, whoever of this area asked it. */
function wholeFor(who      , { asked, thread, ended }          , answers                            , back                     )                                              {
  const last = lastOf(asked, answers);
  return !isOfArea(who, asked.area) ? null : {
    question: asked, thread, answers, ...saysOf(back), ...isInCopy(back, asked.item) ? { question_went_back: true          } : {},
    /** An answer that was given after the coordinator had closed it is the one that counts. */
    ended: ended && !(ended.cites !== null && last && last.at > ended.at) ? { at: ended.at, why: ended.cites !== null ? 'answered-before' : ended.quotes === null ? 'withdrawn' : 'settled-in-a-chat', says: ended.why, quotes: ended.quotes, cites: ended.cites === null ? null : Number(ended.cites.split('/')[0]) } : last && { at: last.at, why: 'answered', says: null, quotes: null, cites: null },
  };
}
const FOUND_MOST = 20;
/** The questions of this area in which each of these words stands, in the question or in its answer, the newest first. `before` goes on behind the last one that came. */
function foundFor(who      , all                    , { words, before }                                          , answerTo                         )                                       {
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  const found                                                          = [];
  for (const { asked } of [...all].filter((one) => isOfArea(who, one.asked.area)).toSorted((one, other) => Number(other.asked.item) - Number(one.asked.item))) {
    if (before !== null && Number(asked.item) >= before) continue;
    const answered = answerTo(asked.item);
    const { item, project, shown: { short, text, context, details, options, agree, steps, was } } = asked;
    const all = [item, was, project, short, text, context, details, ...options.map(({ choice }) => choice), agree?.text, ...steps.map((step) => step.text), answered?.choice, answered?.words].filter(Boolean).join('\n').toLowerCase();
    if (!wanted.every((word) => all.includes(word))) continue;
    if (found.length === FOUND_MOST) return { found, more: true };
    found.push({ ...lineOf(asked), answered });
  }
  return { found, more: false };
}
return { toldTo, countFor, listFor, closingsFor, wholeFor, foundFor };
})();
partsOfThisVersion['src/questions/views/waiting.ts'] = await (async () => {
const { maySee: maySee } = partsOfThisVersion['src/people/offers.ts'];
const { HOUR: HOUR, later: later } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { isInCopy: isInCopy } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { isEndedByReturn: isEndedByReturn, openFor: openFor } = partsOfThisVersion['src/questions/domain/book.ts'];
const { inOrder: inOrder, isWhole: isWhole } = partsOfThisVersion['src/questions/domain/question.ts'];
/** What the answers of this person say of a question: that it is out of sight, or until when it was put off. */
/** How long the page is told of every question that ended. Of an older one it hears when it asks by name. */
const ENDED_MS = 24 * HOUR;
const endedAs = (asked       , end     , gave             ) => ({ item: asked.item, print: asked.print, why: end.cites !== null ? 'answered-before' : isEndedByReturn(end) ? 'went-back' : end.quotes === null ? 'withdrawn' : 'settled', says: end.why, quotes: end.quotes, answered: end.cites === null ? null : gave(end.cites), at: end.at, device: null });
/** A question that waits for somebody by another name waits for the one person of the page. The print does not cover whom it waits for. */
const shownAs = (who      , item       ) => ({ ...item, ...who.whole && item.for != null ? { for: who.name } : {} });
/** The question that the page asks about by its name, when it no longer waits: as it read, and how it ended, however long ago. `ended` is null where an answer ended it. */
function overFor(who      , book      , { hides, gave }     , name         ) {
  const one = typeof name === 'string' ? book.questions.get(name) : undefined;
  if (!one || !maySee(who, one.asked) || !isWhole(one.asked) || (one.ended === null && !hides(one.asked))) return null;
  return { item: { ...shownAs(who, one.asked), now: { later: null } }, ended: one.ended && endedAs(one.asked, one.ended, gave) };
}
/** The questions that this person may see and that nobody has answered. */
function waitingFor(who      , book      , { hides, later: until, gave }     , now        ) {
  const mine = openFor(who, book).map(({ asked }) => asked);
  const { whole = [], odd = [] } = Object.groupBy(mine, (one) => isWhole(one) ? 'whole' : 'odd');
  const ended = [...book.questions.values()].flatMap(({ asked, ended: end }) => end && end.at > later(now, -ENDED_MS) && maySee(who, asked) ? [endedAs(asked, end, gave)] : []);
  return {
    waits: inOrder(whole).filter((item) => !hides(item)).map((item) => { const at = until(item);
      return { ...shownAs(who, item), now: { later: at === null ? null : { person: null, until: at }, /** It may have been answered after the copy to which the desk went back. */ ...isInCopy(book.back, item.item) ? { copied: true } : {} } }; }),
    odd: odd.map(({ project, since }) => ({ why: 'print', project, at: since })), ended,
  };
}
return { overFor, waitingFor };
})();
partsOfThisVersion['src/shared/domain/fault.ts'] = await (async () => {
/** What only a defect can cause. Nobody catches it but the door. */
const fault = (what        ) => Object.assign(new Error(what), { name: 'Fault' });
return { fault };
})();
partsOfThisVersion['src/talk/domain/alarm.ts'] = await (async () => {
/** Something that is wrong, as an agent or a program said it on this computer. The same name from there means the same thing until it is over. `at`: when it was said first. */
/** What is wrong under this name on this computer now, or null. */
const standing = (alarms                  , { on, name }                            )               => alarms.findLast((one) => one.on === on && one.name === name && one.over === null) ?? null;
/** Newer words take the place of those before, and it stays the same alarm. */
function afterAlarm(alarms                  , line           )                   {
  const before = standing(alarms, line);
  if (line.kind === 'over') return alarms.map((one) => one === before ? { ...one, over: line.at } : one);
  const { kind: _, ...said } = line;
  return before ? alarms.map((one) => one === before ? { ...said, at: one.at, over: null } : one) : [...alarms, { ...said, over: null }];
}
/** Its name for the page. Once it is over, whoever has read it has something new to read. */
const idOf = ({ on, name, at }       ) => ['alarm', on, name, at].join(' ');
const newsOf = (one       ) => one.over === null ? idOf(one) : [idOf(one), 'over'].join(' ');
return { standing, afterAlarm, idOf, newsOf };
})();
partsOfThisVersion['src/talk/acts/alarm.ts'] = await (async () => {
const { hasRight: hasRight } = partsOfThisVersion['src/people/offers.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { standing: standing } = partsOfThisVersion['src/talk/domain/alarm.ts'];
/** So many things may be wrong at once on one computer. A program that makes up a new name each time is stopped here. */
const MOST = 50;
/** Something is wrong. Gives whether it was known already, for then it calls nobody a second time. The area is that of the computer and nothing that anybody says. */
async function alarm(talk      , who      , { name, from, since, text, night }                           , now        )                                      {
  if (!hasRight(who, 'alarms') || who.area === null) return refuse('not-yours');
  const said       = { on: who.computer, name, area: who.area, from, since, text, night };
  let stood = false;
  const came = await talk.decide(({ alarms }) => {
    const before = standing(alarms, said);
    stood = before !== null;
    if (before && before.from === from && before.since === since && before.text === text && before.night === night) return done([]);
    if (!before && alarms.filter(({ on, over }) => on === said.on && over === null).length >= MOST) return refuse('full');
    return done([{ kind: 'alarm', at: now, ...said }]);
  });
  return came.ok ? done({ stood }) : came;
}
/** It is over. Whoever says so of something that was never wrong hears that, and nothing is written down. */
async function over(talk      , who      , name        , now        )                                    {
  if (!hasRight(who, 'alarms')) return refuse('not-yours');
  const mine = { on: who.computer, name };
  let was = false;
  const came = await talk.decide(({ alarms }) => { was = standing(alarms, mine) !== null; return done(was ? [{ kind: 'over', at: now, ...mine }] : []); });
  return came.ok ? done({ was }) : came;
}
return { alarm, over };
})();
partsOfThisVersion['src/talk/domain/book.ts'] = await (async () => {
const { isMoved: isMoved, moved: moved, posted: posted } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { afterAlarm: afterAlarm } = partsOfThisVersion['src/talk/domain/alarm.ts'];
/** The thread that words name, and the computer where it works. */
/** What a person wrote, with the signature under it, and how far the letter with it has come. `to` is null for words to the coordinator. `area`: that of the computer of the thread, or null for the area of the page. `mark`: the name of the letter, with the area behind it for another one. */
/** That the turn which got words has ended. What the agent wrote stays in T3. */
/** What an agent wrote to words after their turn. */
/** What came from the thread of the coordinator. `typed`: the person typed it there, and no key signed it. `answered`: the last message of a turn in which they wrote. `told`: the coordinator put it into the talk by itself. */
/** The thread in which words stand or are to stand, or null where nothing says it yet. Words that moved stay in the talk where they were written. */
function threadOf({ to, post }       , lead                                      )                                                       {
  const there = post.thread && !isMoved(post) ? post.thread : null;
  if (to) return { on: to.on, thread: there?.id ?? to.id, title: there?.title ?? to.title };
  return lead && there ? { on: lead.on, thread: there.id, title: there.title } : null;
}
const EMPTY       = { words: [], told: [], heard: [], replied: [], alarms: [] };
const change = (book      , { person, id }                                , how                                )       => ({ ...book, words: book.words.map((one) => one.person === person && one.id === id ? { ...one, ...how(one) } : one) });
/** A letter with words is counted in the area of its thread alone, or a gap would tell one area that another was written to. */
const markIn = (mark        , area               ) => area === null ? mark : `${mark} ${area}`;
/** What a computer of the area calls it. */
const shownMark = (mark        ) => mark.split(' ')[0] ;
const wrote = (book      , one                              )       => ({ ...book, words: [...book.words, { ...one, mark: markIn(`W${book.words.filter(({ area }) => area === one.area).length + 1}`, one.area), post: posted(one.at) }] });
function after(book      , line      )       {
  switch (line.kind) {
    case 'said': case 'wrote': return wrote(book, { person: line.person, id: line.id, area: null, text: line.text, signed: line.signed, at: line.at, to: line.kind === 'wrote' ? line.to : null });
    case 'heard': { const { kind: _, ...heard } = line; return { ...book, heard: [...book.heard, heard] }; }
    case 'replied': { const { kind: _, ...replied } = line; return { ...book, replied: [...book.replied, replied] }; }
    case 'got': return change(book, line, ({ post }) => ({ post: { ...post, state: 'ended', at: line.at } }));
    case 'letter': return change(book, line, ({ post }) => ({ post: moved(post, line) }));
    case 'again': return line.apart ? wrote(book, { person: line.person, id: line.id, at: line.at, ...line.apart }) : book;
    case 'told': return { ...book, told: [...book.told, { by: 'told', id: line.id, at: line.at, text: line.text, files: [] }] };
    case 'typed': case 'answered': return { ...book, told: [...book.told, { by: line.kind, id: line.id, at: line.at, text: line.text, files: line.files }] };
    case 'alarm': case 'over': return { ...book, alarms: afterAlarm(book.alarms, line) };
  }
}
const wordsIn = (book      , person        , id        ) => book.words.find((one) => one.person === person && one.id === id) ?? null;
const byMark = (book      , mark        )               => book.words.find((one) => one.mark === mark) ?? null;
/** Whether the coordinator still has to get them. What names a thread of its own never goes to the coordinator. */
const isForCoordinator = ({ to, post }       ) => to === null && post.state !== 'taken-back';
/** When it stood in the thread, or null. */
const arrivedAt = ({ post }       ) => post.state === 'ended' ? post.at : null;
/** Whether they lie here for so long that the page says what they wait for. Whoever comes for them later still brings them. */
const waitsLong = (one       , now        ) => arrivedAt(one) === null && between(one.at, now) >= MINUTE;
/** The files of this person that no agent has yet. */
const filesUnheard = (book      , isTheirs                             ) => book.words.filter((one) => isTheirs(one.person) && one.post.state !== 'taken-back' && one.post.lost === null && arrivedAt(one) === null).flatMap(({ text }) => text.files);
/** The files of the words that a computer brings: those for a thread on it, of its area, and those for the coordinator where that works. */
const filesFor = (book      , on        , area               , isCoordinators         ) => book.words.filter(({ to, area: its, post }) => post.state !== 'taken-back' && (to ? to.on === on && its === area : isCoordinators)).map(({ text }) => text.files);
/** The files that a person sent or an agent sent to their words: what their page may open. */
function filesOfTalk(book      , isTheirs                             ) {
  const theirs = new Map(book.words.flatMap((one) => isTheirs(one.person) ? [[one.mark, one]         ] : []));
  return [...[...theirs.values()].flatMap(({ text }) => text.files), ...book.replied.filter(({ mark }) => theirs.has(mark)).flatMap(({ files }) => files)];
}
/** Until when the thread of the coordinator has been read, or null when nothing came from there yet. */
const readUntil = (book      )                => book.told.reduce               ((last, { by, at }) => by !== 'told' && (last === null || at > last) ? at : last, null);
return { threadOf, EMPTY, markIn, shownMark, after, wordsIn, byMark, isForCoordinator, arrivedAt, waitsLong, filesUnheard, filesFor, filesOfTalk, readUntil };
})();
partsOfThisVersion['src/talk/domain/agents.ts'] = await (async () => {
const { earliest: earliest, later: later, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { byMark: byMark, markIn: markIn, threadOf: threadOf } = partsOfThisVersion['src/talk/domain/book.ts'];
/** A thread as the list of its computer has it. */
/** What the computers have said of their threads. It is in memory alone. `talks`: those that let the page talk, each with the id that T3 gave it. */
const FORGOTTEN         = { talks: new Map(), lists: new Map(), reads: new Map() };
const keyOf = (on        , thread        ) => JSON.stringify([on, thread]);
/** So many bytes of turns are kept, and the oldest go first. */
const KEPT_MOST = 20_000_000;
const sizeOf = (read      ) => new TextEncoder().encode(JSON.stringify(read.turns)).length;
/** A computer that no longer says that it lets the page talk takes all that it said with it. */
function listens(memory        , on        , environment               )         {
  const talks = new Map(memory.talks);
  if (environment !== null) return { ...memory, talks: talks.set(on, environment) };
  talks.delete(on);
  const lists = new Map(memory.lists);
  lists.delete(on);
  return { talks, lists, reads: new Map([...memory.reads].filter(([key]) => (JSON.parse(key)            )[0] !== on)) };
}
const listed = (memory        , on        , rows                , at        )         => ({ ...memory, lists: new Map(memory.lists).set(on, { rows, at }) });
function readIn(memory        , key        , read      , most = KEPT_MOST)         {
  const reads = new Map(memory.reads);
  reads.delete(key);
  reads.set(key, read);
  let size = [...reads.values()].reduce((sum, one) => sum + sizeOf(one), 0);
  for (const [old, one] of reads) { if (size <= most) break; reads.delete(old); size -= sizeOf(one); }
  return { ...memory, reads };
}
const rowIn = (memory        , on        , thread        ) => memory.lists.get(on)?.rows.find(({ id }) => id === thread) ?? null;
/** Whether a computer may say what stands in this thread: it was in its list, words named it, or words went into it, which the disk says after a restart. */
const isTheirThread = (memory        , book      , on        , thread        , lead                                      , area               ) =>
  rowIn(memory, on, thread) !== null || book.words.some((one) => one.area === area && one.to?.on === on && one.to.id === thread) || book.words.some((one) => { const its = one.area === area && one.post.state === 'ended' ? threadOf(one, lead) : null; return its?.on === on && its.thread === thread; });
/** The lines that say which of the words in these turns now have an end to their turn. */
function heardIn(book      , turns                 , { on, thread, lead, now, area }                                                                                       )         {
  const lines         = [];
  for (const turn of turns) {
    if (turn.state !== 'ended' && turn.state !== 'stopped' && turn.state !== 'cancelled') continue;
    for (const { by, mark: said, answered } of turn.said) {
      const mark = said === null ? null : markIn(said, area);
      const one = by === 'page' && mark !== null ? byMark(book, mark) : null;
      if (!one || mark === null || (one.to?.on ?? lead) !== on) continue;
      const [end, message] = [answered ? 'answered'          : turn.state, turn.last?.id ?? null];
      if ([...book.heard, ...lines.filter((line) => line.kind === 'heard')].some((each) => each.mark === mark && each.end === end && each.message === message)) continue;
      lines.push({ kind: 'heard', at: earliest(turn.since, now), mark, message, end, thread, on });
    }
  }
  return lines;
}
const isThreadId = (one        ) => one.trim() !== '' && one.length <= 200;
/** So long the desk asks for the turns of words whose turn is not known to have ended. */
const ASKED_MS = 7 * 24 * 60 * MINUTE;
/** The threads of a computer whose turns the desk asks for: those open on a page, and those with words that have no known end. */
function wanted(book      , open                                           , { on, lead, now, area }                                                                                              )           {
  const unended = book.words.flatMap((one) => {
    if (one.area !== area) return [];
    const its = threadOf(one, lead) ?? (one.to === null && lead ? { on: lead.on, thread: null } : null);
    const isDone = one.post.state === 'taken-back' || one.post.lost !== null || book.heard.some((each) => each.mark === one.mark && each.end !== 'stopped');
    return its?.on !== on || its.thread === null || isDone || later(one.at, ASKED_MS) <= now ? [] : [its.thread];
  });
  /** A page may name anything, and a computer refuses the whole reply for one thread that no reply can carry. */
  return [...new Set([...open.filter((one) => one.on === on).map(({ thread }) => thread), ...unended])].filter(isThreadId).slice(0, 100);
}
/** How a thread stands for words, as its computer says beside what was said there. */
/** What the header of such a call says, spaces between: the thread, how it stands and, for `newer`, the thread that took its place. */
function standingSaid(said                    )                                                {
  const [thread = '', is, newer = ''] = (said ?? '').split(' ');
  if (thread === '') return null;
  if (is === 'open' || is === 'archived') return { thread, standing: { is } };
  return is === 'newer' && newer !== '' ? { thread, standing: { is, thread: newer } } : null;
}
return { FORGOTTEN, keyOf, listens, listed, readIn, rowIn, isTheirThread, heardIn, wanted, standingSaid };
})();
partsOfThisVersion['src/talk/acts/hear.ts'] = await (async () => {
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { heardIn: heardIn } = partsOfThisVersion['src/talk/domain/agents.ts'];
const { byMark: byMark, threadOf: threadOf } = partsOfThisVersion['src/talk/domain/book.ts'];
/** Takes what the carrier read in the thread of the coordinator, each thing once. A clock that runs ahead there would hide what comes later, so nothing is younger than now. */
const hear = (talk      , all                    , { now, isFull }                                  )                        => talk.decide((book) => {
  const known = new Set(book.told.map(({ id }) => id));
  const more = all.filter(({ id }, n) => !known.has(id) && all.findIndex((one) => one.id === id) === n);
  return more.length > 0 && isFull ? refuse('no-room') : done(more.map(({ by, id, at, text, files }) => ({ kind: by, at: at > now ? now : at, id, text, files })));
});
/** The coordinator puts a text into the talk by itself, outside every turn. The same call puts it there once. */
const tell = (talk      , { id, text }                              , { now, isFull }                                  )                        => talk.decide((book) => {
  const same = book.told.find((one) => one.id === id);
  return same ? same.text === text ? done([]) : refuse('other-call') : isFull ? refuse('no-room') : done([{ kind: 'told', at: now, id, text }]);
});
/** Writes down that the turns which got words have ended, each way once. `on`: the computer that says it, and `lead`: that of the coordinator. */
const ends = (talk      , turns                 , came                                                                                       )                        => talk.decide((book) => done(heardIn(book, turns, came)));
const sumsOf = (files                  ) => files.map(({ sha256 }) => sha256).join(' ');
/** What an agent wrote to words after their turn, from the thread that got them or the one that took its place. The same call puts it there once. */
const replied = (talk      , { mark, words, files, thread, id }                                                                                                                         , { on, lead, now, isFull, isOpen }                                                                                                                                                                                        )                        => talk.decide((book)                          => {
  const one = byMark(book, mark);
  const its = one && threadOf(one, lead);
  if (!one || !its || its.on !== on) return refuse('gone');
  if (!thread || (thread.id !== its.thread && (thread.title !== its.title || isOpen(its.thread)))) return refuse('not-yours');
  const same = book.replied.find((each) => each.id === id);
  if (same) return same.mark === mark && same.text === words && sumsOf(same.files) === sumsOf(files) ? done([]) : refuse('other-call');
  return isFull ? refuse('no-room') : done([{ kind: 'replied', at: now, id, mark, text: words, files }]);
});
return { hear, tell, ends, replied };
})();
partsOfThisVersion['src/talk/acts/letters.ts'] = await (async () => {
const { holderOf: holderOf, moved: moved } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { byMark: byMark, wordsIn: wordsIn } = partsOfThisVersion['src/talk/domain/book.ts'];
/** Writes down what became of a letter with words. The same twice changes nothing, and of two that would write it into the thread the first one does. */
async function carried(talk      , mark        , became        , asker                            = became)                                                                              {
  let holder                              = null;
  const came = await talk.decide((book) => {
    const one = byMark(book, mark);
    if (!one) return refuse('gone');
    const { post } = one;
    if (became.became === 'begun' && (post.state === 'taken-back' || (post.state === 'ended' && (post.on !== became.on || post.by !== became.by)))) return refuse('ended');
    holder = became.became === 'released' ? null : holderOf(post, asker);
    if (holder) return refuse('begun');
    return done(moved(post, became) === post ? [] : [{ kind: 'letter', person: one.person, id: one.id, ...became }]);
  });
  return came.ok || holder === null ? came : { ...came, holder };
}
/** Takes words back, as long as no computer has begun to write them into a thread. */
const takeBack = (talk      , person        , id        , now        )                        => talk.decide((book) => {
  const one = wordsIn(book, person, id);
  if (!one) return refuse('gone');
  if (one.post.state === 'taken-back') return done([]);
  return one.post.state === 'waits' ? done([{ kind: 'letter', person, id, became: 'taken-back', at: now, on: null, by: null, thread: null, doubt: null }]) : refuse('ended');
});
return { carried, takeBack };
})();
partsOfThisVersion['src/talk/domain/handed.ts'] = await (async () => {
const { isOf: isOf, isText: isText, isWhole: isWhole, listOf: listOf, orNull: orNull } = partsOfThisVersion['src/shared/domain/fits.ts'];
/** What a page hands in as words to the coordinator, by the name that it gave them. */
/** Half a letter cannot be written down, nor can a sum be made of it. */
const isWords       = (one) => isText(one) && (one          ).isWellFormed();
const orAbsent = (fits      )       => (one) => one === undefined || fits(one);
const SAID = isOf({ words: orNull(isWords), files: listOf(isOf({ sha256: isWords, bytes: isWhole, name: isWords, type: orAbsent(isWords), says: orAbsent(orNull(isWords)) })) });
const FIELDS = ['do', 'id', 'words', 'files', 'to'];
const TO = isOf({ on: isWords, thread: isWords });
/** What an open page of 0.1.8 sends: a signed text. Of it count the words and the files, and nothing else. */
const SIGNED = isOf({ proof: isOf({ text: isOf({}) }) });
/** The words in what came, or null when it has not the form of them. */
function saidIn(one         )              {
  if (!isOf({ id: isWords })(one)) return null;
  const came = one                                            ;
  const isSigned = came['proof'] !== undefined;
  if (isSigned ? !SIGNED(came) || came['words'] !== undefined || came['files'] !== undefined : Object.keys(came).some((name) => !FIELDS.includes(name))) return null;
  const said = isSigned ? (came['proof']                     ).text : came;
  const to = came['to'];
  if (!SAID(said) || (to !== undefined && !TO(to))) return null;
  const { words, files } = said                                 ;
  const { on, thread } = (to ?? {})                                    ;
  return { id: came.id, words, files, ...on === undefined || thread === undefined ? {} : { to: { on, thread } } };
}
return { saidIn };
})();
partsOfThisVersion['src/talk/acts/say.ts'] = await (async () => {
const { isOwn: isOwn } = partsOfThisVersion['src/people/offers.ts'];
const { answerText: answerText, momentOf: momentOf } = partsOfThisVersion['src/shared/both/text.js'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { EMPTY: EMPTY } = partsOfThisVersion['src/talk/domain/book.ts'];
const { saidIn: saidIn } = partsOfThisVersion['src/talk/domain/handed.ts'];
/** What stands in the place of a talk that nobody can read. It holds nothing and takes nothing, so nothing is written behind the damage. */
function unreadable()       {
  const no = async ()                        => refuse('no-disk');
  return { book: EMPTY, add: no, decide: no, shorten: no };
}
/** Words are kept in the form of an answer, for a desk and a print that are those of no question. */
const [DESK, NO_QUESTION] = ['front-desk', `1:${'0'.repeat(64)}`];
/** Words to the coordinator, or to the thread that they name, under no key. The same name once more gets the same reply. */
async function say(talk      , who      , came         , { isLed, now, hasFiles, isFull, takesFiles, thread }        )                        {
  const handed = saidIn(came);
  if (!handed || !who.runsThePage || who.name === null || (handed.to ? handed.files.length === 0 && handed.words === null : !isLed)) return refuse('bad-call');
  const { id } = handed;
  const text = answerText({ desk: DESK, area: null, item: 'say', kind: 'say', print: NO_QUESTION, pick: null, agreed: null, words: handed.words, files: [...new Map(handed.files.map((one) => [one.sha256, one])).values()]           , person: who.name, key: 'none', at: momentOf(Date.parse(now)) })                 ;
  const said = (book      )                          => {
    const same = book.words.find((one) => one.id === id);
    if (same) return isOwn(who, same.person) && same.text.words === text.words && same.to?.id === handed.to?.thread ? done([]) : refuse('bad-call');
    if (isFull || !takesFiles(text.files)) return refuse('no-room');
    const line = { at: now, id, person: text.person, text, signed: { key: 'none', proof: {} } };
    if (!handed.to) return done([{ kind: 'said', ...line }]);
    const to = thread?.(handed.to.on, handed.to.thread) ?? null;
    if (!to) return refuse('gone');
    const { area, ...named } = to;
    if (area === null) return done([{ kind: 'wrote', ...line, to: named }]);
    const { text: said, signed, ...rest } = line;
    return done([{ kind: 'again', ...rest, apart: { area, text: said, signed, to: named } }]);
  };
  const first = said(talk.book);
  if (!first.ok) return first;
  if (first.value.length && !await hasFiles(text.files)) return refuse('no-file');
  return talk.decide(said);
}
return { unreadable, say };
})();
partsOfThisVersion['src/talk/forms/talk.ts'] = await (async () => {
const { anObject: anObject, isOf: isOf, isText: isText, isWhole: isWhole, isYesOrNo: isYesOrNo, listOf: listOf, oneOf: oneOf, orNull: orNull } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { BECAME: BECAME } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { linesOf: linesOf } = partsOfThisVersion['src/shared/domain/lines.ts'];
const FORM = 1;
const NAMED = { person: isText, id: isText };
const SAID = { ...NAMED, text: isOf({ words: orNull(isText), files: listOf(anObject), key: isText, at: isText }), signed: anObject };
const TO = isOf({ id: isText, title: isText, on: isText });
const FROM_THERE = { id: isText, text: isText, files: listOf(isText) };
const { write: writeLine, read: readLine } = linesOf      (FORM, {
  said: SAID,
  wrote: { ...SAID, to: TO },
  heard: { mark: isText, message: orNull(isText), end: oneOf('ended', 'stopped', 'cancelled', 'answered'), thread: isText, on: isText },
  replied: { id: isText, mark: isText, text: isText, files: listOf(isOf({ sha256: isText, bytes: isWhole, name: isText })) },
  got: NAMED, again: { ...NAMED, apart: (one) => one === undefined || isOf({ area: isText, text: SAID.text, signed: anObject, to: TO })(one) },
  letter: { ...NAMED, became: oneOf(...BECAME), on: orNull(isText), by: orNull(isText), thread: orNull(isOf({ id: isText, title: isText })), doubt: orNull(isText) },
  told: { id: isText, text: isText },
  typed: FROM_THERE, answered: FROM_THERE,
  alarm: { on: isText, name: isText, area: isText, from: isText, since: isText, text: isText, night: isYesOrNo },
  over: { on: isText, name: isText },
});
return { FORM, writeLine, readLine };
})();
partsOfThisVersion['src/talk/offers.ts'] = await (async () => {

return { alarm: partsOfThisVersion['src/talk/acts/alarm.ts'].alarm, over: partsOfThisVersion['src/talk/acts/alarm.ts'].over, ends: partsOfThisVersion['src/talk/acts/hear.ts'].ends, hear: partsOfThisVersion['src/talk/acts/hear.ts'].hear, replied: partsOfThisVersion['src/talk/acts/hear.ts'].replied, tell: partsOfThisVersion['src/talk/acts/hear.ts'].tell, carriedWords: partsOfThisVersion['src/talk/acts/letters.ts'].carried, takeBackWords: partsOfThisVersion['src/talk/acts/letters.ts'].takeBack, say: partsOfThisVersion['src/talk/acts/say.ts'].say, unreadable: partsOfThisVersion['src/talk/acts/say.ts'].unreadable, FORGOTTEN: partsOfThisVersion['src/talk/domain/agents.ts'].FORGOTTEN, isTheirThread: partsOfThisVersion['src/talk/domain/agents.ts'].isTheirThread, keyOf: partsOfThisVersion['src/talk/domain/agents.ts'].keyOf, listed: partsOfThisVersion['src/talk/domain/agents.ts'].listed, listens: partsOfThisVersion['src/talk/domain/agents.ts'].listens, readIn: partsOfThisVersion['src/talk/domain/agents.ts'].readIn, rowIn: partsOfThisVersion['src/talk/domain/agents.ts'].rowIn, standingSaid: partsOfThisVersion['src/talk/domain/agents.ts'].standingSaid, wanted: partsOfThisVersion['src/talk/domain/agents.ts'].wanted, afterTalk: partsOfThisVersion['src/talk/domain/book.ts'].after, arrivedAt: partsOfThisVersion['src/talk/domain/book.ts'].arrivedAt, NO_TALK: partsOfThisVersion['src/talk/domain/book.ts'].EMPTY, wordsByMark: partsOfThisVersion['src/talk/domain/book.ts'].byMark, markIn: partsOfThisVersion['src/talk/domain/book.ts'].markIn, filesFor: partsOfThisVersion['src/talk/domain/book.ts'].filesFor, filesOfTalk: partsOfThisVersion['src/talk/domain/book.ts'].filesOfTalk, filesUnheard: partsOfThisVersion['src/talk/domain/book.ts'].filesUnheard, readUntil: partsOfThisVersion['src/talk/domain/book.ts'].readUntil, threadOf: partsOfThisVersion['src/talk/domain/book.ts'].threadOf, wordsIn: partsOfThisVersion['src/talk/domain/book.ts'].wordsIn, readTalk: partsOfThisVersion['src/talk/forms/talk.ts'].readLine, writeTalk: partsOfThisVersion['src/talk/forms/talk.ts'].writeLine };
})();
partsOfThisVersion['src/talk/views/agents.ts'] = await (async () => {
const { isOwn: isOwn } = partsOfThisVersion['src/people/offers.ts'];
const { isMoved: isMoved, isUnheard: isUnheard } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { later: later, latest: latest, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { keyOf: keyOf, rowIn: rowIn } = partsOfThisVersion['src/talk/domain/agents.ts'];
const { arrivedAt: arrivedAt, shownMark: shownMark, threadOf: threadOf } = partsOfThisVersion['src/talk/domain/book.ts'];
/** What the desk knows beside the journal. `silent`: since when a computer says nothing, or null. `opened`: whether the person has read this. */
/** An answer has this many characters when the rest stands only in T3. */
const CUT_AT = 20_000;
const ONE_CALL_MS = 10 * MINUTE;
const CALLS_MS = 24 * 60 * MINUTE;
/** Whether the threads of this computer are of an area that is open to this person. */
const sees = (who      , { areaOf }                        , on        ) => { const area = areaOf(on); return area !== undefined && who.areas.includes(area); };
/** The area of a computer where it is not the person's own, and else null. */
const apartOf = (who      , { areaOf }                        , on        ) => { const area = areaOf(on); return area === undefined || area === who.areas[0] ? null : area; };
/** Each thing that an agent wrote for words of this person, the oldest first, by what the journal says of it. */
function answersOf(who      , book      , around                                 ) {
  const mine = new Map(book.words.flatMap((one) => { const its = isOwn(who, one.person) ? threadOf(one, around.lead) : null; return its && sees(who, around, its.on) ? [[one.mark, its]         ] : []; }));
  return [...book.heard.filter(({ end, message }) => (end === 'ended' && message !== null) || end === 'answered'), ...book.replied]
    .flatMap(({ mark, at }) => { const its = mine.get(mark); return its ? [{ mark, at, ...its }] : []; })
    .toSorted((one, other) => one.at.localeCompare(other.at));
}
const newsOf = ({ mark, at }                              ) => `talk ${mark} ${at}`;
/** What has not been read in one talk, by the names under which it is read. */
const unreadIn = (who      , book      , around                                            , { on, thread }      ) =>
  !who.runsThePage ? [] : answersOf(who, book, around).filter((one) => one.on === on && one.thread === thread && !around.opened(newsOf(one))).map(newsOf);
/** The same in the talk of before with the coordinator. */
const unreadOld = (who      , book      , around                                                    ) => {
  const { lead, opened, now } = around;
  return !who.runsThePage || !lead ? [] : [...heardFrom(book, { opened, now }).map(({ name }) => name), ...answersOf(who, book, around).filter((one) => one.on === lead.on && one.title === lead.title && !opened(newsOf(one))).map(newsOf)];
};
/** The words for whose answers somebody can be called, each with the first of the answers that came shortly after one another. */
function callsFor(who      , book      , around                                                    ) {
  const { opened, now } = around;
  if (!who.runsThePage) return [];
  const all = answersOf(who, book, around).filter((one) => !opened(newsOf(one)) && one.at > later(now, -CALLS_MS));
  return [...new Set(all.map(({ mark }) => mark))].map((mark) => {
    const these = all.filter((one) => one.mark === mark);
    const { on, thread, title } = these.at(-1) ;
    return { mark: shownMark(mark), title, area: apartOf(who, around, on), talk: keyOf(on, thread), burst: these.reduce((first, { at }) => first === '' || at >= later(first, ONE_CALL_MS) ? at : first, '') };
  });
}
/** The thread of the coordinator: the first in the list with its title, for a computer names the newest of one title first. */
const coordinatorIn = (memory        , lead                ) => lead && memory.lists.get(lead.on)?.rows.find(({ title, child, closed }) => title === lead.title && child === false && closed === false) || null;
/** The names under which what came from the thread of the coordinator is read, of the last day. */
const heardFrom = (book      , { opened, now }                                ) =>
  book.told.filter(({ by, at }) => by !== 'typed' && at > later(now, -CALLS_MS)).map(({ id, at }) => ({ name: `talk coordinator ${id}`, at })).filter(({ name }) => !opened(name));
const NEVER_OLD                 = {};
/** What a row says of a thread that a list holds. */
function rowsFor(who      , book      , around        ) {
  const { lead, silent, memory } = around;
  const unread = answersOf(who, book, around).filter((one) => !around.opened(newsOf(one)));
  const written = book.words.flatMap((one) => { const its = isOwn(who, one.person) ? threadOf(one, lead) : null; return its ? [{ ...its, at: one.at }] : []; });
  const shown = [...memory.lists].filter(([on]) => memory.talks.has(on) && sees(who, around, on)).flatMap(([on, { rows }]) => rows.filter(({ child, closed }) => child === false && closed === false).map((row) => ({ on, row })));
  const isTwin = (row     ) => shown.some((other) => other.row !== row && other.row.title === row.title);
  return { unread, written, shown, valueOf: (on        , row     ) => {
    const isCoordinator = lead?.on === on && row === coordinatorIn(memory, lead);
    const isIt = (one      ) => one.on === on && one.thread === row.id;
    const talked = written.filter(isIt).reduce               ((last, { at }) => last === null ? at : latest(last, at), row.talked);
    const area = apartOf(who, around, on);
    return {
      on, thread: row.id, title: row.title, lead: row.lead, works: silent(on) === null ? row.working : null, talked,
      answered: unread.filter(isIt).at(-1)?.at ?? null, closed: row.closed, twin: isTwin(row),
      ...area !== null && { area }, ...isCoordinator && { coordinator: true }, ...NEVER_OLD,
    };
  } };
}
/** The threads with which the page may talk, in the groups of T3 and in the order of the page, or null when no computer lets it. */
function groupsOf(who      , book      , around        ) {
  const { memory, lead, silent } = around;
  const talks = [...memory.talks].filter(([on]) => sees(who, around, on));
  if (!who.runsThePage || talks.length === 0) return null;
  const lists = [...memory.lists].filter(([on]) => memory.talks.has(on) && sees(who, around, on));
  const { unread, shown, valueOf } = rowsFor(who, book, around);
  const rows = shown.map(({ on, row }) => ({ group: row.group, asks: silent(on) === null && row.asks, value: valueOf(on, row) }));
  /** A coordinator without a row here keeps one, which leads to the talk of before. */
  if (lead && !rows.some(({ value }) => 'coordinator' in value)) {
    const talked = book.words.filter((one) => isOwn(who, one.person) && one.to === null).at(-1)?.at ?? null;
    const answered = [...heardFrom(book, around), ...unread.filter(({ on, title }) => on === lead.on && title === lead.title)].map(({ at }) => at).toSorted().at(-1) ?? null;
    rows.push({ group: null, asks: false, value: { on: lead.on, thread: '', title: lead.title, lead: true, works: null, talked, answered, closed: false, twin: false, coordinator: true, old: true } });
  }
  const latestFirst = (one     , other     ) => (other.talked ?? '').localeCompare(one.talked ?? '');
  const order = (one     , other     ) => Number(other.lead) - Number(one.lead) || latestFirst(one, other) || one.title.localeCompare(other.title);
  const groups = [...new Set(rows.map(({ group }) => group?.id ?? null))].map((id) => {
    const these = rows.filter(({ group }) => (group?.id ?? null) === id);
    return { id, name: these[0]?.group?.name ?? null, talked: these.map(({ value }) => value.talked ?? '').toSorted().at(-1) ?? '', rows: these.toSorted((one, other) => order(one.value, other.value)) };
  }).toSorted((one, other) => Number(one.id === null) - Number(other.id === null) || other.talked.localeCompare(one.talked));
  return { talks, lists, groups };
}
function agentsFor(who      , book      , around        ) {
  const came = groupsOf(who, book, around);
  if (came === null) return null;
  const { memory, silent } = around;
  return {
    read: came.lists.map(([, { at }]) => at).toSorted()[0] ?? null,
    silent: came.talks.flatMap(([on]) => { const since = silent(on); return since === null ? [] : [{ on, since }]; }),
    /** A link to a talk names the computer as T3 does. */
    computers: came.talks.map(([on, environment]) => ({ on, environment, listed: memory.lists.has(on) })),
    groups: came.groups.map(({ name, rows }) => ({ name, rows: rows.map(({ value }) => value) })),
  };
}
/** The same list for a program beside the page. The row that only leads to an older talk is no thread of T3. */
function listedFor(who      , book      , around        ) {
  const { memory, silent } = around;
  const groups = (groupsOf(who, book, around)?.groups ?? []).map(({ id, name, rows }) => ({
    id, name, rows: rows.flatMap(({ asks, value }) => 'old' in value && value.old ? [] : [{
      environment: memory.talks.get(value.on) , thread: value.thread, computer: value.on, area: apartOf(who, around, value.on), title: value.title, lead: value.lead,
      works: value.works !== null, asks, talked: value.talked, closed: !(value.closed === false), silent: silent(value.on) !== null,
    }]),
  }));
  return { form: 1, groups: groups.filter(({ rows }) => rows.length > 0) };
}
/** What Maya puts under a message of the person, which the page does not show. */
function ofMaya(by                  , text        )                                                    {
  const lines = text.split('\n');
  const last = lines.at(-1) ?? '';
  if (!last.startsWith('[maya] ')) return { by, text };
  return { by: last.startsWith('[maya] Spoken') ? 'spoken' : 'maya', text: lines.slice(0, -1).join('\n').trimEnd() };
}
const FOR_MAYA = /^\[(place [^\]:\n]+|choices): [^\n]*\]$/;
/** And what an answer to her ends with, only as its last lines and only in exactly that form. */
function withoutHers(text        ) {
  const lines = text.split('\n');
  while (lines.length > 0 && FOR_MAYA.test(lines.at(-1) ?? '')) lines.pop();
  return lines.join('\n').trimEnd();
}
const filesOf = (files                        ) => files.map(({ name, sha256, bytes, type, says }) => ({ name, sha256, bytes, type: type ?? '', says: says ?? null }));
function wayOf(one       , mark        , on        , turns                 , book      , { silent, now }        , asks         )      {
  const { post } = one;
  const way = (state              , since = post.at)      => ({ state, since, on });
  const arrived = arrivedAt(one);
  if (isMoved(post)) return way('moved', post.lost ?? post.at);
  if (post.lost !== null) return way('gone', post.lost);
  if (arrived === null) {
    const since = silent(on);
    return since !== null ? way('silent', since) : isUnheard(post, now) ? way('unsure') : asks ? way('asks') : way('on-way', post.at);
  }
  const turn = turns.find(({ said }) => said.some((each) => each.mark === mark));
  const heard = book.heard.findLast((each) => each.mark === mark);
  if (turn?.said.some((each) => each.mark === mark && each.answered) || heard?.end === 'answered') return way('answered-there', arrived);
  if (turn?.state === 'waits') return way('next', arrived);
  if (turn?.state === 'held') return way('held', arrived);
  if (turn ? turn.state === 'cancelled' : heard?.end === 'cancelled') return way('dropped', arrived);
  return way('in', arrived);
}
/** One talk, as it is open on the page. `asks`: the questions that wait from this thread. */
function agentFor(who      , book      , around        , want             , asks                   ) {
  const { memory, lead, silent } = around;
  if (!who.runsThePage || !want || want.thread === '' || ![...memory.talks.keys()].some((on) => sees(who, around, on)) || (around.areaOf(want.on) !== undefined && !sees(who, around, want.on))) return null;
  const { on, thread } = want;
  const row             = rowIn(memory, on, thread);
  const read = memory.reads.get(keyOf(on, thread)) ?? null;
  const turns = read?.turns ?? [];
  const isCoordinator = lead?.on === on && row !== null && row === coordinatorIn(memory, lead);
  const words = book.words.flatMap((one) => {
    const its = threadOf(one, lead);
    const isHere = its ? its.on === on && its.thread === thread : isCoordinator && one.to === null;
    return isHere && isOwn(who, one.person) && one.post.state !== 'taken-back' ? [{ one, mark: one.mark, title: its?.title ?? lead?.title ?? '' }] : [];
  });
  /** Words that named this thread and went to the one that took its place. */
  const named = book.words.find((one) => one.to?.on === on && one.to.id === thread && isOwn(who, one.person));
  const moved = words.find(({ one }) => isMoved(one.post))?.one.post ?? null;
  const lost = words.some(({ one }) => one.post.lost !== null && !isMoved(one.post));
  const movedOn = moved && [...memory.talks].find(([, environment]) => environment === moved.on)?.[0];
  const hasList = memory.lists.has(on);
  const state = row ? row.closed === false ? 'open'          : 'closed'          : moved ? 'moved'          : lost || (words.length === 0 && !named && !read) ? 'gone'          : hasList ? 'closed'          : 'open'         ;
  const successor = words.find(({ one }) => one.to !== null && one.to.id !== thread)?.one;
  const replaced = successor?.post.at ?? null;
  const entries          = words.map(({ one, mark }) => ({ kind: 'mine', id: one.id, at: one.at, text: one.text.words ?? '', by: 'page', way: wayOf(one, mark, on, turns, book, around, row?.asks === true), ...one.text.files.length > 0 && { files: filesOf(one.text.files) } }));
  /** What the desk heard from the coordinator before it showed threads stands there once. */
  const before = isCoordinator ? book.told : [];
  for (const { by, id, at, text, files } of before) entries.push(by === 'typed' ? { kind: 'mine', id, at, text, by: 'typed', way: null, files: files.map((name) => ({ name })) } : { kind: 'answer', id, at, text, isCut: false, to: null });
  const known = new Set(before.map(({ id }) => id));
  const written = (kind                     , one                                          , isForMaya         ) => {
    if (!known.has(one.id)) entries.push({ kind, id: one.id, at: one.at, text: isForMaya ? withoutHers(one.text) : one.text, isCut: one.text.length >= CUT_AT, to: null });
  };
  for (const turn of turns) {
    let isForMaya = false;
    for (const { id, at, by, text } of turn.said) {
      if (by === 'page' || text === null) continue;
      const said = ofMaya(by, text);
      if (said.by === 'maya' || said.by === 'spoken') isForMaya = true;
      if (!known.has(id)) entries.push({ kind: 'mine', id, at, text: said.text, by: said.by, way: null });
    }
    if (turn.before) written('before', turn.before, isForMaya);
    if (turn.last) written('answer', turn.last, isForMaya);
    else if (turn.state === 'ended') entries.push({ kind: 'nothing', at: turn.since });
    if (turn.state === 'stopped') entries.push({ kind: 'stopped', at: turn.since });
  }
  for (const { id, at, mark, text, files } of book.replied) {
    const its = words.find((each) => each.mark === mark)?.one.text;
    if (its) entries.push({ kind: 'later', id, at, text, isCut: false, to: its.words ?? its.files[0]?.name ?? '', ...files.length > 0 && { files: filesOf(files) } });
  }
  const works = silent(on) !== null ? null : turns.find((turn) => turn.state === 'works')?.since ?? row?.working ?? null;
  const sorted = entries.toSorted((one, other) => one.at.localeCompare(other.at));
  if (works !== null) sorted.push({ kind: 'working', at: works });
  for (const item of asks) sorted.push({ kind: 'asks', at: around.now, item });
  /** A closed thread has a field only once its computer has looked at it and found that a message goes in. */
  const stands = state === 'closed' ? around.stands?.(on, thread) : undefined;
  /** Words that named this one and went elsewhere say the same where no computer has. */
  const went = named && threadOf(named, lead);
  const tookPlace = state !== 'closed' ? null : stands?.is === 'newer' ? stands.thread : went && went.on === on && went.thread !== thread ? went.thread : null;
  const area = apartOf(who, around, on);
  return {
    ...area !== null && { area },
    on, thread, title: row?.title ?? words.at(-1)?.title ?? named?.to?.title ?? read?.title ?? '', state,
    ...tookPlace !== null && { newer: { on, thread: tookPlace } }, ...stands?.is === 'archived' && { archived: true },
    ...stands?.is === 'open' && tookPlace === null && around.reopens?.(on) === true && { reopens: true }, ...isCoordinator && { coordinator: true },
    movedTo: moved && movedOn && moved.thread ? { on: movedOn, thread: moved.thread.id } : null,
    replaced, older: successor?.to ? { on: successor.to.on, thread: successor.to.id } : null, asOf: silent(on) === null ? null : read?.at ?? null,
    entries: sorted.map((one) => one.kind === 'asks' ? { kind: one.kind, item: one.item } : one),
  };
}
return { unreadIn, unreadOld, callsFor, agentsFor, listedFor, agentFor };
})();
partsOfThisVersion['src/talk/views/alarms.ts'] = await (async () => {
const { idOf: idOf, newsOf: newsOf } = partsOfThisVersion['src/talk/domain/alarm.ts'];
/** So many of those that are over stay on the page. */
const OVER_MOST = 50;
/** What is wrong and what was, the newest first, for the person who runs the page, from the areas that are open to them. `own`: it belongs to their own area. `opened`: when they read it as it stands now, or null. `news`: what they have read then. */
function alarmsFor(who      , { alarms }      , readAt                                 ) {
  if (!who.runsThePage) return [];
  const theirs = alarms.filter(({ area }) => who.areas.includes(area));
  const old = new Set(theirs.filter(({ over }) => over !== null).slice(0, -OVER_MOST));
  return theirs.filter((one) => !old.has(one)).toReversed().map((one) => { const news = newsOf(one); return { id: idOf(one), area: one.area, own: one.area === who.areas[0], from: one.from, since: one.since, at: one.at, text: one.text, night: one.night, over: one.over, opened: readAt(news), news }; });
}
return { alarmsFor };
})();
partsOfThisVersion['src/talk/views/heard.ts'] = await (async () => {
const { hasRight: hasRight, isOfArea: isOfArea } = partsOfThisVersion['src/people/offers.ts'];
const { isMoved: isMoved, wayOf: wayOf } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { arrivedAt: arrivedAt, byMark: byMark, isForCoordinator: isForCoordinator, markIn: markIn, shownMark: shownMark } = partsOfThisVersion['src/talk/domain/book.ts'];
/** The area to which the talk belongs, and the thread that coordinates it: its title, and the computer where it works. */
/** Whether this is the computer where the coordinator works. What it hears no other one does. */
const isWhereTheyTalk = (who      , { area, on }      ) => isOfArea(who, area) && who.computer === on;
/** What people wrote to the coordinator, for a program on a computer of the area to which the talk belongs. */
const wordsOf = (who      , book      , to      ) => !hasRight(who, 'answers') || !isOfArea(who, to.area) ? [] :
  book.words.flatMap((one) => !isForCoordinator(one) ? [] : [{ moment: one.at, heard: { mark: shownMark(one.mark), person: one.person, at: one.at, question: null, to: { id: null, title: to.title }, proof: { text: one.text, signed: one.signed }, ended: null, use: null, replies: [] } }]);
/** The letters with words that have not arrived: those to the coordinator for its computer, and those to a thread for the computer where that works, of its area alone.
 * `area`: that of the computer, null for the area of the page, or undefined for one that brings no words to threads. `counts`: whether the key that signed them still does; what a key signed that has ended since stays here. */
const wordLettersFor = (who      , book      , lead             , counts                           , area                           ) =>
  book.words.flatMap((one) => {
    const to = one.to ? one.area === area && who.computer === one.to.on && one.post.state !== 'taken-back' && !isMoved(one.post) ? { id: one.to.id, title: one.to.title } : null
      : lead && isWhereTheyTalk(who, lead) && isForCoordinator(one) ? { id: null, title: lead.title } : null;
    return !to || arrivedAt(one) !== null || !counts(one) ? [] : [{ kind: 'words'         , mark: shownMark(one.mark), at: one.at, way: wayOf(one.post), to, person: one.person, proof: { text: one.text, signed: one.signed } }];
  });
/** These words, for whoever wants to read them once more where they go. */
function oneOf(who      , book      , lead             , mark        , area                           ) {
  const one = area === undefined ? null : byMark(book, markIn(mark, area));
  const isTheirs = one && (one.to ? who.computer === one.to.on : lead !== null && isWhereTheyTalk(who, lead) && isForCoordinator(one));
  return one && isTheirs ? { mark, person: one.person, at: one.at, proof: { text: one.text, signed: one.signed } } : null;
}
return { isWhereTheyTalk, wordsOf, wordLettersFor, oneOf };
})();
partsOfThisVersion['src/talk/views/talk.ts'] = await (async () => {
const { isOwn: isOwn } = partsOfThisVersion['src/people/offers.ts'];
const { isUnheard: isUnheard, unwritten: unwritten } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { arrivedAt: arrivedAt, isForCoordinator: isForCoordinator, waitsLong: waitsLong } = partsOfThisVersion['src/talk/domain/book.ts'];
/** So much of the talk goes to the page, the newest. */
const SHOWN_MOST = 200;
/** The computer where the coordinator works, and since when it says nothing, or null while it speaks. */
/** Why words lie here: the computer says nothing, or the coordinator has no open thread there. Null for a reason that nobody knows. */
const heldOf = ({ post }       , { on, silent }       ) => silent !== null ? { why: 'silent'         , on, since: silent } : unwritten(post);
const wayOf = (one       , place       , now        ) => {
  const arrived = arrivedAt(one);
  return arrived !== null ? { state: 'got'         , arrived } : isUnheard(one.post, now) ? { state: 'unsure'         , arrived } : waitsLong(one, now) ? { state: 'waits'         , arrived, held: heldOf(one, place) } : { state: 'on-way'         , arrived };
};
/** The talk with the coordinator, for whoever runs the page. `works`: since when the coordinator works, or null. What came from the thread is shown as said there, and never as signed. */
function talkFor(who      , { words, told }      , { place, works, now }                                                            ) {
  if (!who.runsThePage || place === null) return [];
  const all = [
    ...words.filter((one) => isOwn(who, one.person) && isForCoordinator(one)).map((one) => ({ kind: 'mine', id: one.id, at: one.at, text: one.text.words ?? '', files: one.text.files.map(({ name }) => ({ name })), ...wayOf(one, place, now) }         )),
    ...told.map(({ by, id, at, text, files }) => by === 'typed' ? { kind: 'typed', id, at, text, files: files.map((name) => ({ name })) }          : { kind: 'coordinator', id, at, text }         ),
  ];
  return [...all.toSorted((one, other) => one.at.localeCompare(other.at)).slice(-SHOWN_MOST), ...works === null ? [] : [{ kind: 'working', id: 'working', at: works }         ]];
}
return { talkFor };
})();
partsOfThisVersion['src/apps/desk.ts'] = await (async () => {
const { AGENTS: AGENTS, ANSWER: ANSWER, TAKE_BACK: TAKE_BACK, WAITING: WAITING, afterAnswers: afterAnswers, answerNamed: answerNamed, isPickable: isPickable, saidIn: saidIn, whyNot: whyNot, bringBack: bringBack, carriedAnswer: carriedAnswer, clears: clears, did: did, endedBy: endedBy, hasTaken: hasTaken, everyAnswer: everyAnswer, filesWaitingFor: filesWaitingFor, give: give, IN_HAND_MS: IN_HAND_MS, isDecided: isDecided, isHeld: isHeld, isHere: isHere, isInTheWay: isInTheWay, keepBack: keepBack, KEPT_MS: KEPT_MS, isAskedBack: isAskedBack, laterFor: laterFor, NO_ANSWERS: NO_ANSWERS, open: open, putOff: putOff, readAnswers: readAnswers, reply: reply, send: send, standBy: standBy, standingOf: standingOf, takeBack: takeBack, use: use, wornOut: wornOut, writeAnswers: writeAnswers, wroteLast: wroteLast } = partsOfThisVersion['src/answers/offers.ts'];
const { answersTo: answersTo, heardOf: heardOf, lettersFor: lettersFor, markedFor: markedFor, shortFor: shortFor, standsFor: standsFor } = partsOfThisVersion['src/answers/views/carried.ts'];
const { answersFor: answersFor, ownFor: ownFor } = partsOfThisVersion['src/answers/views/log.ts'];
const { sentFor: sentFor } = partsOfThisVersion['src/answers/views/sent.ts'];
const { notTaken: notTaken, takenSaid: takenSaid, waitingSaid: waitingSaid } = partsOfThisVersion['src/answers/views/maya.ts'];
const { filled: filled, isDevice: isDevice, isZone: isZone, openCalls: openCalls } = partsOfThisVersion['src/calls/offers.ts'];
const { reasonsFor: reasonsFor } = partsOfThisVersion['src/calls/views/reasons.ts'];
const { switchFor: switchFor } = partsOfThisVersion['src/calls/views/switch.ts'];
const { awaited: awaited, countsOn: countsOn, heardFrom: heardFrom, silentSince: silentSince, settingsOf: settingsOf, watchComputers: watchComputers, worksSince: worksSince } = partsOfThisVersion['src/computers/offers.ts'];
const { computersFor: computersFor } = partsOfThisVersion['src/computers/views/computers.ts'];
const { askerOf: askerOf, computerSeer: computerSeer, COPIED: COPIED, copiedBy: copiedBy, deskSeer: deskSeer, deviceOf: deviceOf, opens: opens, afterPeople: afterPeople, hasRight: hasRight, isComputer: isComputer, isEnded: isEnded, isOwn: isOwn, isOfArea: isOfArea, maySee: maySee, NO_PEOPLE: NO_PEOPLE, read: read, readAt: readAt, readCopied: readCopied, readPeople: readPeople, RIGHTS: RIGHTS, stranger: stranger, tellDesk: tellDesk, whichComputer: whichComputer, whoAsks: whoAsks, writePeople: writePeople } = partsOfThisVersion['src/people/offers.ts'];
const { opensFor: opensFor } = partsOfThisVersion['src/people/views/opens.ts'];
const { answeredTo: answeredTo, bytesFor: bytesFor, isKnown: isKnown, lookOf: lookOf, nothingFor: nothingFor, placeFor: placeFor, repliedTo: repliedTo } = partsOfThisVersion['src/people/views/look.ts'];
const { consistsOf: consistsOf, copyStands: copyStands, pieceNow: pieceNow } = partsOfThisVersion['src/copies/offers.ts'];
const { copyFor: copyFor, pieceOfAll: pieceOfAll } = partsOfThisVersion['src/copies/views/given.ts'];
const { ask: ask, BRING: BRING, CALL: CALL, CALL_MOST: CALL_MOST, carriedEnd: carriedEnd, change: change, close: close, closedBy: closedBy, consentFor: consentFor, COPY_PIECE: COPY_PIECE, itemOf: itemOf, mayEnd: mayEnd, nextFor: nextFor, openFor: openFor, openQuestions: openQuestions, PIECE_OF: PIECE_OF, questionFor: questionFor, withdraw: withdraw } = partsOfThisVersion['src/questions/offers.ts'];
const { closingsFor: closingsFor, countFor: countFor, foundFor: foundFor, listFor: listFor, toldTo: toldTo, wholeFor: wholeFor } = partsOfThisVersion['src/questions/views/told.ts'];
const { overFor: overFor, waitingFor: waitingFor } = partsOfThisVersion['src/questions/views/waiting.ts'];
const { isFinal: isFinal } = partsOfThisVersion['src/shared/both/answers.js'];
const { agreesTo: agreesTo } = partsOfThisVersion['src/shared/both/text.js'];
const { wallOf: wallOf } = partsOfThisVersion['src/shared/both/hours.js'];
const { clearOut: clearOut, FILES_MOST: FILES_MOST, hasFile: hasFile, isSum: isSum, partOf: partOf, PIECE: PIECE, ROOM: ROOM, roomIn: roomIn, settles: settles, takePiece: takePiece, takesWords: takesWords, together: together, wordFor: wordFor } = partsOfThisVersion['src/shared/acts/files.ts'];
const { openBook: openBook } = partsOfThisVersion['src/shared/acts/open-book.ts'];
const { fault: fault } = partsOfThisVersion['src/shared/domain/fault.ts'];
const { isText: isText, isWhole: isWhole } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { letGo: letGo } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { between: between, DAY: DAY, HOUR: HOUR, isMoment: isMoment, later: later, MINUTE: MINUTE, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { saysOf: saysBack } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { afterTalk: afterTalk, alarm: alarm, carriedWords: carriedWords, ends: ends, filesFor: filesFor, filesOfTalk: filesOfTalk, filesUnheard: filesUnheard, FORGOTTEN: FORGOTTEN, hear: hear, isTheirThread: isTheirThread, keyOf: keyOf, listed: listed, listens: listens, NO_TALK: NO_TALK, over: over, readIn: readIn, readTalk: readTalk, readUntil: readUntil, replied: replied, rowIn: rowIn, say: say, standingSaid: standingSaid, takeBackWords: takeBackWords, tell: tell, threadOf: threadOf, unreadable: unreadable, wanted: wanted, wordsByMark: wordsByMark, markIn: markIn, wordsIn: wordsIn, writeTalk: writeTalk } = partsOfThisVersion['src/talk/offers.ts'];
const { agentFor: agentFor, agentsFor: agentsFor, listedFor: listedFor, callsFor: callsFor, unreadIn: unreadIn, unreadOld: unreadOld } = partsOfThisVersion['src/talk/views/agents.ts'];
const { alarmsFor: alarmsFor } = partsOfThisVersion['src/talk/views/alarms.ts'];
const { isWhereTheyTalk: isWhereTheyTalk, oneOf: oneOf, wordLettersFor: wordLettersFor, wordsOf: wordsOf } = partsOfThisVersion['src/talk/views/heard.ts'];
const { talkFor: talkFor } = partsOfThisVersion['src/talk/views/talk.ts'];
/** What stands behind the desk. */
/** `no-list`: the settings say nothing of who must not see the page, and it has several areas. `no-address`: the last call for the page had none that counts, less than ten minutes ago. */
/** How often whoever has to be called is called: while somebody looks, and otherwise. */
const [LOOKED_AT, ALONE] = [10 * SECOND, MINUTE];
/** An address of a page to click is good for this long, and once. */
const TICKET_MS = MINUTE;
/** Whatever a device says that is neither an answer nor words nor a file is shorter than this, and so is each name that the desk keeps. */
const [SAID_MOST, NAME_MOST] = [64_000, 500];
/** A page to click is small. Whatever is larger is fetched in parts. */
const CLICKED_MOST = 5 * PIECE;
/** What the desk says under this name is that its copy is too old. The wire takes no name with a space, so no computer can have an alarm that is called the same. */
const COPY_ALARM = 'the copy';
/** It looks at least once a minute. When that did not happen for so long, its computer slept. */
const SLEPT_MS = 10 * MINUTE;
/** One call of a program beside the web server has no address of a device, and must not stand as a fault for good. */
const UNADDRESSED_MS = 10 * MINUTE;
/** So much goes to a computer in one reply. */
const LETTERS_MOST = { at_a_time: 20, bytes: 8_000_000 };
/** Whatever stands behind the desk may fail in a way of its own. Then nobody knows what became of the call, `failed` hears why, and nothing else stands still for it. */
function heldApart({ calls, copies = null, engineRoom = null, failed, room = () => {}, noTalk = () => {}, taken = () => {}, pageIs = () => {}, called }        ) {
  const nobodyKnows = (error         )                  => { failed(error); return 'could not ask'; };
  const orNobodyKnows =                               (does                                  ) => (...asks      )                                  => (async () => does(...asks))().catch(nobodyKnows);
  return {
    calls: calls && { ...calls, push: { send: orNobodyKnows((device, call) => calls.push.send(device, call)) }                }, copies, room, noTalk, taken, pageIs, called,
    engineRoom: engineRoom && { ask: orNobodyKnows(() => engineRoom.ask()), act: orNobodyKnows((act      ) => engineRoom.act(act)), settings: orNobodyKnows(() => engineRoom.settings()), set: orNobodyKnows((change        , tries         ) => engineRoom.set(change, tries)), tryAll: orNobodyKnows((changes                   ) => engineRoom.tryAll(changes)) }                     ,
  };
}
function desk(ports       , whole        , { name, areas: apart, computers, rights, confirms = [], pages, words, ownFiles = FILES_MOST, people: settled, noPageFor = null }          ) {
  const { clock } = ports;
  const behind = heldApart(whole);
  const now = () => clock.now();
  /** What each computer said when it last came, or since when it is awaited. */
  let heard = awaited(computers.map((one) => one.name), now());
  const machines = behind.engineRoom && watchComputers({ engineRoom: behind.engineRoom, clock });
  const settings = behind.engineRoom && settingsOf(behind.engineRoom);
  /** The talk on the page belongs to the first area. */
  const lead = apart[0]?.coordinator ? { area: apart[0].name, ...apart[0].coordinator } : null;
  /** Its file is damaged, so there is none until somebody has mended that and started the desk anew. */
  let isTalkLost = false;
  /** What the computers said of their threads. */
  let memory         = FORGOTTEN;
  /** When each talk was last open on a page, by the time that runs. */
  const openTalks = new Map                                    ();
  /** The computers whose last round said that the page may not talk with their threads. */
  const mute = new Set        ();
  /** The computers that bring words into a closed thread. */
  const opensClosed = new Set        ();
  /** How a thread stands for words, as its computer said with what was said there. */
  const standings = new Map                  ();
  /** The area under which the words of this computer are kept and counted: null for that of the page, and undefined for a computer of no area of this desk. */
  const apartName = (who      )                            => areaOf(who) === undefined ? undefined : areaOf(who) === apart[0] ? null : areaOf(who) .name;
  const areaNameOf = (computer        ) => [...named.values()].find((one) => one.name === computer)?.area;
  const leading = lead && { on: lead.on, title: lead.title };
  let room       = 'enough';
  function standsWith(is      )       { if (is !== room) behind.room(room = is); }
  /** Every writing tells how it stands with the disk. */
  const told =                         (does                                     ) => async (...asks      ) => { const came = await does(...asks); if (came !== 'written') standsWith(ROOM[came]); return came; };
  const telling = (one         )          => ({ ...one, add: told(one.add), keep: told(one.keep) });
  const files            = { ...ports.files, put: told(ports.files.put) };
  const looksForRoom = async () => { standsWith(await roomIn(ports.files, room)); };
  /** Whether nothing new is taken. A disk that was full a moment ago is asked again first. */
  const isFull = async () => { if (!takesWords(room)) await looksForRoom(); return !takesWords(room); };
  /** Whether no file comes any more. */
  const isShort = async () => { if (room !== 'enough') await looksForRoom(); return room !== 'enough'; };
  let books               = null;
  const opened = ()        => { if (!books) throw fault('somebody asked a desk that has not started'); return books; };
  /** When somebody looked last, by the time that runs whatever the clock on the wall was set to. */
  let looked = -Infinity;
  /** When the list of threads was last asked for, by the same time. */
  let listAsked = -Infinity;
  /** When each device looked last, by the same time. */
  const lookedAt = new Map                ();
  /** Which round comes next. An older one that wakes up finds that it is no longer meant. */
  let round = 0;
  /** Each computer that may ask, by its key. */
  const named = new Map(computers.filter(({ area }) => apart.some((one) => one.name === area)).map((one) => [one.key, { ...one, rights: new Set(RIGHTS.filter((right) => rights?.[right]?.includes(one.name) === true)), confirms: confirms.filter(({ computer }) => computer === one.name).map(({ area }) => area) }]));
  const areaOf = (who      ) => apart.find((one) => one.name === who.area);
  /** The row of numbers of an area ends where the next one begins. */
  const rowOf = ({ first }                           ) => ({ first, until: apart.reduce               ((next, one) => one.first > first && (next === null || one.first < next) ? one.first : next, null) });
  /** Whether this thread is that of the lead who coordinates the area of this computer. */
  const isCoordinator = (who      , title                    ) => { const lead = areaOf(who)?.coordinator ?? null; return lead !== null && lead.on === who.computer && lead.title === title; };
  const isOfTheTalk = (mark        ) => mark.startsWith('W');
  const isTheirPlace = (who      ) => lead !== null && isWhereTheyTalk(who, lead);
  /** Whether words of this mark are for this computer to carry: those to a thread, or those to the coordinator. */
  const carriesWords = (who      , mark        ) => { const area = apartName(who); const one = area === undefined ? null : wordsByMark(opened().talk.book, markIn(mark, area)); return one?.to ? who.computer === one.to.on : isTheirPlace(who); };
  /** The name under which the journal has the words that a computer calls so. A computer of no area names nothing that is there. */
  const theirMark = (who      , mark        ) => markIn(mark, apartName(who) ?? null);
  const isOurs = (who      , mark        ) => isOfTheTalk(mark) ? carriesWords(who, mark) : aboutOf(who, mark) !== null;
  /** The question that a letter to its asker is about, for a computer of its area. */
  const aboutOf = (who      , mark        ) => questionFor(who, opened().questions.book, itemOf(mark) ?? '');
  const tickets = new Map                                              ();
  /** Of one kind one thing goes after the other, also after one that failed. */
  const turns = new Map                          ();
  function inTurn(key        , work                     )                { const mine = (turns.get(key) ?? Promise.resolve()).then(work, work); turns.set(key, mine); return mine; }
  /** Files that nobody needs any more, by their sums, and when somebody last brought or named one. */
  let outworn                      = new Set();
  const touched = new Map                ();
  const touch = (sha256        ) => { touched.set(sha256, clock.passed()); };
  const isTheirs = (who      , sha256        ) => isComputer(who) ? isBesideOwn(who, sha256) : isBeside(who, sha256) || isFrom(who, sha256);
  /** The computers of an area bring for each other, and a person for nobody else. A sum is no secret, so whoever only names a file that lies here for others hears what they would hear of one that never was, after the same work of the disk. */
  const bringer = (who      ) => wordFor([who.area, who.name]);
  /** Whether whoever names these files may, and has brought what is not theirs yet. Only when none is missing they are put with all others, for whoever lacks one names them all once more. */
  async function lacking(who      , all                                              )                             {
    const named = [...new Map(all.map((one) => [`${one.sha256} ${one.bytes}`, { ...one, by: isTheirs(who, one.sha256) ? null : bringer(who) }])).values()];
    const lacks           = [];
    for (const one of named) { touch(one.sha256); if (!await hasFile(files, one)) lacks.push(one.sha256); }
    if (lacks.length === 0) for (const one of named) if (one.by !== null && !await settles(files, one)) lacks.push(one.sha256);
    if (lacks.length === 0) outworn = new Set([...outworn].filter((sha256) => !named.some((one) => one.sha256 === sha256)));
    return lacks;
  }
  const hasFiles = (who      ) => async (all                                              ) => (await lacking(who, all)).length === 0;
  /** The questions that wait for somebody: nobody took them back, and nobody has answered them as they read now. */
  const unanswered = (who      ) => openFor(who, opened().questions.book).filter(({ asked }) => endedBy(opened().answers.book, asked) === null);
  /** Those that nobody has decided, also when somebody wrote and chose nothing. */
  const undecided = (who      ) => openFor(who, opened().questions.book).filter(({ asked }) => !isDecided(opened().answers.book, asked));
  /** There is one person of the page: who asks at its doors, and whom the desk calls. */
  const person = () => whoAsks(settled, { who: 'page' });
  const runner = () => person().name ?? '';
  const wall = { address: pages[0], noPageFor, areas: apart.length };
  /** What was told last of why the page stays shut. */
  let shut                  = null;
  const tells = (why                 ) => { if (why !== shut) behind.pageIs(shut = why); };
  if (noPageFor === null && apart.length > 1) tells('no-list');
  /** When the last call without an address came, by the time that runs. */
  let unaddressed = 0;
  const lapses = () => { if (shut === 'no-address' && clock.passed() - unaddressed >= UNADDRESSED_MS) tells(null); };
  /** Where each computer called from last, in memory alone. One whose address is unknown is not here. */
  const callsFrom = new Map                ();
  function calledFrom(computer        , forwarded                    ) {
    const from = deviceOf(forwarded ?? null);
    if (from === null) callsFrom.delete(computer); else callsFrom.set(computer, from);
  }
  /** What `status` on the computer of the desk hears of the page, and no other computer. */
  function pageStands() {
    lapses();
    const own = apart[0]?.name;
    const on = noPageFor === null || noPageFor.length === 0 ? [] : computers.flatMap(({ name: computer, area }) => { const from = callsFrom.get(computer); return area === own || from === undefined || noPageFor.includes(from) ? [] : [{ computer, area, from }]; });
    return { ...shut === null ? {} : { page: shut }, ...on.length === 0 ? {} : { opens_on: on } };
  }
  /** A question as it reads now, or null when nobody asks it any more or it is not there for whoever wants it. */
  const asksNow = (who      , item         )                  => { const one = isText(item) ? questionFor(who, opened().questions.book, `${item}`) : null; return one?.ended === null ? one.asked : null; };
  /** The same, and one that the coordinator closed with an earlier answer: its person may still say something else. */
  const takesAnswer = (who      , item         )                  => { const one = isText(item) ? questionFor(who, opened().questions.book, `${item}`) : null; return one && (one.ended === null || one.ended.cites !== null) ? one.asked : null; };
  /** What could not be written now is tried again. */
  const again = (came              , work                     ) => { if (!came.ok) clock.after(LOOKED_AT, work); };
  /** Its ten seconds are over. */
  async function goesOut(one        )                {
    again(await send(opened().answers, one, { now: now(), counts: !isEnded(opened().people.book, one.text.key) }), () => goesOut(one));
  }
  /** The seconds are counted by the time that runs, for the clock on the wall can be set back meanwhile, and a timer can come a little early. */
  function holds(one        )       {
    if (one.way.until === null) return;
    const ends = clock.passed() + Math.min(IN_HAND_MS, Math.max(0, between(now(), one.way.until)));
    const waits = () => clock.after(Math.max(0, ends - clock.passed()), async () => { if (clock.passed() < ends) waits(); else await goesOut(one); });
    waits();
  }
  /** What a key signed that has ended stays here, as long as no computer has fetched it. */
  async function keepsBack()                        {
    const { people, answers } = opened();
    for (const one of everyAnswer(answers.book)) {
      if (one.way.state !== 'sent' || !isHere(one.way) || !isEnded(people.book, one.text.key)) continue;
      const came = await keepBack(answers, one, now());
      if (!came.ok) return came;
    }
    return done(null);
  }
  /** A letter that waits because a computer of version 0.1.8 doubted the page hears, once, that it can go on. Nobody compares any page now, so nothing else would say it. */
  const clearsUp = (isMine                          )                        => clears(opened().answers, isMine, now());
  /** Everybody for whom something new waits is called, on each device that wants it. */
  const callAll = () => inTurn('the calls', async () => {
    await opened().calls?.round({ reasonsOf, unheard: [], lookedAt: (id) => lookedAt.get(id) ?? -Infinity });
  });
  function goRound(ms        )       {
    const mine = round += 1;
    clock.after(ms, async () => {
      if (mine !== round) return;
      try { await looksForRoom(); await looksAtCopy(); } finally { clock.after(0, callAll); if (mine === round) goRound(clock.passed() - looked < MINUTE ? LOOKED_AT : ALONE); }
    });
  }
  function ownParts(who      ) {
    const { people, questions, answers } = opened();
    const at = now();
    const askedOn = (item        ) => { const on = questionFor(who, questions.book, item)?.on; return { on: on ?? '', silent: on === undefined ? null : silentSince(heard, on, at) }; };
    const waiting = waitingFor(who, questions.book, ownFor(who, answers.book, at), at);
    const withdrawn = (item        ) => waiting.ended.find((one) => one.item === item && one.why === 'withdrawn') ?? null;
    return { waiting, mine: answersFor(who, answers.book, askedOn, (news) => readAt(people.book, who, news) !== null, (sha256) => outworn.has(sha256), (on, key) => countsOn(heard, on, key), at, withdrawn) };
  }
  /** Why the device at this place is called. */
  function reasonsOf(_id        , zone        ) {
    const who = person();
    if (who.name === null || behind.calls === null) return null;
    const { waiting, mine } = ownParts(who);
    const answered = callsFor(who, opened().talk.book, { lead: leading, now: now(), areaOf: areaNameOf, opened: (news) => readAt(opened().people.book, who, news) !== null });
    return reasonsFor(who, { ...waiting, log: mine.log, alarms: alarmsOf(who), answered }, behind.calls.says, zone, now());
  }
  const alarmsOf = (who      ) => alarmsFor(who, opened().talk.book, (news) => readAt(opened().people.book, who, news));
  /** What comes of an alarm on the devices of whoever runs the page. */
  function callsBy(area        )                   {
    const { calls } = opened();
    const theirs = (calls?.book ?? []).filter(({ refused }) => !refused && person().areas.includes(area));
    return theirs.length === 0 ? 'nobody' : 'now';
  }
  /** The files of this person that wait here, for an agent or for the coordinator. */
  const filesFrom = (who      ) => { const isTheirs = (person        ) => isOwn(who, person); return [...filesWaitingFor(opened().answers.book, isTheirs), ...filesUnheard(opened().talk.book, isTheirs)]; };
  const takesFiles = (who      ) => (more                                              ) => more.length === 0 || together([...filesFrom(who), ...more]) <= ownFiles;
  function aroundFor(who      ) {
    const at = now();
    return { memory, lead: leading, now: at, areaOf: areaNameOf, reopens: (on        ) => opensClosed.has(on), stands: (on        , thread        ) => standings.get(keyOf(on, thread)), silent: (on        ) => silentSince(heard, on, at), opened: (news        ) => readAt(opened().people.book, who, news) !== null };
  }
  /** The threads and the open talk, for whoever runs the page. */
  function talksFor(who      , want             ) {
    const { talk } = opened();
    const around = aroundFor(who);
    const asks = want ? unanswered(who).filter(({ thread, on }) => thread?.id === want.thread && on === want.on).map(({ asked }) => asked.item) : [];
    return { agents: agentsFor(who, talk.book, around), agent: agentFor(who, talk.book, around, want, asks) };
  }
  /** Whoever has a talk open has read it, and the computer is asked for its turns. */
  async function opensTalk(who      , want      )                {
    /** No thread is named for the talk of before with the coordinator. */
    const isOld = want.thread === '';
    if (!isOld) openTalks.set(keyOf(want.on, want.thread), { want, at: clock.passed() });
    const around = { lead: leading, now: now(), areaOf: areaNameOf, opened: (one        ) => readAt(opened().people.book, who, one) !== null };
    for (const news of isOld ? unreadOld(who, opened().talk.book, around) : unreadIn(who, opened().talk.book, around, want)) await read(opened().people, who, news, now());
  }
  /** Where words that name a thread go, when that takes any. */
  function threadFor(who      , on        , id        ) {
    const its = areaNameOf(on);
    if (its === undefined || !who.areas.includes(its)) return null;
    const area = its === apart[0]?.name ? null : its;
    const row = rowIn(memory, on, id);
    if (row) return row.child === false && row.closed === false ? { id, title: row.title, on, area } : null;
    const known = opened().talk.book.words.map((one) => threadOf(one, leading)).find((one) => one?.on === on && one.thread === id);
    /** Before the list of a computer has come, nobody knows that the thread is gone, so the computer decides. */
    if (!memory.lists.has(on) && !mute.has(on)) return { id, title: known?.title ?? '', on, area };
    /** It stands in no list, so it is closed or gone, and the computer that opens closed threads decides which. */
    const title = known?.title || memory.reads.get(keyOf(on, id))?.title;
    return opensClosed.has(on) && memory.talks.has(on) && title ? { id, title, on, area } : null;
  }
  const partsFor = (who      , place         , about         ) => ({ ...shownTo(who, place, about), full: !takesWords(room), files: { left: Math.max(0, ownFiles - together(filesFrom(who))), short: room !== 'enough' } });
  /** The sum by which the page knows the place where this desk calls it: what it says of that switch in `calls.has`. */
  const placeOf = (place         ) => isText(place) ? opened().calls?.book.find(({ to, zone }) => sumOf(`${to.endpoint}\n${zone}`) === place)?.id : undefined;
  function shownTo(who      , place          = null, about          = null) {
    const { talk, calls } = opened();
    const at = now();
    const { waiting, mine } = ownParts(who);
    const over = overFor(who, opened().questions.book, ownFor(who, opened().answers.book, at), about);
    const older = over?.ended && !waiting.ended.some(({ item }) => item === over.ended?.item) ? [over.ended] : [];
    return {
      ...waiting, over: over?.item ?? null, at, address: new URL(pages[0]).host, runs: runner(),
      calls: calls && behind.calls && switchFor(who, calls.book, behind.calls.key, placeOf(place)), ended: [...waiting.ended, ...older, ...mine.ended], log: [...mine.log, ...talkFor(who, talk.book, { place: lead && { on: lead.on, silent: silentSince(heard, lead.on, at) }, works: lead && worksSince(heard, lead.on, at), now: at })], isLed: lead !== null, noTalk: isTalkLost ? name : null, news: mine.news, alarms: alarmsOf(who).map(({ news: _, night: __, ...one }) => one), computers: who.runsThePage && machines?.isThere === true,
    };
  }
  const newsFor = (who      ) => ownParts(who).mine.news.map(({ id }) => id);
  /** What they have read when they open this row. An alarm that is over since they last looked is something new. */
  const newsBy = (who      , id        )                => alarmsOf(who).find((one) => one.id === id)?.news ?? (newsFor(who).includes(id) ? id : null);
  /** What a person can do with one thing that they name. */
  const NAMED                                                                                   = {
    'take-back': async (who, id) => who.name !== null && wordsIn(opened().talk.book, who.name, id) ? takeBackWords(opened().talk, who.name, id, now()) : takeBack(opened().answers, who, id, now()),
    opened: async (who, id) => {
      if (answerNamed(opened().answers.book, id)) return open(opened().answers, who, id, now());
      const news = newsBy(who, id);
      return news === null ? refuse('unknown-news') : read(opened().people, who, news, now());
    },
    'stand-by': async (who, id, { shown }) => Number.isInteger(shown) ? standBy(opened().answers, who, id, Number(shown), (item) => asksNow(who, item), now()) : refuse('bad-call'),
  };
  const DOES                                                                       = {
    async answer(who, handed) {
      const { answers } = opened();
      const { question } = handed                                     ;
      const came = await give(answers, who, handed, { question: takesAnswer(who, question?.item), now: now(), hasFiles: hasFiles(who), most: words, isFull: await isFull(), takesFiles: takesFiles(who) });
      const one = came.ok ? answerNamed(answers.book, `${handed['id']}`) : null;
      if (one) holds(one);
      return came;
    },
    async 'put-off'(who, { item, until }) { return isText(item) && isText(until) ? putOff(opened().answers, who, asksNow(who, item), `${until}`, { now: now(), tells: questionFor(who, opened().questions.book, `${item}`)?.thread != null }) : refuse('bad-call'); },
    async 'bring-back'(who, { item }) { const one = asksNow(who, item); return one ? bringBack(opened().answers, who, one, now()) : refuse('bad-call'); },
    async say(who, handed) {
      return say(opened().talk, who, handed, { isLed: lead !== null, now: now(), hasFiles: hasFiles(who), isFull: await isFull(), takesFiles: takesFiles(who), thread: (on, id) => threadFor(who, on, id) });
    },
    async 'call-me'(who, { device, zone }) {
      const { calls } = opened();
      if (!calls || !isDevice(device) || !isZone(zone)) return refuse('bad-call');
      /** A page is known by its place alone. */
      const id = sumOf(device.endpoint);
      return calls.add({ id, to: { endpoint: device.endpoint, keys: { p256dh: device.keys.p256dh, auth: device.keys.auth } }, zone, reasons: reasonsOf(id, zone)?.reasons ?? [] });
    },
    async 'do-not-call'(_who, { place }) { const [{ calls }, id] = [opened(), placeOf(place)]; return calls && id !== undefined ? calls.remove(id) : refuse('bad-call'); },
  };
  /** What came is a text of JSON that holds one object, or nothing that anybody could use. One that is nested deeper than this program can follow is a `RangeError`. A letter that is only half of one can be neither signed nor written down. */
  const broken = ()        => { throw new SyntaxError('half a letter'); };
  function handedIn({ body }                     , most = SAID_MOST)                {
    if (body.length > most) return null;
    let one         ;
    try { one = JSON.parse(new TextDecoder().decode(body), (name, value) => name.isWellFormed() && (typeof value !== 'string' || value.isWellFormed()) ? value : broken()); } catch (error) { if (error instanceof SyntaxError || error instanceof RangeError) return null; throw error; }
    return typeof one === 'object' && one !== null && !Array.isArray(one) ? one           : null;
  }
  const whoIs = (asked       ) => whoAsks(settled, asked);
  async function does(who      , handed               )                        {
    const [what, id] = [handed?.['do'], handed?.['id']];
    if (isText(id) && `${id}`.length > NAME_MOST) return refuse('bad-call');
    const work = Object.entries(DOES).find(([name]) => name === what)?.[1];
    if (handed && work) return work(who, handed);
    const named = Object.entries(NAMED).find(([name]) => name === what)?.[1];
    return handed && named && isText(id) ? named(who, `${id}`, handed) : refuse('bad-call');
  }
  /** What came of it: taken, with until when it can be taken back, or why not. */
  /** An answer from beside the page goes the road of one of the page: what that one would hold, the desk fills in itself. */
  async function answersBeside(who      , { id, item, print, pick, words }                   )                  {
    const { answers, questions } = opened();
    const named = `${item}`;
    const told = (one        ) => one.way.code !== null && one.way.state === 'refused' ? { why: whyNot(one.way.code) } : { until: one.way.until };
    const same = answerNamed(answers.book, id);
    if (same) {
      if (same.text.item !== named || same.text.print !== print || !isOwn(who, same.person)) return { why: 'bad-call' };
      return same.way.state === 'taken-back' ? { why: 'gone' } : told(same);
    }
    const asked = asksNow(who, named);
    if (!asked) return { why: questionFor(who, questions.book, named)?.ended?.cites != null ? 'answered' : 'gone' };
    if (asked.print !== print) return { why: 'changed' };
    if (!isPickable(asked)) return { why: 'page-only' };
    const before = standingOf(answers.book, asked);
    const instead = before && isOwn(who, before.person) && isAskedBack(before.way) ? before.id : null;
    const came = await does(who, { do: 'answer', id, about: null, instead, question: asked, pick, words: saidIn(words), files: [] });
    if (!came.ok) return { why: whyNot(came.refused) };
    const made = answerNamed(answers.book, id);
    return made ? told(made) : { why: 'bad-call' };
  }
  async function takesBackBeside(who      , id        )                  {
    const { answers } = opened();
    const one = answerNamed(answers.book, id);
    if (!one || !isOwn(who, one.person) || one.way.state === 'refused') return { why: 'gone' };
    if (one.way.state === 'taken-back') return { until: null };
    if (!isPickable(one.question) || one.text.files.length > 0) return { why: 'page-only' };
    const came = await takeBack(answers, who, id, now());
    if (!came.ok) return { why: whyNot(came.refused) };
    return answerNamed(answers.book, id)?.way.late === true ? { why: 'too-late' } : { until: null };
  }
  /** What a person can ask of the computers. Whatever else came only looks. */
  const sawOf = (saw         ) => {
    const { is, since, until } = (saw ?? {})                           ;
    return isText(is) && (since === null || isText(since)) && (until === null || isText(until)) ? { is: `${is}`, since: since === null ? null : `${since}`, until: until === null ? null : `${until}` } : null;
  };
  const modeFor = (mode                   , group         , until         , day         , saw         )             => {
    const word = sawOf(saw);
    return word && isText(group) && isText(until) && isMoment(`${until}`) && (day === undefined || isText(day)) ? { do: mode, group: `${group}`, until: `${until}`, ...day !== undefined && { day: `${day}` }, saw: word } : null;
  };
  const endFor = (what                           , group         , saw         )             => {
    const word = sawOf(saw);
    return word && isText(group) ? { do: what, group: `${group}`, saw: word } : null;
  };
  /** Null for one that shows no word at all, which is what is shown while no project goes first. */
  const firstSaw = (saw         )                              => {
    if (saw === null) return { saw: null };
    const { project, since, until } = (saw ?? {})                           ;
    return (project === null || isText(project)) && (since === null || isText(since)) && isText(until) ? { saw: { project: project === null ? null : `${project}`, since: since === null ? null : `${since}`, until: `${until}` } } : null;
  };
  const firstFor = ({ do: what, project, until, saw }        )             => {
    const shown = firstSaw(saw);
    if (!shown || !isText(project)) return null;
    if (what === 'first-end') return { do: 'first-end', project: `${project}`, ...shown };
    return isText(until) && isMoment(`${until}`) ? { do: 'first', project: `${project}`, until: `${until}`, ...shown } : null;
  };
  const avoidEndFor = ({ computer, project, saw }        )             => {
    const { since, until } = (saw ?? {})                           ;
    return isText(computer) && isText(project) && (since === null || isText(since)) && isText(until) ? { do: 'avoid-end', computer: `${computer}`, project: `${project}`, saw: { since: since === null ? null : `${since}`, until: `${until}` } } : null;
  };
  /** More changes than one form has. */
  const CHANGES_MOST = 50;
  const isValue = (one         ) => typeof one === 'boolean' || (typeof one === 'number' && Number.isFinite(one)) || typeof one === 'string';
  const changesIn = (said         )           => {
    if (!Array.isArray(said) || said.length > CHANGES_MOST) return [];
    const all = said.map((one)                => {
      const { id, kind, name, value, was, until, then } = (one ?? {})                           ;
      const isEnd = (until === undefined || until === null || isText(until)) && (then === undefined || then === null || isValue(then));
      const end = until === undefined ? {} : { until: until                   , then: then                   };
      return isText(id) && isText(kind) && (name === null || isText(name)) && isValue(value) && (was === null || isValue(was)) && isEnd ? { id: `${id}`, kind: `${kind}`, name: name === null ? null : `${name}`, value: value                   , was: was                 , ...end } : null;
    });
    return all.every((one) => one !== null) ? all             : [];
  };
  /** Null where this is nothing about settings. */
  const ofSettings = (what         , said               ) => {
    if (!settings) return null;
    if (what === 'settings') return settings.read();
    const changes = what === 'set' || what === 'try' ? changesIn(said?.['changes']) : null;
    return changes === null ? null : what === 'try' ? settings.tries(changes) : settings.change(changes);
  };
  const ASKS_OF_THEM                                               = {
    full: ({ group, until, day, saw }) => modeFor('full', group, until, day, saw), shared: ({ group, until, day, saw }) => modeFor('shared', group, until, day, saw),
    'full-end': ({ group, saw }) => endFor('full-end', group, saw), 'shared-end': ({ group, saw }) => endFor('shared-end', group, saw),
    first: firstFor, 'first-end': firstFor, 'avoid-end': avoidEndFor,
    pause: ({ group }) => isText(group) ? { do: 'pause', group: `${group}` } : null, resume: ({ group }) => isText(group) ? { do: 'resume', group: `${group}` } : null,
    'pause-all': () => ({ do: 'pause-all' }), 'resume-all': ({ since }) => ({ do: 'resume-all', since: isText(since) ? `${since}` : null }),
    'rent-on': () => ({ do: 'rent-on' }), 'rent-off': () => ({ do: 'rent-off' }),
  };
  /** Whether this file lies beside a question that this person may see. */
  function isBeside(who      , sha256         )                   {
    if (!isSum(sha256)) return false;
    const own = everyAnswer(opened().answers.book).filter(({ person }) => isOwn(who, person)).map(({ question }) => question);
    return [...openFor(who, opened().questions.book).map(({ asked }) => asked), ...own.filter((one) => maySee(who, one))].some((one) => one.shown.files.some((file) => file.sha256 === sha256))
      || (who.runsThePage && filesOfTalk(opened().talk.book, (person) => isOwn(who, person)).some((file) => file.sha256 === sha256));
  }
  /** Whether this person has sent this file. */
  function isFrom(who      , sha256        )          {
    const { answers, talk } = opened();
    return [...everyAnswer(answers.book), ...talk.book.words].some(({ person, text }) => isOwn(who, person) && text.files.some((file) => file.sha256 === sha256));
  }
  async function pieceFor(who      , handed               )                             {
    const { sha256, from, bytes } = handed ?? {};
    if (!isBeside(who, sha256) || !isWhole(from) || !isWhole(bytes) || Number(from) < 0 || Number(bytes) < 1 || Number(bytes) > PIECE) return null;
    return partOf(files, sha256, Number(from), Number(bytes));
  }
  /** The files that nobody needs any more now. */
  const worn = () => { const { answers, questions, talk } = opened(); return wornOut({ answers: answers.book, questions: questions.book }, [...talk.book.words.map(({ at, text }) => ({ at, files: text.files })), ...talk.book.replied], later(now(), -KEPT_MS)); };
  /** What nothing names goes too: it came for an answer that was never given. While nobody can read the talk, nobody knows which files it names. */
  async function clearsFiles()                {
    if (isTalkLost) return;
    outworn = worn();
    for (const [sha256, at] of touched) if (clock.passed() - at > HOUR) touched.delete(sha256);
    await clearOut(files, (sha256, by) => touched.has(sha256) || (by === null && isKept(sha256) && !outworn.has(sha256)));
  }
  const goesClearing = (ms        ) => clock.after(ms, async () => { try { await clearsFiles(); } finally { goesClearing(DAY); } });
  /** Whether something that was taken in names this file. */
  function isKept(sha256        )          {
    const { answers, questions, talk } = opened();
    const own = [...[...everyAnswer(answers.book), ...talk.book.words].map(({ text }) => text.files), ...talk.book.replied.map(({ files }) => files)];
    const asked = [...everyAnswer(answers.book).map(({ question }) => question), ...[...questions.book.questions.values()].map((one) => one.asked)].map(({ shown }) => shown.files);
    return [...own, ...asked].some((files) => files.some((file) => file.sha256 === sha256));
  }
  function isBesideOwn(who      , sha256        )          {
    const { answers, questions, talk } = opened();
    const own = [...[...questions.book.questions.values()].map((one) => one.asked), ...everyAnswer(answers.book).map(({ question }) => question)].filter(({ area }) => isOfArea(who, area)).map(({ shown }) => shown.files);
    const beside = everyAnswer(answers.book).filter(({ question }) => isOfArea(who, question.area)).map(({ text }) => text.files);
    const area = apartName(who);
    const said = area === undefined ? [] : filesFor(talk.book, who.computer ?? '', area, isTheirPlace(who));
    return [...own, ...beside, ...said].some((files) => files.some((file) => file.sha256 === sha256));
  }
  const allOfIt            = {
    folder: ports.calls, files,
    named() {
      const { answers, questions, talk } = opened();
      const all = everyAnswer(answers.book);
      return [...talk.book.words.map(({ text }) => text), ...talk.book.replied, ...all.map(({ text }) => text), ...[...questions.book.questions.values()].map(({ asked }) => asked.shown), ...all.map(({ question }) => question.shown)].flatMap((one) => one.files);
    },
  };
  /** The last good copy, by what the other computer said, and since when this desk waits for one. */
  let [lastCopy, begun, began]                                  = [null, now(), clock.passed()];
  /** Since when it looks without a break, and when it looked last. */
  let [awake, looksLast] = [began, began];
  /** Says to whoever runs the page that the copy is too old, and that it is not any more. */
  async function looksAtCopy()                {
    const [there, area, passed] = [rights?.copies?.[0], apart[0]?.name, clock.passed()];
    if (passed - looksLast > SLEPT_MS) awake = passed;
    looksLast = passed;
    if (!behind.copies || area === undefined) return;
    const itself = deskSeer(name, area);
    const stands = there === undefined ? null : copyStands({ copied: lastCopy, begun, waited: passed - began, awake: passed - awake, now: now() });
    if (stands?.is === 'soon') return;
    if (stands === null || stands.is === 'fine') { await over(opened().talk, itself, COPY_ALARM, now()); return; }
    const { says, here } = behind.copies;
    const { hour, minute } = wallOf(stands.since, clock.zone());
    const time = `${new Intl.DateTimeFormat('en-GB', { timeZone: clock.zone(), day: 'numeric', month: 'long' }).format(new Date(stands.since))}, ${hour}:${String(minute).padStart(2, '0')}`;
    await alarm(opened().talk, itself, { name: COPY_ALARM, from: says.name, since: stands.since, text: filled(stands.is === 'old' ? says.copyOld : says.copyNone, { time, there: there ?? '', here: here ?? says.itsComputer }), night: false }, now());
  }
  /** A piece of a file that is here already changes nothing, so it needs no room. Whoever may not know that it is here hears that there is none. */
  async function takesIn(who      , piece                                  , bytes            )                        {
    const by = isTheirs(who, piece.sha256) ? null : bringer(who);
    const isHere = by === null && !outworn.has(piece.sha256);
    touch(piece.sha256);
    return !isHere && await isShort() ? refuse('no-room') : takePiece(files, { ...piece, by }, bytes, isHere);
  }
  async function takesPiece(who      , { body }       )                        {
    const end = body.indexOf(10);
    const head = handedIn({ body: body.subarray(0, Math.max(0, end)) });
    return head && isSum(head['sha256']) && isWhole(head['part']) ? takesIn(who, { sha256: head['sha256'], part: Number(head['part']) }, body.subarray(end + 1)) : refuse('bad-call');
  }
  /** A frame cannot say who asks, so the page asks for an address that opens this one file, once and soon. */
  async function ticketFor(who      , handed               )                                      {
    const sha256 = handed?.['sha256'];
    const bytes = isBeside(who, sha256) ? await partOf(files, sha256, 0, CLICKED_MOST) : null;
    if (bytes && bytes.length === CLICKED_MOST) return refuse('gone');
    if (bytes === null) return refuse('gone');
    for (const [name, { until }] of tickets) if (until <= now()) tickets.delete(name);
    const ticket = Array.from({ length: 24 }, () => ports.chance.below(36).toString(36)).join('');
    tickets.set(ticket, { bytes, until: later(now(), TICKET_MS) });
    return done({ ticket });
  }
  /** That this desk went back to a copy, beside what it says. */
  const back = () => saysBack(opened().questions.book.back);
  /** Everything that a computer can call. Nothing that it says is believed of a person: an answer comes from the page alone. */
  const CALLS                                                                                      = {
    async ask(who, call, once) {
      const { questions } = opened();
      const area = areaOf(who);
      if (!area) return refuse('not-yours');
      const lacks = await missing(who, call.question.files);
      if (lacks) return lacks;
      const full = await isFull();
      return numbered(who, await ask(questions, who, once, call, { desk: name, ...rowOf(area), runs: runner(), people: new Set(settled.filter((one) => one.areas.includes(area.name)).map((one) => one.name)), tells: false, now: now(), isAnswered, isFull: full }));
    },
    async change(who, call, once) { return await missing(who, call.question.files) ?? numbered(who, await change(opened().questions, who, once, call, { now: now(), isHeld: isUnseen, isFull: await isFull() })); },
    async withdraw(who, call, once) {
      const { questions } = opened();
      return quiet(await withdraw(questions, who, once, call, { now: now(), isHeld: isBarred, isCoordinator: isCoordinator(who, call.thread?.title) }));
    },
    async close(who, call, once) {
      const { questions, answers } = opened();
      const before = questionFor(who, questions.book, `${call.cites}`) && shortFor(who, answers.book, `${call.cites}`);
      const cited = before && { mark: before.mark, isCopied: before.went_back !== undefined, says: [before.choice, before.words].filter((one) => one !== null).join('\n') || null };
      return quiet(await close(questions, who, once, call, { now: now(), isHeld: isBarred, isCoordinator: isCoordinator(who, call.thread?.title), cited }));
    },
    async answers(who, { since, after }) {
      if (!hasRight(who, 'answers')) return refuse('not-yours');
      const { answers, talk } = opened();
      const isBehind = (moment        , mark        ) => after === null || moment > after.at || (moment === after.at && mark > after.mark);
      const all                                              = [...heardOf(who, answers.book), ...lead ? wordsOf(who, talk.book, lead) : []]
        .filter(({ moment, heard }) => moment >= since && isBehind(moment, heard.mark)).toSorted((one, other) => one.moment < other.moment ? -1 : one.moment > other.moment ? 1 : one.heard.mark < other.heard.mark ? -1 : 1);
      const part = fitting(all, 100);
      const last = part.length < all.length ? part.at(-1) : undefined;
      return done({ answers: part.map(({ heard }) => heard), next: last ? { at: last.moment, mark: last.heard.mark } : null, ...back() });
    },
    async list(who, call) {
      const { answers } = opened();
      const all = listFor(who, undecided(who), call, (asked) => ({ put_off: laterFor(answers.book, asked.for ?? runner(), asked.item, now()), answered_back: wroteLast(answers.book, asked.item) }));
      const questions = fitting(all, 100);
      return done({ questions, more: questions.length < all.length });
    },
    async show(who, { item }) { const one = questionFor(who, opened().questions.book, `${item}`); const whole = one && wholeFor(who, one, answersTo(who, opened().answers.book, one.asked.item), opened().questions.book.back); return whole ? done(whole) : refuse('gone'); },
    async status(who) { return done({ at: now(), desk: name, area: who.area, computer: who.computer, open: true, waits: countFor(who, unanswered(who)), ...who.computer === behind.copies?.here ? pageStands() : {} }); },
    async find(who, call) { return done(foundFor(who, opened().questions.book.questions.values(), call, (item) => shortFor(who, opened().answers.book, item))); },
    async say(who, call, { on, id }) { return who.area === lead?.area && isCoordinator(who, call.thread.title) ? quiet(await tell(opened().talk, { id: `${on} ${id}`, text: call.text }, { now: now(), isFull: await isFull() })) : refuse('not-yours'); },
    async talk(who, { said }) { return isTheirPlace(who) ? quiet(await hear(opened().talk, said.map(({ text, ...one }) => ({ ...one, text: text ?? '' })), { now: now(), isFull: await isFull() })) : refuse('not-yours'); },
    async threads(who, { rows }) {
      const on = who.computer ?? '';
      if (apartName(who) === undefined || !memory.talks.has(on)) return refuse('gone');
      memory = listed(memory, on, rows, now());
      return done({});
    },
    async turns(who, { thread, turns, earlier }) {
      const [on, area] = [who.computer ?? '', apartName(who)];
      if (area === undefined || !memory.talks.has(on) || !isTheirThread(memory, opened().talk.book, on, thread, leading, area)) return refuse('gone');
      const came = await ends(opened().talk, turns, { on, thread, lead: leading?.on ?? null, now: now(), area });
      if (!came.ok) return came;
      memory = readIn(memory, keyOf(on, thread), { turns, earlier, at: now(), title: rowIn(memory, on, thread)?.title ?? memory.reads.get(keyOf(on, thread))?.title });
      return done({});
    },
    async words(who, { mark }) { const one = oneOf(who, opened().talk.book, lead, mark, apartName(who)); return one ? done(one) : refuse('gone'); },
    async alarm(who, call) { const came = await alarm(opened().talk, who, call, now()); return came.ok ? done({ calls: came.value.stood ? 'stood' : callsBy(who.area ?? '') }) : came; },
    async over(who, { name: what }) { return over(opened().talk, who, what, now()); },
    /** The desk keeps nothing of a copy that is on its way. */
    async copy(who) { return await copyFor(who, () => consistsOf(allOfIt, now())) ?? refuse('not-yours'); },
    async copied(who, { held, copied, where }) {
      if (!hasRight(who, 'copies')) return refuse('not-yours');
      if (held && copied === null) return { ...refuse('bad-call'), at: 'copied', why: 'missing' };
      const came = await ports.calls.put(COPIED, copiedBy(who.computer, { tried: now(), held, copied, where }));
      if (came !== 'written') return refuse(came === 'no room' ? 'no-room' : 'no-disk');
      lastCopy = copied;
      await looksAtCopy();
      return done({});
    },
    async reply(who, call, once) {
      if (!isOfTheTalk(call.mark) && call.files) return { ...refuse('bad-call'), at: 'files' };
      if (isOfTheTalk(call.mark) && call.settled) return { ...refuse('bad-call'), at: 'settled' };
      if (!isOfTheTalk(call.mark)) {
        const about = aboutOf(who, call.mark);
        if (!about) return refuse('gone');
        /** Saying that nothing is left to answer ends the question, so it takes the same right as taking it back. */
        if (call.settled && !mayEnd(about, once, call.thread ?? null, isCoordinator(who, call.thread?.title))) return refuse('not-yours');
        return quiet(await reply(opened().answers, once, call, now()));
      }
      /** A computer that has said that the page may not talk with it shows no later answer, and nobody is called for it. */
      if (apartName(who) === undefined || mute.has(who.computer ?? '')) return refuse('gone');
      const [on, more] = [who.computer ?? '', call.files ?? []];
      if (together(more) > FILES_MOST) return { ...refuse('bad-call'), at: 'files', why: 'long' };
      /** One whose first try arrived asks for no room and no file once more. */
      const lacks = opened().talk.book.replied.some(({ id }) => id === `${on} ${call.id}`) ? null : await missing(who, more);
      if (lacks) return lacks;
      const sent = more.map((one) => ({ ...one, says: null }));
      return quiet(await replied(opened().talk, { mark: theirMark(who, call.mark), words: call.words, files: sent, thread: call.thread, id: `${on} ${call.id}` }, { on, lead: leading, now: now(), isFull: await isFull(), isOpen: (thread) => rowIn(memory, on, thread)?.closed === false }));
    },
    async use(who, call, once) {
      const { questions, answers } = opened();
      const item = itemOf(call.mark) ?? '';
      const own = questionFor(who, questions.book, item);
      const one = own ?? agreedTo(who, item, call.agreed);
      return one ? quiet(await use(answers, once, call, { now: now(), area: own ? null : who.area, isFinal, print: one.ended === null || own && one.ended.cites !== null ? one.asked.print : null })) : refuse('gone');
    },
    async done(who, call, once) {
      const { questions, answers } = opened();
      const own = questionFor(who, questions.book, itemOf(call.mark) ?? '');
      return own || hasTaken(answers.book, call.mark, who.computer) ? quiet(await did(answers, once, call, { now: now(), isAsker: own?.on === who.computer })) : refuse('gone');
    },
    async look(who, { item, agreed }) { const one = agreedTo(who, `${item}`, agreed); const stands = one && standsFor(who, opened().answers.book, one); return stands ? done({ ...stands, ...back() }) : refuse('gone'); },
    async release(who, { mark }) { return !isOurs(who, mark) ? refuse('gone') : quiet(await carried(who, isOfTheTalk(mark) ? theirMark(who, mark) : mark, letGo(now(), who.computer))); },
    async letter(who, { mark, became, by, thread, doubt, on }) {
      /** `on` of the call is the computer to which a thread moved. Who writes is still the one that asks. */
      const said = { became, at: now(), on: became === 'moved' ? on ?? null : who.computer, by, thread, doubt };
      const asker = { on: who.computer, by };
      if (isOfTheTalk(mark)) return carriesWords(who, mark) ? quiet(await carried(who, theirMark(who, mark), said, asker)) : refuse('not-yours');
      if (became === 'taken-back') return refuse('bad-call');
      const asked = aboutOf(who, mark);
      if (!asked) return refuse('gone');
      if (asked.on !== who.computer) return refuse('not-yours');
      return quiet(await carried(who, mark, said, asker));
    },
    async round(who, { counts, doubt, working, talks }) {
      const { questions, answers } = opened();
      heard = heardFrom(heard, who.computer ?? '', { counts, doubt, working }, now());
      /** What could not be written now is tried when the computer comes again, and until then it gets no letter. */
      const isMine = ({ text: { item, print } }        ) => { const one = questionFor(who, questions.book, item); return one !== null && one.ended === null && one.on === who.computer && one.thread !== null && one.asked.print === print; };
      for (const work of [keepsBack, () => clearsUp(isMine)]) { const came = await work(); if (!came.ok) return came; }
      const asked = asksOfTalks(who, talks);
      return done({ at: now(), letters: fitting(lettersOf(who), LETTERS_MOST.at_a_time), keys: [], talk: lead && isTheirPlace(who) ? { title: lead.title, since: readUntil(opened().talk.book) } : null, ...back(), ...asked ? { talks: asked } : {} });
    },
  };
  /** What the desk asks of a computer that lets the page talk with its threads. */
  function asksOfTalks(who      , talks                          ) {
    const on = who.computer ?? '';
    const environment = apartName(who) === undefined ? null : talks?.environment ?? null;
    memory = listens(memory, on, environment);
    if (environment === null) mute.add(on); else mute.delete(on);
    if (environment === null) return null;
    for (const [key, one] of openTalks) if (clock.passed() - one.at >= MINUTE) openTalks.delete(key);
    const read = wanted(opened().talk.book, [...openTalks.values()].map(({ want }) => want), { on, lead: leading, now: now(), area: apartName(who)  }).map((thread) => ({ thread, turns: 20, after: null }));
    /** A computer sends its list only when it has changed, so one whose list this desk has not is told to stop first, and forgets the sum of what it sent. */
    const list = clock.passed() - Math.max(looked, listAsked) < MINUTE && (talks?.list === null || memory.lists.has(on)) ? 'open'          : 'no'         ;
    return { list, read, next_ms: read.length > 0 ? SECOND : 5 * SECOND };
  }
  /** A consent of another area that this computer may carry out, when all that is about to go out is what was asked, to the letter. Otherwise it hears nothing, not even that there is such a question. */
  function agreedTo(who      , item        , agreed               ) {
    const one = consentFor(who, opened().questions.book, item);
    const asked = one && agreesTo(one.asked, 1);
    return asked !== null && agreed === sumOf(asked) ? one : null;
  }
  /** The letters that this computer has to carry, the oldest first. */
  function lettersOf(who      ) {
    const { people, questions, answers, talk } = opened();
    const words = wordLettersFor(who, talk.book, lead, ({ text }) => !isEnded(people.book, text.key), apartName(who));
    return [...words, ...lettersFor(who, answers.book, (item) => questionFor(who, questions.book, item), now()), ...closingsFor(who, questions.book.questions.values(), (mark) => markedFor(who, answers.book, mark), questions.book.back)].toSorted((one, other) => one.at.localeCompare(other.at));
  }
  /** What became of a letter to an asker. */
  function carried(who      , mark        , became        , asker                            = became) { if (isOfTheTalk(mark)) return carriedWords(opened().talk, mark, became, asker); const item = closedBy(mark); return item === null ? carriedAnswer(opened().answers, mark, became, asker) : carriedEnd(opened().questions, who, item, became); }
  const quiet = (came                                   )       => came.ok ? done({}) : came;
  /** Whether an answer to this wording is here, and whether it is one that its agent has not got yet. */
  const isAnswered = (asked          ) => standingOf(opened().answers.book, asked) !== null;
  const isBarred = (asked          ) => isInTheWay(opened().answers.book, asked);
  const isUnseen = (asked          ) => isHeld(opened().answers.book, asked);
  /** As many as go into one reply. What is left comes with the next one. */
  function fitting     (all                , most        )                 {
    let room = LETTERS_MOST.bytes;
    const end = all.slice(0, most).findIndex((one, at) => { room -= new TextEncoder().encode(JSON.stringify(one)).length; return at > 0 && room < 0; });
    return all.slice(0, end < 0 ? most : end);
  }
  /** What the asker needs to work the print out by itself. */
  function madeOf(who      , { item, print, since }       ) { const { area = '', project = '' } = questionFor(who, opened().questions.book, item)?.asked ?? {}; return { item: Number(item), print, desk: name, area, project, since }; }
  const numbered = (who      , came                                 )       => came.ok ? done(madeOf(who, came.value)) : came;
  /** Names what the computer has to bring first. */
  async function missing(who      , files                                              )                       {
    const lacks = await lacking(who, files);
    return lacks.length ? { ...refuse('no-file'), files: lacks } : null;
  }
  async function brings(who      , { body }       )                {
    const end = body.indexOf(10);
    const head = handedIn({ body: body.subarray(0, Math.max(0, end)) });
    const wrong = BRING(head);
    if (wrong || head === null) return { ...refuse('bad-call'), ...wrong };
    const { sha256, part } = head                    ;
    const came = await takesIn(who, { sha256, part }, body.subarray(end + 1));
    return came.ok ? done({}) : came;
  }
  /** Only what lies beside a question of its area or an answer to one; whatever else is here nobody hears of. */
  async function besideOne(who      , handed               )                             {
    if (COPY_PIECE(handed) === null) return pieceOfAll(who, () => pieceNow(allOfIt, handed                                    ));
    if (PIECE_OF(handed) || handed === null) return null;
    const { sha256, from, bytes } = handed                       ;
    return isBesideOwn(who, sha256) ? partOf(files, sha256, from, bytes) : null;
  }
  async function hears(who      , handed               )                {
    const wrong = CALL(handed);
    if (wrong) return { ...refuse('bad-call'), ...wrong };
    const call = handed                   ;
    const does = Object.entries(CALLS).find(([one]) => one === call.do)?.[1]                                                                      ;
    return does ? does(who, call, { on: who.computer ?? '', id: 'id' in call ? call.id : '', sum: sumOf(JSON.stringify(call)) }) : refuse('bad-call');
  }
  return {
    /** Reads what stands on the disk, and goes on where the program ended. */
    async start()                {
      const [people, questions, answers, talk, calls] = await Promise.all([
        openBook(telling(ports.people), { empty: NO_PEOPLE, after: afterPeople, write: writePeople, read: readPeople }),
        openQuestions(telling(ports.questions)),
        openBook(telling(ports.answers), { empty: NO_ANSWERS, after: afterAnswers, write: writeAnswers, read: readAnswers }),
        openBook(telling(ports.talk), { empty: NO_TALK, after: afterTalk, write: writeTalk, read: readTalk }),
        behind.calls && openCalls({ store: ports.calls, push: behind.calls.push, clock, tells: behind.called }, behind.calls.says),
      ]);
      if (!people.ok || !questions.ok || !answers.ok) throw fault(`the desk does not start: ${[people, questions, answers].map((one) => one.ok ? 'whole' : one.refused).join(', ')}`);
      books = { people: people.value, questions: questions.value, answers: answers.value, talk: talk.ok ? talk.value : unreadable(), calls };
      /** The questions and the answers do not need it, so they open all the same. */
      if (!talk.ok) { isTalkLost = true; behind.noTalk(talk.refused); }
      /** A row that somebody wrote too low takes no question, and whoever runs the desk has to hear why. */
      for (const [at, area] of apart.entries()) if ([...named.values()].some((one) => one.area === area.name && nextFor(computerSeer(one), questions.value.book, area.first) === null)) behind.taken(at);
      const lies = await ports.calls.get(COPIED);
      lastCopy = typeof lies === 'string' ? null : readCopied(lies.text)?.copied ?? null;
      [begun, began, awake, looksLast] = [now(), clock.passed(), clock.passed(), clock.passed()];
      /** What an ended key signed stays back from the first moment on. */
      await keepsBack();
      await clearsUp(({ text: { item, print } }) => [...named.values()].some((computer) => { const one = questionFor(computerSeer(computer), opened().questions.book, item); return one !== null && one.ended === null && one.on === computer.name && one.thread !== null && one.asked.print === print; }));
      for (const one of opened().answers.book.answers) holds(one);
      await looksForRoom();
      if (!isTalkLost) outworn = worn();
      goesClearing(HOUR);
      goRound(0);
    },
    async look(asked       ) {
      const who = whoIs(asked);
      if (who.name === null) return nothingFor(who);
      const alone = clock.passed() - looked >= MINUTE;
      looked = clock.passed();
      const { place, about, talk: open, sent, ...has } = handedIn(asked) ?? {};
      const { on, thread } = (open ?? {})                                      ;
      const want = who.runsThePage && isText(on) && isText(thread) ? { on: `${on}`, thread: `${thread}` } : null;
      const calledHere = placeOf(place);
      if (calledHere !== undefined) lookedAt.set(calledHere, looked);
      if (alone) goRound(0);
      await isFull();
      if (want) await opensTalk(who, want);
      return answeredTo(who, lookOf(who, { ...partsFor(who, place, about), ...talksFor(who, want), ...sent === true && { sent: sentFor(who, opened().answers.book, (sha256) => outworn.has(sha256)) } }), has);
    },
    async waiting(asked       ) {
      const who = whoIs(asked);
      if (who.name === null) return nothingFor(who);
      const call = handedIn(asked);
      return WAITING(call) ? notTaken(who, 'bad-call') : waitingSaid(who, ownParts(who).waiting.waits, pages[0], (call                      ).known);
    },
    async answer(asked       ) {
      const who = whoIs(asked);
      if (who.name === null) return nothingFor(who);
      const call = handedIn(asked, Infinity);
      const came = !TAKE_BACK(call) ? await takesBackBeside(who, (call                        ).take_back) : ANSWER(call) ? { why: 'bad-call'          } : await answersBeside(who, call                     );
      return 'why' in came ? notTaken(who, came.why) : takenSaid(who, came.until);
    },
    async agents(asked       ) {
      const who = whoIs(asked);
      if (who.name === null) return nothingFor(who);
      const call = handedIn(asked);
      if (AGENTS(call)) return notTaken(who, 'bad-call');
      if ((call                     ).find) return notTaken(who, 'no-search');
      if (who.runsThePage) listAsked = clock.passed();
      return listedFor(who, opened().talk.book, aroundFor(who));
    },
    async handIn(asked       ) {
      const who = whoIs(asked);
      return who.name === null ? nothingFor(who) : repliedTo(who, await does(who, handedIn(asked, Infinity)));
    },
    async piece(asked       ) { const who = whoIs(asked); return bytesFor(who, await pieceFor(who, handedIn(asked))); },
    async bring(asked       ) { const who = whoIs(asked); return who.name === null ? nothingFor(who) : repliedTo(who, await takesPiece(who, asked)); },
    async ticket(asked       ) { const who = whoIs(asked); return who.name === null ? nothingFor(who) : repliedTo(who, await ticketFor(who, handedIn(asked))); },
    /** How the computers stand, after what this person asked of them. */
    async machines(asked       ) {
      const who = whoIs(asked);
      if (!who.runsThePage || machines?.isThere !== true) return nothingFor(who);
      const said = handedIn(asked);
      const what = said?.['do'];
      const act = said && Object.entries(ASKS_OF_THEM).find(([one]) => one === what)?.[1](said) || null;
      if (what === 'seen') machines.seen();
      const asks = ofSettings(what, said);
      const settled = asks && await asks;
      /** Something may stand differently on the cards now. */
      if (settled && what === 'set') await machines.again();
      await (act ? machines.order(act) : machines.look());
      if (!machines.isThere) return nothingFor(who);
      return computersFor(who, machines.now(), now(), clock.zone(), settled);
    },
    /** Whether the page, a file of it or one of its doors is shown to this call. It is asked at the head, before anything is read. */
    opens(call          ) {
      const why = opens(wall, call);
      lapses();
      if (why === 'no-address') unaddressed = clock.passed();
      if (why === 'no-list' || why === 'no-address') tells(why);
      else if (shut === 'no-address' && deviceOf(call.forwarded) !== null) tells(null);
      return opensFor(person(), wall, call);
    },
    async computer(asked       ) { const who = whichComputer(named, asked, now()); if (who.computer !== null) calledFrom(who.computer, asked.forwarded); if (who.computer !== null) (asked.does === 'reopens' ? opensClosed.add(who.computer) : opensClosed.delete(who.computer)); const said = who.computer === null ? null : standingSaid(asked.thread); if (who.computer !== null && said) standings.set(keyOf(who.computer, said.thread), said.standing); return who.computer === null ? nothingFor(who) : toldTo(who, await hears(who, handedIn(asked, CALL_MOST))); },
    async computerBrings(asked       ) { const who = whichComputer(named, asked, now()); if (who.computer !== null) calledFrom(who.computer, asked.forwarded); return who.computer === null ? nothingFor(who) : toldTo(who, await brings(who, asked)); },
    async computerPiece(asked       ) { const who = whichComputer(named, asked, now()); if (who.computer !== null) calledFrom(who.computer, asked.forwarded); return bytesFor(who, who.computer === null ? null : await besideOne(who, handedIn(asked))); },
    /** Whoever holds the ticket was asked who they are when they got it. */
    async clicked(ticket        ) { const one = tickets.get(ticket); tickets.delete(ticket); return bytesFor(stranger(), one && one.until > now() ? one.bytes : null); },
    /** Whether a key of this name is that of a computer here. Nothing says yet that a request comes from it. */
    knows: (device        ) => isKnown(askerOf(named, device)),
    /** Whether it is up, with its hour, by which a computer signs whose clock is wrong. */
    async health() { return placeFor(stranger(), { at: now() }); },
  };
}
return { desk, tellDesk: tellDesk };
})();
export const command = partsOfThisVersion['src/apps/command.ts'].command;
export const typed = partsOfThisVersion['src/doors/command.ts'].typed;
export const written = partsOfThisVersion['src/doors/letters.ts'].written;
export const letters = partsOfThisVersion['src/apps/carrier.ts'].letters;
export const desk = partsOfThisVersion['src/apps/desk.ts'].desk;
