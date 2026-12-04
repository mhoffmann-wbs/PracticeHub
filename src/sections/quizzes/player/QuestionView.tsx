import type { TFunction } from 'i18next';
import { CircleCheck, CircleX, Info } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Answer, ItemQuestion, KeyEntry } from '../../../content/quiz/model';
import { isScorable } from '../../../content/quiz/model';
import type { QuestionResult } from '../../../content/quiz/scoring';
import { Markdown } from '../../../ui/Markdown';
import { ReportButton } from '../../reports/ReportButton';
import { ChoiceInput, InlineMarkdown, NumberInput, RankInput, ScaleInput, TextInput, WordcloudInput } from './inputs';
import styles from './Player.module.css';

export interface QuestionViewProps {
  question: ItemQuestion;
  answer: Answer | undefined;
  onChange?: (answer: Answer) => void;
  order?: string[];
  /** Set once checked: the key entry for this question and the result. */
  feedback?: { key: KeyEntry | undefined; result: QuestionResult };
  /** Smaller heading, for the review list. */
  compact?: boolean;
  label?: string;
}

export function QuestionView({ question, answer, onChange = () => undefined, order, feedback, compact, label }: QuestionViewProps) {
  const { t } = useTranslation();
  const locked = feedback !== undefined;
  const Heading = compact ? 'h3' : 'h2';
  const props = { answer, onChange, order, feedback: feedback?.key, locked };

  return (
    <section className={compact ? styles.questionCompact : styles.question} aria-label={label}>
      {label && <p className={styles.counter}>{label}</p>}
      <Heading className={styles.questionTitle}>
        <InlineMarkdown text={question.title} />
      </Heading>
      {question.body && <Markdown source={question.body} />}
      {!locked && question.type !== 'info' && <p className={styles.hint}>{hintFor(question, t)}</p>}

      {(question.type === 'single' || question.type === 'multi') && <ChoiceInput question={question} {...props} />}
      {question.type === 'wordcloud' && <WordcloudInput question={question} {...props} />}
      {question.type === 'scale' && <ScaleInput question={question} {...props} />}
      {question.type === 'rank' && <RankInput question={question} {...props} />}
      {question.type === 'text' && <TextInput question={question} {...props} />}
      {question.type === 'number' && <NumberInput question={question} {...props} />}

      {feedback && question.type !== 'info' && <FeedbackPanel question={question} feedback={feedback} />}
      {/* Library quizzes (their pages set the ReportTarget), once the question was answered. */}
      {feedback && <ReportButton itemId={question.id} excerpt={question.title} />}
    </section>
  );
}

function hintFor(q: ItemQuestion, t: TFunction): string {
  switch (q.type) {
    case 'single':
      return t('quiz.hint.single');
    case 'multi':
      return t('quiz.hint.multi');
    case 'wordcloud':
      return t('quiz.hint.wordcloud', { count: q.max });
    case 'scale':
      return t('quiz.hint.scale');
    case 'rank':
      return t('quiz.hint.rank');
    case 'text':
      return t('quiz.hint.text');
    case 'number':
      return t('quiz.hint.number');
    default:
      return '';
  }
}

function FeedbackPanel({ question, feedback }: { question: ItemQuestion; feedback: NonNullable<QuestionViewProps['feedback']> }) {
  const { t } = useTranslation();
  // Bring the feedback into view when it appears under a long question.
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A block body: newer browsers return a promise from smooth scrolling, which must not
    // become the effect's cleanup. Not in the guide's examples (inert), which only show it.
    if (!ref.current?.closest('[inert]')) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);
  const { key, result } = feedback;
  const scorable = isScorable(question);
  const items = question.type === 'rank' ? new Map(question.items.map((i) => [i.id, i.text])) : undefined;

  let solution: string | undefined;
  if (question.type === 'text' && key?.accept) solution = t('quiz.accepted', { answers: key.accept.join(' · ') });
  if (question.type === 'number' && key?.answer !== undefined) solution = t('quiz.correctNumber', { answer: key.tolerance ? `${key.answer} ± ${key.tolerance}` : key.answer });
  if (question.type === 'rank' && key?.order && items) solution = t('quiz.correctOrder', { order: key.order.map((id) => items.get(id)).join(' → ') });

  const status = !scorable || result.outdated ? 'neutral' : result.correct ? 'correct' : result.points > 0 ? 'partial' : 'wrong';
  return (
    <div ref={ref} className={styles.feedback} data-state={status} role="status">
      <p className={styles.feedbackTitle}>
        {status === 'correct' && <CircleCheck size={20} aria-hidden="true" />}
        {(status === 'wrong' || status === 'partial') && <CircleX size={20} aria-hidden="true" />}
        {status === 'neutral' && <Info size={20} aria-hidden="true" />}
        {result.outdated
          ? t('quiz.outdated')
          : status === 'neutral'
            ? t('quiz.noRightAnswer')
            : status === 'correct'
              ? t('quiz.correct')
              : status === 'partial'
                ? t('quiz.partly', { points: result.points, max: result.maxPoints })
                : result.answered
                  ? t('quiz.notQuite')
                  : t('quiz.notAnswered')}
      </p>
      {solution && <p>{solution}</p>}
      {key?.explanation && <Markdown source={key.explanation} />}
    </div>
  );
}
