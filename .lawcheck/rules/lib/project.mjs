// What the rules have to know of this project: its types, its places, which area may use which, and where each thing is decided.

/** The types of law.yaml that a rule asks for by name. Lawcheck stops a rule that asks for a type the law does not have. */
export const TYPES = {
  composition: 'app',
  port: 'port',
  adapters: ['adapter'],
  simulatedSide: 'simulated-side',
  contract: 'contract',
  simulator: 'simulator',
  tool: 'tool',
  saved: 'saved',
  /** Whose failures and whose "no" are said by the other side. */
  acts: ['act', 'app'],
  /** These are invented from end to end, so nothing of the computer they run on may get in. */
  readsNoEnvironment: ['simulated-side', 'invented-thing', 'world', 'simulator', 'simulator-program'],
};

/** Where the four sides of a port lie. A place that ends with a slash is a folder. */
export const PLACES = {
  port: 'src/<area>/ports/<port>.ts',
  real: 'src/<area>/adapters/<port>/',
  simulated: 'sim/ports/<area>/<port>.ts',
  contract: 'test/contracts/<area>/<port>.test.ts',
};

/** The areas of the server, the carrier and the command, each with those it may use beside `shared`. The same table stands in docs/architecture.md, part 3. */
export const AREAS = {
  words: [],
  people: [],
  print: [],
  questions: ['people'],
  answers: ['questions', 'people'],
  talk: ['people'],
  computers: ['people'],
  calls: ['people', 'words'],
  asking: ['people', 'questions'],
  copies: ['people', 'questions'],
};
/** The programs that are put together in src/apps/, each with the areas it is built from. */
export const BUILT_FROM = {
  desk: ['words', 'people', 'print', 'questions', 'answers', 'talk', 'computers', 'calls', 'copies'],
  page: ['print', 'words'],
  carrier: ['print', 'asking', 'people', 'questions'],
  command: ['asking', 'people', 'questions', 'print', 'copies'],
  /** Keeps the copies of a desk on another computer, and goes back to one. It alone opens a folder with everything in it away from the desk. */
  copier: ['copies', 'asking', 'people', 'questions', 'answers', 'talk'],
};

/** Builds what is signed, and checks it. The checker is one file that any other program can take as it stands, so it holds the forms by itself. */
const SIGNED = ['src/shared/both/signed.js', 'src/people/domain/signed-checker.mjs'];
/** What may be said in one file only, with that file; where there are two, each stands here. A stored form may list the same words. */
export const DECIDED = {
  'front-desk says 1': SIGNED,
  'front-desk sends 1': SIGNED,
  'front-desk opens 1': SIGNED,
  'front-desk key 1': SIGNED,
  'front-desk end 1': SIGNED,
  'front-desk digits 1': SIGNED,
  'front-desk reads 1': 'src/shared/both/signed.js',
  'front-desk joins 1': 'src/shared/both/signed.js',
  'no-thread': ['src/shared/domain/letter.ts', 'src/questions/forms/wire.ts'],
  'released': 'src/shared/domain/letter.ts',
  'arrived': 'src/answers/domain/state.ts',
  'kept': 'src/answers/domain/state.ts',
  'unknown': 'src/answers/domain/state.ts',
  'cannot-check': 'src/print/domain/doubt.ts',
  'page-differs': 'src/print/domain/doubt.ts',
};

