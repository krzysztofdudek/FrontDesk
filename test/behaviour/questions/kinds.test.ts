import assert from 'node:assert/strict';
import test from 'node:test';
import { consent, decision, file, steps } from '../../../sim/worlds/agents-ask.ts';
import { canBeTakenBack } from '../../../src/page/state/question.js';
import { isForNobody, isMine } from '../../../src/page/state/waits.js';
import { seerOf } from '../../../src/people/domain/may.ts';
import * as checker from '../../../src/people/domain/signed-checker.mjs';
import { mayAnswer } from '../../../src/people/offers.ts';
import { needsFinger, printOf } from '../../../src/questions/offers.ts';
import { agreesTo, printOf as printFrom, printText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';

type Shown = ReturnType<typeof consent>;
const asked = (shown: Shown, kind: string = shown.kind, whose: string | null = null) => ({ desk: 'attic', area: 'Home', item: '141', project: 'Returns portal', kind: kind as Shown['kind'], since: '2031-03-10T09:00:00.000Z', asks: null, for: whose, shown });
const hanna = seerOf({ name: 'Hanna Wilk', runsThePage: true, projects: [], areas: ['Home'] }, null);

test('a consent is the strictest kind at every place that asks for the kind, and so is one that nobody here knows', () => {
  /** What each place says of it: a finger is needed, it can be taken back, it is hers when it names nobody, and when it names her. */
  const says = (shown: Shown, kind?: string) => {
    const [open, hers] = [asked(shown, kind), asked(shown, kind, 'Hanna Wilk')];
    const page = { given: { you: { name: 'Hanna Wilk' } } };
    assert.deepEqual([isMine(page, { item: open }), isMine(page, { item: hers }), isForNobody({ item: open })], [mayAnswer(hanna, open), mayAnswer(hanna, hers), !mayAnswer(hanna, open)]);
    return [needsFinger(open), canBeTakenBack(open), mayAnswer(hanna, open), mayAnswer(hanna, hers)];
  };
  const [strict, light] = [[true, false, false, true], [false, true, true, true]];
  assert.deepEqual([says(consent()), says(decision()), says(steps())], [strict, light, light]);
  assert.deepEqual([says(decision(), 'riddle'), says(consent({ permanent: false })), says(decision({ permanent: true }))], [strict, strict, [true, false, true, true]]);
});

test('only a yes to a consent lets something go out, and its sum changes with the text, the place, the recipient and every file that goes', () => {
  const [goes, stays] = [file('Volumes.xlsx', { goes_out: true, sha256: 'a'.repeat(64) }), file('Last year.png', { sha256: 'b'.repeat(64) })];
  const whole = consent({ files: [goes, stays] });
  const sent = agreesTo(asked(whole), 1)!;
  assert.deepEqual([checker.agreedOf({ ...whole.agree, files: [goes.sha256] }).agreed, agreesTo(asked(whole), 2), agreesTo(asked(whole), null), agreesTo(asked(whole, 'riddle'), 1), agreesTo(asked(decision()), 1)], [sumOf(sent), null, null, null, null]);
  const { agree } = whole;
  for (const other of [{ agree: { ...agree!, text: 'Pay them all.' } }, { agree: { ...agree!, place: 'By letter' } }, { agree: { ...agree!, to: 'Tern Post' } }, { files: [stays] }, { files: [goes, { ...stays, goes_out: true }] }]) assert.notEqual(agreesTo(asked({ ...whole, ...other }), 1), sent);
  assert.equal(agreesTo(asked({ ...whole, files: [stays, goes] }), 1), sent);
});

test('the desk and the page work out one print, and the area stands in it', () => {
  const one = asked(consent());
  assert.equal(printOf(one), printFrom(sumOf(printText(one))));
  assert.notEqual(printOf(one), printOf({ ...one, area: 'Halden' }));
});
