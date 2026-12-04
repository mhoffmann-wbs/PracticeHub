import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { importMentimeter } from '../src/content/importers/mentimeter.ts';
import { readWorkbook } from '../src/content/importers/xlsx.ts';
import { parseQuiz } from '../src/content/quiz/parse.ts';
import { serializeQuiz } from '../src/content/quiz/serialize.ts';

// The original Mentimeter export from planning (only voter numbers, no names).
const FIXTURE = 'tests/fixtures/quizzes/mentimeter-uml.xlsx';

describe('Mentimeter import', () => {
  it('turns the export into a valid quiz', async () => {
    const { quiz, warnings } = importMentimeter(await readWorkbook(readFileSync(FIXTURE)), { title: 'UML', stripHints: true });
    expect(warnings).toEqual([]);
    expect(quiz.questions.map((q) => q.type)).toEqual(['info', ...Array(22).fill(expect.stringMatching(/^(single|multi)$/))]);
    const kmeans = quiz.questions.find((q) => q.title === 'What kind of algorithm is KMeans?');
    expect(kmeans).toMatchObject({ type: 'single', options: [{ text: 'Anomaly detection', correct: false }, {}, { text: 'Clustering', correct: true }, {}] });
    // Leading spaces and non-breaking spaces in the export are cleaned up.
    expect(quiz.questions.flatMap((q) => ('options' in q ? q.options.map((o) => o.text) : []))).not.toContainEqual(expect.stringMatching(/^\s|\u00a0/));

    const text = serializeQuiz({ ...quiz, meta: { ...quiz.meta, courses: ['data-science'] } });
    expect(parseQuiz(text, 'x.md').issues).toEqual([]);
  });

  it('matches the seed quiz made from it', async () => {
    const { quiz } = importMentimeter(await readWorkbook(readFileSync(FIXTURE)), { stripHints: true });
    // The frozen copy of the seed quiz: the real one may be edited since.
    const seed = parseQuiz(readFileSync('tests/fixtures/content/quizzes/uml-clustering.md', 'utf8'), 'seed').quiz!;
    // Images were added to the seed quiz in the app; Mentimeter exports have none.
    const strip = (questions: typeof seed.questions) =>
      questions.filter((q) => q.type !== 'info').map(({ id, ...q }) => ({ ...q, body: q.body.replace(/!\[[^\]]*\]\(images\/[^)]+\)\s*/g, '') }));
    expect(strip(seed.questions)).toEqual(strip(quiz.questions));
  });

  it('reads competition questions, taking choices from a session that has them', () => {
    const block = (n: number, type: string, text: string, choices: string[][]) => [
      [`Question ${n}`],
      ['Type', type],
      ['Question', text],
      [''],
      ...(choices.length ? [['Choices', 'Votes', 'Correct answer'], ...choices] : [['No votes for this session']]),
      [''],
    ];
    const choices = [
      ['Line', '3', 'True'],
      ['Bar', '0', 'False'],
    ];
    const { quiz, warnings } = importMentimeter(
      {
        'Session 1': [...block(1, 'quiz', 'Measures over time? Choose One', []), ...block(2, 'choices', 'Which apply? (Select all that apply)', [])],
        'Session 2': [...block(1, 'quiz', 'Measures over time? Choose One', choices), ...block(2, 'choices', 'Which apply? (Select all that apply)', choices)],
      },
      { stripHints: true },
    );
    expect(warnings).toEqual([]);
    expect(quiz.questions.map((q) => [q.type, q.title, 'options' in q && q.options.map((o) => o.correct)])).toEqual([
      ['single', 'Measures over time?', [true, false]],
      ['multi', 'Which apply?', [true, false]],
    ]);
  });

  it('takes choices from the slide at the same position when two slides share a title', () => {
    const block = (n: number, choices: string[][]) => [
      [`Question ${n}`],
      ['Type', 'choices'],
      ['Question', 'Which combination is best?'],
      [''],
      ...(choices.length ? [['Choices', 'Votes', 'Correct answer'], ...choices] : [['No votes for this session']]),
      [''],
    ];
    const first = [['A', '1', 'True'], ['B', '0', 'False']];
    const second = [['C', '0', 'False'], ['D', '1', 'True']];
    const { quiz } = importMentimeter({
      'Session 1': [...block(1, []), ...block(2, [])],
      'Session 2': [...block(1, first), ...block(2, second)],
    });
    expect(quiz.questions.map((q) => 'options' in q && q.options.map((o) => o.text))).toEqual([['A', 'B'], ['C', 'D']]);
  });

  it('keeps the correct mark when two choices read the same, and warns', () => {
    const { quiz, warnings } = importMentimeter({
      'Session 1': [
        ['Question 1'],
        ['Type', 'quiz'],
        ['Question', 'Which number is written in scientific notation?'],
        ['Choices', 'Votes', 'Correct answer'],
        ['0b11', '1', 'False'],
        ['3000', '0', 'False'],
        ['3000', '4', 'True'],
      ],
    });
    expect(quiz.questions[0]).toMatchObject({ type: 'single', options: [{ text: '0b11', correct: false }, { text: '3000', correct: true }] });
    expect(warnings).toEqual([expect.stringContaining('two choices read "3000"')]);
  });
});
