import { AREAS, BUILT_FROM } from './lib/project.mjs';

const TABLE = '.lawcheck/rules/lib/project.mjs';
const areaOf = (path) => /^src\/([^/]+)\//.exec(path)?.[1];
const isDoor = (path) => /^src\/[^/]+\/(offers\.ts|views\/[^/]+\.ts)$/.test(path);

export async function check({ files: [file] }) {
  const mine = areaOf(file.path);
  const app = /^src\/apps\/([^/]+)\.ts$/.exec(file.path)?.[1];
  if (app ? !BUILT_FROM[app] : mine !== 'shared' && !AREAS[mine]) return [{ message: `"${app ?? mine}" is no ${app ? 'program' : 'area'} of Front Desk; they stand in ${TABLE}, and only the drawing board adds one` }];
  const [who, may] = app ? [app, BUILT_FROM[app]] : [mine, AREAS[mine] ?? []];
  const { uses } = await file.uses();
  return (uses ?? []).filter((use) => use.kind === 'file').flatMap(({ file: path, line }) => {
    const other = areaOf(path);
    if (!AREAS[other] || other === mine) return [];
    if (!may.includes(other)) return [{ line, message: `${who} may not use ${other} (it may use ${['shared', ...may].join(', ')}); let who knows both hand in what is needed` }];
    if (isDoor(path) && (app || !path.includes('/views/'))) return [];
    return [{ line, message: `reaches into the area ${other}, ${path}; its offers.ts is the way in` }];
  });
}
