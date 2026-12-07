import { describe, expect, it } from 'vitest';
import { formatIssue } from '../issues';
import { optionId } from './ids';
import { parseQuiz } from './parse';
import { scoreQuestion, scoreQuiz } from './scoring';
import { serializeQuiz } from './serialize';
import { splitQuiz } from './split';
import { SAMPLE } from '../../test/quizSample';


const parse = (text: string) => parseQuiz(text, 'quizzes/x.md');

describe('parseQuiz', () => {
  it('reads every question type', () => {
    const { quiz, issues } = parse(SAMPLE);
    expect(issues).toEqual([]);
    expect(quiz?.intro).toBe('Answer on your own first.');
    expect(quiz?.questions.map((q) => [q.id, q.type])).toEqual([
      ['s-01', 'info'],
      ['q-3f9a', 'multi'],
      ['q-71c0', 'single'],
      ['q-po01', 'single'],
      ['q-wc01', 'wordcloud'],
      ['q-sc01', 'scale'],
      ['q-rk01', 'rank'],
      ['q-tx01', 'text'],
      ['q-nm01', 'number'],
    ]);
    const [, multi, single, , wc, scale, rank, text, num] = quiz!.questions;
    expect(multi).toMatchObject({ explanation: 'Supervised learning needs labels;\nthe other two find structure without them.' });
    expect(single).toMatchObject({ points: 2, time: 20, options: [{ correct: false }, { text: 'Clustering', correct: true, id: optionId('Clustering') }] });
    expect(wc).toMatchObject({ max: 2 });
    expect(scale).toMatchObject({ min: 1, max: 5, low: 'Not at all', high: 'Very' });
    expect(rank).toMatchObject({ ordered: true, scoring: 'partial', items: [{ text: 'Choose k' }, { text: 'Initialise centroids' }, { text: 'Assign points' }] });
    expect(text).toMatchObject({ accept: ['inertia', 'WCSS'], body: '```python\nmodel.______\n```' });
    expect(num).toMatchObject({ answer: 4, tolerance: 0.5 });
  });

  it('reports mistakes with their line', () => {
    const bad = SAMPLE.replace('{#q-71c0 .single points=2 time=20}', '{#q-71c0 .single}\n- [x] Also right')
      .replace('{#q-wc01 .wordcloud max=2}', '{.wordcloud}')
      .replace('accept: inertia | WCSS', '')
      .replace('answer: 4 ± 0.5', 'answer: four')
      .replace('{#q-po01 .poll}', '{#q-po01 .poll}\n- [x] Wrong');
    const messages = parse(bad).issues.map(formatIssue);
    expect(messages).toEqual([
      'quizzes/x.md:21: .single allows one correct option; use .multi for several',
      'quizzes/x.md:26: a .poll has no correct answer: use "- [ ]" for every option, or .single',
      'quizzes/x.md:31: question "One word for "scaling"?" has no id; run `npm run content:ids`',
      'quizzes/x.md:40: .text needs the accepted answers: "accept: inertia | WCSS"',
      'quizzes/x.md:46: .number needs "answer: 42" or "answer: 3.5 ± 0.1"',
    ]);
    expect(parse(bad).quiz).toBeUndefined();
  });

  it('rejects missing types, duplicate ids and options, and quizzes without questions', () => {
    const messages = (text: string) => parse(text).issues.map((i) => i.message);
    const fm = '---\nid: x\ntitle: X\ncourses: [data-science]\n---\n';
    expect(messages(`${fm}## Q {#q-1}\n- [x] a\n- [ ] b\n`)).toEqual([expect.stringContaining('needs a type')]);
    expect(messages(`${fm}## Q {#q-1 .single}\n- [x] a\n- [ ] a\n`)).toEqual(['option "a" appears twice']);
    expect(messages(`${fm}## Q {#q-1 .info}\n## R {#q-1 .info}\n`)).toEqual(['duplicate question id "q-1"']);
    expect(messages(`${fm}Just text`)).toEqual(['no questions (each question is a "## " heading)']);
  });
});

