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
    const strip = (questions: typeof seed.questions) => questions.filter((q) => q.type !== 'info').map(({ id, ...q }) => q);
    expect(strip(seed.questions)).toEqual(strip(quiz.questions));
  });
});
