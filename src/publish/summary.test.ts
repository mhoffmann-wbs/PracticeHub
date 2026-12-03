import { describe, expect, it } from 'vitest';
import { parseQuiz } from '../content/quiz/parse';
import { SAMPLE } from '../test/quizSample';
import { pullRequestBody, quizChanges } from './summary';
import { setsYamlAppend, topicsYamlAppend } from './validate';

const quiz = parseQuiz(SAMPLE, 'x.md').quiz!;

describe('quizChanges', () => {
  it('counts added, changed and removed questions', () => {
    const after = {
      ...quiz,
      questions: [
        ...quiz.questions.slice(1, 3).map((q, i) => (i === 0 ? { ...q, title: 'Changed?' } : q)),
        ...quiz.questions.slice(3),
        { ...quiz.questions[0]!, id: 'q-new' },
      ],
    };
    expect(quizChanges(quiz, after)).toEqual(['1 question(s) added.', '1 question(s) changed.', '1 question(s) removed (their old answers and progress no longer count).']);
    expect(quizChanges(undefined, quiz)).toEqual(['New quiz with 9 questions.']);
    expect(quizChanges(quiz, quiz)).toEqual(['No changes to questions.']);
  });

  it('writes a pull request description', () => {
    const body = pullRequestBody({ changes: ['1 question(s) changed.'], author: 'ines', link: 'https://x/#/quizzes/a', files: ['content/quizzes/a.md'], note: 'Typo fix' });
    expect(body).toContain('Typo fix');
    expect(body).toContain('- `content/quizzes/a.md`');
    expect(body).toContain('After merging: https://x/#/quizzes/a');
    expect(body).toContain('Published from PracticeHub by @ines.');
    expect(body).not.toContain('Problem reports');
  });

  it('names the problem reports a fix answers', () => {
    const body = pullRequestBody({ changes: ['1 question(s) changed.'], author: 'ines', files: ['content/quizzes/a.md'], reports: ['r1', 'r2'] });
    expect(body).toContain('### Problem reports\nAnswers `r1`, `r2`;');
  });
});

describe('topicsYamlAppend', () => {
  it('appends topics in the style of topics.yml', () => {
    const yaml = topicsYamlAppend('- id: sql\n  name: { en: SQL, de: SQL }\n  courses: [data-analytics]\n\n', [
      { id: 'window-functions', name: { en: 'Window functions', de: 'Fensterfunktionen' }, courses: ['data-analytics', 'data-science'] },
    ]);
    expect(yaml).toBe(
      '- id: sql\n  name: { en: SQL, de: SQL }\n  courses: [data-analytics]\n- id: window-functions\n  name: { en: Window functions, de: Fensterfunktionen }\n  courses: [data-analytics, data-science]\n',
    );
  });
});

describe('setsYamlAppend', () => {
  it('appends sets in the style of sets.yml', () => {
    const yaml = setsYamlAppend('# Sets\n- id: tableau-practice\n  name: { en: Tableau practice, de: Tableau-Übungen }\n', [
      { id: 'sql-basics', name: { en: 'SQL: basics', de: 'SQL-Grundlagen' } },
    ]);
    expect(yaml).toBe('# Sets\n- id: tableau-practice\n  name: { en: Tableau practice, de: Tableau-Übungen }\n- id: sql-basics\n  name: { en: "SQL: basics", de: SQL-Grundlagen }\n');
  });

  it('starts the file when there is none', () => {
    expect(setsYamlAppend('', [{ id: 'a', name: { en: 'A', de: 'A' } }])).toBe('- id: a\n  name: { en: A, de: A }\n');
  });
});
