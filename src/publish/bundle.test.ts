import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { bundleChanges, bundleFileName, MANIFEST, readBundle } from './bundle';

const request = {
  title: 'Update quiz',
  body: 'Body',
  branchHint: 'quiz uml',
  files: [
    { path: 'content/quizzes/a.md', content: 'Größe ✓\n' },
    { path: 'content/flashcards/p/images/a.png', content: null, bytes: new Uint8Array([137, 80, 78, 71]) },
    { path: 'content/quizzes/old.md', content: null },
  ],
};

const manifest = (extra: object = {}) => strToU8(JSON.stringify({ version: 1, title: 'T', body: '', branchHint: 'x', author: 'ann', deletes: [], ...extra }));

describe('publish bundles', () => {
  it('round-trips text, images and deletions with the author', () => {
    const { request: back, author } = readBundle(bundleChanges(request, 'ann'));
    expect(author).toBe('ann');
    expect(back.title).toBe('Update quiz');
    expect(back.branchHint).toBe('quiz uml');
    expect(back.files).toEqual([
      { path: 'content/flashcards/p/images/a.png', content: null, bytes: new Uint8Array([137, 80, 78, 71]) },
      { path: 'content/quizzes/a.md', content: 'Größe ✓\n' },
      { path: 'content/quizzes/old.md', content: null },
    ]);
  });

  it('refuses what isn’t a bundle of content files', () => {
    expect(() => readBundle(new Uint8Array([1, 2, 3]))).toThrow('not a zip');
    expect(() => readBundle(zipSync({ 'content/a.md': strToU8('a') }))).toThrow(MANIFEST);
    expect(() => readBundle(zipSync({ [MANIFEST]: manifest(), '.github/workflows/x.yml': strToU8('x') }))).toThrow('not allowed');
    expect(() => readBundle(zipSync({ [MANIFEST]: manifest(), 'content/../x.md': strToU8('x') }))).toThrow('not allowed');
    expect(() => readBundle(zipSync({ [MANIFEST]: manifest({ deletes: ['package.json'] }) }))).toThrow('deletes');
    expect(() => readBundle(zipSync({ [MANIFEST]: manifest() }))).toThrow('no changes');
    expect(() => readBundle(zipSync({ [MANIFEST]: manifest({ deletes: ['content/a.md'] }), 'content/a.md': strToU8('a') }))).toThrow('both');
    expect(() => readBundle(zipSync({ [MANIFEST]: manifest({ version: 2 }), 'content/a.md': strToU8('a') }))).toThrow('version');
  });

  it('names the download after the change', () => {
    expect(bundleFileName('Quiz: UML & Clustering')).toBe('practicehub-quiz-uml-clustering.zip');
  });
});
