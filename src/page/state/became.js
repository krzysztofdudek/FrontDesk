import { codeOf as codeIn } from '../../shared/both/answers.js';
import { own } from '../../shared/both/own.js';
import { canBeTakenBack } from './question.js';

/** One button under an answer: what it does, the name of its words, and to which answer or question. */
const act = (name, says, value) => ({ act: name, says, value });
const codeOf = ({ question, pick }) => codeIn(question, pick);
export const isConsent = (entry) => entry.question.kind === 'consent' && codeOf(entry) === 'approve';
export const isRefusal = (entry) => entry.question.kind === 'consent' && codeOf(entry) === 'drop';
const isFinal = ({ question }) => !canBeTakenBack(question);

/** `tells`: whom this person can tell of it, `coordinator` or, of a question that the coordinator does not hear of, `agent`. `own-agent`: nobody can write to the coordinator now. Null for whoever has no coordinator. */
const toTell = (entry, tells, says = 'tellCoordinator') => tells === 'coordinator' ? [act('fill-about', says, entry.id)] : tells === 'agent' ? [act('copy-for-area', 'copyForAgent', entry.id)] : tells === 'own-agent' ? [act('copy-for-agent', 'copyForAgent', `front-desk show ${entry.item}`)] : [];

/** Why nobody has read it, with and without the name of the computer, and whether somebody has to do something about it. */
const HELD = {
  silent: { says: 'silent', alone: 'silentProject', tells: false }, blind: { says: 'blind', alone: 'blindProject', tells: true },
  'no-thread': { says: 'noThread', alone: 'noThread', tells: true }, 'own-window': { says: 'ownWindow', alone: 'ownWindowProject', tells: false },
};
/** On its way, and why it stays there. Nobody has read it, so it never looks as if all were well, and it can be taken back. */
function wayOf(entry, tells) {
  const { held = null } = entry;
  if (held === null) return { says: ['onWay'], shape: 'way' };
  const back = act('undo', 'takeBack', entry.id);
  const unread = isConsent(entry) ? 'notReadConsent' : 'notRead';
  const lies = { says: [unread], shape: 'way', look: 'am', computer: held.on, time: held.since, acts: [back] };
  const why = own(HELD, held.why);
  return why ? { ...lies, says: [unread, held.on === null ? why.alone : why.says], ...why.tells ? { acts: [...toTell(entry, tells), back] } : {} } : lies;
}

/** Its agent answered beside the question, which waits again. What cannot be undone still orders what it did, so it can be stopped. */
const repliedOf = (entry, row) => ({ says: ['answeredYou'], words: entry.replies.at(-1).words, shape: 'ok', acts: [...row === null ? [] : [act('open', 'openQuestion', row)], ...isFinal(entry) && entry.pick !== null ? [act('stop', isConsent(entry) ? 'takeConsentBack' : 'takeAnswerBack', entry.id)] : []] });
/** Words alone, after which the question stands here in another wording. */
const rewrittenOf = (row) => ({ says: ['rewritten'], shape: 'ok', acts: row === null ? [] : [act('open', 'openIt', row)] });

/** Where a final answer stands that has arrived. */
function finalOf(entry, said) {
  const consent = isConsent(entry);
  const sent = consent ? [act('sent-text', 'seeAgreed', entry.id)] : [];
  if (said.done && said.too_late === true) return { says: [consent ? 'tooLateConsent' : 'tooLate'], time: said.done, shape: 'bad', acts: sent };
  if (said.done) return { says: [consent ? 'wentOut' : 'done'], time: said.done, shape: 'ok', acts: sent };
  if (said.lost === true) return { says: [consent ? 'lostConsent' : 'lost'], shape: 'dunno', look: 'am' };
  if (said.begun) return { says: [said.by_area ? 'begunBy' : 'begun'], area: said.by_area ?? null, time: said.begun, shape: 'way' };
  if (entry.pick === null) return { says: ['unreadAlone'], shape: 'way' };
  const change = act('change', 'change', entry.id);
  if (isRefusal(entry)) return { says: ['dropsText'], shape: 'ok', acts: [change] };
  const acts = [change, act('stop', consent ? 'takeConsentBack' : 'takeAnswerBack', entry.id)];
  if (entry.words !== null || entry.files.length > 0) return { says: ['unreadFinal'], shape: 'way', acts };
  return { says: [consent ? 'hasConsent' : 'hasAnswer'], shape: 'ok', acts };
}
/** Where an ordinary answer stands that has arrived. No computer tells whether an agent has begun to read, so however long nothing more comes, this is the last word and stays as quiet as it is. */
function ordinaryOf(entry, said) {
  const there = { says: [said.thread ? 'inThread' : 'came'], time: said.at, shape: 'ok', acts: [act('change', 'change', entry.id)] };
  return said.too_late === true ? { ...there, says: ['tooLateThere'], shape: 'wait', look: 'am' } : there;
}

