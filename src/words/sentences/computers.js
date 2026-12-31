/** The room of the computers. What Engine Room says comes as codes, and each has its words here. */
export const computers = {
  title: 'Computers',
  asking: 'Asking the computers…', askingAnew: 'Asking the computers… Below stands how they were at {time}.',
  ended: 'Engine Room has ended the connection. This page no longer sees what the computers are doing.', allRight: 'All right',
  newer: 'Engine Room runs a newer version than this page understands, so this page does not say what the computers are doing. The page needs an update.',
  newerForAgent: 'Front Desk does not understand the form in which Engine Room answers. Update Front Desk.',
  refuses: 'Engine Room does not tell this page how the computers stand: “{code}”.',
  silent: 'Engine Room has been silent since {time}. What the computers were doing then stands below. Nothing can be paused or resumed until it answers.',
  strange: 'This page does not understand what Front Desk says of the computers. Load it anew.',
  never: 'Engine Room does not answer, so nobody knows what the computers are doing.',
  from: 'Work from Engine Room at {time}.',
  unseenJobs: 'And {n} more, without a name here',
  unseenComputers: { one: 'And 1 more computer, without a name here', many: 'And {n} more computers, without a name here' },
  unnamed: 'A computer of another area',
  noWords: 'This page has no words for “{code}”.',
};
/** What stands under Computers in the room behind More. */
export const brief = { ended: 'Connection ended', newer: 'Newer version than this page', refused: 'They say nothing to this page', never: 'Engine Room does not answer' };

export const stands = {
  free: 'Free', works: 'Working', inUse: '{used} of {all} cores in use.', paused: 'Paused. What is running will finish. Nothing new starts.',
  heldUntil: 'No new work until {time}.', held: 'No new work for now.', why: '“{why}”',
  silent: 'Silent since {time}. It may be asleep.', silentNow: 'Silent. It may be asleep.', asleep: 'Asleep since {time}.', asleepNow: 'Asleep.', silentOne: '{computer} is silent.', asleepOne: '{computer} is asleep.', unsaidOne: 'Engine Room does not say how {computer} stands.',
  outOne: '{computer} is paused. What is running there will finish.', heldOne: '{computer} gets no new work for now.', heldOneUntil: '{computer} gets no new work until {time}.',
  heldUnsaid: 'Engine Room does not say whether new work starts here.', landings: 'Taking only the last check of finished work.', single: 'Taking one job at a time.', ownJobs: 'Taking only its own work: its disk is getting full.', ownJobsShared: 'Taking only their own work: a disk is getting full.',
  unseen: 'It works for another area, so this page does not see what it is doing.', unsaid: 'Engine Room does not say how it stands.',
};
export const shared = {
  two: 'They share one processor, so pausing one pauses both.', more: 'They share one processor, so pausing one pauses all of them.',
  other: { one: 'It shares one processor with a computer of another area, so a pause stops that one too.', many: 'It shares one processor with {n} computers of another area, so a pause stops them too.' },
  others: { one: 'They share one processor with a computer of another area, so a pause stops that one too.', many: 'They share one processor with {n} computers of another area, so a pause stops them too.' },
  only: { one: 'A pause stops a computer of another area.', many: 'A pause stops {n} computers of another area.' },
};
export const limits = {
  'short-memory': 'Taking less work than usual: low on memory.', 'short-disk': 'Taking less work than usual: the disk is full.', 'on-battery': 'Taking less work than usual: running on battery.', hot: 'Taking less work than usual: it is hot.',
};
export const acts = {
  pause: 'Pause', both: 'Pause both', all: 'Pause all', resume: 'Resume', again: 'Try again', about: 'What you asked for {group}:',
  unknown: 'Cannot tell whether it worked. The page asks again for a minute. What stands above is the last thing the computers said.',
  lapsed: 'The computers did not answer within a minute, so the request has ended. Nothing more will happen from it.',
  taken: 'Engine Room says that it is done, though what stands above does not show it.',
  stillHeld: 'Engine Room answered, and something still holds it. Nothing new starts here for now.',
  refused: 'Engine Room refused it: “{code}”.', noRenting: 'Engine Room refused it: this page may not switch renting on or off.',
};
/** Why Engine Room refused something. */
export const refusals = {
  'program-holds': 'Not resumed: a program still holds it, and “Resume” would end that too. Press it again when the program is done.',
  'not-offered': 'Nothing has changed. Engine Room no longer offers this.', 'may-not-steer': 'Engine Room refused it: this page may look and may not change anything.', 'unknown-group': 'Engine Room refused it: it does not know this computer any more.', 'connection-ended': 'Engine Room refused it: it has ended the connection.' };

