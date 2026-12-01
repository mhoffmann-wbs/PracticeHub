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

describe('validation before publishing', () => {
  it('checks a file like the build does, including ids and new topics', async () => {
    const { readFileSync } = await import('node:fs');
    const { validateContentFile } = await import('../src/publish/validate.ts');
    const { catalog } = buildContent(readContentFiles(resolve('tests/fixtures/content')));
    const text = readFileSync('tests/fixtures/content/quizzes/uml-clustering.md', 'utf8');
    expect(validateContentFile('content/quizzes/uml-clustering.md', text, catalog!)).toEqual([]);

    const copy = validateContentFile('content/quizzes/copy.md', text, catalog!);
    expect(copy.map((i) => i.message)).toEqual(['id "uml-clustering" is already used by quizzes/uml-clustering.md']);

    const withNewTopic = text.replace('topics: [machine-learning,', 'topics: [k-means, machine-learning,');
    expect(validateContentFile('content/quizzes/uml-clustering.md', withNewTopic, catalog!).map((i) => i.message)).toEqual(['unknown topic "k-means" (add it to topics.yml)']);
    const newTopic = { id: 'k-means', name: { en: 'KMeans', de: 'KMeans' }, courses: ['data-science'] };
    expect(validateContentFile('content/quizzes/uml-clustering.md', withNewTopic, catalog!, [newTopic])).toEqual([]);
  });
});
