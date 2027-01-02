import assert from 'node:assert/strict';
import test from 'node:test';
import type { Page } from '../../../sim/page.ts';
import { answers, fieldOf } from '../../../sim/worlds/computers-states.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const says = (page: Page, ...lines: string[]) => { for (const line of lines) assert.ok(page.lines().includes(line), `${line}\n--\n${page.lines().join('\n')}`); };
const saysNot = (page: Page, ...words: string[]) => { for (const one of words) assert.ok(!page.says(one), one); };
const sent = (page: Page) => page.machines!.asked.filter((one) => one.do === 'set').map((one) => (one as unknown as { changes: Record<string, unknown>[] }).changes);
const reads = (page: Page) => page.machines!.asked.filter((one) => one.do === 'settings').length;
const textOf = (page: Page, field: string) => JSON.stringify(page.drawn()).includes(`"field":${JSON.stringify(field)}`);
const opens = (page: Page, value: string) => page.pressNow(page.buttons().find((one) => one.act === 'settings-open' && one.value?.includes(value))!);

test('#computers-rent-form, #computers-rent-more: the daily ones stand first, the rest behind "More settings", and the switch has its own place', () => {
  const page = reach('computers-rent-form');
  says(page, 'Computers at most', 'Money for a day', 'Money for a month', 'More settings');
  saysNot(page, 'Keep an empty rented computer', 'Takes new jobs');
  says(reach('computers-rent-more'), 'Keep an empty rented computer', 'Fewer settings');
});
test('each setting has its sentence, who set it last, until when, and the way back to its default', () => {
  const page = reach('computers-rent-form');
  says(page, 'No more than so many are there at the same time.', 'Set on the page, yesterday, 18:04.', 'Until Friday, 18:00, then $40.', 'Back to 3');
});
test('"Back to" fills the form and "Save" sends it', () => {
  const page = reach('computers-rent-form');
  page.press('Back to 3');
  assert.deepEqual(sent(page), []);
  page.press('Save');
  assert.deepEqual(sent(page), [[{ id: 'rent.most', kind: 'rented', name: null, value: 3, was: 2 }]]);
});
test('#computers-settings-computer, #computers-settings-computer-more: "Settings" on a card opens those of its computers, under their names', () => {
  const page = reach('computers-settings-computer');
  says(page, 'Studio', 'Attic', 'Share of cores while you work there', '50%', 'Back to 70%');
  saysNot(page, 'Nobody is there after', 'Takes new jobs', 'Money for a day');
  says(reach('computers-settings-computer-more'), 'Nobody is there after');
  page.press('One step more');
  page.press('Save');
  assert.deepEqual(sent(page), [[{ id: 'gives.shared', kind: 'computer', name: 'Studio', value: 55, was: 50 }]]);
});
test('#computers-settings-fixed: one that may not be changed is shown with why, and without a control', () => {
  const page = reach('computers-settings-fixed');
  says(page, 'It counts only where cores are given by use.');
  assert.ok(!page.buttons().some((one) => one.act === 'setting-more' || one.act === 'setting-less'));
});
test('#computers-settings-areas: the areas stand at the end of the page and say why they are fixed', () => {
  const page = reach('computers-settings-areas');
  says(page, 'Osprey Ferries', 'Own work', 'May use rented computersOff', 'May use rented computersOn', 'The card of the area does not allow it, and only the card can change that.');
  assert.ok(!page.buttons().some((one) => one.act === 'setting-pick' || one.act === 'setting-save'));
});
test('#computers-settings-odd: a setting that the page never heard of is drawn by its kind, and an unknown kind only as text', () => {
  const page = reach('computers-settings-odd');
  says(page, 'Warm up before work', 'A setting that the page never heard of.', 'Where computers are rented', 'North', 'South');
  assert.ok(page.says('The sky above them'));
  assert.ok(!page.buttons().some((one) => one.act !== 'settings-open' && one.value?.includes('rent.sky')));
  assert.ok(page.lines().every((line) => line.length <= 220));
  page.press('South');
  page.press('Save');
  assert.deepEqual(sent(page), [[{ id: 'rent.region', kind: 'rented', name: null, value: 'south', was: 'north' }]]);
});
test('#computers-settings-hidden: what Engine Room hides is a count', () => {
  says(reach('computers-settings-hidden'), 'And 2 more that this page may not show.');
  const page = reach('computers-settings-hidden');
  page.press('Areas');
  saysNot(page, 'may not show');
});
test('#computers-settings-on-the-way, #computers-settings-not-come, #computers-settings-old-queue: the form says how the list is coming', () => {
  says(reach('computers-settings-on-the-way'), 'Asking for the settings…');
  const page = reach('computers-settings-not-come');
  says(page, 'The settings did not come.', 'Try again');
  page.machines!.room.noList = false;
  page.press('Try again');
  says(page, 'Money for a day');
  says(reach('computers-settings-old-queue'), 'Engine Room is too old somewhere between this page and the queue, so nothing can be set from here. All of its parts need the same version.');
});
test('#computers-rent-mends: the reason leads to the settings that it names, in their order, each with what it takes, and nothing is filled in', () => {
  const page = reach('computers-rent-mends');
  const lines = page.lines();
  assert.ok(lines.indexOf('Money for a month') < lines.indexOf('Computers at most') && lines.indexOf('Computers at most') < lines.indexOf('Money for a day'));
  says(page, 'For one to come it takes at least $65.50.', 'For one to come it takes at least 3.');
  assert.deepEqual(page.wanted.filter((one) => one.want === 'focus').at(-1), { want: 'focus', field: fieldOf('rent.month') });
  page.press('Save');
  assert.deepEqual(sent(page), []);
});
test('the list is asked for when a form opens and when the page comes back into sight, and not every minute', () => {
  const page = reach('computers-rent-limits');
  assert.equal(reads(page), 0);
  page.press('Change');
  assert.equal(reads(page), 1);
  page.after(60_000);
  page.watches();
  assert.equal(reads(page), 1);
  page.event({ what: 'woke' });
  assert.equal(reads(page), 2);
});
test('what the person has typed is not lost by a new list, and what stands now is said beside it', () => {
  const page = reach('computers-rent-form');
  const field = fieldOf('rent.day');
  page.write(field, '6');
  page.machines!.room.settings!.find((one) => one.id === 'rent.day')!.value = 9;
  page.event({ what: 'woke' });
  assert.ok(textOf(page, field));
  says(page, '6', 'It stands at $9 now.');
  page.press('Save');
  assert.deepEqual(sent(page), [[{ id: 'rent.day', kind: 'rented', name: null, value: 6, was: 8, until: null, then: null }]]);
});
test('"Areas" and each "Settings" close the form that was open before', () => {
  const page = reach('computers-rent-form');
  opens(page, 'Studio');
  saysNot(page, 'Money for a day');
  says(page, 'Share of cores while you work there');
});
test('#computers-rent-set, #computers-rent-too-old: what is set is said, and an Engine Room that is too old says why it cannot', () => {
  says(reach('computers-rent-set'), 'Set.', 'At most 3 computers.', 'Set on the page, 10:42.');
  says(reach('computers-rent-too-old'), 'Engine Room is too old somewhere between this page and the queue, so nothing can be set from here. All of its parts need the same version.');
});
test('"Try again" holds against what the page shows at that touch', () => {
  const page = reach('computers-rent-half');
  page.machines!.room.settings!.find((one) => one.id === 'rent.day')!.value = 9;
  page.event({ what: 'woke' });
  says(page, 'It stands at $9 now.');
  delete page.machines!.room.refusesSet['rent.day'];
  page.press('Try again');
  page.after(800);
  assert.deepEqual(sent(page).at(-1), [{ id: 'rent.day', kind: 'rented', name: null, value: 6, was: 9, until: null, then: null }]);
});
test('a money order that met silence ends with that nobody can tell', () => {
  const page = reach('computers-rent-form');
  page.write(fieldOf('rent.day'), '6');
  Object.assign(page.machines!.room, { deaf: true, noList: true });
  page.press('Save');
  says(page, 'Cannot tell whether it was set.');
  assert.equal(page.lines().filter((line) => line === 'Try again').length, 1);
  Object.assign(page.machines!.room, { deaf: false, noList: false });
  page.press('Try again');
  says(page, 'No answer came. Money for a day stands at $8 now.');
  assert.equal(sent(page).length, 1);
});
const type = (page: Page, id: string, text: string) => page.write(fieldOf(id), text);
const yesOff = (page: Page) => page.buttons().find((one) => one.act === 'setting-yes')!.off === true;
const holds = (page: Page, id: string) => page.machines!.room.settings!.find((one) => one.id === id)!;
test('#computers-rent-ends: a sum above what would hold after the end that saving drops asks first, and says that the end goes', () => {
  const page = reach('computers-rent-form');
  saysNot(page, 'Saving it ends');
  type(page, 'rent.month', '50');
  says(page, 'Saving it ends “until Friday, 18:00”: the new value stays.');
  page.press('Save');
  says(page, 'Renting may then cost up to $50 a month.', 'Saving it ends “until Friday, 18:00”: the new value stays.', 'Yes, up to $50 a month');
  assert.deepEqual(sent(page), []);
  says(reach('computers-rent-ends'), 'Yes, up to $50 a month');
});
const tried = (page: Page) => page.machines!.asked.filter((one) => one.do === 'try').map((one) => (one as unknown as { changes: Record<string, unknown>[] }).changes);
test('#computers-rent-ask-two: two raises at once are tried as one change with the rest of the order, and the sums stand once', () => {
  const page = reach('computers-rent-ask-two');
  says(page, 'Renting may then cost up to $12 a day.', 'Renting may then cost up to $100 a month.', 'This month it may then cost at most $88.40.', 'Then, at this rate, the money lasts until 16:30.', 'Yes, up to $12 a day and $100 a month', 'Also saved with it: Computers at most, 3.');
  assert.equal(page.lines().filter((line) => line.startsWith('This month it may')).length, 1);
  assert.deepEqual(tried(page).map((changes) => changes.map(({ id }) => id)), [['rent.most', 'rent.day', 'rent.month']]);
});
test('two raises against a queue that cannot try them at once are not tried, and no sum stands there', () => {
  const page = reach('computers-rent-form');
  page.machines!.room.settingsHiddenOf = null;
  page.press('Close');
  page.press('Change');
  page.write(fieldOf('rent.day'), '12');
  page.write(fieldOf('rent.month'), '100');
  page.press('Save');
  says(page, 'Yes, up to $12 a day and $100 a month');
  saysNot(page, 'at most $', 'Asking what it may cost');
  assert.deepEqual(tried(page), []);
});
test('without a count for each kind the hidden ones stand with the areas alone', () => {
  const page = reach('computers-settings-hidden');
  page.machines!.room.settingsHiddenOf = null;
  page.press('Close');
  page.press('Change');
  saysNot(page, 'may not show');
  page.press('Areas');
  says(page, 'And 2 more that this page may not show.');
});
test('#computers-rent-ask-asking: the yes rests while the sums are asked for, and five seconds at the most', () => {
  const page = reach('computers-rent-ask-asking');
  says(page, 'Asking what it may cost…');
  assert.ok(yesOff(page));
  page.after(4000);
  assert.ok(yesOff(page));
  page.after(1000);
  saysNot(page, 'Asking what it may cost');
  page.press('Yes, up to $12 a day');
  assert.equal(sent(page).length, 1);
});
test('a yes that moved on the glass waits half a second anew', () => {
  const page = reach('computers-rent-ask-day');
  page.event({ what: 'moved' });
  page.pressNow('Yes, up to $12.50 a day');
  assert.deepEqual(sent(page), []);
  page.after(600);
  page.pressNow('Yes, up to $12.50 a day');
  assert.equal(sent(page).length, 1);
});
test('#computers-rent-question-gone: a new list that changes what is asked about takes the question away and says what stands', () => {
  const page = reach('computers-rent-question-gone');
  says(page, 'It stands at $20 now.', 'Save');
  assert.ok(!page.buttons().some((one) => one.act === 'setting-yes'));
  for (const change of [{ used: 5 }, { then: 30 }, { can: false }]) {
    const other = reach('computers-rent-ask-month');
    Object.assign(holds(other, 'rent.month'), change);
    other.event({ what: 'woke' });
    assert.ok(!other.buttons().some((one) => one.act === 'setting-yes'), JSON.stringify(change));
  }
});
test('#computers-rent-closed-on-its-way: "Close" stops nothing, and the card says that the order goes', () => {
  const page = reach('computers-rent-closed-on-its-way');
  says(page, 'Telling Engine Room…', 'Change');
  saysNot(page, 'Not now');
  says(reach('computers-rent-under-way'), 'Close');
});
test('#computers-rent-result-on-card: what became of an order stands on the card of its group until it is seen, and in no other form', () => {
  const words = 'Not set: Computers at most.';
  const page = reach('computers-rent-result-on-card');
  assert.ok(page.says('Engine Room could not keep it'));
  opens(page, 'Studio');
  says(page, 'Share of cores while you work there');
  assert.equal(page.lines().filter((line) => line.includes('Engine Room could not keep it')).length, 1, words);
  page.press('All right');
  saysNot(page, 'could not keep it');
  const form = reach('computers-rent-result-on-card');
  form.press('Change');
  assert.ok(form.says('could not keep it'));
  form.press('Close');
  saysNot(form, 'could not keep it');
});
test('a result that comes while the form of another group is open stays with its own', () => {
  const page = reach('computers-rent-form');
  page.machines!.slow = true;
  page.press('One fewer');
  page.press('Save');
  opens(page, 'Studio');
  answers(page);
  assert.equal(page.lines().filter((line) => line === 'Set.').length, 1);
  const lines = page.lines();
  assert.ok(lines.indexOf('Set.') > lines.indexOf('Rented computers'));
});
test('what is lost is not named under "Not set"', () => {
  const page = reach('computers-rent-form');
  page.machines!.room.refusesSet['rent.day'] = 'lost';
  page.press('One fewer');
  type(page, 'rent.day', '6');
  type(page, 'rent.month', '30');
  page.press('Save');
  page.press('Yes, up to $30 a month');
  says(page, 'Set: Computers at most. Not set: Money for a month. No answer came. Money for a day stands at $6 now.');
});
test('what is typed while an order is on its way stays, and after "changed since" the new value stands beside it', () => {
  const page = reach('computers-rent-form');
  page.machines!.slow = true;
  type(page, 'rent.day', '6');
  page.press('Save');
  type(page, 'rent.day', '4');
  holds(page, 'rent.day').value = 9;
  answers(page);
  says(page, 'It stands at $9 now.', 'Somebody changed it since you looked. What holds now stands here.');
});
test('a switch and a choice that spend ask too', () => {
  const page = reach('computers-rent-more');
  holds(page, 'rent.stays').spends = true;
  page.event({ what: 'woke' });
  page.after(800);
  page.pressNow(page.buttons().find((one) => one.act === 'setting-pick' && one.value?.includes('rent.stays'))!);
  page.press('Save');
  says(page, 'Keep an empty rented computer: On.', 'Yes, save it');
});
test('a value with parts of a cent that nobody typed is not sent', () => {
  const page = reach('computers-rent-limits');
  holds(page, 'rent.day').value = 8.005;
  page.press('Change');
  page.press('One fewer');
  page.press('Save');
  assert.deepEqual(sent(page)[0]!.map((one) => one['id']), ['rent.most']);
});
test('"Try again" stands only where a second try can help', () => {
  for (const name of ['not-steering', 'card-says-no', 'no-effect', 'unknown-setting', 'too-old', 'refused']) saysNot(reach(`computers-rent-${name}`), 'Try again');
  for (const name of ['not-kept', 'new-code', 'may-hold']) says(reach(`computers-rent-${name}`), 'Try again');
});
test('where an end holds a lower value asks too, for saving drops every end under it', () => {
  const page = reach('computers-rent-form');
  type(page, 'rent.month', '50');
  page.press('Save');
  assert.deepEqual(sent(page), []);
  says(page, 'Renting may then cost up to $50 a month.', 'Saving it ends “until Friday, 18:00”: the new value stays.');
  page.press('Yes, up to $50 a month');
  assert.deepEqual(sent(page)[0]!.map((one) => [one['id'], one['value'], one['then']]), [['rent.month', 50, 40]]);
});
test('a list in which a setting no longer spends takes the question away', () => {
  const page = reach('computers-rent-ask-day');
  holds(page, 'rent.day').spends = false;
  page.event({ what: 'woke' });
  assert.ok(!page.buttons().some((one) => one.act === 'setting-yes'));
  says(page, 'Save');
});
test('what stands now is said anew when a later list says another value', () => {
  const page = reach('computers-rent-lost');
  says(page, 'No answer came. Computers at most stands at 3 now.');
  holds(page, 'rent.most').value = 1;
  page.event({ what: 'woke' });
  says(page, 'No answer came. Computers at most stands at 1 now.');
  saysNot(page, 'No answer came. Computers at most stands at 3 now.');
});
