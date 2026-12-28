import assert from 'node:assert/strict';
import test from 'node:test';
import { isTurning, marked, pieces, unseenIn } from '../../../src/shared/both/letters.js';
import type { Device, Drawn, Page } from '../../../sim/page.ts';
import { inside } from '../../../sim/page.ts';
import { ASKS, NOW, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { go, open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const marks = (all: Drawn[]) => all.filter(({ look }) => look === 'unseen').length;
const signing = (page: Page) => { page.press('read-on'); page.press('sign'); page.finger(); };
const COUNTED = (n: number) => n === 1 ? 'This text holds 1 character that cannot be seen or turns the writing around. It stands here as' : `This text holds ${n} characters that cannot be seen or turn the writing around. They stand here as`;

test('#consent-unseen: what cannot be seen or turns the writing stands as a mark, is counted, and is signed as it is', () => {
  for (const device of EACH) {
    const page = reach('consent-unseen', device);
    const { agree } = page.state.open.item.shown;
    assert.ok(page.says(COUNTED(2)) && page.says('Whoever gets the text may read something else, even other digits.'));
    const paragraph = page.all().find(({ act, value }) => act === 'remark' && Number(value) === 2);
    assert.equal(marks(inside(paragraph!)), 2);
    for (const line of page.everything()) assert.doesNotMatch(line, /[\u202a-\u202e\u200b]/);
    signing(page);
    assert.equal(page.desk.answer(ROW.mail).question.shown.agree?.text, agree.text);
    assert.match(agree.text, /\u202e00\.01\u202c/);
  }
});

test('they are counted wherever the text goes: in whom it is for, in the way and in the name of a file', () => {
  const RLO = '\u202e';
  for (const [n, change] of [[0, () => {}], [1, (shown) => { shown.agree!.to += RLO; }], [1, (shown) => { shown.agree!.place += RLO; }], [1, (shown) => { shown.files[0]!.name = `fdp.${RLO}exe`; }], [0, (shown) => { shown.files[2]!.name = `fdp.${RLO}exe`; }]] as [number, (shown: ReturnType<typeof ASKS.mail>['shown']) => void][]) {
    const page = go(open({ who: 'hanna', device: 'phone' }, (given) => { const item = ASKS.mail(); change(item.shown); given.waits = [item]; }), ROW.mail);
    assert.equal(page.says('cannot be seen or turn'), n > 0);
    if (n) assert.ok(page.says(COUNTED(n)));
  }
});

test('an agent hides no letter anywhere: not in a question, an answer, a name, the talk or the words of a button', () => {
  for (const device of EACH) {
    const page = go(open({ who: 'hanna', device }, (given) => {
      const item = ASKS.returns();
      Object.assign(item.shown, { text: 'How\u200b long?', context: 'It turns\u202e round', stands: 'Hid\u2060den' });
      Object.assign(item.shown.options[0]!, { choice: '30\u200b days', leads: 'a\u00adb' });
      item.project = 'Returns\u200e portal';
      given.waits = [item];
      given.log = [{ kind: 'coordinator', id: 'told', at: item.since, text: 'All\u2066 is well' }];
    }), ROW.returns);
    assert.ok(marks(page.all()) >= 5);
    const files = go(open({ who: 'hanna', device }, (given) => { const item = ASKS.label(); for (const file of item.shown.files) file.says = `gnp\u202e ${file.says}`; given.waits = [item]; }), ROW.label);
    assert.ok(files.all().some(({ label, alt }) => [label, alt].some((one) => typeof one === 'string' && one.includes('gnp[U+202E]'))));
    for (const one of [...page.all(), ...files.all()]) {
      for (const text of [one.label, one.alt, one.placeholder, ...one.children]) if (typeof text === 'string') assert.doesNotMatch(text, /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f]/);
    }
    page.press('pick');
    for (const line of page.everything()) assert.doesNotMatch(line, /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f]/);
  }
});

test('each sign that shows nothing is found when it stands alone, and a black bar is no such sign', () => {
  const [shows, some] = [/^[\t\n]$/, /[\p{Default_Ignorable_Code_Point}\p{Zl}\p{Zp}\p{Cc}\ufff9-\ufffb\u2800]/u];
  const all = Array.from({ length: 0x10000 }, (_, code) => String.fromCharCode(code)).filter((one) => some.test(one) && !shows.test(one));
  assert.ok(all.length > 100);
  assert.deepEqual(all.filter((one) => unseenIn(one) !== 1), []);
  assert.deepEqual(pieces('The word is \u2588\u2588\u2588\u2588.'), ['The word is \u2588\u2588\u2588\u2588.']);
});

test('writing that runs from right to left stands apart from the words of the page beside it', () => {
  const name = '\u05d0\u05d1\u05d2 12';
  const page = open({ who: 'hanna', device: 'phone' }, (given) => { given.waits[0]!.project = name; given.log = [{ kind: 'coordinator', id: 'told', at: NOW, text: name }]; });
  const apart = page.all().filter(({ tag }) => tag === 'bdi');
  assert.ok(apart.length > 1 && apart.every(({ children }) => children.join('') === name));
  const list = open({ who: 'hanna', device: 'computer' }, (given) => { Object.assign(given.waits[0]!, { project: name, kind: 'riddle' }); });
  const [sentence] = list.all().filter(({ children }) => children.some((one) => typeof one === 'string' && one.includes('asks something this page cannot show')));
  assert.ok(sentence?.children.some((one) => typeof one !== 'string' && one.tag === 'bdi' && one.children.join('') === name), 'a value inside a sentence too');
  assert.deepEqual([isTurning(name), isTurning('Street 12'), isTurning('\u0646')], [true, false, true]);
});

test('the sign that joins two pictures passes only between them', () => {
  const [JOINER, FAMILY] = ['\u200d', '\u{1f469}\u200d\u{1f469}\u200d\u{1f467}'];
  assert.deepEqual(pieces(`We ${FAMILY} are`), [`We ${FAMILY} are`]);
  for (const text of [`a${JOINER}b`, `${JOINER}\u{1f469}`, `\u{1f469}${JOINER}`, `\u{1f469}${JOINER}a`, `1${JOINER}\u{1f469}`]) assert.equal(unseenIn(text), 1, JSON.stringify(text));
  assert.equal(unseenIn('\u2764\ufe0f and 1\ufe0f\u20e3 and \u{1f44d}\u{1f3fd}'), 0, 'signs that choose how a picture looks');
  assert.equal(marked('a\u202eb'), 'a[U+202E]b');
  assert.deepEqual(pieces('plain, \u2014 \u201cquoted\u201d\n\u00a0end'), ['plain, \u2014 \u201cquoted\u201d\n\u00a0end']);
  assert.deepEqual(['\u200b', '\u00ad', '\u061c', '\u2028', '\0', '\x1b', '\ufeff', '\u{e0041}', '\u3164', '\ufe0f'].map(unseenIn), Array.from({ length: 10 }, () => 1));
});
