/** What a person reads of a setting of Engine Room. Its own name and sentence come from Engine Room; these are the words around them, and the names of the ones that this page knows. */
export const own = { 'rent.most': 'Computers at most', 'rent.day': 'Money for a day', 'rent.month': 'Money for a month' };
export const form = {
  change: 'Change', open: 'Settings', areas: 'Areas', more: 'More settings', less: 'Fewer settings', save: 'Save', close: 'Close',
  asking: 'Asking for the settings…', failed: 'The settings did not come.', again: 'Try again', none: 'Engine Room has nothing to set here.',
  hidden: { one: 'And 1 more that this page may not show.', many: 'And {n} more that this page may not show.' },
  fewer: 'One step less', bigger: 'One step more', on: 'On', off: 'Off', unsaid: 'Nothing is set', back: 'Back to {value}', atLeast: 'For one to come it takes at least {value}.', ends: 'Saving it ends “until {time}”: the new value stays.', seen: 'All right',
  stands: 'It stands at {value} now.', until: 'Until {time}, then {value}.', untilOnly: 'Until {time}.',
};
/** Who set it last. */
export const last = {
  page: 'Set on the page, {time}.', person: 'Set on {computer}, {time}.', hand: 'Set by hand, {time}.', program: 'Set by a program, {time}.', file: 'Set in a file, {time}.',
};
/** Why one cannot be changed, where Engine Room gives no sentence. */
export const fixed = {
  'card-says-no': 'The card of its area does not allow it.', 'may-not-steer': 'This page may look and may not change it.', 'no-effect-now': 'A change would have no effect now.', other: 'It cannot be changed here.',
};
export const wrong = {
  empty: 'Write a number.', form: 'Write a number such as 5.', formMoney: 'Write an amount such as 5 or 5.50.', places: 'Write a whole number.', placesMoney: 'Write at most two digits after the point.',
  placesMore: 'Write at most {n} digits after the point.', low: 'Write at least {min}.', high: 'Write at most {max}.',
};
/** What became of a change. */
export const came = {
  sending: 'Telling Engine Room…', set: 'Set.', done: 'Set: {names}.', rest: 'Not set: {names}.', nothing: 'Nothing was set.',
  stands: '{name} stands at {value} now.', cannotTell: 'Cannot tell whether it was set.', noAnswer: 'No answer came.',
};
/** Why Engine Room, or this page, did not set it. */
export const refusals = {
  'changed-meanwhile': 'Somebody changed it since you looked. What holds now stands here.',
  'out-of-bounds': 'Engine Room takes no such value here.', 'may-not-steer': 'Engine Room refused it: this page may look and may not change anything.', 'card-says-no': 'The card of the area does not allow it.',
  'no-effect-now': 'A change would have no effect now.', 'unknown-setting': 'Engine Room has no such setting any more.', 'not-kept': 'Engine Room could not keep it: its disk may be full.',
  'may-still-hold': 'It is not sure that Engine Room kept it.', 'too-old': 'Engine Room is too old somewhere between this page and the queue, so nothing can be set from here. All of its parts need the same version.',
  'connection-ended': 'Engine Room has ended the connection.', 'not-read': 'Nothing was sent: the settings did not come.', 'not-offered': 'Nothing was sent: what you asked for no longer fits what Engine Room offers.',
  other: 'Engine Room refused it: “{code}”.',
};
/** The second question, before more money can be spent. */
export const ask = {
  upTo: '{name}: up to {value}.', most: 'This month it may then cost at most {value}.', lasts: 'Then, at this rate, the money lasts until {time}.',
  to: '{name}: {value}.', asking: 'Asking what it may cost…', also: 'Also saved with it: {all}.', yesSave: 'Yes, save it',
  yesOne: 'Yes, up to {value}', yesMany: 'Yes, raise them',
};
