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
  here: 'Computers here', free: 'Free', works: 'Working', nothing: 'Nothing runs here.', paused: 'Paused. What is running will finish. Nothing new starts.',
  heldUntil: 'No new work until {time}.', held: 'No new work for now.', why: '“{why}”',
  silent: 'Silent since {time}. It may be asleep.', silentNow: 'Silent. It may be asleep.', asleep: 'Asleep since {time}.', asleepNow: 'Asleep.', silentOne: '{computer} is silent.', asleepOne: '{computer} is asleep.', unsaidOne: 'Engine Room does not say how {computer} stands.',
  outOne: '{computer} is paused. What is running there will finish.', heldOne: '{computer} gets no new work for now.', heldOneUntil: '{computer} gets no new work until {time}.',
  heldUnsaid: 'Engine Room does not say whether new work starts here.', landings: 'Taking only the last check of finished work.', single: 'Taking one job at a time.', ownJobs: 'Taking only its own work: its disk is getting full.', ownJobsShared: 'Taking only their own work: a disk is getting full.',
  noJobs: 'No jobs run here until {time}.', noJobsNow: 'No jobs run here for now.', noJobsOn: 'No jobs run on {computer} until {time}.', noJobsOnNow: 'No jobs run on {computer} for now.',
  unseen: 'It works for another area, so this page does not see what it is doing.', unsaid: 'Engine Room does not say how it stands.',
};
/** How many cores jobs may take on a computer. `n` is the number that the sentence says first. */
export const mode = {
  more: 'Give jobs more cores', fewer: 'Give jobs fewer cores', end: 'End it',
  hour: 'For an hour', evening: 'Until this evening', morning: 'Until tomorrow morning', another: 'Until another day…',
  then: { one: 'Jobs may then take up to {n} core, now up to {now}.', many: 'Jobs may then take up to {n} cores, now up to {now}.' },
  full: { one: 'Jobs may take up to {n} core until {time}.', many: 'Jobs may take up to {n} cores until {time}.' },
  shared: { one: 'Jobs may take only {n} core until {time}.', many: 'Jobs may take only {n} cores until {time}.' },
};
/** Which project goes first, and which one keeps off a computer. */
export const first = {
  ask: 'I am waiting for this', two: 'For two hours', evening: 'Until this evening', morning: 'Until tomorrow morning', end: 'End it',
  then: 'Jobs of {project} then go first.', instead: 'Jobs of {project} then go first, in place of {other}.', insteadNameless: 'Jobs of {project} then go first, in place of a project without a name here.',
  holds: 'Jobs of {project} go first until {time}.', holdsNameless: 'Jobs of a project without a name here go first until {time}.',
};
export const avoid = {
  until: 'Jobs of {project} keep off this computer until {time}', untilOn: 'Jobs of {project} keep off {computer} until {time}', nameless: 'Jobs of a project without a name here keep off this computer until {time}', namelessOn: 'Jobs of a project without a name here keep off {computer} until {time}',
  finishes: 'What runs here finishes.',
  more: { one: 'And 1 more project keeps off a computer.', many: 'And {n} more projects keep off a computer.' },
};
export const parts = {
  done: { one: '{done} of {n} part done', many: '{done} of {n} parts done' }, failed: '{n} failed', none: '{n} gave no result', run: { one: '1 runs now', many: '{n} run now' }, wait: { one: '1 waits', many: '{n} wait' },
  also: 'Parts also run on {computers}.',
};
/** How many cores are in use. The last three stand beside their piece of the bar. */
export const cores = {
  ofAll: '{used} of {n} cores in use.', used: { one: '1 core in use.', many: '{n} cores in use.' }, unknown: 'Cores in use: not known.',
  jobs: 'Jobs {n}', jobsMost: 'Jobs {n}, at most {most}', other: 'Other work {n}', all: 'In use {n}', free: 'Free {n}',
};
/** What became of a pause or a resume of all computers. */
export const everything = {
  'rent-set': {
    'under-way': 'Telling Engine Room…', 'nobody-knows': 'Cannot tell whether it was set. The page asks again for a minute.',
    lapsed: 'Engine Room did not answer within a minute, so the request to set it has ended. Nothing more will happen from it.',
    taken: 'Engine Room says that it is set, though what stands above does not show it.', refused: 'Engine Room did not set it: “{code}”.',
  },
  'pause-all': {
    'under-way': 'Asking all computers to pause…', 'nobody-knows': 'Cannot tell whether all computers paused. The page asks again for a minute.',
    lapsed: 'The computers did not answer within a minute, so the request to pause all of them has ended. Nothing more will happen from it.',
    taken: 'Engine Room says that all computers are paused, though what stands above does not show it.', refused: 'Engine Room did not pause all computers: “{code}”.',
  },
  'resume-all': {
    'under-way': 'Asking all computers to go on…', 'nobody-knows': 'Cannot tell whether all computers go on. The page asks again for a minute.',
    lapsed: 'The computers did not answer within a minute, so the request to resume all of them has ended. Nothing more will happen from it.',
    taken: 'Engine Room says that all computers go on, though what stands above does not show it.', refused: 'Engine Room did not resume all computers: “{code}”.',
  },
};
/** Computers that are away: one quiet line, and no alarm. */
export const away = {
  silent: { one: '{computers} has been silent since {time}.', many: '{computers} have been silent since {time}.' }, silentNow: { one: '{computers} is silent.', many: '{computers} are silent.' },
  asleep: { one: '{computers} has been asleep since {time}.', many: '{computers} have been asleep since {time}.' }, asleepNow: { one: '{computers} is asleep.', many: '{computers} are asleep.' },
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
  pause: 'Pause', both: 'Pause both', all: 'Pause all', these: 'Pause these {n}', resume: 'Resume', again: 'Try again', about: 'What you asked for {group}:',
  unknown: 'Cannot tell whether it worked. The page asks again for a minute. What stands above is the last thing the computers said.',
  lapsed: 'The computers did not answer within a minute, so the request has ended. Nothing more will happen from it.',
  taken: 'Engine Room says that it is done, though what stands above does not show it.',
  stillHeld: 'Engine Room answered, and something still holds it. Nothing new starts here for now.',
  refused: 'Engine Room refused it: “{code}”.', noRenting: 'Engine Room refused it: this page may not switch renting on or off.',
};
/** Why Engine Room refused something. */
export const refusals = {
  'changed-meanwhile': 'Somebody changed it since you looked, so nothing was sent. What holds now stands above.',
  'changed-since': 'Somebody changed it since. What holds now stands above.', 'cannot-tell': 'Cannot tell whether it was set. What holds now stands above.',
  'needs-key': 'Nothing was set. Renting needs the key of an account first, and a person gives it at a terminal.',
  'program-holds': 'Not resumed: a program still holds it, and “Resume” would end that too. Press it again when the program is done.',
  'not-offered': 'Nothing has changed. Engine Room no longer offers this.', 'may-not-steer': 'Engine Room refused it: this page may look and may not change anything.', 'unknown-group': 'Engine Room refused it: it does not know this computer any more.', 'connection-ended': 'Engine Room refused it: it has ended the connection.' };

