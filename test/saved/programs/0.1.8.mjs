// The program of version 0.1.8, as test/program.mjs put it together. Nobody edits it.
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
    ok: true, value: { server: server === null ? null : { address, keyFile }, name, network, pages, desk, area, lasting, coordinator, copies },
    passedOver: [...others(said, ['form', 'server', ...Object.keys(OURS)]), ...(isObject(server) ? others(server, Object.keys(SERVER), 'server.') : [])],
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
const writeComputer = ({ server: { address, keyFile }, ...rest }                                                                                                                                       ) =>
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
partsOfThisVersion['src/asking/acts/set-up.ts'] = await (async () => {
const { ALONE: ALONE, isAddress: isAddress, isAlone: isAlone, isNetwork: isNetwork } = partsOfThisVersion['src/shared/domain/spelled.ts'];
const { COMPUTER: COMPUTER, readComputer: readComputer, writeComputer: writeComputer } = partsOfThisVersion['src/asking/forms/computer.ts'];
/** What somebody types who sets this computer up. Without a word of its own the desk has the first part of the address as its name, and the rest is the `network`. One for this computer alone is called as the computer is. */
/** The file with the key of a computer that is set up here. */
const KEY_FILE = '~/.config/front-desk/key';
/** What `computer.json` would say, or the field that cannot be so. */
function wouldSay({ address, name, area, called, network: typed }        )                                                                                  {
  if (!isAddress(address)) return { is: 'odd', field: 'server.address' };
  const [first = '', ...rest] = isAlone(address) ? [name, ALONE] : new URL(address).hostname.split('.');
  const network = typed ?? rest.join('.');
  const isIn = isAlone(address) ? network === ALONE : isNetwork(network) && network.includes('.') && new URL(address).hostname.endsWith(`.${network}`);
  if (!isIn) return { is: 'odd', field: 'network' };
  const text = writeComputer({ server: { address, keyFile: KEY_FILE }, name, network, pages: [address], desk: called ?? first, area });
  const read = readComputer(text);
  return read.ok ? { is: 'fits', text, computer: read.value } : { is: 'odd', field: read.field ?? '' };
}
/** Whether `setUp` would take this. It writes nothing. */
async function maySetUp(settings                        , wanted        )                                                                      {
  const says = wouldSay(wanted);
  if (says.is === 'odd') return says.is;
  const lies = await settings.get(COMPUTER);
  return lies === 'could not ask' ? lies : lies === 'nothing there' ? 'free' : lies.text === says.text ? 'set' : 'there already';
}
/** Writes `computer.json` where there is none. What somebody wrote before stays, for keys and answers may hang on it. The same typed again changes nothing. */
async function setUp(settings                                , wanted        )                 {
  const [says, may] = [wouldSay(wanted), await maySetUp(settings, wanted)];
  if (says.is === 'odd') return says;
  if (may === 'could not ask' || may === 'there already') return { is: may };
  if (may === 'set') return { is: 'set', computer: says.computer };
  const put = await settings.put(COMPUTER, says.text);
  return put === 'written' ? { is: 'set', computer: says.computer } : { is: put };
}
return { KEY_FILE, maySetUp, setUp };
})();
partsOfThisVersion['src/shared/both/answers.js'] = await (async () => {
/** What can be picked at a text to agree to and at steps. It is the same at each of them, so no question carries it. */
const [CONSENT, STEPS] = [[{ code: 'approve' }, { code: 'drop' }], [{ code: 'done' }]];
/** An answer to one of these can be taken back once its question says so, and may come from everybody who answers there. A kind that this program does not know counts as the strictest. */
const isLight = (kind) => kind === 'decision' || kind === 'steps';
/** Whether each answer to it takes a finger. Only an exact `false` says that it can be undone. */
const needsFinger = ({ kind, shown }) => !(isLight(kind) && shown.permanent === false);
/** Whether this person may answer it. A question that names nobody is for everybody who answers there; a text to agree to that names nobody, or does not say so, can be signed by nobody. */
const isFor = ({ kind, for: whose }, person) => typeof person === 'string' && (whose === person || (whose === null && isLight(kind)));
/** Nobody can sign it. */
const isForNobody = ({ kind, for: whose }) => whose === null && !isLight(kind);
/** Whether they have put it off themselves. */
const isPutOff = ({ now: { later = null } }) => later !== null && later.person === null;
/** Whether it waits for this person now: it names them, or nobody. By this the page counts and the number on the icon. */
const waitsFor = (question, person) => (question.for === person || question.for === null) && !isPutOff(question);
/** What a notification says it is about when it is the page itself. */
const THE_PAGE = 'the page';
/** The answers of a question in their order, counted from 1 in what is signed. */
const answersOf = ({ kind, shown }) => kind === 'consent' ? CONSENT : kind === 'steps' ? STEPS : shown.options;
/** The word for an answer that is the same at each of its kind, or null. */
const codeOf = (question, pick) => pick === null ? null : answersOf(question)[pick - 1]?.code ?? null;
return { needsFinger, isFor, isForNobody, isPutOff, waitsFor, THE_PAGE, answersOf, codeOf };
})();
partsOfThisVersion['src/shared/both/signed.js'] = await (async () => {
const { codeOf: codeOf } = partsOfThisVersion['src/shared/both/answers.js'];
/** The texts that a person's key signs. `docs/signed-answer.md` holds their exact form, and the checker holds it once more, by itself. */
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
/** One finger lets a key of this tab answer for a while. */
const openingText = ({ person, key, session, from, until }) => ({ form: 'front-desk opens 1', person, key, session, from, until });
/** A key that counts lets another one in. */
const vouchText = ({ person, key, sum, site, pages, by, at }) => ({ form: 'front-desk key 1', person, key, public: sum, site, pages, by, at });
/** A key that counts ends one, on every computer at once. */
const endText = ({ person, key, by, at }) => ({ form: 'front-desk end 1', person, key, by, at });
/**
 * What a person hands to the desk itself has the form of an answer too, for a desk that no other can be named after. So one checker reads
 * everything that a person signs, and a signature for the desk fits no question. `what` is what it is for, and the words and files
 * are all of it, so its print is that of no question.
 */
const DESK = 'front-desk';
const NO_QUESTION = `1:${'0'.repeat(64)}`;
const deskText = ({ what, words, files = [], person, key, at }) => answerText({ desk: DESK, item: what, kind: what, print: NO_QUESTION, pick: null, words, files, person, key, at });
/** The device alone signs what it asks for, so that nobody else reads with it. This is no person's word. */
const readingText = ({ device, door, body, at }) => canonical({ form: 'front-desk reads 1', device, door, body, at });
/** What the print of a question covers: whatever a person is shown of it, and where it belongs. */
const printText = ({ desk, area, item, project, kind, since, shown }) => canonical([desk, area, item, project, kind, since, shown]);
/** The print, by the SHA-256 of that text in hex. */
const printOf = (sum) => `1:${sum}`;
/** What a new key signs as it is made, so that nobody hands in one that was made for something else. */
const joiningText = ({ device, at }) => canonical({ form: 'front-desk joins 1', device, at });
/** What the digits of a new device are made from. It names no person: nobody knows yet whose the device is, and whoever lets it in signs that. */
const comparingText = ({ key, sum, site, pages }) => canonical({ form: 'front-desk digits 1', key, public: sum, site, pages });
/** The 20 digits of a text, from its SHA-256 in hex. */
const digitsFrom = (sum) => String(BigInt(`0x${sum}`) % 10n ** 20n).padStart(20, '0');
return { canonical, momentOf, answerText, sentText, agreesTo, openingText, vouchText, endText, DESK, deskText, readingText, printText, printOf, joiningText, comparingText, digitsFrom };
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
partsOfThisVersion['src/shared/domain/result.ts'] = await (async () => {
/** `hours`: what a text whose hour cannot be right is dated after next: the hour of the desk, and that of another answer which stands in the way. */
const refuse = (refused        )          => ({ ok: false, refused });
const done =    (value   )            => ({ ok: true, value });
return { refuse, done };
})();
partsOfThisVersion['src/people/domain/book.ts'] = await (async () => {
const { later: later, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** A key as each computer keeps it that checks answers, in the form of docs/signed-answer.md, part 5. */
/** Somebody at the computer of the desk took it away, so that a first key can come in anew. No key signed that, and so no computer that acts believes it. */
/** What the page says of a key beside that. Nobody signs it, so nothing hangs on it. */
/** `person`: null as long as nobody has typed the digits of a new one. `waits`: the person has not let it in yet. `compared`: its digits were typed as they are. `mine`: they know it, whoever let it in. `first`: nobody vouched for it, it came by the eight digits. `wrong`: how often each device typed digits that were not its own. `away`: the devices from whose screen somebody took it. */
/** A browser that has shown a key once. It reads as long as that key counts. */
/** Somebody as the settings name them, with the keys that they bring from elsewhere. */
/** Somebody who waits for a new device of theirs, and until when whatever had come is nothing to them. */
/** The eight digits by which a first key comes in: only their sum, for whom, and how often others were typed. `taken`: the keys that were taken away for it, as long as no new one is there. `call`: the one that brought them. */
/** `confirmed`: the computers that had counted the key and do so no more. */
const EMPTY       = { people: new Map(), keys: [], devices: new Map(), gone: [], expects: [], offered: new Map(), read: new Map(), digits: null };
const change = (book      , id        , more                            )       => ({ ...book, keys: book.keys.map((key) => (key.entry.id === id ? { ...key, ...more(key) } : key)) });
/** Whoever waits no longer has done with all that came, also when it still waits for somebody else. */
const waitingOf = (book      , person        , how                                                                  )       =>
  ({ ...book, expects: [...book.expects.filter((one) => one.person !== person), { person, ...how(book.expects.find((one) => one.person === person)) }] });
const withKey = (book      , { person, entry, about, at }                                                , waits         , first = false)       => ({ ...book, keys: [...book.keys, { person, entry, about, at, used: null, waits, compared: false, ended: null, mine: false, first, ...UNTRIED }] });
const shut = (at        ) => ({ until: at, shut: at });
function after(book      , line      )       {
  switch (line.kind) {
    case 'person': return { ...book, people: new Map(book.people).set(line.person.name, line.person) };
    case 'key': return withKey(book, line, line.waits);
    case 'let-in': return change(book, line.key, ({ entry }) => ({ waits: false, at: line.at, entry: { ...entry, vouched: line.vouched } }));
    case 'wrong': {
      const device = line.device ?? UNNAMED;
      return { ...book, keys: book.keys.map((key) => isOpenTo(book, { ...line, device }, key, line.at) ? { ...key, wrong: new Map(key.wrong).set(device, wrongOn(key, device) + 1) } : key) };
    }
    case 'away': return change(book, line.key, ({ away }) => ({ away: new Set([...away, line.device]) }));
    case 'compared': return { ...waitingOf(change(book, line.key, () => ({ compared: true, person: line.person })), line.person, () => shut(line.at)), devices: new Map([...book.devices].map(([id, device]) => [id, device.key === line.key ? { ...device, person: line.person } : device])) };
    case 'thrown': return { ...book, keys: book.keys.filter(({ entry }) => entry.id !== line.key), devices: new Map([...book.devices].filter(([, { key }]) => key !== line.key)) };
    case 'end': return change(book, line.key, () => ({ ended: { ...line.end, on: line.at } }));
    case 'gone': { const key = book.keys.find(({ entry }) => entry.id === line.key); return key ? { ...book, keys: book.keys.filter((one) => one !== key), gone: [...book.gone, { key, confirmed: line.confirmed, at: line.at }] } : book; }
    case 'mine': return change(book, line.key, () => ({ mine: true }));
    case 'device': return { ...change(book, line.key, () => ({ used: line.at })), devices: new Map(book.devices).set(line.device, { id: line.device, person: line.person, key: line.key, at: line.at }) };
    case 'expects': { const { until } = line; return waitingOf(book, line.person, (before) => until === null ? shut(line.at) : { until, shut: before?.shut ?? null }); }
    case 'second-key': return { ...book, offered: new Map(book.offered).set(line.person, { at: line.at, open: line.offered }) };
    case 'read': return { ...book, read: new Map(book.read).set(readBy(line.person, line.news), line.at) };
    case 'digits': {
      const { person, sum, until, taken, call } = line;
      const keys = book.keys.map((key) => key.ended === null && taken.includes(key.entry.id) ? { ...key, ended: { by: null, at: line.at, on: line.at } } : key);
      return { ...waitingOf({ ...book, keys }, person, () => shut(line.at)), digits: { person, sum, until, wrong: 0, used: false, taken, call } };
    }
    case 'first-key': return withKey({ ...book, digits: book.digits && { ...book.digits, used: true } }, line, false, true);
    case 'wrong-digits': return { ...book, digits: book.digits && { ...book.digits, wrong: book.digits.wrong + 1 } };
  }
}
const readBy = (person        , news        ) => JSON.stringify([person, news]);
/** After five wrong tries a device cannot let this key in any more. Another one still can. */
const TRIES = 5;
/** An older desk did not write on which device the digits were wrong. Such a try counts on every one. */
const UNNAMED = '';
const wrongOn = ({ wrong }                    , device        ) => wrong.get(device) ?? 0;
/** Nobody has typed digits for a key yet. */
const UNTRIED                              = { wrong: new Map(), away: new Set() };
/** So long the page of a person waits for a new device, and so long the key that it brought waits for its digits. */
const WAITS_MS = 10 * MINUTE;
const isWaiting = ({ waits, at }     , now        ) => waits && later(at, WAITS_MS) > now;
/** So many devices that nobody has claimed wait at a time. The oldest one gives way, or a stranger could keep everybody else out. */
const UNCLAIMED_MOST = 5;
/** So long the eight digits for a first key are good. */
const DIGITS_MS = 15 * MINUTE;
/** The digits that still let a key in, or null. */
const digitsIn = ({ digits }      , now        ) => digits && digits.used === false && digits.wrong < TRIES && digits.until > now ? digits : null;
/** Whether a key is this person's, or may be: it came while they waited for a device, and nobody has typed its digits yet. */
const isFor = (book      , person        , key     ) =>
  key.person === person || (key.person === null && book.expects.some((one) => one.person === person && one.until > key.at && (one.shut === null || key.at > one.shut)));
const triesOf = (key     , device        ) => TRIES - wrongOn(key, UNNAMED) - (device === UNNAMED ? 0 : wrongOn(key, device));
/** Whether somebody may type the digits of this key on this device. */
const isOpenTo = (book      , { person, device }                                    , key     , now        ) => isWaiting(key, now) && isFor(book, person, key) && !key.away.has(device) && triesOf(key, device) > 0;
/** Neither ended nor waiting for the person to let it in. */
const isGood = (key     ) => key.ended === null && key.waits === false;
/** Whether what this key of the person signed may still leave the desk. */
const isCounting = (book      , person        , id        ) => { const key = keyIn(book, id); return key?.person === person && isGood(key); };
const keysOf = (book      , person        ) => book.keys.filter((key) => key.person === person);
/** The ended ones too, also when no computer counts them any more. */
const everyKey = (book      ) => [...book.keys, ...book.gone.map(({ key }) => key)];
const keyIn = (book      , id        ) => everyKey(book).find(({ entry }) => entry.id === id) ?? null;
/** The list as the checker reads it: all of it, or only the keys that count. */
const listOf = (book      , some                        = () => true) =>
  ({ people: [...book.people.keys()].map((name) => ({ name, keys: everyKey(book).filter((key) => key.person === name && some(key)).map(({ entry, ended }) => ({ ...entry, until: ended?.on ?? entry.until })) })) });
return { EMPTY, after, readBy, TRIES, UNTRIED, WAITS_MS, isWaiting, UNCLAIMED_MOST, DIGITS_MS, digitsIn, isFor, triesOf, isOpenTo, isGood, isCounting, keysOf, everyKey, keyIn, listOf };
})();
partsOfThisVersion['src/people/domain/misfit.ts'] = await (async () => {
const { isGood: isGood, keyIn: keyIn, keysOf: keysOf } = partsOfThisVersion['src/people/domain/book.ts'];
/**
 * What does not fit about these people. The desk begins with two of them: `new-key`, for a key that comes later is passed over and that is said, and `no-key-yet`: nobody can come in, and a computer may print the digits for a first key.
 * `key`: what the person calls it. `before`: whose it was at the first start, or for which page, or who is named no more. `path`: where it stands in the settings.
 */
const isBarred = (misfit               ) => misfit !== null && misfit.why !== 'no-key-yet' && misfit.why !== 'new-key';
/**
 * The keys of the settings come in once. Whoever takes one out later would find it open the page all the same, and whoever changes the address would stand before a closed page, so with such a change the
 * desk does not begin. What keeps it from beginning is told before what does not. A key that came in over the page is told by the one that vouched for it, or came by the eight digits, and the settings know nothing of it.
 */
/** Whoever is named no more loses every right without a word. When somebody unknown comes in the same change it is most often the same person under a name that is spelt otherwise. */
function replacedIn(book      , all                  )                {
  const left = [...book.people.values()].find(({ name, runsThePage, projects, areas }) => (runsThePage || projects.length > 0 || areas.length > 0) && !all.some(({ person }) => person.name === name) && keysOf(book, name).some(isGood));
  const at = all.findIndex(({ person }) => !book.people.has(person.name));
  return left && at >= 0 ? { why: 'replaced', person: all[at]?.person.name ?? '', key: '', before: left.name, path: ['people', at, 'name'] } : null;
}
function misfitIn(book      , all                  , { site, pages }                                            , printsDigits         )                {
  const [page = ''] = pages;
  const isHere = ({ entry }                    ) => entry.site === site && entry.pages.includes(page);
  let added                = null;
  for (const [n, { person: { name: person }, keys }] of all.entries()) {
    const says = (why               , { name, device }              , path                , before = '') => ({ why, person, key: name ?? device, before, path });
    for (const [k, { entry, about }] of keys.entries()) {
      const [before, path] = [keyIn(book, entry.id), ['people', n, 'keys', k]];
      if (!before) { if (book.people.has(person)) added ??= says('new-key', about, path); continue; }
      if (before.person !== person) return says('other-person', about, ['people', n, 'name'], before.person ?? '');
      if (before.entry.public !== entry.public) return says('other-key', about, path);
      if (isGood(before) && !isHere(before)) return says('other-address', about, ['address'], before.entry.pages[0]);
    }
    const left = keysOf(book, person).find((key) => isGood(key) && !key.entry.vouched && !key.first && book.people.has(person) && !keys.some(({ entry }) => entry.id === key.entry.id));
    if (left) return says('left-out', left.about, ['people', n, 'keys']);
  }
  const replaced = replacedIn(book, all);
  if (replaced) return replaced;
  const at = all.findIndex(({ person }) => person.runsThePage);
  const runs = all[at];
  const counts = runs && (book.people.has(runs.person.name) ? keysOf(book, runs.person.name).filter(isGood) : runs.keys);
  /** The settings know nothing of a key that came in over the page or by the eight digits. It opens no other page either, and as long as it counts nobody gets new digits. */
  const [elsewhere] = runs && book.people.has(runs.person.name) ? counts ?? [] : [];
  if (elsewhere && !counts?.some(isHere)) return { why: 'other-address', person: runs?.person.name ?? '', key: elsewhere.about.name ?? elsewhere.about.device, before: elsewhere.entry.pages[0] ?? '', path: ['address'] };
  return counts && !counts.some(isHere) ? { why: printsDigits ? 'no-key-yet' : 'no-key', person: runs.person.name, key: '', before: '', path: ['people', at, 'keys'] } : added;
}
return { isBarred, misfitIn };
})();
partsOfThisVersion['src/people/acts/come-in.ts'] = await (async () => {
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { keyIn: keyIn } = partsOfThisVersion['src/people/domain/book.ts'];
const { isBarred: isBarred, misfitIn: misfitIn } = partsOfThisVersion['src/people/domain/misfit.ts'];
const isSame = (one        , other        ) => one.runsThePage === other.runsThePage && JSON.stringify([one.projects, one.areas]) === JSON.stringify([other.projects, other.areas]);
/** What is left to somebody whom the settings name no more. */
const nothing = (name        )         => ({ name, runsThePage: false, projects: [], areas: [] });
/**
 * The desk takes from its settings who may see what, at each start. The keys come in with a person whom it does not know yet, and never
 * later: one that has ended since would count again. One that is added to somebody whom it knows is passed over. They are written first, so a start that was cut goes on where it stopped.
 */
const comeIn = (people        , all                  , address         , printsDigits         , now        )                        => people.decide((book) => isBarred(misfitIn(book, all, address, printsDigits)) ? refuse('misfit') : done                 ([
  ...all.flatMap(({ person, keys })         => {
    const known = book.people.get(person.name);
    if (known) return isSame(known, person) ? [] : [{ kind: 'person', at: now, person }];
    return [...keys.filter(({ entry }) => keyIn(book, entry.id) === null).map(({ entry, about })       => ({ kind: 'key', at: now, person: person.name, entry, about, waits: false })), { kind: 'person', at: now, person }];
  }),
  ...[...book.people.values()].filter((one) => !all.some(({ person }) => person.name === one.name) && !isSame(one, nothing(one.name))).map((one)       => ({ kind: 'person', at: now, person: nothing(one.name) })),
]));
return { comeIn };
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
partsOfThisVersion['src/people/domain/signed-checker.mjs'] = await (async () => {
// Checks a signed answer, a key that another key vouches for, and the end of a key, with nothing but Node's own crypto: no file, no network, no clock.
// `docs/signed-answer.md` holds the form.
const { createHash: createHash, createPublicKey: createPublicKey, verify: verify } = await import('node:crypto');
const refuse = (word) => { throw Object.assign(new Error(word), { word }); };
const need = (yes, word = 'unreadable') => { if (!yes) refuse(word); };
const sha = (x) => createHash('sha256').update(x).digest();
function canonical(v) {
  if (v === null || typeof v === 'boolean') return String(v);
  if (typeof v === 'number') { need(Number.isSafeInteger(v) && v >= 0 && !Object.is(v, -0)); return String(v); }
  if (typeof v === 'string') { need(v.isWellFormed()); return JSON.stringify(v); }
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  need(typeof v === 'object');
  return `{${Object.keys(v).sort().map((k) => `${canonical(k)}:${canonical(v[k])}`).join(',')}}`;
}
const text = (v) => typeof v === 'string' && v !== '' && v.isWellFormed();
const orNull = (is) => (v) => v === null || is(v);
const whole = (from) => (v) => Number.isSafeInteger(v) && v >= from;
const matches = (re) => (v) => typeof v === 'string' && re.test(v);
const moment = (v) => matches(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v.replace('Z', '.000Z');
const bytes = (v) => typeof v === 'string' && v !== '' && Buffer.from(v, 'base64url').toString('base64url') === v;
const raw = (v) => Buffer.from(v, 'base64url');
const list = (is) => (v) => Array.isArray(v) && v.every(is);
const closed = (shape, may = {}) => (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
  && Object.entries(shape).every(([k, is]) => Object.hasOwn(v, k) && is(v[k]))
  && Object.keys(v).every((k) => Object.hasOwn(shape, k) || (Object.hasOwn(may, k) && may[k](v[k])));
// One part of a DER, spelled as an encoder spells it: what it holds, and what follows it.
function part(b, tag) {
  need(b.length > 1 && b[0] === tag);
  const more = b[1] > 127 ? b[1] - 128 : 0, from = 2 + more;
  need(more < 5 && b.length >= from && b[1] !== 128);
  const size = more ? b.readUIntBE(2, more) : b[1];
  need((!more || (size > 127 && b[2] !== 0)) && b.length >= from + size);
  return [b.subarray(from, from + size), b.subarray(from + size)];
}
const [EC, P256, RSA] = ['2a8648ce3d0201', '2a8648ce3d030107', '2a864886f70d010101'];
const POINT = Buffer.from(`305930130607${EC}0608${P256}034200`, 'hex');
const keyFrom = (der) => { try { return createPublicKey({ key: der, format: 'der', type: 'spki' }); } catch { return refuse('unreadable'); } };
const pointKey = (point) => { need(point.length === 65 && point[0] === 4); return keyFrom(Buffer.concat([POINT, point])); };
// The key of an entry. Its kind is read from the DER, so the word never depends on what this version of Node knows.
function publicKey(entry) {
  const der = raw(entry.public), [all, after] = part(der, 0x30), [kind, bits] = part(all, 0x30), [id, how] = part(kind, 6);
  need(after.length === 0 && part(bits, 3)[1].length === 0);
  if (id.toString('hex') === EC) {
    const [curve, more] = part(how, 6);
    need(more.length === 0);
    need(curve.toString('hex') === P256, 'refused-algorithm');
    need(der.subarray(0, 26).equals(POINT));
    return pointKey(der.subarray(26));
  }
  need(id.toString('hex') === RSA, 'refused-algorithm');
  const k = keyFrom(der);
  need(k.export({ format: 'der', type: 'spki' }).equals(der));
  need(k.asymmetricKeyDetails.modulusLength >= 2048, 'refused-algorithm');
  return k;
}
const sessionKey = (v) => { try { return bytes(v) && Boolean(pointKey(raw(v))); } catch { return refuse('unreadable'); } };
const asBrowser = (address, name) => (v) => { try { return text(v) && new URL(address(v))[name] === v; } catch { return refuse('unreadable'); } };
const site = asBrowser((v) => `https://${v}`, 'hostname'), page = asBrowser((v) => v, 'origin');
const pages = (v) => list(page)(v) && v.length > 0;
const print = matches(/^1:[0-9a-f]{64}$/), sum = matches(/^[0-9a-f]{64}$/);
const file = closed({ sha256: sum, bytes: whole(0), type: text, name: text, says: orNull(text) });
const isAnswer = closed({ form: (v) => v === 'front-desk says 1', desk: text, area: orNull(text), item: text, kind: text, print, pick: orNull(whole(1)), agreed: orNull(sum), words: orNull(text), files: list(file), person: text, key: bytes, at: moment });
const isSent = closed({ text, place: text, to: text, files: list(sum) });
const isSigned = closed({
  key: bytes,
  proof: closed({ authenticatorData: (v) => bytes(v) && raw(v).length >= 37, clientDataJSON: bytes, signature: bytes }),
  session: orNull(closed({ public: sessionKey, from: moment, until: moment, signature: (v) => bytes(v) && raw(v).length === 64 })),
});
const isVouched = closed({ form: (v) => v === 'front-desk key 1', person: text, key: bytes, public: sum, site, pages, by: bytes, at: moment, signed: isSigned });
const isEnd = closed({ form: (v) => v === 'front-desk end 1', person: text, key: bytes, by: bytes, at: moment, signed: isSigned });
const isWord = closed({ words: text, at: moment, on: text });
// `until` alone ends a key. So an entry with any `ended` can be read, and only who writes or shows it asks that the two fit.
const isEntry = closed({ id: bytes, public: bytes, site, pages, from: moment, until: orNull(text) }, { vouched: isVouched, ended: () => true });
const isKey = (v) => isEntry(v) && (v.until !== null || !Object.hasOwn(v, 'ended'));
function find(people, person, name) {
  const named = people.people.filter((p) => p.name === person);
  need(named.length < 2);
  need(people.people.flatMap((p) => p.keys).filter((k) => k.id === name).length < 2);
  const key = named[0]?.keys.find((k) => k.id === name);
  need(key, 'unknown-key');
  return key;
}
function keyOf(people, person, name) {
  const key = find(people, person, name);
  need(isEntry(key));
  return key;
}
// What the passkey gave, over exactly this text. The answer is the page it was given on.
function passkey(proof, key, said) {
  const k = publicKey(key), data = raw(proof.clientDataJSON), a = raw(proof.authenticatorData);
  let c;
  try { c = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data)); } catch { refuse('unreadable'); }
  need(c !== null && typeof c === 'object' && !Array.isArray(c));
  need(c.type === 'webauthn.get', 'wrong-kind');
  need(c.challenge === sha(said).toString('base64url'), 'other-text');
  need(key.pages.includes(c.origin), 'wrong-page');
  need(c.crossOrigin === undefined || c.crossOrigin === false, 'wrong-page');
  need(a.subarray(0, 32).equals(sha(key.site)), 'wrong-site');
  need((a[32] & 1) !== 0, 'not-verified');
  need((a[32] & 4) !== 0, 'not-verified');
  need(verify('sha256', Buffer.concat([a, sha(data)]), k, raw(proof.signature)), 'wrong-signature');
  return c.origin;
}
// A form of the right name with a number this checker does not know: a newer program wrote it, and nothing else is looked at.
function known(form, name) {
  const [, of, number] = /^front-desk (says|key|end) ([1-9][0-9]*)$/.exec(typeof form === 'string' ? form : '') ?? [];
  need(of !== name || number === '1', 'unknown-form');
}
// What the two dates of a key say of an hour. The page reckons from the last word of the desk, so it may lag or lead by a minute.
function dated(at, { from, until }) {
  const past = (one, other) => Date.parse(one) - Date.parse(other) > 60_000;
  if (past(from, at)) return 'before-key';
  if (until === null) return 'good';
  return moment(until) && !past(at, until) ? 'key-ended' : 'after-end';
}
function answer(said, signed, people) {
  known(said?.form, 'says');
  need(isAnswer(said) && isSigned(signed));
  need(said.pick !== null || said.words !== null || said.files.length > 0);
  need(said.agreed === null || said.pick !== null);
  need(said.kind !== 'consent' || (said.agreed !== null) === (said.pick === 1));
  need(said.key === signed.key, 'mismatch');
  need((said.agreed === null && (said.kind !== 'consent' || said.pick === null)) || signed.session === null, 'finger-needed');
  const key = keyOf(people, said.person, signed.key), s = signed.session, exact = canonical(said);
  if (s === null) return { word: dated(said.at, key), strength: 'finger', page: passkey(signed.proof, key, exact) };
  const page = passkey(signed.proof, key, canonical({ form: 'front-desk opens 1', person: said.person, key: signed.key, session: s.public, from: s.from, until: s.until }));
  need(Date.parse(s.until) - Date.parse(s.from) <= 2 * 3600_000, 'session-too-long');
  need(Date.parse(said.at) >= Date.parse(s.from), 'outside-session');
  need(Date.parse(said.at) <= Date.parse(s.until), 'outside-session');
  need(verify('sha256', Buffer.from(exact), { key: pointKey(raw(s.public)), dsaEncoding: 'ieee-p1363' }, raw(s.signature)), 'wrong-session-signature');
  return { word: dated(said.at, key), strength: 'session', page };
}
// An id stands in one entry only. The entry itself may be written anew: the same person and public key, and ended as it was.
function free(person, entry, people) {
  const own = people.people.flatMap((p) => p.keys.filter((k) => k.id === entry.id).map((k) => p.name === person && k.public === entry.public && (k.until === null || k.until === entry.until)));
  need(own.length < 2 && (own.length === 0 || own[0] === true), 'id-taken');
}
function newKey(person, entry, people) {
  known(entry?.vouched?.form, 'key');
  need(isKey(entry));
  publicKey(entry);
  free(person, entry, people);
  need(entry.vouched, 'not-vouched');
  const { signed, ...said } = entry.vouched;
  need(said.person === person, 'mismatch');
  need(said.key === entry.id, 'mismatch');
  need(said.public === sha(raw(entry.public)).toString('hex'), 'mismatch');
  need(said.site === entry.site, 'mismatch');
  need(canonical(said.pages) === canonical(entry.pages), 'mismatch');
  need(said.by === signed.key, 'mismatch');
  need(said.by !== entry.id, 'unknown-key');
  need(signed.session === null, 'finger-needed');
  return { word: 'good', strength: 'finger', page: passkey(signed.proof, keyOf(people, person, said.by), canonical(said)) };
}
// The end of a key, before it is written. `people` is the whole list, `counting` the same with only the keys that count.
function end(person, wanted, people, counting) {
  known(wanted?.form, 'end');
  need(isEnd(wanted));
  const { signed, ...said } = wanted;
  need(said.person === person, 'mismatch');
  need(said.by === signed.key, 'mismatch');
  const { until } = find(people, person, said.key);
  need(orNull(text)(until));
  need(until === null, 'already-ended');
  need(signed.session === null, 'finger-needed');
  const by = keyOf(counting, person, said.by);
  need(counting.people.some((p) => p.name === person && p.keys.some((k) => k.id !== said.key)), 'last-key');
  return { word: 'good', strength: 'finger', page: passkey(signed.proof, by, canonical(said)) };
}
// Who ended a key, read from its entry afterwards. It only describes: whatever it says, the key stays ended.
function endedBy(person, entry, people) {
  need(isKey(entry));
  known(entry.ended?.form, 'end');
  need(Object.hasOwn(entry, 'ended') && !isWord(entry.ended), 'not-signed');
  need(isEnd(entry.ended));
  const { signed, ...said } = entry.ended;
  need(said.person === person, 'mismatch');
  need(said.key === entry.id, 'mismatch');
  need(said.by === signed.key, 'mismatch');
  need(signed.session === null, 'finger-needed');
  return { word: 'good', strength: 'finger', page: passkey(signed.proof, keyOf(people, person, said.by), canonical(said)) };
}
// The sum that stands in `agreed`, over all that goes out. The files may come in any order.
function sumOfSent(sent) {
  need(isSent(sent));
  return { word: 'good', agreed: sha(canonical({ form: 'front-desk sends 1', ...sent, files: [...sent.files].sort() })).toString('hex') };
}
// The 20 digits by which a person compares a key. They name nobody: whoever types them says whose the key is.
function digitsOf(person, entry, people) {
  need(isKey(entry));
  publicKey(entry);
  free(person, entry, people);
  const said = canonical({ form: 'front-desk digits 1', key: entry.id, public: sha(raw(entry.public)).toString('hex'), site: entry.site, pages: entry.pages });
  const all = String(BigInt(`0x${sha(said).toString('hex')}`) % 10n ** 20n).padStart(20, '0');
  return { word: 'good', digits: all.match(/.{4}/g).join(' ') };
}
const wording = (f) => (...a) => { try { return f(...a); } catch (e) { if (e.word) return { word: e.word }; throw e; } };
const checkAnswer = wording(answer);
const checkKey = wording(newKey);
const checkEnd = wording(end);
const checkEnded = wording(endedBy);
const digits = wording(digitsOf);
const agreedOf = wording(sumOfSent);
return { canonical, checkAnswer, checkKey, checkEnd, checkEnded, digits, agreedOf };
})();
partsOfThisVersion['src/people/forms/desk.ts'] = await (async () => {
const { isText: isText, listOf: listOf } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { lineOf: lineOf } = partsOfThisVersion['src/shared/domain/line-of.ts'];
const { isSecond: isSecond } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { ALONE: ALONE, isAddress: isAddress, isAlone: isAlone, isName: isName, isNetwork: isNetwork } = partsOfThisVersion['src/shared/domain/spelled.ts'];
const { digits: digits } = partsOfThisVersion['src/people/domain/signed-checker.mjs'];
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
const FIELDS                                  = {
  form: { why: 'unknown-form', fits: (one) => one === FORM, needed: true },
  desk: { why: 'no-name', fits: isName(120), needed: true }, address: { why: 'no-address', fits: isAddress, needed: true }, network: { why: 'no-network', fits: isNetwork, needed: true }, port: { why: 'no-port', fits: isWholeFrom(1, 65_535), needed: true },
  areas: needed(LIST), computers: needed(LIST), people: needed(LIST), confirms: LIST, answers: LIST, alarms: LIST, first_keys: LIST, copies: NAME, engine_room: OBJECT,
  ...Object.fromEntries(PASSED_OVER.map((name) => [name, { why: 'unknown-field', fits: () => true }         ])),
};
const ENGINE_ROOM                                  = { program: { why: 'no-program', fits: (one) => isName(1000)(one) && !`${one}`.startsWith('-'), needed: true }, given: { why: 'no-list', fits: listOf(isText) } };
const AREA                                  = { name: needed(NAME), coordinator: OBJECT, first: { why: 'no-number', fits: isWholeFrom(1, 1_000_000_000), needed: true } };
const COORDINATOR                                  = { on: needed(NAME), title: { why: 'no-name', fits: isName(120), needed: true } };
const COMPUTER                                  = { name: needed(NAME), key: { why: 'no-computer-key', fits: isPoint, needed: true }, area: needed(NAME) };
const CONFIRMS = { computer: needed(NAME), area: needed(NAME) };
const PERSON                                  = { name: needed(NAME), runs_the_page: { why: 'no-yes-or-no', fits: (one) => typeof one === 'boolean', needed: true }, projects: { why: 'no-list', fits: listOf(isText) }, areas: { why: 'no-list', fits: listOf(isText) }, keys: needed(LIST) };
const [KEY_TEXT, OR_NAME]                 = [{ why: 'no-key', fits: isText, needed: true }, { why: 'no-name', fits: (one) => one === null || isName(120)(one) }];
const KEY                                  = {
  id: KEY_TEXT, public: KEY_TEXT, from: { why: 'no-hour', fits: isSecond, needed: true },
  device: { why: 'no-device', fits: (one) => ['phone', 'tablet', 'computer', 'usb'].includes(one          ), needed: true },
  /** The name for which the key was made. It may be left out, and has to be that of the network when it stands there. */
  site: { why: 'no-network', fits: isNetwork }, name: OR_NAME, keeper: OR_NAME, copies: { why: 'no-yes-or-no', fits: (one) => typeof one === 'boolean' },
};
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
/** A key belongs to the name of the private network, so that it opens this page at whatever port or computer it was made. It signs at the address of this page alone. */
const entryOf = ({ address, network }                                      , { id, public: whole, from }                                              ) => ({ id, public: whole, site: network, pages: [address], from, until: null });
/** Whether the parts fit each other. Whoever names something that is not there has most often misspelt it. */
function wrongTogether({ address, network, port, areas, computers, confirms = [], people, copies, ...rights }         )               {
  const of = (name        ) => computers.find((one) => one.name === name);
  const isArea = (name        ) => areas.some((one) => one.name === name);
  const keys = people.flatMap((one, n) => one.keys.map((key, at) => ({ person: one.name, key, path: ['people', n, 'keys', at]         })));
  return first([
    () => (isAlone(address) ? network === ALONE : new URL(address).hostname.endsWith(`.${network}`)) ? null : { path: ['network'], why: 'no-network' },
    /** Browsers make no key for what whole networks share, and a name without a dot is always that, but for the computer itself. */
    () => isAlone(address) || network.includes('.') ? null : { path: ['network'], why: 'one-word' },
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
    () => people.filter((one) => one.runs_the_page === true).length === 1 ? null : { path: ['people'], why: 'not-one-runs-the-page' },
    ...keys.map(({ key: { site = network }, path }) => () => site === network ? null : { path: [...path, 'site'], why: 'other-site'          }),
    ...keys.map(({ person, key, path }) => () => (digits(person, entryOf({ address, network }, key), { people: [] })                    ).word === 'good' ? null : { path, why: 'no-key'          }),
    ...keys.map(({ key, path }, n) => () => keys.findIndex((one) => one.key.id === key.id) === n ? null : { path: [...path, 'id'], why: 'twice'          }),
  ]);
}
/** Whoever runs the page sees every area when nothing is said, and everybody else only that of the page, which is the first. */
const openTo = ({ runs_the_page: runs, areas }                           , all                  ) => areas ?? all.slice(0, runs ? all.length : 1).map(({ name }) => name);
/** The desk of one computer, to which a browser there comes with nothing in between. */
const standsAlone = ({ address }                               ) => isAlone(address);
/** What the desk opens with, out of the settings. The names of its keys and of its pages are the ones that every signature carries. */
const opensWith = ({ name, areas, computers, answers, alarms, firstKeys, copies, confirms, network, address, people }              ) =>
  ({ name, areas, computers, rights: { answers, alarms, 'first-keys': firstKeys, copies: copies === null ? [] : [copies] }, confirms, site: network, pages: [address]         , people });
/** The settings of a desk that begins: one area, one person who runs the page and has no key yet, and `own`, the computer of the desk, which lets the first key in. */
const writeDesk = ({ desk, address, network, port, area, own, others, person }                                                                                                                                                                                      ) =>
  `${JSON.stringify({
    form: FORM, desk, address, network, port, areas: [{ name: area, first: 1 }], computers: [own, ...others].map((one) => ({ ...one, area })),
    first_keys: [own.name], people: [{ name: person, runs_the_page: true, keys: [] }],
  }, null, 2)}\n`;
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
  const { desk: name, address, network, port, areas, computers, confirms = [], answers = [], alarms = [], first_keys: firstKeys = [], copies = null, people, engine_room: engineRoom = null } = written;
  const wrong = first([
    () => each(areas, AREA, ['areas']), ...areas.map((one, n) => () => one.coordinator == null ? null : wrongIn(one.coordinator, COORDINATOR, ['areas', n, 'coordinator'])),
    () => each(computers, COMPUTER, ['computers']), () => each(confirms, CONFIRMS, ['confirms']), () => engineRoom === null ? null : wrongIn(engineRoom, ENGINE_ROOM, ['engine_room']), () => each(people, PERSON, ['people']), ...people.map((one, n) => () => each(one.keys, KEY, ['people', n, 'keys'])),
    () => wrongTogether(written),
  ]);
  if (wrong) return refuse(wrong);
  return {
    ok: true, value: {
      name, address, network, port, computers, confirms, answers, alarms, firstKeys, copies, areas: areas.map(({ coordinator = null, ...one }) => ({ ...one, coordinator })),
      passedOver: PASSED_OVER.filter((name) => Object.hasOwn(written, name)), engineRoom: engineRoom && { program: engineRoom.program, given: engineRoom.given ?? [] },
      people: people.map((one) => ({
        person: { name: one.name, runsThePage: one.runs_the_page, projects: one.projects ?? [], areas: openTo(one, areas) },
        keys: one.keys.map((key) => ({ entry: entryOf(written, key), about: { device: key.device, name: key.name ?? null, keeper: key.keeper ?? null, copies: key.copies ?? false } })),
      })),
    },
  };
}
return { FORM, DESK, standsAlone, opensWith, writeDesk, writeMoved, lineIn, readDesk };
})();
partsOfThisVersion['src/people/forms/beside.ts'] = await (async () => {
const { closed: closed, only: only, orNull: orNull, spelled: spelled, whole: whole } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { lineIn: lineIn } = partsOfThisVersion['src/people/forms/desk.ts'];
/** `beside.json` beside `computer.json`: the desk that stands on this computer, as its service says. The command reads no settings of a desk, so it hears here where the folder is. */
const FORM = 1;
const BESIDE = 'beside.json';
/** `added`: a key that was added to the settings after the first start, and on which line. The desk passes it over. */
/** All of it goes into the terminal of an agent, so none of it may hold a mark that steers one. */
const [PATH, NAME] = [spelled(/^[^\p{C}]{1,4096}$/u), spelled(/^[^\p{C}]{1,200}$/u)];
const WHOLE = closed({ form: only(FORM), desk: PATH, added: orNull(closed({ person: NAME, key: NAME, line: whole(1) })) });
/** `settings`: the text of `desk.json` in that folder. */
const besideOf = (desk        , settings        , wrong               )         => ({ desk, added: wrong?.why === 'new-key' ? { person: wrong.person, key: wrong.key, line: lineIn(settings, wrong.path) } : null });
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
/** Null on a computer where no desk stands. */
async function deskHere(settings                        , folderAt                                          , now        )                           {
  const lies = await settings.get(BESIDE);
  if (lies === 'nothing there') return null;
  const beside = lies === 'could not ask' ? lies : readBeside(lies.text);
  if (beside === 'could not ask' || beside === null) return { folder: null, added: null, keeper: null, copy: { is: 'unknown', why: beside === null ? 'damaged' : 'closed' } };
  const [said, written] = [await folderAt(beside.desk).get(COPIED), await folderAt(beside.desk).get(DESK)];
  const read = typeof written === 'string' ? null : readDesk(written.text);
  return { folder: beside.desk, added: beside.added, keeper: read?.ok ? read.value.copies : null, copy: copyOf(typeof said === 'string' ? said : readCopied(said.text), now) };
}
return { tellDesk, deskHere };
})();
partsOfThisVersion['src/people/domain/check.ts'] = await (async () => {
const { createPublicKey: createPublicKey, verify: verify } = await import('node:crypto');
const { comparingText: comparingText, DESK: DESK, digitsFrom: digitsFrom, readingText: readingText } = partsOfThisVersion['src/shared/both/signed.js'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isGood: isGood, keyIn: keyIn, listOf: listOf } = partsOfThisVersion['src/people/domain/book.ts'];
const checker = partsOfThisVersion['src/people/domain/signed-checker.mjs'];
/** What a person signs as an answer, docs/signed-answer.md, part 1. */
/** The word of the checker for a genuine signature whose hour lies before its key. */
const BEFORE_KEY = 'before-key'         ;
/** Nothing counts whose moment lies further ahead than this: the page reckons from the hour of the desk. */
const AHEAD_MS = 60_000;
/** Whatever changes something at the desk itself is good for so long, and counts once. */
const GOOD_MS = 5 * 60_000;
/** `apart`: by how much more the clock that looks may be behind that of the desk. */
const isEarly = (at        , now        , apart = 0) => Date.parse(at) - Date.parse(now) > AHEAD_MS + apart;
const isLate = (at        , now        ) => Date.parse(now) - Date.parse(at) > GOOD_MS;
/** Whether this hour lies before that moment, by more than a page may lag. A desk whose own clock was set back behind the moment can hold nobody to it. */
const isBefore = (at        , moment        , now = moment) => Date.parse(moment) - Date.parse(at) > AHEAD_MS && Date.parse(now) >= Date.parse(moment);
/** Nobody is to read of a wrong signature when only the hour is wrong. The page dates the next text after both of these. */
const wrongHour = (at        , after                = null)          => ({ ...refuse('wrong-hour'), hours: { at, after } });
/** Whether a new key ended, or was never let in, is asked anew each time: the list holds only what counts now. */
const counting = (book      ) => listOf(book, isGood);
/** Who gave this answer, and how strongly: `finger` or `session`. */
function answeredBy(book      , { text, signed }       , now        )                                                             {
  const said = checker.checkAnswer(text, signed, counting(book))        ;
  if (said.word !== 'good' && said.word !== BEFORE_KEY) return refuse(said.word);
  const from = keyIn(book, signed.key)?.entry.from ?? now;
  if (isEarly(text.at, now) || (said.word === BEFORE_KEY && isBefore(text.at, from, now))) return wrongHour(now);
  return done({ person: text.person, strength: said.strength === 'finger' ? 'finger' : 'session' });
}
/** The same for what a person hands to the desk itself. It is good for one thing only. */
function handedInBy(book      , what        , proof       , now        )                                {
  const came = answeredBy(book, proof, now);
  if (came.ok && (proof.text.desk !== DESK || proof.text.kind !== what)) return refuse('other-text');
  return came.ok && isLate(proof.text.at, now) ? { ...refuse('too-late'), hours: { at: now, after: null } } : came;
}
function vouchedFor(book      , { entry, person }     , vouched         , now        )               {
  const { word } = checker.checkKey(person, { ...entry, vouched }, { people: listOf(book).people.map((one) => ({ ...one, keys: one.keys.filter(({ id }) => id !== entry.id) })) })        ;
  const by = keyIn(book, vouched.by);
  if (word !== 'good') return refuse(word);
  if (!by || !isGood(by)) return refuse('unknown-key');
  return isEarly(vouched.at, now) || isLate(vouched.at, now) ? refuse('too-late') : done(null);
}
/** `last-key` whenever no other one would be left, whoever asks and however. */
function endedBy(book      , person        , end     , now        )               {
  const { word } = checker.checkEnd(person, end, listOf(book), counting(book))        ;
  if (word !== 'good') return refuse(word);
  return isEarly(end.at, now) || isLate(end.at, now) ? refuse('too-late') : done(null);
}
/** The 20 digits that a new device shows on the page, before anybody knows whose it is. */
const digitsToCompare = ({ id, public: whole, site, pages }              ) => digitsFrom(sumOf(comparingText({ key: id, sum: sumOf(Buffer.from(whole, 'base64url')), site, pages })));
/** The 20 digits by which a computer compares a first key, without spaces. */
function digitsOf(book      , person        , entry              )                {
  const { vouched: _, ...first } = entry;
  const others = listOf(book, (key) => key.entry.id !== entry.id);
  const said = checker.digits(person, first, others)                              ;
  return said.digits?.replaceAll(' ', '') ?? null;
}
/** The key of a device only reads. It lies in the store of the browser, which never gives it out. */
const POINT = Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex');
function isFrom({ device, signature, door, at }                                                                 , body            )          {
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
return { BEFORE_KEY, GOOD_MS, isEarly, isLate, isBefore, wrongHour, answeredBy, handedInBy, vouchedFor, endedBy, digitsToCompare, digitsOf, isFrom };
})();
partsOfThisVersion['src/people/domain/return.ts'] = await (async () => {
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isGood: isGood } = partsOfThisVersion['src/people/domain/book.ts'];
const { digitsOf: digitsOf } = partsOfThisVersion['src/people/domain/check.ts'];
/** A key that opened the page when the copy was made. `typed`: the first of its 20 `digits`, as many as tell it from every other one here. */
const GROUP = 4;
/** The keys by which somebody could come in again, though they may have been taken away since. */
function keysThen(book      )                     {
  const all = book.keys.filter(isGood).flatMap(({ person, entry, about: { device, name }, used }) => {
    const digits = person === null ? null : digitsOf(book, person, entry);
    return person === null || digits === null ? [] : [{ id: entry.id, digits, person, device, name, used }];
  });
  const isTold = (length        ) => new Set(all.map(({ digits }) => digits.slice(0, length))).size === all.length;
  let length = GROUP;
  while (length < 20 && !isTold(length)) length += GROUP;
  return all.map((one) => ({ ...one, typed: one.digits.slice(0, length) }));
}
/** The one key that begins with these digits, or null when none or more than one does. */
function keyThen(all                    , typed        )                 {
  const some = /^\d{4,20}$/.test(typed) ? all.filter(({ digits }) => digits.startsWith(typed)) : [];
  return some.length === 1 ? some[0] ?? null : null;
}
const isStillThere = ({ ended }     ) => ended === null;
/** Ends every key of the copy but these, those that nobody had let in yet too. The digits of this line let nobody in: their time is over. */
function keysEnded(book      , stay                   , { at }          , by        )                  {
  const ends = book.keys.filter(isStillThere).map(({ entry }) => entry.id).filter((id) => !stay.includes(id));
  const runs = [...book.people.values()].find(({ runsThePage }) => runsThePage === true)?.name;
  return ends.length === 0 || runs === undefined ? [] : [{ kind: 'digits', at, person: runs, sum: sumOf(`went-back ${at}`), until: at, taken: ends, call: { on: by, id: `went-back-${at}`, sum: '' } }];
}
return { keysThen, keyThen, keysEnded };
})();
partsOfThisVersion['src/people/domain/made.ts'] = await (async () => {
/** Who keeps the keys of a device that names itself by this number (AAGUID). From the public list of keepers; what is not here is unknown. */
const KEEPERS                                   = {
  'fbfc3007154e4ecc8c0b6e020557d7bd': 'Apple', 'dd4ec289e01d41c9bb8970fa845d4bf2': 'Apple',
  'ea9b8d664d011d213ce4b6b48cb575d4': 'Google', 'adce000235bcc60a648b0b25f1f05503': 'Google',
  '08987058cadc4b81b6e130de50dcbe96': 'Windows Hello', '9ddd1817af5a4672a2b93e3dd95000a9': 'Windows Hello', '6028b017b1d44c02b4b3afcdafc96bb2': 'Windows Hello',
  'bada5566a7aa401fbd9645619a55120d': '1Password', 'd548826e79b4db40a3d811116f7e8349': 'Bitwarden', '531126d6e717415c93203d9aa6987239': 'Dashlane',
};
const [CAN_BE_COPIED, NUMBER_AT] = [8, 37];
/** What the page can say of a new key. The device says whether it can be copied; `transports` tells a small key that is plugged in. */
function aboutOf(authenticatorData        , { device, transports }                                                   )        {
  const data = Buffer.from(authenticatorData, 'base64url');
  const copies = ((data[32] ?? 0) & CAN_BE_COPIED) !== 0;
  const plugged = !copies && !transports.includes('internal') && transports.some((one) => ['usb', 'nfc', 'ble'].includes(one));
  return { device: plugged ? 'usb' : device, name: null, copies, keeper: copies ? KEEPERS[data.subarray(NUMBER_AT, NUMBER_AT + 16).toString('hex')] ?? null : null };
}
return { aboutOf };
})();
partsOfThisVersion['src/people/domain/new-passkey.ts'] = await (async () => {
const { createHash: createHash, createPublicKey: createPublicKey } = await import('node:crypto');
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
/** What a device gave when it made a key: the public half as the browser hands it out, and the two texts of the device. All of it in base64url. */
/** What the device was asked, as the bytes it got, and where: the name the key belongs to and the pages it may be used on. */
const [PRESENT, VERIFIED, HOLDS_KEY] = [1, 4, 64];
/** Where the length of the id stands: behind the name, the marks, the counter and the kind of the device. */
const LENGTH = 53;
const raw = (text        ) => Buffer.from(text, 'base64url');
const sized = (bytes            ) => Buffer.concat([bytes.length < 256 ? Buffer.of(0x58, bytes.length) : Buffer.of(0x59, bytes.length >> 8, bytes.length & 255), bytes]);
/** The public key as a device writes it down (RFC 9052), which has one spelling only, or null for a kind that nobody here can check. */
function asTheDeviceWrites(der            )                {
  let key;
  /** It can be of a kind that has no such spelling. */
  try { key = createPublicKey({ key: Buffer.from(der), format: 'der', type: 'spki' }).export({ format: 'jwk' }); } catch (error) {
    if (error instanceof Error) return null;
    throw error;
  }
  const { kty, crv, x = '', y = '', n = '', e = '' } = key;
  if (kty === 'EC' && crv === 'P-256') return Buffer.concat([Buffer.from('a5010203262001', 'hex'), Buffer.of(0x21), sized(raw(x)), Buffer.of(0x22), sized(raw(y))]);
  if (kty === 'RSA' && raw(n).length >= 256) return Buffer.concat([Buffer.from('a401030339010020', 'hex'), sized(raw(n)), Buffer.from('2143', 'hex'), raw(e)]);
  return null;
}
function saidIn(text        )                                                                                          {
  try { return JSON.parse(raw(text).toString()); } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}
/**
 * Whether this key was made on this page, for what was asked, with a finger or a face. Nobody vouches for it by that: it only
 * keeps out what could never sign an answer later. The browser hands the id and the public half out beside what the device said, and both have to be in there.
 */
function checkMade(made         , { challenge, site, pages }       )                                         {
  const [said, device, id] = [saidIn(made.clientDataJSON), raw(made.authenticatorData), raw(made.id)];
  if (!said) return refuse('unreadable');
  if (said.type !== 'webauthn.create') return refuse('wrong-kind');
  if (said.challenge !== Buffer.from(challenge).toString('base64url')) return refuse('other-text');
  const own = said.crossOrigin === undefined || said.crossOrigin === false;
  if (typeof said.origin !== 'string' || !pages.includes(said.origin) || !own) return refuse('wrong-page');
  if (!device.subarray(0, 32).equals(createHash('sha256').update(site).digest())) return refuse('wrong-site');
  const marks = device[32] ?? 0;
  if ((marks & PRESENT) === 0 || (marks & VERIFIED) === 0) return refuse('not-verified');
  if ((marks & HOLDS_KEY) === 0 || device.length < LENGTH + 2) return refuse('unreadable');
  const written = asTheDeviceWrites(raw(made.public));
  if (!written) return refuse('refused-algorithm');
  const from = LENGTH + 2 + device.readUInt16BE(LENGTH);
  if (id.length === 0 || !device.subarray(LENGTH + 2, from).equals(id) || !device.subarray(from, from + written.length).equals(written)) return refuse('mismatch');
  return done({ id: made.id, public: made.public });
}
return { checkMade };
})();
partsOfThisVersion['src/people/acts/change-keys.ts'] = await (async () => {
const { later: later } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isFor: isFor, isGood: isGood, isOpenTo: isOpenTo, isWaiting: isWaiting, keyIn: keyIn, keysOf: keysOf, readBy: readBy, UNCLAIMED_MOST: UNCLAIMED_MOST, UNTRIED: UNTRIED, WAITS_MS: WAITS_MS } = partsOfThisVersion['src/people/domain/book.ts'];
const { digitsToCompare: digitsToCompare, endedBy: endedBy, handedInBy: handedInBy, isEarly: isEarly, isLate: isLate, vouchedFor: vouchedFor } = partsOfThisVersion['src/people/domain/check.ts'];
const { aboutOf: aboutOf } = partsOfThisVersion['src/people/domain/made.ts'];
const { checkMade: checkMade } = partsOfThisVersion['src/people/domain/new-passkey.ts'];
const { joiningText: joiningText } = partsOfThisVersion['src/shared/both/signed.js'];
/** The name to which each key belongs, and the pages on which it signs. */
const own = (book      , who      , id        )             => { const key = keyIn(book, id); return key && key.person === who.name ? key : null; };
/** Whether this key was made on this page a moment ago, and what the desk writes down of it. */
function entryOf(book      , { made, device, kind, at }        , { site, pages }         , now        )                                                {
  if (isEarly(at, now) || isLate(at, now)) return refuse('too-late');
  const came = checkMade(made, { challenge: Buffer.from(sumOf(joiningText({ device, at })), 'hex'), site, pages });
  if (!came.ok) return came;
  if (keyIn(book, made.id)) return refuse('id-taken');
  return done({ entry: { ...came.value, site, pages, from: at, until: null }, about: aboutOf(made.authenticatorData, { device: kind, transports: made.transports }) });
}
const thrown = (keys                , now        ) => keys.map(({ entry })       => ({ kind: 'thrown', at: now, key: entry.id }));
const unclaimed = ({ keys }      ) => keys.filter(({ person }) => person === null);
/** This person is through with what waits. What somebody else may have brought stays for whoever else waits. */
const throwsWaiting = (book      , person        , now        ) =>
  thrown(book.keys.filter((key) => key.waits && isFor(book, person, key) && !(key.person === null && book.expects.some((one) => one.person !== person && isFor(book, one.person, key)))), now);
const waitsNoLonger = (book      , person        , now        )         => [{ kind: 'expects', at: now, person, until: null }, ...throwsWaiting(book, person, now)];
/** A person waits for a new device, or no longer. The key that one has brought meanwhile goes with the waiting. */
const expect = (people        , who      , now        , waits         )                        =>
  people.decide((book) => done(waits ? [{ kind: 'expects', at: now, person: who.name ?? '', until: later(now, WAITS_MS) }] : waitsNoLonger(book, who.name ?? '', now)));
/** A device that nobody knows brings a key. Everybody who waits for one sees it, and it opens nothing. */
const join = (people        , one        , address         , now        )                        => people.decide((book) => {
  if (!book.expects.some(({ until }) => until > now)) return refuse('nobody-waits');
  if (keyIn(book, one.made.id)?.waits === true) return done([]);
  const came = entryOf(book, one, address, now);
  if (!came.ok) return came;
  const others = unclaimed(book).filter((key) => isWaiting(key, now) && book.devices.get(one.device)?.key !== key.entry.id);
  const stay = others.slice(-(UNCLAIMED_MOST - 1));
  return done([...thrown(unclaimed(book).filter((key) => !stay.includes(key)), now), { kind: 'key', at: now, person: null, ...came.value, waits: true }, { kind: 'device', at: now, device: one.device, key: came.value.entry.id, person: null }]);
});
/** Somebody typed the digits that a new device shows, and from then on it is theirs and nobody else's. Wrong ones count on the device on which they were typed. */
async function compare(people        , who      , digits        , now        )                        {
  let right = false;
  const by = { person: who.name ?? '', device: who.device?.id ?? '' };
  const { person } = by;
  const kept = await people.decide((book) => {
    const waiting = book.keys.filter((key) => isWaiting(key, now) && isFor(book, person, key));
    const open = waiting.filter((key) => isOpenTo(book, by, key, now));
    if (open.length === 0) return refuse('unknown-key');
    const key = open.find(({ entry }) => digitsToCompare(entry) === digits);
    right = key !== undefined;
    if (!key) return done([{ kind: 'wrong', at: now, ...by }]);
    return done(key.compared ? [] : [...thrown(waiting.filter((one) => one !== key && one.person === person), now), { kind: 'compared', at: now, key: key.entry.id, person }]);
  });
  return kept.ok && !right ? refuse('other-digits') : kept;
}
const isSame = (one                                                      , other                            ) => one?.at === other.at && one.by === other.by;
/** A key that counts lets the new one in, once the desk has seen its digits typed. The same text again gets the same answer. */
const letIn = (people        , who      , { id, vouched }                                  , now        )                        => people.decide((book) => {
  const key = keyIn(book, id);
  if (!key || !isFor(book, who.name ?? '', key)) return refuse('unknown-key');
  if (isSame(key.entry.vouched, vouched)) return done([]);
  if (!isWaiting(key, now)) return refuse('unknown-key');
  if (!key.compared) return refuse('not-compared');
  const good = vouchedFor(book, key, vouched, now);
  return good.ok ? done([{ kind: 'let-in', at: now, key: id, vouched }]) : good;
});
/** It goes from the screen of this device alone. Whoever holds another one of theirs can still let it in. */
const notMine = (people        , who      , id        , now        )                        => people.decide((book) => {
  const [key, device] = [keyIn(book, id), who.device?.id ?? ''];
  if (!key?.waits || !isFor(book, who.name ?? '', key)) return refuse('unknown-key');
  return done(key.away.has(device) ? [] : [{ kind: 'away', at: now, key: id, device }]);
});
/** A second key on a device that is in. The present one vouches for it, so nothing is compared. */
const addSecond = (people        , who      , one                               , address         , now        )                        => people.decide((book) => {
  if (isSame(own(book, who, one.made.id)?.entry.vouched, one.vouched)) return done([]);
  const came = entryOf(book, one, address, now);
  if (!came.ok) return came;
  const person = who.name ?? '';
  const key      = { person, entry: came.value.entry, about: came.value.about, at: now, used: null, waits: true, compared: false, ended: null, mine: false, first: false, ...UNTRIED };
  const good = vouchedFor(book, key, one.vouched, now);
  if (!good.ok) return good;
  return done([{ kind: 'key', at: now, person, entry: { ...key.entry, vouched: one.vouched }, about: key.about, waits: false }, { kind: 'second-key', at: now, person, offered: false }]);
});
/** After the first answer, whoever has one key hears once what a second one is good for. */
const offerSecond = (people        , who      , now        )                        =>
  people.decide((book) => done(book.offered.has(who.name ?? '') || keysOf(book, who.name ?? '').filter(isGood).length !== 1 ? [] : [{ kind: 'second-key', at: now, person: who.name ?? '', offered: true }]));
const noSecond = (people        , who      , now        )                        => people.add({ kind: 'second-key', at: now, person: who.name ?? '', offered: false });
/** Of two at once the second one finds only one key left, so that one stays. */
const endKey = (people        , who      , end     , now        )                        => people.decide((book) => {
  const key = own(book, who, end.key);
  if (key?.ended && isSame(key.ended, end)) return done([]);
  const good = endedBy(book, who.name ?? '', end, now);
  return good.ok ? done([{ kind: 'end', at: now, key: end.key, end }]) : good;
});
const itWasMe = (people        , who      , id        , now        )                        =>
  people.decide((book) => own(book, who, id) ? done([{ kind: 'mine', at: now, key: id }]) : refuse('unknown-key'));
const read = (people        , who      , news        , now        )                        =>
  people.decide((book) => done(book.read.has(readBy(who.name ?? '', news)) ? [] : [{ kind: 'read', at: now, person: who.name ?? '', news }]));
/** A key opens this browser. The words that it signs name the device, which reads by itself from then on. */
const enter = (people        , proof       , now        )                        => people.decide((book) => {
  const by = handedInBy(book, 'enter', proof, now);
  if (!by.ok) return by;
  /** A session outlives the moment in which somebody showed who they are, so it lets no other device in. */
  if (by.value.strength !== 'finger') return refuse('finger-needed');
  const { words: device, person, key } = proof.text;
  return done(book.devices.get(device ?? '')?.key === key ? [] : [{ kind: 'device', at: now, device: device ?? '', key, person }]);
});
return { entryOf, throwsWaiting, expect, join, compare, letIn, notMine, addSecond, offerSecond, noSecond, endKey, itWasMe, read, enter };
})();
partsOfThisVersion['src/people/acts/first-key.ts'] = await (async () => {
const { later: later } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { DIGITS_MS: DIGITS_MS, digitsIn: digitsIn, isGood: isGood, keyIn: keyIn, keysOf: keysOf, TRIES: TRIES } = partsOfThisVersion['src/people/domain/book.ts'];
const { entryOf: entryOf, throwsWaiting: throwsWaiting } = partsOfThisVersion['src/people/acts/change-keys.ts'];
/** So many keys are named at a time to whoever took them away. */
const TAKEN_MOST = 200;
/**
 * Eight new digits for the first key of this person, who runs the page. While a key of theirs opens it nothing is changed, unless all of them
 * are to go. Whoever types it anew before a new key is there hears once more which ones went.
 */
const printDigits = (people        , once      , { person, sum, again }                                                 , now        )                        => people.decide((book) => {
  const { digits: before } = book;
  if (before && before.call.on === once.on && before.call.id === once.id) return before.call.sum === once.sum ? done([]) : refuse('other-call');
  const good = keysOf(book, person).filter(isGood).map(({ entry }) => entry.id);
  if (good.length > 0 && !(again === true)) return done([]);
  const taken = [...before?.used === false ? before.taken : [], ...good].slice(-TAKEN_MOST);
  return done([...throwsWaiting(book, person, now), { kind: 'digits', at: now, person, sum, until: later(now, DIGITS_MS), taken, call: once }]);
});
/**
 * A device that nobody knows brings the eight digits, and then its key with them. Nobody vouches for that key: whoever read the digits had the computer of the desk.
 * They are counted each time, and whatever comes when none are waited for hears that nothing is here.
 */
async function firstKey(people        , { digits, device, key }                                                        , address         , now        )                            {
  let came           = { left: 0 };
  const kept = await people.decide((book) => {
    const made = key && keyIn(book, key.made.id);
    /** Its answer was lost, and it asks once more. */
    if (made?.first === true && made.person !== null && made.ended === null && book.devices.get(device)?.key === made.entry.id) { came = { person: made.person }; return done([]); }
    const waits = digitsIn(book, now);
    if (!waits) return refuse('nobody-waits');
    if (sumOf(digits) !== waits.sum) { came = { left: TRIES - waits.wrong - 1 }; return done([{ kind: 'wrong-digits', at: now }]); }
    const { person } = waits;
    came = { person };
    if (key === null) return done([]);
    const entry = entryOf(book, key, address, now);
    return entry.ok ? done([{ kind: 'first-key', at: now, person, ...entry.value }, { kind: 'device', at: now, device, key: entry.value.entry.id, person }]) : entry;
  });
  return kept.ok ? done(came) : kept;
}
return { printDigits, firstKey };
})();
partsOfThisVersion['src/people/domain/may.ts'] = await (async () => {
const { isFor: isFor } = partsOfThisVersion['src/shared/both/answers.js'];
/** Who asks, and what they may see. This file alone says it, and whatever leaves the server is made for one of these. */
/** What only some computers may, each by its own list in the settings: hear the answers of its area for another program, send an alarm, print the digits by which the first key of whoever runs the page comes in, and copy the whole desk, of every area. */
const RIGHTS = ['answers', 'alarms', 'first-keys', 'copies']         ;
/** A computer as the settings name it. */
const NONE                     = new Set();
const seer = (one                         ) => one        ;
/** Only an exact `true` lets anybody see or do more, and only a list names a project or an area. */
const seerOf = ({ name, runsThePage, projects, areas }        , device                )       =>
  seer({ name, runsThePage: runsThePage === true, projects: Array.isArray(projects) ? projects : [], areas: Array.isArray(areas) ? areas : [], device, computer: null, area: null, rights: NONE, confirms: [] });
const stranger = ()       => seer({ name: null, runsThePage: false, projects: [], areas: [], device: null, computer: null, area: null, rights: NONE, confirms: [] });
/** A computer that the settings name asks for the agents that work there. */
const computerSeer = ({ name, area, rights, confirms }          )       => seer({ name: null, runsThePage: false, projects: [], areas: [], device: null, computer: name, area, rights, confirms });
/** The desk itself, by its own name, when it has something to say of itself. It sends an alarm to whoever runs the page, and nothing else is open to it. */
const deskSeer = (name        , area        )       => computerSeer({ name, area, rights: new Set       (['alarms']), confirms: [] });
const isComputer = (who      )                                     => who.computer !== null;
/** Whether something of this area is there for a computer. Of another area it learns nothing, not even that there is something. */
const isOfArea = (who      , area        )                                     => isComputer(who) && who.area !== null && who.area === area;
/** Whether the settings let this computer do that. Whatever they do not name is not allowed. */
const hasRight = (who      , right       )                                     => isComputer(who) && who.rights.has(right) === true;
/** Whether this computer may carry out a consent of this area, which is not its own. */
const mayConfirm = (who      , area        )                                     => isComputer(who) && who.area !== area && who.confirms.includes(area) === true;
/** Whether a computer has to know this person: one of its own area, or of one whose consents it may carry out. Of anybody else it does not even hear the name. */
const knowsOf = (who      , { areas }                       ) => areas.some((area) => isOfArea(who, area) || mayConfirm(who, area));
/** Two areas may each have a project of one name, so a person sees a question only where both are open to them. */
const maySee = (who      , { area, project }                                   ) => who.name !== null && who.areas.includes(area) && (who.runsThePage || who.projects.includes(project));
/** Whether a question is there for whoever asks: for a computer by its area, for a person by what is open to them. */
const isThereFor = (who      , { area, project }                                   ) => isComputer(who) ? isOfArea(who, area) : maySee(who, { area, project });
const mayAnswer = (who      , { area, project, kind, for: whose }                                                                      ) => maySee(who, { area, project }) && isFor({ kind, for: whose }, who.name);
return { RIGHTS, seerOf, stranger, computerSeer, deskSeer, isComputer, isOfArea, hasRight, mayConfirm, knowsOf, maySee, isThereFor, mayAnswer };
})();
partsOfThisVersion['src/people/domain/asked.ts'] = await (async () => {
const { between: between, isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { keyIn: keyIn } = partsOfThisVersion['src/people/domain/book.ts'];
const { GOOD_MS: GOOD_MS, isFrom: isFrom } = partsOfThisVersion['src/people/domain/check.ts'];
const { computerSeer: computerSeer, seerOf: seerOf, stranger: stranger } = partsOfThisVersion['src/people/domain/may.ts'];
/** One request as it came in at a door, with what the device signed it by. */
/** A request is good for five minutes, before and after: a device may have slept, and its clock may be wrong. It tries again with the hour of the desk. */
const isNow = (at        , now        ) => isMoment(at) && Math.abs(between(at, now)) <= GOOD_MS;
/** Whether this comes from the device that it names, also from one that nobody knows yet. */
const isFromDevice = ({ body, ...asked }       , now        ) => isNow(asked.at, now) && isFrom(asked, body);
/** The key of the device from which this comes, whether it still counts or not, or null for anything that did not come from a device that this desk knows. */
function deviceOf(book      , asked       , now        ) {
  const device = book.devices.get(asked.device);
  const key = device && isFromDevice(asked, now) ? keyIn(book, device.key) : null;
  return device && key ? { device, key } : null;
}
const DOORS_FOR = { person: () => true, 'runs-the-page': (who      ) => who.runsThePage };
/** The person behind a device that this desk knows, as long as its key counts. */
function holderOf(book      , id        ) {
  const device = book.devices.get(id);
  const key = device && keyIn(book, device.key);
  const person = device && device.person !== null && key?.ended === null && key.waits === false ? book.people.get(device.person) : undefined;
  return device && person ? seerOf(person, { id: device.id, key: device.key }) : stranger();
}
/** Who asks. Whoever may not ask at this door is a stranger there, and so is a device whose key has ended. */
function whoAsks(book      , asked       , now        ) {
  const from = deviceOf(book, asked, now);
  if (!from) return stranger();
  const who = holderOf(book, from.device.id);
  const may = Object.entries(DOORS_FOR).find(([name]) => name === asked.who)?.[1];
  return may?.(who) === true ? who : stranger();
}
/** Who is behind this key: a computer, or the person of a device. */
function askerOf(book      , computers                               , id        ) { const computer = computers.get(id); return computer === undefined ? holderOf(book, id) : computerSeer(computer); }
/** Which computer asks. `computers` holds each by the public half of its key. */
function whichComputer(computers                               , asked       , now        ) {
  const one = computers.get(asked.device);
  return asked.who === 'computer' && one !== undefined && isFromDevice(asked, now) ? computerSeer(one) : stranger();
}
return { isFromDevice, deviceOf, holderOf, whoAsks, askerOf, whichComputer };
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
partsOfThisVersion['src/people/domain/says.ts'] = await (async () => {
/** What a computer says of a key: `why` is null while it counts it. One that has said nothing since the desk started has not `spoken`, and nobody knows whether it still counts the key. */
const ENDED = 'ended';
/** The computers that confirm the end of a key, or null as long as one of them may count it. */
function confirmedBy(key     , says                 )                           {
  const said = says.filter((one) => one.key === key.entry.id);
  return key.ended !== null && said.every(({ why, spoken }) => spoken && why !== null) ? said.filter(({ why }) => why === ENDED).map(({ on }) => on) : null;
}
return { ENDED, confirmedBy };
})();
partsOfThisVersion['src/people/domain/handed.ts'] = await (async () => {
const { anObject: anObject, isOf: isOf, isText: isText, isWhole: isWhole, listOf: listOf, oneOf: oneOf, orNull: orNull } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { isSecond: isSecond } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What a page can take a device for. */
const KINDS = ['phone', 'tablet', 'computer'];
/** What a device hands in with a key it has just made. `kind` is what the page took it for, one of these three. */
/** What comes of the eight digits: whose page it is, or how many more tries they have. */
/** Only the shape is looked at here. Whether it is good, the checker says. */
const fits =      (is                           ) => (one         )             => is(one);
const SIGNED = isOf({ key: isText, proof: isOf({ authenticatorData: isText, clientDataJSON: isText, signature: isText }), session: orNull(anObject) });
const FILE = isOf({ sha256: isText, bytes: isWhole, type: isText, name: isText, says: orNull(isText) });
const isProof = fits       (isOf({ text: isOf({ desk: isText, kind: isText, person: isText, key: isText, at: isSecond, words: orNull(isText), files: listOf(FILE) }), signed: SIGNED }));
const isVouched = fits         (isOf({ by: isText, at: isSecond, signed: SIGNED }));
const isEnd = fits     (isOf({ key: isText, by: isText, at: isSecond, signed: SIGNED }));
const isNewKey = fits        (isOf({ device: isText, kind: oneOf(...KINDS), at: isSecond, made: isOf({ id: isText, public: isText, authenticatorData: isText, clientDataJSON: isText, transports: listOf(isText) }) }));
return { isProof, isVouched, isEnd, isNewKey };
})();
partsOfThisVersion['src/people/offers.ts'] = await (async () => {

return { comeIn: partsOfThisVersion['src/people/acts/come-in.ts'].comeIn, deskHere: partsOfThisVersion['src/people/acts/copy-here.ts'].deskHere, tellDesk: partsOfThisVersion['src/people/acts/copy-here.ts'].tellDesk, COPY_OLD_MS: partsOfThisVersion['src/people/domain/copy.ts'].OLD_MS, keysEnded: partsOfThisVersion['src/people/domain/return.ts'].keysEnded, keysThen: partsOfThisVersion['src/people/domain/return.ts'].keysThen, keyThen: partsOfThisVersion['src/people/domain/return.ts'].keyThen, firstKey: partsOfThisVersion['src/people/acts/first-key.ts'].firstKey, printDigits: partsOfThisVersion['src/people/acts/first-key.ts'].printDigits, isBarred: partsOfThisVersion['src/people/domain/misfit.ts'].isBarred, misfitIn: partsOfThisVersion['src/people/domain/misfit.ts'].misfitIn, addSecond: partsOfThisVersion['src/people/acts/change-keys.ts'].addSecond, compare: partsOfThisVersion['src/people/acts/change-keys.ts'].compare, endKey: partsOfThisVersion['src/people/acts/change-keys.ts'].endKey, enter: partsOfThisVersion['src/people/acts/change-keys.ts'].enter, expect: partsOfThisVersion['src/people/acts/change-keys.ts'].expect, itWasMe: partsOfThisVersion['src/people/acts/change-keys.ts'].itWasMe, join: partsOfThisVersion['src/people/acts/change-keys.ts'].join, letIn: partsOfThisVersion['src/people/acts/change-keys.ts'].letIn, noSecond: partsOfThisVersion['src/people/acts/change-keys.ts'].noSecond, offerSecond: partsOfThisVersion['src/people/acts/change-keys.ts'].offerSecond, read: partsOfThisVersion['src/people/acts/change-keys.ts'].read, notMine: partsOfThisVersion['src/people/acts/change-keys.ts'].notMine, askerOf: partsOfThisVersion['src/people/domain/asked.ts'].askerOf, whichComputer: partsOfThisVersion['src/people/domain/asked.ts'].whichComputer, whoAsks: partsOfThisVersion['src/people/domain/asked.ts'].whoAsks, holderOf: partsOfThisVersion['src/people/domain/asked.ts'].holderOf, deviceOf: partsOfThisVersion['src/people/domain/asked.ts'].deviceOf, isFromDevice: partsOfThisVersion['src/people/domain/asked.ts'].isFromDevice, afterPeople: partsOfThisVersion['src/people/domain/book.ts'].after, NO_PEOPLE: partsOfThisVersion['src/people/domain/book.ts'].EMPTY, digitsIn: partsOfThisVersion['src/people/domain/book.ts'].digitsIn, everyKey: partsOfThisVersion['src/people/domain/book.ts'].everyKey, isCounting: partsOfThisVersion['src/people/domain/book.ts'].isCounting, keyIn: partsOfThisVersion['src/people/domain/book.ts'].keyIn, readBy: partsOfThisVersion['src/people/domain/book.ts'].readBy, answeredBy: partsOfThisVersion['src/people/domain/check.ts'].answeredBy, handedInBy: partsOfThisVersion['src/people/domain/check.ts'].handedInBy, isBefore: partsOfThisVersion['src/people/domain/check.ts'].isBefore, wrongHour: partsOfThisVersion['src/people/domain/check.ts'].wrongHour, computerSeer: partsOfThisVersion['src/people/domain/may.ts'].computerSeer, deskSeer: partsOfThisVersion['src/people/domain/may.ts'].deskSeer, hasRight: partsOfThisVersion['src/people/domain/may.ts'].hasRight, isComputer: partsOfThisVersion['src/people/domain/may.ts'].isComputer, isOfArea: partsOfThisVersion['src/people/domain/may.ts'].isOfArea, isThereFor: partsOfThisVersion['src/people/domain/may.ts'].isThereFor, mayAnswer: partsOfThisVersion['src/people/domain/may.ts'].mayAnswer, mayConfirm: partsOfThisVersion['src/people/domain/may.ts'].mayConfirm, maySee: partsOfThisVersion['src/people/domain/may.ts'].maySee, RIGHTS: partsOfThisVersion['src/people/domain/may.ts'].RIGHTS, stranger: partsOfThisVersion['src/people/domain/may.ts'].stranger, COPIED: partsOfThisVersion['src/people/forms/copied.ts'].COPIED, copiedBy: partsOfThisVersion['src/people/forms/copied.ts'].copiedBy, readCopied: partsOfThisVersion['src/people/forms/copied.ts'].readCopied, DESK: partsOfThisVersion['src/people/forms/desk.ts'].DESK, opensWith: partsOfThisVersion['src/people/forms/desk.ts'].opensWith, readDesk: partsOfThisVersion['src/people/forms/desk.ts'].readDesk, writeDesk: partsOfThisVersion['src/people/forms/desk.ts'].writeDesk, writeMoved: partsOfThisVersion['src/people/forms/desk.ts'].writeMoved, readPeople: partsOfThisVersion['src/people/forms/people.ts'].readLine, writePeople: partsOfThisVersion['src/people/forms/people.ts'].writeLine, confirmedBy: partsOfThisVersion['src/people/domain/says.ts'].confirmedBy, isEnd: partsOfThisVersion['src/people/domain/handed.ts'].isEnd, isNewKey: partsOfThisVersion['src/people/domain/handed.ts'].isNewKey, isProof: partsOfThisVersion['src/people/domain/handed.ts'].isProof, isVouched: partsOfThisVersion['src/people/domain/handed.ts'].isVouched, BEFORE_KEY: partsOfThisVersion['src/people/domain/check.ts'].BEFORE_KEY, isEarly: partsOfThisVersion['src/people/domain/check.ts'].isEarly, checker: partsOfThisVersion['src/people/domain/signed-checker.mjs'] };
})();
partsOfThisVersion['src/asking/domain/keys.ts'] = await (async () => {
const { BEFORE_KEY: BEFORE_KEY, checker: checker, isBefore: isBefore, isEarly: isEarly } = partsOfThisVersion['src/people/offers.ts'];
const { canonical: canonical, momentOf: momentOf } = partsOfThisVersion['src/shared/both/signed.js'];
const { earliest: earliest, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What a person said when they ended a key without another one, as somebody wrote it down on the computer itself. */
/**
 * A line of the list of keys that a computer keeps for itself. `came`: the desk told of a key. `compared`: somebody typed its digits here,
 * read from the screen of the person. `ended`: it counts no more, whoever says so.
 */
/** `waits`: keys that nobody has compared here, and for which no key that counts has vouched. `ended`: the ids that never count again, also of keys that came later than their end. */
const NO_KEYS          = { all: [], waits: [], ended: [] };
const listed = (all                 ) => ({ people: [...new Set(all.map(({ person }) => person))].map((name) => ({ name, keys: all.filter(({ person }) => person === name).map(({ entry }) => entry) })) });
const counting = (all                 ) => all.filter(({ entry }) => entry.until === null);
/** The place of an entry with the same id is taken by the new one. */
const withOne = (all                 , one      ) => [...all.filter(({ entry }) => entry.id !== one.entry.id), one];
/** Whether a key that counts here vouched for this one. */
function isVouchedFor(all                 , { person, entry }      )          {
  const by = entry.vouched?.by;
  return entry.until === null && counting(all).some((one) => one.person === person && one.entry.id === by) && (checker.checkKey(person, entry, listed(all))        ).word === 'good';
}
/** Lets in whatever waits and is vouched for now, and then whatever those vouch for. */
function settled(keys         )          {
  const next = keys.waits.find((one) => isVouchedFor(keys.all, one));
  return next ? settled({ ...keys, all: withOne(keys.all, next), waits: keys.waits.filter((one) => one !== next) }) : keys;
}
const after = (pages                   ) => (keys         , line         )          => {
  if (line.kind === 'ended') return {
    all: keys.all.map((one) => one.entry.id === line.key && one.entry.until === null ? { ...one, entry: { ...one.entry, until: line.at } } : one),
    waits: keys.waits.filter(({ entry }) => entry.id !== line.key), ended: [...keys.ended, line.key],
  };
  const { person, entry } = line;
  /** A key that may also sign on a page that is none of ours counts for nothing here. */
  if (keys.ended.includes(entry.id) || !entry.pages.every((page) => pages.includes(page))) return keys;
  const waits = keys.waits.filter((one) => one.entry.id !== entry.id);
  return settled(line.kind === 'compared' ? { ...keys, all: withOne(keys.all, { person, entry }), waits } : { ...keys, waits: [...waits, { person, entry }] });
};
/** `pages`: the addresses of the page that this computer was told of. */
const ownKeysFrom = (lines                    , pages                   )          => lines.reduce(after(pages), NO_KEYS);
/** A key as another program gets it, with which it checks a signature by itself. `counts`: whether this very entry does so here now. `until`: when the key ended, whichever address stands in the entry. */
const placeOf = ({ person, entry: { id, site, pages } }      ) => canonical({ person, id, site, pages: [...pages] });
/** When this key ended and who signed that: the moment that was signed, or the one when it was written down here, whichever is earlier, to the second. */
function endOf(lines                    , id        )                                              {
  const ends = lines.filter((line) => line.kind === 'ended').filter(({ key }) => key === id);
  const signed = ends.map(({ ended }) => ended).find((ended) => 'signed' in ended) ?? null;
  const all = [...ends.map(({ at }) => at), ...signed ? [signed.at] : []].map((at) => momentOf(Date.parse(at)));
  return { until: all.length ? all.reduce(earliest) : null, ended: signed };
}
/** Every key that counts here or ever did, once for each address of the page with which it did so. An address that was given up is known by the key whose digits were typed under it. */
function everCounted(lines                    , pages                   )                      {
  const before = lines.flatMap((line) => line.kind === 'compared' && !line.entry.pages.every((page) => pages.includes(page)) ? [line.entry.pages] : []);
  const found = new Map              ();
  let now = NO_KEYS;
  for (const ours of [...new Map(before.map((some) => [canonical([...some]), some])).values(), pages]) {
    now = NO_KEYS;
    for (const line of lines) { now = after(ours)(now, line); for (const one of now.all) found.set(placeOf(one), one); }
  }
  const counted = counting(now.all).map(placeOf);
  return [...found].map(([place, { person, entry }]) => {
    const { until, ended } = endOf(lines, entry.id);
    const { digits = '' } = checker.digits(person, firstOf(entry), { people: [] })        ;
    return { person, digits: digits.replaceAll(' ', ''), counts: counted.includes(place), from: entry.from, until, entry: { ...entry, until, ...ended && { ended } } };
  });
}
/** What the desk tells of a key: whose it is, who let it in and who ended it. All of it is only paper until a key that counts here has signed it. */
/** The lines that this computer adds to its list for what the desk told, in the order in which it was signed: a key that was let in may have ended the one that let it in. */
function learned(keys         , told                 , pages                   , now        )                     {
  const steps = told.flatMap(({ person, entry: { ended, ...whole } }) => {
    const [entry, isKnown] = [{ ...whole, until: null }, [...keys.all, ...keys.waits].some((one) => one.entry.id === whole.id) || keys.ended.includes(whole.id)];
    const line          = { kind: 'came', at: now, person, entry };
    return [...isKnown ? [] : [{ at: entry.vouched?.at ?? '', person, line, ended: null }], ...ended && !keys.ended.includes(whole.id) ? [{ at: ended.at, person, line, ended }] : []];
  }).toSorted((one, other) => one.at < other.at ? -1 : one.at > other.at ? 1 : 0);
  const lines            = [];
  let so = keys;
  for (const { person, line, ended } of steps) {
    if (line.kind !== 'came') continue;
    const next          = ended ? { kind: 'ended', at: now, key: line.entry.id, ended } : line;
    if (ended && !isEndedBy(so, person, line.entry, ended)) continue;
    lines.push(next);
    so = after(pages)(so, next);
  }
  return lines;
}
/** Whether a key that counts here signed this end. The last key of a person does not end that way. */
function isEndedBy({ all }         , person        , entry       , ended     )          {
  const own = counting(all).filter((one) => one.person === person);
  return own.some((one) => one.entry.id !== entry.id) && (checker.checkEnded(person, { ...entry, until: ended.at, ended }, listed(counting(all)))        ).word === 'good';
}
/** What this computer says to the desk of each key that it knows: null when it counts here, else why not. */
const countsOf = ({ all, waits, ended }         )                                                 => [
  ...counting(all).map(({ entry }) => ({ key: entry.id, why: null })), ...waits.map(({ entry }) => ({ key: entry.id, why: 'unknown-key' })), ...[...new Set(ended)].map((key) => ({ key, why: 'ended' })),
];
const hasKeyOf = ({ all }         ) => counting(all).length > 0;
/** The clocks of a desk and of a computer may stand so many minutes apart before the desk takes nothing more from there. */
const APART_MOST = 5;
/** Who signed this, by the keys that count on this computer alone, and on which page. Otherwise the word of the checker. An hour before the key was made is a remark for `hourOf` and no reason to refuse what the desk has taken. */
function signedBy({ all }         , { text, signed }       , now        )                                                                                           {
  const { word, strength, page = '' } = checker.checkAnswer(text, signed, listed(counting(all)))        ;
  if (word !== 'good' && word !== BEFORE_KEY) return { ok: false, word };
  return isEarly(text.at, now, APART_MOST * MINUTE) ? { ok: false, word: 'too-early' } : { ok: true, strength: strength === 'finger' ? 'finger' : 'session', page };
}
/** Why the hour of something that was signed cannot be right, by its key and by the hour of its question, or null. `since`: null where nobody here knows when it was asked. */
function hourOf({ all }         , { person, key, at }               , since               )                   {
  const from = all.find((one) => one.person === person && one.entry.id === key)?.entry.from;
  return from !== undefined && isBefore(at, from) ? BEFORE_KEY : since !== null && isBefore(at, since) ? 'before-question' : null;
}
/** A first key has nobody who vouches for it. What the desk says of that is nothing to a computer that compares the digits. */
const firstOf = ({ id, public: whole, site, pages, from }       )        => ({ id, public: whole, site, pages, from, until: null });
/** The one of these keys that shows these digits, or null. */
const shownBy = ({ all, ended }         , person        , digits        , some                  )               =>
  some.map(firstOf).find((entry) => !ended.includes(entry.id) && (checker.digits(person, entry, listed(all))        ).digits?.replaceAll(' ', '') === digits) ?? null;
/** Whose key here has these digits, whether it counts, still waits or has ended, and how many others of the same person count. */
function heldAs({ all, waits, ended }         , digits        )                                                                                                          {
  const one = [...all, ...waits].find(({ person, entry }) => (checker.digits(person, firstOf(entry), { people: [] })        ).digits?.replaceAll(' ', '') === digits);
  if (!one) return null;
  const { person, entry: { id, from } } = one;
  return { person, key: id, from, isEnded: ended.includes(id), counts: counting(all).some((other) => other.entry.id === id), others: counting(all).filter((other) => other.person === person && other.entry.id !== id).length };
}
return { ownKeysFrom, everCounted, learned, countsOf, hasKeyOf, APART_MOST, signedBy, hourOf, firstOf, shownBy, heldAs };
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
const { readingText: readingText } = partsOfThisVersion['src/shared/both/signed.js'];
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { APART_MOST: APART_MOST } = partsOfThisVersion['src/asking/domain/keys.ts'];
const { believed: believed } = partsOfThisVersion['src/asking/acts/believe.ts'];
const { whereTo: whereTo } = partsOfThisVersion['src/asking/acts/where.ts'];
/** `apart`: so many minutes lie between the two clocks. */
/** What a call came to that never got an answer of the desk. `unknown`: nobody knows whether it arrived. */
/** `computer` and `passedOver` are as the file has them. */
/** Whether a question can leave this computer now, and what is in its way. */
async function look({ clock, settings, keyIn, deskAt }        )                {
  const where = await whereTo(settings);
  if (where.is !== 'desk') return { where, key: null, desk: null };
  const { address, keyFile } = where.computer.server;
  const [key, health] = await Promise.all([keyIn(keyFile).open(), deskAt(address).health()]);
  return { where, key, desk: typeof health === 'string' ? { answers: false, why: health } : { answers: true, apart: Math.floor(Math.abs(between(health.at, clock.now())) / MINUTE) } };
}
/** The way to the desk, or what is in its way. The desk is asked first whether it is up, so a call to a silent one never leaves. */
async function reach(around        )                                           {
  const { where, key, desk } = await look(around);
  if (where.is !== 'desk' || key === null || typeof key === 'string' || desk?.answers !== true || desk.apart > APART_MOST) return { not: { where, key, desk } };
  const line = around.deskAt(where.computer.server.address);
  async function once(door        , body            ) {
    const [device, at] = [(key           ).public, around.clock.now()];
    const signature = await (key           ).vouch(readingText({ device, door, body: sumOf(body), at }));
    return line.send(door, { headers: { 'front-desk-device': device, 'front-desk-at': at, 'front-desk-signature': signature }, body });
  }
  return { to: { computer: where.computer, passedOver: where.passedOver, apart: desk.apart, key, believes: (said) => believed(around.settings, where.computer.desk, said), async send(door, body) {
    /** A call has a name that counts once, so one that got lost may go again. */
    const first = await once(door, body);
    const came = first === 'could not ask' ? await once(door, body) : first;
    return came === 'could not ask' || came.status >= 500 ? 'unknown' : came.status === 200 ? came.bytes : 'stranger';
  } } };
}
return { reach };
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
 */
const BECAME = ['begun', 'ended', 'read', 'no-thread', 'released']         ;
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
/** The next step, or the same one when this says nothing new: what comes late or twice takes nothing back. */
function moved(post      , { became, at, on, by, thread, doubt }        )       {
  const { state } = post;
  switch (became) {
    case 'begun': return state === 'waits' ? { ...post, state: 'begun', at, on, by, thread, lost: null, doubt } : post;
    case 'ended': return state === 'begun' ? { ...post, state: 'ended', at, on, by, thread: thread ?? post.thread } : post;
    case 'read': return state === 'ended' && post.read === null ? { ...post, read: at } : post;
    case 'no-thread': return state !== 'ended' && post.lost === null ? { ...post, state: 'waits', lost: at } : post;
    case 'released': return state === 'begun' ? { ...post, state: 'waits', at, on: null, by: null, thread: null } : post;
  }
}
return { BECAME, NOWHERE, posted, letGo, holderOf, isUnheard, wayOf, unwritten, moved };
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
/** The number of the next question of the area of this computer, whose row begins at `first`. */
const nextFor = ({ area }      , book      , first        ) => Math.max((book.last.get(area ?? '') ?? 0) + 1, first);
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
const { needsFinger: fingerFor } = partsOfThisVersion['src/shared/both/answers.js'];
const { printOf: printFrom, printText: printText } = partsOfThisVersion['src/shared/both/signed.js'];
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
const needsFinger = (one                               )          => fingerFor(one);
/** Where work has stopped, then the heavier, then the older. */
const inOrder = (items                  ) => items.toSorted((a, b) => Number(b.shown.stands !== null) - Number(a.shown.stands !== null) || b.shown.weight - a.shown.weight || a.since.localeCompare(b.since) || Number(a.item) - Number(b.item));
return { printOf, printed, isWhole, needsFinger, inOrder };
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
const { needsFinger: needsFinger, printed: printed, printOf: printOf } = partsOfThisVersion['src/questions/domain/question.ts'];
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
  if (until !== null && item >= until) return refuse('full');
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
  if (needsFinger({ ...one.asked, kind: question.kind, shown: question }) && isInCopy(book.back, item)) return refuse('went-back');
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
/** Whoever asked takes it back, and so may the coordinator of its area. Then whoever asked gets a letter that says so. */
const withdraw = (questions           , who      , call      , { item, thread, why, quotes }                                      , { now, isHeld, isCoordinator }        )                         => once(questions, who, call, (book) => {
  const one = questionFor(who, book, `${item}`);
  if (!one || one.ended) return refuse('gone');
  const isOwn = isAsker(one, call, thread);
  if (!isOwn && !(isCoordinator === true)) return refuse('not-yours');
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
return { withdraw, close, carriedEnd };
})();
partsOfThisVersion['src/questions/domain/return.ts'] = await (async () => {
const { minutesOf: minutesOf, QUESTIONS_ON: QUESTIONS_ON } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { after: after, openFor: openFor } = partsOfThisVersion['src/questions/domain/book.ts'];
const { needsFinger: needsFinger } = partsOfThisVersion['src/questions/domain/question.ts'];
/** What a desk that goes back to a copy makes of the questions in it. `lines` come behind all that was copied, `closed` names those that nobody may answer any more, and `alone` those that wait on though the computer from which they came is gone. */
/** An open question whose answer would order an act is closed: it may have been answered after the copy, and the act done. `whos`: one for each area, the computer of the desk by its name. */
function returned(whos                 , copied      , line              , isDecided                           )           {
  const open = whos.flatMap((who) => openFor(who, copied));
  const over = open.filter(({ asked }) => needsFinger(asked) && !isDecided(asked)).map(({ asked }) => asked.item);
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
 * its key), `front-desk-at` and `front-desk-signature`, over `readingText` of `shared/both/signed.js` with the door `computer`. The desk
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
const LETTER_FOR = { mark, at: moment, way: WAY };
/** The thread that asked. The one of the coordinator is known by its title alone, for nobody asked from it. */
const FOR_THREAD = { ...LETTER_FOR, to: THREAD };
const FOR_COORDINATOR = { ...LETTER_FOR, to: COORDINATED };
const wordsMark = spelled(/^W\d{1,9}$/);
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
  /** Says something beside an answer. It calls nobody. */
  reply: closed({ do: only('reply'), ...WRITES, mark, words: text(5000) }),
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
  /** A message that something is wrong, from a computer that the settings name for it. The same name from the same computer calls once until it is over; what comes meanwhile takes the place of its words. `night` calls at night too. */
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
  /** The round of a carrier: what it says of itself, and what it gets. `counts` names each key that the desk gave, with the word of its own checker or null when it counts. `doubt` is what it thinks of the page. `working` is null where the coordinator does not live. */
  round: closed({ do: only('round'), ...READS, counts: list(closed({ key, why: orNull(word) }), 200), doubt: orNull(closed({ why: word, since: moment, until: orNull(moment) })), working: orNull(yesOrNo) }),
  /** What became of a letter. `begun` is said before it is written into the thread, `ended` after, `read` when the thread began to work on it, and `no-thread` when none is open.
   * Once `by` has begun it, everybody else is refused with `begun` and hears who has it.
   * `thread` is null with `begun` and `ended` when a program that waited for the answer took it. `doubt` comes with `begun`: why this computer does not call the answer signed, by its own checker and its own look at the page, or null. */
  letter: closed({ do: only('letter'), ...READS, mark, became: only('begun', 'ended', 'read', 'no-thread'), by: program, thread: orNull(THREAD), doubt: orNull(word) }),
});
const SAID = { form: only(FORM), ok: only(true) };
const QUIET = closed(SAID);
/** All that is needed to work the print out anew where the question was asked. */
const ONE = closed({ ...SAID, item: number, print, desk: name, area: name, project: name, since: moment });
const LINE = { item: number, project: name, kind: only(...KINDS), short: text(45), text: line, since: moment, asks: orNull(name), was: orNull(text(20)) };
/** An entry of a person's list of keys, in the form of docs/signed-answer.md, part 5. Only the computer's own checker says whether it counts. */
const KEY = closed({ person: name, entry: anything });
const REPLIES = {
  ask: ONE, change: ONE, withdraw: QUIET, close: QUIET, reply: QUIET, use: QUIET, done: QUIET, say: QUIET, talk: QUIET, release: QUIET, letter: QUIET, copied: QUIET,
  /** What comes of it: it calls now, at 7:00, or nobody, for no device of theirs can be called; `stood`: it was there already and calls no second time. */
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
  status: closed({ ...SAID, at: moment, desk: name, area: name, computer: name, open: yesOrNo, waits: whole(0) }),
  words: closed({ ...SAID, mark: wordsMark, person: name, at: moment, proof: PROOF }),
  /** `talk` is null everywhere but on the computer where the coordinator works. `title` is that of its thread as the settings of the desk have it, which that computer only holds against its own; `since`: until when the desk knows that thread, or null when nothing came from there yet. */
  round: closed({ ...SAID, at: moment, letters: list(LETTER, 20), keys: list(KEY, 200), talk: orNull(closed({ title: name, since: orNull(moment) })) }, GONE_BACK),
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

return { ask: partsOfThisVersion['src/questions/acts/ask.ts'].ask, carried: partsOfThisVersion['src/questions/acts/ask.ts'].carried, change: partsOfThisVersion['src/questions/acts/ask.ts'].change, openQuestions: partsOfThisVersion['src/questions/acts/ask.ts'].openQuestions, MOST: partsOfThisVersion['src/questions/acts/ask.ts'].MOST, carriedEnd: partsOfThisVersion['src/questions/acts/end.ts'].carriedEnd, close: partsOfThisVersion['src/questions/acts/end.ts'].close, withdraw: partsOfThisVersion['src/questions/acts/end.ts'].withdraw, afterQuestions: partsOfThisVersion['src/questions/domain/book.ts'].after, closedBy: partsOfThisVersion['src/questions/domain/book.ts'].closedBy, closingOf: partsOfThisVersion['src/questions/domain/book.ts'].closingOf, consentFor: partsOfThisVersion['src/questions/domain/book.ts'].consentFor, isNews: partsOfThisVersion['src/questions/domain/book.ts'].isNews, NO_QUESTIONS: partsOfThisVersion['src/questions/domain/book.ts'].EMPTY, itemOf: partsOfThisVersion['src/questions/domain/book.ts'].itemOf, newsOf: partsOfThisVersion['src/questions/domain/book.ts'].newsOf, openFor: partsOfThisVersion['src/questions/domain/book.ts'].openFor, questionFor: partsOfThisVersion['src/questions/domain/book.ts'].questionFor, lastIn: partsOfThisVersion['src/questions/domain/return.ts'].lastIn, questionsReturned: partsOfThisVersion['src/questions/domain/return.ts'].returned, stepOf: partsOfThisVersion['src/questions/domain/return.ts'].stepOf, inOrder: partsOfThisVersion['src/questions/domain/question.ts'].inOrder, isWhole: partsOfThisVersion['src/questions/domain/question.ts'].isWhole, needsFinger: partsOfThisVersion['src/questions/domain/question.ts'].needsFinger, printOf: partsOfThisVersion['src/questions/domain/question.ts'].printOf, readQuestions: partsOfThisVersion['src/questions/forms/questions.ts'].readLine, writeQuestions: partsOfThisVersion['src/questions/forms/questions.ts'].writeLine, BRING: partsOfThisVersion['src/questions/forms/wire.ts'].BRING, CALL: partsOfThisVersion['src/questions/forms/wire.ts'].CALL, CALL_MOST: partsOfThisVersion['src/questions/forms/wire.ts'].CALL_MOST, COPY_PIECE: partsOfThisVersion['src/questions/forms/wire.ts'].COPY_PIECE, KINDS: partsOfThisVersion['src/questions/forms/wire.ts'].KINDS, PIECE_OF: partsOfThisVersion['src/questions/forms/wire.ts'].PIECE, PIECE_MOST: partsOfThisVersion['src/questions/forms/wire.ts'].PIECE_MOST, QUESTION: partsOfThisVersion['src/questions/forms/wire.ts'].QUESTION, REFUSED: partsOfThisVersion['src/questions/forms/wire.ts'].REFUSED, REPLIES: partsOfThisVersion['src/questions/forms/wire.ts'].REPLIES, REPLY_MOST: partsOfThisVersion['src/questions/forms/wire.ts'].REPLY_MOST, THERE_MOST: partsOfThisVersion['src/questions/forms/wire.ts'].THERE_MOST };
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
async function callDesk                       (to                                    , what    , more          , id         )                              {
  const whole = { do: what, form: 1, ...id === undefined ? {} : { id }, ...more };
  const wrong = CALL(whole);
  if (wrong) return not({ is: 'mend', mends: [{ ...wrong, typed: true }] });
  const body = new TextEncoder().encode(JSON.stringify(whole));
  if (body.length > CALL_MOST) return not({ is: 'mend', mends: [{ at: '', why: 'long' }] });
  const came = heard(what, await to.send('computer', body));
  if (!came.ok || !SAYS_BACK.has(what)) return came;
  const wrongDesk = await to.believes((came.value                            ).went_back ?? null);
  return wrongDesk === null ? came : not(wrongDesk);
}
return { heard, callDesk };
})();
partsOfThisVersion['src/asking/domain/asked.ts'] = await (async () => {
const { canonical: canonical } = partsOfThisVersion['src/shared/both/signed.js'];
const { between: between, earliest: earliest, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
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
/** Since when these words are asked from here, by their sum, beside the line `asked` of the question with this print. Version 0.1.3 wrote no such thing down. */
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
const at =                                                     (lines                 , kind      , { desk, item }       ) =>
  lines.filter((line)                                        => line.kind === kind && 'desk' in line && line.desk === desk && line.item === item);
/** The print of the question that this computer asked under this number, as it was worded last. Null when somebody else asked it. */
const askedAs = (lines                 , place       )                => at(lines, 'asked', place).at(-1)?.print ?? null;
/** When this computer asked it in just these words for the first time, or null when it did not. */
const askedFirst = (lines                 , place       , print        )                => at(lines, 'asked', place).find((line) => line.print === print)?.at ?? null;
/**
 * When this computer asked these words for the first time, under whatever number, or null when it did not ask this question. The hour of a question comes from the desk, so a changed page can have the same words
 * signed ahead for one that is asked later. A question of a version that kept no words has the hour of its own.
 */
function askedSince(lines                 , worded                   , place       , print        )                {
  const first = askedFirst(lines, place, print);
  const words = worded.find((line) => line.desk === place.desk && line.print === print)?.shown;
  return first === null ? null : worded.filter((line) => line.desk === place.desk && line.shown === words).map((line) => line.at).reduce(earliest, first);
}
/** By this sum the words of a question stand in `worded.jsonl`. */
const sumOfWords = (shown        )         => sumOf(canonical(shown));
/** Whether these very words were asked from here under this number once, however it reads by now. A desk can give a new question the number of an old one that is answered, and that answer would count for it. */
const wereAskedUnder = (lines                 , worded                   , place       , shown        )          => {
  const sum = sumOfWords(shown);
  return at(lines, 'asked', place).some(({ print }) => worded.some((one) => one.desk === place.desk && one.print === print && one.shown === sum));
};
/** Whether something was asked from here under this number in words that nobody wrote down, as versions up to 0.1.3 did it. */
const lacksWords = (lines                 , worded                   , place       )          => at(lines, 'asked', place).some(({ print }) => !worded.some((one) => one.desk === place.desk && one.print === print));
/** When this computer asked anything under this number for the first time, or null when it never did. */
const askedAtAll = (lines                 , place       )                => at(lines, 'asked', place)[0]?.at ?? null;
/** Whether the question was asked from here by this very thread, or by a session without one when nobody has a thread. */
const isAskerOf = (lines                 , place       , mine                       )          => { const line = at(lines, 'asked', place).at(-1); return line !== undefined && line.thread?.id === mine?.id; };
/** Words to the coordinator answer no question. A line that says that they were found good stands under a number that no question has, so version 0.1.3 reads it too. */
const WORDS = { signed: 'say', item: '0' }         ;
const isWords = (item        ) => item === WORDS.signed;
const wordsAs = (mark        ) => ({ item: WORDS.item, mark: `${WORDS.item}/${mark.slice(1)}` });
/** This answer, or these words, as they were first found good here. `item`: as it was signed. */
const foundGood = (lines                 , { desk, item }       , answer        ) => at(lines, 'good', { desk, item: isWords(item) ? WORDS.item : item }).find((line) => line.answer === answer) ?? null;
/** When the answer was given that was found good here last before this one. */
const givenBefore = (lines                 , place       , given        )                => at(lines, 'good', place).filter((line) => line.given < given).at(-1)?.given ?? null;
/** Whether another answer to the same question was found good here that was given later. Then a desk hands out one that no longer holds. */
const isOvertaken = (lines                 , place       , given        )          => at(lines, 'good', place).some((line) => line.given > given);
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
return { RUNS_MOST, holderOf, askedAs, askedFirst, askedSince, sumOfWords, wereAskedUnder, lacksWords, askedAtAll, isAskerOf, isWords, wordsAs, foundGood, givenBefore, isOvertaken, cameBefore, threadsOf, isWithoutThread, isWrittenDown, signedIn, broughtHere, wasPrinted, usedLast, usedFor };
})();
partsOfThisVersion['src/asking/forms/keys.ts'] = await (async () => {
const { closed: closed, either: either, moment: moment, only: only, orNull: orNull, text: text, list: list } = partsOfThisVersion['src/shared/domain/closed.ts'];
/** `keys.jsonl` on every computer that acts by an answer: whose key counts there. The carrier adds what the desk tells, and the command `front-desk` what somebody types there. */
const FORM = 1;
const KEYS = 'keys.jsonl';
/** What stands in `vouched` and in `ended` is for the checker, which has a word for each fault in it. */
const said               = (one, at = '') => typeof one === 'object' && one !== null && !Array.isArray(one) ? null : { at, why: 'kind' };
const name = text(120);
const OWN = { id: text(2000), public: text(4000), site: text(300), pages: list(text(2000), 20, 1), from: text(40), until: orNull(text(40)) };
const [FIRST, VOUCHED] = [closed(OWN), closed({ ...OWN, vouched: said })];
const ENTRY               = (one, at) => (typeof one === 'object' && one !== null && Object.hasOwn(one, 'vouched') ? VOUCHED : FIRST)(one, at);
const KEY = { form: only(FORM), at: moment, person: name, entry: ENTRY };
const LINE = either('kind', { came: closed({ kind: only('came'), ...KEY }), compared: closed({ kind: only('compared'), ...KEY }), ended: closed({ kind: only('ended'), form: only(FORM), at: moment, key: text(2000), ended: said }) });
const writeLine = (line         ) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may be the end of a key, so nobody may pass it over. */
function readLine(line        )                 {
  let one         ;
  try { one = JSON.parse(line); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(one) !== null) return null;
  const { form: _, ...rest } = one                              ;
  return rest;
}
return { FORM, KEYS, ENTRY, writeLine, readLine };
})();
partsOfThisVersion['src/asking/acts/keys.ts'] = await (async () => {
const { everCounted: everCounted, heldAs: heldAs, learned: learned, ownKeysFrom: ownKeysFrom, shownBy: shownBy } = partsOfThisVersion['src/asking/domain/keys.ts'];
const { ENTRY: ENTRY, readLine: readLine, writeLine: writeLine } = partsOfThisVersion['src/asking/forms/keys.ts'];
/** Why a computer cannot tell whose signature something is. A line that nobody can read may have been the end of a key. */
async function linesOf(journal         )                                       {
  const lines = await journal.lines();
  if (lines === 'could not ask') return lines;
  const read = lines === 'nothing there' ? [] : lines.map(readLine);
  const known = read.filter((one) => one !== null);
  return known.length === read.length ? known : 'damaged';
}
/** The keys that count on this computer. */
async function ownKeys(journal         , pages                   )                            {
  const lines = await linesOf(journal);
  return typeof lines === 'string' ? lines : ownKeysFrom(lines, pages);
}
/** Those that count or ever did, for a program that checks by itself. Null when nobody can read the list: an empty one would say that no key ever counted. */
async function givenKeys(journal         , pages                   )                                      {
  const lines = await linesOf(journal);
  return typeof lines === 'string' ? null : everCounted(lines, pages);
}
/** Lets a first key in, by the digits that the person reads from their own screen. `brought` is a key from elsewhere; else it is one of those that wait here. */
async function trust(journal         , { person, digits, brought, pages, now }                                                                                                  )                                                                                                               {
  const keys = await ownKeys(journal, pages);
  if (typeof keys === 'string') return keys;
  const entry = shownBy(keys, person, digits, brought ? [brought] : keys.waits.filter((one) => one.person === person).map((one) => one.entry));
  if (!entry) {
    const held = heldAs(keys, digits);
    return held?.person !== person ? 'no such key' : held.isEnded ? 'has ended' : held.counts ? 'counts already' : 'no such key';
  }
  if (!entry.pages.every((page) => pages.includes(page))) return 'other page';
  return await journal.add(writeLine({ kind: 'compared', at: now, person, entry })) === 'written' ? 'compared' : 'not written';
}
/**
 * Ends a key on this computer for good, the last one of a person too, by the words with which they said so. It only ever takes trust away, so nobody
 * has to sign it. Without the words it says whose key that is and ends nothing. What the desk says of the key later changes nothing here.
 */
async function distrust(journal         , { digits, words, on, pages, now }                                                                                             )                                                               {
  const keys = await ownKeys(journal, pages);
  if (typeof keys === 'string') return keys;
  const one = heldAs(keys, digits);
  if (!one) return 'no such key';
  const { key, isEnded, ...whose } = one;
  if (isEnded) return { is: 'was ended', ...whose };
  if (words === null) return { is: 'shown', ...whose };
  return await journal.add(writeLine({ kind: 'ended', at: now, key, ended: { words, at: now, on } })) === 'written' ? { is: 'ended', ...whose } : 'not written';
}
/** Whether what the desk tells of a key has the form of one. Who ended it is for the checker. */
function isTold({ entry }                                              )          {
  const { ended, ...whole } = entry;
  return ENTRY(whole) === null && (ended === undefined || (typeof ended === 'object' && ended !== null && typeof (ended                    ).at === 'string'));
}
/** Takes in what the desk tells of the keys: new ones, and the ends of old ones. Whoever carries letters does this before the first letter. */
async function learn(journal         , told                                                                         , { pages, now }                                           )                                            {
  const keys = await ownKeys(journal, pages);
  if (typeof keys === 'string') return keys;
  const lines = learned(keys, told.filter(isTold)                              , pages, now);
  for (const line of lines) if (await journal.add(writeLine(line)) !== 'written') return 'not written';
  return lines.length ? ownKeys(journal, pages) : keys;
}
return { ownKeys, givenKeys, trust, distrust, learn };
})();
partsOfThisVersion['src/asking/domain/not-theirs.ts'] = await (async () => {
const { earliest: earliest } = partsOfThisVersion['src/shared/domain/moment.ts'];
/**
 * What became of an answer, or of words to the coordinator, that this computer did not take for the word of a person: by its mark and the sum of what was signed, never by a word of it.
 * `doubted`: it was not taken, for this reason. `good`: this computer has found it good since. `settled`: somebody found out what it was, and says so.
 */
/** `since`: when it was first not taken, whatever the reason was then. */
/** This computer remembers no such question, so the letter goes into no thread, whatever its signature is worth. */
const NOT_ASKED = 'no-asker';
function stands(lines                 )                    {
  const all = new Map                ();
  for (const line of lines) {
    const { at, desk, mark, signed, kind } = line;
    const name = JSON.stringify([desk, mark, signed]);
    const before = all.get(name);
    if (kind === 'doubted') all.set(name, { desk, mark, signed, why: line.why, since: before?.now === 'doubted' ? before.since : at, now: kind });
    else if (before) all.set(name, { ...before, now: kind });
  }
  return [...all.values()];
}
/** Only a genuine signature gets as far as a doubt about its page. */
const OF_THE_PAGE                    = ['cannot-check', 'page-differs'];
/** When this computer first wrote down that a key which counts had signed this, whether it took it or not and whatever its mark was, or null when it never did. Any other line proves nothing: a desk can send the text ahead under a worthless signature. */
function firstSeen(memory                       , lines                 , signed        )                {
  const all = [...memory.filter((line) => line.kind === 'good' && line.answer === signed), ...lines.filter((line) => line.signed === signed && line.kind === 'doubted' && OF_THE_PAGE.includes(line.why))];
  return all.length === 0 ? null : all.map(({ at }) => at).reduce(earliest);
}
/** What nobody has found good or settled, the oldest first. */
const notTaken = (lines                 , desk        )                      => stands(lines).filter((one) => one.desk === desk && one.now === 'doubted').toSorted((one, other) => one.since < other.since ? -1 : one.since > other.since ? 1 : 0);
/** The line to write down for what this computer makes of an answer now, or null when nothing is new. What was settled comes back only for another reason. One that is over at the desk asks for no act, so it begins no doubt. */
function nextLine(lines                 , its     , { why, ended, isEarlier }                                             , now        )              {
  const before = stands(lines).find((one) => one.desk === its.desk && one.mark === its.mark && one.signed === its.signed);
  const { desk, mark, signed } = its;
  const line = { at: now, desk, mark, signed };
  /** Whatever a later answer that is good here has overtaken was signed as well, and so was one to the words that stood here before a change. */
  if (why === null || (why === 'overtaken' && ended !== null) || (why === 'not-as-asked' && isEarlier)) return before?.now === 'doubted' ? { ...line, kind: 'good' } : null;
  if (ended !== null) return null;
  return before && before.why === why && before.now !== 'good' ? null : { ...line, kind: 'doubted', why };
}
return { NOT_ASKED, firstSeen, notTaken, nextLine };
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
partsOfThisVersion['src/asking/forms/not-theirs.ts'] = await (async () => {
const { closed: closed, either: either, moment: moment, only: only, spelled: spelled, sum: sum, text: text } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { MARK: MARK } = partsOfThisVersion['src/asking/forms/asked.ts'];
/** `not-theirs.jsonl` beside `asked.jsonl`: which answers this computer did not take for the word of a person, and what became of that. It holds no word of a question or an answer. */
const FORM = 1;
const NOT_THEIRS = 'not-theirs.jsonl';
/** So long may be what somebody says of one that they settle. */
const WHY_MOST = 500;
const ITS = { form: only(FORM), at: moment, desk: text(120), mark: spelled(MARK), signed: sum };
const LINE = either('kind', {
  doubted: closed({ kind: only('doubted'), ...ITS, why: spelled(/^[a-z][a-z-]{0,59}$/) }),
  good: closed({ kind: only('good'), ...ITS }),
  settled: closed({ kind: only('settled'), ...ITS, words: text(WHY_MOST) }),
});
const writeLine = (line      ) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may be a doubt, so nobody passes it over. */
function readLine(written        )              {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...line } = said                           ;
  return line;
}
return { FORM, NOT_THEIRS, WHY_MOST, writeLine, readLine };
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
partsOfThisVersion['src/asking/forms/worded.ts'] = await (async () => {
const { closed: closed, moment: moment, only: only, spelled: spelled, sum: sum, text: text } = partsOfThisVersion['src/shared/domain/closed.ts'];
const { PRINT: PRINT } = partsOfThisVersion['src/asking/forms/asked.ts'];
/** `worded.jsonl` beside `asked.jsonl`: in which words each question went out, by their sum, and since when. It is a file of its own, for a version up to 0.1.3 reads `asked.jsonl` too, and would call no answer signed with a line there that it does not know. */
const FORM = 1;
const WORDED = 'worded.jsonl';
const LINE = closed({ form: only(FORM), at: moment, desk: text(120), print: spelled(PRINT), shown: sum });
const writeWorded = (line        ) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may say that these words were asked long ago, so nobody passes it over. */
function readWorded(written        )                {
  let said         ;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...line } = said                             ;
  return line;
}
return { FORM, WORDED, writeWorded, readWorded };
})();
partsOfThisVersion['src/asking/acts/remember.ts'] = await (async () => {
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { askedFirst: askedFirst, holderOf: holderOf, sumOfWords: sumOfWords, usedFor: usedFor } = partsOfThisVersion['src/asking/domain/asked.ts'];
const { readLine: readLine, writeLine: writeLine } = partsOfThisVersion['src/asking/forms/asked.ts'];
const { readInto: readInto, writeInto: writeInto } = partsOfThisVersion['src/asking/forms/brought.ts'];
const { readWorded: readWorded, writeWorded: writeWorded } = partsOfThisVersion['src/asking/forms/worded.ts'];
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
const noteThread = async (journal         , line      )                                        => await journal.add(writeInto(line)) === 'written' ? 'written' : 'not remembered';
/** Since when it asks which words, or why it cannot tell. */
const wordedIn = (journal         ) => allIn(journal, readWorded);
/** Writes down in which words this question stands, once. One that a version before asked here has its hour from there. */
async function noteWords(journal         , lines                 , question                                                  , now        )                                        {
  const all = await wordedIn(journal);
  if (typeof all === 'string') return 'not remembered';
  const { desk, print, shown } = question;
  if (all.some((one) => one.desk === desk && one.print === print)) return 'written';
  return await journal.add(writeWorded({ at: askedFirst(lines, question, print) ?? now, desk, print, shown: sumOfWords(shown) })) === 'written' ? 'written' : 'not remembered';
}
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
return { allIn, remembered, threadsIn, noteThread, wordedIn, noteWords, note, take, useUp };
})();
partsOfThisVersion['src/asking/acts/not-theirs.ts'] = await (async () => {
const { NOT_ASKED: NOT_ASKED, nextLine: nextLine, notTaken: notTaken } = partsOfThisVersion['src/asking/domain/not-theirs.ts'];
const { readLine: readLine, writeLine: writeLine } = partsOfThisVersion['src/asking/forms/not-theirs.ts'];
const { allIn: allIn } = partsOfThisVersion['src/asking/acts/remember.ts'];
/** Every line of it, or why nobody can tell. */
const linesOf = (journal         ) => allIn(journal, readLine);
/**
 * Writes down which of these this computer does not take for the word of a person, and which it does now. It writes only what is new. `desk`: as `computer.json` names it; without one no answer counts here, and that is
 * told of the whole computer. `isAskedHere`: false leaves alone what stands there because nobody here asked it.
 */
async function keepsDoubted(journal         , { desk, now }                                      , all                    , isAskedHere         )                                        {
  if (desk === null) return 'written';
  const lines = await linesOf(journal);
  if (typeof lines === 'string') return 'not remembered';
  const unasked = isAskedHere ? [] : notTaken(lines, desk).filter(({ why }) => why === NOT_ASKED);
  for (const { mark, sum, why, ended, isEarlier } of all) {
    if (unasked.some((one) => one.mark === mark && one.signed === sum)) continue;
    const line = nextLine(lines, { desk, mark, signed: sum }, { why, ended, isEarlier }, now);
    if (line !== null && await journal.add(writeLine(line)) !== 'written') return 'not remembered';
  }
  return 'written';
}
/** What this computer still does not take, or why nobody can tell. */
async function doubted(journal         , desk               )                                                             {
  const lines = await linesOf(journal);
  return typeof lines === 'string' ? lines : desk === null ? [] : notTaken(lines, desk);
}
/** Takes whatever has this mark off that list, with what somebody found out about it. 'nothing there': no such mark stands on it. */
async function settle(journal         , { desk, mark, words, now }                                                                   )                                                          {
  const all = await doubted(journal, desk);
  if (typeof all === 'string') return 'not remembered';
  const its = all.filter((one) => one.mark === mark);
  for (const one of its) {
    const line       = { kind: 'settled', at: now, desk: one.desk, mark, signed: one.signed, words };
    if (await journal.add(writeLine(line)) !== 'written') return 'not remembered';
  }
  return its.length > 0 ? 'settled' : 'nothing there';
}
return { linesOf, keepsDoubted, doubted, settle };
})();
partsOfThisVersion['src/asking/acts/own.ts'] = await (async () => {
const { foundGood: foundGood, wordsAs: wordsAs } = partsOfThisVersion['src/asking/domain/asked.ts'];
const { ownKeys: ownKeys } = partsOfThisVersion['src/asking/acts/keys.ts'];
const { linesOf: linesOf } = partsOfThisVersion['src/asking/acts/not-theirs.ts'];
const { note: note, remembered: remembered, wordedIn: wordedIn } = partsOfThisVersion['src/asking/acts/remember.ts'];
/** All by which this computer judges an answer, from its own files alone. */
async function ownOf({ keys, asked, worded, notTheirs }                                                            , { pages, desk, area, coordinator }                                                      , now        , doubt              )               {
  const [list, memory, words, before] = await Promise.all([ownKeys(keys, pages), remembered(asked), wordedIn(worded), linesOf(notTheirs)]);
  return { keys: list, memory, worded: words, notTheirs: before, pages, desk, area, coordinator, now, doubt };
}
/** The same of words to the coordinator. */
async function keepsWords(journal         , own     , words        )                {
  if (own.desk !== null) await keepsGood(journal, own, { desk: own.desk, item: words.proof.text.item }, [words], wordsAs(words.mark));
}
/** Whatever is good now is written down: a desk cannot hand out an older one later, and it stays good when the key ends. */
async function keepsGood(journal         , { memory, now }     , question                                , all                   , as                                        = null)                {
  if (typeof memory === 'string') return;
  for (const { why, sum, strength, page, mark, proof: { text } } of all) {
    if (why !== null || strength === null || page === null || foundGood(memory, question, sum) !== null) continue;
    await note({ journal }, { kind: 'good', at: now, desk: question.desk, item: question.item, mark, ...as, answer: sum, given: text.at, strength, page });
  }
}
return { ownOf, keepsWords, keepsGood };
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
/** What this title says before the ending of those that stay for good, or null when it has none. */
const projectOf = (title        , lasting               )                => lasting !== null && title.length > lasting.length && title.endsWith(lasting) ? title.slice(0, -lasting.length) : null;
/**
 * Whether what this turn asks belongs on the page: a lead asks, and neither did the owner start the talk here, nor write to it on
 * the page, where they read how the turn ends.
 */
const isForThePage = ({ title, isOwn, said, around }      , lasting               ) =>
  projectOf(title, lasting) !== null && isOwn && !said.some((one) => isTyped(one) || FROM_THE_PAGE.test(one.text)) && !around.some(isTyped);
return { TALK, opening, isFromThePage, asksSomething, isTyped, projectOf, isForThePage };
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
const { earliest: earliest, latest: latest, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { askedAs: askedAs, askedSince: askedSince } = partsOfThisVersion['src/asking/domain/asked.ts'];
/** A question that nobody has decided, as the desk lists it. */
/** An answer can be taken back, and then its question waits again. */
const LOOKS_AGAIN = 10 * MINUTE;
/** From when to when the pages were other ones while a question was open. `leaves`: the addresses of those that were changed, which a phone may still have. */
/** A question that this computer asked, as it was worded last: since when these words are asked here, since when under this number, and from which thread. */
/** Every question that went out from here to this desk. */
function allOut(lines                 , worded                   , desk        )                 {
  const all = new Map             ();
  for (const line of lines) {
    if (line.kind !== 'asked' || line.desk !== desk) continue;
    const { item, print, at, thread } = line;
    all.set(item, { item, print, at: askedSince(lines, worded, { desk, item }, print) ?? at, reads: at, thread });
  }
  return [...all.values()];
}
/** Whether a question out of the list of the desk reads as this computer asked it last, or null when it did not ask it. The list does not name the kind, and there are few. */
function isAsAsked(lines                 , { item, asks, for: whom, project, since, shown }                                                                                , { desk, area }                            )                 {
  const its = { desk: String(desk), item: String(item) };
  const print = askedAs(lines, its);
  return print === null ? null : area !== null && KINDS.some((kind) => isWhole({ ...its, area, project, kind, print, since, asks, for: whom, shown }));
}
/**
 * Why no answer can count any more to a question that was asked at this moment and still waits, or null when one can. It says so only once an answer would count again to a question that is asked now:
 * before that nobody would gain by asking anew.
 */
function inVain(asked        , { pages, doubt, now }                                      )              {
  if (pages.some((page) => doubt(page, { moments: [now], asked: null, isBetween: true }) !== null)) return null;
  const all = pages.flatMap((page) => { const one = doubt(page, { moments: [now], asked, isBetween: true }); return one?.since && one.until ? [{ ...one, since: one.since, until: one.until }] : []; });
  /** On an address that was right all the time an answer counts. */
  return all.length === 0 || all.length < pages.length ? null : { since: all.map(({ since }) => since).reduce(earliest), until: all.map(({ until }) => until).reduce(latest), leaves: all.flatMap(({ leaves }) => leaves ?? []) };
}
return { LOOKS_AGAIN, allOut, isAsAsked, inVain };
})();
partsOfThisVersion['src/asking/acts/old-words.ts'] = await (async () => {
const { allOut: allOut, isAsAsked: isAsAsked, LOOKS_AGAIN: LOOKS_AGAIN } = partsOfThisVersion['src/asking/domain/in-vain.ts'];
const { noteWords: noteWords } = partsOfThisVersion['src/asking/acts/remember.ts'];
/** Which questions had no words here when a carrier asked the desk last, and when that was. */
const nothingAsked = ()           => ({ asked: null });
/**
 * Writes down in which words a question of a version before stands, while the desk still shows them as they were asked: that version kept only the print. Without them a changed desk could
 * have the same words asked once more, and they would count as asked for the first time then. `passed`: how long this computer has been running.
 */
async function keepsOldWords(journal         , { own, passed, open }                                                                       , heard          )                                        {
  const { memory, worded, desk, now } = own;
  if (typeof memory === 'string' || typeof worded === 'string' || desk === null) return 'written';
  const known = new Set(worded.flatMap((one) => one.desk === desk ? [one.print] : []));
  const without = allOut(memory, worded, desk).filter(({ print }) => !known.has(print));
  const [prints, kept] = [() => without.flatMap(({ print }) => kept.has(print) ? [] : [print]).join('\n'), new Set        ()];
  const left = prints();
  if (without.length === 0 || (heard.asked?.left === left && passed - heard.asked.at < LOOKS_AGAIN)) return 'written';
  const waiting = await open();
  if (waiting === null) return 'written';
  for (const { item, print } of without) {
    const its = waiting.find((one) => String(one.item) === item);
    if (!its || isAsAsked(memory, its, own) !== true) continue;
    if (await noteWords(journal, memory, { desk, item, print, shown: its.shown }, now) !== 'written') return 'not remembered';
    kept.add(print);
  }
  heard.asked = { left: prints(), at: passed };
  return 'written';
}
return { nothingAsked, keepsOldWords };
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
partsOfThisVersion['src/asking/domain/leaving.ts'] = await (async () => {
const { sentText: sentText } = partsOfThisVersion['src/shared/both/signed.js'];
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
const { isWhole: isWhole, needsFinger: needsFinger } = partsOfThisVersion['src/questions/offers.ts'];
const { canonical: canonical } = partsOfThisVersion['src/shared/both/signed.js'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { askedAs: askedAs, askedAtAll: askedAtAll, askedFirst: askedFirst, askedSince: askedSince, cameBefore: cameBefore, foundGood: foundGood, isOvertaken: isOvertaken, isWords: isWords } = partsOfThisVersion['src/asking/domain/asked.ts'];
const { firstSeen: firstSeen } = partsOfThisVersion['src/asking/domain/not-theirs.ts'];
const { hasKeyOf: hasKeyOf, hourOf: hourOf, signedBy: signedBy } = partsOfThisVersion['src/asking/domain/keys.ts'];
const { sumAgreed: sumAgreed } = partsOfThisVersion['src/asking/domain/leaving.ts'];
/** What this computer makes of an answer. All that counts of it stands in the text that was signed. `why`: why it is not to be taken for the word of the person, or null when it is. */
/** `until` is null while it lasts, `again` too, and `since` when nobody ever saw the page right. `silent`: only a file of the page stayed away. `leaves`: the address of a page that was changed and is right again, which a phone may still have. */
/** `not-judged`: this computer does not take the signature as good for this kind of question, or never got as far, so it says nothing of the page. `not-asked-here`: it asked no such question, or does not hear the words to the
 * coordinator. A page that was another one later would make it doubt an answer that it never saw before, and the computer that asked knows better. */
const NOT_JUDGED         = { why: 'not-judged', since: null, until: null };
const NOT_ASKED_HERE         = { why: 'not-asked-here', since: null, until: null };
/**
 * Why a good signature says nothing about what somebody asked for, and whether it is good for this kind of question all the same. It is not where nobody has held it against the question,
 * for then nobody has seen either whether a finger was needed.
 */
const ODD = { 'no-desk': false, 'no-area': false, 'other-question': false, 'not-as-asked': true, overtaken: true, 'came-before': true, 'finger-needed': false }         ;
/** All by which a computer judges: nothing of it comes from the desk. A word stands where the computer cannot tell. */
/** `under`: who signed is known, and only the page is in doubt. */
const no = (word        ) => ({ ok: false         , word });
/**
 * Whether a key that counts here signed this, on a page of ours that nobody doubts. What was found good here once stays good when its key ends later.
 * A changed page writes the hour in the text as it likes, also one still to come. So it is held against the moment when this computer first saw what was signed, never against that of a later look, and until it was found good against the one when the question was asked.
 */
function vouched(proof       , { keys, memory, worded, notTheirs, pages, desk: own, doubt, now }     , sum = sumOfText(proof))            {
  if (typeof memory === 'string') return no('no-memory');
  const { desk, item, at, print } = proof.text;
  /** Words name no desk of ours in what is signed. */
  const before = foundGood(memory, { desk: isWords(item) ? String(own) : desk, item }, sum);
  if (before === null && typeof keys === 'string') return no(keys === 'damaged' ? 'damaged-list' : 'closed-list');
  if (before === null && typeof worded === 'string') return no('no-worded');
  if (pages.length === 0) return no('no-pages');
  if (typeof keys !== 'string' && before === null && !hasKeyOf(keys)) return no('no-keys');
  const said = before ? { ok: true         , strength: before.strength, page: before.page } : typeof keys === 'string' ? no('closed-list') : signedBy(keys, proof, now);
  if (!said.ok) return said;
  /** An address that was given up is compared no more, and what this computer had found good there stays so. */
  const isGivenUp = !pages.includes(said.page);
  if (isGivenUp && before === null) return no('wrong-page');
  const seen = firstSeen(memory, typeof notTheirs === 'string' ? [] : notTheirs, sum) ?? now;
  const asked = before === null && typeof worded !== 'string' ? askedSince(memory, worded, { desk, item }, print) ?? askedAtAll(memory, { desk, item }) : null;
  const doubted = doubt(said.page, { moments: [at.replace('Z', '.000Z'), seen], asked, isBetween: before === null });
  return doubted === null || (isGivenUp && doubted.why === 'cannot-check') ? said : { ...no(doubted.why), doubt: doubted, under: { strength: said.strength, page: said.page } };
}
/** Empty for something that nobody can have signed. */
function sumOfText({ text }       )         {
  try { return sumOf(canonical(text)); } catch (error) { if (error instanceof RangeError) return ''; throw error; }
}
/** The meaning of what was signed, or null when it fits no answer to this question. */
function meaning({ kind, shown: { options, agree, files } }       , { pick, agreed }               )                                                   {
  if (agreed !== null && !(kind === 'consent' && pick === 1)) return null;
  if (pick === null) return { means: 'words', choice: null, pick };
  if (kind === 'decision') { const one = options[pick - 1]; return one ? { means: 'picks', choice: one.choice, pick } : null; }
  if (kind === 'steps') return pick === 1 ? { means: 'done', choice: null, pick } : null;
  if (pick === 2) return { means: 'declines', choice: null, pick };
  return pick === 1 && agree !== null && agreed === sumAgreed(agree, files) ? { means: 'agrees', choice: null, pick } : null;
}
/** Why the signature under it says nothing about the question that somebody asked about, or null. */
function oddIn(question       , { text }       , item        , { memory, desk, area }                                                                       , needs         )             {
  if (desk === null) return 'no-desk';
  if (area === null) return 'no-area';
  const fits = isWhole(question) && question.item === String(item) && text.item === question.item && text.desk === question.desk && text.desk === desk && text.area === question.area && text.area === area && text.kind === question.kind && text.print === question.print;
  if (!fits || meaning(question, text) === null) return 'other-question';
  const asked = askedAs(memory, question);
  if (asked !== null && asked !== question.print) return 'not-as-asked';
  if (isOvertaken(memory, question, text.at)) return 'overtaken';
  return needs ? 'finger-needed' : null;
}
/** `odd`: why the signature, a finger or an open session, says nothing about what somebody asked for. `read`: what was signed means this. */
function judgedBy({ mark, proof: given, ended, use, replies, went_back: back }        , own     , { since = null, isOurs, odd, read, lacks = () => false }                                                                                                                                                                                                                                                                                                                                                                                                                                )         {
  const proof = given                    ;
  const [sum, { text }] = [sumOfText(proof), proof];
  const said = vouched(proof, own, sum);
  const signed = said.ok ? said : said.under ?? null;
  const other = signed && odd(proof, signed.strength);
  const why = other ?? (said.ok ? null : said.word);
  const meant = signed && other === null ? read(text) : null;
  const means = why === null ? meant : null;
  const isGoodForIt = signed !== null && !lacks(signed.strength, text) && (other === null || ODD[other]);
  const doubt = said.ok ? null : said.doubt ?? null;
  const isEarlier = said.ok && other === 'not-as-asked' && askedFirst(linesIn(own), text, text.print) !== null;
  return {
    mark, person: String(text['person']), at: String(text['at']), words: why === null ? text.words : null, files: why === null ? text.files : [],
    why, isEarlier, hour: why === null && typeof own.keys !== 'string' ? hourOf(own.keys, text, since) : null, strength: said.ok ? said.strength : null, page: said.ok ? said.page : null, doubt: other === null ? doubt : null, ofPage: !isOurs ? NOT_ASKED_HERE : isGoodForIt ? doubt && { why: doubt.why, since: doubt.since, until: doubt.until } : NOT_JUDGED, means: means?.means ?? null, choice: means?.choice ?? null, pick: means?.pick ?? null, inDoubt: why === null || meant === null ? null : { ...meant, words: text.words, files: text.files }, proof, sum, ended, use, replies, wentBack: back ?? null,
  };
}
const linesIn = ({ memory }     ) => typeof memory === 'string' ? [] : memory;
/** Checks an answer to the question `item`. Nothing that the desk says beside the signed text is believed. */
function judged(answer        , item        , own     )         {
  const lacks = (strength                    , { pick }               ) => strength !== 'finger' && needsFinger(answer.question) && pick !== null;
  return judgedBy(answer, own, {
    since: answer.question.since, lacks, isOurs: typeof own.memory === 'string' || askedAs(own.memory, { desk: own.desk ?? answer.question.desk, item: String(item) }) !== null,
    read: (text) => meaning(answer.question, text),
    odd: (proof, strength) => oddIn(answer.question, proof, item, { memory: linesIn(own), desk: own.desk, area: own.area }, lacks(strength, proof.text)),
  });
}
/**
 * Checks a consent of another area. Its question stays there, so what was signed is held against what is about to go out from here: `agreed`
 * is the sum of that. The checker lets nobody agree without a finger. One of the own area never comes this way, for its question is known here and has to be looked at.
 */
const judgedFromAfar = (answer                                , { item, agreed }                                  , own     )         => judgedBy({ ...answer, ended: null, use: null, replies: [] }, own, {
  isOurs: false,
  read: () => ({ means: 'agrees', choice: null, pick: 1 }),
  odd({ text }) {
    if (own.desk === null) return 'no-desk';
    if (own.area === null) return 'no-area';
    if (text.item !== item || text.desk !== own.desk || text.area === null || text.area === own.area || text.kind !== 'consent' || text.pick !== 1 || text.agreed !== agreed) return 'other-question';
    return isOvertaken(linesIn(own), text, text.at) ? 'overtaken' : null;
  },
});
/** Checks words to the coordinator. They belong to no question, so they choose nothing and agree to nothing, whatever signed them. A desk may hand out the same ones once more under another mark: those say nothing new. */
const judgedWords = (words                                , own     )         => judgedBy({ ...words, ended: null, use: null, replies: [] }, own, {
  isOurs: own.coordinator !== null,
  read: () => ({ means: 'words', choice: null, pick: null }),
  odd(proof) {
    const { text } = proof;
    if (own.desk === null) return 'no-desk';
    if (text.kind !== 'say' || text.item !== 'say' || text.pick !== null || text.agreed !== null) return 'other-question';
    return cameBefore(linesIn(own), { desk: own.desk, mark: words.mark }, sumOfText(proof)) ? 'came-before' : null;
  },
});
/** What this computer says of an answer to another program: why it does not take it for the word of the person now, or how it was signed. `doubt`: null only for a signature that is good for this kind of question, on a page that nobody doubts. */
const hereOf = ({ why, doubt, ofPage, strength, page, hour }        )       => ({ why, since: doubt?.since ?? null, until: doubt?.until ?? null, strength: why === null ? strength : null, page: why === null ? page : null, hour, doubt: ofPage });
/** Whether somebody may act by it. A decision in words is an answer; words to a consent or to steps are none. */
const isYes = (question       , { why, means, wentBack }        )          => why === null && wentBack === null && means !== null && means !== 'declines' && (means !== 'words' || (question.kind === 'decision'));
return { ODD, vouched, judged, judgedFromAfar, judgedWords, hereOf, isYes };
})();
partsOfThisVersion['src/asking/acts/bring.ts'] = await (async () => {
const { closedBy: closedBy, needsFinger: needsFinger } = partsOfThisVersion['src/questions/offers.ts'];
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { NOWHERE: NOWHERE } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { askedAs: askedAs, broughtHere: broughtHere, givenBefore: givenBefore, isWithoutThread: isWithoutThread, isWrittenDown: isWrittenDown, signedIn: signedIn, threadsOf: threadsOf } = partsOfThisVersion['src/asking/domain/asked.ts'];
const { judged: judged, judgedWords: judgedWords } = partsOfThisVersion['src/asking/domain/judged.ts'];
const { leadOf: leadOf, placeOf: placeOf } = partsOfThisVersion['src/asking/domain/letters.ts'];
const { NOT_ASKED: NOT_ASKED } = partsOfThisVersion['src/asking/domain/not-theirs.ts'];
const { opening: opening } = partsOfThisVersion['src/asking/domain/turn.ts'];
const { keepsDoubted: keepsDoubted } = partsOfThisVersion['src/asking/acts/not-theirs.ts'];
const { keepsGood: keepsGood, keepsWords: keepsWords } = partsOfThisVersion['src/asking/acts/own.ts'];
const { note: note, noteThread: noteThread, threadsIn: threadsIn } = partsOfThisVersion['src/asking/acts/remember.ts'];
/** What stands in a letter. `opening`: its first characters, by which it is found again. `isFinal`: what they were asked cannot be undone, or is a consent. `replaces`: when the answer was given whose place it takes. */
/**
 * What became of a letter. `later`: it is looked at again with the next round. `in-doubt`: it says that a doubt is over, and this computer has one. `another`: another program brings it. `no-asker`: this computer asked no such
 * question, so nothing of it goes into a thread. `closed-threads`: nobody can look into the threads. `not-taken`: the program that keeps them refused it. `other-lead`: words for another thread than the one that this
 * computer knows as the coordinator's. `no-memory`: nobody can write down here that it was brought.
 */
/**
 * Tells the desk that a program that waited has the answer, so that no carrier brings it once more. Whoever waited hears the answer whatever the desk says to this:
 * it can be read again at any time, and a letter that stays begun is let go like that of a carrier that was cut.
 */
async function heardBy(by        , { mark, why }                              , tells                   )                {
  const begun = await tells({ mark, became: 'begun', by, thread: null, doubt: why });
  if (begun.ok) await tells({ mark, became: 'ended', by, thread: null, doubt: null });
}
/** Nothing that was handed to the threads can still arrive after this time. */
const UNSURE = 2 * MINUTE;
/** What stands in a letter, by its kind. `answer`: what this computer makes of the one that came with it, or that it cites. */
function worded(letter                                   , answer               , its                                   , own                     )          {
  switch (letter.kind) {
    case 'words': return { ...its, kind: 'words', words: answer           };
    case 'back': return { ...its, kind: 'back', of: letter.of };
    case 'later': return { ...its, kind: 'later', until: letter.until };
    case 'closed': { const { why, quotes, cites } = letter; return { ...its, kind: 'closed', why, quotes, wentBack: letter.went_back ?? null, cites: cites && { item: cites.question.item, answer: answer           } }; }
    case 'clear': return { ...its, kind: 'clear', of: letter.of, question: letter.answer.question, answer: answer          , isFinal: needsFinger(letter.answer.question) };
    case 'answer': {
      const { question, proof } = letter.answer;
      return { ...its, kind: 'answer', question, answer: answer          , isFinal: needsFinger(question), replaces: typeof own.memory === 'string' ? null : givenBefore(own.memory, question, String(proof.text['at'])) };
    }
  }
}
/** Brings one letter into its thread, once. The desk hears of it before and after, so whoever goes on after a cut looks into the thread first. */
async function bring({ by, threads, asked, brought, notTheirs, own, lasting, coordinator, at, says, tells, letsGo }          , letter        )                {
  const { mark, way } = letter;
  if (letter.kind === 'news') return 'later';
  const isWords = letter.kind === 'words';
  if (isWords && (coordinator === null || letter.to.title !== coordinator)) return 'other-lead';
  const item = isWords ? mark : closedBy(mark) ?? mark.split('/')[0]          ;
  const { memory, desk } = own;
  if (typeof memory === 'string') return 'later';
  const answered = letter.kind === 'answer' || letter.kind === 'clear' ? letter.answer : null;
  const answer = isWords ? judgedWords(letter, own) : answered && judged(answered, Number(item), own);
  const isAskedHere = isWords || (desk !== null && askedAs(memory, { desk, item }) !== null);
  /** Whatever this computer does not take is written down before anything else can end the way of the letter. */
  const cited = letter.kind === 'closed' && letter.cites ? judged(letter.cites, Number(letter.cites.question.item), own) : null;
  const weighed = [answer, cited].filter((one) => one !== null).map((one) => isAskedHere ? one : { ...one, why: NOT_ASKED });
  if (weighed.length > 0 && await keepsDoubted(notTheirs, own, weighed, isAskedHere) !== 'written') return 'no-memory';
  if (!isAskedHere) return NOT_ASKED;
  if (way.state === 'begun' && way.by !== by) return 'another';
  if (letter.kind === 'clear' && way.state === 'waits' && answer?.doubt && (answer.doubt.again === null || answer.doubt.again > own.now)) return 'in-doubt';
  const into = await threadsIn(brought);
  if (typeof into === 'string') return 'no-memory';
  const tell = (became                            , thread                                     , doubt                = null) => tells({ mark, became, by, thread: thread && { id: thread.id, title: thread.title }, doubt });
  const ends = async (thread                              )                => (await tell('ended', thread)).ok ? 'brought' : 'later';
  /** A letter that repeats what somebody signed is written down here before it goes in. */
  const isNoted = desk !== null && answer !== null && (answer.why === null || answer.inDoubt !== null);
  /** Whether this text is the letter. A desk that lost its folder counts from the first mark again, so what went in here for something else that was signed is another letter with the same mark. */
  const isThis = (text        ) => { const signed = desk === null ? null : signedIn(memory, desk, sumOf(text)); return signed === null ? isNoted === false : signed === answer?.sum; };
  /** Whether it stands there, or in another thread into which it went from here: a new thread of the same title gets nothing that the one before it had. Words that came before under another mark stand there too, whatever the desk calls them now. */
  const stands = async (thread        ) => {
    const cameBefore = isWords && answer?.why === 'came-before';
    const isAnywhere = desk !== null && answer !== null && isWithoutThread(memory, into, { desk, mark }, answer.sum);
    const all = isAnywhere ? [null] : new Set([thread, ...desk === null || answer === null ? [] : threadsOf(into, { desk, mark }, answer.sum)]);
    const there = cameBefore ? [] : await Promise.all([...all].map((one) => threads.holds(one, opening(mark))));
    return there.includes('could not ask') ? 'could not ask' : cameBefore || there.flat().some(isThis);
  };
  const named = await threads.named(letter.to);
  if (named === 'could not ask') return 'closed-threads';
  const place = isWords ? leadOf(letter.to.title, named) : placeOf(letter.to, named, lasting);
  const begun = way.state === 'begun' ? way.thread : null;
  if (begun) {
    const there = await stands(begun.id);
    if (there === 'could not ask') return 'closed-threads';
    if (there) return ends(begun);
    if (Math.abs(between(way.at, at)) < UNSURE) return 'later';
  }
  if (place === null) { await tell(NOWHERE, null); return 'nowhere'; }
  if (place.asks) return 'later';
  if (begun && begun.id !== place.id) { await letsGo(mark); return 'later'; }
  if (answer && answered) await keepsGood(asked, own, answered.question, [answer]);
  if (answer && isWords) await keepsWords(asked, own, answer);
  if (!begun) {
    const said = await tell('begun', place, letter.kind === 'answer' || isWords ? answer?.why ?? null : null);
    if (!said.ok) return said.not.is === 'refused' ? 'another' : 'later';
    /** A desk that forgot gives a letter out once more. */
    const there = await stands(place.id);
    if (there === 'could not ask') return 'closed-threads';
    if (there) return ends(place);
  }
  /** Written down first, so that nobody can hand the same words in here twice, and nobody can call something else a letter of a person. */
  const text = says(worded(letter, answer ?? cited, { opening: opening(mark), item }, own));
  const sum = sumOf(text);
  if (isNoted) {
    const its = { at: own.now, desk, mark, signed: answer.sum, letter: sum };
    if (!broughtHere(memory).has(sum) && await note({ journal: asked }, { kind: 'brought', ...its }) !== 'written') return 'no-memory';
    if (!isWrittenDown(into, sum, place.id) && await noteThread(brought, { ...its, thread: place.id }) !== 'written') return 'no-memory';
  }
  const wrote = await threads.write(place.id, text);
  /** T3 may say no and have it all the same. */
  const kept = wrote === 'refused' ? await threads.holds(place.id, text) : [];
  if (wrote === 'written' || (kept !== 'could not ask' && kept.includes(text))) return ends(place);
  if (wrote === 'could not ask') return 'later';
  await letsGo(mark);
  return 'not-taken';
}
return { heardBy, UNSURE, bring };
})();
partsOfThisVersion['src/asking/acts/ask-anew.ts'] = await (async () => {
const { allOut: allOut, inVain: inVain, isAsAsked: isAsAsked, LOOKS_AGAIN: LOOKS_AGAIN } = partsOfThisVersion['src/asking/domain/in-vain.ts'];
const { placeOf: placeOf } = partsOfThisVersion['src/asking/domain/letters.ts'];
const { opening: opening } = partsOfThisVersion['src/asking/domain/turn.ts'];
const { UNSURE: UNSURE } = partsOfThisVersion['src/asking/acts/bring.ts'];
/** What a carrier knows of this since its start: what it has told, when it handed something in whose end nobody knows, and what it had left to tell when it asked the desk last, and when. */
const nothingTold = ()       => ({ told: new Set(), handed: new Map(), asked: null });
/** Tells every agent whose question was open while the page was another one that no answer to it counts any more, before somebody gives one. This computer knows that by itself, and the desk says only which of them still wait. */
async function tellsInVain({ threads, own, lasting, passed, open, says }         , heard      )                           {
  const { memory, worded, desk } = own;
  if (typeof memory === 'string' || typeof worded === 'string' || desk === null) return [];
  const left = allOut(memory, worded, desk).flatMap((one) => { const vain = inVain(one.at, own); const key = vain && `${one.item} ${one.print} ${vain.until}`; return vain && key && one.thread && !heard.told.has(key) ? [{ key, vain, one, thread: one.thread }] : []; });
  const keys = left.map(({ key }) => key).join('\n');
  if (left.length === 0 || (heard.asked?.left === keys && passed - heard.asked.at < LOOKS_AGAIN)) return [];
  const waiting = await open();
  if (waiting === null) return [];
  const went         = [];
  for (const { key, vain, one, thread } of left) {
    const its = waiting.find(({ item }) => String(item) === one.item);
    /** Of words that were in doubt themselves the second letter about them tells. */
    if (!its || (its.answered_back && its.answered_back.at >= vain.since)) continue;
    const became = await tells(key, one, its, vain, thread);
    if (became === 'brought') heard.told.add(key);
    went.push(became);
  }
  /** What only has to wait for its thread is tried with the next round, and by then somebody may have answered. */
  heard.asked = went.some((one) => one !== 'brought' && one !== 'nowhere') ? null : { left: left.filter(({ key }) => !heard.told.has(key)).map(({ key }) => key).join('\n'), at: passed };
  return went;
  async function tells(key        , { item, reads }     , its      , vain      , thread                               )                {
    const [begins, handed] = [opening(item), heard.handed.get(key)];
    if (handed !== undefined && passed - handed < UNSURE) return 'later';
    /** Words of the desk go into a thread only when this computer asked just these. */
    const [bare, whole] = [null, { shown: its.shown }].map((question) => says({ kind: 'in-vain', opening: begins, item, reads, question, vain }))                    ;
    const text = typeof memory !== 'string' && isAsAsked(memory, its, own) === true ? whole : bare;
    /** A carrier that began anew knows of nothing that it told before. */
    const there = await threads.holds(null, begins);
    if (there === 'could not ask') return 'closed-threads';
    if (there.includes(bare) || there.includes(whole)) return 'brought';
    const named = await threads.named(thread);
    if (named === 'could not ask') return 'closed-threads';
    const place = placeOf(thread, named, lasting);
    if (place === null) return 'nowhere';
    if (place.asks) return 'later';
    const wrote = await threads.write(place.id, text);
    if (wrote === 'written') return 'brought';
    heard.handed.set(key, passed);
    return wrote === 'refused' ? 'not-taken' : 'later';
  }
}
return { nothingTold, tellsInVain };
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

return { whereTo: partsOfThisVersion['src/asking/acts/where.ts'].whereTo, KEY_FILE: partsOfThisVersion['src/asking/acts/set-up.ts'].KEY_FILE, maySetUp: partsOfThisVersion['src/asking/acts/set-up.ts'].maySetUp, setUp: partsOfThisVersion['src/asking/acts/set-up.ts'].setUp, reach: partsOfThisVersion['src/asking/acts/reach.ts'].reach, callDesk: partsOfThisVersion['src/asking/acts/call.ts'].callDesk, heard: partsOfThisVersion['src/asking/acts/call.ts'].heard, keepsGood: partsOfThisVersion['src/asking/acts/own.ts'].keepsGood, keepsWords: partsOfThisVersion['src/asking/acts/own.ts'].keepsWords, ownOf: partsOfThisVersion['src/asking/acts/own.ts'].ownOf, doubted: partsOfThisVersion['src/asking/acts/not-theirs.ts'].doubted, keepsDoubted: partsOfThisVersion['src/asking/acts/not-theirs.ts'].keepsDoubted, settle: partsOfThisVersion['src/asking/acts/not-theirs.ts'].settle, note: partsOfThisVersion['src/asking/acts/remember.ts'].note, noteWords: partsOfThisVersion['src/asking/acts/remember.ts'].noteWords, remembered: partsOfThisVersion['src/asking/acts/remember.ts'].remembered, take: partsOfThisVersion['src/asking/acts/remember.ts'].take, threadsIn: partsOfThisVersion['src/asking/acts/remember.ts'].threadsIn, useUp: partsOfThisVersion['src/asking/acts/remember.ts'].useUp, wordedIn: partsOfThisVersion['src/asking/acts/remember.ts'].wordedIn, distrust: partsOfThisVersion['src/asking/acts/keys.ts'].distrust, givenKeys: partsOfThisVersion['src/asking/acts/keys.ts'].givenKeys, learn: partsOfThisVersion['src/asking/acts/keys.ts'].learn, ownKeys: partsOfThisVersion['src/asking/acts/keys.ts'].ownKeys, trust: partsOfThisVersion['src/asking/acts/keys.ts'].trust, wordingOf: partsOfThisVersion['src/asking/acts/wording.ts'].wordingOf, hear: partsOfThisVersion['src/asking/acts/hear.ts'].hear, nothingHeard: partsOfThisVersion['src/asking/acts/hear.ts'].nothingHeard, keepsOldWords: partsOfThisVersion['src/asking/acts/old-words.ts'].keepsOldWords, nothingAsked: partsOfThisVersion['src/asking/acts/old-words.ts'].nothingAsked, nothingTold: partsOfThisVersion['src/asking/acts/ask-anew.ts'].nothingTold, tellsInVain: partsOfThisVersion['src/asking/acts/ask-anew.ts'].tellsInVain, heardBack: partsOfThisVersion['src/asking/acts/believe.ts'].heardBack, lostOutside: partsOfThisVersion['src/asking/acts/tell-lost.ts'].lostOutside, nothingLost: partsOfThisVersion['src/asking/acts/tell-lost.ts'].nothingLost, tellsLost: partsOfThisVersion['src/asking/acts/tell-lost.ts'].tellsLost, bring: partsOfThisVersion['src/asking/acts/bring.ts'].bring, heardBy: partsOfThisVersion['src/asking/acts/bring.ts'].heardBy, byThread: partsOfThisVersion['src/asking/domain/letters.ts'].byThread, leadOf: partsOfThisVersion['src/asking/domain/letters.ts'].leadOf, isChild: partsOfThisVersion['src/asking/domain/thread.ts'].isChild, completed: partsOfThisVersion['src/asking/domain/question.ts'].completed, nameOf: partsOfThisVersion['src/asking/domain/question.ts'].nameOf, typeOf: partsOfThisVersion['src/asking/domain/question.ts'].typeOf, allWrong: partsOfThisVersion['src/asking/domain/mend.ts'].allWrong, asksSomething: partsOfThisVersion['src/asking/domain/turn.ts'].asksSomething, isForThePage: partsOfThisVersion['src/asking/domain/turn.ts'].isForThePage, projectOf: partsOfThisVersion['src/asking/domain/turn.ts'].projectOf, TALK: partsOfThisVersion['src/asking/domain/turn.ts'].TALK, free: partsOfThisVersion['src/asking/domain/named.ts'].free, safeName: partsOfThisVersion['src/asking/domain/named.ts'].safeName, unfit: partsOfThisVersion['src/asking/domain/unfit.ts'].unfit, askedAs: partsOfThisVersion['src/asking/domain/asked.ts'].askedAs, askedSince: partsOfThisVersion['src/asking/domain/asked.ts'].askedSince, broughtHere: partsOfThisVersion['src/asking/domain/asked.ts'].broughtHere, foundGood: partsOfThisVersion['src/asking/domain/asked.ts'].foundGood, isAskerOf: partsOfThisVersion['src/asking/domain/asked.ts'].isAskerOf, lacksWords: partsOfThisVersion['src/asking/domain/asked.ts'].lacksWords, usedFor: partsOfThisVersion['src/asking/domain/asked.ts'].usedFor, usedLast: partsOfThisVersion['src/asking/domain/asked.ts'].usedLast, wasPrinted: partsOfThisVersion['src/asking/domain/asked.ts'].wasPrinted, wereAskedUnder: partsOfThisVersion['src/asking/domain/asked.ts'].wereAskedUnder, inVain: partsOfThisVersion['src/asking/domain/in-vain.ts'].inVain, isAsAsked: partsOfThisVersion['src/asking/domain/in-vain.ts'].isAsAsked, hereOf: partsOfThisVersion['src/asking/domain/judged.ts'].hereOf, isYes: partsOfThisVersion['src/asking/domain/judged.ts'].isYes, judged: partsOfThisVersion['src/asking/domain/judged.ts'].judged, judgedFromAfar: partsOfThisVersion['src/asking/domain/judged.ts'].judgedFromAfar, judgedWords: partsOfThisVersion['src/asking/domain/judged.ts'].judgedWords, ODD: partsOfThisVersion['src/asking/domain/judged.ts'].ODD, vouched: partsOfThisVersion['src/asking/domain/judged.ts'].vouched, asSent: partsOfThisVersion['src/asking/domain/leaving.ts'].asSent, differs: partsOfThisVersion['src/asking/domain/leaving.ts'].differs, letterOf: partsOfThisVersion['src/asking/domain/leaving.ts'].letterOf, pickNamed: partsOfThisVersion['src/asking/domain/leaving.ts'].pickNamed, sumAgreed: partsOfThisVersion['src/asking/domain/leaving.ts'].sumAgreed, APART_MOST: partsOfThisVersion['src/asking/domain/keys.ts'].APART_MOST, countsOf: partsOfThisVersion['src/asking/domain/keys.ts'].countsOf, hasKeyOf: partsOfThisVersion['src/asking/domain/keys.ts'].hasKeyOf, ASKED: partsOfThisVersion['src/asking/forms/asked.ts'].ASKED, writeAsked: partsOfThisVersion['src/asking/forms/asked.ts'].writeLine, CARRIES: partsOfThisVersion['src/asking/forms/letters.ts'].CARRIES, LETTERS: partsOfThisVersion['src/asking/forms/letters.ts'].LETTERS, readLetters: partsOfThisVersion['src/asking/forms/letters.ts'].readLetters, writeLetters: partsOfThisVersion['src/asking/forms/letters.ts'].writeLetters, NOT_THEIRS: partsOfThisVersion['src/asking/forms/not-theirs.ts'].NOT_THEIRS, WHY_MOST: partsOfThisVersion['src/asking/forms/not-theirs.ts'].WHY_MOST, ENTRY: partsOfThisVersion['src/asking/forms/keys.ts'].ENTRY, KEYS: partsOfThisVersion['src/asking/forms/keys.ts'].KEYS, writeKey: partsOfThisVersion['src/asking/forms/keys.ts'].writeLine };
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
return { HOUR, DAY, wallOf, dayOf, momentAt };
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
partsOfThisVersion['src/shared/both/own.js'] = await (async () => {
/** What a list holds under a name that may have come from outside. A name to which every object answers by itself, such as "constructor", is nothing here. */
const own = (list, name) => list !== null && list !== undefined && Object.hasOwn(list, name) ? list[name] : undefined;
return { own };
})();
partsOfThisVersion['src/print/domain/headers.ts'] = await (async () => {
const { own: own } = partsOfThisVersion['src/shared/both/own.js'];
const { ALONE: ALONE } = partsOfThisVersion['src/shared/domain/spelled.ts'];
/** The address of the document. */
const DOCUMENT = '/';
/** Node, the network's own program and web servers add these, and none of them can change a page. Any other header counts. */
const PASSED_OVER                      = new Set(['date', 'content-length', 'connection', 'keep-alive', 'transfer-encoding', 'server']);
/** By its name in small letters. */
const isCounted = (name        ) => !PASSED_OVER.has(name);
const KINDS                                   = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json',
  webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2',
};
const kindOf = (address        ) => own(KINDS, address === DOCUMENT ? 'html' : address.split('.').at(-1) ?? '') ?? 'application/octet-stream';
/** It allows the network as a whole, which a computer alone has not, and names no area in it, because everybody can read it. */
const policyIn = (network        ) => [
  "frame-ancestors 'none'", "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "img-src 'self' blob:", "manifest-src 'self'", "worker-src 'self'", "frame-src 'self'",
  network === ALONE ? "connect-src 'self'" : `connect-src 'self' https://*.${network}:*`, "base-uri 'none'", "form-action 'none'", "require-trusted-types-for 'script'", "trusted-types worker",
].join('; ');
/** All that the desk says beside the bytes of a file. */
const headersOf = (address        , network        )                    => [
  ['content-type', kindOf(address)],
  ['x-content-type-options', 'nosniff'],
  ['referrer-policy', 'no-referrer'],
  ['cross-origin-opener-policy', 'same-origin'],
  ['cache-control', 'no-cache'],
  ...(address === DOCUMENT ? [['content-security-policy', policyIn(network)], ['permissions-policy', 'camera=(), geolocation=(), microphone=(), payment=(), usb=()']]          : []),
];
return { DOCUMENT, PASSED_OVER, isCounted, headersOf };
})();
partsOfThisVersion['src/print/domain/known.ts'] = await (async () => {
const { between: between, earliest: earliest, latest: latest, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** The lowest and the highest hour that the clock showed. */
/** A page that was not the known one. `joined` says that it covers several, so no known print takes it away. `silent` says that nothing strange came: only a file stayed away, or the list. `held` says that all that came was held against our own files too, and was right. A version that did not do that wrote none. */
/** What a look found that nobody knows, before another look has said what it was. `whole` is false when only a part came. */
/** What is known of one address: the last good look, and the hours since; every print that was good here, the last one last; and what differed. */
const unseen = ({ low, high }       )        => ({ low, high, checked: null, shown: [], unsure: null, differed: [] });
/** A page that is another one at every look would fill the disk. This many open ones hold the doubt as well as more would. */
const OPEN_AT_MOST = 100;
/** An update is over sooner. A file that kept silent for longer did so for another reason. */
const UPDATE_AT_MOST = 180 * SECOND;
/** So many prints that were good are kept, which is years of versions. */
const SHOWN_AT_MOST = 200;
/** Above this, neighbours are joined. None is ever lost, for something signed then can come at any time. */
const ENDED_AT_MOST = 100;
const isOpen = ({ until }            ) => until === null;
const wider = (one       , other       )        => ({ low: earliest(one.low, other.low), high: latest(one.high, other.high) });
/** The clock showed these hours too, and shows `at` now. What is open reaches down to the lowest. */
function shown(one       , hours       , at        )        {
  const range = wider(one, hours);
  return {
    ...one, ...range, checked: one.checked !== null && one.checked > at ? null : one.checked,
    differed: one.differed.map((entry) => (isOpen(entry) ? { ...entry, since: earliest(entry.since, range.low) } : entry)),
  };
}
const join = (one       , other       )        => ({ print: other.print, since: earliest(one.since, other.since), until: latest(one.until, other.until), joined: true, silent: one.silent && other.silent, ...one.held && other.held && { held: true } });
const gap = (one       , other       ) => Math.max(between(one.until, other.since), between(other.until, one.since));
/** Those two next to each other become one that lie closest, so that it covers little that was right. */
function fewer(ended                  )                   {
  if (ended.length <= ENDED_AT_MOST) return ended;
  const gaps = ended.slice(1).map((entry, index) => gap(ended[index]         , entry));
  const at = gaps.indexOf(Math.min(...gaps));
  return fewer([...ended.slice(0, at), join(ended[at]         , ended[at + 1]         ), ...ended.slice(at + 2)]);
}
function differs(one       , { print, silent, held = false }                                          )        {
  const open = one.differed.filter(isOpen);
  if (open.length >= OPEN_AT_MOST || open.some((entry) => entry.print === print)) return { ...one, unsure: null };
  return { ...one, unsure: null, differed: [...one.differed, { print, since: one.low, until: null, joined: false, silent, ...held && { held } }] };
}
/** Whether this computer got the first of two known prints later than the second. */
/**
 * The page was right. A strange print just before it was a page of its own, unless an update came in the middle of that look:
 * a print newer than any that this page has shown here. So one that comes back after a step back is none. When an update
 * comes, a file that kept silent just before it did so because of it.
 */
function right(one       , at        , print        , isNewer         )        {
  const isUpdate = one.shown.length > 0 && one.shown.every((before) => isNewer(print, before));
  const { differed, high } = one.unsure?.whole && !isUpdate ? differs(one, { print: one.unsure.print, silent: false }) : one;
  const left = isUpdate ? differed.filter((entry) => !(isOpen(entry) && entry.silent && between(entry.since, high) <= UPDATE_AT_MOST)) : differed;
  const shown = [...one.shown.filter((before) => before !== print), print].slice(-SHOWN_AT_MOST);
  return { low: at, high: at, checked: at, shown, unsure: null, differed: fewer(left.map((entry) => ({ ...entry, until: entry.until ?? high }))) };
}
/** What turned out to be a version that this computer now has was no other page. */
function without(one       , print        )        {
  return { ...one, unsure: one.unsure?.print === print ? null : one.unsure, differed: one.differed.filter((entry) => entry.joined || entry.print !== print) };
}
const covers = (one       , { print, since, until }            ) =>
  (one.joined || one.print === print) && one.since <= since && (one.until === null || (until === null ? one.until > since : one.until >= until));
/** The differences that are in none of the entries, as entries. */
const missingIn = (one       , differed                       )                   =>
  differed.filter((lost) => !one.differed.some((entry) => covers(entry, lost))).map((lost) => ({ ...lost, joined: false, silent: lost.silent === true, ...lost.silent === true && { held: true } }));
return { unseen, wider, shown, differs, right, without, missingIn };
})();
partsOfThisVersion['src/print/domain/memory.ts'] = await (async () => {
const { later: later } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { differs: differs, missingIn: missingIn, right: right, shown: shown, unseen: unseen, wider: wider, without: without } = partsOfThisVersion['src/print/domain/known.ts'];
/** An hour, and how long the computer had been running then. Two of them tell what the clock showed between them. */
/** What happened, each as one line of the journal. `clock` is a look that brought nothing. `page` stands for all the lines about a page before it. */
/** `began` has the hours since the first start, which count for a page that was never right. */
const NOTHING         = { began: null, last: null, versions: [], pages: new Map() };
/** The one now and the one before. */
const KNOWN = 2;
/** With them goes what was last seen good on a page, for a desk may be behind by more than one. */
function stillKnown({ versions, pages }        ) {
  const good = [...pages.values()].map(({ shown }) => shown.at(-1));
  return versions.filter(({ print }, at) => at >= versions.length - KNOWN || good.includes(print));
}
const ofPage = ({ pages, began }        , page        , at = '') => pages.get(page) ?? unseen(began ?? { low: at, high: at });
const withPage = (memory        , page        , now       )         => ({ ...memory, pages: new Map([...memory.pages, [page, now]]) });
const onEach = (memory        , change                       )         => ({ ...memory, pages: new Map([...memory.pages].map(([page, one]) => [page, change(one)])) });
const cleared = (memory        , print        ) => onEach(memory, (one) => without(one, print));
/** Somebody may have set the clock at any moment between the two. So it can have gone on from the first for all that time, or have come to the second for as long. After the computer was started anew at least the time since then has passed. */
function hoursBetween(last      , now      )        {
  const passed = now.passed < last.passed ? now.passed : now.passed - last.passed;
  return wider({ low: last.at, high: later(last.at, passed) }, { low: later(now.at, -passed), high: now.at });
}
function clockShows(memory        , { at, passed }      )         {
  const now = { ...memory, last: { at, passed } };
  if (memory.last === null) return now;
  const hours = hoursBetween(memory.last, now.last);
  return onEach({ ...now, began: memory.began && wider(memory.began, hours) }, (one) => shown(one, hours, at));
}
function told(before        , line      )         {
  const memory = 'passed' in line ? clockShows(before, line) : before;
  switch (line.kind) {
    case 'first-start': return { ...memory, began: { low: line.at, high: line.high } };
    case 'clock': return memory;
    case 'version': return cleared({ ...memory, versions: [...memory.versions.filter((one) => !isSame(one, line)), line] }, line.print);
    case 'right': return withPage(memory, line.page, right(ofPage(memory, line.page, line.at), line.at, line.print, isNewerIn(memory)));
    case 'unsure': return withPage(memory, line.page, { ...ofPage(memory, line.page, line.at), unsure: { print: line.print, whole: line.whole } });
    case 'differs': return withPage(memory, line.page, differs(ofPage(memory, line.page, line.at), line));
    case 'page': { const { kind: _, at: __, page, ...one } = line; return withPage(memory, page, one); }
  }
}
function after(before        , line      )         {
  const memory = told(before, line);
  return { ...memory, versions: stillKnown(memory) };
}
const isSame = (one                                      , other                                      ) => one.version === other.version && one.network === other.network;
const versionIn = (memory        , version        , network        ) => memory.versions.find((one) => isSame(one, { version, network })) ?? null;
const isNewerIn = ({ versions }        )          => { const all = versions.map(({ print }) => print); return (print, than) => all.indexOf(print) > all.indexOf(than); };
const isKnown = (memory        , print        ) => memory.versions.some((one) => one.print === print);
/** The print that this page showed when it was right last, or null. */
const lastGood = (memory        , page        )                => ofPage(memory, page).shown.at(-1) ?? null;
const unsureOf = (memory        , page        )                => ofPage(memory, page).unsure;
/** What `doubts.json` says and the journal does not. It is made from the journal, so the journal was taken away, or could not be written. */
const takenOver = (memory        , compared                     , at        )                  => compared.flatMap(({ page, checked, differed })         => {
  const known = memory.pages.get(page);
  const one = known ?? (checked === null ? ofPage(memory, page, at) : shown({ ...unseen({ low: checked, high: checked }), checked }, { low: at, high: at }, at));
  const lost = missingIn(one, differed.filter(({ print }) => !isKnown(memory, print)));
  return known && !lost.length ? [] : [{ kind: 'page', at, page, ...one, differed: [...one.differed, ...lost] }];
});
/** What stands in `doubts.json`: the pages of the settings, and any other that something is known of. There `silent` makes an entry count for less, so it takes both. */
const comparedIn = (memory        , pages                   )                      => [...new Set([...pages, ...memory.pages.keys()])].map((page) => {
  const { checked, differed } = ofPage(memory, page);
  return { page, checked, differed: differed.map(({ print, since, until, silent, held }) => ({ print, since, until, ...silent && held === true && { silent } })) };
});
/** The fewest lines that say the same. */
const linesFor = (memory        , at        )                  => [
  ...(memory.began === null ? [] : [{ kind: 'first-start', at: memory.began.low, high: memory.began.high }         ]),
  /** The pages first: what was last good on one of them keeps an older version known. */
  ...[...memory.pages].map(([page, one]) => ({ kind: 'page', at, page, ...one })         ),
  ...memory.versions,
  ...(memory.last === null ? [] : [{ kind: 'clock', ...memory.last }         ]),
];
return { NOTHING, after, versionIn, isKnown, lastGood, unsureOf, takenOver, comparedIn, linesFor };
})();
partsOfThisVersion['src/shared/domain/fault.ts'] = await (async () => {
/** What only a defect can cause. Nobody catches it but the door. */
const fault = (what        ) => Object.assign(new Error(what), { name: 'Fault' });
return { fault };
})();
partsOfThisVersion['src/print/forms/list.ts'] = await (async () => {
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const FORM = 1;
/** What the page says of itself. Nobody believes the version; it is only one more thing that has to be the same. */
/** A page of more files than this is none of ours, and would keep a computer busy for ever. */
const MOST = 1000;
const isAddress = (one         ) => typeof one === 'string' && one.startsWith('/');
const areFiles = (all         )                           => Array.isArray(all) && all.length <= MOST && all.every(isAddress) && new Set(all).size === all.length;
const writeList = ({ version, files }      ) => `${JSON.stringify({ form: FORM, version, files })}\n`;
function readList(text        )               {
  let said                                          ;
  try { said = JSON.parse(text); } catch { return refuse('no-list'); }
  if (said?.form !== FORM || typeof said.version !== 'string' || !areFiles(said.files)) return refuse('no-list');
  return done({ version: said.version, files: said.files });
}
return { FORM, writeList, readList };
})();
partsOfThisVersion['src/print/domain/page.ts'] = await (async () => {
const { fault: fault } = partsOfThisVersion['src/shared/domain/fault.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { writeList: writeList } = partsOfThisVersion['src/print/forms/list.ts'];
const { DOCUMENT: DOCUMENT, headersOf: headersOf, isCounted: isCounted } = partsOfThisVersion['src/print/domain/headers.ts'];
/** The files of the page as a version brings them, each by its path in the repository. */
/** What a browser gets at one address. `whole` is false when the answer was longer than anybody reads. */
/** The folders that a browser may get, with the address where each begins. An import between them leads to the same file there and here. */
const FOLDERS = { 'src/page/': '/', 'src/shared/both/': '/shared/both/', 'src/words/sentences/': '/words/sentences/' }         ;
/** Here the page says of which files it consists. */
const LIST = '/list.json';
function addressOf(path        ) {
  if (path === 'src/page/index.html') return DOCUMENT;
  const folder = Object.entries(FOLDERS).find(([start]) => path.startsWith(start));
  if (!folder) throw fault(`${path} lies in no folder of the page`);
  return `${folder[1]}${path.slice(folder[0].length).split('/').map(encodeURIComponent).join('/')}`;
}
const served = (address        , bytes            , network        )         => ({ status: 200, headers: headersOf(address, network), bytes, whole: true });
/** Everything a browser may get, and nothing else is served. Whatever lies in the folders is in it. The name of the network is the one thing that a house adds to the files of the version. */
function pageOf({ version, files }              , network        )       {
  const page = new Map                ();
  const put = (address        , served        ) => {
    if (page.has(address)) throw fault(`two files stand at ${address}`);
    page.set(address, served);
  };
  for (const { path, bytes } of files) put(addressOf(path), served(addressOf(path), bytes, network));
  put(LIST, served(LIST, new TextEncoder().encode(writeList({ version, files: [...page.keys()].sort() })), network));
  return page;
}
const inOrder = (one        , other        ) => (one < other ? -1 : one > other ? 1 : 0);
/** What a print says beside the headers. No header can have such a name, for a colon ends it. */
const [STATUS, CUT, NO_ANSWER] = [':status', ':cut', ':no-answer'];
/** The headers that count, with the status of an answer that is no plain "here it is", and a mark on one that was not read to its end. */
function counted({ status, headers, whole }        )                    {
  const all = headers.map(([name, value]) => [name.toLowerCase(), value]         ).filter(([name]) => isCounted(name));
  return [...all, ...(status === 200 ? [] : [[STATUS, `${status}`]         ]), ...(whole ? [] : [[CUT, '']         ])].sort(([one, said], [other, says]) => inOrder(one, other) || inOrder(said, says));
}
/** One sum over every file of the page. */
const printOf = (page      ) =>
  `1:${sumOf(JSON.stringify([...page].sort(([one], [other]) => inOrder(one, other)).map(([address, served]) => [address, counted(served), sumOf(served.bytes)])))}`;
/** What came at an address where the known page has something else, or nothing. */
const strangeIn = (came      , known      ) => [...came].filter(([address, served]) => { const own = known.get(address); return !own || printOf(new Map([[address, served]])) !== printOf(new Map([[address, own]])); });
/** The print of a page that gave its list and then nothing at this address. */
const silentPrintOf = (address        ) => `1:${sumOf(JSON.stringify([address, NO_ANSWER]))}`;
return { FOLDERS, LIST, pageOf, printOf, strangeIn, silentPrintOf };
})();
partsOfThisVersion['src/print/forms/doubts.ts'] = await (async () => {
const { isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
/** The file in the settings folder that says what a page showed and since when. Whoever judges an answer reads it; the carrier reads it only when its own journal is gone or behind. */
const FORM = 1;
const DOUBTS = 'doubts.json';
const writeDoubts = (pages                     , again               = null) => `${JSON.stringify({ form: FORM, ...again && { again }, pages }, null, 2)}\n`;
/** The carrier of a desk that names no other computer says in so many words that nobody compares here, and when it said so last. A file that is missing never means that. */
const writeAlone = (alone        ) => `${JSON.stringify({ form: FORM, alone, pages: [] }, null, 2)}\n`;
/** `alone`: when that was said last, or null where somebody compares. `again`: null in most files, and in every older one. */
const isObject = (one         )                                 => typeof one === 'object' && one !== null;
const isMomentOrNull = (one         ) => one === null || isMoment(one);
const isDifference = (one         ) => isObject(one) && typeof one['print'] === 'string' && isMoment(one['since']) && isMomentOrNull(one['until']);
const isCompared = (one         )                  => isObject(one) && typeof one['page'] === 'string' && isMomentOrNull(one['checked']) && Array.isArray(one['differed']) && one['differed'].every(isDifference);
const isAgain = (one         )               => isObject(one) && typeof one['version'] === 'string' && typeof one['print'] === 'string';
function readDoubts(text        )               {
  let said                                                                              ;
  try { said = JSON.parse(text); } catch { return refuse('damaged-doubts'); }
  if (said?.form !== FORM || !Array.isArray(said.pages) || !said.pages.every(isCompared)) return refuse('damaged-doubts');
  const { alone = null, again = null, pages } = said;
  if (alone !== null && (!isMoment(alone) || pages.length > 0)) return refuse('damaged-doubts');
  if (again !== null && !isAgain(again)) return refuse('damaged-doubts');
  return done({ alone, again, pages });
}
return { FORM, DOUBTS, writeDoubts, writeAlone, readDoubts };
})();
partsOfThisVersion['src/print/forms/prints.ts'] = await (async () => {
const { isOf: isOf, isText: isText, isYesOrNo: isYesOrNo, listOf: listOf, orNull: orNull } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const FORM = 1;
/** Up to version 0.1.2 an entry was forgotten after 30 days with a look, which were counted in `day` and `days`. Such a version reads no page without the two, and then begins to count anew. */
const OLDER = { page: { day: null }, entry: { days: 0 } };
/** `held` is missing in what a version up to 0.1.2 wrote, and where nothing was held against our own files. */
const ENTRY                                                                                  = { print: isText, since: isMoment, until: orNull(isMoment), joined: isYesOrNo, silent: isYesOrNo, days: Number.isSafeInteger };
const UNSURE                                       = { print: isText, whole: isYesOrNo };
/** The hour itself is looked at in every line. */
const HOUR                                                    = { passed: Number.isSafeInteger };
const FIELDS                                         = {
  'first-start': { high: isMoment },
  clock: HOUR,
  version: { version: isText, network: isText, print: isText },
  right: { ...HOUR, page: isText, print: isText },
  unsure: { ...HOUR, page: isText, print: isText, whole: isYesOrNo },
  differs: { ...HOUR, page: isText, print: isText, silent: isYesOrNo },
  page: { page: isText, low: isMoment, high: isMoment, checked: orNull(isMoment), shown: listOf(isText), unsure: orNull(isOf(UNSURE)), differed: listOf(isOf(ENTRY)), day: orNull(isText) }                                                                       ,
};
const writeLine = (line      ) => JSON.stringify({ form: FORM, ...line, ...line.kind === 'page' && { ...OLDER.page, differed: line.differed.map((one) => ({ ...one, ...OLDER.entry })) } });
function withoutOlder(line      )       {
  if (line.kind !== 'page') return line;
  const { day: _, differed, ...one } = line                                   ;
  return { ...one, differed: differed.map(({ print, since, until, joined, silent, held }) => ({ print, since, until, joined, silent, ...held === true && { held } })) };
}
function readLine(text        )               {
  let said                                ;
  try { said = JSON.parse(text); } catch { return refuse('damaged-line'); }
  const fields = Object.entries(FIELDS).find(([kind]) => kind === said?.['kind'])?.[1];
  if (!said || said['form'] !== FORM || !fields || !isMoment(said['at']) || !isOf(fields)(said)) return refuse('damaged-line');
  const { form: _, ...line } = said;
  return done(withoutOlder(line        ));
}
return { FORM, writeLine, readLine };
})();
partsOfThisVersion['src/print/acts/write-down.ts'] = await (async () => {
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { after: after, comparedIn: comparedIn, linesFor: linesFor } = partsOfThisVersion['src/print/domain/memory.ts'];
const { DOUBTS: DOUBTS, writeDoubts: writeDoubts } = partsOfThisVersion['src/print/forms/doubts.ts'];
const { writeLine: writeLine } = partsOfThisVersion['src/print/forms/prints.ts'];
/** What this computer remembers. `lines` counts those of the journal; `behind` says that something is not in it yet. */
/** A line for each look makes the journal grow; above this it is written anew with what still counts. */
const LINES_AT_MOST = 2000;
/** Only the journal. What finds no room stays in memory and is written the next time. */
async function note({ clock, journal }                                  , book      , lines                 )                {
  const memory = lines.reduce(after, book.memory);
  if (book.behind || book.lines + lines.length > LINES_AT_MOST) {
    const all = linesFor(memory, clock.now());
    const came = await journal.keep(all.map(writeLine));
    return came === 'written' ? { ...book, memory, lines: all.length, behind: false, trouble: null } : { ...book, memory, behind: true, trouble: came };
  }
  for (const line of lines) {
    const came = await journal.add(writeLine(line));
    if (came !== 'written') return { ...book, memory, behind: true, trouble: came };
  }
  return { ...book, memory, lines: book.lines + lines.length, behind: false, trouble: null };
}
/** `doubts.json`, which is only made from the journal and so comes after it. */
async function tell({ doubts }                       , book      , pages                   )                {
  const put = await doubts.put(DOUBTS, writeDoubts(comparedIn(book.memory, pages), book.again));
  return put === 'written' ? book : { ...book, trouble: book.trouble ?? put };
}
const writeDown = async (ports       , book      , pages                   , lines                 ) => tell(ports, await note(ports, book, lines), pages);
/** For whatever may not go on, or say "done", before the journal has it. */
async function writeOrRefuse(ports       , book      , pages                   , lines                 )                        {
  const noted = await note(ports, book, lines);
  return noted.behind ? refuse(noted.trouble === 'no room' ? 'no-room' : 'no-journal') : done(await tell(ports, noted, pages));
}
return { note, tell, writeDown, writeOrRefuse };
})();
partsOfThisVersion['src/print/acts/read-again.ts'] = await (async () => {
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { DOCUMENT: DOCUMENT } = partsOfThisVersion['src/print/domain/headers.ts'];
const { versionIn: versionIn } = partsOfThisVersion['src/print/domain/memory.ts'];
const { pageOf: pageOf, printOf: printOf } = partsOfThisVersion['src/print/domain/page.ts'];
const { writeOrRefuse: writeOrRefuse } = partsOfThisVersion['src/print/acts/write-down.ts'];
const versionLine = (at        , { version }              , network        , print        ) => ({ kind: 'version', at, version, network, print })                        ;
/** The print of the installed version, before and now. `before` is null when this version has none yet. */
/**
 * Believes the files of the installed version once more. A program that started while they were still being copied knows a page
 * that never was. Only whoever installs asks for this: a carrier that did it alone would believe a file that somebody changed.
 */
async function readAgain(ports                                  , book      , { pages, network }                                               )                                                   {
  const installation = await ports.pageFiles.read();
  if (installation === 'could not ask') return refuse('no-installation');
  const page = pageOf(installation, network);
  if (!page.has(DOCUMENT)) return refuse('no-installation');
  const now = printOf(page);
  const before = versionIn(book.memory, installation.version, network)?.print ?? null;
  const written = await writeOrRefuse(ports, { ...book, again: null }, pages, before === now ? [] : [versionLine(ports.clock.now(), installation, network, now)]);
  return written.ok ? done({ book: written.value, said: { version: installation.version, print: { before, now } } }) : written;
}
return { versionLine, readAgain };
})();
partsOfThisVersion['src/print/acts/begin.ts'] = await (async () => {
const { BEGINNING: BEGINNING } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { DOCUMENT: DOCUMENT } = partsOfThisVersion['src/print/domain/headers.ts'];
const { after: after, NOTHING: NOTHING, takenOver: takenOver, versionIn: versionIn } = partsOfThisVersion['src/print/domain/memory.ts'];
const { pageOf: pageOf, printOf: printOf } = partsOfThisVersion['src/print/domain/page.ts'];
const { DOUBTS: DOUBTS, readDoubts: readDoubts } = partsOfThisVersion['src/print/forms/doubts.ts'];
const { readLine: readLine } = partsOfThisVersion['src/print/forms/prints.ts'];
const { versionLine: versionLine } = partsOfThisVersion['src/print/acts/read-again.ts'];
const { writeOrRefuse: writeOrRefuse } = partsOfThisVersion['src/print/acts/write-down.ts'];
/**
 * Reads what this computer knows. A version that starts here for the first time is learned from its files; later only what was
 * written then is believed.
 */
async function begin(ports                                  , pages                   , network        )                        {
  const installation = await ports.pageFiles.read();
  if (installation === 'could not ask') return refuse('no-installation');
  const page = pageOf(installation, network);
  if (!page.has(DOCUMENT)) return refuse('no-installation');
  const written = await ports.journal.lines();
  if (written === 'could not ask') return refuse('no-journal');
  let memory = NOTHING;
  for (const [index, text] of (written === 'nothing there' ? [] : written).entries()) {
    const line = readLine(text);
    if (!line.ok) return refuse(`${line.refused}:${index + 1}`);
    memory = after(memory, line.value);
  }
  const told = await toldBefore(ports);
  if (!told.ok && memory.began === null) return told;
  const now = { at: ports.clock.now(), passed: ports.clock.passed() };
  const add = (lines                 ) => { memory = lines.reduce(after, memory); };
  /** With an older `doubts.json` this is not the first start, and nobody knows any more when that was. */
  if (memory.began === null) add([{ kind: 'first-start', at: told.ok && told.value ? BEGINNING : now.at, high: now.at }]);
  add([{ kind: 'clock', ...now }]);
  if (told.ok && told.value) add(takenOver(memory, told.value, now.at));
  const { version } = installation;
  const known = versionIn(memory, version, network);
  const print = printOf(page);
  const again = known === null || known.print === print ? null : { version, print };
  if (known === null || known !== memory.versions.at(-1)) add([versionLine(now.at, installation, network, known?.print ?? print)]);
  /** Written anew as a whole, so a journal that takes no line is found now and not at the first doubt. */
  return writeOrRefuse(ports, { memory, lines: 0, behind: true, trouble: null, again }, pages, []);
}
/** What `doubts.json` says, or null without one. */
async function toldBefore({ doubts }                       )                                              {
  const lies = await doubts.get(DOUBTS);
  if (lies === 'could not ask') return refuse('no-doubts');
  if (lies === 'nothing there') return done(null);
  const read = readDoubts(lies.text);
  /** That nobody compared here says as little as no file. */
  return read.ok ? done(read.value.alone === null ? read.value.pages : null) : read;
}
return { begin };
})();
partsOfThisVersion['src/print/domain/doubt.ts'] = await (async () => {
const { between: between, earliest: earliest, HOUR: HOUR, later: later, latest: latest } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** A page that was not the known one: its print, the last moment before it when the page was right, and when it was right again. */
/** What one computer can say of a page. `checked` is the last moment when it was right, or null when it never was. */
/** The installed version, when this computer has learned it with other files: whoever installed it again gave it no new number. `print` is that of the files here now. */
/** A computer knows another page than the one that is served, and has not found the right one again. */
const isDifferent = ({ why, until }                                       ) => why === 'page-differs' && until === null;
/** What that says of a page that differs. `isServed`: the page is the one that is installed here now, so it is an update. Null when the page does not differ, or the version was installed once. */
function againAt({ differed }          , again              )                                                {
  const open = differed.filter(({ until }) => until === null);
  return again && open.length > 0 ? { version: again.version, isServed: open.every(({ print }) => print === again.print) } : null;
}
const CHECKED_FOR = HOUR;
/** As long as a tab of that page may stay open. */
const DIFFERS_FOR = 2 * HOUR;
/**
 * When something was signed: the moment that stands in it, and the one when this computer first saw it. `isBetween`: nobody found it good at the second one, so it may have been signed
 * at any time between the two, whatever stands in it, and from the hour on when it was asked, where this computer knows that.
 */
/** Whether the page was another one at some moment from here to there, or a tab of it may still have been open. */
const reaches = ({ since, until }            , from        , to = from) => since <= to && (until === null || from <= later(until, DIFFERS_FOR));
const around = ({ differed }          , at        ) => differed.filter((one) => reaches(one, at));
/** One that was only silent counts for the two moments alone. */
function aroundAll({ differed }          , { moments, asked, isBetween }       ) {
  const all = asked === null ? moments : [...moments, asked];
  return differed.filter((one) => isBetween && one.silent !== true ? reaches(one, all.reduce(earliest), all.reduce(latest)) : moments.some((at) => reaches(one, at)));
}
/**
 * From when to when the page was another one around these times, and from when on an answer counts again. Null in `until` and `again` while it still is.
 * `silent`: only a file of it stayed away each time, and all else was right. `leaves`: the address of one that was changed and is right again. It lives on in a phone where it stays open, or left something of its own. Null after one of which only a file stayed away.
 */
function awayAround(compared          , times       )                                                                                                               {
  const all = aroundAll(compared, times);
  if (all.length === 0) return null;
  const until = all.some((one) => one.until === null) ? null : all.map((one) => one.until ?? '').reduce(latest);
  const silent = all.every((one) => one.silent === true);
  return { since: all.map(({ since }) => since).reduce(earliest), until, again: until === null ? null : later(until, DIFFERS_FOR), silent, leaves: until !== null && !silent ? compared.page : null };
}
/** Whether this computer vouches at this moment for what is signed on the page. A `checked` that is still to come was written under another clock and says nothing. */
function doubtOf(compared          , at        )               {
  const [{ checked }, now] = [compared, around(compared, at)];
  if (now.length) return { why: 'page-differs', since: now.map(({ since }) => since).reduce(earliest) };
  return isFresh(checked, at) ? null : { why: 'cannot-check', since: checked };
}
/** Whether what was said at that moment still counts. */
function isFresh(said               , now        )          {
  const age = said === null ? -1 : between(said, now);
  return age >= 0 && age <= CHECKED_FOR;
}
/**
 * The same for something that was signed before. A good look that came after both moments vouches too, for whatever was wrong between would stand in `differed`. One that is still to come at `now` says nothing.
 */
function doubtAbout(compared          , times       , now        )               {
  const away = awayAround(compared, times);
  if (away) return { why: 'page-differs', since: away.since };
  const [{ checked }, { moments }] = [compared, times];
  return checked !== null && checked <= now && moments.every((at) => between(checked, at) <= CHECKED_FOR) ? null : { why: 'cannot-check', since: checked };
}
return { isDifferent, againAt, awayAround, doubtOf, isFresh, doubtAbout };
})();
partsOfThisVersion['src/print/acts/doubts.ts'] = await (async () => {
const { againAt: againAt, awayAround: awayAround, doubtAbout: doubtAbout, doubtOf: doubtOf, isFresh: isFresh } = partsOfThisVersion['src/print/domain/doubt.ts'];
const { DOUBTS: DOUBTS, readDoubts: readDoubts } = partsOfThisVersion['src/print/forms/doubts.ts'];
/** What the comparison of the page says on this computer. `compares`: false only where the carrier of a lone desk has said within the hour that nobody compares; without any word, or without one that can be read, nobody vouches for the page. `about`: why nobody vouches for what was signed on this page at these times, since when, until when, and from when on an answer counts again, whether only a file stayed away, and the address of a changed page that may live on in a phone; or null. `stands`: what it thinks of the page itself, with null in `since` when it never saw the page right. */
async function doubtsAt(store                        , now        )                  {
  const lies = await store.get(DOUBTS);
  const read = typeof lies === 'string' ? null : readDoubts(lies.text);
  const { alone, again, pages } = read?.ok ? read.value : { alone: null, again: null, pages: [] };
  if (isFresh(alone, now)) return { compares: false, about: () => null, stands: () => null, again: () => null };
  const its = (page        ) => pages.find((one) => one.page === page) ?? { page, checked: null, differed: [] };
  return {
    compares: true,
    again: (page) => againAt(its(page), again),
    about(page, times) {
      const doubt = doubtAbout(its(page), times, now);
      return doubt && { until: null, again: null, silent: false, leaves: null, ...doubt, ...awayAround(its(page), times) };
    },
    stands(page) {
      const [compared, doubt] = [its(page), doubtOf(its(page), now)];
      const [until, away] = [compared.differed.map((one) => one.until), awayAround(compared, { moments: [now], asked: null, isBetween: false })];
      return doubt && { why: doubt.why, since: doubt.since, until: doubt.why === 'page-differs' && !until.includes(null) ? until.at(-1) ?? null : null, silent: away?.silent ?? false, leaves: away?.leaves ?? null };
    },
  };
}
return { doubtsAt };
})();
partsOfThisVersion['src/print/acts/look.ts'] = await (async () => {
const { SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { DOCUMENT: DOCUMENT } = partsOfThisVersion['src/print/domain/headers.ts'];
const { LIST: LIST, printOf: printOf, silentPrintOf: silentPrintOf, strangeIn: strangeIn } = partsOfThisVersion['src/print/domain/page.ts'];
const { readList: readList } = partsOfThisVersion['src/print/forms/list.ts'];
/**
 * `whole` is false when a file stayed away, or the list did with nothing here to hold the rest against, and nothing that came was strange. Then the print says at which address.
 * `held`: all that came was held against our own files, and was right.
 */
/** With what came at each address, or null when not all of it did. Where only a part came and some of it was strange, our own files stand in the place of the rest. */
/** The page as this computer has it installed, or null when the served one showed another version last. Then nothing here says what each file should be. */
/** Whatever begins after this makes no page right any more. A page that is slow all through was not seen, and none of its files is to blame. */
const LOOK_MS = 60 * SECOND;
/** As many files as a browser asks for at a time. One after the other, a page of ninety files would end no look where a person waits some seconds for it. */
const AT_ONCE = 6;
/** For one answer to its end, whatever happens inside. So a file that stalls has failed by itself, however late in the look. */
const ANSWER_MS = 20 * SECOND;
/** A browser waits longer than that for a file, and then the page stands. So what stayed away is asked for once more, with so much time. */
const LAST_MS = 120 * SECOND;
/**
 * Fetches everything the page says it consists of. Without a list that can be read there is still a print, of what is there.
 * `waits` is false when another page was just found there: a desk that hangs now must not hold that back.
 * What came decides, not what stayed away: a page that keeps its list or a file back, or takes too long, is held file by file against our own.
 */
async function look({ clock, servedPage }                                          , page        , readOwn                    , waits         )                                    {
  const end = clock.passed() + LOOK_MS;
  const got = new Map                ();
  const ask = (address        , ms = ANSWER_MS) => servedPage.ask(page, address, ms);
  const comes = async (address        , ms         ) => { const served = await ask(address, ms); if (served !== 'could not ask') got.set(address, served); return got.has(address); };
  let list = await ask(LIST);
  const isInTime = list !== 'could not ask';
  /** So a desk that is off is asked three times in a look, and not for every file. It refuses at once, and one that only takes long gives its document to a phone all the same. */
  if (!isInTime && !await comes(DOCUMENT) && !(waits && await comes(DOCUMENT, LAST_MS))) return 'could not ask';
  let own = isInTime ? null : await readOwn();
  if (own?.page === null) {
    list = await ask(LIST, LAST_MS);
    if (list === 'could not ask') return { print: silentPrintOf(LIST), whole: false, served: null };
  }
  const said = list === 'could not ask' ? null : readList(new TextDecoder().decode(list.bytes));
  const files = said === null ? [...own?.page?.keys() ?? []].filter((address) => address !== LIST) : said.ok ? said.value.files : [DOCUMENT];
  const left = files.filter((address) => !got.has(address));
  const silent           = [];
  const asksOn = async () => { while (silent.length === 0 && left.length > 0 && clock.passed() < end) { const address = left.shift()          ; if (!await comes(address)) silent.push(address); } };
  await Promise.all(Array.from({ length: AT_ONCE }, asksOn));
  const isSilent = silent.length > 0;
  /** The list that was believed is the one that counts, also when it names itself. */
  if (list !== 'could not ask') got.set(LIST, list);
  if (isInTime && !isSilent && left.length === 0) return { print: printOf(got), whole: true, served: got };
  const answers = () => Promise.all([LIST, DOCUMENT].map(async (address) => (address === DOCUMENT || list !== 'could not ask') && await ask(address) !== 'could not ask'));
  /** A network that is gone takes the list too. Only a page that still gives its list has kept this file back. */
  let [givesList, givesDocument] = !isSilent ? [] : await answers();
  if (isSilent && !givesList && !givesDocument) return 'could not ask';
  own ??= await readOwn();
  const mine = own.page;
  /** All at once, so that none hides behind others that take their time. */
  await Promise.all([...mine?.keys() ?? files].filter((address) => !got.has(address)).map((address) => comes(address, LAST_MS)));
  const missing = [...mine?.keys() ?? files].find((address) => address !== LIST && !got.has(address));
  const strange = mine ? strangeIn(got, mine) : [];
  /** By its own list the page is whole after all, or our own files stand in the place of what did not come. So late that makes nothing right, and a part does not prove that it is another version which this computer knows. */
  const served = mine ? new Map([...mine, ...strange]) : missing === undefined ? got : null;
  const print = served && printOf(served);
  if (print !== null && !own.isKnown(print)) return { print, whole: true, served };
  if (missing === undefined) return 'could not ask';
  if (!isSilent) [givesList, givesDocument] = await answers();
  if (!givesList && (mine !== null || !givesDocument)) return 'could not ask';
  return { print: silentPrintOf(missing), whole: false, served: null, held: mine !== null && strange.length === 0 };
}
return { look };
})();
partsOfThisVersion['src/print/acts/compare.ts'] = await (async () => {
const { isKnown: isKnown, lastGood: lastGood, unsureOf: unsureOf } = partsOfThisVersion['src/print/domain/memory.ts'];
const { pageOf: pageOf, printOf: printOf } = partsOfThisVersion['src/print/domain/page.ts'];
const { look: look } = partsOfThisVersion['src/print/acts/look.ts'];
const { writeDown: writeDown } = partsOfThisVersion['src/print/acts/write-down.ts'];
/**
 * One round over these pages. A page that fits nothing known is looked at once more, because it may have changed in the middle.
 * `soon` names the pages that need that, also while they are silent. `patient` is false when that went on for long enough: then
 * what was found last counts. `strange` are the pages that were found to differ, as they came.
 */
async function compare(ports                                                          , book      , pages                   , { pages: known, network }                                               , patient         )                                                                                {
  const [soon, strange]                        = [[], []];
  for (const page of pages) {
    /** The hour before the look counts, for the page may change while it takes its time to answer. */
    const now = { at: ports.clock.now(), passed: ports.clock.passed() };
    const before = unsureOf(book.memory, page);
    const { memory } = book;
    /** One that showed another version last would look strange file by file. */
    const own = async ()               => {
      const files = await ports.pageFiles.read();
      const mine = files === 'could not ask' ? null : pageOf(files, network);
      return { page: mine && printOf(mine) === lastGood(memory, page) ? mine : null, isKnown: (print) => isKnown(memory, print) };
    };
    const seen = await look(ports, page, own, !before?.whole);
    const found = judged(before, seen, seen !== 'could not ask' && isKnown(book.memory, seen.print), patient);
    if (found === 'again') soon.push(page);
    if (typeof found !== 'string' && found.kind === 'unsure' && (found.whole || !before)) soon.push(page);
    if (typeof found !== 'string' && found.kind === 'differs' && seen !== 'could not ask' && seen.served && seen.print === found.print) strange.push({ page, print: found.print, served: seen.served });
    book = await writeDown(ports, book, known, [typeof found === 'string' ? { kind: 'clock', ...now } : { ...now, page, ...found }]);
  }
  return { book, soon, strange };
}
function judged(before               , seen                        , isRight         , patient         )                              {
  if (seen !== 'could not ask' && seen.whole) {
    if (isRight) return { kind: 'right', print: seen.print };
    return before?.whole ? { kind: 'differs', print: seen.print, silent: false } : { kind: 'unsure', print: seen.print, whole: true };
  }
  /** A whole look that found another page is worth more than one that broke off. */
  if (before?.whole) return patient ? 'again' : { kind: 'differs', print: before.print, silent: false };
  if (seen === 'could not ask') return 'nothing';
  return before?.print === seen.print ? { kind: 'differs', print: seen.print, silent: true, ...seen.held === true && { held: true } } : { kind: 'unsure', print: seen.print, whole: false };
}
return { compare };
})();
partsOfThisVersion['src/print/domain/unlike.ts'] = await (async () => {
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { readList: readList } = partsOfThisVersion['src/print/forms/list.ts'];
const { isCounted: isCounted } = partsOfThisVersion['src/print/domain/headers.ts'];
const { LIST: LIST } = partsOfThisVersion['src/print/domain/page.ts'];
/** A header by its name, never by its value. The name is null when no person could read it safely in a sentence. */
/** How a page that was served differs from the one that is installed here. `versions` is null when both name the same; else nobody counts the files, for all may be others. `more` counts the headers beyond those named, `files` the files that are others, and `first` is one of them that this computer has too. */
/** More would fill a screen, and one is enough to look for the cause. */
const NAMED_MOST = 5;
/** Whoever serves the page chooses these words, and a person or an agent reads them. So they are short, and without a space no sentence. */
const isPlain = (one         )                => typeof one === 'string' && /^[a-z\d][a-z\d.-]{0,39}$/.test(one);
function versionIn(page      )                {
  const list = page.get(LIST);
  const read = list ? readList(new TextDecoder().decode(list.bytes)) : null;
  return read?.ok && isPlain(read.value.version) ? read.value.version : null;
}
const saidIn = ({ headers }        , name        ) => JSON.stringify(headers.filter(([one]) => one.toLowerCase() === name).map(([, value]) => value).sort());
const NOTHING = JSON.stringify([]);
function headersApart(own        , there        )                         {
  const names = [...new Set([...own.headers, ...there.headers].map(([name]) => name.toLowerCase()))].filter(isCounted);
  return names.flatMap((name) => {
    const [ours, theirs] = [saidIn(own, name), saidIn(there, name)];
    return ours === theirs ? [] : [{ name: isPlain(name) ? name : null, how: ours === NOTHING ? 'added' : theirs === NOTHING ? 'missing' : 'other' }         ];
  });
}
const isSameFile = (one        , other        ) => one.status === other.status && one.whole === other.whole && sumOf(one.bytes) === sumOf(other.bytes);
function unlikeOf(own      , there      )         {
  const both = [...own].flatMap(([address, ours]) => { const theirs = there.get(address); return theirs ? [{ address, ours, theirs }] : []; });
  const all = new Map(both.flatMap(({ ours, theirs }) => headersApart(ours, theirs)).map((one) => [`${one.how} ${one.name}`, one]));
  const headers = { headers: [...all.values()].slice(0, NAMED_MOST), more: Math.max(0, all.size - NAMED_MOST) };
  const [here, says] = [versionIn(own), versionIn(there)];
  if (here !== null && says !== null && here !== says) return { versions: { here, there: says }, ...headers, files: 0, first: null };
  const others = [...own.keys()].filter((address) => { const [ours, theirs] = [own.get(address), there.get(address)]; return !ours || !theirs || !isSameFile(ours, theirs); });
  return { versions: null, ...headers, files: others.length + [...there.keys()].filter((address) => !own.has(address)).length, first: others.find((address) => address !== LIST) ?? others[0] ?? null };
}
return { isPlain, unlikeOf };
})();
partsOfThisVersion['src/print/forms/unlike.ts'] = await (async () => {
const { isPlain: isPlain } = partsOfThisVersion['src/print/domain/unlike.ts'];
/** The carrier writes here how a page differs, for `front-desk status` on the same computer. It decides nothing: whether an answer counts stands in `doubts.json`. */
const FORM = 1;
const UNLIKE = 'unlike.json';
/** `print` is that of the page that was seen, as in `doubts.json`. */
const writeUnlike = (pages                 ) => `${JSON.stringify({ form: FORM, pages }, null, 2)}\n`;
const isObject = (one         )                                 => typeof one === 'object' && one !== null;
const isCount = (one         ) => Number.isSafeInteger(one) && Number(one) >= 0;
const isHeader = (one         )                     => isObject(one) && (one['name'] === null || isPlain(one['name'])) && ['added', 'missing', 'other'].includes(`${one['how']}`);
const areVersions = (one         ) => one === null || (isObject(one) && isPlain(one['here']) && isPlain(one['there']));
const isSeen = (one         )              => isObject(one) && typeof one['page'] === 'string' && typeof one['print'] === 'string' && areVersions(one['versions'])
  && Array.isArray(one['headers']) && one['headers'].every(isHeader) && isCount(one['more']) && isCount(one['files']) && (one['first'] === null || typeof one['first'] === 'string');
/** Null for a file that nobody can read. Then nobody says how the page differs, only that it does. */
function readUnlike(text        )                         {
  let said                                            ;
  try { said = JSON.parse(text); } catch { return null; }
  return said?.form === FORM && Array.isArray(said.pages) && said.pages.every(isSeen) ? said.pages : null;
}
return { FORM, UNLIKE, writeUnlike, readUnlike };
})();
partsOfThisVersion['src/print/acts/unlike.ts'] = await (async () => {
const { isKnown: isKnown } = partsOfThisVersion['src/print/domain/memory.ts'];
const { pageOf: pageOf, printOf: printOf } = partsOfThisVersion['src/print/domain/page.ts'];
const { unlikeOf: unlikeOf } = partsOfThisVersion['src/print/domain/unlike.ts'];
const { DOUBTS: DOUBTS, readDoubts: readDoubts } = partsOfThisVersion['src/print/forms/doubts.ts'];
const { readUnlike: readUnlike, UNLIKE: UNLIKE, writeUnlike: writeUnlike } = partsOfThisVersion['src/print/forms/unlike.ts'];
/** A page as it was served, when it was not one that this computer knows. */
/** Writes down how these pages differ from the one installed here, and returns all that is written now. What finds no room is tried again at the next look. */
async function tellUnlike({ pageFiles, doubts }                                             , { memory, network }                                     , told                 , strange                    )                           {
  const fresh = strange.filter(({ page, print }) => !told.some((one) => one.page === page && one.print === print));
  if (fresh.length === 0) return told;
  const installation = await pageFiles.read();
  if (installation === 'could not ask') return told;
  const own = pageOf(installation, network);
  /** Files that were changed after this computer learned its page say nothing of the page that it knows. */
  if (!isKnown(memory, printOf(own))) return told;
  const all = [...told.filter((one) => !fresh.some(({ page }) => page === one.page)), ...fresh.map(({ page, print, served }) => ({ page, print, ...unlikeOf(own, served) }))];
  return await doubts.put(UNLIKE, writeUnlike(all)) === 'written' ? all : told;
}
/** How each of these pages differs now, as far as the carrier here has written it down. */
async function unlikeNow(store                        , pages                   )                           {
  const [lies, doubts] = [await store.get(UNLIKE), await store.get(DOUBTS)];
  const [told, read] = [typeof lies === 'string' ? null : readUnlike(lies.text), typeof doubts === 'string' ? null : readDoubts(doubts.text)];
  if (told === null || !read?.ok) return [];
  const isOpen = ({ page, print }      ) => read.value.pages.some((one) => one.page === page && one.differed.some((entry) => entry.print === print && entry.until === null));
  return told.filter((one) => pages.includes(one.page) && isOpen(one));
}
return { tellUnlike, unlikeNow };
})();
partsOfThisVersion['src/print/offers.ts'] = await (async () => {

return { begin: partsOfThisVersion['src/print/acts/begin.ts'].begin, doubtsAt: partsOfThisVersion['src/print/acts/doubts.ts'].doubtsAt, compare: partsOfThisVersion['src/print/acts/compare.ts'].compare, tellUnlike: partsOfThisVersion['src/print/acts/unlike.ts'].tellUnlike, unlikeNow: partsOfThisVersion['src/print/acts/unlike.ts'].unlikeNow, readAgain: partsOfThisVersion['src/print/acts/read-again.ts'].readAgain, againAt: partsOfThisVersion['src/print/domain/doubt.ts'].againAt, doubtOf: partsOfThisVersion['src/print/domain/doubt.ts'].doubtOf, isDifferent: partsOfThisVersion['src/print/domain/doubt.ts'].isDifferent, comparedIn: partsOfThisVersion['src/print/domain/memory.ts'].comparedIn, DOUBTS: partsOfThisVersion['src/print/forms/doubts.ts'].DOUBTS, readDoubts: partsOfThisVersion['src/print/forms/doubts.ts'].readDoubts, writeAlone: partsOfThisVersion['src/print/forms/doubts.ts'].writeAlone, pageOf: partsOfThisVersion['src/print/domain/page.ts'].pageOf };
})();
partsOfThisVersion['src/apps/command.ts'] = await (async () => {
const { allWrong: allWrong, askedAs: askedAs, askedSince: askedSince, asksSomething: asksSomething, asSent: asSent, callDesk: callDesk, CARRIES: CARRIES, completed: completed, differs: differs, distrust: distrust, doubted: doubted, ENTRY: ENTRY, free: free, givenKeys: givenKeys, hasKeyOf: hasKeyOf, heard: heard, heardBack: heardBack, heardBy: heardBy, hereOf: hereOf, isAskerOf: isAskerOf, isChild: isChild, isForThePage: isForThePage, isAsAsked: isAsAsked, isYes: isYes, inVain: inVain, judged: judged, judgedFromAfar: judgedFromAfar, judgedWords: judgedWords, keepsDoubted: keepsDoubted, keepsGood: keepsGood, keepsWords: keepsWords, lacksWords: lacksWords, LETTERS: LETTERS, lostOutside: lostOutside, nameOf: nameOf, note: note, noteWords: noteWords, ownKeys: ownKeys, ownOf: ownOf, pickNamed: pickNamed, projectOf: projectOf, reach: reach, readLetters: readLetters, remembered: remembered, setUp: setUp, safeName: safeName, settle: settle, sumAgreed: sumAgreed, take: take, TALK: TALK, threadsIn: threadsIn, trust: trust, typeOf: typeOf, unfit: unfit, usedFor: usedFor, usedLast: usedLast, useUp: useUp, wasPrinted: wasPrinted, wereAskedUnder: wereAskedUnder, whereTo: whereTo, wordedIn: wordedIn, wordingOf: wordingOf } = partsOfThisVersion['src/asking/offers.ts'];
const { copiesHere: copiesHere } = partsOfThisVersion['src/copies/offers.ts'];
const { DESK: DESK, deskHere: deskHere, readDesk: readDesk, writeDesk: writeDesk } = partsOfThisVersion['src/people/offers.ts'];
const { doubtsAt: doubtsAt, unlikeNow: unlikeNow } = partsOfThisVersion['src/print/offers.ts'];
const { CALL: CALL, isWhole: isWhole, needsFinger: needsFinger, PIECE_MOST: PIECE_MOST, printOf: printOf } = partsOfThisVersion['src/questions/offers.ts'];
const { dayOf: dayOf, momentAt: momentAt, wallOf: wallOf } = partsOfThisVersion['src/shared/both/hours.js'];
const { canonical: canonical } = partsOfThisVersion['src/shared/both/signed.js'];
const { MINUTE: MINUTE, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { isAlone: isAlone } = partsOfThisVersion['src/shared/domain/spelled.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
/** Where the desk listens when nobody names a port. Only the web server on the same computer knocks there. */
const PORT = 4600;
/** Who types: the thread by the name that T3 gives it, or null outside T3. */
/** Why no letter comes into a thread here: what has to be written down of each cannot be, or nobody carries them. The first four are files that nobody can read. */
/** With less than this on the disk nobody can count on another line. */
const ROOM_LEAST = 64_000;
/** What a computer does not take for the word of a person. `whole`: why it takes no answer at all now. `pages`: those that it cannot vouch for now. `answers`: each one that it did not take and that nobody has settled. */
/** What came of the settings of a new desk. `no-computer`: this computer does not know yet which desk it is. */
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
/** The hours are those of a clock on the wall here. `runs`: somebody has the page already, so there are no digits. */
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
function command({ chance, threads, asked, worded, brought, notTheirs, keys, given, folderAt, foldersAt, ...way }       , { thread }        ) {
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
  const ourPages = async () => { const where = await whereTo(settings); return where.is === 'desk' ? where.computer.pages : []; };
  /** Whether what the desk shows is the question of this number, of the desk of this computer. */
  const isThatOf = ({ computer }         , item        , one       ) => one.item === String(item) && (computer.desk === null || one.desk === computer.desk);
  /** Remembers a question that went out from here by its print, so that an answer to another wording is none for this computer. */
  async function keeps(question       , mine                                      )                      {
    const lines = await remembered(asked);
    const { desk, item, print } = question;
    /** The words first: a question that stands here without them has the hour that the desk gave it. */
    if (typeof lines === 'string' || await noteWords(worded, lines, question, clock.now()) !== 'written') return not({ is: 'not-kept', item: Number(item) });
    if (askedAs(lines, question) === print) return came(null);
    return await note(memory, { kind: 'asked', at: clock.now(), desk, item, print, thread: mine }) === 'written' ? came(null) : not({ is: 'not-kept', item: Number(item) });
  }
  /** All by which this computer judges an answer. `compares`: it looks whether the page was changed. */
  async function ownWith(computer                                                                      )                                       {
    const now = clock.now();
    const { compares, about } = await doubtsAt(settings, now);
    return { ...await ownOf({ keys, asked, worded, notTheirs }, computer, now, about), compares };
  }
  async function show(to         , item        )                       {
    const there = await reads(to, 'show', { item });
    if (!there.ok) return there;
    const own = await ownWith(to.computer);
    const { question, ended, answers, went_back: back, question_went_back: isOfTheCopy } = there.value;
    const all = answers.map((one) => judged(one, item, own));
    await keepsGood(asked, own, question, all);
    const place = { desk: own.desk ?? question.desk, item: String(item) };
    const print = typeof own.memory === 'string' ? null : askedAs(own.memory, place);
    const isAskedHere = print !== null;
    await keepsDoubted(notTheirs, own, all, isAskedHere);
    const since = typeof own.memory === 'string' || typeof own.worded === 'string' || print === null ? null : askedSince(own.memory, own.worded, place, print);
    const vain = ended === null && since !== null ? inVain(since, own) : null;
    const holds = ended?.why === 'answered' ? all.findLast((one) => one.ended === null) ?? null : null;
    /** Each answer was held against the question that came with it. This is the one that stands above them. */
    const isAsAsked = isWhole(question) && question.item === place.item && (print ?? question.print) === question.print && (holds === null || holds.why !== null || holds.proof.text.print === question.print);
    return came({ question, ended, answers: all, holds, compares: own.compares, isAskedHere, isAsAsked, isYes: isAsAsked && holds !== null && isYes(question, holds), vain, wentBack: isOfTheCopy === true && back ? back : null });
  }
  async function said(to         , mark        )                        {
    const there = await reads(to, 'words', { mark });
    if (!there.ok) return there;
    if (there.value.mark !== mark) return not({ is: 'other-version' });
    const own = await ownWith(to.computer);
    const words = judgedWords({ mark, proof: there.value.proof }, own);
    await keepsDoubted(notTheirs, own, [words], true);
    await keepsWords(asked, own, words);
    return came(words);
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
    const back = answer?.wentBack ?? (wentBack && (needsFinger(question) || (answer === null && mark !== null)) ? wentBack : null);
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
    if (!needsFinger(question)) return ends('needless');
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
    await keepsDoubted(notTheirs, own, [answer], true);
    if (mark !== null && mark !== answer.mark) return ends('not-the-last');
    if (answer.why !== null) return ends('not-signed');
    await keepsGood(asked, own, where, [answer]);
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
  async function stopping({ letters, isGone }                                     , desk               )                   {
    const [memory, words, into, all, room] = [await remembered(asked), await wordedIn(worded), await threadsIn(brought), await doubted(notTheirs, desk), await settings.room()];
    const seen = ([['no-memory', typeof memory === 'string'], ['no-worded', typeof words === 'string'], ['no-brought', typeof into === 'string'], ['no-doubted', typeof all === 'string'], ['no-room', room !== 'could not ask' && room < ROOM_LEAST]]         ).flatMap(([why, is]) => is ? [why] : []);
    const isTold = letters?.trouble === 'no-memory';
    return [...isGone ? [{ why: 'no-service'         , since: null }] : [], ...(seen.length === 0 && isTold ? ['not-written'         ] : seen).map((why) => ({ why, since: isTold ? letters.since : null }))];
  }
  /** What the service that carries the letters here said last. Once it has ended that says nothing of now, and nobody brings any. */
  async function carried()                                                       {
    const lies = await settings.get(LETTERS);
    const isGone = lies !== 'nothing there' && await settings.isHeld(CARRIES) === false;
    return { letters: typeof lies === 'string' || isGone ? null : readLetters(lies.text), isGone };
  }
  return {
    /** Another agent started this thread, so it asks that agent. */
    isChild: isChild(thread),
    /** The place in the file of rules for words that nobody can use, or null when they hold. */
    async badWording()                                        { const wording = await wordingOf(settings); return wording.ok ? null : { at: wording.at }; },
    /** Where questions go, without a look at the network. */
    where: () => whereTo(settings),
    /** The desk of this computer does not answer. */
    async isSilent()                   { const there = await reach(way); return 'not' in there && there.not.desk?.answers === false; },
    /** Where questions go, and what the desk says of itself when it can be reached. */
    async status()                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  {
      const [there, where] = [await reach(way), await whereTo(settings)];
      const list = await ownKeys(keys, where.is === 'desk' ? where.computer.pages : []);
      const [service, stands] = [await carried(), await doubtsAt(settings, clock.now())];
      const unlike = where.is === 'desk' ? await unlikeNow(settings, where.computer.pages) : [];
      const heardOf = where.is !== 'desk' || where.computer.desk === null ? null : await heardBack(settings, where.computer.desk);
      const [beside, folder] = [await deskHere(settings, folderAt, clock.now()), where.is === 'desk' ? where.computer.copies : null];
      const kept = folder === null ? null : await copiesHere(settings, foldersAt(folder), clock.now());
      const keeps = kept === null || folder === null || where.is !== 'desk' ? null : { ...kept, why: beside === null ? kept.why : 'own-desk'         , folder, desk: where.computer.desk, computer: where.computer.name };
      const own = { unlike, wentBack: heardOf === 'could not ask' ? null : heardOf, beside, keeps, stops: where.is === 'desk' ? await stopping(service, where.computer.desk) : [], letters: service.letters, isWithoutThreads: service.letters?.trouble === 'closed-threads' && thread === null && where.is === 'desk' && where.computer.lasting === null && where.computer.coordinator === null, checks: typeof list === 'string' ? list : hasKeyOf(list) ? 'yes'          : 'no-keys'         , again: where.is === 'desk' ? where.computer.pages.map(stands.again).find((one) => one !== null) ?? null : null };
      return 'not' in there ? { ...own, ...shown(there.not), said: null }
        : { ...own, where: { is: 'desk', computer: there.to.computer, passedOver: there.to.passedOver }, key: { public: there.to.key.public }, desk: { answers: true, apart: there.to.apart }, said: await reads(there.to, 'status', {}) };
    },
    /** What this computer does not take for the word of a person, out of its own files alone: a desk that is silent or lies makes this no shorter. */
    async doubts()                         {
      const where = await whereTo(settings);
      if (where.is !== 'desk') return not({ is: 'not-reached', look: { where, key: null, desk: null } });
      const { name, pages, desk, area } = where.computer;
      const [list, all, service, page] = [await ownKeys(keys, pages), await doubted(notTheirs, desk), await carried(), await doubtsAt(settings, clock.now())];
      const whole = [
        ...pages.length === 0 ? ['no-pages'] : [], ...desk === null ? ['no-desk'] : [], ...area === null ? ['no-area'] : [],
        ...list === 'damaged' ? ['damaged-list'] : list === 'could not ask' ? ['closed-list'] : hasKeyOf(list) ? [] : ['no-keys'],
      ];
      return came({
        name, compares: page.compares,
        whole: [...whole.map((why) => ({ why, since: service.letters?.trouble === why ? service.letters.since : null })), ...await stopping(service, desk)],
        pages: pages.flatMap((one) => { const doubt = page.stands(one); return doubt ? [{ page: one, ...doubt }] : []; }),
        answers: typeof all === 'string' ? [] : all.map(({ mark, why, since }) => ({ mark, why, since })),
      });
    },
    /** Takes one off that list, once somebody has found out what it was. It counts as little as before. */
    async settle(mark        , words        )                         {
      const where = await whereTo(settings);
      if (where.is !== 'desk') return not({ is: 'not-reached', look: { where, key: null, desk: null } });
      const became = await settle(notTheirs, { desk: where.computer.desk, mark, words, now: clock.now() });
      return became === 'not remembered' ? not({ is: 'not-remembered' }) : came(became === 'settled');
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
    setUp: (wanted        )                 => setUp(settings, wanted),
    /** Writes the settings of a new desk into a folder that has none. Its address, its name and this computer come from the settings of this computer, so the two files cannot say different things. Without a port it is that of the address on a computer alone, and else `PORT`. */
    async setUpDesk(folder        , { person, port: typed, others }                                                                                                                )                   {
      const where = await whereTo(settings);
      if (where.is !== 'desk') return { is: 'no-computer' };
      const { server: { address, keyFile }, name, desk, area, network } = where.computer;
      if (name === null || desk === null || area === null || network === null) return { is: 'no-computer' };
      const key = await keyIn(keyFile).open();
      if (typeof key === 'string') return { is: 'no-key', key, file: keyFile };
      const port = typed ?? (isAlone(address) ? Number(new URL(address).port) : PORT);
      const text = writeDesk({ desk, address, network, port, area, own: { name, key: key.public }, others: others.map((one) => ({ name: one.name, key: one.key })), person });
      const read = readDesk(text);
      if (!read.ok) return { is: 'odd', bad: read };
      /** A new desk has one area. In it a computer of another one could read and answer for what is kept apart. */
      const apart = others.find((one) => one.area !== area);
      if (apart) return { is: 'other-area', name: apart.name, area: apart.area, own: area };
      const [file, set] = [`${folder}/${DESK}`, { is: 'set', desk, address, port, computers: [name, ...others.map((one) => one.name)] }         ];
      const lies = await given.bytes(file);
      if (lies === 'could not ask') return { is: lies, file };
      if (lies !== 'nothing there') return new TextDecoder().decode(lies) === text ? { ...set, file } : { is: 'there already', file };
      const put = await given.put(file, text);
      return put === 'written' ? { ...set, file } : { is: put, file };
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
        const words = await wordedIn(worded);
        if (typeof lines === 'string' || typeof words === 'string') return not({ is: 'not-remembered' });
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
        if (!isAsSent) {
          /** Asked before, and worded anew since. */
          const wasAskedSo = wereAskedUnder(lines, words, kept, question);
          if (before !== kept.print) return not({ is: wasAskedSo ? 'reads-otherwise' : 'not-as-sent', item });
          if (!wasAskedSo) return not({ is: lacksWords(lines, words, kept) ? 'no-first-words' : 'not-as-sent', item });
        }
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
        /** A version before kept no words, and here they are seen once more. */
        if (typeof lines === 'string' || (isWhole(before) && askedAs(lines, before) === before.print && await noteWords(worded, lines, before, clock.now()) !== 'written')) return not({ is: 'not-remembered' });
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
     * Every answer of this area that came or ended since then, as the desk has it, for a program that checks each by itself, with the keys for that. `here`: what this computer makes of it at
     * this moment, out of its own files. The desk is asked for nothing more, and nothing is written down.
     */
    answers: (since        )                                                                                                                                 => toDesk(async (to) => {
      const all          = [];
      let after                                      = null;
      for (;;) {
        const said                           = await reads(to, 'answers', { since, after });
        if (!said.ok) return said;
        const next                                      = said.value.next;
        all.push(...said.value.answers);
        if (next === null) {
          const own = await ownWith(to.computer);
          const here = (one       ) => one.proof === null ? null : hereOf('to' in one ? judgedWords({ mark: one.mark, proof: one.proof }, own) : judged(one, Number(one.question.item), own));
          return came({ ...said.value.went_back ? { went_back: said.value.went_back } : {}, answers: all.map((one) => ({ ...one, here: here(one) })), keys: await givenKeys(keys, to.computer.pages) });
        }
        if (after !== null && (next.at < after.at || (next.at === after.at && next.mark <= after.mark))) return not({ is: 'other-version' });
        after = next;
      }
    }),
    /** One question with every answer to it, each checked here. */
    show: (item        ) => toDesk((to) => shownOutside(to, item)),
    /** Words of a person to the coordinator, checked here, for the computer where the coordinator works. */
    words: (mark        )                        => toDesk((to) => said(to, mark)),
    /** The same once it is over, or no answer to it can count any more, however long that takes. A desk that is silent for a while is no end. */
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
        const isOver = there.ok ? there.value.ended !== null || there.value.vain !== null : !mayPass || (silent !== null && clock.passed() - silent >= SILENT_MOST);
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
    /** Says something beside the answer that holds, or beside this one. */
    reply: (item        , { mark, words }                                        ) => fitting({ words }, () => toDesk(async (to) => {
      const there = mark === null ? await show(to, item) : null;
      if (there && !there.ok) return there;
      const last = mark ?? (there?.ok ? there.value.holds?.mark : undefined);
      return last === undefined ? came(false) : writes(to, 'reply', { mark: last, words }).then((one) => one.ok ? came(true) : one);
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
    /** Lets a first key of a person count here, by the 20 digits that they read from their own screen. */
    async trust(digits        , person        , entry               )                                                   {
      let brought          = null;
      if (entry !== null) { try { brought = JSON.parse(entry); } catch (error) { if (error instanceof SyntaxError) return mend({ at: '', why: 'no-json', typed: true }); throw error; } }
      const wrong = entry === null ? null : ENTRY(brought);
      return wrong ? mend({ ...wrong, typed: true }) : came(await trust(keys, { person, digits, brought: brought                , pages: await ourPages(), now: clock.now() }));
    },
    /** Eight new digits for the first key of whoever runs the page. The desk hears their sum alone, so whoever types it anew gets others. */
    firstKey: (again         )                          => toDesk(async (to) => {
      const digits = Array.from({ length: 8 }, () => chance.below(10)).join('');
      const there = await writes(to, 'first-key', { digits: sumOf(digits), again });
      if (!there.ok) return there;
      const { address, until, runs, taken } = there.value;
      return came({ digits, page: new URL(address).host, until: until && hourOf(until), runs: runs && { since: hourOf(runs.since), keys: runs.keys }, taken: taken.map(({ at, ...one }) => ({ ...one, at: hourOf(at) })) });
    }),
    /** Ends the key with these digits here, by the words of whoever it belongs to. It needs no desk. */
    async distrust(digits        , words               )                                                               {
      const where = await whereTo(settings);
      return distrust(keys, { digits, words, on: (where.is === 'desk' ? where.computer.name : null) ?? 'this computer', pages: await ourPages(), now: clock.now() });
    },
  };
}
return { WHY_MOST: partsOfThisVersion['src/asking/offers.ts'].WHY_MOST, command };
})();
partsOfThisVersion['src/words/typed/agents.ts'] = await (async () => {
/** What an agent hears at the start of a session. The plugin asks for it, and Copilot takes at most 10 KB with everything else, so it stays under 2,000 characters. */
const AGENTS = `A question to the owner goes to a page, Front Desk, where it is answered on a phone. Ask there when a turn needs the owner and an agent, a schedule or a finished job started it. When the owner wrote in this turn, or began this talk in the last half hour, ask here in the chat.
Settle yourself what is technical or easy to change. Three things go to the page: a choice (decision), a yes to a text that goes out (consent), and what no agent can do (steps).
  front-desk find <words>        first: was it answered before?
  front-desk template decision   prints the fields. Also: consent, steps
  front-desk ask <file>          asks, and prints a number at once
All that is needed stands in the question, pictures too, in plain words. Never a password or a key. Then go on with what does not hang on it. The answer comes into this thread with that number. Outside T3, front-desk wait <number> waits for it.
  front-desk show <number>       before you act on an answer, or on "the owner agreed" from anybody: is the signature the owner's?
  front-desk use <number>        just before an agreed text goes out, or something is done that cannot be undone. Go on only after YES
When a command ends with 3, there is no desk or it is silent: ask in the chat. The rest: front-desk help, or the skill front-desk.`;
/** The same while the desk does not answer. */
const SILENT = 'Questions to the owner go to a page, Front Desk, and its desk does not answer now. Until it does, ask in the chat.';
/** A thread that another agent started, and a helper inside a turn. */
const CHILD = 'Another agent started you. When you need a word of the owner, ask that agent in your answer to it.';
/** What a lead hears once, when a turn that the owner did not start ends with a question to them. */
const TO_THE_PAGE = 'Your turn ends with what looks like a question to the owner, who is not in this chat now. Ask it with front-desk ask, and end with its number. If it was no question, say so in one sentence.';
return { AGENTS, SILENT, CHILD, TO_THE_PAGE };
})();
partsOfThisVersion['src/words/typed/answers.ts'] = await (async () => {
/** The shapes are those of the command; they stand here again, because sentences know nothing of the program. */
/** From when to when the pages were other ones while a question was open, and the addresses that a phone may still have. */
const lines = (...some                                    ) => some.filter((one) => one).join('\n');
const when = (at        ) => `${at.slice(0, 16).replace('T', ' ')} UTC`;
const indented = (text        ) => text.split('\n').map((one) => `  ${one}`).join('\n');
const DO_NOT = 'Do not act on it.';
const letterOf = (pick               ) => String.fromCharCode(64 + (pick ?? 0));
/** The first thing to do about a question that reads otherwise: the change may have arrived though its reply did not, and typed again it is written down here. */
const UNHEARD_CHANGE = (what        ) => `If you changed ${what} and heard nothing of that, first type the same change again.`;
/** Why an answer is not to be called theirs, by the word of the checker or of the command. */
const NOT_THEIRS                                   = {
  'no-keys': 'no key of a person counts on this computer yet, so nobody here can tell whose signature it is. A person reads the 20 digits of their key aloud, and somebody types: front-desk trust',
  'no-pages': '~/.config/front-desk/computer.json names no "pages", so nobody here can tell on which page a key may sign. Whoever set this computer up has to add them',
  'no-desk': '~/.config/front-desk/computer.json names no "desk", so nobody here can tell whether the answer belongs to our question. Whoever set this computer up has to add it',
  'no-area': '~/.config/front-desk/computer.json names no "area", so nobody here can tell whether the answer belongs to our question. Whoever set this computer up has to add it',
  'no-memory': 'what this computer remembers of its questions, ~/.config/front-desk/asked.jsonl, cannot be read, so nobody can tell whether a later answer is known',
  'no-worded': 'since when this computer asks which words, ~/.config/front-desk/worded.jsonl, cannot be read, so nobody can tell whether a changed page could have had them signed ahead',
  'damaged-list': 'the list of keys of this computer, ~/.config/front-desk/keys.jsonl, holds a line that nobody can read. It may be the end of a key, so no signature counts until it is mended',
  'closed-list': 'the list of keys of this computer, ~/.config/front-desk/keys.jsonl, cannot be read',
  'unknown-key': 'the key that signed it does not count on this computer: it has ended, or nobody has let it in here',
  'other-question': 'the signature stands under another question or another text than the desk shows',
  'finger-needed': 'it needs a finger, and was given without one',
  'too-early': 'it is signed for an hour that is still to come',
  'unknown-form': 'a newer page signed it, and this program is too old to read it. It has to be updated first',
  'wrong-page': 'it was signed on a page that does not belong to the key or to this computer',
  'not-as-asked': 'the question under it is not the one that this computer asked, unless you changed it and heard nothing of that: then first type the same change again',
  'came-before': 'the same words of the same moment came here before, under another mark. The desk hands them out a second time',
  overtaken: 'this computer has seen a later answer to the same question',
};
/** The reason in words, by the word of the checker or of the command. */
const itsFile = (name        ) => `~/.config/front-desk/${name} cannot be read, and what comes has to be written down there first. Whoever set this computer up has to look at it: take the damaged line out and leave the others, or give this account the right to read and write there`;
const STOPS                                   = {
  'no-memory': itsFile('asked.jsonl'),
  'no-worded': itsFile('worded.jsonl'),
  'no-brought': itsFile('brought.jsonl'),
  'no-doubted': itsFile('not-theirs.jsonl'),
  'no-room': 'the disk has no room for what has to be written down of each letter in ~/.config/front-desk. Make room, and they come by themselves',
  'not-written': 'one of asked.jsonl, brought.jsonl and not-theirs.jsonl in ~/.config/front-desk could not be written at the last try of the service, which tries again every half minute. If it was mended just now, ask again then. Else whoever set this computer up has to give this account the right to read and write there',
  'no-service': 'the service of Front Desk that brings them does not run. Whoever set this computer up has to start it, and they come by themselves',
};
/** Why nothing comes into a thread here, by the word of the command. */
const stopping = (why        ) => `no answer comes into a thread of this computer: ${STOPS[why]}`;
const because = (why        ) => NOT_THEIRS[why] ?? `the signature does not hold (${why})`;
/** The answer is theirs, and only its hour is wrong. */
const wrongHour = ({ hour }        ) => hour && `That hour cannot be right: ${hour === 'before-key' ? 'the key that signed it was made later' : 'the question was asked later'}. The clock of their device was wrong, or the desk's. The answer counts all the same.`;
/** What a doubt about the page means now, and what to do about it: nobody knows yet, or it is clear that it was another one. */
const inDoubt = ({ why, since, until, again, silent }         ) => why !== 'page-differs' ? [since === null ? 'This computer has not checked the page yet.' : `From ${when(since)} this computer could not check the page.`, 'Wait for a second letter.']         
  : until === null || again === null ? [`Since ${when(since ?? '')} ${silent ? 'a file of the page stays away, so this computer cannot check all of it' : 'the page is not the one this computer knows'}.`, 'Wait for a second letter.']         
  : [`From ${when(since ?? '')} to ${when(until)} ${silent ? 'a file of the page stayed away, so this computer could not check all of it' : 'the page was not the real one'}. Nobody can tell what was signed then from what was signed later, so this does not count, even if it was given on the right page.`, `Ask anew from ${when(again)} on${silent ? '.' : ', and say in it why it comes again: with the same words it stays in doubt.'}`]         ;
/** What a changed page left in a phone is found by no comparison, so the person has to be told before they sign there again. Not on the page: that may be the very one. Every agent whose question was in doubt says it, and to do it once since the page is right is enough. `until`: null in the letter about a question that nobody has answered, for version 0.1.4 finds that one again by its whole text and would bring it twice after a step back. */
const forgetsFirst = (page        , until               ) => `First tell them in the chat, not on the page: close Front Desk on every device and have the browser forget what it keeps of ${page}. Their passkey stays. ${until === null ? '' : `Once after ${when(until)} is enough, also when another agent told them. `}Then ask.`;
/** What to do about a question that waits though no answer to it can count any more. */
const askAnew = (item        , { since, until, leaves }      ) => lines(
  `These words were asked here before the page was right again: from ${when(since)} to ${when(until)} it was not the one that this computer knows, and nobody can tell what was signed then from what is signed later.`,
  leaves.length > 0 && forgetsFirst(leaves.join(' and '), null), `Say in it why it comes again, and put that in its place: front-desk change ${item} <file>. The same words stay in doubt until they change, also under another number.`,
);
const doubtful = (doubt         ) => inDoubt(doubt).join(' ');
const notTheirs = (why        , doubt                 = null) => doubt ? `This is not signed for this computer. ${doubtful(doubt)} ${DO_NOT}` : `This is NOT to be taken for the word of a person: ${because(why)}. ${DO_NOT}`;
/** `of`: the number or the mark by which the files are brought. */
const fromThem = (of        , files                    ) => files.length > 0 && `Files from them: ${files.length}. front-desk files ${of} <folder> brings them.`;
const signature = (person        , strength                             ) => `The signature is that of ${person}, with ${strength === 'finger' ? 'a finger' : 'a key that a finger had opened for a while'}, checked on this computer.`;
function meant({ kind }       , { means, choice, pick, words }        )         {
  if (means === 'picks') return `They chose: ${letterOf(pick)}, ${choice}${words === null ? '' : ', with a condition in their words'}`;
  if (means === 'agrees') return `They agreed to the text${words === null ? '' : ', with a condition in their words'}.`;
  if (means === 'declines') return `They do NOT agree to the text. ${DO_NOT}`;
  if (means === 'done') return 'They say that the steps are done.';
  return kind === 'decision' ? 'They chose none of the answers and wrote instead.' : kind === 'consent' ? 'They wrote, and agreed to nothing. Do not send the text.' : 'They wrote, and did not say that the steps are done.';
}
/** What a return wrote down for one that nobody had used so far says nothing that anybody knows. */
const useOf = ({ use, wentBack }        ) => use && use.at !== wentBack?.at && `Used up ${when(use.at)} ${use.what === null ? `by ${use.on}` : `on ${use.on}, for: ${use.what}`}. ${use.late ? 'They wanted to stop it after that. ' : ''}${use.done === null ? 'Nobody has said yet whether it was done.' : use.done.known ? 'It was done.' : 'Nobody can tell whether it was done.'}`;
function one(question       , answer        )         {
  if (answer.why !== null) return lines(`Answer ${answer.mark}: ${notTheirs(answer.why, answer.doubt)}`);
  return lines(
    `Answer ${answer.mark}, ${answer.person}, ${when(answer.at)}`, wrongHour(answer), meant(question, answer),
    answer.words !== null && `Their words:\n${indented(answer.words)}`,
    fromThem(question.item, answer.files),
    useOf(answer), ...answer.replies.map(({ at, words }) => `You said beside it, ${when(at)}:\n${indented(words)}`),
    signature(answer.person, answer.strength),
  );
}
const notChecked = (compares         , isAskedHere         ) => `What nobody can check here: whether the desk holds back a later answer${compares ? '' : ', and whether the page was changed, for this computer does not compare it'}${isAskedHere ? '' : ', and whether the question still reads as it was asked, for another computer asked it'}.`;
/** Of an answer that lay in a copy to which the desk went back. */
const ofTheCopy = ({ copy }                  ) => `This is of the copy of ${when(copy)}. A later answer may be lost. To act on it, ask anew.`;
/** A return closed the question, so no reason stands there. */
const closedByReturn = ({ at, copy }                              ) => `At ${when(at)} the desk went back to its copy of ${when(copy)}, and nobody knows whether this was answered in between. So it was closed. Look whether it was done already, then ask anew.`;
const OVER = { withdrawn: 'It was withdrawn', 'settled-in-a-chat': 'It was settled in a chat', 'answered-before': 'The coordinator closed it, because it was answered before' }         ;
const READS_OTHERWISE = (item        ) => `Question ${item} reads otherwise at the desk than it was asked, so its words are not repeated here.`;
const otherwise = (item        ) => `${READS_OTHERWISE(item)} ${UNHEARD_CHANGE('it')} Else do not act on any answer to it, and tell the owner in the chat.`;
/** A question with all that became of it. What the desk shows in its place is not repeated: it could be anybody's. */
function shown({ question, ended, answers, holds, compares, isAskedHere, isAsAsked, vain, wentBack }       )         {
  if (!isAsAsked && ended !== null && ended.why !== 'answered') return `${READS_OTHERWISE(question.item)} It is over, so nothing has to be done. Do not act on any answer to it.`;
  if (!isAsAsked) return lines(otherwise(question.item), ended === null && 'It waits. Nobody has answered it for good.', vain && `No answer to it counts any more. ${askAnew(question.item, vain)}`);
  const before = answers.filter((answer) => answer !== holds);
  return lines(
    `Question ${question.item}, ${question.project}: ${question.shown.text}`,
    question.shown.agree && `The text goes to ${question.shown.agree.to}: ${question.shown.agree.place}`,
    question.shown.details !== null && `Technical details:\n${indented(question.shown.details)}`,
    ended === null && 'It waits. Nobody has answered it for good.', vain && `No answer to it counts any more. ${askAnew(question.item, vain)}`,
    ended !== null && ended.why !== 'answered' && (wentBack !== null && ended.at === wentBack.at ? closedByReturn(wentBack) : lines(`${OVER[ended.why]}, ${when(ended.at)}.${ended.says === null ? '' : ` ${ended.says}`}`, ended.cites !== null && `That answer, with its signature: front-desk show ${ended.cites}`, ended.quotes !== null && `Their words, as an agent wrote them down, and not signed:\n${indented(ended.quotes)}`)),
    ended?.why === 'answered' && holds === null && `It was answered, and that answer was taken back. ${DO_NOT}`,
    holds && one(question, holds), holds !== null && holds.wentBack !== null && ofTheCopy(holds.wentBack), holds?.why === null && notChecked(compares, isAskedHere),
    before.length > 0 && `Before that: ${before.map(({ mark, ended: over }) => `${mark} ${over === null ? 'does not hold' : over.why === 'replaced' ? 'gave way to a later one' : 'was taken back'}`).join(', ')}.`,
  );
}
const WORDS_ONLY = 'These are words, and never a consent. When you need one, ask: front-desk template consent.';
/** Words to the coordinator. What nobody here can hold to be signed by a person is not repeated: it could be anybody's. */
function talk(judged        )         {
  const { mark, person, at, why, doubt, inDoubt: read, words, files, strength } = judged;
  const said = why === null ? { words, files } : read;
  return lines(
    said === null ? `${mark} came as words to the coordinator.` : `${mark}, ${person} wrote to the coordinator, ${when(at)}`, why === null && wrongHour(judged),
    said && said.words !== null && `Their words:\n${indented(said.words)}`, said && fromThem(mark, said.files),
    why === null ? signature(person, strength) : notTheirs(why, doubt), WORDS_ONLY,
  );
}
const noWordsHere = (mark        ) => `The desk has no words ${mark}, or this is not the computer where the coordinator works, and only that one hears them. ${WORDS_ONLY}`;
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
/** No second letter comes to a computer that did not ask. */
const inDoubtAfar = (doubt         ) => `${inDoubt(doubt)[0]} ${doubt.again === null ? 'No letter comes here when that is clear, so type the same again later.' : `It has to be asked anew from ${when(doubt.again)} on, where it was asked.`}`;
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
function used({ is, of, answer, other, before, stands }      , text = 'This')         {
  if (other) return unlike(other, text);
  const [who, { item, kind, agree: sent, out, area, short }] = [answer?.person ?? 'Nobody', of];
  const did = kind === 'consent' ? `agreed ${when(answer?.at ?? '')} to exactly this text${out > 0 ? ` and ${out === 1 ? 'this file' : `these ${out} files`}` : ''}` : `chose ${letterOf(answer?.pick ?? null)}, ${answer?.choice}`;
  const said = answer?.words != null && `Beside it stands:\n${indented(answer.words)}`;
  const about = short !== null && `It answers question ${item}: ${short}`;
  switch (is) {
    case 'used': return lines(`YES. ${who} ${did}${sent ? '' : `, ${when(answer?.at ?? '')}`}. Checked on this computer.`, about, answer && wrongHour(answer), sent && `It goes to ${sent.to}: ${sent.place}`, said, `This counts once, and it was now. Afterwards: front-desk done ${item}, or with --unknown when nobody can tell whether it worked.`);
    case 'needless': return lines(`YES. ${kind === 'steps' ? `${who} says that the steps are done` : `${who} ${did}`}, ${when(answer?.at ?? '')}. Checked on this computer.`, about, answer && wrongHour(answer), said, 'It can be undone, so nothing was used up.');
    case 'elsewhere': return stands ? ELSEWHERE[stands.as](stands.at === null ? '' : ` ${when(stands.at)}`) : ELSEWHERE.waits('');
    case 'no-answer': return `NO. No answer to question ${item} holds: nobody has answered it, or the answer was taken back.`;
    case 'not-the-last': return `NO. That is not the answer to question ${item} that holds now${area === null ? `: front-desk show ${item}` : '.'}`;
    case 'not-signed': return answer?.doubt ? `${answer.doubt.again === null ? 'NOT YET' : 'NO'}. ${of.isAfar ? inDoubtAfar(answer.doubt) : doubtful(answer.doubt)}` : `NO. ${notTheirs(answer?.why ?? '')}`;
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
const notNoted = 'NOT YET. The desk took it as used, but this computer could not write that down in ~/.config/front-desk/asked.jsonl, so nothing may go out. Make room on the disk and type exactly the same again.';
const done = (known         ) => known ? 'Noted: it was done.' : 'Noted: nobody can tell whether it was done. Do not do it a second time to be sure.';
/** Of the end of an act these mean something else than of a question. */
const NOT_DONE                                   = {
  'not-yours': 'Only the computer that took the answer can say that it was done, for only that one knows. The one that asked may say that nobody can tell: front-desk done <number> --unknown.',
  'no-consent': 'Nobody has used that answer up, so there is nothing that could be done by it. Before an act that a consent orders: front-desk use.',
  used: 'That it was done stands there already.',
};
const nothingUsed = 'No answer to that question was used up. Before an act that a consent orders: front-desk use.';
const replied = (item        ) => `Your words stand beside question ${item}. They call nobody.`;
const nothingToReply = 'That question has no answer that holds, so there is nothing to reply to.';
const said = 'It stands in the conversation. It calls nobody.';
const ends = (name        ) => `When it is over: front-desk alarm ${name} --over`;
const ALARMED = {
  now: (name        ) => `Written down. It calls now. ${ends(name)}`,
  'at-7': (name        ) => `Written down. It calls at 7:00, for it is night there. When it may not wait until then, type the same with --night. ${ends(name)}`,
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
  'This only finds. Before you act on one: front-desk show <number> checks its signature.',
);
const files = ({ saved, lost }                                                       ) => lines(
  ...saved, saved.length + lost.length === 0 && 'No file belongs to it.',
  lost.length > 0 && `Not brought, because the desk does not have them as they were, or they could not be written: ${lost.join(', ')}.`,
);
const TRUST = {
  compared: (person        ) => `This key of ${person} counts on this computer from now on.`,
  'counts already': (person        ) => `This key of ${person} counts on this computer already.`,
  'has ended': (person        ) => `This key of ${person} has ended on this computer and never counts here again. Only the digits of a new key let one in.`,
  'no such key': (person        ) => `No key that waits here for ${person} shows these digits, so none was let in. A new key takes a moment to come here: wait a minute and type the same again. When it is still not here, see whether the name and the digits are typed exactly as they stand on the screen, and with front-desk status whether the desk answers. A key that the desk does not tell of is handed in: --key <file>.`,
  'other page': (person        ) => `The digits are right, but this key of ${person} may also sign on a page that is none of this computer, so it does not count: "pages" in ~/.config/front-desk/computer.json.`,
  'not written': () => 'This computer could not write it down in ~/.config/front-desk/keys.jsonl, so the key does not count.',
  damaged: () => notTheirs('damaged-list'), 'could not ask': () => notTheirs('closed-list'),
}         ;
const othersOf = ({ person, others }      ) => others === 0 ? `No other key of ${person} counts here, so no answer of theirs is called signed on this computer until the digits of a new one are typed: front-desk trust.` : `${others === 1 ? 'Another key' : `${others} other keys`} of ${person} still ${others === 1 ? 'counts' : 'count'} here.`;
const DISTRUST = {
  shown: ({ person, from }      , digits        ) => `This is the key of ${person} from ${when(from)}. It has not ended. Only their own words end it here, and for good: front-desk distrust ${digits} --quotes "..."`,
  ended: (held      ) => `The key of ${held.person} from ${when(held.from)} has ended on this computer and never counts here again, whatever the desk says of it. ${othersOf(held)}`,
  'was ended': (held      ) => `The key of ${held.person} from ${when(held.from)} had ended on this computer before. ${othersOf(held)}`,
}         ;
const NOT_ENDED = {
  'no such key': 'No key that this computer knows has these digits, so none has ended. See whether they are typed exactly as they stand there.',
  'not written': 'This computer could not write it down in ~/.config/front-desk/keys.jsonl, so the key counts as before.',
  damaged: 'Nothing has ended: ~/.config/front-desk/keys.jsonl holds a line that nobody can read. Until it is mended no signature counts on this computer.',
  'could not ask': 'Nothing has ended: ~/.config/front-desk/keys.jsonl cannot be read.',
}         ;
const inFours = (digits        ) => digits.replace(/.{4}(?!$)/g, '$& ');
const answeredBy = (answers        ) => answers === 0 ? 'It had answered nothing.' : answers === 1 ? 'It had given one answer.' : `It had given ${answers} answers.`;
const firstKey = ({ digits, page, until, runs, taken }          ) => until === null
  ? `Somebody has run this page since ${runs?.since}, with ${runs?.keys === 1 ? '1 key' : `${runs?.keys} keys`}. Nothing was changed.\nTo take away all keys and begin again: front-desk first-key --again`
  : lines(
    ...taken.map(({ at, answers }) => `The key made at ${at} is taken away. ${answeredBy(answers)}`),
    `${page}  ${inFours(digits)}  ${until}`,
    taken.length > 0 && `\nOn each computer that acts by their answers ${taken.length === 1 ? 'that key counts' : 'those keys count'} until it is ended there, with their own words:\n${taken.map(({ digits: its }) => `front-desk distrust ${inFours(its)} --quotes "..."`).join('\n')}`,
  );
const NO_FIRST_KEY                                   = { 'not-yours': 'This computer does not print the digits for a first key. The settings of the desk name the one that does, under "first_keys": the computer on which the desk runs.' };
const NO_ANSWERS                                   = { 'not-yours': 'This computer does not get all answers of its area at once. The settings of the desk name those that do, under "answers". front-desk show gives one question with its answers.' };
const noMark = 'It takes the number of a question, such as 141, or of one answer, such as 141/2.';
const noLetter = 'It takes the mark of a letter as it stands in the thread: 141/2, C141, W12 or Q141.';
const noWhat = 'Say what is done with it and where, for whoever reads it later: front-desk use 141 --for "the mail to Alder Parcel" --text mail.txt, or --pick B when they chose';
const noReply = 'It takes the number and the words: front-desk reply 141 "..."';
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
const noDigits = 'It takes the 20 digits as the person reads them from their own screen, and their name: front-desk trust 1234 5678 9012 3456 7890 --person "..." Never look the digits up yourself.';
const noKeyToEnd = 'It takes the 20 digits of the key, and says whose it is. With the words of that person it ends the key on this computer: front-desk distrust 1234 5678 9012 3456 7890 --quotes "..."';
const noSay = 'It takes the file with the text, or - when the text comes in by itself.';
return { lines, when, indented, letterOf, UNHEARD_CHANGE, stopping, because, inDoubt, forgetsFirst, askAnew, notTheirs, fromThem, ofTheCopy, otherwise, shown, talk, noWordsHere, news, elsewhere, some, notHere, used, unheard, notNoted, done, NOT_DONE, nothingUsed, replied, nothingToReply, said, ALARMED, NOT_ALARMED, over, released, found, files, TRUST, DISTRUST, NOT_ENDED, inFours, firstKey, NO_FIRST_KEY, NO_ANSWERS, noMark, noLetter, noWhat, noReply, noSince, noAnswers, noAlarm, noAlarmName, overAlone, noWords, noFolder, noDigits, noKeyToEnd, noSay };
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
  unknown: () => '~/.config/front-desk/copies.json, which says what came of the last try, cannot be read.',
  'own-desk': () => 'the desk runs on this computer itself, and a copy beside it would be lost with it. Take "copies" out of ~/.config/front-desk/computer.json here, and let another computer keep them.',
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
const logged = (one                                                                                 ) => copies({ ...one, count: 1, lacks: [], more: 0 }).split('\n')[0]?.replace(/^This computer keeps 1 copy/, 'This computer keeps copies') ?? '';
return { copies, logged };
})();
partsOfThisVersion['src/words/typed/computer.ts'] = await (async () => {
const { stopping: stopping, when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
const FILE = '~/.config/front-desk/computer.json';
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
/** Where the questions of this computer go. */
const placeOf = (where       ) => {
  switch (where.is) {
    case 'desk': return `${where.computer.name}: questions go to ${where.computer.server.address}.`;
    case 'no-server': return `This computer has no desk: ${FILE} names no "server". Questions stay in the chat.`;
    case 'no-file': return `This computer has no desk: there is no ${FILE}. Questions stay in the chat.`;
    case 'closed-file': return `${FILE} is there and cannot be opened, so nobody knows where questions go. Whoever set this computer up has to give this account the right to read it. ${CHAT}`;
    case 'bad-file': return `${FILE} is bad: ${WRONG[where.bad.why](where.bad.field ?? '')}. Whoever set this computer up has to mend it; no question leaves before that. ${CHAT}`;
  }
};
const NO_SIGNATURE = 'so this computer can check no signature: front-desk show and front-desk use say no to every answer.';
const [NO_PAGES, NO_DESK, NO_AREA, NO_LASTING, NO_NETWORK] = [
  `Warning: ${FILE} names no "pages", ${NO_SIGNATURE}`,
  `Warning: ${FILE} names no "desk", ${NO_SIGNATURE}`,
  `Warning: ${FILE} names no "area", ${NO_SIGNATURE}`,
  `Warning: ${FILE} names no "lasting", so no thread here is the lead of a project: each question has to name its project, and no lead is told when it asks in the wrong place.`,
  `Warning: ${FILE} names no "network", so this computer cannot compare the page with its own.`,
];
/** What this computer can do only with the fields that asking does without. */
const lacking = (computer                                                                                                                        ) => [computer.pages.length === 0 && NO_PAGES, computer.desk === null && NO_DESK, computer.area === null && NO_AREA, computer.lasting === null && NO_LASTING, computer.network === null && NO_NETWORK].filter((one) => one !== false).join('\n');
/** The one thread here with which the page talks. */
const talksWith = (title        ) => `The page talks with the thread "${title}" on this computer.`;
/** Why nobody hears the desk, and who can mend that. */
const unheard = (address        , why                                                          ) => {
  switch (why) {
    case 'no such name': return `This computer finds nothing on the network with the name ${new URL(address).hostname}, so it cannot reach the desk. See whether "server" in ${FILE} is spelled right, and whether this computer is in the private network now. ${CHAT}`;
    case 'unknown certificate': return `Something answers at ${address}, and its certificate does not prove to this computer that it is the desk, so nothing is sent there. Most likely the web server vouches for itself, as Caddy does with "tls internal", and this computer does not have the root of its authority: put that file here, and name it in NODE_EXTRA_CA_CERTS, in this terminal and for the service. If it does, the time of the certificate is over, or it is for another name. Whoever runs the desk has to look. ${CHAT}`;
    case 'could not ask': return `The desk at ${address} does not answer. Ask in the chat until it does.`;
  }
};
const answers = 'The desk answers.';
/** The desk names itself, or the area of this computer, otherwise than the file, so no answer of it would count here. */
const otherDesk = (what                 , named        , says        ) => `${FILE} names the ${what} "${named}", and the desk there ${what === 'desk' ? 'calls itself' : 'counts this computer to the area'} "${says}". Until they are the same, no answer counts here. Whoever set this computer up has to look which of the two is right.`;
const clocksApart = (minutes        ) => `The clock of this computer and that of the desk are ${minutes} minutes apart, and beyond 5 the desk takes nothing from here. Ask in the chat until one of them is set right.`;
/** A field that nobody knows harms nothing, and is mostly a misspelt one. */
const passedOver = (names                   ) => `Warning: ${FILE} holds ${names.map((name) => JSON.stringify(name)).join(', ')}, which this version does not know and passes over. See whether it is misspelt.`;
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
const NO_TALK                                   = {
  'other-lead': `the desk names another thread as the one that coordinates the area than "coordinator" in ${FILE}, or only one of the two names one. Whoever set them up has to make them the same`,
  'closed-talk': 'nobody can read in ~/.t3/userdata what is said there. T3 may be newer than this program',
};
const noLetters = ({ trouble, since }                                                  ) => trouble === null ? null
  : Object.hasOwn(NO_TALK, trouble) ? `${since === null ? 'No' : `Since ${when(since)} no`} word goes between the page and the thread that coordinates the area: ${NO_TALK[trouble]}.`
  : !Object.hasOwn(NO_LETTERS, trouble) ? null
  : `${since === null ? 'No' : `Since ${when(since)} no`} answer comes into a thread of this computer: ${NO_LETTERS[trouble]}. What was answered: front-desk show <number>`;
/** Nothing in the file names a thread of T3, so a T3 that nobody finds is no fault here. */
const FETCHES = `No answer comes into a thread of this computer, for ${FILE} names none of T3 Code. Whoever asks waits for the answer: front-desk wait <number>. If T3 Code is used here, ${NO_LETTERS['closed-threads']}.`;
/** What the command sees by itself of why the letters stay lying. */
const stopped = ({ why, since }                                       ) => `${since === null ? '' : `Since ${when(since)} `}${stopping(why)}. What was answered: front-desk show <number>`.replace(/^n/, 'N');
/** The page differs from the one this computer knows, and the version here was installed more than once under one number. */
const installedAgain = ({ version, isServed }                                        ) => `${isServed
  ? `The page is not the one that this computer knows as version ${version}: this version was installed again with another page under the same number.`
  : `The page is not the one that this computer knows. Version ${version} was also installed here again with another page under the same number, and the desk serves neither of the two, so somebody may have changed it.`} No consent counts here until a version with a new number runs on the desk and here, and for two hours after.`;
const HOW = { added: 'came with it, and is not in the page', missing: 'did not come with it', other: 'says something else' }         ;
const aHeader = ({ name, how }                                                ) => `the header ${name === null ? 'with a name that is not shown here' : `"${name}"`} ${HOW[how]}`;
/** What the last look at a page found otherwise than the page installed here. Which header it is says mostly which program between the desk and this computer adds it. */
const pageUnlike = ({ page, versions, headers, more, files, first }                                                                                                                                                                          ) => [
  `The page at ${page} is not the one that this computer knows:`,
  versions !== null && `- it is version ${versions.there}, and here is ${versions.here}. Bring the desk and this computer to the same version.`,
  headers.length > 0 && `- ${headers.map(aHeader).join('; ')}${more === 0 ? '' : `; and ${more} more`}. Something between the desk and this computer changes what it sends, or the desk itself was changed. It has to arrive as the desk sends it.`,
  files > 0 && `- ${files === 1 ? 'one of its files is another one' : `${files} of its files are others`}${first === null ? '' : `, ${files === 1 ? '' : 'among them '}${first}`}, under the same version. Somebody may have changed it: ask whoever runs the desk.`,
  'No consent counts here until the page is right again, and for two hours after.',
].filter((one) => one !== false).join('\n');
const noChecks = (why                                         ) => why === 'no-keys' ? 'No key of a person counts here yet, so this computer can call no answer signed: front-desk trust'
  : `The list of keys, ~/.config/front-desk/keys.jsonl, ${why === 'damaged' ? 'holds a line that nobody can read' : 'cannot be read'}, so this computer can call no answer signed.`;
const UNKNOWN = { closed: 'cannot be read', damaged: 'holds something that this version cannot read', ahead: 'names a moment that has not come yet' }         ;
const GOES_ON = 'Questions go out all the same.';
/** How it stands with the daily copy, on the computer of the desk alone. `folder`: that of the desk, or null when this computer cannot read where it is. `keeper`: the computer that its settings name for the copy. */
const copy = (folder               , one      , keeper               ) => {
  const looks = keeper === null ? 'Whoever makes it has to look.' : `front-desk status on ${keeper} says why.`;
  if (one.is === 'none' && keeper !== null) return `Nobody has told this desk of a copy, though ${folder}/desk.json names "${keeper}" for it. ${looks} ${GOES_ON}`;
  if (one.is === 'none') return `Nobody has told this desk of a copy, so everything it keeps lies in one folder, ${folder}, and goes with it. How another computer keeps one: docs/a-desk-of-your-own.md, "Copy your desk".`;
  if (one.is === 'unknown') return `Nobody knows whether the copy of this desk holds: ${folder === null ? '~/.config/front-desk/beside.json, which says where the desk is,' : `${folder}/copied.json`} ${UNKNOWN[one.why]}. ${folder === null ? 'The service of the desk writes it anew when it starts again.' : keeper === null ? 'Whoever makes the copy has to look.' : looks} ${GOES_ON}`;
  const last = one.copied === null ? 'None has held yet.' : `The last one that held was begun ${when(one.copied)}`;
  if (one.is === 'holds') return `The desk has a copy: ${last.replace(/^T/, 't')} and lies at "${one.where}".`;
  const lies = one.copied === null ? `${last} It should lie at "${one.where}".` : `${last}${one.is === 'old' ? ', more than two days ago' : ''}, and should lie at "${one.where}".`;
  return `${one.is === 'old' ? 'The copy of this desk is too old.' : `The copy of this desk failed ${when(one.tried)}.`} ${lies} ${looks} ${GOES_ON}`;
};
return { placeOf, lacking, talksWith, unheard, answers, otherDesk, clocksApart, passedOver, keyOf, keyMade, noRoom, notWritten, noLetters, FETCHES, stopped, installedAgain, pageUnlike, noChecks, copy };
})();
partsOfThisVersion['src/words/typed/service.ts'] = await (async () => {
const { installedAgain: installedAgain } = partsOfThisVersion['src/words/typed/computer.ts'];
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
  'no-network': 'has to be the private network in which the address of the page lies, such as example.com for desk.example.com, and localhost for http://localhost',
  'one-word': 'has to be a name with a dot in it, such as example.com, for browsers make no key for a name of one word',
  'only-one': 'is one computer too many: a page at http://localhost is for the one computer on which it stands',
  'no-port': 'has to be a port of this computer, from 1 to 65535',
  'other-port': 'has to be the port in "address": at http://localhost the browser comes to the desk itself',
  'no-number': 'has to be the number of the first question of this area, a whole one from 1 on',
  'no-computer-key': 'has to be the key of that computer as "front-desk status" prints it there',
  'no-key': 'has to be the public half of a key with which a person signs here, with its id',
  'other-site': 'names another site than "network". A key opens only the page for whose name it was made',
  'no-hour': 'has to be a moment such as 2026-12-01T08:00:00Z',
  'no-program': 'has to be the name of a program of this computer, or the whole path to it',
  'no-device': 'has to be "phone", "tablet", "computer" or "usb"',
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
const MISFIT                                                           = {
  'no-key': ({ person }) => `${person} runs the page and has no key that opens it at this address, so nobody could come in. Keys come in at the first start alone: put one under "keys", or name this computer in "first_keys" and type front-desk first-key`,
  'no-key-yet': ({ person }) => `${person} runs the page and has no key that opens it, so nobody can come in yet. front-desk first-key, typed on a computer that "first_keys" names, lets one in`,
  'new-key': ({ person, key }) => `the key "${key}" of ${person} was not there at the first start of this desk, and none comes in later, so it opens nothing. Take it out again, and add the device on the page: More, Your keys, Add a device`,
  'left-out': ({ person, key }) => `the key "${key}" of ${person} is missing, and would open the page all the same. Put it back, and remove it on the page: More, Your keys`,
  'other-key': ({ person, key }) => `the key "${key}" of ${person} has another public half than at the first start of this desk. Put the first one back`,
  'other-person': ({ person, key, before }) => `the key "${key}" stands under ${person} and belongs to ${before} since the first start of this desk. Write ${before} again`,
  'other-address': ({ person, before }) => `the keys of ${person} came in for ${before} and open no other page. Write that address again. To move the page for good, start it there once more and type front-desk first-key --again on a computer that "first_keys" names, which ends all keys of whoever runs the page. Then write the new address, start it, and type front-desk first-key`,
  replaced: ({ person, before }) => `${before} is no longer named, and ${person} is new. If that is the same person, write ${before} again. If it is somebody else, name both and start the desk once, and then take ${before} out`,
};
/** With the first two the desk begins. The next two are mended in the settings, and never by a new folder. */
const [GOES_ON, MENDED] = [['no-key-yet', 'new-key'], ['no-key', 'replaced']];
const ANEW = 'A desk that holds no questions yet can begin anew in an empty folder.';
/** `line`: where it stands in the file. */
const misfit = (file        , line        , one        ) => `${file}, line ${line}: ${MISFIT[one.why](one)}. ${GOES_ON.includes(one.why) ? '' : MENDED.includes(one.why) ? STOPPED : `${ANEW} ${STOPPED}`}`.trim();
/** A key in the settings of the desk that it passed over at its last start. */
const keyAdded = (folder               , { person, key, line }                                               ) => `${misfit(`${folder}/desk.json`, line, { why: 'new-key', person, key, before: '' })} This stands here until the service of the desk starts again.`;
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
const noFile = (file        ) => `There is no ${file} with a "server", so this service brings no letters and compares no page.`;
/** Without a version no copy can say which program has read it back. */
const noVersion = 'The files of this version cannot be read, so this service fetches no copy of the desk.';
const noCopier = (file        ) => `Another service fetches the copies of the desk already, or nobody can tell: ${file} is held.`;
const badFile = (file        , field               ) => `${file} is bad${field === null ? '' : ` at "${field}"`}: no letters are brought and no page is compared. front-desk status says more.`;
const TROUBLE                                   = {
  'no-desk': 'this computer cannot say who it is, or knows no desk. front-desk status says more',
  'no-lock': 'nobody can tell whether another carrier runs here',
  'another-writer': 'another carrier runs here already',
  'no-answer': 'the desk does not answer',
  'closed-list': 'keys.jsonl cannot be read or written',
  'damaged-list': 'keys.jsonl holds a line that nobody can read',
  'no-memory': 'asked.jsonl, worded.jsonl, brought.jsonl or not-theirs.jsonl cannot be read or written',
  'closed-threads': 'T3 cannot be reached. This service finds no program t3 on its path, or cannot read ~/.t3/userdata',
  'not-taken': 'T3 refused a letter',
  'other-lead': 'the desk names another thread as the one that coordinates the area than "coordinator" in ~/.config/front-desk/computer.json, or only one of the two names one, so the talk with it rests',
  'closed-talk': 'nobody can read in ~/.t3/userdata what is said in the thread that coordinates the area, so the talk with it rests. T3 may be newer than this program',
  'no-asker': 'a letter came for a question that this computer never asked',
  'no-doubts': 'doubts.json cannot be read or written, so no consent counts here',
  'no-room': 'the disk of this computer is full',
};
const said = (trouble        ) => TROUBLE[trouble] ?? trouble;
const letters = (trouble               ) => trouble === null ? 'Letters come to the threads of this computer.' : `No letters, or not all: ${said(trouble)}.`;
const compares = (does         , trouble               , again                                              = null) => trouble !== null ? `The page is not compared: ${said(trouble)}.` : again !== null ? installedAgain(again) : does ? 'The page is compared with the one that this computer knows.' : 'Nobody compares the page, for no other computer is here.';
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
return { copies: partsOfThisVersion['src/words/typed/copies.ts'].logged, wrongWith, badDesk, misfit, keyAdded, passedOver, portTaken, noDesk, closedFile, otherService, noHold, isCopy, noCallKey, noBeside, isOpen, noFile, noVersion, noCopier, badFile, letters, compares, noTalk, ROOM, CALLED, ended };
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
  ['answers --since <when> --json', 'every answer of this area that came or ended since then, with its signature, for a program that checks it by itself'],
  ['wait <number>', 'ends when the question is answered or withdrawn, and says what show says; for a session outside T3'],
  ['show <number>', 'a question with the answers to it, and whether the signature is theirs; --proof prints the signed answer alone'],
  ['use <number> --for "..."', 'just before the one act that it orders. A text: --text <file | ->, and --file <path> for each file that goes with it. A choice: --pick <letter>. A consent of another area: --place and --to as well, exactly as it was asked. --words-read once it has printed what stands beside the answer'],
  ['done <number>', 'the act was done, said on the computer that heard YES; --unknown when nobody can tell'],
  ['reply <number> "..."', 'answers them beside their answer; it calls nobody'],
  ['find <words>', 'older questions with their answers; --before <number> goes on'],
  ['files <number> <folder>', 'brings the files of a question and of its answers'],
  ['say <file | ->', 'puts a text into the conversation; for the coordinator alone'],
  ['alarm <name> --since <when>', 'something is broken, and is no question: the text comes in by itself, its first line is what they read. The same name calls once. --night calls at night too, --from "..." says who tells it when it is not your thread'],
  ['alarm <name> --over', 'it is no longer broken; it calls nobody'],
  ['release <letter>', 'lets a letter such as 141/2 go out again; only after you have seen in the thread that it is not there'],
  ['trust <20 digits>', 'lets the first key of a person count on this computer: --person "..."; --key <file> when the desk has not told of it'],
  ['first-key', 'on the computer of the desk: eight digits by which the first key of whoever runs the page comes in, and until when; --again takes all their keys away first'],
  ['distrust <20 digits>', 'says whose key that is; with their own words, --quotes "...", it ends on this computer for good, the last one too'],
  ['status', 'where the questions of this computer go, and what is wrong when they go nowhere'],
  ['doubts', 'which answers this computer does not take for theirs, since when and what to do; it ends with 0 only when there is nothing. --settled <letter> --why "..." takes one off the list, once somebody has found out what it was'],
  ['setup --desk <address> --name <name>', 'sets this computer up for the first time: which desk is its own, and its key; it says what comes next. For whoever installs Front Desk'],
  ['setup <folder> --person <name>', 'then, on the computer of the desk, the settings of the desk; --computer <name>=<key>@<area> for each other computer, as that one printed it, --port <port>'],
  ['go-back <copies> <folder>', 'on a new computer, after that of the desk is lost: makes the desk out of the last good copy; --name <name of the computer of the desk>, and --keys <digits> or --keys none for the keys that stay. Without --keys it only says what lies there. For whoever installs Front Desk'],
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
/** What the turn ends with, by what the program that runs the agent says of it. Null: Copilot does not say it. A turn that was sent back once is left alone, and so is an event that nobody can read. */
function lastWords(event        )                                {
  let said         ;
  try { said = JSON.parse(event); } catch { return 'say nothing'; }
  if (typeof said !== 'object' || said === null) return 'say nothing';
  const { stop_hook_active: again, last_assistant_message: last } = said                                                                    ;
  if (again === false) return typeof last === 'string' ? last : null;
  return 'say nothing';
}
return { HOSTS, MOMENTS, answerTo, lastWords };
})();
partsOfThisVersion['src/doors/line.ts'] = await (async () => {
/** What a command takes: so many words that stand by themselves, words of a closed list, names with a value behind them, and such names that may come more than once. */
/** The typed words in their places, or the first one that has none. */
function placed(typed                   , { given = 0, words = [], values = [], many = [] }       )                         {
  const line = { given: []            , words: new Set        (), values: new Map                (), many: []             };
  for (let at = 0; at < typed.length; at += 1) {
    const [word, next] = [typed[at] ?? '', typed[at + 1]];
    if (values.includes(word) && next !== undefined && !line.values.has(word)) { line.values.set(word, next); at += 1; }
    else if (many.includes(word) && next !== undefined) { line.many.push(next); at += 1; }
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
const badWording = (at               ) => `Warning: ~/.config/front-desk/wording.json ${at === null ? 'cannot be read' : `does not fit${at === '' ? '' : ` at "${at}"`}`}, so nobody looked whether these words keep to the rules of this computer. Whoever set it up has to mend it.`;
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
const notKept = (item        ) => `The question stands as ${item}, but this computer could not write that down in ~/.config/front-desk, in asked.jsonl and worded.jsonl, so front-desk use would refuse the answer. Make room on the disk and type exactly the same again: it is not asked twice.`;
const unsure = `The desk did not answer, and nobody knows whether this arrived. ${AGAIN} When it stays silent: ${CHAT.toLowerCase()}`;
const unread = `The desk did not answer. ${CHAT}`;
const stranger = (key        ) => `The desk does not know this computer, so it took nothing. Whoever runs the desk has to give it this key: ${key}. ${CHAT}`;
const notRemembered = `This computer could not write down that it sends something, in asked.jsonl and worded.jsonl in ~/.config/front-desk, so it sent nothing. Without that nobody could tell after a cut whether it counts twice. See whether there is room on the disk and whether this account may write there. ${CHAT}`;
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
partsOfThisVersion['src/words/typed/doubts.ts'] = await (async () => {
const { because: because, forgetsFirst: forgetsFirst, stopping: stopping, when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
/** The shapes are those of the command; they stand here again, because sentences know nothing of the program. */
const LIST = '~/.config/front-desk/not-theirs.jsonl';
const settles = (mark        ) => `front-desk doubts --settled ${mark} --why "..."`;
const looksAgain = (mark        ) => `front-desk show ${mark} looks again, and it is off this list when it counts by then. Else, once you know what it was: ${settles(mark)}`;
const PAGE                                   = {
  'cannot-check': 'this computer could not check the page on which it was signed',
  'page-differs': 'it may have been signed while the page was not the one that this computer knows, or a file of it stayed away',
};
const ASK = 'Ask them whether they gave it.';
/** Why this one was not taken, and what to do about it. What lies at this computer has to be mended before anybody looks again. */
function its(mark        , why        )         {
  switch (why) {
    case 'cannot-check': case 'page-differs': return `${PAGE[why]}. ${looksAgain(mark)}`;
    case 'no-asker': return `this computer remembers no such question, so it went into no thread. See at the question who asked it, and whether ~/.config/front-desk/asked.jsonl was lost. Then: ${settles(mark)}`;
    case 'no-keys': case 'no-pages': case 'no-area': case 'no-memory': case 'no-worded': case 'damaged-list': case 'closed-list': case 'too-early': case 'unknown-form': return `${because(why)}. After that ${looksAgain(mark)}`;
    default: return `${because(why)}. ${ASK} Then: ${settles(mark)}`;
  }
}
/** These keep a letter from its thread, and whoever asks for the answer with the command gets it. */
const ONLY_STOPS = ['no-brought', 'no-room', 'not-written', 'no-service'];
const from = (since               ) => since === null ? 'nobody knows since when' : `since ${when(since)}`;
/** What is wrong with the page now. It is over by itself once the page is right, or this computer can look. */
const ofPage = ({ why, until, silent }                          ) => why !== 'page-differs' ? 'this computer could not check the page. See that its service runs, that ~/.config/front-desk/computer.json names the "network", and that the page answers'
  : silent ? until === null ? 'a file of the page stays away, so this computer cannot check all of it. All that comes is right. Most often the network is poor: see that the page opens as a whole'
    : `a file of the page stayed away until ${when(until)}, so this computer could not check all of it, and for two hours after that nothing signed there counts. All that came was right`
  : until === null ? 'the page is not the one that this computer knows. Tell the owner of the page at once, in the chat. front-desk status says whether only a version was installed again'
  : `the page was not the one that this computer knows until ${when(until)}, and for two hours after that nothing signed there counts. Find out who changed it`;
/** One line for each thing that this computer does not take for the word of a person. Whoever reads it may sit elsewhere, so no word of a question or an answer stands in it. */
const doubts = ({ name: called, compares, whole, pages, answers }         , name = called ?? 'this computer') => whole.length + pages.length + answers.length === 0
  ? `${called ?? 'This computer'} takes every answer that came here for theirs, and ${compares ? 'the page is the one that it knows' : 'nobody compares the page here'}.`
  : [
    ...whole.map(({ why, since }) => ONLY_STOPS.includes(why) ? `On ${name}, ${from(since)}, ${stopping(why)}.` : `On ${name}, ${from(since)}, no answer is taken for theirs: ${why === 'no-doubted' ? `${LIST} cannot be read, so nobody can tell which were not. Whoever set this computer up has to look at it` : because(why)}.`),
    ...pages.map((one) => `On ${name}, ${from(one.since)}, no answer is taken for theirs that is signed on ${one.page}: ${ofPage(one)}.${one.leaves === null ? '' : ` ${forgetsFirst(one.leaves, one.until)}`}`),
    ...answers.map(({ mark, why, since }) => `On ${name}, since ${when(since)}, ${mark.startsWith('W') ? `the words ${mark} are` : `answer ${mark} is`} not taken for theirs: ${its(mark, why)}`),
  ].join('\n');
const settled = (mark        ) => `${mark} is off the list. It counts as little as before.`;
const notThere = (mark        ) => `${mark} is not on the list: front-desk doubts`;
const NOT_SETTLED = `It could not be written down in ${LIST}, so it stays on the list. See whether there is room on the disk, and whether this account may read and write there.`;
/** `most`: so many characters what they say may have. */
const noSettled = (most        ) => `It takes the letter from the list and what somebody found out about it, in at most ${most} characters: front-desk doubts --settled 141/2 --why "They ended that key on Monday, and answered anew."`;
return { doubts, settled, notThere, NOT_SETTLED, noSettled };
})();
partsOfThisVersion['src/words/typed/go-back.ts'] = await (async () => {
const { inFours: inFours, lines: lines, when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
/** What somebody typed: the folder of all copies, that of the new desk, and the name of this computer. */
const NOTHING = 'Nothing is written.';
const noGoBack = `It takes the folder of the copies, the one for the desk, and the name that desk.json has for the computer of the desk: front-desk go-back /srv/copies/front-desk ~/desk --name <name>. ${NOTHING}`;
const noKeys = `--keys takes the first digits of each key that stays, as they are printed without it, with commas between them, or none. ${NOTHING}`;
const many = (n        , one        ) => `${n} ${one}${n === 1 ? '' : 's'}`;
const deviceOf = ({ name, device }     ) => name ?? `${device.slice(0, 1).toUpperCase()}${device.slice(1)}`;
const keyOf = (one     ) => `  ${inFours(one.typed)}  ${one.person}, ${deviceOf(one)}, ${one.used === null ? 'not used since it came in' : `last used ${one.used.slice(0, 10)}`}`;
/** As many as show how it is typed. All of them there would only be typed after it. */
const some = (keys                ) => [...new Set([keys[0], keys.at(-1)])].flatMap((one) => one ? [one.typed] : []).join(',');
/** What lies there, before anything is done. */
const asks = ({ copy, now, counts, keys, newer }      ) => lines(
  newer !== null && `The newest copy, of ${when(newer)}, is not whole, so this is an earlier one.`,
  `The copy of ${when(copy)} is whole: ${many(counts.questions, 'question')}, ${many(counts.answers, 'answer')}, ${many(counts.files, 'file')}. Nothing is written yet.`,
  `Here it is ${when(now)}. If not, set the clock first.`,
  ...keys.length === 0 ? ['No key opened the page then. Type the same with --keys none.'] : [
    'These keys opened the page then:', ...keys.map(keyOf),
    `One that was removed since would open it again. Ask who still has which, and type the same with --keys ${some(keys)}, or --keys none. Any other ends.`,
  ],
);
/** One sentence about these questions, or none when there are none. */
const about = (items                   , [one, more]      , [after, afterMore]       = ['', '']) =>
  items.length > 0 && `${items.length} ${items.length === 1 ? one : more}: ${items.join(', ')}.${items.length === 1 ? after : afterMore}`;
/** The desk stands, and what somebody has to do now. */
function back({ root: _, folder, name }       , { copy, desk, begins, back: taken, closed, unused, alone, ended, noKey, stays }      )         {
  const steps = [
    `The old ${name} never starts the desk with its disk again: end its service, or empty that disk.`,
    `Start the desk: front-desk-service ${folder}`,
    noKey !== null && `Let the first key of ${noKey} in: front-desk first-key --again`,
    stays && 'Let each key count on this computer: front-desk trust, with the 20 digits that the page shows.',
    ended.length > 0 && `On every other computer: ${ended.map(({ digits }) => `front-desk distrust ${inFours(digits)} --quotes "..."`).join('\n   and ')}`,
    'Turn on notifications on each device.',
  ].filter((one) => one !== false);
  const [first] = begins;
  return lines(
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
  'other-desk': () => `This computer has ~/.config/front-desk/computer.json already, so it belongs to another desk, or to this one from before. When that is over, move the file and ~/.config/front-desk/key away and type the same again. ${NOTHING}`,
  'closed-settings': () => `~/.config/front-desk/computer.json cannot be read, so nobody knows whether this computer belongs to another desk. ${NOTHING}`,
  'desk-answers': (_       , { address }                     ) => `A desk answers at ${address} now. Two of them would take two answers to one question. End that one first, and see that it never starts again. ${NOTHING}`,
  'key-of-another': (_       , { other }                   ) => `~/.config/front-desk/key is the key of "${other}" for this desk, and no two computers may have one. Move it away and type the same again: this computer gets a new one. ${NOTHING}`,
  'too-high': (_       , { area, first }                                 ) => `The questions in "${area}" begin at ${first} in desk.json of the copy. After the return they would begin above 1000000000, and no desk starts with that, so none is made out of this copy. ${NOTHING}`,
  'no-such-key': (_       , { typed }                   ) => `Not one key of the copy alone begins with ${typed}. Type the same without --keys to see them. ${NOTHING}`,
  'nobody-in': (_       , { person }                    ) => `Nobody could open the page of ${person} then: none of their keys stays, and desk.json of the copy names no computer under "first_keys" that lets a new one in. Name a key of theirs. ${NOTHING}`,
}         ;
/** It was cut while it wrote. */
const cut = ({ folder }       , { not, what }                               ) => `${
  not === 'no room' ? `There is no room on the disk for ${what}. Make room` : not === 'taken' ? `Something came to lie in ${folder} meanwhile. Take it away` : not === 'no-key' ? `${what} is no key that this account alone can read. Move it away` : `${what} could not be read or written. See whether this account may write there`
} and type the same again: it goes on from here. ${folder} is no desk yet.`;
return { noGoBack, noKeys, asks, back, NOT_BACK, cut };
})();
partsOfThisVersion['src/words/typed/setup.ts'] = await (async () => {
const [COMPUTER, HOW, HERE] = [
  '~/.config/front-desk/computer.json',
  'front-desk setup --desk <address> --name <name of this computer>, with --area <name> when it is not Home, --called <name of the desk> when that is not the first part of the address, and --network <name> when it is not the rest of it',
  'front-desk setup <folder> --person <name> on the computer of the desk, with --port <port> when it is not 4600, and --computer <name>=<key>@<area> for each other computer, as that one printed it',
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
const computerAlone = (its     ) => `${COMPUTER} says now: this computer is "${its.name}" in the area "${its.area}", and its questions go to ${its.address}, the desk "${its.desk}", which serves this computer alone.
That is for a computer that one person uses: whoever else has an account on it could show another page there while the desk is off.
Next, on this computer:
  front-desk setup <folder> --person <name>`;
const computerSet = (its     ) => its.network === 'localhost' ? computerAlone(its) : `${COMPUTER} says now: this computer is "${its.name}" in the area "${its.area}", and its questions go to ${its.address}, the desk "${its.desk}".
Every key of a person belongs to the name ${its.network}, so that one has to stay for good.
Next, the same on every other computer where agents work, that of the desk too. Then, on that of the desk, with one --computer for each other one:
  front-desk setup <folder> --person <name> ${lineOf(its)}
On that of the desk itself leave its own out.`;
const stepsAlone = (folder        , address        , person        ) => `1. Start the desk: front-desk-service ${folder}
   Let it start with the computer and stay on. While it is off, nobody should use their key at that address.
2. Let the first key of ${person} in: front-desk first-key
3. Open ${address} in a browser of this computer. No phone and no other computer reaches it.`;
/** A new desk has one area, and what is kept apart is never put into it without a word. */
const otherArea = ({ name, area, own }                                                    ) => `${area === null
  ? `The line of "${name}" names no area. Type it whole, as front-desk setup printed it on that computer: --computer "<name>=<key>@<area>".`
  : `"${name}" counts itself to the area "${area}", and a new desk has the one area "${own}", that of this computer. Set the desk up without "${name}", and then write "${area}" into "areas" of desk.json and that computer into "computers" by hand. When it belongs to "${own}" after all, move computer.json there away and set that computer up again with --area "${own}".`} Nothing was written.`;
/** No desk can be written before this computer knows which one it is. */
const firstTheComputer = `The settings of the desk take its address and its name from ${COMPUTER}, and that lacks one of them, or "network", or "area". First: ${HOW}.`;
const deskSet = ({ file, folder, desk, address, port, computers, person }                                                                                                                             ) => `${file} says now: the desk "${desk}" at ${address} listens on port ${port} of this computer and takes questions from ${computers.join(', ')}. ${person} runs the page.
Next:
${new URL(address).hostname === 'localhost' ? stepsAlone(folder, address, person) : `1. Put a web server with a certificate for ${new URL(address).hostname} in front of port ${port}. It must add nothing to the page.
2. Start the desk: front-desk-service ${folder}
3. Let the first key of ${person} in: front-desk first-key
4. On each other computer: front-desk-service, and then front-desk trust with the 20 digits that the page shows.
5. Let one of them keep a copy of the desk: docs/a-desk-of-your-own.md, "Copy your desk".
A computer that comes later goes into "computers" of that file, and the desk is started again.`}`;
return { noSetup, oddSetup, oddDesk, thereAlready, notThere, noRoom, computerSet, otherArea, firstTheComputer, deskSet };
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
const closedReturn = 'Nobody can tell whether the desk that answers is the right one: ~/.config/front-desk/went-back.json cannot be read or written, and nothing counts here before that. Whoever set this computer up has to give this account the right to read and write there, or make room.';
return { lostIn, lostOutside, oldDesk, closedReturn };
})();
partsOfThisVersion['src/doors/command.ts'] = await (async () => {
const { WHY_MOST: WHY_MOST } = partsOfThisVersion['src/apps/command.ts'];
const { AGENTS: AGENTS, CHILD: CHILD, SILENT: SILENT, TO_THE_PAGE: TO_THE_PAGE } = partsOfThisVersion['src/words/typed/agents.ts'];
const answers = partsOfThisVersion['src/words/typed/answers.ts'];
const asks = partsOfThisVersion['src/words/typed/asking.ts'];
const doubts = partsOfThisVersion['src/words/typed/doubts.ts'];
const closes = partsOfThisVersion['src/words/typed/closing.ts'];
const says = partsOfThisVersion['src/words/typed/computer.ts'];
const { copies: copies } = partsOfThisVersion['src/words/typed/copies.ts'];
const goes = partsOfThisVersion['src/words/typed/go-back.ts'];
const setup = partsOfThisVersion['src/words/typed/setup.ts'];
const { keyAdded: keyAdded, wrongWith: wrongWith } = partsOfThisVersion['src/words/typed/service.ts'];
const back = partsOfThisVersion['src/words/typed/went-back.ts'];
const { HELP: HELP, NO_HOOK: NO_HOOK, notKnown: notKnown, tooMuch: tooMuch } = partsOfThisVersion['src/words/typed/help.ts'];
const { KINDS: KINDS, noTemplate: noTemplate, templateOf: templateOf } = partsOfThisVersion['src/words/typed/template.ts'];
const { own: own } = partsOfThisVersion['src/shared/both/own.js'];
const { answerTo: answerTo, HOSTS: HOSTS, lastWords: lastWords, MOMENTS: MOMENTS } = partsOfThisVersion['src/doors/hooks.ts'];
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
const told = ({ where, key }                               ) => lines(
  says.placeOf(where),
  where.is === 'desk' && key !== null && says.keyOf(key, where.computer.server.keyFile),
);
const warnings = ({ where }                       ) => lines(
  where.is === 'desk' && says.lacking(where.computer),
  where.is === 'desk' && where.computer.coordinator !== null && says.talksWith(where.computer.coordinator),
  (where.is === 'desk' || where.is === 'no-server') && where.passedOver.length > 0 && says.passedOver(where.passedOver),
);
const deskSays = ({ where, desk }        ) => where.is !== 'desk' || desk === null ? null : !desk.answers ? says.unheard(where.computer.server.address, desk.why) : desk.apart > APART_MOST ? says.clocksApart(desk.apart) : says.answers;
/** Only what is in the way, for a call that did not go out. */
const inTheWay = (look        ) => look.where.is !== 'desk' ? says.placeOf(look.where) : look.key === null || typeof look.key === 'string' ? told(look) : deskSays(look) ?? '';
/** What the desk said no with, as an end for a script. Whatever only the chat can help with ends as a silent desk does. */
const REFUSED_WITH                                                     = { 'bad-call': ENDS.mend, 'no-room': ENDS.chat, full: ENDS.chat, closed: ENDS.chat, 'no-disk': ENDS.chat, 'other-call': ENDS.broken, 'no-file': ENDS.unsure };
const ENDS_USED                                      = { used: ENDS.yes, needless: ENDS.yes, cut: ENDS.unsure };
const KEY_ENDS = { compared: ENDS.yes, 'counts already': ENDS.yes, 'has ended': ENDS.no, 'no such key': ENDS.no, 'other page': ENDS.broken, 'not written': ENDS.broken, damaged: ENDS.broken, 'could not ask': ENDS.broken }         ;
/** Answers one typed line. */
function typed(command         , beside        )                                               {
  /** A call that changes something may have been taken, though nobody heard it. */
  async function refusal(not     , does                     , nothing = asks.NOTHING)                 {
    switch (not.is) {
      case 'mend': return wrong(asks.mended(not.mends, nothing));
      case 'taken': return { code: ENDS.no, says: asks.taken(not.taken.since) };
      case 'not-as-sent': return { code: ENDS.broken, says: asks.notAsSent(not.item) };
      case 'reads-otherwise': return { code: ENDS.broken, says: answers.otherwise(String(not.item)) };
      case 'no-first-words': return { code: ENDS.broken, says: asks.noFirstWords(not.item) };
      case 'not-seen': return { code: ENDS.unsure, says: asks.notSeen(not.item) };
      case 'not-kept': return { code: ENDS.broken, says: asks.notKept(not.item) };
      case 'child': return { code: ENDS.no, says: CHILD };
      case 'unknown-thread': return { code: ENDS.no, says: asks.noThread };
      case 'not-reached': return { code: endOf(not.look), says: inTheWay(not.look) };
      case 'unknown': return does === 'changes' ? { code: ENDS.unsure, says: asks.unsure } : { code: ENDS.chat, says: asks.unread };
      case 'stranger': { const { key } = await command.status(); return { code: ENDS.chat, says: asks.stranger(key === null || typeof key === 'string' ? '' : key.public) }; }
      case 'not-noted': return { code: ENDS.broken, says: answers.notNoted };
      case 'not-remembered': return { code: ENDS.broken, says: asks.notRemembered };
      case 'old-desk': return { code: ENDS.broken, says: back.oldDesk(not.went) };
      case 'closed-return': return { code: ENDS.broken, says: back.closedReturn };
      case 'other-version': return { code: ENDS.broken, says: asks.otherVersion };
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
  /** Words to the coordinator are never a yes, whoever signed them. */
  async function showsWords(mark        , isProof         )                 {
    const came = await command.words(mark);
    return noInWords(came, { gone: answers.noWordsHere(mark) }) ?? (came.ok ? { code: ENDS.no, says: isProof ? JSON.stringify(came.value.proof) : answers.talk(came.value) } : refusal(came.not, 'reads'));
  }
  const withText = (file                    , does                                         )                 => file === undefined ? does(null) : textFrom(file, does);
  /** The text that somebody hands in, from a file or by itself. */
  async function textFrom(file                    , does                                  , none = asks.noText)                 {
    if (file === undefined) return wrong(none);
    const text = file === '-' ? await beside.heard() : await beside.file(file);
    return text === null ? wrong(asks.noGiven(file)) : does(text);
  }
  const tells = async (came             )                 => came.ok ? { code: came.value.isYes ? ENDS.yes : ENDS.no, says: answers.shown(came.value) } : refusal(came.not, 'reads');
  /** False: there was nothing that it could be done to. */
  const orNo = async (came               , did        , nothing        )                 => came.ok ? { code: came.value ? ENDS.yes : ENDS.no, says: came.value ? did : nothing } : refusal(came.not, 'changes');
  /** What an agent hears at the start of a session. A child asks another agent, so nobody looks at the desk for it. Without a desk there is nothing to say. */
  async function forAgents(isChild         )                 {
    const where = await command.where();
    if (where.is === 'no-file' || where.is === 'no-server') return yes('');
    if (isChild) return yes(CHILD);
    if (where.is === 'desk') return yes(await command.isSilent() ? SILENT : AGENTS);
    return { code: ENDS.broken, says: says.placeOf(where) };
  }
  async function atTheEnd(last                              )                  { return last !== 'say nothing' && await command.asksInTheWrongPlace(last) ? TO_THE_PAGE : ''; }
  async function setsComputer(wanted                                 )                 {
    const file = '~/.config/front-desk/computer.json';
    const came = await command.setUp(wanted);
    if (came.is === 'odd') return wrong(setup.oddSetup(came.field));
    if (came.is !== 'set') return { code: came.is === 'there already' ? ENDS.no : ENDS.broken, says: came.is === 'there already' ? setup.thereAlready(file) : came.is === 'no room' ? setup.noRoom(file) : setup.notThere(file) };
    const { made, key, where } = await command.makeKey();
    if (where.is !== 'desk' || key === null) return { code: ENDS.broken, says: says.placeOf(where) };
    const { name, area, desk, server, network } = where.computer;
    const at = server.keyFile;
    if (typeof key === 'string') return { code: ENDS.broken, says: made === 'no room' ? says.noRoom(at) : made === 'could not ask' ? says.notWritten(at) : says.keyOf(key, at) };
    return yes(lines(made === 'written' && says.keyMade(at), setup.computerSet({ name: name ?? '', area: area ?? '', desk: desk ?? '', network: network ?? '', address: server.address, key: key.public })));
  }
  async function setsDesk(folder        , typed                                     )                 {
    const came = await command.setUpDesk(folder, typed);
    switch (came.is) {
      case 'set': return yes(setup.deskSet({ ...came, folder, person: typed.person }));
      case 'odd': return wrong(setup.oddDesk(came.bad.field ?? '', wrongWith(came.bad.why)));
      case 'other-area': return wrong(setup.otherArea(came));
      case 'no-computer': return { code: ENDS.broken, says: setup.firstTheComputer };
      case 'no-key': return { code: ENDS.broken, says: says.keyOf(came.key, came.file) };
      case 'there already': return { code: ENDS.no, says: setup.thereAlready(came.file) };
      case 'no room': return { code: ENDS.broken, says: setup.noRoom(came.file) };
      case 'could not ask': return { code: ENDS.broken, says: setup.notThere(came.file) };
    }
  }
  const DOES                                                                                                                                                                                                   = {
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
    wait: { given: 1, async does(line) { const item = itemIn(line); return item === null ? wrong(asks.noNumber) : tells(await command.wait(item)); } },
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
      const [place, where = null, to = null, file] = [placeIn(line), line.values.get('--place'), line.values.get('--to'), line.values.get('--text')];
      /** Whoever says where it goes and to whom has said what is done with it. */
      const what = line.values.get('--for') ?? (to === null ? undefined : where ?? undefined);
      if (place === null) return wrong(answers.noMark);
      if (what === undefined) return wrong(answers.noWhat);
      return withText(file, async (text) => {
        const came = await command.use(place.item, { mark: place.mark, what, pick: line.values.get('--pick') ?? null, text, place: where, to, files: line.many, wordsRead: line.words.has('--words-read') });
        return noInWords(came, { gone: answers.notHere(place.item) }) ?? (came.ok ? { code: ENDS_USED[came.value.is] ?? ENDS.no, says: answers.used(came.value, file === '-' ? undefined : file) } : came.not.is === 'unknown' ? { code: ENDS.unsure, says: answers.unheard } : refusal(came.not, 'changes'));
      });
    } },
    done: { given: 1, words: ['--unknown'], async does(line) {
      const [place, known] = [placeIn(line), !line.words.has('--unknown')];
      if (place === null) return wrong(answers.noMark);
      const came = await command.done(place.item, { mark: place.mark, known });
      return noInWords(came, answers.NOT_DONE) ?? orNo(came, answers.done(known), answers.nothingUsed);
    } },
    reply: { sends: true, given: 2, async does(line) {
      const [place, words] = [placeIn(line), line.given[1]];
      if (place === null || words === undefined) return wrong(answers.noReply);
      return orNo(await command.reply(place.item, { mark: place.mark, words: words === '-' ? await beside.heard() : words }), answers.replied(place.item), answers.nothingToReply);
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
    trust: { given: 5, values: ['--person', '--key'], async does({ given, values }) {
      const [digits, person] = [given.join('').replace(/\s/g, ''), values.get('--person')];
      if (!/^\d{20}$/.test(digits) || person === undefined) return wrong(answers.noDigits);
      return withText(values.get('--key'), async (entry) => {
        const came = await command.trust(digits, person, entry);
        return came.ok ? { code: KEY_ENDS[came.value], says: answers.TRUST[came.value](person) } : refusal(came.not, 'reads');
      });
    } },
    'first-key': { words: ['--again'], async does({ words }) {
      const came = await command.firstKey(words.has('--again'));
      return noInWords(came, answers.NO_FIRST_KEY) ?? (came.ok ? { code: came.value.until === null ? ENDS.no : ENDS.yes, says: answers.firstKey(came.value) } : refusal(came.not, 'changes'));
    } },
    distrust: { given: 5, values: ['--quotes'], async does({ given, values }) {
      const [digits, words = null] = [given.join('').replace(/\s/g, ''), values.get('--quotes')?.trim()];
      if (!/^\d{20}$/.test(digits) || words === '') return wrong(answers.noKeyToEnd);
      const came = await command.distrust(digits, words);
      return typeof came === 'string' ? { code: came === 'no such key' ? ENDS.no : ENDS.broken, says: answers.NOT_ENDED[came] } : { code: came.is === 'shown' ? ENDS.no : ENDS.yes, says: answers.DISTRUST[came.is](came, answers.inFours(digits)) };
    } },
    status: { sends: true, async does() {
      const { said, checks, letters, isWithoutThreads, stops, again, unlike, beside, keeps, wentBack, ...status } = await command.status();
      const twice = again && says.installedAgain(again);
      const own = lines(...stops.map(says.stopped), twice, ...unlike.map(says.pageUnlike), status.where.is === 'desk' && checks !== 'yes' && says.noChecks(checks), ...beside === null ? [] : [beside.added && keyAdded(beside.folder, beside.added), says.copy(beside.folder, beside.copy, beside.keeper)], keeps && copies(keeps));
      const isCopied = (beside === null || beside.copy.is === 'holds' || (beside.copy.is === 'none' && beside.keeper === null)) && (keeps === null || (keeps.why === null && keeps.lacks.length === 0));
      if (said && !said.ok) { const { code, says: why } = await refusal(said.not, 'reads'); return { code, says: lines(told(status), why, warnings(status), own) }; }
      const here = status.where.is === 'desk' ? status.where.computer : null;
      const apart = (['desk', 'area']         ).flatMap((what) => { const [named, there] = [here?.[what] ?? null, said?.value[what]]; return named !== null && there !== undefined && there !== named ? [says.otherDesk(what, named, there)] : []; });
      if (apart.length > 0) return { code: ENDS.broken, says: lines(told(status), ...apart, warnings(status), own) };
      const fetches = status.desk?.answers === true && isWithoutThreads && says.FETCHES;
      const none = status.desk?.answers === true && letters && !fetches ? letters.trouble === 'old-desk' && wentBack ? back.oldDesk(wentBack) : letters.trouble === 'closed-return' ? back.closedReturn : says.noLetters(letters) : null;
      return { code: said?.value.open === false ? ENDS.chat : endOf(status) || (none === null && twice === null && stops.length === 0 && isCopied ? ENDS.yes : ENDS.broken), says: lines(told(status), said?.value.open === false ? asks.REFUSED.closed : deskSays(status), none, fetches, warnings(status), own) };
    } },
    /** A guard asks it, so it ends with 0 only when nothing is in doubt here. */
    doubts: { values: ['--settled', '--why'], async does({ values }) {
      const [typedMark, why] = [values.get('--settled'), values.get('--why')?.trim()];
      if (typedMark === undefined && why === undefined) {
        const came = await command.doubts();
        if (!came.ok) return refusal(came.not, 'reads');
        const { whole, pages, answers: some } = came.value;
        return { code: whole.length + pages.length + some.length === 0 ? ENDS.yes : ENDS.no, says: doubts.doubts(came.value) };
      }
      const mark = markIn(typedMark ?? '')?.mark;
      if (mark === undefined || why === undefined || why === '' || why.length > WHY_MOST) return wrong(doubts.noSettled(WHY_MOST));
      const came = await command.settle(mark, why);
      return !came.ok && came.not.is === 'not-remembered' ? { code: ENDS.broken, says: doubts.NOT_SETTLED } : orNo(came, doubts.settled(mark), doubts.notThere(mark));
    } },
    /** For whoever installs Front Desk. It never changes a file that is there. */
    setup: { given: 1, values: ['--desk', '--name', '--area', '--called', '--network', '--person', '--port'], many: ['--computer'], async does({ given: [folder], values, many }) {
      const [desk, name, person] = [values.get('--desk'), values.get('--name'), values.get('--person')];
      const isTyped = (...names                   ) => names.some((one) => values.has(one));
      if (folder === undefined && desk !== undefined && name !== undefined && !isTyped('--person', '--port') && many.length === 0) return setsComputer({ address: desk, name, area: values.get('--area') ?? 'Home', called: values.get('--called') ?? null, network: values.get('--network') ?? null });
      const others = many.map(computerIn);
      if (folder === undefined || folder === '-' || person === undefined || isTyped('--desk', '--name', '--area', '--called', '--network')) return wrong(setup.noSetup);
      return setsDesk(folder.replace(/(?<=.)\/+$/, ''), { person, port: values.has('--port') ? Number(values.get('--port')) : null, others });
    } },
    'go-back': { given: 2, values: ['--name', '--keys'], async does({ given: [root, folder], values }) {
      const [name, typedKeys] = [values.get('--name'), values.get('--keys')?.replace(/\s/g, '')];
      if (root === undefined || folder === undefined || name === undefined) return wrong(goes.noGoBack);
      if (typedKeys !== undefined && !/^(none|\d{4,20}(,\d{4,20})*)$/.test(typedKeys)) return wrong(goes.noKeys);
      const at = { root, folder: folder.replace(/(?<=.)[\\/]+$/, ''), name };
      const came = await beside.goesBack({ ...at, keys: typedKeys === undefined ? null : typedKeys === 'none' ? [] : typedKeys.split(',') });
      switch (came.is) {
        case 'back': return yes(goes.back(at, came));
        case 'asks': return { code: ENDS.no, says: goes.asks(came) };
        case 'cut': return { code: ENDS.broken, says: goes.cut(at, came) };
        default: return { code: ENDS.no, says: goes.NOT_BACK[came.is](at, came         ) };
      }
    } },
    key: { async does() {
      const { made, ...there } = await command.makeKey();
      const file = there.where.is === 'desk' ? there.where.computer.server.keyFile : '';
      if (made === 'no room') return { code: ENDS.broken, says: says.noRoom(file) };
      if (made === 'could not ask') return { code: ENDS.broken, says: says.notWritten(file) };
      if (there.key === null) return { code: endOf({ ...there, desk: null }), says: told(there) };
      return { code: typeof there.key === 'string' ? ENDS.broken : ENDS.yes, says: lines(made === 'written' && says.keyMade(file), told(there)) };
    } },
    hook: { words: [...MOMENTS, ...HOSTS], async does({ words }) {
      const [moment, host] = [MOMENTS.find((one) => words.has(one)), HOSTS.find((one) => words.has(one))];
      if (!moment || !host || words.size !== 2) return wrong(NO_HOOK);
      const text = moment === 'end' ? await atTheEnd(lastWords(await beside.heard())) : (await forAgents(command.isChild || moment === 'child')).says;
      return yes(answerTo(host, moment, text));
    } },
  };
  return async ([name = 'help', ...rest]) => {
    const one = Object.hasOwn(DOES, name) ? DOES[name] : undefined;
    if (!one) return wrong(notKnown(name));
    const line = placed(rest, one);
    if ('odd' in line) return wrong(tooMuch(name, line.odd));
    const [reply, bad] = [await one.does(line), one.sends ? await command.badWording() : null];
    return bad ? { ...reply, says: lines(reply.says, asks.badWording(bad.at)) } : reply;
  };
}
return { ENDS, typed };
})();
partsOfThisVersion['src/words/typed/letter.ts'] = await (async () => {
const { askAnew: askAnew, forgetsFirst: forgetsFirst, fromThem: fromThem, inDoubt: inDoubt, indented: indented, letterOf: letterOf, lines: lines, notTheirs: notTheirs, ofTheCopy: ofTheCopy, when: when } = partsOfThisVersion['src/words/typed/answers.ts'];
const { lostIn: lostIn } = partsOfThisVersion['src/words/typed/went-back.ts'];
/** What the agent does next, which stands first in every letter. */
const NEXT = { act: 'Act on it.', this: 'Act on this one.', words: 'Act on the words.', look: 'Look first.', anew: 'Ask anew.', wait: 'Wait.', answer: 'Answer.' }         ;
const check = (item        ) => `To check it: front-desk show ${item}`;
const chosen = ({ means, choice, pick }      ) => means === 'picks' ? `Chosen: ${letterOf(pick)}, ${choice}` : means === 'agrees' ? 'They agreed to the text.' : means === 'declines' ? 'They refused the text. Nothing goes out.' : means === 'done' ? 'The steps are done.' : '';
const beside = (item        , { words, files }      ) => lines(words !== null && `Words:\n${indented(words)}`, fromThem(item, files));
const quoted = (text        ) => text.includes('\n') ? `\n${indented(text)}\n` : ` "${text}" `;
/** Why somebody else closed the question. Words that this computer cannot hold to be signed are not repeated as those of a person. */
function closing(item        , { why, quotes, cites }                                     )         {
  if (cites === null) return `The coordinator closed ${item}${why === null ? '.' : `: ${why}`}${quotes === null ? '' : `\nThe words of the person, as an agent wrote them down, and not signed:\n${indented(quotes)}`}\n`;
  const { answer, item: other } = cites;
  if (answer.why !== null) return `The coordinator closed ${item} because of an answer to question ${other}.\n${notTheirs(answer.why, answer.doubt)}\n`;
  const said = [answer.choice, answer.words].filter((one) => one !== null).join('\n');
  return `The coordinator closed ${item}, because ${answer.person} ${said === '' ? `answered question ${other}: ${chosen(answer)} ` : `said to question ${other}:${quoted(said)}`}`;
}
/** What is clear now of an answer that came while nobody knew what the page was. */
function cleared({ opening, item, of, question, answer, isFinal }                                    )         {
  const { why, doubt, means } = answer;
  if (doubt) return lines(`${opening} ${NEXT.anew} The answer ${of} to question ${item} does not count.`, answer.inDoubt && question.shown.text, inDoubt(doubt)[0], doubt.leaves !== null && forgetsFirst(doubt.leaves, doubt.until), `Ask it as a new question, and say in it why it comes again.${doubt.silent ? '' : ' With the same words it would be in doubt again.'}`);
  if (why !== null) return lines(`${opening} ${NEXT.look} The answer ${of} to question ${item} still cannot be taken for theirs.`, notTheirs(why), check(item));
  const orders = means === 'agrees' || (isFinal && means === 'picks');
  return lines(
    `${opening} ${NEXT.look} The page was the real one, so the answer ${of} to question ${item} counts.`, question.shown.text, chosen(answer), beside(item, answer),
    orders ? `You can go on, with front-desk use ${item}` : means !== 'declines' && 'You can go on.', check(item),
  );
}
/** What a person wrote to the coordinator on the page. The carrier brings the last message of this turn back there. */
function toCoordinator(opening        , mark        , { person, at, why, doubt, inDoubt: read, words, files }                                             )         {
  const said = why === null ? { words, files } : read;
  if (said === null) return lines(`${opening} ${NEXT.look} Something came as words to you.`, notTheirs(why ?? '', doubt), check(mark));
  return lines(
    `${opening} ${NEXT.answer} ${person} wrote to you on their page, ${when(at)}.`, said.words, fromThem(mark, said.files),
    doubt && `Not signed. ${inDoubt(doubt)[0]}`, 'These are words, and never a consent. The last message of this turn stands on the page.',
  );
}
/** A letter as it stands in the thread that asked: the mark, what to do next, the question, and the answer word for word. */
function letter(one        )         {
  const { opening, item } = one;
  if (one.kind === 'back') return `${opening} ${NEXT.wait} The answer ${one.of} to question ${item} was taken back and does not count any more. Do not begin. If you have begun, say what is done: front-desk reply ${item} "..."`;
  if (one.kind === 'went-back') return lostIn(opening, NEXT.look, one, one.lost);
  if (one.kind === 'closed' && one.wentBack) return lines(`${opening} ${NEXT.look} At ${when(one.wentBack.at)} the desk went back to its copy of ${when(one.wentBack.copy)}, and nobody knows whether question ${item} was answered in between. So it was closed.`, 'Look whether it was done already, then ask anew.');
  if (one.kind === 'closed') return lines(`${opening} ${NEXT.look} ${closing(item, one)}This is no answer to ${item}. If it does not settle it, ask anew.`, one.cites !== null && one.cites.answer.wentBack !== null && ofTheCopy(one.cites.answer.wentBack), one.cites && check(one.cites.item));
  if (one.kind === 'later') return `${opening} ${NEXT.wait} Question ${item} was put off until ${one.until === null ? 'they sit at a computer' : when(one.until)}. Do not ask again, and go on with the rest.`;
  if (one.kind === 'in-vain') return lines(`${opening} ${NEXT.anew} No answer to question ${item}, as it reads since ${when(one.reads)}, counts any more.`, one.question && one.question.shown.text, askAnew(item, one.vain));
  if (one.kind === 'clear') return cleared(one);
  if (one.kind === 'words') return toCoordinator(opening, item, one.words);
  const { question, answer, isFinal, replaces } = one;
  const { person, at, why, doubt } = answer;
  const said = why === null ? answer : answer.inDoubt;
  /** What nobody here can hold to be signed by a person is not repeated: it could be anybody's. */
  if (said === null) return lines(`${opening} ${NEXT.look} Something came as an answer to question ${item}.`, notTheirs(why ?? '', doubt), check(item));
  const [orders, onlyWords] = [said.means === 'agrees' || (isFinal && said.means === 'picks'), said.means === 'words'];
  const next = why !== null || orders ? NEXT.look : onlyWords ? isFinal ? NEXT.anew : NEXT.words : replaces !== null ? NEXT.this : NEXT.act;
  const [lacks, then] = doubt ? inDoubt(doubt) : [];
  return lines(
    `${opening} ${next} ${person} answered question ${item}, ${when(at)}.`, question.shown.text,
    chosen(said), beside(item, said),
    replaces !== null && `It replaces the answer of ${when(replaces)}. If you have begun, say what is done: front-desk reply ${item} "..."`,
    doubt && lines(`Not signed. ${lacks}`, orders && `Nothing may be done yet. ${then}`),
    why === null && orders && `Just before ${said.means === 'agrees' ? 'it goes out' : 'it is done'}: front-desk use ${item}`,
    why === null && onlyWords && (isFinal ? `Nothing was ${question.kind === 'consent' ? 'agreed to' : 'chosen'}. Mend the question by the words, then: front-desk change ${item} <file>` : `${question.kind === 'steps' ? 'They do not say that the steps are done.' : 'Nothing was chosen.'} If the words ask you something: front-desk reply ${item} "..." If the question needs other words: front-desk change ${item} <file>`),
    check(item),
  );
}
return { letter };
})();
partsOfThisVersion['src/doors/letters.ts'] = await (async () => {
const { letter: letter } = partsOfThisVersion['src/words/typed/letter.ts'];
/** A letter in the words that stand in the thread. */
const written                      = (one) => letter(one);
return { written };
})();
partsOfThisVersion['src/apps/carrier.ts'] = await (async () => {
const { bring: bring, broughtHere: broughtHere, byThread: byThread, callDesk: callDesk, CARRIES: CARRIES, countsOf: countsOf, hear: hear, keepsOldWords: keepsOldWords, leadOf: leadOf, learn: learn, nothingAsked: nothingAsked, nothingHeard: nothingHeard, nothingLost: nothingLost, nothingTold: nothingTold, LETTERS: STANDS, ownOf: ownOf, reach: reach, remembered: remembered, tellsInVain: tellsInVain, tellsLost: tellsLost, whereTo: whereTo, writeLetters: writeLetters } = partsOfThisVersion['src/asking/offers.ts'];
const { againAt: againAt, begin: begin, compare: compare, comparedIn: comparedIn, doubtOf: doubtOf, DOUBTS: DOUBTS, doubtsAt: doubtsAt, readAgain: readAgain, readDoubts: readDoubts, tellUnlike: tellUnlike, writeAlone: writeAlone } = partsOfThisVersion['src/print/offers.ts'];
const { MINUTE: MINUTE, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { isAddress: isAddress, isNetwork: isNetwork } = partsOfThisVersion['src/shared/domain/spelled.ts'];
/** What a carrier needs beside that to bring letters into the threads of its computer. */
/** So long a page that fits nothing and then says nothing is asked again and again, for a desk that starts anew needs a moment. */
const PATIENCE = 40 * SECOND;
/** About once a minute, at a moment that the server cannot foresee. */
const [SOONEST, SPREAD, ONCE_MORE] = [45 * SECOND, 30 * SECOND, 2 * SECOND];
function carrier(ports       , { pages, network, desk, compares: wanted = false }          ) {
  /** Null before the start. */
  let compares                 = null;
  let book              = null;
  /** How the pages differ that did so at their last look. */
  let unlike                  = [];
  /** Why it did not start, until it does. */
  let refused                = null;
  /** Everything that writes goes one after the other. */
  let last                   = Promise.resolve();
  const inTurn =    (work                  )             => { const mine = last.then(work); last = mine; return mine; };
  async function round(asked                   , until = ports.clock.passed() + PATIENCE) {
    if (!book) return;
    const came = await compare(ports, book, asked, { pages, network }, ports.clock.passed() < until);
    book = came.book;
    unlike = await tellUnlike(ports, { memory: book.memory, network }, unlike, came.strange);
    if (came.soon.length) ports.clock.after(ONCE_MORE, () => inTurn(() => round(came.soon, until)));
    else next();
  }
  const next = (does = () => round(pages)) => ports.clock.after(SOONEST + ports.chance.below(SPREAD + 1), () => inTurn(does));
  /** Said again and again, for a word that nobody renews stops counting: the desk may name another computer meanwhile, and then somebody has to compare. */
  async function saysAlone() {
    const put = await ports.doubts.put(DOUBTS, writeAlone(ports.clock.now()));
    refused = put === 'written' ? null : put === 'no room' ? 'no-room' : 'no-doubts';
    next(saysAlone);
  }
  /** Whether this file is there and says anything but that nobody compares. */
  async function hasCompared() {
    const lies = await ports.doubts.get(DOUBTS);
    const read = typeof lies === 'string' ? null : readDoubts(lies.text);
    return lies !== 'nothing there' && !(read?.ok && read.value.alone !== null);
  }
  /** Only a desk that names no other computer is alone. Then nobody would compare but the one that serves. One that compared before goes on, or its last word would stand for ever. */
  const isWanted = async () => wanted || desk?.computers.length !== 0 || await ports.journal.lines() !== 'nothing there' || await hasCompared();
  async function holds()                        {
    const hold = await ports.doubts.hold(DOUBTS);
    return hold === 'held' ? done(null) : refuse(hold === 'could not ask' ? 'no-lock' : 'another-writer');
  }
  async function begins()                        {
    compares = await isWanted();
    if (!compares) {
      const hold = await holds();
      if (hold.ok) await saysAlone();
      return hold;
    }
    const page = pages.find((one) => !isAddress(one));
    if (page !== undefined) return refuse(`bad-page:${page}`);
    if (!isNetwork(network)) return refuse(`bad-network:${network}`);
    /** Before anything of the journal is believed, for another program may be writing it. */
    const hold = await holds();
    if (!hold.ok) return hold;
    const begun = await begin(ports, pages, network);
    if (!begun.ok) return begun;
    book = begun.value;
    ports.clock.after(0, () => inTurn(() => round(pages)));
    return done(null);
  }
  return {
    start: ()                        => inTurn(async () => { refused = null; const came = await begins(); if (!came.ok) refused = came.refused; return came; }),
    /** Whoever installs a version asks for this as the last thing. Null where nobody compares. */
    readAgain: ()                                    => inTurn(async () => {
      if (compares === false) return done(null);
      if (!book) return refuse('not-started');
      const read = await readAgain(ports, book, { pages, network });
      /** Nobody knows what of it stands in the journal, so that is written as a whole the next time. */
      book = read.ok ? read.value.book : { ...book, behind: true };
      return read.ok ? done(read.value.said) : read;
    }),
    status()         {
      const [now, again] = [ports.clock.now(), book?.again ?? null];
      return { compares: compares === true, trouble: refused ?? book?.trouble ?? null, pages: book ? comparedIn(book.memory, pages).map((one) => ({ page: one.page, doubt: doubtOf(one, now), again: againAt(one, again) })) : [] };
    },
  };
}
/** The carrier says to the desk that it has a letter under this name. It is alone on its computer, so it finds its own again after a restart. */
const NAME = 'carrier';
const [COMES, COMES_LATER] = [5 * SECOND, 30 * SECOND];
/** What stands in the way of letters here: the desk cannot be reached, what answers there is older than the one that went back to a copy, or nobody can write down which one that is, a file of this computer cannot be read or written, or nobody can look into the threads. `other-lead` and `closed-talk` stop only the talk with the coordinator: the desk names another thread than `computer.json` does, or nobody can read what was said there. */
/** With one of these the answers still come, so nobody waits longer for them. */
const ONLY_THE_TALK                              = ['other-lead', 'closed-talk'];
/** Fetches the letters for the threads of this computer, checks each by its own files alone, and brings it in once. */
function letters(ports             ) {
  const { clock, settings, keyIn, deskAt, threads, asked, worded, brought, notTheirs, keys, chance, says } = ports;
  let status                = { trouble: null, since: null };
  const troubled = (trouble                ) => { if (trouble !== status.trouble) status = { trouble, since: trouble && clock.now() }; return trouble; };
  /** What this computer has written of it, for whoever asks here from another place. */
  let told                       = null;
  async function tells()                { const now = status; if (told !== now && await settings.put(STANDS, writeLetters(now)) === 'written') told = now; }
  /** Since when it cannot vouch for a page that it never saw right. */
  let unknownSince                = null;
  /** What was brought of the talk, and whether the coordinator worked on it when it was read last. */
  const listened = nothingHeard();
  /** Whose question was open while the page was another one, as far as they were told. */
  const warned = nothingTold();
  /** What the threads have lost by a return of the desk. */
  const losing = nothingLost();
  /** Of which questions it still looks for the words. */
  const wordless = nothingAsked();
  let works = false;
  /** Whether the program that keeps the threads has answered since the start and since a letter found it silent. */
  let isReached = false;
  const newId = () => Array.from({ length: 24 }, () => chance.below(36).toString(36)).join('');
  async function round()                          {
    const there = await reach({ clock, settings, keyIn, deskAt });
    if ('not' in there) return there.not.desk?.answers === false ? 'no-answer' : 'no-desk';
    const { to } = there;
    const { computer: { pages, desk, area, lasting, coordinator } } = to;
    const [before, now] = [await learn(keys, [], { pages, now: clock.now() }), clock.now()];
    const { about, stands } = await doubtsAt(settings, now);
    const doubt = pages.map(stands).find((one) => one !== null) ?? null;
    unknownSince = doubt !== null && doubt.since === null ? unknownSince ?? now : null;
    const came = await callDesk(to, 'round', { counts: typeof before === 'string' ? [] : countsOf(before).slice(-COUNTS_MOST), doubt: doubt && { why: doubt.why, since: doubt.since ?? unknownSince ?? now, until: doubt.until }, working: coordinator === null ? null : works });
    if (!came.ok) return came.not.is === 'old-desk' || came.not.is === 'closed-return' ? came.not.is : 'no-answer';
    /** The end of a key is taken in before anything that this key signed. */
    const list = await learn(keys, came.value.keys, { pages, now });
    if (list === 'could not ask' || list === 'not written') return 'closed-list';
    const { letters: some, talk } = came.value;
    const known = await remembered(asked);
    const lost = desk === null || typeof known === 'string' ? [] : await tellsLost({ settings, to, memory: known, desk, threads, lasting, passed: clock.passed(), says }, losing);
    const named = coordinator !== null && some.some(({ kind }) => kind === 'words') ? await threads.named({ id: null, title: coordinator }) : [];
    const lead = coordinator === null || named === 'could not ask' ? null : leadOf(coordinator, named);
    const all = await Promise.all(byThread(some, lead).map(async (some) => {
      const went         = [];
      for (const letter of some) {
        const own = await ownOf({ keys, asked, worded, notTheirs }, { pages, desk, area, coordinator }, clock.now(), about);
        if (typeof own.memory === 'string' || typeof own.worded === 'string') return ['no-memory'         ];
        const one = await bring({
          by: NAME, threads, asked, brought, notTheirs, own, lasting, coordinator, at: came.value.at, says,
          tells: (said) => callDesk(to, 'letter', said), letsGo: (mark) => callDesk(to, 'release', { mark }, newId()),
        }, letter);
        went.push(one);
        /** The next one waits until this one stands there, so they come in their order. */
        if (one !== 'brought' && one !== 'no-asker' && one !== 'in-doubt' && one !== 'other-lead') break;
      }
      return went;
    }));
    const own = await ownOf({ keys, asked, worded, notTheirs }, { pages, desk, area, coordinator }, clock.now(), about);
    const words = await keepsOldWords(worded, { own, passed: clock.passed(), open: waiting }, wordless);
    const inVain = await tellsInVain({ threads, own, lasting, passed: clock.passed(), open: waiting, says }, warned);
    const met = [...lost, ...all.flat(), ...inVain];
    /** It is asked before a letter waits, for the person hears of it only when one stays on its way. */
    isReached = !met.includes('closed-threads') && (isReached || await threads.answers() === 'yes');
    const lettersStay = (['no-memory', 'closed-threads', 'not-taken', 'no-asker']         ).find((one) => met.includes(one)) ?? (words !== 'written' ? 'no-memory' : !isReached ? 'closed-threads' : list === 'damaged' ? 'damaged-list' : null);
    const talks = await listens();
    return lettersStay ?? talks;
    /** All of them, or null when the desk does not say. A part that brings nothing further is no end. */
    async function waiting()                                               {
      const questions                                         = [];
      for (;;) {
        const after = questions.at(-1)?.item ?? null;
        const said = await callDesk(to, 'list', { project: null, thread: null, after });
        if (!said.ok || said.value.questions.some(({ item }) => item <= (after ?? 0)) || (said.value.more && said.value.questions.length === 0)) return null;
        questions.push(...said.value.questions);
        if (!said.value.more) return questions;
      }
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
  const next = (ms        )       => clock.after(ms, async () => { const trouble = troubled(await round()); await tells(); next(trouble === null || ONLY_THE_TALK.includes(trouble) ? COMES : COMES_LATER); });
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
return { carrier, letters };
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
const NEW      = { state: 'kept', until: null, out: null, code: null, first: null, n: null, post: null, back: null, cleared: null, ended: null, late: false, use: null, replies: [] };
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
/** Its agent answered beside the question and has done nothing by it yet, so the question waits again. */
const isAskedBack = ({ state, replies, use }     ) => state === 'sent' && replies.length > 0 && use === null;
/** Its question no longer waits for this person. */
const hasAnswered = ({ state }     ) => state === 'kept' || state === 'sent';
const stateOf = (way     )        => way.state === 'sent' ? hasArrived(way) ? 'arrived' : 'begun' : way.state;
return { STATES, KEY_ENDED, held, refusedAt, sentAt, takenBack, doubtNow, isInDoubt, isClearing, isHere, hasArrived, isUnsure, isUnsaid, isGone, isAskedBack, hasAnswered, stateOf };
})();
partsOfThisVersion['src/answers/domain/book.ts'] = await (async () => {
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
/** The latest hour in an answer to this question that was taken here, in whatever wording it was asked, also when the answer was taken back. A computer that has seen that one takes none with an earlier hour. */
const lastTaken = (book      , item        )                => placedIn(book, item).flatMap(({ one }) => one.way.state === 'refused' ? [] : [one.text.at]).toSorted().at(-1) ?? null;
/** The same answer once more, from a device that never heard the reply: the same key, print and moment, whatever became of it. */
const sameIn = (book      , { key, print, at }      ) => book.answers.find(({ text }) => text.key === key && text.print === print && text.at === at) ?? null;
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
const orders = ({ text, question }       , needsFinger                         ) => text.pick !== null && needsFinger(question) && !(question.kind === 'consent' && text.agreed === null);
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
const filesWaitingFor = (book      , person        ) => book.answers.filter((one) => one.person === person && isWaiting(one)).flatMap(({ text }) => text.files);
const sizeOf = ({ question, text }       )         => weightOf(question) + weightOf(text);
/** Changes one answer, also where a later one stands in its place. */
function onWay(book      , name                                , move                   )       {
  const change = (one        )         => isOne(name)(one) ? { ...one, way: move(one.way) } : one.before ? { ...one, before: change(one.before) } : one;
  return { ...book, answers: book.answers.map(change) };
}
/** A later answer takes the place of the one before. When it never leaves the desk, that one stands there again. */
function placed(book      , line                          , way     )       {
  const { person, instead, text: { item } } = line.answer;
  const before = instead === null ? null : answerIn(book, person, instead);
  return { ...book, answers: [...book.answers.filter((one) => one !== before), { ...line.answer, at: line.at, way, before, opened: false }], later: book.later.filter((one) => !isSame(one, { person, item })) };
}
function standsAgain(book      , line                                , next      )       {
  const before = answerIn(book, line.person, line.id)?.before;
  return before && !answerIn(next, before.person, before.id) ? { ...next, answers: [...next.answers, before] } : next;
}
const isSame = (one                                  , other                                  ) => one.person === other.person && one.item === other.item;
const counted = (book      , line                                , n               )       => { const one = answerIn(book, line.person, line.id); return one && n !== null ? { ...book, letters: new Map(book.letters).set(one.text.item, n) } : book; };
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
    case 'replied': return heard(onWay(book, line, (way) => ({ ...way, replies: [...way.replies, { at: line.at, words: line.words }] })), line.once);
    case 'later': return { ...book, later: [...book.later.filter((one) => !isSame(one, line)), { person: line.person, item: line.item, title: line.title, at: line.at, until: line.until, letter: null }] };
    case 'later-told': return { ...book, later: book.later.map((one) => isSame(one, line) ? { ...one, letter: { n: line.n, post: posted(line.at) } } : one), letters: new Map(book.letters).set(line.item, line.n) };
    case 'later-letter': return { ...book, later: book.later.map((one) => isSame(one, line) && one.letter?.n === line.n ? { ...one, letter: { ...one.letter, post: moved(one.letter.post, line) } } : one) };
    case 'clear': return counted(onWay(book, line, (way) => ({ ...way, cleared: { n: line.n, post: posted(line.at) } })), line, line.n);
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
/** Whether somebody has decided this wording. Words alone decide nothing. */
const isDecided = (book      , asked                                 ) => (endedBy(book, asked)?.text.pick ?? null) !== null;
/** The answer that ended this wording of a question: its ten seconds are over. */
const endedBy = (book      , asked                                 ) => { const one = standingOf(book, asked); return one?.way.state === 'sent' ? one : null; };
return { UNTIL_THERE, EMPTY, answerIn, placedIn, everyAnswer, lastTaken, sameIn, standingOf, byMark, isStopped, markOf, nextLetter, wentBack, isOfTheCopy, orders, laterByMark, inDoubt, hasLeft, shortened, waitingOf, filesWaitingFor, sizeOf, after, isHeld, isInTheWay, isDecided, endedBy, isUnsaid: isUnsaid };
})();
partsOfThisVersion['src/answers/domain/handed.ts'] = await (async () => {
const { anObject: anObject, isOf: isOf, isText: isText, isWhole: isWhole, listOf: listOf, orNull: orNull } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { isSecond: isSecond } = partsOfThisVersion['src/shared/domain/moment.ts'];
/** What a page hands in as an answer. The question comes with it as the person saw it, for it may read otherwise by now; its print is signed. */
/** Every name that comes with an answer stays here after the answer has left. */
const isName       = (one) => isText(one) && (one          ).length <= 500;
const SHOWN = isOf({ kind: isName, text: isText, options: listOf(isOf({ choice: isText })), agree: orNull(isOf({ text: isText })), steps: listOf(anObject), files: listOf(anObject) });
const QUESTION = isOf({ desk: isName, area: isName, item: isName, project: isName, kind: isName, print: isName, since: isText, asks: orNull(isText), for: orNull(isText), shown: SHOWN });
const TEXT = isOf({ desk: isName, area: isName, item: isName, kind: isName, print: isName, pick: orNull(isWhole), agreed: orNull(isText), words: orNull(isText), files: listOf(isOf({ sha256: isText, bytes: isWhole, name: isText })), key: isName, person: isName, at: isSecond });
const FITS = isOf({ id: isText, about: orNull(isWhole), instead: orNull(isText), question: QUESTION, proof: isOf({ text: TEXT, signed: anObject }) });
const isHandedIn = (one         )                  => FITS(one);
return { isHandedIn };
})();
partsOfThisVersion['src/answers/acts/give.ts'] = await (async () => {
const { answeredBy: answeredBy, isBefore: isBefore, mayAnswer: mayAnswer, maySee: maySee, wrongHour: wrongHour } = partsOfThisVersion['src/people/offers.ts'];
const { isWhole: isWhole, needsFinger: needsFinger } = partsOfThisVersion['src/questions/offers.ts'];
const { answersOf: answersOf } = partsOfThisVersion['src/shared/both/answers.js'];
const { agreesTo: agreesTo } = partsOfThisVersion['src/shared/both/signed.js'];
const { later: later, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isInCopy: isInCopy } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { answerIn: answerIn, hasLeft: hasLeft, lastTaken: lastTaken, nextLetter: nextLetter, sameIn: sameIn, shortened: shortened, sizeOf: sizeOf, standingOf: standingOf, waitingOf: waitingOf, wentBack: wentBack } = partsOfThisVersion['src/answers/domain/book.ts'];
const { isHandedIn: isHandedIn } = partsOfThisVersion['src/answers/domain/handed.ts'];
const { hasArrived: hasArrived, isHere: isHere } = partsOfThisVersion['src/answers/domain/state.ts'];
/** What an answer is judged by. `question`: how this one reads now, or null when nobody asks it any more. `hasFiles` says whether the bytes that it names are here. */
const WORDS_MOST = 5_000_000;
const IN_HAND_MS = 10 * SECOND;
const isAbout = (question       , { text }                   ) => question.desk === text.desk && question.area === text.area && question.item === text.item && question.kind === text.kind && question.print === text.print && isWhole(question);
/** A consent names all that goes out by its sum, so another computer can tell what was agreed to without the question. */
const agreesRightly = (question       , { pick, agreed }               ) => { const sent = agreesTo(question, pick); return agreed === (sent === null ? null : sumOf(sent)); };
const firstOf = ({ text, person }        )        => ({ at: text.at, person, pick: text.pick });
/** Why an answer cannot go to its agent, or null. Whoever may not see the question hears that it is gone, as when it had never been there. */
function why(book      , who      , { text }       , instead               , question              )                                               {
  if (question === null || !maySee(who, question)) return { code: 'gone', first: null };
  if (question.print !== text.print) return { code: 'changed', first: null };
  /** It may have been answered after the copy and done since, so nobody orders it once more under this number. */
  if (needsFinger(question) && isInCopy(wentBack(book), text.item)) return { code: 'went-back', first: null };
  const standing = standingOf(book, text);
  if (standing !== null && standing !== instead) return { code: 'answered', first: firstOf(standing) };
  if (instead === null) return null;
  if (instead.text.item !== text.item || instead.text.print !== text.print) return { code: 'changed', first: null };
  if (instead.way.use) return { code: 'used', first: null };
  return hasArrived(instead.way) ? null : { code: 'changed', first: null };
}
/** What is written down of an answer that came, nothing when it is here already. What the device should never have sent is refused. */
function judged(book      , who      , { id, about, instead, question, proof }          , around        )                          {
  const { text } = proof;
  const same = sameIn(book, text);
  if (same) return same.person === who.name && same.id === id && (hasLeft(same) || JSON.stringify(same.text) === JSON.stringify(text)) ? done([]) : refuse('bad-call');
  const by = answeredBy(around.people, proof, around.now);
  if (!by.ok) return by.hours ? by : refuse('bad-signature');
  if (by.value.person !== who.name) return refuse('bad-signature');
  const fits = isAbout(question, proof) && agreesRightly(question, text) && (text.pick === null || answersOf(question)[text.pick - 1] !== undefined);
  if (!fits || answerIn(book, who.name, id) !== null) return refuse('bad-call');
  /** Words alone decide nothing, so a session is enough for them. */
  if (text.pick !== null && needsFinger(question) && by.value.strength !== 'finger') return refuse('bad-signature');
  const answer        = { id, person: who.name, question, text, signed: proof.signed, about, instead };
  if (around.isFull || around.takesFiles?.(text.files) === false) return refuse('no-room');
  if (waitingOf(book, who.name) + sizeOf(answer) > (around.most ?? WORDS_MOST)) return refuse('no-room');
  const replaced = instead === null ? null : answerIn(book, who.name, instead);
  const stops = why(book, who, answer, replaced, around.question);
  if (stops) return done([{ kind: 'refused', at: around.now, answer: { ...answer, instead: null }, ...stops }]);
  /** Whose it is stands outside the print, so the desk says it and not the page. */
  if (!mayAnswer(who, around.question ?? question)) return refuse('bad-call');
  const other = lastTaken(book, text.item);
  if (isBefore(text.at, question.since, around.now) || (other !== null && text.at < other)) return wrongHour(around.now, other);
  return done([{ kind: 'given', at: around.now, answer, until: later(around.now, IN_HAND_MS) }]);
}
/** Takes an answer and holds it for ten seconds. */
async function give(answers         , who      , handed         , around        )                        {
  if (!isHandedIn(handed)) return refuse('bad-call');
  const first = judged(answers.book, who, handed, around);
  if (!first.ok) return first;
  /** What was not taken keeps its files too, as far as they are here. */
  if (first.value.length && !await around.hasFiles(handed.proof.text.files) && first.value.some(({ kind }) => kind === 'given')) return refuse('no-file');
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
const holdsSomething = ({ question, way, text }        ) => text.pick !== null && needsFinger(question) && way.use === null;
/** Ends an answer. One whose agent has it already can be ended only while it orders an act that nobody has begun; for any other it is too late. */
async function takeBack(answers         , who      , id        , now        )                        {
  const person = who.name ?? '';
  const came = await answers.decide((book) => {
    const one = answerIn(book, person, id);
    if (!one) return refuse('unknown-answer');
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
const { canonical: canonical } = partsOfThisVersion['src/shared/both/signed.js'];
const { holderOf: holderOf, moved: moved } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { before: before } = partsOfThisVersion['src/shared/domain/once.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { isInCopy: isInCopy } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { byMark: byMark, inDoubt: inDoubt, isOfTheCopy: isOfTheCopy, isStopped: isStopped, laterByMark: laterByMark, nextLetter: nextLetter, orders: orders, wentBack: wentBack } = partsOfThisVersion['src/answers/domain/book.ts'];
const nameOf = ({ person, id }        ) => ({ person, id });
const postOf = ({ way }        , about                             ) => about === 'answer' ? way.post : about === 'back' ? way.back?.post : way.cleared?.post;
/** Writes down what became of a letter. The same twice, or something older than what is known, changes nothing. Of two that would write it the first one does. */
async function carried(answers         , mark        , became        )                                                                              {
  let holder                              = null;
  const came = await answers.decide((book) => {
    const [found, later] = [byMark(book, mark), laterByMark(book, mark)];
    if (!found && !later) return refuse('gone');
    const post = later ? later.letter?.post : found && postOf(found.one, found.about);
    if (!post || (found?.about === 'answer' && found.one.way.state === 'taken-back' && post.state === 'waits')) return refuse('ended');
    if (became.became === 'begun' && post.state === 'ended' && (post.on !== became.on || post.by !== became.by)) return refuse('ended');
    holder = became.became === 'released' ? null : holderOf(post, became);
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
const reply = (answers         , call      , { mark, words }                 , now        )                        =>
  once(answers, call, mark, (one) => done({ kind: 'replied', at: now, ...nameOf(one), once: call, words }));
/** Whether the desk went back to a copy that held this answer, or its question. Only one that can be undone may have been answered since. */
const wasCopied = (book      , mark        , needsFinger                         ) => {
  const one = byMark(book, mark)?.one;
  return isInCopy(wentBack(book), mark.split('/')[0]          ) && (!one || isOfTheCopy(book, one) || needsFinger(one.question));
};
/**
 * Uses an answer up, just before the one act that it orders. `answer`: the sum of what was signed, so nobody takes another one than they
 * have checked. The same call gets the same yes again, for the first one may never have been heard, unless the person wanted to stop it meanwhile.
 * `print`: how its question reads now, or null when nobody asks it any more. `area`: that of the computer that takes it, when another one asked.
 */
const use = (answers         , call      , { mark, agreed, answer, what }               , { now, area, needsFinger, print }                                                                                              )                        => wasCopied(answers.book, mark, needsFinger) ? Promise.resolve(refuse('went-back')) : once(answers, call, mark, (one, by, book) => {
  const { text, way } = one;
  if (way.state !== 'sent' || by !== null) return refuse('ended');
  if (!orders(one, needsFinger)) return refuse('no-consent');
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
function returned(copied      , line              , { by, needsFinger, reads }        )           {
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
  const isOpen = ({ one, by: other }                                    ) => other === null && one.way.state === 'sent' && one.way.use === null && orders(one, needsFinger) && reads(one.text.item) === one.text.print;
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
const { mayAnswer: mayAnswer, maySee: maySee } = partsOfThisVersion['src/people/offers.ts'];
const { isMoment: isMoment } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { answerIn: answerIn, nextLetter: nextLetter, UNTIL_THERE: UNTIL_THERE } = partsOfThisVersion['src/answers/domain/book.ts'];
const { sweep: sweep } = partsOfThisVersion['src/answers/acts/give.ts'];
/** "Not now". The question stays where it is, and whoever asked goes on with the rest. `tells`: there is a thread that can hear of it. */
async function putOff(answers         , who      , question              , until        , { now, tells }                                 )                        {
  if (!question || !maySee(who, question)) return refuse('gone');
  if (until !== UNTIL_THERE && !(isMoment(until) && until > now)) return refuse('bad-call');
  const [person, { item, shown: { text: title } }] = [who.name ?? '', question];
  return answers.decide((book) => {
    if (book.later.some((one) => one.person === person && one.item === item && one.until === until)) return done([]);
    /** Whoever only reads a question puts it off for themselves alone. */
    return done([{ kind: 'later', at: now, person, item, title, until }, ...tells && mayAnswer(who, question) ? [{ kind: 'later-told', at: now, person, item, n: nextLetter(book, item) }         ] : []]);
  });
}
const bringBack = (answers         , who      , item        , now        )                        => answers.add({ kind: 'now', at: now, person: who.name ?? '', item });
/** The person has seen why an answer did not count, so its question stands open again. */
async function open(answers         , who      , id        , now        )                        {
  const person = who.name ?? '';
  if (!answerIn(answers.book, person, id)) return refuse('unknown-answer');
  const came = await answers.add({ kind: 'opened', at: now, person, id });
  if (came.ok) await sweep(answers);
  return came;
}
return { putOff, bringBack, open };
})();
partsOfThisVersion['src/answers/domain/left.ts'] = await (async () => {
const { needsFinger: needsFinger } = partsOfThisVersion['src/questions/offers.ts'];
const { isMoment: isMoment, latest: latest } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { isAskedBack: isAskedBack, isClearing: isClearing } = partsOfThisVersion['src/answers/domain/state.ts'];
const { endedBy: endedBy, placedIn: placedIn } = partsOfThisVersion['src/answers/domain/book.ts'];
/** Whether it orders an act that nobody has begun and nobody has stopped. A refusal orders nothing. */
function isUnused({ way, text: { pick }, question }        )          {
  return way.state === 'sent' && way.use === null && pick !== null && needsFinger(question) && !(question.kind === 'consent' && pick !== 1) && way.n !== null;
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
  const isOpen = ended === null && (last === null || last.text.pick === null || isAskedBack(last.way));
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
  const one = placedIn(book, item).map(({ one }) => one).filter(({ text, way }) => text.pick === null && text.words !== null && way.state === 'sent').toSorted((a, b) => a.at.localeCompare(b.at)).at(-1);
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

return { give: partsOfThisVersion['src/answers/acts/give.ts'].give, IN_HAND_MS: partsOfThisVersion['src/answers/acts/give.ts'].IN_HAND_MS, keepBack: partsOfThisVersion['src/answers/acts/give.ts'].keepBack, send: partsOfThisVersion['src/answers/acts/give.ts'].send, takeBack: partsOfThisVersion['src/answers/acts/give.ts'].takeBack, carriedAnswer: partsOfThisVersion['src/answers/acts/letters.ts'].carried, clears: partsOfThisVersion['src/answers/acts/letters.ts'].clears, did: partsOfThisVersion['src/answers/acts/letters.ts'].did, hasTaken: partsOfThisVersion['src/answers/acts/letters.ts'].hasTaken, reply: partsOfThisVersion['src/answers/acts/letters.ts'].reply, use: partsOfThisVersion['src/answers/acts/letters.ts'].use, answersReturned: partsOfThisVersion['src/answers/domain/return.ts'].returned, bringBack: partsOfThisVersion['src/answers/acts/put-off.ts'].bringBack, open: partsOfThisVersion['src/answers/acts/put-off.ts'].open, putOff: partsOfThisVersion['src/answers/acts/put-off.ts'].putOff, afterAnswers: partsOfThisVersion['src/answers/domain/book.ts'].after, answerIn: partsOfThisVersion['src/answers/domain/book.ts'].answerIn, NO_ANSWERS: partsOfThisVersion['src/answers/domain/book.ts'].EMPTY, endedBy: partsOfThisVersion['src/answers/domain/book.ts'].endedBy, everyAnswer: partsOfThisVersion['src/answers/domain/book.ts'].everyAnswer, filesWaitingFor: partsOfThisVersion['src/answers/domain/book.ts'].filesWaitingFor, isOfTheCopy: partsOfThisVersion['src/answers/domain/book.ts'].isOfTheCopy, wentBack: partsOfThisVersion['src/answers/domain/book.ts'].wentBack, isDecided: partsOfThisVersion['src/answers/domain/book.ts'].isDecided, isHeld: partsOfThisVersion['src/answers/domain/book.ts'].isHeld, isInTheWay: partsOfThisVersion['src/answers/domain/book.ts'].isInTheWay, standingOf: partsOfThisVersion['src/answers/domain/book.ts'].standingOf, KEPT_MS: partsOfThisVersion['src/answers/domain/files.ts'].KEPT_MS, lackedBy: partsOfThisVersion['src/answers/domain/files.ts'].lackedBy, wentByRule: partsOfThisVersion['src/answers/domain/files.ts'].wentByRule, wornOut: partsOfThisVersion['src/answers/domain/files.ts'].wornOut, laterFor: partsOfThisVersion['src/answers/domain/left.ts'].laterFor, wroteLast: partsOfThisVersion['src/answers/domain/left.ts'].wroteLast, held: partsOfThisVersion['src/answers/domain/state.ts'].held, isHere: partsOfThisVersion['src/answers/domain/state.ts'].isHere, readAnswers: partsOfThisVersion['src/answers/forms/answers.ts'].readLine, writeAnswers: partsOfThisVersion['src/answers/forms/answers.ts'].writeLine };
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
/** The letters that this computer has to carry, the oldest first. That something was taken back goes only behind the answer itself. */
function lettersFor(who      , book      , questionOf                                   , now        )                    {
  const all = placedIn(book).flatMap(({ one, next })           => {
    const { way: { post, back, cleared }, text: { item }, person, question } = one;
    const asked = questionOf(item);
    if (!asked?.thread || asked.on !== who.computer || !post) return [];
    const [to, answer] = [asked.thread, toldOf(book, one, next)];
    if (post.state !== 'ended') return answer && !(one.way.state === 'taken-back' && post.state === 'waits') ? [{ kind: 'answer', mark: answer.mark, at: one.at, to, way: wayOf(post), answer }] : [];
    if (answer && answer.ended === null && cleared && isClearing(one.way)) return [{ kind: 'clear', mark: markOf(one, cleared.n), at: cleared.post.at, to, way: wayOf(cleared.post), answer, of: answer.mark }];
    return answer && back && back.post.state !== 'ended' ? [{ kind: 'back', mark: markOf(one, back.n), at: one.way.ended ?? one.at, to, way: wayOf(back.post), item: Number(item), title: question.shown.text, person, of: answer.mark }] : [];
  });
  return [...all, ...waitsFor(who, book, questionOf, now)].toSorted((one, other) => one.at.localeCompare(other.at));
}
return { answersTo, markedFor, heardOf, standsFor, shortFor, lettersFor };
})();
partsOfThisVersion['src/answers/views/log.ts'] = await (async () => {
const { maySee: maySee } = partsOfThisVersion['src/people/offers.ts'];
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
    signed: doubt === null, not_signed: doubt === null ? null : { why: doubt, on: computer(who, on), since: at, at }, replies: way.replies,
    before: before && { pick: before.text.pick, words: before.text.words, at: before.at, signed: doubtNow(before.way.post, (there) => counts(there, before.text.key)) === null }, key: isUnsaid(way) ? text.key : null,
  };
}
/** The part of the talk that is about answers, and what must not be missed of it. */
function answersFor(who      , book      , askedOn         , read                           , isFileGone        , counts        , now        ) {
  const own = book.answers.filter((one) => one.person === who.name && !isGone(one.way) && !hasLeft(one));
  const shown = own.map((one) => entryOf(who, one, askedOn, isFileGone, counts, now));
  const later = book.later.filter(({ person, until }) => person === who.name && (until > now || until === 'computer'));
  const isUnfetched = ({ way: { state, post }, at }        ) => state === 'sent' && post?.state === 'waits' && after(at, UNFETCHED_MS) <= now;
  const back = wentBack(book);
  const news = [
    ...back === null ? [] : [{ id: `went-back ${back.at}`, code: 'went-back', title: '', at: back.copy }],
    ...shown.filter(({ state, code, key }) => state === 'refused' && code !== null && key === null).map((one) => ({ id: `lost ${one.id}`, code: 'does-not-count', title: one.question.shown.text, entry: one.id, at: one.at, weak: one.code !== 'answered' })),
    ...own.filter(isUnfetched).map(({ id, question, at }) => ({ id: `unread ${id}`, code: 'not-read', title: question.shown.text, entry: id, at })),
  ].filter(({ id }) => !read(id));
  return {
    log: [...shown, ...later.map(({ item, title: of, at, until }) => ({ kind: 'put-off', id: `later ${item} ${at}`, at, item, title: of, until }         ))],
    news,
    /** How the questions ended that somebody has answered. Whoever gave the answer hears from which device. */
    ended: book.answers.filter((one) => hasAnswered(one.way) && maySee(who, one.question) && (one.person === who.name || one.way.state === 'sent')).map(({ person, text, at }) => ({ item: text.item, print: text.print, why: 'answered', person, ...person === who.name ? { key: text.key } : {}, pick: text.pick, at })),
  };
}
/** Which questions stand out of sight for this person, and until when others were put off. */
function ownFor(who      , book      , now        ) {
  const mine = book.answers.filter((one) => one.person === who.name);
  return {
    /** One that did not count stays away until the person has seen why. One that never left the desk hides nothing: its question waits again, unless the answer stands there whose place it was to take. Another print is another question. */
    hides({ item, print }       ) {
      const by = endedBy(book, { item, print });
      return (by !== null && !isAskedBack(by.way)) || mine.some((one) => one.text.item === item && one.text.print === print && !isAskedBack(one.way) && (hasAnswered(one.way) || (one.way.state === 'refused' && !isUnsaid(one.way) && !one.opened)));
    },
    gave: (mark        ) => { const one = byMark(book, mark)?.one; return one?.person === who.name ? one.at : null; },
    later: ({ item }       ) => book.later.find((one) => one.person === who.name && one.item === item && (one.until > now || one.until === 'computer'))?.until ?? null,
  };
}
return { answersFor, ownFor };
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
const [EVENING, MORNING] = [23, 7];
function isNight(now        , zone        )          { const { hour } = wallOf(now, zone); return hour >= EVENING || hour < MORNING; }
/** What a device was not called for yet. */
const newOf = ({ called }        , reasons                   )                    => reasons.filter((reason) => !reason.again && !called.some(({ row, mark, over }) => row === reason.row && mark === reason.mark && !over));
const asCalled = ({ row, mark }        )         => ({ row, mark, over: false });
const add = (book      , { reasons, ...one }                                                                     )       => [
  /** A browser that has lost its memory comes under another name to the same address. */
  ...book.filter(({ id, to }) => id !== one.id && to.endpoint !== one.to.endpoint),
  /** What waits already stands on the page that is open there. */
  { ...one, refused: false, called: book.find(({ id }) => id === one.id)?.called ?? reasons.map(asCalled) },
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
return { isZone, isNight, newOf, add, without, refusedAt, calledFor, overIn };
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
const { add: add, calledFor: calledFor, isNight: isNight, newOf: newOf, overIn: overIn, refusedAt: refusedAt, without: without } = partsOfThisVersion['src/calls/domain/book.ts'];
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
    const isSeen = (one        ) => lookedAt(callee.id) > sinceOf(one);
    const seen = fresh.filter(isSeen);
    if (seen.length > 0) { await change((all) => calledFor(all, now, seen), false); tells('open'); }
    const due = fresh.filter((one) => !isSeen(one) && (one.urgent || !isNight(clock.now(), callee.zone)));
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
      book.some(({ id, to }) => id !== one.id && to.endpoint === one.to.endpoint && !(to.keys.p256dh === one.to.keys.p256dh && to.keys.auth === one.to.keys.auth)) ? Promise.resolve(refuse('bad-call')) : change((all) => add(all, one), true),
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

return { openCalls: partsOfThisVersion['src/calls/acts/call.ts'].openCalls, isNight: partsOfThisVersion['src/calls/domain/book.ts'].isNight, isZone: partsOfThisVersion['src/calls/domain/book.ts'].isZone, filled: partsOfThisVersion['src/calls/domain/call.ts'].filled, isDevice: partsOfThisVersion['src/calls/domain/device.ts'].isDevice, readCalls: partsOfThisVersion['src/calls/forms/calls.ts'].readCalls, writeCalls: partsOfThisVersion['src/calls/forms/calls.ts'].writeCalls };
})();
partsOfThisVersion['src/calls/views/reasons.ts'] = await (async () => {
const { mayAnswer: mayAnswer, maySee: maySee } = partsOfThisVersion['src/people/offers.ts'];
const { THE_PAGE: THE_PAGE, waitsFor: waitsFor } = partsOfThisVersion['src/shared/both/answers.js'];
const { wallOf: wallOf } = partsOfThisVersion['src/shared/both/hours.js'];
const { filled: filled } = partsOfThisVersion['src/calls/domain/call.ts'];
/** What the other areas made for this person, each by a view of its own. */
/** Everything for which this person can be called now, with the number that stands on the icon. */
function reasonsFor(who      , { waits, log, differs, alarms }       , says           , zone        )                                                {
  const now = waits.filter((one) => one.now.later === null && maySee(who, one));
  const mine = now.filter((one) => mayAnswer(who, one));
  const hour = (moment        ) => { const at = wallOf(moment, zone); return `${at.hour}:${String(at.minute).padStart(2, '0')}`; };
  /** Of another area only its name is said, for a notification lies open on a table. */
  const saysOf = ({ area, project, shown }      ) => area === who.areas[0] ? { title: project, text: [shown.short, shown.stands_short].filter(Boolean).join('\n') } : { title: area, text: says.waitsForYou };
  const questions = mine.map((one) => ({ row: one.item, mark: one.print, ...saysOf(one), urgent: one.shown.stands !== null, alone: false, again: log.some(({ key, replies = [], question }) => (Boolean(key) || replies.length > 0) && question?.item === one.item && question.print === one.print) }));
  const changed = differs ? [{ row: THE_PAGE, mark: differs.since, title: says.name, text: filled(differs.on === null ? says.differs : says.differsRuns, { since: hour(differs.since), computer: differs.on ?? '', project: who.projects[0] ?? '' }), urgent: true, alone: true }] : [];
  /** The first line is what they read on the device. */
  const broken = alarms.filter(({ over, opened }) => over === null && opened === null).map(({ id, area, from, text, night, own }) => ({ row: id, mark: id, ...own ? { title: from, text: text.trim().split('\n')[0] ?? '' } : { title: area, text: says.broken.one }, urgent: night, alone: false, alarm: true          }));
  return { reasons: [...questions, ...changed, ...broken], waits: waits.filter((one) => maySee(who, one) && waitsFor(one, who.name)).length };
}
return { reasonsFor };
})();
partsOfThisVersion['src/calls/views/switch.ts'] = await (async () => {
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
/** What the page needs for its switch: the key to which a browser subscribes, and by its sum what this desk has of this browser. `lost` is one that a service has refused. */
function switchFor(who      , book      , key        ) {
  const mine = book.find(({ id }) => id === who.device?.id);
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
/** What Engine Room said of the computers at one moment, and no more of it than the page draws. A word that this version does not know stays the word that came; null is what was not said. */
/** `needs`, `free`: how many cores the job needs there and how many are free, where only they are missing. */
/** `since` is when the job was handed in, and not when what it waits for began. */
/** `on`: only these of a group, none where they may not be named, and null for all of it. */
/** Computers that share one processor, and stand still together. What may not be seen comes as a count. Without a word about what holds them `held` is null. */
/** What Engine Room answers to a question or an act: how the computers stand, a refusal by its code, or a form that this version cannot read. */
/** Two acts about the same thing: the later one takes the place of the earlier. */
const aboutOf = (act     ) => ('group' in act ? `group ${act.group}` : 'renting');
const PERSON = 'person';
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
/** Whether this answer shows that the act has happened. Renting that nobody speaks of is off. */
function isShown(standing          , act     )          {
  if (!('group' in act)) return (standing.rented === null ? false : standing.rented.on) === (act.do === 'rent-on');
  const mine = named(standing, act.group);
  return mine.length > 0 && mine.every(({ held }) => held !== null && (act.do === 'pause' ? isPaused(held) : !held.some(({ by }) => by === PERSON)));
}
/** A name that begins like this would be read as an option of the command, and not as a name. */
const isOption = (name        )          => name.startsWith('-');
/** Engine Room lets a group in for everybody, so a "Resume" would end what a program holds too, and spoil what that protects. */
const PROGRAM_HOLDS = 'program-holds';
/** Why a person cannot ask for this now, by the last thing that Engine Room said, or null when they can. */
function whyNotNow(standing          , act     )                                                                                  {
  if (standing.maySteer !== true) return 'may-not-steer';
  if (!('group' in act)) return typeof standing.rented?.on === 'boolean' ? null : 'not-offered';
  const mine = named(standing, act.group);
  if (mine.length === 0) return 'unknown-group';
  if (isOption(act.group) || mine.some(({ held }) => held === null)) return 'not-offered';
  return act.do === 'resume' && mine.some(({ held }) => held?.some(({ by }) => by !== PERSON)) ? PROGRAM_HOLDS : null;
}
return { aboutOf, together, isPaused, isOut, isShown, isOption, PROGRAM_HOLDS, whyNotNow };
})();
partsOfThisVersion['src/computers/domain/present.ts'] = await (async () => {
const { isOut: isOut } = partsOfThisVersion['src/computers/domain/standing.ts'];
/** A computer that sleeps answers no more than one that is off. */
const NO_ANSWER                             = ['silent', 'asleep'];
const isGone = ({ held }       , { name, state }         ) => held !== null && isOut(held, name) && NO_ANSWER.includes(state);
/** What a person took out and what does not answer is not there, for they know it and want to hear nothing of it. It is back with its first answer. A group goes with the last of its computers that can be seen. */
function present(standing          )           {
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
    unusual: standing.unusual.filter(({ computer }) => !isNamed(computer)),
  };
}
return { present };
})();
partsOfThisVersion['src/computers/acts/watch.ts'] = await (async () => {
const { between: between, earliest: earliest, MINUTE: MINUTE, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { endOf: endOf, isOpen: isOpen, isWorthOneMore: isWorthOneMore } = partsOfThisVersion['src/computers/domain/order.ts'];
const { present: present } = partsOfThisVersion['src/computers/domain/present.ts'];
const { aboutOf: aboutOf, isShown: isShown, PROGRAM_HOLDS: PROGRAM_HOLDS, whyNotNow: whyNotNow } = partsOfThisVersion['src/computers/domain/standing.ts'];
/** So long an answer is young enough for everybody who looks. */
const YOUNG_MS = 5 * SECOND;
const ENDED = 'connection-ended';
/** More orders than anybody has computers. */
const MOST = 50;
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
  const change = (order       , how                ) => { if (orders.get(aboutOf(order.act)) === order) orders.set(aboutOf(order.act), { ...order, ...how }); };
  const isGone = (act     ) => 'group' in act && gone.includes(act.group);
  function take(came          , at        , passed        )       {
    if (came === 'could not ask') return;
    said = came.kind;
    code = came.kind === 'refused' ? came.code : null;
    /** An answer from later than its question comes from a clock that is ahead. */
    standing = came.kind === 'standing' ? { ...came.standing, at: earliest(came.standing.at, at) } : null;
    if (standing === null) return;
    isSeenOff = false;
    heard = passed;
    const [whole, seen] = [standing, present(standing)];
    standing = seen;
    gone = whole.groups.map(({ name }) => name).filter((name) => !seen.groups.some((one) => one.name === name));
    for (const [about, order] of orders) if (isShown(whole, order.act) || isGone(order.act) || (order.code === PROGRAM_HOLDS && whyNotNow(whole, order.act) !== PROGRAM_HOLDS)) orders.delete(about);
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
    /** A program may have taken it since somebody looked. */
    if (order.act.do === 'resume') {
      const before = await reads();
      if (orders.get(about) !== order) return;
      if (before === 'could not ask' || standing === null) { change(order, { isOut: false, became: 'nobody-knows' }); return; }
      if (whyNotNow(standing, order.act) === PROGRAM_HOLDS) { change(order, { isOut: false, became: 'turned-down', code: PROGRAM_HOLDS }); return; }
    }
    const came = await engineRoom.act(order.act);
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
    /** Asks for this, and answers when Engine Room did or was silent. What became of it stands in `now`. */
    async order(act     )                {
      if (standing === null) await look();
      const order        = { act, from: clock.passed(), sent: 0, isOut: false, became: 'under-way', code: null };
      const about = aboutOf(act);
      orders.delete(about);
      if (orders.size >= MOST) orders.delete([...orders.keys()][0] ?? about);
      if (standing === null) { orders.set(about, { ...order, became: 'lapsed' }); return; }
      if (isGone(act)) return;
      const whyNot = whyNotNow(standing, act);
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
/** What every computer says of each of these keys. */
const saysOf = (computers           , keys                   )         => [...computers.values()].flatMap(({ on, said }) => keys.map((key) => {
  const known = said?.counts.find((one) => one.key === key);
  return { key, on, spoken: said !== null, why: known ? known.why : 'unknown-key' };
}));
/** Whether this key counts there now, as far as that computer has said. */
const countsOn = (computers           , on        , key        )          => computers.get(on)?.said?.counts.some((one) => one.key === key && one.why === null) === true;
/** Since when the coordinator works on what the person wrote, as the computer says where they do. Null also while that computer is silent, for then nobody knows. */
const worksSince = (computers           , on        , now        )                => silentSince(computers, on, now) === null ? computers.get(on)?.works ?? null : null;
/** The computers of which nobody has heard since the start. */
const unheardOf = (computers           ) => [...computers.values()].filter(({ said }) => said === null).map(({ on }) => on);
return { awaited, heardFrom, silentSince, saysOf, countsOn, worksSince, unheardOf };
})();
partsOfThisVersion['src/computers/offers.ts'] = await (async () => {

return { watchComputers: partsOfThisVersion['src/computers/acts/watch.ts'].watchComputers, awaited: partsOfThisVersion['src/computers/domain/heard.ts'].awaited, countsOn: partsOfThisVersion['src/computers/domain/heard.ts'].countsOn, heardFrom: partsOfThisVersion['src/computers/domain/heard.ts'].heardFrom, worksSince: partsOfThisVersion['src/computers/domain/heard.ts'].worksSince, saysOf: partsOfThisVersion['src/computers/domain/heard.ts'].saysOf, silentSince: partsOfThisVersion['src/computers/domain/heard.ts'].silentSince, unheardOf: partsOfThisVersion['src/computers/domain/heard.ts'].unheardOf };
})();
partsOfThisVersion['src/computers/views/computers.ts'] = await (async () => {
/** How the computers stand, for whoever runs the page. Nobody else hears that there are any. */
function computersFor(who      , { said, code, standing, isSilent, orders }         , at        ) {
  if (!who.runsThePage) return null;
  return { at, said, code, standing, silent: isSilent, orders: orders.map(({ act, became, code: why }) => ({ do: act.do, group: 'group' in act ? act.group : null, became, code: why })) };
}
return { computersFor };
})();
partsOfThisVersion['src/computers/views/heard.ts'] = await (async () => {
/** What the computers say against the page: one doubt that lasts goes before one that is over, and the oldest first. Whoever does not run the page hears of no computer. */
function doubtFor(who      , computers           ) {
  const doubts = [...computers.values()].flatMap(({ on, said }) => said?.doubt ? [{ ...said.doubt, on: who.runsThePage ? on : null }] : []).toSorted((one, other) => one.since.localeCompare(other.since));
  return who.name === null ? null : doubts.find(({ until }) => until === null) ?? doubts.at(-1) ?? null;
}
return { doubtFor };
})();
partsOfThisVersion['src/people/views/first-key.ts'] = await (async () => {
const { isGood: isGood, keyIn: keyIn, keysOf: keysOf } = partsOfThisVersion['src/people/domain/book.ts'];
const { digitsOf: digitsOf } = partsOfThisVersion['src/people/domain/check.ts'];
const { hasRight: hasRight } = partsOfThisVersion['src/people/domain/may.ts'];
/** What came of the digits that this computer brought, or null when it may not. The keys of a person who runs the page are told by their number alone. */
function firstKeyFor(who      , book      , once      , { person, address, answered }                                                                                                             ) {
  if (!hasRight(who, 'first-keys')) return null;
  const { digits } = book;
  if (digits?.call.id === once.id && digits.call.on === once.on) return {
    address, until: digits.until, runs: null,
    taken: digits.taken.flatMap((id) => { const key = keyIn(book, id); const typed = key && digitsOf(book, digits.person, key.entry); return typed ? [{ at: key.at, answers: answered(id), digits: typed }] : []; }),
  };
  const good = keysOf(book, person).filter(isGood).map(({ at }) => at).toSorted();
  return { address, until: null, runs: { since: good[0] ?? '', keys: good.length }, taken: [] };
}
/** Whoever typed the digits as they are hears whose page it is. Everybody else hears how many tries are left, and nothing once there are none to type. */
const cameWith = (_who      , came                  ) => !came.ok ? (came.refused === 'nobody-waits' ? null : { refused: came.refused }) : 'left' in came.value ? { refused: 'other-digits', left: came.value.left } : { person: came.value.person };
return { firstKeyFor, cameWith };
})();
partsOfThisVersion['src/people/views/keys.ts'] = await (async () => {
const { HOUR: HOUR, later: later } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { isFor: isFor, isGood: isGood, isWaiting: isWaiting, keyIn: keyIn, readBy: readBy, triesOf: triesOf } = partsOfThisVersion['src/people/domain/book.ts'];
const { digitsOf: digitsOf } = partsOfThisVersion['src/people/domain/check.ts'];
const { maySee: maySee } = partsOfThisVersion['src/people/domain/may.ts'];
const { ENDED: ENDED } = partsOfThisVersion['src/people/domain/says.ts'];
/** Which projects of which area ask on a computer. Whoever does not run the page knows a computer by those of them that they see. */
function placesOf(who      , computers                   , asksOn        )          {
  if (who.runsThePage) return computers.map((on) => ({ on, project: null }));
  return [...new Set(computers.flatMap((on) => asksOn(on)).filter((one) => maySee(who, one)).map(({ project }) => project))].map((project) => ({ on: null, project }));
}
/** So long the page is told of a key that is gone, and of one that was let in. */
const NEWS_MS = 24 * HOUR;
/** The keys of this person, with what each computer says of them. */
function keysFor(who      , book      , says                 , asksOn        , now        ) {
  const person = who.name ?? '';
  const device = who.device?.id ?? '';
  const mine = book.keys.filter((key) => isFor(book, person, key) && (!key.waits || (isWaiting(key, now) && !key.away.has(device))));
  const of = (id        ) => says.filter(({ key }) => key === id);
  const counts = (on        , id        ) => of(id).some((one) => one.on === on && one.why === null);
  /** Of a key that nobody has let in yet, the page works out the digits and the text to sign by itself. */
  const entryFor = ({ entry: { public: whole, site, pages }, waits }     ) => waits ? { entry: { public: whole, site, pages } } : {};
  const whose = ({ entry: { vouched }, mine: known }     ) => { const by = vouched && !known ? keyIn(book, vouched.by) : null; return by?.ended ? { name: by.about.name, device: by.about.device } : null; };
  const keys = mine.map((key) => {
    const { entry: { id, vouched }, about, ended } = key;
    const said = of(id);
    const heard = said.filter(({ spoken }) => spoken);
    return {
      id, ...about, here: who.device?.key === id, since: key.at, used: key.used, waits: key.waits, tries: triesOf(key, device), ...entryFor(key),
      why: ended === null && heard.length > 0 && heard.every(({ why }) => why !== null) ? heard[0]?.why ?? null : null,
      vouched: vouched ? { by: vouched.by, at: vouched.at, whose: whose(key) } : null,
      ended: ended && { at: ended.on, left: placesOf(who, said.filter(({ why, spoken }) => !spoken || why === null).map(({ on }) => on), asksOn), confirmed: placesOf(who, said.filter(({ why }) => why === ENDED).map(({ on }) => on), asksOn) },
    };
  });
  /** A computer that has spoken and counts none of this person's keys wants the digits of one. */
  const computers = [...new Set(says.filter(({ spoken }) => spoken).map(({ on }) => on))];
  const good = mine.filter(isGood);
  const lacks = computers.filter((on) => good.length > 0 && good.every(({ entry }) => !counts(on, entry.id)));
  const [first] = good;
  const lackedAt = placesOf(who, lacks, asksOn);
  const isNew = (key     ) => key.entry.vouched && isGood(key) && key.at > later(now, -NEWS_MS) && key.entry.id !== who.device?.key && key.entry.vouched.by !== who.device?.key && !book.read.has(readBy(who.name ?? '', newsOf(key)));
  return {
    keys, removed: book.gone.filter(({ key, at }) => key.person === who.name && at > later(now, -NEWS_MS)).map(({ key: { entry: { id }, about }, confirmed }) => ({ id, name: about.name, device: about.device, confirmed: placesOf(who, confirmed, asksOn) })),
    unknownKey: first && lackedAt.length > 0 ? { project: lackedAt[0]?.project ?? null, digits: digitsOf(book, person, first.entry) ?? '', computers: who.runsThePage ? computers.map((on) => ({ name: on, has: !lacks.includes(on) })) : [] } : null,
    news: mine.filter(isNew).map((key) => ({ id: newsOf(key), code: 'new-key', at: key.at, key: { name: key.about.name, device: key.about.device } })),
    offer: book.offered.get(who.name ?? '')?.open === true && mine.filter(isGood).length === 1 ? [{ kind: 'second-key', id: 'second-key', at: book.offered.get(who.name ?? '')?.at ?? now }         ] : [],
  };
}
const newsOf = ({ entry }     ) => `key ${entry.id}`;
return { keysFor };
})();
partsOfThisVersion['src/people/views/lists.ts'] = await (async () => {
const { everyKey: everyKey } = partsOfThisVersion['src/people/domain/book.ts'];
const { isComputer: isComputer, knowsOf: knowsOf } = partsOfThisVersion['src/people/domain/may.ts'];
/** So many keys go to a computer at a time. */
const KEYS_MOST = 200;
/**
 * The keys that people let in here, for the list of a computer, with who ended them. Its own checker says whether one counts there. No computer hears of a key that somebody took away without a signature, for it would not believe it.
 * `counts`: the keys that count there. Whoever has one there and has left the area since is no stranger to it, and it still has to hear when that key ends.
 */
const listedFor = (who      , book      , counts                     ) => !isComputer(who) ? [] : everyKey(book).filter(({ person, waits }, _, all) => {
  const one = person === null ? null : book.people.get(person);
  return waits === false && one != null && (knowsOf(who, one) || all.some((key) => key.person === person && counts.has(key.entry.id)));
}).slice(-KEYS_MOST).flatMap(({ person, entry, ended }) => {
  if (person === null) return [];
  if (ended === null || ended.by === null) return [{ person, entry: { ...entry } }];
  const { on: _, ...end } = ended;
  return [{ person, entry: { ...entry, until: ended.at, ended: end } }];
});
return { listedFor };
})();
partsOfThisVersion['src/people/views/misfit.ts'] = await (async () => {
/** Why the desk does not begin with the people of its settings, for whoever starts it. They wrote these settings, so everything in it is theirs. */
const misfitFor = (_who      , misfit               ) => misfit;
return { misfitFor };
})();
partsOfThisVersion['src/people/views/look.ts'] = await (async () => {
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { keyIn: keyIn } = partsOfThisVersion['src/people/domain/book.ts'];
/** `key`: the one that signed this answer and has ended since. */
/** What the other areas made for this person, each by a view of its own. */
/** All that the page of this person shows, in one piece. */
function lookOf                                                                                                                        (who      , book      , { at, address, runs, waits, odd, doubt, ended, log, news, alarms, calls, computers, full, files, isLed, noTalk, keys: { offer, news: ofKeys, ...keys } }                                                    ) {
  const endOf = (id        ) => { const key = keyIn(book, id); return key?.ended ? { name: key.about.name, device: key.about.device, at: key.ended.on } : null; };
  const all = [...log, ...offer].toSorted((one, other) => Date.parse(one.at) - Date.parse(other.at));
  const deviceOfKey = (key                    ) => key === undefined ? null : keyIn(book, key)?.about.device ?? null;
  return {
    at, you: { name: who.name, runs: who.runsThePage, coordinator: who.runsThePage && isLed, area: who.areas[0] ?? null }, areas: who.areas.slice(1), projects: who.projects, runs, address, first: all.length === 0,
    waits, odd, doubt, ended: ended.map(({ key, ...one }) => ({ ...one, device: deviceOfKey(key) })), log: all.map((one) => one.key ? { ...one, key: endOf(one.key) } : one), news: [...news, ...ofKeys], alarms, calls, computers, full, files, noTalk: who.runsThePage ? noTalk : null, ...keys,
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
/** A device whose key has ended hears when, and from which kind of device. Everybody else hears nothing. */
function doorFor(who      , book      , from                             ) {
  const ended = who.name === null ? from?.key.ended ?? null : null;
  return ended && { door: ended.by === null ? { kind: 'taken', at: ended.on, from: null } : { kind: 'removed', at: ended.on, from: keyIn(book, ended.by)?.about.device ?? null } };
}
/** What became of something that was handed in: done, or the word for why not. */
const repliedTo =        (_who      , came               ) => came.ok ? { done: came.value } : { refused: came.refused, ...came.hours && { at: came.hours.at, after: came.hours.after } };
/** The new device hears that somebody waits for one, and nothing of who. */
const awaitedAs = (_who      , came              ) => came.ok ? { done: null } : null;
/** A browser that has lost what it knew hears whose its key is. */
const joinedAs = (_who      , came                            ) => came.ok ? { person: came.value.person } : null;
const bytesFor = (_who      , bytes                   ) => bytes;
/** Whoever is not known here hears the same as when nothing had ever been there. */
const nothingFor = (_who      ) => null;
/** What a page has to know before it asks for a key: the hour here, where keys sign, and until when eight digits let a first key in. */
const placeFor = (_who      , place                                                                               ) => place;
/** Whether somebody who may ask is behind it at all. */
const isKnown = (who      )          => who.name !== null || who.computer !== null;
return { lookOf, answeredTo, doorFor, repliedTo, awaitedAs, joinedAs, bytesFor, nothingFor, placeFor, isKnown };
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
/** How long the page is told how a question ended that no longer waits. */
const ENDED_MS = 24 * HOUR;
/** The questions that this person may see and that nobody has answered. */
function waitingFor(who      , book      , { hides, later: until, gave }     , now        ) {
  const mine = openFor(who, book).map(({ asked }) => asked);
  const { whole = [], odd = [] } = Object.groupBy(mine, (one) => isWhole(one) ? 'whole' : 'odd');
  const ended = [...book.questions.values()].flatMap(({ asked, ended: end }) => end && end.at > later(now, -ENDED_MS) && maySee(who, asked) ? [{ item: asked.item, print: asked.print, why: end.cites !== null ? 'answered-before' : isEndedByReturn(end) ? 'went-back' : end.quotes === null ? 'withdrawn' : 'settled', says: end.why, quotes: end.quotes, answered: end.cites === null ? null : gave(end.cites), at: end.at, device: null }] : []);
  return {
    waits: inOrder(whole).filter((item) => !hides(item)).map((item) => { const at = until(item); return { ...item, now: { later: at === null ? null : { person: null, until: at }, /** It may have been answered after the copy to which the desk went back. */ ...isInCopy(book.back, item.item) ? { copied: true } : {} } }; }),
    odd: odd.map(({ project, since }) => ({ why: 'print', project, at: since })), ended,
  };
}
return { waitingFor };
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
partsOfThisVersion['src/talk/acts/hear.ts'] = await (async () => {
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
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
return { hear, tell };
})();
partsOfThisVersion['src/talk/domain/book.ts'] = await (async () => {
const { moved: moved, posted: posted } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { between: between, MINUTE: MINUTE } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { afterAlarm: afterAlarm } = partsOfThisVersion['src/talk/domain/alarm.ts'];
/** What a person wrote to the coordinator, with the signature under it, and how far the letter with it has come. */
/** What came from the thread of the coordinator. `typed`: the person typed it there, and no key signed it. `answered`: the last message of a turn in which they wrote. `told`: the coordinator put it into the talk by itself. */
const EMPTY       = { words: [], told: [], alarms: [] };
const change = (book      , { person, id }                                , how                                )       => ({ ...book, words: book.words.map((one) => one.person === person && one.id === id ? { ...one, ...how(one) } : one) });
function after(book      , line      )       {
  switch (line.kind) {
    case 'said': return { ...book, words: [...book.words, { person: line.person, id: line.id, text: line.text, signed: line.signed, at: line.at, post: posted(line.at) }] };
    case 'got': return change(book, line, ({ post }) => ({ post: { ...post, state: 'ended', at: line.at } }));
    case 'letter': return change(book, line, ({ post }) => ({ post: moved(post, line) }));
    case 'again': return book;
    case 'told': return { ...book, told: [...book.told, { by: 'told', id: line.id, at: line.at, text: line.text, files: [] }] };
    case 'typed': case 'answered': return { ...book, told: [...book.told, { by: line.kind, id: line.id, at: line.at, text: line.text, files: line.files }] };
    case 'alarm': case 'over': return { ...book, alarms: afterAlarm(book.alarms, line) };
  }
}
const wordsIn = (book      , person        , id        ) => book.words.find((one) => one.person === person && one.id === id) ?? null;
/** The name of a letter with words counts them from the first. */
const markOf = (n        ) => `W${n + 1}`;
const byMark = (book      , mark        )               => book.words.find((_, n) => markOf(n) === mark) ?? null;
/** When it stood in the thread, or null. */
const arrivedAt = ({ post }       ) => post.state === 'ended' ? post.at : null;
/** Whether they lie here for so long that the page says what they wait for. Whoever comes for them later still brings them. */
const waitsLong = (one       , now        ) => arrivedAt(one) === null && between(one.at, now) >= MINUTE;
/** The files of this person that the coordinator does not have yet. */
const filesUnheard = (book      , person        ) => book.words.filter((one) => one.person === person && arrivedAt(one) === null).flatMap(({ text }) => text.files);
/** Until when the thread of the coordinator has been read, or null when nothing came from there yet. */
const readUntil = (book      )                => book.told.reduce               ((last, { by, at }) => by !== 'told' && (last === null || at > last) ? at : last, null);
return { EMPTY, after, wordsIn, markOf, byMark, arrivedAt, waitsLong, filesUnheard, readUntil };
})();
partsOfThisVersion['src/talk/acts/letters.ts'] = await (async () => {
const { holderOf: holderOf, moved: moved } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { byMark: byMark } = partsOfThisVersion['src/talk/domain/book.ts'];
/** Writes down what became of a letter with words. The same twice changes nothing, and of two that would write it into the thread the first one does. */
async function carried(talk      , mark        , became        )                                                                              {
  let holder                              = null;
  const came = await talk.decide((book) => {
    const one = byMark(book, mark);
    if (!one) return refuse('gone');
    const { post } = one;
    if (became.became === 'begun' && post.state === 'ended' && (post.on !== became.on || post.by !== became.by)) return refuse('ended');
    holder = became.became === 'released' ? null : holderOf(post, became);
    if (holder) return refuse('begun');
    return done(moved(post, became) === post ? [] : [{ kind: 'letter', person: one.person, id: one.id, ...became }]);
  });
  return came.ok || holder === null ? came : { ...came, holder };
}
return { carried };
})();
partsOfThisVersion['src/talk/acts/say.ts'] = await (async () => {
const { handedInBy: handedInBy } = partsOfThisVersion['src/people/offers.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { EMPTY: EMPTY, wordsIn: wordsIn } = partsOfThisVersion['src/talk/domain/book.ts'];
/** What stands in the place of a talk that nobody can read. It holds nothing and takes nothing, so nothing is written behind the damage. */
function unreadable()       {
  const no = async ()                        => refuse('no-disk');
  return { book: EMPTY, add: no, decide: no, shorten: no };
}
/** Words to the coordinator, signed by the person. The same again gets the same reply. */
async function say(talk      , who      , { id, proof }                              , { people, isLed, now, hasFiles, isFull, takesFiles }        )                        {
  if (!who.runsThePage || !isLed) return refuse('bad-call');
  const { text, signed } = proof;
  const said = (book      )                          => {
    const same = book.words.find((one) => one.text.key === text.key && one.text.at === text.at && one.text.words === text.words);
    if (same) return same.person === who.name && same.id === id ? done([]) : refuse('bad-call');
    const by = handedInBy(people, 'say', proof, now);
    if (!by.ok || by.value.person !== who.name) return refuse(by.ok ? 'bad-signature' : by.refused);
    return wordsIn(book, by.value.person, id) ? refuse('bad-call') : isFull || !takesFiles(text.files) ? refuse('no-room') : done([{ kind: 'said', at: now, id, person: by.value.person, text, signed }]);
  };
  const first = said(talk.book);
  if (!first.ok) return first;
  if (first.value.length && !await hasFiles(text.files)) return refuse('no-file');
  return talk.decide(said);
}
return { unreadable, say };
})();
partsOfThisVersion['src/talk/forms/talk.ts'] = await (async () => {
const { anObject: anObject, isOf: isOf, isText: isText, isYesOrNo: isYesOrNo, listOf: listOf, oneOf: oneOf, orNull: orNull } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { BECAME: BECAME } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { linesOf: linesOf } = partsOfThisVersion['src/shared/domain/lines.ts'];
const FORM = 1;
const NAMED = { person: isText, id: isText };
const FROM_THERE = { id: isText, text: isText, files: listOf(isText) };
const { write: writeLine, read: readLine } = linesOf      (FORM, {
  said: { ...NAMED, text: isOf({ words: orNull(isText), files: listOf(anObject), key: isText, at: isText }), signed: anObject },
  got: NAMED, again: NAMED,
  letter: { ...NAMED, became: oneOf(...BECAME), on: orNull(isText), by: orNull(isText), thread: orNull(isOf({ id: isText, title: isText })), doubt: orNull(isText) },
  told: { id: isText, text: isText },
  typed: FROM_THERE, answered: FROM_THERE,
  alarm: { on: isText, name: isText, area: isText, from: isText, since: isText, text: isText, night: isYesOrNo },
  over: { on: isText, name: isText },
});
return { FORM, writeLine, readLine };
})();
partsOfThisVersion['src/talk/offers.ts'] = await (async () => {

return { alarm: partsOfThisVersion['src/talk/acts/alarm.ts'].alarm, over: partsOfThisVersion['src/talk/acts/alarm.ts'].over, hear: partsOfThisVersion['src/talk/acts/hear.ts'].hear, tell: partsOfThisVersion['src/talk/acts/hear.ts'].tell, carriedWords: partsOfThisVersion['src/talk/acts/letters.ts'].carried, say: partsOfThisVersion['src/talk/acts/say.ts'].say, unreadable: partsOfThisVersion['src/talk/acts/say.ts'].unreadable, afterTalk: partsOfThisVersion['src/talk/domain/book.ts'].after, arrivedAt: partsOfThisVersion['src/talk/domain/book.ts'].arrivedAt, NO_TALK: partsOfThisVersion['src/talk/domain/book.ts'].EMPTY, filesUnheard: partsOfThisVersion['src/talk/domain/book.ts'].filesUnheard, readUntil: partsOfThisVersion['src/talk/domain/book.ts'].readUntil, readTalk: partsOfThisVersion['src/talk/forms/talk.ts'].readLine, writeTalk: partsOfThisVersion['src/talk/forms/talk.ts'].writeLine };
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
const { wayOf: wayOf } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { arrivedAt: arrivedAt, byMark: byMark, markOf: markOf } = partsOfThisVersion['src/talk/domain/book.ts'];
/** The area to which the talk belongs, and the thread that coordinates it: its title, and the computer where it works. */
/** Whether this is the computer where the coordinator works. What it hears no other one does. */
const isWhereTheyTalk = (who      , { area, on }      ) => isOfArea(who, area) && who.computer === on;
/** What people wrote to the coordinator, for a program on a computer of the area to which the talk belongs. */
const wordsOf = (who      , book      , to      ) => !hasRight(who, 'answers') || !isOfArea(who, to.area) ? [] :
  book.words.map(({ person, at, text, signed }, n) => ({ moment: at, heard: { mark: markOf(n), person, at, question: null, to: { id: null, title: to.title }, proof: { text, signed }, ended: null, use: null, replies: [] } }));
/** The letters with words that have not arrived. `counts`: whether the key that signed them still does; what a key signed that has ended since stays here. */
const wordLettersFor = (who      , book      , to      , counts                           ) => !isWhereTheyTalk(who, to) ? [] :
  book.words.flatMap((one, n) => arrivedAt(one) !== null || !counts(one) ? [] : [{ kind: 'words'         , mark: markOf(n), at: one.at, way: wayOf(one.post), to: { id: null, title: to.title }, person: one.person, proof: { text: one.text, signed: one.signed } }]);
/** These words, for whoever wants to read them once more where the coordinator works. */
function oneOf(who      , book      , to      , mark        ) {
  const one = isWhereTheyTalk(who, to) ? byMark(book, mark) : null;
  return one && { mark, person: one.person, at: one.at, proof: { text: one.text, signed: one.signed } };
}
return { isWhereTheyTalk, wordsOf, wordLettersFor, oneOf };
})();
partsOfThisVersion['src/talk/views/talk.ts'] = await (async () => {
const { isUnheard: isUnheard, unwritten: unwritten } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { arrivedAt: arrivedAt, waitsLong: waitsLong } = partsOfThisVersion['src/talk/domain/book.ts'];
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
    ...words.filter(({ person }) => person === who.name).map((one) => ({ kind: 'mine', id: one.id, at: one.at, text: one.text.words ?? '', files: one.text.files.map(({ name }) => ({ name })), ...wayOf(one, place, now) }         )),
    ...told.map(({ by, id, at, text, files }) => by === 'typed' ? { kind: 'typed', id, at, text, files: files.map((name) => ({ name })) }          : { kind: 'coordinator', id, at, text }         ),
  ];
  return [...all.toSorted((one, other) => one.at.localeCompare(other.at)).slice(-SHOWN_MOST), ...works === null ? [] : [{ kind: 'working', id: 'working', at: works }         ]];
}
return { talkFor };
})();
partsOfThisVersion['src/apps/desk.ts'] = await (async () => {
const { afterAnswers: afterAnswers, answerIn: answerIn, bringBack: bringBack, carriedAnswer: carriedAnswer, clears: clears, did: did, endedBy: endedBy, hasTaken: hasTaken, everyAnswer: everyAnswer, filesWaitingFor: filesWaitingFor, give: give, IN_HAND_MS: IN_HAND_MS, isDecided: isDecided, isHeld: isHeld, isHere: isHere, isInTheWay: isInTheWay, keepBack: keepBack, KEPT_MS: KEPT_MS, laterFor: laterFor, NO_ANSWERS: NO_ANSWERS, open: open, putOff: putOff, readAnswers: readAnswers, reply: reply, send: send, standingOf: standingOf, takeBack: takeBack, use: use, wornOut: wornOut, writeAnswers: writeAnswers, wroteLast: wroteLast } = partsOfThisVersion['src/answers/offers.ts'];
const { answersTo: answersTo, heardOf: heardOf, lettersFor: lettersFor, markedFor: markedFor, shortFor: shortFor, standsFor: standsFor } = partsOfThisVersion['src/answers/views/carried.ts'];
const { answersFor: answersFor, ownFor: ownFor } = partsOfThisVersion['src/answers/views/log.ts'];
const { filled: filled, isDevice: isDevice, isNight: isNight, isZone: isZone, openCalls: openCalls } = partsOfThisVersion['src/calls/offers.ts'];
const { reasonsFor: reasonsFor } = partsOfThisVersion['src/calls/views/reasons.ts'];
const { switchFor: switchFor } = partsOfThisVersion['src/calls/views/switch.ts'];
const { awaited: awaited, countsOn: countsOn, heardFrom: heardFrom, saysOf: saysOf, silentSince: silentSince, unheardOf: unheardOf, watchComputers: watchComputers, worksSince: worksSince } = partsOfThisVersion['src/computers/offers.ts'];
const { computersFor: computersFor } = partsOfThisVersion['src/computers/views/computers.ts'];
const { doubtFor: doubtFor } = partsOfThisVersion['src/computers/views/heard.ts'];
const { addSecond: addSecond, askerOf: askerOf, COPIED: COPIED, copiedBy: copiedBy, deskSeer: deskSeer, afterPeople: afterPeople, comeIn: comeIn, compare: compare, confirmedBy: confirmedBy, deviceOf: deviceOf, digitsIn: digitsIn, endKey: endKey, enter: enter, everyKey: everyKey, expect: expect, firstKey: firstKey, hasRight: hasRight, isBarred: isBarred, holderOf: holderOf, isComputer: isComputer, isCounting: isCounting, isFromDevice: isFromDevice, isEnd: isEnd, isNewKey: isNewKey, isProof: isProof, isOfArea: isOfArea, isVouched: isVouched, itWasMe: itWasMe, join: join, keyIn: keyIn, letIn: letIn, maySee: maySee, misfitIn: misfitIn, NO_PEOPLE: NO_PEOPLE, noSecond: noSecond, offerSecond: offerSecond, printDigits: printDigits, read: read, readBy: readBy, readCopied: readCopied, readPeople: readPeople, RIGHTS: RIGHTS, stranger: stranger, tellDesk: tellDesk, notMine: notMine, whichComputer: whichComputer, whoAsks: whoAsks, writePeople: writePeople } = partsOfThisVersion['src/people/offers.ts'];
const { cameWith: cameWith, firstKeyFor: firstKeyFor } = partsOfThisVersion['src/people/views/first-key.ts'];
const { keysFor: keysFor } = partsOfThisVersion['src/people/views/keys.ts'];
const { listedFor: listedFor } = partsOfThisVersion['src/people/views/lists.ts'];
const { misfitFor: misfitFor } = partsOfThisVersion['src/people/views/misfit.ts'];
const { answeredTo: answeredTo, awaitedAs: awaitedAs, bytesFor: bytesFor, doorFor: doorFor, isKnown: isKnown, joinedAs: joinedAs, lookOf: lookOf, nothingFor: nothingFor, placeFor: placeFor, repliedTo: repliedTo } = partsOfThisVersion['src/people/views/look.ts'];
const { consistsOf: consistsOf, copyStands: copyStands, pieceNow: pieceNow } = partsOfThisVersion['src/copies/offers.ts'];
const { copyFor: copyFor, pieceOfAll: pieceOfAll } = partsOfThisVersion['src/copies/views/given.ts'];
const { isDifferent: isDifferent } = partsOfThisVersion['src/print/offers.ts'];
const { ask: ask, BRING: BRING, CALL: CALL, CALL_MOST: CALL_MOST, carriedEnd: carriedEnd, change: change, close: close, closedBy: closedBy, consentFor: consentFor, COPY_PIECE: COPY_PIECE, itemOf: itemOf, openFor: openFor, openQuestions: openQuestions, needsFinger: needsFinger, PIECE_OF: PIECE_OF, questionFor: questionFor, withdraw: withdraw } = partsOfThisVersion['src/questions/offers.ts'];
const { closingsFor: closingsFor, countFor: countFor, foundFor: foundFor, listFor: listFor, toldTo: toldTo, wholeFor: wholeFor } = partsOfThisVersion['src/questions/views/told.ts'];
const { waitingFor: waitingFor } = partsOfThisVersion['src/questions/views/waiting.ts'];
const { agreesTo: agreesTo } = partsOfThisVersion['src/shared/both/signed.js'];
const { wallOf: wallOf } = partsOfThisVersion['src/shared/both/hours.js'];
const { clearOut: clearOut, FILES_MOST: FILES_MOST, hasFile: hasFile, isSum: isSum, partOf: partOf, PIECE: PIECE, ROOM: ROOM, roomIn: roomIn, settles: settles, takePiece: takePiece, takesWords: takesWords, together: together, wordFor: wordFor } = partsOfThisVersion['src/shared/acts/files.ts'];
const { openBook: openBook } = partsOfThisVersion['src/shared/acts/open-book.ts'];
const { fault: fault } = partsOfThisVersion['src/shared/domain/fault.ts'];
const { isText: isText, isWhole: isWhole } = partsOfThisVersion['src/shared/domain/fits.ts'];
const { letGo: letGo } = partsOfThisVersion['src/shared/domain/letter.ts'];
const { between: between, DAY: DAY, HOUR: HOUR, later: later, MINUTE: MINUTE, SECOND: SECOND } = partsOfThisVersion['src/shared/domain/moment.ts'];
const { done: done, refuse: refuse } = partsOfThisVersion['src/shared/domain/result.ts'];
const { sumOf: sumOf } = partsOfThisVersion['src/shared/domain/sum.ts'];
const { saysOf: saysBack } = partsOfThisVersion['src/shared/domain/went-back.ts'];
const { afterTalk: afterTalk, alarm: alarm, arrivedAt: arrivedAt, carriedWords: carriedWords, filesUnheard: filesUnheard, hear: hear, NO_TALK: NO_TALK, over: over, readTalk: readTalk, readUntil: readUntil, say: say, tell: tell, unreadable: unreadable, writeTalk: writeTalk } = partsOfThisVersion['src/talk/offers.ts'];
const { alarmsFor: alarmsFor } = partsOfThisVersion['src/talk/views/alarms.ts'];
const { isWhereTheyTalk: isWhereTheyTalk, oneOf: oneOf, wordLettersFor: wordLettersFor, wordsOf: wordsOf } = partsOfThisVersion['src/talk/views/heard.ts'];
const { talkFor: talkFor } = partsOfThisVersion['src/talk/views/talk.ts'];
/** What stands behind the desk. */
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
/** So much goes to a computer in one reply. */
const LETTERS_MOST = { at_a_time: 20, bytes: 8_000_000 };
/** Whatever stands behind the desk may fail in a way of its own. Then nobody knows what became of the call, `failed` hears why, and nothing else stands still for it. */
function heldApart({ calls, copies = null, engineRoom = null, failed, room = () => {}, noTalk = () => {}, called }        ) {
  const nobodyKnows = (error         )                  => { failed(error); return 'could not ask'; };
  const orNobodyKnows =                               (does                                  ) => (...asks      )                                  => (async () => does(...asks))().catch(nobodyKnows);
  return {
    calls: calls && { ...calls, push: { send: orNobodyKnows((device, call) => calls.push.send(device, call)) }                }, copies, room, noTalk, called,
    engineRoom: engineRoom && { ask: orNobodyKnows(() => engineRoom.ask()), act: orNobodyKnows((act     ) => engineRoom.act(act)) }                     ,
  };
}
/** Whether a computer may print the digits for a first key. Then a desk that nobody can open is of use. */
const printsDigits = (rights                    ) => (rights?.['first-keys'] ?? []).length > 0;
/** What does not fit about these settings, or null. It only reads, so whoever starts it can say so before anything is written. */
async function misfit(journal         , { people = [], rights, site, pages }                                                        )                         {
  const came = await openBook(journal, { empty: NO_PEOPLE, after: afterPeople, write: writePeople, read: readPeople });
  return misfitFor(stranger(), came.ok ? misfitIn(came.value.book, people, { site, pages }, printsDigits(rights)) : null);
}
function desk(ports       , whole        , { name, areas: apart, computers, rights, confirms = [], site, pages, words, ownFiles = FILES_MOST, people: settled }          ) {
  const { clock } = ports;
  const behind = heldApart(whole);
  const now = () => clock.now();
  /** What each computer said when it last came, or since when it is awaited. */
  let heard = awaited(computers.map((one) => one.name), now());
  const machines = behind.engineRoom && watchComputers({ engineRoom: behind.engineRoom, clock });
  /** The talk on the page belongs to the first area. */
  const lead = apart[0]?.coordinator ? { area: apart[0].name, ...apart[0].coordinator } : null;
  /** Its file is damaged, so there is none until somebody has mended that and started the desk anew. */
  let isTalkLost = false;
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
  const isOurs = (who      , mark        ) => isOfTheTalk(mark) ? isTheirPlace(who) : aboutOf(who, mark) !== null;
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
  const says = () => saysOf(heard, [...new Set(everyKey(opened().people.book).map(({ entry }) => entry.id))]);
  /** A computer that has nothing to do with a person hears of none of their keys, so it lacks none. */
  const saysTo = (who      ) => says().filter(({ on, why, spoken }) => !spoken || why !== 'unknown-key' || [...named.values()].some((one) => one.name === on && who.areas.some((area) => one.area === area || one.confirms.includes(area))));
  /** The questions that agents have asked on a computer. */
  const asksOn = (computer        ) => [...opened().questions.book.questions.values()].filter(({ on }) => on === computer).map(({ asked }) => asked);
  /** The questions that wait for somebody: nobody took them back, and nobody has answered them as they read now. */
  const unanswered = (who      ) => openFor(who, opened().questions.book).filter(({ asked }) => endedBy(opened().answers.book, asked) === null);
  /** Those that nobody has decided, also when somebody wrote and chose nothing. */
  const undecided = (who      ) => openFor(who, opened().questions.book).filter(({ asked }) => !isDecided(opened().answers.book, asked));
  const runner = () => [...opened().people.book.people.values()].find(({ runsThePage }) => runsThePage)?.name ?? '';
  /** A question as it reads now, or null when nobody asks it any more or it is not there for whoever wants it. */
  const asksNow = (who      , item         )                  => { const one = isText(item) ? questionFor(who, opened().questions.book, `${item}`) : null; return one?.ended === null ? one.asked : null; };
  /** The same, and one that the coordinator closed with an earlier answer: its person may still say something else. */
  const takesAnswer = (who      , item         )                  => { const one = isText(item) ? questionFor(who, opened().questions.book, `${item}`) : null; return one && (one.ended === null || one.ended.cites !== null) ? one.asked : null; };
  /** What could not be written now is tried again. */
  const again = (came              , work                     ) => { if (!came.ok) clock.after(LOOKED_AT, work); };
  /** Its ten seconds are over. */
  async function goesOut(one        )                {
    const { person, text: { key } } = one;
    again(await send(opened().answers, one, { now: now(), counts: isCounting(opened().people.book, person, key) }), () => goesOut(one));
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
      if (one.way.state !== 'sent' || !isHere(one.way) || isCounting(people.book, one.person, one.text.key)) continue;
      const came = await keepBack(answers, one, now());
      if (!came.ok) return came;
    }
    return done(null);
  }
  /** A key that no computer counts any more leaves the page. */
  async function endsKeys()                        {
    const { people } = opened();
    const gone = people.book.keys.flatMap((key) => { const confirmed = confirmedBy(key, says()); return confirmed ? [{ kind: 'gone', at: now(), key: key.entry.id, confirmed }         ] : []; });
    return gone.length ? people.add(...gone) : done(null);
  }
  /** Everybody for whom something new waits is called, on each device that wants it. */
  const callAll = () => inTurn('the calls', async () => {
    await opened().calls?.round({ reasonsOf, unheard: unheardOf(heard).length ? ['the page'] : [], lookedAt: (id) => lookedAt.get(id) ?? -Infinity });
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
    return { waiting: { ...waitingFor(who, questions.book, ownFor(who, answers.book, at), at), doubt: doubtFor(who, heard) }, mine: answersFor(who, answers.book, askedOn, (news) => people.book.read.has(readBy(who.name ?? '', news)), (sha256) => outworn.has(sha256), (on, key) => countsOn(heard, on, key), at) };
  }
  /** Why a device can be called, or null when its key counts no more. */
  function reasonsOf(id        , zone        ) {
    const who = holderOf(opened().people.book, id);
    if (who.name === null || behind.calls === null) return null;
    const { waiting, mine } = ownParts(who);
    return reasonsFor(who, { ...waiting, log: mine.log, differs: waiting.doubt && isDifferent(waiting.doubt) ? waiting.doubt : null, alarms: alarmsOf(who) }, behind.calls.says, zone);
  }
  const alarmsOf = (who      ) => alarmsFor(who, opened().talk.book, (news) => opened().people.book.read.get(readBy(who.name ?? '', news)) ?? null);
  /** What comes of an alarm on the devices of whoever runs the page, each by its own hour. */
  function callsBy(area        , night         )                            {
    const { people, calls } = opened();
    const theirs = (calls?.book ?? []).filter(({ id, refused }) => !refused && holderOf(people.book, id).runsThePage && holderOf(people.book, id).areas.includes(area));
    return theirs.length === 0 ? 'nobody' : night || theirs.some(({ zone }) => !isNight(now(), zone)) ? 'now' : 'at-7';
  }
  /** The files of this person that wait here, for an agent or for the coordinator. */
  const filesFrom = (who      ) => { const person = who.name ?? ''; return [...filesWaitingFor(opened().answers.book, person), ...filesUnheard(opened().talk.book, person)]; };
  const takesFiles = (who      ) => (more                                              ) => more.length === 0 || together([...filesFrom(who), ...more]) <= ownFiles;
  const partsFor = (who      ) => ({ ...shownTo(who), full: !takesWords(room), files: { left: Math.max(0, ownFiles - together(filesFrom(who))), short: room !== 'enough' } });
  function shownTo(who      ) {
    const { people, answers, talk, calls } = opened();
    const at = now();
    const { waiting, mine } = ownParts(who);
    return {
      ...waiting, at, address: new URL(pages[0]).host, runs: runner(),
      calls: calls && behind.calls && switchFor(who, calls.book, behind.calls.key), ended: [...waiting.ended, ...mine.ended], log: [...mine.log, ...talkFor(who, talk.book, { place: lead && { on: lead.on, silent: silentSince(heard, lead.on, at) }, works: lead && worksSince(heard, lead.on, at), now: at })], isLed: lead !== null, noTalk: isTalkLost ? name : null, news: mine.news, alarms: alarmsOf(who).map(({ news: _, night: __, ...one }) => one), computers: who.runsThePage && machines?.isThere === true, keys: keysFor(who, people.book, saysTo(who), asksOn, at),
    };
  }
  const newsFor = (who      ) => [...ownParts(who).mine.news, ...keysFor(who, opened().people.book, saysTo(who), asksOn, now()).news].map(({ id }) => id);
  /** What they have read when they open this row. An alarm that is over since they last looked is something new. */
  const newsBy = (who      , id        )                => alarmsOf(who).find((one) => one.id === id)?.news ?? (newsFor(who).includes(id) ? id : null);
  /** What a person can do with one thing that they name. */
  const NAMED                                                                   = {
    'take-back': (who, id) => takeBack(opened().answers, who, id, now()),
    opened: async (who, id) => {
      if (answerIn(opened().answers.book, who.name ?? '', id)) return open(opened().answers, who, id, now());
      const news = newsBy(who, id);
      return news === null ? refuse('unknown-news') : read(opened().people, who, news, now());
    },
    'not-mine': (who, id) => notMine(opened().people, who, id, now()),
    'was-me': (who, id) => itWasMe(opened().people, who, id, now()),
  };
  const DOES                                                                       = {
    async answer(who, handed) {
      const { answers, people } = opened();
      const { question } = handed                                     ;
      const came = await give(answers, who, handed, { people: people.book, question: takesAnswer(who, question?.item), now: now(), hasFiles: hasFiles(who), most: words, isFull: await isFull(), takesFiles: takesFiles(who) });
      const one = came.ok ? answerIn(answers.book, who.name ?? '', `${handed['id']}`) : null;
      if (one) holds(one);
      return one ? offerSecond(people, who, now()) : came;
    },
    async 'put-off'(who, { item, until }) { return isText(item) && isText(until) ? putOff(opened().answers, who, asksNow(who, item), `${until}`, { now: now(), tells: questionFor(who, opened().questions.book, `${item}`)?.thread != null }) : refuse('bad-call'); },
    async 'bring-back'(who, { item }) { const one = asksNow(who, item); return one ? bringBack(opened().answers, who, one.item, now()) : refuse('bad-call'); },
    async say(who, { id, proof }) {
      if (!isText(id) || !isProof(proof)) return refuse('bad-call');
      return say(opened().talk, who, { id: `${id}`, proof }, { people: opened().people.book, isLed: lead !== null, now: now(), hasFiles: hasFiles(who), isFull: await isFull(), takesFiles: takesFiles(who) });
    },
    async compare(who, { digits }) { return isText(digits) ? compare(opened().people, who, `${digits}`, now()) : refuse('bad-call'); },
    async 'let-in'(who, { id, vouched }) { return isText(id) && isVouched(vouched) ? keysMoved(await letIn(opened().people, who, { id: `${id}`, vouched }, now())) : refuse('bad-call'); },
    async vouch(who, { vouched, ...made }) { return isVouched(vouched) && isNewKey(made) ? keysMoved(await addSecond(opened().people, who, { ...made, vouched }, { site, pages }, now())) : refuse('bad-call'); },
    async 'end-key'(who, { end }) { return isEnd(end) ? keysMoved(await endKey(opened().people, who, end, now())) : refuse('bad-call'); },
    async 'call-me'(who, { device, zone }) {
      const [{ calls }, id] = [opened(), who.device?.id];
      if (!calls || id === undefined || !isDevice(device) || !isZone(zone)) return refuse('bad-call');
      return calls.add({ id, to: { endpoint: device.endpoint, keys: { p256dh: device.keys.p256dh, auth: device.keys.auth } }, zone, reasons: reasonsOf(id, zone)?.reasons ?? [] });
    },
    async 'do-not-call'(who) { const [{ calls }, id] = [opened(), who.device?.id]; return calls && id !== undefined ? calls.remove(id) : refuse('bad-call'); },
    'no-second-key': (who) => noSecond(opened().people, who, now()),
    'wait-for-device': (who) => expect(opened().people, who, now(), true),
    'stop-waiting': (who) => expect(opened().people, who, now(), false),
  };
  /** What an ended key signed may leave no more. The computers hear of the change when they next come. */
  async function keysMoved(came              )                        { if (came.ok) await keepsBack(); return came; }
  /** What came is a text of JSON that holds one object, or nothing that anybody could use. One that is nested deeper than this program can follow is a `RangeError`. A letter that is only half of one can be neither signed nor written down. */
  const broken = ()        => { throw new SyntaxError('half a letter'); };
  function handedIn({ body }                     , most = SAID_MOST)                {
    if (body.length > most) return null;
    let one         ;
    try { one = JSON.parse(new TextDecoder().decode(body), (name, value) => name.isWellFormed() && (typeof value !== 'string' || value.isWellFormed()) ? value : broken()); } catch (error) { if (error instanceof SyntaxError || error instanceof RangeError) return null; throw error; }
    return typeof one === 'object' && one !== null && !Array.isArray(one) ? one           : null;
  }
  const whoIs = (asked       ) => whoAsks(opened().people.book, asked, now());
  async function does(who      , handed               )                        {
    const [what, id] = [handed?.['do'], handed?.['id']];
    if (isText(id) && `${id}`.length > NAME_MOST) return refuse('bad-call');
    const work = Object.entries(DOES).find(([name]) => name === what)?.[1];
    if (handed && work) return work(who, handed);
    const named = Object.entries(NAMED).find(([name]) => name === what)?.[1];
    return named && isText(id) ? named(who, `${id}`) : refuse('bad-call');
  }
  /** What a person can ask of the computers. Whatever else came only looks. */
  const ASKS_OF_THEM                                                 = {
    pause: (group) => isText(group) ? { do: 'pause', group: `${group}` } : null, resume: (group) => isText(group) ? { do: 'resume', group: `${group}` } : null,
    'rent-on': () => ({ do: 'rent-on' }), 'rent-off': () => ({ do: 'rent-off' }),
  };
  /** Whether this file lies beside a question that this person may see. */
  function isBeside(who      , sha256         )                   {
    if (!isSum(sha256)) return false;
    const own = opened().answers.book.answers.filter(({ person }) => person === who.name).map(({ question }) => question);
    return [...openFor(who, opened().questions.book).map(({ asked }) => asked), ...own.filter((one) => maySee(who, one))].some((one) => one.shown.files.some((file) => file.sha256 === sha256));
  }
  /** Whether this person has sent this file. */
  function isFrom(who      , sha256        )          {
    const { answers, talk } = opened();
    return [...everyAnswer(answers.book), ...talk.book.words].some(({ person, text }) => person === who.name && text.files.some((file) => file.sha256 === sha256));
  }
  async function pieceFor(who      , handed               )                             {
    const { sha256, from, bytes } = handed ?? {};
    if (!isBeside(who, sha256) || !isWhole(from) || !isWhole(bytes) || Number(from) < 0 || Number(bytes) < 1 || Number(bytes) > PIECE) return null;
    return partOf(files, sha256, Number(from), Number(bytes));
  }
  /** The files that nobody needs any more now. */
  const worn = () => { const { answers, questions, talk } = opened(); return wornOut({ answers: answers.book, questions: questions.book }, talk.book.words.map(({ at, text }) => ({ at, files: text.files })), later(now(), -KEPT_MS)); };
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
    const own = [...everyAnswer(answers.book), ...talk.book.words].map(({ text }) => text.files);
    const asked = [...everyAnswer(answers.book).map(({ question }) => question), ...[...questions.book.questions.values()].map((one) => one.asked)].map(({ shown }) => shown.files);
    return [...own, ...asked].some((files) => files.some((file) => file.sha256 === sha256));
  }
  function isBesideOwn(who      , sha256        )          {
    const { answers, questions, talk } = opened();
    const own = [...[...questions.book.questions.values()].map((one) => one.asked), ...everyAnswer(answers.book).map(({ question }) => question)].filter(({ area }) => isOfArea(who, area)).map(({ shown }) => shown.files);
    const beside = everyAnswer(answers.book).filter(({ question }) => isOfArea(who, question.area)).map(({ text }) => text.files);
    const said = isTheirPlace(who) ? talk.book.words.map(({ text }) => text.files) : [];
    return [...own, ...beside, ...said].some((files) => files.some((file) => file.sha256 === sha256));
  }
  const allOfIt            = {
    folder: ports.calls, files,
    named() {
      const { answers, questions, talk } = opened();
      const all = everyAnswer(answers.book);
      return [...talk.book.words.map(({ text }) => text), ...all.map(({ text }) => text), ...[...questions.book.questions.values()].map(({ asked }) => asked.shown), ...all.map(({ question }) => question.shown)].flatMap((one) => one.files);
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
      const { people, questions } = opened();
      const area = areaOf(who);
      if (!area) return refuse('not-yours');
      const lacks = await missing(who, call.question.files);
      if (lacks) return lacks;
      const full = await isFull();
      return numbered(who, await ask(questions, who, once, call, { desk: name, ...rowOf(area), runs: runner(), people: new Set([...people.book.people.values()].filter((one) => one.areas.includes(area.name)).map((one) => one.name)), tells: false, now: now(), isAnswered, isFull: full }));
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
    async status(who) { return done({ at: now(), desk: name, area: who.area, computer: who.computer, open: true, waits: countFor(who, unanswered(who)) }); },
    async find(who, call) { return done(foundFor(who, opened().questions.book.questions.values(), call, (item) => shortFor(who, opened().answers.book, item))); },
    async say(who, call, { on, id }) { return who.area === lead?.area && isCoordinator(who, call.thread.title) ? quiet(await tell(opened().talk, { id: `${on} ${id}`, text: call.text }, { now: now(), isFull: await isFull() })) : refuse('not-yours'); },
    async talk(who, { said }) { return isTheirPlace(who) ? quiet(await hear(opened().talk, said.map(({ text, ...one }) => ({ ...one, text: text ?? '' })), { now: now(), isFull: await isFull() })) : refuse('not-yours'); },
    async words(who, { mark }) { const one = lead && oneOf(who, opened().talk.book, lead, mark); return one ? done(one) : refuse('gone'); },
    async alarm(who, call) { const came = await alarm(opened().talk, who, call, now()); return came.ok ? done({ calls: came.value.stood ? 'stood' : callsBy(who.area ?? '', call.night) }) : came; },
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
    async 'first-key'(who, { digits, again }, once) {
      if (!hasRight(who, 'first-keys')) return refuse('not-yours');
      const { people, answers } = opened();
      const person = runner();
      const came = await keysMoved(await printDigits(people, once, { person, sum: digits, again }, now()));
      const said = came.ok ? firstKeyFor(who, people.book, once, { person, address: pages[0], answered: (key) => everyAnswer(answers.book).filter(({ text }) => text.key === key).length }) : null;
      return !came.ok ? came : said ? done(said) : refuse('not-yours');
    },
    async reply(who, call, once) { return !isOurs(who, call.mark) ? refuse('gone') : quiet(await reply(opened().answers, once, call, now())); },
    async use(who, call, once) {
      const { questions, answers } = opened();
      const item = itemOf(call.mark) ?? '';
      const own = questionFor(who, questions.book, item);
      const one = own ?? agreedTo(who, item, call.agreed);
      return one ? quiet(await use(answers, once, call, { now: now(), area: own ? null : who.area, needsFinger, print: one.ended === null || own && one.ended.cites !== null ? one.asked.print : null })) : refuse('gone');
    },
    async done(who, call, once) {
      const { questions, answers } = opened();
      const own = questionFor(who, questions.book, itemOf(call.mark) ?? '');
      return own || hasTaken(answers.book, call.mark, who.computer) ? quiet(await did(answers, once, call, { now: now(), isAsker: own?.on === who.computer })) : refuse('gone');
    },
    async look(who, { item, agreed }) { const one = agreedTo(who, `${item}`, agreed); const stands = one && standsFor(who, opened().answers.book, one); return stands ? done({ ...stands, ...back() }) : refuse('gone'); },
    async release(who, { mark }) { return !isOurs(who, mark) ? refuse('gone') : quiet(await carried(who, mark, letGo(now(), who.computer))); },
    async letter(who, { mark, became, by, thread, doubt }) {
      if (isOfTheTalk(mark)) return isTheirPlace(who) ? quiet(await carried(who, mark, { became, at: now(), on: who.computer, by, thread, doubt })) : refuse('not-yours');
      const asked = aboutOf(who, mark);
      if (!asked) return refuse('gone');
      if (asked.on !== who.computer) return refuse('not-yours');
      return quiet(await carried(who, mark, { became, at: now(), on: who.computer, by, thread, doubt }));
    },
    async round(who, { counts, doubt, working }) {
      const { people, questions, answers } = opened();
      heard = heardFrom(heard, who.computer ?? '', { counts, doubt, working }, now());
      /** What could not be written now is tried when the computer comes again, and until then it gets no letter. */
      const isMine = ({ text: { item, print } }        ) => { const one = questionFor(who, questions.book, item); return one !== null && one.ended === null && one.on === who.computer && one.thread !== null && one.asked.print === print; };
      const clearsUp = async ()                        => doubt === null ? clears(answers, isMine, now()) : done(null);
      for (const work of [keepsBack, endsKeys, clearsUp]) { const came = await work(); if (!came.ok) return came; }
      return done({ at: now(), letters: fitting(lettersOf(who), LETTERS_MOST.at_a_time), keys: listedFor(who, people.book, new Set(counts.filter(({ why }) => why === null).map(({ key }) => key))), talk: lead && isTheirPlace(who) ? { title: lead.title, since: readUntil(opened().talk.book) } : null, ...back() });
    },
  };
  /** A consent of another area that this computer may carry out, when all that is about to go out is what was asked, to the letter. Otherwise it hears nothing, not even that there is such a question. */
  function agreedTo(who      , item        , agreed               ) {
    const one = consentFor(who, opened().questions.book, item);
    const asked = one && agreesTo(one.asked, 1);
    return asked !== null && agreed === sumOf(asked) ? one : null;
  }
  /** The letters that this computer has to carry, the oldest first. */
  function lettersOf(who      ) {
    const { people, questions, answers, talk } = opened();
    const words = lead ? wordLettersFor(who, talk.book, lead, ({ person, text }) => isCounting(people.book, person, text.key)) : [];
    return [...words, ...lettersFor(who, answers.book, (item) => questionFor(who, questions.book, item), now()), ...closingsFor(who, questions.book.questions.values(), (mark) => markedFor(who, answers.book, mark), questions.book.back)].toSorted((one, other) => one.at.localeCompare(other.at));
  }
  /** What became of a letter to an asker. */
  function carried(who      , mark        , became        ) { if (isOfTheTalk(mark)) return carriedWords(opened().talk, mark, became); const item = closedBy(mark); return item === null ? carriedAnswer(opened().answers, mark, became) : carriedEnd(opened().questions, who, item, became); }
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
      const came = settled && await comeIn(people.value, settled, { site, pages }, printsDigits(rights), now());
      if (came && !came.ok) throw fault(`the desk does not start: ${came.refused}`);
      books = { people: people.value, questions: questions.value, answers: answers.value, talk: talk.ok ? talk.value : unreadable(), calls };
      /** The questions and the answers do not need it, so they open all the same. */
      if (!talk.ok) { isTalkLost = true; behind.noTalk(talk.refused); }
      const lies = await ports.calls.get(COPIED);
      lastCopy = typeof lies === 'string' ? null : readCopied(lies.text)?.copied ?? null;
      [begun, began, awake, looksLast] = [now(), clock.passed(), clock.passed(), clock.passed()];
      for (const one of answers.value.book.answers) holds(one);
      await looksForRoom();
      if (!isTalkLost) outworn = worn();
      goesClearing(HOUR);
      goRound(0);
    },
    async look(asked       ) {
      const who = whoIs(asked);
      if (who.name === null) return doorFor(who, opened().people.book, deviceOf(opened().people.book, asked, now()));
      const alone = clock.passed() - looked >= MINUTE;
      looked = clock.passed();
      if (who.device) lookedAt.set(who.device.id, looked);
      if (alone) goRound(0);
      await isFull();
      return answeredTo(who, lookOf(who, opened().people.book, partsFor(who)), handedIn(asked) ?? {});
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
      if (who.name === null || machines?.isThere !== true) return nothingFor(who);
      const { do: what, group } = handedIn(asked) ?? {};
      const act = Object.entries(ASKS_OF_THEM).find(([one]) => one === what)?.[1](group) ?? null;
      if (what === 'seen') machines.seen();
      await (act ? machines.order(act) : machines.look());
      if (!machines.isThere) return nothingFor(who);
      return computersFor(who, machines.now(), now());
    },
    async computer(asked       ) { const who = whichComputer(named, asked, now()); return who.computer === null ? nothingFor(who) : toldTo(who, await hears(who, handedIn(asked, CALL_MOST))); },
    async computerBrings(asked       ) { const who = whichComputer(named, asked, now()); return who.computer === null ? nothingFor(who) : toldTo(who, await brings(who, asked)); },
    async computerPiece(asked       ) { const who = whichComputer(named, asked, now()); return bytesFor(who, who.computer === null ? null : await besideOne(who, handedIn(asked))); },
    /** Whoever holds the ticket was asked who they are when they got it. */
    async clicked(ticket        ) { const one = tickets.get(ticket); tickets.delete(ticket); return bytesFor(stranger(), one && one.until > now() ? one.bytes : null); },
    /** A key of a person who is known signs, and this browser may read from then on. */
    async enter(asked       ) {
      const { proof, key } = handedIn(asked) ?? {};
      /** A browser that has lost what it knew asks first whose its key is. Only the device that holds the key can say its id. */
      if (isText(key)) { const known = keyIn(opened().people.book, `${key}`); return joinedAs(stranger(), known?.ended === null && !known.waits && known.person !== null ? done({ person: known.person }) : refuse('unknown-key')); }
      const came = isProof(proof) && proof.text.words === asked.device && isFromDevice(asked, now()) ? await enter(opened().people, proof, now()) : refuse('bad-call');
      return came.ok ? repliedTo(stranger(), came) : nothingFor(stranger());
    },
    /** A device brings a key. When nobody waits for one, nothing is here. */
    async join(asked       ) {
      const made = handedIn(asked);
      return awaitedAs(stranger(), isNewKey(made) && made.device === asked.device && isFromDevice(asked, now()) ? await join(opened().people, made, { site, pages }, now()) : refuse('bad-call'));
    },
    /** A device brings the eight digits that the computer of the desk printed, and then its key with them. When none are waited for, nothing is here. */
    async firstKey(asked       ) {
      const { digits, key = null } = handedIn(asked) ?? {};
      const isMade = key === null || (isNewKey(key) && key.device === asked.device);
      return cameWith(stranger(), isText(digits) && isMade && isFromDevice(asked, now()) ? await firstKey(opened().people, { digits: `${digits}`, device: asked.device, key }, { site, pages }, now()) : refuse('nobody-waits'));
    },
    /** Whether a key of this name is that of a computer here, or of a device of somebody whose key counts. Nothing says yet that a request comes from it. */
    knows: (device        ) => isKnown(askerOf(opened().people.book, named, device)),
    /** Whether it is up, with its hour, by which a device signs whose clock is wrong, with the place where keys sign, and until when eight digits are waited for. */
    async health() { return placeFor(stranger(), { at: now(), site, pages, digits: digitsIn(opened().people.book, now())?.until ?? null }); },
  };
}
return { misfit, desk, isBarred: isBarred, tellDesk: tellDesk };
})();
export const command = partsOfThisVersion['src/apps/command.ts'].command;
export const typed = partsOfThisVersion['src/doors/command.ts'].typed;
export const written = partsOfThisVersion['src/doors/letters.ts'].written;
export const letters = partsOfThisVersion['src/apps/carrier.ts'].letters;
export const desk = partsOfThisVersion['src/apps/desk.ts'].desk;
