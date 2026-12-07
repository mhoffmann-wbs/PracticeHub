import { describe, expect, it } from 'vitest';
import type { Catalog, CatalogEntry } from '../content/schema';
import { AlreadyDeletedError, deletionChanges, planDeletion } from './deletion';
import type { GitHub } from './github';

const entry = (type: string, id: string, source: string, extra: Partial<CatalogEntry> = {}): CatalogEntry => ({
  key: `${type}:${id}`,
  type,
  id,
  title: `Title ${id}`,
  courses: [],
  topics: [],
  lang: 'en',
  visibility: 'public',
  excerpt: '',
  source,
  ...extra,
});

const quiz = entry('quiz', 'stats', 'quizzes/stats.md');
const quizDe = entry('quiz', 'stats-de', 'quizzes/stats-de.md', { lang: 'de', translationOf: 'stats' });
const pack = entry('cards', 'linux', 'flashcards/linux/pack.md');
const warmup = entry('warmup', 'w1', 'warmups/w1.md', { dataset: 'museum' });
const warmup2 = entry('warmup', 'w2', 'warmups/w2.md', { dataset: 'museum' });
const solo = entry('warmup', 'w3', 'warmups/w3.md', { dataset: 'food' });
const catalog = { entries: [quiz, quizDe, pack, warmup, warmup2, solo], deleted: [] } as unknown as Catalog;

/** A repository on main: its files, read through the two calls deletions use. */
function repo(files: Record<string, string>): GitHub {
  return {
    getFile: async (path: string) => (path in files ? { text: files[path]!, sha: 'sha' } : undefined),
    listFilesDeep: async (path: string) => Object.keys(files).filter((f) => f.startsWith(`${path}/`)).sort(),
  } as unknown as GitHub;
}

describe('planDeletion', () => {
  it('takes an original quiz with its translations, a translation alone', () => {
    expect(planDeletion(catalog, quiz).entries).toEqual([quiz, quizDe]);
    expect(planDeletion(catalog, quizDe).entries).toEqual([quizDe]);
  });

  it('offers a warmup dataset only when no other warmup uses it', () => {
    expect(planDeletion(catalog, warmup).dataset).toBeUndefined();
    expect(planDeletion(catalog, solo).dataset).toBe('food');
  });
});

describe('deletionChanges', () => {
  const today = '2026-12-07';

  it('deletes a quiz, its translation and their images, and lists both in deleted.yml', async () => {
    const github = repo({
      'content/quizzes/stats.md': 'q',
      'content/quizzes/stats-de.md': 'q',
      'content/quizzes/images/stats/a.png': '',
      'content/quizzes/images/stats-de/b.png': '',
      'content/quizzes/images/statsx/c.png': '',
      'content/deleted.yml': '# list\n',
    });
    const { files, changes } = await deletionChanges(github, planDeletion(catalog, quiz), { withDataset: false, today });
    expect(files.map((f) => [f.path, f.content === null ? null : 'text'])).toEqual([
      ['content/quizzes/images/stats-de/b.png', null],
      ['content/quizzes/images/stats/a.png', null],
      ['content/quizzes/stats-de.md', null],
      ['content/quizzes/stats.md', null],
      ['content/deleted.yml', 'text'],
    ]);
    expect(files.at(-1)!.content).toBe('# list\n- key: quiz:stats\n  title: Title stats\n  deleted: 2026-12-07\n- key: quiz:stats-de\n  title: Title stats-de\n  deleted: 2026-12-07\n');
    expect(changes[1]).toBe('Deleted quiz `stats-de` (Title stats-de), a translation of `stats`.');
  });

  it('deletes a whole pack folder, and a dataset only when asked', async () => {
    const files = { 'content/flashcards/linux/pack.md': '', 'content/flashcards/linux/a.md': '', 'content/flashcards/linux/images/x.png': '', 'content/warmups/w3.md': '', 'content/datasets/food/dataset.yml': '', 'content/datasets/food/food.csv': '' };
    const packChanges = await deletionChanges(repo(files), planDeletion(catalog, pack), { withDataset: false, today });
    expect(packChanges.files.map((f) => f.path)).toEqual(['content/flashcards/linux/a.md', 'content/flashcards/linux/images/x.png', 'content/flashcards/linux/pack.md', 'content/deleted.yml']);
    expect(packChanges.files.at(-1)!.content).toMatch(/^# Items deleted/);

    const without = await deletionChanges(repo(files), planDeletion(catalog, solo), { withDataset: false, today });
    expect(without.files.map((f) => f.path)).toEqual(['content/warmups/w3.md', 'content/deleted.yml']);
    const withData = await deletionChanges(repo(files), planDeletion(catalog, solo), { withDataset: true, today });
    expect(withData.files.map((f) => f.path)).toEqual(['content/datasets/food/dataset.yml', 'content/datasets/food/food.csv', 'content/warmups/w3.md', 'content/deleted.yml']);
    expect(withData.changes).toContain('Deleted dataset `food`, which no other warmup used.');
  });

  it('refuses when the files are gone, and lists an item only once', async () => {
    await expect(deletionChanges(repo({}), planDeletion(catalog, warmup), { withDataset: false, today })).rejects.toBeInstanceOf(AlreadyDeletedError);
    const listed = await deletionChanges(repo({ 'content/warmups/w1.md': '', 'content/deleted.yml': '- key: warmup:w1\n  title: T\n  deleted: 2026-12-01\n' }), planDeletion(catalog, warmup), { withDataset: false, today });
    expect(listed.files.map((f) => f.path)).toEqual(['content/warmups/w1.md']);
  });
});
