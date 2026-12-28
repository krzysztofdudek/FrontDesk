// Puts the command, the carrier and the desk of a version into one file, so that a test can open with them what a later version wrote.
//   node test/program.mjs <folder with that version> <its number>
// `test/version.mjs` does it for each new version. It knows the few ways in which the files of this repository name each other, and stops at any other.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';

const PARTS = { command: 'src/apps/command.ts', typed: 'src/doors/command.ts', written: 'src/doors/letters.ts', letters: 'src/apps/carrier.ts', desk: 'src/apps/desk.ts' };
const NAMES = /^(import|export) \{([^}]*)\} from '([^']+)';$/gm;
const pairs = (names) => names.split(',').map((one) => one.trim()).filter(Boolean).map((one) => { const [name, as = name] = one.split(/\s+as\s+/); return { name, as }; });

/** The name under which the parts find each other in that file. No part has a name like it, for one of its own would hide this one there. */
const ITS = 'partsOfThisVersion';
/** The text of that one file. */
export function programOf(root) {
  const [done, out] = [new Map(), []];
  function take(path) {
    if (done.has(path)) { if (done.get(path) === null) throw new Error(`${path} needs itself`); return; }
    done.set(path, null);
    const source = readFileSync(join(root, path), 'utf8');
    if (source.includes(ITS)) throw new Error(`${path} says ${ITS}, by which the parts find each other here`);
    const gives = [];
    let text = (path.endsWith('.ts') ? stripTypeScriptTypes(source) : source).replace(NAMES, (_, how, names, from) => {
      if (!from.startsWith('.')) { if (how === 'export') throw new Error(`${path} hands on ${from}`); return `const {${pairs(names).map(({ name, as }) => ` ${name}: ${as}`)} } = await import('${from}');`; }
      const other = posix.join(posix.dirname(path), from);
      take(other);
      if (how === 'import') return `const {${pairs(names).map(({ name, as }) => ` ${name}: ${as}`)} } = ${ITS}['${other}'];`;
      gives.push(...pairs(names).map(({ name, as }) => `${as}: ${ITS}['${other}'].${name}`));
      return '';
    });
    text = text.replace(/^(import|export) \* as (\w+) from '(\.[^']+)';$/gm, (_, how, as, from) => { const other = posix.join(posix.dirname(path), from); take(other); if (how === 'import') return `const ${as} = ${ITS}['${other}'];`; gives.push(`${as}: ${ITS}['${other}']`); return ''; });
    text = text.replace(/^export ((?:async )?function\*? (\w+)|(?:const|class) (\w+))/gm, (_, whole, one, other) => { gives.push(one ?? other); return whole; });
    text = text.replace(/^export const \[([^\]]+)\]/gm, (_, names) => { gives.push(...pairs(names).map(({ name }) => name)); return `const [${names}]`; });
    text = text.replace(/^export (const \{([^}]+)\} =)/gm, (_, whole, names) => { gives.push(...names.split(',').map((one) => one.split(':').at(-1).trim())); return whole; });
    text = text.replace(/^export \{([^}]*)\};$/gm, (_, names) => { gives.push(...pairs(names).map(({ name, as }) => `${as}: ${name}`)); return ''; });
    const left = /^(?:import|export)\b.*$/m.exec(text);
    if (left) throw new Error(`${path} says ${left[0]}, which this does not know`);
    out.push(`${ITS}['${path}'] = await (async () => {\n${text.replace(/^[ \t]+$/gm, '').replace(/\n{2,}/g, '\n').trim()}\nreturn { ${gives.join(', ')} };\n})();`);
    done.set(path, true);
  }
  for (const path of Object.values(PARTS)) take(path);
  return `const ${ITS} = {};\n${out.join('\n')}\n${Object.entries(PARTS).map(([name, path]) => `export const ${name} = ${ITS}['${path}'].${name};`).join('\n')}\n`;
}
/** Where the program of this version lies. */
export const PROGRAMS = 'test/saved/programs';
export function keepProgram(root, version, into = root) {
  mkdirSync(join(into, PROGRAMS), { recursive: true });
  writeFileSync(join(into, PROGRAMS, `${version}.mjs`), `// The program of version ${version}, as test/program.mjs put it together. Nobody edits it.\n${programOf(root)}`);
}
/** Opens it, and says which of its parts nobody could run. A kept program is needed only once the next version stands, and then it is late to find out. */
export async function lacksIn(root, version) {
  const program = await import(pathToFileURL(join(root, PROGRAMS, `${version}.mjs`)).href);
  return Object.keys(PARTS).filter((name) => typeof program[name] !== 'function');
}

const [folder, version] = process.argv.slice(2);
if (process.argv[1]?.endsWith('program.mjs') && folder && version) keepProgram(folder, version, dirname(import.meta.dirname));
