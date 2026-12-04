import { describe, expect, it } from 'vitest';
import { parseQuiz } from '../../../content/quiz/parse';
import { copySource } from './drafts';

const SOURCE = `---
id: uml-day-2
title: "UML Day 2: KMeans"
courses: [data-science]
topics: [clustering]
lang: de
translationOf: uml-day-2-en
set: unsupervised-ml
order: 2
visibility: hidden
authors: [someone]
---

## What kind of algorithm is KMeans? {#q-71c0 .single}

- [ ] Classification
- [x] Clustering
`;

describe('copySource', () => {
  it('makes a new quiz with its own title and id, keeping questions and settings', () => {
    const copy = parseQuiz(copySource(SOURCE, (title) => `Copy of ${title}`), 'copy.md').quiz!;
    const original = parseQuiz(SOURCE, 'original.md').quiz!;
    expect(copy.meta).toMatchObject({ id: 'copy-of-uml-day-2-kmeans', title: 'Copy of UML Day 2: KMeans', authors: [], set: 'unsupervised-ml', order: 2, visibility: 'hidden', lang: 'de' });
    expect(copy.meta.translationOf).toBeUndefined();
    expect(copy.questions).toEqual(original.questions);
  });

  it('leaves text that is no quiz as it is', () => {
    expect(copySource('not a quiz', (title) => title)).toBe('not a quiz');
  });
});
