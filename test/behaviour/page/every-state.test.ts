import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device, Drawn, Page } from '../../../sim/page.ts';
import type { Who } from '../../../sim/worlds/hanna-page.ts';
import { STATES } from '../../../sim/worlds/hanna-states.ts';
import { next } from '../../../src/page/state/page.js';

/** Every state on a phone and on a computer, for everybody who sees it. */
const ALL: { at: string; page: Page }[] = Object.entries(STATES).flatMap(([name, { who, computerOnly, reach }]) =>
  who.flatMap((one: Who) => (computerOnly ? ['computer'] as const : ['phone', 'computer'] as const).map((device: Device) => ({ at: `#${name} for ${one} on a ${device}`, page: reach({ who: one, device }) }))));

test('every button of every state does something', () => {
  const dead: string[] = [];
  for (const { at, page } of ALL) {
    const buttons = page.buttons();
    assert.ok(buttons.length > 0 || page.state.finger, `${at} has no button`);
    for (const { tag, act, value, off, href } of buttons) {
      if (off === true || (tag === 'a' && href)) continue;
      const now = { ...page.state, shownAt: -Infinity, pickedAt: -Infinity, endAt: -Infinity };
      const { state, wants } = next(now, { what: 'press', at: now.at, act, value } as never) as any;
      const same = Object.keys(state).every((key) => state[key] === now[key]);
      if (same && !wants.length) dead.push(`${at}: ${act} ${value}`);
    }
  }
  /** These two are drawn, and what they ask for is not sent yet. */
  const [later, rest] = [dead.filter((one) => / (pause|resume)-all null$/.test(one)), dead.filter((one) => !/ (pause|resume)-all null$/.test(one))];
  assert.deepEqual(rest, []);
  assert.ok(later.length > 0, 'they do something now, so nothing here may let them through');
});

test('every button has a name, every field one too, and no sentence misses its value', () => {
  const textOf = (one: Drawn | string): string => typeof one === 'string' ? one : one.tag === 'icon' ? '' : one.children.map(textOf).join('');
  for (const { at, page } of ALL) {
    for (const one of page.all()) {
      if (one.tag === 'button' || one.tag === 'a') assert.ok(one.label || textOf(one).trim(), `${at}: ${one.act}`);
      if (one.field !== undefined) assert.ok(one.label, `${at}: ${one.field}`);
    }
    for (const line of page.everything()) assert.doesNotMatch(line, /\{\w+\}|undefined|null|NaN|\[object/, at);
  }
});

test('on a phone what lies under a question, and on every device what lies under a window, is out of reach', () => {
  for (const { at, page } of ALL) {
    const parts = page.drawn().children.filter((one): one is Drawn => typeof one !== 'string');
    if (page.state.finger) assert.deepEqual(page.buttons(), [], at);
    if (page.state.viewer) assert.deepEqual(page.buttons().map(({ act }) => act), ['close-viewer'], at);
    if (page.state.device === 'phone' && page.state.open) assert.equal(parts[0]?.inert, true, at);
  }
});
