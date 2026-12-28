import { isOwn, maySee, type Seer } from '../../people/offers.ts';
import { everyAnswer, type Book } from '../domain/book.ts';

/** Whether this file was here and is no longer, by its sum. */
type IsGone = (sha256: string) => boolean;

/** What agents sent on a consent of this person, the latest on top. `done` is the hour at which the agent said that it went out, and null until it has. `lost`: nobody knows whether it did. */
export function sentFor(who: Seer, book: Book, isFileGone: IsGone) {
  return everyAnswer(book).flatMap(({ id, person, at, question, text, way }) => {
    const { agree } = question.shown;
    const { use } = way;
    if (!isOwn(who, person) || !maySee(who, question) || question.kind !== 'consent' || text.pick !== 1 || agree === null || use === null) return [];
    return [{
      id: `${text.item} ${id}`, item: text.item, project: question.project, area: question.area, title: question.shown.text, to: agree.to, place: agree.place, text: agree.text,
      files: question.shown.files.filter(({ goes_out: goes }) => goes === true).map(({ name, sha256, bytes, type, says }) => ({ name, sha256, bytes, type, says, gone: isFileGone(sha256) })),
      agreed: at, begun: use.at, done: use.done?.known === true ? use.done.at : null, lost: use.done?.known === false,
    }];
  }).toSorted((one, other) => Date.parse(other.done ?? other.begun) - Date.parse(one.done ?? one.begun));
}
