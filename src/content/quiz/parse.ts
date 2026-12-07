import type { Issue } from '../issues.ts';
import { eachLine, splitFrontMatter, splitSections, type MarkdownSection } from '../markdown.ts';
import { parseYaml } from '../yaml.ts';
import { optionId } from './ids.ts';
import { QUESTION_TYPES, quizDraftFrontMatterSchema, quizFrontMatterSchema, type Question, type Quiz } from './model.ts';

// Markdown → Quiz. The format is documented in content/README.md. Every problem becomes an issue
// with the file line; the quiz is returned only when there are no errors.

const TYPE_CLASSES = [...QUESTION_TYPES, 'poll'] as const;

export interface ParseOptions {
  /** Editor drafts: allow a quiz without courses yet (the editor asks for one when saving). */
  draft?: boolean;
}

export function parseQuiz(text: string, file: string, { draft = false }: ParseOptions = {}): { quiz?: Quiz; issues: Issue[]; lineOf?: (path: (string | number)[]) => number } {
  const issues: Issue[] = [];
  const split = splitFrontMatter(text);
  if (split.data === null) {
    issues.push({ severity: 'error', file, line: 1, message: 'missing front matter (a --- block with id, title, courses, ...)' });
    return { issues };
  }
  const fm = parseYaml(split.data, draft ? quizDraftFrontMatterSchema : quizFrontMatterSchema, file, split.dataStartLine);
  issues.push(...fm.issues);

  const { intro, sections } = splitSections(split.body, split.bodyStartLine);
  const questions: Question[] = [];
  const ids = new Set<string>();
  for (const section of sections) {
    const q = parseQuestion(section, file, issues);
    if (!q) continue;
    if (ids.has(q.id)) issues.push({ severity: 'error', file, line: section.line, message: `duplicate question id "${q.id}"` });
    ids.add(q.id);
    questions.push(q);
  }
  if (sections.length === 0) issues.push({ severity: 'error', file, line: split.bodyStartLine, message: 'no questions (each question is a "## " heading)' });

  if (!fm.data || issues.some((i) => i.severity === 'error')) return { issues, lineOf: fm.lineOf };
  return { quiz: { meta: fm.data, intro: intro.trim(), questions }, issues, lineOf: fm.lineOf };
}

const NUMBER = /^-?\d+(?:\.\d+)?$/;

