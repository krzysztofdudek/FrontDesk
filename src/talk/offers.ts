export { alarm, over } from './acts/alarm.ts';
export { hear, tell } from './acts/hear.ts';
export { carried as carriedWords } from './acts/letters.ts';
export { say, unreadable, type Talk } from './acts/say.ts';
export { after as afterTalk, arrivedAt, EMPTY as NO_TALK, filesUnheard, readUntil, type Book as TalkBook, type Line as TalkLine } from './domain/book.ts';
export { readLine as readTalk, writeLine as writeTalk } from './forms/talk.ts';
