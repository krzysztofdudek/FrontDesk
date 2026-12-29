/** What each kind of question wants, behind the name of its project. */
export const asks = { decision: 'asks', consent: 'asks for your consent', steps: 'needs something only you can do' };

export const question = {
  previous: 'Previous question', next: 'Next question', askedBy: 'Asked by “{title}”', askedBefore: 'Asked before as {number}',
  needed: 'Needed by {time}', wasNeeded: 'This was needed by {time}. It still waits, and your answer still counts.',
  cannotBeUndone: 'This cannot be undone.',
  details: 'Technical details',
  step: 'Step', open: 'Open', enlarge: 'Enlarge', toLookAt: 'To look at', links: 'Addresses to look at', outside: 'Opens outside this page',
  afterThat: 'After that', meanwhile: 'Meanwhile', without: 'Without an answer',
  answerOnceMore: 'If you have answered this already, please answer again.',
  putOff: 'Put off until {until}.', putOffBy: '{person} put this off until {until}. You can still answer.',
  waitsFor: 'This waits for {person}. You can read it, and only {person} can answer.',
  enterSends: 'Enter sends it', advised: 'Advised: {reason}', advisedLetter: 'Advised: {letter}', answers: 'Answers',
  writeAnswer: 'Write an answer', wentWrong: 'Something went wrong?', goesAsWritten: 'Goes out as you wrote it. The agent reads your words.', goesWithoutDone: 'Goes out without “Done”. The agent reads your words.', goesOutAs: 'Goes out as {letter}.', goesOutWithWords: 'Goes out as {letter}, with your words.',
  wordsHoldUp: 'Words hold this up. Nothing is done until the agent has read them, and it may ask you again.',
  aloneDecideNothing: 'Words alone decide nothing here. The agent reads them, and asks you again.',
  youAt: 'You, {time}', projectAt: '{project}, {time}',
  notNow: 'Not now', nothingMore: 'Nothing more to say', onComputer: 'On the computer', leaveAsItWas: 'Leave it as it was',
  whenBack: 'When should it come back?', inAnHour: 'In an hour', thisEvening: 'This evening', tomorrowMorning: 'Tomorrow morning',
  moreScreens: { one: '1 more screen', many: '{n} more screens' }, moreAnswers: { one: '1 more answer', many: '{n} more answers' },
};

/** What stands in place of the buttons once a question was closed while somebody read it. */
export const closed = {
  overByThem: '{project} says it is settled. Nothing is left for you to answer.', overByYou: 'Closed. Your answer stands as it was.',
  withdrawn: 'The project no longer asks this.', withdrawnWhy: 'The project no longer asks this: {reason}', withdrawnAt: 'The project withdrew this question ({time}).', withdrawnAtWhy: 'The project withdrew this question ({time}): {reason}', settledAt: 'You settled this in a chat ({time}): “{quotes}”', wordsStay: 'Your words were not sent. They stay until you close the question.',
  before: 'You answered this on {day}: {answer}. The coordinator closed it with that answer.', beforeToday: 'You answered this today: {answer}. The coordinator closed it with that answer.', quoted: '“{words}”', anyway: 'Answer anyway',
  changed: 'The project has changed this question. What you see is the old one, so it cannot be answered.', showNew: 'Show the new one', inWords: 'in words',
  settled: 'You settled this in a chat: “{quotes}”', byOther: '{person} answered at {time}: {answer}.',
  onLaptop: 'Answered on your laptop at {time}: {answer}.', onPhone: 'Answered on your phone at {time}: {answer}.', onTablet: 'Answered on your tablet at {time}: {answer}.',
  wentBack: 'Front Desk went back to a copy, and nobody knows whether this was already done. Have it asked anew.',
  sendWords: 'Send these words to the coordinator', copyWords: 'Copy these words',
};

/** The answers that are the same at each question of a kind: what a person picks, and what it leads to. */
export const answers = {
  consent: { approve: ['Yes, send it', ''], drop: ['Do not send it', 'Nothing goes out.'] },
  steps: { done: ['Done', 'The project goes on from here.'] },
};

export const files = {
  goesOut: 'Goes out with the text', justForYou: 'Only for you to look at', another: 'Another file than the one you saw', gone: 'It was here when you saw the text, and is no longer.', old: 'It was kept until 90 days after the question had ended.', get: 'Fetch', askAgain: 'Ask again', whole: 'Whole and checked.',
  noRoom: 'There is no room for another file, because 500 MB of your files still wait to be handed over. There is room again when a project takes them, or when you take an answer back.',
  diskShort: 'There is no room for another file, because the disk that Front Desk runs on is nearly full. Words still go out.',
  progress: '{done} of {all}', partMissing: 'Part {part} of {parts} has not come. The computer that has it is asleep. The page asks again by itself.',
};
