/** `{a hole}` takes a value. Where a sentence reads otherwise for one, it is `{ one, many }` and its number is `n`. */
export const common = {
  name: 'Front Desk',
  more: 'More', talk: 'Talk', answers: 'Answers', yourAnswers: 'Your answers', coordinator: 'Coordinator', question: 'Question', yourKeys: 'Your keys',
  close: 'Close', cancel: 'Cancel', copy: 'Copy', copied: 'Copied', remove: 'Remove', send: 'Send', look: 'Look', stop: 'Stop', change: 'Change', openIt: 'Open it', goOn: 'Go on', back: 'Back',
  readOn: 'Read on', addFile: 'Add a file', writeAnything: 'Write anything', leaveIt: 'Leave it',
  copyForAgent: 'Copy for an agent',
  copiedForAgent: 'Copied. Paste it to an agent, and it finds this.', copiedForArea: 'Copied. Paste it to an agent of {area}.',
  waits: { one: '1 question waits', many: '{n} questions wait' },
  nothingWaits: 'Nothing waits for you',
  cannotTellWaits: 'This page cannot tell whether something waits.',
  waitsForYou: 'A question waits for you.',
  oddOnes: { one: 'One more cannot be shown here', many: '{n} more cannot be shown here' },
  neededBy: 'needed by {time}', wasNeededBy: 'was needed by {time}',
  steps: '{n} of {of}',
  notConfirmed: 'Not confirmed. Nothing happened.', notSent: 'This could not be sent now. Nothing happened.',
  cannotTell: 'Nobody answered, so this page cannot tell whether it arrived.',
};

export const when = {
  yesterday: 'yesterday', thisDay: 'today', yesterdayAt: 'yesterday, {time}', today: 'today, {time}', tomorrow: 'tomorrow, {time}', dayAt: '{day}, {time}',
  todayStamp: 'Today', yesterdayStamp: 'Yesterday', atComputer: 'you sit at the computer',
};

export const finger = {
  itIsYou: 'Confirm that it is you', signing: 'Sign', makeKey: 'Make a key?',
  starts: 'After this you can answer here for two hours.',
  present: 'It has been two hours. Confirm that it is you.',
  final: 'This answer needs you, because it cannot be undone.',
  refuse: 'You refuse this text. Nothing goes out.',
  consent: 'You sign the text, the recipients, the way and the files that go out with it.',
  letIn: 'You let this key in.',
  endKey: 'You remove a key.',
  enter: 'Come in to Front Desk.',
  keyFor: 'A key for {address}',
  secondKept: 'Choose where the new key is kept.',
  vouch: 'Your present key vouches for the new one.',
};
