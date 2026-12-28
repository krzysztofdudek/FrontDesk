import { needsFinger } from '../../shared/both/answers.js';
import * as final from './final/answer.js';
import * as ordinary from './ordinary/answer.js';

/** Whether an answer can be taken back once it has begun. Only a question that says so by itself. */
export const canBeTakenBack = (item) => !needsFinger(item);
const wayOf = (item) => canBeTakenBack(item) ? ordinary : final;

/** Each gives `{ pick, words, finger }`: the answer, counted from 1, and why it needs a finger, or null. */
export const touched = (item, pick, text) => wayOf(item).touched(item, pick, text);
export const written = (item, text) => wayOf(item).written(item, text);
export const hintOf = (item, text, more) => wayOf(item).hintOf(item, text, more);
export { againstSeen } from './final/compare.js';
