// Titles for prep-app ids (docs/plan/09-flashcards.md): the prep apps describe their exam in
// src/content/blueprint.ts, next to their flashcards. That file is read as text, never run; ids and
// titles are taken from the shapes the apps use:
//   { id: '2.2.1', title: 'Create loops using `while`', … }      objects (also with numeric ids)
//   task('1.1', 'Define the benefits…', ['bullet', …], [ … ])     helper calls; the strings in their
//                                                                 array arguments are numbered 1.1.1, 1.1.2, …
//   '2.2': 'Iterative Execution'  /  x: 'Extras'                  records
// The first title found for an id wins.

type Token = { kind: 'string' | 'number' | 'name' | 'punct'; text: string };

const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0' };

/** Strings (template literals without `${}`), numbers, names and punctuation; comments and regex literals dropped. */
function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  // A "/" starts a regex literal where a value is expected, else it divides.
  const valueExpected = () => {
    const last = tokens[tokens.length - 1];
    return !last || (last.kind === 'punct' && !')]}`'.includes(last.text)) || (last.kind === 'name' && /^(return|typeof|case|in|of)$/.test(last.text));
  };
  let i = 0;
  while (i < source.length) {
    const ch = source[i]!;
    if (/\s/.test(ch)) i++;
    else if (source.startsWith('//', i)) i = source.indexOf('\n', i) === -1 ? source.length : source.indexOf('\n', i);
    else if (source.startsWith('/*', i)) i = source.indexOf('*/', i + 2) === -1 ? source.length : source.indexOf('*/', i + 2) + 2;
    else if (ch === '"' || ch === "'" || ch === '`') {
      let text = '';
      let plain = true;
      let j = i + 1;
      for (; j < source.length && source[j] !== ch; j++) {
        if (source[j] === '\\') text += ESCAPES[source[++j]!] ?? source[j];
        else {
          if (ch === '`' && source.startsWith('${', j)) plain = false;
          text += source[j];
        }
      }
      // A template with ${} isn't a literal; it stands as punctuation so no pattern matches it.
      tokens.push(plain ? { kind: 'string', text } : { kind: 'punct', text: '`' });
      i = j + 1;
    } else if (ch === '/' && valueExpected()) {
      let j = i + 1;
      for (let inClass = false; j < source.length && (inClass || source[j] !== '/') && source[j] !== '\n'; j++) {
        if (source[j] === '\\') j++;
        else if (source[j] === '[') inClass = true;
        else if (source[j] === ']') inClass = false;
      }
      i = j + 1;
      while (i < source.length && /\w/.test(source[i]!)) i++;
    } else if (/\d/.test(ch)) {
      const m = /^[\w.]+/.exec(source.slice(i, i + 64))![0];
      tokens.push({ kind: 'number', text: m });
      i += m.length;
    } else if (/[A-Za-z_$]/.test(ch)) {
      const m = /^[\w$]+/.exec(source.slice(i, i + 256))![0];
      tokens.push({ kind: 'name', text: m });
      i += m.length;
    } else {
      tokens.push({ kind: 'punct', text: ch });
      i++;
    }
  }
  return tokens;
}

const isId = (text: string) => /^[\w.]+$/.test(text);

/** Id → title, from the text of a prep app's blueprint.ts. */
export function blueprintTitles(source: string): Map<string, string> {
  const tokens = tokenize(source);
  const titles = new Map<string, string>();
  const add = (id: string, title: string) => {
    if (isId(id) && title.trim() && !titles.has(id)) titles.set(id, title.trim());
  };
  const is = (i: number, kind: Token['kind'], text?: string) => tokens[i]?.kind === kind && (text === undefined || tokens[i]!.text === text);

  for (let i = 0; i < tokens.length; i++) {
    // { id: '1.1', title: '…' }
    if (is(i, 'name', 'id') && is(i + 1, 'punct', ':') && (is(i + 2, 'string') || is(i + 2, 'number')) && is(i + 3, 'punct', ',') && is(i + 4, 'name', 'title') && is(i + 5, 'punct', ':') && is(i + 6, 'string')) {
      add(tokens[i + 2]!.text, tokens[i + 6]!.text);
      continue;
    }
    // task('1.1', '…', ['bullet', …], …): ids need a digit, so other calls with two strings don't count.
    if (is(i, 'name') && is(i + 1, 'punct', '(') && is(i + 2, 'string') && /\d/.test(tokens[i + 2]!.text) && is(i + 3, 'punct', ',') && is(i + 4, 'string')) {
      const id = tokens[i + 2]!.text;
      add(id, tokens[i + 4]!.text);
      // Strings directly inside the call's array arguments, numbered across them.
      const open: string[] = [];
      let n = 0;
      for (let j = i + 5; j < tokens.length; j++) {
        const tok = tokens[j]!;
        if (tok.kind === 'punct' && '([{'.includes(tok.text)) open.push(tok.text);
        else if (tok.kind === 'punct' && ')]}'.includes(tok.text)) {
          if (!open.length) break;
          open.pop();
        } else if (tok.kind === 'string' && open.length === 1 && open[0] === '[') add(`${id}.${++n}`, tok.text);
      }
      continue;
    }
    // '1.1': '…' or x: '…' as a record entry
    if ((is(i, 'string') || is(i, 'name')) && is(i - 1, 'punct') && '{,'.includes(tokens[i - 1]!.text) && is(i + 1, 'punct', ':') && is(i + 2, 'string')) {
      add(tokens[i]!.text, tokens[i + 2]!.text);
    }
  }
  return titles;
}

/** A blueprint title as plain text for a subtopic or group name: no code marks, no final full stop. */
export const plainTitle = (title: string) =>
  title
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.$/, '');
