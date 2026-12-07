import { stringify } from 'yaml';
import { optionId } from './ids.ts';
import { isScorable, type Question, type Quiz, type QuizMeta } from './model.ts';

// Quiz → Markdown, the inverse of parse.ts (parseQuiz(serializeQuiz(q)) gives q back). Used by the
// Mentimeter importer, the editor, downloads and share links, so they all produce the repo format.

// lineWidth 0: never fold long strings over several lines (the front matter is written line by line).
const scalar = (value: unknown) => stringify(value, { lineWidth: 0 }).trimEnd();
const list = (values: readonly unknown[]) => `[${values.map(scalar).join(', ')}]`;

function frontMatter(meta: QuizMeta): string {
  const lines: string[] = [`id: ${scalar(meta.id)}`, `title: ${scalar(meta.title)}`];
  if (meta.description) lines.push(`description: ${scalar(meta.description)}`);
  lines.push(`courses: ${list(meta.courses)}`, `topics: ${list(meta.topics)}`);
  if (meta.lang) lines.push(`lang: ${meta.lang}`);
  if (meta.translationOf) lines.push(`translationOf: ${meta.translationOf}`);
  if (meta.set) lines.push(`set: ${meta.set}`);
  if (meta.order !== undefined) lines.push(`order: ${meta.order}`);
  if (meta.visibility !== 'public') lines.push(`visibility: ${meta.visibility}`);
  if (meta.authors.length) lines.push(`authors: ${list(meta.authors)}`);
  if (meta.modes.length !== 3) lines.push(`modes: ${list(meta.modes)}`);
  if (!meta.shuffleOptions) lines.push('shuffleOptions: false');
  if (meta.timePerQuestion !== 30) lines.push(`timePerQuestion: ${meta.timePerQuestion}`);
  if (meta.passPercent !== undefined) lines.push(`passPercent: ${meta.passPercent}`);
  return `---\n${lines.join('\n')}\n---\n`;
}

const attrValue = (value: string | number) => (/^[^\s"{}]+$/.test(String(value)) ? String(value) : `"${String(value).replace(/"/g, "'")}"`);

function heading(q: Question): string {
  const typeClass = q.type === 'single' && !q.options.some((o) => o.correct) ? 'poll' : q.type;
  const attrs: string[] = [`#${q.id}`, `.${typeClass}`, ...(q.hidden ? ['.hidden'] : [])];
  const add = (name: string, value: string | number | undefined) => value !== undefined && attrs.push(`${name}=${attrValue(value)}`);
  if (isScorable(q) ? q.points !== 1 : q.points !== 1 && q.type !== 'info') add('points', q.points);
  add('time', q.time);
  if (q.topics?.length) add('topics', q.topics.join(','));
  if (q.type === 'wordcloud' && q.max !== 3) add('max', q.max);
  if (q.type === 'scale') {
    if (q.min !== 1) add('min', q.min);
    if (q.max !== 5) add('max', q.max);
    add('low', q.low);
    add('high', q.high);
  }
  if ((q.type === 'multi' || q.type === 'rank') && q.scoring === 'partial') add('scoring', 'partial');
  return `## ${q.title.replace(/\s*\n\s*/g, ' ')} {${attrs.join(' ')}}`;
}

/** An option's text, with its id when that no longer follows from the text (the text was edited). */
const withId = (o: { id: string; text: string }) => (o.id === optionId(o.text) ? o.text : `${o.text} {#${o.id}}`);

function question(q: Question): string {
  const parts = [heading(q)];
  if (q.body.trim()) parts.push(q.body.trim());
  switch (q.type) {
    case 'single':
    case 'multi':
      parts.push(q.options.map((o) => `- [${o.correct ? 'x' : ' '}] ${withId(o)}`).join('\n'));
      break;
    case 'rank':
      parts.push(q.items.map((item, i) => (q.ordered ? `${i + 1}. ${withId(item)}` : `- ${withId(item)}`)).join('\n'));
      break;
    case 'text':
      parts.push(`accept: ${q.accept.join(' | ')}`);
      break;
    case 'number':
      parts.push(`answer: ${q.answer}${q.tolerance ? ` ± ${q.tolerance}` : ''}`);
      break;
  }
  if ('explanation' in q && q.explanation) parts.push(q.explanation.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n'));
  return parts.join('\n\n');
}

export function serializeQuiz(quiz: Quiz): string {
  const sections = [frontMatter(quiz.meta)];
  if (quiz.intro.trim()) sections.push(`${quiz.intro.trim()}\n`);
  sections.push(quiz.questions.map(question).join('\n\n') + '\n');
  return sections.join('\n');
}