describe('serializeQuiz', () => {
  it('keeps long values on one line', () => {
    const quiz = parseQuiz(SAMPLE, 'x.md').quiz!;
    const long = 'What unsupervised learning can do, scaling, KMeans, PCA and t-SNE, DBSCAN and hierarchical clustering: a long description.';
    const text = serializeQuiz({ ...quiz, meta: { ...quiz.meta, description: long, title: `${long} (title)` } });
    // One line each (quoted where YAML needs it, e.g. for ": ").
    expect(text.split('\n').find((l) => l.startsWith('description:'))).toContain(long);
    expect(text.split('\n').find((l) => l.startsWith('title:'))).toContain(`${long} (title)`);
    expect(parseQuiz(text, 'x.md').quiz?.meta.description).toBe(long);
  });

  it('writes a quiz that parses back to the same quiz', () => {
    const { quiz } = parse(SAMPLE);
    const text = serializeQuiz(quiz!);
    expect(parse(text).issues).toEqual([]);
    expect(parse(text).quiz).toEqual(quiz);
  });
});

describe('splitQuiz', () => {
  it('keeps answers and explanations out of the item', () => {
    const { item, key } = splitQuiz(parse(SAMPLE).quiz!, 'en');
    const json = JSON.stringify(item);
    expect(json).not.toContain('"correct"');
    expect(json).not.toContain('inertia');
    expect(json).not.toContain('Supervised learning needs labels');
    expect(item.questions.find((q) => q.id === 'q-po01')).toMatchObject({ poll: true });
    expect(key.questions['q-tx01']).toEqual({ accept: ['inertia', 'WCSS'] });
    expect(key.questions['q-rk01']?.order).toEqual(['Choose k', 'Initialise centroids', 'Assign points'].map(optionId));
  });

  it('leaves hidden questions out of what students get, keeping them for instructors in place', () => {
    const text = SAMPLE.replace('{#q-71c0 .single points=2 time=20}', '{#q-71c0 .single .hidden points=2 time=20}');
    const quiz = parse(text).quiz!;
    expect(quiz.questions.find((q) => q.id === 'q-71c0')?.hidden).toBe(true);
    // The serializer writes it back the same way.
    expect(serializeQuiz(quiz)).toContain('{#q-71c0 .single .hidden points=2 time=20}');
    expect(parse(serializeQuiz(quiz)).quiz).toEqual(quiz);
    const { item, key } = splitQuiz(quiz, 'en');
    expect(item.questions.map((q) => q.id)).not.toContain('q-71c0');
    expect(item.questions).toHaveLength(quiz.questions.length - 1);
    expect(item.hiddenQuestions).toEqual([expect.objectContaining({ id: 'q-71c0', position: quiz.questions.findIndex((q) => q.id === 'q-71c0') })]);
    expect(key.questions['q-71c0']).toBeDefined();
    expect(splitQuiz(parse(SAMPLE).quiz!, 'en').item.hiddenQuestions).toBeUndefined();
  });
});

describe('edited options', () => {
  const QUIZ = `---
id: x
title: X
courses: [data-science]
---

## Which are hyperparameters of DBSCAN? {#q-db01 .multi}

- [x] \`eps\` (epsilon) {#o-111aaa}
- [ ] \`n_clusters\`
- [x] \`min_samples\`

## Order them {#q-rk02 .rank}

1. First {#o-222bbb}
2. Second
`;

  it('keep the id written after their text, and the serializer writes it only when the text no longer gives it', () => {
    const quiz = parse(QUIZ).quiz!;
    const [q1, q2] = quiz.questions;
    expect(q1).toMatchObject({ options: [{ id: 'o-111aaa', text: '`eps` (epsilon)', correct: true }, { id: optionId('`n_clusters`') }, {}] });
    expect(q2).toMatchObject({ items: [{ id: 'o-222bbb', text: 'First' }, { id: optionId('Second'), text: 'Second' }] });
    expect(serializeQuiz(quiz).split('\n---\n')[1]).toBe(QUIZ.split('\n---\n')[1]);
    const unchanged = { ...quiz, questions: [{ ...q1!, options: (q1 as { options: { id: string; text: string; correct: boolean }[] }).options.map((o) => ({ ...o, id: optionId(o.text) })) }] } as typeof quiz;
    expect(serializeQuiz(unchanged)).not.toContain('{#o-');
  });

  it('may not repeat an id or a text', () => {
    const twice = QUIZ.replace('- [ ] `n_clusters`', '- [ ] `n_clusters` {#o-111aaa}');
    expect(parse(twice).issues.map((i) => i.message)).toContainEqual(expect.stringContaining('appears twice'));
  });
});

