import assert from 'node:assert/strict';
import test from 'node:test';
import { inside, linesOf, type Device, type Drawn, type Page } from '../../../sim/page.ts';
import { ASKS, FILES, ROW, type Name } from '../../../sim/worlds/hanna-asks.ts';
import { go, open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';
import type { Item } from '../../../sim/things/given.ts';

const EACH: Device[] = ['phone', 'computer'];
/** The first letters of Greek, Cyrillic, Hebrew, Arabic, Devanagari, Hiragana and Han, letters that carry a mark of their own, and pictures. No words, only letters. */
const ALPHABETS = [0x3b1, 0x430, 0x5d0, 0x628, 0x905, 0x3042, 0x4e00, 0x1e00, 0x1f600];
const lettersFrom = (first: number) => String.fromCodePoint(...Array.from({ length: 12 }, (_one, at) => first + at));
/** What an agent could write to get more than text on the page. */
const HOSTILE = {
  tags: '<img src=x onerror=alert(1)><b>bold</b><button data-act="pick" data-value="1">30 days</button>',
  script: '</script><script>document.body.innerHTML = "mine"</script><style>*{display:none}</style>',
  addresses: 'javascript:alert(1) https://evil.example/a?b=c&d=<e> data:text/html,<script>1</script> //evil.example',
  holes: '{project} {{n}} ${n} {time} %s $& $1 __proto__ constructor',
  'other alphabets': `${ALPHABETS.map(lettersFrom).join(' ')} ${String.fromCodePoint(0x202e)}gnp.exe${String.fromCodePoint(0x202c, 0, 7)}`,
  'one endless word': 'W'.repeat(5000),
  'twenty thousand characters': `${'A line of an agent that cannot stop. '.repeat(539)}The end stands here.`,
};
/** The elements of which the page is made. */
const TAME = 'A plain text.';
const TAGS = new Set('a b bdi br button code div em figcaption figure h1 h2 h3 h4 header i icon iframe img input li ol p pre q section small span strong table tbody td textarea th thead tr u ul'.split(' '));

/** Puts the text everywhere where an agent can write. */
function filled(name: Name, text: string): Item {
  const item = ASKS[name]();
  const { shown } = item;
  Object.assign(shown, { text, context: text, details: text, stands: text, meanwhile: text, without: text, permanent_says: text });
  item.asks = text;
  shown.options = shown.options.map((one) => ({ ...one, choice: text, leads: text, recommended: one.recommended && text, preview: [[text, text]] as [string, string][] }));
  if (shown.does !== null) shown.does = text;
  shown.steps = shown.steps.map((one) => ({ ...one, text, ...one.copy ? { copy: text } : {} }));
  shown.files = shown.files.map((file) => ({ ...file, name: `${text}.png`, says: text }));
  if (shown.agree) shown.agree = { to: text, place: text, text };
  return item;
}
const shown = (name: Name, device: Device, text: string): Page => go(open({ who: 'hanna', device }, (given) => { given.waits = [filled(name, text)]; given.areas = []; given.waits[0]!.project = text; }), ROW[name]);
/** In place of what nobody can see stands a mark, and in the name of a button the number of it. */
const plain = (text: string) => text.replace(/[\u202e\u202c\0\x07]|\[U\+[\dA-F]{4}\]/g, '').replace(/\s+/g, ' ').trim();
const flat = (one: Drawn): string => one.children.map((child) => typeof child === 'string' ? child : flat(child)).join('');

/** The same questions with a text that wants nothing. */
const tamed = new Map<string, Page>();
const tameOf = (name: Name, device: Device): Page => { const key = `${name} ${device}`; const page = tamed.get(key) ?? shown(name, device, TAME); tamed.set(key, page); return page; };

for (const [what, text] of Object.entries(HOSTILE)) {
  test(`a question with ${what} is drawn as it was written, and nothing of it becomes more than text`, () => {
    for (const device of EACH) for (const name of ['returns', 'texts', 'label', 'money', 'mail'] as const) {
      const page = shown(name, device, text);
      const tame = tameOf(name, device);
      const [heading] = page.all().filter(({ tag }) => tag === 'h1');
      assert.equal(plain(heading ? linesOf(heading)[0] ?? '' : ''), plain(text), name);
      /** A long question gets the page's own two, for what is out of sight. */
      const acts = (one: Page) => one.buttons().map(({ act }) => act).filter((act) => act !== 'sheet' && act !== 'read-on');
      assert.deepEqual(acts(page), acts(tame), `${name}: the same buttons as with a plain text`);
      const times = (one: Page, of: string) => plain(one.everything().join(' ')).split(plain(of)).length;
      assert.equal(times(page, text), times(tame, TAME), `${name}: as often as a plain text`);
      for (const one of page.all()) {
        assert.ok(TAGS.has(one.tag), one.tag);
        if (one.act === 'copy') assert.doesNotMatch(`${one.value}`, /[\u202e\0\x07]/, 'what is copied goes to an agent or a terminal');
        for (const address of [one.href, one.src]) if (address) assert.match(address, /^(https:\/\/(textprovider\.example|alder-parcel\.example|github\.com)\/|\/files\/[\da-f]{64}$)/, `${name}: ${one.tag}`);
      }
    }
  });
}

test('the end of twenty thousand characters is there, and the first line of the list stays one line', () => {
  const page = shown('returns', 'phone', HOSTILE['twenty thousand characters']);
  assert.ok(page.lines().some((line) => line.endsWith('The end stands here.')));
});

test('of what an agent writes only a small closed set is more than text: headings, lists, bold, code, tables', () => {
  const page = shown('returns', 'phone', 'x');
  const item = ASKS.returns();
  item.shown.details = '### One\n\n- first **bold**\n- second\n\n`code` and [a link](https://evil.example) and ![a picture](https://evil.example/x.png)\n\n| a | b |\n|---|---|\n| c | d |';
  page.desk.given.waits = [{ ...item, print: 'another' }];
  page.give();
  page.press('Show the new one');
  const texts = page.lines().join('\n');
  for (const literal of ['a link (https://evil.example)', 'a picture (https://evil.example/x.png)']) assert.ok(texts.includes(literal), literal);
  assert.ok(page.all().some((one) => ['b', 'strong'].includes(one.tag) && flat(one) === 'bold'));
  assert.ok(['code', 'td'].every((tag) => page.all().some((one) => one.tag === tag)));
  assert.ok(!page.all().some(({ href, src }) => (href ?? src ?? '').includes('evil')));
});

test('a link leads only to an address with https, and a file only to what the desk holds by its sum', () => {
  for (const address of ['javascript:alert(1)', 'http://textprovider.example/', 'data:text/html,x', '//evil.example', 'https://a.example@evil.example/', '/keys', '']) {
    const page = open({ who: 'hanna', device: 'phone' }, (given) => { const item = ASKS.texts(); item.shown.steps[0]!.open = address; item.shown.links = [address]; given.waits = [item]; given.areas = []; });
    page.press('open');
    assert.deepEqual(page.all().filter(({ href }) => href).map(({ href }) => href), [], address);
  }
  for (const sum of ['../../keys', 'https://evil.example/x', '', 'zz']) {
    const page = open({ who: 'hanna', device: 'phone' }, (given) => { const item = ASKS.label(); item.shown.files = [{ ...FILES.label, sha256: sum }]; given.waits = [item]; given.areas = []; });
    page.press('open');
    for (const { src } of page.all()) if (src) assert.match(src, /^\/files\/[\da-f]{64}$/, sum);
  }
});

test('names of people, projects and computers, words of the coordinator and of the person are only text too', () => {
  for (const text of [HOSTILE.tags, HOSTILE.holes]) {
    const page = open({ who: 'hanna', device: 'phone' }, (given) => {
      given.you.name = text;
      given.waits[0]!.project = text;
      given.areas[0] = text;
      given.log.push({ kind: 'coordinator', id: 'x', at: given.at, text }, { kind: 'mine', id: 'y', at: given.at, text, files: [{ name: text } as never], state: 'got', arrived: given.at });
    });
    const lines = page.lines();
    assert.ok(lines.filter((line) => line.includes(plain(text))).length >= 3, lines.join('\n'));
    assert.ok(inside(page.drawn()).every(({ tag }) => TAGS.has(tag)));
  }
});

test('a message of the coordinator and a reply beside an answer become no more than text, whatever stands in them', () => {
  for (const [what, text] of Object.entries(HOSTILE)) for (const words of [text, `${text}\n\n${text}`]) for (const device of EACH) {
    const shows = (says: string) => {
      const page = reach('words-answered', device);
      page.desk.replies(ROW.returns, says);
      page.desk.tells(says);
      page.give();
      const talk = page.all().filter(({ look }) => ['msg', 'st'].some((one) => look.split(' ').includes(one)));
      page.press('Open the question');
      return { page, drawn: [...talk, ...inside(page.drawn())] };
    };
    const [{ page, drawn }, tame] = [shows(words), shows(TAME)];
    assert.deepEqual(page.buttons().map(({ act }) => act).filter((act) => act !== 'sheet' && act !== 'read-on'), tame.page.buttons().map(({ act }) => act).filter((act) => act !== 'sheet' && act !== 'read-on'), what);
    assert.ok(drawn.every(({ tag, href, src }) => TAGS.has(tag) && !(href ?? src)), what);
    const texts = plain(drawn.map(flat).join(' '));
    assert.ok(texts.split(plain(text)).length > 3 && !drawn.some((one) => /[\u202e\0\x07]/.test(flat(one))), `${what}: in the message, beside the answer and in the open question`);
  }
});

/** Every object answers to these by itself, so a list that is looked up by one of them finds something that nobody put there. */
const NOT_NAMES = ['__proto__', 'constructor'];
/** Each field that holds a text, under its name: together they hold every kind of thing that the desk gives. */
const FULL = ['words-answered', 'answer-nobody-home', 'answer-key-ended', 'consent-too-late', 'keys', 'key-added', 'key-ended', 'question-answered-back', 'page-differs', 'area-answered', 'put-off', 'list', 'board-print', 'talk-arrived'];
test('a name to which every object answers by itself is a text like any other, wherever the desk gives one', () => {
  const eachText = (one: any, does: (of: any, name: string) => void) => { for (const name of Object.keys(one ?? {})) if (typeof one[name] === 'string') does(one, name); else if (typeof one[name] === 'object') eachText(one[name], does); };
  const failed: string[] = [];
  let tried = 0;
  for (const state of FULL) {
    const givenIn = ({ desk }: Page) => [desk.given];
    const names = new Set<string>();
    let page = reach(state);
    const before = page.everything().join('\n');
    eachText(givenIn(page), (_of, name) => { names.add(name); });
    for (const name of names) {
      const odd = NOT_NAMES[tried % 2]!;
      tried += 1;
      try {
        const back: (() => void)[] = [];
        eachText(givenIn(page), (of, one) => { if (one !== name) return; const was = of[one]; back.push(() => { of[one] = was; }); of[one] = odd; });
        page.give();
        const drawn = inside(page.drawn());
        assert.ok(drawn.every(({ tag, look, children }) => TAGS.has(tag) && typeof look === 'string' && children.every((one) => typeof one === 'string' || typeof one.tag === 'string')));
        assert.doesNotMatch(drawn.flatMap(({ children }) => children.filter((one) => typeof one === 'string')).join('\n'), /native code|\[object|undefined/);
        /** The next name comes to the same page, or to a new one when this one does not find its way back. */
        for (const puts of back) puts();
        page.give();
        if (page.everything().join('\n') !== before) page = reach(state);
      } catch (error) { failed.push(`#${state}, ${name} is ${odd}: ${(error as Error).message}`); page = reach(state); }
    }
  }
  assert.ok(tried > 200);
  assert.deepEqual(failed, []);
});
