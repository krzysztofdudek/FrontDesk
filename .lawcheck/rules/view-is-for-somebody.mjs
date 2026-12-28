// Whatever leaves the server is made by a view, for one person. `Seer` is given out by one file, and only after it asked
// what that person may see; so a view that takes it cannot be made without the question.
import { GIVES, GIVES_ALL, MAY, SEER, SEES_ALL } from './lib/project.mjs';
import { child, takenFrom, textIn, walk } from './lib/tree.mjs';

const FUNCTIONS = ['function_declaration', 'arrow_function', 'function_expression'];
/** Where the name of the type stands: it takes one, or it makes one. */
const MEANS = { required_parameter: 'taken', optional_parameter: 'taken', import_specifier: 'taken', export_specifier: 'taken', property_signature: 'taken', type_alias_declaration: 'taken', variable_declarator: 'made', as_expression: 'made', satisfies_expression: 'made', type_assertion: 'made' };

const bare = (node) => ['await_expression', 'parenthesized_expression'].includes(node?.type) ? bare(node.children.find(({ named }) => named)) : node;
/** What a function gives back, without what the functions inside it give back. */
function resultsOf(one) {
  const body = child(one, 'body');
  if (body?.type !== 'statement_block') return [body];
  const inside = (node) => FUNCTIONS.includes(node.type) || node.type === 'method_definition' ? [] : node.type === 'return_statement' ? [node.children.find(({ named }) => named)].filter(Boolean) : node.children.flatMap(inside);
  return body.children.flatMap(inside);
}
/** Each way out of the desk ends in a view, or gives nothing back. */
function given(all, text, views) {
  const judge = (made, name) => {
    if (!FUNCTIONS.includes(made?.type) && made?.type !== 'method_definition') return [{ line: made?.line, message: `gives out ${name} as it is; write a function that ends in a view` }];
    return resultsOf(made).map(bare).flatMap((result) => {
      if (result?.type === 'ternary_expression') return ['consequence', 'alternative'].flatMap((side) => ends(child(result, side), name));
      return ends(result, name);
    });
  };
  const ends = (raw, name) => {
    const result = bare(raw);
    if (result?.type === 'object') return result.children.filter(({ named }) => named).flatMap((one) => one.type === 'pair' ? judge(child(one, 'value'), text(child(one, 'key'))) : one.type === 'method_definition' ? judge(one, text(child(one, 'name'))) : one.type === 'comment' ? [] : [{ line: one.line, message: `gives out ${text(one).slice(0, 30)} as it is; write a function that ends in a view` }]);
    return result?.type === 'call_expression' && views.includes(text(child(result, 'function'))) ? [] : [{ line: result?.line, message: `gives out what no view made, in ${name}; end it in a view, which asks for whom it is` }];
  };
  return all.filter(({ node }) => node.type === 'export_statement').flatMap(({ node }) => {
    const made = child(node, 'declaration');
    if (made?.type === 'function_declaration') return judge(made, text(child(made, 'name')));
    return (made?.type === 'lexical_declaration' ? made.children : []).filter((one) => one.type === 'variable_declarator').flatMap((one) => judge(child(one, 'value'), text(child(one, 'name'))));
  });
}

/** Where a whole desk goes out no area is asked for, so nothing but the right stands in the way: the function is one choice, and without the right it gives null. */
function closedToOthers(one, first, text, fromPeople) {
  const [body, returned] = [child(one, 'body'), resultsOf(one)];
  const does = body?.type === 'statement_block' ? body.children.filter(({ named, type }) => named && type !== 'comment') : [];
  const made = does.length > 1 ? null : bare(returned[0]);
  const asks = made?.type === 'ternary_expression' ? bare(child(made, 'condition')) : null;
  if (asks?.type !== 'call_expression' || !fromPeople.includes(GIVES_ALL.asks)) return false;
  const given = child(asks, 'arguments')?.children.filter(({ named }) => named).map(text) ?? [];
  return text(child(asks, 'function')) === GIVES_ALL.asks && given.length === 2 && given[0] === text(child(first, 'pattern')) && given[1] === `'${GIVES_ALL.right}'` && text(child(made, 'alternative')) === 'null';
}

export async function check({ files: [file] }) {
  const { root } = await file.tree();
  const text = textIn(file);
  const all = [...walk(root)];
  const out = [];
  const parents = new Map(all.map(({ node, parent }) => [node, parent]));
  const views = await takenFrom(file, (path) => /\/views\//.test(path));
  if (file.path !== MAY) for (const { node } of all) {
    const self = (how) => out.push({ line: node.line, message: `makes a ${SEER} by itself${how}; only ${MAY} says what somebody may see` });
    if (node.type === 'type_identifier' && text(node) === SEER) {
      let [one, below] = [parents.get(node), node];
      while (one && !MEANS[one.type] && below.field !== 'return_type') [one, below] = [parents.get(one), one];
      if (below.field === 'return_type' || MEANS[one?.type] === 'made') self('');
    }
    if (!file.path.startsWith('src/people/') && node.type === 'pair' && text(child(node, 'key')) === SEES_ALL && text(child(node, 'value')) !== 'false') out.push({ line: node.line, message: `says by itself that somebody sees everything (${SEES_ALL}); hand on the person that the area people knows` });
    if (node.type === 'call_expression' && views.includes(text(child(node, 'function'))) && child(node, 'arguments')?.children.find(({ named }) => named)?.type === 'object') self(', out of an object');
  }
  if (file.path === GIVES) out.push(...given(all, text, views));
  if (!/\/views\//.test(file.path)) return out;
  const fromPeople = GIVES_ALL.views.test(file.path) ? await takenFrom(file, (path) => path === 'src/people/offers.ts') : [];
  for (const { node } of all.filter(({ node: one }) => one.type === 'export_statement')) {
    const made = child(node, 'declaration');
    const given = made?.type === 'function_declaration' ? [made] : (made?.children ?? []).filter((one) => one.type === 'variable_declarator').map((one) => child(one, 'value')).filter((one) => FUNCTIONS.includes(one?.type));
    if (!made) { out.push({ line: node.line, message: 'passes something on; a view is a function of its own that takes the Seer first' }); continue; }
    if (!given.length && made.type === 'lexical_declaration') out.push({ line: node.line, message: `gives out a value for everybody; make it a function that takes the ${SEER} first` });
    for (const one of given) {
      const first = child(one, 'parameters')?.children.find(({ named }) => named);
      if (!new RegExp(`:\\s*${SEER}$`).test(text(first))) out.push({ line: one.line, message: `makes something that leaves the server and does not say for whom; its first parameter is a ${SEER}` });
      else if (GIVES_ALL.views.test(file.path) && !closedToOthers(one, first, text, fromPeople)) out.push({ line: one.line, message: `gives out what belongs to every area; write it as ${GIVES_ALL.asks}(<the ${SEER}>, '${GIVES_ALL.right}') ? … : null` });
    }
  }
  return out;
}
