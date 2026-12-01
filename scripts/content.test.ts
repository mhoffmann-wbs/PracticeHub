import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildContent } from '../src/content/build.ts';
import { formatIssue } from '../src/content/issues.ts';
import { readContentFiles } from './contentFiles.ts';

// The content committed in content/ must always build cleanly (CI also runs `npm run content:check`).
describe('repository content', () => {
  it('builds without errors or warnings', () => {
    const { issues, catalog } = buildContent(readContentFiles(resolve('content')));
    expect(issues.map(formatIssue)).toEqual([]);
    expect(catalog?.entries.length).toBeGreaterThan(0);
  });
});

describe('content/README.md', () => {
  it('shows a quiz example that is valid', async () => {
    const { readFileSync } = await import('node:fs');
    const { parseQuiz } = await import('../src/content/quiz/parse.ts');
    const readme = readFileSync('content/README.md', 'utf8');
    const example = /## Quizzes[\s\S]*?````markdown\n([\s\S]*?)\n````/.exec(readme)?.[1];
    expect(example).toBeDefined();
    const { quiz, issues } = parseQuiz(`---\nid: readme\ntitle: README\ncourses: [data-science]\n---\n${example}`, 'README');
    expect(issues).toEqual([]);
    expect(quiz?.questions.map((q) => q.type)).toEqual(['info', 'single', 'multi', 'single', 'wordcloud', 'scale', 'rank', 'text', 'number']);
  });
});
