import { openQuestions } from '../src/questions/offers.ts';
import { invented as journal } from './ports/shared/journal.ts';
import { makeDisk } from './things/disk.ts';

/** The questions of a desk by themselves, on an invented disk. The same disk once more is the desk after a restart. */
export async function questionsOn(disk = makeDisk()) {
  const came = await openQuestions(journal(disk, 'desk/questions.jsonl'));
  if (!came.ok) throw new Error(came.refused);
  return Object.assign(came.value, { disk, lines: () => disk.files.get('desk/questions.jsonl') });
}
