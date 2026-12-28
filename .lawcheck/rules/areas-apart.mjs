import { AREA_BEFORE, isBefore, TOOK_IT } from './lib/leaving.mjs';
import { AREAS, BUILT_FROM } from './lib/project.mjs';

const TABLE = '.lawcheck/rules/lib/project.mjs';
const areaOf = (path) => /^src\/([^/]+)\//.exec(path)?.[1];
const isDoor = (path) => /^src\/[^/]+\/(offers\.ts|views\/[^/]+\.ts)$/.test(path);

export async function check({ files: [file], repo }) {
  const before = isBefore(repo);
  const known = before ? { ...AREAS, [AREA_BEFORE]: [] } : AREAS;
  const mine = areaOf(file.path);
  const app = /^src\/apps\/([^/]+)\.ts$/.exec(file.path)?.[1];
  if (app ? !BUILT_FROM[app] : mine !== 'shared' && !known[mine]) return [{ message: `"${app ?? mine}" is no ${app ? 'program' : 'area'} of Front Desk; they stand in ${TABLE}, and only the drawing board adds one` }];
  const [who, may] = app ? [app, before && TOOK_IT.includes(app) ? [...BUILT_FROM[app], AREA_BEFORE] : BUILT_FROM[app]] : [mine, known[mine] ?? []];
  const { uses } = await file.uses();
  return (uses ?? []).filter((use) => use.kind === 'file').flatMap(({ file: path, line }) => {
    const other = areaOf(path);
    if (!known[other] || other === mine) return [];
    if (!may.includes(other)) return [{ line, message: `${who} may not use ${other} (it may use ${['shared', ...may].join(', ')}); let who knows both hand in what is needed` }];
    if (isDoor(path) && (app || !path.includes('/views/'))) return [];
    return [{ line, message: `reaches into the area ${other}, ${path}; its offers.ts is the way in` }];
  });
}
