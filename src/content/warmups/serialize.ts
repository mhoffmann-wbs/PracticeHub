import { stringify } from 'yaml';
import { defaultCheck, type CodeLanguage, type Warmup, type WarmupMeta, type WarmupTask } from './model.ts';

// Warmup → Markdown, the inverse of parse.ts (parseWarmup(serializeWarmup(w)) gives w back). Used
// by the importer and the editor, so they produce the repo format.

// lineWidth 0: never fold long strings over several lines (the front matter is written line by line).
const scalar = (value: unknown) => stringify(value, { lineWidth: 0 }).trimEnd();
const list = (values: readonly unknown[]) => `[${values.map(scalar).join(', ')}]`;

export function serializeWarmupFrontMatter(meta: WarmupMeta): string {
  const lines = [`id: ${scalar(meta.id)}`, `title: ${scalar(meta.title)}`];
  if (meta.description) lines.push(`description: ${scalar(meta.description)}`);
  lines.push(`courses: ${list(meta.courses)}`, `topics: ${list(meta.topics)}`);
  if (meta.lang) lines.push(`lang: ${meta.lang}`);
  if (meta.visibility !== 'public') lines.push(`visibility: ${meta.visibility}`);
  if (meta.authors.length) lines.push(`authors: ${list(meta.authors)}`);
  if (meta.language !== 'sql') lines.push(`language: ${meta.language}`);
  if (meta.dataset) lines.push(`dataset: ${meta.dataset}`);
  if (meta.set) lines.push(`set: ${meta.set}`);
  if (meta.series) lines.push(`series: ${meta.series}`);
  if (meta.order !== undefined) lines.push(`order: ${meta.order}`);
  if (meta.packages.length) lines.push(`packages: ${list(meta.packages)}`);
  if (meta.timeout !== undefined) lines.push(`timeout: ${meta.timeout}`);
  return `---\n${lines.join('\n')}\n---\n`;
}

/** A code block whose fence is longer than any run of backticks in the code. */
function fence(code: string, language: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length));
  const ticks = '`'.repeat(longest + 1);
  return `${ticks}${language}\n${code.replace(/\n+$/, '')}\n${ticks}`;
}

function task(t: WarmupTask, language: CodeLanguage): string {
  const attrs = [`#${t.id}`];
  if (t.bonus) attrs.push('.bonus');
  // A "### Check" implies check=assert, as in parse.ts.
  const implied = t.checkCode !== undefined && language === 'python' ? 'assert' : defaultCheck(language, t.solution !== undefined);
  if (t.check === 'variable') attrs.push(`check=variable:${t.variable ?? ''}`);
  else if (t.check !== implied) attrs.push(`check=${t.check}`);
  if (t.tolerance !== undefined) attrs.push(`tolerance=${t.tolerance}`);
  if (t.columns !== 'positions') attrs.push(`columns=${t.columns}`);
  const parts = [`## ${t.title.replace(/\s*\n\s*/g, ' ')} {${attrs.join(' ')}}`];
  if (t.prompt.trim()) parts.push(t.prompt.trim());
  if (t.hint?.trim()) parts.push(`### Hint\n\n${t.hint.trim()}`);
  if (t.starter) parts.push(`### Starter\n\n${fence(t.starter, language)}`);
  if (t.setup) parts.push(`### Setup\n\n${fence(t.setup, language)}`);
  if (t.solution !== undefined) parts.push(`### Solution\n\n${fence(t.solution, language)}`);
  for (const alt of t.alternatives) parts.push(`### Alternative solution\n\n${fence(alt, language)}`);
  if (t.checkCode !== undefined) parts.push(`### Check\n\n${fence(t.checkCode, language)}`);
  return parts.join('\n\n');
}

export function serializeWarmup(w: Warmup): string {
  const head = [w.intro.trim(), ...(w.setup ? [`### Setup\n\n${fence(w.setup, w.meta.language)}`] : [])].filter(Boolean).join('\n\n');
  return `${serializeWarmupFrontMatter(w.meta)}\n${head ? `${head}\n\n` : ''}${w.tasks.map((t) => task(t, w.meta.language)).join('\n\n')}\n`;
}
