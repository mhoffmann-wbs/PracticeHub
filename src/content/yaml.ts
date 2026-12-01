import { isNode, LineCounter, parseDocument } from 'yaml';
import type { z } from 'zod';
import type { Issue } from './issues.ts';

export type YamlPath = readonly (string | number)[];

export interface YamlResult<T> {
  data?: T;
  issues: Issue[];
  /** Line in the file of the value at `path` (falls back to the first line of the YAML). */
  lineOf: (path: YamlPath) => number;
}

/**
 * Parses YAML and validates it with `schema`. Issues point at the line of the offending value;
 * `firstLine` is the file line where the YAML starts (2 for front matter after "---").
 */
export function parseYaml<T>(text: string, schema: z.ZodType<T>, file: string, firstLine = 1): YamlResult<T> {
  const lineCounter = new LineCounter();
  const doc = parseDocument(text, { lineCounter, uniqueKeys: true });
  const toFileLine = (offset: number) => firstLine - 1 + lineCounter.linePos(offset).line;

  const lineOf = (path: YamlPath): number => {
    for (let depth = path.length; depth > 0; depth--) {
      const node = doc.getIn(path.slice(0, depth), true);
      if (isNode(node) && node.range) return toFileLine(node.range[0]);
    }
    return firstLine;
  };

  const issues: Issue[] = doc.errors.map((err) => ({
    severity: 'error',
    file,
    line: toFileLine(err.pos[0]),
    // The parser's own "at line X, column Y" counts from the start of the YAML, not the file.
    message: `YAML: ${err.message.split('\n')[0]?.replace(/ at line \d+, column \d+:?$/, '')}`,
  }));
  if (issues.length) return { issues, lineOf };

  const parsed = schema.safeParse(doc.toJS() ?? {});
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.filter((p): p is string | number => typeof p !== 'symbol');
      if (issue.code === 'unrecognized_keys') {
        // Reported on the parent object; point at each unknown key instead.
        for (const key of issue.keys) issues.push({ severity: 'error', file, line: lineOf([...path, key]), message: `unknown field "${[...path, key].join('.')}"` });
        continue;
      }
      const field = path.length ? `"${path.join('.')}": ` : '';
      issues.push({ severity: 'error', file, line: lineOf(path), message: `${field}${issue.message}` });
    }
    return { issues, lineOf };
  }
  return { data: parsed.data, issues, lineOf };
}