export const jobs = {
  named: '{project}: {title}', on: '{computer}, ', ofAbout: '{minutes} of about {usual} min', late: '{minutes} min, usually {usual}', minutes: '{minutes} min', starts: 'starting', certain: 'It can run only on {computer}.', justOne: 'It can run only on one computer.',
  waits: 'Waits for a computer', nothingWaits: 'Nothing waits.', nothingWaited: 'Nothing waited then.', since: 'Since {time}.', memory: 'It waits for free memory.', memoryOn: 'It waits for free memory on {computer}.', ahead: '{n} ahead of it.', startsAbout: 'Probably starts about {time}.',
};
export const why = {
  'no-free-mac': 'It needs a Mac, and none is free.', 'no-free-cores': 'No computer has room for it now.', 'after-other-work': 'It waits until other work is done.',
  'needs-quiet': 'It needs a computer where nothing else runs.', 'starts-now': 'It starts in a moment.', 'nobody-takes-work': 'No computer can run it now.',
};
/** How much is missing where the least is. */
export const room = { none: '{computer} has no free core, and the job needs {needs}.', one: '{computer} has 1 free core, and the job needs {needs}.', many: '{computer} has {n} free cores, and the job needs {needs}.' };
/** Why one computer does not take a job. What can pass by itself stands first. */
export const cause = {
  passes: { out: 'paused', silent: 'silent', docker: 'no container starts there', 'old-version': 'runs an old Engine Room', 'on-battery': 'runs on battery', hot: 'too hot', 'short-disk': 'its disk is full', 'group-waits': 'the computer beside it is silent', 'short-memory': 'low on memory', 'others-can': 'left free, because another one can do it', cores: 'no room now', 'gpu-busy': 'its graphics card is busy',
    'just-back': 'only just back, and takes new work after two minutes', 'went-silent': 'fell silent twice with this job, so another one goes first', 'busy-beside': 'other work there leaves no room',
    'no-tools': 'Apple’s command line tools are missing', 'enough-of-others': 'has enough work from other computers', 'enough-copies': 'has enough work of this project',
    'needs-quiet': 'this job and the work there cannot run side by side', 'kept-for-another': 'kept for a job that waits longer', 'looks-for-program': 'still looks whether it has what the job needs', 'looks-for-card': 'still looks whether it has a graphics card', 'code-on-its-way': 'the code is still on its way', 'not-heard-yet': 'has not said anything yet',
    'with-its-pair': 'the job that it is compared with ran on another one',
  },
  stays: {
    lacks: '{program} is missing or too old', chip: 'another kind of processor', memory: 'too little memory', gpu: 'no graphics card', 'may-not-go': 'this code may not go there',
    'no-jobs': 'takes no work', 'takes-no-others': 'takes only its own work', 'lost-twice': 'lost this job twice', 'not-prepared': 'could not get ready for this job',
    'rented-in-vain': 'the second one rented for this job, and it could not run it either', 'over-the-limit': 'renting it for this job would cost more than the limit allows',
  },
  ownJobs: 'takes only its own work, for its disk is getting full', single: 'does one job at a time', landings: 'takes only the last check of finished work',
  notMac: 'not a Mac', noLinux: 'no Linux', other: 'another reason', one: '{computer}: {cause}.', more: 'And {n} more.',
};
export const rented = {
  title: 'Rented computers', on: 'Rents when nothing here is free', off: 'Rents nothing', control: 'Rent computers',
  work: { one: '1 works now.', many: '{n} work now.' }, none: 'None works now.', ends: { one: '1 is finishing its work, then it goes back.', many: '{n} are finishing their work, then they go back.' }, nothing: 'Nothing is being spent.',
  spentOfDay: 'Today {today} of {day}, this month {month} of {limit}.', spent: 'Today {today}, this month {month} of {limit}.', spentOfDayNoLimit: 'Today {today} of {day}, this month {month}.', spentNoLimit: 'Today {today}, this month {month}.', lasts: 'At this rate the money lasts until {time}.',
  unsaid: 'Engine Room does not say whether computers are rented.', month: 'This month’s money for renting is used up. A higher limit is a question that will come here.',
};
/** Why a job does not go to a rented computer. */
export const notRented = {
  'needs-a-mac': 'A Mac cannot be rented.', 'project-says-no': 'This project does not use rented computers.', 'too-large': 'It needs a larger computer than the rented ones.',
};
/** Why no more computers are rented. */
export const noMore = {
  'starts-of-the-day': 'No more are rented today: the number of starts for one day is used up.', 'money-set-aside': 'No more are rented now: the rest of the money is set aside for work that is already running.',
  'money-of-the-day': 'No more are rented today: the money for one day is used up.', 'most-at-once': 'No more are rented now: as many are working as may work at once.',
};
export const unusual = {
  silent: '{computer} has been silent since {time}.', silentNow: '{computer} is silent.', passes: 'That usually passes by itself.', person: 'It needs a person.',
  need: 'A job that could run elsewhere holds {computer}, and another that can run only there waits.', needNowhere: 'A job that could run elsewhere holds a computer of another area, and another that can run only there waits.', ends: 'The money for renting ends soon. Work then waits for the computers here.',
  stopped: 'Nothing can be rented since {time}: the key, the account or the plan for renting needs a person.', stoppedNow: 'Nothing can be rented: the key, the account or the plan for renting needs a person.',
  other: 'Something unusual on {computer} that this page has no words for.', otherNowhere: 'Something unusual that this page has no words for.', says: 'Engine Room says: “{why}”.',
  forAgent: 'Engine Room tells something unusual: {what}. Computer: {computer}. Since: {since}. Its own words: {why}', none: 'not said',
};
