import assert from 'node:assert/strict';
import test from 'node:test';
import type { Page } from '../../../sim/page.ts';
import { fieldOf } from '../../../sim/worlds/computers-states.ts';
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
});
test('#computers-settings-on-the-way, #computers-settings-not-come, #computers-settings-old-queue: the form says how the list is coming', () => {
  says(reach('computers-settings-on-the-way'), 'Asking for the settings…');
  const page = reach('computers-settings-not-come');
  says(page, 'The settings did not come.', 'Try again');
  page.machines!.room.noList = false;
  page.press('Try again');
  says(page, 'Money for a day');
  says(reach('computers-settings-old-queue'), 'Engine Room on the computer that keeps the queue is older than 0.18.0, so nothing can be set from this page.');
});
test('#computers-rent-mends: the reason leads to the settings that it names, in their order, each with what it takes, and nothing is filled in', () => {
  const page = reach('computers-rent-mends');
  const lines = page.lines();
  assert.ok(lines.indexOf('Money for a month') < lines.indexOf('Computers at most') && lines.indexOf('Computers at most') < lines.indexOf('Money for a day'));
  says(page, 'It takes at least $65.50.', 'It takes at least 3.');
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
  assert.deepEqual(sent(page), [[{ id: 'rent.day', kind: 'rented', name: null, value: 6, was: 8 }]]);
});
test('"Areas" and each "Settings" close the form that was open before', () => {
  const page = reach('computers-rent-form');
  opens(page, 'Studio');
  saysNot(page, 'Money for a day');
  says(page, 'Share of cores while you work there');
});
test('#computers-rent-set, #computers-rent-too-old: what is set is said, and an Engine Room that is too old says why it cannot', () => {
  says(reach('computers-rent-set'), 'Set.', 'At most 3 computers.', 'Set on the page, 10:42.');
  says(reach('computers-rent-too-old'), 'Engine Room on the computer that keeps the queue is older than 0.18.0, so nothing can be set from this page.');
});
test('"Try again" holds against what the page shows at that touch', () => {
  const page = reach('computers-rent-half');
  page.machines!.room.settings!.find((one) => one.id === 'rent.day')!.value = 9;
  page.event({ what: 'woke' });
  says(page, 'It stands at $9 now.');
  delete page.machines!.room.refusesSet['rent.day'];
  page.press('Try again');
  page.after(800);
  assert.deepEqual(sent(page).at(-1), [{ id: 'rent.day', kind: 'rented', name: null, value: 6, was: 9 }]);
});
test('a money order that met silence ends with that nobody can tell', () => {
  const page = reach('computers-rent-form');
  page.write(fieldOf('rent.day'), '6');
  Object.assign(page.machines!.room, { deaf: true, noList: true });
  page.press('Save');
  says(page, 'No answer came. Cannot tell whether it was set. What holds now stands above.');
  assert.equal(sent(page).length, 1);
});