describe('scoring', () => {
  const { item, key } = splitQuiz(parse(SAMPLE).quiz!, 'en');
  const q = (id: string) => item.questions.find((x) => x.id === id)!;
  const k = (id: string) => key.questions[id];

  it('scores choices, text, numbers and ranks', () => {
    expect(scoreQuestion(q('q-71c0'), k('q-71c0'), optionId('Clustering'))).toMatchObject({ correct: true, points: 2, maxPoints: 2 });
    expect(scoreQuestion(q('q-3f9a'), k('q-3f9a'), [optionId('Clustering data into groups')])).toMatchObject({ correct: false, points: 0 });
    expect(scoreQuestion(q('q-tx01'), k('q-tx01'), '  WCSS. ')).toMatchObject({ correct: true });
    expect(scoreQuestion(q('q-nm01'), k('q-nm01'), 4.4)).toMatchObject({ correct: true });
    expect(scoreQuestion(q('q-nm01'), k('q-nm01'), 3.4)).toMatchObject({ correct: false });
    const order = k('q-rk01')!.order!;
    expect(scoreQuestion(q('q-rk01'), k('q-rk01'), [order[0]!, order[2]!, order[1]!])).toMatchObject({ correct: false, points: 0.33 });
  });

  it('gives partial points for multi only when asked to', () => {
    const multi = { ...k('q-3f9a')!, scoring: 'partial' as const };
    const [a, b, wrong] = ['Clustering data into groups', 'Identifying anomalies in the dataset', 'Training a classifier on labelled data'].map(optionId);
    expect(scoreQuestion(q('q-3f9a'), multi, [a!])).toMatchObject({ points: 0.5 });
    expect(scoreQuestion(q('q-3f9a'), multi, [a!, wrong!])).toMatchObject({ points: 0 });
    expect(scoreQuestion(q('q-3f9a'), k('q-3f9a'), [b!, a!])).toMatchObject({ correct: true, points: 1 });
    // Repeated options (a crafted answer) count once.
    expect(scoreQuestion(q('q-3f9a'), k('q-3f9a'), [a!, a!])).toMatchObject({ correct: false, points: 0 });
    expect(scoreQuestion(q('q-3f9a'), multi, [a!, a!, b!])).toMatchObject({ correct: true, points: 1 });
  });

  it('leaves out answers that name options the question no longer has', () => {
    expect(scoreQuestion(q('q-71c0'), k('q-71c0'), 'o-gone00')).toEqual({ answered: true, scorable: true, outdated: true, points: 0, maxPoints: 0 });
    expect(scoreQuestion(q('q-3f9a'), k('q-3f9a'), [optionId('Clustering data into groups'), 'o-gone00'])).toMatchObject({ outdated: true, maxPoints: 0 });
    expect(scoreQuestion(q('q-rk01'), k('q-rk01'), ['o-gone00'])).toMatchObject({ outdated: true });
    const all = scoreQuiz(item, key, {}).maxPoints;
    const result = scoreQuiz(item, key, { 'q-71c0': 'o-gone00' });
    expect(result.maxPoints).toBe(all - 2);
  });

  it('doesn’t score polls, scales, word clouds and info slides, but counts them as answered', () => {
    const result = scoreQuiz(item, key, { 'q-po01': optionId('SQL'), 'q-sc01': 4, 'q-wc01': ['norm'] });
    expect(result.results['q-po01']).toEqual({ answered: true, scorable: false, points: 0, maxPoints: 0 });
    expect(result.answered).toBe(3);
    expect(result.answerable).toBe(8);
    expect(result.maxPoints).toBe(1 + 2 + 1 + 1 + 1);
    expect(result.percent).toBe(0);
  });
});

describe('drafts', () => {
  it('accept a quiz without courses only in draft mode', () => {
    const noCourses = SAMPLE.replace('courses: [data-science]', 'courses: []');
    expect(parseQuiz(noCourses, 'x.md').quiz).toBeUndefined();
    expect(parseQuiz(noCourses, 'x.md', { draft: true }).quiz?.meta.courses).toEqual([]);
  });
});
