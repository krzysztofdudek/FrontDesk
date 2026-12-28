export { give, IN_HAND_MS, keepBack, send, takeBack, type Answers } from './acts/give.ts';
export { carried as carriedAnswer, clears, did, hasTaken, reply, use } from './acts/letters.ts';
export { returned as answersReturned } from './domain/return.ts';
export { bringBack, open, putOff } from './acts/put-off.ts';
export { after as afterAnswers, answerIn, answerNamed, EMPTY as NO_ANSWERS, endedBy, everyAnswer, filesWaitingFor, isOfTheCopy, wentBack, isDecided, isHeld, isInTheWay, standingOf, type Answer, type Book as AnswerBook, type Line as AnswerLine } from './domain/book.ts';
export { KEPT_MS, lackedBy, wentByRule, wornOut, type Missing } from './domain/files.ts';
export { laterFor, wroteLast } from './domain/left.ts';
export { held, isHere } from './domain/state.ts';
export { readLine as readAnswers, writeLine as writeAnswers } from './forms/answers.ts';
