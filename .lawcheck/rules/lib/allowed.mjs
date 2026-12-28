// The exceptions of the law. Each one lets something through, so each is a decision of the person who owns the project.

/** Packages without any contact with the outside that the inner code may import. */
export const PURE_PACKAGES = [];

/** What a test of behaviour may import from outside the repository. */
export const TEST_PACKAGES = ['node:test', 'node:assert', 'node:assert/strict'];

/** What the domain may take from Node: these reckon, and reach nothing. */
export const PURE_NAMES = { 'node:crypto': ['createHash', 'createPublicKey', 'verify', 'timingSafeEqual', 'KeyObject'] };

/** The one file of the simulator that plays the keys of devices, and the names it may take from Node for that. The way of a browser makes the same keys and signatures on another thread, and on a busy computer a test that waits for it looks as if it stood still. These names reckon, and reach nothing. */
export const INVENTED_KEYS = { 'sim/things/key-window.ts': { 'node:crypto': ['generateKeyPairSync', 'sign', 'KeyObject'] } };

/** Words of the simulator's kind that mean something in the product, as 'word': 'what it means here'. */
export const OWN_WORDS = {};

/** Real addresses that this repository may name, as 'host': 'why'. */
export const KNOWN_PLACES = { 'github.com': 'where Front Desk is published; whose repository it may be stands below' };
/** The services that wake a phone. The server names them; the page may not. */
export const WAKES = { 'push.apple.com': 'notifications of Safari', 'fcm.googleapis.com': 'notifications of Chrome', 'updates.push.services.mozilla.com': 'notifications of Firefox' };

/** Public repositories on GitHub that may be named, as 'owner/name': 'why'. An owner alone would let private ones through. */
export const KNOWN_REPOSITORIES = { 'krzysztofdudek/frontdesk': 'the public address of this repository', 'krzysztofdudek/lawcheck': 'the tool that reads this law', 'hannawilk/returns-portal': 'invented, in the design' };

/** This repository by its public address, letter for letter, where a reader or an agent's program takes it from. It is no English word, and nowhere else does anybody need it. */
export const OWN_ADDRESS = { spelled: /(?<![\w./:-])(?:https:\/\/github\.com\/)?krzysztofdudek\/FrontDesk(?!\.?[\w/-])/g, in: /^(README\.md$|plugin\/|(\.claude-plugin|\.cursor-plugin|\.github\/plugin)\/marketplace\.json$)/ };

/** What one file alone may name, as 'path': its places and repositories. A licence has to stand as its authors wrote it. */
export const KNOWN_IN = {
  'docs/Licence of Inter.txt': ['scripts.sil.org', 'rsms/inter'],
  'docs/Licence of JetBrains Mono.txt': ['openfontlicense.org', 'jetbrains/jetbrainsmono'],
};

/** Networks that may be named by their size, because they belong to nobody. */
export const NETWORKS = [];

/** What stays in another language, as 'path': its texts, each written out. The prototype shows one question in the words in which it was asked. */
export const FOREIGN_TEXTS = {
  'docs/prototype.html': [
    'Zwei Rezepte derselben Woche brauchen weiße Bohnen. Die Liste kann sie einmal zeigen, mit der Summe, oder zweimal, bei jedem Rezept.',
    'Eine kürzere Liste. Ein Tippen zeigt, wofür wie viel.',
    'Eine längere Liste, gut bei Lebensmittelunverträglichkeiten.',
    'Mengen zusammenzählen',
  ],
};

/** The projects of the invented people. No other name may stand before "• Lead". */
export const INVENTED_PROJECTS = ['Returns portal', 'Carrier rates', 'Depots', 'Orchard'];

/** Time zones a test may name. They lie far from UTC on purpose, one of them with half an hour. */
export const ZONES = ['Pacific/Auckland', 'America/St_Johns', 'Asia/Kathmandu', 'UTC'];

/** What anybody may ask without a key, as the name of the entry in src/doors/list.ts: 'why nobody can be asked for one here'. */
export const ANYBODY = {
  'page': 'whoever opens the address gets the same page, which says nothing',
  'health': 'the program in front asks whether this one is there',
  'first-key': 'the first phone has no key yet, only eight digits',
  'enter': 'a key signs in here',
  'ask-to-join': 'a new device has no key yet and shows its twenty digits',
};
