import { describe, expect, it } from 'vitest';
import { SAMPLE } from '../../test/quizSample';
import { parseQuiz } from './parse';
import { splitQuiz } from './split';
import { translationMismatches, withOriginalIds, withOtherAccepts } from './translation';

const parse = (text: string) => parseQuiz(text, 'quizzes/x.md').quiz!;

const original = parse(SAMPLE);
const GERMAN = SAMPLE.replace('id: kmeans-basics', 'id: kmeans-basics-de\nlang: de\ntranslationOf: kmeans-basics')
  .replace('Clustering data into groups', 'Daten in Gruppen einteilen')
  .replace('- [ ] Classification\n- [x] Clustering', '- [ ] Klassifikation\n- [x] Clusteranalyse')
  .replace('1. Choose k\n2. Initialise centroids\n3. Assign points', '1. k wählen\n2. Zentren setzen\n3. Punkte zuordnen')
  .replace('accept: inertia | WCSS', 'accept: Trägheit | inertia');

describe('translations', () => {
  it('accept a translation with the same questions, options and answers', () => {
    expect(translationMismatches(original, parse(GERMAN))).toEqual([]);
  });

  it('report missing and extra questions, other option counts and other correct options', () => {
    const changed = parse(
      GERMAN.replace('{#q-nm01 .number}', '{#q-xx99 .number}')
        .replace('- [ ] Klassifikation\n- [x] Clusteranalyse', '- [x] Klassifikation\n- [ ] Clusteranalyse')
        .replace('- [ ] Python\n- [ ] SQL', '- [ ] Python\n- [ ] SQL\n- [ ] R'),
    );
    expect(translationMismatches(original, changed)).toEqual([
      'question q-71c0: the correct options differ from the original (options are matched by position)',
      'question q-po01: 3 options, the original has 2',
      'question q-nm01: missing (the original "kmeans-basics" has it)',
      'question q-xx99: not in the original "kmeans-basics"',
    ]);
    expect(translationMismatches(original, parse(GERMAN.replace('{#q-71c0 .single points=2', '{#q-71c0 .single points=3')))).toEqual(['question q-71c0: 3 points, the original has 2']);
    expect(translationMismatches(original, parse(GERMAN.replace('{#q-71c0 .single', '{#q-71c0 .single .hidden')))).toEqual(['question q-71c0: hidden, but not in the original']);
  });

  it('give the translation the original ids, so its built quiz and key match the original', () => {
    const german = withOriginalIds(original, parse(GERMAN));
    const de = splitQuiz(german, 'de');
    const en = splitQuiz(original, 'en');
    const ids = (item: typeof de.item) => item.questions.map((q) => ('options' in q ? q.options.map((o) => o.id) : 'items' in q ? q.items.map((o) => o.id) : []));
    expect(ids(de.item)).toEqual(ids(en.item));
    expect(de.key.questions['q-71c0']).toEqual(en.key.questions['q-71c0']);
    expect(de.key.questions['q-rk01']).toEqual(en.key.questions['q-rk01']);
    // The texts stay German.
    expect(de.item.questions.find((q) => q.id === 'q-71c0')).toMatchObject({ options: [{ text: 'Klassifikation' }, { text: 'Clusteranalyse' }] });
  });

  it('let text questions accept every version’s answers', () => {
    const en = splitQuiz(original, 'en').key;
    const de = splitQuiz(withOriginalIds(original, parse(GERMAN)), 'de').key;
    expect(withOtherAccepts(en, [de]).questions['q-tx01']?.accept).toEqual(['inertia', 'WCSS', 'Trägheit']);
    expect(withOtherAccepts(en, [de]).questions['q-71c0']).toBe(en.questions['q-71c0']);
  });
});