const againOrCopy = (entry, code) => [act('open-again', 'answerAgain', entry.id), act('copy-for-agent', 'copyForAgent', ['front-desk', code, entry.id].join(' '))];
/** Why an answer did not count, or did not go out. */
const REFUSED = {
  answered: (entry, tells) => ({ says: ['first'], person: entry.said.person, time: entry.said.at, pick: entry.said.pick, shape: 'bad', acts: toTell(entry, tells, 'writeAbout') }),
  changed: (entry) => ({ says: ['changed'], shape: 'wait', look: 'am', acts: [act('open-again', 'openNew', entry.id)] }),
  gone: () => ({ says: ['gone'], shape: 'wait', look: 'am' }),
  used: () => ({ says: ['usedUp'], shape: 'bad' }),
  'went-back': (entry, tells) => ({ says: ['wentBack'], shape: 'wait', look: 'am', acts: toTell(entry, tells) }),
  'bad-call': (entry) => ({ says: ['badCall'], shape: 'bad', acts: againOrCopy(entry, 'bad-call') }),
  /** A desk of 0.1.8 keeps back what a key signed that has ended. Its question waits here again, unless another answer stands there, which then says all this itself. */
  'key-ended': (entry, _tells, row) => ({ says: ['didNotGoOut', ...row === null ? [] : ['waitsAgain']], shape: 'wait', look: 'am', acts: row === null ? [] : [act('open', 'openQuestion', row)] }),
};

const isOver = ({ begun, done, lost }) => Boolean(begun || done || lost);
function found(entry, { at, tells, row = null, again = null }) {
  const back = [act('undo', 'takeBack', entry.id)];
  const consent = isConsent(entry);
  switch (entry.state) {
    case 'here': return { says: [entry.noRoom ? 'noRoom' : 'noNetwork'], shape: 'way', acts: [act('unsend', 'takeBack', entry.id)] };
    case 'sending': return { says: ['onWay'], shape: 'way' };
    case 'begun': return wayOf(entry, tells);
    case 'kept': {
      const left = Math.min(10, Math.ceil((Date.parse(entry.until) - at) / 1000));
      return left > 0 ? { says: [consent ? 'consentCounting' : 'counting'], seconds: left, shape: 'ring', acts: back } : { says: ['onWay'], shape: 'way' };
    }
    /** Of this one the page does not know whether the desk has it, and it asks again. Of the other the desk does not know whether it stands in the thread. */
    case 'unknown': return { says: ['unsure'], shape: 'dunno', look: 'am' };
    case 'unsure': return { says: ['unsureThere'], shape: 'dunno', look: 'am' };
    /** What is done is done, also when somebody took it back at the same time. */
    case 'taken-back': return entry.said?.done ? finalOf(entry, { ...entry.said, too_late: true }) : { says: [consent ? 'nothingWent' : 'nothingDone', 'hearsBack'], shape: 'ok', off: true };
    case 'refused': return Object.hasOwn(REFUSED, entry.code) ? REFUSED[entry.code](entry, tells, row) : { says: ['newReason'], shape: 'bad', acts: againOrCopy(entry, `refused ${entry.code}`) };
    case 'arrived': return !entry.said ? null : again === 'rewritten' ? rewrittenOf(row) : again === 'replied' && !isOver(entry.said) ? repliedOf(entry, row) : isFinal(entry) ? finalOf(entry, entry.said) : ordinaryOf(entry, entry.said);
    default: return null;
  }
}

/** What became of an answer, with `row` where its question waits and does not stand open beside it: the sentences, their values, the sign, and what can be pressed. A state without words here is told as one. */
export const becameOf = (entry, around) => ({ acts: [], look: '', off: false, ...found(entry, around) ?? { says: ['unknown'], shape: 'dunno', look: 'am' } });

/** Whether an answer can still be stopped, as far as the desk has said. */
export const canStop = (entry, around) => becameOf(entry, around).acts.some(({ act: name }) => name === 'stop');
/** The person has stopped it here, and nobody has heard of it yet. */
export const stopWaits = (became, why) => ({ ...became, says: [why === 'no-net' ? 'stopNoNetwork' : why === 'full' ? 'stopNoRoom' : 'stopNoDesk'], shape: 'way', look: 'am', acts: [] });