function parseQuestion(section: MarkdownSection, file: string, issues: Issue[]): Question | undefined {
  const error = (message: string, line = section.line) => issues.push({ severity: 'error', file, line, message });
  const warn = (message: string, line = section.line) => issues.push({ severity: 'warning', file, line, message });

  const typeClass = section.classes.find((c): c is (typeof TYPE_CLASSES)[number] => (TYPE_CLASSES as readonly string[]).includes(c));
  if (!typeClass) return void error(`question "${section.text}" needs a type: {#id .single}, .multi, .poll, .wordcloud, .scale, .rank, .text, .number or .info`);
  if (!section.id) return void error(`question "${section.text}" has no id; run \`npm run content:ids\``);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(section.id)) return void error(`question id "${section.id}" may only use lowercase letters, digits and dashes`);
  if (!section.text) return void error('question text is empty');
  const type = typeClass === 'poll' ? 'single' : typeClass;

  const numberAttr = (name: string, fallback?: number): number | undefined => {
    const raw = section.attrs[name];
    if (raw === undefined) return fallback;
    if (!NUMBER.test(raw)) {
      error(`${name}=${raw} is not a number`);
      return fallback;
    }
    return Number(raw);
  };

  // Sort the section's lines into body, explanation, list items and directives.
  const body: string[] = [];
  const explanation: string[] = [];
  const tasks: { checked: boolean; text: string; line: number }[] = [];
  const ordered: { text: string; line: number }[] = [];
  const bullets: { text: string; line: number }[] = [];
  let accept: string[] | undefined;
  let answer: string | undefined;
  eachLine(section.body, (line, index, kind) => {
    const lineNo = section.bodyStartLine + index;
    if (kind !== 'text') return void body.push(line);
    let m: RegExpExecArray | null;
    if ((m = /^>\s?(.*)$/.exec(line))) explanation.push(m[1] ?? '');
    else if ((m = /^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/.exec(line))) tasks.push({ checked: m[1] !== ' ', text: (m[2] ?? '').trim(), line: lineNo });
    else if (type === 'rank' && (m = /^\s*\d+[.)]\s+(.*)$/.exec(line))) ordered.push({ text: (m[1] ?? '').trim(), line: lineNo });
    else if (type === 'rank' && (m = /^\s*[-*+]\s+(.*)$/.exec(line))) bullets.push({ text: (m[1] ?? '').trim(), line: lineNo });
    else if (type === 'text' && (m = /^accept:\s*(.*)$/i.exec(line))) accept = (m[1] ?? '').split('|').map((a) => a.trim()).filter(Boolean);
    else if (type === 'number' && (m = /^answer:\s*(.*)$/i.exec(line))) answer = (m[1] ?? '').trim();
    else body.push(line);
  });

  // An option or item keeps the id it had before its text was edited: "text {#o-1a2b3c}".
  const withId = (text: string) => {
    const m = /^(.*?)\s*\{#(o-[a-z0-9]+)\}$/.exec(text);
    return m ? { id: m[2]!, text: m[1]! } : { id: optionId(text), text };
  };

  const scorableDefault = 1;
  const topics = section.attrs.topics?.split(',').map((t) => t.trim()).filter(Boolean);
  const common = {
    id: section.id,
    title: section.text,
    body: trimBlankLines(body.join('\n')),
    points: numberAttr('points', scorableDefault) ?? scorableDefault,
    ...(section.attrs.time !== undefined ? { time: numberAttr('time') } : {}),
    ...(topics?.length ? { topics } : {}),
    ...(section.classes.includes('hidden') ? { hidden: true } : {}),
  };
  const expl = explanation.length ? { explanation: explanation.join('\n').trim() } : {};
  const scoring = section.attrs.scoring === 'partial' ? ('partial' as const) : ('all' as const);
  if (section.attrs.scoring && !['partial', 'all'].includes(section.attrs.scoring)) error(`scoring=${section.attrs.scoring}: use scoring=partial or leave it out`);
  if (tasks.length && type !== 'single' && type !== 'multi') warn(`answer options ("- [ ]") are ignored in a .${typeClass} question`, tasks[0]?.line);

  switch (type) {
    case 'info':
      return { ...common, type };
    case 'single':
    case 'multi': {
      if (tasks.length < 2) return void error(`.${typeClass} needs at least two options ("- [x] right", "- [ ] wrong")`);
      const options = tasks.map((t) => ({ ...withId(t.text), correct: t.checked }));
      const seen = new Set<string>();
      for (const [i, o] of options.entries()) {
        if (seen.has(o.id) || seen.has(optionId(o.text))) error(`option "${o.text}" appears twice`, tasks[i]?.line);
        seen.add(o.id).add(optionId(o.text));
      }
      const correct = options.filter((o) => o.correct).length;
      if (typeClass === 'poll' && correct) error('a .poll has no correct answer: use "- [ ]" for every option, or .single');
      if (type === 'single' && correct > 1) error('.single allows one correct option; use .multi for several');
      return { ...common, type, options, scoring, ...expl };
    }
    case 'wordcloud': {
      const max = numberAttr('max', 3) ?? 3;
      if (max < 1 || max > 10) error('max= must be between 1 and 10');
      return { ...common, type, max };
    }
    case 'scale': {
      const min = numberAttr('min', 1) ?? 1;
      const max = numberAttr('max', 5) ?? 5;
      if (!(min < max) || !Number.isInteger(min) || !Number.isInteger(max)) error('a .scale needs whole numbers min < max');
      return { ...common, type, min, max, ...(section.attrs.low ? { low: section.attrs.low } : {}), ...(section.attrs.high ? { high: section.attrs.high } : {}) };
    }
    case 'rank': {
      if (ordered.length && bullets.length) return void error('use either a numbered list (correct order) or a bulleted list (opinion, no right order)');
      const list = ordered.length ? ordered : bullets;
      if (list.length < 2) return void error('.rank needs at least two items: a numbered list in the correct order, or a bulleted list');
      return { ...common, type, items: list.map((i) => withId(i.text)), ordered: ordered.length > 0, scoring, ...expl };
    }
    case 'text':
      if (!accept?.length) return void error('.text needs the accepted answers: "accept: inertia | WCSS"');
      return { ...common, type, accept, ...expl };
    case 'number': {
      const m = answer && /^(-?\d+(?:\.\d+)?)\s*(?:(?:±|\+-|\+\/-)\s*(\d+(?:\.\d+)?))?$/.exec(answer);
      if (!m) return void error('.number needs "answer: 42" or "answer: 3.5 ± 0.1"');
      return { ...common, type, answer: Number(m[1]), tolerance: Number(m[2] ?? 0), ...expl };
    }
  }
}

function trimBlankLines(text: string): string {
  const lines = text.split('\n');
  while (lines.length && !lines[0]?.trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1]?.trim()) lines.pop();
  return lines.join('\n');
}
