import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device, Page } from '../../../sim/page.ts';
import type { Given } from '../../../sim/things/given.ts';
import { ASKS, clock, key, NOW, ROW, type Name } from '../../../sim/worlds/hanna-asks.ts';
import { go, open } from '../../../sim/worlds/hanna-page.ts';
import { DIGITS, reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const golden = (page: Page, words: string) => page.button(words).look.split(' ').includes('go');
const did = (page: Page) => page.desk.sent.map(({ do: what }) => what);
const at = (name: Name, device: Device = 'computer') => go(open({ who: 'hanna', device }), ROW[name]);
const comparing = () => { const page = reach('keys-compare'); page.write('digits', DIGITS); page.press('Go on'); return page; };
const wrong = (page: Page, digits = '1'.repeat(20)) => { page.write('digits', digits); page.press('Go on'); page.event({ what: 'digits', key: null }); };

test('a marked letter is gone when the question changed, ended, or nobody could take the answer meanwhile', () => {
  const HOW: [string, (page: Page) => void, (page: Page) => void][] = [
    ['changed', (page) => { page.desk.changes(ROW.returns, (shown) => { shown.text = 'Another one?'; }); page.give(); }, () => {}],
    ['ended', (page) => { page.desk.ends(ROW.returns, { why: 'gone' }); page.give(); }, () => {}],
    ['no network', (page) => page.network(false), (page) => page.network(true)],
    ['a silent desk', (page) => page.silence(), (page) => page.speaks()],
  ];
  for (const [what, off, on] of HOW) {
    const page = at('returns');
    page.key('b');
    assert.equal(page.state.mark?.n, 2);
    off(page);
    assert.equal(page.state.mark, null, what);
    page.after(3600_000);
    on(page);
    page.key('Enter');
    assert.deepEqual([did(page), page.state.finger], [[], null], what);
  }
});

test('Enter that comes at once behind the letter of a new question or behind an answer sends nothing', () => {
  const page = at('returns');
  page.event({ what: 'press', act: 'open', value: ROW.recipes });
  page.event({ what: 'key', key: 'a' });
  page.event({ what: 'key', key: 'Enter' });
  assert.deepEqual(did(page), []);
  page.key('Enter');
  assert.deepEqual(did(page), ['answer'], 'the letter is still marked, and now it counts');
  /** 600 ms are enough behind a question that appeared, and too few behind an answer. */
  const next = at('returns');
  next.press('30 days');
  const sent = next.desk.sent.length;
  next.after(600);
  next.event({ what: 'press', act: 'open', value: ROW.recipes });
  next.after(50);
  next.event({ what: 'press', act: 'pick', value: 1 });
  assert.equal(next.desk.sent.length, sent);
  const answered = go(open({ who: 'hanna', device: 'computer' }, (given) => { given.waits = [ASKS.returns(), ASKS.recipes()]; given.areas = []; }), ROW.returns);
  answered.press('30 days');
  answered.after(600);
  answered.event({ what: 'press', act: 'pick', value: 1 });
  assert.equal(answered.desk.sent.length, 1, 'a second touch, meant for the answer before');
  answered.after(150);
  answered.event({ what: 'press', act: 'pick', value: 1 });
  assert.equal(answered.desk.sent.length, 2);
});

test('while the finger is asked for nothing else can be pressed or typed, and no second window opens', () => {
  for (const device of EACH) {
    const page = reach('irreversible-finger', device);
    const { finger, open: stands, drafts, mark } = page.state;
    const asks = () => page.wanted.filter(({ want }) => want === 'finger').length;
    const before = asks();
    page.after(5000);
    for (const [act, value] of [['pick', 2], ['close', null], ['go', 'more'], ['list', null], ['put-off', 'hour']]) page.event({ what: 'press', act, value });
    for (const typed of ['b', 'Enter', 'Escape', 'ArrowRight']) page.event({ what: 'key', key: typed });
    page.event({ what: 'key', key: 'Enter', field: ROW.money });
    page.event({ what: 'key-made', key: 'another key' });
    assert.deepEqual([page.state.finger, page.state.open.id, page.state.drafts, page.state.mark, page.state.place, asks(), did(page)], [finger, stands.id, drafts, mark, 'home', before, []]);
  }
});

test('a finger that was asked for the old text signs nothing once the page has said that it changed or ended', () => {
  for (const end of [(page: Page) => page.desk.changes(ROW.mail, (shown) => { shown.agree!.text += '\n\nAnd one line more.'; }), (page: Page) => page.desk.ends(ROW.mail, { why: 'gone' })]) {
    const page = reach('consent-signing');
    end(page);
    page.give();
    page.finger();
    assert.deepEqual([did(page), page.state.toast?.name], [[], 'notSent']);
  }
});

test('another wording has to be read again before it is signed, also when it is as long as the old one', () => {
  const page = go(open({ who: 'hanna', device: 'phone' }), ROW.mail);
  page.press('read-on');
  assert.ok(!page.has('read-on') && golden(page, 'sign'));
  page.desk.changes(ROW.mail, (shown) => { shown.agree!.text = shown.agree!.text.replace('15 January', '16 January'); });
  page.give();
  page.press('show-new');
  assert.ok(page.has('read-on') && !golden(page, 'sign'));
});

test('under the same print stands what the person saw, whatever comes with it, and what is new comes with a new print', () => {
  const page = at('returns');
  page.desk.waiting(ROW.returns).shown.options.reverse();
  page.desk.waiting(ROW.returns).now.later = { person: 'Omar Lind', until: clock('18:00') };
  page.give();
  assert.deepEqual(page.state.open.item.shown.options.map(({ choice }: { choice: string }) => choice), ['30 days', '14 days', '60 days']);
  assert.equal(page.state.open.item.now.later.person, 'Omar Lind');
  page.press('30 days');
  assert.equal(page.desk.sent.at(-1)?.pick, 1);
});

test('for half a second after a question ended no touch in it counts, so no draft is wiped by a button that has just come', () => {
  const page = at('returns', 'phone');
  page.answer('Words that took ten minutes');
  page.after(3000);
  page.desk.ends(ROW.returns, { why: 'gone' });
  page.give();
  page.event({ what: 'press', act: 'close-ended', value: null });
  assert.equal(page.state.drafts[ROW.returns], 'Words that took ten minutes');
  page.after(500);
  page.event({ what: 'press', act: 'close-ended', value: null });
  assert.equal(page.state.drafts[ROW.returns], undefined);
});

test('each half second counts from when somebody can see what came, and what stood there before a drawing waited counts as before', () => {
  const closes = (page: Page) => { page.event({ what: 'press', act: 'close-ended', value: null }); return page.state.drafts[ROW.returns] === undefined; };
  const picks = (page: Page) => { page.event({ what: 'press', act: 'pick', value: 1 }); return did(page).length > 0; };
  const ended = () => { const page = at('returns', 'phone'); page.answer('Words that took ten minutes'); page.after(3000); page.desk.ends(ROW.returns, { why: 'gone' }); page.give(); return page; };
  for (const [came, does] of [[ended, closes], [() => at('returns', 'phone'), picks]] as const) for (const [waited, isNew] of [[2000, true], [1000, false]] as const) {
    const page = came();
    page.after(2000);
    page.event({ what: 'drawn', waited });
    assert.equal(does(page), !isNew, `${does.name} ${waited}`);
    if (isNew) { page.after(700); assert.equal(does(page), true, does.name); }
  }
});
test('a key ends only after the page has asked for that one, and digits let in only the key that they were compared with', () => {
  const page = reach('keys');
  page.event({ what: 'press', act: 'remove-key', value: page.desk.given.keys[1]!.id });
  assert.equal(page.state.finger, null);
  const swapped = comparing();
  swapped.desk.given.keys = swapped.desk.given.keys.filter(({ waits }) => waits !== true);
  swapped.desk.given.keys.push(key('computer', null, { id: 'a stranger', waits: true }));
  swapped.give();
  swapped.event({ what: 'digits', key: 'new' });
  assert.deepEqual([swapped.state.finger, did(swapped)], [null, []]);
  /** The same while the finger is asked for. */
  const later = comparing();
  later.event({ what: 'digits', key: 'new' });
  assert.equal(later.state.finger?.why, 'letIn');
  later.desk.given.keys = later.desk.given.keys.filter(({ waits }) => waits !== true);
  later.desk.given.keys.push(key('computer', null, { id: 'a stranger', waits: true }));
  later.give();
  later.finger();
  assert.deepEqual(did(later), []);
});

test('five wrong tries are five for the key, not for a visit, and the desk counts them too', () => {
  const page = reach('keys-compare');
  for (let n = 0; n < 4; n += 1) { wrong(page); page.press('Your keys'); page.press('Type its digits'); }
  assert.ok(page.says('You can try 1 more time.'), JSON.stringify(page.lines()));
  assert.deepEqual(did(page), []);
  wrong(page);
  assert.ok(page.says('This device cannot let that key in any more.'));
  page.press('Your keys');
  page.press('Type its digits');
  assert.ok(page.says('This device cannot let that key in any more.'));
  /** Three went wrong before the page was opened anew. */
  const other = reach('keys-compare');
  other.desk.given.keys.at(-1)!.tries = 2;
  other.give();
  wrong(other);
  assert.ok(other.says('You can try 1 more time.'));
  wrong(other);
  assert.ok(other.says('This device cannot let that key in any more.'));
  const next = reach('keys-compare');
  for (let n = 0; n < 4; n += 1) wrong(next);
  next.desk.given.keys.pop();
  next.desk.given.keys.push(key('computer', null, { id: 'another', waits: true }));
  next.give();
  assert.ok(!next.says('You can try'), 'another key has its own five');
});

test('an answer that a desk of tomorrow holds up for a reason of its own says that nobody has read it, and blames no computer', () => {
  const page = reach('irreversible-no-lead');
  page.desk.answer(ROW.money).held = { why: 'a-word-of-tomorrow', on: 'Attic', since: NOW };
  page.give();
  assert.ok(page.says('Nobody has read your answer yet.') && page.has('Take back'));
  assert.ok(!page.says('silent') && !page.says('no open thread'));
});

test('a doubt that has ended is not said before the next answer', () => {
  const doubted = (until: string | null) => go(open({ who: 'hanna', device: 'phone' }, (given: Given) => { given.waits.push(ASKS.money()); given.doubt = { why: 'page-differs', on: 'Attic', since: clock('10:38'), until }; }), ROW.money);
  const lines = (page: Page) => page.lines().filter((line) => line.includes('this page differed'));
  assert.ok(lines(doubted(null)).length > 0);
  assert.deepEqual(lines(doubted(clock('10:41'))), []);
});

test('a clock that goes back holds nothing up: the session and the half second last as long as they had, and what the page counts on goes back too', () => {
  const page = at('returns', 'phone');
  const [now, back] = [page.state.at, 3_600_000];
  const before = page.state;
  page.event({ what: 'tick', at: now - back });
  assert.equal(page.state.at, now - back);
  for (const name of ['heard', 'shownAt', 'session'] as const) assert.equal(page.state[name], before[name] === null ? null : before[name] - back, name);
  assert.equal(page.state.at - page.state.ahead, now - before.ahead, 'the hour of the desk');
  page.event({ what: 'press', act: 'pick', value: 1, at: now - back + 100 });
  assert.deepEqual(did(page), [], 'within the half second');
  page.event({ what: 'press', act: 'pick', value: 1, at: now - back + 2000 });
  assert.equal(did(page).length, 1, 'after it');
});

test('a text to sign that names nobody has no buttons for anybody, and an agent can be told', () => {
  for (const who of ['hanna', 'omar'] as const) {
    const page = go(open({ who, device: 'phone' }, (given) => { given.waits = [{ ...ASKS.pay(), for: null }]; given.areas = []; }), ROW.pay);
    assert.ok(page.says('This text names nobody who may sign it, so nobody can. The lead of Returns portal has to put a name in.'));
    assert.ok(page.has('Copy for an agent'));
    for (const act of ['sign', 'pick', 'send', 'read-on']) { assert.ok(!page.buttons().some((one) => one.act === act), act); page.event({ what: 'press', act, value: 1 }); }
    page.event({ what: 'write', field: ROW.pay, text: 'yes' });
    page.event({ what: 'press', act: 'send', value: ROW.pay });
    assert.deepEqual([page.state.finger, did(page)], [null, []]);
  }
});

test('whatever is missing in what the desk gives, the page stands, and the question is told as one that it cannot show', () => {
  const given = open({ who: 'hanna', device: 'phone' }).desk.given;
  const failed: string[] = [];
  const tries = (what: string, change: (given: any) => void) => { try { const page = open({ who: 'hanna', device: 'computer' }, change); for (const place of ['home', 'more', 'keys']) { page.event({ what: 'press', act: 'go', value: place }); page.everything(); } } catch (error) { failed.push(`${what}: ${(error as Error).message}`); } };
  for (const name of Object.keys(given)) for (const value of [undefined, null, 7]) tries(`given.${name}=${value}`, (all) => { all[name] = value; });
  for (const list of ['areas', 'keys', 'log', 'news', 'faults', 'removed', 'ended'] as const) for (const value of [null, 7, {}]) tries(`${list}[0]=${value}`, (all) => { all[list] = [value]; });
  assert.deepEqual(failed, []);
  const odd: string[] = [];
  for (const name of Object.keys(ASKS) as Name[]) {
    const fields = [...Object.keys(ASKS[name]()).map((one) => [one]), ...Object.keys(ASKS[name]().shown).map((one) => ['shown', one])];
    for (const path of fields) for (const value of [undefined, null, 7]) {
      try {
        const page = open({ who: 'hanna', device: 'computer' }, (all: any) => { const item: any = ASKS[name](); const holds = path.length > 1 ? item.shown : item; holds[path.at(-1)!] = value; all.waits = [item]; all.areas = []; });
        page.everything();
        /** It waits as a question, or it is counted by name. */
        if (page.state.given.waits.length + page.state.given.odd.length !== 1) odd.push(`${name}.${path.join('.')}=${value} is lost`);
      } catch (error) { odd.push(`${name}.${path.join('.')}=${value}: ${(error as Error).message}`); }
    }
  }
  assert.deepEqual(odd, []);
});

test('a button that leads outside says where, and no address that only looks like another passes for it', () => {
  const page = go(open({ who: 'hanna', device: 'phone' }, (given) => { given.waits.push(ASKS.merge()); for (const { item, shown } of given.waits) { if (item === ROW.merge) shown.links = ['https://evil.example/login']; if (item === ROW.texts) shown.steps[0]!.open = 'https://GitHub.com.evil.example/x'; } }), ROW.merge);
  assert.ok(page.says('evil.example/login') && page.says('github.com/hannawilk/returns-portal/pull/31'));
  page.press('close');
  go(page, ROW.texts);
  assert.ok(page.says('github.com.evil.example/x'));
});

test('what the project does once a text is signed stands above the button that signs', () => {
  for (const device of EACH) {
    const page = go(open({ who: 'hanna', device }, (given) => { const item = ASKS.mail(); item.shown.does = 'The comparison of the carriers begins.'; given.waits = [item]; given.areas = []; }), ROW.mail);
    const lines = page.lines();
    const does = lines.findIndex((line) => line.includes('The comparison of the carriers begins.'));
    assert.ok(does >= 0 && does < lines.findIndex((line) => line.startsWith('Sign')), JSON.stringify(lines.slice(-8)));
    assert.ok(!reach('consent', device).says('The comparison of the carriers begins.'));
  }
});

test('a text that comes back marks the file that is gone, and the empty lines', () => {
  const again = (change: (shown: ReturnType<typeof ASKS.mail>['shown']) => void) => {
    const page = go(open({ who: 'hanna', device: 'phone' }), ROW.mail);
    page.press('close');
    page.desk.changes(ROW.mail, change);
    page.give();
    return go(page, ROW.mail);
  };
  const gone = again(({ files }) => { files.splice(1, 1); });
  assert.ok(gone.says('Depots.pdf') && gone.says('It was here when you saw the text, and is no longer.'));
  assert.ok(gone.all().some(({ look, children }) => look === 'rep' && children[0] === 'Depots.pdf'));
  const blank = again((shown) => { shown.agree!.text = shown.agree!.text.replace('\n\n', '\n\n\n\n'); });
  assert.ok(blank.says('only the empty lines between the paragraphs differ'));
  assert.ok(!again(() => {}).says('no longer'));
});

test('#consent-for-nobody: whoever has to act is named', () => {
  for (const device of EACH) assert.ok(reach('consent-for-nobody', device).says('The lead of Carrier rates has to put a name in.'));
});
