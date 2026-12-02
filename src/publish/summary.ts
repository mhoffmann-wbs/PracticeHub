import type { Quiz } from '../content/quiz/model';

// The description of a content pull request: what changed, checked how, by whom.

export function quizChanges(before: Quiz | undefined, after: Quiz): string[] {
  if (!before) return [`New quiz with ${after.questions.length} questions.`];
  const old = new Map(before.questions.map((q) => [q.id, JSON.stringify(q)]));
  const now = new Map(after.questions.map((q) => [q.id, JSON.stringify(q)]));
  const added = [...now.keys()].filter((id) => !old.has(id)).length;
  const removed = [...old.keys()].filter((id) => !now.has(id)).length;
  const changed = [...now.keys()].filter((id) => old.has(id) && old.get(id) !== now.get(id)).length;
  const lines: string[] = [];
  if (JSON.stringify(before.meta) !== JSON.stringify(after.meta) || before.intro !== after.intro) lines.push('Quiz details changed (title, tags, settings or introduction).');
  if (added) lines.push(`${added} question(s) added.`);
  if (changed) lines.push(`${changed} question(s) changed.`);
  if (removed) lines.push(`${removed} question(s) removed (their old answers and progress no longer count).`);
  if (before.questions.map((q) => q.id).join() !== after.questions.map((q) => q.id).join() && !added && !removed) lines.push('Questions reordered.');
  return lines.length ? lines : ['No changes to questions.'];
}

export function pullRequestBody({
  changes,
  note,
  author,
  link,
  files,
  reports = [],
}: {
  changes: string[];
  note?: string;
  author: string;
  link?: string;
  files: string[];
  /** Problem reports the change answers (reports/{id} in Firestore). */
  reports?: readonly string[];
}): string {
  return [
    note?.trim() ? `${note.trim()}\n` : '',
    '### Changes',
    ...changes.map((c) => `- ${c}`),
    '',
    ...(reports.length ? ['### Problem reports', `Answers ${reports.map((id) => `\`${id}\``).join(', ')}; set them to fixed in the Reports inbox once this is merged.`, ''] : []),
    '### Files',
    ...files.map((f) => `- \`${f}\``),
    '',
    `Validated in the app before publishing (same checks as \`npm run content:check\`).${link ? ` After merging: ${link}` : ''}`,
    '',
    `Published from PracticeHub by @${author}.`,
  ]
    .filter((line, i, all) => !(line === '' && all[i - 1] === ''))
    .join('\n');
}