/** The first line: how all of it stands, and what a pause of everything does. */
export const whole = {
  well: 'All is well.', slow: 'Work waits longer than usual, because {because}.', slowOther: 'Work waits longer than usual, for another reason.',
  paused: 'Everything is paused.', pausedSince: 'Everything is paused since {time}.', pausedBy: { program: 'Paused by a program.' }, pausedBySince: { person: 'Paused since {time}.', program: 'Paused by a program since {time}.' },
  broken: 'Something is broken.', brokenSince: 'Something has been broken since {time}.', brokenOther: 'What Engine Room says of it stands below.',
  then: { well: 'All was well at {time}.', slow: 'Work waited longer than usual at {time}.', paused: 'Everything was paused at {time}.', broken: 'Something was broken at {time}.' },
  waits: { one: '1 job waits.', many: '{n} jobs wait.' }, waitsSince: { one: '1 job waits, since {time}.', many: '{n} jobs wait, the first since {time}.' }, waitsSome: '{n} jobs wait, the first of those named here since {time}.', nothing: 'No job waits.',
  done: 'Probably done about {time}.', runs: { one: '1 job still runs and will finish.', many: '{n} jobs still run and will finish.' }, noneRuns: 'No job runs any more.',
  until: 'New work starts again at {time}.', untilYou: 'Nothing new starts until you resume it.', ended: 'It should have ended at {time}.',
  ends: { 'by-itself': 'It passes by itself.', person: 'It needs you.', project: 'Its project has to change something.' }, told: 'It needs you: below stands what to give to an agent.',
  pauseAll: 'Pause all', resumeAll: 'Resume all', does: 'Running work finishes, and nothing new starts.', stops: { one: 'This also pauses a computer of another area.', many: 'This also pauses {n} computers of another area.' },
};
/** Why work waits longer than usual. */
export const because = {
  ceiling: 'jobs already have all the cores that they may have', reserved: 'running jobs have the free cores', cores: 'no computer has enough free cores', 'busy-beside': 'other work takes the cores', 'short-memory': 'memory is low', memory: 'memory is low', silent: 'a computer is silent', out: 'a computer is paused', 'gpu-busy': 'the graphics card is busy',
  'kept-off': 'a project keeps off a computer for now', 't3-late': 'T3 answers late and nothing new starts meanwhile', 'card-says-no': 'rented computers may not take this work', 'project-says-no': 'rented computers may not take this work', 'money-used-up': 'the money for renting is used up', paused: 'everything is paused',
};
/** Jobs that stand still for one reason. */
export const still = {
  title: 'What waits', none: 'Nothing is held up.', jobs: { one: '1 job of {project}', many: '{n} jobs of {project}' }, nameless: { one: '1 job without a project', many: '{n} jobs without a project' },
  since: { one: 'Since {time}.', many: 'The first since {time}.' }, each: { one: 'Show the job', many: 'Show the {n} jobs one by one' }, hide: { one: 'Hide the job', many: 'Hide the {n} jobs' }, person: 'You can change that.', several: 'On several computers: {cause}.', other: 'The reason is not known.', reserved: 'Running jobs have the free cores and may take them again.',
  ceiling: 'Jobs already have all the cores that they may have.', ceilingOn: 'Jobs already have all the cores that they may have on {computer}.',
  ceilingAll: { one: 'Cores are free on {computer}, but all jobs together may have only {ceiling} there, and this one needs {needs}.', many: 'Cores are free on {computer}, but all jobs together may have only {ceiling} there, and each of these needs {needs}.' },
  cores: 'No computer has room now.', needs: { one: 'It needs {needs} cores, and no computer can give it so many now.', many: 'Each needs {needs} cores, and no computer can give it so many now.' },
  room: { one: '{computer} can give {free} to jobs, and this one needs {needs}.', many: '{computer} can give {free} to jobs, and each of these needs {needs}.' }, free: { one: '1 more core', many: '{n} more cores' }, noneFree: '{computer} can give no more cores to jobs now.',
  paused: 'Everything is paused.', keptOff: 'The project keeps off a computer for now.', keptOffOn: 'The project keeps off {computer} for now.', t3: 'T3 answers late, and nothing new starts until it is quick again.', silentOn: 'Only {computer} can take it, and it does not answer now.',
  moneyUsedUp: 'The money for renting is used up.', keptOffUntil: 'The project keeps off {computer} until {time}: “{why}”.',
};
export const today = {
  title: 'Today', jobs: { one: '1 job', many: '{count} jobs' }, none: 'No job yet', more: '{jobs}, more than usual', fewer: '{jobs}, fewer than usual', same: '{jobs}, about as many as usual', usual: 'By this hour it is usually about {count}.',
  of: '{project}\u00a0{count}', others: '{count} of other projects', unseen: '{count} without a name here', lastly: ', and {last}', since: 'Counted since {time}.',
};
export const jobs = {
  named: '{project}: {title}', on: '{computer}, ', ofAbout: '{minutes} of about {of} min', minutes: '{minutes} min', longer: '{minutes} min, longer than usual', oldest: '{n} jobs, the oldest {minutes} min', count: '{n} jobs', starts: 'starting', certain: 'It can run only on {computer}.', justOne: 'It can run only on one computer.',
  waits: 'Waits for a computer', nothingWaits: 'Nothing waits.', nothingWaited: 'Nothing waited then.', since: 'Since {time}.', memory: 'It waits for free memory.', memoryOn: 'It waits for free memory on {computer}.', ahead: '{n} ahead of it.', startsAbout: 'Probably starts about {time}.',
};
export const why = {
  'no-free-mac': 'It needs a Mac, and none is free.', 'no-free-cores': 'No computer has room for it now.', 'after-other-work': 'It waits until other work is done.',
  'needs-quiet': 'It needs a computer where nothing else runs.', 'starts-now': 'It starts in a moment.', 'nobody-takes-work': 'No computer can run it now.',
};
/** How much is missing where the least is. */
export const room = { none: '{computer} can give no more cores to jobs now, and this one needs {needs}.', some: '{computer} can give {free} to jobs, and this one needs {needs}.' };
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
  keptOff: 'the project keeps off it for now', keptOffUntil: 'the project keeps off it until {time}',
  lacksSome: 'a program is missing or too old', system: 'the wrong system', notMac: 'not a Mac', noLinux: 'no Linux', other: 'another reason', one: '{computer}: {cause}.', more: 'And {n} more.',
};
export const rented = {
  title: 'Rented computers', on: 'Rents when nothing here is free', off: 'Rents nothing', control: 'Rent computers',
  work: { one: '1 rented computer works now.', many: '{n} rented computers work now.' }, here: { one: '1 rented computer is here, {working}.', many: '{n} rented computers are here, {working}.' }, working: { none: 'none works now', one: '1 works now', many: '{n} work now' }, stopped: 'Nothing can be rented since {time}.', stoppedNow: 'Nothing can be rented.', none: 'None works now.', ends: { one: '1 is finishing its work, then it goes back.', many: '{n} are finishing their work, then they go back.' }, nothing: 'Nothing is being spent.',
  todayOf: 'Today {today} of {day}.', today: 'Today {today}.', used: { of: { now: '{month} of {limit} used.', monthly: '{month} of {limit} a month used.', anew: '{month} of {limit} used. It starts anew on {day}.' }, alone: { now: '{month} used.', anew: '{month} used. It starts anew on {day}.' } }, price: { one: 'It costs {price} an hour.', many: 'Together they cost {price} an hour.' }, priceOfAll: 'The rented ones cost {price} an hour.', since: { on: 'On since {time}.', off: 'Off since {time}.' }, sinceBy: { on: { person: 'On since {time}, switched by hand.', program: 'On since {time}, switched by a program.' }, off: { person: 'Off since {time}, switched by hand.', program: 'Off since {time}, switched by a program.' } },
  lasts: 'At this rate the money lasts until {time}.',
  unsaid: 'Engine Room does not say whether computers are rented.', month: 'The money for renting is used up.', monthUntil: 'The money for renting is used up. Renting goes on from {day}.',
};
/** What a person sets of renting, and why nothing comes of it. */
export const renting = {
  change: 'Change', save: 'Save', most: { one: 'At most 1 computer.', many: 'At most {n} computers.' },
  noneWanted: 'None comes: at most 0 computers may be here.', noLimit: 'None comes: no limit of money is set yet.', noneMonth: 'None comes: the money for the month is used up.', next: 'One comes when a job waits that may run there.', unnamed: 'None came yet, and Engine Room names no reason.',
  number: 'Computers at most', fewer: 'One fewer', more: 'One more', day: 'Money for a day', month: 'Money for a month',
  busy: { one: '1 finishes its job and then goes.', many: '{n} finish their jobs and then go.' }, idle: { one: '1 goes at once.', many: '{n} go at once.' },
  empty: 'Write an amount.', form: 'Write an amount such as 5 or 5.50.', places: 'Write at most two digits after the point.', low: 'Write an amount such as 5 or 5.50.', high: 'Write at most {max}.',
  belowDay: 'That is not more than the {spent} already used, so none comes before tomorrow.', belowMonth: 'That is not more than the {spent} already used, so none comes until the month starts anew.', belowMonthUntil: 'That is not more than the {spent} already used, so none comes before {day}.',
  upToMonth: 'Renting may then cost up to {limit} a month.', upToDay: 'Renting may then cost up to {limit} a day.', used: '{used} of it is used.', usedAnew: '{used} of it is used, and it starts anew on {day}.', usedToday: '{used} of it is used today.',
  lasts: { one: '1 computer lasts about {hours} hours on the rest.', many: '{n} computers last about {hours} hours on the rest.' }, lastsAbout: { one: '1 computer lasts about an hour on the rest.', many: '{n} computers last about an hour on the rest.' }, lastsLess: { one: '1 computer lasts less than an hour on the rest.', many: '{n} computers last less than an hour on the rest.' },
  starts: 'Renting then starts.', yesMonth: 'Yes, up to {limit} a month', yesDay: 'Yes, up to {limit} a day', yesBoth: 'Yes, up to {day} a day and {month} a month', half: 'The limit of money is saved, the number of computers is not.',
};
/** Why a job does not go to a rented computer. */
export const notRented = {
  'needs-a-mac': 'A Mac cannot be rented.', 'project-says-no': 'This work cannot run on a rented computer.', 'too-large': 'It needs a larger computer than the rented ones.',
  'card-says-no': 'Rented computers may not take this work.', 'queue-card-says-no': 'Rented computers may not take this work.',
  'own-folder': 'It runs in its own folder, so it cannot run on a rented computer.', gpu: 'It needs a graphics card, and no rented computer has one.', 'needs-quiet': 'It needs a computer to itself, so it cannot run on a rented computer.',
  'brings-packages': 'It brings its own packages, so it cannot run on a rented computer.', 'client-file': "One of its files is also in a client's repository, so it may not run on a rented computer.", 'not-compared': 'Nobody could check whether one of its files belongs to a client, so it may not run on a rented computer.',
  'settings-unknown': 'Its settings cannot be read, so it cannot run on a rented computer.', 'older-version': 'An older Engine Room cannot send it to a rented computer.',
  'lacks-there': 'A rented computer lacks a program that it needs.', 'not-prepared-there': 'A rented computer could not get ready for it.', 'lost-there': 'Two runs on rented computers ended without a result.',
  'no-docker-there': 'Docker did not work on three rented computers.', 'came-in-vain': 'Two rented computers came for it and could not run it.',
};
/** Why no more computers are rented. */
export const noMore = {
  'over-the-limit': 'None comes: the waiting job may cost more than the limit leaves.', 'unknown-money': 'None comes: nobody can say now what is already spent.',
  'service-pauses': 'None comes for now: the last starts failed, and the next try comes by itself.',
  'starts-of-the-day': 'No more are rented today: the number of starts for one day is used up.', 'money-set-aside': 'No more are rented now: the rest of the money is set aside for work that is already running.',
  'money-of-the-day': 'No more are rented today: the money for one day is used up.', 'most-at-once': 'No more are rented now: as many are here as may be at once.',
};
export const unusual = {
  silent: '{computer} has been silent since {time}.', silentNow: '{computer} is silent.', passes: 'That usually passes by itself.', person: 'It needs a person.',
  need: 'A job that could run elsewhere holds {computer}, and another that can run only there waits.', needNowhere: 'A job that could run elsewhere holds a computer of another area, and another that can run only there waits.', ends: 'The money for renting ends soon. Work then waits for the computers here.',
  stopped: 'Nothing can be rented since {time}: the key, the account or the plan for renting needs a person.', stoppedNow: 'Nothing can be rented: the key, the account or the plan for renting needs a person.',
  other: 'Something unusual on {computer} that this page has no words for.', otherNowhere: 'Something unusual that this page has no words for.', says: 'Engine Room says: “{why}”.',
  forAgent: 'Engine Room tells something unusual: {what}. Computer: {computer}. Since: {since}. Its own words: {why}', none: 'not said',
};
