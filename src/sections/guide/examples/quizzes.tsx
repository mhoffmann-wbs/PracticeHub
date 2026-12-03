import { Flag } from 'lucide-react';
import type { TFunction } from 'i18next';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { Answer } from '../../../content/quiz/model';
import { scoreQuestion } from '../../../content/quiz/scoring';
import { Button } from '../../../ui/Button';
import { CalibrationLine } from '../../quizzes/Calibration';
import { QuestionView } from '../../quizzes/player/QuestionView';
import { QuestionStats } from '../../quizzes/QuestionStats';
import { DEMO_QUIZ, useDemo, type Demo } from './demo';
import styles from './Examples.module.css';

// Examples of quizzes: the player, feedback, question types, the file format, statistics.

const counter = (t: TFunction, n: number, demo: Demo) => t('quiz.counter', { n, total: demo.item.questions.length });

function QuizQuestion() {
  const { t } = useTranslation();
  const demo = useDemo();
  return <QuestionView question={demo.question(1)} answer={undefined} label={counter(t, 1, demo)} />;
}

const optionId = (demo: Demo, n: number, index: number) => {
  const q = demo.question(n);
  return q.type === 'single' || q.type === 'multi' ? (q.options[index]?.id ?? '') : '';
};

function checked(demo: Demo, n: number, answer: Answer) {
  const question = demo.question(n);
  const key = demo.keyOf(n);
  return { question, answer, feedback: { key, result: scoreQuestion(question, key, answer) } };
}

function QuizFeedback() {
  const { t } = useTranslation();
  const demo = useDemo();
  return <QuestionView {...checked(demo, 1, optionId(demo, 1, 1))} label={counter(t, 1, demo)} />;
}

function QuizTypes() {
  const demo = useDemo();
  const rank = demo.question(4);
  return (
    <div className={styles.stack}>
      <QuestionView question={demo.question(2)} answer={[optionId(demo, 2, 0)]} compact />
      <QuestionView question={demo.question(3)} answer={4} compact />
      <QuestionView question={rank} answer={undefined} order={rank.type === 'rank' ? [...rank.items].reverse().map((i) => i.id) : undefined} compact />
      <QuestionView question={demo.question(5)} answer="distinct" compact />
      <QuestionView question={demo.question(6)} answer={undefined} compact />
      <QuestionView question={demo.question(7)} answer={['Tables']} compact />
    </div>
  );
}

function QuizReport() {
  const { t } = useTranslation();
  const demo = useDemo();
  return (
    <>
      <QuestionView {...checked(demo, 6, 2)} />
      <Button size="s" variant="ghost" icon={<Flag size={16} />}>
        {t('reports.report')}
      </Button>
    </>
  );
}

/** The first question of the demo quiz as written in its file, and as the app shows it. */
function QuizSource() {
  const { t } = useTranslation();
  const demo = useDemo();
  const source = DEMO_QUIZ[demo.lang].split('\n## ').slice(0, 2).join('\n## ').trim();
  return (
    <div className={styles.sideBySide}>
      <pre className={styles.source}>
        <code>{source}</code>
      </pre>
      <QuestionView question={demo.question(1)} answer={undefined} label={counter(t, 1, demo)} />
    </div>
  );
}

function QuizCalibration() {
  return <CalibrationLine calibration={{ 3: { n: 5, c: 4 }, 2: { n: 3, c: 2 }, 1: { n: 4, c: 1 } }} />;
}

function QuizStats() {
  const demo = useDemo();
  const [a, b, c] = [0, 1, 2].map((i) => optionId(demo, 1, i));
  return (
    <>
      <h3>{demo.question(1).title}</h3>
      <QuestionStats question={demo.question(1)} stats={{ answered: 14, correct: 10, options: { [a!]: 10, [b!]: 3, [c!]: 1 } }} students={16} />
    </>
  );
}

export const examples: Record<string, ComponentType> = {
  'quiz-question': QuizQuestion,
  'quiz-feedback': QuizFeedback,
  'quiz-types': QuizTypes,
  'quiz-report': QuizReport,
  'quiz-source': QuizSource,
  'quiz-calibration': QuizCalibration,
  'question-stats': QuizStats,
};
