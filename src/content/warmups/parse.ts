import type { z } from 'zod';
import type { Issue } from '../issues.ts';
import { extractFences, splitFrontMatter, splitSections, type MarkdownSection } from '../markdown.ts';
import { parseYaml, type YamlPath } from '../yaml.ts';
import { CHECKS, warmupDraftFrontMatterSchema, warmupFrontMatterSchema, type Check, type Warmup, type WarmupMeta, type WarmupTask } from './model.ts';

// Warmup file → Warmup (format: content/README.md, "Warmups"). serialize.ts is the inverse.

export interface ParsedWarmup {
  warmup?: Warmup;
  issues: Issue[];
  lineOf?: (path: YamlPath) => number;
}

const SECTIONS = ['hint', 'starter', 'setup', 'solution', 'alternative solution'] as const;

/** The code of a `### Starter` (etc.) section: its first code block. */
function codeOf(section: MarkdownSection, file: string, issues: Issue[]): string | undefined {
  const fence = extractFences(section.body, section.bodyStartLine)[0];
  if (!fence) {
    issues.push({ severity: 'error', file, line: section.line, message: `"### ${section.text}" needs a code block (\`\`\`sql … \`\`\`)` });
    return undefined;
  }
  return fence.code;
}

export function parseWarmup(text: string, file: string, { draft = false } = {}): ParsedWarmup {
  const issues: Issue[] = [];
  const split = splitFrontMatter(text);
  if (split.data === null) return { issues: [{ severity: 'error', file, line: 1, message: 'missing front matter (a --- block with id, title, courses, ...)' }] };
  const schema = (draft ? warmupDraftFrontMatterSchema : warmupFrontMatterSchema) as z.ZodType<WarmupMeta>;
  const fm = parseYaml(split.data, schema, file, split.dataStartLine);
  issues.push(...fm.issues);
  if (!fm.data) return { issues, lineOf: fm.lineOf };

  const { intro, sections } = splitSections(split.body, split.bodyStartLine, 2);
  // The intro may hold the warmup's `### Setup`; everything else in it is shown.
  const introParts = splitSections(intro, split.bodyStartLine, 3);
  let setup: string | undefined;
  const introText = [introParts.intro.trim()];
  for (const s of introParts.sections) {
    if (s.text.toLowerCase() === 'setup') setup = codeOf(s, file, issues);
    else introText.push(`### ${s.text}\n${s.body.trim()}`);
  }

  const tasks: WarmupTask[] = [];
  const seen = new Set<string>();
  for (const section of sections) {
    if (!section.id) {
      issues.push({ severity: 'error', file, line: section.line, message: 'task without an id: add {#t-…} to the heading (npm run content:ids does it)' });
      continue;
    }
    if (seen.has(section.id)) issues.push({ severity: 'error', file, line: section.line, message: `task id "${section.id}" is used twice` });
    seen.add(section.id);

    const parts = splitSections(section.body, section.bodyStartLine, 3);
    const task: WarmupTask = { id: section.id, title: section.text, prompt: parts.intro.trim(), starter: '', alternatives: [], check: 'none', columns: 'positions' };
    for (const sub of parts.sections) {
      const name = sub.text.toLowerCase().replace(/s$/, '');
      if (!(SECTIONS as readonly string[]).includes(name)) {
        issues.push({ severity: 'error', file, line: sub.line, message: `unknown section "### ${sub.text}" (use Hint, Starter, Setup, Solution or Alternative solution)` });
        continue;
      }
      if (name === 'hint') task.hint = sub.body.trim();
      else {
        const code = codeOf(sub, file, issues);
        if (code === undefined) continue;
        if (name === 'starter') task.starter = code;
        else if (name === 'setup') task.setup = code;
        else if (name === 'solution') task.solution = code;
        else task.alternatives.push(code);
      }
    }
    if (!task.title) issues.push({ severity: 'error', file, line: section.line, message: 'task without a title' });

    const check = section.attrs.check;
    if (check !== undefined && !(CHECKS as readonly string[]).includes(check)) {
      issues.push({ severity: 'error', file, line: section.line, message: `check must be ${CHECKS.join(', ')}` });
    }
    task.check = (check as Check | undefined) ?? (task.solution !== undefined ? 'result' : 'none');
    if (task.check !== 'none' && task.solution === undefined) issues.push({ severity: 'error', file, line: section.line, message: `check=${task.check} needs a "### Solution"` });
    if (section.attrs.tolerance !== undefined) {
      const tolerance = Number(section.attrs.tolerance);
      if (!(tolerance >= 0)) issues.push({ severity: 'error', file, line: section.line, message: 'tolerance must be a number ≥ 0' });
      else task.tolerance = tolerance;
    }
    if (section.attrs.columns !== undefined) {
      if (section.attrs.columns !== 'names' && section.attrs.columns !== 'positions') issues.push({ severity: 'error', file, line: section.line, message: 'columns must be names or positions' });
      else task.columns = section.attrs.columns;
    }
    tasks.push(task);
  }
  if (!sections.length) issues.push({ severity: 'error', file, line: split.bodyStartLine, message: 'a warmup needs at least one task (a "##" heading)' });

  if (issues.some((i) => i.severity === 'error')) return { issues, lineOf: fm.lineOf };
  return { warmup: { meta: fm.data, intro: introText.filter(Boolean).join('\n\n'), ...(setup ? { setup } : {}), tasks }, issues, lineOf: fm.lineOf };
}
