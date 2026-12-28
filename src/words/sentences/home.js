export const home = {
  noQuestionsYet: 'No questions yet',
  firstRuns: 'When an agent cannot decide something, its question comes here. You answer with one touch or in your own words.',
  first: 'When {project} needs a decision, its question comes here. You answer with one touch or in your own words.',
  workGoesOn: 'Work goes on. A new question comes here by itself.',
  noneInTalk: 'Nothing waits for you.',
  asOf: 'as of {time}',
  working: 'The coordinator is working on it',
  putOff: 'Put off until {until}: {title}',
  bringBack: 'Bring it back',
  about: 'About “{title}”:',
  namesArea: 'The coordinator does not work for {area}. What you want to say to {area} belongs under one of its questions.',
  sendToCoordinator: 'Send to the coordinator',
  typedThere: 'You typed this in T3',
  cannotRead: 'The talk with the coordinator cannot be read, and no alarm either. Somebody has to look on {computer}. Questions and your answers work as always.',
  unknownEntry: 'Something stands here that this page has no words for.',
};

/** What stands under words to the coordinator. */
export const said = {
  noNetwork: 'No network. It goes out when you open this page with a network.', noRoom: 'Front Desk has no room for it yet. It stays here and goes out by itself.', takeBack: 'Take back',
  onWay: 'On its way', arrived: 'Arrived {time}',
  notRead: 'Nobody has read it yet.', silent: '{computer} has been silent since {time}. It goes in once {computer} is awake.', noThread: 'The coordinator has no open thread. It goes in once one is open.', goesIn: 'It goes in by itself.',
  unsure: 'Cannot tell whether it arrived. The page keeps sending the same words, so nothing can happen twice.',
};

/** The lines above the talk: what must not be missed. */
export const news = {
  doesNotCount: 'Your answer does not count', notRead: 'Nobody has read your answer since {time}',
  wentBack: 'This page went back to {time}.', wentBackMeans: 'What you answered, changed, wrote or removed after that is not here. See whether your last answers stand as you gave them.',
  unknown: 'Something new that this page has no words for',
};

export const trouble = {
  noNetwork: 'No network. You see the state of {time}. You can read and write, sending waits for the network.',
  noNetworkYet: 'No network. What waits for you comes here as soon as there is one.', deskNotYet: 'Front Desk does not answer. The computer it runs on may be asleep. This page asks again by itself.',
  noNetworkHere: 'No network. What you write stays here. The buttons come back with the network.',
  deskSilent: 'Front Desk has not answered since {time}. The computer it runs on may be asleep. This page asks again by itself.',
  full: 'Front Desk cannot write anything down: the disk of the computer it runs on is full or out of order. What you send stays on this device and goes out by itself as soon as there is room.',
  copyOld: 'The copy of Front Desk is too old\nThe last good one is of {time}, on {there}. If the disk of {here} fails now, all that came since is lost. An agent on {there} sees the reason with front-desk status.',
  copyNone: 'There is no copy of Front Desk\n{there} should fetch one every day, and none has come since {time}. If the disk of {here} fails now, all that stands here is lost. An agent on {there} sees the reason with front-desk status.',
  itsComputer: 'the computer it runs on',
  broken: { one: 'Something is broken.', many: '{n} messages that something is broken' },
};

/** Something is broken, or was. It is no question. */
export const alarms = {
  title: 'Messages', since: 'since {time}', over: 'over since {time}', opened: 'Opened {time}', openedOn: 'Opened on {day}', notOpened: 'Not opened',
  unopened: '{n} not opened', allOpened: 'All opened', nothing: 'Nothing is broken', empty: 'When something is broken, it says so here.',
  isOver: 'Over since {time}. There is nothing left to do.', nobodySaid: 'Since then nobody has said that it is over.', tell: 'Tell the coordinator', about: '{title}. {from}, since {time}.',
};

/** Everything that this person has answered. */
export const given = {
  find: 'Find by any word', none: 'No answer has these words.', empty: 'What you answer will stand here.', noneYet: 'None yet',
};

export const more = {
  runsThis: '{person} runs this page.', notCalled: 'This device does not call you yet when something waits.', turnOn: 'Turn on notifications',
};

/** An iPhone calls only from a page on the Home Screen. */
export const gate = {
  homeFirst: 'Put this page on your Home Screen first', homeCalls: 'Only from there it can call you when something waits.', tapShare: 'Tap Share, then “Add to Home Screen”', openThere: 'Open Front Desk from there', goOnHere: 'Go on in the browser',
};
/** A link that leads to nothing. */
export const missing = {
  question: 'This question is not here.', questionWhy: 'There is none of this number for you. Front Desk may no longer have it.',
  agent: 'This agent is not here.', agentWhy: 'Its computer may be asleep, or it does not let this page talk with its agents.',
  looking: 'Looking for this agent…', lookingWhy: 'Its computer has not said what it has yet.',
};
