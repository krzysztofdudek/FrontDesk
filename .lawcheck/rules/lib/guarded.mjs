// What a check before a push can stop as well. The law stops no less, so nobody passes it and is held at the push.
// Read over the whole text and not line by line, because a key goes over several.
const REST = String.raw`(?:\\[rn]|\s|["'\`+,#*>;|]|//|(?:Proc-Type|DEK-Info|Version|Comment|Charset):[^\n\\]*)*`;
const madeUp = ({ groups }) => /^(EXAMPLE|FAKE)/i.test(groups.body);

/** Accounts that are nobody's: `Shared` is a folder of the system, `node` the account of the image that Node publishes. */
export const NOBODY = ['alice', 'bob', 'node', 'Shared'];

export const GUARDED = [
  ['a folder of somebody; write /Users/alice', /(?:(?:(?<![\w.~-])|(?<=\\[nrt])|(?<=^-[a-z])|(?<=[\s"'=]-[a-z]))\/(?:Users|home)\/|(?:(?<!\w)|(?<=\\[nrt]))[a-z]:\\{1,2}Users\\{1,2})(?<name>\w[\w.-]*)/gim, ({ groups }) => NOBODY.includes(groups.name.replace(/\.+$/, ''))],
  ['a number in a private network; write 192.0.2.7', /(?<![\d.])100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}(?!\.?\d)/g, () => false],
  ['a number in a private network; write 2001:db8::7', /(?<![\da-f:])fd7a:115c:a1e0:[\da-f:]+/gi, () => false],
  ['a private key; make it while the test runs', new RegExp(`-----BEGIN (?:[A-Z\\d]+ )*PRIVATE KEY(?: BLOCK)?-----${REST}(?<body>[A-Za-z\\d+/]{20,})`, 'g'), madeUp],
  ['a private key; make it while the test runs', /PuTTY-User-Key-File-\d[\s\S]{0,400}?Private-Lines: *\d+\s+(?<body>[A-Za-z\d+/]{20,})/g, madeUp],
  ['a private key; make it while the test runs', /AGE-SECRET-KEY-1(?<body>[\dA-Z]{50,})/g, madeUp],
  ['a private key; make it while the test runs', /"kty"[\s\S]{0,600}?"d"\s*:\s*"(?<body>[\w-]{40,})"/g, madeUp],
  ['a private key; make it while the test runs', /"d"\s*:\s*"(?<body>[\w-]{40,})"[\s\S]{0,600}?"kty"/g, madeUp],
];

/** Each thing of a guarded shape in a text, with its line. */
export const guardedIn = (text) => GUARDED.flatMap(([what, shape, passes]) => [...text.matchAll(shape)].filter((found) => !passes(found)).map(({ index }) => ({ line: text.slice(0, index).split('\n').length, message: `holds ${what}` })));