/** Words that mean something else in another area. Here they say what became of an answer. */
export const SAID_IN = { kept: /^src\/(answers|apps|doors)\//, unknown: /^src\/(answers|apps|doors)\// };

/** What a port can refuse. An act that does not look at the answer would say "done" when nothing was written. */
export const CAN_REFUSE = ['add', 'say', 'put', 'keep'];

/** What an adapter answers when it could not find out. Nothing else may be made out of a failure. */
export const COULD_NOT = 'could not ask';

/** Who may ask at a door. `anybody` only for the entries of ANYBODY in allowed.mjs. */
export const WHO = ['anybody', 'person', 'runs-the-page', 'computer', 'counter'];
export const DOORS = 'src/doors/list.ts';
/** The one file that listens. The command asks there too, with the key of its computer. */
export const LISTENS = 'src/doors/http.ts';
/** The one program that answers at the doors. Whatever it gives them was made by a view. */
export const GIVES = 'src/apps/desk.ts';
/** The one file that says whether a person may see something, and the type that proves it was asked. */
export const MAY = 'src/people/domain/may.ts';
export const SEER = 'Seer';
/** The one place whose views give out what belongs to every area at once, with the right that the settings give one computer for it. Each of them asks for that right before anything else. */
export const GIVES_ALL = { views: /^src\/copies\/views\//, asks: 'hasRight', right: 'copies' };

/** The places where something is signed. A person's key lies in the device. The computer has a key of its own, and one with which it asks a service to wake a phone. */
export const SIGNS_ON_THE_PAGE = ['src/page/device/passkey.js', 'src/page/device/session.js'];
export const SIGNS_FOR_ITSELF = ['src/shared/adapters/computer-key/', 'src/calls/adapters/push/'];

/** The files of the page that alone reach what a browser offers. */
export const PAGE_WAYS = {
  network: 'src/page/device/network.js',
  storage: 'src/page/device/storage.js',
  screen: 'src/page/device/screen.js',
  address: 'src/shared/both/address.js',
  notices: 'src/page/device/notices.js',
};
/** The two files that run before or beside the page and cannot take anything from it. */
export const PAGE_ALONE = ['src/page/first.js', 'src/page/worker.js'];

/** What a phone reads once, when the page is put on its Home Screen: the links of the document, what the manifest says, its icons in order. */
export const INSTALLED = {
  links: { manifest: '/app.webmanifest', 'apple-touch-icon': '/icon-180.png' },
  stays: { id: '/', start_url: '/', scope: '/' },
  icons: ['/icon-192.png', '/icon-512.png'],
};
/** The pictures of the page, each with the length of its side: those that a phone was installed with, and no other. */
export const ICONS = [INSTALLED.links['apple-touch-icon'], ...INSTALLED.icons].map((address) => [address, Number(address.match(/\d+/)[0])]);
/** The letters of the page. One file holds all weights of a font. Each stands with its licence. */
export const LICENCES = { '/fonts/inter.woff2': 'docs/Licence of Inter.txt', '/fonts/jetbrains-mono.woff2': 'docs/Licence of JetBrains Mono.txt' };
export const FONTS = Object.keys(LICENCES);

/** Where sentences stand: those of the page in one folder, what the command says to an agent in another. */
export const SENTENCES = 'src/words/';

/** Each way to the outside with the one file that goes it. */
const [PROGRAMS, FILES_, HEARS] = ['src/careful/programs.ts', 'src/careful/files.ts', 'src/careful/hears.ts'];
export const ASKS = 'src/careful/asks.ts';
export const FILES = FILES_;
/** The one address at which this program listens. The network's own program stands in front of it. */
export const HOME = '127.0.0.1';
/** A browser that opens `localhost` may go to either of these, so a desk that is alone on its computer holds both. */
export const HOMES = [HOME, '::1'];
/** The threads of the agents lie in the database of the program that runs them, and only its adapter reads there. */
const THREADS = 'src/asking/adapters/threads/t3.ts';
export const ONE_WAY = { sqlite: [FILES_, THREADS], child_process: PROGRAMS, http: [HEARS, ASKS], net: ASKS, https: ASKS, tls: '', http2: '', dgram: '', cluster: '', inspector: '', worker_threads: '', vm: '' };

/** The only code that asks the computer for the hour or a random number. */
export const TIME_AND_CHANCE = /^src\/shared\/adapters\/(clock|chance|computer-key)\//;

/** Who asks the law and the tests without being told to, and what each has to run. */
export const CHECKS = {
  '.githooks/pre-commit': ['lawcheck check', 'node .lawcheck/faults/plant.mjs'],
  '.github/workflows/check.yml': ['lawcheck check --full --strict', 'node .lawcheck/faults/plant.mjs', 'npm run types', 'npm test'],
};

/** A field that closes when it is true, and a word that closes. Missing, both of them open; so nothing may be asked by them. */
export const CLOSING_FIELD = /^(is)?(closed|removed|revoked|blocked|forbidden|denied|expired|withdrawn|excluded|hidden|private)$/i;
export const CLOSING_WORDS = ['client', 'removed', 'revoked', 'forbidden', 'session'];
/** Whether a question is final. Only an exact `false` says that it can be taken back; without the field it needs a finger. */
export const FINAL_FIELD = 'permanent';
/** The field that lets somebody see everything. Only the area that knows the people may say yes to it. */
export const SEES_ALL = 'runsThePage';
